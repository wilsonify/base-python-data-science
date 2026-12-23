"""
functions for working with vectors
"""
import math
from functools import reduce

from dsl.c04_linear_algebra import Vector


def _check_same_length(v: Vector, w: Vector, name: str) -> None:
    if len(v) != len(w):
        raise ValueError(f"{name}: vectors must be the same length")


def vector_add(v: Vector, w: Vector) -> Vector:
    """Add two vectors component-wise.

    Raises ValueError when the vectors have different lengths.
    """
    _check_same_length(v, w, "vector_add")
    return [v_i + w_i for v_i, w_i in zip(v, w)]


def vector_subtract(v: Vector, w: Vector) -> Vector:
    """Subtract two vectors component-wise.

    Raises ValueError when the vectors have different lengths.
    """
    _check_same_length(v, w, "vector_subtract")
    return [v_i - w_i for v_i, w_i in zip(v, w)]


def vector_sum(vectors):
    """Sum a non-empty list of vectors component-wise."""
    if not vectors:
        raise ValueError("vector_sum: vectors must not be empty")
    return reduce(vector_add, vectors)


def scalar_multiply(c, v):
    return [c * v_i for v_i in v]


def vector_mean(vectors):
    """compute the vector whose i-th element is the mean of the
    i-th elements of the input vectors"""
    n = len(vectors)
    return scalar_multiply(1 / n, vector_sum(vectors))


def dot(v: Vector, w: Vector) -> float:
    """v_1 * w_1 + ... + v_n * w_n

    Raises ValueError when the vectors have different lengths.
    """
    _check_same_length(v, w, "dot")
    return sum(v_i * w_i for v_i, w_i in zip(v, w))


def sum_of_squares(v):
    """v_1 * v_1 + ... + v_n * v_n"""
    return dot(v, v)


def magnitude(v):
    return math.sqrt(sum_of_squares(v))


def squared_distance(v: Vector, w: Vector) -> float:
    """Squared Euclidean distance between two vectors."""
    return sum_of_squares(vector_subtract(v, w))


def distance(v: Vector, w: Vector) -> float:
    return math.sqrt(squared_distance(v, w))


def distance2(v: Vector, w: Vector) -> float:
    return magnitude(vector_subtract(v, w))
