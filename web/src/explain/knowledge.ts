/** Short, accurate explanations shown next to the outputs. */

export interface SymbolTypeInfo {
  title: string;
  detail: string;
  family: "text" | "data" | "rodata" | "bss" | "undefined" | "weak" | "special" | "debug";
}

const LETTERS: Record<string, SymbolTypeInfo> = {
  T: { title: "Code", detail: "A function in .text, visible to other files.", family: "text" },
  t: { title: "Local code", detail: "A function in .text, private to this file (static).", family: "text" },
  D: { title: "Data", detail: "An initialized global variable, in a writable section such as .data.", family: "data" },
  d: { title: "Local data", detail: "Initialized data private to this file, or linker data like _DYNAMIC.", family: "data" },
  B: { title: "BSS", detail: "A global variable without initial value: it takes no space in the file, only in memory.", family: "bss" },
  b: { title: "Local BSS", detail: "A static variable without initial value.", family: "bss" },
  R: { title: "Read only data", detail: "A global constant, for example in .rodata.", family: "rodata" },
  r: { title: "Local read only data", detail: "A constant private to this file, or a read only table.", family: "rodata" },
  U: { title: "Undefined", detail: "Used here, defined elsewhere: the linker or the dynamic loader must find it.", family: "undefined" },
  w: { title: "Weak undefined", detail: "Optional: the program still links when nobody defines it, and its address is then zero.", family: "weak" },
  v: { title: "Weak undefined object", detail: "An optional variable that may not exist at run time.", family: "weak" },
  W: { title: "Weak", detail: "A default definition that a normal (strong) definition elsewhere can replace.", family: "weak" },
  V: { title: "Weak object", detail: "A weak variable: a strong definition elsewhere takes priority.", family: "weak" },
  A: { title: "Absolute", detail: "A fixed value that does not move when the program is relocated.", family: "special" },
  a: { title: "Local absolute", detail: "A fixed value, private to this file.", family: "special" },
  C: { title: "Common", detail: "An uninitialized global that several files may declare; the linker merges them. The value shown is its alignment.", family: "special" },
  i: { title: "Indirect function", detail: "A GNU ifunc: a resolver picks the implementation when the program starts, for example the best memcpy for the CPU.", family: "special" },
  u: { title: "Unique global", detail: "A GNU extension: one copy in the whole process, even across libraries.", family: "special" },
  N: { title: "Debug", detail: "A symbol in a debugging section.", family: "debug" },
  n: { title: "Non allocated", detail: "A symbol in a section that is not loaded in memory.", family: "debug" },
};

export function symbolTypeInfo(letter: string): SymbolTypeInfo {
  return LETTERS[letter] ?? { title: "Unknown", detail: "A symbol nm cannot classify.", family: "special" };
}

export const FLAG_MEANINGS: Record<string, string> = {
  HAS_RELOC: "Has relocations: addresses still to be fixed by the linker.",
  EXEC_P: "An executable at a fixed address (not position independent).",
  HAS_SYMS: "Has a symbol table (static, dynamic, or both).",
  DYNAMIC: "A shared object: a library, or a position independent executable (PIE).",
  D_PAGED: "Has program headers: the kernel can map it in memory page by page.",
  HAS_LINENO: "Has line number information.",
  HAS_DEBUG: "Has debugging information.",
  HAS_LOCALS: "Has local symbols.",
  WP_TEXT: "Its code is write protected.",
};

const SECTIONS: Record<string, string> = {
  ".text": "The machine code of the program.",
  ".rodata": "Constants and string literals.",
  ".data": "Global and static variables with an initial value.",
  ".bss": "Variables without initial value: no bytes in the file.",
  ".tdata": "Initial values of thread local variables.",
  ".interp": "Path of the dynamic loader that starts the program.",
  ".dynsym": "Symbols needed at run time by the dynamic loader.",
  ".dynstr": "Names used by .dynsym and by the list of needed libraries.",
  ".dynamic": "The table the dynamic loader reads: needed libraries, relocations, init functions...",
  ".rela.dyn": "Relocations the loader applies when the program starts.",
  ".rela.plt": "Relocations of the functions resolved lazily through the PLT.",
  ".rel.dyn": "Relocations the loader applies when the program starts (32 bit format).",
  ".rel.plt": "Relocations of the PLT entries (32 bit format).",
  ".plt": "Procedure Linkage Table: small stubs that jump to library functions.",
  ".plt.got": "PLT stubs that go straight through the GOT.",
  ".got": "Global Offset Table: addresses filled in by the loader.",
  ".got.plt": "GOT entries used by the PLT stubs.",
  ".init": "Code run before main.",
  ".fini": "Code run after main returns.",
  ".init_array": "Pointers to constructors called before main.",
  ".fini_array": "Pointers to destructors called at exit.",
  ".eh_frame": "Unwinding tables, used by debuggers and C++ exceptions.",
  ".eh_frame_hdr": "Index of .eh_frame for fast lookups.",
  ".comment": "The compiler version that built the file.",
  ".gnu.hash": "Hash table that speeds up symbol lookup at run time.",
  ".gnu.version": "Version of each dynamic symbol.",
  ".gnu.version_r": "Library versions this file needs, for example GLIBC_2.34.",
  ".note.gnu.build-id": "A unique identifier of this build.",
  ".note.gnu.property": "Properties such as the CPU security features used.",
  ".note.ABI-tag": "The operating system and minimum kernel version.",
};

export function sectionMeaning(name: string): string {
  return SECTIONS[name] ?? "A section without a standard role.";
}

/** The exit status the subject requires on any error, where GNU nm and objdump return 1. */
const SUBJECT_ERROR_STATUS = 84;

/** Why an exit status differs from GNU, when it does. */
export function exitNote(code: number): string | null {
  return code === SUBJECT_ERROR_STATUS ? "the subject's error status, GNU returns 1" : null;
}

/** An error explained in plain words, with the command to try next when there is one. */
export interface Hint {
  title: string;
  detail: string;
  next?: string;
}

/** What the shell says when the first word is not one of its commands. */
export function unknownCommandHint(command: string, isFile: boolean): Hint {
  if (isFile)
    return {
      title: "A file, not a command",
      detail: "Start with a tool, then the file name: nm lists its symbols, objdump -f reads its header.",
      next: `nm ${command}`,
    };
  return {
    title: "Unknown command",
    detail: "This terminal runs my_nm and my_objdump, plus a few helpers to list and read the files. The help command lists them all.",
    next: "help",
  };
}

/** A rule that recognises an error message and says what to do next. */
export interface ErrorHint {
  match: RegExp;
  title: string;
  detail: string;
  /** The command to try next: fixed, or built from the file named in the message. */
  next: string | ((file: string) => string);
}

export const ERROR_HINTS: ErrorHint[] = [
  {
    match: /file format not recognized/,
    title: "Not a valid ELF file",
    detail:
      "Either this is not an ELF file, or it is damaged. Before reading anything, the tools check the magic number, the class, and that every header and section fits inside the file. A truncated or corrupted file is refused instead of read out of bounds.",
    next: (file) => `file ${file}`,
  },
  {
    match: /No such file/,
    title: "File not found",
    detail: "List the files available, or open one of yours: it stays in your browser.",
    next: "ls",
  },
  {
    match: /no symbols/,
    title: "No symbol table",
    detail:
      "The file has no .symtab section: it was stripped to make it smaller. The program still runs, because the loader uses .dynsym, which strip keeps. Its header can still be read.",
    next: (file) => `objdump -f ${file}`,
  },
  {
    match: /invalid option|unrecognized option|Usage/,
    title: "Options",
    detail: "my_objdump knows -f (file header) and -s (contents of the sections), together or separately. my_nm takes file names only.",
    next: "objdump -f hello",
  },
  {
    match: /malformed archive/,
    title: "Damaged archive",
    detail: "A member header of this static library is inconsistent with the size of the file.",
    next: "nm libgreet.a",
  },
];
