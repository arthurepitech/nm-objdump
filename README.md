# nm and objdump

Reimplementations of the `nm` and `objdump` binary tools in C. They read ELF files directly
from memory and print their symbols and sections.

The goal of the project was to understand the ELF format: headers, section tables, symbol
tables and string tables, without any helper library.

## Features

- `my_nm`: lists the symbols of one or more files with their address and type letter, sorted
  like GNU `nm`.
- `my_objdump`: `-f` prints the file header, `-s` prints the full contents of every section.
- Checks that a file is a valid ELF file and reports truncated or invalid files.

## Build

Requirements: `gcc`, `make`, Linux.

```bash
make            # builds my_nm and my_objdump
```

## Usage

```bash
./my_nm ./my_nm
./my_objdump -fs ./my_objdump
```

## Tests

```bash
make tests_run
```

## About

Epitech project (Unix system programming module, 2024), written alone.
