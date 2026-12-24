import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { setTable, setParity, showError, debounce, clearCanvas, drawBarChart } from '../../assets/demo-ui.js';

const DEFAULT = `the quick brown fox jumps over the lazy dog
the dog barks and the fox runs
quick quick brown fox`;
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const dataInput = document.getElementById('data');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
let token = 0;

function sortPairs(pairs) {
  return pairs.slice().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : b[1] - a[1]));
}

async function render() {
  const my = ++token;
  const documents = dataInput.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const engine = engineSel.value;
  if (!documents.length) {
    setStatus(statusEl, 'Enter at least one document line.', '');
    setParity(parityEl, engine, false, 'no data');
    return;
  }
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'wordcount', { documents });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'wordcount', { documents });
    if (my !== token) return;
    const sorted = sortPairs(res.pairs);
    const top = sorted.slice().sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 10);
    drawBarChart(ctx, canvas, top.map(([word, count]) => ({ label: word, value: count, text: String(count) })), { labelWidth: 120 });
    const totalWords = sorted.reduce((s, [, c]) => s + c, 0);
    headlineEl.textContent = `${sorted.length} unique words, ${totalWords} tokens`;
    setTable(bodyEl, top.map(([word, count]) => [word, String(count)]));
    const a = { pairs: sortPairs(res.pairs) };
    const b = { pairs: sortPairs(ref.pairs) };
    const ok = valuesMatch(a, b, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${documents.length} documents, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

dataInput.addEventListener('input', debounce(render, 180));
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { dataInput.value = DEFAULT; void render(); });
void render();
