import type { VirtualFile } from "./vfs";

export type ToolName = "nm" | "objdump";

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
}

interface EmscriptenFs {
  mkdir(path: string): void;
  chdir(path: string): void;
  writeFile(path: string, data: Uint8Array): void;
}

interface EmscriptenModule {
  FS: EmscriptenFs;
  callMain(args: string[]): number;
}

export interface ModuleOptions {
  wasmBinary: ArrayBuffer | Uint8Array;
  print: (line: string) => void;
  printErr: (line: string) => void;
  onExit: (code: number) => void;
}

export type ModuleFactory = (options: ModuleOptions) => Promise<EmscriptenModule>;

export interface LoadedTool {
  factory: ModuleFactory;
  wasmBinary: ArrayBuffer | Uint8Array;
}

export type ToolLoader = (tool: ToolName) => Promise<LoadedTool>;

export const WORKING_DIRECTORY = "/samples";

function exitStatus(error: unknown): number | null {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status: unknown }).status;
    if (typeof status === "number") return status;
  }
  return null;
}

/**
 * Runs my_nm or my_objdump in a fresh WebAssembly instance, so that no state
 * survives between two commands, exactly like two runs of a real binary.
 */
export async function runTool(
  load: ToolLoader,
  tool: ToolName,
  args: string[],
  files: readonly VirtualFile[],
): Promise<RunResult> {
  const { factory, wasmBinary } = await load(tool);
  const out: string[] = [];
  const err: string[] = [];
  let exitCode: number | null = null;
  const started = performance.now();
  const module = await factory({
    wasmBinary,
    print: (line) => out.push(line),
    printErr: (line) => err.push(line),
    onExit: (code) => {
      exitCode = code;
    },
  });

  module.FS.mkdir(WORKING_DIRECTORY);
  module.FS.chdir(WORKING_DIRECTORY);
  for (const file of files) module.FS.writeFile(file.name, file.bytes);
  try {
    // callMain prepends the program name to the array it receives: give it a copy.
    const returned = module.callMain([...args]);
    exitCode ??= returned;
  } catch (error) {
    const status = exitStatus(error);
    if (status === null) throw error;
    exitCode ??= status;
  }
  return {
    stdout: out.length > 0 ? `${out.join("\n")}\n` : "",
    stderr: err.length > 0 ? `${err.join("\n")}\n` : "",
    exitCode: exitCode ?? 0,
    durationMs: performance.now() - started,
  };
}
