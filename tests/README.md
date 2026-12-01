# Tests

| Folder | Content |
|---|---|
| `fixtures/src/` | C sources of the test binaries, and `build.sh` |
| `fixtures/bin/` | The binaries, committed so that every run uses the same bytes |
| `golden/` | What GNU binutils 2.40 prints for each case of `cases.txt` |
| `unit/` | Criterion unit tests |
| `robustness/` | The in memory harness that damages every fixture |

## Rebuilding the fixtures and the golden outputs

Both run in Debian bookworm (GCC 12, binutils 2.40), for x86-64:

```bash
docker run --rm --platform linux/amd64 -v "$PWD/tests/fixtures":/fx -w /fx debian:bookworm \
  sh -c 'apt-get update -qq && apt-get install -y -qq gcc gcc-multilib binutils python3 && sh src/build.sh'
docker run --rm --platform linux/amd64 -v "$PWD/tests":/t debian:bookworm \
  sh -c 'apt-get update -qq && apt-get install -y -qq binutils && sh /t/golden/generate.sh'
```

The only allowed differences with GNU are the program name in error messages (`my_nm:` instead
of `nm:`) and the error exit code (84, the Epitech convention, instead of 1).
