import { identify } from "../core/identify";
import { MAX_UPLOAD_BYTES, safeFileName, type VirtualFile, type VirtualFiles } from "../core/vfs";
import { h } from "./dom";

export interface FileStripHandlers {
  pick: (name: string) => void;
  run: (command: string) => void;
  added: (file: VirtualFile) => void;
  rejected: (message: string) => void;
}

/** The files the tools can read, an upload button, and drag and drop. */
export class FileStrip {
  readonly element: HTMLElement;
  private readonly list: HTMLElement;

  constructor(
    private readonly files: VirtualFiles,
    private readonly handlers: FileStripHandlers,
  ) {
    const input = h("input", { type: "file", class: "visually-hidden", multiple: "", "aria-label": "Open files" });
    const open = h("button", { class: "button button--primary", type: "button" }, "Open your own file");
    open.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      void this.addFiles(input.files);
      input.value = "";
    });
    this.list = h("div", { class: "files__list" });
    this.element = h(
      "section",
      { class: "files", "aria-label": "Files" },
      h("div", { class: "files__head" }, h("h2", {}, "Files"), h("p", {}, "Click a file to add it to the command. Yours stay in this tab, nothing is uploaded."), open, input),
      this.list,
    );
    this.refresh();
    document.addEventListener("dragover", (event) => {
      event.preventDefault();
      document.body.classList.add("is-dragging");
    });
    document.addEventListener("dragleave", (event) => {
      if (event.relatedTarget === null) document.body.classList.remove("is-dragging");
    });
    document.addEventListener("drop", (event) => {
      event.preventDefault();
      document.body.classList.remove("is-dragging");
      void this.addFiles(event.dataTransfer?.files ?? null);
    });
  }

  refresh(): void {
    this.list.replaceChildren(
      ...this.files.list().map((file) => {
        const kind = identify(file.bytes).kind;
        const chip = h(
          "button",
          { class: `file-chip file-chip--${kind}`, type: "button", title: file.description ?? identify(file.bytes).summary },
          h("span", { class: "file-chip__dot", "aria-hidden": "true" }),
          h("span", { class: "file-chip__name" }, file.name),
          h("small", {}, file.description ?? identify(file.bytes).summary),
        );
        chip.addEventListener("click", () => this.handlers.pick(file.name));
        return h("div", { class: "file-card" }, chip, this.actions(file.name, kind));
      }),
    );
  }

  private actions(name: string, kind: string): HTMLElement {
    const commands =
      kind === "text" ? [["cat", `cat ${name}`]] : [["nm", `nm ${name}`], ["-f", `objdump -f ${name}`], ["-s", `objdump -s ${name}`], ["file", `file ${name}`]];
    return h(
      "div",
      { class: "file-card__actions" },
      ...commands.map(([label, command]) => {
        const button = h("button", { class: "file-card__action", type: "button", title: command as string, "aria-label": command as string }, label as string);
        button.addEventListener("click", () => this.handlers.run(command as string));
        return button;
      }),
    );
  }

  private async addFiles(list: FileList | null): Promise<void> {
    for (const file of list ?? []) {
      if (file.size > MAX_UPLOAD_BYTES) {
        this.handlers.rejected(`${file.name}: larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB, not loaded`);
        continue;
      }
      const name = this.files.freeName(safeFileName(file.name));
      const added = this.files.add({ name, bytes: new Uint8Array(await file.arrayBuffer()), origin: "upload", description: "Your file" });
      this.handlers.added(added);
    }
    this.refresh();
  }
}
