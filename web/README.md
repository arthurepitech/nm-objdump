# Web demo

A terminal in the browser around the WebAssembly builds of `my_nm` and `my_objdump`, with
explanations next to each output. Live at
[nm-objdump.adsdevelopment.site](https://nm-objdump.adsdevelopment.site).

```bash
make build   # Emscripten (in Docker), samples, npm install, then vite build into dist/
make test    # typecheck, Vitest (unit + WebAssembly against the golden outputs), Playwright
npm run dev  # local server with hot reload
```

| Folder | Content |
|---|---|
| `src/core/` | Command line parsing, in memory files, WebAssembly runner, the shell commands |
| `src/explain/` | Parses the outputs back and explains symbol types, flags and sections |
| `src/subject/` | Reads `functions.json`, the subject check recorded by CI, and decides what the page may claim |
| `src/ui/` | Guided steps, terminal, explanation panel, file picker, subject check; DOM built with `textContent` only |
| `src/styles/` | One mobile first stylesheet: tokens (colours, type scale, spacing), breakpoints at 600, 900, 1000 and 1100 px |
| `tests/` | `unit/`, `integration/` (WebAssembly vs GNU), `e2e/` (Playwright, desktop and mobile, no horizontal scroll at 360 px) |

CI writes the subject check of the run into `src/generated/functions.json` and sets
`VITE_COMMIT` for the build: the page shows the check as verified only when the recording is
of that very commit. A local build has neither, and says so. `E2E_PORT=4391 npm run test:e2e`
runs the browser tests on another port, for parallel checkouts.

`scripts/third-party.ts` fills `third-party.html` with what the build ships (npm packages read
from the bundle, with their version and licence from `package-lock.json`, and the components of
`third-party/components.json`) and checks `../THIRD-PARTY.md` against it, row by row: the npm
packages are listed there without versions, so only a new or removed component, a licence or an
upstream fails the build. `npm run third-party` rewrites the file. The page has no script, so
the plugin also gives it the home page's stylesheet links, fonts included, as the build named them.

The Subject button of the header is one self-contained block of `src/styles/main.css`, kept
as the reference for the other demo sites.

Files opened by the visitor are read with the File API and written to the in memory file
system of the WebAssembly instance: nothing is sent to a server. Each command runs in a fresh
instance, built from bytes downloaded once.
