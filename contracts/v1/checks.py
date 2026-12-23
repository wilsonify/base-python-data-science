"""Shared contract test runner (contracts/v1).

Loads vectors and properties from contracts/v1/ and checks a target function.
Used by the Python reference (src/data-scratch-library/tests/test_contracts.py).
See contracts/v1/README.md for the schema.
"""
from __future__ import annotations

import importlib
import json
import math
from pathlib import Path
from typing import Any, Callable

CONTRACTS_DIR = Path(__file__).resolve().parent
TOLERANCES = json.loads((CONTRACTS_DIR / "tolerances.json").read_text(encoding="utf-8"))


def load_vectors(algorithm: str) -> dict:
    return json.loads((CONTRACTS_DIR / "vectors" / f"{algorithm}.json").read_text(encoding="utf-8"))


def load_properties(algorithm: str) -> dict:
    return json.loads((CONTRACTS_DIR / "properties" / f"{algorithm}.json").read_text(encoding="utf-8"))


def resolve_callable(spec: dict) -> Callable:
    module = importlib.import_module(spec["module"])
    return getattr(module, spec["function"])


def _as_lists(value: Any) -> Any:
    if isinstance(value, (list, tuple)):
        return [_as_lists(v) for v in value]
    if isinstance(value, dict):
        return {k: _as_lists(v) for k, v in value.items()}
    return value


def matches(got: Any, expected: Any, tol: dict) -> bool:
    """Compare a result with an expected value using the per-algorithm tolerance."""
    if _as_lists(got) == _as_lists(expected):
        return True
    got = _as_lists(got)
    if isinstance(expected, list):
        if not isinstance(got, list) or len(got) != len(expected):
            return False
        return all(matches(g, e, tol) for g, e in zip(got, expected))
    if isinstance(expected, dict):
        if not isinstance(got, dict) or set(got.keys()) != set(expected.keys()):
            return False
        return all(matches(got[k], expected[k], tol) for k in expected)
    if isinstance(expected, (int, float)) and not isinstance(expected, bool):
        if not isinstance(got, (int, float)) or isinstance(got, bool):
            return False
        if math.isnan(got):
            return False
        allowed = max(tol.get("abs", 0.0), tol.get("rel", 0.0) * abs(expected))
        return abs(got - expected) <= allowed
    return got == expected


def run_vectors(algorithm: str, fn: Callable | None = None) -> list[tuple[str, bool, str]]:
    """Run all vector cases for an algorithm. Returns (name, ok, message) rows."""
    spec = load_vectors(algorithm)
    fn = fn or resolve_callable(spec)
    tol = TOLERANCES[spec["algorithm"]]
    rows = []
    for case in spec["cases"]:
        name = case["name"]
        try:
            got = fn(**case["input"])
        except Exception as exc:  # noqa: BLE001 - error cases are part of the contract
            if "error" in case:
                ok = type(exc).__name__ == case["error"]
                rows.append((name, ok, "" if ok else f"expected {case['error']}, got {type(exc).__name__}"))
            else:
                rows.append((name, False, f"unexpected error: {type(exc).__name__}: {exc}"))
            continue
        if "error" in case:
            rows.append((name, False, f"expected {case['error']}, got result {got!r}"))
        elif "expected" in case:
            ok = matches(got, case["expected"], tol)
            rows.append((name, ok, "" if ok else f"expected {case['expected']!r}, got {got!r}"))
        else:
            rows.append((name, False, "case has neither expected nor error"))
    return rows


def run_properties(algorithm: str, fn: Callable | None = None) -> list[tuple[str, bool, str]]:
    """Run property invariants for an algorithm."""
    spec = load_properties(algorithm)
    fn = fn or resolve_callable(spec)
    tol = TOLERANCES[spec["algorithm"]]
    rows = []
    if spec["invariant"] != "commutative":
        return [(spec["invariant"], False, f"unsupported invariant {spec['invariant']}")]
    names = spec.get("parameter_names", ["v", "w"])
    for i, case in enumerate(spec["cases"]):
        a = fn(**{names[0]: case[0], names[1]: case[1]})
        b = fn(**{names[0]: case[1], names[1]: case[0]})
        ok = matches(a, b, tol)
        rows.append((f"commutative[{i}]", ok, "" if ok else f"{a!r} != {b!r}"))
    return rows
