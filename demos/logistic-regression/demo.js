import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes } from '../../assets/demo-ui.js';

const DEFAULT = `1, 4, 0
2, 5, 0
3, 5, 0
2, 6, 0
4, 5, 0
5, 6, 0
6, 6, 1
7, 7, 1
8, 6, 1
9, 5, 1
7, 5, 1
8, 8, 1
5, 8, 1
6, 7, 1
4, 8, 1
3, 7, 0`;
const WORLD = 10;
const COLS = 26;
const ROWS = 20;
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const lrInput = document.getElementById('lr');
const stepsInput = document.getElementById('steps');
const lrOut = document.getElementById('lrOut');
const stepsOut = document.getElementById('stepsOut');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let token = 0;

function toPx(x, y) {
  return [(x / WORLD) * canvas.width, canvas.height - (y / WORLD) * canvas.height];
}
function fromWorld(c, r) {
  return [((c + 0.5) / COLS) * WORLD, ((ROWS - 1 - r + 0.5) / ROWS) * WORLD];
}

function buildGrid() {
  const grid = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [x, y] = fromWorld(c, r);
      grid.push([1.0, x, y]);
    }
  }
  return grid;
}

function draw(rows, gridProbs) {
  clearCanvas(ctx, canvas);
  const cw = canvas.width / COLS;
  const ch = canvas.height / ROWS;
  gridProbs.forEach((p, i) => {
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    ctx.fillStyle = p >= 0.5 ? 'rgba(244,162,97,0.30)' : 'rgba(76,201,240,0.28)';
    ctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
  });
  drawAxes(ctx, canvas, { pad: 34, xLabel: 'hours studied', yLabel: 'hours slept' });
  // Axes drawn over the grid; re-draw points.
  for (const [x1, x2, label] of rows) {
    const [px, py] = toPx(x1, x2);
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = label ? '#f4a261' : '#4cc9f0';
    ctx.fill();
    ctx.strokeStyle = '#0b0f14';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

async function render() {
  const my = ++token;
  const rows = numberRows(dataInput.value, 3);
  const lr = Number(lrInput.value);
  const steps = Number(stepsInput.value);
  lrOut.textContent = lr.toFixed(3);
  stepsOut.textContent = String(steps);
  const engine = engineSel.value;
  if (rows.length < 2 || !rows.some((r) => r[2] === 1) || !rows.some((r) => r[2] === 0)) {
    setStatus(statusEl, 'Enter rows with both classes (0 and 1 in the last column).', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  const x = rows.map((r) => [1.0, r[0], r[1]]);
  const y = rows.map((r) => (r[2] >= 0.5 ? 1 : 0));
  const grid = buildGrid();
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'logistic_fit', { x, y, lr, steps, grid });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'logistic_fit', { x, y, lr, steps, grid });
    if (my !== token) return;
    draw(rows, res.grid_probs);
    headlineEl.textContent = `P(pass) = σ(${fmt(res.beta[0], 2)} ${res.beta[1] >= 0 ? '+' : '−'} ${fmt(Math.abs(res.beta[1]), 2)}·hours ${res.beta[2] >= 0 ? '+' : '−'} ${fmt(Math.abs(res.beta[2]), 2)}·sleep)`;
    setTable(bodyEl, [
      ['Intercept β₀', fmt(res.beta[0])],
      ['Coefficient β₁ (hours studied)', fmt(res.beta[1])],
      ['Coefficient β₂ (hours slept)', fmt(res.beta[2])],
      ['Log-likelihood', fmt(res.loglik, 5)],
      ['Training accuracy', fmt(res.accuracy, 4)],
      ['Rows', String(rows.length)],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${steps} steps, learning rate ${lr.toFixed(3)}, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

dataInput.addEventListener('input', debounce(render, 200));
lrInput.addEventListener('input', render);
stepsInput.addEventListener('input', render);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { dataInput.value = DEFAULT; lrInput.value = '0.02'; stepsInput.value = '200'; void render(); });
void render();
