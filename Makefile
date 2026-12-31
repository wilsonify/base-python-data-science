# Top-level build entry point for the base-python-data-science workspace.
# Targets mirror the commands in .github/workflows/ci-cd.yaml and pages.yaml.

UV ?= uv
NPM ?= npm
CARGO ?= cargo
WASM_PACK ?= wasm-pack
CMAKE ?= cmake
CTEST ?= ctest
EMXX ?= em++

NODE_LIB := src/data-scratch-node-library
RUST_LIB := src/data-scratch-rust-library
CPP_LIB := src/data-scratch-cpp-library

.PHONY: all sync packages lint test test-python test-ts test-rust test-cpp \
        site site-tools ts-bundle rust-wasm cpp-wasm check clean help

all: packages test site

help:
	@echo "make all          - packages, tests, and site"
	@echo "make packages     - build all workspace Python packages into dist/"
	@echo "make test         - Python (library + plots), TypeScript, Rust, and C++ tests"
	@echo "make test-python  - library and plots tests"
	@echo "make test-ts      - TypeScript tests and browser bundle"
	@echo "make test-rust    - Rust tests, wasm32 check, and WASM package"
	@echo "make test-cpp     - C++ tests"
	@echo "make site         - build all WASM/JS prerequisites and site/dist"
	@echo "make check        - lint and run the test suites"
	@echo "make clean        - remove generated build outputs"

sync:
	$(UV) sync --frozen --no-build

packages:
	$(UV) build --all-packages --out-dir dist --clear

lint: sync
	$(UV) run --frozen --no-build ruff check .

test-python: sync
	$(UV) run --frozen --no-build pytest src/data-scratch-library/tests --cov=dsl --cov-report=term-missing --cov-branch --cov-fail-under=84
	$(UV) sync --frozen --no-build --package data-plots-from-scratch --extra plots --group dev
	PYTHONPATH=src/data-scratch-library $(UV) run --frozen --no-build --no-sync pytest -o addopts="" src/data-scratch-matplotlib/tests
	$(UV) sync --frozen --no-build

test-ts:
	cd $(NODE_LIB) && $(NPM) ci --ignore-scripts && $(NPM) test && $(NPM) run build:web

rust-wasm:
	cd $(RUST_LIB) && $(WASM_PACK) build --target web --release

test-rust:
	cd $(RUST_LIB) && $(CARGO) test --locked
	cd $(RUST_LIB) && $(CARGO) check --target wasm32-unknown-unknown
	$(MAKE) rust-wasm

test-cpp:
	$(CMAKE) -S $(CPP_LIB)/tests -B $(CPP_LIB)/tests/build -DCMAKE_BUILD_TYPE=Release
	$(CMAKE) --build $(CPP_LIB)/tests/build -j 4
	$(CTEST) --test-dir $(CPP_LIB)/tests/build --output-on-failure

test: test-python test-ts test-rust test-cpp

site-tools:
	$(NPM) ci --ignore-scripts --prefix site

ts-bundle:
	cd $(NODE_LIB) && $(NPM) ci --ignore-scripts && $(NPM) run build:web

cpp-wasm:
	@command -v $(EMXX) >/dev/null 2>&1 || { echo "em++ not found on PATH (install Emscripten 3.1.74 or set EMXX)"; exit 1; }
	mkdir -p $(CPP_LIB)/wasm/dist
	cd $(CPP_LIB) && $(EMXX) -O2 -std=c++20 -fexceptions -I dscpp \
		dscpp/c04_linear_algebra/linear_algebra.cpp \
		dscpp/c05_statistics/stats.cpp \
		dscpp/c06_probability/probability.cpp \
		dscpp/c11_machine_learning/machine_learning.cpp \
		dscpp/c12_k_nearest_neighbors/nearest_neighbors.cpp \
		wasm/exports.cpp \
		-lembind -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createDscppModule \
		-sALLOW_MEMORY_GROWTH=1 -sDISABLE_EXCEPTION_CATCHING=0 -o wasm/dist/dscpp.js

site: sync site-tools ts-bundle rust-wasm cpp-wasm
	$(UV) run --frozen --no-build python site/build.py

check: lint test

clean:
	rm -rf dist site/dist $(RUST_LIB)/pkg $(CPP_LIB)/wasm/dist $(NODE_LIB)/dist $(NODE_LIB)/coverage $(CPP_LIB)/tests/build site/node_modules
