# Demos site

Static, self-contained demos of the algorithms in this repository. No CDN:
all files are copied into `site/dist` and served from the same origin.

## Build

From the repo root:

```bash
npm ci --prefix site
npm ci --prefix src/data-scratch-node-library
npm run build:web --prefix src/data-scratch-node-library
cargo install wasm-pack --version 0.13.1
(cd src/data-scratch-rust-library && wasm-pack build --target web --release)
# Build the C++ WASM module with Emscripten 3.1.74 into
# src/data-scratch-cpp-library/wasm/dist/ (see .github/workflows/pages.yaml).
uv run python site/build.py
```

`site/build.py` checks the size budget, checks that no page points to an
external URL, and writes `site/dist`. The Pages workflow publishes that
output to the `gh-pages` branch.

## Local preview

```bash
uv run python -m http.server 8765 --bind 127.0.0.1 --directory site/dist
```

Demos: 20 pages under `demos/`, all linked from `site/index.html`.
`demos/knn/` compares TypeScript, Rust WASM, C++ WASM and Python Pyodide.
All other demos compare TypeScript with Python Pyodide.
See `docs/demos.md` for the full catalog, formulas and exclusions.
