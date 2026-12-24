import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes, plotLine } from '../../assets/demo-ui.js';

const DEFAULT = `1.0, 2, 2.1
1.2, 2, 2.4
1.5, 3, 3.0
1.8, 3, 3.4
2.0, 3, 3.6
2.2, 4, 4.1
2.5, 4, 4.5
2.8, 4, 4.9
3.0, 5, 5.4
3.2, 5, 5.8`;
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

function drawLoss(losses) {
  clearCanvas(ctx, canvas);
  const pad = 42;
  const w = canvas.width; const h = canvas.height;
  const maxVal = Math.max(...losses, 1e-9);
  const minVal = Math.max(1e-9, Math.min(...losses, maxVal / 1000));
  const lmax = Math.log10(maxVal);
  const lmin = Math.log10(minVal);
  drawAxes(ctx, canvas, { pad, xLabel: 'step', yLabel: 'loss' });
  const pts = losses.map((v, i) => {
    const x = pad + (i / Math.max(1, losses.length - 1)) * (w - pad - 14);
    const t = (Math.log10(Math.max(v, 1e-12)) - lmin) / Math.max(1e-9, lmax - lmin);
    const y = pad / 2 + (1 - t) * (h - pad - 14);
    return [x, y];
  });
  plotLine(ctx, pts, '#4cc9f0', 2);
  ctx.fillStyle = '#9aa7b4';
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(maxVal.toExponential(1), pad + 4, pad / 2 + 12);
  ctx.fillText(minVal.toExponential(1), pad + 4, h - pad - 4);
}

async function render() {
  const my = ++token;
  const rows = numberRows(dataInput.value, 3);
  const lr = Number(lrInput.value);
  const steps = Number(stepsInput.value);
  lrOut.textContent = lr.toFixed(4);
  stepsOut.textContent = String(steps);
  const engine = engineSel.value;
  if (rows.length < 3) {
    setStatus(statusEl, 'Enter at least three rows with x₁, x₂ and y.', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  const x = rows.map((r) => [1.0, r[0], r[1]]);
  const y = rows.map((r) => r[2]);
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'multiple_fit', { x, y, lr, steps });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'multiple_fit', { x, y, lr, steps });
    if (my !== token) return;
    drawLoss(res.losses);
    headlineEl.textContent = `ŷ = ${fmt(res.beta[0], 3)} + ${fmt(res.beta[1], 3)} x₁ + ${fmt(res.beta[2], 3)} x₂`;
    setTable(bodyEl, [
      ['Intercept β₀', fmt(res.beta[0])],
      ['Coefficient β₁ (x₁)', fmt(res.beta[1])],
      ['Coefficient β₂ (x₂)', fmt(res.beta[2])],
      ['R²', fmt(res.r2, 5)],
      ['Final loss (SSE)', fmt(res.losses[res.losses.length - 1], 5)],
      ['Rows', String(rows.length)],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${steps} steps, learning rate ${lr.toFixed(4)}, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

dataInput.addEventListener('input', debounce(render, 180));
lrInput.addEventListener('input', render);
stepsInput.addEventListener('input', render);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { dataInput.value = DEFAULT; lrInput.value = '0.002'; stepsInput.value = '400'; void render(); });
void render();
