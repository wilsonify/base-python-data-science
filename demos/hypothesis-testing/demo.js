import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { fmt, setTable, setParity, showError, debounce, clearCanvas, drawAxes, plotLine, fillPolygon } from '../../assets/demo-ui.js';

const ids = ['n', 'heads', 'p0', 'conf', 'aN', 'aC', 'bN', 'bC'];
const inputs = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const decisionEl = document.getElementById('decision');
let token = 0;

function linspace(a, b, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / (n - 1));
  return out;
}

function draw(xs, curve, mu, sigma, bounds, observed) {
  clearCanvas(ctx, canvas);
  const pad = 40;
  const xMin = xs[0];
  const xMax = xs[xs.length - 1];
  const yMax = Math.max(1e-9, ...curve);
  const toPx = (x, y) => [
    pad + ((x - xMin) / (xMax - xMin)) * (canvas.width - pad - 14),
    canvas.height - pad - (y / yMax) * (canvas.height - pad - 14),
  ];
  drawAxes(ctx, canvas, { pad, xLabel: 'heads', yLabel: 'density' });
  const baseline = canvas.height - pad;
  const region = (lo, hi, color) => {
    const top = []; const bot = [];
    xs.forEach((xv, i) => {
      if (xv >= lo && xv <= hi) { const [px, py] = toPx(xv, curve[i]); top.push([px, py]); bot.push([px, baseline]); }
    });
    if (top.length) fillPolygon(ctx, top, bot, color);
  };
  region(xMin, bounds[0], 'rgba(247,37,133,0.28)');
  region(bounds[1], xMax, 'rgba(247,37,133,0.28)');
  region(bounds[0], bounds[1], 'rgba(76,201,240,0.10)');
  plotLine(ctx, xs.map((xv, i) => toPx(xv, curve[i])), '#4cc9f0', 2);
  const obsPx = toPx(Math.min(xMax, Math.max(xMin, observed)), 0)[0];
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(obsPx, pad / 2); ctx.lineTo(obsPx, baseline); ctx.stroke();
  ctx.fillStyle = '#9aa7b4';
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`bounds ${fmt(bounds[0], 1)} … ${fmt(bounds[1], 1)}`, pad, 20);
  ctx.fillText(`observed ${fmt(observed, 1)}`, Math.min(obsPx + 5, canvas.width - 100), baseline - 8);
}

async function render() {
  const my = ++token;
  const n = Number(inputs.n.value);
  const heads = Number(inputs.heads.value);
  const p0 = Number(inputs.p0.value);
  const conf = Number(inputs.conf.value);
  const engine = engineSel.value;
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const approx = await runOp(engine, 'normal_approx', { n, p: p0 });
    const bounds = await runOp(engine, 'normal_bounds', { probability: conf, mu: approx.mu, sigma: approx.sigma });
    const pv = await runOp(engine, 'pvalue', { x: heads, mu: approx.mu, sigma: approx.sigma });
    const span = 4 * approx.sigma;
    const xs = linspace(approx.mu - span, approx.mu + span, 120);
    const curve = await runOp(engine, 'normal_values', { xs, mu: approx.mu, sigma: approx.sigma });
    const z = await runOp(engine, 'ab', {
      a_matrix: Number(inputs.aN.value), a_weight: Number(inputs.aC.value),
      b_matrix: Number(inputs.bN.value), b_weight: Number(inputs.bC.value),
    });
    const abP = await runOp(engine, 'pvalue', { x: z, mu: 0, sigma: 1 });
    if (my !== token) return;

    let ref = null;
    if (engine !== 'ts') {
      const rApprox = await runOp('ts', 'normal_approx', { n, p: p0 });
      const rBounds = await runOp('ts', 'normal_bounds', { probability: conf, mu: rApprox.mu, sigma: rApprox.sigma });
      const rPv = await runOp('ts', 'pvalue', { x: heads, mu: rApprox.mu, sigma: rApprox.sigma });
      const rCurve = await runOp('ts', 'normal_values', { xs, mu: rApprox.mu, sigma: rApprox.sigma });
      const rZ = await runOp('ts', 'ab', {
        a_matrix: Number(inputs.aN.value), a_weight: Number(inputs.aC.value),
        b_matrix: Number(inputs.bN.value), b_weight: Number(inputs.bC.value),
      });
      const rAbP = await runOp('ts', 'pvalue', { x: rZ, mu: 0, sigma: 1 });
      ref = { approx: rApprox, bounds: rBounds, pv: rPv, curve: rCurve, z: rZ, abP: rAbP };
    }
    if (my !== token) return;
    draw(xs, curve.pdf, approx.mu, approx.sigma, bounds, heads);
    const alpha = 1 - conf;
    const reject = pv.two_sided < alpha;
    decisionEl.textContent = reject ? `Reject the null hypothesis (p = ${fmt(pv.two_sided, 5)})` : `Fail to reject the null hypothesis (p = ${fmt(pv.two_sided, 5)})`;
    decisionEl.style.color = reject ? '#f72585' : '#2ecc71';
    setTable(bodyEl, [
      ['μ (null)', fmt(approx.mu)],
      ['σ (null)', fmt(approx.sigma)],
      [`${Math.round(conf * 100)}% interval`, `${fmt(bounds[0], 2)} … ${fmt(bounds[1], 2)}`],
      ['Observed heads', fmt(heads, 0)],
      ['Two-sided p-value', fmt(pv.two_sided, 5)],
      ['Upper p-value', fmt(pv.upper, 5)],
      ['A/B test z', fmt(z)],
      ['A/B two-sided p-value', fmt(abP.two_sided, 5)],
      ['Significance level α', fmt(alpha, 2)],
    ]);
    if (engine === 'ts') {
      setParity(parityEl, engine, true, 'default engine');
    } else {
      const ok = valuesMatch({ a: approx, b: bounds, c: pv, d: curve, e: z, f: abP }, { a: ref.approx, b: ref.bounds, c: ref.pv, d: ref.curve, e: ref.z, f: ref.abP }, 1e-5);
      setParity(parityEl, engine, ok, ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    }
    setStatus(statusEl, `engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

for (const id of ids) inputs[id].addEventListener(id === 'conf' ? 'change' : 'input', debounce(render, 140));
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => {
  inputs.n.value = '1000'; inputs.heads.value = '530'; inputs.p0.value = '0.5'; inputs.conf.value = '0.95';
  inputs.aN.value = '1000'; inputs.aC.value = '200'; inputs.bN.value = '1000'; inputs.bC.value = '180';
  void render();
});
void render();
