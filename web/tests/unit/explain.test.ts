import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { identify } from "../../src/core/identify";
import { explainRun } from "../../src/explain/model";
import { parseNm, parseObjdump } from "../../src/explain/parse";
import { colorize } from "../../src/ui/colorize";

const golden = (name: string) => readFileSync(new URL(`../../../tests/golden/${name}`, import.meta.url), "utf8");
const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`../../../tests/fixtures/bin/${name}`, import.meta.url)));

describe("parseNm", () => {
  it("reads every symbol of symbols.o", () => {
    const [file] = parseNm(golden("nm_symbols_o.out"));
    expect(file?.name).toBeNull();
    expect(file?.symbols).toHaveLength(19);
    expect(file?.symbols).toContainEqual({ address: null, type: "U", name: "undefined_function" });
    expect(file?.symbols).toContainEqual({ address: "0000000000001234", type: "A", name: "absolute_symbol" });
  });

  it("groups the symbols of each archive member", () => {
    const files = parseNm(golden("nm_libgreet_a.out"));
    expect(files.map((file) => file.name)).toEqual(["greet.o", "farewell.o"]);
  });
});

describe("parseObjdump", () => {
  it("reads headers and sections of two files", () => {
    const files = parseObjdump(golden("od_fs_two.out"));
    expect(files.map((file) => file.name)).toEqual(["greet.o", "farewell.o"]);
    expect(files[0]?.flags).toEqual(["HAS_RELOC", "HAS_SYMS"]);
    expect(files[0]?.architecture).toBe("i386:x86-64");
    expect(files[0]?.sections.map((section) => section.name)).toContain(".rodata");
    expect(files[0]?.sections.find((section) => section.name === ".text")?.bytes).toBe(75);
  });

  it("remembers the archive a member comes from", () => {
    const files = parseObjdump(golden("od_f_libgreet_a.out"));
    expect(files.every((file) => file.archive === "libgreet.a")).toBe(true);
  });
});

describe("explainRun", () => {
  it("explains a missing symbol table", () => {
    const explanation = explainRun("nm", ["hello_stripped"], { stdout: "", stderr: golden("nm_hello_stripped.err"), exitCode: 0, durationMs: 1 });
    expect(explanation.kind).toBe("errors");
    expect(explanation.kind === "errors" && explanation.errors[0]?.title).toBe("No symbol table");
  });

  it("knows which objdump switches were given", () => {
    const explanation = explainRun("objdump", ["-sf", "greet.o"], { stdout: golden("od_fs_two.out"), stderr: "", exitCode: 0, durationMs: 1 });
    expect(explanation.kind === "objdump" && explanation.headers && explanation.contents).toBe(true);
  });
});

describe("identify", () => {
  it("recognises executables, objects, archives and text", () => {
    expect(identify(fixture("hello")).summary).toBe("ELF 64-bit LSB shared object, x86-64, with symbol table");
    expect(identify(fixture("hello32")).elf?.bits).toBe(32);
    expect(identify(fixture("hello_stripped")).elf?.hasSymbolTable).toBe(false);
    expect(identify(fixture("greet.o")).elf?.type).toBe("relocatable");
    expect(identify(fixture("libgreet.a")).summary).toContain("2 members");
    expect(identify(fixture("notes.txt")).kind).toBe("text");
    expect(identify(fixture("truncated_header")).kind).toBe("data");
  });
});

describe("colorize", () => {
  it("styles an nm line by symbol family", () => {
    const segments = colorize({ kind: "stdout", tool: "nm", text: "0000000000001139 T main" });
    expect(segments.map((segment) => segment.className)).toEqual(["t-dim", undefined, "t-type t-type--text", undefined, "t-name"]);
  });

  it("keeps hostile names as plain text", () => {
    const text = "                 U <img src=x onerror=alert(1)>";
    const segments = colorize({ kind: "stdout", tool: "nm", text });
    expect(segments.map((segment) => segment.text).join("")).toBe(text);
  });

  it("styles the hexadecimal dump", () => {
    const line = " 0000 776f726c 64004865 6c6c6f2c 20257321  world.Hello, %s!";
    const segments = colorize({ kind: "stdout", tool: "objdump", text: line });
    expect(segments.map((segment) => segment.text).join("")).toBe(line);
    expect(segments.at(-1)?.className).toBe("t-ascii");
  });
});
