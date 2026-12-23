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
import dsl
from dsl.c04_linear_algebra.e0401_vectors import scalar_multiply, vector_subtract, vector_add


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
