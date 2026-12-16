'use strict';
/* Khara – Alltags-App. Alle Daten bleiben lokal im Browser (localStorage). */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const dk = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const daysBack = (n) => { const a = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - i); a.push(d); } return a; };
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const eur = (v) => v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const num = (v, d = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ico = (id, c = 'i') => `<svg class="${c}"><use href="#${id}"/></svg>`;
const vib = (p = 10) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const hm = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const fmtMin = (m) => { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(Math.round(m % 60)); };

/* Speicher */
const KEY = 'khara-app';
const DEF = () => ({ v: 1, name: '', sound: true, water: { goal: 2500, cup: 250, log: {} }, focus: { len: 25, sessions: [] }, train: { iv: { work: 40, rest: 20, rounds: 8 }, log: [] }, sleep: { wake: '07:00', log: {} }, budget: { month: 800, items: [] }, tasks: { a: [], e: [] }, journal: {} });
let S;
try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEF(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* Ton */
let AC = null;
const beep = (f = 660, d = 0.18, v = 0.12, type = 'sine') => {
  if (!S.sound) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.exponentialRampToValueAtTime(v, AC.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d + 0.05); } catch (e) {}
};
const chime = () => { beep(523, 0.5, 0.1); setTimeout(() => beep(784, 0.7, 0.08), 160); };

/* Toast mit Rückgängig */
let toastT = 0;
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = esc(msg) + (undo ? '<button>Rückgängig</button>' : ''); t.classList.add('on');
  if (undo) $('button', t).onclick = () => { undo(); t.classList.remove('on'); };
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), undo ? 4000 : 2200);
}

/* Werte für heute */
const V = {
  water: (d = dk()) => (S.water.log[d] || []).reduce((a, b) => a + b.ml, 0),
  focus: (d = dk()) => S.focus.sessions.filter((s) => s.d === d && s.ok).reduce((a, b) => a + b.min, 0),
  sleep: (d = dk()) => { const e = S.sleep.log[d]; if (!e) return null; let m = hm(e.wake) - hm(e.bed); if (m <= 0) m += 1440; return m / 60; },
  train: (d = dk()) => S.train.log.filter((s) => s.d === d).length,
  month: (m = dk().slice(0, 7)) => S.budget.items.filter((i) => i.d.slice(0, 7) === m).reduce((a, b) => a + b.amt, 0),
  open: () => S.tasks.a.filter((t) => !t.done).length + S.tasks.e.filter((t) => !t.done).length,
  wrote: (d = dk()) => !!(S.journal[d] && S.journal[d].txt.trim()),
};
const GOALS = [
  ['Wasser', (d) => V.water(d) >= S.water.goal],
  ['Fokus', (d) => V.focus(d) >= 15],
  ['Schlaf', (d) => (V.sleep(d) || 0) >= 7],
  ['Bewegung', (d) => V.train(d) > 0],
  ['Tagebuch', (d) => V.wrote(d)],
];
const goalsMet = (d) => GOALS.filter((g) => g[1](d)).length;
const dayOk = (d) => goalsMet(d) >= 3;

/* Werkzeuge */
const TOOLS = [
  { id: 'wasser', name: 'Wasser', sub: 'Zisterne füllen', tbg: 'linear-gradient(160deg,#2a1a0e,#1b120b)', tc: '#4fb3d9' },
  { id: 'fokus', name: 'Fokus', sub: 'Stille & Atmen', tbg: '#060606', tc: '#ddd6ca' },
  { id: 'training', name: 'Training', sub: 'Intervalle & Log', tbg: '#101010', tc: '#f2f2f2' },
  { id: 'schlaf', name: 'Schlaf', sub: 'Nächte & Zyklen', tbg: 'linear-gradient(160deg,#151a40,#0a0c22)', tc: '#c9cffd' },
  { id: 'budget', name: 'Budget', sub: 'Monat im Blick', tbg: '#1a1d20', tc: '#c8a165' },
  { id: 'aufgaben', name: 'Aufgaben', sub: 'To-dos & Einkauf', tbg: 'linear-gradient(160deg,#1b2924,#121a17)', tc: '#8fb3a0' },
  { id: 'tagebuch', name: 'Tagebuch', sub: 'Ein Satz am Tag', tbg: 'linear-gradient(160deg,#0d1424,#07090f)', tc: '#5fb8ff' },
];
const T = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

/* ---------- Heute ---------- */
function renderSky() {
  const now = new Date(), h = now.getHours() + now.getMinutes() / 60, sky = $('#sky');
  const phase = h < 5 || h >= 21 ? 'night' : h < 8 || h >= 18 ? 'dawn' : 'day';
  sky.className = 'sky ' + phase;
  let p = phase === 'night' ? ((h + 24 - 21) % 24) / 8 : (h - 5) / 16;
  p = clamp(p, 0, 1);
  $('#sun').setAttribute('transform', `translate(${30 + p * 330},${170 - Math.sin(Math.PI * p) * 125})`);
  const nm = S.name ? ', ' + S.name : '';
  $('#hHi').textContent = (h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : h < 22 ? 'Guten Abend' : 'Gute Nacht') + nm;
  $('#hDate').textContent = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}
function renderHeute() {
  renderSky();
  const w = V.water(), wf = clamp(w / S.water.goal, 0, 1), f = V.focus(), sl = V.sleep(), spent = V.month(), left = S.budget.month - spent, open = V.open(), wrote = V.wrote(), tr = V.train();
  const tile = (id, title, val, sub, extra = '', cls = '') => `<button class="tile ${cls}" data-open="${id}" style="--tc:${T[id].tc}">${extra}<span class="tt">${ico('t-' + id)}${title}</span><span class="tv tnum">${val}</span><span class="ts">${sub}</span></button>`;
  $('#tiles').innerHTML =
    tile('wasser', 'Wasser', num(w / 1000, 1) + '<small>l</small>', 'von ' + num(S.water.goal / 1000, 1) + ' l', `<i class="fill" style="height:${wf * 100}%"></i>`) +
    tile('fokus', 'Fokus', f + '<small>min</small>', f >= 15 ? 'Ziel erreicht' : 'Ziel 15 min') +
    tile('schlaf', 'Schlaf', sl == null ? '–' : num(sl, 1) + '<small>h</small>', sl == null ? 'Nacht eintragen' : 'letzte Nacht') +
    tile('budget', 'Budget', eur(left).replace(/,\d\d\s/, ' '), 'übrig im ' + MON[new Date().getMonth()], `<span class="bar" style="order:9"><i style="width:${clamp(spent / S.budget.month, 0, 1) * 100}%"></i></span>`) +
    tile('aufgaben', 'Aufgaben', open, open === 1 ? 'offen' : 'offen') +
    tile('training', 'Training', tr || '–', tr ? (tr === 1 ? 'Eintrag heute' : 'Einträge heute') : 'heute noch nichts') +
    tile('tagebuch', 'Tagebuch', wrote ? 'Geschrieben' : 'Offen', wrote ? 'heute' : 'Ein Satz genügt', '', 'wide') +
    `<a class="tile wide saga" href="saga.html"><span class="moon"><svg viewBox="0 0 180 180" width="34" height="34"><defs><linearGradient id="lgs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3D2A2"/><stop offset="1" stop-color="#7A5432"/></linearGradient></defs><path d="M66,32 A58,58 0 0 1 66,148 A62.05,62.05 0 0 0 66,32 Z" fill="url(#lgs)"/></svg></span><span><span class="tt" style="color:#e3b06f">Saga</span><b style="display:block;font-weight:500;font-size:18px;margin-top:2px">${sagaLine()}</b></span></a>`;
  // Serie
  const days = daysBack(7), met = goalsMet(dk());
  let streak = 0; for (let i = 0; i < 400; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = dk(d); if (dayOk(k)) streak++; else if (i > 0) break; }
  $('#streak').innerHTML = (streak > 1 ? `<b>${streak} Tage</b> in Folge` : `Heute <b>${met} von 3</b> Zielen`) + `<span class="dots">${days.map((d) => `<i class="${dayOk(dk(d)) ? 'on' : ''}" title="${WD[d.getDay()]}"></i>`).join('')}</span>`;
  $('#quick').innerHTML = [
    ['wasser', '+ ' + S.water.cup + ' ml', 'qWater'], ['fokus', 'Fokus ' + S.focus.len + ' min', 'qFocus'], ['aufgaben', 'Aufgabe', 'qTask'], ['budget', 'Ausgabe', 'qSpend'], ['tagebuch', 'Eintrag', 'qJour'],
  ].map(([id, l, a]) => `<button class="qa" data-q="${a}" style="--qc:${T[id].tc}">${ico('t-' + id)}${l}</button>`).join('');
}
function sagaLine() {
  try { const g = JSON.parse(localStorage.getItem('khara-save') || '{}'); const n = Object.keys(g.done || {}).length; return n ? n + ' von 20 Szenen' : 'Das Abenteuer beginnt'; } catch (e) { return 'Weiterspielen'; }
}
$('#tiles').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openTool(b.dataset.open); });
$('#quick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-q]'); if (!b) return; const q = b.dataset.q;
  if (q === 'qWater') { addWater(S.water.cup); renderHeute(); }
  if (q === 'qFocus') { openTool('fokus'); setTimeout(() => startFocus(S.focus.len), 400); }
  if (q === 'qTask') { openTool('aufgaben'); setTimeout(() => $('#taskIn') && $('#taskIn').focus(), 420); }
  if (q === 'qSpend') { openTool('budget'); setTimeout(() => $('#bAmt') && $('#bAmt').focus(), 420); }
  if (q === 'qJour') { openTool('tagebuch'); setTimeout(() => $('#jTxt') && $('#jTxt').focus(), 420); }
});

/* ---------- Werkzeuge & Woche ---------- */
function renderTools() {
  $('#toolgrid').innerHTML = TOOLS.map((t) => `<button class="tg" data-open="${t.id}" style="--tbg:${t.tbg};--tc:${t.tc}">${ico('t-' + t.id)}<b>${t.name}</b><small>${t.sub}</small></button>`).join('') +
    `<a class="tg" href="saga.html" style="--tbg:linear-gradient(160deg,#2a1a0e,#0c0907);--tc:#e3b06f;text-decoration:none">${ico('t-saga')}<b>Saga</b><small>3D-Abenteuer</small></a>`;
}
$('#toolgrid').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openTool(b.dataset.open); });
function bars(vals, max, color, fmt) {
  const ds = daysBack(7);
  return `<div class="bars" style="--bc:${color}">${vals.map((v, i) => `<div class="${i === 6 ? 'td' : ''}" title="${fmt(v)}"><i class="${v ? '' : 'lo'}" style="height:${clamp(v / max, 0.03, 1) * 100}%"></i><span>${WD[ds[i].getDay()]}</span></div>`).join('')}</div>`;
}
function renderWeek() {
  const ds = daysBack(7).map(dk);
  const w = ds.map(V.water), f = ds.map(V.focus), s = ds.map((d) => V.sleep(d) || 0), sp = ds.map((d) => S.budget.items.filter((i) => i.d === d).reduce((a, b) => a + b.amt, 0));
  const avg = (a) => { const x = a.filter(Boolean); return x.length ? x.reduce((p, c) => p + c, 0) / x.length : 0; };
  $('#week').innerHTML =
    `<div class="wk"><h4 style="color:#4fb3d9">${ico('t-wasser')}Wasser<span>Ø ${num(avg(w) / 1000, 1)} l</span></h4>${bars(w, Math.max(S.water.goal, ...w), '#4fb3d9', (v) => v + ' ml')}</div>` +
    `<div class="wk"><h4 style="color:#ddd6ca">${ico('t-fokus')}Fokus<span>${f.reduce((a, b) => a + b, 0)} min gesamt</span></h4>${bars(f, Math.max(30, ...f), '#ddd6ca', (v) => v + ' min')}</div>` +
    `<div class="wk"><h4 style="color:#c9cffd">${ico('t-schlaf')}Schlaf<span>Ø ${num(avg(s), 1)} h</span></h4>${bars(s, Math.max(9, ...s), '#c9cffd', (v) => num(v, 1) + ' h')}</div>` +
    `<div class="wk"><h4 style="color:#c8a165">${ico('t-budget')}Ausgaben<span>${eur(sp.reduce((a, b) => a + b, 0))}</span></h4>${bars(sp, Math.max(20, ...sp), '#c8a165', eur)}</div>` +
    `<div class="wk"><h4>${ico('i-check')}Ziele<span>3 von 5 halten den Tag</span></h4>${bars(ds.map(goalsMet), 5, '#e3b06f', (v) => v + ' / 5')}<p class="small mut" style="margin-top:12px">${GOALS.map((g) => g[0]).join(' · ')}</p></div>`;
}

/* ---------- Seiten-Navigation ---------- */
let cur = null, loopId = 0;
const RENDER = {};
function openTool(id) {
  closeTool(true);
  const t = T[id], p = document.createElement('div');
  p.className = 'page th-' + id; p.id = 'pg-' + id;
  p.innerHTML = `<div class="ph"><button class="ib" data-back aria-label="Zurück">${ico('i-back')}</button><h2>${t.name}</h2></div><div class="pb"></div>`;
  $('#pages').appendChild(p); cur = { id, el: p, body: $('.pb', p) };
  $('[data-back]', p).onclick = () => history.back();
  RENDER[id](cur.body);
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
  history.pushState({ tool: id }, '');
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(p).getPropertyValue('--pbg').trim() || '#0c0907';
}
function closeTool(instant) {
  if (!cur) return; const el = cur.el; cur = null; cancelAnimationFrame(loopId); stopIv(); stopBreath();
  document.querySelector('meta[name=theme-color]').content = '#0c0907';
  if (instant) el.remove(); else { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }
  refresh();
}
addEventListener('popstate', () => { if (FR.on) return endFocus(false, 'Abgebrochen'); if ($('#sheet').classList.contains('on')) return closeSheet(true); closeTool(false); });
const rerender = () => { if (cur) RENDER[cur.id](cur.body); };
function refresh() { const on = $('#tabs .on'); const t = on ? on.dataset.tab : 'heute'; if (t === 'heute') renderHeute(); if (t === 'tools') renderTools(); if (t === 'woche') renderWeek(); }
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]'); if (!b) return;
  $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
  $$('.tab').forEach((x) => x.classList.toggle('on', x.id === 'tab-' + b.dataset.tab));
  scrollTo(0, 0); refresh(); vib(5);
});

/* ---------- Wasser ---------- */
function addWater(ml) {
  const d = dk(), before = V.water(); (S.water.log[d] = S.water.log[d] || []).push({ t: Date.now(), ml }); save(); vib(12); beep(880 - Math.min(400, before / 8), 0.15, 0.08);
  if (before < S.water.goal && V.water() >= S.water.goal) { setTimeout(chime, 200); toast('Tagesziel erreicht'); }
  else toast('+' + ml + ' ml', () => { S.water.log[d].pop(); save(); rerender(); refresh(); });
}
RENDER.wasser = (b) => {
  const d = dk(), log = S.water.log[d] || [], w = V.water(), f = clamp(w / S.water.goal, 0, 1.08);
  b.innerHTML = `
  <div class="cis" id="cis" role="button" aria-label="${S.water.cup} ml hinzufügen">
    <svg viewBox="0 0 250 290">
      <defs><clipPath id="basin"><path d="M36 44 C22 120 30 200 58 250 C92 284 158 284 192 250 C220 200 228 120 214 44 Z"/></clipPath>
      <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fcdee"/><stop offset="1" stop-color="#16627f"/></linearGradient>
      <linearGradient id="rk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b4526"/><stop offset="1" stop-color="#2c1b0f"/></linearGradient></defs>
      <path d="M16 40 C4 130 14 214 46 262 C90 302 160 302 204 262 C236 214 246 130 234 40 C200 24 50 24 16 40Z" fill="url(#rk)"/>
      <path d="M36 44 C22 120 30 200 58 250 C92 284 158 284 192 250 C220 200 228 120 214 44 Z" fill="#120b06"/>
      <g clip-path="url(#basin)"><path id="wv2" fill="#2c88ad" opacity=".55"/><path id="wv" fill="url(#wg)"/></g>
      <path d="M36 44 C22 120 30 200 58 250 C92 284 158 284 192 250 C220 200 228 120 214 44" fill="none" stroke="#c98a4b" stroke-opacity=".35" stroke-width="2"/>
      ${[0.25, 0.5, 0.75].map((q) => `<line x1="206" x2="222" y1="${272 - q * 228}" y2="${272 - q * 228}" stroke="#c98a4b" stroke-opacity=".5"/>`).join('')}
    </svg>
    <div class="cisv"><b class="tnum">${num(w / 1000, 2)}</b><span>von ${num(S.water.goal / 1000, 1)} Litern</span></div>
  </div>
  <p class="small mut" style="text-align:center;margin-top:6px">Tippe auf die Zisterne für ${S.water.cup} ml</p>
  <div class="amts">${[[150, 'Schluck'], [250, 'Glas'], [500, 'Flasche']].map(([m, l]) => `<button class="amt" data-ml="${m}"><b>${m} ml</b><small>${l}</small></button>`).join('')}</div>
  <div class="card"><div class="row" style="margin-bottom:6px"><b style="font-weight:500">Heute</b><span class="small mut" style="text-align:right">${log.length} ${log.length === 1 ? 'Eintrag' : 'Einträge'}</span></div>
    ${log.length ? log.slice().reverse().map((e, i) => `<div class="li"><span class="m"><b>${e.ml} ml</b><small>${new Date(e.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</small></span><button class="x" data-del="${log.length - 1 - i}" aria-label="Löschen">${ico('i-x')}</button></div>`).join('') : '<p class="empty">Noch kein Schluck heute.</p>'}
  </div>
  <div class="card"><span class="lbl">Tagesziel</span><div class="chips">${[1500, 2000, 2500, 3000, 3500].map((g) => `<button class="chip ${g === S.water.goal ? 'on' : ''}" data-goal="${g}">${num(g / 1000, 1)} l</button>`).join('')}</div>
  <span class="lbl" style="margin-top:14px">Standard beim Antippen</span><div class="chips">${[150, 200, 250, 330, 500].map((g) => `<button class="chip ${g === S.water.cup ? 'on' : ''}" data-cup="${g}">${g} ml</button>`).join('')}</div></div>`;
  const cis = $('#cis', b);
  cis.onclick = () => { const dr = document.createElement('i'); dr.className = 'drop'; cis.appendChild(dr); setTimeout(() => dr.remove(), 700); addWater(S.water.cup); setTimeout(rerenderKeep, 650); };
  b.onclick = (e) => {
    const a = e.target.closest('[data-ml]'), del = e.target.closest('[data-del]'), g = e.target.closest('[data-goal]'), c = e.target.closest('[data-cup]');
    if (a) { addWater(+a.dataset.ml); rerenderKeep(); }
    if (del) { S.water.log[d].splice(+del.dataset.del, 1); save(); rerenderKeep(); }
    if (g) { S.water.goal = +g.dataset.goal; save(); rerenderKeep(); }
    if (c) { S.water.cup = +c.dataset.cup; save(); rerenderKeep(); }
  };
  const target = () => clamp(V.water() / S.water.goal, 0, 1.08);
  let level = typeof RENDER.wasser.lv === 'number' ? RENDER.wasser.lv : 0; const t0 = performance.now();
  const wv = $('#wv', b), wv2 = $('#wv2', b);
  cancelAnimationFrame(loopId);
  const loop = (now) => {
    level += (target() - level) * 0.06; RENDER.wasser.lv = level;
    const y0 = 272 - level * 228, t = (now - t0) / 1000;
    const wave = (ph, amp) => { let p = `M0 ${y0}`; for (let x = 0; x <= 250; x += 10) p += ` L${x} ${(y0 + Math.sin(x / 26 + t * 2.2 + ph) * amp + Math.sin(x / 11 - t * 1.4) * amp * 0.35).toFixed(1)}`; return p + ' L250 300 L0 300Z'; };
    wv.setAttribute('d', wave(0, level > 0.01 ? 4 : 0)); wv2.setAttribute('d', wave(2, level > 0.01 ? 5 : 0));
    loopId = requestAnimationFrame(loop);
  };
  loopId = requestAnimationFrame(loop);
};
function rerenderKeep() { const y = cur && cur.el.scrollTop; rerender(); if (cur) cur.el.scrollTop = y; }

/* ---------- Fokus ---------- */
const QUOTES = ['Ruhe ist ein Ort, kein Moment.', 'Die Wüste eilt nicht und kommt doch überall an.', 'Ein Atemzug nach dem anderen – so überquert man Dünen.', 'Was du jetzt nicht tust, wartet geduldig.', 'Der Sand vergisst jede Spur. Du darfst neu beginnen.'];
const FR = { on: false };
let fokMode = 'timer';
RENDER.fokus = (b) => {
  const d = dk(), today = V.focus(), n = S.focus.sessions.filter((s) => s.d === d && s.ok).length, q = QUOTES[new Date().getDate() % QUOTES.length];
  const C = 2 * Math.PI * 120;
  b.innerHTML = `<div class="seg" style="margin-top:2px">${[['timer', 'Stille'], ['atem', 'Atmen']].map(([k, l]) => `<button class="${fokMode === k ? 'on' : ''}" data-mode="${k}">${l}</button>`).join('')}</div>` +
    (fokMode === 'timer' ? `
    <div class="veil"><svg viewBox="0 0 270 270"><circle cx="135" cy="135" r="120" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="2"/><circle cx="135" cy="135" r="120" fill="none" stroke="#ddd6ca" stroke-width="2" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - S.focus.len / 90)}"/></svg><span class="tm">${S.focus.len}:00</span><span class="st">Minuten</span></div>
    <div class="chips" style="justify-content:center;margin-top:8px">${[5, 15, 25, 45, 60, 90].map((m) => `<button class="chip ${m === S.focus.len ? 'on' : ''}" data-len="${m}">${m}</button>`).join('')}</div>
    <button class="btn p w" id="fStart" style="margin-top:20px">${ico('i-play')}Beginnen</button>
    <p class="quote">„${q}“</p>
    <div class="card"><div class="row"><span><span class="lbl">Heute</span><b class="serif" style="font-size:28px">${today} min</b></span><span style="text-align:right"><span class="lbl">Sitzungen</span><b class="serif" style="font-size:28px">${n}</b></span></div>
    <p class="small mut" style="margin-top:8px">Verlässt du die App während einer Sitzung, endet sie. Das ist Absicht.</p></div>` : `
    <div class="veil"><div class="breath" id="br"></div><span class="st" id="brT" style="bottom:auto">Bereit</span></div>
    <p class="quote" id="brC" style="margin-top:6px">4 Sekunden ein · 4 halten · 6 aus</p>
    <button class="btn p w" id="bStart" style="margin-top:20px">${ico('i-play')}Atmen</button>`);
  b.onclick = (e) => {
    const m = e.target.closest('[data-mode]'), l = e.target.closest('[data-len]');
    if (m) { stopBreath(); fokMode = m.dataset.mode; rerender(); }
    if (l) { S.focus.len = +l.dataset.len; save(); rerender(); vib(5); }
    if (e.target.closest('#fStart')) startFocus(S.focus.len);
    if (e.target.closest('#bStart')) { BR.on ? stopBreath() : startBreath(); }
  };
};
let wakeLock = null;
function startFocus(min) {
  let el = $('#frun'); if (!el) { el = document.createElement('div'); el.id = 'frun'; el.className = 'focusrun'; document.body.appendChild(el); }
  el.innerHTML = `<span class="hint">Stille</span><span class="tm tnum" id="frT">${min}:00</span><button class="btn" id="frStop" style="background:rgba(255,255,255,.06);color:#8a8378">${ico('i-stop')}Beenden</button><span class="hint" style="max-width:260px;text-align:center;line-height:1.6">Bleib hier. Wer die App verlässt, bricht die Sitzung ab.</span>`;
  el.classList.add('on'); Object.assign(FR, { on: true, min, end: Date.now() + min * 60000, start: Date.now() });
  history.pushState({ focus: 1 }, '');
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => (wakeLock = w)).catch(() => {}); } catch (e) {}
  $('#frStop').onclick = () => history.back();
  beep(392, 1.2, 0.06);
  clearInterval(FR.iv); FR.iv = setInterval(() => {
    const r = Math.max(0, FR.end - Date.now()); $('#frT').textContent = Math.floor(r / 60000) + ':' + pad(Math.floor(r / 1000) % 60);
    if (r <= 0) { endFocus(true); history.back(); }
  }, 250);
}
function endFocus(ok, msg) {
  if (!FR.on) return; FR.on = false; clearInterval(FR.iv); $('#frun').classList.remove('on');
  try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null;
  const done = Math.floor((Date.now() - FR.start) / 60000);
  if (ok) { S.focus.sessions.push({ d: dk(), t: Date.now(), min: FR.min, ok: true }); chime(); toast(FR.min + ' Minuten Stille – gut gemacht'); }
  else { if (done >= 1) S.focus.sessions.push({ d: dk(), t: Date.now(), min: done, ok: true }); toast((msg || 'Unterbrochen') + (done >= 1 ? ' – ' + done + ' min gezählt' : '')); }
  save(); rerender(); refresh();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && FR.on) { endFocus(false, 'Unterbrochen'); history.back(); } });
const BR = { on: false, t: 0, n: 0 };
function startBreath() {
  BR.on = true; BR.n = 0; const br = $('#br'), tx = $('#brT'), c = $('#brC'); $('#bStart').innerHTML = ico('i-stop') + 'Stopp';
  const step = (i) => {
    if (!BR.on) return; const ph = [['Einatmen', 4, 1.7], ['Halten', 4, 1.7], ['Ausatmen', 6, 1]][i];
    tx.textContent = ph[0]; br.style.transitionDuration = ph[1] + 's'; br.style.transform = `scale(${ph[2]})`;
    if (i === 0) beep(330, 0.6, 0.04); if (i === 2) { BR.n++; c.textContent = BR.n + (BR.n === 1 ? ' Atemzug' : ' Atemzüge'); }
    BR.t = setTimeout(() => step((i + 1) % 3), ph[1] * 1000);
  };
  step(0);
}
function stopBreath() { if (!BR.on) return; BR.on = false; clearTimeout(BR.t); if (BR.n >= 3) { S.focus.sessions.push({ d: dk(), t: Date.now(), min: Math.round(BR.n * 14 / 60), ok: true }); save(); } const br = $('#br'); if (br) { br.style.transform = ''; $('#brT').textContent = 'Bereit'; $('#bStart').innerHTML = ico('i-play') + 'Atmen'; } }

/* ---------- Training ---------- */
const IV = { on: false };
RENDER.training = (b) => {
  const iv = S.train.iv, d = dk(), today = S.train.log.filter((s) => s.d === d);
  const exs = [...new Set(S.train.log.map((s) => s.ex))];
  const pr = {}; S.train.log.forEach((s) => { if (s.kg && (!pr[s.ex] || s.kg > pr[s.ex])) pr[s.ex] = s.kg; });
  b.innerHTML = `
  <div class="iv rest" id="ivBox"><div class="big" id="ivT">${pad(iv.work)}</div><div class="ivphase" id="ivP">${iv.rounds} Runden · ${Math.round(iv.rounds * (iv.work + iv.rest) / 60)} min</div></div>
  <div class="steps">${[['work', 'Arbeit', 5], ['rest', 'Pause', 5], ['rounds', 'Runden', 1]].map(([k, l, st]) => `<div class="stp"><small>${l}</small><b>${iv[k]}${k === 'rounds' ? '' : 's'}</b><div class="row"><button data-st="${k}" data-v="${-st}">−</button><button data-st="${k}" data-v="${st}">+</button></div></div>`).join('')}</div>
  <button class="btn p w" id="ivGo" style="margin-top:12px">${ico('i-play')}START</button>
  <div class="card"><span class="lbl" style="letter-spacing:.14em;text-transform:uppercase">Satz eintragen</span>
    <input id="tEx" list="exl" placeholder="Übung, z. B. Kniebeuge" value="${esc(today.length ? today[today.length - 1].ex : '')}"><datalist id="exl">${['Kniebeuge', 'Liegestütz', 'Klimmzug', 'Kreuzheben', 'Bankdrücken', 'Plank', 'Laufen', ...exs].filter((v, i, a) => a.indexOf(v) === i).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <div class="row" style="margin-top:10px"><input id="tS" type="number" inputmode="numeric" placeholder="Sätze" value="3"><input id="tR" type="number" inputmode="numeric" placeholder="Wdh." value="10"><input id="tKg" type="number" inputmode="decimal" placeholder="kg"></div>
    <button class="btn w" id="tAdd" style="margin-top:10px">${ico('i-plus')}Eintragen</button></div>
  <div class="card"><span class="lbl" style="letter-spacing:.14em;text-transform:uppercase">Heute</span>
    ${today.length ? today.map((s) => `<div class="li"><span class="m"><b>${esc(s.ex)}</b><small>${s.sets} × ${s.reps}${s.kg ? ' · ' + num(s.kg, 1) + ' kg' : ''}</small></span><button class="x" data-tdel="${s.id}" aria-label="Löschen">${ico('i-x')}</button></div>`).join('') : '<p class="empty">Noch nichts. Ein Satz zählt schon.</p>'}</div>
  ${Object.keys(pr).length ? `<div class="card"><span class="lbl" style="letter-spacing:.14em;text-transform:uppercase">Rekorde</span>${Object.entries(pr).sort((a, b) => b[1] - a[1]).map(([e, k]) => `<div class="pr"><span>${esc(e)}</span><b>${num(k, 1)} kg</b></div>`).join('')}</div>` : ''}`;
  b.onclick = (e) => {
    const st = e.target.closest('[data-st]'), del = e.target.closest('[data-tdel]');
    if (st && !IV.on) { const k = st.dataset.st, lim = k === 'rounds' ? [1, 40] : [5, 600]; iv[k] = clamp(iv[k] + +st.dataset.v, lim[0], lim[1]); save(); rerenderKeep(); vib(4); }
    if (e.target.closest('#ivGo')) IV.on ? stopIv(true) : startIv();
    if (e.target.closest('#tAdd')) {
      const ex = $('#tEx').value.trim(); if (!ex) return $('#tEx').focus();
      S.train.log.push({ id: uid(), d: dk(), t: Date.now(), ex, sets: +$('#tS').value || 1, reps: +$('#tR').value || 1, kg: parseFloat(($('#tKg').value || '').replace(',', '.')) || 0 });
      save(); vib(12); beep(440, 0.1); toast('Eingetragen'); rerenderKeep();
    }
    if (del) { S.train.log = S.train.log.filter((s) => s.id !== del.dataset.tdel); save(); rerenderKeep(); }
  };
};
function startIv() {
  const iv = S.train.iv; Object.assign(IV, { on: true, r: 1, ph: 'work', end: Date.now() + iv.work * 1000, last: -1 });
  $('#ivGo').innerHTML = ico('i-stop') + 'STOPP'; beep(880, 0.25, 0.12, 'square');
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => (wakeLock = w)).catch(() => {}); } catch (e) {}
  clearInterval(IV.iv); IV.iv = setInterval(() => {
    const box = $('#ivBox'); if (!box) return stopIv();
    let left = Math.ceil((IV.end - Date.now()) / 1000);
    if (left <= 0) {
      if (IV.ph === 'work') { if (IV.r >= iv.rounds) return stopIv(true, true); IV.ph = 'rest'; IV.end = Date.now() + iv.rest * 1000; beep(440, 0.35, 0.12, 'square'); }
      else { IV.ph = 'work'; IV.r++; IV.end = Date.now() + iv.work * 1000; beep(880, 0.35, 0.12, 'square'); }
      vib(80); left = Math.ceil((IV.end - Date.now()) / 1000);
    } else if (left <= 3 && left !== IV.last) beep(660, 0.08, 0.08, 'square');
    IV.last = left;
    box.className = 'iv ' + IV.ph; $('#ivT').textContent = pad(left);
    $('#ivP').textContent = (IV.ph === 'work' ? 'Arbeit' : 'Pause') + ' · Runde ' + IV.r + ' / ' + iv.rounds;
  }, 100);
}
function stopIv(manual, finished) {
  if (!IV.on) return; IV.on = false; clearInterval(IV.iv);
  try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null;
  if (finished) { const iv = S.train.iv; S.train.log.push({ id: uid(), d: dk(), t: Date.now(), ex: 'Intervalle', sets: iv.rounds, reps: iv.work, kg: 0 }); save(); chime(); toast('Geschafft – ' + iv.rounds + ' Runden'); }
  if (manual) rerenderKeep();
}

/* ---------- Schlaf ---------- */
const STARS = Array.from({ length: 60 }, (_, i) => [((i * 97) % 390), ((i * 53) % 130) + 4, ((i * 7) % 10) / 10 * 1.2 + 0.3]);
let slQ = 4;
RENDER.schlaf = (b) => {
  const d = dk(), e = S.sleep.log[d], prev = Object.values(S.sleep.log).slice(-1)[0] || { bed: '23:00', wake: S.sleep.wake };
  const h = V.sleep(); const ds = daysBack(7).map(dk), vals = ds.map((x) => V.sleep(x) || 0);
  slQ = e ? e.q : slQ;
  const pts = vals.map((v, i) => [20 + i * 58, 120 - clamp(v / 10, 0, 1) * 90]);
  let path = `M0 130 L${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; path += ` C${x0 + 29} ${y0} ${x1 - 29} ${y1} ${x1} ${y1}`; } path += ' L390 130 Z';
  const wk = hm(S.sleep.wake);
  b.innerHTML = `
  <div class="nightsky"><svg viewBox="0 0 390 170" preserveAspectRatio="xMidYMid slice">${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.3 + r / 2}"/>`).join('')}
    <circle cx="300" cy="58" r="30" fill="#e8ebff"/><circle cx="312" cy="50" r="27" fill="#0a0c22"/>
    <circle cx="250" cy="40" r="9" fill="#c9cffd" opacity=".85"/><path d="M0 150 C80 130 160 140 230 152 S340 136 390 146 V170 H0Z" fill="#14173a"/></svg></div>
  <div class="slv"><b class="tnum">${h == null ? '–' : num(h, 1) + ' h'}</b><span>${h == null ? 'Wie war die letzte Nacht?' : 'letzte Nacht · ' + '★'.repeat(e.q)}</span></div>
  <div class="card"><div class="row"><label><span class="lbl">Eingeschlafen</span><input type="time" id="sB" value="${e ? e.bed : prev.bed}"></label><label><span class="lbl">Aufgewacht</span><input type="time" id="sW" value="${e ? e.wake : prev.wake}"></label></div>
    <span class="lbl" style="margin-top:12px;text-align:center">Wie erholt?</span><div class="stars">${[1, 2, 3, 4, 5].map((q) => `<button data-q="${q}" class="${q <= slQ ? 'on' : ''}">★</button>`).join('')}</div>
    <button class="btn p w" id="sSave" style="margin-top:10px">${e ? 'Aktualisieren' : 'Nacht speichern'}</button></div>
  <div class="card"><div class="row"><b style="font-weight:500">7 Nächte</b><span class="small mut" style="text-align:right">Ziel 7–9 h</span></div>
    <svg viewBox="0 0 390 150" style="width:100%;margin-top:6px"><line x1="0" x2="390" y1="${120 - 0.7 * 90}" y2="${120 - 0.7 * 90}" stroke="#c9cffd" stroke-opacity=".25" stroke-dasharray="4 5"/><path d="${path}" fill="rgba(201,207,253,.18)" stroke="#c9cffd" stroke-width="1.5"/>${pts.map(([x, y], i) => `<text x="${x}" y="146" fill="#7c80a8" font-size="12" text-anchor="middle">${WD[daysBack(7)[i].getDay()]}</text>${vals[i] ? `<text x="${x}" y="${y - 8}" fill="#c9cffd" font-size="11" text-anchor="middle">${num(vals[i], 1)}</text>` : ''}`).join('')}</svg></div>
  <div class="card"><div class="row"><b style="font-weight:500">Wann ins Bett?</b><input type="time" id="sWk" value="${S.sleep.wake}" style="max-width:120px;flex:none"></div>
    <p class="small mut" style="margin-top:6px">Für den Wecker oben – in ganzen 90-Minuten-Zyklen, plus 15 Minuten zum Einschlafen.</p>
    <div class="cyc">${[6, 5, 4].map((c) => `<div><b class="tnum">${fmtMin(wk - c * 90 - 15)}</b><small>${c} Zyklen · ${num(c * 1.5, 1)} h</small></div>`).join('')}</div></div>`;
  b.onclick = (ev) => {
    const q = ev.target.closest('[data-q]');
    if (q) { slQ = +q.dataset.q; $$('.stars button', b).forEach((x) => x.classList.toggle('on', +x.dataset.q <= slQ)); vib(5); }
    if (ev.target.closest('#sSave')) { S.sleep.log[d] = { bed: $('#sB').value, wake: $('#sW').value, q: slQ }; save(); toast('Nacht gespeichert'); beep(392, 0.4, 0.06); rerenderKeep(); }
  };
  $('#sWk', b).onchange = (ev) => { S.sleep.wake = ev.target.value || '07:00'; save(); rerenderKeep(); };
};

/* ---------- Budget ---------- */
const CATS = [['Essen', '#c8a165'], ['Wohnen', '#8a9bb0'], ['Unterwegs', '#7fa37a'], ['Freizeit', '#c97a5a'], ['Abos', '#9b84c4'], ['Sonstiges', '#6f747a']];
let bCat = 'Essen';
RENDER.budget = (b) => {
  const now = new Date(), m = dk().slice(0, 7), items = S.budget.items.filter((i) => i.d.slice(0, 7) === m).sort((a, c) => c.t - a.t);
  const spent = items.reduce((a, c) => a + c.amt, 0), left = S.budget.month - spent;
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), daysLeft = dim - now.getDate() + 1, perDay = left / daysLeft;
  const byCat = CATS.map(([c, col]) => [c, col, items.filter((i) => i.cat === c).reduce((a, x) => a + x.amt, 0)]).filter((x) => x[2] > 0);
  let lastDay = '';
  b.innerHTML = `
  <div class="ledger"><div class="seal">${ico('t-budget')}</div><small>Übrig im ${MON[now.getMonth()]}</small><b class="tnum" style="${left < 0 ? 'color:#e0583c' : ''}">${eur(left)}</b>
    <span class="small mut mono">${eur(spent)} von ${eur(S.budget.month)} · ${left > 0 ? eur(perDay) + ' pro Tag' : 'Budget überschritten'}</span></div>
  ${byCat.length ? `<div class="catbar">${byCat.map(([c, col, v]) => `<i style="width:${v / Math.max(spent, S.budget.month) * 100}%;background:${col}" title="${c}"></i>`).join('')}</div><div class="legend">${byCat.map(([c, col, v]) => `<span style="--c:${col}">${c} ${eur(v)}</span>`).join('')}</div>` : ''}
  <div class="card"><span class="lbl">Neue Ausgabe</span><div class="row"><input id="bAmt" class="mono" inputmode="decimal" placeholder="0,00 €" style="font-size:22px;flex:1.2"><input id="bNote" placeholder="Notiz"></div>
    <div class="chips" style="margin-top:10px">${CATS.map(([c]) => `<button class="chip ${c === bCat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
    <button class="btn p w" id="bAdd" style="margin-top:12px">${ico('i-plus')}Hinzufügen</button></div>
  <div class="card"><span class="lbl">Buchungen</span>${items.length ? items.map((i) => { const day = i.d === lastDay ? '' : `<p class="small mut" style="margin:10px 2px 0">${new Date(i.d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}</p>`; lastDay = i.d; return day + `<div class="li"><span style="width:8px;height:8px;border-radius:2px;background:${(CATS.find((c) => c[0] === i.cat) || CATS[5])[1]}"></span><span class="m"><b>${esc(i.note || i.cat)}</b><small>${i.cat}</small></span><span class="amt2">−${eur(i.amt)}</span><button class="x" data-bdel="${i.id}" aria-label="Löschen">${ico('i-x')}</button></div>`; }).join('') : '<p class="empty">Noch keine Ausgaben in diesem Monat.</p>'}</div>
  <div class="card"><span class="lbl">Monatsbudget</span><div class="row"><input id="bMon" class="mono" inputmode="decimal" value="${S.budget.month}"><button class="btn" id="bSet" style="flex:none">Setzen</button></div></div>`;
  b.onclick = (e) => {
    const c = e.target.closest('[data-cat]'), del = e.target.closest('[data-bdel]');
    if (c) { bCat = c.dataset.cat; $$('[data-cat]', b).forEach((x) => x.classList.toggle('on', x === c)); }
    if (e.target.closest('#bAdd')) {
      const v = parseFloat(($('#bAmt').value || '').replace(/[^\d,.-]/g, '').replace(',', '.'));
      if (!(v > 0)) return $('#bAmt').focus();
      const it = { id: uid(), d: dk(), t: Date.now(), amt: Math.round(v * 100) / 100, cat: bCat, note: $('#bNote').value.trim() };
      S.budget.items.push(it); save(); vib(12); beep(300, 0.12, 0.08, 'triangle'); rerenderKeep();
      toast('−' + eur(it.amt) + ' · ' + it.cat, () => { S.budget.items = S.budget.items.filter((x) => x.id !== it.id); save(); rerenderKeep(); });
    }
    if (del) { const it = S.budget.items.find((x) => x.id === del.dataset.bdel); S.budget.items = S.budget.items.filter((x) => x !== it); save(); rerenderKeep(); toast('Gelöscht', () => { S.budget.items.push(it); save(); rerenderKeep(); }); }
    if (e.target.closest('#bSet')) { const v = parseFloat($('#bMon').value.replace(',', '.')); if (v > 0) { S.budget.month = v; save(); rerenderKeep(); toast('Budget gesetzt'); } }
  };
  $('#bAmt', b).onkeydown = (e) => { if (e.key === 'Enter') $('#bAdd').click(); };
};

/* ---------- Aufgaben ---------- */
let tList = 'a';
RENDER.aufgaben = (b) => {
  const L = S.tasks[tList], open = L.filter((t) => !t.done), done = L.filter((t) => t.done);
  const item = (t) => `<div class="li ${t.done ? 'done' : ''}" data-tid="${t.id}"><span class="ck">${ico('i-check')}</span><span class="m"><b>${esc(t.t)}</b></span><button class="x" data-xdel="${t.id}" aria-label="Löschen">${ico('i-x')}</button></div>`;
  b.innerHTML = `
  <svg class="crest" viewBox="0 0 58 66"><path d="M4 6 L29 2 L54 6 V30 C54 48 42 58 29 64 C16 58 4 48 4 30Z" fill="rgba(143,179,160,.1)" stroke="#8fb3a0" stroke-width="1.4"/><path d="M24 17 A14 14 0 0 1 24 45 A18 18 0 0 0 24 17Z" fill="#8fb3a0"/></svg>
  <div class="seg">${[['a', 'Aufgaben'], ['e', 'Einkauf']].map(([k, l]) => `<button class="${k === tList ? 'on' : ''}" data-list="${k}">${l} ${S.tasks[k].filter((t) => !t.done).length || ''}</button>`).join('')}</div>
  <div class="row" style="margin-top:14px"><input id="taskIn" placeholder="${tList === 'a' ? 'Neue Aufgabe' : 'Was fehlt?'}" enterkeyhint="done"><button class="btn p" id="tkAdd" style="flex:none;width:50px;padding:0" aria-label="Hinzufügen">${ico('i-plus')}</button></div>
  <div class="card">${open.length ? open.map(item).join('') : `<p class="empty">${tList === 'a' ? 'Alles erledigt.' : 'Die Liste ist leer.'}</p>`}</div>
  ${done.length ? `<div class="card">${done.map(item).join('')}<button class="btn w" id="tkClr" style="margin-top:10px;height:42px;font-size:14px">Erledigte entfernen (${done.length})</button></div>` : ''}`;
  const add = () => { const v = $('#taskIn').value.trim(); if (!v) return; v.split(/\s*[,;]\s*/).filter(Boolean).forEach((t) => L.unshift({ id: uid(), t, done: false })); save(); vib(8); rerenderKeep(); $('#taskIn').focus(); };
  b.onclick = (e) => {
    const l = e.target.closest('[data-list]'), del = e.target.closest('[data-xdel]'), it = e.target.closest('[data-tid]');
    if (l) { tList = l.dataset.list; rerender(); return; }
    if (e.target.closest('#tkAdd')) return add();
    if (e.target.closest('#tkClr')) { const keep = done; S.tasks[tList] = open; save(); rerenderKeep(); toast(keep.length + ' entfernt', () => { S.tasks[tList] = S.tasks[tList].concat(keep); save(); rerenderKeep(); }); return; }
    if (del) { const i = L.findIndex((t) => t.id === del.dataset.xdel); const [x] = L.splice(i, 1); save(); rerenderKeep(); toast('Gelöscht', () => { L.splice(i, 0, x); save(); rerenderKeep(); }); return; }
    if (it) { const t = L.find((x) => x.id === it.dataset.tid); t.done = !t.done; save(); vib(t.done ? 15 : 5); if (t.done) beep(700, 0.12, 0.06); it.classList.toggle('done', t.done); setTimeout(rerenderKeep, 350); }
  };
  $('#taskIn', b).onkeydown = (e) => { if (e.key === 'Enter') add(); };
};

/* ---------- Tagebuch ---------- */
const PROMPTS = ['Was hat dich heute überrascht?', 'Wofür bist du heute dankbar?', 'Was war heute leichter als gedacht?', 'Welcher Moment soll bleiben?', 'Was würdest du morgen anders machen?', 'Wen hast du heute gern gesehen?', 'Was hat dir heute Kraft gegeben?', 'Was hast du heute gelernt?', 'Worauf freust du dich?', 'Was darf heute liegen bleiben?'];
const MOODS = [['Schwer', 0.12], ['Müde', 0.25], ['Ruhig', 0.45], ['Gut', 0.7], ['Hell', 1]];
let jQ = '';
RENDER.tagebuch = (b) => {
  const d = dk(), e = S.journal[d] || { txt: '', mood: 0 };
  const idx = Math.floor(Date.now() / 864e5) % PROMPTS.length;
  const past = Object.entries(S.journal).filter(([k, v]) => k !== d && v.txt.trim()).sort((a, c) => (a[0] < c[0] ? 1 : -1));
  const back = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return S.journal[dk(x)]; };
  const memo = back(7) ? ['Vor einer Woche', back(7)] : back(30) ? ['Vor einem Monat', back(30)] : null;
  b.innerHTML = `
  <div class="glow"><p>${PROMPTS[idx]}</p></div>
  <div class="moods" style="margin-top:16px">${MOODS.map(([l, o], i) => `<button class="${e.mood === i + 1 ? 'on' : ''}" data-mood="${i + 1}" style="--o:${o}"><i></i>${l}</button>`).join('')}</div>
  <textarea id="jTxt" style="margin-top:12px" placeholder="Schreib, was dir einfällt …">${esc(e.txt)}</textarea>
  <p class="small mut" id="jSaved" style="text-align:right;margin-top:6px">${e.txt ? 'Gespeichert' : 'Wird automatisch gespeichert'}</p>
  ${memo ? `<div class="card"><span class="lbl" style="color:#5fb8ff">${memo[0]}</span><p style="font-family:var(--serif);font-size:18px;color:#cfe6ff;white-space:pre-wrap">${esc(memo[1].txt.slice(0, 220))}</p></div>` : ''}
  <div class="card"><div class="row"><b style="font-weight:500">Frühere Einträge</b><span class="small mut" style="text-align:right">${past.length}</span></div>
    ${past.length > 3 ? `<input id="jQ" placeholder="Suchen" value="${esc(jQ)}" style="margin-top:10px">` : ''}
    <div id="jList"></div></div>`;
  const list = () => { const q = jQ.toLowerCase(); const r = past.filter(([, v]) => !q || v.txt.toLowerCase().includes(q)); $('#jList', b).innerHTML = r.length ? r.slice(0, 60).map(([k, v]) => `<div class="ent"><small>${new Date(k + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}${v.mood ? ' · ' + MOODS[v.mood - 1][0] : ''}</small><p>${esc(v.txt)}</p></div>`).join('') : `<p class="empty">${q ? 'Nichts gefunden.' : 'Hier sammeln sich deine Tage.'}</p>`; };
  list();
  let t = 0; const put = () => { S.journal[d] = Object.assign(S.journal[d] || { mood: 0 }, { txt: $('#jTxt').value, t: Date.now() }); save(); $('#jSaved').textContent = 'Gespeichert'; };
  $('#jTxt', b).oninput = () => { $('#jSaved').textContent = '…'; clearTimeout(t); t = setTimeout(put, 500); };
  $('#jTxt', b).onblur = put;
  const qi = $('#jQ', b); if (qi) qi.oninput = () => { jQ = qi.value; list(); };
  b.onclick = (ev) => { const m = ev.target.closest('[data-mood]'); if (m) { S.journal[d] = Object.assign(S.journal[d] || { txt: '' }, { mood: +m.dataset.mood, txt: $('#jTxt').value }); save(); $$('[data-mood]', b).forEach((x) => x.classList.toggle('on', x === m)); vib(6); } };
};

/* ---------- Einstellungen ---------- */
function openSheet(html) { $('#shBody').innerHTML = html; $('#sheet').classList.add('on'); history.pushState({ sheet: 1 }, ''); }
function closeSheet(fromPop) { $('#sheet').classList.remove('on'); if (!fromPop) history.back(); renderHeute(); }
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
$('#openSet').onclick = () => {
  openSheet(`<h3>Einstellungen</h3>
  <div class="fld"><span class="lbl">Dein Name</span><input id="sName" value="${esc(S.name)}" placeholder="Optional"></div>
  <div class="sw"><span>Töne</span><button class="tg2 ${S.sound ? 'on' : ''}" id="sSnd" aria-label="Töne"></button></div>
  <div class="sw"><span>Daten sichern</span><button class="btn" id="sExp" style="height:40px">Exportieren</button></div>
  <div class="sw"><span>Daten laden</span><label class="btn" style="height:40px">Importieren<input type="file" id="sImp" accept="application/json" hidden></label></div>
  <div class="sw" style="border:0"><span class="mut">Alles löschen</span><button class="btn" id="sDel" style="height:40px;color:#e0583c">Zurücksetzen</button></div>
  <p class="small mut" style="margin-top:14px">Deine Daten bleiben nur auf diesem Gerät. Nichts wird hochgeladen.</p>`);
  $('#sName').oninput = (e) => { S.name = e.target.value.trim().slice(0, 30); save(); };
  $('#sSnd').onclick = (e) => { S.sound = !S.sound; save(); e.currentTarget.classList.toggle('on', S.sound); };
  $('#sExp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = 'khara-daten-' + dk() + '.json'; a.click(); };
  $('#sImp').onchange = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { const o = JSON.parse(t); if (!o || o.v !== 1) throw 0; if (!confirm('Aktuelle Daten durch die Datei ersetzen?')) return; S = Object.assign(DEF(), o); save(); toast('Daten geladen'); closeSheet(); } catch (er) { toast('Datei passt nicht'); } }); };
  $('#sDel').onclick = () => { if (confirm('Wirklich alle Daten der Werkzeuge löschen? Der Spielstand der Saga bleibt.')) { S = DEF(); save(); toast('Zurückgesetzt'); closeSheet(); } };
};

/* Start */
renderHeute();
setInterval(() => { if (!cur && $('#tab-heute').classList.contains('on')) renderSky(); }, 60000);
const deep = new URLSearchParams(location.search).get('tool'); if (deep && T[deep]) openTool(deep);
