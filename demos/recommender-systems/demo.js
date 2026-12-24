import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { fmt, setTable, setParity, showError, clearCanvas, drawBarChart } from '../../assets/demo-ui.js';

const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const userSel = document.getElementById('user');
const methodSel = document.getElementById('method');
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const interestsEl = document.getElementById('interests');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const similarBodyEl = document.getElementById('similarBody');
const similarWrap = document.getElementById('similarWrap');
const headlineEl = document.getElementById('headline');
let token = 0;

for (let i = 0; i < 15; i++) {
  const opt = document.createElement('option');
  opt.value = String(i);
  opt.textContent = `User ${i}`;
  userSel.appendChild(opt);
}

async function render() {
  const my = ++token;
  const user_id = Number(userSel.value);
  const method = methodSel.value;
  const engine = engineSel.value;
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'recommender', { user_id, method });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'recommender', { user_id, method });
    if (my !== token) return;

    interestsEl.textContent = '';
    for (const item of res.interests) {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = item;
      interestsEl.appendChild(chip);
    }
    const top = res.suggestions.slice(0, 8);
    drawBarChart(ctx, canvas, top.map(([name, score]) => ({ label: name, value: score, text: fmt(score, 3) })), { labelWidth: 140 });
    if (res.suggestions.length) {
      headlineEl.textContent = `Top: ${res.suggestions[0][0]} (${fmt(res.suggestions[0][1], 4)})`;
    } else {
      clearCanvas(ctx, canvas);
      headlineEl.textContent = 'No new suggestions';
    }
    setTable(bodyEl, res.suggestions.slice(0, 12).map(([name, score]) => [name, fmt(score, 5)]));
    if (method === 'user') {
      similarWrap.style.display = '';
      setTable(similarBodyEl, res.similar.slice(0, 6).map(([id, sim]) => [`User ${id}`, fmt(sim, 5)]));
    } else {
      similarWrap.style.display = 'none';
    }
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `${method}-based, ${res.suggestions.length} suggestions, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

userSel.addEventListener('change', render);
methodSel.addEventListener('change', render);
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => { userSel.value = '0'; methodSel.value = 'user'; void render(); });
void render();
