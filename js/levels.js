// Level-Generator: jedes Level ist eine feste, lösbare Spielsituation.
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const CLUBS = [
  ['SV Hafenstadt', '#e23b3b', '#ffffff'], ['FC Nordlicht', '#f2c230', '#1c1f2b'], ['Eintracht Talberg', '#2a2a2e', '#e8e8e8'], ['TSV Grünau', '#28a25a', '#ffffff'],
  ['Union Kesselbach', '#8a1c2b', '#f0d9a0'], ['VfR Sonnenfeld', '#f07a1a', '#ffffff'], ['Borussia Ostheim', '#ffe14d', '#121212'], ['SC Weißenstein', '#f5f5f5', '#c8102e'],
  ['Rot-Blau Seehafen', '#c8102e', '#1d3b8f'], ['Athletik Bergtal', '#6f2dbd', '#ffffff'], ['FC Mühlenbach', '#0f7c8c', '#f4e04d'], ['Dynamo Eisenberg', '#3a6fd8', '#ffffff'],
];
export const CUPS = [
  { name: 'Stadtpokal', from: 1, to: 30, prize: ['ball', 'nacht'] },
  { name: 'Landesliga', from: 31, to: 70, prize: ['kit', 'gruen'] },
  { name: 'Regionalliga', from: 71, to: 120, prize: ['hairCol', '#e8e4dc'] },
  { name: 'Zweite Liga', from: 121, to: 180, prize: ['boots', '#e5b53a'] },
  { name: 'Meisterschaft', from: 181, to: 250, prize: ['kit', 'schwarz'] },
  { name: 'Kontinentalpokal', from: 251, to: 340, prize: ['ball', 'gold'] },
];
export const cupOf = (n) => CUPS.find((c) => n >= c.from && n <= c.to) || { name: 'Legenden-Tour', from: 341, to: 99999 };
export const clubOf = (n) => CLUBS[(Math.floor(n / 10) * 7 + n) % CLUBS.length];

const R = (r, a, b) => a + r() * (b - a);
const distSeg = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz; let t = l ? ((p.x - a.x) * dx + (p.z - a.z) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz); };

function situation(r, n, kind) {
  const d = Math.min(1, (n - 1) / 90);
  const L = { kind, ball: { x: 0, z: 18 }, mates: [], defs: [], wall: null, keeper: 0.25 + d * 0.6, need: 0 };
  if (kind === 'schuss') {
    L.ball = { x: R(r, -9, 9), z: R(r, 14 + d * 4, 20 + d * 6) };
    const k = 1 + Math.round(d * 2 + r());
    for (let i = 0; i < k; i++) { const t = R(r, 0.3, 0.7); L.defs.push({ x: L.ball.x * (1 - t) + R(r, -4, 4), z: L.ball.z * (1 - t) + 2 }); }
  } else if (kind === 'freistoss') {
    L.ball = { x: R(r, -12, 12), z: R(r, 19, 25) };
    const ang = Math.atan2(-L.ball.x, -L.ball.z), wx = L.ball.x + Math.sin(ang) * 9.15, wz = L.ball.z + Math.cos(ang) * 9.15, cnt = 3 + Math.round(d * 2);
    L.wall = { x: wx, z: wz, n: cnt, a: ang };
  } else {
    const side = r() < 0.5 ? -1 : 1, hops = kind === 'doppelpass' ? 2 : 1;
    L.need = hops;
    L.ball = { x: side * R(r, 12, 19), z: R(r, 22, 30) };
    let prev = L.ball;
    for (let h = 0; h < hops; h++) {
      const last = h === hops - 1;
      const m = last ? { x: R(r, -5, 5), z: R(r, 10, 14) } : { x: side * R(r, 2, 8), z: R(r, 18, 23) };
      L.mates.push(m); prev = m;
    }
    // Verteidiger stellen den direkten Weg zum Tor zu
    const g = { x: 0, z: 0 };
    for (let i = 0; i < 3 + Math.round(d); i++) { const t = 0.25 + i * 0.17; L.defs.push({ x: L.ball.x * (1 - t) + R(r, -1, 1), z: L.ball.z * (1 - t) + R(r, -1, 1) }); }
    if (d > 0.3) L.defs.push({ x: L.mates[L.mates.length - 1].x + R(r, -3, 3), z: R(r, 5, 7) });
    // Passwege frei halten
    const chain = [L.ball, ...L.mates];
    L.defs = L.defs.filter((p) => { for (let i = 0; i < chain.length - 1; i++) if (distSeg(p, chain[i], chain[i + 1]) < 2.2) return false; return Math.hypot(p.x - chain[chain.length - 1].x, p.z - chain[chain.length - 1].z) > 2.5; });
    void g;
  }
  // nicht direkt auf dem Ball oder im Fünfer stehen
  L.defs = L.defs.filter((p) => Math.hypot(p.x - L.ball.x, p.z - L.ball.z) > 2.5 && p.z > 3);
  return L;
}

export function level(n) {
  const r = rng(n * 9301 + 49297);
  if (n % 10 === 0) {
    const club = clubOf(n);
    return { n, match: true, club, need: 2, scenes: [0, 1, 2].map((i) => situation(rng(n * 31 + i), n + 3, ['pass', 'schuss', 'freistoss'][(i + n / 10) % 3])) };
  }
  let kind;
  if (n === 1) kind = 'schuss'; else if (n === 2) kind = 'pass'; else if (n === 3) kind = 'freistoss';
  else { const x = r(); kind = x < 0.34 ? 'schuss' : x < 0.68 ? 'pass' : x < 0.88 ? 'freistoss' : n > 12 ? 'doppelpass' : 'pass'; }
  const sc = situation(r, n, kind); if (n === 1) { sc.defs = []; sc.ball = { x: -2, z: 15 }; sc.keeper = 0.1; }
  return { n, match: false, club: clubOf(n), scenes: [sc] };
}
