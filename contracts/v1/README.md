# Contract v1

Schema and edge-case rules for the shared contract.

## Vector file format

Path: `contracts/v1/vectors/<algorithm>.json`

```json
{
  "algorithm": "vector_add",
  "module": "dsl.c04_linear_algebra.e0401_vectors",
  "function": "vector_add",
  "cases": [
    {
      "name": "golden_add_2d",
      "source": "golden",
      "input": {"v": [1, 2], "w": [3, 4]},
      "expected": [4, 6]
    },
    {
      "name": "length_mismatch",
      "source": "golden",
      "input": {"v": [1, 2], "w": [1, 2, 3]},
      "error": "ValueError"
    }
  ]
}
```

Rules:
- `source` is `golden` (hand-verified from the textbook maths) or `reference` (generated from `dsl`, reviewed, committed).
- `input` keys are the function argument names, in any order.
- A case has either `expected` or `error`, not both.
- Error cases are part of the contract. `error` is the error class name in the reference language. Ports throw their usual error; the test checks that the call fails.
- JSON numbers are IEEE-754 doubles. NaN and infinity are not allowed in JSON vectors.

## Property file format

Path: `contracts/v1/properties/<algorithm>.json`

```json
{
  "algorithm": "vector_add",
  "invariant": "commutative",
  "cases": [[[1, 2], [3, 4]]]
}
```

Supported invariants for v1: `commutative` (applies the function to the arguments in both orders and expects equal results).

## Tolerances

Per algorithm in `contracts/v1/tolerances.json`:

```json
{"vector_add": {"abs": 1e-12, "rel": 1e-12}}
```

A result matches when `abs(got - expected) <= max(abs_tol, rel_tol * abs(expected))`.
Integer values must match exactly. No global tolerance exists.

## Edge-case conventions (v1)

- **NaN, infinity, signed zero**: inputs are finite. Outputs are finite. `-0.0` equals `0.0`.
- **Empty input**: `vector_sum([])`, `mean([])`, `median([])`, `quantile([], p)`, `mode([])` raise `ValueError`.
- **Dimension mismatch**: `vector_add`, `vector_subtract` and `dot` raise `ValueError`.
- **Range errors**: `quantile` raises `ValueError` when `p` is not in `[0, 1]`. `quantile(x, 0.0)` returns `min(x)` and `quantile(x, 1.0)` returns `max(x)`.
- **Seeds**: no contract-covered v1 function uses random numbers. Random functions are not contract-covered in v1.
- **Ordering**: `mode` returns values in first-seen order of the input. `knn_classify` breaks ties by removing the farthest neighbour; the test data has no tie within `k` unless a case says so.
- **Errors**: represented by the error class name, not by a value.

## Capability matrix

`contracts/v1/capability-matrix.json` lists the supported `(algorithm, language)` pairs.
CI runs parity tests only for those pairs. Add a pair only when the implementation passes the contract tests.

Current scope: 40 algorithms (one vector file and tolerance each). The 8 original
algorithms cover Python, TypeScript, Rust and C++. The 32 added algorithms cover
Python and TypeScript. `generate_vectors.py` regenerates the 32 added vector
files from the `dsl` reference.
