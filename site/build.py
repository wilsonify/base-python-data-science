#!/usr/bin/env python3
"""Build the static demos site into site/dist.

Self-contained: copies all assets into site/dist. No CDN, no external requests.
Run from the repo root:  uv run python site/build.py
Optional env vars:
  SITE_PYODIDE_DIR  path to the pyodide npm package (default: site/node_modules/pyodide)
  UV                path to the uv executable (default: uv on PATH)
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
DIST = SITE / "dist"

MAX_FILE_BYTES = 25 * 1024 * 1024
MAX_TOTAL_BYTES = 60 * 1024 * 1024
MAX_TS_BUNDLE_BYTES = 500 * 1024
PYODIDE_FILES = [
    "pyodide.mjs",
    "pyodide.asm.js",
    "pyodide.asm.wasm",
    "python_stdlib.zip",
    "pyodide-lock.json",
    "package.json",
]
STATIC_SUFFIXES = {".html", ".js", ".css"}


def static_files() -> list[str]:
    """All authored site files, excluding build output and node_modules."""
    files = []
    for path in sorted(SITE.rglob("*")):
        if not path.is_file() or path.suffix not in STATIC_SUFFIXES:
            continue
        rel = path.relative_to(SITE)
        if rel.parts[0] in ("dist", "node_modules"):
            continue
        files.append(rel.as_posix())
    return files


def fail(message: str) -> None:
    print(f"BUILD FAILED: {message}", file=sys.stderr)
    sys.exit(1)


def copy_file(src: Path, rel_dest: str) -> None:
    if not src.is_file():
        fail(f"missing build output: {src}")
    dest = DIST / rel_dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest)


def copy_tree(src: Path, rel_dest: str) -> None:
    if not src.is_dir():
        fail(f"missing build output directory: {src}")
    # Skip .gitignore files (wasm-pack writes one with "*"): the published
    # branch must track every file in the site.
    shutil.copytree(
        src,
        DIST / rel_dest,
        dirs_exist_ok=True,
        ignore=shutil.ignore_patterns(".gitignore"),
    )


def check_no_external_refs() -> None:
    """Fail if an authored page file points to an external URL."""
    for rel in static_files():
        text = (DIST / rel).read_text(encoding="utf-8", errors="replace")
        for line in text.splitlines():
            if "http://" in line or "https://" in line:
                fail(f"external URL in {rel}: {line.strip()[:120]}")


def write_samples() -> None:
    data_dir = ROOT / "src" / "data-scratch-library" / "tests" / "data"
    spam = sorted((data_dir / "spam").glob("*"))[0]
    spam_bytes = spam.read_bytes()[:600]
    bible_bytes = (data_dir / "The_Bible.txt").read_bytes()[:1500]
    out = DIST / "assets" / "data"
    out.mkdir(parents=True, exist_ok=True)
    (out / "spam-sample.txt").write_bytes(spam_bytes)
    (out / "bible-sample.txt").write_bytes(bible_bytes)
    (out / "PROVENANCE.md").write_text(
        "# Data Samples\n\n"
        "- `spam-sample.txt`: first 600 bytes of one message from the spam/ham corpus in\n"
        "  `src/data-scratch-library/tests/data/spam/` (from the *Data Science from\n"
        "  Scratch* companion data). Educational sample.\n"
        "- `bible-sample.txt`: first 1500 bytes of `The_Bible.txt` in\n"
        "  `src/data-scratch-library/tests/data/` (Project Gutenberg, King James Version,\n"
        "  public domain).\n\n"
        "These are deliberately small excerpts. See the full provenance table in the\n"
        "repository at `src/data-scratch-library/tests/data/PROVENANCE.md`.\n",
        encoding="utf-8",
    )


def main() -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    # 1. Authored static pages
    for rel in static_files():
        copy_file(SITE / rel, rel)
    # Stop GitHub Pages from running Jekyll on the static files.
    (DIST / ".nojekyll").write_text("", encoding="utf-8")

    # 2. TypeScript browser bundle
    ts_bundle = ROOT / "src" / "data-scratch-node-library" / "dist" / "web" / "ts-data-scratch.js"
    copy_file(ts_bundle, "assets/js/ts-data-scratch.js")
    if ts_bundle.stat().st_size > MAX_TS_BUNDLE_BYTES:
        fail(f"TypeScript bundle is too large: {ts_bundle.stat().st_size} bytes")

    # 3. Rust WASM package (wasm-pack --target web)
    rust_pkg = ROOT / "src" / "data-scratch-rust-library" / "pkg"
    copy_tree(rust_pkg, "assets/wasm/rust")

    # 4. C++ WASM module (Emscripten)
    cpp_dir = ROOT / "src" / "data-scratch-cpp-library" / "wasm" / "dist"
    for name in ("dscpp.js", "dscpp.wasm"):
        copy_file(cpp_dir / name, f"assets/wasm/cpp/{name}")

    # 5. Python reference: dsl wheel + self-hosted Pyodide files
    uv = os.environ.get("UV") or shutil.which("uv")
    if not uv:
        fail("uv not found on PATH (set UV)")
    py_dir = DIST / "assets" / "py"
    py_dir.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [uv, "build", "--package", "dsl", "--wheel", "--out-dir", str(py_dir)],
        cwd=ROOT,
        check=True,
    )
    wheels = list(py_dir.glob("dsl-*.whl"))
    if not wheels:
        fail("dsl wheel was not built")
    wheels[0].replace(py_dir / "dsl.whl")
    (py_dir / ".gitignore").unlink(missing_ok=True)

    pyodide_dir = Path(os.environ.get("SITE_PYODIDE_DIR") or (SITE / "node_modules" / "pyodide"))
    if not pyodide_dir.is_dir():
        fail(f"pyodide package not found: {pyodide_dir} (run: npm ci --prefix site)")
    for name in PYODIDE_FILES:
        copy_file(pyodide_dir / name, f"assets/pyodide/{name}")

    # 6. Small data samples with provenance
    write_samples()

    # 7. Checks: no external references, size budgets
    check_no_external_refs()
    total = 0
    largest = ("", 0)
    for path in DIST.rglob("*"):
        if path.is_file():
            size = path.stat().st_size
            total += size
            if size > largest[1]:
                largest = (str(path.relative_to(DIST)), size)
            if size > MAX_FILE_BYTES:
                fail(f"file over size budget: {path} ({size} bytes)")
    if total > MAX_TOTAL_BYTES:
        fail(f"site over size budget: {total} bytes")
    print(f"Built {DIST}")
    print(f"  files: {sum(1 for p in DIST.rglob('*') if p.is_file())}")
    print(f"  total size: {total / (1024 * 1024):.2f} MB (budget {MAX_TOTAL_BYTES / (1024 * 1024):.0f} MB)")
    print(f"  largest file: {largest[0]} ({largest[1] / (1024 * 1024):.2f} MB)")
    print("  external reference check: passed")


if __name__ == "__main__":
    main()

