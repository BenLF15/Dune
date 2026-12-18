// Oberfläche, Spielablauf, Kabine, Taschen und Pokale.
import * as THREE from 'three';
import { createGame } from './game.js';
import { makePlayer } from './player.js';
import { level, CUPS, cupOf, clubOf } from './levels.js';
import { S, save, reset, ITEMS, CATS, RAR, owns, totalStars, find } from './store.js';
import { initAudio, sfx, vib, setSound } from './audio.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ico = (id) => `<svg class="i"><use href="#${id}"/></svg>`;
const fmt = (n) => n.toLocaleString('de-DE');

const game = createGame($('#gl'), $('#trail'), { onResult, onPasses, onTouch: () => hideHint(), locker: renderLocker });

/* ---------- Bildschirme ---------- */
let screen = 'home';
function show(id) {
  screen = id; $$('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
  $('#nav').classList.toggle('on', ['home', 'map', 'locker', 'bags', 'cups'].includes(id));
  $$('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.go === id));
  game.setMode(id === 'locker' ? 'locker' : id === 'play' ? 'play' : 'menu');
  if (id !== 'play' && id !== 'locker') game.menu(S.look);
  if (id === 'locker') openLocker();
  ({ home: renderHome, map: renderMap, bags: renderBags, cups: renderCups })[id]?.();
  renderTop();
}
$('#nav').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { initAudio(); sfx.click(); show(b.dataset.go); } });
function renderTop() { $$('.coins b').forEach((e) => (e.textContent = fmt(S.coins))); $$('.stars b').forEach((e) => (e.textContent = fmt(totalStars()))); $('#nav [data-go=bags] i').textContent = S.bags || ''; $('#nav [data-go=bags] i').style.display = S.bags ? '' : 'none'; }

/* ---------- Start ---------- */
function renderHome() {
  const cup = cupOf(S.level), L = level(S.level);
  $('#hCup').textContent = cup.name;
  $('#hLvl').textContent = L.match ? 'Spieltag gegen ' + L.club[0] : 'Level ' + S.level;
  const p = cup.to < 99999 ? (S.level - cup.from) / (cup.to - cup.from + 1) : 0.5;
  $('#hProg').style.width = Math.max(4, p * 100) + '%';
  $('#hBag').innerHTML = S.bags ? `${ico('bag')}<span><b>${S.bags} ${S.bags === 1 ? 'Tasche' : 'Taschen'}</b> bereit zum Öffnen</span>` : `${ico('bag')}<span>Nächste Tasche in <b>${5 - S.bagStep} ${5 - S.bagStep === 1 ? 'Level' : 'Leveln'}</b></span><span class="pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < S.bagStep ? 'on' : ''}"></i>`).join('')}</span>`;
}
$('#bPlay').onclick = () => { initAudio(); sfx.click(); start(S.level); };
$('#hBag').onclick = () => { sfx.click(); show('bags'); };

/* ---------- Karriere-Weg ---------- */
function renderMap() {
  const cur = S.level, from = Math.max(1, cur - 14), to = cur + 30, wrap = $('#path');
  let h = '';
  for (let n = to; n >= from; n--) {
    const L = level(n), x = Math.sin(n * 0.9) * 28, st = S.stars[n] || 0, done = n < cur, now = n === cur;
    const cupStart = CUPS.find((c) => c.from === n);
    h += `<div class="node ${done ? 'done' : now ? 'now' : 'lock'} ${L.match ? 'match' : ''}" style="--x:${x}%" data-n="${n}">
      <button ${n > cur ? 'disabled' : ''}>${L.match ? ico('cup') : `<b>${n}</b>`}</button>
      ${done ? `<span class="st">${[1, 2, 3].map((i) => `<i class="${i <= st ? 'on' : ''}">★</i>`).join('')}</span>` : ''}
      ${L.match ? `<span class="lab">${L.club[0]}</span>` : ''}${now ? `<span class="me">${ico('play')}</span>` : ''}</div>`;
    if (cupStart) h += `<div class="cupband"><span>${cupStart.name}</span></div>`;
  }
  wrap.innerHTML = h;
  requestAnimationFrame(() => { const n = $('.node.now', wrap); n && n.scrollIntoView({ block: 'center' }); });
}
$('#path').addEventListener('click', (e) => { const n = e.target.closest('.node:not(.lock)'); if (n) { initAudio(); sfx.click(); start(+n.dataset.n); } });

/* ---------- Spielablauf ---------- */
let R = null;
function start(n) {
  const L = level(n); R = { n, L, sc: 0, goals: 0, tries: 0, shots: 0, bonus: [], busy: false };
  game.setClub(L.club); show('play');
  $('#hudLvl').textContent = L.match ? 'Spieltag' : 'Level ' + n;
  $('#score').style.display = L.match ? '' : 'none';
  $('#play .hud .pill').style.display = L.match ? 'none' : '';
  $('#score .a').textContent = 'Du'; $('#score .b').textContent = L.club[0]; $('#score .bc').style.background = L.club[1];
  loadScene(); updScore();
}
function loadScene() {
  const sit = R.L.scenes[R.sc]; R.busy = false;
  game.play(sit, { look: S.look, club: R.L.club });
  if (R.L.match) banner(`Chance ${R.sc + 1} von ${R.L.scenes.length}`, 'sub');
  setTimeout(() => tutorial(), 500);
}
function updScore() { $('#score .s').textContent = `${R.goals} : ${Math.max(0, R.sc - R.goals)}`; }
function onPasses(p, need) {
  const o = $('#obj');
  if (!need) { o.innerHTML = `${ico('ball')}Triff ins Tor`; o.classList.remove('ok'); return; }
  o.innerHTML = `${ico('pass')}Pass ${Math.min(p, need)}/${need}` + (p >= need ? ' · Jetzt schießen' : ''); o.classList.toggle('ok', p >= need);
  if (p > 0) { sfx.pop(); if (p >= need) setTimeout(tutorial, 300); }
}
function onResult(r) {
  if (!R || R.busy) return; R.busy = true; R.shots++;
  const sit = R.L.scenes[R.sc], passOk = game.st.passes >= sit.need;
  let kind = r.kind, text = r.text;
  if (kind === 'goal' && !passOk) { kind = 'nopass'; text = 'Erst passen!'; }
  banner(text, kind === 'goal' ? 'goal' : 'bad');
  if (kind === 'goal') { if (r.corner) R.bonus.push(['Lattenkreuz', 15]); if (r.curve) R.bonus.push(['Mit Effet', 10]); }
  else sfx.fail();
  if (R.L.match) {
    if (kind === 'goal') R.goals++;
    R.sc++; setTimeout(updScore, 600);
    const left = R.L.scenes.length - R.sc;
    if (R.goals >= R.L.need || R.goals + left < R.L.need || left === 0) return setTimeout(() => (R.goals >= R.L.need ? win() : lose()), 2100);
    return setTimeout(loadScene, 1900);
  }
  if (kind === 'goal') return setTimeout(win, 1900);
  R.tries++; setTimeout(() => { R.busy = false; game.play(sit, { look: S.look, club: R.L.club }); setTimeout(tutorial, 400); }, 1500);
}
function win() {
  const n = R.n, stars = R.L.match ? (R.goals >= 3 ? 3 : 2) : R.tries === 0 ? 3 : R.tries <= 2 ? 2 : 1;
  const first = n === S.level, base = R.L.match ? 120 : 25 + Math.min(40, Math.floor(n / 5) * 2);
  let coins = (first ? base : Math.round(base / 3)) + R.bonus.reduce((a, b) => a + b[1], 0);
  S.stars[n] = Math.max(S.stars[n] || 0, stars); S.coins += coins;
  let gotBag = false, prize = null;
  if (first) {
    S.level = n + 1; S.bagStep++; if (S.bagStep >= 5) { S.bagStep = 0; S.bags++; gotBag = true; }
    if (R.L.match) { S.bags++; gotBag = true; }
    const cup = CUPS.find((c) => c.to === n); if (cup && !S.cups[cup.name]) { S.cups[cup.name] = 1; const [cat, id] = cup.prize; if (!owns(cat, id)) { S.owned[cat].push(id); prize = find(cat, id); } }
  }
  save();
  $('#rT').textContent = R.L.match ? 'Sieg!' : 'Level geschafft';
  $('#rS').innerHTML = [1, 2, 3].map((i) => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * 0.18}s">★</i>`).join('');
  $('#rB').innerHTML = (R.L.match ? `<p class="fin">Endstand ${R.goals} : ${R.sc - R.goals}</p>` : '') + R.bonus.map((b) => `<p><span>${b[0]}</span><b>+${b[1]}</b></p>`).join('') +
    `<p class="tot"><span>Münzen</span><b>${ico('coin')}+${coins}</b></p>` + (gotBag ? `<p class="gift">${ico('bag')}Neue Tasche bekommen</p>` : '') + (prize ? `<p class="gift">${ico('cup')}Pokal gewonnen: ${prize.name}</p>` : '');
  $('#rNext').style.display = ''; $('#rRetry').style.display = 'none';
  modal('#res', true); sfx.coin(); vib([20, 50, 20]);
}
function lose() {
  $('#rT').textContent = 'Niederlage';
  $('#rS').innerHTML = '';
  $('#rB').innerHTML = `<p class="fin">Endstand ${R.goals} : ${R.sc - R.goals}</p><p class="muted">Du brauchst ${R.L.need} Tore. Versuch es nochmal.</p>`;
  $('#rNext').style.display = 'none'; $('#rRetry').style.display = '';
  modal('#res', true);
}
$('#rNext').onclick = () => { sfx.click(); modal('#res', false); start(Math.min(S.level, R.n + 1)); };
$('#rRetry').onclick = () => { sfx.click(); modal('#res', false); start(R.n); };
$('#rHome').onclick = () => { sfx.click(); modal('#res', false); show('home'); };
$('#hudBack').onclick = () => { sfx.click(); modal('#pause', true); game.pause(true); };
$('#pGo').onclick = () => { modal('#pause', false); game.pause(false); };
$('#pRe').onclick = () => { modal('#pause', false); game.pause(false); start(R.n); };
$('#pHome').onclick = () => { modal('#pause', false); game.pause(false); show('home'); };

let bT = 0;
function banner(t, cls) { const b = $('#banner'); b.className = ''; void b.offsetWidth; b.textContent = t; b.className = 'on ' + cls; clearTimeout(bT); bT = setTimeout(() => (b.className = ''), cls === 'sub' ? 1300 : 1700); }
function modal(id, on) { $(id).classList.toggle('on', on); }

/* ---------- Anleitung ---------- */
function tutorial() {
  if (screen !== 'play' || !R || R.n > 4 || game.st.phase !== 'aim') return hideHint();
  const h = game.hintTarget(), sit = R.L.scenes[R.sc], needPass = game.st.passes < sit.need;
  const to = needPass && h.mate ? h.mate : h.goal, el = $('#hint');
  el.style.setProperty('--x0', h.ball.x + 'px'); el.style.setProperty('--y0', h.ball.y + 'px'); el.style.setProperty('--x1', to.x + 'px'); el.style.setProperty('--y1', to.y + 'px');
  $('#hintT').textContent = needPass ? 'Wische zum Mitspieler' : R.n === 3 ? 'Wische im Bogen für Effet' : 'Wische Richtung Tor';
  el.classList.add('on');
}
function hideHint() { $('#hint').classList.remove('on'); }

/* ---------- Kabine ---------- */
let lk = null, lkCat = 'hair', preview = null;
function openLocker() {
  if (!lk) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0d1a3a'); gr.addColorStop(0.6, '#1d3570'); gr.addColorStop(1, '#0a1226'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg;
    scene.add(new THREE.HemisphereLight('#cfe0ff', '#202a44', 1.2));
    const key = new THREE.SpotLight('#ffffff', 60, 20, 0.5, 0.6); key.position.set(2, 6, 4); key.castShadow = true; scene.add(key);
    const rim = new THREE.DirectionalLight('#7fb0ff', 1.4); rim.position.set(-3, 3, -4); scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshStandardMaterial({ color: '#16264d', roughness: 0.5, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.22, 64), new THREE.MeshBasicMaterial({ color: '#c9f24a' })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; scene.add(ring);
    const lockMat = new THREE.MeshStandardMaterial({ color: '#2a4384', roughness: 0.6, metalness: 0.3 });
    for (let i = -3; i <= 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.5), lockMat); m.position.set(i * 0.95, 1.2, -2.4); scene.add(m); const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.02), new THREE.MeshStandardMaterial({ color: '#9fb4e8' })); s.position.set(i * 0.95 + 0.3, 1.3, -2.14); scene.add(s); }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 0.45), new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.7 })); bench.position.set(0, 0.48, -1.7); scene.add(bench);
    const ballM = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), new THREE.MeshStandardMaterial({ roughness: 0.4 })); ballM.position.set(0.42, 0.11, 0.28); ballM.castShadow = true; scene.add(ballM);
    lk = { scene, cam, rot: 0.3, drag: null, P: null, ballM };
    const cv = $('#gl');
    cv.addEventListener('pointerdown', (e) => { if (screen === 'locker') lk.drag = e.clientX; });
    addEventListener('pointermove', (e) => { if (lk.drag != null) { lk.rot += (e.clientX - lk.drag) * 0.012; lk.drag = e.clientX; } });
    addEventListener('pointerup', () => (lk.drag = null));
  }
  preview = { ...S.look }; buildPreview(); renderLockerUI();
}
function buildPreview() {
  if (lk.P) lk.scene.remove(lk.P.root);
  lk.P = makePlayer({ look: preview }); lk.P.root.traverse((m) => m.isMesh && (m.castShadow = true)); lk.scene.add(lk.P.root);
  const b = find('ball', preview.ball), cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = b.c[0]; g.fillRect(0, 0, 256, 128); g.fillStyle = b.c[1];
  for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i * 47) % 256, 20 + (i % 3) * 44, 11, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; lk.ballM.material.map = t; lk.ballM.material.needsUpdate = true;
}
function renderLocker(dt) {
  if (!lk || !lk.P) return; const r = game.renderer, w = innerWidth, h = innerHeight;
  if (lk.drag == null) lk.rot += dt * 0.25;
  lk.P.root.rotation.y = lk.rot; lk.P.update(dt);
  const top = 70, panel = $('#lockPanel').getBoundingClientRect().height, f = Math.max(0.25, (h - panel - top) / h);
  const D = 2.25 / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * f);
  lk.cam.aspect = w / h; lk.cam.fov = 30; lk.cam.setViewOffset(w, h, 0, (panel - top) / 2, w, h); lk.cam.updateProjectionMatrix();
  lk.cam.position.set(0, 1.0, D); lk.cam.lookAt(0, 0.98, 0);
  r.render(lk.scene, lk.cam);
}
const swatch = (cat, it) => {
  if (cat === 'kit') return `<span class="kit" style="--a:${it.c[0]};--b:${it.c[3]}">${ico('shirt')}</span>`;
  if (cat === 'ball') return `<span class="bsw" style="--a:${it.c[0]};--b:${it.c[1]}"></span>`;
  if (cat === 'hair') return `<span class="hsw">${ico('h-' + it.id)}</span>`;
  return `<span class="csw" style="--a:${it.id}"></span>`;
};
function renderLockerUI() {
  $('#lkTabs').innerHTML = CATS.map(([k, l]) => `<button class="${k === lkCat ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('');
  $('#lkGrid').innerHTML = ITEMS[lkCat].map((it) => {
    const own = owns(lkCat, it.id), eq = S.look[lkCat] === it.id, pv = preview[lkCat] === it.id;
    return `<button class="it r${it.r} ${eq ? 'eq' : ''} ${pv ? 'pv' : ''} ${own ? '' : 'locked'}" data-id="${it.id}">${swatch(lkCat, it)}<span class="nm">${it.name}</span>${own ? (eq ? `<span class="tag">${ico('check')}</span>` : '') : `<span class="price">${ico('coin')}${fmt(it.p)}</span>`}</button>`;
  }).join('');
  const it = find(lkCat, preview[lkCat]), own = owns(lkCat, it.id), act = $('#lkAct');
  if (S.look[lkCat] === it.id) { act.textContent = 'Ausgerüstet'; act.className = 'btn dim'; act.disabled = true; }
  else if (own) { act.textContent = 'Anziehen'; act.className = 'btn go'; act.disabled = false; }
  else { act.innerHTML = `Kaufen ${ico('coin')} ${fmt(it.p)}`; act.className = 'btn ' + (S.coins >= it.p ? 'gold' : 'dim'); act.disabled = false; }
  $('#lkRar').textContent = RAR[it.r] + ' · ' + it.name; $('#lkRar').className = 'rar r' + it.r;
  renderTop();
}
$('#lkTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { sfx.click(); lkCat = b.dataset.cat; renderLockerUI(); } });
$('#lkGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; sfx.click(); preview[lkCat] = b.dataset.id; buildPreview(); renderLockerUI(); });
$('#lkAct').onclick = () => {
  const it = find(lkCat, preview[lkCat]);
  if (owns(lkCat, it.id)) { S.look[lkCat] = it.id; save(); sfx.pop(); vib(15); }
  else if (S.coins >= it.p) { S.coins -= it.p; S.owned[lkCat].push(it.id); S.look[lkCat] = it.id; save(); sfx.coin(); vib([20, 30, 20]); }
  else { $('#lkAct').classList.add('shake'); setTimeout(() => $('#lkAct').classList.remove('shake'), 400); sfx.fail(); return; }
  renderLockerUI();
};

/* ---------- Taschen ---------- */
function renderBags() {
  $('#bagN').textContent = S.bags ? `${S.bags} ${S.bags === 1 ? 'Tasche' : 'Taschen'}` : 'Keine Tasche';
  $('#bagOpen').disabled = !S.bags; $('#bagOpen').className = 'btn ' + (S.bags ? 'go' : 'dim');
  $('#bagInfo').textContent = S.bags ? 'Tippe zum Öffnen' : `Alle 5 Level und für jeden Spieltag-Sieg gibt es eine Tasche. Noch ${5 - S.bagStep} ${5 - S.bagStep === 1 ? 'Level' : 'Level'}.`;
  $('#bigBag').classList.toggle('has', !!S.bags);
}
function roll() {
  const pool = []; Object.entries(ITEMS).forEach(([cat, arr]) => arr.forEach((it) => { if (!owns(cat, it.id) && cat !== 'skin') pool.push({ cat, it }); }));
  const res = [];
  for (let i = 0; i < 3; i++) {
    const x = Math.random(), want = x < 0.08 ? 2 : x < 0.3 ? 1 : 0, cand = pool.filter((p) => p.it.r === want && !res.some((r) => r.it === p.it));
    if (i > 0 && cand.length && Math.random() < 0.45) { const p = cand[(Math.random() * cand.length) | 0]; res.push({ ...p, r: p.it.r }); }
    else { const c = [40, 60, 80, 120, 200][(Math.random() * (i === 2 ? 5 : 3)) | 0]; res.push({ coins: c, r: c >= 120 ? 1 : 0 }); }
  }
  return res;
}
$('#bagOpen').onclick = $('#bigBag').onclick = () => {
  if (!S.bags) return; initAudio(); S.bags--; const got = roll();
  got.forEach((g) => { if (g.coins) S.coins += g.coins; else S.owned[g.cat].push(g.it.id); }); save();
  const o = $('#opening'); o.className = 'on'; $('#cards').innerHTML = '';
  sfx.pop(); vib(30);
  setTimeout(() => { o.classList.add('burst'); sfx.card(); vib([40, 30, 60]); }, 1100);
  setTimeout(() => {
    $('#cards').innerHTML = got.map((g, i) => `<div class="card r${g.r}" style="--d:${i * 0.22}s"><div class="in"><div class="back">${ico('logo')}</div><div class="front">${g.coins ? `<span class="big">${ico('coin')}</span><b>+${g.coins}</b><small>Münzen</small>` : `${swatch(g.cat, g.it)}<b>${g.it.name}</b><small>${CATS.find((c) => c[0] === g.cat)[1]} · ${RAR[g.it.r]}</small>`}</div></div></div>`).join('');
    got.forEach((_, i) => setTimeout(() => sfx.card(), 300 + i * 220));
  }, 1350);
  setTimeout(() => o.classList.add('done'), 2600);
};
$('#openDone').onclick = () => { $('#opening').className = ''; renderBags(); renderTop(); };

/* ---------- Pokale ---------- */
function renderCups() {
  $('#cupList').innerHTML = CUPS.map((c) => {
    const won = !!S.cups[c.name], open = S.level >= c.from, p = Math.max(0, Math.min(1, (S.level - c.from) / (c.to - c.from + 1))), pr = find(c.prize[0], c.prize[1]);
    return `<div class="cupc ${won ? 'won' : open ? 'open' : 'locked'}"><div class="ci">${ico('cup')}</div><div class="cm"><b>${c.name}</b><small>Level ${c.from}–${c.to}</small>
      ${open ? `<span class="bar"><i style="width:${(won ? 1 : p) * 100}%"></i></span>` : `<small class="lk">${ico('lock')}Erreiche Level ${c.from}</small>`}</div>
      <div class="cp">${swatch(c.prize[0], pr)}<small>${won ? 'Gewonnen' : 'Preis'}</small></div></div>`;
  }).join('');
}

/* ---------- Einstellungen ---------- */
$$('.gear').forEach((g) => (g.onclick = () => { sfx.click(); $('#sSnd').classList.toggle('on', S.sound); $('#sVib').classList.toggle('on', S.vib); modal('#settings', true); }));
$('#sSnd').onclick = (e) => { S.sound = !S.sound; setSound(S.sound); e.currentTarget.classList.toggle('on', S.sound); save(); };
$('#sVib').onclick = (e) => { S.vib = !S.vib; e.currentTarget.classList.toggle('on', S.vib); save(); };
$('#sReset').onclick = () => { if (confirm('Spielstand wirklich löschen?')) reset(); };
$('#sClose').onclick = () => modal('#settings', false);
$$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m && m.id === 'settings') modal('#settings', false); }));

/* ---------- Start ---------- */
show('home');
setTimeout(() => document.body.classList.add('ready'), 300);
addEventListener('pointerdown', initAudio, { once: true });
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
window.__fl = { S, game, start, level, show };
void clubOf;
