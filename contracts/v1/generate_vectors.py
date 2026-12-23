#!/usr/bin/env python3
"""Regenerate the reference-generated contract vectors (contracts/v1).

Run from the repo root:  uv run python contracts/v1/generate_vectors.py
The output is reviewed and committed. Expected values come from the Python
reference (`dsl`). Golden vectors stay hand-written.
"""
from __future__ import annotations

import json
from pathlib import Path

from dsl.c05_statistics.e0502_dispersion import variance
from dsl.c05_statistics.e0503_correlation import correlation
from dsl.c06_probability.e0602_uniform import uniform_cdf, uniform_pdf
from dsl.c06_probability.e0603_normal import inverse_normal_cdf, normal_cdf, normal_pdf
from dsl.c06_probability.e0604_binom import binom_pdf
from dsl.c07_hypothesis_and_inference.e0703_pvalues import two_sided_p_value
from dsl.c07_hypothesis_and_inference.e0705_a_b import a_b_test_statistic
from dsl.c07_hypothesis_and_inference.e0706_bayesian_inference import beta_pdf
from dsl.c08_gradient_descent.e0802_using_gradient import gradient_step
from dsl.c10_working_with_data.e01_working_with_data import principal_component_analysis
from dsl.c13_naive_bayes.naive_bayes import (
    count_words,
    get_spam_probability,
    word_probabilities,
)
from dsl.c14_simple_linear_regression.simple_linear_regression import least_squares_fit
from dsl.c15_multiple_regression.multiple_regression import (
    multiple_r_squared,
    squared_error_gradient as multiple_regression_gradient,
)
from dsl.c16_logistic_regression.logistic_regression import logistic, logistic_log_gradient
from dsl.c17_decision_trees.decision_trees import classify, data_entropy
from dsl.c18_neural_networks.neural_networks import feed_forward
from dsl.c20_clustering.clustering import bottom_up_cluster, lloyd_kmeans
from dsl.c22_network_analysis.network_analysis import (
    betweenness_centrality_from_edges,
    closeness_centrality_from_edges,
    find_eigenvector,
    page_rank_from_edges,
)
from dsl.c23_recommender_systems.recommender_systems import (
    cosine_similarity,
    item_based_suggestions,
    user_based_suggestions,
)
from dsl.c25_mapreduce.mapreduce import word_count_old

VECTORS = Path(__file__).resolve().parent / "vectors"

# A small spam corpus used to build a self-contained Naive Bayes vector input.
_SPAM_TRAINING = [
    ("buy now cheap", True),
    ("buy pills now", True),
    ("hello friend", False),
    ("meeting today", False),
]
_counts = count_words(_SPAM_TRAINING)
_word_probs = word_probabilities(_counts, 2, 2)
_WORD_PROBS = [list(row) for row in _word_probs]

# The 2-layer network used by the feed_forward contract case.
_NETWORK = [
    [[0.5, -0.25, 0.1], [0.2, 0.4, -0.3]],
    [[0.7, -0.6, 0.2]],
]


def _vec(algorithm, module, function, cases):
    spec = {
        "algorithm": algorithm,
        "module": module,
        "function": function,
        "cases": cases,
    }
    (VECTORS / f"{algorithm}.json").write_text(
        json.dumps(spec, indent=2) + "\n", encoding="utf-8"
    )


def _case(fn, name, input_data, expected_fn=None):
    expected = expected_fn() if expected_fn else fn(**input_data)
    return {"name": name, "source": "reference", "input": input_data, "expected": expected}


def main() -> None:
    _vec(
        "variance",
        "dsl.c05_statistics.e0502_dispersion",
        "variance",
        [
            _case(variance, "small_sample", {"x": [2, 4, 4, 4, 5, 5, 7, 9]}),
            _case(variance, "two_values", {"x": [1.5, 3.5]}),
        ],
    )
    _vec(
        "correlation",
        "dsl.c05_statistics.e0503_correlation",
        "correlation",
        [
            _case(correlation, "positive", {"x": [1, 2, 3, 4, 5], "y": [2, 4, 5, 4, 5]}),
            _case(correlation, "zero_variance", {"x": [1, 1, 1], "y": [1, 2, 3]}),
        ],
    )
    _vec(
        "normal_pdf",
        "dsl.c06_probability.e0603_normal",
        "normal_pdf",
        [
            _case(normal_pdf, "standard_at_zero", {"x": 0.0, "mu": 0.0, "sigma": 1.0}),
            _case(normal_pdf, "shifted_scaled", {"x": 1.5, "mu": 0.5, "sigma": 2.0}),
        ],
    )
    _vec(
        "normal_cdf",
        "dsl.c06_probability.e0603_normal",
        "normal_cdf",
        [
            _case(normal_cdf, "standard_at_zero", {"x": 0.0, "mu": 0.0, "sigma": 1.0}),
            _case(normal_cdf, "tail_975", {"x": 1.96, "mu": 0.0, "sigma": 1.0}),
            _case(normal_cdf, "shifted", {"x": 12.0, "mu": 10.0, "sigma": 2.0}),
        ],
    )
    _vec(
        "inverse_normal_cdf",
        "dsl.c06_probability.e0603_normal",
        "inverse_normal_cdf",
        [
            _case(inverse_normal_cdf, "median", {"p": 0.5, "mu": 0.0, "sigma": 1.0}),
            _case(inverse_normal_cdf, "upper_975", {"p": 0.975, "mu": 0.0, "sigma": 1.0}),
            _case(inverse_normal_cdf, "scaled", {"p": 0.8, "mu": 10.0, "sigma": 2.0}),
        ],
    )
    _vec(
        "binom_pdf",
        "dsl.c06_probability.e0604_binom",
        "binom_pdf",
        [
            _case(binom_pdf, "three_of_ten", {"k": 3, "n": 10, "p": 0.5}),
            _case(binom_pdf, "zero_of_five", {"k": 0, "n": 5, "p": 0.2}),
            _case(binom_pdf, "out_of_range", {"k": 6, "n": 5, "p": 0.5}),
        ],
    )
    _vec(
        "uniform_pdf",
        "dsl.c06_probability.e0602_uniform",
        "uniform_pdf",
        [
            _case(uniform_pdf, "inside_unit", {"x": 0.25, "a": 0.0, "b": 1.0}),
            _case(uniform_pdf, "outside", {"x": 2.5, "a": 0.0, "b": 2.0}),
        ],
    )
    _vec(
        "uniform_cdf",
        "dsl.c06_probability.e0602_uniform",
        "uniform_cdf",
        [
            _case(uniform_cdf, "inside_unit", {"x": 0.25, "a": 0.0, "b": 1.0}),
            _case(uniform_cdf, "above_range", {"x": 3.0, "a": 0.0, "b": 2.0}),
        ],
    )
    _vec(
        "two_sided_p_value",
        "dsl.c07_hypothesis_and_inference.e0703_pvalues",
        "two_sided_p_value",
        [
            _case(two_sided_p_value, "standard_1_96", {"x": 1.96, "mu": 0.0, "sigma": 1.0}),
            _case(two_sided_p_value, "below_mean", {"x": -1.0, "mu": 0.0, "sigma": 2.0}),
        ],
    )
    _vec(
        "a_b_test_statistic",
        "dsl.c07_hypothesis_and_inference.e0705_a_b",
        "a_b_test_statistic",
        [
            _case(
                a_b_test_statistic,
                "small_difference",
                {"a_matrix": 1000, "a_weight": 200, "b_matrix": 1000, "b_weight": 180},
            ),
            _case(
                a_b_test_statistic,
                "larger_difference",
                {"a_matrix": 500, "a_weight": 50, "b_matrix": 600, "b_weight": 90},
            ),
        ],
    )
    _vec(
        "beta_pdf",
        "dsl.c07_hypothesis_and_inference.e0706_bayesian_inference",
        "beta_pdf",
        [
            _case(beta_pdf, "alpha_2_beta_5", {"x": 0.3, "alpha": 2, "beta": 5}),
            _case(beta_pdf, "uniform_prior", {"x": 0.1, "alpha": 1, "beta": 1}),
        ],
    )
    _vec(
        "least_squares_fit",
        "dsl.c14_simple_linear_regression.simple_linear_regression",
        "least_squares_fit",
        [
            _case(least_squares_fit, "line_data", {"x": [1, 2, 3, 4], "y": [2, 4, 5, 4]}),
            _case(least_squares_fit, "negative_slope", {"x": [0, 1, 2, 3], "y": [5, 3, 2, 0]}),
        ],
    )
    _vec(
        "multiple_regression_gradient",
        "dsl.c15_multiple_regression.multiple_regression",
        "squared_error_gradient",
        [
            _case(
                multiple_regression_gradient,
                "one_point",
                {"x_i": [1.0, 2.0, 0.5], "y_i": 3.0, "beta": [0.1, 0.2, 0.3]},
            ),
            _case(
                multiple_regression_gradient,
                "negative_residual",
                {"x_i": [1.0, -1.0], "y_i": 1.5, "beta": [2.0, 1.0]},
            ),
        ],
    )
    _vec(
        "multiple_r_squared",
        "dsl.c15_multiple_regression.multiple_regression",
        "multiple_r_squared",
        [
            _case(
                multiple_r_squared,
                "two_features",
                {
                    "x": [[1, 1], [1, 2], [1, 3], [1, 4]],
                    "y": [2, 4, 5, 4],
                    "beta": [0.5, 1.0],
                },
            ),
        ],
    )
    _vec(
        "logistic",
        "dsl.c16_logistic_regression.logistic_regression",
        "logistic",
        [
            _case(logistic, "at_zero", {"x": 0.0}),
            _case(logistic, "positive", {"x": 2.5}),
            _case(logistic, "negative", {"x": -3.0}),
        ],
    )
    _vec(
        "logistic_log_gradient",
        "dsl.c16_logistic_regression.logistic_regression",
        "logistic_log_gradient",
        [
            _case(
                logistic_log_gradient,
                "three_points",
                {"x": [[1, 0], [1, 1], [1, 2]], "y": [0, 0, 1], "beta": [0.1, 0.2]},
            ),
        ],
    )
    _vec(
        "get_spam_probability",
        "dsl.c13_naive_bayes.naive_bayes",
        "get_spam_probability",
        [
            _case(
                get_spam_probability,
                "spammy_message",
                {"word_probs": _WORD_PROBS, "message": "buy pills today"},
            ),
            _case(
                get_spam_probability,
                "friendly_message",
                {"word_probs": _WORD_PROBS, "message": "hello friend"},
            ),
        ],
    )
    _entropy_data_a = [
        [{"level": "Senior"}, True],
        [{"level": "Senior"}, False],
        [{"level": "Junior"}, True],
        [{"level": "Junior"}, False],
    ]
    _entropy_data_b = [
        [{"level": "Senior"}, True],
        [{"level": "Senior"}, True],
        [{"level": "Junior"}, False],
        [{"level": "Junior"}, False],
    ]
    _vec(
        "data_entropy",
        "dsl.c17_decision_trees.decision_trees",
        "data_entropy",
        [
            _case(data_entropy, "balanced_like", {"labeled_data": _entropy_data_a}),
            _case(data_entropy, "pure_like", {"labeled_data": _entropy_data_b}),
        ],
    )
    _tree = ["level", {"Senior": True, "Junior": False, "null": False}]
    _vec(
        "classify",
        "dsl.c17_decision_trees.decision_trees",
        "classify",
        [
            _case(classify, "known_senior", {"tree": _tree, "inputs": {"level": "Senior"}}),
            _case(classify, "known_junior", {"tree": _tree, "inputs": {"level": "Junior"}}),
        ],
    )
    _vec(
        "kmeans_lloyd",
        "dsl.c20_clustering.clustering",
        "lloyd_kmeans",
        [
            _case(
                lloyd_kmeans,
                "two_clusters",
                {
                    "inputs": [[1, 1], [1, 2], [8, 8], [8, 9], [9, 8]],
                    "initial_means": [[1, 1], [8, 8]],
                },
            ),
            _case(
                lloyd_kmeans,
                "one_cluster",
                {
                    "inputs": [[1, 1], [2, 2], [3, 3]],
                    "initial_means": [[0, 0]],
                },
            ),
        ],
    )
    _vec(
        "bottom_up_cluster",
        "dsl.c20_clustering.clustering",
        "bottom_up_cluster",
        [
            _case(
                bottom_up_cluster,
                "four_points",
                {"inputs": [[1, 1], [1.5, 1.5], [8, 8], [8.5, 8.5]]},
            ),
        ],
    )
    _vec(
        "find_eigenvector",
        "dsl.c22_network_analysis.network_analysis",
        "find_eigenvector",
        [
            _case(
                find_eigenvector,
                "triangle",
                {"a": [[0, 1, 1], [1, 0, 1], [1, 1, 0]]},
            ),
            _case(
                find_eigenvector,
                "four_nodes_with_triangle",
                {
                    "a": [
                        [0, 1, 1, 0],
                        [1, 0, 1, 0],
                        [1, 1, 0, 1],
                        [0, 0, 1, 0],
                    ]
                },
            ),
        ],
    )
    _vec(
        "page_rank_from_edges",
        "dsl.c22_network_analysis.network_analysis",
        "page_rank_from_edges",
        [
            _case(
                page_rank_from_edges,
                "four_nodes",
                {
                    "n": 4,
                    "edges": [[0, 1], [1, 2], [2, 0], [2, 3]],
                    "damping": 0.85,
                    "num_iters": 20,
                },
            ),
        ],
    )
    _vec(
        "closeness_centrality_from_edges",
        "dsl.c22_network_analysis.network_analysis",
        "closeness_centrality_from_edges",
        [
            _case(
                closeness_centrality_from_edges,
                "path_of_four",
                {"n": 4, "edges": [[0, 1], [1, 2], [2, 3]]},
            ),
        ],
    )
    _vec(
        "betweenness_centrality_from_edges",
        "dsl.c22_network_analysis.network_analysis",
        "betweenness_centrality_from_edges",
        [
            _case(
                betweenness_centrality_from_edges,
                "five_nodes",
                {"n": 5, "edges": [[0, 1], [1, 2], [2, 3], [3, 4], [1, 3]]},
            ),
        ],
    )
    _vec(
        "cosine_similarity",
        "dsl.c23_recommender_systems.recommender_systems",
        "cosine_similarity",
        [
            _case(cosine_similarity, "orthogonal_like", {"v": [1, 2, 3], "w": [2, 1, 0]}),
            _case(cosine_similarity, "parallel", {"v": [1, 2, 3], "w": [2, 4, 6]}),
        ],
    )
    _vec(
        "user_based_suggestions",
        "dsl.c23_recommender_systems.recommender_systems",
        "user_based_suggestions",
        [
            _case(
                user_based_suggestions,
                "user_one",
                {"user_id": 1, "include_current_interests": False},
            ),
        ],
    )
    _vec(
        "item_based_suggestions",
        "dsl.c23_recommender_systems.recommender_systems",
        "item_based_suggestions",
        [
            _case(
                item_based_suggestions,
                "user_one",
                {"user_id": 1, "include_current_interests": False},
            ),
        ],
    )
    _pca_matrix = [
        [2.5, 2.4], [0.5, 0.7], [2.2, 2.9], [1.9, 2.2], [3.1, 3.0],
        [2.3, 2.7], [2.0, 1.6], [1.0, 1.1], [1.5, 1.6], [1.1, 0.9],
    ]
    _vec(
        "principal_component_analysis",
        "dsl.c10_working_with_data.e01_working_with_data",
        "principal_component_analysis",
        [
            _case(
                principal_component_analysis,
                "two_dimensions_one_component",
                {"matrix": _pca_matrix, "num_components": 1},
            ),
            _case(
                principal_component_analysis,
                "two_dimensions_two_components",
                {"matrix": [[1.0, 2.0], [2.0, 4.0], [3.0, 6.0]], "num_components": 2},
            ),
        ],
    )
    _vec(
        "word_count",
        "dsl.c25_mapreduce.mapreduce",
        "word_count_old",
        [
            _case(
                word_count_old,
                "two_documents",
                {"documents": ["hello world hello", "world of data"]},
            ),
            _case(word_count_old, "empty", {"documents": []}),
        ],
    )
    _vec(
        "gradient_step",
        "dsl.c08_gradient_descent.e0802_using_gradient",
        "gradient_step",
        [
            _case(
                gradient_step,
                "three_dimensions",
                {"v": [1, 2, 3], "gradient": [0.5, -1, 2], "step_size": 0.1},
            ),
        ],
    )
    _vec(
        "feed_forward",
        "dsl.c18_neural_networks.neural_networks",
        "feed_forward",
        [
            _case(
                feed_forward,
                "two_layers",
                {"neural_network": _NETWORK, "input_vector": [0.0, 1.0]},
            ),
        ],
    )
    print("Wrote vectors to", VECTORS)


if __name__ == "__main__":
    main()
