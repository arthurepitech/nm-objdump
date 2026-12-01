import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-600.css";
import "./styles/main.css";
import forbiddenText from "../../subject/forbidden-functions.txt?raw";
import { browserLoader, preloadTools } from "./core/browser-loader";
import { complete } from "./core/completion";
import { COMMANDS, Shell } from "./core/shell";
import { VirtualFiles, type VirtualFile } from "./core/vfs";
import { SAMPLE_GROUPS, SAMPLES, STEPS } from "./samples";
import { parsePatterns, subjectCheck } from "./subject/recording";
import { h } from "./ui/dom";
import { ExplainPanel } from "./ui/explain-panel";
import { FilesPanel } from "./ui/files-panel";
import { GuidedSteps } from "./ui/steps";
import { renderForbidden, renderSubjectCheck } from "./ui/subject-check";
import { TerminalView } from "./ui/terminal";

/** What CI recorded on the compiled programs, embedded by the build of the same run when there is one. */
const recordings = import.meta.glob<unknown>("./generated/functions.json", { eager: true, import: "default" });

function showSubjectRules(): void {
  document.querySelector("#subject-forbidden")?.replaceChildren(renderForbidden(parsePatterns(forbiddenText)));
  const check = subjectCheck(recordings["./generated/functions.json"], import.meta.env.VITE_COMMIT);
  document.querySelector("#subject-check")?.replaceChildren(renderSubjectCheck(check));
}

/** Downloads the samples in parallel, then adds them in the order of SAMPLES, whatever the network order. */
async function loadSamples(files: VirtualFiles): Promise<void> {
  const loaded = await Promise.all(
    SAMPLES.map(async (sample): Promise<VirtualFile | null> => {
      // A missing sample only shortens the list: the files panel says so when none arrive.
      const response = await fetch(`./samples/${sample.name}`).catch(() => null);
      if (response === null || !response.ok) return null;
      return { name: sample.name, bytes: new Uint8Array(await response.arrayBuffer()), origin: "sample", description: sample.description };
    }),
  );
  for (const file of loaded) if (file !== null) files.add(file);
}

async function start(): Promise<void> {
  const mount = document.querySelector<HTMLElement>("#app");
  if (mount === null) return;
  const files = new VirtualFiles();
  await Promise.all([loadSamples(files), preloadTools().catch(() => undefined)]);
  const shell = new Shell(files, browserLoader);
  let terminal: TerminalView;
  const run = (command: string): void => void terminal.type(command);
  const steps = new GuidedSteps(STEPS, run);
  const explain = new ExplainPanel({
    focusType: (letter) => terminal.focusType(letter),
    revealSection: (name) => terminal.revealSection(name),
    run,
  });
  terminal = new TerminalView({
    submit: (line) => {
      steps.mark(line);
      return shell.execute(line);
    },
    complete: (line) => complete(line, COMMANDS, files.names()),
    outcome: (outcome) => {
      if (outcome.explanation !== undefined) explain.show(outcome.explanation);
      else if (outcome.clear) explain.showIntro();
    },
  });
  const groups = SAMPLE_GROUPS.map((group) => ({
    title: group.title,
    names: SAMPLES.filter((sample) => sample.group === group.id).map((sample) => sample.name),
  }));
  const panel = new FilesPanel(files, groups, {
    run,
    added: (file) => {
      terminal.write([{ text: `${file.name} added: try nm ${file.name} or objdump -f ${file.name}`, className: "t-info" }]);
      run(`file ${file.name}`);
    },
    rejected: (message) => terminal.write([{ text: message, className: "t-error" }]),
  });
  mount.replaceChildren(steps.element, terminal.element, explain.element, panel.element);
  mount.removeAttribute("aria-busy");
  terminal.write([
    { text: "my_nm and my_objdump, compiled from C to WebAssembly. Type help for the commands.", className: "t-info" },
    { text: "Everything runs in this tab: the files you open are never sent anywhere.", className: "t-dim" },
  ]);
  await terminal.type(STEPS[0]?.command ?? "help");
}

function showStartError(error: unknown): void {
  const mount = document.querySelector<HTMLElement>("#app");
  mount?.removeAttribute("aria-busy");
  mount?.replaceChildren(
    h(
      "div",
      { class: "loading loading--error", role: "alert" },
      h("p", {}, "The demo could not start in this browser."),
      h("p", { class: "loading__detail" }, `Reload the page to try again. Details: ${error instanceof Error ? error.message : String(error)}`),
    ),
  );
}

showSubjectRules();
start().catch(showStartError);
