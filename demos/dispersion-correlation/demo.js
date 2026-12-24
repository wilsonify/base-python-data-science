import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberList, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes } from '../../assets/demo-ui.js';

const PRESETS = {
  positive: { x: '1, 2, 3, 4, 5, 6, 7, 8', y: '2, 4, 5, 4, 5, 7, 8, 9' },
  negative: { x: '1, 2, 3, 4, 5, 6, 7, 8', y: '9, 8, 7, 6, 6, 4, 3, 2' },
  weak: { x: '1, 2, 3, 4, 5, 6, 7, 8', y: '3, 6, 4, 7, 5, 8, 6, 7' },
  flat: { x: '4, 4, 4, 4, 4, 4', y: '1, 2, 3, 4, 5, 6' },
};
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const xsInput = document.getElementById('xs');
const ysInput = document.getElementById('ys');
const presetSel = document.getElementById('preset');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
let token = 0;

function draw(x, y) {
  clearCanvas(ctx, canvas);
  const pad = 40;
  const xMin = Math.min(...x); const xMax = Math.max(...x);
  const yMin = Math.min(...y); const yMax = Math.max(...y);
  const xSpan = Math.max(xMax - xMin, 1e-9);
  const ySpan = Math.max(yMax - yMin, 1e-9);
  const toPx = (a, b) => [
    pad + ((a - xMin) / xSpan) * (canvas.width - pad - 16),
    canvas.height - pad - ((b - yMin) / ySpan) * (canvas.height - pad - 16),
  ];
  drawAxes(ctx, canvas, { pad, xLabel: 'x', yLabel: 'y' });
  const meanX = x.reduce((a, b) => a + b, 0) / x.length;
  const meanY = y.reduce((a, b) => a + b, 0) / y.length;
  const [mx] = toPx(meanX, meanY);
  const [, my] = toPx(meanX, meanY);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#9aa7b4';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mx, pad / 2); ctx.lineTo(mx, canvas.height - pad); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pad, my); ctx.lineTo(canvas.width - 10, my); ctx.stroke();
  ctx.setLineDash([]);
  x.forEach((v, i) => {
    const [px, py] = toPx(v, y[i]);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#4cc9f0';
    ctx.fill();
  });
}

async function render() {
  const my = ++token;
  const x = numberList(xsInput.value);
  const y = numberList(ysInput.value);
  const engine = engineSel.value;
  if (x.length !== y.length || x.length < 2) {
    setStatus(statusEl, 'x and y must have the same length (at least 2).', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'dispersion', { x, y });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'dispersion', { x, y });
    if (my !== token) return;
    draw(x, y);
    setTable(bodyEl, [
      ['Range', fmt(res.range)],
      ['Variance (sample)', fmt(res.variance)],
      ['Standard deviation', fmt(res.std)],
      ['Interquartile range', fmt(res.iqr)],
      ['Covariance', fmt(res.covariance)],
      ['Correlation', fmt(res.correlation)],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${x.length} pairs, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

function applyPreset() {
  const p = PRESETS[presetSel.value];
  xsInput.value = p.x;
  ysInput.value = p.y;
  void render();
}

xsInput.addEventListener('input', debounce(render, 160));
ysInput.addEventListener('input', debounce(render, 160));
presetSel.addEventListener('change', applyPreset);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', applyPreset);
void render();
