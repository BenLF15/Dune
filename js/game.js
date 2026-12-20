// 3D-Stadion und Live-Simulation: Ballphysik, Laufwege, Pressing, Zweikämpfe, Kopfbälle, Torwartparaden.
import * as THREE from 'three';
import { makePlayer, randomLook, POSE_N } from './player.js';
import { find } from './store.js';
import { sfx, vib } from './audio.js';
import { createPost } from './post.js';

const GW = 7.32, GH = 2.44, BR = 0.11, G = 9.81;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (v) => V(v.x, 0, v.z);
const GK_KIT = ['#18c26a', '#151515', '#18c26a', '#151515'];

// Ein Physikschritt für den Ball (auch für Vorhersagen genutzt)
// Luftwiderstand wächst mit dem Tempo; auf dem Rasen rollt der Ball lange aus
const dragK = (sp) => 0.02 + 0.0045 * sp;
function stepBall(p, v, h) {
  const air = p.y > BR + 0.005 || v.y > 0.01;
  if (air) v.y -= G * h;
  v.multiplyScalar(1 - dragK(v.length()) * h);
  p.addScaledVector(v, h);
  if (p.y < BR) { p.y = BR; if (v.y < -1.0) { v.y *= -0.55; v.x *= 0.86; v.z *= 0.86; } else v.y = 0; }
  if (p.y <= BR + 0.001 && v.y === 0) { const sp = Math.hypot(v.x, v.z); if (sp > 0) { const f = Math.max(0, sp - (0.9 + 0.07 * sp) * h) / sp; v.x *= f; v.z *= f; } }
}
const segDist = (p, a, b) => { const ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1); return a.clone().addScaledVector(ab, t).distanceTo(p); };

export function createGame(canvas, trail, hooks) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, 0.1, 400), ctx = trail.getContext('2d');
  const H = (name, ...a) => hooks[name] && hooks[name](...a);
  const fxPost = createPost(renderer);

  /* ---------- Himmel, Licht ---------- */
  const skyC = document.createElement('canvas'); skyC.width = 2; skyC.height = 256; const sky = new THREE.CanvasTexture(skyC); sky.colorSpace = THREE.SRGBColorSpace;
  const paintSky = (stops) => { const g = skyC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); sky.needsUpdate = true; };
  paintSky([[0, '#050a1a'], [0.5, '#10224a'], [0.8, '#21407a'], [1, '#30558f']]);
  scene.background = sky; scene.fog = new THREE.Fog('#1a2d58', 90, 230);
  const hemi = new THREE.HemisphereLight('#bcd2ff', '#1d3a1d', 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff6e8', 2.2); sun.position.set(18, 40, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 40, bottom: -30, near: 5, far: 130 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  sun.target.position.set(0, 0, 20); scene.add(sun, sun.target);
  const fillL = new THREE.DirectionalLight('#9fc0ff', 0.6); fillL.position.set(-20, 25, -10); scene.add(fillL);

  /* ---------- Rasen ---------- */
  const FL = 105, grass = (() => {
    const U = 16, W = 80 * U, HH = 125 * U, c = document.createElement('canvas'); c.width = W; c.height = HH; const g = c.getContext('2d');
    const X = (x) => (x + 40) * U, Z = (z) => (z + 10) * U;
    for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#3f9a3c' : '#358a34'; g.fillRect(0, Z(i * 5.25 - 5.25), W, 5.25 * U + 1); }
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)'; g.fillRect(X(-40 + i * 5), 0, 5 * U, HH); } // quer gemäht
    const wear = (x, z, rx, rz, n, a) => { for (let i = 0; i < n; i++) { const u = Math.random(), v = Math.random() * 6.283, r = Math.sqrt(u); g.fillStyle = `rgba(${110 + Math.random() * 30 | 0},${122 + Math.random() * 25 | 0},${58 + Math.random() * 20 | 0},${a * (1 - r) * Math.random()})`; g.beginPath(); g.ellipse(X(x + Math.cos(v) * r * rx), Z(z + Math.sin(v) * r * rz), (0.2 + Math.random() * 0.6) * U, (0.2 + Math.random() * 0.5) * U, Math.random() * 3, 0, 7); g.fill(); } };
    [0, FL].forEach((gz) => { const s = gz ? -1 : 1; wear(0, gz + s * 2.4, 5.5, 2.8, 420, 0.3); wear(0, gz + s * 11, 1.4, 1.2, 60, 0.32); wear(-3.6, gz + s * 0.8, 1.2, 0.8, 50, 0.3); wear(3.6, gz + s * 0.8, 1.2, 0.8, 50, 0.3); });
    wear(0, FL / 2, 2.2, 2.2, 100, 0.2);
    const img = g.getImageData(0, 0, W, HH), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 14; d[i] += n; d[i + 1] += n * 1.2; d[i + 2] += n * 0.6; } g.putImageData(img, 0, 0);
    const rect = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0)), arc = (x, z, r, a0, a1) => { g.beginPath(); g.arc(X(x), Z(z), r * U, a0, a1); g.stroke(); }, dot = (x, z, r = 0.15) => { g.beginPath(); g.arc(X(x), Z(z), r * U, 0, 7); g.fill(); };
    const lines = () => {
      rect(-34, 0, 34, FL); g.beginPath(); g.moveTo(X(-34), Z(FL / 2)); g.lineTo(X(34), Z(FL / 2)); g.stroke();
      arc(0, FL / 2, 9.15, 0, Math.PI * 2); dot(0, FL / 2, 0.2);
      rect(-20.16, 0, 20.16, 16.5); rect(-9.16, 0, 9.16, 5.5); dot(0, 11); arc(0, 11, 9.15, Math.PI * 0.205, Math.PI * 0.795);
      rect(-20.16, FL - 16.5, 20.16, FL); rect(-9.16, FL - 5.5, 9.16, FL); dot(0, FL - 11); arc(0, FL - 11, 9.15, Math.PI * 1.205, Math.PI * 1.795);
      [[-34, 0, 0], [34, 0, Math.PI / 2], [-34, FL, -Math.PI / 2], [34, FL, Math.PI]].forEach(([x, z, a]) => arc(x, z, 1, a, a + Math.PI / 2));
    };
    // Kreide: weicher, ausgefranster Rand, darüber die kräftige Linie
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.fillStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 0.26 * U; lines();
    g.strokeStyle = 'rgba(255,255,255,.93)'; g.fillStyle = '#fff'; g.lineWidth = 0.12 * U; lines();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  })();
  const blades = (() => { // feine Halme als Relief, viele Male wiederholt
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1400; i++) { const v = Math.random() * 255 | 0; g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 1; const x = Math.random() * 128, y = Math.random() * 128, a = rnd(-0.5, 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 3, y - Math.cos(a) * 3); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(80, 125); t.anisotropy = 4; return t; })();
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(80, 125), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95, bumpMap: blades, bumpScale: 1.6 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.z = 52.5; pitch.receiveShadow = true; scene.add(pitch);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#2b6e2c', roughness: 1 })); outer.rotation.x = -Math.PI / 2; outer.position.set(0, -0.02, 52.5); scene.add(outer);

  /* ---------- Tor ---------- */
  const goal = new THREE.Group(); scene.add(goal);
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 });
  const post = (h, x, y, z, rz = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 14), white); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; goal.add(m); };
  post(GH + 0.06, -GW / 2 - 0.06, GH / 2, 0); post(GH + 0.06, GW / 2 + 0.06, GH / 2, 0); post(GW + 0.24, 0, GH + 0.03, 0, Math.PI / 2);
  const netTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const netMat = (rx, ry) => { const t = netTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.85 }); };
  const netBack = new THREE.Mesh(new THREE.PlaneGeometry(GW, 2.4, 24, 8), netMat(46, 15)); netBack.position.set(0, 1.12, -1.9); netBack.rotation.x = -0.18; goal.add(netBack);
  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GW, 1.95), netMat(46, 12)); netTop.rotation.x = -Math.PI / 2 - 0.12; netTop.position.set(0, GH - 0.06, -0.95); goal.add(netTop);
  [-1, 1].forEach((s) => { const n = new THREE.Mesh(new THREE.PlaneGeometry(1.95, GH), netMat(12, 15)); n.rotation.y = Math.PI / 2; n.position.set(s * GW / 2, GH / 2, -0.95); goal.add(n); });
  const netBase = netBack.geometry.attributes.position.array.slice(); let netHit = null, netDirty = false;
  const goal2 = goal.clone(); goal2.position.z = FL; goal2.rotation.y = Math.PI; scene.add(goal2);

  /* ---------- Stadion ---------- */
  const concrete = new THREE.MeshStandardMaterial({ color: '#2a3550', roughness: 0.9 });
  const crowdGeo = new THREE.BoxGeometry(0.42, 0.62, 0.32); crowdGeo.translate(0, 0.31, 0);
  const crowdMat = new THREE.MeshLambertMaterial(), cu = { uTime: { value: 0 }, uCheer: { value: 0 } };
  crowdMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cu); sh.vertexShader = 'uniform float uTime; uniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fi = float(gl_InstanceID); transformed.y += 0.04 * sin(uTime * 2.0 + fi) + uCheer * abs(sin(uTime * 9.0 + fi * 1.7)) * 0.45;'); };
  let seats = [], seatRy = [];
  const beamGeo = new THREE.BoxGeometry(1, 1, 1), steel = new THREE.MeshStandardMaterial({ color: '#8b95ab', roughness: 0.45, metalness: 0.6 });
  // Fahnen (wehen im Wind) und hochgehaltene Schals, beim Tor wird alles geschwenkt
  const flagGeo = new THREE.PlaneGeometry(1.1, 0.7, 6, 1); flagGeo.translate(0.55, 0, 0);
  const flagMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), scarfMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  flagMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cu); sh.vertexShader = 'uniform float uTime; uniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fi = float(gl_InstanceID); float w = position.x / 1.1; transformed.z += sin(uTime * (3.0 + uCheer * 4.0) + fi + w * 4.0) * 0.18 * w; transformed.y += sin(uTime * 2.0 + fi * 2.3 + w * 3.0) * 0.06 * w;'); };
  scarfMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cu); sh.vertexShader = 'uniform float uTime; uniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fi = float(gl_InstanceID); transformed.y += uCheer * (0.35 + 0.12 * sin(uTime * 8.0 + fi)) - (1.0 - uCheer) * 0.45; transformed.x += uCheer * sin(uTime * 6.0 + fi) * 0.15;'); };
  const FN = 70, SCN = 260, flags = new THREE.InstancedMesh(flagGeo, flagMat, FN), scarves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.16), scarfMat, SCN), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 4), steel, FN);
  [flags, scarves, poles].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  let palette = ['#1f4fd8', '#f4f6fb', '#d72631', '#f2c230', '#2b2b33', '#ffffff', '#6b7a99', '#e8743b'], crowd = null;
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const paintCrowd = () => seats.forEach((v, i) => crowd.setColorAt(i, col.set(palette[(Math.random() * palette.length) | 0]).multiplyScalar(rnd(0.6, 1))));
  const paintFlags = () => { for (let i = 0; i < FN; i++) flags.setColorAt(i, col.set(palette[i % 3 === 2 ? 2 : i % 2])); for (let i = 0; i < SCN; i++) scarves.setColorAt(i, col.set(palette[i % 4 === 3 ? 2 : i % 2 ? 0 : 7])); flags.instanceColor.needsUpdate = true; scarves.instanceColor.needsUpdate = true; };
  const adC = document.createElement('canvas'); adC.width = 2048; adC.height = 64; const adG = adC.getContext('2d');
  adG.fillStyle = '#0a1640'; adG.fillRect(0, 0, 2048, 64); ['FLUTLICHT', 'TORJÄGER', 'NACHTSPIEL', 'KARRIERE', 'FLUTLICHT', 'SAISON', 'DERBY', 'POKAL'].forEach((w, i) => { adG.fillStyle = i % 2 ? '#c9f24a' : '#ffffff'; adG.font = 'italic 800 40px system-ui, sans-serif'; adG.fillText(w, i * 256 + 24, 47); });
  const adT = new THREE.CanvasTexture(adC); adT.wrapS = THREE.RepeatWrapping; adT.colorSpace = THREE.SRGBColorSpace;
  const board = (x, z, w, ry) => { const t = adT.clone(); t.needsUpdate = true; t.repeat.set(w / 16, 1); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.1), [concrete, concrete, concrete, concrete, new THREE.MeshBasicMaterial({ map: t }), concrete]); m.position.set(x, 0.45, z); m.rotation.y = ry; scene.add(m); return t; };
  const ads = [board(-21, -4, 26, 0), board(21, -4, 26, 0), board(-21, FL + 4, 26, Math.PI), board(21, FL + 4, 26, Math.PI), board(-37, FL / 2, 110, Math.PI / 2), board(37, FL / 2, 110, -Math.PI / 2)];
  const beamCone = (len, r0 = 3.2, r1 = 26) => new THREE.CylinderGeometry(r0, r1, len, 24, 1, true);
  const beamMat = new THREE.ShaderMaterial({ uniforms: { a: { value: 0.05 }, c: { value: new THREE.Color('#dfe9ff') } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float a; uniform vec3 c; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.5); float along = pow(vUv.y, 1.6); gl_FragColor = vec4(c, a * edge * along); }' });
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(220,235,255,.6)'); gr.addColorStop(1, 'rgba(160,200,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

  /* ---------- Stadien: wechseln je Level – Tribünen, Dächer und Flutlicht unterscheiden sich ---------- */
  // rows: [Hintertor, Gegengerade/Haupttribüne], tier: Oberrang, roof: Dachform, light: Flutlicht
  const STADS = {
    arena: { conc: '#2a3550', roof: 'truss', roofCol: '#33405e', rows: [12, 11], dens: 0.88, light: 'masts' },
    kessel: { conc: '#3b2a30', roof: 'glass', roofCol: '#cfdaea', rows: [11, 10], tier: 8, dens: 0.97, light: 'roof' },
    tradition: { conc: '#4b463f', roof: 'old', roofCol: '#25352a', rows: [8, 10], openEnds: true, dens: 0.8, light: 'lattice' },
    sportpark: { conc: '#3c4a3b', roof: 'main', roofCol: '#58626e', rows: [5, 6], dens: 0.6, light: 'side' },
    schuessel: { conc: '#2f333b', roof: 'ring', roofCol: '#eef1f6', rows: [15, 14], dens: 0.93, light: 'roof' },
  };
  let arena = null, stadId = '', beams = [], floods = [], MASTS = [];
  const lampMat = new THREE.MeshBasicMaterial({ color: '#f2f7ff' });
  function buildStadium(id) {
    const S = STADS[id] || STADS.arena; if (stadId === id && arena) return; stadId = STADS[id] ? id : 'arena';
    if (arena) { scene.remove(arena); arena.traverse((m) => { if (m.isSprite) { m.material.dispose(); return; } if (m.isInstancedMesh) m.dispose(); if (m.geometry && m.geometry !== beamGeo && m.geometry !== crowdGeo) m.geometry.dispose(); if (m.material && m.userData.own) m.material.dispose(); }); }
    arena = new THREE.Group(); scene.add(arena); seats = []; seatRy = []; beams = []; floods = []; const lights = [];
    const conc = new THREE.MeshStandardMaterial({ color: S.conc, roughness: 0.9 }), roofM = S.roof === 'glass' ? new THREE.MeshStandardMaterial({ color: S.roofCol, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
      : new THREE.MeshStandardMaterial({ color: S.roofCol, roughness: S.roof === 'ring' ? 0.5 : 0.65, side: THREE.DoubleSide });
    const add = (g, geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.userData.own = mat === conc || mat === roofM; g.add(m); return m; };
    const stand = (cx, cz, len, rotY, rows, roof, dens) => {
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; arena.add(g);
      const step = [];
      for (let r = 0; r < rows; r++) { add(g, new THREE.BoxGeometry(len, 0.55, 0.95), conc, 0, 0.9 + r * 0.55, -r * 0.95).receiveShadow = true; step.push([0.9 + r * 0.55, -r * 0.95]); }
      let top = 0.9 + rows * 0.55, back = -rows * 0.95;
      if (S.tier) { // Oberrang mit Balkonbrüstung
        const y0 = top + 1.9, z0 = back - 0.4;
        add(g, new THREE.BoxGeometry(len, 1.1, 0.4), conc, 0, y0 - 0.55, z0 + 1.1);
        add(g, new THREE.BoxGeometry(len, top + 1.3, 1.4), conc, 0, (top + 1.3) / 2, back + 0.1);
        for (let r = 0; r < S.tier; r++) { add(g, new THREE.BoxGeometry(len, 0.62, 0.95), conc, 0, y0 + r * 0.62, z0 - r * 0.95); step.push([y0 + r * 0.62, z0 - r * 0.95]); }
        top = y0 + S.tier * 0.62; back = z0 - S.tier * 0.95;
      }
      const D = -back + 2.2, zc = back / 2 + 0.2;
      if (roof === 'truss' || roof === 'main') {
        const ry = top + 2.6; add(g, new THREE.BoxGeometry(len + 2, 0.3, D), roofM, 0, ry, zc);
        add(g, new THREE.BoxGeometry(len, 0.12, 0.12), lampMat, 0, ry - 0.2, zc + D / 2 - 0.1);
        const n = Math.floor(len / 8), tr = new THREE.InstancedMesh(beamGeo, steel, n * 3 + 4), q = new THREE.Object3D(); let k = 0, y0 = ry + 0.15;
        const put = (x, y, z, sx, sy, sz, rz = 0) => { q.position.set(x, y, z); q.rotation.set(0, 0, rz); q.scale.set(sx, sy, sz); q.updateMatrix(); tr.setMatrixAt(k++, q.matrix); };
        for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); put(x, y0 + 0.9, zc, 0.22, 0.22, D); put(x, y0 + 0.45, zc + D * 0.25, 0.12, 1.05, 0.12); put(x + len / n / 2, y0 + 0.45, zc - D * 0.25, 0.12, 1.4, 0.12, 0.9); }
        put(0, y0 + 0.9, zc + D / 2 - 0.2, len, 0.24, 0.24); put(0, y0 + 0.9, zc - D / 2 + 0.2, len, 0.24, 0.24); put(0, y0 + 0.08, zc + D / 2 - 0.2, len, 0.14, 0.14); put(0, y0 + 0.08, zc - D / 2 + 0.2, len, 0.14, 0.14);
        tr.count = k; g.add(tr);
        if (roof === 'main') for (let x = -len / 2 + 4; x <= len / 2 - 4; x += 12) add(g, new THREE.CylinderGeometry(0.12, 0.12, ry), steel, x, ry / 2, 0.7);
        top = ry;
      } else if (roof === 'glass' || roof === 'ring') { // freitragendes Dach: steigt zum Spielfeld hin an, Rippen aus Stahl
        const ry = top + 3.2, tilt = roof === 'ring' ? -0.12 : -0.2, dd = D + (roof === 'ring' ? 5 : 3);
        add(g, new THREE.BoxGeometry(len + 2, roof === 'ring' ? 0.5 : 0.08, dd), roofM, 0, ry, back + dd / 2 - 1.5, tilt);
        const n = Math.floor(len / 6), rib = new THREE.InstancedMesh(beamGeo, steel, n + 1), q = new THREE.Object3D();
        for (let i = 0; i <= n; i++) { q.position.set(-len / 2 + i * (len / n), ry + 0.35, back + dd / 2 - 1.5); q.rotation.set(tilt, 0, 0); q.scale.set(0.18, 0.5, dd); q.updateMatrix(); rib.setMatrixAt(i, q.matrix); } g.add(rib);
        const fz = back + dd - 1.5, fy = ry - Math.sin(tilt) * dd / 2;
        add(g, new THREE.BoxGeometry(len + 2, 0.7, 0.35), roof === 'ring' ? roofM : steel, 0, fy, fz);
        add(g, new THREE.BoxGeometry(len - 2, 0.1, 0.1), lampMat, 0, fy - 0.42, fz + 0.1);
        add(g, new THREE.BoxGeometry(len + 2, ry + 1, 0.6), conc, 0, (ry + 1) / 2, back - 0.6);
        if (S.light === 'roof') { const per = Math.max(3, Math.round(len / 22)); for (let i = 0; i < per; i++) { const x = -len / 2 + (i + 0.5) * len / per; g.updateMatrixWorld(true); lights.push({ p: V(x, fy - 0.6, fz).applyMatrix4(g.matrixWorld), t: V(x * 0.7, 0, fz + 34).applyMatrix4(g.matrixWorld), w: 5, h: 1.4, glow: 7.5, cone: [1.6, 13] }); } }
        top = fy;
      } else if (roof === 'old') { // altes Satteldach mit Stützen vor den Rängen
        const ry = top + 2.4; add(g, new THREE.BoxGeometry(len + 1, 0.22, D), roofM, 0, ry, zc, 0.1);
        add(g, new THREE.BoxGeometry(len + 1, 1.4, 0.3), roofM, 0, ry + 0.4, zc + D / 2, 0);
        for (let x = -len / 2 + 5; x <= len / 2 - 5; x += 10) add(g, new THREE.CylinderGeometry(0.14, 0.14, ry), steel, x, ry / 2, 0.55);
        add(g, new THREE.BoxGeometry(len + 1, ry + 0.5, 0.4), conc, 0, (ry + 0.5) / 2, back - 0.5);
        top = ry;
      } else { // offene Stehtribüne mit Wellenbrechern
        for (let r = 2; r < rows; r += 3) add(g, new THREE.BoxGeometry(len - 4, 0.06, 0.06), steel, 0, 2.0 + r * 0.55, -r * 0.95 + 0.3);
      }
      g.updateMatrixWorld(true);
      for (const [y, z] of step) for (let x = -len / 2 + 0.4; x < len / 2 - 0.3; x += 0.55) if (Math.random() < dens) { seats.push(V(x + rnd(-0.08, 0.08), y + 0.27, z + 0.1).applyMatrix4(g.matrixWorld)); seatRy.push(rotY + rnd(-0.2, 0.2)); }
    };
    const [rE, rS] = S.rows, endRoof = S.openEnds ? 'none' : S.roof === 'main' ? 'none' : S.roof;
    stand(0, -9, 84, 0, rE, endRoof, S.openEnds ? 0.95 : S.dens); stand(0, FL + 9, 84, Math.PI, rE, endRoof, S.openEnds ? 0.95 : S.dens);
    stand(-43, FL / 2, S.roof === 'main' ? 70 : 122, Math.PI / 2, rS, S.roof === 'main' ? 'main' : S.roof, S.dens); stand(43, FL / 2, S.roof === 'main' ? 96 : 122, -Math.PI / 2, S.roof === 'main' ? 4 : rS, S.roof === 'main' ? 'none' : S.roof, S.dens);
    // Zuschauer
    crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, seats.length); crowd.frustumCulled = false; arena.add(crowd);
    seats.forEach((v, i) => { m4.makeRotationY(seatRy[i]); m4.setPosition(v); crowd.setMatrixAt(i, m4); }); paintCrowd();
    { const q = new THREE.Object3D(); for (let i = 0; i < FN; i++) { const j = (Math.random() * seats.length) | 0, v = seats[j];
        q.position.set(v.x, v.y + 1.45, v.z); q.rotation.set(0, seatRy[j] + Math.PI / 2 + rnd(-0.4, 0.4), 0); q.updateMatrix(); flags.setMatrixAt(i, q.matrix); q.position.y = v.y + 0.85; q.updateMatrix(); poles.setMatrixAt(i, q.matrix); }
      for (let i = 0; i < SCN; i++) { const j = (Math.random() * seats.length) | 0, v = seats[j]; q.position.set(v.x, v.y + 0.95, v.z); q.rotation.set(0, seatRy[j], 0); q.updateMatrix(); scarves.setMatrixAt(i, q.matrix); }
      [flags, scarves, poles].forEach((m) => (m.instanceMatrix.needsUpdate = true)); paintFlags(); }
    // Flutlicht
    const mast = (x, z, h, lattice) => {
      if (lattice) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.9, h, 4, 14, true), new THREE.MeshBasicMaterial({ color: '#7d879c', wireframe: true })); m.userData.own = true; m.position.set(x, h / 2, z); arena.add(m); }
      else add(arena, new THREE.CylinderGeometry(0.35, 0.6, h, 8), conc, x, h / 2, z);
    };
    if (S.light === 'masts' || S.light === 'lattice') {
      const L = S.light === 'lattice', h = L ? 38 : 34, zx = L ? 47 : 44, zo = L ? 14 : 12;
      [[-zx, -zo], [zx, -zo], [-zx, FL + zo], [zx, FL + zo]].forEach(([x, z]) => { mast(x, z, h, L); lights.push({ p: V(x * 0.98, h, z), t: V(x * 0.25, 0, FL / 2 + (z < 0 ? -18 : 18)), w: L ? 7 : 6, h: L ? 5 : 3.4, glow: L ? 30 : 26, cone: [3.2, 26] }); });
    } else if (S.light === 'side') {
      [-47, 47].forEach((x) => [FL * 0.16, FL * 0.5, FL * 0.84].forEach((z) => { mast(x, z, 22, false); lights.push({ p: V(x * 0.98, 22, z), t: V(x * 0.35, 0, z), w: 4, h: 2.4, glow: 17, cone: [2.2, 15] }); }));
    }
    for (const L of lights) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(L.w, L.h, 0.5), lampMat); p.position.copy(L.p); p.lookAt(L.t); arena.add(p);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#dfeaff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.userData.own = true; sp.scale.set(L.glow, L.glow, 1); sp.position.copy(L.p); arena.add(sp); floods.push(sp, p);
      const len = L.p.distanceTo(L.t), beam = new THREE.Mesh(beamCone(len, L.cone[0], L.cone[1]), beamMat); beam.position.copy(L.p).lerp(L.t, 0.5); beam.lookAt(L.t); beam.rotateX(-Math.PI / 2); beam.renderOrder = 2; arena.add(beam); beams.push(beam);
    }
    const pick = lights.length <= 4 ? lights : [0, 1, 2, 3].map((i) => lights[Math.floor((i + 0.5) * lights.length / 4)]);
    MASTS = pick.map((L) => [L.p.x, L.p.y, L.p.z]);
  }
  buildStadium('arena');

  /* ---------- Wetter und Tageszeit: Nacht unter Flutlicht, Tag, Abendsonne, Regen, Schnee ---------- */
  const ENV = {
    nacht: { sky: [[0, '#050a1a'], [0.5, '#10224a'], [0.8, '#21407a'], [1, '#30558f']], fog: ['#1a2d58', 90, 230], hemi: ['#bcd2ff', '#1d3a1d', 0.9], sun: ['#fff6e8', 2.2, 18, 40, 10], fill: 0.6, flood: 1, exp: 1.05 },
    tag: { sky: [[0, '#2f74d0'], [0.55, '#78afe9'], [0.85, '#bcd8f4'], [1, '#e2edf8']], fog: ['#b4cfea', 110, 280], hemi: ['#e2eeff', '#3d5c2c', 1.25], sun: ['#fff3de', 3.1, 22, 46, -14], fill: 0.45, flood: 0, exp: 1.0 },
    abend: { sky: [[0, '#1b2251'], [0.42, '#57407c'], [0.74, '#de6f58'], [1, '#ffb76c']], fog: ['#7d5272', 90, 240], hemi: ['#ffd4b4', '#34402a', 1.05], sun: ['#ffb476', 2.7, 40, 24, -26], fill: 0.4, flood: 0.55, exp: 1.06 },
    regen: { sky: [[0, '#080b11'], [0.5, '#1b222c'], [0.85, '#2f3843'], [1, '#3a434e']], fog: ['#262e38', 38, 150], hemi: ['#b0bccc', '#18241a', 0.72], sun: ['#dfe8f5', 1.6, 18, 40, 10], fill: 0.5, flood: 1, exp: 1.0, rain: true, wet: true },
    schnee: { sky: [[0, '#0c1323'], [0.5, '#222e47'], [0.85, '#44516b'], [1, '#5b6881']], fog: ['#46526b', 42, 160], hemi: ['#e2eaff', '#4c5862', 1.0], sun: ['#eef4ff', 1.8, 18, 40, 10], fill: 0.6, flood: 1, exp: 1.08, snow: true, cold: true },
  };
  let env = ENV.nacht;
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const RN = 900, rainRel = new Float32Array(RN * 3), rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 6), 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#b4c3d8', transparent: true, opacity: 0.42, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const SN = 1100, snowRel = new Float32Array(SN * 3), snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3), 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.24, map: dotTex, color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);
  for (let i = 0; i < RN; i++) { rainRel[i * 3] = rnd(-26, 26); rainRel[i * 3 + 1] = rnd(0, 22); rainRel[i * 3 + 2] = rnd(-26, 26); }
  for (let i = 0; i < SN; i++) { snowRel[i * 3] = rnd(-24, 24); snowRel[i * 3 + 1] = rnd(0, 18); snowRel[i * 3 + 2] = rnd(-24, 24); }
  const puddleMat = new THREE.MeshStandardMaterial({ color: '#7d90a8', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.42, depthWrite: false });
  const puddles = new THREE.Group(); puddles.visible = false; scene.add(puddles);
  const reflMat = new THREE.MeshBasicMaterial({ map: glowTex, color: '#cfdcff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const refl = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), reflMat); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.visible = false; scene.add(m); return m; });
  let reflOn = false;
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), puddleMat); m.rotation.x = -Math.PI / 2; m.rotation.z = rnd(0, 3); m.scale.set(rnd(0.6, 2.2), rnd(0.4, 1.2), 1); m.position.set(rnd(-26, 26), 0.013, rnd(3, 55)); m.renderOrder = 1; puddles.add(m); }
  const breath = Array.from({ length: 36 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return { s, v: V(), life: 0 }; });
  let envName = 'nacht';
  function setEnv(name) {
    env = ENV[name] || ENV.nacht; envName = ENV[name] ? name : 'nacht'; const E = env;
    paintSky(E.sky); scene.fog.color.set(E.fog[0]); scene.fog.near = E.fog[1]; scene.fog.far = E.fog[2];
    hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]); hemi.intensity = E.hemi[2]; sun.color.set(E.sun[0]); sun.intensity = E.sun[1]; fillL.intensity = E.fill;
    floods.forEach((m) => { m.visible = E.flood > 0; if (m.isSprite) m.material.opacity = E.flood; });
    beamMat.uniforms.a.value = E.flood ? (E.rain || E.snow ? 0.11 : name === 'abend' ? 0.05 : 0.035) : 0; beams.forEach((b) => (b.visible = E.flood > 0));
    reflOn = !!E.wet && E.flood > 0; refl.forEach((m, i) => (m.visible = reflOn && i < MASTS.length));
    renderer.toneMappingExposure = E.exp; rain.visible = !!E.rain; snow.visible = !!E.snow; puddles.visible = !!E.wet;
    pitch.material.roughness = E.wet ? 0.55 : 0.95; pitch.material.color.set(E.wet ? '#c9d3cb' : E.snow ? '#eef2f4' : '#ffffff');
    breath.forEach((b) => { b.life = 0; b.s.visible = false; }); sfx.weather && sfx.weather(E.rain ? 'rain' : '');
    H('onEnv', name);
  }
  function envFrame(dt) {
    const c = st.camT;
    if (reflOn) MASTS.forEach(([x, y, z], i) => { // Spiegelpunkt: Linie Kamera -> gespiegelter Mast trifft den Rasen
      const cp = cam.position, t = cp.y / (cp.y + y), px = cp.x + (x - cp.x) * t, pz = cp.z + (z - cp.z) * t, m = refl[i];
      m.position.set(px, 0.025, pz); const dx = cp.x - px, dz = cp.z - pz; m.rotation.z = Math.atan2(dx, dz); m.scale.set(2.2, 14, 1);
      m.visible = Math.abs(px) < 40 && pz > -8 && pz < FL + 8; });
    if (rain.visible) { const a = rainGeo.attributes.position.array;
      for (let i = 0; i < RN; i++) { const j = i * 3; rainRel[j + 1] -= 26 * dt; if (rainRel[j + 1] < 0) { rainRel[j + 1] += 22; rainRel[j] = rnd(-26, 26); rainRel[j + 2] = rnd(-26, 26); }
        const x = c.x + rainRel[j], y = rainRel[j + 1], z = c.z + rainRel[j + 2]; a[i * 6] = x; a[i * 6 + 1] = y; a[i * 6 + 2] = z; a[i * 6 + 3] = x - 0.06; a[i * 6 + 4] = y - 0.62; a[i * 6 + 5] = z + 0.03; }
      rainGeo.attributes.position.needsUpdate = true; }
    if (snow.visible) { const a = snowGeo.attributes.position.array;
      for (let i = 0; i < SN; i++) { const j = i * 3; snowRel[j + 1] -= (0.9 + (i % 5) * 0.12) * dt; snowRel[j] += Math.sin(st.t * 0.9 + i) * 0.35 * dt; if (snowRel[j + 1] < 0) { snowRel[j + 1] += 18; snowRel[j] = rnd(-24, 24); snowRel[j + 2] = rnd(-24, 24); }
        a[j] = c.x + snowRel[j]; a[j + 1] = snowRel[j + 1]; a[j + 2] = c.z + snowRel[j + 2]; }
      snowGeo.attributes.position.needsUpdate = true; }
    if (env.cold && st.mode === 'play') { // Atemwolken in der Kälte
      for (const e of st.ents) { if (!e.P.root.visible) continue; e.breathT = (e.breathT ?? rnd(0, 1.4)) - dt; if (e.breathT > 0) continue; e.breathT = rnd(1.1, 1.7);
        const b = breath.find((q) => q.life <= 0); if (!b) break; e.P.headObj.getWorldPosition(b.s.position); const f = V(Math.sin(e.face), 0, Math.cos(e.face)); b.s.position.addScaledVector(f, 0.16).y -= 0.04;
        b.v.copy(f).multiplyScalar(0.45).add(e.vel.clone().multiplyScalar(0.8)); b.v.y = 0.12; b.life = 1; b.s.visible = true; }
      for (const b of breath) { if (b.life <= 0) continue; b.life -= dt * 1.1; b.s.position.addScaledVector(b.v, dt); b.v.multiplyScalar(Math.pow(0.4, dt)); const k = 1 - b.life; b.s.scale.setScalar(0.12 + k * 0.5); b.s.material.opacity = 0.48 * Math.sin(Math.min(1, b.life * 1.4) * Math.PI * 0.5) * (b.life > 0 ? 1 : 0); if (b.life <= 0) b.s.visible = false; }
    }
  }

  /* ---------- Ball ---------- */
  const ballTex = (c0, c1) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = c0; g.fillRect(0, 0, 512, 256); g.fillStyle = c1;
    const t = (1 + Math.sqrt(5)) / 2, vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    vs.forEach(([x, y, z]) => { const l = Math.hypot(x, y, z), lat = Math.asin(y / l), lon = Math.atan2(z, x); const cx = (lon / (2 * Math.PI) + 0.5) * 512, cy = (0.5 - lat / Math.PI) * 256, rx = 22 / Math.max(0.25, Math.cos(lat)); for (const off of [-512, 0, 512]) { g.beginPath(); g.ellipse(cx + off, cy, Math.min(rx, 260), 22, 0, 0, 7); g.fill(); } });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  };
  const ballMat = new THREE.MeshStandardMaterial({ roughness: 0.45 });
  const ballM = new THREE.Mesh(new THREE.SphereGeometry(BR, 32, 20), ballMat); ballM.castShadow = true; scene.add(ballM);
  const blurM = new THREE.Mesh(new THREE.SphereGeometry(BR, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false })); blurM.visible = false; scene.add(blurM);
  const PN = 120, fxGeo = new THREE.BoxGeometry(0.035, 0.012, 0.05), fxMesh = new THREE.InstancedMesh(fxGeo, new THREE.MeshLambertMaterial(), PN); fxMesh.frustumCulled = false; scene.add(fxMesh);
  const fxP = Array.from({ length: PN }, () => ({ p: V(), v: V(), life: 0, s: 1, r: 0 })); let fxI = 0; const fxQ = new THREE.Object3D();
  const FXC = { grass: ['#3c8c34', '#57a646', '#2f7a2c'], dust: ['#a08d63', '#8d7a55'], water: ['#d8e8ff', '#b9d1f0', '#ffffff'], snow: ['#ffffff', '#e8f0ff'] };
  function spawnFx(kind, at, dir, n, sp = 3) { // Gras- und Erdfetzen beim Schuss, Spritzwasser im Regen
    if (kind === 'grass' && env.wet) kind = 'water'; if (kind === 'grass' && env.snow && Math.random() < 0.5) kind = 'snow';
    for (let i = 0; i < n; i++) { const idx = fxI, q = fxP[idx], c = FXC[kind]; fxI = (fxI + 1) % PN;
      q.p.copy(at).add(V(rnd(-0.08, 0.08), 0.02, rnd(-0.08, 0.08))); q.v.set(dir.x * sp * rnd(0.3, 1) + rnd(-1.2, 1.2), rnd(1.2, 3.4) * (kind === 'water' ? 0.8 : 1), dir.z * sp * rnd(0.3, 1) + rnd(-1.2, 1.2));
      q.life = rnd(0.5, 0.9); q.s = kind === 'water' ? rnd(0.5, 1.2) : rnd(0.6, 1.4); q.r = rnd(0, 6); fxMesh.setColorAt(idx, col.set(c[(Math.random() * c.length) | 0])); }
    fxMesh.instanceColor.needsUpdate = true;
  }
  function fxFrame(dt) {
    for (let i = 0; i < PN; i++) { const q = fxP[i];
      if (q.life > 0) { q.life -= dt; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < 0.01) { q.p.y = 0.01; q.v.multiplyScalar(0.3); } q.r += dt * 9; }
      fxQ.position.copy(q.p); fxQ.rotation.set(q.r, q.r * 0.7, 0); fxQ.scale.setScalar(q.life > 0 ? q.s * Math.min(1, q.life * 3) : 0); fxQ.updateMatrix(); fxMesh.setMatrixAt(i, fxQ.matrix); }
    fxMesh.instanceMatrix.needsUpdate = true;
  }
  fxMesh.setColorAt(0, col.set('#ffffff'));
  const ballPrev = V(), TRAIL = 7, trailH = [], trailM = Array.from({ length: TRAIL }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(BR * 0.9, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, depthWrite: false })); m.visible = false; scene.add(m); return m; });
  let ballId = null;
  const setBall = (id) => { if (id === ballId) return; ballId = id; const b = find('ball', id); ballMat.map && ballMat.map.dispose(); ballMat.map = ballTex(b.c[0], b.c[1]); ballMat.needsUpdate = true; };
  const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
  const ring = (c, r0, r1) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; };
  const ZONE = 2.1, zoneRing = ring('#ffffff', ZONE - 0.06, ZONE), aimRing = ring('#c9f24a', 0.42, 0.55), ownRing = ring('#ffffff', 0.5, 0.58), spotRing = ring('#ffd23f', 0.5, 0.62);

  /* ---------- Konfetti ---------- */
  const CN = 260, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN);
  const cp = Array.from({ length: CN }, () => ({ p: V(), v: V(), r: new THREE.Euler(), s: Math.random() * 10 }));
  for (let i = 0; i < CN; i++) conf.setColorAt(i, col.set(['#c9f24a', '#ffffff', '#ffd23f', '#2f6bff', '#ff4fa3'][i % 5]));
  conf.visible = false; conf.frustumCulled = false; scene.add(conf); let confT = 0;
  const burst = (x, y, z) => { cp.forEach((c) => { c.p.set(x + rnd(-1, 1), y, z + rnd(-1, 1)); c.v.set(rnd(-5, 5), rnd(6, 12), rnd(-2, 6)); }); conf.visible = true; confT = 3.5; };

  /* ---------- Zustand ---------- */
  const ball = { pos: V(0, BR, 10), vel: V(), spin: V(), spinT: 0, rotAx: V(1, 0, 0), rotW: 0, recv: 0, nudge: null, owner: null, last: null, lastT: 0, shot: false, header: false, volley: false, lk: false, curved: false, path: null, rate: null };
  const prefs = { invCam: false, lineW: 1 };
  const st = { mode: 'menu', phase: 'menu', ents: [], keeper: null, me: null, t: 0, clock: 0, slow: 1, head: null, oppHold: 0, press: 0, setPiece: false, camP: V(0, 4, 30), camT: V(0, 1, 10), perk: '', diff: 0, endT: 0, goalBy: null, assist: null, pend: null, receiver: null, poss: -2, headOn: false, kpts: null, acts: [], yaw: 0, camUp: 0, paused: false, look: null };
  const A = { pre: 0, pow: 0, spd: 0, sta: 0, head: 0, pas: 0 }; // Spielerwerte 0..1
  const refs = [];
  const clear = () => { refs.forEach((r) => scene.remove(r.P.root)); refs.length = 0; st.ents.forEach((e) => scene.remove(e.P.root)); st.ents = []; st.keeper = null; st.me = null; };
  function ent(P, x, z, team, o = {}) {
    P.root.position.set(x, 0, z); P.root.traverse((m) => m.isMesh && !m.userData.ns && (m.castShadow = true)); scene.add(P.root);
    const e = { P, pos: P.root.position, vel: V(), face: Math.atan2(-x, -z), team, max: 6.5, home: V(x, 0, z), ...o };
    P.root.rotation.y = e.face; st.ents.push(e); return e;
  }
  const mates = () => st.ents.filter((e) => e.team === 0 && !e.ownGk);
  const opps = () => st.ents.filter((e) => e.team === 1 && !e.gk);
  const closest = (p, list) => { let b = null, bd = 1e9; for (const e of list) { const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (d < bd) { bd = d; b = e; } } return b; };

  function load(sit, opt) {
    clear(); st.tackle = false; st.inNet = false; st.acts = []; ball.nudge = null; st.yaw = 0; st.camUp = 0; st.look = null; st.paused = false; st.sit = sit; st.phase = 'play'; st.clock = 0; st.slow = 1; st.cine = null; st.head = null; st.oppHold = 0; st.press = 0; st.endT = 0; st.pend = null; st.receiver = null; st.poss = -2; netHit = null;
    st.perk = opt.perk || ''; Object.assign(A, { pre: 0, pow: 0, spd: 0, sta: 0, head: 0, pas: 0 }, opt.attr || {}); st.diff = sit.diff || 0; st.setPiece = !!sit.wall; st.goalBy = null; st.assist = null;
    setBall(opt.look.ball); cu.uCheer.value = 0; buildStadium(opt.stadium || 'arena'); setEnv(opt.weather || 'nacht'); st.celeb = opt.celeb || 'faust';
    st.cel = null; st.endKind = null; st.replay = null; st.replayFin = false; st.afterGoal = null; st.parryT = -9; REC.fr = []; REC.t = 0; REC.last = -1; dribMesh.visible = false; runMeshes.forEach((m) => (m.visible = false));
    const b = sit.ball, toGoal = flat(V(-b.x, 0, -b.z)).normalize();
    const mePos = sit.me || { x: b.x - toGoal.x * 0.62 - toGoal.z * 0.2, z: b.z - toGoal.z * 0.62 + toGoal.x * 0.2 };
    st.me = ent(makePlayer({ look: opt.look, kit: opt.kit }), mePos.x, mePos.z, 0, { me: true, max: 6.9 + 1.4 * A.spd, lane: mePos.x });
    st.me.P.setNumber(opt.number ?? 10, opt.name); st.me.P.setCaptain(opt.captain);
    const nums = [9, 11, 7, 8, 6, 14, 17].filter((n) => n !== opt.number);
    const mateEnts = sit.mates.map((m, i) => { const e = ent(makePlayer({ look: randomLook(), kit: opt.kit }), m.x, m.z, 0, { max: 6.8, lane: m.x }); e.P.setNumber(nums[i]); return e; });
    sit.defs.forEach((d, i) => { const e = ent(makePlayer({ look: randomLook(), kit: opt.oppKit }), d.x, d.z, 1, { max: 5.4 + st.diff * 1.6 }); e.P.setNumber([4, 5, 3, 2, 6, 8][i % 6]); });
    if (sit.wall) { const { x, z, n, a } = sit.wall; for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 0.6; const e = ent(makePlayer({ look: randomLook(), kit: opt.oppKit }), x + Math.cos(a) * off, z - Math.sin(a) * off, 1, { wall: true, max: 5 }); e.P.ready = 1; e.P.setNumber(2 + i); } }
    st.keeper = ent(makePlayer({ keeper: true, look: randomLook(), kit: GK_KIT }), clamp(b.x * 0.12, -1.2, 1.2), 0.7, 1, { gk: true, skill: sit.keeper, max: 5.6 });
    st.keeper.face = 0; st.keeper.P.setNumber(1);
    fillTeams(b, opt);
    setupStars(sit.star, mateEnts);
    // Schiedsrichter und zwei Linienrichter (nicht Teil des Spiels)
    [['ref', b.x + 10, b.z + 6], ['line', 34.8, b.z], ['line', -34.8, b.z]].forEach(([k, x, z]) => {
      const P = makePlayer({ look: randomLook(), kit: ['#151515', '#151515', '#151515', '#ffd23f'] }); P.root.position.set(x, 0, z); P.root.traverse((m) => m.isMesh && !m.userData.ns && (m.castShadow = true)); scene.add(P.root);
      refs.push({ k, P, pos: P.root.position, vel: V(), face: 0, side: Math.sign(x) });
    });
    const holder = sit.me ? st.ents.find((e) => !e.me && e.team === 0) : st.me;
    if (holder && !sit.wall) { holder.pos.set(b.x - toGoal.x * 0.62, 0, b.z - toGoal.z * 0.62); holder.home.copy(holder.pos); }
    holder.face = Math.atan2(-holder.pos.x * 0.6, -holder.pos.z); holder.P.root.rotation.y = holder.face;
    palette = [opt.kit[0], opt.kit[0], opt.kit[3], opt.kit[0], opt.oppKit[0], '#2b2b33', '#f4f6fb', opt.kit[1]]; paintCrowd(); crowd.instanceColor.needsUpdate = true; paintFlags();
    ball.vel.set(0, 0, 0); ball.spinT = 0; ball.shot = false; ball.header = false; ball.curved = false; ball.last = holder; ball.lastT = -1; ball.path = null; ball.rate = null; st.snap = null; pathMesh.visible = false;
    take(holder);
    placeBall(holder); ball.recv = 0; // Ball liegt von Anfang an am Fuß des Spielers am Ball
    if (sit.wall) { const f = V(Math.sin(holder.face), 0, Math.cos(holder.face)); holder.pos.addScaledVector(f, -1.6); holder.home.copy(holder.pos); }
    snapCam(); st.intro = opt.intro ? { t: 0, d: 2.3 } : null;
  }
  /* ---------- Sterne: Sternspieler, Stern im Tor, Stern auf dem Feld ---------- */
  // 3D-Sterne: goldener, abgeschrägter Körper mit weichem Leuchten dahinter
  const starGeo = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.21 : 0.5; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.045, bevelSegments: 2 }); g.center(); g.computeVertexNormals(); return g; })();
  const starGlowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,80,.9)'); gr.addColorStop(0.4, 'rgba(255,190,40,.35)'); gr.addColorStop(1, 'rgba(255,190,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const starSpr = (sz) => {
    const m = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#d99a00', emissiveIntensity: 1.05, metalness: 0.45, roughness: 0.3, transparent: true }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: starGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); glow.scale.setScalar(2.1); glow.renderOrder = 4; m.add(glow); m.userData.glow = glow;
    m.castShadow = true; m.scale.setScalar(sz); m.renderOrder = 5; m.visible = false; scene.add(m); return m;
  };
  const sOver = starSpr(0.7), sGoal = starSpr(0.95), sField = starSpr(1.05), sFieldRing = ring('#ffd23f', 1.3, 1.5);
  const starFx = [];
  function setupStars(cfg, mateEnts) {
    st.star = cfg || null; st.starGot = { mate: false, bonus: false }; st.starEnt = null; [sOver, sGoal, sField, sFieldRing].forEach((m) => { m.visible = false; m.material.opacity = 1; });
    if (!cfg) return;
    st.starEnt = cfg.mate === -1 ? st.me : mateEnts[cfg.mate] || mateEnts[0]; sOver.visible = !!st.starEnt;
    if (cfg.bonus === 'goal') { sGoal.position.set(cfg.gx, cfg.gy, 0.08); sGoal.visible = true; }
    else { sField.position.set(cfg.fx, 0.7, cfg.fz); sFieldRing.position.set(cfg.fx, 0.03, cfg.fz); sField.visible = sFieldRing.visible = true; }
  }
  function gotStar(k) {
    if (!st.star || st.starGot[k] || st.phase !== 'play') return; st.starGot[k] = true;
    starFx.push({ m: k === 'mate' ? sOver : st.star.bonus === 'goal' ? sGoal : sField, t: 0 }); if (k === 'bonus' && st.star.bonus === 'field') sFieldRing.visible = false;
    sfx.coin(); vib(25); H('onStar', k);
  }
  function starsFrame(dt) {
    if (st.starEnt && sOver.visible && !st.starGot.mate) sOver.position.set(st.starEnt.pos.x, 2.45 + Math.sin(st.t * 4) * 0.08, st.starEnt.pos.z);
    sOver.rotation.y = st.t * 2.4; sField.rotation.y = st.t * 1.8; sGoal.rotation.set(Math.sin(st.t * 1.6) * 0.12, Math.sin(st.t * 2) * 0.6, Math.sin(st.t * 1.3) * 0.08); // drehen, im Tor nur pendeln
    sField.position.y = 0.7 + Math.sin(st.t * 3) * 0.12;
    [sOver, sGoal, sField].forEach((m) => { m.userData.glow.material.opacity = 0.6 * m.material.opacity; });
    for (let i = starFx.length - 1; i >= 0; i--) { const f = starFx[i]; f.t += dt; f.m.scale.setScalar(0.8 + f.t * 3); f.m.material.opacity = Math.max(0, 1 - f.t * 2.2); if (f.t > 0.5) { f.m.visible = false; f.m.material.opacity = 1; f.m.scale.setScalar(f.m === sOver ? 0.7 : f.m === sGoal ? 0.95 : 1.05); starFx.splice(i, 1); } }
  }
  // Auf 11 gegen 11 auffüllen: Grundordnung 4-4-2, Lücken nach den Szenenspielern
  function fillTeams(b, opt) {
    const bz = b.z, fill = (slots, team, kit, nums, extra) => {
      const have = st.ents.filter((e) => e.team === team && !e.gk && !e.ownGk);
      for (const h of have) { let bi = -1, bd = 1e9; slots.forEach((q, i) => { const d = Math.hypot(q.x - h.pos.x, q.z - h.pos.z); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) slots.splice(bi, 1); }
      slots.slice(0, Math.max(0, 10 - have.length)).forEach((q, i) => { const e = ent(makePlayer({ look: randomLook(), kit }), q.x, q.z, team, { shape: true, max: team ? 5.4 + st.diff * 1.4 : 6.6, ...extra }); e.P.setNumber(nums[i % nums.length]); });
    };
    const mineZ = (o) => clamp(bz + o, 3, FL - 4), theirZ = (o) => clamp(o, 3, FL - 4);
    fill([[-22, mineZ(30)], [-8, mineZ(33)], [8, mineZ(33)], [22, mineZ(30)], [-20, mineZ(14)], [-6, mineZ(12)], [6, mineZ(12)], [20, mineZ(14)], [-6, mineZ(-2)], [6, mineZ(-2)]].map(([x, z]) => ({ x, z })), 0, opt.kit, [2, 3, 4, 5, 6, 8, 16, 18, 19, 20].filter((n) => n !== opt.number));
    const dz = clamp(bz * 0.45, 7, 30);
    fill([[-18, theirZ(dz)], [-9, theirZ(dz - 1)], [9, theirZ(dz - 1)], [18, theirZ(dz)], [-18, theirZ(bz + 4)], [-6, theirZ(bz + 2)], [6, theirZ(bz + 2)], [18, theirZ(bz + 4)], [-7, theirZ(bz + 20)], [7, theirZ(bz + 22)]].map(([x, z]) => ({ x, z })), 1, opt.oppKit, [7, 8, 10, 11, 9, 14, 15, 17, 19, 21]);
    const gk = ent(makePlayer({ keeper: true, look: randomLook(), kit: ['#ffd23f', '#151515', '#ffd23f', '#151515'] }), 0, FL - 1, 0, { ownGk: true, shape: true, max: 5 });
    gk.face = Math.PI; gk.P.setNumber(1); st.b0 = V(b.x, 0, b.z);
  }
  const tmpB = V(), qR = new THREE.Quaternion(), axR = V();
  // beim Dribbeln liegt der Ball je nach Tempo weiter vorn und wird mit jedem Kontakt vorgelegt
  const placeBall = (e, sp = 0) => { const f = V(Math.sin(e.face), 0, Math.cos(e.face)), r = V(f.z, 0, -f.x), ph = e.P.phase || st.t * 4.5, ahead = 0.48 + Math.min(1.0, sp * 0.13) * (0.45 + 0.55 * Math.abs(Math.sin(ph))); ball.pos.copy(e.pos).addScaledVector(f, ahead).addScaledVector(r, -0.16 + Math.min(1, sp / 5) * 0.07 * Math.sin(ph)); ball.pos.y = BR; };
  function rollBall(vx, vz, dt) { const sp = Math.hypot(vx, vz); if (sp < 0.01) return; axR.set(vz / sp, 0, -vx / sp); qR.setFromAxisAngle(axR, sp * dt / BR); ballM.quaternion.premultiply(qR); }

  /* ---------- Kamera ---------- */
  const tmp = { p: V(), t: V() };
  // Kamera: ein geglätteter Blickpunkt (Ball, Ballführender, Kopfballspieler) mit leichtem Vorlauf; immer dieselbe Blickrichtung aufs Tor, kein Umspringen
  const focT = V(), foc = V();
  function focusTarget(out) {
    const own = ball.owner;
    if (st.head) out.copy(st.head.e.pos).lerp(ball.pos, 0.35);
    else if (own) out.set(own.pos.x + Math.sin(own.face) * 0.8 + own.vel.x * 0.25, 0, own.pos.z + Math.cos(own.face) * 0.8 + own.vel.z * 0.25);
    else if (ball.path) { const e = ball.path.pts[ball.path.pts.length - 1]; out.set(lerp(ball.pos.x, e.x, 0.45), 0, lerp(ball.pos.z, e.z, 0.45)); }
    else out.set(ball.pos.x + ball.vel.x * 0.28, 0, ball.pos.z + ball.vel.z * 0.28);
    out.x = clamp(out.x, -32, 32); out.z = clamp(out.z, 0.5, FL - 0.5); out.y = 0; return out;
  }
  function camFor(out, f = foc) {
    const opp = ball.owner && ball.owner.team === 1;
    const dir = flat(V(-f.x * 0.7, 0, -Math.max(f.z, 8))); const dist = Math.hypot(f.x, f.z); dir.normalize();
    const back = 6.8 + dist * 0.09 + (opp ? 2.5 : 0) + (ball.owner ? 0 : 0.8), up = 3.7 + dist * 0.07 + (opp ? 1.8 : 0) + (ball.owner ? 0 : Math.min(1.2, ball.pos.y * 0.25));
    out.p.set(f.x - dir.x * back + dir.z * 0.6, up, f.z - dir.z * back - dir.x * 0.6);
    const ahead = opp ? 0.35 : 0.6; out.t.set(lerp(f.x, 0, ahead * 0.9), 0.7, lerp(f.z, 0, ahead));
    if (st.yaw || st.camUp) {
      const c = Math.cos(st.yaw), s = Math.sin(st.yaw), rot = (v) => { const x = v.x - f.x, z = v.z - f.z; v.x = f.x + x * c - z * s; v.z = f.z + x * s + z * c; };
      rot(out.p); rot(out.t); out.p.y = Math.max(1.2, out.p.y + st.camUp);
    }
  }
  const snapCam = () => { foc.copy(focusTarget(focT)); camFor(tmp); st.camP.copy(tmp.p); st.camT.copy(tmp.t); cam.position.copy(tmp.p); cam.lookAt(tmp.t); };

  /* ---------- Eingabe ---------- */
  let path = null, trailA = 0;
  const ndc = (x, y) => new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), ray = new THREE.Raycaster();
  const onGround = (x, y) => { ray.setFromCamera(ndc(x, y), cam); const r = ray.ray; if (r.direction.y >= -1e-4) return null; return r.origin.clone().addScaledVector(r.direction, -r.origin.y / r.direction.y); };
  const onGoal = (x, y) => { ray.setFromCamera(ndc(x, y), cam); const r = ray.ray; if (r.direction.z >= -1e-4) return null; return r.origin.clone().addScaledVector(r.direction, -r.origin.z / r.direction.z); };
  const screenOf = (v) => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; };
  const myBall = () => ball.owner && ball.owner.team === 0 && !ball.owner.gk;
  const canAim = () => st.mode === 'play' && st.phase === 'play' && ((myBall() && !st.pend) || (st.head && !st.head.aim));
  // Ziehen im Bereich um den Ballführer = Pass/Schuss; überall sonst = Umschauen (Kamera drehen)
  let downT = 0, moved = false, rearm = false, holdT = 0, holdX = 0, holdY = 0; // Halten ohne Bewegung: nach 3 s löst sich die Linie auf
  const endLook = () => { if (st.look) { st.look = null; H('onLook', false); } };
  function inZone(x, y) {
    const o = ball.owner; if (!o) return false;
    const a = screenOf(o.pos.clone().setY(0.1)), b = screenOf(o.pos.clone().setY(1.6)), r = Math.max(62, innerWidth * 0.16);
    const abx = b.x - a.x, aby = b.y - a.y, t = clamp(((x - a.x) * abx + (y - a.y) * aby) / Math.max(1, abx * abx + aby * aby), 0, 1);
    if (Math.hypot(x - a.x - abx * t, y - a.y - aby * t) < r) return true;
    const g = onGround(x, y); return !!g && Math.hypot(g.x - o.pos.x, g.z - o.pos.z) < ZONE + 0.3;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (st.mode === 'play' && st.phase === 'end' && st.endKind === 'goal' && !st.replayFin) { if (st.replay) finishReplay(); else if (st.endT > 0.8) startReplay(); return; }
    if (st.intro) st.intro = null; // Berührung beendet den Kameraflug, die Kamera gleitet weich zurück
    if (st.mode !== 'play' || st.phase !== 'play') return;
    canvas.setPointerCapture(e.pointerId); H('onTouch'); downT = e.timeStamp; moved = false; rearm = false; holdT = performance.now(); holdX = e.clientX; holdY = e.clientY;
    const header = st.head && !st.head.aim, mine = myBall() && !st.pend && inZone(e.clientX, e.clientY);
    if (header || mine) { trailA = 0; trail.style.opacity = 1; path = [{ x: e.clientX, y: e.clientY, t: performance.now() }]; return; }
    path = null; st.look = { x: e.clientX, y: e.clientY, yaw: st.yaw, up: st.camUp }; H('onLook', true);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (st.look) { const L = st.look, inv = prefs.invCam ? -1 : 1; st.yaw = L.yaw - (e.clientX - L.x) / innerWidth * 4.2 * inv; st.camUp = clamp(L.up - (e.clientY - L.y) / innerHeight * 7 * inv, -2.4, 7); return; }
    if (!path) { if (!rearm || !canAim() || Math.hypot(e.clientX - holdX, e.clientY - holdY) < 12) return; rearm = false; moved = false; trail.style.opacity = 1; path = [{ x: e.clientX, y: e.clientY, t: performance.now() }]; holdT = performance.now(); holdX = e.clientX; holdY = e.clientY; return; } // nach dem Verwerfen direkt neu ziehen
    if (!moved && Math.hypot(e.clientX - path[0].x, e.clientY - path[0].y) > 12) moved = true;
    if (Math.hypot(e.clientX - holdX, e.clientY - holdY) > 12) { holdT = performance.now(); holdX = e.clientX; holdY = e.clientY; trail.style.opacity = 1; }
    const l = path[path.length - 1]; if (Math.hypot(e.clientX - l.x, e.clientY - l.y) > 4) path.push({ x: e.clientX, y: e.clientY, t: performance.now() }); drawTrail(); });
  let lastTap = 0;
  canvas.addEventListener('pointerup', () => { rearm = false; if (st.look) return endLook(); if (!path) return; const p = path; path = null; trailA = 1; aimRing.visible = false; if (p.length >= 3 && canAim()) release(p); });
  canvas.addEventListener('pointercancel', () => { endLook(); path = null; trailA = 1; aimRing.visible = false; });
  function drawTrail() {
    ctx.clearRect(0, 0, trail.width, trail.height); if (!path || path.length < 2) return; const k = trail.width / innerWidth;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let p = 0; p < 2; p++) { ctx.beginPath(); path.forEach((q, i) => (i ? ctx.lineTo(q.x * k, q.y * k) : ctx.moveTo(q.x * k, q.y * k))); ctx.strokeStyle = p ? 'rgba(255,255,255,.95)' : 'rgba(201,242,74,.45)'; ctx.lineWidth = (p ? 5 : 16) * k * prefs.lineW; ctx.stroke(); }
    const l = path[path.length - 1], g = st.head ? null : onGround(l.x, l.y); aimRing.visible = !!g; if (g) aimRing.position.set(clamp(g.x, -33.5, 33.5), 0.03, clamp(g.z, 0.4, FL - 0.4));
  }
  function mateAt(x, y) {
    let best = null, bd = 1e9; const own = ball.owner;
    mates().forEach((m) => { if (m === own) return; const s = screenOf(m.pos.clone().setY(0.9)), d = Math.hypot(s.x - x, s.y - y); if (d < Math.max(70, innerWidth * 0.13) && d < bd) { bd = d; best = m; } });
    if (!best) { const g = onGround(x, y); if (g) mates().forEach((m) => { if (m === own) return; const d = g.distanceTo(m.pos); if (d < 3.4 && d < bd) { bd = d; best = m; } }); }
    return best;
  }
  const nearMate = (p) => { let b = null, bd = 1e9; mates().forEach((m) => { if (m === ball.owner) return; const d = m.pos.distanceTo(p); if (d < bd) { bd = d; b = m; } }); return b; };
  /* ---------- Pass entlang der gezogenen Linie: der Ball geht genau dorthin, auch in den freien Raum ---------- */
  const pathMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const pathMesh = new THREE.Mesh(new THREE.BufferGeometry(), pathMat); pathMesh.renderOrder = 4; pathMesh.visible = false; scene.add(pathMesh);
  function ribbon(pts, from) { // flaches Band auf dem Rasen, ab dem Ball
    const pos = [], idx = []; let n = 0;
    for (let i = from; i < pts.length; i++) {
      const a = pts[Math.max(from, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, w = 0.13 * prefs.lineW * (i === pts.length - 1 ? 0.5 : 1);
      pos.push(pts[i].x - dz / l * w, 0.035, pts[i].z + dx / l * w, pts[i].x + dz / l * w, 0.035, pts[i].z - dx / l * w);
      if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++;
    }
    const g = pathMesh.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); pathMesh.visible = n > 1;
  }
  function groundPath(p) { // Bildschirmpunkte auf den Rasen projizieren, glätten
    const raw = [flat(ball.pos.clone())];
    for (const q of p) { const g = onGround(q.x, q.y); if (!g) continue; g.x = clamp(g.x, -33.5, 33.5); g.z = clamp(g.z, 0.4, FL - 0.4); if (g.distanceTo(raw[raw.length - 1]) > 0.6) raw.push(g); }
    if (raw.length < 2 || !onGround(p[p.length - 1].x, p[p.length - 1].y)) return null;
    const sm = raw.map((q, i) => i === 0 || i === raw.length - 1 ? q.clone() : q.clone().add(raw[i - 1]).add(raw[i + 1]).multiplyScalar(1 / 3));
    return sm;
  }
  const pathInfo = (pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, cum, L: cum[cum.length - 1] }; };
  function pathAt(P, s, out = V()) {
    s = clamp(s, 0, P.L); let i = 1; while (i < P.cum.length - 1 && P.cum[i] < s) i++;
    const a = P.pts[i - 1], b = P.pts[i], t = (s - P.cum[i - 1]) / Math.max(1e-6, P.cum[i] - P.cum[i - 1]); P.i = i;
    return out.set(lerp(a.x, b.x, t), 0, lerp(a.z, b.z, t));
  }
  const pathV = (P, s) => Math.max(2.2, P.v0 * Math.sqrt(Math.max(0, 1 - s / P.L))); // gleichmäßig auslaufend
  function pathReach(e, P) { // wann und wo erreicht ein Spieler den Ball auf der Linie?
    let s = P.s, t = 0; const q = V();
    while (s < P.L) { s += pathV(P, s) * 0.05; t += 0.05; pathAt(P, s, q); if (Math.hypot(q.x - e.pos.x, q.z - e.pos.z) <= e.max * t + 0.4) return { t, q: q.clone() }; }
    const end = P.pts[P.pts.length - 1]; return { t: t + Math.hypot(end.x - e.pos.x, end.z - e.pos.z) / e.max, q: end.clone() };
  }
  function linePass(from, pts, loft) {
    let P = pathInfo(pts); const end = pts[pts.length - 1];
    if (P.L > 27 || loft) { const to = nearMate(end) || mates().find((m) => m !== from); return pass(from, to, { at: end }); } // weite Bälle hoch, Ziel bleibt der Endpunkt
    const aimP = pathAt(P, Math.min(P.L, 2.5)); faceTo(from, aimP); const ru = runup(from, aimP, 0.2);
    sched(ru, () => from.P.act('pass', { kickFoot: 1 }));
    ribbon(pts, 0);
    later(from, ru + 0.21, () => {
      pts[0] = flat(ball.pos.clone()); P = pathInfo(pts);
      const T = P.L / 12 + 0.45; P.v0 = clamp(2 * P.L / T, 11, 24) * (st.perk === 'pass' ? 1.08 : 1) * (1 + 0.1 * A.pas); P.s = 0;
      release0(from); ball.path = P; ball.rate = { from, L: P.L }; const t0 = pathAt(P, 0.5).sub(pts[0]).normalize(); ball.vel.set(t0.x * P.v0, 0, t0.z * P.v0); spinBall(t0, 0);
      let best = null, bt = 1e9; mates().forEach((m) => { if (m === from) return; const r = pathReach(m, P); if (r.t < bt) { bt = r.t; best = m; } });
      st.receiver = best; if (best) best.recvT = 2 * P.L / P.v0 + 2.5; sfx.pass(); vib(15);
    });
  }
  function pathStep(h) {
    const P = ball.path, v = pathV(P, P.s); P.s += v * h;
    if (P.s >= P.L) { const e = P.pts[P.pts.length - 1], d = flat(e.clone().sub(P.pts[Math.max(0, P.pts.length - 2)])).normalize(); ball.pos.set(e.x, BR, e.z); ball.vel.set(d.x * 1.6, 0, d.z * 1.6); ball.path = null; pathMesh.visible = false; return; }
    const q = pathAt(P, P.s), a = P.pts[P.i - 1], b = P.pts[P.i], d = flat(b.clone().sub(a)).normalize();
    ball.pos.set(q.x, BR, q.z); ball.vel.set(d.x * v, 0, d.z * v);
    if (P.i - 1 !== P.rib) { P.rib = P.i - 1; const rest = [q.clone(), ...P.pts.slice(P.i)]; ribbon(rest, 0); }
  }
  function release(p) {
    const a = p[0], b = p[p.length - 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    if (len < 40) return;
    let dev = 0; for (const q of p) { const cr = ((q.x - a.x) * dy - (q.y - a.y) * dx) / len; if (Math.abs(cr) > Math.abs(dev)) dev = cr; }
    const speed = len / Math.max(60, b.t - a.t), curve = clamp(-dev / innerWidth * 9, -2.6, 2.6);
    const tg = onGoal(b.x, b.y) || V(rnd(-8, 8), 5, 0);
    if (st.head) { st.head.aim = V(clamp(tg.x, -5, 5), clamp(tg.y, 0.15, 3.2), 0); sfx.click(); H('onHeadWindow', false); return; }
    // Schuss oder Pass? Ziel im Tor, Tempo und Abstand zum Mitspieler gegeneinander abwägen
    const gA = screenOf(V(-3.9, -0.2, 0)), gB = screenOf(V(3.9, 2.9, 0)), pad = 28;
    const inGoal = b.x > Math.min(gA.x, gB.x) - pad && b.x < Math.max(gA.x, gB.x) + pad && b.y > gB.y - pad * 2 && b.y < gA.y + pad && dy < -30;
    const cand = mateAt(b.x, b.y), mD = cand ? Math.hypot(...(() => { const q = screenOf(cand.pos.clone().setY(0.9)); return [q.x - b.x, q.y - b.y]; })()) : 1e9;
    const gEnd = onGround(b.x, b.y), behindLine = !gEnd || gEnd.z < 0.8; // Linie endet im Tor: das ist ein Schuss
    const shootFirst = inGoal && (behindLine || !cand || (mD > 34 && speed > 0.55) || speed > 1.6);
    if (!shootFirst) { const g = groundPath(p); if (g) {
      const L = pathInfo(g).L, endP = g[g.length - 1], m = nearMate(endP);
      if (L < 6.5 && !st.setPiece && (!m || m.pos.distanceTo(endP) > 3.2)) return dribble(ball.owner, endP); // kurze Linie ins Freie = Dribbling
      if (L > 2.5) return linePass(ball.owner, g, speed > 1.3 && inBox(endP) && !inBox(ball.pos)); } } // schnell in den Strafraum gewischt = Flanke
    if (dy > -30) return;
    if (speed < 0.4 && len > 110 && !st.setPiece) return chip(ball.owner, V(tg.x, 0, 0));
    const pw = clamp(len / (innerHeight * 0.42) * 3.2, 0.6, 4); // kurze Linie = platziert, lange Linie = Wucht, aber ungenauer
    shoot(ball.owner, V(tg.x + curve * 0.3, clamp(tg.y, 0.05, 6), 0), curve, pw);
  }

  /* ---------- Läufe in die Tiefe (Pfeile während der Pause) und Dribbling ---------- */
  const runMat = new THREE.MeshBasicMaterial({ color: '#c9f24a', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const dribMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const arrowM = (m) => { const a = new THREE.Mesh(new THREE.BufferGeometry(), m); a.renderOrder = 3; a.visible = false; scene.add(a); return a; };
  const runMeshes = [arrowM(runMat), arrowM(runMat)], dribMesh = arrowM(dribMat);
  function arrowGeo(m, a, b) { // gestrichelter Pfeil flach auf dem Rasen
    const d = flat(b.clone().sub(a)), L = d.length(); d.normalize(); const n = V(-d.z, 0, d.x), pos = [], idx = []; let k = 0;
    const W = 0.09 * prefs.lineW, Y = 0.04;
    for (let s0 = 0.7; s0 < L - 1.1; s0 += 0.85) { const p0 = a.clone().addScaledVector(d, s0), p1 = a.clone().addScaledVector(d, Math.min(s0 + 0.5, L - 1.1));
      pos.push(p0.x + n.x * W, Y, p0.z + n.z * W, p0.x - n.x * W, Y, p0.z - n.z * W, p1.x + n.x * W, Y, p1.z + n.z * W, p1.x - n.x * W, Y, p1.z - n.z * W); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 4; }
    const hb = a.clone().addScaledVector(d, Math.max(0, L - 1.1)), hw = 0.4 * Math.sqrt(prefs.lineW);
    pos.push(hb.x + n.x * hw, Y, hb.z + n.z * hw, hb.x - n.x * hw, Y, hb.z - n.z * hw, b.x, Y, b.z); idx.push(k, k + 1, k + 2);
    const g = m.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
  }
  function planRuns() { // bis zu zwei Mitspieler starten in die Tiefe, sobald der Ball läuft
    st.ents.forEach((e) => (e.run = null)); runMeshes.forEach((m) => (m.visible = false));
    const own = ball.owner; if (!own || own.team !== 0) return;
    const c = mates().filter((m) => m !== own && m.pos.z > 7 && m.pos.z < own.pos.z + 14 && !(st.head && st.head.e === m)).sort((a, b) => a.pos.z - b.pos.z);
    c.slice(0, 2).forEach((e, i) => {
      if (i === 1 && Math.random() < 0.35) return;
      const to = V(clamp(e.pos.x + (Math.abs(e.pos.x) > 12 ? -Math.sign(e.pos.x) * rnd(2, 5) : rnd(-3, 3)), -26, 26), 0, clamp(e.pos.z - rnd(6, 9), 4.5, FL - 2));
      const o = closest(to, opps()); if (o && o.pos.distanceTo(to) < 1.8) to.x += Math.sign(to.x - o.pos.x || 1) * 2.4;
      e.run = { to }; arrowGeo(runMeshes[i], e.pos, to); runMeshes[i].visible = true;
    });
  }
  function dribble(e, to) {
    const d = flat(to.clone().sub(e.pos)); if (d.length() < 2.5) to = e.pos.clone().addScaledVector(d.normalize(), 2.5);
    e.drib = { to: V(clamp(to.x, -33, 33), 0, clamp(to.z, 1.2, FL - 1)), t0: st.clock, until: st.clock + 3.5 };
    arrowGeo(dribMesh, e.pos, e.drib.to); dribMesh.visible = true; sfx.click(); vib(10);
  }
  const stopDrib = (e) => { if (e && e.drib) { e.drib = null; e.vel.multiplyScalar(0.5); } dribMesh.visible = false; };

  /* ---------- Tricks: die Spieler machen sie selbst, selten und nur unter Druck ---------- */
  function trick(e, kind) {
    if (!e || ball.owner !== e || e.trick || e.P.busy() || st.setPiece) return false;
    const f = V(Math.sin(e.face), 0, Math.cos(e.face)), r = V(-f.z, 0, f.x), foes = e.team === 0 ? opps() : mates(), o = closest(e.pos, foes);
    const away = o && o.pos.clone().sub(e.pos).dot(r) > 0 ? -1 : 1;
    kind = kind || ['step', 'cut', 'cut', 'drag'][(Math.random() * 4) | 0];
    let dir, v, T, anim, name;
    if (kind === 'step') { dir = f.clone().multiplyScalar(0.8).addScaledVector(r, away * 0.6).normalize(); v = 5.2; T = 0.75; anim = ['stepover', { side: -away }]; name = 'Übersteiger'; }
    else if (kind === 'cut') { dir = r.clone().multiplyScalar(away).addScaledVector(f, 0.25).normalize(); v = 4.6; T = 0.6; anim = ['stepover', { side: away }]; name = 'Haken'; }
    else { dir = f.clone().negate(); v = 3.2; T = 0.6; anim = ['dragback', {}]; name = 'Zurückgezogen'; }
    e.P.act(...anim); e.trick = { dir, v, until: st.clock + T, face: e.face };
    if (e.team === 0) st.pend = { e, at: st.clock + T, fn: () => { e.trick = null; e.vel.set(0, 0, 0); } };
    else sched(T, () => { e.trick = null; });
    if (o && o.pos.distanceTo(e.pos) < 4.5 && kind !== 'drag' && Math.random() < (e.team === 0 ? 0.55 + A.spd * 0.3 : 0.5)) sched(0.25, () => { o.P.act('stumble'); o.vel.multiplyScalar(0.3); });
    H('onBanner', name); sfx.pass(); return true;
  }

  /* ---------- Aktionen ---------- */
  const faceTo = (e, p) => { e.face = Math.atan2(p.x - e.pos.x, p.z - e.pos.z); e.P.root.rotation.y = e.face; };
  const later = (e, delay, fn) => { st.pend = { e, at: st.clock + delay, fn }; };
  const sched = (delay, fn) => st.acts.push({ at: st.clock + delay, fn });
  // Anlauf: Ball kurz vorlegen, Spieler setzt zwei Schritte nach und steht beim Schuss richtig zum Ball
  function runup(e, target, T) {
    const dir = flat(target.clone().sub(ball.pos)).normalize();
    if (st.setPiece) { T += 0.25; ball.nudge = { dir, v: 0, until: st.clock + T }; } // ruhender Ball: Schütze läuft aus dem Stand an
    else ball.nudge = { dir, v: 0.55 / T, until: st.clock + T };
    e.runup = { dir, until: st.clock + T };
    return T;
  }
  function spinBall(d, w) { ball.rotAx.set(d.z, 0, -d.x).normalize(); ball.rotW = w; }
  const inBox = (p) => Math.abs(p.x) < 20.2 && p.z < 16.5;
  function pass(from, to, o = {}) {
    if (!from || !to) return;
    let lead = o.at ? o.at.clone() : to.pos.clone().addScaledVector(to.vel, 0.6); lead.y = 0;
    if (!o.at && to.run) { const r = flat(to.run.to.clone().sub(to.pos)), rl = r.length(), T = Math.hypot(to.pos.x - ball.pos.x, to.pos.z - ball.pos.z) / 17 + 0.45; lead = to.pos.clone().setY(0).addScaledVector(r.normalize(), Math.min(rl, to.max * T * 0.85)); }
    if (o.via) { const d = flat(o.via.clone().sub(ball.pos)), L = Math.max(d.length() + 2, Math.hypot(lead.x - ball.pos.x, lead.z - ball.pos.z)); lead = ball.pos.clone().setY(0).addScaledVector(d.normalize(), L); lead.x = clamp(lead.x, -33, 33); lead.z = clamp(lead.z, 1, FL - 1); }
    const fs = st.star && st.star.bonus === 'field' && !st.starGot.bonus ? V(st.star.fx, 0, st.star.fz) : null, throughStar = !!o.via || (fs && segDist(fs, flat(ball.pos.clone()), lead) < 2);
    const dist0 = Math.hypot(lead.x - ball.pos.x, lead.z - ball.pos.z);
    const blocked = opps().some((o) => segDist(flat(o.pos), flat(ball.pos), lead) < 1.3 - 0.4 * A.pas && o.pos.distanceTo(from.pos) > 1.2);
    const cross = inBox(lead) && dist0 > 9 && (blocked || dist0 > 12 || !inBox(from.pos));
    const lofted = throughStar ? false : blocked || cross || dist0 > 24; // durch den Feldstern immer flach
    faceTo(from, lead); const ru = runup(from, lead, 0.2);
    sched(ru, () => from.P.act('pass', { kickFoot: 1 }));
    later(from, ru + 0.21, () => {
      const p0 = ball.pos.clone(), d = flat(lead.clone().sub(p0)), dist = d.length(); d.normalize();
      if (lofted) {
        const vol = cross && lead.z > 8.5 && !to.gk, T = clamp(dist / 16 + 0.5, 0.85, 2.1), endH = vol ? 0.95 : cross ? 1.85 : 0.4;
        ball.vel.set(d.x * dist / T, (endH - p0.y) / T + 0.5 * G * T, d.z * dist / T); ball.vel.multiplyScalar(1 / (1 - dragK(ball.vel.length()) * T / 2));
        spinBall(d, -14);
        if (cross) st.head = { e: to, spot: lead.clone(), at: st.clock + T, aim: null, jumped: false, kind: vol ? 'volley' : 'head' };
      } else { ball.vel.copy(d.multiplyScalar(Math.min(24, Math.max(10, Math.sqrt(81 + 3.4 * dist))) * (st.perk === 'pass' ? 1.1 : 1) * (1 + 0.12 * A.pas))); ball.vel.y = 0.4 + Math.max(0, ball.vel.length() - 16) * 0.12; spinBall(d, 6); }
      release0(from); st.receiver = to; to.recvT = 3; sfx.pass(); vib(15);
    });
  }
  function shoot(from, target, curve, power) {
    if (!from) return;
    faceTo(from, target); const ru = runup(from, target, 0.3), lk = Math.abs(target.x) > 2.5 && target.y > 1.55 && Math.abs(target.x) < 3.8 && target.y < 2.5;
    sched(ru, () => from.P.act('kick', { kickFoot: 1, fin: lk }));
    later(from, ru + 0.25, () => {
      const p0 = ball.pos.clone(), pk = st.perk === 'shot';
      const speed = 14.5 + power * 6.4 + (pk ? 2.5 : 0) + A.pow * 4, err = Math.max(0, power - 2.4) * (pk ? 0.5 : 0.9) * (1.15 - 0.6 * A.pre) + 0.1 * (1 - A.pre);
      target.x += rnd(-err, err); target.y = Math.max(0.1, target.y + rnd(-err * 0.3, err));
      const dist = p0.distanceTo(target), T = dist / speed, a = curve * 4.2;
      const d = target.clone().sub(p0), side = V(d.z, 0, -d.x).normalize();
      ball.vel.set(d.x / T, d.y / T + 0.5 * G * T, d.z / T); ball.vel.multiplyScalar(1 / (1 - dragK(speed) * T / 2)).addScaledVector(side, -a * T / 2);
      if (Math.abs(curve) > 0.4) { ball.rotAx.set(0, -Math.sign(curve), 0); ball.rotW = 30; } else spinBall(d, -22);
      ball.spin.copy(side).multiplyScalar(a); ball.spinT = T; ball.curved = Math.abs(curve) > 0.9;
      release0(from); ball.shot = true; ball.lk = lk; sfx.kick(); vib(25); keeperRead(target, T);
    });
  }
  // Lupfer: langsam Richtung Tor wischen – hoher Bogen über den Torwart
  function chip(from, target) {
    faceTo(from, target); const ru = runup(from, target, 0.22); sched(ru, () => from.P.act('pass', { kickFoot: 1 }));
    later(from, ru + 0.21, () => {
      const p0 = ball.pos.clone(), t = V(clamp(target.x, -3, 3) + rnd(-0.6, 0.6) * (1 - A.pre), 1.4, 0), d = flat(t.clone().sub(p0)), dist = d.length(); d.normalize();
      const T = clamp(dist / 11, 0.9, 2.2); ball.vel.set(d.x * dist / T, (t.y - p0.y) / T + 0.5 * G * T, d.z * dist / T); ball.vel.multiplyScalar(1 / (1 - dragK(ball.vel.length()) * T / 2));
      spinBall(d, 18); release0(from); ball.shot = true; sfx.kick(); vib(20); keeperRead(t, T); H('onBanner', 'Lupfer');
    });
  }
  function header(e, aim) {
    const p0 = ball.pos.clone(), t = aim ? aim.clone() : V(rnd(-2.8, 2.8) * (Math.random() < 0.5 ? 1 : 0.5), rnd(0.3, 2), 0);
    const acc = (st.perk === 'head' ? 0.35 : 0.8) * (1 - 0.6 * A.head); t.x += rnd(-acc, acc); t.y = clamp(t.y + rnd(-0.3, 0.3), 0.15, 3);
    const speed = 14 + (st.perk === 'head' ? 3 : 0), dist = p0.distanceTo(t), T = dist / speed, d = t.clone().sub(p0);
    ball.vel.set(d.x / T, d.y / T + 0.5 * G * T, d.z / T); ball.spinT = 0;
    if (st.starEnt === e && ball.last && ball.last.team === 0 && ball.last !== e) gotStar('mate');
    st.assist = ball.last; ball.last = e; ball.lastT = st.clock; ball.shot = true; ball.header = true; ball.volley = false; ball.lk = false; ball.curved = false;
    st.head = null; st.receiver = null; sfx.kick(); vib(30); keeperRead(t, T); H('onHeadWindow', false);
  }
  // Volley: Flanke aus der Luft direkt nehmen – hart, etwas ungenauer, mit Kinokamera
  function volley(e, aim) {
    const p0 = ball.pos.clone(), t = aim ? aim.clone() : V(rnd(-3, 3), rnd(0.3, 2.1), 0);
    const acc = (st.perk === 'shot' ? 0.45 : 0.85) * (1.1 - 0.6 * A.pre); t.x += rnd(-acc, acc); t.y = clamp(t.y + rnd(-0.35, 0.35), 0.15, 3);
    const speed = 20 + (st.perk === 'shot' ? 2 : 0) + A.pow * 3, dist = p0.distanceTo(t), T = dist / speed, d = t.clone().sub(p0);
    ball.vel.set(d.x / T, d.y / T + 0.5 * G * T, d.z / T); ball.vel.multiplyScalar(1 / (1 - dragK(speed) * T / 2)); spinBall(flat(d.clone()).normalize(), -26); ball.spinT = 0;
    if (st.starEnt === e && ball.last && ball.last.team === 0 && ball.last !== e) gotStar('mate');
    st.assist = ball.last; ball.last = e; ball.lastT = st.clock; ball.shot = true; ball.header = false; ball.volley = true; ball.lk = Math.abs(t.x) > 2.5 && t.y > 1.55; ball.curved = false;
    st.cine = { t: 0, side: Math.sign(e.pos.x || 1), snap: true };
    st.head = null; st.receiver = null; sfx.kick(); vib([20, 20, 40]); keeperRead(t, T); H('onHeadWindow', false); H('onBanner', 'Volley!');
    spawnFx('grass', p0.clone().setY(0.05), flat(d.clone()).normalize().negate(), 8, 1.6);
  }
  function release0(from) { const kd = flat(ball.vel.clone()), kv = kd.length(); if (kv > 0.1) kd.multiplyScalar(1 / kv); spawnFx('grass', ball.pos.clone().setY(0.02), kd.negate(), kv > 18 ? 14 : 6, kv > 18 ? 2.5 : 1.2); stopDrib(from); st.yaw = 0; st.camUp = 0; ball.nudge = null; from.runup = null; ball.owner = null; ball.last = from; ball.lastT = st.clock; ball.shot = false; ball.header = false; ball.volley = false; ball.lk = false; ball.curved = false; ball.spinT = 0; setPoss(-1); }
  function setPoss(p) { if (p !== st.poss) { st.poss = p; H('onPossession', p); } }
  function take(e) {
    if (ball.shot && ball.last && ball.last.team === 0 && e.team === 1 && !e.gk) H('onBanner', e.wall ? 'Geblockt' : 'Abgefangen');
    if (ball.last && ball.last.team === 0 && e.team === 0 && e !== ball.last) st.assist = ball.last;
    if (st.starEnt === e && ball.last && ball.last.team === 0 && ball.last !== e) gotStar('mate');
    if (ball.rate && e.team === 0 && e !== ball.rate.from && !e.gk) { const L = ball.rate.L; H('onRate', L > 24 ? 'Stark!' : L > 14 ? 'Gut' : 'Nett'); }
    ball.path = null; ball.rate = null; pathMesh.visible = false; stopDrib(ball.owner); e.run = null; e.drib = null;
    if (e.team === 1) { st.ents.forEach((m) => (m.run = null)); runMeshes.forEach((m) => (m.visible = false)); }
    ball.owner = e; e.tricked = false; ball.recv = 0.22; ball.nudge = null; ball.vel.set(0, 0, 0); ball.spinT = 0; ball.shot = false; st.head = null; st.receiver = null; st.oppHold = 0; st.press = 0;
    e.vel.multiplyScalar(0.3); setPoss(e.team);
    if (e.gk) return end('save', 'Torwart hält');
    if (!e.ownGk && st.phase === 'play' && !st.setPiece) { const o = closest(e.pos, e.team === 0 ? opps() : mates()); if (o && o.pos.distanceTo(e.pos) < 2.4 && Math.random() < 0.15) trick(e); }
  }
  function keeperRead(target, T) {
    const k = st.keeper; if (!k) return; const sk = k.skill, err = (1 - sk) * 1.5;
    k.guess = V(target.x + rnd(-err, err), clamp(target.y + rnd(-err, err) * 0.5, 0.2, 2.4), 0);
    k.arrive = st.clock + T; k.diveAt = Math.max(st.clock + 0.32 - sk * 0.24, k.arrive - 0.5); k.dived = false;
  }

  /* ---------- Ende ---------- */
  function end(kind, text) {
    if (st.phase !== 'play') return; st.phase = 'end'; st.endKind = kind; st.head = null; dribMesh.visible = false; runMeshes.forEach((m) => (m.visible = false)); st.pend = null; ball.path = null; pathMesh.visible = false; H('onHeadWindow', false);
    const good = kind === 'goal';
    if (good) {
      cu.uCheer.value = 1; sfx.cheer(1); burst(ball.pos.x, 2, -1); vib([30, 40, 60]);
      const s = st.goalBy || st.me, sx = Math.sign(s.pos.x || rnd(-1, 1)); st.goalRT = REC.t; st.replayFin = false;
      st.cel = { s, to: V(clamp(s.pos.x + sx * rnd(6, 10), -30, 30), 0, clamp(s.pos.z + rnd(-1, 3), 2.5, 16)), type: s === st.me ? st.celeb : ['faust', 'arme', 'himmel', 'flieger'][(Math.random() * 4) | 0], started: false };
      st.keeper.P.act('sad');
    } else { if (kind === 'save') sfx.applause(); else sfx.groan(); vib(60); if (kind !== 'save') st.me.P.act('sad'); }
    H('onResult', { kind, text, header: good && ball.header, corner: good && Math.abs(ball.pos.x) > 2.6 && ball.pos.y > 1.5, curve: good && ball.curved, volley: good && ball.volley, rebound: good && st.clock - st.parryT < 4, env: envName, num: good ? (st.goalBy || st.me).P.num : 0, me: good && st.goalBy === st.me, assist: good && st.goalBy !== st.me && st.assist === st.me });
  }

  /* ---------- Torjubel: Schütze dreht ab, Mitspieler laufen hin und umarmen ihn ---------- */
  function celebrate(dt) {
    const c = st.cel, s = c && c.s;
    st.ents.forEach((e) => { if (!c || (e !== s && (e.team !== 0 || e.ownGk))) e.vel.multiplyScalar(Math.pow(0.02, dt)); });
    if (c && st.endT > 0.5) opps().forEach((o) => { const d = flat(o.pos.clone().sub(s.pos)), L = d.length(); if (L < 4.5) { o.vel.copy(d.normalize().multiplyScalar(1.3)); o.face = Math.atan2(o.vel.x, o.vel.z); } }); // Gegner drehen enttäuscht ab
    if (!c) return;
    if (!c.started) {
      const d = flat(c.to.clone().sub(s.pos)), L = d.length();
      if (st.endT > 0.2 && L > 0.9 && st.endT < 1.5) { s.vel.lerp(d.normalize().multiplyScalar(7.2), 1 - Math.exp(-dt * 4)); s.face = Math.atan2(s.vel.x, s.vel.z); }
      else if (st.endT > 0.2) { c.started = true; c.t0 = st.endT; s.P.act('cheer', { cel: c.type }); if (c.type !== 'knie' && c.type !== 'flieger') s.vel.multiplyScalar(0.25); c.ang = s.face; }
    } else if (c.type === 'knie') s.vel.multiplyScalar(Math.pow(0.22, dt)); // Knierutscher
    else if (c.type === 'flieger') { c.ang += dt * 1.3; s.vel.set(Math.sin(c.ang) * 4.6, 0, Math.cos(c.ang) * 4.6); s.face = c.ang + 0.2; }
    else s.vel.multiplyScalar(Math.pow(0.03, dt));
    if (s.P.root.visible === false) s.P.root.visible = true;
    mates().forEach((m) => {
      if (m === s) return;
      if (m.P.state === 'hug') { m.vel.multiplyScalar(Math.pow(0.02, dt)); faceTo(m, s.pos); m.pos.lerp(s.pos.clone().add(m.hugOff), 1 - Math.exp(-dt * 3)); return; }
      const d = flat(s.pos.clone().sub(m.pos)), L = d.length();
      if (L > 30 || st.endT < 0.35) { m.vel.multiplyScalar(Math.pow(0.05, dt)); return; }
      if (L < 1.2 && c.started) { m.P.act('hug'); m.vel.set(0, 0, 0); m.hugOff = flat(m.pos.clone().sub(s.pos)).normalize().multiplyScalar(0.62); faceTo(m, s.pos); return; }
      d.normalize(); m.vel.lerp(d.multiplyScalar(L < 1.7 && !c.started ? 0 : Math.min(7.6, L * 2.2)), 1 - Math.exp(-dt * 5)); if (m.vel.length() > 0.6) m.face = Math.atan2(m.vel.x, m.vel.z);
    });
  }
  /* ---------- Torwiederholung: die letzten Sekunden aus einer anderen Kamera ---------- */
  const REC = { fr: [], t: 0, last: -1 }, poseTmp = new Float32Array(POSE_N), qTmp = new THREE.Quaternion();
  function recFrame(gdt) {
    if (gdt <= 0) return; REC.t += gdt; if (REC.t - REC.last < 1 / 30) return; REC.last = REC.t;
    const n = st.ents.length, a = new Float32Array(7 + n * (3 + POSE_N)), q = ballM.quaternion;
    a[0] = ball.pos.x; a[1] = ball.pos.y; a[2] = ball.pos.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w;
    let o = 7; for (const e of st.ents) { a[o] = e.pos.x; a[o + 1] = e.pos.z; a[o + 2] = e.face; e.P.pose(a.subarray(o + 3, o + 3 + POSE_N)); o += 3 + POSE_N; }
    REC.fr.push({ t: REC.t, a }); if (REC.fr.length > 240) REC.fr.shift();
  }
  function applyFrame(a, b, u) {
    const bz0 = ball.pos.z;
    ball.pos.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)); ballM.quaternion.set(a[3], a[4], a[5], a[6]).slerp(qTmp.set(b[3], b[4], b[5], b[6]), u);
    if (st.replay && bz0 >= 0 && ball.pos.z < 0 && Math.abs(ball.pos.x) < GW / 2 && ball.pos.y < GH) { netHit = { x: ball.pos.x, y: ball.pos.y, t: 0, amp: 0.45 }; sfx.net(); }
    let o = 7;
    for (const e of st.ents) {
      if (o + 3 + POSE_N > a.length) break;
      e.pos.x = lerp(a[o], b[o], u); e.pos.z = lerp(a[o + 1], b[o + 1], u); const df = Math.atan2(Math.sin(b[o + 2] - a[o + 2]), Math.cos(b[o + 2] - a[o + 2])); e.face = a[o + 2] + df * u; e.P.root.rotation.y = e.face;
      for (let k = 0; k < POSE_N; k++) poseTmp[k] = lerp(a[o + 3 + k], b[o + 3 + k], u); e.P.setPose(poseTmp); e.P.root.visible = true; o += 3 + POSE_N;
    }
  }
  function startReplay() {
    if (st.replay || st.replayFin) return;
    const fr = REC.fr.filter((f) => f.t >= st.goalRT - 2.4 && f.t <= st.goalRT + 0.7);
    if (fr.length < 12) return finishReplay();
    st.replay = { fr, t: fr[0].t, side: ball.pos.x > 0 ? -1 : 1, snap: true }; ball.vel.set(0, 0, 0); netHit = null; H('onReplay', true);
  }
  function replayStep(dt) {
    const R = st.replay, fr = R.fr; R.t += dt * 0.62;
    if (R.t >= fr[fr.length - 1].t) return finishReplay();
    let i = 1; while (i < fr.length - 1 && fr[i].t < R.t) i++;
    const A0 = fr[i - 1], B0 = fr[i]; applyFrame(A0.a, B0.a, clamp((R.t - A0.t) / Math.max(1e-4, B0.t - A0.t), 0, 1));
  }
  function finishReplay() {
    const was = !!st.replay; st.replay = null; st.replayFin = true;
    if (was) { const c = REC.fr[REC.fr.length - 1]; if (c) applyFrame(c.a, c.a, 0); ball.vel.set(0, 0, 0); H('onReplay', false); }
    const f = st.afterGoal; st.afterGoal = null; if (f) f();
  }

  /* ---------- Zurückspulen: zurück zur letzten Entscheidung am Ball ---------- */
  const SPR = () => [sOver, sGoal, sField, sFieldRing];
  function takeSnap() {
    st.snap = { ents: st.ents.map((e) => ({ e, pos: e.pos.clone(), vel: e.vel.clone(), face: e.face, home: e.home.clone() })), owner: ball.owner, bpos: ball.pos.clone(), clock: st.clock, got: { ...st.starGot }, vis: SPR().map((m) => m.visible), setPiece: st.setPiece, poss: st.poss, assist: st.assist };
  }
  function rewind() {
    const S = st.snap; if (!S) return false;
    S.ents.forEach((o) => { const e = o.e; e.pos.copy(o.pos); e.vel.copy(o.vel); e.face = o.face; e.home.copy(o.home); e.P.root.rotation.y = e.face; e.P.state = 'loco'; e.trick = null; e.slideV = null; e.runup = null; e.dived = false; e.guess = null; e.run = null; e.drib = null; });
    dribMesh.visible = false; REC.fr = []; st.parryT = -9;
    st.phase = 'play'; st.inNet = false; netHit = null; st.acts = []; st.pend = null; st.head = null; st.headOn = false; st.receiver = null; st.oppHold = 0; st.press = 0; st.tackle = false; st.slow = 1; st.goalBy = null; st.endT = 0;
    st.clock = S.clock; st.setPiece = S.setPiece; st.starGot = { ...S.got }; SPR().forEach((m, i) => { m.visible = S.vis[i]; m.material.opacity = 1; }); st.assist = S.assist;
    ball.path = null; ball.rate = null; pathMesh.visible = false; ball.vel.set(0, 0, 0); ball.spinT = 0; ball.shot = false; ball.header = false; ball.curved = false; ball.nudge = null; ball.recv = 0;
    ball.owner = S.owner; ball.last = S.owner; ball.lastT = -1; ball.pos.copy(S.bpos); setPoss(S.poss);
    st.paused = false; H('onOppHold', 0); H('onHeadWindow', false); sfx.whistle(); return true;
  }

  /* ---------- KI ---------- */
  function intercept(e) { // Wo erreicht der Spieler den Ball zuerst?
    if (ball.owner) return flat(ball.owner.pos);
    if (ball.path) return pathReach(e, ball.path).q;
    const p = ball.pos.clone(), v = ball.vel.clone(), h = 0.05;
    for (let t = h; t < 3; t += h) { stepBall(p, v, h); if (p.y < 1.1 && Math.hypot(p.x - e.pos.x, p.z - e.pos.z) <= e.max * t + 0.4) return flat(p); }
    return flat(p);
  }
  const fatigue = (e) => e.team === 0 && !e.ownGk ? 1 - Math.min(0.22, st.clock / 40 * 0.3 * (1 - A.sta)) : 1;
  function steer(e, target, speed, dt, look) {
    speed = Math.min(speed, e.max * fatigue(e));
    const d = flat(target.clone().sub(e.pos)), dist = d.length();
    const want = dist > 0.2 ? d.multiplyScalar(Math.min(speed, dist * 1.8) / dist) : V();
    const dv = want.clone().sub(flat(e.vel)), cur = Math.hypot(e.vel.x, e.vel.z);
    const acc = (e.gk ? 14 : want.length() > cur ? 6.5 : 10) * dt, m = dv.length(); if (m > acc) dv.multiplyScalar(acc / m);
    e.vel.x += dv.x; e.vel.z += dv.z;
    const fa = look ? Math.atan2(look.x - e.pos.x, look.z - e.pos.z) : e.vel.length() > 0.8 ? Math.atan2(e.vel.x, e.vel.z) : e.face;
    const df = ((fa - e.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI, turn = clamp(df, -7 * dt, 7 * dt); e.face += turn;
    e.P.turn = dt > 0 ? lerp(e.P.turn || 0, turn / dt, 0.2) : 0;
  }
  function ai(dt) {
    const own = ball.owner, bp = flat(ball.pos), D = st.diff, t = st.clock;
    // Wer jagt den freien Ball?
    let chase0 = null, chase1 = null;
    if (!own && !ball.shot) { let b0 = 1e9, b1 = 1e9; for (const e of st.ents) { if (e.gk || e.ownGk || e.wall && st.setPiece) continue; const d = e.pos.distanceTo(intercept(e)) / e.max; if (e.team === 0 && d < b0 && !(st.head && st.head.e !== e && st.head.e.team === 0)) { b0 = d; chase0 = e; } if (e.team === 1 && d < b1) { b1 = d; chase1 = e; } } }
    if (ball.shot) { const c = closest(bp, opps().filter((o) => o.pos.distanceTo(bp) < 7)); chase1 = c; }
    const presser = own && own.team === 0 ? closest(own.pos, opps()) : null;
    if (own && own.drib) { const Dr = own.drib, od = presser ? presser.pos.distanceTo(own.pos) : 99; // Dribbling endet am Ziel oder wenn ein Gegner kommt
      if (Math.hypot(own.pos.x - Dr.to.x, own.pos.z - Dr.to.z) < 0.7 || t > Dr.until || (od < 2.5 && t > Dr.t0 + 0.3)) stopDrib(own); }
    const hunters = own && own.team === 1 ? mates().slice().sort((a, b) => a.pos.distanceTo(own.pos) - b.pos.distanceTo(own.pos)).slice(0, 2) : [];
    for (const e of st.ents) {
      let tg = null, spd = e.max, look = null; e.P.ready = 0;
      if (e.runup && st.clock < e.runup.until) { // die letzten Schritte zum Ball
        const f = e.runup.dir, r = V(f.z, 0, -f.x), end = ball.pos.clone().addScaledVector(f, ball.nudge ? ball.nudge.v * (e.runup.until - st.clock) : 0).addScaledVector(f, -0.48).addScaledVector(r, 0.16);
        const left = Math.max(0.05, e.runup.until - st.clock); e.vel.set((end.x - e.pos.x) / left, 0, (end.z - e.pos.z) / left).clampLength(0, 6);
        e.face = Math.atan2(f.x, f.z); continue;
      }
      if (e.slideV && e.P.state === 'slide') { e.vel.copy(e.slideV); e.slideV.multiplyScalar(Math.pow(0.12, dt)); continue; } // auf dem Rasen ausrutschen
      if (e.trick && st.clock < e.trick.until) { e.vel.copy(e.trick.dir).multiplyScalar(e.trick.v); e.face = e.trick.face; continue; } // Trick mit Ball
      if (e.P.busy() && e.P.state !== 'header') { e.vel.multiplyScalar(Math.pow(e.P.state === 'stumble' ? 0.3 : 0.04, dt)); continue; }
      if (e === own) {
        if (e.team === 1) { const ch = closest(e.pos, mates()); const away = ch ? flat(e.pos.clone().sub(ch.pos)).normalize() : V(); tg = e.pos.clone().add(V(away.x * 3 + Math.sin(t * 1.3 + e.home.x) * 2, 0, 7)); spd = 3.8 + D * 1.4; }
        else if (e.drib) { tg = e.drib.to.clone(); spd = e.max * 0.82; }
        else if (!st.setPiece && !st.pend && e.pos.z > 13 && (!presser || presser.pos.distanceTo(e.pos) > 3.5)) { tg = e.pos.clone().add(flat(V(-e.pos.x, 0, -e.pos.z)).normalize().multiplyScalar(2)); spd = 2.2; look = V(0, 0, 0); }
        else { tg = e.pos.clone(); look = V(e.pos.x * 0.3, 0, 0); }
      } else if (e.gk) {
        const out = !own && !ball.shot && bp.z < 7 && Math.abs(bp.x) < 10 && ball.pos.y < 1.4 && t - (st.parryT ?? -9) > 0.9;
        if (out) { tg = intercept(e); spd = 6.2; }
        else {
          const ang = Math.atan2(bp.x, Math.max(1, bp.z)), r = clamp(0.6 + 1.6 * (1 - bp.z / 35), 0.6, 2.2);
          tg = V(Math.sin(ang) * r, 0, Math.max(0.5, Math.cos(ang) * r)); look = bp; spd = 4;
          if (ball.shot && e.guess && !e.dived) { tg.x = clamp(lerp(e.pos.x, e.guess.x, 0.6), -3, 3); spd = 4.5; }
        }
      } else if (e.shape && e !== chase0 && e !== chase1 && st.receiver !== e && !hunters.includes(e) && e !== presser) {
        const sh = flat(ball.pos).sub(st.b0); tg = V(clamp(e.home.x + sh.x * 0.35, -32, 32), 0, clamp(e.home.z + sh.z * 0.6, e.ownGk ? FL - 6 : 2, e.ownGk ? FL - 0.6 : FL - 3));
        if (e.ownGk) tg.x = clamp(ball.pos.x * 0.1, -2.5, 2.5); spd = 4.2; look = bp; e.P.ready = st.setPiece ? 0.5 : 0;
      } else if (st.setPiece) {
        tg = e.home.clone(); look = bp; e.P.ready = e.wall ? 1 : 0.5; spd = 3;
        if (e.team === 0 && !e.me) tg.x += Math.sin(t * 1.5 + e.home.z) * 0.8;
      } else if (e.team === 0) {
        if (st.head && st.head.e === e) { tg = st.head.spot; spd = e.max; look = V(0, 0, 0); }
        else if (st.receiver === e || e === chase0) { tg = intercept(e); spd = e.max; }
        else if (own && own.team === 1) { if (hunters.includes(e)) { tg = own.pos.clone(); spd = e.max + 0.4; } else { tg = e.home.clone().lerp(own.pos, 0.3); spd = 4; } }
        else if (e.run) { tg = e.run.to; spd = e.max * 0.95; look = bp; if (Math.hypot(e.pos.x - e.run.to.x, e.pos.z - e.run.to.z) < 0.7) e.run = null; } // Lauf in die Tiefe
        else { // Freilaufen
          const ref = own ? own.pos : bp, z = clamp(Math.min(ref.z - 3 + Math.sin(t * 0.8 + e.home.x) * 3, e.home.z), 6.5, 45);
          tg = V(clamp(lerp(e.lane ?? e.home.x, ref.x, 0.2) + Math.sin(t * 0.6 + e.home.z) * 2.5, -26, 26), 0, z); spd = 4.2; look = bp;
        }
      } else { // Gegner
        if (e === chase1) { tg = ball.shot ? bp : intercept(e); spd = e.max; }
        else if (own && own.team === 0) {
          if (e === presser) { const gap = flat(own.pos.clone().sub(e.pos)); tg = own.pos.clone().addScaledVector(gap.normalize(), -0.5); spd = 2.4 + D * 2.6 + Math.min(2, t * 0.15); look = own.pos; e.P.ready = 0.6; }
          else { // Manndeckung, torseitig
            const free = mates().filter((m) => m !== own); const m = closest(e.home, free) || own;
            tg = flat(m.pos).add(flat(V(-m.pos.x, 0, -m.pos.z)).normalize().multiplyScalar(1.4)).lerp(e.home, 0.25); spd = 3.8 + D * 1.6; look = bp; e.P.ready = 0.5;
          }
        } else if (own && own.team === 1) { tg = e.home.clone().add(V(0, 0, 8)); spd = 3.5; }
        else { tg = e.home.clone().lerp(bp, 0.3); spd = 3.6; look = bp; }
      }
      if (tg) steer(e, tg, spd, dt, look); else e.vel.multiplyScalar(0.8);
    }
    // Abstand halten
    const E = st.ents;
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
      const a = E[i], b = E[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.75 && d > 1e-4) { const f = (0.75 - d) * 3; a.vel.x -= dx / d * f; a.vel.z -= dz / d * f; b.vel.x += dx / d * f; b.vel.z += dz / d * f; }
    }
  }
  function pressure(dt) {
    const own = ball.owner; if (!own) return;
    if (own.team === 0 && !st.setPiece && !st.pend) {
      const o = closest(own.pos, opps()); if (!o) return;
      if (o.pos.distanceTo(own.pos) < 1.0) { st.press += dt; if (st.press > 0.55 - st.diff * 0.15) { o.P.act('tackle'); sfx.save(); vib(50); H('onBanner', 'Ball verloren'); own.P.act('jump'); take(o); } }
      else st.press = Math.max(0, st.press - dt * 0.5);
      H('onPress', st.press / 0.55);
    } else if (own.team === 1) {
      st.oppHold += dt; H('onOppHold', st.oppHold / 4);
      { const c0 = closest(own.pos, mates()); if (c0 && !own.tricked && c0.pos.distanceTo(own.pos) < 2.6 && !st.tackle && Math.random() < dt * 0.12) own.tricked = trick(own); }
      const c = closest(own.pos, mates().filter((m) => !m.P.busy())), dist = c ? c.pos.distanceTo(own.pos) : 99;
      const slide = dist > 1.5 && dist < 3.2, poke = dist < 1.3;
      if (c && (slide || poke) && !st.tackle && Math.random() < dt * (slide ? 1.6 : 2.4)) {
        // Grätsche: der Verteidiger rutscht auf den Ball zu; Spitzeln: Bein in den Ball. Der Ball springt erst beim Kontakt weg.
        const aim = own.pos.clone().addScaledVector(own.vel, slide ? 0.3 : 0.1), d = flat(aim.clone().sub(c.pos)).normalize();
        faceTo(c, aim); c.P.act(slide ? 'slide' : 'tackle'); if (slide) { c.slideV = d.clone().multiplyScalar(Math.min(7.5, dist / 0.32)); sched(0.15, () => spawnFx('grass', c.pos.clone().setY(0.02), d, 16, 3)); }
        st.tackle = true; sfx.save();
        sched(slide ? 0.3 : 0.18, () => {
          st.tackle = false; c.slideV = null;
          if (ball.owner !== own || c.pos.distanceTo(own.pos) > 1.6) return; // ins Leere gegrätscht
          ball.owner = null; ball.pos.y = BR; ball.vel.set(d.x * rnd(2.5, 4.5) + rnd(-1.5, 1.5), rnd(0.3, 1.6), d.z * rnd(2.5, 4.5) - 1.5);
          ball.last = own; ball.lastT = st.clock - 1; own.P.act('stumble'); own.vel.multiplyScalar(0.4);
          H('onBanner', 'Zurückerobert!'); setPoss(-1); sfx.pass(); vib(30); st.oppHold = 0; H('onOppHold', 0);
        });
      }
      if (st.oppHold > 4) end('lost', 'Ballverlust');
    }
  }

  /* ---------- Physik ---------- */
  const kp = { a: V(), b: V(), c: V() };
  function keeperShape() { // Körperachse des Torwarts: Füße bis Hände
    const k = st.keeper; if (!k) return null;
    const h0 = k.P.hands[0].getWorldPosition(V()), h1 = k.P.hands[1].getWorldPosition(V());
    kp.a.copy(k.P.body.localToWorld(V(0, 0.25, 0))); kp.b.copy(h0).add(h1).multiplyScalar(0.5); kp.c.copy(k.P.headObj.getWorldPosition(V()));
    return { foot: kp.a, hands: kp.b, head: kp.c, h0, h1 };
  }
  function physics(dt) {
    if (ball.owner) {
      const e = ball.owner, sp = Math.hypot(e.vel.x, e.vel.z);
      if (ball.nudge) { if (st.clock < ball.nudge.until) ball.pos.addScaledVector(ball.nudge.dir, ball.nudge.v * dt); ball.pos.y = BR; rollBall(ball.nudge.dir.x * ball.nudge.v, ball.nudge.dir.z * ball.nudge.v, dt); return; }
      if (st.setPiece) { ball.pos.y = BR; return; }
      const old = ball.pos.clone(); placeBall(e, sp);
      if (ball.recv > 0) { ball.recv -= dt; tmpB.copy(ball.pos); ball.pos.copy(old).lerp(tmpB, 1 - Math.exp(-dt * 14)); }
      if (dt > 0) rollBall((ball.pos.x - old.x) / dt, (ball.pos.z - old.z) / dt, dt);
      return;
    }
    const n = 5, h = dt / n, ks = st.phase === 'play' && ball.pos.z < 6 ? keeperShape() : null;
    for (let i = 0; i < n; i++) {
      const pz = ball.pos.z;
      if (ball.path) pathStep(h);
      else { if (ball.spinT > 0) { ball.vel.addScaledVector(ball.spin, h); ball.spinT -= h; } const vy0 = ball.vel.y; stepBall(ball.pos, ball.vel, h);
        if (vy0 < -2.5 && ball.vel.y > 0 && ball.pos.y <= BR + 0.01) spawnFx(env.wet ? 'water' : 'dust', ball.pos.clone().setY(0.02), flat(ball.vel.clone()).normalize(), env.wet ? 10 : Math.min(8, -vy0), 1.4); }
      if (st.phase !== 'play') { netClamp(); continue; }
      if (pz >= 0 && ball.pos.z < 0) {
        const ax = Math.abs(ball.pos.x);
        if (Math.abs(ax - GW / 2 - 0.06) < 0.17 && ball.pos.y < GH + 0.1) { ball.pos.z = 0.05; ball.vel.z *= -0.55; ball.vel.x = -Math.sign(ball.pos.x) * Math.abs(ball.vel.x) * 0.6; ball.spinT = 0; sfx.post(); vib(40); H('onBanner', 'Pfosten!'); ball.shot = false; }
        else if (Math.abs(ball.pos.y - GH - 0.03) < 0.17 && ax < GW / 2 + 0.1) { ball.pos.z = 0.05; ball.vel.z *= -0.5; ball.vel.y = -Math.abs(ball.vel.y) * 0.4 - 1; ball.spinT = 0; sfx.post(); vib(40); H('onBanner', 'Latte!'); ball.shot = false; }
        else if (ax < GW / 2 && ball.pos.y < GH) { if (st.star && st.star.bonus === 'goal' && ball.last && ball.last.team === 0 && Math.hypot(ball.pos.x - st.star.gx, ball.pos.y - st.star.gy) < 0.95) gotStar('bonus'); st.goalBy = ball.last && ball.last.team === 0 ? ball.last : null; st.inNet = true; sfx.net(); end(st.goalBy ? 'goal' : 'out', st.goalBy ? 'Tor!' : 'Daneben'); }
        else end('out', ball.last && ball.last.team === 0 ? 'Daneben' : 'Aus');
        continue;
      }
      if (Math.abs(ball.pos.x) > 34.2 || ball.pos.z > FL + 0.2) { end('out', 'Aus'); continue; }
      if (st.star && st.star.bonus === 'field' && !st.starGot.bonus && !ball.shot && ball.last && ball.last.team === 0 && Math.hypot(ball.pos.x - st.star.fx, ball.pos.z - st.star.fz) < 1.5) gotStar('bonus');
      if (ks && contactKeeper(ks)) { ball.path = null; pathMesh.visible = false; continue; }
      if (contactPlayers()) { ball.path = null; pathMesh.visible = false; continue; }
    }
  }
  function netClamp() { if (st.inNet && ball.pos.z > -0.2) { ball.pos.z = -0.2; ball.vel.z = -Math.abs(ball.vel.z) * 0.3; ball.vel.x *= 0.6; } if (ball.pos.z < -1.75 && Math.abs(ball.pos.x) < GW / 2 + 0.2) { if (ball.vel.z < -2 && (!netHit || netHit.t > 0.25)) netHit = { x: ball.pos.x, y: ball.pos.y, t: 0, amp: clamp(-ball.vel.z * 0.03, 0.1, 0.6) }; ball.pos.z = -1.75; ball.vel.z *= -0.12; ball.vel.x *= 0.5; ball.vel.y *= 0.6; } if (ball.pos.z < 0 && ball.pos.y > GH - 0.1 && Math.abs(ball.pos.x) < GW / 2) { ball.pos.y = GH - 0.1; ball.vel.y = -Math.abs(ball.vel.y) * 0.3; } }
  function contactKeeper(ks) {
    const k = st.keeper, bp = ball.pos; if (ball.last === k && st.clock - ball.lastT < 0.4) return false;
    const d = Math.min(segDist(bp, ks.foot, ks.hands) - 0.22, ks.h0.distanceTo(bp) - 0.2, ks.h1.distanceTo(bp) - 0.2, segDist(bp, ks.foot, ks.head) - 0.28);
    if (d > BR) return false;
    const sp = ball.vel.length(), chest = segDist(bp, ks.foot, ks.head) < 0.45 && bp.y > 0.35 && bp.y < 1.8;
    if ((chest && sp < 14 + k.skill * 7) || sp < 7.5 || (k.P.state === 'dive' && sp < 8 + k.skill * 8 && Math.random() < 0.2 + k.skill * 0.3)) { if (k.P.state !== 'dive') k.P.act('catch'); sfx.save(); vib(40); H('onBanner', 'Gehalten!'); take(k); return true; }
    const s = Math.sign(bp.x - k.pos.x || rnd(-1, 1)); ball.vel.set(s * rnd(1.5, 5.5), rnd(1.8, 4.2), rnd(6, 11)); ball.spinT = 0; ball.shot = false; ball.last = k; ball.lastT = st.clock; st.parryT = st.clock; // Abpraller ins Feld: nachsetzen!
    sfx.save(); vib(40); H('onBanner', 'Pariert!'); return true;
  }
  function contactPlayers() {
    const bp = ball.pos, sp = ball.vel.length();
    for (const e of st.ents) {
      if (e.gk || (e === ball.last && st.clock - ball.lastT < 0.35)) continue;
      const dxz = Math.hypot(e.pos.x - bp.x, e.pos.z - bp.z);
      if (st.head && st.head.e === e) { if (st.head.kind === 'volley') { if (dxz < 1.35 && bp.y > 0.2 && bp.y < 1.7) { st.goalBy = e; volley(e, st.head.aim); return true; } } else if (dxz < 1.15 && bp.y > 0.9 && bp.y < 3.1) { st.goalBy = e; header(e, st.head.aim); return true; } continue; }
      const jump = e.P.state === 'jump' || e.P.state === 'header', top = jump ? 2.4 : 1.9;
      if (e.team === 1) {
        if (dxz > 0.5 || bp.y > top) continue;
        if (sp < 15 && bp.y < 0.9) { take(e); e.P.act('block'); sfx.pass(); return true; }
        const away = flat(bp.clone().sub(e.pos)).normalize(); ball.vel.set(away.x * sp * 0.25 + rnd(-2, 2), rnd(1, 4), Math.abs(away.z) * sp * 0.25 + rnd(2, 5)); ball.spinT = 0;
        if (ball.shot) H('onBanner', 'Geblockt'); ball.shot = false; ball.last = e; ball.lastT = st.clock; sfx.save(); vib(20); return true;
      } else {
        if (ball.shot || dxz > 0.6 || bp.y > 1.0) continue;
        if (sp < 24 || st.receiver === e) { take(e); return true; }
      }
    }
    return false;
  }

  /* ---------- Schleife ---------- */
  let last = performance.now(), menuA = 0; const frus = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(V(), 2.2);
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; if (st.idle) return; perfFrame(raw); st.t += dt; cu.uTime.value = st.t; cu.uCheer.value *= Math.pow(0.6, dt);
    ads.forEach((t) => (t.offset.x = (t.offset.x + dt * 0.03) % 1));
    if (path && st.mode === 'play') { const h = (performance.now() - holdT) / 1000; // gezogene Linie verblasst beim Festhalten und gilt nach 3 s nicht mehr
      if (h > 1) trail.style.opacity = Math.max(0, 1 - (h - 1) / 2);
      if (h >= 3) { path = null; aimRing.visible = false; trailA = 0; ctx.clearRect(0, 0, trail.width, trail.height); trail.style.opacity = 1; rearm = true; vib(25); sfx.click(); H('onBanner', 'Linie verworfen'); } }
    if (trailA > 0) { trailA -= dt * 4; trail.style.opacity = Math.max(0, trailA); if (trailA <= 0) { ctx.clearRect(0, 0, trail.width, trail.height); trail.style.opacity = 1; } }
    if (st.mode === 'locker') { H('locker', dt); return; }
    if (st.mode === 'play') {
      // Kopfball-Fenster mit Zeitlupe
      let want = 1;
      if (st.head && st.phase === 'play') {
        const left = st.head.at - st.clock, e = st.head.e;
        if (left < 1.1 && !st.head.aim) { want = 0.3; if (!st.headOn) { st.headOn = true; H('onHeadWindow', true, st.head.kind); } }
        if (!st.head.jumped && st.head.kind === 'volley' && left < 0.4) { st.head.jumped = true; e.P.act('volley', { kickFoot: Math.sign(e.pos.x - ball.pos.x) || 1 }); }
        if (!st.head.jumped && st.head.kind !== 'volley' && left < 0.46) { st.head.jumped = true; e.P.act('header', { height: (st.perk === 'head' ? 0.72 : 0.52) + A.head * 0.18, side: Math.sign(-e.pos.x) || 1 }); }
        if (left < -0.5) { st.head = null; }
      }
      if (!st.head && st.headOn) { st.headOn = false; H('onHeadWindow', false); }
      // Zeitlupe, wenn ein Schuss knapp vor dem Tor ist
      if (st.phase === 'play' && ball.shot && !ball.owner && ball.last && ball.last.team === 0 && ball.vel.z < -4 && ball.pos.z > 0.15 && ball.pos.z < 6.5 && Math.abs(ball.pos.x + ball.vel.x * ball.pos.z / -ball.vel.z) < 5.5) want = Math.min(want, 0.36);
      if (st.phase === 'play' && !st.cine && ball.shot && ball.lk && !ball.owner && ball.last && ball.last.team === 0 && ball.vel.z < -4 && ball.pos.z < 9) st.cine = { t: 0, side: -Math.sign(ball.vel.x || 1), snap: true };
      if (st.cine) { st.cine.t += dt; if ((!ball.shot && st.phase === 'play') || st.cine.t > 3.2 || (st.phase === 'end' && st.endT > 0.7) || st.replay) st.cine = null; else if (st.phase === 'play') want = Math.min(want, ball.pos.z < 8 ? 0.27 : 0.55); }
      st.slow = lerp(st.slow, want, 1 - Math.pow(0.001, dt));
      const paused = st.phase === 'play' && myBall() && !st.pend && !st.head && !(ball.recv > 0) && !ball.owner.drib && !st.replay;
      if (paused !== st.paused) { st.paused = paused; if (!paused) { endLook(); runMeshes.forEach((m) => (m.visible = false)); } else { takeSnap(); planRuns(); } H('onPause', paused); }
      const gdt = paused ? 0 : dt * st.slow;
      if ((st.tensT = (st.tensT || 0) - dt) < 0) { st.tensT = 0.5; sfx.tension(st.phase === 'play' ? clamp(1.15 - ball.pos.z / 35, 0, 1) : 0); }
      if (st.phase === 'play' && !paused) {
        st.clock += gdt;
        if (st.acts.length) st.acts = st.acts.filter((a) => (st.clock >= a.at ? (a.fn(), false) : true));
        if (st.pend && st.clock >= st.pend.at) { const p = st.pend; st.pend = null; if (ball.owner === p.e) { p.fn(); if (!p.e.trick) st.setPiece = false; } }
        ai(gdt); pressure(gdt);
        const k = st.keeper;
        if (k && ball.shot && !k.dived && st.clock >= k.diveAt) {
          k.dived = true; const dx = k.guess.x - k.pos.x, adx = Math.abs(dx);
          if (adx > 0.7 || k.guess.y > 2.0) k.P.act('dive', { side: Math.sign(dx) || 1, reach: clamp(adx - 1.1, 0.15, 0.9 + k.skill * 0.7), height: clamp((k.guess.y - 0.15) / 2.0, 0.1, 1) });
          else k.P.act('catch');
        }
        if (st.clock > 40) end('lost', 'Zeit abgelaufen');
      } else if (!st.replay) { st.endT += dt; celebrate(dt); if (st.endKind === 'goal' && !st.replayFin && st.endT > (st.cel && st.cel.started ? st.cel.t0 + 2.5 : 4)) startReplay(); }
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pm);
      if (st.replay) replayStep(dt); else {
      for (const e of st.ents) {
        e.pos.addScaledVector(e.vel, gdt); e.pos.x = clamp(e.pos.x, -36, 36); e.pos.z = clamp(e.pos.z, e.gk ? 0.2 : 0.6, FL - 0.3); e.P.root.rotation.y = e.face;
        sph.center.set(e.pos.x, 1, e.pos.z); const vis = e.gk || e === ball.owner || frus.intersectsSphere(sph);
        e.P.root.visible = vis;
        if (vis) { const la = Math.atan2(ball.pos.x - e.pos.x, ball.pos.z - e.pos.z) - e.face; e.P.lookYaw = clamp(Math.atan2(Math.sin(la), Math.cos(la)), -1.1, 1.1); e.P.update(paused ? dt : gdt + Math.min(0.1, e.skip || 0), paused ? 0 : Math.hypot(e.vel.x, e.vel.z)); e.skip = 0; } else e.skip = (e.skip || 0) + gdt;
      }
      for (const r of refs) { // Schiri hält Abstand diagonal zum Ball, Linienrichter laufen auf Höhe des Balls mit
        const bp = ball.pos, tg = r.k === 'ref' ? V(clamp(bp.x + 9 * (bp.x > 0 ? -1 : 1), -30, 30), 0, clamp(bp.z + 7, 3, FL - 3)) : V(r.side * 34.8, 0, clamp(r.side > 0 ? Math.min(bp.z, FL / 2) : Math.max(bp.z, FL / 2), 1, FL - 1));
        const d = flat(tg.sub(r.pos)), dist = d.length(), want = dist > 0.5 ? d.multiplyScalar(Math.min(6, dist * 1.2) / dist) : V(), acc = 7 * gdt, dv = want.sub(r.vel), m = dv.length(); if (m > acc) dv.multiplyScalar(acc / m);
        r.vel.add(dv); r.pos.addScaledVector(r.vel, gdt); r.face = r.vel.length() > 1 ? Math.atan2(r.vel.x, r.vel.z) : Math.atan2(bp.x - r.pos.x, bp.z - r.pos.z); r.P.root.rotation.y = r.face;
        sph.center.set(r.pos.x, 1, r.pos.z); const vis = frus.intersectsSphere(sph); r.P.root.visible = vis; if (vis) r.P.update(paused ? dt : gdt, paused ? 0 : r.vel.length());
      }
      physics(gdt);
      if (st.receiver && (st.receiver.recvT -= gdt) < 0) st.receiver = null;
      recFrame(gdt); }
    } else st.ents.forEach((e) => e.P.update(dt, 0));
    envFrame(dt);
    // Darstellung
    if (st.mode === 'play' && !st.replay) starsFrame(dt); else [sOver, sGoal, sField, sFieldRing].forEach((m) => (m.visible = false));
    ballM.position.copy(ball.pos); ballShadow.position.set(ball.pos.x, 0.015, ball.pos.z); ballShadow.scale.setScalar(1 + ball.pos.y * 0.3); ballShadow.material.opacity = 0.35 / (1 + ball.pos.y);
    if (ball.owner && dt > 0) { const vx = (ball.pos.x - ballPrev.x) / dt, vz = (ball.pos.z - ballPrev.z) / dt; if (Math.hypot(vx, vz) < 30) rollBall(vx, vz, dt); }
    ballPrev.copy(ball.pos);
    { const sp = ball.vel.length(); blurM.visible = !ball.owner && sp > 15 && st.mode === 'play' && !st.paused && !st.replay;
      if (blurM.visible) { const d = ball.vel.clone().normalize(); blurM.quaternion.setFromUnitVectors(V(0, 0, 1), d); blurM.scale.set(0.98, 0.98, 1 + (sp - 15) * 0.09); blurM.position.copy(ball.pos).addScaledVector(d, -BR * blurM.scale.z * 0.9); blurM.material.opacity = Math.min(0.32, (sp - 15) * 0.03); } }
    fxFrame(st.paused ? 0 : dt * st.slow);
    { const sp = ball.vel.length(), on = !ball.owner && sp > 13 && st.mode === 'play' && !st.paused; trailH.unshift(ball.pos.clone()); trailH.length = Math.min(trailH.length, TRAIL);
      trailM.forEach((m, i) => { const q = trailH[i * 2 + 2]; m.visible = on && !!q; if (m.visible) { m.position.copy(q); m.scale.setScalar(1 - i / TRAIL); m.material.opacity = 0.22 * (1 - i / TRAIL) * Math.min(1, (sp - 13) / 8); } }); }
    if (!ball.owner) {
      const v = ball.vel, gdtR = st.paused ? 0 : dt * st.slow;
      if (ball.pos.y <= BR + 0.01) { rollBall(v.x, v.z, gdtR); ball.rotW = 0; }
      else if (ball.rotW) { qR.setFromAxisAngle(ball.rotAx, ball.rotW * gdtR); ballM.quaternion.premultiply(qR); ball.rotW *= Math.pow(0.85, gdtR); }
    }
    ownRing.visible = st.mode === 'play' && st.phase === 'play' && myBall(); if (ownRing.visible) ownRing.position.set(ball.owner.pos.x, 0.02, ball.owner.pos.z);
    zoneRing.visible = ownRing.visible && !st.pend && !path && !ball.owner.drib; if (zoneRing.visible) { zoneRing.position.set(ball.owner.pos.x, 0.021, ball.owner.pos.z); zoneRing.material.opacity = 0.28 + 0.1 * Math.sin(st.t * 3); }
    spotRing.visible = !!(st.head && st.mode === 'play'); if (spotRing.visible) { spotRing.position.set(st.head.spot.x, 0.03, st.head.spot.z); spotRing.scale.setScalar(1 + Math.sin(st.t * 10) * 0.12); }
    { const press = st.inNet && ball.pos.z < -1.45 && Math.abs(ball.pos.x) < GW / 2 ? 0.1 : 0; // ruhender Ball drückt das Netz leicht nach hinten
      if (netHit || press || netDirty) { const a = netBack.geometry.attributes.position, amp = netHit ? Math.exp(-netHit.t * 3) * netHit.amp : 0; if (netHit) netHit.t += dt;
        for (let i = 0; i < a.count; i++) { const x = netBase[i * 3], y = netBase[i * 3 + 1] + 1.12, d = netHit ? Math.hypot(x - netHit.x, y - netHit.y) : 9, dp = Math.hypot(x - ball.pos.x, y - ball.pos.y);
          a.setZ(i, netBase[i * 3 + 2] - amp * Math.exp(-d * d * 0.9) * Math.cos(netHit ? netHit.t * 13 : 0) - press * Math.exp(-dp * dp * 6)); }
        a.needsUpdate = true; netDirty = !!(netHit || press); if (netHit && netHit.t > 2) netHit = null; } }
    if (conf.visible) { confT -= dt; cp.forEach((c, i) => { c.v.y -= 9 * dt; c.v.multiplyScalar(0.985); c.p.addScaledVector(c.v, dt); c.r.set(st.t * 5 + c.s, st.t * 3 + c.s, 0); m4.makeRotationFromEuler(c.r); m4.setPosition(c.p); conf.setMatrixAt(i, m4); }); conf.instanceMatrix.needsUpdate = true; if (confT <= 0) conf.visible = false; }
    // Kamera
    if (st.mode === 'menu') { menuA += dt * 0.08; st.camP.set(Math.sin(menuA) * 6 + 2.4, 1.9 + Math.sin(menuA * 0.7) * 0.25, 15.5 + Math.cos(menuA) * 1.5); st.camT.set(0, 1.05, 12); }
    else {
      focusTarget(focT); foc.lerp(focT, 1 - Math.exp(-dt * (st.head ? 5 : ball.owner ? 4.5 : 3.2))); camFor(tmp);
      if (st.phase === 'end' && st.goalBy && st.endT > 0.6) { const s = st.goalBy; tmp.p.set(s.pos.x + 2.6, 1.9, s.pos.z + 4.2); tmp.t.set(s.pos.x, 1.1, s.pos.z); }
      if (st.intro && st.mode === 'play') { // Kameraflug über das Stadion zum Anstoß
        const I = st.intro; I.t += dt; const k = Math.min(1, I.t / I.d), e = 1 - Math.pow(1 - k, 3), a = (1 - e) * 1.5, dx = tmp.p.x - tmp.t.x, dz = tmp.p.z - tmp.t.z, c = Math.cos(a), s = Math.sin(a), sc = 1 + (1 - e) * 1.4;
        tmp.p.set(tmp.t.x + (dx * c - dz * s) * sc, tmp.p.y + (1 - e) * 20, tmp.t.z + (dx * s + dz * c) * sc); tmp.t.y += (1 - e) * 2;
        if (k >= 1) st.intro = null; }
      if (st.cine && !st.replay) { const b = ball.pos, c = st.cine; tmp.p.set(c.side * clamp(7.5 + b.z * 0.25, 7.5, 10), clamp(b.y * 0.5 + 0.7, 0.8, 1.9), Math.max(2.6, b.z * 0.55 + 2.2)); tmp.t.set(b.x * 0.6, clamp(b.y, 0.6, 2.1), Math.max(-0.5, b.z - 2)); }
      if (st.replay) { const b = ball.pos, R = st.replay; tmp.p.set(clamp(b.x * 0.45, -5, 5) + R.side * 4.8, 1.75, -5.6); tmp.t.set(b.x * 0.8, clamp(b.y, 0.6, 2.2), Math.max(0.5, b.z * 0.85)); }
      const k = (st.replay && st.replay.snap) || (st.cine && st.cine.snap && !st.replay) || st.intro ? 1 : st.cine && !st.replay ? 1 - Math.exp(-dt * 9) : st.replay ? 1 - Math.exp(-dt * 7) : st.look ? 1 - Math.exp(-dt * 18) : 1 - Math.exp(-dt * 5); if (st.replay) st.replay.snap = false; if (st.cine) st.cine.snap = false; st.camP.lerp(tmp.p, k); st.camT.lerp(tmp.t, k);
    }
    st.camP.x = clamp(st.camP.x, -38, 38); st.camP.z = clamp(st.camP.z, -6.5, FL + 6.5); st.camP.y = Math.max(0.9, st.camP.y);
    cam.position.copy(st.camP); cam.lookAt(st.camT);
    sun.target.position.set(st.camT.x, 0, st.camT.z); sun.position.set(st.camT.x + env.sun[2], env.sun[3], st.camT.z + env.sun[4]);
    fxPost.render(scene, cam);
  }

  function menuScene(look, kit, number, captain, name) {
    clear(); buildStadium('arena'); setEnv('nacht'); sfx.atmos(false); st.mode = 'menu'; st.phase = 'menu'; ball.owner = null; setBall(look.ball);
    const me = ent(makePlayer({ look, kit }), 0, 12, 0); me.face = Math.PI * 0.82; me.P.root.rotation.y = me.face; me.P.setNumber(number ?? 10, name); me.P.setCaptain(captain);
    ball.pos.set(0.38, BR, 12.35); ball.vel.set(0, 0, 0);
    const k = ent(makePlayer({ keeper: true, look: randomLook(), kit: GK_KIT }), 0, 0.6, 1, { gk: true }); k.face = 0; k.P.root.rotation.y = 0;
  }
  // Automatische Qualität: misst die Bildrate und passt Auflösung, Bloom, Kantenglättung und Schatten an
  const QL = [{ pr: 1, bloom: false, ms: 2, sh: 1024 }, { pr: 1.25, bloom: true, ms: 2, sh: 1024 }, { pr: 1.5, bloom: true, ms: 4, sh: 2048 }, { pr: 2, bloom: true, ms: 4, sh: 2048 }];
  const QMAX = devicePixelRatio >= 1.9 ? 3 : devicePixelRatio >= 1.4 ? 2 : 1;
  const perf = { acc: 0, n: 0, good: 0, ups: 0, downs: 0, lock: false, pin: false };
  let qi = QMAX;
  function setQuality(i) {
    qi = clamp(i, 0, QMAX); const q = QL[qi]; renderer.setPixelRatio(Math.min(devicePixelRatio, q.pr)); fxPost.bloom = q.bloom; fxPost.setSamples(q.ms);
    if (sun.shadow.mapSize.x !== q.sh) { sun.shadow.mapSize.set(q.sh, q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    resize();
  }
  function perfFrame(raw) {
    if (perf.pin || raw > 0.25 || document.hidden) return; perf.acc += raw; perf.n++;
    if (perf.acc < 1.5) return; const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
    if (avg > 0.026 && qi > 0) { setQuality(qi - 1); perf.downs++; perf.good = 0; if (perf.ups) perf.lock = true; }
    else if (avg < 0.0185 && qi < QMAX && !perf.lock) { if (++perf.good >= 4) { setQuality(qi + 1); perf.ups++; perf.good = 0; } }
    else perf.good = 0;
  }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); { const v = renderer.getDrawingBufferSize(new THREE.Vector2()); fxPost.setSize(v.x, v.y); } cam.aspect = w / h; cam.fov = w / h < 0.7 ? 60 : 46; cam.updateProjectionMatrix(); const pr = Math.min(devicePixelRatio, 2); trail.width = w * pr; trail.height = h * pr; }
  addEventListener('resize', resize); setQuality(qi); renderer.setAnimationLoop(frame);

  return {
    renderer, scene, cam, st, ball, post: fxPost,
    menu: menuScene,
    play(sit, opt) { st.mode = 'play'; load(sit, opt); sfx.whistle(); sfx.atmos(true); },
    pause(on) { renderer.setAnimationLoop(on ? null : frame); last = performance.now(); },
    setMode(m) { st.mode = m; },
    setIdle(on) { st.idle = !!on; },
    quality(i, pin = true) { perf.pin = pin; if (i != null) setQuality(i); return { qi, QMAX, pr: renderer.getPixelRatio(), bloom: fxPost.bloom, perf }; },
    get intro() { return !!st.intro; },
    canAim, rewind, canRewind: () => !!st.snap, prefs,
    afterGoal(fn) { if (st.replayFin || st.endKind !== 'goal') fn(); else st.afterGoal = fn; }, // nach Jubel und Wiederholung
    skipReplay() { if (st.replay) finishReplay(); },
    // für Tests und die Anleitung
    hintTarget() {
      const own = ball.owner, m = mates().filter((x) => x !== own).sort((a, b) => a.pos.z - b.pos.z)[0];
      return { ball: screenOf(ball.pos), mate: m ? screenOf(m.pos.clone().setY(0.9)) : null, goal: screenOf(V(ball.pos.x > 0 ? -2.3 : 2.3, 1.5, 0)), head: !!st.head, mine: myBall(), mateIsMe: m && m.me };
    },
    debug: { trick, pass: (i) => pass(ball.owner, mates().filter((m) => m !== ball.owner)[i || 0]), shoot: (x, y, c = 0, p = 1.5) => shoot(ball.owner, V(x, y, 0), c, p), aim: (x, y) => st.head && (st.head.aim = V(x, y, 0)), dribble: (x, z) => dribble(ball.owner, V(x, 0, z)), cross: (i, x, z) => pass(ball.owner, mates().filter((m) => m !== ball.owner)[i || 0], { at: V(x, 0, z) }), stadium: buildStadium, drag: () => ({ path: path ? path.length : null, hold: Math.round(performance.now() - holdT), rearm, op: trail.style.opacity }), env: setEnv, runs: () => st.ents.filter((e) => e.run).length },
  };
}
