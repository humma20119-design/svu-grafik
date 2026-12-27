// SVU Grafik · XAUUSD (Telegram Mini App). Alohida sahifa: narx Binance ochiq ma'lumotlaridan.
'use strict';
const TG = window.Telegram && window.Telegram.WebApp;
try { TG.ready(); TG.expand(); TG.setHeaderColor('#0d1117'); TG.setBackgroundColor('#0d1117'); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); } catch (_) { }
const LW = window.LightweightCharts;
const $ = id => document.getElementById(id);
const DG = 3;
const TFS = [['1', '1m', 60], ['5', '5m', 300], ['15', '15m', 900], ['30', '30m', 1800], ['60', '1H', 3600], ['240', '4H', 14400], ['1D', '1D', 86400], ['1W', '1W', 604800]];
const store = { get(k, d) { try { const v = localStorage.getItem('svu_' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem('svu_' + k, JSON.stringify(v)); } catch (_) { } } };
let tf = store.get('tf', '240'); if (!TFS.some(x => x[0] === tf)) tf = '240';
const tfSec = () => TFS.find(x => x[0] === tf)[2];
let bars = [], showSt = store.get('showSt', true), bid = 0, ask = 0;
const fmt = (p, d = DG) => (p == null || isNaN(p)) ? '—' : (+p).toFixed(d);
function toast(t, ms) { const e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => e.style.display = 'none', ms || 3000); }
function haptic(k) { try { TG.HapticFeedback.notificationOccurred(k); } catch (_) { } }

// ---------------- grafik
const pad = n => String(n).padStart(2, '0');
const OY = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const chart = LW.createChart($('chart'), {
  autoSize: true,
  layout: { background: { color: '#0d1117' }, textColor: '#8b949e', fontSize: 11, panes: { separatorColor: '#30363d', separatorHoverColor: '#58a6ff33', enableResize: true } },
  grid: { vertLines: { color: '#161b22' }, horzLines: { color: '#161b22' } },
  rightPriceScale: { borderColor: '#30363d' },
  timeScale: { borderColor: '#30363d', timeVisible: true, secondsVisible: false, rightOffset: 6, barSpacing: 7,
    tickMarkFormatter: (t, type) => { const d = new Date(t * 1000); return type === 0 ? '' + d.getFullYear() : type === 1 ? OY[d.getMonth()] : type === 2 ? '' + d.getDate() : pad(d.getHours()) + ':' + pad(d.getMinutes()); } },
  crosshair: { mode: LW.CrosshairMode.Normal },
  localization: { priceFormatter: p => Math.abs(p) >= 500 ? fmt(p) : (+p).toFixed(2), timeFormatter: t => { const d = new Date(t * 1000); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); } },
});
const cs = chart.addSeries(LW.CandlestickSeries, { upColor: '#26a69a', downColor: '#ef5350', borderVisible: false, wickUpColor: '#26a69a', wickDownColor: '#ef5350', priceFormat: { type: 'price', precision: DG, minMove: 0.001 } });
const markers = LW.createSeriesMarkers(cs, []);

// ---------------- indikatorlar
const IND_DEF = {
  ema1: { name: 'EMA', on: true, n: 50, c: '#f0b429', pane: 0 },
  ema2: { name: 'EMA', on: false, n: 20, c: '#58a6ff', pane: 0 },
  sma: { name: 'SMA', on: false, n: 200, c: '#bc8cff', pane: 0 },
  don: { name: 'Donchian kanali', on: true, n: 60, c: '#3fb950', pane: 0 },
  bb: { name: 'Bollinger', on: false, n: 20, k: 2, c: '#a371f7', pane: 0 },
  rsi: { name: 'RSI', on: false, n: 14, c: '#d2a8ff', pane: 1 },
  macd: { name: 'MACD', on: false, f: 12, s: 26, g: 9, c: '#58a6ff', pane: 1 },
  atr: { name: 'ATR', on: false, n: 14, c: '#ffa657', pane: 1 },
};
let IND = Object.assign({}, JSON.parse(JSON.stringify(IND_DEF)), store.get('ind', {}));
for (const k in IND_DEF) IND[k] = Object.assign({}, IND_DEF[k], IND[k] || {});
let indSeries = [];
const ema = (a, n) => { const o = new Array(a.length).fill(null); const k = 2 / (n + 1); let e = null, s = 0; for (let i = 0; i < a.length; i++) { if (i < n - 1) { s += a[i]; continue; } if (e == null) { s += a[i]; e = s / n; } else e = a[i] * k + e * (1 - k); o[i] = e; } return o; };
const sma = (a, n) => { const o = new Array(a.length).fill(null); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
function atrA(n) { const o = new Array(bars.length).fill(null); let a = null, s = 0; for (let i = 0; i < bars.length; i++) { const b = bars[i], pc = i ? bars[i - 1].close : b.close; const tr = Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc)); if (i < n) { s += tr; if (i === n - 1) { a = s / n; o[i] = a; } } else { a = (a * (n - 1) + tr) / n; o[i] = a; } } return o; }
function rsiA(c, n) { const o = new Array(c.length).fill(null); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0); if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } return o; }
const line = (a) => a.map((v, i) => v == null ? { time: bars[i].time } : { time: bars[i].time, value: v });
function buildInd() {
  for (const s of indSeries) try { chart.removeSeries(s.s); } catch (_) { }
  indSeries = [];
  let pane = 0; const L = (key, opts, p) => { const s = chart.addSeries(LW.LineSeries, Object.assign({ lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceFormat: { type: 'price', precision: 2, minMove: 0.01 } }, opts), p); indSeries.push({ key, s }); return s; };
  if (IND.ema1.on) L('ema1', { color: IND.ema1.c, title: 'EMA' + IND.ema1.n }, 0);
  if (IND.ema2.on) L('ema2', { color: IND.ema2.c, title: 'EMA' + IND.ema2.n }, 0);
  if (IND.sma.on) L('sma', { color: IND.sma.c, title: 'SMA' + IND.sma.n }, 0);
  if (IND.don.on) { L('donU', { color: IND.don.c, lineStyle: 2 }, 0); L('donL', { color: IND.don.c, lineStyle: 2 }, 0); }
  if (IND.bb.on) { L('bbU', { color: IND.bb.c }, 0); L('bbM', { color: IND.bb.c, lineStyle: 2 }, 0); L('bbL', { color: IND.bb.c }, 0); }
  if (IND.rsi.on) { pane++; const s = L('rsi', { color: IND.rsi.c, title: 'RSI' + IND.rsi.n, lastValueVisible: true }, pane); s.createPriceLine({ price: 70, color: '#ef535066', lineStyle: 2, lineWidth: 1, axisLabelVisible: false }); s.createPriceLine({ price: 30, color: '#26a69a66', lineStyle: 2, lineWidth: 1, axisLabelVisible: false }); }
  if (IND.macd.on) { pane++; const h = chart.addSeries(LW.HistogramSeries, { priceLineVisible: false, lastValueVisible: false, priceFormat: { type: 'price', precision: 2, minMove: 0.01 } }, pane); indSeries.push({ key: 'macdH', s: h }); L('macd', { color: IND.macd.c, title: 'MACD' }, pane); L('macdS', { color: '#ff7b72' }, pane); }
  if (IND.atr.on) { pane++; L('atr', { color: IND.atr.c, title: 'ATR' + IND.atr.n, lastValueVisible: true }, pane); }
  try { const ps = chart.panes(); for (let i = 1; i < ps.length; i++) ps[i].setHeight(110); } catch (_) { }
  calcInd();
}
function calcInd() {
  if (!bars.length) return;
  const c = bars.map(b => b.close), h = bars.map(b => b.high), l = bars.map(b => b.low), v = {};
  if (IND.ema1.on) v.ema1 = ema(c, IND.ema1.n);
  if (IND.ema2.on) v.ema2 = ema(c, IND.ema2.n);
  if (IND.sma.on) v.sma = sma(c, IND.sma.n);
  if (IND.don.on) { const n = IND.don.n; v.donU = h.map((_, i) => i < n - 1 ? null : Math.max(...h.slice(i - n + 1, i + 1))); v.donL = l.map((_, i) => i < n - 1 ? null : Math.min(...l.slice(i - n + 1, i + 1))); }
  if (IND.bb.on) { const n = IND.bb.n, m = sma(c, n); v.bbM = m; const sd = c.map((_, i) => { if (m[i] == null) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - m[i]) ** 2; return Math.sqrt(s / n); }); v.bbU = m.map((x, i) => x == null ? null : x + IND.bb.k * sd[i]); v.bbL = m.map((x, i) => x == null ? null : x - IND.bb.k * sd[i]); }
  if (IND.rsi.on) v.rsi = rsiA(c, IND.rsi.n);
  if (IND.macd.on) { const f = ema(c, IND.macd.f), s = ema(c, IND.macd.s); const m = c.map((_, i) => f[i] == null || s[i] == null ? null : f[i] - s[i]); const first = m.findIndex(x => x != null); const sg = new Array(c.length).fill(null); if (first >= 0) { const e = ema(m.slice(first), IND.macd.g); for (let i = 0; i < e.length; i++) sg[first + i] = e[i]; } v.macd = m; v.macdS = sg; v.macdH = m.map((x, i) => x == null || sg[i] == null ? null : x - sg[i]); }
  if (IND.atr.on) v.atr = atrA(IND.atr.n);
  for (const s of indSeries) { const a = v[s.key]; if (!a) continue;
    if (s.key === 'macdH') s.s.setData(a.map((x, i) => x == null ? { time: bars[i].time } : { time: bars[i].time, value: x, color: x >= 0 ? '#26a69a88' : '#ef535088' }));
    else s.s.setData(line(a)); }
}
function indSheet() {
  const L = $('indList'); L.innerHTML = '';
  const params = { ema1: ['n'], ema2: ['n'], sma: ['n'], don: ['n'], bb: ['n', 'k'], rsi: ['n'], macd: ['f', 's', 'g'], atr: ['n'] };
  for (const k in IND) { const d = IND[k]; const row = document.createElement('div'); row.className = 'it';
    row.innerHTML = `<input type="checkbox" ${d.on ? 'checked' : ''}><label><span class="sw" style="background:${d.c}"></span>${d.name}${k === 'don' ? ' <span class="tag bt">strategiya</span>' : k === 'ema1' ? ' <span class="tag bt">strategiya</span>' : ''}</label>` + params[k].map(p => `<input type="number" data-p="${p}" value="${d[p]}" step="${p === 'k' ? 0.5 : 1}">`).join('');
    row.querySelector('input[type=checkbox]').onchange = e => { d.on = e.target.checked; saveInd(); };
    row.querySelectorAll('input[data-p]').forEach(inp => inp.onchange = () => { const x = +inp.value; if (x > 0 && x < 1000) { d[inp.dataset.p] = x; saveInd(); } });
    L.appendChild(row); }
  const rs = document.createElement('div'); rs.className = 'note'; rs.textContent = 'Strategiya: H4 va D1 da Donchian 60 + EMA 50. Qolganlari faqat ko\'rish uchun.'; L.appendChild(rs);
}
function saveInd() { store.set('ind', IND); buildInd(); }

// ---------------- shamlar va jonli narx
function setBars(rows, keepView) {
  const sec = tfSec();
  const nb = []; for (const r of rows) { const t = Math.round(+r[0]); if (!(t > 0)) continue; if (nb.length && t <= nb[nb.length - 1].time) continue; nb.push({ time: t, open: +r[1], high: +r[2], low: +r[3], close: +r[4] }); }
  if (!nb.length) return;
  // jonli qurilgan oxirgi shamlar yangi ma'lumotdan keyin bo'lsa saqlanadi
  if (bars.length && keepView) { const lt = nb[nb.length - 1].time; for (const b of bars) if (b.time > lt) nb.push(b); }
  const first = !bars.length; bars = nb; cs.setData(bars); calcInd(); strat();
  if (first || !keepView) { const n = bars.length; chart.timeScale().setVisibleLogicalRange({ from: n - Math.min(n, sec >= 86400 ? 90 : 110), to: n + 5 }); }
  $('load').style.display = 'none';
  if (mktClosed()) { const c = bars[bars.length - 1].close; $('px').textContent = fmt(c); $('bidv').textContent = fmt(c, 2); $('chg').textContent = ''; }
}
function onKline(t, o, h, l, c) {   // t — sham ochilish vaqti (soniya)
  if (!bars.length || mktClosed() || !keepBar(t, tfSec())) return; const last = bars[bars.length - 1];
  if (t > last.time) { const nb = { time: t, open: o, high: h, low: l, close: c }; bars.push(nb); cs.update(nb); calcInd(); strat(); }
  else if (t === last.time) { last.open = o; last.high = h; last.low = l; last.close = c; cs.update(last); if (!(onKline.n = (onKline.n || 0) + 1) || onKline.n % 3 === 0) calcInd(); }
  $('px').textContent = fmt(c);
  const prev = bars.length > 1 ? bars[bars.length - 2].close : last.open, ch = c - prev;
  $('chg').textContent = (ch >= 0 ? '+' : '') + ch.toFixed(2) + ' (' + (ch / prev * 100).toFixed(2) + '%)'; $('chg').style.color = ch >= 0 ? 'var(--up)' : 'var(--dn)';
}

// ---------------- chizish asboblari (vaqt + narx bo'yicha saqlanadi, taymfreym almashsa ham joyida qoladi)
const ov = $('ov'), cx = ov.getContext('2d');
let drw = store.get('drw', []), mode = 'cur', pend = null, hover = null, sel = -1;
function tToL(t) { const n = bars.length; if (!n) return null; const sec = tfSec();
  if (t <= bars[0].time) return (t - bars[0].time) / sec; if (t >= bars[n - 1].time) return n - 1 + (t - bars[n - 1].time) / sec;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (bars[m].time <= t) lo = m; else hi = m; } return lo + (t - bars[lo].time) / (bars[hi].time - bars[lo].time); }
function lToT(l) { const n = bars.length, sec = tfSec(); if (l <= 0) return bars[0].time + l * sec; if (l >= n - 1) return bars[n - 1].time + (l - n + 1) * sec; const i = Math.floor(l); return bars[i].time + (l - i) * (bars[i + 1].time - bars[i].time); }
const X = t => { const l = tToL(t); return l == null ? null : chart.timeScale().logicalToCoordinate(l); };
const Y = p => cs.priceToCoordinate(p);
function ptOf(x, y) { const l = chart.timeScale().coordinateToLogical(x), p = cs.coordinateToPrice(y); if (l == null || p == null || !bars.length) return null; return { t: Math.round(lToT(l)), p: +p.toFixed(DG) }; }
const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
function paneH() { try { return chart.panes()[0].getHeight(); } catch (_) { return ov.height; } }
function draw() {
  const r = $('wrap').getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if (ov.width !== Math.round(r.width * dpr) || ov.height !== Math.round(r.height * dpr)) { ov.width = Math.round(r.width * dpr); ov.height = Math.round(r.height * dpr); ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px'; }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, r.width, r.height);
  if (!bars.length) return;
  const W = r.width - 60, H = paneH(); cx.save(); cx.beginPath(); cx.rect(0, 0, W, H); cx.clip(); cx.font = '11px system-ui'; cx.lineWidth = 1.3;
  const all = drw.map((d, i) => ({ d, i })); if (pend && hover) all.push({ d: Object.assign({}, pend, { b: hover }), i: -2 });
  for (const { d, i } of all) {
    const col = i === sel ? '#ffffff' : (d.c || '#58a6ff'); cx.strokeStyle = col; cx.fillStyle = col; cx.setLineDash(i === -2 ? [4, 4] : []);
    const ax = X(d.a.t), ay = Y(d.a.p); if (ay == null) continue;
    if (d.k === 'hl') { cx.beginPath(); cx.moveTo(0, ay); cx.lineTo(W, ay); cx.stroke(); cx.fillText(fmt(d.a.p), 4, ay - 3); continue; }
    if (!d.b || ax == null) continue; const bx = X(d.b.t), by = Y(d.b.p); if (bx == null || by == null) continue;
    if (d.k === 'tl') { cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.stroke(); }
    else if (d.k === 'ray') { const dx = bx - ax, dy = by - ay; const k = dx === 0 ? 0 : (W - ax) / dx; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(dx > 0 ? W : bx, dx > 0 ? ay + dy * k : by); cx.stroke(); }
    else if (d.k === 'rect') { cx.globalAlpha = .15; cx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); cx.globalAlpha = 1; cx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); }
    else if (d.k === 'fib') { const x0 = Math.min(ax, bx), x1 = Math.max(W, Math.max(ax, bx));
      for (const f of FIB) { const p = d.b.p + (d.a.p - d.b.p) * f, y = Y(p); if (y == null) continue; cx.globalAlpha = f === 0.5 || f === 0.618 ? 1 : .7; cx.beginPath(); cx.moveTo(x0, y); cx.lineTo(x1, y); cx.stroke(); cx.fillText((f * 100).toFixed(1) + '%  ' + fmt(p), x0 + 3, y - 3); }
      cx.globalAlpha = 1; cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.stroke(); }
  }
  cx.restore();
}
(function loop() { try { draw(); } catch (_) { } requestAnimationFrame(loop); })();
function saveDrw() { store.set('drw', drw); try { TG.CloudStorage.setItem('drw', JSON.stringify(drw).slice(0, 4000)); } catch (_) { } }
try { TG.CloudStorage.getItem('drw', (e, v) => { if (!e && v) { try { const a = JSON.parse(v); if (Array.isArray(a) && a.length >= drw.length) { drw = a; store.set('drw', drw); } } catch (_) { } } }); } catch (_) { }
const HINT = { hl: 'Chiziq qo\'yiladigan narxga bosing', tl: 'Boshlanish nuqtasiga, keyin oxiriga bosing', ray: 'Boshlanish nuqtasiga, keyin yo\'nalishga bosing', rect: 'Zonaning bir burchagiga, keyin qarama-qarshi burchagiga bosing', fib: 'Harakat boshiga (0%), keyin oxiriga (100%) bosing' };
function setMode(m) { mode = m; pend = null; hover = null; sel = -1; $('del').style.display = 'none';
  document.querySelectorAll('#tools .tool').forEach(b => { if (['cur', 'hl', 'tl', 'ray', 'rect', 'fib'].includes(b.dataset.t)) b.classList.toggle('on', b.dataset.t === m); });
  ov.classList.toggle('act', m !== 'cur'); $('hint').style.display = HINT[m] ? 'block' : 'none'; $('hint').textContent = HINT[m] || ''; }
function evXY(e) { const r = ov.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
let downAt = null;
ov.addEventListener('pointerdown', e => { downAt = evXY(e); });
ov.addEventListener('pointermove', e => { if (pend) { const [x, y] = evXY(e); const p = ptOf(x, y); if (p) hover = p; } });
ov.addEventListener('pointerup', e => {
  const [x, y] = evXY(e); if (!downAt || Math.hypot(x - downAt[0], y - downAt[1]) > 12) { downAt = null; return; } downAt = null;
  if (y > paneH()) return; const p = ptOf(x, y); if (!p) return;
  if (mode === 'hl') { drw.push({ k: 'hl', a: p, c: '#58a6ff' }); saveDrw(); haptic('success'); setMode('cur'); return; }
  if (!pend) { pend = { k: mode, a: p, c: mode === 'fib' ? '#f0b429' : mode === 'rect' ? '#a371f7' : '#58a6ff' }; hover = p; $('hint').textContent = 'Endi ikkinchi nuqtaga bosing'; return; }
  drw.push(Object.assign(pend, { b: p })); if (drw.length > 60) drw.shift(); saveDrw(); haptic('success'); setMode('cur');
});
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
chart.subscribeClick(prm => {
  if (mode !== 'cur' || !prm.point) return; const { x, y } = prm.point; let best = -1, bd = 14; const W = $('wrap').clientWidth - 60;
  drw.forEach((d, i) => { const ax = X(d.a.t), ay = Y(d.a.p); if (ay == null) return; let dd = 1e9;
    if (d.k === 'hl') dd = Math.abs(y - ay);
    else if (d.b && ax != null) { const bx = X(d.b.t), by = Y(d.b.p); if (bx == null || by == null) return;
      if (d.k === 'tl') dd = distSeg(x, y, ax, ay, bx, by);
      else if (d.k === 'ray') dd = distSeg(x, y, ax, ay, bx > ax ? W : bx, bx > ax ? ay + (by - ay) * (W - ax) / (bx - ax) : by);
      else if (d.k === 'rect') { const inX = x >= Math.min(ax, bx) - 6 && x <= Math.max(ax, bx) + 6, inY = y >= Math.min(ay, by) - 6 && y <= Math.max(ay, by) + 6; dd = inX && inY ? Math.min(Math.abs(x - ax), Math.abs(x - bx), Math.abs(y - ay), Math.abs(y - by)) : 1e9; }
      else if (d.k === 'fib') { for (const f of FIB) { const yy = Y(d.b.p + (d.a.p - d.b.p) * f); if (yy != null && x >= Math.min(ax, bx) - 6) dd = Math.min(dd, Math.abs(y - yy)); } } }
    if (dd < bd) { bd = dd; best = i; } });
  sel = best; $('del').style.display = best >= 0 ? 'block' : 'none';
});
$('del').onclick = () => { if (sel >= 0) { drw.splice(sel, 1); saveDrw(); } sel = -1; $('del').style.display = 'none'; };

// ---------------- panellar
function openSheet(id) { document.querySelectorAll('.sheet').forEach(s => s.classList.remove('open')); $(id).classList.add('open'); $('mask').style.display = 'block'; }
function closeSheets() { document.querySelectorAll('.sheet').forEach(s => s.classList.remove('open')); $('mask').style.display = 'none'; }
$('mask').onclick = closeSheets; document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheets);
$('tools').addEventListener('click', e => { const b = e.target.closest('.tool'); if (!b) return; const t = b.dataset.t;
  if (t === 'ind') { indSheet(); openSheet('shInd'); }
  else if (t === 'list') { resSheet(); openSheet('shRes'); }
  else if (t === 'st') { showSt = !showSt; store.set('showSt', showSt); b.classList.toggle('on', showSt); strat(); toast(showSt ? 'Strategiya belgilari ko\'rsatiladi' : 'Strategiya belgilari yashirildi', 1500); }
  else if (t === 'clr') { if (!drw.length) return toast('Chizmalar yo\'q', 1500); const go = () => { drw = []; saveDrw(); };
    try { TG.showConfirm('Hamma chizmalar o\'chirilsinmi?', ok => ok && go()); } catch (_) { if (confirm('Hamma chizmalar o\'chirilsinmi?')) go(); } }
  else setMode(mode === t && t !== 'cur' ? 'cur' : t);
});
document.querySelector('[data-t=st]').classList.toggle('on', showSt);
const tfRow = $('tfs'); for (const [k, n] of TFS) { const b = document.createElement('button'); b.className = 'chip' + (k === tf ? ' on' : ''); b.textContent = n; b.onclick = () => { if (k === tf) return; tf = k; store.set('tf', tf); tfRow.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); bars = []; cs.setData([]); calcInd(); markers.setMarkers([]); $('load').style.display = 'flex'; $('load').textContent = n + ' shamlari yuklanmoqda…'; load(); }; tfRow.appendChild(b); }

// ---------------- narx manbai: Binance ochiq ma'lumotlari (kalitsiz). Birinchisi ochilmasa — zaxira.
const SRC = [
  { name: 'Binance XAUUSDT (oltin fyuchersi)', rest: 'https://fapi.binance.com/fapi/v1/klines?symbol=XAUUSDT', ws: 'wss://fstream.binance.com/stream?streams=', sym: 'xauusdt', book: 'https://fapi.binance.com/fapi/v1/ticker/bookTicker?symbol=XAUUSDT' },
  { name: 'Binance PAXG (oltin token)', rest: 'https://data-api.binance.vision/api/v3/klines?symbol=PAXGUSDT', ws: 'wss://data-stream.binance.vision/stream?streams=', sym: 'paxgusdt', book: 'https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=PAXGUSDT' },
];
const IV = { '1': '1m', '5': '5m', '15': '15m', '30': '30m', '60': '1h', '240': '4h', '1D': '1d', '1W': '1w' };
let srcI = store.get('src', 0) % SRC.length, ws = null, gen = 0, pollT = null, lastMsg = 0, stH4 = null, h4At = 0;
async function getK(i, iv, limit) {
  const r = await fetch(SRC[i].rest + '&interval=' + iv + '&limit=' + limit, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); if (!Array.isArray(j) || !j.length) throw new Error('bo\'sh javob'); return j;
}
let OFS = +store.get('ofs', 0) || 0, rawBid = 0;   // Exness - Binance farqi (USD)
const rowsOf = j => j.map(x => [x[0] / 1000, +x[1] + OFS, +x[2] + OFS, +x[3] + OFS, +x[4] + OFS]);
// Oltin bozori (Exness XAUUSD) dam olish kunlari yopiq: juma 21:00 UTC dan yakshanba 23:00 UTC gacha.
// Binance esa 24/7 ishlaydi — shu vaqtdagi harakat grafikdan olib tashlanadi, narx Exness'dagidek to'xtab turadi.
function closedAt(t) { const d = new Date(t * 1000), w = d.getUTCDay(), h = d.getUTCHours(); return w === 6 || (w === 5 && h >= 21) || (w === 0 && h < 23); }
function keepBar(t, sec) { if (sec >= 604800) return true; if (sec >= 86400) { const w = new Date(t * 1000).getUTCDay(); return w !== 6 && w !== 0; } return !closedAt(t) || !closedAt(t + sec - 1); }
const filt = (rows, sec) => rows.filter(r => keepBar(Math.round(r[0]), sec));
let spotStale = false;   // bayram kunlari: spot narx 20 daqiqadan beri yangilanmagan bo'lsa — bozor yopiq
const mktClosed = () => closedAt(Date.now() / 1000) || spotStale;
async function load() {
  const g = ++gen; stopLive(); let err = '';
  for (let k = 0; k < SRC.length; k++) { const i = (srcI + k) % SRC.length;
    try { const j = await getK(i, IV[tf], 1500); if (g !== gen) return; srcI = i; store.set('src', i); setBars(filt(rowsOf(j), tfSec()), false); $('src').textContent = 'Manba: ' + SRC[i].name;  live(g); h4(); return; }
    catch (e) { err = e.message; } }
  $('load').style.display = 'flex'; $('load').textContent = 'Narx manbai ochilmadi (' + err + '). Internet yoki VPN ni tekshiring — 15 soniyadan keyin qayta urinaman.'; status(false);
  setTimeout(() => { if (g === gen) load(); }, 15000);
}
function setBook(b, a) { if (!(b > 0 && a > 0) || mktClosed()) return; rawBid = b; rawAsk = a; bid = b + OFS; ask = a + OFS; if (!setBook.once) { setBook.once = 1; setTimeout(syncSpot, 0); } $('bidv').textContent = fmt(bid, 2); $('askv').textContent = fmt(ask, 2); ofsLabel(); }
function stopLive() { if (ws) { try { ws.onclose = null; ws.close(); } catch (_) { } ws = null; } clearInterval(pollT); pollT = null; }
function live(g) {
  const S = SRC[srcI], iv = IV[tf];
  try {
    ws = new WebSocket(S.ws + S.sym + '@kline_' + iv + '/' + S.sym + '@bookTicker');
    ws.onmessage = ev => { if (g !== gen) return; lastMsg = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (_) { return; } const d = m.data || m;
      if (d.k) { const k = d.k; rawLast = +k.c; onKline(Math.round(k.t / 1000), +k.o + OFS, +k.h + OFS, +k.l + OFS, +k.c + OFS); }
      else if (d.b && d.a) setBook(+d.b, +d.a);
      status(true); };
    ws.onclose = () => { if (g !== gen) return; ws = null; pollLive(g); setTimeout(() => { if (g === gen && !ws) { clearInterval(pollT); pollT = null; live(g); } }, 10000); };
  } catch (_) { pollLive(g); }
}
function pollLive(g) {   // WebSocket ishlamasa: har 3 soniyada oxirgi 2 sham
  if (pollT) return;
  pollT = setInterval(async () => { if (g !== gen) return; try { const j = await getK(srcI, IV[tf], 2); for (const x of j) { rawLast = +x[4]; } for (const x of j) onKline(Math.round(x[0] / 1000), +x[1] + OFS, +x[2] + OFS, +x[3] + OFS, +x[4] + OFS); lastMsg = Date.now(); status(true);
    try { const q = await (await fetch(SRC[srcI].book, { cache: 'no-store' })).json(); setBook(+q.bidPrice, +q.askPrice); } catch (_) { } } catch (_) { status(false); } }, 3000);
}
function status(ok) {
  const i = document.querySelector('#conn i'), s = document.querySelector('#conn span'), fresh = Date.now() - lastMsg < 15000;
  if (mktClosed()) { i.style.background = '#6e7681'; s.textContent = 'bozor yopiq (dam olish)'; return; }
  i.style.background = ok && fresh ? '#3fb950' : fresh ? '#d29922' : '#f85149'; s.textContent = ok && fresh ? (ws ? 'jonli' : 'jonli (3 s)') : 'aloqa yo\'q';
}
setInterval(() => status(Date.now() - lastMsg < 15000), 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastMsg > 20000) load(); });

// ---------------- Trend strategiyasi (botdagi qoidalar bilan bir xil): Donchian 60 + EMA 50, SL 2.5 ATR, siljuvchi SL, +2R/+4R
function runStrategy(B) {
  const n = B.length, N = 60, NEED = 220, out = []; if (n < NEED + 1) return { trades: out, open: null, enough: false };
  const h = B.map(b => b.high), l = B.map(b => b.low), c = B.map(b => b.close), at = new Array(n), e = new Array(n);
  at[0] = h[0] - l[0]; e[0] = c[0];
  for (let i = 1; i < n; i++) { const x = Math.max(h[i], c[i - 1]) - Math.min(l[i], c[i - 1]); at[i] = i < 14 ? x : (at[i - 1] * 13 + x) / 14; e[i] = e[i - 1] + 2 / 51 * (c[i] - e[i - 1]); }
  let p = null;
  for (let i = 1; i < n - 1; i++) {   // oxirgi (shakllanayotgan) sham hisobga olinmaydi
    if (p) {
      if (p.dir > 0 ? l[i] <= p.sl : h[i] >= p.sl) { const R = p.legs.reduce((s, g) => s + (p.sl - g.e) * p.dir / g.r, 0); out.push(Object.assign(p, { t1: B[i].time, x: p.sl, R })); p = null; }
      else if (i >= 14) {
        p.best = p.dir > 0 ? Math.max(p.best, h[i]) : Math.min(p.best, l[i]); const ns = p.best - p.dir * 2.5 * at[i]; if ((ns - p.sl) * p.dir > 0) p.sl = ns;
        if (p.adds < 2 && (c[i] - p.legs[0].e) * p.dir >= 2 * (p.adds + 1) * p.r0) { const ee = c[i], rr = (ee - p.sl) * p.dir; if (rr > 0.3 * at[i]) { p.legs.push({ e: ee, r: rr, t: B[i].time }); p.adds++; } }
      }
    }
    if (!p && i >= NEED - 1) { let hh = -Infinity, ll = Infinity; for (let j = i - N; j < i; j++) { if (h[j] > hh) hh = h[j]; if (l[j] < ll) ll = l[j]; }
      const x = c[i], dir = x > hh && x > e[i] ? 1 : x < ll && x < e[i] ? -1 : 0;
      if (dir) { const r = 2.5 * at[i]; p = { dir, t0: B[i].time, r0: r, sl: x - dir * r, best: x, adds: 0, legs: [{ e: x, r, t: B[i].time }] }; } }
  }
  return { trades: out, open: p, enough: true, last: c[n - 1] };
}
const openR = (p, px) => p.legs.reduce((s, g) => s + (px - g.e) * p.dir / g.r, 0);
let sLines = [];
function strat() {
  for (const x of sLines) try { cs.removePriceLine(x); } catch (_) { } sLines = [];
  const own = tf === '240' || tf === '1D'; let res = null;
  if (own && bars.length) { res = runStrategy(bars); if (tf === '240') { stH4 = res; h4At = Date.now(); } }
  const mk = [];
  if (own && res && showSt) {
    const all = res.trades.concat(res.open ? [res.open] : []);
    for (const t of all) { const buy = t.dir > 0;
      mk.push({ time: t.t0, position: buy ? 'belowBar' : 'aboveBar', shape: buy ? 'arrowUp' : 'arrowDown', color: buy ? '#26a69a' : '#ef5350', text: buy ? 'BUY' : 'SELL' });
      for (const g of t.legs.slice(1)) mk.push({ time: g.t, position: buy ? 'belowBar' : 'aboveBar', shape: 'arrowUp', color: '#f0b429', text: '+' });
      if (t.t1) mk.push({ time: t.t1, position: buy ? 'aboveBar' : 'belowBar', shape: 'circle', color: t.R >= 0 ? '#3fb950' : '#f85149', text: (t.R >= 0 ? '+' : '') + t.R.toFixed(2) + 'R' }); }
    if (res.open) { const p = res.open;
      sLines.push(cs.createPriceLine({ price: p.sl, color: '#f0b429', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '🎯 SL' }));
      for (const g of p.legs) sLines.push(cs.createPriceLine({ price: g.e, color: '#f0b42999', lineWidth: 1, lineStyle: 1, axisLabelVisible: false, title: (p.dir > 0 ? 'BUY' : 'SELL') })); }
  }
  mk.sort((a, b) => a.time - b.time); markers.setMarkers(mk);
  stBox();
}
function stBox() {
  const r = tf === '1D' ? runStrategy(bars) : stH4, lab = tf === '1D' ? 'D1' : 'H4';
  document.querySelector('#stratBox small').textContent = '🎯 Strategiya (' + lab + ')';
  if (!r) { $('stratv').textContent = '…'; return; } if (!r.enough) { $('stratv').textContent = 'sham yetarli emas'; return; }
  const p = r.open, px = bars.length ? bars[bars.length - 1].close : r.last;
  if (p) { const R = openR(p, tf === '240' || tf === '1D' ? px : r.last); $('stratv').innerHTML = `<span style="color:${p.dir > 0 ? 'var(--up)' : 'var(--dn)'}">${p.dir > 0 ? 'BUY' : 'SELL'}</span> · SL ${fmt(p.sl, 2)} · <span style="color:${R >= 0 ? 'var(--up)' : 'var(--dn)'}">${R >= 0 ? '+' : ''}${R.toFixed(2)}R</span>`; }
  else $('stratv').textContent = 'pozitsiya yo\'q, signal kutilmoqda';
  const tr = r.trades; if (tr.length) { const s = tr.reduce((a, t) => a + t.R, 0); $('auto').textContent = `${lab}: ${tr.length} savdo, jami ${s >= 0 ? '+' : ''}${s.toFixed(1)}R`; }
}
async function h4() {   // boshqa taymfreymda turganda ham H4 strategiya holati ko'rinsin
  if (tf === '240' || Date.now() - h4At < 300000) return;
  try { const j = await getK(srcI, '4h', 1500); const B = filt(rowsOf(j), 14400).map(r => ({ time: Math.round(r[0]), open: +r[1], high: +r[2], low: +r[3], close: +r[4] })); stH4 = runStrategy(B); h4At = Date.now(); stBox(); } catch (_) { }
}
setInterval(h4, 60000);
// ---------------- Exness'ga avtomatik moslash: oltinning spot narxi (gold-api.com) bilan Binance farqi har daqiqada o'lchanadi
// va hamma narxlarga qo'shiladi. Sakrash bo'lmasligi uchun farq silliq yangilanadi; spot narx eskirgan bo'lsa (dam olish kuni) — oxirgi farq qoladi.
let rawAsk = 0, rawLast = 0;
function ofsLabel() { }
function applyOfs(v) { const d = Math.round((v - OFS) * 1000) / 1000; if (Math.abs(d) < 0.005) return; OFS = Math.round(v * 1000) / 1000; store.set('ofs', OFS);
  for (const b of bars) { b.open += d; b.high += d; b.low += d; b.close += d; }
  if (bars.length) { cs.setData(bars); calcInd(); strat(); $('px').textContent = fmt(bars[bars.length - 1].close); }
  if (bid > 0) { bid += d; ask += d; $('bidv').textContent = fmt(bid, 2); $('askv').textContent = fmt(ask, 2); } ofsLabel(); }
async function syncSpot() {
  try { const r = await fetch('https://api.gold-api.com/price/XAU', { cache: 'no-store' }); if (!r.ok) return; const j = await r.json(), spot = +j.price, upd = Date.parse(j.updatedAt);
    if (spot > 0 && upd > 0) { const was = spotStale; spotStale = Date.now() - upd > 20 * 60000; if (was !== spotStale) status(true); }
    if (!(spot > 0) || !(Date.now() - upd < 10 * 60000)) return;   // spot eskirgan (bozor yopiq) — farq o'zgarmaydi
    const raw = rawBid > 0 && rawAsk > 0 ? (rawBid + rawAsk) / 2 : rawLast; if (!(raw > 0)) return;
    const target = spot - raw; if (Math.abs(target) > 60) return;
    if (closedAt(Date.now() / 1000)) return;
    const gap = Date.now() - (+store.get('ofsAt', 0) || 0) > 30 * 60000;
    applyOfs(store.get('ofsInit', false) && !gap ? OFS + 0.3 * (target - OFS) : target); store.set('ofsInit', true); store.set('ofsAt', Date.now());
  } catch (_) { }
}
setInterval(syncSpot, 60000); setTimeout(syncSpot, 8000);
function resSheet() {
  const r = tf === '1D' ? runStrategy(bars) : (tf === '240' && bars.length ? runStrategy(bars) : stH4), lab = tf === '1D' ? 'D1' : 'H4';
  $('resT').firstChild.textContent = 'Strategiya natijalari · ' + lab + ' ';
  const L = $('resList'); L.innerHTML = '';
  if (!r || !r.enough) { $('resSum').textContent = 'Hisoblash uchun kamida 220 ta sham kerak.'; return; }
  const tr = r.trades, w = tr.filter(t => t.R > 0).length, s = tr.reduce((a, t) => a + t.R, 0);
  const d0 = bars.length ? new Date(bars[0].time * 1000) : null;
  $('resSum').innerHTML = `<b>${tr.length}</b> ta yopilgan savdo${d0 ? ' (' + pad(d0.getDate()) + '.' + pad(d0.getMonth() + 1) + '.' + d0.getFullYear() + ' dan)' : ''} · foydali: <b>${tr.length ? Math.round(w / tr.length * 100) : 0}%</b> · jami: <b style="color:${s >= 0 ? 'var(--up)' : 'var(--dn)'}">${s >= 0 ? '+' : ''}${s.toFixed(2)}R</b><br>1R = har savdoda tavakkal qilingan summa.`;
  const rows = (r.open ? [Object.assign({ live: true }, r.open)] : []).concat(tr.slice().reverse());
  for (const t of rows.slice(0, 40)) { const d = document.createElement('div'); d.className = 'pos'; const dt = new Date(t.t0 * 1000), R = t.live ? openR(t, bars.length ? bars[bars.length - 1].close : r.last) : t.R;
    d.innerHTML = `<div><b class="${t.dir > 0 ? 'b' : 's'}">${t.dir > 0 ? 'BUY' : 'SELL'}</b> · ${fmt(t.legs[0].e, 2)}${t.legs.length > 1 ? ' <span class="tag">+' + (t.legs.length - 1) + ' kirish</span>' : ''}${t.live ? ' <span class="tag bt">ochiq</span>' : ''}<br><small class="note">${pad(dt.getDate())}.${pad(dt.getMonth() + 1)} ${pad(dt.getHours())}:${pad(dt.getMinutes())}${t.t1 ? ' → ' + fmt(t.x, 2) : ' · SL ' + fmt(t.sl, 2)}</small></div><b style="color:${R >= 0 ? 'var(--up)' : 'var(--dn)'}">${R >= 0 ? '+' : ''}${R.toFixed(2)}R</b>`;
    L.appendChild(d); }
}

buildInd(); setMode('cur'); ofsLabel(); load();
