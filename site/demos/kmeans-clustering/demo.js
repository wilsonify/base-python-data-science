import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes } from '../../assets/demo-ui.js';

const PRESETS = {
  two: '1.0, 1.0\n1.5, 1.2\n1.2, 2.0\n1.8, 1.5\n1.1, 1.8\n5.0, 5.0\n5.5, 5.2\n5.0, 4.5\n5.8, 4.8\n5.2, 5.8',
  three: '1.0, 1.0\n1.4, 1.3\n1.2, 1.8\n5.0, 1.0\n5.4, 1.3\n5.1, 1.8\n5.0, 5.0\n5.4, 5.3\n4.8, 5.4',
  elongated: '0.8, 1.2\n1.4, 1.8\n2.0, 2.6\n2.6, 3.0\n3.2, 3.8\n1.2, 2.6\n2.2, 1.4\n3.0, 2.2\n4.4, 4.6\n5.0, 5.2\n5.6, 5.8\n4.6, 5.6',
};
const COLORS = ['#4cc9f0', '#f4a261', '#2ecc71', '#f72585', '#f1c40f'];
const WORLD = 7;
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const presetSel = document.getElementById('preset');
const kInput = document.getElementById('k');
const kOut = document.getElementById('kOut');
const resetCentersBtn = document.getElementById('resetCenters');
const resetBtn = document.getElementById('reset');
const engineSel = document.getElementById('engine');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let userCenters = [];
let token = 0;

function toPx(x, y) {
  const m = 26;
  return [m + (x / WORLD) * (canvas.width - 2 * m), canvas.height - m - (y / WORLD) * (canvas.height - 2 * m)];
}
function fromPx(px, py) {
  const m = 26;
  return [((px - m) / (canvas.width - 2 * m)) * WORLD, ((canvas.height - m - py) / (canvas.height - 2 * m)) * WORLD];
}
function autoCenters(points, k) {
  const out = [];
  for (let i = 0; i < k; i++) {
    const idx = k === 1 ? 0 : Math.round((i * (points.length - 1)) / (k - 1));
    out.push([...points[idx]]);
  }
  return out;
}
function initialMeans(points, k) {
  const base = userCenters.length ? userCenters.map((c) => [...c]) : autoCenters(points, k);
  const out = base.slice(0, k);
  const auto = autoCenters(points, k);
  while (out.length < k) out.push([...auto[out.length]]);
  return out;
}

function draw(points, res) {
  clearCanvas(ctx, canvas);
  const m = 26;
  ctx.strokeStyle = '#2a3441';
  ctx.strokeRect(m, m, canvas.width - 2 * m, canvas.height - 2 * m);
  ctx.fillStyle = '#9aa7b4';
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('0', m, canvas.height - 8);
  ctx.fillText('7', canvas.width - 18, canvas.height - 8);
  points.forEach((p, i) => {
    const a = res.assignments[i];
    const [px, py] = toPx(p[0], p[1]);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS[a % COLORS.length];
    ctx.fill();
  });
  res.means.forEach((c, i) => {
    const [px, py] = toPx(c[0], c[1]);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeStyle = COLORS[i % COLORS.length];
    ctx.lineWidth = 3;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.fillStyle = '#e6edf3';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(String(i), px + 10, py - 8);
  });
}

async function render() {
  const my = ++token;
  const points = numberRows(dataInput.value, 2).map((r) => [r[0], r[1]]);
  const k = Number(kInput.value);
  kOut.textContent = String(k);
  const engine = engineSel.value;
  if (points.length < k || k < 1) {
    setStatus(statusEl, 'Enter at least k points.', '');
    setParity(parityEl, engine, false, 'not enough points');
    return;
  }
  const means = initialMeans(points, k);
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'kmeans', { points, k, initial_means: means });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'kmeans', { points, k, initial_means: means });
    if (my !== token) return;
    draw(points, res);
    headlineEl.textContent = `SSE = ${fmt(res.sse, 4)}`;
    const counts = new Array(k).fill(0);
    res.assignments.forEach((a) => { counts[a]++; });
    setTable(bodyEl, res.means.map((c, i) => [String(i), `(${fmt(c[0], 3)}, ${fmt(c[1], 3)})`, String(counts[i])]));
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `k = ${k}, ${points.length} points, ${userCenters.length ? 'user centers' : 'automatic centers'}, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

function applyPreset() {
  dataInput.value = PRESETS[presetSel.value];
  userCenters = [];
  void render();
}

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  const k = Number(kInput.value);
  const pt = fromPx(px, py);
  if (userCenters.length >= k) userCenters = [pt];
  else userCenters.push(pt);
  void render();
});
dataInput.addEventListener('input', debounce(() => { userCenters = []; void render(); }, 220));
presetSel.addEventListener('change', applyPreset);
kInput.addEventListener('input', () => { userCenters = []; void render(); });
resetCentersBtn.addEventListener('click', () => { userCenters = []; void render(); });
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { presetSel.value = 'three'; kInput.value = '3'; applyPreset(); });
applyPreset();
