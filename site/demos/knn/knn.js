import { knn, ensureTS, warmEngine, setStatus } from '../../assets/app.js';

const DATASETS = {
  clusters: [
    [2.2, 2.4, 'A'], [2.9, 1.9, 'A'], [3.4, 2.9, 'A'], [2.0, 3.4, 'A'], [3.6, 1.6, 'A'],
    [7.0, 7.3, 'B'], [7.8, 6.6, 'B'], [6.4, 7.9, 'B'], [8.1, 7.8, 'B'], [6.9, 6.2, 'B'],
  ],
  overlap: [
    [3.0, 3.2, 'A'], [4.1, 4.0, 'A'], [4.8, 3.1, 'A'], [3.4, 4.6, 'A'],
    [4.4, 4.5, 'B'], [5.2, 5.0, 'B'], [5.8, 4.2, 'B'], [4.9, 5.7, 'B'],
  ],
};

const COLORS = { A: '#4cc9f0', B: '#f4a261' };
const WORLD = 10; // 0..10 on both axes

const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const kInput = document.getElementById('k');
const kOut = document.getElementById('kOut');
const datasetSel = document.getElementById('dataset');
const engineSel = document.getElementById('engine');
const labelChoice = document.getElementById('labelChoice');
const queryLabel = document.getElementById('queryLabel');
const resetBtn = document.getElementById('reset');
const predictionEl = document.getElementById('prediction');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const neighborsEl = document.getElementById('neighbors');

let points = [];
let query = [5, 5];
let renderToken = 0;

function toPx(x, y) {
  return [(x / WORLD) * canvas.width, canvas.height - (y / WORLD) * canvas.height];
}
function fromPx(px, py) {
  return [(px / canvas.width) * WORLD, ((canvas.height - py) / canvas.height) * WORLD];
}

function reset() {
  points = DATASETS[datasetSel.value].map((p) => [...p]);
  query = [5, 5];
  void render();
}

async function render() {
  const token = ++renderToken;
  const k = Number(kInput.value);
  const engine = engineSel.value;
  kOut.textContent = String(k);

  ctx.fillStyle = '#0b0f14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  setStatus(parityEl, 'working…', 'idle');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const cols = 30;
    const rows = 24;
    const cellW = canvas.width / cols;
    const cellH = canvas.height / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const [wx, wy] = fromPx((c + 0.5) * cellW, (r + 0.5) * cellH);
        let label;
        try {
          label = await knn(engine, k, points, [wx, wy]);
        } catch (err) {
          setStatus(statusEl, 'Engine error: ' + err.message, '');
          return;
        }
        if (token !== renderToken) return;
        ctx.fillStyle = label === 'A' ? 'rgba(76,201,240,0.20)' : 'rgba(244,162,97,0.18)';
        ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Training points
    for (const [x, y, label] of points) {
      const [px, py] = toPx(x, y);
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = COLORS[label];
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0b0f14';
      ctx.stroke();
    }

    // Query point
    const [qx, qy] = toPx(query[0], query[1]);
    ctx.beginPath();
    ctx.moveTo(qx - 9, qy); ctx.lineTo(qx + 9, qy);
    ctx.moveTo(qx, qy - 9); ctx.lineTo(qx, qy + 9);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    const prediction = await knn(engine, k, points, query);
    predictionEl.textContent = prediction;
    predictionEl.style.color = COLORS[prediction] || 'inherit';

    // Reference check and neighbor list come from the TypeScript library.
    const ts = await ensureTS();
    const labeled = points.map(([x, y, label]) => ({ point: [x, y], label }));
    const detail = ts.knnClassifyWithDistance(k, labeled, query);
    neighborsEl.innerHTML = '';
    detail.neighbors.forEach((n, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i + 1}</td><td>${n.label}</td><td>${detail.distances[i].toFixed(3)}</td>`;
      neighborsEl.appendChild(tr);
    });
    const refLabel = detail.prediction;
    if (engine === 'ts') {
      setStatus(parityEl, `default engine (kNN = ${refLabel})`, 'idle');
    } else if (prediction === refLabel) {
      setStatus(parityEl, `matches reference (${refLabel})`, 'ok');
    } else {
      setStatus(parityEl, `MISMATCH: engine ${prediction}, reference ${refLabel}`, 'bad');
    }
    setStatus(statusEl, `k = ${k}, ${points.length} training points, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    setStatus(statusEl, 'Engine error: ' + (err.message || String(err)), '');
  }
}

function updateQueryFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
  const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  query = fromPx(px, py);
  if (queryLabel.checked) {
    points.push([query[0], query[1], labelChoice.value]);
  }
  void render();
}

canvas.addEventListener('pointerdown', (ev) => {
  if (queryLabel.checked) {
    updateQueryFromEvent(ev);
    return;
  }
  updateQueryFromEvent(ev);
});
canvas.addEventListener('keydown', (ev) => {
  const step = 0.25;
  let moved = true;
  if (ev.key === 'ArrowLeft') query[0] = Math.max(0, query[0] - step);
  else if (ev.key === 'ArrowRight') query[0] = Math.min(WORLD, query[0] + step);
  else if (ev.key === 'ArrowUp') query[1] = Math.min(WORLD, query[1] + step);
  else if (ev.key === 'ArrowDown') query[1] = Math.max(0, query[1] - step);
  else moved = false;
  if (moved) {
    ev.preventDefault();
    void render();
  }
});
kInput.addEventListener('input', render);
datasetSel.addEventListener('change', reset);
engineSel.addEventListener('change', () => {
  setStatus(statusEl, 'Selected ' + engineSel.options[engineSel.selectedIndex].text, '');
  void render();
});
resetBtn.addEventListener('click', reset);

reset();
