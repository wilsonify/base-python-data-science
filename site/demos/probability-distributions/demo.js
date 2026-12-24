import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { fmt, setTable, setParity, showError, clearCanvas, drawAxes, plotLine, fillPolygon } from '../../assets/demo-ui.js';

const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const els = {
  dist: document.getElementById('dist'),
  mu: document.getElementById('mu'), muOut: document.getElementById('muOut'),
  sigma: document.getElementById('sigma'), sigmaOut: document.getElementById('sigmaOut'),
  a: document.getElementById('a'), b: document.getElementById('b'),
  n: document.getElementById('n'), nOut: document.getElementById('nOut'),
  bp: document.getElementById('bp'), bpOut: document.getElementById('bpOut'),
  x: document.getElementById('x'), xOut: document.getElementById('xOut'),
  ip: document.getElementById('ip'), ipOut: document.getElementById('ipOut'),
  engine: document.getElementById('engine'), reset: document.getElementById('reset'),
  parity: document.getElementById('parity'), status: document.getElementById('status'),
  body: document.getElementById('body'), headline: document.getElementById('headline'),
  formula: document.getElementById('formula'), xGroup: document.getElementById('xGroup'),
};
let token = 0;

function groups(dist) {
  for (const id of ['muGroup', 'sigmaGroup', 'aGroup', 'bGroup', 'nGroup', 'bpGroup', 'xGroup']) {
    document.getElementById(id).style.display = 'none';
  }
  if (dist === 'normal') {
    for (const id of ['muGroup', 'sigmaGroup', 'xGroup']) document.getElementById(id).style.display = '';
  } else if (dist === 'uniform') {
    for (const id of ['aGroup', 'bGroup', 'xGroup']) document.getElementById(id).style.display = '';
  } else {
    for (const id of ['nGroup', 'bpGroup', 'xGroup']) document.getElementById(id).style.display = '';
  }
  const xInput = els.x;
  if (dist === 'uniform') { xInput.min = String(Number(els.a.value) - 0.5); xInput.max = String(Number(els.b.value) + 0.5); xInput.step = '0.05'; }
  else if (dist === 'binom') { xInput.min = '0'; xInput.max = String(Number(els.n.value)); xInput.step = '1'; }
  else { xInput.min = '-4'; xInput.max = '4'; xInput.step = '0.1'; }
  const xv = Number(xInput.value);
  if (xv < Number(xInput.min)) xInput.value = xInput.min;
  if (xv > Number(xInput.max)) xInput.value = xInput.max;
}

function linspace(a, b, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / (n - 1));
  return out;
}

async function render() {
  const my = ++token;
  const dist = els.dist.value;
  groups(dist);
  els.muOut.textContent = Number(els.mu.value).toFixed(1);
  els.sigmaOut.textContent = Number(els.sigma.value).toFixed(1);
  els.nOut.textContent = els.n.value;
  els.bpOut.textContent = Number(els.bp.value).toFixed(2);
  els.xOut.textContent = Number(els.x.value).toFixed(dist === 'binom' ? 0 : 2);
  els.ipOut.textContent = Number(els.ip.value).toFixed(2);
  const engine = els.engine.value;
  setStatus(els.status, 'working…', '');
  setParity(els.parity, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(els.status, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    let payload;
    let makeCurve;
    let x0;
    if (dist === 'normal') {
      const mu = Number(els.mu.value); const sigma = Number(els.sigma.value);
      const span = 4 * sigma;
      const xs = linspace(mu - span, mu + span, 120);
      x0 = Number(els.x.value);
      payload = { op: 'normal_values', data: { xs, mu, sigma } };
      makeCurve = (v) => ({ xs, pdf: v.pdf, cdf: v.cdf });
      els.formula.textContent = `N(μ=${mu.toFixed(1)}, σ=${sigma.toFixed(1)}): pdf and cdf from the selected engine`;
    } else if (dist === 'uniform') {
      const a = Number(els.a.value); const b = Number(els.b.value);
      if (!(b > a)) throw new Error('b must be greater than a');
      const xs = linspace(a - 0.3 * (b - a), b + 0.3 * (b - a), 120);
      x0 = Number(els.x.value);
      payload = { op: 'uniform_values', data: { a, b, xs } };
      makeCurve = (v) => ({ xs, pdf: v.pdf, cdf: v.cdf });
      els.formula.textContent = `Uniform(${a}, ${b}): pdf = 1/(b−a) = ${fmt(1 / (b - a))} inside [a, b)`;
    } else {
      const n = Number(els.n.value); const p = Number(els.bp.value);
      x0 = Math.round(Number(els.x.value));
      payload = { op: 'binom_values', data: { n, p } };
      makeCurve = (v) => ({ xs: v.ks, pdf: v.pdf, cdf: v.cdf });
      els.formula.textContent = `Binomial(n=${n}, p=${p.toFixed(2)}): pdf(k), cdf(k) for k = 0..n`;
    }
    const res = await runOp(engine, payload.op, payload.data);
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', payload.op, payload.data);
    if (my !== token) return;
    const curve = makeCurve(res);
    const refCurve = makeCurve(ref);

    // Draw density and shaded CDF up to x0.
    clearCanvas(ctx, canvas);
    const pad = 40;
    const xMin = curve.xs[0];
    const xMax = curve.xs[curve.xs.length - 1];
    const yMax = Math.max(1e-9, ...curve.pdf);
    const toPx = (x, y) => [
      pad + ((x - xMin) / (xMax - xMin)) * (canvas.width - pad - 14),
      canvas.height - pad - (y / yMax) * (canvas.height - pad - 14),
    ];
    drawAxes(ctx, canvas, { pad, xLabel: dist === 'binom' ? 'k' : 'x', yLabel: 'density' });
    const baseline = canvas.height - pad;
    const topPts = [];
    const botPts = [];
    curve.xs.forEach((xv, i) => {
      if (xv <= x0 + 1e-9) {
        const [px, py] = toPx(xv, curve.pdf[i]);
        topPts.push([px, py]);
        botPts.push([px, baseline]);
      }
    });
    if (topPts.length) fillPolygon(ctx, topPts, botPts, 'rgba(76,201,240,0.22)');
    plotLine(ctx, curve.xs.map((xv, i) => toPx(xv, curve.pdf[i])), '#4cc9f0', 2);
    if (dist !== 'normal' && dist !== 'uniform') {
      ctx.fillStyle = '#4cc9f0';
      curve.xs.forEach((xv, i) => {
        const [px, py] = toPx(xv, curve.pdf[i]);
        ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
      });
    }
    // Mark x0.
    const xPx = toPx(x0, 0)[0];
    ctx.strokeStyle = '#f72585';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(xPx, pad / 2); ctx.lineTo(xPx, baseline); ctx.stroke();

    // Table of six sample points around x0.
    const nCurve = curve.xs.length;
    let idx0 = curve.xs.findIndex((xv) => Math.abs(xv - x0) < 1e-6);
    if (idx0 < 0) idx0 = Math.min(nCurve - 1, Math.max(0, Math.round(((x0 - xMin) / (xMax - xMin)) * (nCurve - 1))));
    const rows = [];
    for (let i = Math.max(0, idx0 - 2); i <= Math.min(nCurve - 1, idx0 + 3); i++) {
      rows.push([fmt(curve.xs[i], dist === 'binom' ? 0 : 3), fmt(curve.pdf[i], 5), fmt(curve.cdf[i], 5)]);
    }
    setTable(els.body, rows);
    let headline;
    if (dist === 'normal') {
      const inv = await runOp(engine, 'inverse_normal', { p: Number(els.ip.value), mu: Number(els.mu.value), sigma: Number(els.sigma.value) });
      headline = `inverse_cdf(${Number(els.ip.value).toFixed(2)}) = ${fmt(inv)}`;
    } else if (dist === 'uniform') {
      headline = `pdf(${fmt(x0, 2)}) = ${fmt(curve.pdf[idx0], 4)} · cdf(${fmt(x0, 2)}) = ${fmt(curve.cdf[idx0], 4)}`;
    } else {
      headline = `pdf(${x0}) = ${fmt(curve.pdf[idx0], 5)} · cdf(${x0}) = ${fmt(curve.cdf[idx0], 5)}`;
    }
    els.headline.textContent = headline;
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(els.parity, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(els.status, `engine = ${els.engine.options[els.engine.selectedIndex].text}`, '');
  } catch (err) {
    showError(els.status, els.parity, err);
  }
}

for (const el of [els.mu, els.sigma, els.n, els.bp, els.x, els.ip, els.a, els.b]) {
  el.addEventListener('input', render);
}
els.dist.addEventListener('change', render);
els.engine.addEventListener('change', render);
els.reset.addEventListener('click', () => {
  els.dist.value = 'normal'; els.mu.value = '0'; els.sigma.value = '1';
  els.a.value = '0'; els.b.value = '1'; els.n.value = '10'; els.bp.value = '0.5';
  els.x.value = '1'; els.ip.value = '0.8';
  void render();
});
void render();
