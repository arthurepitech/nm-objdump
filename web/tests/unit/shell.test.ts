import { describe, expect, it } from "vitest";
import type { ToolLoader } from "../../src/core/runner";
import { Shell } from "../../src/core/shell";
import { VirtualFiles } from "../../src/core/vfs";

const text = (value: string) => new TextEncoder().encode(value);

function shellWith(stdout: string): { shell: Shell; calls: string[][] } {
  const calls: string[][] = [];
  const loader: ToolLoader = async () => ({
    wasmBinary: new Uint8Array(),
    factory: async (options) => ({
      FS: { mkdir: () => undefined, chdir: () => undefined, writeFile: () => undefined },
      callMain: (args: string[]) => {
        args.unshift("./this.program");
        calls.push(args);
        for (const line of stdout.split("\n").filter(Boolean)) options.print(line);
        return 0;
      },
    }),
  });
  const files = new VirtualFiles();
  files.add({ name: "notes.txt", bytes: text("hello\nworld\n"), origin: "sample" });
  files.add({ name: "bin", bytes: new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0]), origin: "sample" });
  return { shell: new Shell(files, loader), calls };
}

describe("Shell", () => {
  it("passes the arguments to the tool and explains its output", async () => {
    const { shell, calls } = shellWith("0000000000001139 T main\n");
    const outcome = await shell.execute("my_nm bin");
    expect(calls).toEqual([["./this.program", "bin"]]);
    expect(outcome.explanation?.kind === "nm" && outcome.explanation.files[0]?.name).toBe("bin");
    expect(outcome.lines).toEqual([{ kind: "stdout", text: "0000000000001139 T main", tool: "nm" }]);
    expect(outcome.explanation?.kind).toBe("nm");
    expect(outcome.exitCode).toBe(0);
  });

  it("prints text files and refuses binaries", async () => {
    const { shell } = shellWith("");
    expect((await shell.execute("cat notes.txt")).lines.map((line) => line.text)).toEqual(["hello", "world"]);
    expect((await shell.execute("cat bin")).lines[0]?.kind).toBe("error");
  });

  it("lists files and reports unknown commands", async () => {
    const { shell } = shellWith("");
    expect((await shell.execute("ls")).lines).toHaveLength(2);
    const unknown = await shell.execute("rm -rf /");
    expect(unknown.lines[0]?.text).toBe("rm: command not found (type help)");
    expect(unknown.exitCode).toBe(127);
    expect(unknown.explanation).toEqual({ kind: "errors", errors: [{ title: "Unknown command", detail: expect.any(String), next: "help" }] });
  });

  it("suggests a tool when a file name is typed alone", async () => {
    const { shell } = shellWith("");
    const outcome = await shell.execute("notes.txt");
    expect(outcome.lines[0]?.text).toContain("this is a file, not a command");
    expect(outcome.explanation?.kind === "errors" && outcome.explanation.errors[0]?.next).toBe("nm notes.txt");
  });

  it("clears the screen", async () => {
    const { shell } = shellWith("");
    expect((await shell.execute("clear")).clear).toBe(true);
  });
});
