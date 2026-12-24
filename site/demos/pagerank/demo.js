import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas } from '../../assets/demo-ui.js';

const PRESETS = {
  ring: { n: 5, edges: '0, 1\n1, 2\n2, 0\n2, 3\n3, 4\n4, 0\n0, 3' },
  hub: { n: 5, edges: '1, 0\n2, 0\n3, 0\n4, 0\n0, 1\n0, 2\n0, 3\n0, 4' },
  chain: { n: 5, edges: '0, 1\n1, 2\n2, 3\n3, 4' },
};
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const presetSel = document.getElementById('preset');
const nInput = document.getElementById('n');
const dampInput = document.getElementById('damping');
const itersInput = document.getElementById('iters');
const dampOut = document.getElementById('dampingOut');
const itersOut = document.getElementById('itersOut');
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
  const r = Math.min(canvas.width, canvas.height) * 0.35;
  const angle = (-Math.PI / 2) + (2 * Math.PI * i) / n;
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
}

function draw(n, edges, ranks) {
  clearCanvas(ctx, canvas);
  const pos = Array.from({ length: n }, (_, i) => nodePos(i, n));
  // Edges with arrow heads, offset when two edges go in opposite directions.
  const pairKey = (a, b) => `${a},${b}`;
  const present = new Set(edges.map(([u, v]) => pairKey(u, v)));
  for (const [u, v] of edges) {
    const [x1, y1] = pos[u];
    const [x2, y2] = pos[v];
    const dx = x2 - x1; const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len; const ny = dx / len;
    const bend = present.has(pairKey(v, u)) ? 12 : 0;
    const sx = x1 + (dx / len) * 20 + nx * bend;
    const sy = y1 + (dy / len) * 20 + ny * bend;
    const ex = x2 - (dx / len) * 22 + nx * bend;
    const ey = y2 - (dy / len) * 22 + ny * bend;
    const mx = (sx + ex) / 2; const my = (sy + ey) / 2;
    ctx.strokeStyle = '#3a4655';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx + nx * bend, my + ny * bend, ex, ey);
    ctx.stroke();
    // Arrow head.
    const ang = Math.atan2(ey - (my + ny * bend), ex - (mx + nx * bend));
    ctx.fillStyle = '#6f7f92';
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 8 * Math.cos(ang - 0.4), ey - 8 * Math.sin(ang - 0.4));
    ctx.lineTo(ex - 8 * Math.cos(ang + 0.4), ey - 8 * Math.sin(ang + 0.4));
    ctx.closePath();
    ctx.fill();
  }
  const maxR = Math.max(...ranks, 1e-9);
  const minR = Math.min(...ranks);
  const span = Math.max(maxR - minR, 1e-9);
  for (let i = 0; i < n; i++) {
    const t = (ranks[i] - minR) / span;
    const radius = 12 + 13 * t;
    ctx.beginPath();
    ctx.arc(pos[i][0], pos[i][1], radius, 0, Math.PI * 2);
    ctx.fillStyle = t > 0.98 ? 'rgba(46,204,113,0.75)' : `rgba(76,201,240,${0.35 + 0.45 * t})`;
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
  const n = Math.max(2, Math.min(8, Math.round(Number(nInput.value) || 5)));
  nInput.value = String(n);
  const damping = Number(dampInput.value);
  const iters = Number(itersInput.value);
  dampOut.textContent = damping.toFixed(2);
  itersOut.textContent = String(iters);
  const edges = numberRows(dataInput.value, 2)
    .map((r) => [Math.round(r[0]), Math.round(r[1])])
    .filter(([u, v]) => u >= 0 && v >= 0 && u < n && v < n && u !== v);
  const engine = engineSel.value;
  if (!edges.length) {
    setStatus(statusEl, 'Enter at least one edge with from, to in range.', '');
    setParity(parityEl, engine, false, 'no edges');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'pagerank', { n, edges, damping, iters });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'pagerank', { n, edges, damping, iters });
    if (my !== token) return;
    draw(n, edges, res.ranks);
    let best = 0;
    for (let i = 1; i < n; i++) if (res.ranks[i] > res.ranks[best]) best = i;
    headlineEl.textContent = `Top node: ${best} (rank ${fmt(res.ranks[best], 5)})`;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => res.ranks[b] - res.ranks[a]);
    setTable(bodyEl, order.map((i) => [String(i), fmt(res.ranks[i], 6)]));
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${n} nodes, ${edges.length} edges, damping ${damping.toFixed(2)}, ${iters} iterations, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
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
dampInput.addEventListener('input', debounce(render, 120));
itersInput.addEventListener('input', debounce(render, 120));
presetSel.addEventListener('change', applyPreset);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => {
  presetSel.value = 'ring'; dampInput.value = '0.85'; itersInput.value = '40'; applyPreset();
});
applyPreset();
