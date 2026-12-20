// Nachbearbeitung: weiches Leuchten (Bloom) für Flutlicht, Sterne und Konfetti, dazu eine leichte Vignette.
// Die Szene wird in ein HDR-Bild gerendert, helle Stellen werden verkleinert und weichgezeichnet und wieder addiert.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function createPost(renderer) {
  const hdr = { type: THREE.HalfFloatType, depthBuffer: false };
  const scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const A = [new THREE.WebGLRenderTarget(1, 1, hdr), new THREE.WebGLRenderTarget(1, 1, hdr)];
  const B = [new THREE.WebGLRenderTarget(1, 1, hdr), new THREE.WebGLRenderTarget(1, 1, hdr)];
  const qs = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const bright = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, th: { value: 1.05 } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D t; uniform float th; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + 0.7, l), 1.0); }' });
  const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227;
        c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316;
        c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.070;
        gl_FragColor = vec4(c, 1.0); }` });
  const comp = new THREE.ShaderMaterial({ uniforms: { t: { value: scene.texture }, b1: { value: A[0].texture }, b2: { value: B[0].texture }, str: { value: 0.55 }, vig: { value: 0.32 } }, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: true,
    fragmentShader: `uniform sampler2D t; uniform sampler2D b1; uniform sampler2D b2; uniform float str; uniform float vig; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb + (texture2D(b1, vUv).rgb * 0.7 + texture2D(b2, vUv).rgb * 1.0) * str;
        vec2 q = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.25, 0.85, dot(q, q) * 2.2);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, oc); };
  const P = { on: true, bloom: true, strength: 0.55,
    setSamples(n) { if (scene.samples !== n) { scene.samples = n; scene.dispose(); } },
    setSize(w, h) { scene.setSize(w, h); A.forEach((r) => r.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2))); B.forEach((r) => r.setSize(Math.max(1, w >> 3), Math.max(1, h >> 3))); },
    render(sc, cam) {
      if (!P.on) { renderer.setRenderTarget(null); renderer.render(sc, cam); return; }
      renderer.setRenderTarget(scene); renderer.render(sc, cam);
      if (!P.bloom) { comp.uniforms.str.value = 0; pass(comp, null); return; }
      bright.uniforms.t.value = scene.texture; pass(bright, A[0]);
      for (const [R, s] of [[A, 4], [B, 8]]) {
        if (R === B) { blur.uniforms.t.value = A[0].texture; blur.uniforms.d.value.set(0, 0); pass(blur, B[0]); }
        for (let k = 0; k < 2; k++) { const w = R[0].width, h = R[0].height;
          blur.uniforms.t.value = R[0].texture; blur.uniforms.d.value.set(1 / w, 0); pass(blur, R[1]);
          blur.uniforms.t.value = R[1].texture; blur.uniforms.d.value.set(0, 1 / h); pass(blur, R[0]); }
        void s;
      }
      comp.uniforms.str.value = P.strength; pass(comp, null);
    },
  };
  return P;
}
