import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberList, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes } from '../../assets/demo-ui.js';

const DEFAULT = '2, 4, 4, 4, 5, 5, 7, 9, 10, 12, 12, 12, 15';
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const pInput = document.getElementById('p');
const pOut = document.getElementById('pOut');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const statsBody = document.getElementById('statsBody');
let token = 0;

function draw(x, res) {
  clearCanvas(ctx, canvas);
  const pad = 44;
  const min = Math.min(...x);
  const max = Math.max(...x);
  const span = Math.max(max - min, 1e-9);
  const toX = (v) => pad + ((v - min) / span) * (canvas.width - pad - 18);
  const mid = canvas.height / 2;
  drawAxes(ctx, canvas, { pad: 34, xLabel: 'value' });

  // Jitter rows a little so equal values stay visible.
  const counts = new Map();
  for (const v of x) {
    const k = counts.get(v) || 0;
    counts.set(v, k + 1);
    const py = mid + ((k % 5) - 2) * 14;
    ctx.beginPath();
    ctx.arc(toX(v), py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#4cc9f0';
    ctx.fill();
  }

  const markers = [
    { label: 'mean', v: res.mean, color: '#f72585', dy: -70 },
    { label: 'median', v: res.median, color: '#2ecc71', dy: -48 },
    { label: 'quantile', v: res.quantile, color: '#f1c40f', dy: -26 },
  ];
  for (const m of markers) {
    const px = toX(m.v);
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, mid - 110);
    ctx.lineTo(px, mid + 90);
    ctx.stroke();
    ctx.fillStyle = m.color;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(`${m.label} ${fmt(m.v, 3)}`, Math.min(px + 5, canvas.width - 100), mid + m.dy + 130);
  }
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#9aa7b4';
  ctx.fillText(fmt(min, 2), pad, canvas.height - 12);
  ctx.fillText(fmt(max, 2), canvas.width - 44, canvas.height - 12);
  ctx.fillText('modes: ' + res.mode.map((v) => fmt(v, 2)).join(', '), pad, 22);
}

async function render() {
  const my = ++token;
  const x = numberList(dataInput.value);
  const p = Number(pInput.value);
  pOut.textContent = p.toFixed(2);
  const engine = engineSel.value;
  if (x.length < 2) {
    setStatus(statusEl, 'Enter at least two numbers.', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'stats_agg', { x, p });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'stats_agg', { x, p });
    if (my !== token) return;
    draw(x, res);
    setTable(statsBody, [
      ['Mean', fmt(res.mean)],
      ['Median', fmt(res.median)],
      [`Quantile (p = ${p.toFixed(2)})`, fmt(res.quantile)],
      ['Mode', res.mode.map((v) => fmt(v)).join(', ')],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'all four functions match TypeScript' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${x.length} values, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

dataInput.addEventListener('input', debounce(render, 180));
pInput.addEventListener('input', render);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { dataInput.value = DEFAULT; pInput.value = '0.25'; void render(); });
void render();
