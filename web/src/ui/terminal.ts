import type { Completion } from "../core/completion";
import type { CommandOutcome } from "../core/shell";
import { colorize } from "./colorize";
import { h } from "./dom";

export interface TerminalHandlers {
  submit: (line: string) => Promise<CommandOutcome>;
  complete: (line: string) => Completion;
  outcome: (outcome: CommandOutcome) => void;
}

const PROMPT = "arthur@elf:~/samples$";

/** A small terminal: output log, prompt, history, completion. */
export class TerminalView {
  readonly element: HTMLElement;
  private readonly screen: HTMLElement;
  private readonly log: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly history: string[] = [];
  private historyIndex = 0;
  private busy = false;

  constructor(private readonly handlers: TerminalHandlers) {
    this.input = h("input", {
      class: "terminal__input",
      type: "text",
      autocomplete: "off",
      autocapitalize: "off",
      spellcheck: "false",
      "aria-label": "Command",
      enterkeyhint: "send",
    });
    this.log = h("div", { class: "terminal__log", role: "log", "aria-live": "polite" });
    const prompt = h("form", { class: "terminal__prompt" }, h("span", { class: "terminal__ps1", "aria-hidden": "true" }, PROMPT), this.input);
    this.screen = h("div", { class: "terminal__screen" }, this.log, prompt);
    this.element = h(
      "section",
      { class: "terminal", "aria-label": "Terminal" },
      h(
        "header",
        { class: "terminal__bar" },
        h("span", { class: "terminal__dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")),
        h("span", { class: "terminal__title" }, "my_nm · my_objdump"),
        h("span", { class: "terminal__badge" }, "WebAssembly"),
      ),
      this.screen,
    );
    prompt.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.run(this.input.value);
    });
    this.input.addEventListener("keydown", (event) => this.onKey(event));
    this.screen.addEventListener("click", () => {
      if (window.getSelection()?.toString() === "") this.input.focus();
    });
  }

  focus(): void {
    this.input.focus({ preventScroll: true });
  }

  /** Types a command for the user, then runs it (used by the suggestions). */
  async type(line: string): Promise<void> {
    this.input.value = line;
    await this.run(line);
  }

  insert(text: string): void {
    const value = this.input.value;
    this.input.value = value.length === 0 || value.endsWith(" ") ? `${value}${text}` : `${value} ${text}`;
    this.focus();
  }

  write(lines: { text: string; className?: string }[]): void {
    for (const line of lines) this.log.append(h("div", { class: `t-line ${line.className ?? ""}`.trim() }, line.text));
    this.scrollToEnd();
  }

  private async run(raw: string): Promise<void> {
    const line = raw.trim();
    if (this.busy) return;
    this.input.value = "";
    this.echo(line);
    if (line === "") return;
    if (this.history.at(-1) !== line) this.history.push(line);
    this.historyIndex = this.history.length;
    this.setBusy(true);
    try {
      const outcome = await this.handlers.submit(line);
      if (outcome.clear) this.log.replaceChildren();
      this.print(outcome);
      this.handlers.outcome(outcome);
    } catch (error) {
      this.write([{ text: `internal error: ${String(error)}`, className: "t-error" }]);
    } finally {
      this.setBusy(false);
    }
  }

  private echo(line: string): void {
    this.log.append(h("div", { class: "t-line t-command" }, h("span", { class: "terminal__ps1" }, PROMPT), ` ${line}`));
  }

  private print(outcome: CommandOutcome): void {
    const block = h("div", { class: "t-block" });
    for (const line of outcome.lines) {
      const row = h("div", { class: "t-line" });
      for (const segment of colorize(line))
        row.append(segment.className === undefined ? segment.text : h("span", { class: segment.className }, segment.text));
      const type = row.querySelector(".t-type")?.textContent;
      if (type) row.dataset.type = type;
      block.append(row);
    }
    if (outcome.exitCode !== undefined && outcome.durationMs !== undefined) {
      const status = outcome.exitCode === 0 ? "t-status" : "t-status t-status--error";
      block.append(h("div", { class: status }, `exit ${outcome.exitCode} · ${outcome.durationMs.toFixed(1)} ms`));
    }
    this.log.append(block);
    this.scrollToEnd();
  }

  /** Dims every row of the last output except the given nm type letter. */
  focusType(letter: string | null): void {
    const block = this.log.querySelector(".t-block:last-of-type");
    block?.classList.toggle("is-filtered", letter !== null);
    block?.querySelectorAll<HTMLElement>(".t-line").forEach((row) => {
      row.classList.toggle("is-match", letter !== null && row.dataset.type === letter);
    });
  }

  /** Scrolls to "Contents of section <name>:" in the last output. */
  revealSection(name: string): void {
    const rows = this.log.querySelectorAll<HTMLElement>(".t-block:last-of-type .t-section");
    const row = [...rows].find((candidate) => candidate.textContent === `Contents of section ${name}:`);
    row?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  private onKey(event: KeyboardEvent): void {
    if (event.key === "Tab") {
      event.preventDefault();
      const completion = this.handlers.complete(this.input.value);
      this.input.value = completion.line;
      if (completion.candidates.length > 1) this.write([{ text: completion.candidates.join("  "), className: "t-dim" }]);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      this.historyIndex = Math.min(Math.max(this.historyIndex + step, 0), this.history.length);
      this.input.value = this.history[this.historyIndex] ?? "";
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      this.log.replaceChildren();
    }
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    this.element.classList.toggle("is-busy", busy);
  }

  private scrollToEnd(): void {
    this.screen.scrollTop = this.screen.scrollHeight;
  }
}
