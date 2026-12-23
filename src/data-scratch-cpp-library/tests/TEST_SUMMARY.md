# C++ Data Science Library Test Summary

## Overview

This document summarizes the GoogleTest suite for the C++ Data Science Library.
The Python `dsl` package is the reference. The C++ port must match it.

## Test structure

### Test files

- `test_linear_algebra.cpp` - vector and matrix operations
- `test_statistics.cpp` - statistics functions and measures
- `test_probability.cpp` - probability distributions and random functions
- `test_machine_learning.cpp` - ML utilities and performance metrics
- `test_knn.cpp` - k-nearest neighbors
- `test_contracts.cpp` - shared contract `contracts/v1/` (vectors and one property)

### Test framework

- **Framework**: GoogleTest (gtest), CMake FetchContent if the system package is absent
- **C++ Standard**: C++20
- **Build System**: CMake
- **Coverage**: optional code coverage with lcov

## Current results

Verified on Linux (Ubuntu, WSL2) with g++ 13.3 and CMake 4.5.1, 2026-12-23.

| Suite | Tests | Passing | Failing |
|---|---|---|---|
| LinearAlgebra | 32 | 32 | 0 |
| Statistics | 40 | 40 | 0 |
| Probability | 19 | 19 | 0 |
| MachineLearning | 25 | 25 | 0 |
| KNN | 35 | 35 | 0 |
| Contracts (`contracts/v1`) | 2 | 2 | 0 |
| **Total** | **153** | **153** | **0** |

`ctest` passes 7/7 (including `ContractTests`).

Windows MSVC was not re-tested after these fixes. The earlier MSVC failure
(`weightedKnnClassify` template instantiation) was a template type bug in
`weightedVotes`; that map now uses `double` weights. Verify on Windows CI
before claiming MSVC support.

## Contract tests

`test_contracts.cpp` loads `contracts/v1/vectors/*.json` for `vector_add`,
`vector_subtract`, `dot`, `mean`, `median`, `quantile`, `mode` and
`knn_classify`, plus `contracts/v1/properties/vector_add.json` (commutative).
Tolerances are copied into the test from `contracts/v1/tolerances.json`.
Contract location: `$DSCPP_CONTRACTS_DIR`, or the repo root compiled in as
`DSCPP_CONTRACTS_DEFAULT`, or walk up from the current directory.

## Library changes in this pass

- `Counter` and `make_histogram` keys now use Python-style number text (`"1.0"`, `"2.0"`).
- `mode` returns all modes in first-seen input order, and throws on empty input.
- `mean`, `median`, `quantile`, `mode` throw `std::invalid_argument` on empty input (same as Python `ValueError`).
- `quantile` throws for `p` outside `[0, 1]`.
- `correlation` uses `covariance / stdev_x / stdev_y` without the old `+ 0.0001` epsilon.
- `normal_cdf` uses `std::erf` (same accuracy as Python `math.erf`).
- `inverse_normal_cdf` applies `mu` and `sigma` for non-standard normals, like the Python reference.
- `normal_pdf` and `normal_cdf` throw `std::invalid_argument` for `sigma == 0` (Python divides by zero and raises).
- The library no longer defines its own global `erf()`; it used to recurse through `std::erf`. `double erf(double)` from `<cmath>` is used.
- `weightedKnnClassify` accumulates `double` weights in `std::map<T, double>` (the old `int` map truncated weights).
- `knnCrossValidate` returns `0.0` for empty data and `1.0` for a single point (no empty train set).
- `findOptimalK` no longer crashes on empty data and no longer clamps `maxK` to the data size (same loop as the TypeScript port).

## Test expectation corrections (tests were wrong, Python reference is right)

- `StatisticsTest.Bucketize`: `bucketize(0.5, 0.5)` is `0.5`, not `0.0` (`floor(0.5/0.5) * 0.5`).
- `StatisticsTest.MeanEmpty`, `MedianEmpty`, `QuantileEmpty`, `ModeEmpty`: expect a throw now, not NaN or empty list.
- `ProbabilityTest.NormalPDF`: `normal_pdf(5, 2, 3)` is `0.0806569...`, not `0.10648267`.
- `ProbabilityTest.HandlesZeroVariance`: `sigma = 0` now throws (Python raises), instead of expecting infinity/step values.
- `ProbabilityTest.HandlesNegativeParameters`: `normal_pdf(0, 0, -1)` is `-normal_pdf(0, 0, 1)`, as in Python.
- `MachineLearningTest.F1Score`: expected F1 was computed from `p=0.8, r=0.6`, but the inputs give `precision=0.8`, `recall=80/133`; F1 is `0.6866952789699571`.
- `MachineLearningTest.HandlesLargeNumbers`, `HandlesSmallNumbers`: `accuracy` with `tp=tn=1e6`, `fp=fn=1e5` is `0.909091`, not `0.833333`.

## Running tests

```bash
cd tests
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build -j 4
cd build
./test-data-scratch-cpp
ctest --output-on-failure
```

If you run the binary outside the repo (for example a copied build), set
`DSCPP_CONTRACTS_DIR=/path/to/repo/contracts/v1`.

### Individual suites

```bash
./test-data-scratch-cpp --gtest_filter="LinearAlgebra*"
./test-data-scratch-cpp --gtest_filter="Statistics*"
./test-data-scratch-cpp --gtest_filter="Probability*"
./test-data-scratch-cpp --gtest_filter="MachineLearning*"
./test-data-scratch-cpp --gtest_filter="KNN*"
./test-data-scratch-cpp --gtest_filter="Contracts*"
```
