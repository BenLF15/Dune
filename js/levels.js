// Spielsituationen pro Level: Saison mit Trainingsszenen, Spieltagen, Länderspiel und Pokalfinale.
import { CLUBS, COUNTRIES, club, country, typeOf, seasonOf, idxOf, SEASON_LEN } from './career.js';

const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (r, a, b) => a + r() * (b - a);
const far = (p, list, d) => list.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > d);
export const KINDS = { schuss: 'Abschluss', pass: 'Kombination', freistoss: 'Freistoß', flanke: 'Flanke & Kopfball', konter: 'Konter' };

export function situation(r, d, kind) {
  const L = { kind, ball: { x: 0, z: 18 }, me: null, mates: [], defs: [], wall: null, keeper: Math.min(0.92, 0.22 + d * 0.62), diff: d };
  const side = r() < 0.5 ? -1 : 1;
  if (kind === 'schuss') {
    L.ball = { x: R(r, -10, 10), z: R(r, 17, 23 + d * 5) };
    L.mates.push({ x: -side * R(r, 8, 14), z: R(r, 12, 18) });
    const k = 1 + Math.round(d * 2.2 + r() * 0.8);
    for (let i = 0; i < k; i++) L.defs.push({ x: L.ball.x * 0.6 + R(r, -5, 5), z: R(r, 9, L.ball.z - 4) });
  } else if (kind === 'freistoss') {
    L.ball = { x: R(r, -11, 11), z: R(r, 19, 25) };
    const a = Math.atan2(-L.ball.x, -L.ball.z);
    L.wall = { x: L.ball.x + Math.sin(a) * 9.15, z: L.ball.z + Math.cos(a) * 9.15, n: 3 + Math.round(d * 2), a };
    L.mates.push({ x: R(r, -6, 6), z: R(r, 8, 12) });
    L.defs.push({ x: L.mates[0].x + R(r, -1.5, 1.5), z: L.mates[0].z - 1.4 });
  } else if (kind === 'flanke') {
    L.ball = { x: side * R(r, 19, 26), z: R(r, 9, 16) };
    L.me = { x: side * R(r, -3, 3), z: R(r, 9, 12.5) };
    L.mates.push({ x: side * R(r, 21, 26), z: L.ball.z });
    L.mates.push({ x: -side * R(r, 5, 9), z: R(r, 12, 16) });
    L.defs.push({ x: L.me.x + R(r, -1, 1), z: L.me.z - 2.2 });
    if (d > 0.15) L.defs.push({ x: L.ball.x - side * R(r, 4, 6), z: L.ball.z - R(r, 1, 3) });
    if (d > 0.45) L.defs.push({ x: -side * R(r, 2, 5), z: R(r, 5, 7) });
  } else if (kind === 'konter') {
    L.ball = { x: R(r, -6, 6), z: R(r, 38, 46) };
    L.mates.push({ x: -16 * side + R(r, -2, 2), z: L.ball.z - R(r, 2, 6) }, { x: 14 * side + R(r, -2, 2), z: L.ball.z - R(r, 4, 9) });
    const k = 2 + Math.round(d * 1.6);
    for (let i = 0; i < k; i++) L.defs.push({ x: R(r, -12, 12), z: R(r, 16, 30) });
  } else { // pass: Kombination über außen
    L.ball = { x: side * R(r, 12, 19), z: R(r, 22, 30) };
    L.mates.push({ x: side * R(r, 0, 6), z: R(r, 13, 18) }, { x: -side * R(r, 6, 12), z: R(r, 10, 16) });
    const k = 2 + Math.round(d * 2);
    for (let i = 0; i < k; i++) L.defs.push({ x: R(r, -12, 12), z: R(r, 8, 22) });
  }
  // Sterne: ein Mitspieler trägt einen Stern (anspielen = 2. Stern); 3. Stern: Stelle im Tor treffen oder Pass durch den Stern auf dem Feld
  const cands = [...L.mates.map((m, i) => ({ i, p: m })), ...(L.me ? [{ i: -1, p: L.me }] : [])].filter((c) => !(L.me && c.i === 0 && kind === 'flanke'));
  const sm = cands[Math.floor(r() * cands.length)] || { i: 0, p: L.mates[0] };
  if (r() < 0.5 || kind === 'freistoss') L.star = { mate: sm.i, bonus: 'goal', gx: (r() < 0.5 ? -1 : 1) * R(r, 1.2, 3.0), gy: R(r, 0.5, 1.9) };
  else { const t = R(r, 0.4, 0.6), side = r() < 0.5 ? -1 : 1; L.star = { mate: sm.i, bonus: 'field', fx: L.ball.x + (sm.p.x - L.ball.x) * t + side * R(r, 0, 1.2), fz: L.ball.z + (sm.p.z - L.ball.z) * t }; }
  // niemand auf dem Ball oder direkt neben einem Mitspieler
  const mine = [L.ball, ...(L.me ? [L.me] : []), ...L.mates];
  L.defs = L.defs.filter((p) => p.z > 4 && Math.hypot(p.x - L.ball.x, p.z - L.ball.z) > 4 && far(p, L.mates, 1.4));
  void mine;
  return L;
}

const TRAIN = ['schuss', 'pass', 'freistoss', 'flanke', 'konter'];
function opponentClub(n, myClub) {
  const me = club(myClub), same = CLUBS.filter((c) => c.name !== myClub && c.n === me.n);
  const pool = typeOf(n) === 'finale' ? same.filter((c) => c.t >= me.t) : same.filter((c) => Math.abs(c.t - me.t) <= 1);
  const list = pool.length ? pool : same.length ? same : CLUBS.filter((c) => c.name !== myClub);
  return list[(n * 7 + seasonOf(n) * 3) % list.length];
}
function opponentCountry(n, mine) {
  const list = COUNTRIES.filter((c) => c.id !== mine);
  return list[(n * 5 + 3) % list.length];
}

// Wetter und Tageszeit pro Level: meist Flutlicht, dazu Tag, Abendsonne, Regen und im Winter Schnee
export const WEATHER = { nacht: 'Flutlicht', tag: 'Tagspiel', abend: 'Abendsonne', regen: 'Regen', schnee: 'Schnee' };
export function weatherOf(n) {
  if (n <= 2) return n === 1 ? 'nacht' : 'tag';
  const r = rng(n * 7919 + 131)(), i = idxOf(n), winter = i >= 6 && i <= 10;
  if (typeOf(n) === 'finale') return 'nacht';
  if (winter && r < 0.22) return 'schnee';
  return r < 0.4 ? 'nacht' : r < 0.62 ? 'tag' : r < 0.8 ? 'abend' : 'regen';
}

// Stadion pro Level: wechselt zufällig, nie zweimal dasselbe hintereinander; das Pokalfinale steigt in der großen Schüssel
export const STADIUMS = { arena: 'Flutlicht-Arena', kessel: 'Hexenkessel', tradition: 'Traditionsplatz', sportpark: 'Sportpark', schuessel: 'Schüssel' };
const SK = Object.keys(STADIUMS);
export function stadiumOf(n) {
  if (n <= 1) return 'arena';
  if (typeOf(n) === 'finale') return 'schuessel';
  const prev = stadiumOf(n - 1), r = rng(n * 4547 + 17)(), opts = SK.filter((k) => k !== prev);
  return opts[(r * opts.length) | 0];
}

// Ein Level: type normal (eine Szene), liga/land/finale (3 Chancen, 2 Tore nötig)
export function level(n, pro = {}) {
  const r = rng(n * 9301 + 49297), type = typeOf(n), s = seasonOf(n), i = idxOf(n);
  const tier = club(pro.club || 'SC Breisgau').t;
  const d = Math.min(1, (n - 1) / 110 + (tier - 1) * 0.04);
  const base = { n, type, season: s, idx: i, last: i === SEASON_LEN, weather: weatherOf(n), stadium: stadiumOf(n) };
  if (type === 'normal') {
    let kind = n <= 5 ? TRAIN[n - 1] : TRAIN[Math.floor(r() * TRAIN.length)];
    if (n > 5 && kind === 'konter' && r() < 0.4) kind = 'schuss';
    const sc = situation(r, d, kind);
    if (n === 1) { sc.defs = []; sc.ball = { x: -2, z: 15 }; sc.keeper = 0.08; sc.mates = [{ x: 10, z: 14 }]; }
    if (n === 2) { sc.defs = sc.defs.slice(0, 1); sc.keeper = 0.15; }
    if (n === 4) { sc.defs = sc.defs.slice(0, 1); sc.keeper = 0.2; }
    return { ...base, match: false, kind, scenes: [sc] };
  }
  const opp = type === 'land' ? opponentCountry(n, pro.country) : opponentClub(n, pro.club || 'SC Breisgau');
  const md = Math.min(1, d + (type === 'finale' ? 0.12 : 0.05));
  const kinds = [['pass', 'schuss', 'flanke'], ['konter', 'freistoss', 'flanke'], ['flanke', 'pass', 'schuss']][(n + s) % 3];
  return {
    ...base, match: true, need: 2,
    opp: type === 'land' ? { name: opp.name, kit: opp.kit, flag: opp.id } : { name: opp.name, kit: opp.c },
    scenes: kinds.map((k, j) => situation(rng(n * 31 + j), md, k)),
  };
}
export { country };
