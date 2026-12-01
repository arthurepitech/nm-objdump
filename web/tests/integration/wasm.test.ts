import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runTool, type ToolLoader } from "../../src/core/runner";
import type { VirtualFile } from "../../src/core/vfs";

/**
 * The WebAssembly builds must print exactly what GNU binutils prints: every case of
 * tests/cases.txt runs here against the recorded golden outputs.
 */
const root = new URL("../../../tests/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));

const loader: ToolLoader = async (tool) => ({
  factory: (await import(`../../src/wasm/my_${tool}.mjs`)).default,
  wasmBinary: readFileSync(new URL(`../../src/wasm/my_${tool}.wasm`, import.meta.url)),
});

const cases = read("cases.txt")
  .toString()
  .split("\n")
  .filter((line) => line !== "" && !line.startsWith("#"))
  .map((line) => line.split("|") as [string, "nm" | "objdump", string]);

const fixtures: VirtualFile[] = cases
  .flatMap(([, , args]) => args.split(" "))
  .filter((arg, index, all) => !arg.startsWith("-") && arg !== "missing_file" && all.indexOf(arg) === index)
  .map((name) => ({ name, bytes: new Uint8Array(read(`fixtures/bin/${name}`)), origin: "sample" }));

describe("WebAssembly builds against GNU binutils", () => {
  it.each(cases)("%s", async (name, tool, args) => {
    const result = await runTool(loader, tool, args.split(" "), fixtures);
    expect(result.stdout).toBe(read(`golden/${name}.out`).toString());
    expect(result.stderr.replaceAll(`my_${tool}: `, `${tool}: `)).toBe(read(`golden/${name}.err`).toString());
    // Where GNU fails (status 1), the subject requires 84.
    const gnuFailed = read(`golden/${name}.code`).toString().trim() !== "0";
    expect(result.exitCode).toBe(gnuFailed ? 84 : 0);
  });
});
