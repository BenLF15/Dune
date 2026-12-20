// Prozedurale Spielerfigur mit gemischten Posen: Laufen, Sprinten, Schuss, Pass, Kopfball, Grätsche, Torwartparaden, Jubel.
import * as THREE from 'three';
import { ITEMS } from './store.js';

const geo = {};
const cg = (r, l) => (geo[r + ':' + l] ||= new THREE.CapsuleGeometry(r, l, 6, 14));
const HEAD = new THREE.SphereGeometry(0.118, 28, 20), HAND = new THREE.SphereGeometry(0.045, 12, 10), NECK = new THREE.CylinderGeometry(0.05, 0.056, 0.1, 12);
const BOOT = (() => { const g = new THREE.BoxGeometry(0.1, 0.07, 0.27, 1, 1, 2); g.translate(0, -0.005, 0.045); return g; })();
const mat = (c, rough = 0.72) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
// Trikotstoff: feines Strickmuster und weiche Falten als Relief, leichter Glanz
const FABRIC = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const v = 118 + ((x + y) % 4 ? 18 : -10) + Math.random() * 10; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 9; i++) { const x = Math.random() * 128, gr = g.createLinearGradient(x - 9, 0, x + 9, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.22)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.save(); g.translate(x, 64); g.rotate((Math.random() - 0.5) * 0.5); g.translate(-x, -64); g.fillRect(x - 9, -20, 18, 168); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
})();
const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.58, bumpMap: FABRIC, bumpScale: 1.4 });
const SOLE = new THREE.BoxGeometry(0.104, 0.022, 0.285), BROW = new THREE.BoxGeometry(0.034, 0.008, 0.01), MOUTH = new THREE.BoxGeometry(0.036, 0.007, 0.01), EAR = new THREE.SphereGeometry(0.026, 10, 8);
const soleMat = mat('#eceef2', 0.5), lipMat = new THREE.MeshBasicMaterial({ color: '#7a3b33' }), cuffMat = mat('#151515', 0.5), palmMat = mat('#d9dde3', 0.8);
const sm = (x) => x * x * (3 - 2 * x), seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const L = (a, b, t) => a + (b - a) * t;

function hairMesh(style, m) {
  const g = new THREE.Group();
  const cap = (s = 1.06, cut = 0.55) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.118 * s, 26, 16, 0, Math.PI * 2, 0, Math.PI * cut), m); h.rotation.x = -0.25; return h; };
  const ghost = (s, cut) => { const h = cap(s, cut); h.material = m.clone(); h.material.transparent = true; h.material.opacity = 0.55; return h; };
  switch (style) {
    case 'glatze': break;
    case 'rasiert': g.add(ghost(1.015, 0.5)); break;
    case 'seite': { g.add(cap(1.07, 0.52)); const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), m); f.scale.set(1.6, 0.6, 1); f.position.set(0.04, 0.1, 0.07); g.add(f); break; }
    case 'locken': g.add(cap(1.05, 0.55)); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, b = 0.25 + (i % 3) * 0.28; const s = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), m); s.position.set(Math.cos(a) * Math.sin(b) * 0.12, Math.cos(b) * 0.12 + 0.01, Math.sin(a) * Math.sin(b) * 0.12 - 0.01); g.add(s); } break;
    case 'lang': { g.add(cap(1.08, 0.56)); const b = new THREE.Mesh(cg(0.1, 0.16), m); b.scale.set(1.15, 1, 0.55); b.position.set(0, -0.08, -0.07); g.add(b); break; }
    case 'dutt': { g.add(cap(1.05, 0.52)); const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), m); s.position.set(0, 0.1, -0.09); g.add(s); break; }
    case 'iro': { g.add(ghost(1.01, 0.5)); const r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.22), m); r.position.set(0, 0.125, -0.01); r.rotation.x = -0.25; g.add(r); break; }
    default: g.add(cap(1.06, 0.5));
  }
  return g;
}

function numberTex(num, name, fg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = fg; g.textAlign = 'center'; g.font = '800 38px system-ui,sans-serif'; if (name) g.fillText(name.toUpperCase().slice(0, 12), 128, 50);
  g.font = '900 150px system-ui,sans-serif'; g.fillText(String(num).padStart(2, '0'), 128, 205);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const KEYS = ['by', 'bx', 'bp', 'br', 'tw', 'tx', 'ty', 'tz', 'hx', 'hy', 'sLx', 'sLz', 'sRx', 'sRz', 'eL', 'eR', 'hLx', 'hLz', 'hRx', 'hRz', 'kL', 'kR', 'aL', 'aR', 'bz'];
export const POSE_N = KEYS.length;
const zero = () => Object.fromEntries(KEYS.map((k) => [k, 0]));

export function makePlayer(o = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const M = { shirt: cloth('#fff'), shorts: mat('#fff', 0.62), socks: mat('#fff'), trim: mat('#fff'), skin: mat('#e0ac80', 0.6), boots: mat('#d6233a', 0.4), hair: mat('#222', 0.9), glove: mat('#f4f4f4', 0.6) };
  const add = (p, g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; p.add(me); return me; };
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  add(hips, cg(0.17, 0.08), M.shorts, 0, 0, 0, 1.25, 1, 0.8);
  const torso = new THREE.Group(); hips.add(torso);
  add(torso, cg(0.19, 0.3), M.shirt, 0, 0.31, 0, 1.22, 1, 0.72);
  add(torso, new THREE.TorusGeometry(0.055, 0.014, 6, 16), M.trim, 0, 0.6, 0.012).rotation.x = Math.PI / 2;
  add(torso, NECK, M.skin, 0, 0.62, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  back.position.set(0, 0.36, -0.142); back.rotation.y = Math.PI; back.visible = false; torso.add(back);
  const head = new THREE.Group(); head.position.set(0, 0.76, 0); torso.add(head);
  add(head, HEAD, M.skin, 0, 0, 0, 0.92, 1.06, 1);
  const eye = new THREE.MeshBasicMaterial({ color: '#1b1410' });
  add(head, new THREE.SphereGeometry(0.012, 8, 6), eye, 0.04, 0.015, 0.103); add(head, new THREE.SphereGeometry(0.012, 8, 6), eye, -0.04, 0.015, 0.103);
  add(head, new THREE.SphereGeometry(0.018, 8, 6), M.skin, 0, -0.012, 0.112, 0.8, 1, 1);
  // Gesicht: Augenbrauen in Haarfarbe, Mund, Ohren
  [add(head, BROW, M.hair, 0.041, 0.042, 0.104), add(head, BROW, M.hair, -0.041, 0.042, 0.104), add(head, MOUTH, lipMat, 0, -0.05, 0.107), add(head, EAR, M.skin, 0.106, 0.002, -0.005, 0.45, 1, 0.8), add(head, EAR, M.skin, -0.106, 0.002, -0.005, 0.45, 1, 0.8)]
    .forEach((m, i) => { m.castShadow = false; m.userData.ns = 1; if (i < 2) m.rotation.z = i ? 0.12 : -0.12; if (i === 2) m.rotation.x = -0.25; });
  let hairG = new THREE.Group(); head.add(hairG);
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(0.255 * s, 0.5, 0); torso.add(sh);
    add(sh, cg(0.058, 0.1), M.shirt, 0, -0.07, 0); add(sh, cg(0.048, 0.16), M.skin, 0, -0.16, 0);
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    add(el, cg(0.043, 0.18), M.skin, 0, -0.12, 0);
    const hand = add(el, HAND, M.skin, 0, -0.26, 0);
    return { sh, el, hand };
  };
  const leg = (s) => {
    const hp = new THREE.Group(); hp.position.set(0.1 * s, -0.04, 0); hips.add(hp);
    add(hp, cg(0.085, 0.14), M.shorts, 0, -0.1, 0); add(hp, cg(0.072, 0.2), M.skin, 0, -0.24, 0);
    const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
    add(kn, cg(0.062, 0.26), M.socks, 0, -0.2, 0); add(kn, new THREE.CylinderGeometry(0.066, 0.066, 0.035, 12), M.trim, 0, -0.06, 0);
    const ft = new THREE.Group(); ft.position.y = -0.42; kn.add(ft); add(ft, BOOT, M.boots, 0, 0, 0); { const so = add(ft, SOLE, soleMat, 0, -0.045, 0.045); so.castShadow = false; so.userData.ns = 1; }
    return { hp, kn, ft };
  };
  const AL = arm(1), AR = arm(-1), LL = leg(1), LR = leg(-1);
  const band = add(AL.sh, new THREE.CylinderGeometry(0.062, 0.062, 0.06, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#ffd23f', side: THREE.DoubleSide }), 0, -0.13, 0); band.visible = false;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; root.add(blob);

  const C = zero(), T = zero();
  const P = {
    root, body, M, keeper: !!o.keeper, t: Math.random() * 10, state: 'loco', st: 0, dur: 0, speed: 0, phase: Math.random() * 6, seed: Math.random() * 6, lookYaw: 0, accel: 0, lastV: 0,
    side: 1, height: 0, lookAt: null, ready: 0, kickFoot: 1,
    hands: [AL.hand, AR.hand], headObj: head,
    setLook(look, kit) {
      if (kit) this.setKit(kit);
      M.skin.color.set(look.skin); M.boots.color.set(look.boots); M.hair.color.set(look.hairCol);
      head.remove(hairG); hairG = hairMesh(look.hair, M.hair); hairG.position.y = 0.005; hairG.traverse((m) => (m.castShadow = true)); head.add(hairG);
    },
    setKit(c) { M.shirt.color.set(c[0]); M.shorts.color.set(c[1]); M.socks.color.set(c[2]); M.trim.color.set(c[3]); this.kit = c; },
    setNumber(n, name) { this.num = n; this.nm = name; if (back.material.map) back.material.map.dispose(); back.material.map = numberTex(n, name, (this.kit && this.kit[3]) || '#fff'); back.material.needsUpdate = true; back.visible = true; },
    setCaptain(on) { band.visible = !!on; },
    // Einmalige Aktionen
    act(state, opt = {}) {
      this.state = state; this.st = 0; this.flipped = false; this.fin = false; Object.assign(this, opt);
      this.dur = { kick: 0.62, pass: 0.5, header: 0.95, tackle: 0.75, dive: 1.1, catch: 0.6, jump: 0.7, cheer: 99, hug: 99, sad: 99, slide: 1.2, stumble: 0.95, stepover: 0.5, dragback: 0.55, block: 0.45, volley: 0.9 }[state] || 1;
    },
    busy() { return this.state !== 'loco' && this.st < this.dur; },
    update(dt, speed = 0) {
      this.t += dt; this.st += dt;
      if (this.state !== 'loco' && this.st >= this.dur && this.dur < 50) this.state = 'loco';
      this.accel = this.accel * 0.9 + ((speed - this.lastV) / Math.max(dt, 1e-3)) * 0.1; this.lastV = speed; this.speed = speed;
      for (const k of KEYS) T[k] = 0;
      if (this.state === 'loco') this.loco(dt, speed); else this[this.state](this.st);
      const rate = this.state === 'loco' ? 14 : this.cel === 'salto' && this.state === 'cheer' ? 60 : 22, f = 1 - Math.exp(-rate * dt);
      for (const k of KEYS) C[k] += (T[k] - C[k]) * f;
      this._apply();
    },
    // Pose festhalten und wieder abspielen (Torwiederholung)
    pose(out) { out = out || new Float32Array(KEYS.length); KEYS.forEach((k, i) => (out[i] = C[k])); return out; },
    setPose(a, o = 0) { KEYS.forEach((k, i) => (C[k] = a[o + i])); this._apply(); },
    _apply() {
      body.position.set(C.bx, C.by, C.bz); body.rotation.set(C.bp, 0, C.br);
      hips.rotation.y = C.tw; torso.rotation.set(C.tx, C.ty, C.tz); head.rotation.set(C.hx, C.hy, 0);
      AL.sh.rotation.set(C.sLx, 0, C.sLz); AR.sh.rotation.set(C.sRx, 0, -C.sRz); AL.el.rotation.x = -C.eL; AR.el.rotation.x = -C.eR;
      LL.hp.rotation.set(-C.hLx, 0, C.hLz); LR.hp.rotation.set(-C.hRx, 0, -C.hRz); LL.kn.rotation.x = C.kL; LR.kn.rotation.x = C.kR; LL.ft.rotation.x = C.aL; LR.ft.rotation.x = C.aR;
      blob.position.x = C.bx; blob.position.z = C.bz; blob.scale.setScalar(1 / (1 + Math.max(0, C.by) * 0.8));
    },
    loco(dt, v) {
      const w = Math.min(1, v / 1.6), s = Math.max(0, Math.min(1, (v - 5) / 3.5)), stride = L(0.9, 2.3, Math.min(1, v / 8.5));
      this.phase += (v / stride) * Math.PI * dt;
      const p = this.phase, sL = Math.sin(p), sR = -sL, cL = Math.cos(p), cR = -cL, A = L(0.5, 0.95, s) * w;
      const br = this.t * 2.1, idle = 1 - w;
      T.hLx = A * sL + idle * 0.05; T.hRx = A * sR - idle * 0.04;
      T.kL = w * (0.12 + (1.0 + 0.7 * s) * Math.max(0, cL) ** 1.3) + idle * 0.12; T.kR = w * (0.12 + (1.0 + 0.7 * s) * Math.max(0, cR) ** 1.3) + idle * 0.1;
      T.aL = -0.25 * T.kL + 0.2 * sL * w; T.aR = -0.25 * T.kR + 0.2 * sR * w;
      T.hLz = 0.03 + idle * 0.04; T.hRz = 0.03 + idle * 0.04;
      T.sLx = -0.85 * A * sL; T.sRx = -0.85 * A * sR; T.sLz = 0.1 + idle * 0.02; T.sRz = 0.1 + idle * 0.02;
      T.eL = 0.25 + w * (0.9 + 0.4 * s) + idle * 0.1; T.eR = T.eL;
      T.by = -0.02 * w + 0.045 * w * Math.abs(Math.sin(p)) - idle * 0.01 + idle * Math.sin(br) * 0.006;
      T.tx = 0.06 * w + 0.16 * s + Math.max(-0.15, Math.min(0.2, this.accel * 0.03));
      T.tw = 0.12 * A * sL; T.ty = -0.14 * A * sL; T.br = 0.025 * w * Math.sin(p) + Math.max(-0.22, Math.min(0.22, -(this.turn || 0) * 0.06 * Math.min(1, v / 4)));
      T.tz = idle * Math.sin(this.t * 0.7) * 0.02;
      // Lebendiger: Kopf und Oberkörper folgen dem Ball, Hüfte pendelt beim Laufen, im Stand Gewicht verlagern und atmen
      const ly = this.lookYaw || 0, sd = this.seed;
      T.hy = ly * 0.7; T.ty += ly * (0.28 * idle + 0.1 * w); T.hx = -0.45 * T.tx + 0.04 * Math.sin(p * 2) * w;
      T.bx = 0.035 * w * Math.sin(p) * (1 - 0.5 * s); T.tz += -0.06 * w * Math.sin(p);
      T.eL += 0.35 * w * Math.max(0, -sL); T.eR += 0.35 * w * Math.max(0, -sR);
      if (idle > 0) { const ws = Math.sin(this.t * 0.85 + sd), br2 = Math.sin(this.t * 1.9 + sd);
        T.bx += ws * 0.045 * idle; T.br += -ws * 0.04 * idle; T.hLz += Math.max(0, ws) * 0.07 * idle; T.hRz += Math.max(0, -ws) * 0.07 * idle;
        T.kL += Math.max(0, -ws) * 0.16 * idle; T.kR += Math.max(0, ws) * 0.16 * idle; T.tx += br2 * 0.025 * idle;
        T.sLx += Math.sin(this.t * 0.8 + sd) * 0.08 * idle; T.sRx += Math.sin(this.t * 0.8 + sd + 1.3) * 0.08 * idle; T.sLz += 0.04 * (1 + br2) * idle; T.sRz += 0.04 * (1 + br2) * idle; }
      if (this.ready > 0 && w < 0.5) { // Abwehrhaltung
        const r = this.ready; T.kL += 0.35 * r; T.kR += 0.35 * r; T.hLx += 0.25 * r; T.hRx += 0.25 * r; T.hLz += 0.12 * r; T.hRz += 0.12 * r; T.by -= 0.07 * r; T.tx += 0.22 * r; T.sLz += 0.35 * r; T.sRz += 0.35 * r; T.eL += 0.4 * r; T.eR += 0.4 * r; T.by += 0.02 * Math.sin(this.t * 8 + this.seed) * r; T.bx += 0.05 * Math.sin(this.t * 2.3 + this.seed) * r;
      }
      if (this.keeper && w < 0.6) { const r = 1 - w; T.kL += 0.55 * r; T.kR += 0.55 * r; T.hLx += 0.45 * r; T.hRx += 0.45 * r; T.hLz += 0.15 * r; T.hRz += 0.15 * r; T.by -= 0.13 * r; T.tx += 0.35 * r; T.sLx -= 0.7 * r; T.sRx -= 0.7 * r; T.sLz += 0.45 * r; T.sRz += 0.45 * r; T.eL += 0.5 * r; T.eR += 0.5 * r; T.by += Math.sin(this.t * 6) * 0.012 * r; }
      if (this.lookAt) { T.hy = Math.max(-1, Math.min(1, this.lookAt.y)); T.hx = Math.max(-0.4, Math.min(0.5, this.lookAt.x)); }
    },
    _legs(k, hip, knee, ank, z = 0) { if (this.kickFoot > 0) { T.hRx = hip; T.kR = knee; T.aR = ank; T.hRz = z; } else { T.hLx = hip; T.kL = knee; T.aL = ank; T.hLz = z; } },
    _plant(knee) { if (this.kickFoot > 0) { T.kL = knee; T.hLx = 0.15; } else { T.kR = knee; T.hRx = 0.15; } },
    kick(t) { // Ausholen, Treffen, Durchschwingen
      const a = seg(t, 0, 0.22), b = seg(t, 0.22, 0.3), c = seg(t, 0.3, 0.62), k = this.kickFoot;
      let hip = L(0, -0.95, sm(a)); hip = L(hip, 0.9, sm(b)); hip = L(hip, 1.45, sm(c) * (1 - seg(t, 0.5, 0.62))) ;
      let knee = L(0.2, 1.75, sm(a)); knee = L(knee, 0.12, sm(b)); knee = L(knee, 0.35, sm(c));
      this._legs(k, hip, knee, L(-0.5, 0.35, b), 0); this._plant(0.35);
      T.tx = L(0.12, -0.12, sm(b)) + 0.1 * c; T.tw = -0.35 * k * (sm(a) - sm(b)) + 0.25 * k * sm(c); T.ty = -T.tw * 0.5;
      T.sLx = -0.5; T.sRx = 0.3; T.sLz = 0.9 + 0.3 * b; T.sRz = 0.7; T.eL = 0.5; T.eR = 0.5; T.br = 0.08 * k * a; T.by = -0.05 * a - 0.04 * c;
      if (this.fin) { const f = sm(c) * (1 - seg(t, 0.52, 0.62)); this._legs(k, hip, knee, L(-0.5, 0.35, b), -0.65 * f); T.tw += 0.4 * k * f; T.br -= 0.12 * k * f; T.sLz += 0.35 * f; T.sRz += 0.55 * f; T.hy = -0.25 * k * f; } // Schlenzer ins Lattenkreuz
    },
    volley(t) { // Seitfallzieher: Oberkörper kippt weg, Schussbein schwingt auf Hüfthöhe durch
      const a = seg(t, 0, 0.3), b = seg(t, 0.3, 0.42), c = seg(t, 0.42, 0.75), k = this.kickFoot, out = sm(a) * (1 - seg(t, 0.62, 0.9));
      let hip = L(0.1, 0.5, sm(a)); hip = L(hip, 1.6, sm(b)); hip = L(hip, 1.25, sm(c));
      this._legs(k, hip * out, L(1.3, 0.12, sm(b)) * out + 0.1, 0.3 * out, 1.0 * out); this._plant(0.45 * out);
      T.br = -k * 0.7 * out; T.bx = k * 0.18 * out; T.by = 0.1 * Math.sin(seg(t, 0.15, 0.6) * Math.PI) - 0.06 * out; T.tz = -k * 0.3 * out; T.tw = k * (-0.45 * sm(a) + 0.9 * sm(b) - 0.3 * c) * out; T.tx = -0.18 * out;
      T.sLx = -0.5 * out; T.sRx = -0.5 * out; T.sLz = 1.35 * out + 0.1; T.sRz = 1.35 * out + 0.1; T.eL = 0.35; T.eR = 0.35; T.hy = k * 0.35 * out;
    },
    pass(t) { // Innenseite
      const a = seg(t, 0, 0.18), b = seg(t, 0.18, 0.26), c = seg(t, 0.26, 0.5), k = this.kickFoot;
      let hip = L(0, -0.5, sm(a)); hip = L(hip, 0.6, sm(b)); hip = L(hip, 0.75, sm(c) * (1 - seg(t, 0.42, 0.5)));
      this._legs(k, hip, L(0.3, 0.5, a) - 0.3 * b, 0, -0.55 * (a + b) / 2); this._plant(0.3);
      T.tx = 0.15; T.tw = -0.2 * k * a + 0.2 * k * c; T.sLx = -0.25; T.sRx = 0.25; T.sLz = 0.5; T.sRz = 0.5; T.eL = 0.6; T.eR = 0.6; T.by = -0.04;
    },
    header(t) { // Anlauf-Hocke, Sprung, Kopfstoß am Scheitelpunkt, Landung
      const crouch = seg(t, 0, 0.18), air = seg(t, 0.18, 0.78), land = seg(t, 0.78, 0.95), h = this.height || 0.55;
      const up = Math.sin(air * Math.PI) * h * (land > 0 ? 1 - land : 1);
      T.by = -0.12 * crouch * (1 - air) + up - 0.1 * Math.sin(land * Math.PI);
      const k0 = 0.9 * crouch * (1 - air) + 0.55 * Math.sin(air * Math.PI) + 0.6 * Math.sin(land * Math.PI);
      T.kL = k0 + 0.2; T.kR = k0 * 0.7 + 0.4; T.hLx = 0.5 * crouch * (1 - air) + 0.35 * air * (1 - land); T.hRx = 0.2 + 0.2 * air;
      const snap = seg(t, 0.42, 0.55);
      T.tx = L(L(0.3 * crouch, -0.4, sm(seg(t, 0.2, 0.42))), 0.55, sm(snap)) * (1 - land) + 0.2 * land; T.hx = -0.3 * (1 - snap) + 0.4 * snap;
      T.sLx = L(0.5 * crouch, -1.6, air) * (1 - land); T.sRx = T.sLx; T.sLz = 0.6 * air + 0.2; T.sRz = 0.6 * air + 0.2; T.eL = 0.9; T.eR = 0.9;
      T.tw = (this.side || 0) * 0.35 * snap;
    },
    tackle(t) { const a = seg(t, 0, 0.2), r = seg(t, 0.65, 0.9); T.bp = -0.9 * a * (1 - r); T.by = -0.55 * a * (1 - r); this._legs(1, 1.3 * a * (1 - r), 0.1, 0.3); this._plant(1.4 * a * (1 - r)); T.sLx = 0.4; T.sRx = -0.8; T.sLz = 0.8; T.sRz = 0.6; T.tx = 0.3; },
    dive(t) { // Torwart: abdrücken, fliegen, landen
      const push = seg(t, 0, 0.12), fly = seg(t, 0.12, 0.5), down = seg(t, 0.5, 0.75), up = seg(t, 0.85, 1.1), s = this.side, reach = this.reach || 1.2, h = this.height || 0.8;
      const out = sm(fly) * (1 - up);
      T.bx = s * reach * out; T.by = (-0.15 * push * (1 - fly) + Math.sin(fly * Math.PI * 0.85) * h * (1 - down * 0.85)) * (1 - up) + 0.05 * out;
      T.br = -s * 1.35 * sm(fly) * (1 - up) * Math.min(1, 0.4 + h); T.tz = -s * 0.15 * fly;
      T.sLx = -2.9 * out; T.sRx = -2.9 * out; T.sLz = 0.25 + 0.2 * out; T.sRz = 0.25 + 0.2 * out; T.eL = 0.1; T.eR = 0.1;
      T.kL = 0.3 + 0.4 * push; T.kR = 0.3 + 0.4 * push; T.hLx = 0.3 * out; T.hRx = 0.5 * out; T.hLz = 0.2 * out; T.hRz = 0.2 * out;
      if (push > 0 && fly === 0) { T.kL += 0.4; T.kR += 0.4; T.by -= 0.1; }
    },
    catch(t) { const a = seg(t, 0, 0.2); T.sLx = -1.3 * a; T.sRx = -1.3 * a; T.sLz = 0.25; T.sRz = 0.25; T.eL = 1.3 * a; T.eR = 1.3 * a; T.tx = 0.35 * a; T.kL = 0.35; T.kR = 0.35; T.by = -0.06; },
    jump(t) { const a = seg(t, 0, 0.15), up = Math.sin(seg(t, 0.15, 0.6) * Math.PI) * 0.38; T.by = up - 0.08 * a * (1 - up * 3); T.kL = 0.6 * a * (1 - up * 2) + 0.2; T.kR = T.kL; T.sLx = -0.4; T.sRx = -0.4; T.sLz = 0.15; T.sRz = 0.15; T.eL = 2.2; T.eR = 2.2; T.tx = 0.2; },
    cheer(t) { // Jubel: Faust, Arme ausbreiten, zum Himmel zeigen, Flieger, Knierutscher, Salto
      const j = Math.abs(Math.sin(t * 6.5)), c = this.cel || (this.cheerType ? 'faust' : 'arme');
      if (c === 'arme') { T.sLz = 1.45; T.sRz = 1.45; T.sLx = -0.2; T.sRx = -0.2; T.eL = 0.1; T.eR = 0.1; T.tx = -0.15; T.br = Math.sin(t * 2.5) * 0.25; T.hLx = 0.4 * Math.sin(t * 9); T.hRx = -0.4 * Math.sin(t * 9); T.kL = 0.3 + 0.5 * Math.max(0, Math.cos(t * 9)); T.kR = 0.3 + 0.5 * Math.max(0, -Math.cos(t * 9)); T.by = 0.03 * j; }
      else if (c === 'himmel') { const a = sm(seg(t, 0, 0.35)), b = Math.sin(t * 3); T.sLx = -2.95 * a; T.sRx = -2.95 * a; T.sLz = 0.12; T.sRz = 0.12; T.eL = 0.05; T.eR = 0.05; T.hx = -0.55 * a; T.tx = -0.22 * a; T.by = 0.015 * b; T.ty = 0.12 * Math.sin(t * 1.4); T.kL = 0.08; T.kR = 0.08; }
      else if (c === 'flieger') { const p = t * 10, a = sm(seg(t, 0, 0.3)); T.sLz = 1.5 * a; T.sRz = 1.5 * a; T.sLx = 0.1; T.sRx = 0.1; T.eL = 0.05; T.eR = 0.05; T.br = Math.sin(t * 2.2) * 0.32; T.tx = 0.18;
        T.hLx = 0.6 * Math.sin(p); T.hRx = -0.6 * Math.sin(p); T.kL = 0.25 + 0.9 * Math.max(0, Math.cos(p)); T.kR = 0.25 + 0.9 * Math.max(0, -Math.cos(p)); T.by = 0.045 * Math.abs(Math.sin(p)); T.hy = -Math.sin(t * 2.2) * 0.2; }
      else if (c === 'knie') { const a = sm(seg(t, 0, 0.28)), b = Math.sin(t * 2.4); T.by = -0.4 * a; T.kL = 1.62 * a; T.kR = 1.62 * a; T.hLx = -0.05 * a; T.hRx = -0.05 * a; T.hLz = 0.08; T.hRz = 0.08; T.aL = 0.6 * a; T.aR = 0.6 * a;
        T.tx = -0.5 * a; T.sLz = 1.25 * a; T.sRz = 1.25 * a; T.sLx = -0.9 * a; T.sRx = -0.9 * a; T.eL = 0.25; T.eR = 0.25; T.hx = -0.5 * a; T.br = 0.05 * b; }
      else if (c === 'salto') { const pre = sm(seg(t, 0, 0.22)), a = seg(t, 0.22, 0.82), land = seg(t, 0.82, 1.05), tuck = Math.sin(a * Math.PI);
        if (a >= 1 && !this.flipped) { this.flipped = true; C.bp += Math.PI * 2; }
        const ang = a >= 1 ? 0 : -Math.PI * 2 * sm(a), lift = tuck * 0.95, H0 = 0.93;
        T.bp = ang; T.by = H0 - H0 * Math.cos(ang) + lift - 0.22 * pre * (1 - a) - 0.15 * Math.sin(land * Math.PI); T.bz = -H0 * Math.sin(ang);
        T.hLx = 1.7 * tuck + 0.3 * pre * (1 - a); T.hRx = T.hLx; T.kL = 0.5 * pre + 1.9 * tuck; T.kR = T.kL; T.sLx = -2.6 * (pre * (1 - a)) - 1.0 * tuck; T.sRx = T.sLx; T.eL = 0.3 + 1.2 * tuck; T.eR = T.eL; T.tx = 0.5 * tuck + 0.2 * pre * (1 - a);
        if (a >= 1) { const u = sm(seg(t, 1.0, 1.35)); T.sLx = -2.9 * u; T.sRx = -2.9 * u; T.sLz = 0.4 * u; T.sRz = 0.4 * u; T.eL = 0.1; T.eR = 0.1; T.hx = -0.35 * u; T.by += 0.02 * Math.sin(t * 6) * u; } }
      else { T.by = j * 0.2; T.sRx = -2.9; T.sRz = 0.2; T.eR = 0.3; T.sLx = 0.2; T.sLz = 0.2; T.eL = 1.6 + 0.4 * j; T.kL = 0.3 + 0.4 * j; T.kR = 0.3 + 0.4 * j; T.hLx = 0.15; T.tx = -0.1; }
    },
    hug(t) { // Mitspieler umarmen den Torschützen und hüpfen mit
      const a = sm(seg(t, 0, 0.25)), j = Math.abs(Math.sin(t * 6 + this.seed));
      T.sLx = -1.35 * a; T.sRx = -1.35 * a; T.sLz = 0.55 * a; T.sRz = 0.55 * a; T.eL = 1.25 * a; T.eR = 1.25 * a; T.tx = 0.18 * a; T.by = 0.06 * j * a; T.kL = 0.2 + 0.25 * j; T.kR = 0.2 + 0.25 * j; T.hx = -0.15; T.br = 0.06 * Math.sin(t * 3 + this.seed);
    },
    // Zweikampf verloren: ins Straucheln, Arme zum Ausbalancieren, wieder fangen
    stumble(t) { const a = sm(seg(t, 0, 0.18)), r = sm(seg(t, 0.55, 0.95)), w = a * (1 - r), f = Math.sin(t * 14);
      T.tx = 0.65 * w; T.by = -0.16 * w; T.br = 0.18 * f * w; T.tz = 0.1 * f * w; T.sLz = 0.4 + 0.9 * w; T.sRz = 0.4 + 0.9 * w; T.sLx = -0.9 * w * (1 + f * 0.3); T.sRx = -0.5 * w; T.eL = 0.3; T.eR = 0.5;
      T.hLx = 0.7 * w + 0.3 * f * w; T.kL = 0.9 * w; T.hRx = -0.2 * w; T.kR = 0.5 * w; T.hx = 0.3 * w; },
    // Übersteiger: ein Bein kreist über den Ball, Oberkörper täuscht zur anderen Seite
    stepover(t) { const a = seg(t, 0, 0.45), c = Math.sin(a * Math.PI), s = this.side || 1;
      if (s > 0) { T.hRx = 0.55 * c; T.hRz = 0.65 * Math.sin(a * Math.PI * 2) * c + 0.3 * c; T.kR = 0.7 * c; T.kL = 0.35; } else { T.hLx = 0.55 * c; T.hLz = 0.65 * Math.sin(a * Math.PI * 2) * c + 0.3 * c; T.kL = 0.7 * c; T.kR = 0.35; }
      T.tw = 0.45 * s * c; T.br = -0.18 * s * c; T.sLz = 0.6; T.sRz = 0.6; T.eL = 0.6; T.eR = 0.6; T.by = -0.06; T.tx = 0.15; },
    // Zurückziehen: Sohle auf den Ball, Ball nach hinten ziehen
    dragback(t) { const a = sm(seg(t, 0, 0.2)), b = sm(seg(t, 0.2, 0.5)); T.hRx = 0.7 * a - 0.5 * b; T.kR = 0.25 + 0.6 * b; T.aR = 0.5 * a; T.kL = 0.35; T.tx = -0.12 * b + 0.1 * a; T.sLz = 0.5; T.sRz = 0.5; T.eL = 0.6; T.eR = 0.6; T.by = -0.05; },
    // Pass abgefangen: Bein in den Passweg
    block(t) { const a = Math.sin(seg(t, 0, 0.45) * Math.PI); T.hLx = 0.9 * a; T.kL = 0.25; T.hLz = 0.35 * a; T.kR = 0.5 * a; T.by = -0.1 * a; T.tx = 0.25 * a; T.sLz = 0.7 * a; T.sRz = 0.7 * a; },
    sad(t) { T.sLx = -2.5; T.sRx = -2.5; T.sLz = 0.55; T.sRz = 0.55; T.eL = 2.3; T.eR = 2.3; T.tx = 0.25 + Math.sin(t) * 0.03; T.hx = 0.3; T.kL = 0.12; T.kR = 0.12; },
    // Grätsche: auf die Hüfte fallen lassen, Führungsbein gestreckt zum Ball, hinteres Bein angewinkelt, eine Hand stützt
    slide(t) { const a = sm(seg(t, 0, 0.16)), r = sm(seg(t, 0.78, 1.15)), w = a * (1 - r), s = this.side || 1;
      T.bp = -1.0 * w; T.by = -0.34 * w; T.br = 0.32 * s * w; T.tw = -0.25 * s * w;
      T.hRx = 0.55 * w; T.kR = 0.05; T.aR = 0.35 * w; T.hRz = 0.05;
      T.hLx = -0.15 * w; T.kL = 1.7 * w; T.hLz = 0.35 * w; T.aL = -0.3 * w;
      T.tx = 0.55 * w; T.hx = 0.35 * w;
      T.sLx = 0.85 * w; T.sLz = 0.3 * w; T.eL = 0.1; T.sRx = -0.5 * w; T.sRz = 0.9 * w; T.eR = 0.5 + 0.3 * w; },
  };
  if (o.keeper) { // Torwarthandschuhe: große Polster, Handfläche, Klettverschluss am Handgelenk
    [AL, AR].forEach((A) => { A.hand.material = M.glove; A.hand.scale.set(1.55, 1.75, 1.15);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.048, 0.05, 12), cuffMat); cuff.position.set(0, -0.215, 0); A.el.add(cuff);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), palmMat); palm.scale.set(1.35, 1.6, 0.5); palm.position.set(0, -0.265, 0.028); A.el.add(palm);
      for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.006, 0.012), cuffMat); f.position.set(0, -0.255 - i * 0.022, -0.05); A.el.add(f); } });
    M.glove.color.set('#f4f4f4'); }
  P.setLook(o.look || { hair: 'kurz', hairCol: '#2a1d14', skin: '#e0ac80', boots: '#141414' }, o.kit || ['#1f4fd8', '#ffffff', '#1f4fd8', '#ffffff']);
  return P;
}

export const randomLook = (r = Math.random) => ({
  hair: ITEMS.hair[Math.floor(r() * 7)].id, hairCol: ITEMS.hairCol[Math.floor(r() * 4)].id, skin: ITEMS.skin[Math.floor(r() * 5)].id, boots: ITEMS.boots[Math.floor(r() * 4)].id,
});
