"""Measures of central tendency."""
from collections import Counter
from typing import List


def mean(xs: List[float]) -> float:
    """Return the arithmetic mean of *xs*.

    Raises ValueError when *xs* is empty.
    """
    if not xs:
        raise ValueError("mean: xs must not be empty")
    return sum(xs) / len(xs)


def median(v: List[float]) -> float:
    """Return the 'middle-most' value of *v*.

    Raises ValueError when *v* is empty.
    """
    n = len(v)
    if n == 0:
        raise ValueError("median: Cannot compute median of an empty list")
    sorted_v = sorted(v)
    midpoint = n // 2
    if n % 2 == 1:
        return sorted_v[midpoint]
    lo = midpoint - 1
    hi = midpoint
    return (sorted_v[lo] + sorted_v[hi]) / 2.0


def quantile(x: List[float], p: float) -> float:
    """Return the p-th percentile value in *x* (0 <= p <= 1).

    Raises ValueError for an empty list or a p outside [0, 1].
    """
    if not x:
        raise ValueError("quantile: x must not be empty")
    if not 0 <= p <= 1:
        raise ValueError("quantile: p must be in [0, 1]")
    p_index = min(int(p * len(x)), len(x) - 1)
    return sorted(x)[p_index]


def mode(x: List[float]) -> List[float]:
    """Return a list of the most common values (more than one mode is possible).

    Raises ValueError when *x* is empty.
    """
    if not x:
        raise ValueError("mode: x must not be empty")
    counts = Counter(x)
    max_count = max(counts.values())
    return [x_i for x_i, count in counts.items() if count == max_count]
