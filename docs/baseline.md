# Baseline Results (Phase 0)

Recorded before Phase 1 changes. Purpose: know the starting state (see `docs/adoption-plan.md`, Phase 0).

Date: 2026-12-23. Machine: Windows, Git Bash. Toolchain: Python 3.13.1, uv 0.13.1, Node 24.15.0, rustc/cargo 1.99.0, cmake with MSVC.

## Python `dsl` (`src/data-scratch-library`)

- Command: `pytest src/data-scratch-library/tests`
- Result: **1036 passed, 2 skipped**, 1 warning.
- Coverage: **84.29%** against the old 90% gate (the gate failed as configured).
- The old config omitted whole chapters (`c01`, `c02`, `c07`, `c09`, `c10`, `c26`, `c27`, `e01_*`). The root config in Phase 1 removes those omits and sets the gate to the measured floor (84%) until Phase 2 raises coverage.

## Python plots (`src/data-scratch-matplotlib`)

- Not installed in the old CI. With its extras installed:
- Result: **20 passed**.

## Python scrape (`src/data-scratch-scrape`)

- Not installed in the old CI. With its extras installed:
- Result: **16 passed, 3 failed**. The 3 failures call live web pages and the Twitter API. They need the network and credentials, so they are not in CI.
- Decision: keep the scrape package out of CI until the network tests are marked or replaced.

## TypeScript (`src/data-scratch-node-library`)

- Command: `npm test`
- Result: **15 suites, 652 tests passed**.

## C++ (`src/data-scratch-cpp-library`)

- Linux baseline from `tests/TEST_SUMMARY.md`: 159 tests, 152 passed, 6 failed, 1 segmentation fault (`FindOptimalKEdgeCases`).
- Windows MSVC (this machine): **the library did not build** (`cmake --build` failed). The error is a template instantiation error in `dsp::weightedKnnClassify` at `dscpp/c12_k_nearest_neighbors/nearest_neighbors.cpp:333`. No tests could run.
- This blocks Milestone B. Fixes are Phase 3 work.

## Rust

- No library crate exists yet. `src/rest-scratch-rust` is a generated REST server with no `Cargo.toml` (deprecated by D-1).
- `rustc 1.99.0` and the `wasm32-unknown-unknown` target are installed on this machine.

## Other tools

- `wasm-pack`: not installed (decision D-8: CI-first install).
- Emscripten (`emcc`): not installed (decision D-8: CI-first install).
- Playwright browsers: not checked.
