import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes } from '../../assets/demo-ui.js';

const PRESETS = {
  line: '1, 2\n2, 4\n3, 5\n4, 4\n5, 5\n6, 7\n7, 8\n8, 9',
  negative: '0, 9\n1, 8\n2, 7\n3, 6\n4, 4\n5, 3\n6, 2\n7, 1',
  noisy: '1, 1\n2, 5\n3, 2\n4, 6\n5, 4\n6, 8\n7, 6\n8, 9',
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

async function render() {
  const my = ++token;
  const rows = numberRows(dataInput.value, 2);
  const x = rows.map((r) => r[0]);
  const y = rows.map((r) => r[1]);
  const engine = engineSel.value;
  if (x.length < 2 || Math.max(...x) === Math.min(...x)) {
    setStatus(statusEl, 'Enter at least two points with different x values.', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'linear_fit', { x, y });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'linear_fit', { x, y });
    if (my !== token) return;

    clearCanvas(ctx, canvas);
    const pad = 42;
    const xMin = Math.min(...x); const xMax = Math.max(...x);
    const yMin = Math.min(...y, ...res.predictions); const yMax = Math.max(...y, ...res.predictions);
    const xSpan = Math.max(xMax - xMin, 1e-9);
    const ySpan = Math.max(yMax - yMin, 1e-9);
    const toPx = (a, b) => [
      pad + ((a - xMin) / xSpan) * (canvas.width - pad - 16),
      canvas.height - pad - ((b - yMin) / ySpan) * (canvas.height - pad - 16),
    ];
    drawAxes(ctx, canvas, { pad, xLabel: 'x', yLabel: 'y' });
    // Residuals and points.
    x.forEach((xv, i) => {
      const [px, py] = toPx(xv, y[i]);
      const [, hy] = toPx(xv, res.predictions[i]);
      ctx.strokeStyle = 'rgba(247,37,133,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, hy); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#4cc9f0'; ctx.fill();
    });
    // Fitted line across the x range.
    const [x1, y1] = toPx(xMin, res.alpha + res.beta * xMin);
    const [x2, y2] = toPx(xMax, res.alpha + res.beta * xMax);
    ctx.strokeStyle = '#2ecc71';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    headlineEl.textContent = `y = ${fmt(res.alpha, 3)} + ${fmt(res.beta, 3)} x`;
    setTable(bodyEl, [
      ['α (intercept)', fmt(res.alpha)],
      ['β (slope)', fmt(res.beta)],
      ['R²', fmt(res.r2, 5)],
      ['Sum of squared errors', fmt(res.sse, 5)],
      ['Points', String(x.length)],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

dataInput.addEventListener('input', debounce(render, 180));
presetSel.addEventListener('change', () => { dataInput.value = PRESETS[presetSel.value]; void render(); });
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { dataInput.value = PRESETS[presetSel.value]; void render(); });
void render();
