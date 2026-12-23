# Rust Data Science Library (`data-scratch-rust-library`)

The Rust **execution-layer** port of the Python reference (`src/data-scratch-library`).
It is a normal library crate. It is not a server. Decision D-1 in `docs/adoption-plan.md`.

## What it does

- Pure functions that match the Python reference behaviour.
- Shared contract tests from `contracts/v1/`.
- Builds natively with cargo and to WebAssembly for browser demos.

Implemented in contract v1: `vector_add`, `vector_subtract`, `dot`, `mean`, `median`,
`quantile`, `mode`, `knn_classify`.

## Build and test

```bash
cd src/data-scratch-rust-library
cargo test          # native tests + contracts/v1 vectors
cargo build --release
```

WebAssembly build (CI-first, decision D-8; `wasm-pack` is not installed on every machine):

```bash
wasm-pack build --target web
```

The `crate-type` is `["cdylib", "rlib"]`. The `wasm` module exports thin
`wasm-bindgen` wrappers for the browser. Those wrappers compile only for
`wasm32`, so native tests stay clean. Browser adapters live in the demo site, not here.
