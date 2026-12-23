# Architecture

Status: Phase 0 deliverable for [`docs/adoption-plan.md`](adoption-plan.md). Plan only. Code is not changed yet.
Purpose: define the three layers, who has authority, what each layer produces, and how pages are deployed.

---

## 1. Three layers

```
        Reference layer                 Execution layer                    Presentation layer
  ┌─────────────────────────┐   ┌──────────────────────────────┐   ┌──────────────────────────────┐
  │  Python dsl             │   │  TypeScript library          │   │  Static pages (HTML/CSS/JS)  │
  │  src/data-scratch-      │   │  src/data-scratch-node-      │   │  site/ (built to site/dist)  │
  │  library                │   │  library                     │   │  - kNN demo                  │
  │                         │   │                              │   │  - Gradient Descent demo     │
  │  Source of algorithmic  │   │  C++ library                 │   │  - Neural Networks demo      │
  │  truth. Textbook maths. │   │  src/data-scratch-cpp-       │   │                              │
  │                         │   │  library                     │   │  Plain HTML controls         │
  │                         │   │                              │   │  SVG / Canvas visuals        │
  │                         │   │  Rust library                │   │  Pseudocode + intermediate   │
  │                         │   │  src/data-scratch-rust-      │   │  calculations                │
  │                         │   │  library (D-1)               │   │                              │
  └───────────┬─────────────┘   └──────────────┬───────────────┘   └──────────────┬───────────────┘
              │                                │                                  │
              │ defines behaviour              │ must match reference             │ calls, never defines
              ▼                                ▼                                  ▼
        contracts/v1/  ───────────────►  shared contract tests  ◄──────────  browser adapters
```

### Layer 1: Reference (Python `dsl`)

- **Module:** `src/data-scratch-library`.
- **Role:** correct algorithms implemented from first principles. Follows the textbook and literature.
- **Authority:** **defines behaviour.** Every expected result comes from here or from hand-verified maths.
- **Dependencies:** core is standard library only. Optional extras (`ml` for numpy/matplotlib in `c19_deep_learning`) stay isolated from the baseline install.
- **Usable from:** Python directly (`uv run python -c "from dsl ..."`). Also via optional Pyodide in the browser (reference mode).

### Layer 2: Execution (ports)

- **Modules:**
  - TypeScript: `src/data-scratch-node-library`
  - C++: `src/data-scratch-cpp-library`
  - Rust: `src/data-scratch-rust-library` (new library crate, decided in D-1)
- **Role:** fast, reusable implementations. Keep each one usable as a normal library from its own language. Browser adapters are thin wrappers.
- **Authority:** none. Ports match the reference through `contracts/v1/`.
- **Build outputs:**
  - TypeScript: ES modules (npm package) and a browser ES module bundle. **TypeScript is not compiled to WASM.**
  - C++: native shared library plus an Emscripten WASM build with JS bindings.
  - Rust: `src/data-scratch-rust-library`. A library crate that builds natively with cargo and to WebAssembly with `wasm-bindgen`/`wasm-pack`.
- **Coverage:** defined by an explicit capability matrix. A port is complete only after native tests, shared contract tests and browser-runtime tests pass.

### Layer 3: Presentation (static browser pages)

- **Location:** `site/` (source), `site/dist/` (built static files).
- **Role:** interactive learning.
- **Authority:** **never the source of algorithmic truth.** It displays results from the reference or execution layers.
- **Tech:** plain HTML, CSS and JavaScript first. No UI framework in the first release. SVG and Canvas for visuals.
- **Rules:**
  - Simple demos call TypeScript ES modules directly. Do not add WASM without a measurable benefit or a systems lesson.
  - Show pseudocode and intermediate calculations.
  - Predefined datasets and reset controls.
  - Keyboard accessible and responsive.
  - The same page can run several engines and show a parity badge.

---

## 2. Dependency rules

1. Presentation may depend on Execution (TypeScript bundle, WASM bindings) and, in reference mode only, on the Python reference (Pyodide + `dsl` wheel). It must not contain algorithm logic.
2. Execution depends only on the language runtime and standard library (plus build tools). Execution does not depend on the reference at runtime. It is checked against `contracts/v1/` at test time.
3. The Reference does not depend on any port, service or browser code.
4. The contract (`contracts/v1/`) is data, not code. All layers can read it in tests.
5. Messaging services and REST servers are legacy. They stay unchanged until Phase 5 and are not part of the target architecture.
6. **The browser layer must never define algorithmic truth.**

---

## 3. Contracts

- Folder: `contracts/v1/`.
- Sources of cases:
  1. Golden vectors — hand-verified from textbook maths.
  2. Reference-generated vectors — generated by `dsl`, reviewed, committed.
  3. Property invariants — for example commutativity, probability sums to 1, metric consistency, k-means objective non-increasing.
- Tolerances are per algorithm. Edge cases are explicit: NaN, infinity, signed zero, empty input, invalid input, dimension mismatch, deterministic seeds, output ordering, JSON conventions.
- Error cases are part of the contract.

---

## 4. Supported algorithms (initial scope)

The browser site covers every algorithm family in `dsl`: 20 demo pages, all
linked from `site/index.html`. See `docs/demos.md` for the catalog.

Supported engines per contract algorithm (source of truth:
`contracts/v1/capability-matrix.json`):

| Scope | Python dsl | TypeScript | C++ | Rust (`data-scratch-rust-library`) | Browser demo |
| --- | --- | --- | --- | --- | --- |
| 8 original contract algorithms | Reference | Yes | Yes | Yes | kNN, aggregate statistics; primitives used by Gradient Descent |
| 32 added algorithms (statistics, probability, regression, trees, clustering, PCA, graphs, recommender, MapReduce) | Reference | Yes | No | No | 17 new demo pages + Neural Networks |
| Neural Networks (forward/backprop) | Reference | Yes | No | No | Yes (demo uses existing TS `trainSimpleNetwork`; `feed_forward` is contract-covered) |

Other chapters in `dsl` stay as the learning library. They are not required for browser release or for every port. The full capability matrix is maintained in `contracts/v1/` and must match real test coverage.

The Rust crate is one execution-layer engine in the capability matrix, next to TypeScript and C++. Its browser output is WebAssembly. It has no server role.

Current state (baseline, Phase 0 will confirm by running tests):
- Python `dsl`: broad chapter coverage, with known edge-case gaps (R10, R11).
- TypeScript: broad coverage; `tests/contracts.test.ts` passes `contracts/v1` for 8 algorithms; `npm run build:web` makes the browser bundle.
- C++: five modules enabled; 153 tests pass on Linux (including `contracts/v1` tests) and the WASM module builds with Emscripten.
- Rust: `src/data-scratch-rust-library` passes `contracts/v1` natively and builds to WASM with `wasm-pack` (`pkg/`).

---

## 5. Build outputs and deployment model

| Layer | Build command (target) | Output |
| --- | --- | --- |
| Python `dsl` | `uv build` | wheel `dsl-*.whl` (used by Pyodide reference mode) |
| TypeScript | `npm run build:web` | ES module bundle in `dist/` |
| C++ | CMake + Emscripten toolchain | `dscpp.wasm` + JS loader |
| Rust `src/data-scratch-rust-library` | `cargo build --release` (native); `wasm-pack build --target web` (browser) | Native crate plus `.wasm` + JS bindings |
| Site | static build/copy | `site/dist/` ready to host |

### Deployment modes

1. **Standard mode (default):** every asset is self-hosted in `site/dist/`. No third-party runtime downloads. Works from any static host.
2. **Reference mode (optional):** lazy-loads the Pyodide runtime and the `dsl` wheel after showing download size and network use. Never loaded by default.

### Hosting

- GitHub Pages first, deployed from CI from `site/dist/`.
- Test under the real base path (`/base-python-data-science`) or the chosen custom domain.
- Enforce size budgets for WASM files and the Pyodide bundle in CI.

### Retired services (Phase 5, done)

These folders are gone: `src/rest-scratch-rust`, `src/rest-scratch-node-express`,
`src/rest-scratch-pistache`, `src/rest-scratch-flask`, `src/data-scratch-mqtt`,
`src/data-scratch-amqp`, `src/rest-client-ts-node`, and `src/common`.
Docker files, the Helm chart and the image publish job are also gone (D-3).

Replacements:
- Algorithm behaviour: the libraries, `contracts/v1/` and the static demos in `site/`.
- Browser pages: standard mode is fully static and self-contained. Reference mode
  loads the local Pyodide runtime and `dsl` wheel from the same site only.
- Hosting: GitHub Pages under `/base-python-data-science/`, built by
  `.github/workflows/pages.yaml` from `site/dist/`.

## 6. Dual identity

The repository is both:
1. A **learning platform**: textbook algorithms in Python, explained chapter by chapter, with interactive browser demos.
2. A **reusable engineering platform**: installable libraries in Python, TypeScript, C++ and Rust, shared contract vectors, and buildable browser assets.

Do not remove reusable examples or library APIs just to simplify deployment. Browser demos are one way to use the algorithms, not the only way.
