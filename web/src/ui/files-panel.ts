import { identify } from "../core/identify";
import { MAX_UPLOAD_BYTES, safeFileName, type VirtualFile, type VirtualFiles } from "../core/vfs";
import { h } from "./dom";

export interface FilesPanelHandlers {
  run: (command: string) => void;
  added: (file: VirtualFile) => void;
  rejected: (message: string) => void;
}

export interface FileGroup {
  title: string;
  names: readonly string[];
}

/** What each kind of file can show: a plain label for everyone, the exact command for engineers. */
const BINARY_ACTIONS: [string, string][] = [
  ["Symbols", "nm"],
  ["Header", "objdump -f"],
  ["Bytes", "objdump -s"],
  ["Identify", "file"],
];
const TEXT_ACTIONS: [string, string][] = [
  ["Read", "cat"],
  ["Identify", "file"],
];

/** The files the tools can read: pick one, then what to see. Also opens the visitor's own files. */
export class FilesPanel {
  readonly element: HTMLElement;
  private readonly picker: HTMLElement;
  private readonly detail: HTMLElement;
  private selected: string | undefined;

  constructor(
    private readonly files: VirtualFiles,
    private readonly groups: readonly FileGroup[],
    private readonly handlers: FilesPanelHandlers,
  ) {
    const input = h("input", { type: "file", multiple: "", hidden: "" });
    const open = h("button", { class: "button button--primary", type: "button" }, "Open a file");
    open.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      void this.addFiles(input.files);
      input.value = "";
    });
    this.picker = h("div", { class: "files__picker" });
    this.detail = h("div", { class: "files__detail" });
    this.element = h(
      "section",
      { class: "files", "aria-labelledby": "files-title" },
      h(
        "div",
        { class: "files__head" },
        h(
          "div",
          { class: "files__intro" },
          h("h3", { id: "files-title" }, "Explore the files"),
          h("p", {}, "Choose a sample, or open a Linux binary of yours, then choose what to see. Your files are read in this tab only: nothing is uploaded."),
        ),
        h("div", { class: "files__open" }, open, h("p", { class: "files__drop" }, "or drop a file anywhere on the page"), input),
      ),
      h("div", { class: "files__body" }, this.picker, this.detail),
    );
    this.refresh();
    this.listenForDrops();
  }

  refresh(): void {
    const all = this.files.list();
    if (this.selected === undefined || this.files.get(this.selected) === undefined) this.selected = all[0]?.name;
    const uploads: FileGroup = { title: "Your files", names: all.filter((file) => file.origin === "upload").map((file) => file.name) };
    const groups = [uploads, ...this.groups]
      .map((group) => ({ title: group.title, files: group.names.flatMap((name) => this.files.get(name) ?? []) }))
      .filter((group) => group.files.length > 0);
    this.picker.replaceChildren(
      ...(groups.length > 0
        ? groups.map((group) => this.fieldset(group.title, group.files))
        : [h("p", { class: "files__empty" }, "The sample files could not be loaded. Open a file of yours, or reload the page.")]),
    );
    this.renderDetail();
  }

  private fieldset(title: string, files: VirtualFile[]): HTMLElement {
    return h("fieldset", { class: "files__group" }, h("legend", {}, title), h("div", { class: "files__options" }, ...files.map((file) => this.option(file))));
  }

  private option(file: VirtualFile): HTMLElement {
    const radio = h("input", { type: "radio", name: "inspect-file", value: file.name, class: "option__input" });
    radio.checked = file.name === this.selected;
    radio.addEventListener("change", () => {
      this.selected = file.name;
      this.renderDetail();
    });
    return h(
      "label",
      { class: `option option--${identify(file.bytes).kind}` },
      radio,
      h("span", { class: "option__body" }, h("span", { class: "option__dot", "aria-hidden": "true" }), file.name),
    );
  }

  private renderDetail(): void {
    const file = this.selected === undefined ? undefined : this.files.get(this.selected);
    if (file === undefined) {
      this.detail.replaceChildren(h("p", { class: "files__empty" }, "No file to inspect yet: open one of yours with the button above."));
      return;
    }
    const identity = identify(file.bytes);
    const actions = identity.kind === "text" ? TEXT_ACTIONS : BINARY_ACTIONS;
    this.detail.replaceChildren(
      h("p", { class: "files__label" }, "Selected file"),
      h("p", { class: "files__name" }, file.name),
      h("p", { class: "files__description" }, file.description ?? "Your file"),
      h("p", { class: "files__kind" }, identity.summary),
      h(
        "div",
        { class: "files__actions", role: "group", "aria-label": `Commands for ${file.name}` },
        ...actions.map(([label, tool]) => this.action(label, `${tool} ${file.name}`)),
      ),
    );
  }

  private action(label: string, command: string): HTMLElement {
    const button = h("button", { class: "action", type: "button" }, h("span", { class: "action__label" }, label), h("code", { class: "action__command" }, command));
    button.addEventListener("click", () => this.handlers.run(command));
    return button;
  }

  private listenForDrops(): void {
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

  private async addFiles(list: FileList | null): Promise<void> {
    for (const file of list ?? []) {
      if (file.size > MAX_UPLOAD_BYTES) {
        this.handlers.rejected(`${file.name}: larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB, not loaded`);
        continue;
      }
      const name = this.files.freeName(safeFileName(file.name));
      const added = this.files.add({ name, bytes: new Uint8Array(await file.arrayBuffer()), origin: "upload", description: "Your file" });
      this.selected = added.name;
      this.handlers.added(added);
    }
    this.refresh();
  }
}
