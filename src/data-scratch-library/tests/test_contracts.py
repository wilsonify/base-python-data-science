"""Run the shared contract (contracts/v1) against the Python reference (dsl)."""
import importlib.util
import json
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[3]
CONTRACTS_DIR = REPO_ROOT / "contracts" / "v1"

_spec = importlib.util.spec_from_file_location("contract_checks", CONTRACTS_DIR / "checks.py")
checks = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(checks)

MATRIX = json.loads((CONTRACTS_DIR / "capability-matrix.json").read_text(encoding="utf-8"))
PYTHON_ALGORITHMS = sorted(p["algorithm"] for p in MATRIX["pairs"] if p["language"] == "python")


@pytest.mark.parametrize("algorithm", PYTHON_ALGORITHMS)
def test_contract_vectors(algorithm):
    rows = checks.run_vectors(algorithm)
    failures = [f"{name}: {msg}" for name, ok, msg in rows if not ok]
    assert not failures, f"{algorithm} contract failures: " + "; ".join(failures)


@pytest.mark.parametrize(
    "algorithm",
    sorted(p.stem for p in (CONTRACTS_DIR / "properties").glob("*.json")),
)
def test_contract_properties(algorithm):
    rows = checks.run_properties(algorithm)
    failures = [f"{name}: {msg}" for name, ok, msg in rows if not ok]
    assert not failures, f"{algorithm} property failures: " + "; ".join(failures)
