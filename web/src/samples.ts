type SampleGroup = "binaries" | "edge" | "sources";

/** Files shipped with the demo, built from tests/fixtures/src with GCC 12 on Debian. */
export const SAMPLES: { name: string; description: string; group: SampleGroup }[] = [
  { name: "hello", description: "64 bit executable (PIE), with symbols", group: "binaries" },
  { name: "hello32", description: "the same program, 32 bit (i386)", group: "binaries" },
  { name: "hello_stripped", description: "executable without symbol table", group: "binaries" },
  { name: "greet.o", description: "object file, before linking", group: "binaries" },
  { name: "symbols.o", description: "one symbol of each nm type", group: "binaries" },
  { name: "libgreet.so", description: "shared library", group: "binaries" },
  { name: "libgreet.a", description: "static library: two objects", group: "binaries" },
  { name: "notes.txt", description: "text, not an ELF file", group: "edge" },
  { name: "truncated_sections", description: "executable cut in the middle", group: "edge" },
  { name: "hello.c", description: "source of hello", group: "sources" },
  { name: "greet.c", description: "source of greet.o and libgreet", group: "sources" },
  { name: "symbols.c", description: "source of symbols.o", group: "sources" },
];

export const SAMPLE_GROUPS: { id: SampleGroup; title: string }[] = [
  { id: "binaries", title: "Programs and libraries" },
  { id: "edge", title: "Files the tools must refuse" },
  { id: "sources", title: "C sources of the samples" },
];

/** The guided first steps: one plain goal each, and the command that answers it. */
export const STEPS: { title: string; detail: string; command: string }[] = [
  { title: "List what a program contains", detail: "Its functions and variables, with one letter for the kind of each.", command: "nm hello" },
  { title: "Read the file header", detail: "The processor it targets, 32 or 64 bit, and where execution starts.", command: "objdump -f hello32" },
  { title: "See the raw bytes", detail: "Each section in hexadecimal, next to the text it contains.", command: "objdump -s greet.o" },
  { title: "Give it a damaged file", detail: "A file cut in the middle is refused, never read out of bounds.", command: "nm truncated_sections" },
];
