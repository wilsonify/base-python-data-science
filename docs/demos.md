# Demos catalog

The static site in `site/` has **20 demos**, one page for each algorithm family
the library provides. Every page has a clear link on `site/index.html`.

## Algorithms and demos

| # | Demo | Page | Contract functions | Engines compared |
| --- | --- | --- | --- | --- |
| 1 | k-Nearest Neighbors | `site/demos/knn/` | `knn_classify` | TS, Rust WASM, C++ WASM, Python |
| 2 | Gradient Descent | `site/demos/gradient-descent/` | `vector_subtract`, `scalar_multiply`, `vector_add`, `dot` | TS, Python |
| 3 | Neural Networks | `site/demos/neural-networks/` | `feed_forward`, backpropagation (Python reference; TS demo uses `trainSimpleNetwork`) | TS, Python |
| 4 | Descriptive Statistics | `site/demos/descriptive-statistics/` | `mean`, `median`, `quantile`, `mode` | TS, Python (also Rust/C++ for aggregate) |
| 5 | Dispersion and Correlation | `site/demos/dispersion-correlation/` | `variance`, `correlation` (+ data-range, std, IQR, covariance) | TS, Python |
| 6 | Probability Distributions | `site/demos/probability-distributions/` | `normal_pdf`, `normal_cdf`, `inverse_normal_cdf`, `binom_pdf`, `binom_cdf`, `uniform_pdf`, `uniform_cdf` | TS, Python |
| 7 | Hypothesis Testing | `site/demos/hypothesis-testing/` | `two_sided_p_value`, `a_b_test_statistic` (+ normal approximation, bounds, upper p) | TS, Python |
| 8 | Bayesian Inference | `site/demos/bayesian-inference/` | `beta_pdf` | TS, Python |
| 9 | Simple Linear Regression | `site/demos/simple-linear-regression/` | `least_squares_fit` (+ R², SSE) | TS, Python |
| 10 | Multiple Regression | `site/demos/multiple-regression/` | `multiple_regression_gradient`, `multiple_r_squared` | TS, Python |
| 11 | Logistic Regression | `site/demos/logistic-regression/` | `logistic`, `logistic_log_gradient` (+ log-likelihood) | TS, Python |
| 12 | Naive Bayes | `site/demos/naive-bayes/` | `get_spam_probability` (+ tokenizer and word probabilities) | TS, Python |
| 13 | Decision Trees (ID3) | `site/demos/decision-trees/` | `classify`, `data_entropy` (+ `build_tree_id3`, partition entropy) | TS, Python |
| 14 | K-Means Clustering | `site/demos/kmeans-clustering/` | `kmeans_lloyd` | TS, Python |
| 15 | Hierarchical Clustering | `site/demos/hierarchical-clustering/` | `bottom_up_cluster` | TS, Python |
| 16 | Principal Component Analysis | `site/demos/principal-component-analysis/` | `principal_component_analysis` | TS, Python |
| 17 | Network Centrality | `site/demos/network-centrality/` | `find_eigenvector`, `closeness_centrality_from_edges`, `betweenness_centrality_from_edges` | TS, Python |
| 18 | PageRank | `site/demos/pagerank/` | `page_rank_from_edges` | TS, Python |
| 19 | Recommender Systems | `site/demos/recommender-systems/` | `cosine_similarity`, `user_based_suggestions`, `item_based_suggestions` | TS, Python |
| 20 | MapReduce Word Count | `site/demos/mapreduce-wordcount/` | `word_count` | TS, Python |

Parity badges on each page compare the selected engine with the TypeScript
reference using `valuesMatch` (absolute/relative tolerance 1e-6).

## Algorithm list and exclusions

The `dsl` package is a textbook library: many functions are helpers or data
plumbing, not standalone algorithms. The demo set covers all algorithm
families. The table below lists what is excluded and why.

| Chapter | What is there | Demo / contract | Reason |
| --- | --- | --- | --- |
| c01–c02 | Getting started, basics | none | Tutorial code, not algorithms. |
| c04 | Vector and matrix primitives | `vector_add`, `vector_subtract`, `dot` in contracts; used by Gradient Descent | Primitives, not standalone demos. |
| c05 | Statistics | Demos 4 and 5 | Covered. |
| c06 | Probability | Demo 6 | Covered. |
| c07 | Hypothesis and inference | Demos 7 and 8 | Covered. |
| c09 | Data I/O | none | I/O helpers. |
| c10 | Working with data | PCA in demo 16; cleaning/rescaling are helpers | Covered / helpers. |
| c11 | Machine learning metrics | none | Metrics, not an algorithm family. |
| c13–c17 | Naive Bayes, trees, regression, logistic | Demos 9–13 | Covered. |
| c18 | Gradient descent, neural networks | Demos 2 and 3; `gradient_step`, `feed_forward` in contracts | Covered. |
| c19 | Deep learning (MNIST) | none | Framework-style example, covered in concept by demo 3. |
| c20 | Clustering | Demos 14 and 15 | Covered. |
| c21 | Natural language processing | none | No algorithm code to port. |
| c22 | Network analysis | Demos 17 and 18 | Covered. |
| c23 | Recommender systems | Demo 19 | Covered. |
| c24 | Databases / Table | none | Data helper class. |
| c25 | MapReduce | Demo 20 | Covered. |

## Contracts and engines

- `contracts/v1/capability-matrix.json` is the source of truth for supported
  `(algorithm, language)` pairs. It lists 40 algorithms: 8 for Python,
  TypeScript, Rust and C++; 32 more for Python and TypeScript only.
- `contracts/v1/vectors/` has one vector file per algorithm (40 files).
- `contracts/v1/tolerances.json` has one tolerance per algorithm.
- Rust and C++ WASM stay on the original 8 contract algorithms. The pages that
  show them (`knn`, and the aggregate statistics row) use only those.
- Python reference mode loads local Pyodide and the local `dsl` wheel from
  `site/dist/assets/`. No external URL is used.
