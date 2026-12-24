import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { numberRows, fmt, setTable, setParity, showError, debounce, clearCanvas } from '../../assets/demo-ui.js';

const PRESETS = {
  two: '1, 1\n1.5, 1.5\n2, 1\n8, 8\n8.5, 8.5\n9, 8',
  three: '1, 1\n1.5, 1.5\n5, 1\n5.5, 1.5\n5, 5\n5.5, 5.5',
  chain: '0, 0\n2, 0\n4, 0\n6, 0\n8, 0\n10, 0',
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

function isLeaf(node) {
  return Array.isArray(node) && node.length === 1;
}
function leafLabel(node) {
  return `${fmt(node[0][0], 1)},${fmt(node[0][1], 1)}`;
}
function leafValues(node) {
  if (isLeaf(node)) return [node[0]];
  return [...leafValues(node[1][0]), ...leafValues(node[1][1])];
}
function treeText(node) {
  if (isLeaf(node)) return leafLabel(node);
  return `${treeText(node[1][0])} | ${treeText(node[1][1])}`;
}

function drawDendrogram(root, n) {
  clearCanvas(ctx, canvas);
  const padX = 36;
  const padTop = 26;
  const padBottom = 54;
  let leafIndex = 0;
  const leaves = [];
  function layout(node) {
    if (isLeaf(node)) {
      const x = leaves.length;
      leaves.push({ node, x });
      leafIndex++;
      return { x, y: -0.5 };
    }
    const order = node[0];
    const left = layout(node[1][0]);
    const right = layout(node[1][1]);
    const height = (n - 2) - order;
    return { x: (left.x + right.x) / 2, y: height, left, right };
  }
  const rootLayout = layout(root);
  const totalLeaves = Math.max(1, leaves.length);
  const maxH = Math.max(1, n - 2);
  const xOf = (i) => padX + (i / Math.max(1, totalLeaves - 1)) * (canvas.width - padX * 2);
  const yOf = (h) => canvas.height - padBottom - ((h + 0.5) / (maxH + 0.5)) * (canvas.height - padTop - padBottom);
  function drawNode(node, lay) {
    if (isLeaf(node)) {
      const px = xOf(lay.x);
      const py = yOf(-0.5);
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(px + 4, py + 12);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#9aa7b4';
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(leafLabel(node), 0, 0);
      ctx.restore();
      return;
    }
    const px = xOf(lay.x);
    const py = yOf(lay.y);
    const lx = xOf(lay.left.x);
    const ly = yOf(lay.left.y);
    const rx = xOf(lay.right.x);
    const ry = yOf(lay.right.y);
    ctx.strokeStyle = '#e6edf3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly); ctx.lineTo(lx, py);
    ctx.moveTo(rx, ry); ctx.lineTo(rx, py);
    ctx.moveTo(lx, py); ctx.lineTo(rx, py);
    ctx.stroke();
    drawNode(node[1][0], lay.left);
    drawNode(node[1][1], lay.right);
  }
  drawNode(root, rootLayout);
}

function merges(node, out = []) {
  if (isLeaf(node)) return out;
  merges(node[1][0], out);
  merges(node[1][1], out);
  out.push({ order: node[0], left: treeText(node[1][0]), right: treeText(node[1][1]) });
  return out;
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
    const res = await runOp(engine, 'bottom_up', { points });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'bottom_up', { points });
    if (my !== token) return;
    drawDendrogram(res, points.length);
    const list = merges(res).sort((a, b) => b.order - a.order);
    headlineEl.textContent = `${points.length} points → 1 cluster (${points.length - 1} merges)`;
    setTable(bodyEl, list.slice(0, 12).map((m) => [String(m.order), m.left, m.right]));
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
