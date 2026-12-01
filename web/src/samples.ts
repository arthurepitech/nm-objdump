/** Files shipped with the demo, built from tests/fixtures/src with GCC 12 on Debian. */
export const SAMPLES: { name: string; description: string }[] = [
  { name: "hello", description: "64 bit executable (PIE), with symbols" },
  { name: "hello32", description: "the same program, 32 bit (i386)" },
  { name: "hello_stripped", description: "executable without symbol table" },
  { name: "greet.o", description: "object file, before linking" },
  { name: "symbols.o", description: "one symbol of each nm type" },
  { name: "libgreet.so", description: "shared library" },
  { name: "libgreet.a", description: "static library: two objects" },
  { name: "notes.txt", description: "text, not an ELF file" },
  { name: "truncated_sections", description: "executable cut in the middle" },
  { name: "hello.c", description: "source of hello" },
  { name: "greet.c", description: "source of greet.o and libgreet" },
  { name: "symbols.c", description: "source of symbols.o" },
];

export const SUGGESTIONS = [
  "nm hello",
  "nm symbols.o",
  "objdump -f hello32",
  "objdump -s greet.o",
  "nm libgreet.a",
  "file hello_stripped",
  "nm truncated_sections",
  "cat symbols.c",
];
