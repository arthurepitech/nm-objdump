#!/usr/bin/env python3
"""Checks the delivered binaries against the subject's rules and writes functions.json.

Usage: ci/check_subject.py OUTPUT.json

- builds my_nm and my_objdump with the project's Makefile, rule by rule: nm, objdump and
  all must build what they name, clean and fclean must clean, re must rebuild (a dry run
  is not enough: "make nm" succeeds on the nm/ directory alone);
- nm -u: no imported function may match a pattern of subject/forbidden-functions.txt (the
  subject forbids exec*, system and anything that could run nm or objdump); the symbols of
  the compiler and of the C start-up code are listed apart.

Runs on x86-64 Linux, where the binaries are delivered: CI runs it inside the pinned Debian
image of ci/subject.Dockerfile (ci/check_in_debian.sh), whose name it records. The names are
the ones nm prints: a fortifying compiler would show __printf_chk, never renamed here. The
exit status is 1 on any violation, so CI fails; the JSON says what was seen, for the site.
"""

from __future__ import annotations

import fnmatch
import json
import os
import platform
import re
import subprocess
import sys
from pathlib import Path
from typing import TypedDict

ROOT = Path(__file__).resolve().parent.parent
BINARIES = ("my_nm", "my_objdump")
STARTUP = {
    "__libc_start_main",
    "__gmon_start__",
    "__cxa_finalize",
    "__stack_chk_fail",
    "_ITM_deregisterTMCloneTable",
    "_ITM_registerTMCloneTable",
}
VERSIONED = re.compile(r"^(?P<name>[^@\s]+)(?:@+(?P<version>\S+))?$")
LIBRARY_OF_VERSION = {"GLIBC": "libc.so.6"}


class Function(TypedDict):
    name: str
    library: str
    authorized: bool


class Binary(TypedDict):
    binary: str
    libraries: list[str]
    functions: list[Function]
    startup: list[str]


def run(command: list[str]) -> str:
    return subprocess.run(
        command, cwd=ROOT, capture_output=True, text=True, check=True
    ).stdout


def forbidden_patterns() -> list[str]:
    lines = (ROOT / "subject" / "forbidden-functions.txt").read_text().splitlines()
    return [line.strip() for line in lines if line.strip() and not line.startswith("#")]


def make(rule: str, *expected: str) -> bool:
    """Runs one rule and tells whether exactly the expected binaries exist afterwards."""
    done = subprocess.run(["make", rule], cwd=ROOT, capture_output=True, check=False)
    present = {name for name in BINARIES if (ROOT / name).is_file()}
    return done.returncode == 0 and present == set(expected)


def check_makefile() -> dict[str, bool]:
    nm, objdump = BINARIES
    rules = {"fclean": make("fclean"), "nm": make("nm", nm)}
    rules["objdump"] = make("objdump", nm, objdump)
    rules["clean"] = make("clean", nm, objdump)
    rules["fclean"] = rules["fclean"] and make("fclean")
    rules["all"] = make("all", nm, objdump)
    rules["re"] = make("re", nm, objdump)
    return rules


def needed(binary: Path) -> list[str]:
    return re.findall(
        r"\(NEEDED\)\s+Shared library: \[([^\]]+)\]",
        run(["readelf", "-d", str(binary)]),
    )


def parse_import(line: str) -> tuple[str, str] | None:
    """One line of nm -u: the symbol, as printed, and the library its version names."""
    parts = line.split()
    match = VERSIONED.match(parts[-1]) if parts else None
    if match is None:
        return None
    version = match.group("version") or ""
    return match.group("name"), LIBRARY_OF_VERSION.get(version.split("_")[0], "")


def imports(binary: Path) -> list[tuple[str, str]]:
    output = run(["nm", "-u", "--with-symbol-versions", str(binary)])
    found = {parse_import(line) for line in output.splitlines()}
    return sorted(entry for entry in found if entry is not None)


def classify(name: str, library: str, forbidden: list[str]) -> Function | None:
    """None for a start-up symbol, else the function with its verdict."""
    if name in STARTUP:
        return None
    refused = any(fnmatch.fnmatchcase(name, pattern) for pattern in forbidden)
    return {"name": name, "library": library, "authorized": not refused}


def inspect(binary: Path, forbidden: list[str]) -> Binary:
    functions: list[Function] = []
    startup = []
    for name, library in imports(binary):
        function = classify(name, library, forbidden)
        if function is None:
            startup.append(name)
        else:
            functions.append(function)
    return {
        "binary": binary.name,
        "libraries": needed(binary),
        "functions": functions,
        "startup": startup,
    }


def violations(rules: dict[str, bool], binaries: list[Binary]) -> list[str]:
    found = [f"Makefile rule {rule}" for rule, works in rules.items() if not works]
    return found + [
        f"{binary['binary']}: function {function['name']}"
        for binary in binaries
        for function in binary["functions"]
        if not function["authorized"]
    ]


def environment() -> dict[str, str]:
    """Where the check ran, for the site: commit, operating system, compiler and image."""
    system = platform.freedesktop_os_release().get("PRETTY_NAME", "")
    commit = os.environ.get("GITHUB_SHA") or run(["git", "rev-parse", "HEAD"]).strip()
    return {
        "commit": commit,
        "runner": f"{platform.system()} {platform.machine()}, {system}",
        "compiler": run([os.environ.get("CC", "cc"), "--version"]).splitlines()[0],
        "image": os.environ.get("CHECK_IMAGE", ""),
    }


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: check_subject.py OUTPUT.json")
    if platform.system() != "Linux" or platform.machine() != "x86_64":
        sys.exit("check_subject.py: the binaries are delivered for x86-64 Linux")
    rules = check_makefile()
    forbidden = forbidden_patterns()
    binaries = [inspect(ROOT / name, forbidden) for name in BINARIES]
    failures = violations(rules, binaries)
    report = {
        **environment(),
        "forbidden": forbidden,
        "makefile": rules,
        "binaries": binaries,
        "passed": not failures,
    }
    Path(sys.argv[1]).write_text(json.dumps(report, indent=2) + "\n")
    for binary in binaries:
        names = [function["name"] for function in binary["functions"]]
        print(f"{binary['binary']}: {len(names)} functions imported: {' '.join(names)}")
    for failure in failures:
        print(f"NOT ALLOWED BY THE SUBJECT: {failure}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
