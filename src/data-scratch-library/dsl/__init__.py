import logging

logging_config_dict = {
    "version": 1,
    "formatters": {"simple": {"format": """%(asctime)s | %(name)s | %(lineno)s | %(levelname)s | %(message)s"""}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "simple"}},
    "root": {"handlers": ["console"], "level": logging.DEBUG},
}


# Public exports for the contract-covered reference functions (R5).
from dsl.c04_linear_algebra.e0401_vectors import (  # noqa: E402
    distance,
    dot,
    magnitude,
    scalar_multiply,
    squared_distance,
    sum_of_squares,
    vector_add,
    vector_mean,
    vector_subtract,
    vector_sum,
)
from dsl.c05_statistics.e0501_central_tendancy import (  # noqa: E402
    mean,
    median,
    mode,
    quantile,
)
from dsl.c05_statistics.e0502_dispersion import (  # noqa: E402
    data_range,
    de_mean,
    interquartile_range,
    standard_deviation,
    variance,
)
from dsl.c05_statistics.e0503_correlation import correlation, covariance  # noqa: E402
from dsl.c06_probability.e0602_uniform import uniform_cdf, uniform_pdf  # noqa: E402
from dsl.c06_probability.e0603_normal import (  # noqa: E402
    inverse_normal_cdf,
    normal_cdf,
    normal_pdf,
)
from dsl.c06_probability.e0604_binom import binom_pdf  # noqa: E402
from dsl.c07_hypothesis_and_inference.e0702_normal_bounds import (  # noqa: E402
    normal_lower_bound,
    normal_two_sided_bounds,
    normal_upper_bound,
)
from dsl.c07_hypothesis_and_inference.e0703_pvalues import (  # noqa: E402
    two_sided_p_value,
    upper_p_value,
)
from dsl.c07_hypothesis_and_inference.e0705_a_b import a_b_test_statistic  # noqa: E402
from dsl.c07_hypothesis_and_inference.e0706_bayesian_inference import beta_pdf  # noqa: E402
from dsl.c08_gradient_descent.e0802_using_gradient import gradient_step  # noqa: E402
from dsl.c10_working_with_data.e01_working_with_data import (  # noqa: E402
    principal_component_analysis,
)
from dsl.c12_k_nearest_neighbors.nearest_neighbors import knn_classify  # noqa: E402
from dsl.c13_naive_bayes.naive_bayes import get_spam_probability  # noqa: E402
from dsl.c14_simple_linear_regression.simple_linear_regression import (  # noqa: E402
    least_squares_fit,
    predict as linear_predict,
    r_squared,
)
from dsl.c15_multiple_regression.multiple_regression import (  # noqa: E402
    multiple_r_squared,
    squared_error_gradient as multiple_regression_gradient,
)
from dsl.c16_logistic_regression.logistic_regression import (  # noqa: E402
    logistic,
    logistic_log_gradient,
)
from dsl.c17_decision_trees.decision_trees import (  # noqa: E402
    build_tree_id3,
    classify,
    data_entropy,
    partition_entropy_by,
)
from dsl.c18_neural_networks.neural_networks import feed_forward  # noqa: E402
from dsl.c20_clustering.clustering import bottom_up_cluster, lloyd_kmeans  # noqa: E402
from dsl.c22_network_analysis.network_analysis import (  # noqa: E402
    betweenness_centrality_from_edges,
    closeness_centrality_from_edges,
    find_eigenvector,
    page_rank_from_edges,
)
from dsl.c23_recommender_systems.recommender_systems import (  # noqa: E402
    cosine_similarity,
    item_based_suggestions,
    user_based_suggestions,
)
from dsl.c25_mapreduce.mapreduce import word_count, word_count_old  # noqa: E402

__all__ = [
    "a_b_test_statistic",
    "betweenness_centrality_from_edges",
    "beta_pdf",
    "binom_pdf",
    "bottom_up_cluster",
    "build_tree_id3",
    "classify",
    "closeness_centrality_from_edges",
    "correlation",
    "cosine_similarity",
    "covariance",
    "data_entropy",
    "data_range",
    "de_mean",
    "distance",
    "dot",
    "feed_forward",
    "find_eigenvector",
    "get_spam_probability",
    "gradient_step",
    "interquartile_range",
    "inverse_normal_cdf",
    "item_based_suggestions",
    "knn_classify",
    "least_squares_fit",
    "linear_predict",
    "lloyd_kmeans",
    "logistic",
    "logistic_log_gradient",
    "magnitude",
    "mean",
    "median",
    "mode",
    "multiple_r_squared",
    "multiple_regression_gradient",
    "normal_cdf",
    "normal_lower_bound",
    "normal_pdf",
    "normal_two_sided_bounds",
    "normal_upper_bound",
    "page_rank_from_edges",
    "partition_entropy_by",
    "principal_component_analysis",
    "quantile",
    "r_squared",
    "scalar_multiply",
    "squared_distance",
    "standard_deviation",
    "sum_of_squares",
    "two_sided_p_value",
    "uniform_cdf",
    "uniform_pdf",
    "upper_p_value",
    "user_based_suggestions",
    "variance",
    "vector_add",
    "vector_mean",
    "vector_subtract",
    "vector_sum",
    "word_count",
    "word_count_old",
]
