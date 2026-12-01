#!/bin/sh
# Records what GNU binutils prints for every case of tests/cases.txt.
# Run inside Debian bookworm (binutils 2.40): see tests/README.md.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root/fixtures/bin"
grep -v '^#' "$root/cases.txt" | while IFS='|' read -r name tool args; do
    set +e
    # shellcheck disable=SC2086
    LC_ALL=C "$tool" $args > "$root/golden/$name.out" 2> "$root/golden/$name.err"
    echo $? > "$root/golden/$name.code"
    set -e
done
