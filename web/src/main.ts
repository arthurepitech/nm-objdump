import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./styles/main.css";
import { browserLoader, preloadTools } from "./core/browser-loader";
import { complete } from "./core/completion";
import { COMMANDS, Shell } from "./core/shell";
import { VirtualFiles } from "./core/vfs";
import { SAMPLES, SUGGESTIONS } from "./samples";
import { h } from "./ui/dom";
import { ExplainPanel } from "./ui/explain-panel";
import { FileStrip } from "./ui/file-strip";
import { TerminalView } from "./ui/terminal";

async function loadSamples(files: VirtualFiles): Promise<void> {
  await Promise.all(
    SAMPLES.map(async (sample) => {
      const response = await fetch(`./samples/${sample.name}`);
      if (!response.ok) return;
      files.add({ name: sample.name, bytes: new Uint8Array(await response.arrayBuffer()), origin: "sample", description: sample.description });
    }),
  );
  const order = SAMPLES.map((sample) => sample.name);
  const loaded = files.list().sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  for (const file of loaded) files.add(file);
}

async function start(): Promise<void> {
  const mount = document.querySelector<HTMLElement>("#app");
  if (mount === null) return;
  const files = new VirtualFiles();
  await Promise.all([loadSamples(files), preloadTools().catch(() => undefined)]);
  const shell = new Shell(files, browserLoader);
  let terminal: TerminalView;
  const explain = new ExplainPanel({
    focusType: (letter) => terminal.focusType(letter),
    revealSection: (name) => terminal.revealSection(name),
  });
  terminal = new TerminalView({
    submit: (line) => shell.execute(line),
    complete: (line) => complete(line, COMMANDS, files.names()),
    outcome: (outcome) => {
      if (outcome.explanation !== undefined) explain.show(outcome.explanation);
      else if (outcome.clear) explain.showIntro();
    },
  });
  const strip = new FileStrip(files, {
    pick: (name) => terminal.insert(name),
    run: (command) => void terminal.type(command),
    added: (file) => {
      terminal.write([{ text: `${file.name} added: try nm ${file.name} or objdump -f ${file.name}`, className: "t-info" }]);
      void terminal.type(`file ${file.name}`);
    },
    rejected: (message) => terminal.write([{ text: message, className: "t-error" }]),
  });
  const suggestions = h(
    "div",
    { class: "suggestions", role: "group", "aria-label": "Example commands" },
    h("span", { class: "suggestions__label" }, "Try"),
    ...SUGGESTIONS.map((command) => {
      const chip = h("button", { class: "chip", type: "button" }, command);
      chip.addEventListener("click", () => void terminal.type(command));
      return chip;
    }),
  );
  mount.replaceChildren(h("div", { class: "workspace__main" }, terminal.element, suggestions, strip.element), explain.element);
  terminal.write([
    { text: "my_nm and my_objdump, compiled from C to WebAssembly. Type help for the commands.", className: "t-info" },
    { text: "Everything runs in this tab: the files you open are never sent anywhere.", className: "t-dim" },
  ]);
  await terminal.type("nm hello");
}

void start();
