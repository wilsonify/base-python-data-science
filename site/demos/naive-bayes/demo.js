import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { fmt, setTable, setParity, showError, debounce, clearCanvas } from '../../assets/demo-ui.js';

const DEFAULT_TRAINING = `spam: buy cheap pills now
spam: cheap offer buy now
spam: limited offer free money
spam: win cash prize now
ham: hello friend meeting today
ham: project deadline tomorrow
ham: lunch plans with the team
ham: please review the report`;
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const trainingInput = document.getElementById('training');
const messageInput = document.getElementById('message');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let token = 0;

function parseTraining(text) {
  const out = [];
  for (const line of String(text).split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const label = line.slice(0, idx).trim().toLowerCase();
    const message = line.slice(idx + 1).trim();
    if (!message) continue;
    if (label === 'spam') out.push([message, true]);
    else if (label === 'ham' || label === 'not spam') out.push([message, false]);
  }
  return out;
}

function drawGauge(p) {
  clearCanvas(ctx, canvas);
  const pad = 40;
  const y = 110;
  const w = canvas.width - pad * 2;
  ctx.fillStyle = '#1c232d';
  ctx.fillRect(pad, y - 18, w, 36);
  ctx.fillStyle = p >= 0.5 ? '#f4a261' : '#4cc9f0';
  ctx.fillRect(pad, y - 18, w * Math.max(0, Math.min(1, p)), 36);
  // Threshold at 0.5.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pad + w * 0.5, y - 30); ctx.lineTo(pad + w * 0.5, y + 30); ctx.stroke();
  ctx.fillStyle = '#9aa7b4';
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('0', pad, y + 44);
  ctx.fillText('0.5', pad + w * 0.5 - 8, y + 44);
  ctx.fillText('1', pad + w - 4, y + 44);
  ctx.fillStyle = '#e6edf3';
  ctx.font = '16px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`P(spam | message) = ${p.toFixed(4)}`, pad, 44);
  ctx.fillStyle = p >= 0.5 ? '#f4a261' : '#2ecc71';
  ctx.fillText(p >= 0.5 ? 'SPAM' : 'HAM', pad, y - 48);
}

async function render() {
  const my = ++token;
  const training = parseTraining(trainingInput.value);
  const message = messageInput.value;
  const engine = engineSel.value;
  if (training.length < 2 || !training.some((t) => t[1]) || !training.some((t) => !t[1])) {
    setStatus(statusEl, 'Enter at least one spam line and one ham line.', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'naive_bayes', { training, message });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'naive_bayes', { training, message });
    if (my !== token) return;
    drawGauge(res.probability);
    headlineEl.textContent = `${res.probability >= 0.5 ? 'SPAM' : 'HAM'} · P(spam) = ${fmt(res.probability, 5)}`;
    headlineEl.style.color = res.probability >= 0.5 ? '#f4a261' : '#2ecc71';
    setTable(bodyEl, res.word_probs.map(([word, ps, ph]) => [word, fmt(ps, 5), fmt(ph, 5)]));
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${training.length} training messages, ${res.word_probs.length} distinct words, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

trainingInput.addEventListener('input', debounce(render, 200));
messageInput.addEventListener('input', debounce(render, 180));
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { trainingInput.value = DEFAULT_TRAINING; messageInput.value = 'buy cheap pills today'; void render(); });
void render();
