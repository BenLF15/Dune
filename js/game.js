// 3D-Stadion, Ballphysik und Spiellogik.
import * as THREE from 'three';
import { makePlayer, randomLook } from './player.js';
import { find } from './store.js';
import { sfx, vib } from './audio.js';

const GW = 7.32, GH = 2.44, BR = 0.11;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

export function createGame(canvas, trail, hooks) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  const ctx = trail.getContext('2d');

  /* ---------- Himmel & Licht ---------- */
  const sky = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#040814'); gr.addColorStop(0.55, '#0c1a3c'); gr.addColorStop(0.8, '#1b3466'); gr.addColorStop(1, '#2a4a7a'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  scene.background = sky; scene.fog = new THREE.Fog('#16284f', 90, 230);
  scene.add(new THREE.HemisphereLight('#bcd2ff', '#1d3a1d', 0.9));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.2); sun.position.set(18, 40, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 110 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  sun.target.position.set(0, 0, 15); scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#9fc0ff', 0.6); fill.position.set(-20, 25, -10); scene.add(fill);

  /* ---------- Rasen ---------- */
  const grass = (() => {
    const W = 2048, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d');
    const X = (x) => ((x + 40) / 80) * W, Z = (z) => ((z + 10) / 80) * W, U = W / 80;
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3f9a3c' : '#358a34'; g.fillRect(0, Z(-10 + i * 5.5), W, 5.5 * U + 1); }
    const img = g.getImageData(0, 0, W, W), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 14; d[i] += n; d[i + 1] += n * 1.2; d[i + 2] += n * 0.6; } g.putImageData(img, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 0.12 * U; const rect = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    g.beginPath(); g.moveTo(X(-34), Z(0)); g.lineTo(X(34), Z(0)); g.moveTo(X(-34), Z(0)); g.lineTo(X(-34), Z(70)); g.moveTo(X(34), Z(0)); g.lineTo(X(34), Z(70)); g.moveTo(X(-34), Z(52.5)); g.lineTo(X(34), Z(52.5)); g.stroke();
    rect(-20.16, 0, 20.16, 16.5); rect(-9.16, 0, 9.16, 5.5);
    g.beginPath(); g.arc(X(0), Z(11), 9.15 * U, Math.PI * 0.205, Math.PI * 0.795); g.stroke();
    g.beginPath(); g.arc(X(0), Z(52.5), 9.15 * U, Math.PI, Math.PI * 2); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0), Z(11), 0.15 * U, 0, 7); g.fill();
    [-34, 34].forEach((x) => { g.beginPath(); g.arc(X(x), Z(0), 1 * U, x < 0 ? 0 : Math.PI / 2, x < 0 ? Math.PI / 2 : Math.PI); g.stroke(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  })();
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.z = 30; pitch.receiveShadow = true; scene.add(pitch);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#2b6e2c', roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(0, -0.02, 30); scene.add(outer);

  /* ---------- Tor ---------- */
  const goal = new THREE.Group(); scene.add(goal);
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 });
  const post = (h, x, y, z, rz = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 14), white); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; goal.add(m); };
  post(GH + 0.06, -GW / 2 - 0.06, GH / 2, 0); post(GH + 0.06, GW / 2 + 0.06, GH / 2, 0); post(GW + 0.24, 0, GH + 0.03, 0, Math.PI / 2);
  post(2.2, -GW / 2 - 0.06, 1.1, -1.6, 0); post(2.2, GW / 2 + 0.06, 1.1, -1.6, 0);
  const netTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const netMat = (rx, ry) => { const t = netTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.85 }); };
  const netBack = new THREE.Mesh(new THREE.PlaneGeometry(GW, 2.4, 24, 8), netMat(46, 15)); netBack.position.set(0, 1.12, -1.9); netBack.rotation.x = -0.18; goal.add(netBack);
  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GW, 1.95), netMat(46, 12)); netTop.rotation.x = -Math.PI / 2 - 0.12; netTop.position.set(0, GH - 0.06, -0.95); goal.add(netTop);
  [-1, 1].forEach((s) => { const n = new THREE.Mesh(new THREE.PlaneGeometry(1.95, GH), netMat(12, 15)); n.rotation.y = Math.PI / 2; n.position.set(s * GW / 2, GH / 2, -0.95); goal.add(n); });
  const netBase = netBack.geometry.attributes.position.array.slice();
  let netHit = null;

  /* ---------- Stadion ---------- */
  const concrete = new THREE.MeshStandardMaterial({ color: '#2a3550', roughness: 0.9 });
  const crowdGeo = new THREE.BoxGeometry(0.42, 0.62, 0.32); crowdGeo.translate(0, 0.31, 0);
  const crowdMat = new THREE.MeshLambertMaterial();
  const cu = { uTime: { value: 0 }, uCheer: { value: 0 } };
  crowdMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cu); sh.vertexShader = 'uniform float uTime; uniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fi = float(gl_InstanceID); transformed.y += 0.04 * sin(uTime * 2.0 + fi) + uCheer * abs(sin(uTime * 9.0 + fi * 1.7)) * 0.45;'); };
  const seats = [];
  const stand = (cx, cz, len, rotY, rows) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; scene.add(g);
    for (let r = 0; r < rows; r++) { const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.55, 0.95), concrete); m.position.set(0, 0.9 + r * 0.55, -r * 0.95); m.receiveShadow = true; g.add(m); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 2, 0.3, rows * 0.95 + 2), new THREE.MeshStandardMaterial({ color: '#33405e', roughness: 0.6 })); roof.position.set(0, 1.4 + rows * 0.55 + 2.6, -rows * 0.475 + 0.2); g.add(roof); const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#eaf2ff' })); strip.position.set(0, roof.position.y - 0.2, 1.1); g.add(strip);
    g.updateMatrixWorld(true);
    for (let r = 0; r < rows; r++) for (let x = -len / 2 + 0.4; x < len / 2 - 0.3; x += 0.55) if (Math.random() < 0.88) { const v = new THREE.Vector3(x + rnd(-0.08, 0.08), 1.17 + r * 0.55, -r * 0.95 + 0.1); seats.push(v.applyMatrix4(g.matrixWorld)); }
  };
  stand(0, -9, 84, 0, 12); stand(-43, 26, 80, Math.PI / 2, 10); stand(43, 26, 80, -Math.PI / 2, 10);
  const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, seats.length);
  const palette = ['#1f4fd8', '#f4f6fb', '#d72631', '#f2c230', '#2b2b33', '#ffffff', '#1f4fd8', '#6b7a99', '#e8743b'];
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  seats.forEach((v, i) => { m4.makeRotationY(rnd(-0.2, 0.2)); m4.setPosition(v); crowd.setMatrixAt(i, m4); crowd.setColorAt(i, col.set(palette[(Math.random() * palette.length) | 0]).multiplyScalar(rnd(0.6, 1))); });
  crowd.frustumCulled = false; scene.add(crowd);
  // Werbebanden mit Laufschrift
  const adC = document.createElement('canvas'); adC.width = 2048; adC.height = 64; const adG = adC.getContext('2d');
  const drawAds = () => { const words = ['FLUTLICHT', 'TORJÄGER', 'NACHTSPIEL', 'KARRIERE', 'FLUTLICHT', 'SAISON', 'DERBY', 'POKAL']; adG.fillStyle = '#0a1640'; adG.fillRect(0, 0, 2048, 64); words.forEach((w, i) => { adG.fillStyle = i % 2 ? '#c9f24a' : '#ffffff'; adG.font = 'italic 800 40px system-ui, sans-serif'; adG.fillText(w, i * 256 + 24, 47); }); };
  drawAds(); const adT = new THREE.CanvasTexture(adC); adT.wrapS = THREE.RepeatWrapping; adT.colorSpace = THREE.SRGBColorSpace;
  const adMat = new THREE.MeshBasicMaterial({ map: adT });
  const board = (x, z, w, ry) => { const t = adT.clone(); t.needsUpdate = true; t.repeat.set(w / 16, 1); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.1), [concrete, concrete, concrete, concrete, new THREE.MeshBasicMaterial({ map: t }), concrete]); m.position.set(x, 0.45, z); m.rotation.y = ry; scene.add(m); return t; };
  const ads = [board(-21, -4, 26, 0), board(21, -4, 26, 0), board(-37, 25, 60, Math.PI / 2), board(37, 25, 60, -Math.PI / 2)];
  void adMat;
  // Flutlichtmasten
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(220,235,255,.6)'); gr.addColorStop(1, 'rgba(160,200,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  [[-44, -12], [44, -12], [-44, 62], [44, 62]].forEach(([x, z]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 34, 8), concrete); m.position.set(x, 17, z); scene.add(m);
    const p = new THREE.Mesh(new THREE.BoxGeometry(6, 3.4, 0.5), new THREE.MeshBasicMaterial({ color: '#f2f7ff' })); p.position.set(x * 0.98, 34, z); p.lookAt(0, 0, 25); scene.add(p);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#dfeaff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(26, 26, 1); s.position.copy(p.position); scene.add(s);
  });

  /* ---------- Ball ---------- */
  const ballTex = (c0, c1) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = c0; g.fillRect(0, 0, 512, 256); g.fillStyle = c1;
    const t = (1 + Math.sqrt(5)) / 2, vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    vs.forEach(([x, y, z]) => { const l = Math.hypot(x, y, z), lat = Math.asin(y / l), lon = Math.atan2(z, x); const cx = (lon / (2 * Math.PI) + 0.5) * 512, cy = (0.5 - lat / Math.PI) * 256, rx = 22 / Math.max(0.25, Math.cos(lat)); for (const off of [-512, 0, 512]) { g.beginPath(); g.ellipse(cx + off, cy, Math.min(rx, 260), 22, 0, 0, 7); g.fill(); } });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  };
  const ballMat = new THREE.MeshStandardMaterial({ roughness: 0.45 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BR, 32, 20), ballMat); ball.castShadow = true; scene.add(ball);
  const setBall = (id) => { const b = find('ball', id); ballMat.map && ballMat.map.dispose(); ballMat.map = ballTex(b.c[0], b.c[1]); ballMat.needsUpdate = true; };
  const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
  // Zielhilfe
  const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 32), new THREE.MeshBasicMaterial({ color: '#c9f24a', transparent: true, opacity: 0.9, depthWrite: false })); aimRing.rotation.x = -Math.PI / 2; aimRing.visible = false; scene.add(aimRing);

  /* ---------- Konfetti ---------- */
  const CN = 260, confGeo = new THREE.PlaneGeometry(0.12, 0.07), conf = new THREE.InstancedMesh(confGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN);
  const cp = Array.from({ length: CN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: Math.random() * 10 }));
  ['#c9f24a', '#ffffff', '#ffd23f', '#2f6bff', '#ff4fa3'].forEach(() => {}); for (let i = 0; i < CN; i++) conf.setColorAt(i, col.set(['#c9f24a', '#ffffff', '#ffd23f', '#2f6bff', '#ff4fa3'][i % 5]));
  conf.visible = false; conf.frustumCulled = false; scene.add(conf); let confT = 0;
  const burst = (x, y, z) => { cp.forEach((c) => { c.p.set(x + rnd(-1, 1), y, z + rnd(-1, 1)); c.v.set(rnd(-5, 5), rnd(6, 12), rnd(-2, 6)); }); conf.visible = true; confT = 3.5; };

  /* ---------- Zustand ---------- */
  const st = { mode: 'menu', phase: 'aim', sit: null, holder: null, mates: [], defs: [], keeper: null, people: [], passes: 0, fly: null, t: 0, look: null, camT: new THREE.Vector3(), camP: new THREE.Vector3(), shake: 0, wallJump: false };
  const clearPeople = () => { st.people.forEach((p) => scene.remove(p.root)); st.people = []; st.mates = []; st.defs = []; };
  const spawn = (P, x, z, face = true) => { P.root.position.set(x, 0, z); if (face) P.root.lookAt(0, 0, -2); P.root.traverse((m) => m.isMesh && (m.castShadow = true)); scene.add(P.root); st.people.push(P); return P; };

  function load(sit, opt) {
    clearPeople(); st.sit = sit; st.passes = 0; st.phase = 'aim'; st.fly = null; st.wallJump = false; netHit = null;
    st.look = opt.look; setBall(opt.look.ball);
    const oppKit = [opt.club[1], opt.club[2], opt.club[1], opt.club[2]];
    const dz = new THREE.Vector3(-sit.ball.x, 0, -sit.ball.z).normalize(); const me = spawn(makePlayer({ look: opt.look }), sit.ball.x - dz.x * 0.5 + dz.z * 0.22, sit.ball.z - dz.z * 0.5 - dz.x * 0.22); me.me = true;
    st.holder = me;
    sit.mates.forEach((m, i) => { const p = spawn(makePlayer({ look: { ...randomLook(), kit: opt.look.kit } }), m.x, m.z); p.mate = i; st.mates.push(p); });
    sit.defs.forEach((d) => { const p = spawn(makePlayer({ look: randomLook(), kit: oppKit }), d.x, d.z); p.root.lookAt(sit.ball.x, 0, sit.ball.z); p.home = new THREE.Vector3(d.x, 0, d.z); st.defs.push(p); });
    if (sit.wall) { const { x, z, n, a } = sit.wall; for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 0.62; const p = spawn(makePlayer({ look: randomLook(), kit: oppKit }), x + Math.cos(a) * off, z - Math.sin(a) * off); p.root.lookAt(sit.ball.x, 0, sit.ball.z); p.wall = true; p.home = p.root.position.clone(); st.defs.push(p); } }
    const k = makePlayer({ keeper: true, look: randomLook(), kit: ['#18c26a', '#151515', '#18c26a', '#151515'] }); k.set('ready');
    st.keeper = spawn(k, clamp(sit.ball.x * 0.1, -1, 1), 0.55); k.root.rotation.set(0, 0, 0); k.skill = sit.keeper;
    ball.position.set(sit.ball.x, BR, sit.ball.z); ball.visible = true;
    hooks.onPasses && hooks.onPasses(0, sit.need);
    snapCam();
  }

  /* ---------- Kamera ---------- */
  const camFor = (out) => {
    const b = ball.position, dir = new THREE.Vector3(-b.x, 0, -b.z).normalize(), dist = Math.hypot(b.x, b.z);
    const back = 6.2 + dist * 0.08, up = 3.4 + dist * 0.06;
    out.p.set(b.x - dir.x * back + dir.z * 0.6, up, b.z - dir.z * back - dir.x * 0.6);
    out.t.set(lerp(b.x, 0, 0.62), 0.6, lerp(b.z, 0, 0.66));
  };
  const tmp = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const snapCam = () => { camFor(tmp); st.camP.copy(tmp.p); st.camT.copy(tmp.t); cam.position.copy(tmp.p); cam.lookAt(tmp.t); };

  /* ---------- Eingabe (Wischen) ---------- */
  let path = null;
  const toNdc = (x, y) => new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  const ray = new THREE.Raycaster();
  const onGround = (x, y) => { ray.setFromCamera(toNdc(x, y), cam); const r = ray.ray; if (r.direction.y >= -1e-4) return null; const t = -r.origin.y / r.direction.y; return r.origin.clone().addScaledVector(r.direction, t); };
  const onGoalPlane = (x, y) => { ray.setFromCamera(toNdc(x, y), cam); const r = ray.ray; if (r.direction.z >= -1e-4) return null; const t = -r.origin.z / r.direction.z; return r.origin.clone().addScaledVector(r.direction, t); };
  const screenOf = (v) => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; };

  canvas.addEventListener('pointerdown', (e) => { if (st.mode !== 'play' || st.phase !== 'aim') return; path = [{ x: e.clientX, y: e.clientY, t: performance.now() }]; canvas.setPointerCapture(e.pointerId); hooks.onTouch && hooks.onTouch(); });
  canvas.addEventListener('pointermove', (e) => { if (!path) return; const l = path[path.length - 1]; if (Math.hypot(e.clientX - l.x, e.clientY - l.y) > 4) path.push({ x: e.clientX, y: e.clientY, t: performance.now() }); drawTrail(); });
  const endSwipe = () => { if (!path) return; const p = path; path = null; fadeTrail(); if (p.length >= 3) release(p); };
  canvas.addEventListener('pointerup', endSwipe); canvas.addEventListener('pointercancel', () => { path = null; fadeTrail(); });

  let trailA = 0;
  function drawTrail() {
    ctx.clearRect(0, 0, trail.width, trail.height); if (!path || path.length < 2) return; const k = trail.width / innerWidth;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) { ctx.beginPath(); path.forEach((p, i) => (i ? ctx.lineTo(p.x * k, p.y * k) : ctx.moveTo(p.x * k, p.y * k))); ctx.strokeStyle = pass ? 'rgba(255,255,255,.95)' : 'rgba(201,242,74,.45)'; ctx.lineWidth = (pass ? 5 : 16) * k; ctx.stroke(); }
    const last = path[path.length - 1], mate = mateAt(last.x, last.y);
    aimRing.visible = !!mate; if (mate) aimRing.position.set(mate.root.position.x, 0.03, mate.root.position.z);
  }
  function fadeTrail() { trailA = 1; aimRing.visible = false; }
  const mateAt = (x, y) => { let best = null, bd = 1e9; st.mates.forEach((m) => { if (m === st.holder) return; const s = screenOf(m.root.position.clone().setY(0.9)); const d = Math.hypot(s.x - x, s.y - y); if (d < Math.max(70, innerWidth * 0.12) && d < bd) { bd = d; best = m; } }); if (!best) { const g = onGround(x, y); if (g) st.mates.forEach((m) => { if (m === st.holder) return; const d = g.distanceTo(m.root.position); if (d < 3.2 && d < bd) { bd = d; best = m; } }); } return best; };

  function release(p) {
    const a = p[0], b = p[p.length - 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    if (len < 40) return;
    const mate = mateAt(b.x, b.y);
    if (mate) return pass(mate);
    if (dy > -30) return; // nach unten gewischt: nichts
    // Effet aus der Krümmung des Wischwegs
    let dev = 0; for (const q of p) { const cr = ((q.x - a.x) * dy - (q.y - a.y) * dx) / len; if (Math.abs(cr) > Math.abs(dev)) dev = cr; }
    const dur = Math.max(60, b.t - a.t), v = len / dur; // px pro ms
    let tgt = onGoalPlane(b.x, b.y);
    if (!tgt) tgt = new THREE.Vector3(0, 4, 0);
    // kurzer Wisch reicht weniger hoch
    const curve = clamp(-dev / innerWidth * 9, -2.6, 2.6);
    shoot(new THREE.Vector3(tgt.x + curve * 0.35, clamp(tgt.y, 0.05, 6), 0), curve, clamp(v, 0.4, 4));
  }

  /* ---------- Pass ---------- */
  const segDist = (p, a, b2) => { const ab = b2.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1); return { d: a.clone().addScaledVector(ab, t).distanceTo(p), t }; };
  function pass(mate) {
    st.phase = 'fly'; const from = ball.position.clone().setY(BR), to = mate.root.position.clone().setY(BR);
    to.addScaledVector(new THREE.Vector3(-to.x, 0, -to.z).normalize(), 0.5);
    let cut = null; st.defs.forEach((d) => { const s = segDist(d.root.position.clone().setY(BR), from, to); if (s.d < 1.05 && (!cut || s.t < cut.t)) cut = { t: s.t, d }; });
    st.holder.root.lookAt(to.x, 0, to.z); st.holder.set('kick');
    const speed = 17, T = from.distanceTo(to) / speed;
    setTimeout(() => { sfx.pass(); vib(15); }, 180);
    st.fly = { kind: 'pass', from, to, span: cut ? cut.t : 1, T: cut ? T * cut.t : T, t: -0.2, mate, cut: cut && cut.d };
    if (cut) { cut.d.set('run'); cut.d.target = from.clone().lerp(to, cut.t); }
    mate.root.lookAt(from.x, 0, from.z);
  }

  /* ---------- Schuss ---------- */
  function shoot(target, curve, power) {
    st.phase = 'fly';
    const from = ball.position.clone();
    const speed = 17 + power * 6.5, err = Math.max(0, power - 2.6) * 0.9;
    target.x += rnd(-err, err); target.y += rnd(0, err);
    const dist = from.distanceTo(target), T = dist / speed;
    const mid = from.clone().lerp(target, 0.5), side = new THREE.Vector3(target.z - from.z, 0, -(target.x - from.x)).normalize();
    const ctrl = mid.addScaledVector(side, curve * dist * 0.11); ctrl.y = Math.max(target.y, from.y) + dist * (target.y > 1.2 ? 0.06 : 0.025) + (target.y > 1.5 ? 0.5 : 0);
    const B = (t, out) => { const u = 1 - t; return out.set(u * u * from.x + 2 * u * t * ctrl.x + t * t * target.x, u * u * from.y + 2 * u * t * ctrl.y + t * t * target.y, u * u * from.z + 2 * u * t * ctrl.z + t * t * target.z); };
    // Ergebnis vorab bestimmen
    const q = new THREE.Vector3(); let res = 'goal', at = 1, by = null;
    for (let i = 1; i <= 80 && res === 'goal'; i++) {
      const t = i / 80; B(t, q);
      for (const d of st.defs) { const dp = d.root.position, h = d.wall ? 2.25 : 1.9; if (q.y < h && Math.hypot(q.x - dp.x, q.z - dp.z) < 0.42) { res = 'block'; at = t; by = d; break; } }
    }
    const inGoal = Math.abs(target.x) < GW / 2 - BR && target.y < GH - BR;
    const postHit = !inGoal && (Math.abs(Math.abs(target.x) - GW / 2) < 0.18 && target.y < GH) || (Math.abs(target.y - GH) < 0.16 && Math.abs(target.x) < GW / 2 + 0.1);
    const k = st.keeper, sk = k.skill;
    let save = false, kx = k.root.position.x, diveTo = kx;
    if (res === 'goal' && inGoal) {
      const react = 0.32 - sk * 0.16, guess = target.x + rnd(-1, 1) * (1 - sk) * 1.6, vmax = 3.4 + sk * 4.2;
      const move = clamp(guess - kx, -vmax * Math.max(0, T - react), vmax * Math.max(0, T - react));
      diveTo = clamp(kx + move, -3.3, 3.3);
      const reach = 0.62 + sk * 0.25, hReach = target.y < 0.5 ? 0.85 : target.y > 2.0 ? 0.55 : 0.75;
      save = Math.abs(target.x - diveTo) < (Math.abs(target.x) > 2.6 && target.y > 1.7 ? reach * 0.55 : reach) * (target.y > 1.6 ? hReach / 0.75 : 1) && Math.random() < 0.55 + sk * 0.45;
      if (save) res = 'save';
    } else if (res === 'goal') res = postHit ? 'post' : 'miss';
    st.holder.root.lookAt(target.x, 0, target.z); st.holder.set('kick');
    st.defs.forEach((d) => d.wall && d.set('jump'));
    setTimeout(() => { sfx.kick(); vib(25); }, 170);
    st.fly = { kind: 'shot', B, span: res === 'block' ? at : 1, T: res === 'block' ? T * at : T, t: -0.18, res, by, target, curve, k: { from: kx, to: diveTo, dir: Math.sign(diveTo - kx || target.x || 1) } };
    const tKeep = T;
    setTimeout(() => { if (st.fly && st.fly.kind === 'shot') { k.diveDir = st.fly.k.dir; k.dive = Math.abs(target.x - kx) > 0.9 ? 1 : 0.25; k.jump = target.y > 1.6 ? 0.5 : 0; k.set('dive'); } }, Math.max(0, (tKeep * 0.35) * 1000 + 180));
  }

  /* ---------- Ergebnis ---------- */
  function finish(kind, text) {
    st.phase = 'end';
    const good = kind === 'goal';
    if (good) { cu.uCheer.value = 1; sfx.cheer(1); sfx.net(); burst(ball.position.x, 2, -1); st.holder.set('cheer'); st.mates.forEach((m) => m.set('cheer')); st.keeper.set('sad'); vib([30, 40, 60]); }
    else { sfx.groan(); st.holder.set('sad'); vib(60); }
    hooks.onResult({ kind, text, corner: good && Math.abs(st.fly.target.x) > 2.6 && st.fly.target.y > 1.5, curve: good && Math.abs(st.fly.curve) > 0.9 });
  }

  /* ---------- Schleife ---------- */
  const v3 = new THREE.Vector3(); let last = performance.now(), menuA = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; st.t += dt; cu.uTime.value = st.t; cu.uCheer.value *= Math.pow(0.6, dt);
    ads.forEach((t) => (t.offset.x = (t.offset.x + dt * 0.03) % 1));
    if (trailA > 0) { trailA -= dt * 4; trail.style.opacity = Math.max(0, trailA); if (trailA <= 0) { ctx.clearRect(0, 0, trail.width, trail.height); trail.style.opacity = 1; } }
    if (st.mode === 'locker') { hooks.locker && hooks.locker(dt); return; }
    const f = st.fly;
    if (f) {
      f.t += dt;
      if (f.kind === 'pass' && f.t > 0) {
        const t = Math.min(1, f.t / (f.T || 0.01)); ball.position.lerpVectors(f.from, f.to, t * f.span); ball.position.y = BR; ball.rotation.x -= dt * 20;
        if (f.cut && f.cut.target) { f.cut.root.position.lerp(f.cut.target, dt * 4); }
        if (t >= 1) {
          st.fly = null;
          if (f.cut) { f.cut.set('idle'); sfx.save(); finish('cut', 'Abgefangen'); }
          else { st.holder.set('idle'); st.holder = f.mate; st.passes++; f.mate.set('idle'); f.mate.root.lookAt(0, 0, -2); ball.position.copy(f.mate.root.position).addScaledVector(new THREE.Vector3(-f.mate.root.position.x, 0, -f.mate.root.position.z).normalize(), 0.45).setY(BR); st.phase = 'aim'; hooks.onPasses && hooks.onPasses(st.passes, st.sit.need); }
        }
      } else if (f.kind === 'shot' && f.t > 0) {
        const t = Math.min(1, f.t / f.T); f.B(t * f.span, v3);
        ball.position.copy(v3); ball.rotation.y += dt * f.curve * 12; ball.rotation.x -= dt * 25;
        if (t >= 1) {
          st.fly = { kind: 'after', res: f.res, t: 0, v: new THREE.Vector3(), target: f.target, curve: f.curve };
          const a = st.fly;
          if (f.res === 'goal') { a.v.set(f.curve * 1.2, -0.5, -9); sfx.net(); netHit = { x: ball.position.x, y: ball.position.y, t: 0 }; finish('goal', 'Tor!'); }
          else if (f.res === 'save') { a.v.set(rnd(-4, 4), 3, 6); sfx.save(); finish('save', 'Gehalten'); }
          else if (f.res === 'block') { a.v.set(rnd(-3, 3), 4, 7); sfx.save(); finish('block', 'Geblockt'); }
          else if (f.res === 'post') { a.v.set(rnd(-3, 3), 2, 8); sfx.post(); finish('post', 'Pfosten!'); }
          else { a.v.set(0, 0, -14); finish('miss', 'Daneben'); }
        }
      } else if (f.kind === 'after') {
        f.t += 0; f.v.y -= 9.8 * dt; ball.position.addScaledVector(f.v, dt);
        if (ball.position.y < BR) { ball.position.y = BR; f.v.y *= -0.45; f.v.x *= 0.8; f.v.z *= 0.8; }
        if (f.res === 'goal' && ball.position.z < -1.75) { ball.position.z = -1.75; f.v.z = 0; f.v.x *= 0.5; }
      }
    }
    // Netz-Welle
    if (netHit) {
      netHit.t += dt; const a = netBack.geometry.attributes.position, amp = Math.exp(-netHit.t * 3) * 0.45;
      for (let i = 0; i < a.count; i++) { const x = netBase[i * 3], y = netBase[i * 3 + 1] + 1.12; const d = Math.hypot(x - netHit.x, y - netHit.y); a.setZ(i, netBase[i * 3 + 2] - amp * Math.exp(-d * d * 0.6) * Math.cos(netHit.t * 14)); }
      a.needsUpdate = true; if (netHit.t > 2) netHit = null;
    }
    // Ball am Fuß
    if (st.mode !== 'menu' && st.phase === 'aim' && st.holder) { const h = st.holder.root.position; v3.set(-h.x, 0, -h.z).normalize(); ball.position.set(h.x + v3.x * 0.5 - v3.z * 0.22, BR, h.z + v3.z * 0.5 + v3.x * 0.22); }
    ballShadow.position.set(ball.position.x, 0.015, ball.position.z); ballShadow.scale.setScalar(1 + ball.position.y * 0.3); ballShadow.material.opacity = 0.35 / (1 + ball.position.y);
    // Keeper bewegt sich mit dem Ball
    if (st.keeper && st.phase === 'aim') { const kp = st.keeper.root.position; kp.x = lerp(kp.x, clamp(ball.position.x * 0.12, -1.3, 1.3), dt * 3); }
    if (st.fly && st.fly.kind === 'shot' && st.fly.t > 0) { const k = st.fly.k, kp = st.keeper.root.position; kp.x = lerp(kp.x, k.from + (k.to - k.from) * 0.6, dt * 5); }
    // Verteidiger leicht in Bewegung
    st.defs.forEach((d, i) => { if (!d.wall && d.home && d.state === 'idle') { d.root.position.x = d.home.x + Math.sin(st.t * 0.9 + i) * 0.25; } });
    st.people.forEach((p) => p.update(dt));
    if (conf.visible) {
      confT -= dt; cp.forEach((c, i) => { c.v.y -= 9 * dt; c.v.multiplyScalar(0.985); c.p.addScaledVector(c.v, dt); c.r.set(st.t * 5 + c.s, st.t * 3 + c.s, 0); m4.makeRotationFromEuler(c.r); m4.setPosition(c.p); conf.setMatrixAt(i, m4); });
      conf.instanceMatrix.needsUpdate = true; if (confT <= 0) conf.visible = false;
    }
    // Kamera
    if (st.mode === 'menu') {
      menuA += dt * 0.08; const r = 13; tmp.p.set(Math.sin(menuA) * r, 3.2 + Math.sin(menuA * 0.7) * 0.6, 14 + Math.cos(menuA) * r); tmp.t.set(0, 1.2, 12);
      st.camP.lerp(tmp.p, 1); st.camT.lerp(tmp.t, 1);
    } else {
      camFor(tmp);
      if (st.phase === 'end' && st.fly && st.fly.res === 'goal') { tmp.p.set(ball.position.x * 0.5, 2.2, 9); tmp.t.set(ball.position.x * 0.3, 1, -1); }
      const k = 1 - Math.pow(0.02, dt); st.camP.lerp(tmp.p, k * (st.phase === 'fly' ? 0.25 : 1)); st.camT.lerp(tmp.t, k);
    }
    cam.position.copy(st.camP); cam.lookAt(st.camT);
    renderer.render(scene, cam);
  }

  /* ---------- Menü-Kulisse ---------- */
  function menuScene(look) {
    clearPeople(); st.mode = 'menu'; st.fly = null; st.phase = 'menu'; setBall(look.ball);
    const me = spawn(makePlayer({ look }), 0, 12, false); me.root.rotation.y = 0.4; st.holder = null;
    ball.position.set(0.35, BR, 12.35); ball.visible = true;
    const k = spawn(makePlayer({ keeper: true, look: randomLook(), kit: ['#18c26a', '#151515', '#18c26a', '#151515'] }), 0, 0.6); k.set('ready'); k.root.rotation.y = 0; st.keeper = null;
  }

  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 0.7 ? 58 : 46; cam.updateProjectionMatrix();
    const pr = Math.min(devicePixelRatio, 2); trail.width = w * pr; trail.height = h * pr;
  }
  addEventListener('resize', resize); resize();
  renderer.setAnimationLoop(frame);

  return {
    renderer, scene, cam, st,
    menu: menuScene,
    play(sit, opt) { st.mode = 'play'; load(sit, opt); sfx.whistle(); },
    reset() { if (st.sit) load(st.sit, { look: st.look, club: st.club || ['', '#e23b3b', '#ffffff'] }); },
    setClub(c) { st.club = c; },
    pause(on) { renderer.setAnimationLoop(on ? null : frame); last = performance.now(); },
    setMode(m) { st.mode = m; },
    hintTarget() { // Bildschirmposition des Mitspielers für die Anleitung
      const m = st.mates.find((x) => x !== st.holder); const a = screenOf(ball.position); return { ball: a, mate: m ? screenOf(m.root.position.clone().setY(0.9)) : null, goal: screenOf(new THREE.Vector3(st.sit && st.sit.ball.x > 0 ? -2.4 : 2.4, 1.6, 0)) };
    },
  };
}
