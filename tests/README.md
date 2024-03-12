# Tests

| Folder | Content |
|---|---|
| `fixtures/src/` | C sources of the test binaries, and `build.sh` |
| `fixtures/bin/` | The binaries, committed so that every run uses the same bytes |
| `golden/` | What GNU binutils 2.40 prints for each case of `cases.txt` |
| `unit/` | Criterion unit tests |
| `robustness/` | The in memory harness that damages every fixture |

`run_golden.sh` runs the golden cases of `cases.txt`, then `error_cases.txt`: the errors GNU
has no recording for, such as an unknown option or a directory. Each must be reported on the
error output and exit with 84, the subject's error status.

## Rebuilding the fixtures and the golden outputs

Both run in Debian bookworm (GCC 12, binutils 2.40), for x86-64, in the image pinned by
`ci/subject.Dockerfile`, where CI also builds the binaries it checks against the subject:

```bash
docker run --rm --platform linux/amd64 -v "$PWD/tests/fixtures":/fx -w /fx debian:bookworm@sha256:1d04200c2ece1d4d75a2a6f8e11ebce7d86a2ae28b34bb2c9cbb3ee9f4953e75 \
  sh -c 'apt-get update -qq && apt-get install -y -qq gcc gcc-multilib binutils python3 && sh src/build.sh'
docker run --rm --platform linux/amd64 -v "$PWD/tests":/t debian:bookworm@sha256:1d04200c2ece1d4d75a2a6f8e11ebce7d86a2ae28b34bb2c9cbb3ee9f4953e75 \
  sh -c 'apt-get update -qq && apt-get install -y -qq binutils && sh /t/golden/generate.sh'
```

The only allowed differences with GNU are the program name in error messages (`my_nm:` instead
of `nm:`) and the error exit code (84, the Epitech convention, instead of 1).
