import type { Identity } from "../core/identify";
import type { RunResult, ToolName } from "../core/runner";
import { ERROR_HINTS, type ErrorHint, type Hint } from "./knowledge";
import { parseNm, parseObjdump, type NmFile, type ObjdumpFile } from "./parse";

export type Explanation =
  | { kind: "nm"; files: NmFile[]; errors: Hint[] }
  | { kind: "objdump"; files: ObjdumpFile[]; headers: boolean; contents: boolean; errors: Hint[] }
  | { kind: "file"; name: string; identity: Identity }
  | { kind: "errors"; errors: Hint[] };

// "my_nm: notes.txt: file format not recognized", "my_objdump: 'missing_file': No such file"
const ERROR_LINE = /^[^:]+: '?([^':]+)'?: /;

function resolve(rule: ErrorHint, file: string | undefined): Hint {
  const next = typeof rule.next === "string" ? rule.next : file === undefined ? undefined : rule.next(file);
  return next === undefined ? { title: rule.title, detail: rule.detail } : { title: rule.title, detail: rule.detail, next };
}

/** One hint per kind of error, aimed at the first file that raised it. */
function hintsFor(stderr: string): Hint[] {
  const hints = new Map<ErrorHint, Hint>();
  for (const line of stderr.split("\n")) {
    const rule = ERROR_HINTS.find((hint) => hint.match.test(line));
    if (rule !== undefined && !hints.has(rule)) hints.set(rule, resolve(rule, ERROR_LINE.exec(line)?.[1]));
  }
  return [...hints.values()];
}

export function explainRun(tool: ToolName, args: string[], result: RunResult): Explanation {
  const errors = hintsFor(result.stderr);
  if (tool === "nm") {
    const files = parseNm(result.stdout);
    const [only] = files;
    const target = args.find((arg) => !arg.startsWith("-")) ?? "a.out";
    if (files.length === 1 && only !== undefined && only.name === null) only.name = target;
    return files.length > 0 ? { kind: "nm", files, errors } : { kind: "errors", errors };
  }
  const files = parseObjdump(result.stdout);
  if (files.length === 0) return { kind: "errors", errors };
  const shortFlags = args.filter((arg) => /^-[^-]/.test(arg)).join("");
  return {
    kind: "objdump",
    files,
    headers: shortFlags.includes("f") || args.includes("--file-headers"),
    contents: shortFlags.includes("s") || args.includes("--full-contents"),
    errors,
  };
}
