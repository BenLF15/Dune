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
  kit: [
    { id: 'nacht', name: 'Nachtblau', r: 0, p: 0, c: ['#1f4fd8', '#f4f6fb', '#1f4fd8', '#ffffff'] },
    { id: 'rot', name: 'Rot-Weiß', r: 0, p: 250, c: ['#d72631', '#ffffff', '#d72631', '#ffffff'] },
    { id: 'gruen', name: 'Waldgrün', r: 1, p: 400, c: ['#1d7a46', '#ffffff', '#1d7a46', '#f2d14b'] },
    { id: 'schwarz', name: 'Schwarz-Gold', r: 2, p: 900, c: ['#15161a', '#15161a', '#15161a', '#e5b53a'] },
    { id: 'orange', name: 'Orange', r: 1, p: 450, c: ['#f26b1d', '#1b1b22', '#f26b1d', '#1b1b22'] },
    { id: 'weiss', name: 'Weiß', r: 0, p: 200, c: ['#f4f5f7', '#f4f5f7', '#f4f5f7', '#1c2a55'] },
    { id: 'himmel', name: 'Himmelblau', r: 1, p: 400, c: ['#7cc4f2', '#ffffff', '#ffffff', '#123a6b'] },
    { id: 'lila', name: 'Violett', r: 2, p: 800, c: ['#6a2bd1', '#f2f2f7', '#6a2bd1', '#c9f24a'] },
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
};
export const CATS = [['hair', 'Frisur'], ['hairCol', 'Haarfarbe'], ['skin', 'Haut'], ['kit', 'Trikot'], ['boots', 'Schuhe'], ['ball', 'Ball']];
export const RAR = ['Bronze', 'Silber', 'Gold'];
export const find = (cat, id) => ITEMS[cat].find((i) => i.id === id) || ITEMS[cat][0];

const KEY = 'flutlicht-v1';
const def = () => ({
  level: 1, coins: 0, stars: {}, bags: 1, bagStep: 0, sound: true, vib: true, name: 'Du', tut: 0,
  look: { hair: 'kurz', hairCol: '#2a1d14', skin: '#e0ac80', kit: 'nacht', boots: '#d6233a', ball: 'klassik' },
  owned: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.filter((i) => i.p === 0).map((i) => i.id)])),
  cups: {},
});
export let S;
try { S = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = def(); }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
export const reset = () => { S = def(); save(); location.reload(); };
export const owns = (cat, id) => S.owned[cat].includes(id);
export const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
