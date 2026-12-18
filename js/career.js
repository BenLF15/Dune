// Länder, Akademien, Vereine und Saisonplan.
export const COUNTRIES = [
  { id: 'de', name: 'Deutschland', flag: ['#000000', '#dd0000', '#ffce00'], dir: 'h', kit: ['#f4f5f7', '#111111', '#f4f5f7', '#111111'] },
  { id: 'at', name: 'Österreich', flag: ['#ed2939', '#ffffff', '#ed2939'], dir: 'h', kit: ['#e41b2a', '#ffffff', '#e41b2a', '#ffffff'] },
  { id: 'ch', name: 'Schweiz', flag: ['#d52b1e'], cross: true, kit: ['#d52b1e', '#ffffff', '#d52b1e', '#ffffff'] },
  { id: 'fr', name: 'Frankreich', flag: ['#0055a4', '#ffffff', '#ef4135'], dir: 'v', kit: ['#1e3c8c', '#ffffff', '#e4222b', '#ffffff'] },
  { id: 'it', name: 'Italien', flag: ['#009246', '#ffffff', '#ce2b37'], dir: 'v', kit: ['#2a6bd6', '#ffffff', '#2a6bd6', '#ffffff'] },
  { id: 'es', name: 'Spanien', flag: ['#aa151b', '#f1bf00', '#aa151b'], dir: 'h', w: [1, 2, 1], kit: ['#c8102e', '#1d2b5e', '#1d2b5e', '#f1bf00'] },
  { id: 'nl', name: 'Niederlande', flag: ['#ae1c28', '#ffffff', '#21468b'], dir: 'h', kit: ['#f36c21', '#ffffff', '#f36c21', '#ffffff'] },
  { id: 'be', name: 'Belgien', flag: ['#000000', '#fdda24', '#ef3340'], dir: 'v', kit: ['#c8102e', '#c8102e', '#c8102e', '#fdda24'] },
  { id: 'pt', name: 'Portugal', flag: ['#006600', '#ff0000'], dir: 'v', w: [2, 3], kit: ['#c8102e', '#0f6b2f', '#c8102e', '#f5d130'] },
  { id: 'en', name: 'England', flag: ['#ffffff'], cross: '#cf142b', kit: ['#ffffff', '#1d2b5e', '#ffffff', '#1d2b5e'] },
  { id: 'pl', name: 'Polen', flag: ['#ffffff', '#dc143c'], dir: 'h', kit: ['#ffffff', '#dc143c', '#ffffff', '#dc143c'] },
  { id: 'hr', name: 'Kroatien', flag: ['#ff0000', '#ffffff', '#171796'], dir: 'h', kit: ['#e8202a', '#ffffff', '#171796', '#ffffff'] },
  { id: 'tr', name: 'Türkei', flag: ['#e30a17'], crescent: true, kit: ['#e30a17', '#ffffff', '#e30a17', '#ffffff'] },
  { id: 'br', name: 'Brasilien', flag: ['#009c3b'], diamond: true, kit: ['#f7d417', '#1b48b5', '#ffffff', '#0b8a3b'] },
  { id: 'ar', name: 'Argentinien', flag: ['#74acdf', '#ffffff', '#74acdf'], dir: 'h', kit: ['#8cc6ef', '#111111', '#ffffff', '#ffffff'] },
  { id: 'us', name: 'USA', flag: ['#b22234', '#ffffff', '#b22234', '#ffffff', '#b22234'], dir: 'h', kit: ['#ffffff', '#1d2b5e', '#ffffff', '#c8102e'] },
  { id: 'jp', name: 'Japan', flag: ['#ffffff'], dot: true, kit: ['#1b3c9c', '#ffffff', '#1b3c9c', '#ffffff'] },
  { id: 'ng', name: 'Nigeria', flag: ['#008751', '#ffffff', '#008751'], dir: 'v', kit: ['#0b8a4e', '#ffffff', '#0b8a4e', '#ffffff'] },
];
export const country = (id) => COUNTRIES.find((c) => c.id === id) || COUNTRIES[0];
export function flagCSS(c) {
  if (c.cross) return `linear-gradient(${c.cross === true ? '#fff' : c.cross},${c.cross === true ? '#fff' : c.cross}) center/22% 60% no-repeat,linear-gradient(${c.cross === true ? '#fff' : c.cross},${c.cross === true ? '#fff' : c.cross}) center/60% 22% no-repeat,${c.flag[0]}`;
  if (c.dot) return `radial-gradient(circle,#bc002d 0 28%,transparent 29%),${c.flag[0]}`;
  if (c.diamond) return `radial-gradient(circle,#002776 0 18%,transparent 19%),linear-gradient(45deg,transparent 30%,#ffdf00 30% 70%,transparent 70%),${c.flag[0]}`;
  if (c.crescent) return `radial-gradient(circle at 38% 50%,#e30a17 0 18%,transparent 19%),radial-gradient(circle at 33% 50%,#fff 0 24%,transparent 25%),${c.flag[0]}`;
  const w = c.w || c.flag.map(() => 1), tot = w.reduce((a, b) => a + b, 0); let acc = 0;
  const stops = c.flag.map((col, i) => { const a = (acc / tot) * 100; acc += w[i]; return `${col} ${a}% ${(acc / tot) * 100}%`; });
  return `linear-gradient(${c.dir === 'v' ? '90deg' : '180deg'},${stops.join(',')})`;
}

export const ACADEMIES = [
  { id: 'hafen', name: 'Akademie Hafenstadt', club: 'SV Hafenstadt', perk: 'shot', perkName: 'Schuss', text: 'Härtere, genauere Schüsse', col: '#e23b3b' },
  { id: 'tal', name: 'Fußballschule Talberg', club: 'Eintracht Talberg', perk: 'pass', perkName: 'Passspiel', text: 'Schnellere Pässe, seltener abgefangen', col: '#2a2a2e' },
  { id: 'sonne', name: 'Jugendzentrum Sonnenfeld', club: 'VfR Sonnenfeld', perk: 'head', perkName: 'Kopfball', text: 'Höher springen, präziser köpfen', col: '#f07a1a' },
];

// Vereine nach Spielklasse (1 = unterste)
export const CLUBS = [
  { name: 'SV Hafenstadt', t: 1, c: ['#e23b3b', '#ffffff', '#e23b3b', '#ffffff'] }, { name: 'Eintracht Talberg', t: 1, c: ['#2a2a2e', '#e8e8e8', '#2a2a2e', '#e8e8e8'] },
  { name: 'VfR Sonnenfeld', t: 1, c: ['#f07a1a', '#ffffff', '#f07a1a', '#ffffff'] }, { name: 'TSV Grünau', t: 1, c: ['#28a25a', '#ffffff', '#28a25a', '#ffffff'] },
  { name: 'FC Mühlenbach', t: 1, c: ['#0f7c8c', '#f4e04d', '#0f7c8c', '#f4e04d'] }, { name: 'SpVgg Lindenau', t: 1, c: ['#5b8fd9', '#ffffff', '#5b8fd9', '#ffffff'] },
  { name: 'FC Nordlicht', t: 2, c: ['#f2c230', '#1c1f2b', '#1c1f2b', '#1c1f2b'] }, { name: 'Union Kesselbach', t: 2, c: ['#8a1c2b', '#f0d9a0', '#8a1c2b', '#f0d9a0'] },
  { name: 'SC Weißenstein', t: 2, c: ['#f5f5f5', '#c8102e', '#f5f5f5', '#c8102e'] }, { name: 'Athletik Bergtal', t: 2, c: ['#6f2dbd', '#ffffff', '#6f2dbd', '#ffffff'] },
  { name: 'Dynamo Eisenberg', t: 2, c: ['#3a6fd8', '#ffffff', '#3a6fd8', '#ffffff'] }, { name: 'Viktoria Seetal', t: 2, c: ['#1d7a46', '#1d7a46', '#ffffff', '#f2d14b'] },
  { name: 'Borussia Ostheim', t: 3, c: ['#ffe14d', '#121212', '#ffe14d', '#121212'] }, { name: 'Rot-Blau Seehafen', t: 3, c: ['#c8102e', '#1d3b8f', '#1d3b8f', '#ffffff'] },
  { name: 'Fortuna Rheinau', t: 3, c: ['#d72631', '#ffffff', '#d72631', '#ffffff'] }, { name: 'Sporting Altstadt', t: 3, c: ['#0b8a4e', '#ffffff', '#0b8a4e', '#ffffff'] },
  { name: 'Real Monteblanco', t: 4, c: ['#ffffff', '#ffffff', '#ffffff', '#c9a227'] }, { name: 'Olympique Lumière', t: 4, c: ['#1f3d9c', '#ffffff', '#1f3d9c', '#e5b53a'] },
  { name: 'Inter Castellara', t: 4, c: ['#101828', '#1f4fd8', '#101828', '#1f4fd8'] }, { name: 'Athletic Kingsbridge', t: 4, c: ['#b0002b', '#ffffff', '#b0002b', '#ffffff'] },
];
export const LEAGUES = ['', 'Regionalliga', 'Zweite Liga', 'Erste Liga', 'Top-Liga'];
export const club = (name) => CLUBS.find((c) => c.name === name) || CLUBS[0];

export const SEASON_LEN = 15;
export const seasonOf = (n) => Math.floor((n - 1) / SEASON_LEN) + 1;
export const idxOf = (n) => ((n - 1) % SEASON_LEN) + 1;
// Art eines Levels: normal, liga (Spieltag), land (Länderspiel), finale
export function typeOf(n) {
  const i = idxOf(n), s = seasonOf(n);
  if (i === SEASON_LEN) return 'finale';
  if (i === 8 && s >= 2) return 'land';
  if (i === 5 || i === 11) return 'liga';
  return 'normal';
}

export function offers(cur, tierUp, rnd = Math.random) {
  const t = Math.min(4, club(cur).t + (tierUp ? 1 : 0));
  const pool = CLUBS.filter((c) => c.name !== cur && Math.abs(c.t - t) <= (tierUp ? 0 : 1) && c.t >= club(cur).t);
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice((rnd() * pool.length) | 0, 1)[0]);
  return out;
}
