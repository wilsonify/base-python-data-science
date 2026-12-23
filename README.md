# base-python-data-science

A multi-language data science monorepo for learning and reuse.

This repository serves two purposes:

1. **Learning platform**: understand core data science ideas by implementing them directly.
2. **Engineering platform**: reuse the libraries, APIs, specs, containers, and deployment assets in real projects.

The project started from the ideas in *Data Science from Scratch* and has grown into a monorepo with Python, Node.js, C++, and Rust components.

Plan of record: `docs/adoption-plan.md`. Architecture: `docs/ARCHITECTURE.md`.

## Who this repository is for

### Users (learners and integrators)
Use this repo if you want to:
- study data science algorithms without heavy abstractions
- run examples locally
- run the static browser demos (20 pages, one per algorithm family)

### Developers (contributors and extenders)
Use this repo if you want to:
- add algorithms or examples
- extend APIs and generated clients/servers
- maintain multi-language ports

### Administrators / Operators
Use this repo if you want to:
- understand the CI/CD flow
- build the static demos site and publish it to GitHub Pages

## Monorepo layout

Top-level directories:

| Path | Purpose |
| --- | --- |
| `src/` | All implementation modules and services |
| `docs/` | Documentation site content and posts |
| `.github/workflows/` | CI/CD workflows |
| `src/data-scratch-library/tests/data/` | Input/reference data files (source and licence in `PROVENANCE.md`) |

Key modules inside `src/`:

| Module | Type | Notes |
| --- | --- | --- |
| `data-scratch-library` | Python package (`dsl`) | Reference implementation of the algorithms |
| `data-scratch-matplotlib` | Python package | Visualization examples |
| `data-scratch-scrape` | Python package | Data collection and scraping examples |
| `data-scratch-node-library` | Node/TypeScript library | TypeScript port and browser bundle |
| `data-scratch-cpp-library` | C++ library | C++ port and WASM module |
| `data-scratch-rust-library` | Rust library crate | Rust port, native and WASM |
| `site/` | Static demos site | 20 demos, one per algorithm family (see `docs/demos.md`) |

The legacy REST servers and messaging services were retired in Phase 5 of
`docs/adoption-plan.md`. Their API is replaced by the shared contracts
(`contracts/v1/`) and the static browser demos (`site/`).

## Quick start (new to this repo)

uv is the Python package manager for this repository. See `AGENTS.md` for the commands.

### 1) Clone and install the workspace

```bash
git clone https://github.com/wilsonify/base-python-data-science.git
cd base-python-data-science
uv sync
```

`uv sync` installs the workspace packages (stdlib-only baseline) and the dev tools (pytest, pytest-cov, ruff). It creates `.venv/` for you.

Optional extras are isolated. Install one only when you need it:

```bash
uv sync --package dsl --extra ml
uv sync --package data-plots-from-scratch --extra plots
uv sync --package data-scrape-from-scratch --extra scrape
```

### 2) Run the core test suite

```bash
uv run pytest src/data-scratch-library/tests
```

### 3) Lint

```bash
uv run ruff check .
```

### 4) Try the Python package

```bash
uv run python -c "from dsl.c05_statistics.e0501_central_tendancy import mean; print(mean([1,2,3,4]))"
```

## Common workflows

### Build and preview the static demos

```bash
npm ci --prefix site
(cd src/data-scratch-node-library && npm ci && npm run build:web)
(cd src/data-scratch-rust-library && wasm-pack build --target web --release)
# C++ WASM: compile with Emscripten into src/data-scratch-cpp-library/wasm/dist (see CI)
uv run python site/build.py
uv run python -m http.server 8765 --directory site/dist
```

Open `http://127.0.0.1:8765/`. The site has no external requests. The Python
reference engine loads a local Pyodide runtime only when selected.

### Run the reference Python library

```bash
uv run python -c "from dsl.c05_statistics.e0501_central_tendancy import mean; print(mean([1,2,3,4]))"
```

## Developer guide

### How to add work safely

1. Identify the target module in `src/`.
2. Read that module's local README (if present).
3. Install dependencies for that module.
4. Run tests for that module before and after your change.
5. If your change affects OpenAPI, regenerate the related artifacts.

### Package manager

Use uv: `uv sync`, `uv run pytest`, `uv run ruff check .`. See `AGENTS.md`.

## Operator guide

### Static site and hosting

- `site/` holds the source for the demos. `uv run python site/build.py` builds
  `site/dist/`.
- The build is self-contained: TypeScript bundle, Rust WASM, C++ WASM, the `dsl`
  wheel and the Pyodide runtime all live under `site/dist/`.
- GitHub Pages publishes `site/dist/` from `.github/workflows/pages.yaml`. The
  site works under the repository base path, `/base-python-data-science/`.

### CI/CD workflow

Main workflow: `.github/workflows/ci-cd.yaml`.

Jobs: Python tests (3.12, 3.13), plots tests, TypeScript tests and browser
bundle, C++ tests and WASM build, Rust tests and WASM package, SonarQube scan.
There is no Docker build and no image publishing (decision D-3).

## Documentation map

- Monorepo landing page: `README.md` (this file)
- Docs site home: `docs/index.md`
- Demos catalog: `docs/demos.md`
- Project docs specification: `docs/spec.md`
- Module-level docs: `src/**/README.md`
- Educational posts/content: `docs/content/post/`

## Philosophy

When contributing documentation and code in this repository:

- Prefer explainability over brevity.
- Prefer explicit instructions over clever shortcuts.
- Assume readers are technically capable but unfamiliar with this structure.
- Treat this repository as both a learning platform and a reusable engineering platform.
