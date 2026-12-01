import { FLAG_MEANINGS, sectionMeaning, symbolTypeInfo, type Hint } from "../explain/knowledge";
import type { Explanation } from "../explain/model";
import type { NmFile, ObjdumpFile } from "../explain/parse";
import { h } from "./dom";

export interface ExplainHandlers {
  focusType: (letter: string | null) => void;
  revealSection: (name: string) => void;
  run: (command: string) => void;
}

const ANATOMY: [string, string, string | null][] = [
  ["ELF header", "Class (32 or 64 bit), type, machine, entry point.", "objdump -f"],
  ["Program headers", "How the loader maps the file in memory.", null],
  [".text  .rodata  .data", "Code, constants, initialized variables.", "objdump -s"],
  [".symtab  .strtab", "Every symbol: name, address, binding, section.", "nm"],
  ["Section header table", "Where each section starts, its size and flags.", null],
];

function card(title: string, ...children: (Node | string | null)[]): HTMLElement {
  return h("section", { class: "explain__card" }, h("h4", {}, title), ...children);
}

export class ExplainPanel {
  readonly element: HTMLElement;
  private readonly body: HTMLElement;
  private activeType: string | null = null;

  constructor(private readonly handlers: ExplainHandlers) {
    this.body = h("div", { class: "explain__body", "aria-live": "polite" });
    this.element = h(
      "section",
      { class: "explain", "aria-labelledby": "explain-title" },
      h("header", { class: "explain__head" }, h("h3", { id: "explain-title" }, "What the output means")),
      this.body,
    );
    this.showIntro();
  }

  /** The empty state, shown after clear: what the tools read, and a first command to run. */
  showIntro(): void {
    const rows = ANATOMY.map(([name, detail, tool]) =>
      h("li", {}, h("strong", {}, name), h("span", {}, detail), tool === null ? null : h("code", { class: "explain__tool" }, tool)),
    );
    this.render(
      card(
        "Nothing to explain yet",
        h("p", {}, "Run a command and its output is explained here, line by line. A good first one:"),
        this.nextButton("nm hello"),
      ),
      card(
        "Inside an ELF file",
        h("p", {}, "ELF is the format of programs, libraries and object files on Linux. The two tools read different parts of it:"),
        h("ol", { class: "anatomy" }, ...rows),
      ),
    );
  }

  show(explanation: Explanation): void {
    this.activeType = null;
    this.handlers.focusType(null);
    switch (explanation.kind) {
      case "nm":
        return this.render(...explanation.files.map((file) => this.nmCard(file)), ...this.hints(explanation.errors));
      case "objdump":
        return this.render(
          ...explanation.files.flatMap((file) => this.objdumpCards(file, explanation.headers, explanation.contents)),
          ...this.hints(explanation.errors),
        );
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
        return this.render(
          ...(explanation.errors.length > 0
            ? this.hints(explanation.errors)
            : [card("Nothing printed", h("p", {}, "The command ran without printing anything. List the commands to see what else to try."), this.nextButton("help"))]),
        );
    }
  }

  private hints(errors: Hint[]): HTMLElement[] {
    return errors.map((hint) => card(hint.title, h("p", {}, hint.detail), hint.next === undefined ? null : this.nextButton(hint.next)));
  }

  private nextButton(command: string): HTMLElement {
    const button = h("button", { class: "explain__next", type: "button" }, h("span", {}, "Run"), h("code", {}, command));
    button.addEventListener("click", () => this.handlers.run(command));
    return button;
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
      h("p", { class: "explain__note" }, "Each line is one name: its address, a letter for its kind, then the name. Uppercase letters are global, lowercase are private to the file. Pick a kind to highlight it."),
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
          h(
            "dl",
            { class: "facts-list" },
            h("dt", {}, "Format"),
            h("dd", {}, file.format),
            h("dt", {}, "Architecture"),
            h("dd", {}, file.architecture ?? "?"),
            h("dt", {}, "Entry point"),
            h("dd", {}, `0x${file.startAddress ?? "0"}`),
          ),
          h("ul", { class: "flags" }, ...flags),
          h("p", { class: "explain__note" }, "The entry point is _start, not main: it prepares the process, then calls main. Object files and libraries have none, so it reads 0."),
        ),
      );
    }
    if (contents && file.sections.length > 0) {
      const rows = file.sections.map((section) => {
        const button = h(
          "button",
          { class: "sections__row", type: "button" },
          h("code", {}, section.name),
          h("span", { class: "sections__size" }, `${section.bytes} B`),
          h("small", {}, sectionMeaning(section.name)),
        );
        button.addEventListener("click", () => this.handlers.revealSection(section.name));
        return button;
      });
      cards.push(
        card(
          `${file.sections.length} sections with contents${headers ? "" : ` · ${file.name}${origin}`}`,
          h("p", { class: "explain__note" }, "Each row of the dump is an offset, sixteen bytes in hexadecimal, then the same bytes as text. Pick a section to jump to it."),
          h("div", { class: "sections" }, ...rows),
        ),
      );
    }
    return cards;
  }

  private toggleType(letter: string, button: HTMLElement): void {
    this.activeType = this.activeType === letter ? null : letter;
    this.body.querySelectorAll(".legend__row").forEach((row) => row.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", String(this.activeType !== null));
    this.handlers.focusType(this.activeType);
  }

  private render(...cards: HTMLElement[]): void {
    this.body.replaceChildren(...cards);
    this.body.scrollTop = 0;
  }
}
