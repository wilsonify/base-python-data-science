import { trainXor, xorPredict, warmEngine, setStatus, XOR_DATA } from '../../assets/app.js';

const lossCanvas = document.getElementById('lossPlot');
const boundaryCanvas = document.getElementById('boundaryPlot');
const lctx = lossCanvas.getContext('2d');
const bctx = boundaryCanvas.getContext('2d');
const engineSel = document.getElementById('engine');
const epochsSel = document.getElementById('epochs');
const lrInput = document.getElementById('lr');
const lrOut = document.getElementById('lrOut');
const trainBtn = document.getElementById('train');
const resetBtn = document.getElementById('reset');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const xorBody = document.getElementById('xorBody');
const epochsNote = document.getElementById('epochsNote');

let model = null;
let busy = false;

function clearLoss() {
  lctx.fillStyle = '#0b0f14';
  lctx.fillRect(0, 0, lossCanvas.width, lossCanvas.height);
}
function clearBoundary() {
  bctx.fillStyle = '#0b0f14';
  bctx.fillRect(0, 0, boundaryCanvas.width, boundaryCanvas.height);
}

function drawLoss(losses) {
  clearLoss();
  const w = lossCanvas.width;
  const h = lossCanvas.height;
  const pad = 28;
  const maxVal = Math.max(...losses, 0.01);
  const minVal = Math.max(1e-6, Math.min(...losses, maxVal / 1000));
  const lmax = Math.log10(maxVal);
  const lmin = Math.log10(minVal);
  lctx.strokeStyle = '#2a3441';
  lctx.lineWidth = 1;
  lctx.strokeRect(pad, pad / 2, w - pad - 10, h - pad - 10);
  lctx.beginPath();
  losses.forEach((v, i) => {
    const x = pad + (i / Math.max(1, losses.length - 1)) * (w - pad - 10);
    const t = (Math.log10(Math.max(v, 1e-9)) - lmin) / Math.max(1e-9, lmax - lmin);
    const y = pad / 2 + (1 - t) * (h - pad - 10);
    if (i === 0) lctx.moveTo(x, y);
    else lctx.lineTo(x, y);
  });
  lctx.strokeStyle = '#4cc9f0';
  lctx.lineWidth = 2;
  lctx.stroke();
  lctx.fillStyle = '#9aa7b4';
  lctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  lctx.fillText('loss', 4, pad / 2 + 8);
  lctx.fillText(maxVal.toExponential(1), pad, pad / 2 + 10);
  lctx.fillText('epoch →', w - 70, h - 6);
}

async function drawBoundary(engine) {
  clearBoundary();
  const cols = 24;
  const rows = 20;
  const cw = boundaryCanvas.width / cols;
  const ch = boundaryCanvas.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) / cols;
      const y = 1 - (r + 0.5) / rows;
      let out = 0.5;
      try {
        out = await xorPredict(engine, model, [x, y]);
      } catch (err) {
        out = 0.5;
      }
      bctx.fillStyle = out < 0.5 ? 'rgba(76,201,240,0.30)' : 'rgba(244,162,97,0.30)';
      bctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
    }
  }
  // Mark the four XOR inputs.
  const inputs = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
  for (const [x, y, target] of inputs) {
    const px = x * boundaryCanvas.width;
    const py = (1 - y) * boundaryCanvas.height;
    bctx.beginPath();
    bctx.arc(px, py, 7, 0, Math.PI * 2);
    bctx.fillStyle = target === 1 ? '#f4a261' : '#4cc9f0';
    bctx.fill();
    bctx.strokeStyle = '#0b0f14';
    bctx.lineWidth = 2;
    bctx.stroke();
  }
}

async function train() {
  if (busy) return;
  busy = true;
  const engine = engineSel.value;
  const epochs = Number(epochsSel.value);
  const lr = Number(lrInput.value);
  setStatus(parityEl, 'training…', 'idle');
  setStatus(statusEl, '', '');
  xorBody.innerHTML = '';
  toggleButtons(true);
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    model = await trainXor(engine, epochs, lr, 42);
    drawLoss(model.losses);
    await drawBoundary(engine);

    let correct = 0;
    XOR_DATA.forEach((row, i) => {
      const out = model.preds[i];
      const predicted = out >= 0.5 ? 1 : 0;
      const ok = predicted === row.target[0];
      if (ok) correct++;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${row.inputs.join(', ')}</td><td>${row.target[0]}</td><td>${out.toFixed(4)}</td><td>${ok ? 'yes' : 'no'}</td>`;
      xorBody.appendChild(tr);
    });

    if (engine === 'python') {
      // Compare classification with the default TypeScript engine.
      const ref = await trainXor('ts', epochs, lr, 42);
      const refCorrect = XOR_DATA.reduce((n, row, i) => n + ((ref.preds[i] >= 0.5 ? 1 : 0) === row.target[0] ? 1 : 0), 0);
      if (correct === 4 && refCorrect === 4) {
        setStatus(parityEl, `matches reference (4/4 correct, both engines)`, 'ok');
      } else if (correct === refCorrect) {
        setStatus(parityEl, `same score as reference (${correct}/4 correct)`, 'idle');
      } else {
        setStatus(parityEl, `DIFFERENT: engine ${correct}/4, reference ${refCorrect}/4`, 'bad');
      }
    } else if (correct === 4) {
      setStatus(parityEl, 'default engine: 4/4 correct', 'ok');
    } else {
      setStatus(parityEl, `${correct}/4 correct (try more epochs)`, 'idle');
    }
    setStatus(statusEl, `Engine: ${engineSel.options[engineSel.selectedIndex].text}, epochs: ${epochs}`, '');
    epochsNote.textContent = engine === 'python'
      ? 'The Python reference backpropagation uses a fixed step size. The learning-rate slider applies to TypeScript only.'
      : 'Learning rate applies to each weight update in the TypeScript trainer.';
  } catch (err) {
    setStatus(statusEl, 'Engine error: ' + (err.message || String(err)), '');
  } finally {
    busy = false;
    toggleButtons(false);
  }
}

function toggleButtons(disabled) {
  trainBtn.disabled = disabled;
}

lrInput.addEventListener('input', () => { lrOut.textContent = Number(lrInput.value).toFixed(2); });
trainBtn.addEventListener('click', train);
resetBtn.addEventListener('click', () => {
  model = null;
  xorBody.innerHTML = '';
  epochsNote.textContent = '';
  setStatus(parityEl, 'not trained', 'idle');
  setStatus(statusEl, '', '');
  clearLoss();
  clearBoundary();
});
engineSel.addEventListener('change', () => {
  setStatus(statusEl, 'Selected ' + engineSel.options[engineSel.selectedIndex].text, '');
  setStatus(parityEl, 'not trained', 'idle');
});

clearLoss();
clearBoundary();
