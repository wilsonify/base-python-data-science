// Shared engine layer for the static demos.
// All assets are self-hosted. No external requests. Pyodide loads only on demand.

const BASE = new URL('..', import.meta.url);

export function asset(path) {
  return new URL(path, BASE).href;
}

let tsPromise = null;
let rustPromise = null;
let cppPromise = null;
let pyPromise = null;

export const ENGINE_INFO = {
  ts: { label: 'TypeScript', note: 'ES module bundle' },
  rust: { label: 'Rust WASM', note: 'Rust crate via wasm-pack' },
  cpp: { label: 'C++ WASM', note: 'C++ via Emscripten' },
  python: { label: 'Python (Pyodide, local)', note: 'Downloads about 13 MB from this site on first use' },
};

export async function ensureTS() {
  if (!tsPromise) tsPromise = import(asset('assets/js/ts-data-scratch.js'));
  return tsPromise;
}

export async function ensureRust() {
  if (!rustPromise) {
    rustPromise = (async () => {
      const mod = await import(asset('assets/wasm/rust/data_scratch_rust_library.js'));
      await mod.default();
      return mod;
    })();
  }
  return rustPromise;
}

export async function ensureCpp() {
  if (!cppPromise) {
    cppPromise = (async () => {
      const mod = await import(asset('assets/wasm/cpp/dscpp.js'));
      const factory = mod.default;
      const instance = await factory();
      return instance;
    })();
  }
  return cppPromise;
}

const PY_HELPER = `
import json
import dsl
from dsl.c04_linear_algebra.e0401_vectors import (
    dot as _dot, scalar_multiply, vector_subtract, vector_add, vector_mean, squared_distance,
)
from dsl.c05_statistics.e0501_central_tendancy import mean as _mean, median as _median, quantile as _quantile, mode as _mode
from dsl.c05_statistics.e0502_dispersion import (
    data_range, variance, standard_deviation, interquartile_range,
)
from dsl.c05_statistics.e0503_correlation import covariance, correlation
from dsl.c06_probability.e0602_uniform import uniform_pdf, uniform_cdf
from dsl.c06_probability.e0603_normal import normal_pdf, normal_cdf, inverse_normal_cdf
from dsl.c06_probability.e0604_binom import binom_pdf, binom_cdf
from dsl.c07_hypothesis_and_inference.e0701_coin_flip import normal_approximation_to_binomial
from dsl.c07_hypothesis_and_inference.e0702_normal_bounds import normal_two_sided_bounds
from dsl.c07_hypothesis_and_inference.e0703_pvalues import two_sided_p_value, upper_p_value
from dsl.c07_hypothesis_and_inference.e0705_a_b import a_b_test_statistic
from dsl.c07_hypothesis_and_inference.e0706_bayesian_inference import beta_pdf
from dsl.c10_working_with_data.e01_working_with_data import principal_component_analysis
from dsl.c13_naive_bayes.naive_bayes import count_words, word_probabilities, get_spam_probability
from dsl.c14_simple_linear_regression.simple_linear_regression import (
    least_squares_fit, predict as _linear_predict, r_squared, sum_of_squared_errors,
)
from dsl.c15_multiple_regression.multiple_regression import (
    squared_error_gradient as _mr_gradient, multiple_r_squared, predict as _mr_predict,
)
from dsl.c16_logistic_regression.logistic_regression import (
    logistic, logistic_log_likelihood, logistic_log_gradient,
)
from dsl.c17_decision_trees.decision_trees import (
    data_entropy, build_tree_id3, classify as _classify, partition_entropy_by,
)
from dsl.c20_clustering.clustering import lloyd_kmeans, bottom_up_cluster
from dsl.c22_network_analysis.network_analysis import (
    find_eigenvector, closeness_centrality_from_edges, betweenness_centrality_from_edges,
    page_rank_from_edges,
)
from dsl.c23_recommender_systems.recommender_systems import (
    user_based_suggestions, item_based_suggestions, most_similar_users_to,
)
from dsl.c23_recommender_systems.data import users_interests
from dsl.c25_mapreduce.mapreduce import word_count


def _knn(k, points, new_point):
    labeled = [([float(p[0]), float(p[1])], str(p[2])) for p in points]
    return str(dsl.knn_classify(int(k), labeled, [float(new_point[0]), float(new_point[1])]))


def _gd_step(theta, target, lr):
    diff = vector_subtract([float(v) for v in theta], [float(v) for v in target])
    return [float(v) for v in vector_add([float(v) for v in theta], scalar_multiply(-2.0 * float(lr), diff))]


def _loss(theta, target):
    diff = vector_subtract([float(v) for v in theta], [float(v) for v in target])
    return float(dsl.dot(diff, diff))


def _nn_xor(epochs, seed):
    import random
    from dsl.c18_neural_networks.neural_networks import feed_forward, backpropagation

    random.seed(int(seed))
    network = [
        [[random.uniform(-1, 1) for _ in range(3)] for _ in range(2)],
        [[random.uniform(-1, 1) for _ in range(3)] for _ in range(1)],
    ]
    data = [([0.0, 0.0], [0.0]), ([0.0, 1.0], [1.0]), ([1.0, 0.0], [1.0]), ([1.0, 1.0], [0.0])]
    losses = []
    step = max(1, int(epochs) // 60)
    for epoch in range(int(epochs)):
        for x, t in data:
            backpropagation(network, list(x), list(t))
        if epoch % step == 0:
            losses.append(sum((t[0] - feed_forward(network, list(x))[-1][0]) ** 2 for x, t in data) / 4.0)
    final_loss = sum((t[0] - feed_forward(network, list(x))[-1][0]) ** 2 for x, t in data) / 4.0
    losses.append(float(final_loss))
    preds = [float(feed_forward(network, list(x))[-1][0]) for x, _ in data]
    net = [[[float(w) for w in neuron] for neuron in layer] for layer in network]
    return {"losses": [float(v) for v in losses], "preds": preds, "network": net}


def _nn_predict(network, inputs):
    from dsl.c18_neural_networks.neural_networks import feed_forward
    net = [[[float(w) for w in neuron] for neuron in layer] for layer in network]
    return float(feed_forward(net, [float(v) for v in inputs])[-1][0])


# --- Demo operations -------------------------------------------------------

def _op_stats_agg(x, p):
    return {
        "mean": float(_mean(x)),
        "median": float(_median(x)),
        "quantile": float(_quantile(x, float(p))),
        "mode": [float(v) for v in _mode(x)],
    }


def _op_dispersion(x, y):
    return {
        "range": float(data_range(x)),
        "variance": float(variance(x)),
        "std": float(standard_deviation(x)),
        "iqr": float(interquartile_range(x)),
        "covariance": float(covariance(x, y)),
        "correlation": float(correlation(x, y)),
    }


def _op_normal_values(xs, mu, sigma):
    return {
        "pdf": [float(normal_pdf(float(v), float(mu), float(sigma))) for v in xs],
        "cdf": [float(normal_cdf(float(v), float(mu), float(sigma))) for v in xs],
    }


def _op_inverse_normal(p, mu, sigma):
    return float(inverse_normal_cdf(float(p), float(mu), float(sigma)))


def _op_binom_values(n, p):
    n = int(n)
    ks = list(range(n + 1))
    return {
        "ks": ks,
        "pdf": [float(binom_pdf(k, n, float(p))) for k in ks],
        "cdf": [float(binom_cdf(k, n, float(p))) for k in ks],
    }


def _op_uniform_values(a, b, xs):
    return {
        "pdf": [float(uniform_pdf(float(v), float(a), float(b))) for v in xs],
        "cdf": [float(uniform_cdf(float(v), float(a), float(b))) for v in xs],
    }


def _op_normal_approx(n, p):
    mu, sigma = normal_approximation_to_binomial(int(n), float(p))
    return {"mu": float(mu), "sigma": float(sigma)}


def _op_normal_bounds(probability, mu, sigma):
    lo, hi = normal_two_sided_bounds(float(probability), float(mu), float(sigma))
    return [float(lo), float(hi)]


def _op_pvalue(x, mu, sigma):
    return {
        "two_sided": float(two_sided_p_value(float(x), float(mu), float(sigma))),
        "upper": float(upper_p_value(float(x), float(mu), float(sigma))),
    }


def _op_ab(a_matrix, a_weight, b_matrix, b_weight):
    return float(a_b_test_statistic(int(a_matrix), int(a_weight), int(b_matrix), int(b_weight)))


def _op_beta_values(xs, alpha, beta):
    return {"pdf": [float(beta_pdf(float(v), float(alpha), float(beta))) for v in xs]}


def _op_linear_fit(x, y):
    alpha, beta = least_squares_fit(x, y)
    return {
        "alpha": float(alpha),
        "beta": float(beta),
        "r2": float(r_squared(alpha, beta, x, y)),
        "sse": float(sum_of_squared_errors(alpha, beta, x, y)),
        "predictions": [float(_linear_predict(alpha, beta, float(v))) for v in x],
    }


def _op_multiple_fit(x, y, lr, steps):
    beta = [0.0 for _ in x[0]]
    losses = []
    for _ in range(int(steps)):
        grad = [0.0 for _ in beta]
        for x_i, y_i in zip(x, y):
            g = _mr_gradient(x_i, float(y_i), beta)
            grad = vector_add(grad, g)
        beta = vector_add(beta, scalar_multiply(-float(lr), grad))
        sse = sum((_mr_predict(x_i, beta) - float(y_i)) ** 2 for x_i, y_i in zip(x, y))
        losses.append(float(sse))
    return {
        "beta": [float(v) for v in beta],
        "r2": float(multiple_r_squared(x, y, beta)),
        "losses": losses,
    }


def _op_logistic_fit(x, y, lr, steps, grid):
    beta = [0.0 for _ in x[0]]
    for _ in range(int(steps)):
        g = logistic_log_gradient(x, y, beta)
        beta = vector_add(beta, scalar_multiply(float(lr), g))
    correct = 0
    for x_i, y_i in zip(x, y):
        pred = 1 if logistic(_dot(x_i, beta)) >= 0.5 else 0
        if pred == int(y_i):
            correct += 1
    return {
        "beta": [float(v) for v in beta],
        "loglik": float(logistic_log_likelihood(x, y, beta)),
        "accuracy": correct / len(x),
        "grid_probs": [float(logistic(_dot(p, beta))) for p in grid],
    }


def _op_naive_bayes(training, message):
    pairs = [(str(m), bool(s)) for m, s in training]
    spams = sum(1 for _, s in pairs if s)
    word_probs = word_probabilities(count_words(pairs), spams, len(pairs) - spams)
    word_probs = sorted(word_probs, key=lambda row: row[0])
    prob = get_spam_probability(word_probs, str(message))
    return {
        "word_probs": [[w, float(ps), float(pn)] for w, ps, pn in word_probs],
        "probability": float(prob),
    }


def _tree_to_json(tree):
    if isinstance(tree, bool):
        return tree
    attr, subtrees = tree
    return [attr, {("null" if k is None else str(k)): _tree_to_json(v) for k, v in subtrees.items()}]


def _op_decision_tree(data, attributes, query):
    inputs = [(attrs, bool(label)) for attrs, label in data]
    tree = build_tree_id3(inputs, attributes)
    entropies = {attr: float(partition_entropy_by(inputs, attr)) for attr in attributes}
    predictions = [bool(_classify(tree, attrs)) for attrs, _ in inputs]
    return {
        "tree": _tree_to_json(tree),
        "entropies": entropies,
        "predictions": predictions,
        "query": bool(_classify(tree, query)),
        "data_entropy": float(data_entropy(inputs)),
    }


def _op_kmeans(points, k, initial_means):
    res = lloyd_kmeans(points, initial_means)
    sse = sum(squared_distance(p, res["means"][a]) for p, a in zip(points, res["assignments"]))
    return {
        "means": [[float(v) for v in m] for m in res["means"]],
        "assignments": [int(a) for a in res["assignments"]],
        "sse": float(sse),
    }


def _op_bottom_up(points):
    return bottom_up_cluster([[float(v) for v in p] for p in points])


def _op_pca(points, num_components):
    components = principal_component_analysis(points, int(num_components))
    columns = [[row[j] for row in points] for j in range(len(points[0]))]
    return {
        "components": [[float(v) for v in c] for c in components],
        "mean": [float(v) for v in vector_mean(columns)],
    }


def _op_network(n, edges):
    n = int(n)
    edge_set = {(int(i), int(j)) for i, j in edges}
    adjacency = [[1 if (i, j) in edge_set or (j, i) in edge_set else 0 for j in range(n)] for i in range(n)]
    vec, value = find_eigenvector(adjacency)
    return {
        "eigenvector": [float(v) for v in vec],
        "eigenvalue": float(value),
        "closeness": [float(v) for v in closeness_centrality_from_edges(n, [(int(i), int(j)) for i, j in edges])],
        "betweenness": [float(v) for v in betweenness_centrality_from_edges(n, [(int(i), int(j)) for i, j in edges])],
    }


def _op_pagerank(n, edges, damping, iters):
    return {"ranks": [float(v) for v in page_rank_from_edges(int(n), [(int(i), int(j)) for i, j in edges], float(damping), int(iters))]}


def _op_recommender(user_id, method):
    uid = int(user_id)
    if method == "item":
        suggestions = item_based_suggestions(uid)
        similar = []
    else:
        suggestions = user_based_suggestions(uid)
        similar = [[int(i), float(s)] for i, s in most_similar_users_to(uid)]
    return {
        "interests": list(users_interests[uid]),
        "suggestions": [[str(s), float(w)] for s, w in suggestions],
        "similar": similar,
    }


def _op_wordcount(documents):
    return {"pairs": [[str(w), int(c)] for w, c in word_count([str(d) for d in documents])]}


_OPS = {
    "stats_agg": _op_stats_agg,
    "dispersion": _op_dispersion,
    "normal_values": _op_normal_values,
    "inverse_normal": _op_inverse_normal,
    "binom_values": _op_binom_values,
    "uniform_values": _op_uniform_values,
    "normal_approx": _op_normal_approx,
    "normal_bounds": _op_normal_bounds,
    "pvalue": _op_pvalue,
    "ab": _op_ab,
    "beta_values": _op_beta_values,
    "linear_fit": _op_linear_fit,
    "multiple_fit": _op_multiple_fit,
    "logistic_fit": _op_logistic_fit,
    "naive_bayes": _op_naive_bayes,
    "decision_tree": _op_decision_tree,
    "kmeans": _op_kmeans,
    "bottom_up": _op_bottom_up,
    "pca": _op_pca,
    "network": _op_network,
    "pagerank": _op_pagerank,
    "recommender": _op_recommender,
    "wordcount": _op_wordcount,
}


def _run(op, payload_json):
    try:
        payload = json.loads(payload_json)
        value = _OPS[op](**payload)
        return json.dumps({"ok": True, "value": value})
    except Exception as exc:
        return json.dumps({"ok": False, "error": type(exc).__name__ + ": " + str(exc)})
`;

export async function ensurePython() {
  if (!pyPromise) {
    pyPromise = (async () => {
      const { loadPyodide } = await import(asset('assets/pyodide/pyodide.mjs'));
      const pyodide = await loadPyodide({ indexURL: asset('assets/pyodide/') });
      const buf = await (await fetch(asset('assets/py/dsl.whl'))).arrayBuffer();
      await pyodide.unpackArchive(buf, 'whl');
      await pyodide.runPythonAsync(PY_HELPER);
      return pyodide;
    })();
  }
  return pyPromise;
}

export async function warmEngine(engine) {
  if (engine === 'ts') return ensureTS();
  if (engine === 'rust') return ensureRust();
  if (engine === 'cpp') return ensureCpp();
  if (engine === 'python') return ensurePython();
  throw new Error('Unknown engine: ' + engine);
}

// --- kNN ---

export async function knn(engine, k, points, newPoint) {
  const flat = [];
  const labels = [];
  for (const [x, y, label] of points) {
    flat.push(x, y);
    labels.push(label);
  }
  if (engine === 'ts') {
    const ts = await ensureTS();
    const labeled = points.map(([x, y, label]) => ({ point: [x, y], label }));
    return ts.knnClassify(k, labeled, [newPoint[0], newPoint[1]]);
  }
  if (engine === 'rust') {
    const rust = await ensureRust();
    return rust.knn_classify(k, flat, labels, [newPoint[0], newPoint[1]]);
  }
  if (engine === 'cpp') {
    const cpp = await ensureCpp();
    return cpp.knn_classify(k, flat, labels, [newPoint[0], newPoint[1]]);
  }
  if (engine === 'python') {
    const py = await ensurePython();
    const fn = py.globals.get('_knn');
    try {
      return String(fn(k, points, [newPoint[0], newPoint[1]]));
    } finally {
      fn.destroy();
    }
  }
  throw new Error('Unknown engine: ' + engine);
}

// --- Gradient descent on f(theta) = sum_i (theta_i - target_i)^2 ---
// The step uses only library vector primitives (subtract, scalar multiply, add).

export async function gdStep(engine, theta, target, lr) {
  if (engine === 'ts') {
    const ts = await ensureTS();
    const diff = ts.vector_subtract(theta, target);
    const scaled = ts.scalar_multiply(-2.0 * lr, diff);
    return ts.vector_add(theta, scaled);
  }
  if (engine === 'python') {
    const py = await ensurePython();
    const fn = py.globals.get('_gd_step');
    try {
      return Array.from(fn(theta, target, lr).toJs());
    } finally {
      fn.destroy();
    }
  }
  throw new Error('Engine ' + engine + ' is not in the capability matrix for gradient descent');
}

export async function loss(engine, theta, target) {
  if (engine === 'ts') {
    const ts = await ensureTS();
    const diff = ts.vector_subtract(theta, target);
    return ts.dot(diff, diff);
  }
  if (engine === 'python') {
    const py = await ensurePython();
    const fn = py.globals.get('_loss');
    try {
      return fn(theta, target);
    } finally {
      fn.destroy();
    }
  }
  throw new Error('Unknown engine: ' + engine);
}

// --- Neural network on XOR ---

export const XOR_DATA = [
  { inputs: [0, 0], target: [0] },
  { inputs: [0, 1], target: [1] },
  { inputs: [1, 0], target: [1] },
  { inputs: [1, 1], target: [0] },
];

export async function trainXor(engine, epochs, lr, seed) {
  if (engine === 'ts') {
    const ts = await ensureTS();
    // Try several random starts and keep the best trained network.
    let best = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const r = ts.trainSimpleNetwork(XOR_DATA, 2, lr, epochs);
      const preds = XOR_DATA.map((d) => ts.predict(r.network, d.inputs)[0]);
      const correct = preds.filter((p, i) => (p >= 0.5 ? 1 : 0) === XOR_DATA[i].target[0]).length;
      const cand = { losses: r.errors, preds, network: r.network, correct, error: r.finalError };
      if (!best || cand.correct > best.correct || (cand.correct === best.correct && cand.error < best.error)) best = cand;
      if (best.correct === 4 && best.error < 0.01) break;
    }
    return { losses: best.losses, preds: best.preds, network: best.network };
  }
  if (engine === 'python') {
    const py = await ensurePython();
    const fn = py.globals.get('_nn_xor');
    try {
      const res = fn(epochs, seed);
      const obj = res.toJs({ dict_converter: Object.fromEntries });
      res.destroy();
      return { losses: Array.from(obj.losses), preds: Array.from(obj.preds), network: obj.network };
    } finally {
      fn.destroy();
    }
  }
  throw new Error('Engine ' + engine + ' is not in the capability matrix for neural networks');
}

export async function xorPredict(engine, model, inputs) {
  if (engine === 'ts') {
    const ts = await ensureTS();
    return ts.predict(model.network, inputs)[0];
  }
  if (engine === 'python') {
    const py = await ensurePython();
    const fn = py.globals.get('_nn_predict');
    try {
      return fn(model.network, inputs);
    } finally {
      fn.destroy();
    }
  }
  throw new Error('Unknown engine: ' + engine);
}

// --- Generic demo operation bridge ------------------------------------------

async function runPythonOp(op, payload) {
  const py = await ensurePython();
  const fn = py.globals.get('_run');
  try {
    const raw = fn(op, JSON.stringify(payload));
    const parsed = JSON.parse(raw);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.value;
  } finally {
    fn.destroy();
  }
}

const TS_OPS = {
  stats_agg(ts, { x, p }) {
    return { mean: ts.mean(x), median: ts.median(x), quantile: ts.quantile(x, p), mode: ts.mode(x) };
  },
  dispersion(ts, { x, y }) {
    return {
      range: ts.data_range(x),
      variance: ts.variance(x),
      std: ts.standard_deviation(x),
      iqr: ts.interquartile_range(x),
      covariance: ts.covariance(x, y),
      correlation: ts.correlation_ref(x, y),
    };
  },
  normal_values(ts, { xs, mu, sigma }) {
    return {
      pdf: xs.map((v) => ts.normal_pdf(v, mu, sigma)),
      cdf: xs.map((v) => ts.normal_cdf(v, mu, sigma)),
    };
  },
  inverse_normal(ts, { p, mu, sigma }) {
    return ts.inverse_normal_cdf(p, mu, sigma);
  },
  binom_values(ts, { n, p }) {
    const ks = [];
    const pdf = [];
    const cdf = [];
    let total = 0;
    for (let k = 0; k <= n; k++) {
      ks.push(k);
      const v = ts.binom_pdf(k, n, p);
      pdf.push(v);
      total += v;
      cdf.push(total);
    }
    return { ks, pdf, cdf };
  },
  uniform_values(ts, { a, b, xs }) {
    return {
      pdf: xs.map((x) => ts.uniform_pdf(x, a, b)),
      cdf: xs.map((x) => ts.uniform_cdf(x, a, b)),
    };
  },
  normal_approx(ts, { n, p }) {
    const [mu, sigma] = ts.normal_approximation_to_binomial(n, p);
    return { mu, sigma };
  },
  normal_bounds(ts, { probability, mu, sigma }) {
    return ts.normal_two_sided_bounds(probability, mu, sigma);
  },
  pvalue(ts, { x, mu, sigma }) {
    return { two_sided: ts.two_sided_p_value(x, mu, sigma), upper: ts.upper_p_value(x, mu, sigma) };
  },
  ab(ts, { a_matrix, a_weight, b_matrix, b_weight }) {
    return ts.a_b_test_statistic(a_matrix, a_weight, b_matrix, b_weight);
  },
  beta_values(ts, { xs, alpha, beta }) {
    return { pdf: xs.map((x) => ts.beta_pdf(x, alpha, beta)) };
  },
  linear_fit(ts, { x, y }) {
    const [alpha, beta] = ts.least_squares_fit(x, y);
    let sse = 0;
    for (let i = 0; i < x.length; i++) {
      const e = y[i] - ts.linear_predict(alpha, beta, x[i]);
      sse += e * e;
    }
    return {
      alpha,
      beta,
      r2: ts.r_squared(alpha, beta, x, y),
      sse,
      predictions: x.map((v) => ts.linear_predict(alpha, beta, v)),
    };
  },
  multiple_fit(ts, { x, y, lr, steps }) {
    let beta = x[0].map(() => 0);
    const losses = [];
    for (let s = 0; s < steps; s++) {
      let grad = beta.map(() => 0);
      for (let i = 0; i < x.length; i++) {
        grad = ts.vector_add(grad, ts.multiple_regression_gradient(x[i], y[i], beta));
      }
      beta = ts.vector_add(beta, ts.scalar_multiply(-lr, grad));
      let sse = 0;
      for (let i = 0; i < x.length; i++) {
        const e = ts.multiple_predict(x[i], beta) - y[i];
        sse += e * e;
      }
      losses.push(sse);
    }
    return { beta, r2: ts.multiple_r_squared(x, y, beta), losses };
  },
  logistic_fit(ts, { x, y, lr, steps, grid }) {
    let beta = x[0].map(() => 0);
    for (let s = 0; s < steps; s++) {
      beta = ts.vector_add(beta, ts.scalar_multiply(lr, ts.logistic_log_gradient(x, y, beta)));
    }
    let correct = 0;
    for (let i = 0; i < x.length; i++) {
      const pred = ts.logistic(ts.dot(x[i], beta)) >= 0.5 ? 1 : 0;
      if (pred === y[i]) correct++;
    }
    return {
      beta,
      loglik: ts.logistic_log_likelihood(x, y, beta),
      accuracy: correct / x.length,
      grid_probs: grid.map((p) => ts.logistic(ts.dot(p, beta))),
    };
  },
  naive_bayes(ts, { training, message }) {
    const counts = ts.naive_bayes_count_words(training);
    const spams = training.filter((t) => t[1]).length;
    const wordProbs = ts.naive_bayes_word_probabilities(counts, spams, training.length - spams);
    wordProbs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return { word_probs: wordProbs, probability: ts.get_spam_probability(wordProbs, message) };
  },
  decision_tree(ts, { data, attributes, query }) {
    const inputs = data.map(([attrs, label]) => [attrs, Boolean(label)]);
    const tree = ts.build_tree_id3(inputs, attributes);
    const entropies = {};
    for (const attr of attributes) entropies[attr] = ts.partition_entropy_by(inputs, attr);
    return {
      tree,
      entropies,
      predictions: inputs.map(([attrs]) => Boolean(ts.classify_tree(tree, attrs))),
      query: Boolean(ts.classify_tree(tree, query)),
      data_entropy: ts.data_entropy(inputs),
    };
  },
  kmeans(ts, { points, k, initial_means }) {
    const res = ts.kmeans_lloyd(points, initial_means);
    let sse = 0;
    points.forEach((p, i) => { sse += ts.squared_distance(p, res.means[res.assignments[i]]); });
    return { means: res.means, assignments: res.assignments, sse };
  },
  bottom_up(ts, { points }) {
    return ts.bottom_up_cluster(points);
  },
  pca(ts, { points, num_components }) {
    const components = ts.principal_component_analysis(points, num_components);
    const columns = points[0].map((_, j) => points.map((row) => row[j]));
    return { components, mean: ts.vector_mean(columns) };
  },
  network(ts, { n, edges }) {
    const edgeSet = new Set(edges.map(([i, j]) => i + ',' + j));
    const adjacency = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        row.push(edgeSet.has(i + ',' + j) || edgeSet.has(j + ',' + i) ? 1 : 0);
      }
      adjacency.push(row);
    }
    const [vec, value] = ts.find_eigenvector(adjacency);
    return {
      eigenvector: vec,
      eigenvalue: value,
      closeness: ts.closeness_centrality_from_edges(n, edges),
      betweenness: ts.betweenness_centrality_from_edges(n, edges),
    };
  },
  pagerank(ts, { n, edges, damping, iters }) {
    return { ranks: ts.page_rank_from_edges(n, edges, damping, iters) };
  },
  recommender(ts, { user_id, method }) {
    if (method === 'item') {
      return { interests: ts.USERS_INTERESTS[user_id], suggestions: ts.item_based_suggestions(user_id), similar: [] };
    }
    return {
      interests: ts.USERS_INTERESTS[user_id],
      suggestions: ts.user_based_suggestions(user_id),
      similar: ts.most_similar_users_to(user_id),
    };
  },
  wordcount(ts, { documents }) {
    return { pairs: ts.word_count(documents) };
  },
};

async function statsAggWasm(engine, { x, p }) {
  const instance = await warmEngine(engine);
  const modeRaw = instance.mode(x);
  return {
    mean: instance.mean(x),
    median: instance.median(x),
    quantile: instance.quantile(x, p),
    mode: Array.from(modeRaw),
  };
}

export async function runOp(engine, op, payload) {
  if (engine === 'python') return runPythonOp(op, payload);
  if (engine === 'ts') {
    const ts = await ensureTS();
    const handler = TS_OPS[op];
    if (!handler) throw new Error('Unknown TS operation: ' + op);
    return handler(ts, payload);
  }
  if (engine === 'rust' || engine === 'cpp') {
    if (op === 'stats_agg') return statsAggWasm(engine, payload);
    throw new Error('Engine ' + engine + ' is not in the capability matrix for ' + op);
  }
  throw new Error('Unknown engine: ' + engine);
}

// Approximate equality for parity checks between engines.
export function valuesMatch(a, b, tol = 1e-6) {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => valuesMatch(v, b[i], tol));
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && valuesMatch(a[k], b[k], tol));
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= Math.max(tol, tol * Math.abs(b));
  }
  return a === b;
}

// Draw a 2-color decision background by calling the engine for each cell.
export async function drawBoundaryGrid(canvas, engine, opts) {
  const ctx = canvas.getContext('2d');
  const { cols, rows, toWorld, predict } = opts;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [wx, wy] = toWorld((c + 0.5) / cols, (r + 0.5) / rows);
      let isA = false;
      try {
        isA = await predict(wx, wy);
      } catch (err) {
        isA = false;
      }
      ctx.fillStyle = isA ? 'rgba(76, 201, 240, 0.20)' : 'rgba(244, 162, 97, 0.18)';
      ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
    }
  }
}

export function setStatus(el, text, kind) {
  el.textContent = text;
  el.className = 'badge ' + (kind || 'idle');
}
