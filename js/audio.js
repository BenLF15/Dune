// Synthetische Stadionakustik – keine Audiodateien nötig.
// Aufbau: Spielgeräusche -> Stadion-Bus (Hall per erzeugter Impulsantwort) -> Master.
// Publikum: Grundrauschen in Stereo, Gemurmel, Fangesänge, Klatschrhythmen, "Ooh", Torjubel.
import { S } from './store.js';
let ac, master, dry, stadium, wet, fans, fansW, fansIn, rainG, weatherKind = '', volF = S.volFans ?? 1, volX = S.volFx ?? 1, crowdGain, crowdHi, murmur, excite = 0.25, atmos = false, chantAt = 0;

function impulse(sec, decay) { // Stadion: frühe Reflexionen vom Dach + langer, dunkler Nachhall
  const n = ac.sampleRate * sec, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / n; lp = lp * 0.82 + (Math.random() * 2 - 1) * 0.18; d[i] = lp * Math.pow(1 - t, decay) * 2.4; }
    [0.021, 0.034, 0.047, 0.071, 0.096, 0.13].forEach((s, k) => { const i = (s * ac.sampleRate * (1 + c * 0.07)) | 0; d[i] += (0.55 - k * 0.07) * (k % 2 ? -1 : 1); });
  }
  return b;
}
function noiseBuf(sec, color = 0) { // 0 weiß, 1 rosa-ähnlich, 2 braun
  const n = ac.sampleRate * sec, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let x = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; x = color === 2 ? (x + w * 0.02) * 0.995 : color === 1 ? x * 0.9 + w * 0.1 : w; d[i] = color === 2 ? x * 3.5 : color === 1 ? x * 2.5 : w; } }
  return b;
}
const loop = (buf, ...chain) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); chain.reduce((a, b) => a.connect(b), s); s.start(0, Math.random() * buf.duration); return s; };
const bp = (f, q) => { const x = ac.createBiquadFilter(); x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q; return x; };
const lp = (f) => { const x = ac.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = f; return x; };
const gain = (v) => { const g = ac.createGain(); g.gain.value = v; return g; };

export function initAudio() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = gain(S.sound ? 1 : 0); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp).connect(ac.destination);
    dry = gain(volX); dry.connect(master); // Menütöne ohne Hall
    stadium = gain(volX); stadium.connect(master);
    const conv = ac.createConvolver(); conv.buffer = impulse(3.2, 2.6); wet = gain(0.55); conv.connect(wet).connect(master);
    stadium.connect(conv);
    // Fans (Rauschen, Gesänge, Klatschen) mit eigener Lautstärke: trocken und als Hall-Anteil
    fans = gain(volF); fans.connect(master); fansW = gain(volF); fansW.connect(conv); fansIn = gain(1); fansIn.connect(fans); fansIn.connect(fansW);
    // Publikum: tiefes Grollen + breites Rauschen + Gemurmel mit langsamer Modulation
    const brown = noiseBuf(4, 2), pink = noiseBuf(4, 1);
    crowdGain = gain(0.0);
    loop(brown, lp(380), gain(0.9), crowdGain);
    const hiF = bp(900, 0.5); crowdHi = gain(0.35); loop(pink, hiF, crowdHi, crowdGain);
    murmur = gain(0.25); const mf = bp(520, 1.4); loop(pink, mf, murmur, crowdGain);
    const lfo = ac.createOscillator(), lg = gain(0.12); lfo.frequency.value = 0.23; lfo.connect(lg).connect(murmur.gain); lfo.start();
    crowdGain.connect(fans); const cs = gain(0.35); crowdGain.connect(cs).connect(fansW);
    rainG = gain(0); loop(noiseBuf(3, 1), bp(2600, 0.35), rainG, stadium); setWeatherSound(weatherKind);
    setInterval(tick, 900);
  } catch {}
}
export const setSound = (on) => { if (master) master.gain.value = on ? 1 : 0; };
// eigene Lautstärken für Fans und Effekte (0 … 1)
export function setVolumes(f, x) { volF = f; volX = x; if (!ac) return; fans.gain.value = f; fansW.gain.value = f; stadium.gain.value = x; dry.gain.value = x; }
function setWeatherSound(k) { weatherKind = k; if (rainG) rainG.gain.setTargetAtTime(k === 'rain' ? 0.12 : 0, ac.currentTime, 0.6); }

// Stimmung (0 ruhig … 1 Ekstase); das Publikum folgt weich
function mood(target, attack = 0.4, hold = 0, back = null, rel = 2.5) {
  if (!crowdGain) return; const t = ac.currentTime, base = atmos ? 0.16 + excite * 0.18 : 0.05;
  const g = crowdGain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(target, t + attack);
  crowdHi.gain.cancelScheduledValues(t); crowdHi.gain.setValueAtTime(crowdHi.gain.value, t); crowdHi.gain.linearRampToValueAtTime(0.3 + target * 0.9, t + attack);
  if (back !== false) { g.setValueAtTime(target, t + attack + hold); g.linearRampToValueAtTime(back ?? base, t + attack + hold + rel); crowdHi.gain.setValueAtTime(0.3 + target * 0.9, t + attack + hold); crowdHi.gain.linearRampToValueAtTime(0.35, t + attack + hold + rel); }
}

const env = (node, t, a, peak, dec) => { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
function tone(freq, dur, vol = 0.2, type = 'sine', slide, out = dry, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur); env(g, t, 0.005, vol, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq, q = 1, out = dry, at = 0, a = 0.005, pan = 0) {
  if (!ac) return; const t = ac.currentTime + at, len = Math.max(1, ac.sampleRate * (dur + a)), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = buf;
  const f = bp(freq, q), g = ac.createGain(); env(g, t, a, vol, dur); let n = s.connect(f).connect(g);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(out); s.start(t);
}

// Viele Stimmen mit Formanten: Grundlage für "Ooh", Gesänge und Jubel
const VOW = { o: [450, 800, 2830], a: [750, 1200, 2600], e: [500, 1750, 2500], u: [330, 700, 2400] };
function choir(notes, { vowel = 'o', voices = 18, vol = 0.05, spread = 0.05, slide = 1 } = {}) {
  if (!ac) return; const now = ac.currentTime + 0.02, F = VOW[vowel];
  const bus = gain(1); const fs = F.map((f, i) => { const b = bp(f, 6 + i * 2); const g = gain([1, 0.5, 0.18][i]); bus.connect(b).connect(g).connect(fansIn); return b; }); void fs;
  for (let v = 0; v < voices; v++) {
    const oct = v % 3 === 0 ? 2 : 1, det = Math.pow(2, (Math.random() - 0.5) * 0.06), off = Math.random() * spread;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; let pan = null;
    if (ac.createStereoPanner) { pan = ac.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; }
    const vib = ac.createOscillator(), vg = gain(3 + Math.random() * 3); vib.frequency.value = 4.5 + Math.random() * 1.5; vib.connect(vg).connect(o.frequency); vib.start(now);
    g.gain.setValueAtTime(0, now); let end = now;
    notes.forEach(([f, s, d, v0 = 1]) => {
      const t = now + s + off, fr = f * oct * det;
      o.frequency.setValueAtTime(fr, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(fr * slide, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v0, t + Math.min(0.12, d * 0.3)); g.gain.setValueAtTime(vol * v0 * 0.85, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d);
      end = Math.max(end, t + d);
    });
    o.connect(g); (pan ? g.connect(pan) : g).connect(bus); o.start(now); o.stop(end + 0.1); vib.stop(end + 0.1);
  }
}
function claps(times, n = 26, vol = 0.07) { times.forEach((s) => { for (let i = 0; i < n; i++) noise(0.035, vol * (0.5 + Math.random()), 1100 + Math.random() * 900, 1.2, fansIn, s + Math.random() * 0.06, 0.002, Math.random() * 1.8 - 0.9); }); }

// Fangesänge: zufällig alle 15–35 s, solange ein Spiel läuft
const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHANTS = [
  () => { const m = [64, 64, 64, 64, 62, 64, 66, 64, 62]; let t = 0; choir(m.map((x, i) => { const d = [0.45, 0.45, 0.45, 0.7, 0.3, 0.3, 0.45, 0.45, 0.9][i]; const r = [N(x - 12), t, d]; t += d; return r; }), { vowel: 'e', voices: 22, vol: 0.045 }); },
  () => { const beat = 0.42; claps([0, 1, 2, 3.5, 4, 5, 6, 7.5].map((b) => b * beat)); choir([[N(57), 1.4, 0.9], [N(55), 3.0, 0.9]], { vowel: 'a', voices: 20, vol: 0.04 }); },
  () => { claps(Array.from({ length: 12 }, (_, i) => i * 0.62), 30, 0.08); },
  () => { let t = 0; choir([60, 62, 64, 65, 67, 67, 67].map((x, i) => { const d = i > 3 ? 0.55 : 0.32; const r = [N(x - 12), t, d]; t += d; return r; }), { vowel: 'o', voices: 22, vol: 0.04 }); },
];
function tick() {
  if (!ac || !atmos || ac.state !== 'running') return;
  if (ac.currentTime > chantAt) { if (chantAt) CHANTS[(Math.random() * CHANTS.length) | 0](); chantAt = ac.currentTime + 15 + Math.random() * 20; }
}

// Pfeife: Erbse in der Kammer -> schnelles Trillern
function whistle(dur = 0.45, at = 0) {
  if (!ac) return; const t = ac.currentTime + at;
  [2950, 3050].forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), tr = ac.createOscillator(), tg = gain(110); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f;
    tr.frequency.value = 26 + i * 3; tr.connect(tg).connect(o.frequency);
    const am = ac.createOscillator(), amg = gain(0.3); am.frequency.value = 26; am.connect(amg).connect(g.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.03); g.gain.setValueAtTime(0.06, t + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(stadium); [o, tr, am].forEach((x) => { x.start(t); x.stop(t + dur + 0.05); });
  });
  noise(dur, 0.02, 3000, 2, stadium, at);
}

export const sfx = {
  kick: () => { tone(120, 0.13, 0.55, 'sine', 45, stadium); noise(0.05, 0.3, 1400, 0.8, stadium); mood(0.42, 0.5, 0.4); },
  pass: () => { tone(160, 0.08, 0.32, 'sine', 65, stadium); noise(0.035, 0.16, 1300, 0.9, stadium); },
  net: () => { noise(0.6, 0.3, 2600, 0.5, stadium, 0, 0.02); noise(0.3, 0.2, 500, 0.7, stadium); },
  post: () => { tone(1250, 0.7, 0.13, 'triangle', null, stadium); tone(1870, 0.5, 0.06, 'sine', null, stadium); tone(3100, 0.3, 0.03, 'sine', null, stadium); sfx.ooh(); },
  save: () => { noise(0.15, 0.32, 600, 0.7, stadium); tone(90, 0.15, 0.32, 'sine', 50, stadium); },
  whistle: () => whistle(0.5),
  weather: (k) => setWeatherSound(k),
  click: () => tone(660, 0.05, 0.08, 'triangle'),
  coin: () => { tone(1320, 0.1, 0.08, 'square'); setTimeout(() => tone(1760, 0.18, 0.08, 'square'), 70); },
  pop: () => tone(520, 0.12, 0.12, 'sine', 980),
  card: () => { noise(0.12, 0.12, 4000, 0.5); tone(880, 0.2, 0.06, 'sine', 1320); },
  fail: () => { tone(330, 0.25, 0.12, 'sawtooth', 160); },
  // Torjubel: Aufschrei, langes Tosen, dann Gesang und Klatschen
  cheer: (big = 1) => {
    if (!crowdGain) return; mood(0.5 + 0.6 * big, 0.25, 2.2, null, 3);
    choir([[N(57), 0, 1.6], [N(60), 0, 1.6]], { vowel: 'a', voices: 26, vol: 0.05 * (0.5 + big), slide: 1.12 });
    if (big) { setTimeout(() => claps([0, 0.5, 1, 1.75, 2.25, 2.75], 30, 0.08), 2400); setTimeout(() => CHANTS[0](), 3800); whistle(0.25, 0.9); }
  },
  ooh: () => choir([[N(55), 0, 1.5]], { vowel: 'u', voices: 24, vol: 0.05, slide: 0.82 }),
  groan: () => { sfx.ooh(); mood(0.34, 0.2, 0.6, null, 1.8); },
  applause: () => { claps(Array.from({ length: 10 }, (_, i) => i * 0.17 + Math.random() * 0.05), 14, 0.06); mood(0.36, 0.3, 0.8); },
  // Spannung: steigt, wenn der Ball in Tornähe ist
  tension: (x) => { excite = Math.max(0, Math.min(1, x)); if (crowdGain && atmos) { const t = ac.currentTime, v = 0.16 + excite * 0.22; if (Math.abs(crowdGain.gain.value - v) > 0.03 && !crowdGain._busy) crowdGain.gain.setTargetAtTime(v, t, 0.8); } },
  atmos: (on) => { atmos = on; if (!crowdGain) return; mood(on ? 0.2 : 0.05, 1.2, 0, false); if (on && !chantAt) chantAt = ac.currentTime + 4; },
};
export const vib = (p) => { if (S.vib) try { navigator.vibrate && navigator.vibrate(p); } catch {} };
