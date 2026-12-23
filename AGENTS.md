# AI Agent Guidance — Base Python Data Science

## Python Environment

- **Use uv.** It is the one Python package manager for this repository.
- The workspace lockfile is `uv.lock` at the repo root. Do not add per-package lockfiles.
- Install the baseline workspace (stdlib-only packages plus dev tools) with:

  ```bash
  uv sync
  ```

- Optional extras are isolated. Install one only when you need it:

  ```bash
  uv sync --package dsl --extra ml
  uv sync --package data-plots-from-scratch --extra plots
  uv sync --package data-scrape-from-scratch --extra scrape
  ```

## Running Commands

- **Never use the system interpreter or a hand-built `.venv`.** Prefix commands with `uv run`:

  ```bash
  uv run pytest
  uv run ruff check .
  ```

- `uv run` works on Windows and Unix. Do not use `.venv/bin/...` or `source .venv/bin/activate`.

## Tests

```bash
uv run pytest src/data-scratch-library/tests
```

The root `pyproject.toml` holds the shared pytest and coverage config.

## Linting

```bash
uv run ruff check .
```

## Other languages

- TypeScript/Node: `npm ci` and `npm test` in `src/data-scratch-node-library`.
- C++: CMake in `src/data-scratch-cpp-library`.
- Rust: cargo in `src/data-scratch-rust-library` (new crate, decision D-1).

## VS Code

The `.vscode/settings.json` sets the Ruff formatter. Select the `.venv` interpreter that `uv sync` creates if you use the VS Code Python extension.
