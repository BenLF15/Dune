// Synthetische Töne – keine Audiodateien nötig.
import { S } from './store.js';
let ac, crowdGain, master;
export function initAudio() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = S.sound ? 1 : 0; master.connect(ac.destination);
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 4; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
    crowdGain = ac.createGain(); crowdGain.gain.value = 0.05; src.connect(f).connect(crowdGain).connect(master); src.start();
  } catch {}
}
export const setSound = (on) => { if (master) master.gain.value = on ? 1 : 0; };
const env = (node, t, a, peak, dec) => { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
function tone(freq, dur, vol = 0.2, type = 'sine', slide) {
  if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur); env(g, t, 0.005, vol, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq, q = 1) {
  if (!ac) return; const t = ac.currentTime, len = ac.sampleRate * dur, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); env(g, t, 0.005, vol, dur); s.connect(f).connect(g).connect(master); s.start(t);
}
export const sfx = {
  kick: () => { tone(140, 0.12, 0.5, 'sine', 50); noise(0.06, 0.25, 1800, 0.8); },
  pass: () => { tone(180, 0.08, 0.3, 'sine', 70); noise(0.04, 0.15, 1500); },
  net: () => noise(0.5, 0.25, 3000, 0.4),
  post: () => { tone(1250, 0.5, 0.12, 'triangle'); tone(1870, 0.4, 0.06, 'sine'); },
  save: () => { noise(0.15, 0.3, 600, 0.7); tone(90, 0.15, 0.3, 'sine', 50); },
  whistle: () => { tone(2900, 0.35, 0.08, 'square', 2700); },
  click: () => tone(660, 0.05, 0.08, 'triangle'),
  coin: () => { tone(1320, 0.1, 0.08, 'square'); setTimeout(() => tone(1760, 0.18, 0.08, 'square'), 70); },
  pop: () => tone(520, 0.12, 0.12, 'sine', 980),
  card: () => { noise(0.12, 0.12, 4000, 0.5); tone(880, 0.2, 0.06, 'sine', 1320); },
  fail: () => { tone(330, 0.25, 0.12, 'sawtooth', 160); },
  cheer: (big = 1) => { if (!crowdGain) return; const t = ac.currentTime; crowdGain.gain.cancelScheduledValues(t); crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(0.55 * big, t + 0.25); crowdGain.gain.linearRampToValueAtTime(0.05, t + 3.5); },
  groan: () => { if (!crowdGain) return; const t = ac.currentTime; crowdGain.gain.setValueAtTime(0.05, t); crowdGain.gain.linearRampToValueAtTime(0.2, t + 0.2); crowdGain.gain.linearRampToValueAtTime(0.05, t + 1.4); },
};
export const vib = (p) => { if (S.vib) try { navigator.vibrate && navigator.vibrate(p); } catch {} };
