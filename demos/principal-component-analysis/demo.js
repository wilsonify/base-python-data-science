import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes } from '../../assets/demo-ui.js';

const PRESETS = {
  diagonal: '2.5, 2.4\n0.5, 0.7\n2.2, 2.9\n1.9, 2.2\n3.1, 3.0\n2.3, 2.7\n2.0, 1.6\n1.0, 1.1\n1.5, 1.6\n1.1, 0.9',
  vertical: '1, 1\n1.1, 2\n0.9, 3\n1.2, 4\n0.8, 5\n1.0, 6\n1.1, 7\n0.9, 8',
  uncorrelated: '1, 1\n2, 3\n3, 1\n4, 4\n5, 2\n6, 5\n7, 3\n8, 6',
};
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const presetSel = document.getElementById('preset');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let token = 0;

function draw(points, res) {
  clearCanvas(ctx, canvas);
  const pad = 42;
  const allX = points.map((p) => p[0]);
  const allY = points.map((p) => p[1]);
  const xMin = Math.min(...allX); const xMax = Math.max(...allX);
  const yMin = Math.min(...allY); const yMax = Math.max(...allY);
  const xSpan = Math.max(xMax - xMin, 1e-9);
  const ySpan = Math.max(yMax - yMin, 1e-9);
  const box = Math.max(xSpan, ySpan) * 1.15;
  const cx = (xMin + xMax) / 2; const cy = (yMin + yMax) / 2;
  const loX = cx - box / 2; const hiX = cx + box / 2;
  const loY = cy - box / 2; const hiY = cy + box / 2;
  const toPx = (x, y) => [
    pad + ((x - loX) / (hiX - loX)) * (canvas.width - pad - 16),
    canvas.height - pad - ((y - loY) / (hiY - loY)) * (canvas.height - pad - 16),
  ];
  drawAxes(ctx, canvas, { pad, xLabel: 'x', yLabel: 'y' });
  // Mean cross.
  const [mx, my] = toPx(res.mean[0], res.mean[1]);
  ctx.strokeStyle = 'rgba(154,167,180,0.7)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(mx, pad / 2); ctx.lineTo(mx, canvas.height - pad); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pad, my); ctx.lineTo(canvas.width - 10, my); ctx.stroke();
  ctx.setLineDash([]);
  // Points.
  for (const [x, y] of points) {
    const [px, py] = toPx(x, y);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#4cc9f0';
    ctx.fill();
  }
  // Principal component direction line through the mean.
  const comp = res.components[0];
  const len = Math.hypot(comp[0], comp[1]) || 1;
  const dx = comp[0] / len;
  const dy = comp[1] / len;
  const reach = box * 0.45;
  const [x1, y1] = toPx(res.mean[0] - dx * reach, res.mean[1] - dy * reach);
  const [x2, y2] = toPx(res.mean[0] + dx * reach, res.mean[1] + dy * reach);
  ctx.strokeStyle = '#f72585';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

async function render() {
  const my = ++token;
  const points = numberRows(dataInput.value, 2).map((r) => [r[0], r[1]]);
  const engine = engineSel.value;
  if (points.length < 2) {
    setStatus(statusEl, 'Enter at least two points.', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'pca', { points, num_components: 1 });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'pca', { points, num_components: 1 });
    if (my !== token) return;
    draw(points, res);
    const comp = res.components[0];
    headlineEl.textContent = `PC1 = (${fmt(comp[0], 4)}, ${fmt(comp[1], 4)})`;
    setTable(bodyEl, [
      ['Mean x', fmt(res.mean[0])],
      ['Mean y', fmt(res.mean[1])],
      ['Component 1 x', fmt(comp[0], 6)],
      ['Component 1 y', fmt(comp[1], 6)],
      ['Points', String(points.length)],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

function applyPreset() {
  dataInput.value = PRESETS[presetSel.value];
  void render();
}
dataInput.addEventListener('input', debounce(render, 220));
presetSel.addEventListener('change', applyPreset);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', applyPreset);
applyPreset();
