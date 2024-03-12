/**
 * Reads functions.json, written by ci/check_subject.py on the compiled binaries, and decides
 * what the page may claim. Only a passing recording of the very commit the site is built
 * from counts as verified: anything else is said plainly, never shown as a success.
 */

export interface ImportedFunction {
  name: string;
  authorized: boolean;
  /** The binaries that import it: my_nm, my_objdump or both. */
  binaries: string[];
}

export interface Recording {
  commit: string;
  runner: string;
  compiler: string;
  /** The container image the binaries were built in, pinned by digest; empty when none. */
  image: string;
  binaries: string[];
  functions: ImportedFunction[];
  startup: string[];
  makefile: { rule: string; works: boolean }[];
  passed: boolean;
}

export type SubjectCheck =
  | { state: "missing" }
  | { state: "verified" | "failed" | "unknown-build"; recording: Recording }
  | { state: "other-commit"; recording: Recording; buildCommit: string };

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === "string";
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(isString);

interface BinaryRecord {
  binary: string;
  functions: { name: string; authorized: boolean }[];
  startup: string[];
}

function readBinary(value: unknown): BinaryRecord | null {
  if (!isObject(value) || !isString(value.binary) || !Array.isArray(value.functions) || !isStringArray(value.startup)) return null;
  const functions = value.functions.flatMap((entry: unknown) =>
    isObject(entry) && isString(entry.name) && typeof entry.authorized === "boolean" ? [{ name: entry.name, authorized: entry.authorized }] : [],
  );
  return functions.length === value.functions.length ? { binary: value.binary, functions, startup: value.startup } : null;
}

interface Header {
  commit: string;
  runner: string;
  compiler: string;
  image: unknown;
  binaries: unknown[];
  makefile: Json;
  passed: boolean;
}

function readHeader(raw: unknown): Header | null {
  if (!isObject(raw) || !isString(raw.commit) || !isString(raw.runner) || !isString(raw.compiler)) return null;
  if (!Array.isArray(raw.binaries) || !isObject(raw.makefile) || typeof raw.passed !== "boolean") return null;
  return { commit: raw.commit, runner: raw.runner, compiler: raw.compiler, image: raw.image, binaries: raw.binaries, makefile: raw.makefile, passed: raw.passed };
}

/** One entry per function, refused if any binary that imports it is refused. */
function mergeFunctions(binaries: BinaryRecord[]): ImportedFunction[] {
  const merged = new Map<string, ImportedFunction>();
  for (const { binary, functions } of binaries)
    for (const { name, authorized } of functions) {
      const known = merged.get(name) ?? { name, authorized: true, binaries: [] };
      merged.set(name, { name, authorized: known.authorized && authorized, binaries: [...known.binaries, binary] });
    }
  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Validates the JSON from CI. Anything malformed reads as no recording at all. */
export function parseRecording(raw: unknown): Recording | null {
  const header = readHeader(raw);
  if (header === null) return null;
  const binaries = header.binaries.map(readBinary).filter((binary): binary is BinaryRecord => binary !== null);
  if (binaries.length === 0 || binaries.length !== header.binaries.length) return null;
  return {
    commit: header.commit,
    runner: header.runner,
    compiler: header.compiler,
    image: isString(header.image) ? header.image : "",
    binaries: binaries.map((binary) => binary.binary),
    functions: mergeFunctions(binaries),
    startup: [...new Set(binaries.flatMap((binary) => binary.startup))].sort(),
    makefile: Object.entries(header.makefile).map(([rule, works]) => ({ rule, works: works === true })),
    passed: header.passed,
  };
}

/** Trusts neither the passed flag alone nor a recording of another commit. */
export function subjectCheck(raw: unknown, buildCommit: string | undefined): SubjectCheck {
  const recording = parseRecording(raw);
  if (recording === null) return { state: "missing" };
  const clean = recording.passed && recording.functions.every((entry) => entry.authorized) && recording.makefile.every((rule) => rule.works);
  if (!clean) return { state: "failed", recording };
  if (buildCommit === undefined || buildCommit === "") return { state: "unknown-build", recording };
  if (buildCommit !== recording.commit) return { state: "other-commit", recording, buildCommit };
  return { state: "verified", recording };
}

export function shortSha(commit: string): string {
  return commit.slice(0, 7);
}

/** "debian:bookworm (sha256:1d04200c2ece)": the name, and enough of the digest to compare. */
export function imageLabel(image: string): string {
  const [name, digest] = image.split("@");
  if (name === undefined || name === "") return "";
  return digest === undefined ? name : `${name} (${digest.slice(0, 19)})`;
}

/** "14 functions imported, all authorized by the subject", or how many are not. */
export function summary(recording: Recording): string {
  const total = recording.functions.length;
  const refused = recording.functions.filter((entry) => !entry.authorized).length;
  const imported = `${total} function${total === 1 ? "" : "s"} imported`;
  if (refused === 0) return `${imported}, all authorized by the subject`;
  return `${imported}, ${refused} not authorized by the subject`;
}

/** The patterns of subject/forbidden-functions.txt: one per line, # starts a comment. */
export function parsePatterns(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
}
