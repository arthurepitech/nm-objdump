import type { Identity } from "../core/identify";
import type { RunResult, ToolName } from "../core/runner";
import { ERROR_HINTS, type ErrorHint } from "./knowledge";
import { parseNm, parseObjdump, type NmFile, type ObjdumpFile } from "./parse";

export type Explanation =
  | { kind: "nm"; files: NmFile[]; errors: ErrorHint[] }
  | { kind: "objdump"; files: ObjdumpFile[]; headers: boolean; contents: boolean; errors: ErrorHint[] }
  | { kind: "file"; name: string; identity: Identity }
  | { kind: "errors"; tool: ToolName; errors: ErrorHint[] };

function hintsFor(stderr: string): ErrorHint[] {
  return ERROR_HINTS.filter((hint) => hint.match.test(stderr));
}

export function explainRun(tool: ToolName, args: string[], result: RunResult): Explanation {
  const errors = hintsFor(result.stderr);
  if (tool === "nm") {
    const files = parseNm(result.stdout);
    const [only] = files;
    const target = args.find((arg) => !arg.startsWith("-")) ?? "a.out";
    if (files.length === 1 && only !== undefined && only.name === null) only.name = target;
    return files.length > 0 ? { kind: "nm", files, errors } : { kind: "errors", tool, errors };
  }
  const files = parseObjdump(result.stdout);
  if (files.length === 0) return { kind: "errors", tool, errors };
  const shortFlags = args.filter((arg) => /^-[^-]/.test(arg)).join("");
  return {
    kind: "objdump",
    files,
    headers: shortFlags.includes("f") || args.includes("--file-headers"),
    contents: shortFlags.includes("s") || args.includes("--full-contents"),
    errors,
  };
}
