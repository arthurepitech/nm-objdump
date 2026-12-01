# nm and objdump

Reimplementations of the GNU `nm` and `objdump -fs` tools in C11, without any dependency.
They read ELF files (32 and 64 bit) and static libraries, and print exactly what GNU binutils
prints. The same code also runs in the browser, compiled to WebAssembly:
**[nm-objdump.adsdevelopment.site](https://nm-objdump.adsdevelopment.site)**.

## What it does

- `my_nm [file...]`: lists the symbols of executables, object files, shared libraries and `.a`
  archives, with the same type letters as GNU nm (`T`, `t`, `D`, `B`, `R`, `U`, `W`, `V`, `C`,
  `A`, `i`...).
- `my_objdump -f -s [file...]`: the file header (format, architecture, BFD flags, entry point)
  and the hexadecimal and ASCII dump of every section with contents.
- Damaged input is refused with the GNU error message, never read out of bounds.

## Build and run

Requirements: a C11 compiler and `make` (Linux).

```bash
make
./my_nm tests/fixtures/bin/hello
./my_objdump -fs tests/fixtures/bin/greet.o
```

## Architecture

```
common/   elf_reader     header and section table validation, byte by byte decoding
          elf_sections   section headers, names and contents, every access bounds checked
          elf_symbols    the static symbol table
          archive        members of ar archives, GNU and BSD long names
          file_buffer    loads a file once: parsing never touches the disk
nm/       symbol_type    the type letter, decided like the BFD library of binutils
          symbol_list    collect, sort (C locale, then table order) and print
objdump/  file_header    -f: format and architecture names, BFD flags, entry point
          section_contents  -s: which sections BFD shows, hexadecimal and ASCII dump
web/      TypeScript shell around the WebAssembly builds (see web/README.md)
```

The reader decodes every field from raw bytes instead of casting to `<elf.h>` structures: it
works on untrusted input, needs no alignment, and builds anywhere, including WebAssembly.

## Tests

```bash
make tests_run   # all of them
make unit        # 19 Criterion unit tests
make golden      # 32 cases compared byte for byte with GNU binutils 2.40
make robustness  # 46,602 damaged inputs under AddressSanitizer and UBSan
```

- **Golden cases** (`tests/cases.txt`): executables (PIE, non PIE, 32 bit, stripped), objects,
  a shared library, an archive, two files at once, text, truncated and corrupted files. The
  expected outputs were recorded from GNU binutils 2.40 (`tests/golden/`).
- **Robustness**: every fixture truncated at 400 lengths and damaged 3,000 times, in memory.
  Any out of bounds access or undefined behaviour aborts the run.
- **Web**: the WebAssembly builds pass the same 32 golden cases, plus unit tests and Playwright
  tests in the browser.

How the fixtures and the golden outputs are produced: [tests/README.md](tests/README.md).

## Deployment

Each push to `main` that passes every check publishes the web demo as a signed image holding
only its files (`web/site.Dockerfile`), with a build provenance attestation. The server installs
it after checking that the signature comes from this repository's workflow on `main`.

## About

Epitech project (Unix system programming module, 2024), written alone. Revised in 2026: new
bounds checked reader, 32 bit files and static libraries, outputs aligned with GNU binutils,
tests, and the web demo.
