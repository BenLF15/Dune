// Prozedural gebaute Spielerfigur mit Lauf-, Schuss-, Jubel- und Torwartanimation.
import * as THREE from 'three';
import { ITEMS, find } from './store.js';

const G = {
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14),
  head: new THREE.SphereGeometry(0.118, 28, 20),
  hand: new THREE.SphereGeometry(0.045, 12, 10),
  boot: (() => { const g = new THREE.BoxGeometry(0.1, 0.07, 0.27, 1, 1, 2); g.translate(0, -0.005, 0.045); return g; })(),
  neck: new THREE.CylinderGeometry(0.05, 0.055, 0.1, 12),
};
const geo = {};
const cg = (r, l) => (geo[r + ':' + l] ||= G.cap(r, l));
const mat = (c, rough = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });

function hairMesh(style, m) {
  const g = new THREE.Group();
  const cap = (s = 1.06, cut = 0.55) => { const geom = new THREE.SphereGeometry(0.118 * s, 26, 16, 0, Math.PI * 2, 0, Math.PI * cut); const h = new THREE.Mesh(geom, m); h.rotation.x = -0.25; return h; };
  if (style === 'glatze') return g;
  if (style === 'rasiert') { const h = cap(1.015, 0.5); h.material = m.clone(); h.material.transparent = true; h.material.opacity = 0.55; g.add(h); return g; }
  if (style === 'kurz') g.add(cap(1.06, 0.5));
  if (style === 'seite') { g.add(cap(1.07, 0.52)); const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), m); f.scale.set(1.6, 0.6, 1); f.position.set(0.04, 0.1, 0.07); g.add(f); }
  if (style === 'locken') { g.add(cap(1.05, 0.55)); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, b = 0.25 + (i % 3) * 0.28; const s = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), m); s.position.set(Math.cos(a) * Math.sin(b) * 0.12, Math.cos(b) * 0.12 + 0.01, Math.sin(a) * Math.sin(b) * 0.12 - 0.01); g.add(s); } }
  if (style === 'lang') { g.add(cap(1.08, 0.56)); const b = new THREE.Mesh(cg(0.1, 0.16), m); b.scale.set(1.15, 1, 0.55); b.position.set(0, -0.08, -0.07); g.add(b); }
  if (style === 'dutt') { g.add(cap(1.05, 0.52)); const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), m); s.position.set(0, 0.1, -0.09); g.add(s); }
  if (style === 'iro') { const h = cap(1.01, 0.5); const m2 = m.clone(); m2.transparent = true; m2.opacity = 0.5; h.material = m2; g.add(h); const ri = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.22), m); ri.position.set(0, 0.125, -0.01); ri.rotation.x = -0.25; g.add(ri); }
  return g;
}

export function makePlayer(o = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const M = { shirt: mat('#fff'), shorts: mat('#fff'), socks: mat('#fff'), trim: mat('#fff'), skin: mat('#e0ac80', 0.6), boots: mat('#d6233a', 0.4), hair: mat('#222', 0.9), glove: mat('#f2f2f2', 0.6) };
  const add = (parent, geom, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(geom, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; parent.add(me); return me; };
  // Rumpf
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  add(hips, cg(0.17, 0.08), M.shorts, 0, 0.0, 0, 1.25, 1, 0.8);
  const torso = new THREE.Group(); hips.add(torso);
  add(torso, cg(0.19, 0.3), M.shirt, 0, 0.31, 0, 1.22, 1, 0.72);
  add(torso, new THREE.TorusGeometry(0.055, 0.014, 6, 16), M.trim, 0, 0.6, 0.012, 1, 1, 1).rotation.x = Math.PI / 2;
  add(torso, G.neck, M.skin, 0, 0.62, 0);
  const head = new THREE.Group(); head.position.set(0, 0.76, 0); torso.add(head);
  add(head, G.head, M.skin, 0, 0, 0, 0.92, 1.06, 1);
  const eyes = new THREE.MeshBasicMaterial({ color: '#1b1410' });
  add(head, new THREE.SphereGeometry(0.012, 8, 6), eyes, 0.04, 0.015, 0.103); add(head, new THREE.SphereGeometry(0.012, 8, 6), eyes, -0.04, 0.015, 0.103);
  add(head, new THREE.SphereGeometry(0.018, 8, 6), M.skin, 0, -0.012, 0.112, 0.8, 1, 1);
  let hairG = new THREE.Group(); head.add(hairG);
  // Arme
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(0.255 * s, 0.5, 0); torso.add(sh);
    add(sh, cg(0.058, 0.1), M.shirt, 0, -0.07, 0);
    add(sh, cg(0.048, 0.16), M.skin, 0, -0.16, 0);
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    add(el, cg(0.043, 0.18), M.skin, 0, -0.12, 0);
    const hand = add(el, G.hand, M.skin, 0, -0.26, 0);
    return { sh, el, hand };
  };
  const leg = (s) => {
    const hp = new THREE.Group(); hp.position.set(0.1 * s, -0.04, 0); hips.add(hp);
    add(hp, cg(0.085, 0.14), M.shorts, 0, -0.1, 0);
    add(hp, cg(0.072, 0.2), M.skin, 0, -0.24, 0);
    const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
    add(kn, cg(0.062, 0.26), M.socks, 0, -0.2, 0);
    add(kn, new THREE.CylinderGeometry(0.066, 0.066, 0.035, 12), M.trim, 0, -0.06, 0);
    const ft = new THREE.Group(); ft.position.y = -0.42; kn.add(ft);
    add(ft, G.boot, M.boots, 0, 0, 0);
    return { hp, kn, ft };
  };
  const A = [arm(1), arm(-1)], L = [leg(1), leg(-1)];
  // Schatten-Kreis
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; root.add(blob);

  const P = {
    root, body, M, keeper: !!o.keeper, t: Math.random() * 10, state: 'idle', st: 0, speed: 0, dive: 0, diveDir: 1, jump: 0,
    setLook(look) {
      const kit = find('kit', look.kit).c || look.kitColors;
      this.setKit(kit);
      M.skin.color.set(look.skin); M.boots.color.set(look.boots); M.hair.color.set(look.hairCol);
      head.remove(hairG); hairG = hairMesh(look.hair, M.hair); hairG.position.y = 0.005; hairG.traverse((m) => (m.castShadow = true)); head.add(hairG);
    },
    setKit(c) { M.shirt.color.set(c[0]); M.shorts.color.set(c[1]); M.socks.color.set(c[2]); M.trim.color.set(c[3]); },
    set(state) { if (this.state !== state) { this.state = state; this.st = 0; } },
    update(dt) {
      this.t += dt; this.st += dt; const t = this.t, st = this.st;
      let lh = [0, 0], lk = [0, 0], as = [0, 0], ae = [-0.25, -0.25], bob = 0, lean = 0, tw = 0, ab = [0.12, -0.12];
      if (this.state === 'idle' || this.state === 'ready') {
        const b = Math.sin(t * 2.2) * 0.02; bob = b; lh = [0.05, -0.05]; lk = [0.12, 0.12]; as = [0.05, -0.05]; ae = [-0.35, -0.35];
        if (this.keeper) { lh = [0.35, 0.35]; lk = [0.55, 0.55]; as = [-0.5, -0.5]; ab = [0.6, -0.6]; ae = [-0.6, -0.6]; bob = -0.12 + Math.sin(t * 5) * 0.02; lean = 0.25; }
      } else if (this.state === 'run') {
        const f = t * (7 + this.speed), s = Math.sin(f);
        lh = [s * 0.8, -s * 0.8]; lk = [Math.max(0, -Math.cos(f)) * 1.2 + 0.2, Math.max(0, Math.cos(f)) * 1.2 + 0.2]; as = [-s * 0.7, s * 0.7]; ae = [-1.2, -1.2]; bob = Math.abs(Math.cos(f)) * 0.05; lean = 0.18;
      } else if (this.state === 'kick') {
        const k = Math.min(1, st / 0.42), back = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55;
        lh = [k < 0.45 ? 0.9 * back : -1.3 * Math.sin(((k - 0.45) / 0.55) * Math.PI * 0.8), 0.05]; lk = [k < 0.45 ? 1.5 * back : 0.2, 0.25];
        as = [0.6, -0.7]; ab = [0.6, -0.8]; ae = [-0.4, -0.4]; lean = -0.12 * back; tw = -0.3 * back;
        if (st > 0.9) this.set('idle');
      } else if (this.state === 'cheer') {
        const j = Math.abs(Math.sin(st * 6)); bob = j * 0.18; as = [-2.9, -2.9]; ab = [0.35, -0.35]; ae = [-0.2, -0.2]; lh = [0.1 + j * 0.2, -0.1]; lk = [0.3 + j * 0.3, 0.3];
      } else if (this.state === 'sad') { lean = 0.35; as = [0.1, -0.1]; ae = [-0.1, -0.1]; lk = [0.15, 0.15]; bob = -0.03; }
      else if (this.state === 'dive') {
        const k = Math.min(1, st / 0.35); as = [-2.6, -2.6]; ab = [0.2, -0.2]; ae = [-0.1, -0.1]; lh = [0.3, -0.3];
        body.rotation.z = -this.diveDir * k * 1.25 * this.dive; body.position.x = this.diveDir * k * 0.6 * this.dive; body.position.y = Math.sin(k * Math.PI) * 0.35 * this.dive + this.jump * Math.sin(k * Math.PI);
      } else if (this.state === 'jump') { const k = Math.min(1, st / 0.5); bob = Math.sin(k * Math.PI) * 0.42; as = [-2.5, -2.5]; ab = [0.25, -0.25]; ae = [-0.1, -0.1]; lk = [0.4, 0.4]; if (st > 0.7) this.set('idle'); }
      if (this.state !== 'dive') { body.rotation.z *= 0.8; body.position.x *= 0.8; body.position.y = bob; }
      L.forEach((l, i) => { l.hp.rotation.x = -lh[i]; l.kn.rotation.x = lk[i]; l.ft.rotation.x = -lk[i] * 0.3 + lh[i] * 0.2; });
      A.forEach((a, i) => { a.sh.rotation.x = as[i]; a.sh.rotation.z = ab[i]; a.el.rotation.x = ae[i]; });
      hips.rotation.y = tw; torso.rotation.x = lean; torso.rotation.y = -tw * 0.6;
    },
    hand: () => A[0].hand,
  };
  if (o.keeper) { M.glove.color.set('#f2f2f2'); A.forEach((a) => (a.hand.material = M.glove, a.hand.scale.setScalar(1.6))); }
  P.setLook(o.look || { hair: 'kurz', hairCol: '#2a1d14', skin: '#e0ac80', kit: 'nacht', boots: '#141414' });
  if (o.kit) P.setKit(o.kit);
  return P;
}

export const randomLook = (r = Math.random) => ({
  hair: ITEMS.hair[Math.floor(r() * 7)].id, hairCol: ITEMS.hairCol[Math.floor(r() * 4)].id, skin: ITEMS.skin[Math.floor(r() * 5)].id, kit: 'nacht', boots: ITEMS.boots[Math.floor(r() * 4)].id,
});
