// Small presentation helpers shared by the demo pages.
// These helpers parse user input and format results. Algorithm results always
// come from the library engines through app.js.

export function numberList(text) {
  return String(text)
    .split(/[\s,;]+/)
    .map((s) => Number(s))
    .filter((v) => Number.isFinite(v));
}

export function numberRows(text, minDims) {
  const rows = [];
  for (const line of String(text).split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const nums = numberList(trimmed);
    if (nums.length >= minDims) rows.push(nums);
  }
  return rows;
}

export function fmt(v, digits = 4) {
  if (typeof v !== 'number' || Number.isNaN(v)) return String(v);
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(digits);
}

export function fmtList(arr, digits = 4) {
  if (!Array.isArray(arr)) return String(arr);
  return arr.map((v) => (Array.isArray(v) ? `(${fmtList(v, digits)})` : typeof v === 'number' ? fmt(v, digits) : String(v))).join(', ');
}

export function setTable(tbody, rows) {
  tbody.textContent = '';
  for (const row of rows) {
    const tr = document.createElement('tr');
    for (const cell of row) {
      const td = document.createElement('td');
      td.textContent = cell == null ? '' : String(cell);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

export function setParity(el, engine, ok, detail) {
  if (engine === 'ts') {
    el.textContent = detail || 'default engine';
    el.className = 'badge idle';
  } else if (ok) {
    el.textContent = detail || 'matches reference (TypeScript)';
    el.className = 'badge ok';
  } else if (detail && detail.startsWith('MISMATCH')) {
    el.textContent = detail;
    el.className = 'badge bad';
  } else {
    // Pending or input messages (for example working…, no data) stay neutral.
    el.textContent = detail || 'waiting for result';
    el.className = 'badge idle';
  }
}

export function showError(statusEl, parityEl, err) {
  statusEl.textContent = 'Engine error: ' + (err && err.message ? err.message : String(err));
  parityEl.textContent = 'error';
  parityEl.className = 'badge bad';
}

export function debounce(fn, ms = 120) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function clearCanvas(ctx, canvas) {
  ctx.fillStyle = '#0b0f14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export function drawAxes(ctx, canvas, opts = {}) {
  const { pad = 34, xLabel = '', yLabel = '' } = opts;
  ctx.strokeStyle = '#2a3441';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad / 2);
  ctx.lineTo(pad, canvas.height - pad);
  ctx.lineTo(canvas.width - 10, canvas.height - pad);
  ctx.stroke();
  ctx.fillStyle = '#9aa7b4';
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  if (xLabel) ctx.fillText(xLabel, canvas.width - 64, canvas.height - 10);
  if (yLabel) ctx.fillText(yLabel, 4, pad / 2 + 8);
}

export function plotLine(ctx, pts, color = '#4cc9f0', width = 2) {
  if (!pts.length) return;
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function fillPolygon(ctx, topPts, bottomPts, color) {
  if (!topPts.length) return;
  ctx.beginPath();
  topPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  for (let i = bottomPts.length - 1; i >= 0; i--) ctx.lineTo(bottomPts[i][0], bottomPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawBarChart(ctx, canvas, items, opts = {}) {
  const { color = '#4cc9f0', labelWidth = 110, pad = 14, maxValue } = opts;
  clearCanvas(ctx, canvas);
  if (!items.length) return;
  const max = maxValue || Math.max(...items.map((d) => d.value), 1e-9);
  const rowH = Math.min(28, (canvas.height - pad * 2) / items.length);
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  items.forEach((item, i) => {
    const y = pad + i * rowH;
    const w = ((canvas.width - labelWidth - pad) * Math.max(0, item.value)) / max;
    ctx.fillStyle = '#9aa7b4';
    ctx.fillText(String(item.label).slice(0, 16), 4, y + rowH * 0.65);
    ctx.fillStyle = color;
    ctx.fillRect(labelWidth, y + rowH * 0.12, Math.max(1, w), rowH * 0.62);
    ctx.fillStyle = '#e6edf3';
    ctx.fillText(typeof item.text === 'string' ? item.text : item.value.toFixed(3), labelWidth + Math.max(1, w) + 6, y + rowH * 0.65);
  });
}
