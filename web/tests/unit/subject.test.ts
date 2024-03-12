import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { imageLabel, parsePatterns, parseRecording, shortSha, subjectCheck, summary } from "../../src/subject/recording";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const IMAGE = "debian:bookworm@sha256:1d04200c2ece1d4d75a2a6f8e11ebce7d86a2ae28b34bb2c9cbb3ee9f4953e75";

/** A recording as ci/check_subject.py writes it, with optional changes. */
function recording(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    commit: COMMIT,
    runner: "Linux x86_64, Ubuntu 24.04.3 LTS",
    compiler: "cc (Debian 12.2.0-14+deb12u1) 12.2.0",
    image: IMAGE,
    forbidden: ["exec*", "system"],
    makefile: { fclean: true, nm: true, objdump: true, clean: true, all: true, re: true },
    binaries: [
      {
        binary: "my_nm",
        libraries: ["libc.so.6"],
        functions: [
          { name: "printf", library: "libc.so.6", authorized: true },
          { name: "fprintf", library: "libc.so.6", authorized: true },
        ],
        startup: ["__libc_start_main", "__gmon_start__"],
      },
      {
        binary: "my_objdump",
        libraries: ["libc.so.6"],
        functions: [{ name: "fprintf", library: "libc.so.6", authorized: true }],
        startup: ["__libc_start_main", "__cxa_finalize"],
      },
    ],
    passed: true,
    ...changes,
  };
}

describe("subjectCheck", () => {
  it("verifies only a passing recording of the commit the site is built from", () => {
    expect(subjectCheck(recording(), COMMIT).state).toBe("verified");
  });

  it("says so when the recording comes from another commit", () => {
    const check = subjectCheck(recording(), "fedcba9876543210fedcba9876543210fedcba98");
    expect(check).toMatchObject({ state: "other-commit", buildCommit: "fedcba9876543210fedcba9876543210fedcba98" });
  });

  it("cannot verify a site built outside CI, which does not know its commit", () => {
    expect(subjectCheck(recording(), undefined).state).toBe("unknown-build");
    expect(subjectCheck(recording(), "").state).toBe("unknown-build");
  });

  it("reports a failure the passed flag would hide", () => {
    const refused = recording({
      binaries: [{ binary: "my_nm", libraries: [], functions: [{ name: "system", library: "libc.so.6", authorized: false }], startup: [] }],
    });
    expect(subjectCheck(refused, COMMIT).state).toBe("failed");
    expect(subjectCheck(recording({ passed: false }), COMMIT).state).toBe("failed");
    expect(subjectCheck(recording({ makefile: { nm: false, all: true } }), COMMIT).state).toBe("failed");
  });

  it("treats a missing or malformed recording as no recording", () => {
    for (const raw of [undefined, null, "{}", [], {}, recording({ commit: 42 }), recording({ binaries: [] }), recording({ passed: "yes" })])
      expect(subjectCheck(raw, COMMIT).state).toBe("missing");
    const noVerdict = recording({ binaries: [{ binary: "my_nm", libraries: [], functions: [{ name: "puts" }], startup: [] }] });
    expect(subjectCheck(noVerdict, COMMIT).state).toBe("missing");
  });
});

describe("parseRecording", () => {
  it("merges the two binaries: each function once, with the binaries that import it", () => {
    const parsed = parseRecording(recording());
    expect(parsed?.functions).toEqual([
      { name: "fprintf", authorized: true, binaries: ["my_nm", "my_objdump"] },
      { name: "printf", authorized: true, binaries: ["my_nm"] },
    ]);
    expect(parsed?.startup).toEqual(["__cxa_finalize", "__gmon_start__", "__libc_start_main"]);
    expect(parsed?.binaries).toEqual(["my_nm", "my_objdump"]);
    expect(parsed?.makefile).toContainEqual({ rule: "nm", works: true });
    expect(parsed?.image).toBe(IMAGE);
  });

  it("reads a recording that names no image", () => {
    expect(parseRecording(recording({ image: "" }))?.image).toBe("");
    const unnamed = recording();
    delete unnamed.image;
    expect(parseRecording(unnamed)?.image).toBe("");
    expect(parseRecording(recording({ image: 42 }))?.image).toBe("");
  });

  it("marks a function refused when one binary is refused it", () => {
    const parsed = parseRecording(
      recording({
        binaries: [
          { binary: "my_nm", libraries: [], functions: [{ name: "popen", library: "", authorized: true }], startup: [] },
          { binary: "my_objdump", libraries: [], functions: [{ name: "popen", library: "", authorized: false }], startup: [] },
        ],
      }),
    );
    expect(parsed?.functions).toEqual([{ name: "popen", authorized: false, binaries: ["my_nm", "my_objdump"] }]);
  });
});

describe("summary", () => {
  it("counts the imported functions and says whether all are authorized", () => {
    const parsed = parseRecording(recording());
    expect(parsed && summary(parsed)).toBe("2 functions imported, all authorized by the subject");
    const one = parseRecording(recording({ binaries: [{ binary: "my_nm", libraries: [], functions: [{ name: "exit", library: "", authorized: true }], startup: [] }] }));
    expect(one && summary(one)).toBe("1 function imported, all authorized by the subject");
    const refused = parseRecording(recording({ binaries: [{ binary: "my_nm", libraries: [], functions: [{ name: "fork", library: "", authorized: false }], startup: [] }] }));
    expect(refused && summary(refused)).toBe("1 function imported, 1 not authorized by the subject");
  });

  it("shortens a commit like git does", () => {
    expect(shortSha(COMMIT)).toBe("0123456");
  });

  it("names the image, with enough of its digest to compare", () => {
    expect(imageLabel(IMAGE)).toBe("debian:bookworm (sha256:1d04200c2ece)");
    expect(imageLabel("debian:bookworm")).toBe("debian:bookworm");
    expect(imageLabel("")).toBe("");
  });
});

describe("parsePatterns", () => {
  it("skips comments and blank lines", () => {
    expect(parsePatterns("# rule\nexec*\n\n  system  \n# end\n")).toEqual(["exec*", "system"]);
  });

  it("reads the list the CI check uses", () => {
    const text = readFileSync(new URL("../../../subject/forbidden-functions.txt", import.meta.url), "utf8");
    expect(parsePatterns(text)).toEqual(expect.arrayContaining(["exec*", "system", "popen", "posix_spawn*", "fork", "vfork", "clone"]));
  });
});
