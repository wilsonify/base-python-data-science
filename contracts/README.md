# Contracts

Shared, versioned test data that all language ports must match.
See `docs/ARCHITECTURE.md` (Section 3) and `docs/adoption-plan.md` (Phase 2).

## Layout

- `contracts/v1/` — version 1 of the contract. Do not change a released version in place; add `v2/` when rules break.
- `contracts/v1/README.md` — schema rules and edge-case conventions.
- `contracts/v1/tolerances.json` — per-algorithm tolerances.
- `contracts/v1/capability-matrix.json` — supported `(algorithm, language)` pairs.
- `contracts/v1/vectors/<algorithm>.json` — golden and reference-generated vectors.
- `contracts/v1/properties/<algorithm>.json` — property invariants.

## Rules

1. The Python `dsl` package defines behaviour.
2. Golden vectors come from textbook maths and are checked by a person. Never generate them with code.
3. Reference-generated vectors come from `dsl`. Regenerate them with a review, never auto-commit.
4. Error cases are part of the contract.
5. Tests run only for pairs listed in the capability matrix.
