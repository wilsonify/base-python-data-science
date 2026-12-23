# Tests for `dsl` (Data Science from Scratch)

The test suite runs with **pytest** through the uv workspace. From the repo root:

```bash
uv sync
uv run pytest src/data-scratch-library/tests
```

Run one file or one test:

```bash
uv run pytest src/data-scratch-library/tests/test_c01_intro/test_c01_user.py
uv run pytest src/data-scratch-library/tests -k knn
```

The shared pytest and coverage config (including the coverage gate) lives in the root `pyproject.toml`.

## Test structure

- Test files are named `test_*.py` and live in per-chapter folders.
- Test functions start with `test_`.
- Shared fixtures are in `tests/conftest.py`.
- Tests use plain `assert` and `pytest` features such as `pytest.mark.parametrize`, `pytest.mark.skip` and `pytest.approx`.

## Legacy runner (to be removed)

`test_runner.py` is an old standalone runner that works without pytest. Some test files still import `parametrize`, `Approx` or `skip` from it. It is kept as a fallback only:

```bash
cd src/data-scratch-library/tests
python test_runner.py
```

Do not add new tests that use `test_runner`. Schedule its removal as part of the test cleanup in `docs/adoption-plan.md`.
