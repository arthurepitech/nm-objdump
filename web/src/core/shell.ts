import { unknownCommandHint } from "../explain/knowledge";
import { explainRun, type Explanation } from "../explain/model";
import { identify } from "./identify";
import { runTool, type ToolLoader, type ToolName } from "./runner";
import { tokenize } from "./tokenize";
import type { VirtualFiles } from "./vfs";

type LineKind = "stdout" | "stderr" | "info" | "error" | "muted";

export interface OutputLine {
  kind: LineKind;
  text: string;
  tool?: ToolName;
}

export interface CommandOutcome {
  lines: OutputLine[];
  explanation?: Explanation;
  clear?: boolean;
  exitCode?: number;
  durationMs?: number;
}

export const COMMANDS = ["help", "ls", "file", "cat", "nm", "objdump", "my_nm", "my_objdump", "clear", "about"];

const TOOL_ALIASES: Record<string, ToolName> = {
  nm: "nm",
  my_nm: "nm",
  objdump: "objdump",
  my_objdump: "objdump",
};

const HELP = [
  "nm [file...]              list the symbols of ELF files and static libraries",
  "objdump -f [file...]      show the file header: architecture, flags, entry point",
  "objdump -s [file...]      dump every section in hexadecimal and ASCII",
  "file [file...]            tell what kind of file it is",
  "cat [file]                print a text file (the C sources of the samples)",
  "ls                        list the files you can inspect",
  "clear                     clear the screen (Ctrl+L)",
  "about                     about this project",
  "",
  "Tab completes commands and file names, Up and Down browse the history.",
  "Open your own ELF file with the Open a file button: it never leaves your browser.",
];

const ABOUT = [
  "my_nm and my_objdump: Epitech project, second year (2024), written alone.",
  "A bounds checked ELF reader for 32 and 64 bit files and static libraries,",
  "output identical to GNU binutils 2.40 on 32 reference cases, damaged inputs",
  "run under AddressSanitizer. The C code runs here compiled to WebAssembly.",
];

function lines(kind: LineKind, text: string, tool?: ToolName): OutputLine[] {
  if (text === "") return [];
  const parts = text.endsWith("\n") ? text.slice(0, -1).split("\n") : text.split("\n");
  return parts.map((part) => (tool === undefined ? { kind, text: part } : { kind, text: part, tool }));
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export class Shell {
  constructor(
    private readonly files: VirtualFiles,
    private readonly load: ToolLoader,
  ) {}

  async execute(line: string): Promise<CommandOutcome> {
    const parsed = tokenize(line);
    if (!parsed.ok) return { lines: [{ kind: "error", text: `syntax error: ${parsed.error}` }], exitCode: 2 };
    const [command, ...args] = parsed.args;
    if (command === undefined) return { lines: [] };
    const tool = TOOL_ALIASES[command];
    if (tool !== undefined) return this.run(tool, args);
    switch (command) {
      case "help":
        return { lines: HELP.map((text) => ({ kind: "info", text })) };
      case "about":
        return { lines: ABOUT.map((text) => ({ kind: "info", text })) };
      case "clear":
        return { lines: [], clear: true };
      case "ls":
        return this.list();
      case "file":
        return this.describe(args);
      case "cat":
        return this.cat(args);
      default:
        return this.notFound(command);
    }
  }

  private async run(tool: ToolName, args: string[]): Promise<CommandOutcome> {
    let result;
    try {
      result = await runTool(this.load, tool, args, this.files.list());
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        lines: [{ kind: "error", text: `my_${tool} could not start (${reason}). Check your connection, then reload the page.` }],
        exitCode: 1,
      };
    }
    return {
      lines: [...lines("stdout", result.stdout, tool), ...lines("stderr", result.stderr, tool)],
      explanation: explainRun(tool, args, result),
      exitCode: result.exitCode,
      durationMs: result.durationMs,
    };
  }

  private notFound(command: string): CommandOutcome {
    const isFile = this.files.get(command) !== undefined;
    const text = isFile
      ? `${command}: this is a file, not a command. Try nm ${command}, objdump -f ${command} or file ${command}`
      : `${command}: command not found (type help)`;
    return { lines: [{ kind: "error", text }], explanation: { kind: "errors", errors: [unknownCommandHint(command, isFile)] }, exitCode: 127 };
  }

  private list(): CommandOutcome {
    const width = Math.max(...this.files.names().map((name) => name.length), 4) + 2;
    return {
      lines: this.files.list().map((file) => ({
        kind: "stdout",
        text: `${file.name.padEnd(width)}${formatSize(file.bytes.length).padStart(9)}  ${identify(file.bytes).summary}`,
      })),
    };
  }

  private describe(args: string[]): CommandOutcome {
    if (args.length === 0) return { lines: [{ kind: "error", text: "Usage: file <file>..." }], exitCode: 1 };
    const out: OutputLine[] = [];
    let explanation: Explanation | undefined;
    for (const name of args) {
      const file = this.files.get(name);
      if (file === undefined) {
        out.push({ kind: "error", text: `${name}: cannot open (No such file)` });
        continue;
      }
      const identity = identify(file.bytes);
      out.push({ kind: "stdout", text: `${name}: ${identity.summary}` });
      explanation = { kind: "file", name, identity };
    }
    return explanation === undefined ? { lines: out } : { lines: out, explanation };
  }

  private cat(args: string[]): CommandOutcome {
    const [name] = args;
    const file = name === undefined ? undefined : this.files.get(name);
    if (name === undefined || file === undefined)
      return { lines: [{ kind: "error", text: `cat: ${name ?? "missing file name"}: No such file` }], exitCode: 1 };
    if (identify(file.bytes).kind !== "text")
      return { lines: [{ kind: "error", text: `cat: ${name}: binary file, try objdump -s ${name}` }], exitCode: 1 };
    return { lines: lines("stdout", new TextDecoder().decode(file.bytes)) };
  }
}
