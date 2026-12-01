"""Tests of ci/check_subject.py. The last ones read the binaries, once built on x86-64 Linux.

Usage: python3 -m unittest discover -s tests/ci
"""

from __future__ import annotations

import importlib.util
import os
import platform
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location(
    "check_subject", ROOT / "ci" / "check_subject.py"
)
assert SPEC is not None and SPEC.loader is not None
check_subject = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(check_subject)

ON_LINUX_X86_64 = platform.system() == "Linux" and platform.machine() == "x86_64"
BUILT = all((ROOT / name).is_file() for name in check_subject.BINARIES)


class ClassifyTest(unittest.TestCase):
    forbidden = check_subject.forbidden_patterns()

    def verdict(self, name: str) -> bool | None:
        function = check_subject.classify(name, "libc.so.6", self.forbidden)
        return None if function is None else function["authorized"]

    def test_refuses_every_way_of_running_a_program(self) -> None:
        for name in ("execve", "execvpe", "fexecve", "system", "popen", "wordexp"):
            self.assertIs(self.verdict(name), False, name)
        for name in ("posix_spawnp", "fork", "vfork", "clone", "syscall", "dlsym"):
            self.assertIs(self.verdict(name), False, name)

    def test_allows_the_rest_of_the_c_library(self) -> None:
        for name in ("printf", "fprintf", "qsort", "memchr", "systemd_like", "forkful"):
            self.assertIs(self.verdict(name), True, name)

    def test_keeps_the_names_nm_prints(self) -> None:
        function = check_subject.classify("__printf_chk", "libc.so.6", self.forbidden)
        self.assertEqual(
            function,
            {"name": "__printf_chk", "library": "libc.so.6", "authorized": True},
        )

    def test_lists_the_start_up_symbols_apart(self) -> None:
        for name in ("__libc_start_main", "__gmon_start__", "__stack_chk_fail"):
            self.assertIsNone(self.verdict(name), name)


class ParseImportTest(unittest.TestCase):
    def test_reads_the_name_and_the_library_of_its_version(self) -> None:
        parse = check_subject.parse_import
        self.assertEqual(
            parse("                 U fprintf@GLIBC_2.2.5"), ("fprintf", "libc.so.6")
        )
        self.assertEqual(
            parse("                 w __gmon_start__"), ("__gmon_start__", "")
        )
        self.assertIsNone(parse(""))


@unittest.skipUnless(ON_LINUX_X86_64 and BUILT, "needs my_nm and my_objdump built")
class BinariesTest(unittest.TestCase):
    def test_every_import_is_authorized(self) -> None:
        forbidden = check_subject.forbidden_patterns()
        for name in check_subject.BINARIES:
            binary = check_subject.inspect(ROOT / name, forbidden)
            self.assertTrue(binary["functions"])
            self.assertTrue(all(entry["authorized"] for entry in binary["functions"]))

    @unittest.skipUnless(
        os.environ.get("CHECK_IMAGE"), "only in the pinned Debian image"
    )
    def test_debian_builds_without_fortified_calls(self) -> None:
        for name in check_subject.BINARIES:
            imported = [entry for entry, _ in check_subject.imports(ROOT / name)]
            self.assertIn("printf", imported)
            self.assertFalse([entry for entry in imported if entry.endswith("_chk")])


if __name__ == "__main__":
    unittest.main()
