import { gdStep, loss, warmEngine, setStatus } from '../../assets/app.js';

const TARGET = [3, 2];
const WORLD_MIN = -1;
const WORLD_MAX = 9;

const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');
const lrInput = document.getElementById('lr');
const lrOut = document.getElementById('lrOut');
const stepsInput = document.getElementById('steps');
const stepsOut = document.getElementById('stepsOut');
const engineSel = document.getElementById('engine');
const runBtn = document.getElementById('run');
const resetBtn = document.getElementById('reset');
const thetaEl = document.getElementById('theta');
const lossEl = document.getElementById('loss');
const parityEl = document.getElementById('parity');
const statusEl = document.getElementById('status');
const stepsBody = document.getElementById('stepsBody');

let startTheta = [8, 7];
let trajectory = [startTheta];
let busy = false;

function toPx(x, y) {
  const tx = (x - WORLD_MIN) / (WORLD_MAX - WORLD_MIN);
  const ty = (y - WORLD_MIN) / (WORLD_MAX - WORLD_MIN);
  return [tx * canvas.width, canvas.height - ty * canvas.height];
}
function fromPx(px, py) {
  return [
    WORLD_MIN + (px / canvas.width) * (WORLD_MAX - WORLD_MIN),
    WORLD_MIN + ((canvas.height - py) / canvas.height) * (WORLD_MAX - WORLD_MIN),
  ];
}
function fmt(v) {
  return Number(v).toFixed(4);
}

function drawSurface() {
  const img = ctx.createImageData(canvas.width, canvas.height);
  const maxLoss = 100;
  for (let py = 0; py < canvas.height; py++) {
    for (let px = 0; px < canvas.width; px++) {
      const [x, y] = fromPx(px, py);
      const l = (x - TARGET[0]) ** 2 + (y - TARGET[1]) ** 2;
      const t = Math.min(1, Math.sqrt(l / maxLoss));
      const i = (py * canvas.width + px) * 4;
      img.data[i] = 10 + t * 30;
      img.data[i + 1] = 40 + (1 - t) * 60;
      img.data[i + 2] = 60 + (1 - t) * 110;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawTrajectory() {
  drawSurface();
  const [tx, ty] = toPx(TARGET[0], TARGET[1]);
  ctx.beginPath();
  ctx.arc(tx, ty, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#2ecc71';
  ctx.fill();

  ctx.beginPath();
  trajectory.forEach(([x, y], i) => {
    const [px, py] = toPx(x, y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  trajectory.forEach(([x, y], i) => {
    const [px, py] = toPx(x, y);
    ctx.beginPath();
    ctx.arc(px, py, i === 0 ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i === trajectory.length - 1 ? '#f72585' : '#ffffff';
    ctx.fill();
  });
}

function showValues(theta, lossValue) {
  thetaEl.textContent = `(${fmt(theta[0])}, ${fmt(theta[1])})`;
  lossEl.textContent = fmt(lossValue);
}

async function run() {
  if (busy) return;
  busy = true;
  const engine = engineSel.value;
  const lr = Number(lrInput.value);
  const steps = Number(stepsInput.value);
  let theta = [...startTheta];
  trajectory = [theta];
  stepsBody.innerHTML = '';
  setStatus(parityEl, 'working…', 'idle');
  try {
    await warmEngine(engine);
    if (engine === 'python') setStatus(statusEl, 'Loading local Pyodide runtime (about 13 MB, same site)…', '');
    let currentLoss = await loss(engine, theta, TARGET);
    showValues(theta, currentLoss);
    drawTrajectory();
    for (let s = 1; s <= steps; s++) {
      theta = await gdStep(engine, theta, TARGET, lr);
      currentLoss = await loss(engine, theta, TARGET);
      trajectory.push(theta);
      drawTrajectory();
      showValues(theta, currentLoss);
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s}</td><td>${fmt(theta[0])}</td><td>${fmt(theta[1])}</td><td>${fmt(currentLoss)}</td>`;
      stepsBody.appendChild(tr);
      stepsBody.scrollTop = stepsBody.scrollHeight;
    }

    // Parity: run the same loop on the reference TypeScript engine and compare.
    let refTheta = [...startTheta];
    for (let s = 0; s < steps; s++) refTheta = await gdStep('ts', refTheta, TARGET, lr);
    const diff = Math.max(Math.abs(theta[0] - refTheta[0]), Math.abs(theta[1] - refTheta[1]));
    if (engine === 'ts') {
      setStatus(parityEl, 'default engine', 'idle');
    } else if (diff < 1e-6) {
      setStatus(parityEl, 'matches reference', 'ok');
    } else {
      setStatus(parityEl, `MISMATCH: difference ${diff.toExponential(2)}`, 'bad');
    }
    setStatus(statusEl, `${steps} steps, learning rate ${lr}, engine = ${engineSel.options[engineSel.selectedIndex].text}`, '');
  } catch (err) {
    setStatus(statusEl, 'Engine error: ' + (err.message || String(err)), '');
  } finally {
    busy = false;
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  startTheta = fromPx(px, py);
  trajectory = [startTheta];
  drawTrajectory();
  void run();
});
canvas.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    void run();
  }
});
lrInput.addEventListener('input', () => { lrOut.textContent = Number(lrInput.value).toFixed(2); });
stepsInput.addEventListener('input', () => { stepsOut.textContent = stepsInput.value; });
runBtn.addEventListener('click', run);
resetBtn.addEventListener('click', () => {
  startTheta = [8, 7];
  trajectory = [startTheta];
  stepsBody.innerHTML = '';
  thetaEl.textContent = '—';
  lossEl.textContent = '—';
  setStatus(parityEl, 'not checked', 'idle');
  setStatus(statusEl, '', '');
  drawTrajectory();
});
engineSel.addEventListener('change', () => {
  setStatus(statusEl, 'Selected ' + engineSel.options[engineSel.selectedIndex].text, '');
  setStatus(parityEl, 'not checked', 'idle');
});

drawTrajectory();
