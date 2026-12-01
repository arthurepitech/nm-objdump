#!/bin/sh
# Compares my_nm and my_objdump with the outputs of GNU binutils 2.40 recorded
# in tests/golden (see tests/README.md). Program names in error messages and
# the error exit code (84 here, 1 for GNU) are the only allowed differences.
set -u
nm_bin=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
objdump_bin=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
root=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
passed=0
failed=0

cd "$root/fixtures/bin" || exit 1
while IFS='|' read -r name tool args; do
    case "$name" in ''|'#'*) continue ;; esac
    if [ "$tool" = nm ]; then bin=$nm_bin; else bin=$objdump_bin; fi
    # shellcheck disable=SC2086
    "$bin" $args > "$work/out" 2> "$work/err"
    code=$?
    sed "s/^my_$tool: /$tool: /" "$work/err" > "$work/err.normalized"
    expected=$(cat "$root/golden/$name.code")
    if [ "$code" -eq 0 ]; then got_class=0; else got_class=1; fi
    if [ "$expected" -eq 0 ]; then want_class=0; else want_class=1; fi
    if cmp -s "$work/out" "$root/golden/$name.out" \
        && cmp -s "$work/err.normalized" "$root/golden/$name.err" \
        && [ "$got_class" -eq "$want_class" ]; then
        passed=$((passed + 1))
    else
        failed=$((failed + 1))
        echo "FAIL $name ($tool $args), exit $code, expected $expected"
        diff "$root/golden/$name.out" "$work/out" | head -20
        diff "$root/golden/$name.err" "$work/err.normalized" | head -5
    fi
done < "$root/cases.txt"
echo "golden: $passed passed, $failed failed"
[ "$failed" -eq 0 ]
