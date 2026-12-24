import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { fmt, setTable, setParity, showError, clearCanvas, drawAxes, plotLine, fillPolygon } from '../../assets/demo-ui.js';

const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const sInput = document.getElementById('successes');
const fInput = document.getElementById('failures');
const xInput = document.getElementById('x');
const sOut = document.getElementById('successesOut');
const fOut = document.getElementById('failuresOut');
const xOut = document.getElementById('xOut');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let token = 0;

async function render() {
  const my = ++token;
  const successes = Number(sInput.value);
  const failures = Number(fInput.value);
  const x0 = Number(xInput.value);
  const alpha = successes + 1;
  const beta = failures + 1;
  sOut.textContent = String(successes);
  fOut.textContent = String(failures);
  xOut.textContent = x0.toFixed(2);
  const engine = engineSel.value;
  const xs = Array.from({ length: 101 }, (_, i) => i / 100);
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'beta_values', { xs, alpha, beta });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'beta_values', { xs, alpha, beta });
    if (my !== token) return;

    clearCanvas(ctx, canvas);
    const pad = 40;
    const yMax = Math.max(1e-9, ...res.pdf);
    const toPx = (x, y) => [
      pad + x * (canvas.width - pad - 14),
      canvas.height - pad - (y / yMax) * (canvas.height - pad - 14),
    ];
    drawAxes(ctx, canvas, { pad, xLabel: 'x (probability)', yLabel: 'density' });
    const baseline = canvas.height - pad;
    const top = []; const bot = [];
    xs.forEach((xv, i) => {
      if (xv <= x0 + 1e-9) { const [px, py] = toPx(xv, res.pdf[i]); top.push([px, py]); bot.push([px, baseline]); }
    });
    if (top.length) fillPolygon(ctx, top, bot, 'rgba(76,201,240,0.22)');
    plotLine(ctx, xs.map((xv, i) => toPx(xv, res.pdf[i])), '#4cc9f0', 2);
    const idx = Math.round(x0 * 100);
    const [mx] = toPx(x0, 0);
    ctx.strokeStyle = '#f72585';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(mx, pad / 2); ctx.lineTo(mx, baseline); ctx.stroke();

    headlineEl.textContent = `Beta(${alpha}, ${beta}) · pdf(${x0.toFixed(2)}) = ${fmt(res.pdf[idx], 5)}`;
    const rows = [];
    for (let i = Math.max(0, idx - 2); i <= Math.min(100, idx + 2); i++) {
      rows.push([xs[i].toFixed(2), fmt(res.pdf[i], 5)]);
    }
    setTable(bodyEl, rows);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

for (const el of [sInput, fInput, xInput]) el.addEventListener('input', render);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { sInput.value = '7'; fInput.value = '3'; xInput.value = '0.5'; void render(); });
void render();
