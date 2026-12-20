// Spielstand und Ausrüstung – alles lokal im Browser.
export const ITEMS = {
  hair: [
    { id: 'kurz', name: 'Kurz', r: 0, p: 0 }, { id: 'rasiert', name: 'Rasiert', r: 0, p: 0 }, { id: 'seite', name: 'Seitenscheitel', r: 0, p: 150 },
    { id: 'locken', name: 'Locken', r: 1, p: 300 }, { id: 'lang', name: 'Lang', r: 1, p: 400 }, { id: 'dutt', name: 'Dutt', r: 1, p: 450 },
    { id: 'iro', name: 'Irokese', r: 2, p: 900 }, { id: 'glatze', name: 'Glatze', r: 0, p: 100 },
  ],
  hairCol: [
    { id: '#2a1d14', name: 'Dunkelbraun', r: 0, p: 0 }, { id: '#0f0d0c', name: 'Schwarz', r: 0, p: 0 }, { id: '#7a4a22', name: 'Braun', r: 0, p: 80 },
    { id: '#d9b066', name: 'Blond', r: 1, p: 200 }, { id: '#a8401c', name: 'Rot', r: 1, p: 250 }, { id: '#e8e4dc', name: 'Platin', r: 2, p: 600 }, { id: '#2f6bff', name: 'Blau', r: 2, p: 700 },
  ],
  skin: [
    { id: '#f1c9a5', name: 'Hell', r: 0, p: 0 }, { id: '#e0ac80', name: 'Mittel', r: 0, p: 0 }, { id: '#c68a5c', name: 'Oliv', r: 0, p: 0 }, { id: '#94603c', name: 'Braun', r: 0, p: 0 }, { id: '#5e3a24', name: 'Dunkel', r: 0, p: 0 },
  ],
  boots: [
    { id: '#d6233a', name: 'Rot', r: 0, p: 0 }, { id: '#f5f5f5', name: 'Weiß', r: 0, p: 100 }, { id: '#141414', name: 'Schwarz', r: 0, p: 100 },
    { id: '#c9f24a', name: 'Neon', r: 1, p: 300 }, { id: '#ff4fa3', name: 'Pink', r: 1, p: 300 }, { id: '#e5b53a', name: 'Gold', r: 2, p: 800 },
  ],
  ball: [
    { id: 'klassik', name: 'Klassik', r: 0, p: 0, c: ['#ffffff', '#16181d'] }, { id: 'nacht', name: 'Nacht', r: 0, p: 200, c: ['#e9eefc', '#2448c9'] },
    { id: 'neon', name: 'Neon', r: 1, p: 400, c: ['#e6ff5c', '#1b1b22'] }, { id: 'retro', name: 'Retro', r: 1, p: 350, c: ['#c58a4a', '#5b3416'] },
    { id: 'gold', name: 'Gold', r: 2, p: 1000, c: ['#ffd66b', '#9a6a12'] },
  ],
  trikot: [ // Trikotsätze des eigenen Vereins – Farben werden aus den Vereinsfarben abgeleitet
    { id: 'heim', name: 'Heim', r: 0, p: 0 }, { id: 'aus', name: 'Auswärts', r: 1, p: 150 }, { id: 'alt', name: 'Ausweich', r: 2, p: 400 },
  ],
  celeb: [ // Torjubel
    { id: 'faust', name: 'Becker-Faust', r: 0, p: 0, e: '✊' }, { id: 'arme', name: 'Arme ausbreiten', r: 0, p: 0, e: '🙌' },
    { id: 'himmel', name: 'Zum Himmel', r: 1, p: 250, e: '☝️' }, { id: 'flieger', name: 'Flieger', r: 1, p: 300, e: '✈️' },
    { id: 'knie', name: 'Knierutscher', r: 1, p: 500, e: '🧎' }, { id: 'salto', name: 'Salto', r: 2, p: 1200, e: '🤸' },
  ],
};
export const CATS = [['hair', 'Frisur'], ['hairCol', 'Haarfarbe'], ['skin', 'Haut'], ['boots', 'Schuhe'], ['ball', 'Ball'], ['trikot', 'Trikot'], ['celeb', 'Jubel']];
export const RAR = ['Bronze', 'Silber', 'Gold'];
export const find = (cat, id) => ITEMS[cat].find((i) => i.id === id) || ITEMS[cat][0];

const KEY = 'flutlicht-v1';
const def = () => ({
  level: 1, coins: 0, stars: {}, bags: 1, bagStep: 0, sound: true, vib: true, name: 'Du', tut: 0,
  look: { hair: 'kurz', hairCol: '#2a1d14', skin: '#e0ac80', boots: '#d6233a', ball: 'klassik', celeb: 'faust', trikot: 'heim' },
  invCam: false, lineW: 1, volFans: 1, volFx: 1,
  pro: null, // Profil: Land, Akademie, Nummer, Verein, Saisons, Kapitän, Statistik
  owned: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.filter((i) => i.p === 0).map((i) => i.id)])),
  cups: {}, stats: null, badges: [],
});
// Spielerwerte: steigen mit Erfahrungspunkten aus Spielen
export const ATTR = [['pre', 'Präzision', 'Genauere Schüsse'], ['pow', 'Schusskraft', 'Härtere Schüsse'], ['spd', 'Schnelligkeit', 'Höheres Lauftempo'], ['sta', 'Ausdauer', 'Spät in der Szene noch schnell'], ['head', 'Kopfball', 'Höher springen, genauer köpfen'], ['pas', 'Passspiel', 'Schärfere, sicherere Pässe']];
export const ATTR_MIN = 40, ATTR_MAX = 99, ATTR_STEP = 2, xpNeed = (lv) => 100 + lv * 30;
export const baseAttr = () => Object.fromEntries(ATTR.map(([k]) => [k, ATTR_MIN]));
export const newPro = (country, academy, club, number, name) => ({ xp: 0, xlv: 1, pts: 0, attr: baseAttr(), country, academy, club, number, name, clubSeasons: 0, seasons: 0, captain: false, caps: 0, goals: 0, assists: 0, sGoals: 0, trophies: [], history: [], pending: null });
export let S;
try { S = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = def(); }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
export const reset = () => { S = def(); save(); location.reload(); };
export const owns = (cat, id) => (S.owned[cat] || []).includes(id);
export const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
