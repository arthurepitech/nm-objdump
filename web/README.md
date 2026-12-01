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
| `src/ui/` | Terminal, explanation panel, file list; DOM built with `textContent` only |
| `tests/` | `unit/`, `integration/` (WebAssembly vs GNU), `e2e/` (Playwright, desktop and mobile) |

Files opened by the visitor are read with the File API and written to the in memory file
system of the WebAssembly instance: nothing is sent to a server. Each command runs in a fresh
instance, built from bytes downloaded once.
