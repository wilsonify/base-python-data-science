import { runOp, warmEngine, valuesMatch, setStatus } from '../../assets/app.js';
import { fmt, setTable, setParity, showError, clearCanvas, drawBarChart } from '../../assets/demo-ui.js';

const DATASET = [
  [{ level: 'Senior', lang: 'Java', tweets: 'no', phd: 'no' }, true],
  [{ level: 'Senior', lang: 'Java', tweets: 'no', phd: 'yes' }, false],
  [{ level: 'Mid', lang: 'Java', tweets: 'no', phd: 'no' }, true],
  [{ level: 'Junior', lang: 'Python', tweets: 'no', phd: 'no' }, false],
  [{ level: 'Junior', lang: 'R', tweets: 'yes', phd: 'no' }, true],
  [{ level: 'Junior', lang: 'R', tweets: 'yes', phd: 'yes' }, false],
  [{ level: 'Mid', lang: 'R', tweets: 'yes', phd: 'yes' }, true],
  [{ level: 'Senior', lang: 'Python', tweets: 'no', phd: 'no' }, false],
  [{ level: 'Senior', lang: 'R', tweets: 'yes', phd: 'no' }, true],
  [{ level: 'Junior', lang: 'Python', tweets: 'yes', phd: 'no' }, true],
  [{ level: 'Senior', lang: 'Python', tweets: 'yes', phd: 'yes' }, true],
  [{ level: 'Mid', lang: 'Python', tweets: 'no', phd: 'yes' }, true],
  [{ level: 'Mid', lang: 'Java', tweets: 'yes', phd: 'no' }, true],
  [{ level: 'Junior', lang: 'Python', tweets: 'no', phd: 'yes' }, false],
];
const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const attrBoxes = Array.from(document.querySelectorAll('.attr'));
const engineSel = document.getElementById('engine');
const resetBtn = document.getElementById('reset');
const treeEl = document.getElementById('tree');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const bodyEl = document.getElementById('body');
const headlineEl = document.getElementById('headline');
const querySel = {
  level: document.getElementById('q_level'),
  lang: document.getElementById('q_lang'),
  tweets: document.getElementById('q_tweets'),
  phd: document.getElementById('q_phd'),
};
let token = 0;

function treeText(tree, indent = '') {
  if (typeof tree === 'boolean') return indent + '→ ' + (tree ? 'True' : 'False');
  const [attr, subs] = tree;
  const lines = [indent + 'if ' + attr + ':'];
  for (const [key, value] of Object.entries(subs)) {
    lines.push(indent + '  ' + key + ':');
    lines.push(treeText(value, indent + '    '));
  }
  return lines.join('\n');
}

async function render() {
  const my = ++token;
  const attributes = attrBoxes.filter((b) => b.checked).map((b) => b.value);
  const query = {
    level: querySel.level.value,
    lang: querySel.lang.value,
    tweets: querySel.tweets.value,
    phd: querySel.phd.value,
  };
  const engine = engineSel.value;
  if (!attributes.length) {
    setStatus(statusEl, 'Choose at least one split attribute.', '');
    setParity(parityEl, engine, false, 'no attributes');
    return;
  }
  const data = DATASET.map(([features, label]) => [features, label]);
  setStatus(statusEl, 'working…', '');
  setParity(parityEl, engine, false, 'working…');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    const res = await runOp(engine, 'decision_tree', { data, attributes, query });
    if (my !== token) return;
    const ref = engine === 'ts' ? res : await runOp('ts', 'decision_tree', { data, attributes, query });
    if (my !== token) return;

    const items = attributes.map((attr) => ({ label: attr, value: res.entropies[attr], text: fmt(res.entropies[attr], 4) }));
    drawBarChart(ctx, canvas, items, { maxValue: 1.0 });
    treeEl.textContent = treeText(res.tree);
    const correct = res.predictions.filter((p, i) => p === DATASET[i][1]).length;
    headlineEl.textContent = `Query → ${res.query ? 'True' : 'False'}`;
    setTable(bodyEl, [
      ['Data entropy', fmt(res.data_entropy, 5)],
      ...attributes.map((attr) => [`Partition entropy by ${attr}`, fmt(res.entropies[attr], 5)]),
      ['Training accuracy', `${correct}/${DATASET.length}`],
      ['Classifications checked', String(res.predictions.length)],
    ]);
    const ok = valuesMatch(res, ref, 1e-6);
    setParity(parityEl, engine, ok, engine === 'ts' ? 'default engine' : ok ? 'matches TypeScript reference' : 'MISMATCH with TypeScript reference');
    setStatus(statusEl, `engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    showError(statusEl, parityEl, err);
  }
}

attrBoxes.forEach((b) => b.addEventListener('change', render));
Object.values(querySel).forEach((s) => s.addEventListener('change', render));
engineSel.addEventListener('change', render);
resetBtn.addEventListener('click', () => {
  attrBoxes.forEach((b) => { b.checked = true; });
  querySel.level.value = 'Junior'; querySel.lang.value = 'Java'; querySel.tweets.value = 'yes'; querySel.phd.value = 'no';
  void render();
});
void render();
