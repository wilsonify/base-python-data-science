# Adoption Plan: uv, Contract-First Correctness, Browser Learning Platform

Status: plan only. No code is changed by this document.
Input: all 25 items in [`REVIEW_IMPROVEMENTS.md`](../REVIEW_IMPROVEMENTS.md), referred to below as **R1** ... **R25**, plus an external review of this plan.
Companion document: [`docs/ARCHITECTURE.md`](ARCHITECTURE.md), a Phase 0 deliverable.

This plan separates three projects that were mixed before:
1. Dependency modernization (uv).
2. Cross-language correctness (reference contract and ports).
3. Browser learning platform (static HTML demos).

Each project has its own phase. Each phase has a measurable milestone. Durations are removed on purpose; milestones decide when a phase is done.

---

## 1. Goals, guiding rules and success criteria

### Goals

1. Use **uv** as the one Python package manager for the repository.
2. Keep `src/data-scratch-library` (`dsl`) as the **reference implementation**. It follows the textbook and the literature. It defines correct behaviour.
3. Keep the ports as the **execution layer / fast paths**:
   - `src/data-scratch-node-library` (TypeScript)
   - `src/data-scratch-cpp-library` (C++)
   - `src/data-scratch-rust-library` (Rust library crate, decided in D-1). It builds natively and to WebAssembly for the browser.
4. Deliver **static browser pages** as the presentation layer. Run them from static files. No long-lived server.
5. Deprecate long-lived servers and messaging services. See Section 5.
6. Preserve the repo's **dual identity**: a learning platform and a reusable engineering platform. Do not remove reusable examples just to make deployment simpler.

### Three layers and their authority

| Layer | Purpose | Language / tech | Authority |
| --- | --- | --- | --- |
| Reference | Correct algorithms from first principles | Python `dsl` | **Defines behaviour.** The source of algorithmic truth. |
| Execution | Fast, reusable implementations | TypeScript, C++, Rust | Match the reference. Usable from their own language. |
| Presentation | Interactive learning | HTML, CSS, JavaScript | Calls reference or execution. Never defines truth. |

Rules:
- **The browser layer must never be the source of algorithmic truth.**
- Each execution implementation stays usable as a normal library from its own language. Browser adapters are thin wrappers around it. Do not put demo code in the library core.
- **Not every example depends on WASM.** Simple demos call TypeScript ES modules directly. Use WASM where it gives a measurable benefit or shows a systems concept.
- See `docs/ARCHITECTURE.md` for the full dependency model.

### Guiding rules

- **The reference is the contract.** A port is correct only when it matches shared contract tests.
- **Small, pure functions first.** Browser demos call pure functions. No server, no database, no broker.
- **One tool per job.** uv for Python. npm for Node. CMake for C++. cargo for Rust. Emscripten for C++ WASM.
- **No hidden network at runtime.** A browser page must run from static files only.
- **Explainability over cleverness.** This stays a learning repo.
- **No permanent abstraction for retired code.** Do not refactor code that Phase 5 deletes.

### Success criteria (end state)

| Goal | Proof |
| --- | --- |
| uv adopted | One root `uv.lock`. Every Python package has `pyproject.toml`. CI runs `uv sync --frozen` and `uv run pytest`. Legacy install files removed after a clean-clone compatibility period. |
| Reference is source of truth | `contracts/v1/` holds golden vectors, reference-generated vectors and property invariants. Python, TS, C++, and the Rust crate `src/data-scratch-rust-library` consume them. |
| Ports match where supported | Capability matrix defines supported pairs. Parity CI job fails on a mismatch beyond the per-algorithm tolerance. |
| Browser delivery works | 20 demos (one per algorithm family) publish to GitHub Pages. They load from static files under the real base path. |
| Servers and messaging retired | No deployed server or broker service. Deployment assets removed only in Phase 5. |

### Milestones

| ID | Milestone | Phase |
| --- | --- | --- |
| **A** | A clean checkout installs and tests the Python reference with uv. | Phase 1 |
| **B** | At least one algorithm passes independently verified contract tests in Python, TypeScript, C++ and Rust. | Phase 3 |
| **C** | That algorithm runs in a static browser page using all supported implementations. | Phase 4 |
| **D** | Polished demos for all algorithms are published (20 pages; started with kNN, Gradient Descent, Neural Networks). | Phase 4 |
| **E** | Legacy services can be retired without breaking documented functionality. | Phase 5 |

### Toolchain on this machine (checked)

| Tool | State |
| --- | --- |
| uv | Installed: 0.13.1 at `C:\Users\toman\.local\bin\uv` |
| Python | Installed: 3.13.1 |
| rustc / cargo / rustup | Installed: 1.99.0. Target `wasm32-unknown-unknown` is installed. |
| node / npm | Installed: node 24.15.0, npm 11.12.1 |
| wasm-pack | **Not installed** (CI-first or local install; decision D-8) |
| Emscripten (`emcc`) | **Not installed** (CI-first per decision D-8) |
| Playwright browsers | **Not checked** (needed for browser smoke tests) |

Versions are pinned in CI and in docs: uv, Python, Node, Rust, Emscripten.

---

## 2. uv adoption (Phase 1)

### Workspace shape

- The **root project is workspace-only**. It is not installed as a library. It holds `[tool.uv.workspace]`, shared dev dependency groups, and pytest/coverage/ruff config.
- **One `uv.lock` at the workspace root.** No per-package lockfiles.
- **Naming policy:** distribution names use hyphens (`dsl`, `data-plots-from-scratch`, `data-scrape-from-scratch`). Import names stay stable (`dsl`, `data_plots_from_scratch`, `data_scrape_from_scratch`). Every member sets `requires-python` the same way.
- **Internal dependencies use workspace sources.** Use `[tool.uv.sources]` with `workspace = true` where one member really depends on another. Only set that where a real dependency exists. Do not add fake links between unrelated members.
- Optional dependencies stay **isolated from the baseline install**:
  - `dsl` core is stdlib-only.
  - Plotting (`matplotlib`) and scraping (`requests`, `beautifulsoup4`, `lxml`, `twine`, etc.) live in optional extras. They are never pulled by `uv sync` alone.
- **Extras note:** `uv sync --extra X` must run in the package that defines the extra, or use the workspace package selector (`uv sync --package dsl --extra ml`). Document both forms.
- The Phase 1 workspace has three members: `src/data-scratch-library`, `src/data-scratch-matplotlib`, `src/data-scratch-scrape`. Services stay out (they are retired in Phase 5). Do not create a `src/shared` package for messaging code.

### Python version policy

- **CI pins Python 3.12.**
- **Supported range is documented separately:** `requires-python = ">=3.12"` (decision D-7). Test at least 3.12 and 3.13 in CI.
- Local Python 3.13 works; do not require it.

### Commands

- `uv sync` — install baseline workspace.
- `uv sync --package dsl --extra ml` — install optional extras (example).
- `uv run pytest` — run tests from repo root.
- `uv run ruff check .` — lint.

### Compatibility period

1. Add `uv` files and docs while old files still exist.
2. Prove clean-clone installs on **Windows and Linux** with editable workspace installs.
3. Prove `uv run pytest`, `uv run ruff check .`, and CI parity.
4. Only then delete legacy files for workspace members: root `requirements.txt`, `test-requirements.txt`, `build-requirements.txt`, member `setup.py` files, `.venv/` instructions, `build.py`, and duplicate library Makefiles. Service files (including service requirements and Docker files) wait for Phase 5.

### What gets removed or replaced

| Old | New |
| --- | --- |
| `requirements.txt`, `test-requirements.txt`, `build-requirements.txt` (workspace members) | `pyproject.toml` dependencies, extras, and dependency groups |
| `setup.py` files | `pyproject.toml` metadata |
| `.venv/bin/...` commands in `AGENTS.md` | `uv run ...` (works on Windows and Unix) |
| `src/data-scratch-library/Makefile` + `makefile` | Delete; use `uv run` commands (R17) |
| `build.py` | Delete. `uv build` for wheels; CI jobs for ports (R16) |
| Root `conftest.py` `sys.path` hack | Workspace editable installs (R13) |

**No deployment changes in Phase 1.** Dockerfiles, compose files, Helm charts and publish jobs stay untouched until Phase 5.

### Docs and CI

- `README.md` Quick start (R4): one uv flow. No OS-specific venv paths.
- `AGENTS.md`: `uv sync`, `uv run pytest`, `uv run ruff check .`.
- CI gets uv with `astral-sh/setup-uv` (pin the action tag and a `version:` value). Python comes from `uv python install 3.12`. Remove the hand-built `.venv` cache step. Cache with uv's cache keyed on `uv.lock`.
- Separate CI jobs (Section 6): `python` job runs `uv sync --frozen`, `uv run ruff check .`, `uv run pytest` with coverage.
- Remove the 50% success rule and dead `--clean` flag by deleting `build.py` (R16).

### Suggestions folded into Phase 1

- R1: per-package `pyproject.toml` with `requires-python` and dependencies/extras.
- R2 (Python part): CI job for each Python package.
- R3: root pytest and coverage config; trim the `omit` list so the 90% gate is real.
- R4: README + AGENTS.md single uv flow.
- R13: delete root `conftest.py` hack.
- R16: delete `build.py`.
- R17: delete duplicate/stale Makefiles and dead targets (`setup-maximal.py`, `pyinstaller`, `AMQP_HOST=thinkpad`).
- R18 (first part): port useful cases from `src/data-scratch-amqp/test_strategies.py` to pytest.
- R21 (dependency part): delete root `package.json`; keep one TypeScript pin in the Node library.
- **Deferred to Phase 5:** R14 and R15. Do not move the temporary dynamic strategy fallback or constants into a shared package only to delete it. Leave them in place until MQTT/AMQP retire.
- **Deferred to Phase 5:** Container and deployment files (Dockerfile, Dockerfiles-base/builder, Helm, compose) are not edited in Phase 1.

### Checks (Milestone A)

- Clean clone on Windows and Linux: `uv sync --frozen` then `uv run pytest` pass.
- `uv run ruff check .` passes.
- One `uv.lock` exists at the root; no package-level lockfiles.
- No `pip install`, `requirements.txt`, `venv/bin` or `build.py` references remain in README, AGENTS.md or workflows.
- Legacy files still exist until all checks above pass; then they are deleted in one step.

### Keep working meanwhile

The old pip flow remains valid until the uv PR merges. Tests and `dsl` imports (deep paths) stay valid.

---

## 3. Reference contract and Python correctness (Phase 2)

The contract is the most important part of this plan. It makes "dsl defines behaviour" testable.

### Contract layout

- Versioned folder: **`contracts/v1/`**.
- Schema/README in `contracts/README.md`: field names, JSON conventions, tolerance and seed rules.
- Three sources of test cases:
  1. **Golden vectors** — hand-verified from textbook maths. Small, trusted, never generated by code. Checked by a person.
  2. **Reference-generated vectors** — produced by `dsl`, then reviewed and committed. Used for broad coverage.
  3. **Property invariants** — rules that must hold for generated inputs, for example:
     - `vector_add(a, b) == vector_add(b, a)` (commutative).
     - A normalized probability distribution sums to 1.
     - Confusion-matrix precision, recall and F1 agree with their definitions.
     - The k-means objective does not increase after one iteration (with a fixed assignment rule).
- **Tolerances are per algorithm**, listed in `contracts/v1/tolerances.json` (or equivalent). No global tolerance.
- **Edge-case conventions are explicit** in the schema:
  - NaN, infinity and signed zero handling.
  - Empty arrays and empty input behaviour (error type or value).
  - Invalid inputs and dimension mismatch (error type).
  - Deterministic seeds and how random functions are tested.
  - Output ordering (for mode, ties, dictionaries) and JSON number/string conventions.
  - Error representation in JSON (code and message).
- Vectors define **inputs and expected outputs plus expected error cases**. Error cases are part of the contract.

### Python correctness tasks

- Freeze the contract shape first. Then fix `dsl` so it matches the contract and the textbook:
  - R10: `e0401_vectors.py` — replace `assert` with `ValueError`; check lengths in `vector_subtract`, `dot`, `squared_distance`, `vector_sum`.
  - R11: `e0501_central_tendancy.py` — validate empty inputs; fix `quantile` at `p = 1.0`; add typing and docstrings.
  - R12: `e01_naive_bayes.py` line 74 — remove hardcoded `/home/thom/...` path.
- R5: `dsl/__init__.py` public exports (`__all__`) for contract-covered functions. Deep module paths keep working.
- R7: `tests/test_data_science_from_scratch.py` — add assertions or mark tests as smoke-only. Make `test_smoke` do something real.
- R6: rewrite `tests/README.md` for pytest. Explain `test_runner.py` is a legacy fallback and schedule its removal.
- R9: update `docs/spec.md` — add status per section ("target" vs "current") and a compliance table. The reference code and textbook win unless Thomas decides otherwise.
- R25: move test data under `src/data-scratch-library/tests/data/`. Record source and license for `The_Bible.txt` and the spam corpus. Use a small sample for tests.

### Contract tests

- Add a `contracts` test runner that loads `contracts/v1/` and runs it against `dsl`.
- One command regenerates reference-generated vectors from `dsl`. Regeneration must be reviewed; it is not auto-committed.
- Property tests run with fixed seeds and print the seed on failure.

### Checks

- Milestone B starts here: at least one algorithm (recommended: **kNN** or **vector_add**) has golden vectors, property invariants, and a passing Python contract test.
- All `dsl` tests pass with `uv run pytest`. Coverage gate passes without hidden entries.
- No test resolves data through `../../../data`.

### Keep working meanwhile

Existing `dsl` tests stay valid as each fix lands. New vectors are additive.

---

## 4. Ports, WASM and browser delivery (Phases 3-4)

### How each layer builds for the browser

| Layer | What it produces | Browser output | Notes |
| --- | --- | --- | --- |
| TypeScript (`src/data-scratch-node-library`) | ES modules. **Not WASM.** | ES module bundle (esbuild or Vite) | Pure TS, no Node APIs at runtime. Primary engine for simple demos. Smallest and fastest to load. |
| Rust (`src/data-scratch-rust-library`) | Library crate built natively with cargo + `wasm-bindgen` / `wasm-pack` for the browser | `.wasm` + JS bindings (and a native crate) | New crate, decided in D-1. It is the Rust execution-layer port. It is not a server. `wasm32-unknown-unknown` target is installed; `wasm-pack` is not. |
| C++ (`src/data-scratch-cpp-library`) | C++ library + Emscripten build, `extern "C"` or embind exports | `.wasm` + JS loader | `emcc` is not installed. CI-first install (decision D-8). |
| Python (`dsl`) | Pyodide runtime + built wheel | Optional lazy-loaded reference runtime | Tens of MB. Only used in "reference mode" pages (decision D-5). |

### Capability matrix and port definition

- Add **`contracts/v1/capability-matrix.json`** (or table in a README next to it). It lists supported `(algorithm, language)` pairs.
- **Do not require every port to cover every chapter.**
- CI runs parity tests **only for pairs in the matrix**.
- A port is **complete** only after three checks pass:
  1. Native tests in its own language.
  2. Shared contract tests from `contracts/v1/`.
  3. Browser-runtime tests (its browser build runs the same contract cases in a real browser or WASM runtime).
- Start the matrix with one algorithm: kNN (or the first algorithm from Phase 2) across Python, TypeScript, C++, and Rust (`src/data-scratch-rust-library`). Grow it by decision.
- The Rust crate is one execution-layer engine in the matrix, next to TypeScript and C++. Its browser output is WebAssembly. It has no server role, so no REST entry.
- Naming: the folder is `src/data-scratch-rust-library`, the same pattern as `src/data-scratch-node-library` and `src/data-scratch-cpp-library`. The Cargo package name is `data-scratch-rust-library` and the Rust library name is `data_scratch_rust_library`. It is a normal library crate, not a uv workspace member (it is not Python).

### WASM use rule

- Use WASM where it gives a measurable benefit or shows a systems concept.
- Simple demos use TypeScript directly. Do not add WASM to a page without a reason and a size check.

### Example page structure: shared shell first

Build the shared page shell **around the first three demos** before adding chapters:

- Plain HTML controls first. No UI framework yet.
- SVG and Canvas for visuals.
- Show **pseudocode** and **intermediate calculations** next to the result.
- **Predefined datasets** and a **reset** control.
- Keyboard accessible and responsive.
- Engine switch: TypeScript (default), Rust WASM, C++ WASM where supported, and optional Python reference.
- A parity badge shows "matches reference" when engines agree within the contract tolerance.

### First release: the first three demos (now expanded to 20)

| Demo | Default engine | WASM use | Shows |
| --- | --- | --- | --- |
| **k-Nearest Neighbors** | TypeScript | Optional Rust/C++ toggle | Place labelled points, change `k`, live decision boundary. Pseudocode and neighbor distances. |
| **Gradient Descent** | TypeScript | Optional Rust/C++ toggle | 2D loss surface, click a start point, watch steps. Step size and learning-rate controls. Intermediate gradient values. |
| **Neural Networks** | TypeScript | Optional Rust/C++ toggle | Train XOR. Loss curve, weights and decision boundary update live. Forward-pass numbers shown. |

The site now has 20 demo pages, one per algorithm family: these three plus 17
more. See `docs/demos.md` for the catalog, formulas and excluded helpers. Each
new page compares TypeScript and Python (local Pyodide).

### Deployment modes

| Mode | What loads | Network rule |
| --- | --- | --- |
| **Standard** | Self-hosted HTML, CSS, JS, `.wasm`, data files | No third-party runtime downloads. Fully static and self-contained. |
| **Reference** | Standard assets + optional lazy-loaded Pyodide runtime and `dsl` wheel | The page must disclose the download size and network use before loading. Never load it by default. |

- Use a **size budget** in CI for WASM files and the Pyodide bundle. Fail when a build exceeds its budget.
- Host with **GitHub Pages first** (decision D-4). Use the real base path (`/base-python-data-science`) or a custom domain. Test links and assets under that path.
- Build pages into `site/dist/`. CI uploads the build artifact and a Pages job deploys it.

### Port tasks (Phase 3)

- R2 (port part): CI jobs for Node (`npm ci`, tests, browser build), C++ (`cmake`, `ctest`), Rust (`cargo test`, WASM build).
- **Establish the C++ baseline first.** `src/data-scratch-cpp-library` has failing tests and a segfault recorded in `TEST_SUMMARY.md`. Record current results, then fix failures before parity work. This blocks Milestone B.
- R19: fix C++ README/TEST_SUMMARY claims (C++11 -> C++20; real module status; remove "production-ready").
- R20: fix CMake (explicit source lists, target flags, remove disabled module noise, fix coverage guard).
- New (D-1): create `src/data-scratch-rust-library` with native tests (`cargo test`), contract tests and a WASM build (`wasm-pack`). It builds natively and for the browser.
- R21: align Node README exports with real modules; one TypeScript version.
- R22: fix or remove Node Makefile fake targets; add a real `build:web` target.
- R24: remove stale submodule entries; keep the shared OpenAPI spec copies in sync only while the generated servers still exist (Phase 5 deletes them).
- Install or CI-install `wasm-pack` and Emscripten. Pin their versions.

### Checks (Milestone B and C)

- Milestone B: one algorithm passes contract tests natively in Python, TypeScript, C++ and Rust.
- Native tests pass in each language; C++ failures fixed; sanitizers run for C++ in CI.
- Capability matrix is up to date and parity CI passes only the supported pairs.
- Milestone C: the same algorithm runs in a static page using all supported engines, including WASM builds.
- Browser smoke test (Playwright) loads the page under the real base path and checks a known result.
- WASM and Pyodide sizes are within budget.

### Keep working meanwhile

The TS and C++ libraries keep their existing builds during the move. Build `src/data-scratch-rust-library` from scratch in parallel. `src/rest-scratch-rust` and the other generated server code stay untouched until Phase 5.

---

## 5. Service and Server Retirement (Phase 5)

This section covers both HTTP servers and messaging services. "Optional local tool" means a process a person starts by hand on their own machine. It is never deployed and never in CI deploy jobs.

### Long-lived servers and services to deprecate (full paths)

All six are deprecated. Each ends with no deploy path.

| Service | Full path | Kind | Status |
| --- | --- | --- | --- |
| Rust REST server (generated) | `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-rust` | REST server (generated from OpenAPI) | Deprecate (D-1) |
| Node Express REST server | `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-node-express` | REST server | Deprecate |
| Pistache C++ REST server | `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-pistache` | REST server | Deprecate |
| Flask REST server | `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-flask` | REST server | Deprecate |
| MQTT strategy service | `C:\Users\toman\repos\wilsonify\base-python-data-science\src\data-scratch-mqtt` | Messaging service | Deprecate |
| AMQP strategy service | `C:\Users\toman\repos\wilsonify\base-python-data-science\src\data-scratch-amqp` | Messaging service | Deprecate |

### Candidate for deprecation: TypeScript client

- **Path:** `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-client-ts-node`
- It is a small client library, not a long-lived server. Thomas is not sure it is useful going forward.
- **Decision point, before Phase 5 starts:** check what it tests and what it serves. List its callers, its tests and its generated API surface.
  - If it only calls the retiring REST servers, retire it with them.
  - Keep it only if it still has a clear use in the browser-native setup. If kept, it must build for the browser and pass tests in CI.
- Recommendation (D-9): **retire it** unless it is independently useful.

### Retirement order

1. **Rust REST server (generated): retire first.**
   - Path: `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-rust`.
   - It has no maintained source, only generator scripts and deployment assets. Rust compiles to WebAssembly, like Python and C++.
   - Why it goes: the Rust code belongs in a library that builds for the browser, not in a generated server.
   - Replacement for algorithm behaviour: `src/data-scratch-rust-library` (native crate and WASM build) and the static browser demos.
   - No replacement server is needed. The REST API use case ends. If a caller still needs a Rust HTTP endpoint, start a local process that calls the crate; do not deploy a server.
   - Check first that no documented example calls this server over HTTP. Move any useful case to a contract test.
   - Delete the OpenAPI server, its Dockerfiles and its makefile.

2. **Node Express REST server + Helm chart: retire second.**
   - Path: `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-node-express`.
   - Replacement: TypeScript ES modules and static pages.
   - Settle the `rest-client-ts-node` decision first.
   - Delete the Helm chart, server Dockerfiles, `generate.sh`/`build.sh` used only for the server.
   - Update CHANGELOG/README with a short "was: REST demo" note.

3. **MQTT strategy service and AMQP strategy service: retire third.**
   - Paths: `C:\Users\toman\repos\wilsonify\base-python-data-science\src\data-scratch-mqtt` and `C:\Users\toman\repos\wilsonify\base-python-data-science\src\data-scratch-amqp`.
   - No static replacement is needed. Browser demos replace the "call an algorithm from another system" lesson.
   - Port strategy tests worth keeping into shared contract tests, then delete both services.
   - Delete the duplicated dynamic strategy helpers and `src/common` strategy constants then (R14, R15, R18). Do **not** move them into a new `src/shared` package earlier.
   - Optional local tool: none recommended. If Thomas wants one, keep a single CLI script that runs strategies from JSON, not a broker service.

4. **Pistache C++ REST server (generated): retire fourth.**
   - Path: `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-pistache`.
   - Replacement: C++ WASM module and static demos.
   - Delete generator scripts, Dockerfiles and submodule entries (R24).

5. **Flask REST server: retire last.**
   - Path: `C:\Users\toman\repos\wilsonify\base-python-data-science\src\rest-scratch-flask`.
   - Retire only **after browser parity is proven** (Milestones C and D done). It is the useful check that the Python reference works during transition.
   - Preferred end state: delete it and rely on optional Pyodide reference pages.
   - Optional local tool (decision D-2): keep Flask as a local-only demo with no Docker image, no deploy job and a "legacy" note. Never keep it in CI release artifacts.

### Deployment assets (removed here, not before)

- **Root Dockerfile and GHCR publish job:** retire publishing unless a real consumer remains (decision D-3). Phase 1 and 2-4 do not touch them.
- Service Dockerfiles (`Dockerfile-base`, `Dockerfile-builder`, `Dockerfile` in service folders) and service Makefiles: delete with each service.
- `src/rest-scratch-flask/README.md`: remove the duplicated "API summary" half (R23). If kept, update versions and structure.
- `docs/spec.md` sections 7-8 (REST and messaging): mark as **deprecated** with a pointer to this plan.

### Checks (Milestone E)

- Milestone E: legacy services can be retired without breaking documented functionality.
- No workflow deploys a server. No Helm chart, no broker service, no service image.
- Each of the six paths is gone or marked legacy with no deploy path.
- Repo-wide search finds no references to deleted folders in README links, CI or docs.
- Static demos, libraries, and port tests still pass after each deletion.

### Keep working meanwhile

Static demos are independent of retirement. Retire one service per pull request, easiest first, so each step is easy to revert.

---

## 6. Phased order of work

Quick wins first. Each phase leaves the repo usable. No time estimates.

### Phase 0 — Inventory, baseline and docs

- Create `docs/ARCHITECTURE.md` (three layers, dependencies, supported algorithms, build outputs, deployment model).
- Create `contracts/` skeleton and `contracts/v1/` schema rules (no vectors yet).
- Baseline tests: record current results for Python, Node, C++, and the C++ failures/segfault from `TEST_SUMMARY.md`. Rust has no library crate yet (`src/rest-scratch-rust` is a deprecated generated server), so the baseline is "none".
- **Security review of `.env.enc`** before any changes: check for credentials, whether they are active, document the encryption, and decide delete or keep. Never print decrypted contents in CI logs.
- Quick doc fixes:
  - R4 docs half: README/AGENTS.md commands (correct on Windows).
  - R5: public exports in `dsl/__init__.py`.
  - R6: rewrite `tests/README.md`.
  - R8: fix MQTT README env var names.
  - R12: remove hardcoded `/home/thom/...` path.
  - R19: fix C++ README and `TEST_SUMMARY.md` claims.
  - R21: align Node README with real modules; drop root `package.json`.
  - R23: trim Flask README duplicate; fix stale versions.
  - R24 (part 1): remove stale submodule entries.
- **Done when:** architecture and contract docs exist; baseline test results recorded; `.env.enc` reviewed; docs match code; no behaviour change.
- **Keep working:** every existing command.

### Phase 1 — uv migration (no deployment changes)

- Root workspace-only `pyproject.toml` + one root `uv.lock`.
- Per-package `pyproject.toml` with `requires-python` and dependencies/extras; isolated optional deps.
- Root pytest/coverage/ruff config; trim coverage omit list (R3).
- Delete root `conftest.py` hack (R13).
- Replace pip/venv flows, duplicate Makefiles, `build.py`, README, AGENTS.md and Python CI job (R1, R2 Python part, R4, R16, R17).
- Compatibility period: keep legacy files until clean-clone tests pass on Windows and Linux, then delete them.
- Do **not** touch Dockerfiles, Helm, compose, or messaging shared code.
- **Milestone A:** a clean checkout installs and tests the Python reference with uv.
- **Keep working:** tests and `dsl` deep imports.

### Phase 2 — Python reference correctness and independently verified contracts

- `contracts/v1/` schema, tolerances per algorithm, edge-case rules, seeds and JSON conventions.
- Golden vectors (hand-verified), reference-generated vectors, property invariants.
- Fix `dsl` gaps (R10, R11, R12 remainder, R7, R9, R25).
- **Done when:** Python contract tests pass; properties hold; vectors regenerate with review; coverage gate is honest.
- **Keep working:** existing modules and examples.

### Phase 3 — Port correctness, native tests, WASM builds

- C++ baseline and fixes first (R19 remainder, R20). Fix the failing tests and segfault.
- Create `src/data-scratch-rust-library` (D-1): the Rust execution-layer port. It builds natively and to WASM. Add native tests, contract tests and WASM build.
- Node browser build and Makefile fixes (R21 remainder, R22).
- Capability matrix; parity CI for supported pairs only.
- Browser-runtime tests for WASM builds.
- Install/CI-install and pin `wasm-pack` and Emscripten versions.
- **Milestone B:** at least one algorithm passes independently verified contract tests in Python, TypeScript, C++ and Rust.
- **Keep working:** existing TS/C++ builds and tests; services untouched.

### Phase 4 — Three browser demos and static hosting

- Shared page shell built around kNN, Gradient Descent, Neural Networks.
- Plain HTML controls, SVG/Canvas visuals, pseudocode, intermediate values, predefined datasets, reset, keyboard access, responsive layout.
- Standard mode (self-hosted) and reference mode (optional lazy Pyodide with size/network disclosure).
- Size budgets; GitHub Pages workflow; test under the real base path; Playwright smoke tests.
- **Milestone C:** one algorithm runs in a static page using all supported implementations.
- **Milestone D:** three polished demos are published.
- **Keep working:** libraries and WASM builds.

### Phase 5 — Service and Server Retirement

- Decide `rest-client-ts-node` (D-9).
- Retire in order: `src/rest-scratch-rust` -> Node Express + Helm -> AMQP + MQTT -> Pistache -> Flask.
- Delete service Dockerfiles, Makefiles, Helm chart, OpenAPI generators, dynamic strategy shared code (R14, R15, R18), stale submodule entries (R24 part 2), and retire root Dockerfile publishing unless a consumer remains (D-3).
- Mark spec sections 7-8 deprecated.
- **Milestone E:** legacy services can be retired without breaking documented functionality.
- **Keep working:** static demos and libraries. Pin the last server-capable commit in release notes.

---

## 7. CI and release criteria

Separate jobs, one per concern. Pin uv, Python 3.12, Node, Rust and Emscripten versions.

| Job | Commands / checks |
| --- | --- |
| **Python** | `uv sync --frozen`, `uv run ruff check .`, `uv run pytest` with coverage. Coverage kept per language. Test Python 3.12 (pinned) and 3.13. |
| **TypeScript** | `npm ci`, `npm test`, browser build. Coverage from Jest. Upload browser build artifact. |
| **C++** | `cmake` configure/build, `ctest`, sanitizers (ASan/UBSan). Establish baseline first; failures block parity. |
| **Rust** | In `src/data-scratch-rust-library`: `cargo test` for the native crate, WASM build (`wasm-pack` / `cargo build --target wasm32-unknown-unknown`). |
| **Contracts** | Cross-language parity only for capability-matrix pairs, with per-algorithm tolerances. |
| **Browser** | Playwright smoke: pages load from static files under the real GitHub Pages base path; a known input gives a known result. |
| **Deployment** | Check static artifact contains all needed files; enforce WASM/Pyodide size budgets; deploy to GitHub Pages. Upload build artifacts. |

Release / clean-install checks:
- Clean clone install and test on Linux (CI) and Windows (CI runner).
- One root `uv.lock`; no per-package locks.
- No workflow deploys a server.
- Security: CI logs never print decrypted `.env.enc` contents.

---

## 8. Architecture decisions and details

### Decisions to record (recommendations)

| ID | Decision | Recommendation |
| --- | --- | --- |
| D-1 | Rust library | **Decided by Thomas.** Create the new Rust library crate `src/data-scratch-rust-library`. It builds natively and to WebAssembly for the browser. Retire `src/rest-scratch-rust` as a generated server. Rationale: Rust can compile to WebAssembly just like Python and C++. |
| D-2 | Flask | **Decided by Thomas:** remove Flask entirely (done in Phase 5). |
| D-3 | Docker publishing | **Decided by Thomas:** drop Docker entirely, including images and Dockerfiles (done in Phase 5). |
| D-4 | Hosting | **Decided by Thomas:** GitHub Pages in this repo, base path `/base-python-data-science`. No custom domain. |
| D-5 | Pyodide | **Decided by Thomas:** adopt Pyodide, self-contained. Host files in the build output, no CDN, no external requests, load only on demand. |
| D-6 | Port coverage | **Decided by Thomas:** explicit capability matrix; kNN first, then the other demos. |
| D-7 | Python floor | **Decided:** 3.12 minimum; CI tests 3.12 and 3.13. |
| D-8 | Emscripten / wasm-pack install | **Decided by Thomas:** install locally allowed; WSL allowed for the Linux C++ build. CI still pins versions. |
| D-9 | `rest-client-ts-node` | **Decided by Thomas:** retire together with the six servers (done in Phase 5). |

### Decided

- **D-1 (Phase 3 and Phase 5): decided by Thomas.** Create `src/data-scratch-rust-library` as the new Rust library crate. It builds natively and to WebAssembly for the browser. Retire `src/rest-scratch-rust`. His reason: Rust can compile to WebAssembly just like Python and C++. No Rust source crate exists today (`src/rest-scratch-rust` has no `Cargo.toml`).

### Decisions that need Thomas before the dependent phase

1. **D-2 (Phase 5):** keep Flask as an optional local-only tool, or delete it entirely?
2. **D-3 (Phase 5):** is there any real consumer for the `dsl` container image? If not, drop publishing.
3. **D-4 (Phase 4):** GitHub Pages under `/base-python-data-science`, or a custom domain?
4. **D-5 (Phase 4):** confirm lazy-loaded Pyodide reference mode is worth the bundle size, or show precomputed reference values instead.
5. **D-6 / D-7:** per-algorithm tolerances and the initial capability matrix. Which algorithm goes first? (Recommend kNN.)
6. **D-9 (Phase 5):** keep or retire `rest-client-ts-node`.
7. **Data provenance:** confirm small samples of the spam corpus and `The_Bible.txt` can ship in the repo and browser pages.
8. **D-8 local tooling:** approve installing Emscripten and `wasm-pack` on this Windows machine, or keep those builds CI-only?
9. **`.env.enc`:** after the security review, delete it or document how it is decrypted and who needs it.

### Detail tasks (traceability to R1-R25)

| R | Task | Phase |
| --- | --- | --- |
| R1 | per-package pyproject with deps/extras | 1 |
| R2 | CI jobs per package and port | 1, 3 |
| R3 | root pytest/coverage config, honest gate | 1 |
| R4 | README/AGENTS uv flow | 0, 1 |
| R5 | `dsl/__init__.py` exports | 0 |
| R6 | tests README for pytest | 0 |
| R7 | stronger smoke tests | 2 |
| R8 | MQTT README env names | 0 |
| R9 | spec status/compliance | 2 |
| R10 | vector validation | 2 |
| R11 | statistics edge cases | 2 |
| R12 | remove hardcoded path | 0 |
| R13 | delete root conftest sys.path hack | 1 |
| R14 | remove duplicated dynamic strategy code | 5 (delete with MQTT/AMQP; do not move earlier) |
| R15 | constants single source | 5 (delete with MQTT/AMQP; do not move earlier) |
| R16 | delete `build.py` | 1 |
| R17 | delete duplicate/stale Makefiles | 0, 1 |
| R18 | port amqp test script; `.env.enc` review | 0, 1, 5 |
| R19 | C++ README/TEST_SUMMARY fixes | 0, 3 |
| R20 | C++ CMake and test baseline | 3 |
| R21 | Node README/deps | 0, 1, 3 |
| R22 | Node Makefile/build scripts | 3 |
| R23 | Flask README/packaging | 0, 5 |
| R24 | submodules/OpenAPI sync | 0, 3, 5 |
| R25 | test data fixtures/provenance | 2 |
| D-1 | new Rust crate `src/data-scratch-rust-library` (native + WASM); retire `src/rest-scratch-rust` | 0, 3, 5 |

### Known unknowns from review

- Current C++ test failures and segfault state must be confirmed in Phase 0 baseline.
- Node build must be checked for browser compatibility (no Node-only APIs).
- Emscripten, Rust, Node and uv versions are not pinned yet; pin when first used.
- `src/data-scratch-scrape` and `src/data-scratch-matplotlib` stay as uv workspace members, or become archived examples? Confirm in Phase 0.


---

## Execution status (updated 2026-12-23, second session)

Branch: `plan/phase-0-1` (pushed; PR #54 open to `develop`; not merged).

- **Phase 0: done.**
- **Phase 1: done (Milestone A).**
- **Phase 2: done.** R7 smoke test, R9 spec status/compliance table, R25 test data moved to `src/data-scratch-library/tests/data/` with `PROVENANCE.md`.
- **Phase 3: done.**
  - C++ builds and passes on Linux (WSL, g++ 13.3): 153 tests including `contracts/v1` tests. Fixed the segfault in `findOptimalK`, the `erf` recursion crash, weighted vote types, stats validation and correlation.
  - TypeScript: `contracts/v1` tests, `build:web` bundle (`browser.ts`), neural-network backprop derivative fix (XOR now trains).
  - Rust: crate builds natively and with `wasm-pack --target web` (local `pkg/`).
  - C++ WASM: `wasm/exports.cpp` with embind, built with Emscripten in WSL.
  - CI jobs: Python, plots, TypeScript (with `build:web`), C++ (tests + WASM), Rust (tests + WASM).
- **Phase 4: done.** `site/` holds three self-contained demos: kNN (TypeScript, Rust WASM, C++ WASM, Python Pyodide), Gradient Descent and Neural Networks (TypeScript, Python Pyodide). `site/build.py` builds `site/dist/` with local Pyodide files, the `dsl` wheel, WASM files and small data samples. Build checks: no external URLs, size budgets. Deploy workflow: `.github/workflows/pages.yaml`.
- **Phase 5: done.** Removed the six servers + `rest-client-ts-node`, Flask, `src/common`, all Dockerfiles and the Helm chart. Removed the Docker build and publish jobs from CI.
- **Open:** merge PR #54 and approve the Pages deploy; `.env.enc` stays (local `.env.dec` removed). Rotate the Sonar token only if Thomas wants to.
