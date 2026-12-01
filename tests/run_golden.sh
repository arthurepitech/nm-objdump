#!/bin/sh
# Compares my_nm and my_objdump with the outputs of GNU binutils 2.40 recorded
# in tests/golden (see tests/README.md). Program names in error messages and
# the error exit code are the only allowed differences: where GNU fails, the
# subject requires exactly 84. Then runs tests/error_cases.txt, the errors GNU
# has no recording for: each must be reported on the error output, then exit 84.
set -u
nm_bin=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
objdump_bin=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
root=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
failed=0

# Runs "tool args" from the fixtures, output in $work/out and $work/err, status in $code.
run() {
    if [ "$1" = nm ]; then bin=$nm_bin; else bin=$objdump_bin; fi
    # shellcheck disable=SC2086
    "$bin" $2 > "$work/out" 2> "$work/err"
    code=$?
}

cd "$root/fixtures/bin" || exit 1
passed=0
while IFS='|' read -r name tool args; do
    case "$name" in ''|'#'*) continue ;; esac
    run "$tool" "$args"
    sed "s/^my_$tool: /$tool: /" "$work/err" > "$work/err.normalized"
    gnu_code=$(cat "$root/golden/$name.code")
    if [ "$gnu_code" -eq 0 ]; then expected=0; else expected=84; fi
    if cmp -s "$work/out" "$root/golden/$name.out" \
        && cmp -s "$work/err.normalized" "$root/golden/$name.err" \
        && [ "$code" -eq "$expected" ]; then
        passed=$((passed + 1))
    else
        failed=$((failed + 1))
        echo "FAIL $name ($tool $args), exit $code, expected $expected"
        diff "$root/golden/$name.out" "$work/out" | head -20
        diff "$root/golden/$name.err" "$work/err.normalized" | head -5
    fi
done < "$root/cases.txt"
echo "golden: $passed passed"

passed=0
while IFS='|' read -r expected tool args; do
    case "$expected" in ''|'#'*) continue ;; esac
    run "$tool" "$args"
    reported=$(wc -c < "$work/err")
    if [ "$code" -eq "$expected" ] && { [ "$expected" -eq 0 ] || [ "$reported" -gt 0 ]; }; then
        passed=$((passed + 1))
    else
        failed=$((failed + 1))
        echo "FAIL my_$tool $args: exit $code, expected $expected, $reported bytes on stderr"
    fi
done < "$root/error_cases.txt"
echo "errors: $passed passed"
echo "failed: $failed"
[ "$failed" -eq 0 ]
