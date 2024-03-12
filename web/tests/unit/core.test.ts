import { describe, expect, it } from "vitest";
import { complete } from "../../src/core/completion";
import { tokenize } from "../../src/core/tokenize";
import { safeFileName, VirtualFiles } from "../../src/core/vfs";

describe("tokenize", () => {
  it("splits on spaces and keeps quoted words together", () => {
    expect(tokenize(`objdump  -fs "my file" 'a b' c\\ d`)).toEqual({ ok: true, args: ["objdump", "-fs", "my file", "a b", "c d"] });
  });

  it("keeps an empty quoted argument", () => {
    expect(tokenize(`nm ""`)).toEqual({ ok: true, args: ["nm", ""] });
  });

  it("reports an unterminated quote", () => {
    expect(tokenize(`nm "hello`)).toEqual({ ok: false, error: 'missing closing "' });
  });
});

describe("complete", () => {
  const files = ["hello", "hello32", "greet.o"];

  it("completes a command, then a file name", () => {
    expect(complete("obj", ["objdump", "nm"], files).line).toBe("objdump ");
    expect(complete("nm gr", ["nm"], files).line).toBe("nm greet.o ");
  });

  it("stops at the common prefix when several files match", () => {
    expect(complete("nm hel", ["nm"], files)).toEqual({ line: "nm hello", candidates: ["hello", "hello32"] });
  });
});

describe("safeFileName", () => {
  it("keeps the base name only", () => {
    expect(safeFileName("/home/user/a.out")).toBe("a.out");
    expect(safeFileName("C:\\build\\lib.so")).toBe("lib.so");
  });

  it("never returns something that looks like an option or a hidden path", () => {
    expect(safeFileName("--help")).toBe("help");
    expect(safeFileName("../../etc/passwd")).toBe("passwd");
    expect(safeFileName("$(rm -rf).bin")).toBe("__rm_-rf_.bin");
    expect(safeFileName("...")).toBe("upload.bin");
  });
});

describe("VirtualFiles", () => {
  it("finds a free name for a second file with the same name", () => {
    const files = new VirtualFiles();
    files.add({ name: "a.out", bytes: new Uint8Array(), origin: "upload" });
    expect(files.freeName("a.out")).toBe("a.out.1");
  });
});
