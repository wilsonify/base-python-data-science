import logging

logging_config_dict = {
    "version": 1,
    "formatters": {"simple": {"format": """%(asctime)s | %(name)s | %(lineno)s | %(levelname)s | %(message)s"""}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "simple"}},
    "root": {"handlers": ["console"], "level": logging.DEBUG},
}


# Public exports for the contract-covered reference functions (R5).
from dsl.c04_linear_algebra.e0401_vectors import (  # noqa: E402
    dot,
    squared_distance,
    vector_add,
    vector_subtract,
    vector_sum,
)
from dsl.c05_statistics.e0501_central_tendancy import (  # noqa: E402
    mean,
    median,
    mode,
    quantile,
)
from dsl.c12_k_nearest_neighbors.nearest_neighbors import knn_classify  # noqa: E402

__all__ = [
    "dot",
    "knn_classify",
    "mean",
    "median",
    "mode",
    "quantile",
    "squared_distance",
    "vector_add",
    "vector_subtract",
    "vector_sum",
]
