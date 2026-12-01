#!/bin/sh
# Builds the test binaries. Run inside Debian bookworm (linux/amd64), see tests/fixtures/README.md.
set -eu
cd "$(dirname "$0")"
out=../bin
mkdir -p "$out"
gcc -O0 -o "$out/hello" hello.c
gcc -O0 -no-pie -o "$out/hello_nopie" hello.c
gcc -m32 -O0 -o "$out/hello32" hello.c
gcc -O0 -s -o "$out/hello_stripped" hello.c
gcc -O0 -c -o "$out/greet.o" greet.c
gcc -O0 -c -o "$out/farewell.o" farewell.c
gcc -m32 -O0 -c -o "$out/greet32.o" greet.c
gcc -O0 -c -fcommon -o "$out/symbols.o" symbols.c
gcc -O0 -shared -fPIC -o "$out/libgreet.so" greet.c farewell.c
rm -f "$out/libgreet.a" && ar rcs "$out/libgreet.a" "$out/greet.o" "$out/farewell.o"
printf 'This is plain text, not an ELF file.\n' > "$out/notes.txt"
head -c 40 "$out/hello" > "$out/truncated_header"
head -c 6000 "$out/hello" > "$out/truncated_sections"
python3 - "$out/hello" "$out/corrupt_offsets" <<'PY'
import struct, sys
data = bytearray(open(sys.argv[1], "rb").read())
struct.pack_into("<Q", data, 0x28, 0xFFFFFFFF0000)  # e_shoff far past the end of the file
open(sys.argv[2], "wb").write(data)
PY
