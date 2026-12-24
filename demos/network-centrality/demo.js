import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas } from '../../assets/demo-ui.js';

const PRESETS = {
  triangle: { n: 6, edges: '0, 1\n1, 2\n2, 0\n2, 3\n3, 4\n3, 5' },
  star: { n: 6, edges: '0, 1\n0, 2\n0, 3\n0, 4\n0, 5' },
  path: { n: 6, edges: '0, 1\n1, 2\n2, 3\n3, 4\n4, 5' },
};
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const presetSel = document.getElementById('preset');
const nInput = document.getElementById('n');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let token = 0;

function nodePos(i, n) {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2 + 8;
  const r = Math.min(canvas.width, canvas.height) * 0.36;
  const angle = (-Math.PI / 2) + (2 * Math.PI * i) / n;
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
}

function draw(n, edges, res) {
  clearCanvas(ctx, canvas);
  const pos = Array.from({ length: n }, (_, i) => nodePos(i, n));
  ctx.strokeStyle = '#3a4655';
  ctx.lineWidth = 1.6;
  for (const [u, v] of edges) {
    ctx.beginPath();
    ctx.moveTo(pos[u][0], pos[u][1]);
    ctx.lineTo(pos[v][0], pos[v][1]);
    ctx.stroke();
  }
  const vals = res.eigenvector;
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = Math.max(hi - lo, 1e-9);
  for (let i = 0; i < n; i++) {
    const t = (vals[i] - lo) / span;
    const radius = 11 + 13 * t;
    ctx.beginPath();
    ctx.arc(pos[i][0], pos[i][1], radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(76,201,240,${0.35 + 0.5 * t})`;
    ctx.fill();
    ctx.strokeStyle = '#e6edf3';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#0b0f14';
    ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(String(i), pos[i][0] - 3, pos[i][1] + 4);
  }
}

async function render() {
  const my = ++token;
  const n = Math.max(2, Math.min(8, Math.round(Number(nInput.value) || 6)));
  nInput.value = String(n);
  const edges = numberRows(dataInput.value, 2)
    .map((r) => [Math.round(r[0]), Math.round(r[1])])
    .filter(([u, v]) => u >= 0 && v >= 0 && u < n && v < n && u !== v);
  const engine = engineSel.value;
  if (!edges.length) {
    setStatus(statusEl, 'Enter at least one edge with u, v in range.', '');
    setParity(parityEl, engine, false, 'no edges');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'network', { n, edges });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'network', { n, edges });
    if (my !== token) return;
    draw(n, edges, res);
    let best = 0;
    for (let i = 1; i < n; i++) if (res.eigenvector[i] > res.eigenvector[best]) best = i;
    headlineEl.textContent = `Most central node: ${best} (eigenvector ${fmt(res.eigenvector[best], 4)})`;
    setTable(bodyEl, Array.from({ length: n }, (_, i) => [
      String(i), fmt(res.eigenvector[i], 5), fmt(res.closeness[i], 5), fmt(res.betweenness[i], 5),
    ]));
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${n} nodes, ${edges.length} edges, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

function applyPreset() {
  dataInput.value = PRESETS[presetSel.value].edges;
  nInput.value = String(PRESETS[presetSel.value].n);
  void render();
}
dataInput.addEventListener('input', debounce(render, 200));
nInput.addEventListener('input', debounce(render, 200));
presetSel.addEventListener('change', applyPreset);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { presetSel.value = 'triangle'; applyPreset(); });
applyPreset();
