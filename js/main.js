// Oberfläche, Karriere, Spielablauf, Kabine, Taschen und Profil.
import * as THREE from 'three';
import { createGame } from './game.js';
import { makePlayer } from './player.js';
import { level, KINDS, WEATHER, STADIUMS } from './levels.js';
import { CLUBS, COUNTRIES, academies, academy, leagueOf, hasClub, country, club, flagCSS, crestCSS, TIERS, offers, seasonOf, idxOf, SEASON_LEN } from './career.js';
import { S, save, reset, ITEMS, CATS, RAR, owns, totalStars, find, newPro, ATTR, ATTR_MIN, ATTR_MAX, ATTR_STEP, xpNeed, baseAttr } from './store.js';
import { initAudio, sfx, vib, setSound, setVolumes } from './audio.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ico = (id) => `<svg class="i"><use href="#i-${id}"/></svg>`;
const fmt = (n) => n.toLocaleString('de-DE');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ältere Profis bekommen Werte und Erfahrung
if (S.pro && !S.pro.attr) { Object.assign(S.pro, { xp: 0, xlv: 1, pts: 0, attr: baseAttr() }); save(); }
// alte Spielstände: Trikot kommt jetzt vom Verein
if (S.look.kit) { delete S.look.kit; save(); }
// Torjubel ist neu in der Kabine
if (!S.look.celeb) { S.look.celeb = 'faust'; save(); }
if (!S.look.trikot) { S.look.trikot = 'heim'; save(); }
if (!S.stats) { S.stats = { goals: S.pro ? S.pro.goals : 0, head: 0, volley: 0, lk: 0, curve: 0, reb: 0, envs: [], assists: S.pro ? S.pro.assists : 0 }; S.badges = S.badges || []; save(); }
// Vereine sind jetzt Erstligisten des gewählten Landes: alte Fantasievereine umstellen
if (S.pro && !hasClub(S.pro.club)) {
  const perk = { hafen: 'shot', tal: 'pass', sonne: 'head' }[S.pro.academy] || S.pro.perk || 'shot';
  const a = academies(S.pro.country).find((x) => x.perk === perk) || academies(S.pro.country)[0];
  Object.assign(S.pro, { club: a.club, academy: a.id, perk: a.perk }); S.pro.pending = null; save();
}
for (const c of CATS) if (!S.owned[c[0]]) S.owned[c[0]] = ITEMS[c[0]].filter((i) => i.p === 0).map((i) => i.id);
// alte App-Caches (frühere Versionen und Projekte) entfernen
if ('caches' in self) caches.keys().then((ks) => ks.filter((k) => k !== 'flutlicht-v24').forEach((k) => caches.delete(k))).catch(() => {});

const game = createGame($('#gl'), $('#trail'), {
  onResult, onTouch: () => hideHint(), locker: renderLocker,
  onBanner: (t) => banner(t, 'sub'),
  onRate: (t) => banner(t, 'rate'),
  onPossession: (p) => { $('#meter').classList.toggle('on', p === 1); if (p !== 1) $('#meter i').style.width = '0'; if (p === 0) setTimeout(tutorial, 350); },
  onOppHold: (v) => { $('#meter i').style.width = Math.min(100, v * 100) + '%'; },
  onStar: (k) => { if (!R) return; if (k === 'mate') R.starMate = true; else R.starBonus = true; renderStarObj(); $('#obj').classList.add('gone'); $('#starObj').classList.remove('gone'); clearTimeout(infoT); infoT = setTimeout(() => $('#starObj').classList.add('gone'), 1800); banner(k === 'mate' ? 'Stern geholt!' : 'Bonusstern!', 'sub'); },
  onPause: () => {},
  onLook: (on) => { $('#pauseCue').classList.toggle('on', on); if (on) hideHint(); },
  onReplay: (on) => { $('#replay').classList.toggle('on', on); if (on) { hideHint(); hideAnnounce(); } },
  onHeadWindow: (on, kind) => { $('#headCue').classList.toggle('on', on); if (on) { $('#headCue b').textContent = kind === 'volley' ? 'Volley!' : 'Kopfball!'; $('#headCue span').textContent = kind === 'volley' ? 'Direkt abziehen!' : 'Wische Richtung Tor'; hideHint(); vib(20); } },
});

/* ---------- Trikots ---------- */
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const cdist = (a, b) => { const x = hex(a), y = hex(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const lum = (c) => { const [r, g, b] = hex(c); return 0.299 * r + 0.587 * g + 0.114 * b; };
const DARK = '#1b1d26', WHITE = '#f3f3ef';
function kitVariant(c, v) { // Heim, Auswärts (Farben getauscht), Ausweich (dunkel oder Neon)
  if (v === 'aus') return cdist(c[0], c[3]) > 110 ? [c[3], c[0], c[3], c[0]] : lum(c[0]) > 150 ? [DARK, DARK, c[0], c[0]] : [WHITE, WHITE, WHITE, c[0]];
  if (v === 'alt') { const a = kitVariant(c, 'aus'); if (lum(c[0]) > 70 && lum(a[0]) > 70) return [DARK, DARK, DARK, c[0]]; const n = cdist(c[0], '#d7f23c') > 150 && cdist(a[0], '#d7f23c') > 150 ? '#d7f23c' : '#1fb5a8'; return [n, DARK, n, DARK]; }
  return c;
}
const clubKit = (v = S.look.trikot) => kitVariant(club(S.pro ? S.pro.club : 'SC Breisgau').c, v);
const nationKit = () => country(S.pro ? S.pro.country : 'de').kit;
function versus(mine, theirs) { // Ausweichtrikot, wenn sich die Farben zu ähnlich sind
  if (cdist(mine[0], theirs[0]) > 120) return theirs;
  return cdist(mine[0], '#f4f5f7') > 160 ? ['#f4f5f7', '#f4f5f7', '#f4f5f7', theirs[0]] : ['#15161a', '#15161a', '#15161a', theirs[0]];
}
const BIBS = ['#ff7a1a', '#1b1b22', '#1b1b22', '#ffffff'];

/* ---------- Bildschirme ---------- */
let screen = 'home';
function show(id) {
  screen = id; $$('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
  $('#nav').classList.toggle('on', ['home', 'map', 'locker', 'bags', 'profile'].includes(id));
  $$('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.go === id));
  game.setMode(id === 'locker' ? 'locker' : id === 'play' ? 'play' : 'menu'); game.setIdle(id === 'map'); // Karriere-Weg deckt das Bild ganz ab: nicht rendern
  if (id !== 'play' && id !== 'locker') game.menu(S.look, clubKit(), S.pro?.number, S.pro?.captain, S.pro?.name);
  if (id === 'locker') openLocker();
  ({ home: renderHome, map: renderMap, bags: renderBags, profile: renderProfile })[id]?.();
  stagger({ home: '.homeb', locker: '#lkGrid', profile: '#proBody', bags: '#bags .bagbox' }[id]);
  renderTop();
  if (id === 'home' && S.pro && S.pro.pending) setTimeout(openSeason, 200);
}
$('#nav').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { initAudio(); sfx.click(); show(b.dataset.go); } });
function countTo(el, v) { // Zahlen zählen hoch statt zu springen
  const from = +(el.dataset.v ?? v); el.dataset.v = v; if (from === v || !el.offsetParent) { el.textContent = fmt(v); return; }
  const t0 = performance.now(), d = Math.min(900, 300 + Math.abs(v - from) * 4); el.closest('.pill')?.classList.remove('bump'); void el.offsetWidth; el.closest('.pill')?.classList.add('bump');
  const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(from + (v - from) * e)); if (k < 1 && el.dataset.v == v) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const stT = {};
function stagger(sel) { const el = sel && $(sel); if (!el) return; el.classList.remove('stg'); void el.offsetWidth; el.classList.add('stg'); clearTimeout(stT[sel]); stT[sel] = setTimeout(() => el.classList.remove('stg'), 1100); }
function renderTop() { $$('.coins b').forEach((e) => countTo(e, S.coins)); $$('.stars b').forEach((e) => countTo(e, totalStars())); $('#nav [data-go=bags] i').textContent = S.bags || ''; $('#nav [data-go=bags] i').style.display = S.bags ? '' : 'none'; }
const crestEl = (c, cls = 'crest') => `<i class="${cls}" style="background:${crestCSS(c)}"></i>`;
const flagEl = (id, cls = 'flag') => `<i class="${cls}" style="background:${flagCSS(country(id))}"></i>`;
function label(L) {
  if (L.type === 'liga') return ['Spieltag', 'gegen ' + L.opp.name];
  if (L.type === 'land') return ['Länderspiel', 'gegen ' + L.opp.name];
  if (L.type === 'finale') return ['Pokalfinale', 'gegen ' + L.opp.name];
  return ['Training', KINDS[L.kind]];
}

/* ---------- Start ---------- */
function renderHome() {
  if (!S.pro) return;
  const L = level(S.level, S.pro), [a, b] = label(L), c = club(S.pro.club);
  $('#hCup').innerHTML = `Saison ${L.season} · ${esc(c.name)}`;
  $('#hLvl').textContent = `${a} ${L.idx}/${SEASON_LEN} · ${b}`;
  $('#hProg').style.width = Math.max(4, ((L.idx - 1) / SEASON_LEN) * 100) + '%';
  $('#hBag').innerHTML = S.bags ? `${ico('bag')}<span><b>${S.bags} ${S.bags === 1 ? 'Tasche' : 'Taschen'}</b> bereit zum Öffnen</span>` : `${ico('bag')}<span>Nächste Tasche in <b>${5 - S.bagStep} ${5 - S.bagStep === 1 ? 'Level' : 'Leveln'}</b></span><span class="pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < S.bagStep ? 'on' : ''}"></i>`).join('')}</span>`;
}
$('#bPlay').onclick = () => { initAudio(); sfx.click(); if (!S.pro) return openOnb(); if (S.pro.pending) return openSeason(); start(S.level); };
$('#hBag').onclick = () => { sfx.click(); show('bags'); };

/* ---------- Karriere-Weg: jede Saison ein Spielfeld, Laufweg wie auf der Taktiktafel ---------- */
const WICON = { tag: '☀️', abend: '🌅', regen: '🌧️', schnee: '❄️' };
function renderMap() {
  const cur = S.level, s = seasonOf(cur), from = Math.max(1, (s - 2) * SEASON_LEN + 1), to = (s + 1) * SEASON_LEN, wrap = $('#path');
  const W = wrap.clientWidth || innerWidth, GAP = 114, BAND = 200, TOP = 90, seen = S.mapSeen || 0, fresh = seen > 0 && seen < cur && cur <= to;
  const pts = {}, pitch = {}, kc = clubKit()[0]; let y = TOP, h = '', bands = '';
  for (let n = to; n >= from; n--) {
    const L = level(n, S.pro || {}), x = W / 2 + Math.sin(n * 0.9) * W * 0.27; pts[n] = [x, y];
    if (L.idx === SEASON_LEN) pitch[L.season] = { top: y - 78 };
    const st = S.stars[n] || 0, done = n < cur, now = n === cur, side = x > W / 2 ? 'l' : 'r', room = Math.max(x, W - x) - 58;
    const icon = L.type === 'land' ? flagEl(L.opp.flag, 'flag big') : L.type === 'finale' ? ico('cup') : L.type === 'liga' ? crestEl(club(L.opp.name), 'crest nd') : `<b>${L.idx}</b>`;
    const near = Math.abs(n - cur) < 7;
    h += `<div class="node ${done ? 'done' : now ? 'now' : 'lock'} ${L.match ? 'match' : ''} t-${L.type} ${near ? 'near' : ''} ${fresh && now ? 'fresh' : ''}" style="left:${x.toFixed(1)}px;top:${y}px;--tc:${kc};--d:${near ? (Math.abs(n - cur) * 0.05).toFixed(2) : 0}s" data-n="${n}">
      <button ${n > cur ? 'disabled' : ''} aria-label="Level ${n}">${icon}</button>
      ${done ? `<span class="st">${[1, 2, 3].map((i) => `<i class="${i <= st ? 'on' : ''}" style="--i:${i}">★</i>`).join('')}</span>` : ''}
      ${!done && WICON[L.weather] ? `<span class="wx">${WICON[L.weather]}</span>` : ''}
      ${L.match && !now ? `<span class="lab ${side}" style="max-width:${room.toFixed(0)}px">${esc(label(L)[0])}<small>${esc(L.opp.name)}</small></span>` : ''}
      ${now ? `<span class="me">${ico('shirt')}<b>${S.pro ? S.pro.number : 10}</b></span><span class="tagnow ${x > W / 2 ? 'l' : 'r'}" style="max-width:${room.toFixed(0)}px"><b>${L.match ? esc(label(L)[0]) : 'Level ' + n}</b><small>${esc(STADIUMS[L.stadium] || '')}${L.weather && L.weather !== 'nacht' ? ' · ' + WEATHER[L.weather] : ''}</small></span>` : ''}</div>`;
    y += GAP;
    if (L.idx === 1) {
      const hist = S.pro && S.pro.history.find((q) => q.s === L.season), cl = hist ? hist.club : L.season === s && S.pro ? S.pro.club : '';
      let got = 0; for (let k = n; k < n + SEASON_LEN; k++) got += S.stars[k] || 0;
      const past = L.season < s, curS = L.season === s;
      pitch[L.season].bot = y - 10;
      bands += `<div class="sgap" style="top:${y - 10}px;height:${BAND - 70}px"></div><div class="sband ${past ? 'past' : curS ? 'cur' : 'next'}" style="top:${y - 10 + (BAND - 70) / 2 - 36}px">${cl && S.pro ? crestEl(club(cl), 'crest sbc') : `<span class="sbi">${ico('cup')}</span>`}
        <div><small>Saison ${L.season}</small><b>${cl ? esc(cl) : 'Neue Saison'}</b></div><span class="sbs"><em>★</em>${got}<small>/${SEASON_LEN * 3}</small></span></div>`;
      y += BAND;
    }
  }
  const H = y + 150;
  // Straße als weiche Kurve durch alle Punkte (Catmull-Rom → Bézier)
  const curve = (ns) => { const P = ns.map((n) => pts[n]); if (P.length < 2) return ''; let d = `M${P[0][0].toFixed(1)} ${P[0][1]}`;
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1]}`; }
    return d; };
  const all = [], done = []; for (let n = from; n <= to; n++) { all.push(n); if (n <= cur) done.push(n); }
  const doneOld = fresh ? done.filter((n) => n <= seen) : done, doneNew = fresh ? done.filter((n) => n >= seen) : [];
  wrap.innerHTML = `<div class="mapin" style="height:${H}px"><div class="mapbg"></div>
    <svg class="road" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g class="chalk">${Object.values(pitch).map((q) => pitchSvg(W, q.top, q.bot)).join('')}</g>
      <path class="r1" d="${curve(all)}"/><path class="rd" d="${curve(doneOld)}"/>${doneNew.length > 1 ? `<path class="rd rn" d="${curve(doneNew)}"/>` : ''}</svg>${bands}${h}${fresh ? '<i class="rollball"></i>' : ''}</div>`;
  const nw = $('.rn', wrap); if (nw) { const L = nw.getTotalLength(); nw.style.strokeDasharray = L; nw.style.strokeDashoffset = L; }
  const nowEl = $('.node.now', wrap);
  requestAnimationFrame(() => {
    if (nowEl) wrap.scrollTop = Math.max(0, nowEl.offsetTop - wrap.clientHeight * 0.55);
    if (nw) setTimeout(() => { // Ball rollt den Laufweg entlang zum neuen Level
      nw.style.strokeDashoffset = 0; const ball = $('.rollball', wrap), L = nw.getTotalLength(), t0 = performance.now();
      const roll = (t) => { const k = Math.min(1, (t - t0) / 1000), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, p = nw.getPointAtLength(e * L);
        if (ball) ball.style.transform = `translate(${p.x - 11}px,${p.y - 11}px) rotate(${e * 720}deg)`; if (k < 1) requestAnimationFrame(roll); else { ball && ball.remove(); nowEl && nowEl.classList.add('pop'); sfx.pop(); vib(20); } };
      requestAnimationFrame(roll); }, 450);
  });
  if (cur > seen) { S.mapSeen = cur; save(); }
  mapPar();
}
function pitchSvg(W, top, bot) { // Kreidelinien: Seitenlinien, Mittellinie, Mittelkreis, Strafräume, Tore
  const l = 14, r = W - 14, w = r - l, mid = (top + bot) / 2, cx = W / 2, pb = w * 0.6, ga = w * 0.3, gw = w * 0.2, ph = Math.min(120, (bot - top) * 0.14), gh = ph * 0.4, cr = Math.min(64, w * 0.18);
  const box = (y, d) => `<rect x="${cx - pb / 2}" y="${d > 0 ? y : y - ph}" width="${pb}" height="${ph}"/><rect x="${cx - ga / 2}" y="${d > 0 ? y : y - gh}" width="${ga}" height="${gh}"/><circle cx="${cx}" cy="${y + d * ph * 0.72}" r="3" class="f"/><path d="M${cx - cr * 0.62} ${y + d * ph} A${cr} ${cr} 0 0 ${d > 0 ? 0 : 1} ${cx + cr * 0.62} ${y + d * ph}"/><rect class="goal" x="${cx - gw / 2}" y="${d > 0 ? y - 16 : y}" width="${gw}" height="16"/>`;
  return `<rect x="${l}" y="${top}" width="${w}" height="${bot - top}"/><line x1="${l}" y1="${mid}" x2="${r}" y2="${mid}"/><circle cx="${cx}" cy="${mid}" r="${cr}"/><circle cx="${cx}" cy="${mid}" r="3" class="f"/>${box(top, 1)}${box(bot, -1)}
    <path d="M${l} ${top + 10} A10 10 0 0 0 ${l + 10} ${top}M${r - 10} ${top} A10 10 0 0 0 ${r} ${top + 10}M${l} ${bot - 10} A10 10 0 0 1 ${l + 10} ${bot}M${r - 10} ${bot} A10 10 0 0 1 ${r} ${bot - 10}"/>`;
}
function mapPar() { const w = $('#path'), bg = $('.mapbg', w); if (bg) bg.style.transform = `translateY(${(w.scrollTop * 0.6).toFixed(0)}px)`; }
$('#path').addEventListener('scroll', () => requestAnimationFrame(mapPar), { passive: true });
$('#path').addEventListener('click', (e) => { const n = e.target.closest('.node:not(.lock)'); if (n) { initAudio(); sfx.click(); n.classList.add('tap'); setTimeout(() => start(+n.dataset.n), 180); } });

Object.assign(game.prefs, { invCam: !!S.invCam, lineW: S.lineW || 1 });

/* ---------- Spielablauf ---------- */
let R = null;
const short = (name) => name.split(' ').slice(-1)[0].slice(0, 10);
function start(n) {
  if (!S.pro) return openOnb();
  const L = level(n, S.pro), kit = L.type === 'land' ? nationKit() : clubKit();
  const oppKit = versus(kit, L.match ? L.opp.kit : BIBS);
  R = { intro: true, starMate: false, starBonus: false, n, L, kit, oppKit, sc: 0, goals: 0, tries: 0, bonus: [], busy: false, myGoals: 0, assists: 0 };
  show('play');
  const [a, b] = label(L);
  $('#hudLvl').textContent = L.match ? a : 'Level ' + n;
  $('#score').style.display = L.match ? '' : 'none';
  $('#play .hud .pill').style.display = L.match ? 'none' : '';
  if (L.match) {
    $('#score .a').innerHTML = L.type === 'land' ? flagEl(S.pro.country) + esc(country(S.pro.country).name.slice(0, 3).toUpperCase()) : crestEl(club(S.pro.club), 'crest sb') + esc(short(S.pro.club));
    $('#score .b').innerHTML = L.type === 'land' ? esc(L.opp.name.slice(0, 3).toUpperCase()) + flagEl(L.opp.flag) : esc(short(L.opp.name)) + crestEl(club(L.opp.name), 'crest sb');
    $('#score .bc').style.background = oppKit[0];
  }
  $('#obj').innerHTML = `${ico('ball')}${esc(L.match ? b : KINDS[L.kind])}${L.weather && L.weather !== 'nacht' ? ` · ${WEATHER[L.weather]}` : ''} · ${STADIUMS[L.stadium] || ''}`;
  $('#meter').classList.remove('on'); $('#headCue').classList.remove('on');
  loadScene(); updScore();
}
let icT = 0;
function introCard() {
  const L = R.L, [a, b] = label(L), el = $('#intro');
  el.innerHTML = `<div class="ib"><small>${esc(L.match ? b : KINDS[L.kind])}</small><b>${esc(L.match ? a : 'Level ' + R.n)}</b><span>${esc(STADIUMS[L.stadium] || '')}${L.weather && L.weather !== 'nacht' ? ' · ' + WEATHER[L.weather] : ' · Flutlicht'}</span></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(icT); icT = setTimeout(() => el.classList.remove('on'), 2600); sfx.pop();
}
function loadScene() {
  closeRewind(); hideAnnounce();
  const sit = R.L.scenes[R.sc]; R.busy = false; R.rewound = false;
  const acad = academy(S.pro);
  const intro = R.intro; R.intro = false; if (intro) introCard();
  game.play(sit, { intro, look: S.look, kit: R.kit, oppKit: R.oppKit, number: S.pro.number, name: S.pro.name, captain: S.pro.captain && R.L.type !== 'land', perk: acad && acad.perk, weather: R.L.weather, stadium: R.L.stadium, celeb: S.look.celeb, attr: Object.fromEntries(ATTR.map(([k]) => [k, (S.pro.attr[k] - ATTR_MIN) / (ATTR_MAX - ATTR_MIN)])) });
  renderStarObj(); flashInfo(2600);
  if (R.L.match) banner(`Chance ${R.sc + 1} von ${R.L.scenes.length}`, 'sub');
  setTimeout(tutorial, 700);
}
// Sterne: 1 = Level geschafft, 2 = Sternspieler angespielt, 3 = zusätzlich Stern im Tor getroffen bzw. Pass durch den Feldstern
let infoT = 0;
function flashInfo(ms) { $$('#obj,#starObj').forEach((e) => e.classList.remove('gone')); clearTimeout(infoT); infoT = setTimeout(() => $$('#obj,#starObj').forEach((e) => e.classList.add('gone')), ms); }
function renderStarObj() {
  const sc = R.L.scenes[Math.min(R.sc, R.L.scenes.length - 1)], b = sc.star ? sc.star.bonus : 'goal';
  $('#starObj').innerHTML = [['Sieg', R.L.match ? 'Spiel gewinnen' : 'Level schaffen', false], ['mate', 'Sternspieler anspielen', R.starMate], ['bonus', b === 'goal' ? 'Stern im Tor treffen' : 'Pass durch den Feldstern', R.starBonus]]
    .map(([k, t, on]) => `<span class="${on ? 'on' : ''}"><em>★</em>${t}</span>`).join('');
}
function updScore() { $('#score .s').textContent = `${R.goals} : ${Math.max(0, R.sc - R.goals)}`; }
function onResult(r) {
  if (!R || R.busy) return; R.busy = true; hideHint();
  const kind = r.kind;
  banner(kind === 'goal' ? (r.volley ? 'Volleytor!' : r.corner ? 'Lattenkreuz!' : r.header ? 'Kopfballtor!' : 'Tor!') : r.text, kind === 'goal' ? 'goal' : 'bad');
  if (kind === 'goal') {
    if (r.me) R.myGoals++; if (r.assist) R.assists++;
    if (r.corner) R.bonus.push(['Lattenkreuz', 15]); if (r.curve) R.bonus.push(['Mit Effet', 10]); if (r.header) R.bonus.push(['Kopfball', 15]); if (r.volley) R.bonus.push(['Volley', 20]); if (r.rebound) R.bonus.push(['Nachgesetzt', 10]);
    announce(r); countGoal(r);
  } else sfx.fail();
  if (kind !== 'goal' && !R.rewound && game.canRewind()) return offerRewind(r);
  settle(r);
}
// Zurückspulen: einmal pro Versuch zur letzten Entscheidung am Ball zurück
let rwT = 0, rwDone = null;
function closeRewind() { clearTimeout(rwT); rwDone = null; const el = $('#rewind'); el.classList.remove('on', 'hold'); el.onclick = null; }
function holdRewind(on) { // Pausemenü hält den Countdown an
  if (!rwDone) return; const el = $('#rewind'); el.classList.toggle('hold', on);
  if (on) clearTimeout(rwT); else { el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); const d = rwDone; rwT = setTimeout(() => d(false), 3200); }
}
function offerRewind(r) {
  const el = $('#rewind'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  const done = (use) => { if (!rwDone) return; closeRewind();
    if (use && game.rewind()) { R.rewound = true; R.busy = false; R.starMate = game.st.starGot.mate; R.starBonus = game.st.starGot.bonus; renderStarObj(); sfx.click(); }
    else settle(r); };
  rwDone = done; el.onclick = (e) => { e.stopPropagation(); done(e.target.closest('#rwX') ? false : true); };
  rwT = setTimeout(() => done(false), 3200);
}
function settle(r) {
  const kind = r.kind;
  if (R.L.match) {
    if (kind === 'goal') R.goals++;
    R.sc++; setTimeout(updScore, 600);
    const left = R.L.scenes.length - R.sc;
    const after = kind === 'goal' ? (fn) => game.afterGoal(fn) : (fn) => setTimeout(fn, 2300);
    if (left === 0 || R.goals + left < R.L.need) return after(() => (R.goals >= R.L.need ? win() : lose()));
    return after(loadScene);
  }
  if (kind === 'goal') return game.afterGoal(win);
  R.tries++; setTimeout(loadScene, 1800);
}
// Erfahrung: jedes Spiel zählt, Tore und Vorlagen extra; volle Punkte beim ersten Sieg
function gainXP(n) {
  const P = S.pro; P.xp += n; let up = 0;
  while (P.xp >= xpNeed(P.xlv)) { P.xp -= xpNeed(P.xlv); P.xlv++; P.pts += 3; up++; }
  return `<p class="tot xp"><span>Erfahrung</span><b>+${n} EP</b></p>` + (up ? `<p class="gift">${ico('user')}Erfahrungsstufe ${P.xlv}! +${up * 3} Punkte für deine Werte im Profi-Bereich</p>` : '');
}
function win() {
  const n = R.n, L = R.L, P = S.pro, stars = 1 + (R.starMate ? 1 : 0) + (R.starBonus ? 1 : 0); // nur Level und eingesammelte Sterne zählen, keine Abzüge
  const first = n === S.level, base = L.match ? (L.type === 'finale' ? 250 : 120) : 25 + Math.min(40, Math.floor(n / 5) * 2);
  const coins = (first ? base : Math.round(base / 3)) + R.bonus.reduce((a, b) => a + b[1], 0);
  S.stars[n] = Math.max(S.stars[n] || 0, stars); S.coins += coins;
  let gotBag = false, extra = '';
  if (first) {
    S.level = n + 1; S.bagStep++; if (S.bagStep >= 5) { S.bagStep = 0; S.bags++; gotBag = true; }
    if (L.match) { S.bags++; gotBag = true; }
    P.goals += R.myGoals; P.sGoals += R.myGoals; P.assists += R.assists;
    P.mGA = (P.mGA || 0) + R.myGoals + R.assists;
    if (L.idx % 5 === 0) { if (P.mGA >= 4) { const m = MONTHS[L.idx / 5 - 1]; P.trophies.push({ s: L.season, club: P.club, name: 'Spieler des Monats ' + m, k: 'award' }); extra += `<p class="gift"><em class="aw">★</em>Spieler des Monats ${m}!</p>`; } P.mGA = 0; }
    if (L.type === 'land') { P.caps++; extra += `<p class="gift">${flagEl(P.country)}Länderspiel Nr. ${P.caps}</p>`; }
    if (L.type === 'finale') { P.trophies.push({ s: L.season, club: P.club, name: 'Pokal ' + country(club(P.club).n).name }); extra += `<p class="gift">${ico('cup')}Pokalsieger mit ${esc(P.club)}!</p>`; }
    if (L.last) seasonEnd();
  }
  checkBadges();
  const xpHtml = gainXP(Math.round(((L.match ? 80 : 40) + R.myGoals * 20 + R.assists * 12 + stars * 5) * (first ? 1 : 0.5)));
  save();
  $('#rT').textContent = L.match ? (L.type === 'finale' ? 'Pokalsieg!' : 'Sieg!') : 'Level geschafft';
  $('#rS').innerHTML = [1, 2, 3].map((i) => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * 0.18}s">★</i>`).join('');
  const bk = L.scenes[0].star ? L.scenes[0].star.bonus : 'goal';
  $('#rO').innerHTML = [[L.match ? 'Spiel gewonnen' : 'Level geschafft', true], ['Sternspieler angespielt', R.starMate], [bk === 'goal' ? 'Stern im Tor getroffen' : 'Pass durch den Feldstern', R.starBonus]]
    .map(([t, on]) => `<p class="${on ? 'on' : ''}"><em>★</em><span>${t}</span><b>${on ? '✓' : '–'}</b></p>`).join('');
  $('#rB').innerHTML = (L.match ? `<p class="fin">Endstand ${R.goals} : ${R.sc - R.goals}</p>` : '') + (R.myGoals ? `<p><span>Deine Tore</span><b>${R.myGoals}</b></p>` : '') + (R.assists ? `<p><span>Vorlagen</span><b>${R.assists}</b></p>` : '') + R.bonus.map((b) => `<p><span>${b[0]}</span><b>+${b[1]}</b></p>`).join('') +
    `<p class="tot"><span>Münzen</span><b>${ico('coin')}+${coins}</b></p>` + xpHtml + (gotBag ? `<p class="gift">${ico('bag')}Neue Tasche bekommen</p>` : '') + extra;
  $('#rNext').style.display = ''; $('#rRetry').style.display = 'none'; $('#rAgain').style.display = '';
  $('#rNext').textContent = S.pro.pending ? 'Saisonabschluss' : 'Weiter';
  modal('#res', true); sfx.coin(); vib([20, 50, 20]);
}
function lose() {
  $('#rT').textContent = 'Niederlage';
  $('#rS').innerHTML = ''; $('#rO').innerHTML = '';
  $('#rB').innerHTML = `<p class="fin">Endstand ${R.goals} : ${R.sc - R.goals}</p><p class="muted">Du brauchst ${R.L.need} Tore aus ${R.L.scenes.length} Chancen. Versuch es nochmal.</p>` + gainXP(20 + R.myGoals * 10); save();
  $('#rNext').style.display = 'none'; $('#rRetry').style.display = ''; $('#rAgain').style.display = 'none';
  modal('#res', true);
}
$('#rNext').onclick = () => { sfx.click(); modal('#res', false); show('home'); }; // zurück zur Startübersicht, dort das nächste Level starten
$('#rAgain').onclick = () => { sfx.click(); modal('#res', false); start(R.n); }; // Level wiederholen, z. B. für mehr Sterne
$('#rRetry').onclick = () => { sfx.click(); modal('#res', false); start(R.n); };
$('#rHome').onclick = () => { sfx.click(); modal('#res', false); show('home'); };
$('#hudBack').onclick = () => { sfx.click(); modal('#pause', true); game.pause(true); holdRewind(true); };
$('#pGo').onclick = () => { modal('#pause', false); game.pause(false); holdRewind(false); };
$('#pRe').onclick = () => { modal('#pause', false); game.pause(false); closeRewind(); start(R.n); };
$('#pHome').onclick = () => { modal('#pause', false); game.pause(false); closeRewind(); show('home'); };

let bT = 0;
function banner(t, cls) { const b = $('#banner'); b.className = ''; void b.offsetWidth; b.textContent = t; b.className = 'on ' + cls; clearTimeout(bT); bT = setTimeout(() => (b.className = ''), cls === 'sub' ? 1300 : 1900); }
function modal(id, on) { $(id).classList.toggle('on', on); }
function toast(html) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; document.body.appendChild(t); setTimeout(() => t.remove(), 3800); }

/* ---------- Saisonende, Vereinswechsel, Kapitänsbinde ---------- */
function seasonEnd() {
  const P = S.pro, s = seasonOf(R.n);
  P.seasons++; P.clubSeasons++;
  P.history.push({ s, club: P.club, goals: P.sGoals });
  const top = scorerTable(s, SEASON_LEN, P.sGoals)[0], king = top.me && P.sGoals > 0;
  if (king) P.trophies.push({ s, club: P.club, name: 'Torschützenkönig', k: 'award' });
  P.pending = { s, goals: P.sGoals, king, offers: offers(P.club, true).map((c) => c.name) };
  P.sGoals = 0;
}
function openSeason() {
  const P = S.pro, pd = P.pending; if (!pd) return;
  const cur = club(P.club), willCap = !P.captain && P.clubSeasons >= 3;
  $('#seT').textContent = `Saison ${pd.s} beendet`;
  $('#seBody').innerHTML = `<div class="sstat"><span><b>${pd.goals}</b>Tore</span><span><b>${P.clubSeasons}</b>${P.clubSeasons === 1 ? 'Saison' : 'Saisons'} bei ${esc(short(P.club))}</span><span><b>${P.caps}</b>Länderspiele</span></div>${pd.king ? `<p class="gift king"><em class="aw">★</em>Torschützenkönig mit ${pd.goals} Toren!</p>` : ''}`;
  const card = (c, stay) => `<button class="offer ${stay ? 'stay' : ''}" data-club="${esc(c.name)}">${crestEl(c)}<span><b>${esc(c.name)}</b><small>${flagEl(c.n)} ${leagueOf(c)}${stay ? ' · bleiben' : ''}</small></span>${stay && willCap ? `<em>${ico('band')}Kapitän</em>` : stay ? '' : `<em class="up">${c.t > cur.t ? 'Topklub' : c.n !== cur.n ? 'Ausland' : 'Wechsel'}</em>`}</button>`;
  $('#seOff').innerHTML = pd.offers.map((n) => card(club(n), false)).join('') + card(cur, true);
  modal('#season', true); sfx.cheer(0);
}
$('#seOff').addEventListener('click', (e) => {
  const b = e.target.closest('[data-club]'); if (!b) return; const P = S.pro, name = b.dataset.club;
  sfx.click(); vib(20);
  if (name === P.club) {
    if (!P.captain && P.clubSeasons >= 3) { P.captain = true; setTimeout(() => { toast(`${ico('band')}<span><b>Kapitänsbinde!</b> Drei Saisons bei ${esc(P.club)} – du führst die Mannschaft an.</span>`); sfx.cheer(1); vib([30, 40, 60]); }, 400); }
  } else { P.club = name; P.clubSeasons = 0; P.captain = false; setTimeout(() => toast(`${ico('locker')}<span><b>Wechsel perfekt!</b> Willkommen bei ${esc(name)}.</span>`), 400); }
  P.pending = null; save(); modal('#season', false); show('home');
});

/* ---------- Einstieg: Land, Akademie, Name, Nummer ---------- */
const onb = { step: 0, country: null, academy: null, number: 10 };
const nr = (n) => String(n).padStart(2, '0'); // Rückennummern immer zweistellig: 00–99
function openOnb() {
  $('#onCountry').innerHTML = COUNTRIES.map((c) => `<button data-c="${c.id}">${flagEl(c.id, 'flag big')}<span>${c.name}</span></button>`).join('');
  $('#onQuick').innerHTML = [1, 7, 9, 10, 11, 23].map((n) => `<button data-n="${n}">${nr(n)}</button>`).join('');
  $('#onName').value = S.name && S.name !== 'Du' ? S.name : '';
  onbStep(0); $('#onb').classList.add('on'); $('#nav').classList.remove('on');
}
function renderAcad() {
  $('#onAcad').innerHTML = (onb.list = academies(onb.country || 'de')).map((a) => { const c = club(a.club); return `<button data-a="${a.id}">${crestEl(c)}<span><b>${a.name}</b><small>Profiteam: ${a.club} · ${TIERS[c.t]}</small><em>${a.perkName}: ${a.text}</em></span></button>`; }).join('');
}
function onbStep(i) { onb.step = i; $$('.ostep').forEach((s) => s.classList.toggle('on', +s.dataset.s === i)); $('#onBack').style.visibility = i ? 'visible' : 'hidden'; $('#onNum').textContent = nr(onb.number); }
$('#onCountry').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; initAudio(); sfx.click(); onb.country = b.dataset.c; renderAcad(); onbStep(1); });
$('#onAcad').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; sfx.click(); onb.academy = b.dataset.a; onbStep(2); });
$('#onBack').onclick = () => { sfx.click(); onbStep(Math.max(0, onb.step - 1)); };
const setNum = (n) => { onb.number = ((n % 100) + 100) % 100; $('#onNum').textContent = nr(onb.number); sfx.click(); };
$('#nMinus').onclick = () => setNum(onb.number - 1); $('#nPlus').onclick = () => setNum(onb.number + 1);
$('#onQuick').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) setNum(+b.dataset.n); });
$('#onGo').onclick = () => {
  const name = $('#onName').value.trim().slice(0, 12) || 'Talent', list = onb.list || academies(onb.country || 'de'), a = list.find((x) => x.id === onb.academy) || list[0];
  S.name = name; S.pro = newPro(onb.country || 'de', a.id, a.club, onb.number, name); S.pro.perk = a.perk; save();
  $('#onb').classList.remove('on'); sfx.cheer(0); vib([20, 40, 20]);
  toast(`${ico('locker')}<span><b>${esc(a.club)}</b> holt dich aus der eigenen Jugend zu den Profis. Deine Nummer: ${nr(onb.number)}.</span>`);
  show('home');
};

/* ---------- Anleitung ---------- */
function tutorial() {
  if (screen !== 'play' || !R || R.n > 5 || R.L.match || !game.canAim() || game.st.head) return hideHint();
  const h = game.hintTarget(); if (!h.mine) return hideHint();
  const k = R.L.kind, ownIsMe = game.ball.owner && game.ball.owner.me;
  const toMate = (k === 'pass' && ownIsMe && game.st.clock < 8 && R.tries < 2) || (k === 'flanke' && !ownIsMe) || (k === 'konter' && ownIsMe && game.ball.owner.pos.z > 28);
  const to = toMate && h.mate ? h.mate : h.goal, el = $('#hint');
  el.style.setProperty('--x0', h.ball.x + 'px'); el.style.setProperty('--y0', h.ball.y + 'px'); el.style.setProperty('--x1', to.x + 'px'); el.style.setProperty('--y1', to.y + 'px');
  $('#hintT').textContent = k === 'flanke' && !ownIsMe ? 'Flanke: schnell zu dir in den Strafraum wischen' : toMate ? 'Zieh vom Spieler aus eine Linie' : k === 'freistoss' ? 'Wische im Bogen für Effet' : k === 'schuss' ? 'Zum Tor wischen: kurz = platziert, lang = hart' : 'Wische Richtung Tor';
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
    lk = { scene, cam, rot: 2.6, drag: null, P: null, ballM };
    const cv = $('#gl');
    cv.addEventListener('pointerdown', (e) => { if (screen === 'locker') lk.drag = e.clientX; });
    addEventListener('pointermove', (e) => { if (lk.drag != null) { lk.rot += (e.clientX - lk.drag) * 0.012; lk.drag = e.clientX; } });
    addEventListener('pointerup', () => (lk.drag = null));
  }
  preview = { ...S.look }; buildPreview(); renderLockerUI();
}
function buildPreview() {
  if (lk.P) lk.scene.remove(lk.P.root);
  lk.P = makePlayer({ look: preview, kit: clubKit(preview.trikot) }); lk.P.root.traverse((m) => m.isMesh && (m.castShadow = true)); lk.scene.add(lk.P.root);
  if (S.pro) { lk.P.setNumber(S.pro.number, S.pro.name); lk.P.setCaptain(S.pro.captain); }
  const b = find('ball', preview.ball), cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = b.c[0]; g.fillRect(0, 0, 256, 128); g.fillStyle = b.c[1];
  for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i * 47) % 256, 20 + (i % 3) * 44, 11, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; lk.ballM.material.map = t; lk.ballM.material.needsUpdate = true;
}
function renderLocker(dt) {
  if (!lk || !lk.P) return; const r = game.renderer, w = innerWidth, h = innerHeight;
  if (lk.drag == null) lk.rot += dt * 0.25;
  if (lkCat === 'celeb') { if (lk.P.state !== 'cheer' || lk.P.st > (preview.celeb === 'salto' ? 2.4 : 3.6)) lk.P.act('cheer', { cel: preview.celeb }); } // Torjubel vorführen
  else if (lk.P.state === 'cheer') lk.P.state = 'loco';
  lk.P.root.rotation.y = lk.rot; lk.P.update(dt, 0);
  const top = 70, panel = $('#lockPanel').getBoundingClientRect().height, f = Math.max(0.25, (h - panel - top) / h);
  const D = 2.25 / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * f);
  lk.cam.aspect = w / h; lk.cam.fov = 30; lk.cam.setViewOffset(w, h, 0, (panel - top) / 2, w, h); lk.cam.updateProjectionMatrix();
  lk.cam.position.set(0, 1.0, D); lk.cam.lookAt(0, 0.98, 0);
  game.post.render(lk.scene, lk.cam);
}
const swatch = (cat, it) => {
  if (cat === 'ball') return `<span class="bsw" style="--a:${it.c[0]};--b:${it.c[1]}"></span>`;
  if (cat === 'hair') return `<span class="hsw">${ico('h-' + it.id)}</span>`;
  if (cat === 'celeb') return `<span class="esw">${it.e}</span>`;
  if (cat === 'trikot') { const k = clubKit(it.id); return `<span class="ksw" style="--a:${k[0]};--b:${k[1]};--c:${k[3]}"></span>`; }
  return `<span class="csw" style="--a:${it.id}"></span>`;
};
const VERB = { hair: ['Auswählen', 'Ausgewählt'], hairCol: ['Färben', 'Gefärbt'], skin: ['Auswählen', 'Ausgewählt'], boots: ['Anziehen', 'Angezogen'], ball: ['Mitnehmen', 'Im Spiel'], celeb: ['Auswählen', 'Ausgewählt'], trikot: ['Anziehen', 'Angezogen'] };
function renderLockerUI() {
  $('#lkTabs').innerHTML = CATS.map(([k, l]) => `<button class="${k === lkCat ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('');
  $('#lkGrid').innerHTML = ITEMS[lkCat].map((it) => {
    const own = owns(lkCat, it.id), eq = S.look[lkCat] === it.id, pv = preview[lkCat] === it.id;
    return `<button class="it r${it.r} ${eq ? 'eq' : ''} ${pv ? 'pv' : ''} ${own ? '' : 'locked'}" data-id="${it.id}">${swatch(lkCat, it)}<span class="nm">${it.name}</span>${own ? (eq ? `<span class="tag">${ico('check')}</span>` : '') : `<span class="price">${ico('coin')}${fmt(it.p)}</span>`}</button>`;
  }).join('');
  const it = find(lkCat, preview[lkCat]), own = owns(lkCat, it.id), act = $('#lkAct');
  const [vb, done] = VERB[lkCat] || VERB.hair;
  if (S.look[lkCat] === it.id) { act.textContent = done; act.className = 'btn dim'; act.disabled = true; }
  else if (own) { act.textContent = vb; act.className = 'btn go'; act.disabled = false; }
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
  $('#bagInfo').textContent = S.bags ? 'Tippe zum Öffnen' : `Alle 5 Level und für jeden Sieg im Spiel gibt es eine Tasche. Noch ${5 - S.bagStep} Level.`;
  $('#bigBag').classList.toggle('has', !!S.bags);
}
function roll() {
  const pool = []; CATS.forEach(([cat]) => ITEMS[cat].forEach((it) => { if (!owns(cat, it.id) && cat !== 'skin') pool.push({ cat, it }); }));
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

/* ---------- Profi ---------- */
function renderProfile() {
  const P = S.pro; if (!P) return; checkBadges();
  const c = club(P.club), a = academy(P), k = c.c;
  $('#proBody').innerHTML = `
    <div class="pcard" style="--a:${k[0]};--b:${k[3]}">
      <div class="pnum">${nr(P.number)}</div>${crestEl(c, 'crest pc')}
      <div class="pinfo"><b>${esc(P.name)}</b><span>${flagEl(P.country)}${esc(country(P.country).name)}</span><span>${flagEl(c.n)}${esc(c.name)} · ${leagueOf(c)}</span>${P.captain ? `<em>${ico('band')}Kapitän</em>` : `<small>Kapitänsbinde nach 3 Saisons im Verein (${P.clubSeasons}/3)</small>`}</div>
    </div>
    <div class="pstats">
      <span><b>${P.seasons + 1}</b>Saison</span><span><b>${P.goals}</b>Tore</span><span><b>${P.assists}</b>Vorlagen</span><span><b>${P.caps}</b>Länderspiele</span><span><b>${P.trophies.length}</b>Titel</span><span><b>${totalStars()}</b>Sterne</span>
    </div>
    <div class="psec xpsec"><h3>Erfahrung · Stufe ${P.xlv}</h3><div class="xpbar"><i style="width:${Math.round(P.xp / xpNeed(P.xlv) * 100)}%"></i></div><p class="muted">${P.xp} / ${xpNeed(P.xlv)} EP bis Stufe ${P.xlv + 1} · Erfahrung gibt es für jedes Spiel</p>
      ${P.pts ? `<p class="pts">${P.pts} ${P.pts === 1 ? 'Punkt' : 'Punkte'} zu verteilen</p>` : ''}
      <div class="attrs">${ATTR.map(([k, n, t]) => `<div class="at"><span><b>${n}</b><small>${t}</small></span><div class="abar"><i style="width:${P.attr[k]}%"></i></div><em>${P.attr[k]}</em><button class="rb" data-up="${k}" ${P.pts && P.attr[k] < ATTR_MAX ? '' : 'disabled'}>+</button></div>`).join('')}</div></div>
    <div class="psec"><h3>Rückennummer</h3><div class="numpick sm"><button class="rb" data-dn="-1">–</button><div>${nr(P.number)}</div><button class="rb" data-dn="1">+</button></div></div>
    <div class="psec"><h3>Akademie</h3><p>${esc(a ? a.name : '')} · <b>${a ? a.perkName : ''}</b> – ${a ? a.text : ''}</p></div>
    <div class="psec"><h3>Laufbahn</h3>${P.history.length ? P.history.slice().reverse().map((h) => `<p class="hrow"><span>Saison ${h.s}</span><b>${esc(h.club)}</b><span>${h.goals} Tore</span></p>`).join('') : '<p class="muted">Deine erste Saison läuft.</p>'}
    ${P.trophies.map((t) => `<p class="hrow tro">${t.k === 'award' ? '<em class="aw">★</em>' : ico('cup')}<b>${esc(t.name)}</b><span>Saison ${t.s} · ${esc(t.club)}</span></p>`).join('')}</div>
    ${badgesHtml()}
    ${scorersHtml()}`;
}
$('#proBody').addEventListener('click', (e) => { const u = e.target.closest('[data-up]'); if (u) { const P = S.pro, k = u.dataset.up; if (P.pts > 0 && P.attr[k] < ATTR_MAX) { P.pts--; P.attr[k] = Math.min(ATTR_MAX, P.attr[k] + ATTR_STEP); save(); sfx.pop(); vib(15); renderProfile(); } return; }
  const b = e.target.closest('[data-dn]'); if (!b) return; sfx.click(); S.pro.number = (S.pro.number + +b.dataset.dn + 100) % 100; save(); renderProfile(); game.menu(S.look, clubKit(), S.pro.number, S.pro.captain, S.pro.name); });

/* ---------- Torjägerliste und Auszeichnungen ---------- */
const MONTHS = ['Oktober', 'Januar', 'April'];
const FN = ['Luca', 'Jonas', 'Mateo', 'Noah', 'Elias', 'Rafael', 'Milan', 'Tom', 'Kai', 'Nico', 'Leon', 'Samu', 'Iker', 'Dario', 'Emil', 'Theo', 'Bruno', 'Malik', 'Yannick', 'Oskar', 'Arda', 'Lior'];
const LN = ['Brandt', 'Ferreira', 'Kovač', 'Lindqvist', 'Moreau', 'Santini', 'Okafor', 'Petersen', 'Navarro', 'Hoffmann', 'Duarte', 'Novak', 'Berger', 'Costa', 'Jansen', 'Romero', 'Keller', 'Dubois', 'Szabo', 'Vidal', 'Yıldız', 'Mensah'];
const srng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function rivals(s) { // simulierte Torjäger der eigenen Liga, je Saison neu
  const P = S.pro, my = club(P.club), r = srng(s * 977 + [...my.n].reduce((a, c) => a + c.charCodeAt(0), 0) * 31);
  const pool = CLUBS.filter((c) => c.n === my.n && c.name !== P.club);
  const ln = LN.slice().sort(() => r() - 0.5);
  return Array.from({ length: 6 }, (_, i) => ({ name: FN[(r() * FN.length) | 0] + ' ' + ln[i], club: pool.length ? pool[(r() * pool.length) | 0].name : '', rate: 1.02 - i * 0.13 + r() * 0.12 }));
}
const cshort = (n) => { const w = n.split(' ').filter((x) => x.length > 2 && !/^\d+$/.test(x)); return (w[w.length - 1] || n).slice(0, 12); };
function scorerTable(s, k, mine) { // k = gespielte Level der Saison
  const P = S.pro, rows = rivals(s).map((x) => ({ ...x, goals: Math.floor(x.rate * k + 0.35) }));
  rows.push({ name: P.name, club: P.club, goals: mine, me: true });
  return rows.sort((a, b) => b.goals - a.goals || (b.me ? 1 : 0) - (a.me ? 1 : 0));
}
function scorersHtml() {
  const P = S.pro, s = seasonOf(S.level), k = idxOf(S.level) - 1, t = scorerTable(s, k, P.sGoals), me = t.findIndex((x) => x.me);
  const row = (x, i) => `<p class="${x.me ? 'me' : ''}"><em>${i + 1}.</em><span>${esc(x.name)} <small>${esc(cshort(x.club))}</small></span><b>${x.goals}</b></p>`;
  return `<div class="psec"><h3>Torjägerliste · Saison ${s}</h3><div class="scorers">${t.slice(0, 5).map(row).join('')}${me >= 5 ? row(t[me], me) : ''}</div>
    <p class="muted">Bester Torschütze der Saison wird Torschützenkönig. Spieler des Monats: 4 Tore oder Vorlagen in 5 Leveln.</p></div>`;
}

/* ---------- Stadionsprecher ---------- */
let anT = 0, anT2 = 0;
function hideAnnounce() { clearTimeout(anT); clearTimeout(anT2); $('#announce').classList.remove('on', 'two'); }
function mateName(num) { // Mitspieler bekommen feste Namen je Verein und Nummer
  const k = (R && R.L.type === 'land' ? S.pro.country : S.pro.club) + '#' + num, r = srng([...k].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  return [FN[(r() * FN.length) | 0], LN[(r() * LN.length) | 0]];
}
function announce(r) {
  const P = S.pro, land = R.L.type === 'land', team = land ? country(P.country).name : P.club, num = r.me ? P.number : r.num || 0;
  let first, last;
  if (r.me) { const w = P.name.trim().split(/\s+/); last = w.pop(); first = w.join(' '); } else [first, last] = mateName(num);
  const el = $('#announce');
  el.innerHTML = `<p class="l1">Tor für ${land ? '' : 'den '}<b>${esc(team)}</b>!</p><p class="l2">Torschütze mit der Nummer <b class="nr">${num}</b></p><p class="l3">${first ? `<span>${esc(first)} …</span>` : ''}<b>${esc(last)}</b>!</p>`;
  hideAnnounce(); anT = setTimeout(() => { el.classList.add('on'); sfx.pop(); anT2 = setTimeout(() => el.classList.add('two'), 1300); }, 1500);
}

/* ---------- Erfolge ---------- */
const BADGES = [
  ['first', '⚽', 'Erstes Tor', 'Triff zum ersten Mal', (s) => s.goals >= 1, 50],
  ['g25', '🔥', 'Torjäger', '25 Tore', (s) => s.goals >= 25, 150],
  ['g100', '💯', 'Hundert', '100 Tore', (s) => s.goals >= 100, 500],
  ['head10', '🙆', 'Kopfballungeheuer', '10 Kopfballtore', (s) => s.head >= 10, 200],
  ['vol5', '🦶', 'Volleykünstler', '5 Volleytore', (s) => s.volley >= 5, 250],
  ['lk5', '🎯', 'Lattenkreuz', '5 Tore in den Winkel', (s) => s.lk >= 5, 250],
  ['curve10', '🌀', 'Effet-Meister', '10 Tore mit Effet', (s) => s.curve >= 10, 200],
  ['reb3', '🧹', 'Abstauber', '3 Tore nach Abpraller', (s) => s.reb >= 3, 150],
  ['rain', '🌧️', 'Regenspieler', 'Tor im Regen', (s) => s.envs.includes('regen'), 80],
  ['snow', '❄️', 'Tor im Schnee', 'Tor bei Schneefall', (s) => s.envs.includes('schnee'), 80],
  ['allw', '🌦️', 'Allwetter', 'Tor bei Tag, Abend, Nacht, Regen und Schnee', (s) => ['tag', 'abend', 'nacht', 'regen', 'schnee'].every((e) => s.envs.includes(e)), 300],
  ['as10', '🤝', 'Vorbereiter', '10 Vorlagen', (s) => s.assists >= 10, 200],
  ['st50', '⭐', 'Sternsammler', '50 Sterne', () => totalStars() >= 50, 250],
  ['cup', '🏆', 'Pokalheld', 'Gewinne einen Pokal', () => !!(S.pro && S.pro.trophies.some((t) => t.k !== 'award')), 400],
];
function countGoal(r) {
  const s = S.stats;
  if (r.me) { s.goals++; if (r.header) s.head++; if (r.volley) s.volley++; if (r.corner) s.lk++; if (r.curve) s.curve++; if (r.rebound) s.reb++; if (r.env && !s.envs.includes(r.env)) s.envs.push(r.env); }
  if (r.assist) s.assists++;
  save(); checkBadges();
}
function checkBadges() {
  if (!S.stats || !S.pro) return; let n = 0;
  for (const [id, e, name, , ok, coins] of BADGES) if (!S.badges.includes(id) && ok(S.stats)) {
    S.badges.push(id); S.coins += coins; n++;
    setTimeout(() => { toast(`<span class="bdg">${e}</span><div>Erfolg freigeschaltet: <b>${esc(name)}</b><br><small>+${coins} Münzen</small></div>`); sfx.coin(); }, 2600 + n * 1500);
  }
  if (n) save();
}
function badgesHtml() {
  const got = BADGES.filter((b) => S.badges.includes(b[0])).length;
  return `<div class="psec"><h3>Erfolge · ${got}/${BADGES.length}</h3><div class="badges">${BADGES.map(([id, e, name, txt, , c]) => { const on = S.badges.includes(id); return `<div class="bd ${on ? 'on' : ''}"><span>${e}</span><b>${esc(name)}</b><small>${esc(txt)}</small>${on ? '' : `<em>${ico('coin')}${c}</em>`}</div>`; }).join('')}</div></div>`;
}

/* ---------- Einstellungen ---------- */
function syncSettings() {
  $('#sSnd').classList.toggle('on', S.sound); $('#sVib').classList.toggle('on', S.vib); $('#sInv').classList.toggle('on', !!S.invCam);
  $$('#sLine button').forEach((b) => b.classList.toggle('on', +b.dataset.w === (S.lineW || 1)));
  $('#sFans').value = Math.round((S.volFans ?? 1) * 100); $('#sFx').value = Math.round((S.volFx ?? 1) * 100);
}
$$('.gear').forEach((g) => (g.onclick = () => { sfx.click(); syncSettings(); modal('#settings', true); }));
$('#sInv').onclick = (e) => { S.invCam = !S.invCam; game.prefs.invCam = S.invCam; e.currentTarget.classList.toggle('on', S.invCam); save(); };
$('#sLine').onclick = (e) => { const b = e.target.closest('[data-w]'); if (!b) return; S.lineW = +b.dataset.w; game.prefs.lineW = S.lineW; save(); syncSettings(); sfx.click(); };
const vol = () => { S.volFans = $('#sFans').value / 100; S.volFx = $('#sFx').value / 100; setVolumes(S.volFans, S.volFx); };
$('#sFans').oninput = $('#sFx').oninput = vol; $('#sFans').onchange = $('#sFx').onchange = () => { vol(); save(); sfx.kick(); };
$('#sSnd').onclick = (e) => { S.sound = !S.sound; setSound(S.sound); e.currentTarget.classList.toggle('on', S.sound); save(); };
$('#sVib').onclick = (e) => { S.vib = !S.vib; e.currentTarget.classList.toggle('on', S.vib); save(); };
$('#sReset').onclick = () => { if (confirm('Spielstand wirklich löschen?')) reset(); };
$('#sClose').onclick = () => modal('#settings', false);
$$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m && m.id === 'settings') modal('#settings', false); }));

/* ---------- Start ---------- */
show('home');
if (!S.pro) openOnb();
setTimeout(() => document.body.classList.add('ready'), 300);
addEventListener('pointerdown', initAudio, { once: true });
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
window.__fl = { S, game, start, level, show, idxOf };
