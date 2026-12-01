import type { Explanation } from "../explain/model";
import { FLAG_MEANINGS, sectionMeaning, symbolTypeInfo, type ErrorHint } from "../explain/knowledge";
import type { NmFile, ObjdumpFile } from "../explain/parse";
import { h } from "./dom";

export interface ExplainHandlers {
  focusType: (letter: string | null) => void;
  revealSection: (name: string) => void;
}

const ANATOMY: [string, string, string | null][] = [
  ["ELF header", "Class (32 or 64 bit), type, machine, entry point.", "objdump -f"],
  ["Program headers", "How the loader maps the file in memory.", null],
  [".text  .rodata  .data", "Code, constants, initialized variables.", "objdump -s"],
  [".symtab  .strtab", "Every symbol: name, address, binding, section.", "nm"],
  ["Section header table", "Where each section starts, its size and flags.", null],
];

function card(title: string, ...children: (Node | string)[]): HTMLElement {
  return h("section", { class: "explain__card" }, h("h3", {}, title), ...children);
}

function hints(errors: ErrorHint[]): HTMLElement[] {
  return errors.map((hint) => card(hint.title, h("p", {}, hint.detail)));
}

export class ExplainPanel {
  readonly element: HTMLElement;
  private activeType: string | null = null;

  constructor(private readonly handlers: ExplainHandlers) {
    this.element = h("aside", { class: "explain", "aria-live": "polite", "aria-label": "Explanations" });
    this.showIntro();
  }

  showIntro(): void {
    const rows = ANATOMY.map(([name, detail, tool]) =>
      h("li", {}, h("strong", {}, name), h("span", {}, detail), tool === null ? null : h("code", { class: "explain__tool" }, tool)),
    );
    this.render(
      card(
        "Inside an ELF file",
        h("p", {}, "ELF is the format of programs, libraries and object files on Linux. The two tools read different parts of it:"),
        h("ol", { class: "anatomy" }, ...rows),
      ),
      card(
        "Where to start",
        h("p", {}, "Run nm on hello, then on symbols.o, which has one symbol of each kind. Compare objdump -f on hello and hello32, and open your own binaries."),
      ),
    );
  }

  show(explanation: Explanation): void {
    this.activeType = null;
    this.handlers.focusType(null);
    switch (explanation.kind) {
      case "nm":
        return this.render(...explanation.files.map((file) => this.nmCard(file)), ...hints(explanation.errors));
      case "objdump":
        return this.render(...explanation.files.flatMap((file) => this.objdumpCards(file, explanation.headers, explanation.contents)), ...hints(explanation.errors));
      case "file": {
        const elf = explanation.identity.elf;
        const facts: [string, string][] = elf
          ? [
              ["Class", `${elf.bits} bit, ${elf.littleEndian ? "little" : "big"} endian`],
              ["Type", elf.type],
              ["Machine", elf.machine],
              ["Entry point", `0x${elf.entry.toString(16)}`],
              ["Sections", String(elf.sectionCount)],
              ["Symbol table", elf.hasSymbolTable ? "yes (.symtab)" : "no: stripped"],
            ]
          : [["Kind", explanation.identity.summary]];
        return this.render(card(explanation.name, h("dl", { class: "facts-list" }, ...facts.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]))));
      }
      case "errors":
        return this.render(...(explanation.errors.length > 0 ? hints(explanation.errors) : [card("Nothing printed", h("p", {}, "The command produced no output."))]));
    }
  }

  private nmCard(file: NmFile): HTMLElement {
    const counts = new Map<string, number>();
    for (const symbol of file.symbols) counts.set(symbol.type, (counts.get(symbol.type) ?? 0) + 1);
    const rows = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([letter, count]) => {
        const info = symbolTypeInfo(letter);
        const button = h(
          "button",
          { class: "legend__row", type: "button", "aria-pressed": "false" },
          h("span", { class: `t-type t-type--${info.family} legend__letter` }, letter),
          h("span", { class: "legend__text" }, h("strong", {}, `${info.title} · ${count}`), h("small", {}, info.detail)),
        );
        button.addEventListener("click", () => this.toggleType(letter, button));
        return button;
      });
    return card(
      file.name === null ? `${file.symbols.length} symbols` : `${file.name} · ${file.symbols.length} symbols`,
      h("p", { class: "explain__note" }, "Uppercase letters are global symbols, lowercase are local to the file. Click a type to highlight it."),
      h("div", { class: "legend" }, ...rows),
    );
  }

  private objdumpCards(file: ObjdumpFile, headers: boolean, contents: boolean): HTMLElement[] {
    const cards: HTMLElement[] = [];
    const origin = file.archive === null ? "" : ` (from ${file.archive})`;
    if (headers) {
      const flags = file.flags.map((flag) => h("li", {}, h("code", {}, flag), h("span", {}, FLAG_MEANINGS[flag] ?? "")));
      cards.push(
        card(
          `${file.name}${origin}`,
          h("dl", { class: "facts-list" }, h("dt", {}, "Format"), h("dd", {}, file.format), h("dt", {}, "Architecture"), h("dd", {}, file.architecture ?? "?"), h("dt", {}, "Entry point"), h("dd", {}, `0x${file.startAddress ?? "0"}`)),
          h("ul", { class: "flags" }, ...flags),
          h("p", { class: "explain__note" }, "The entry point is _start, not main: it prepares the process, then calls main. Object files and libraries have none, so it reads 0."),
        ),
      );
    }
    if (contents && file.sections.length > 0) {
      const rows = file.sections.map((section) => {
        const button = h("button", { class: "sections__row", type: "button" }, h("code", {}, section.name), h("span", { class: "sections__size" }, `${section.bytes} B`), h("small", {}, sectionMeaning(section.name)));
        button.addEventListener("click", () => this.handlers.revealSection(section.name));
        return button;
      });
      cards.push(card(`${file.sections.length} sections with contents${headers ? "" : ` · ${file.name}${origin}`}`, h("div", { class: "sections" }, ...rows)));
    }
    return cards;
  }

  private toggleType(letter: string, button: HTMLElement): void {
    this.activeType = this.activeType === letter ? null : letter;
    this.element.querySelectorAll(".legend__row").forEach((row) => row.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", String(this.activeType !== null));
    this.handlers.focusType(this.activeType);
  }

  private render(...cards: HTMLElement[]): void {
    this.element.replaceChildren(...cards);
  }
}
