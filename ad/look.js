// The film look on top of the game's own drawing: a night sky, a skyline on every side, soft focus and motion blur.
(function () {
  const T = THREE, V = FILM.view, P = V.post, lin = Surfaces.lin, FAR = 170;
  const R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- night sky ----------
  const sky = FILM.sky = new T.Mesh(new T.SphereGeometry(150, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { A: { value: new T.Color() }, B: { value: new T.Color() }, base: { value: new T.Color() }, t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 A, B, base; uniform float t, k; varying vec3 w; ${Surfaces.NOISE}
      float cloud(vec2 p){ return noise(p) * .5 + noise(p * 2.1 + 3.) * .28 + noise(p * 4.3 + 9.) * .15 + noise(p * 8.9 + 17.) * .07; }
      void main(){ vec3 d = normalize(w); float h = max(d.y, 0.), low = exp(-h * 4.6), side = .5 + .5 * d.x * .7 - .35 * d.z; vec3 glow = mix(A, B, clamp(side, 0., 1.)) * .05 + vec3(.05, .026, .016);
        vec2 q = d.xz / (h + .22); float c = smoothstep(.42, .8, cloud(q * 1.5 + t * .006)); vec3 x = base * .55 + vec3(.0022, .0026, .0062) + glow * low * .95 + glow * c * (.16 + .5 * low);
        vec2 g = vec2(atan(d.z, d.x) * 60., d.y * 74.), i = floor(g), f = fract(g) - .5; float r = hash(i), s = step(.985, r) * smoothstep(.16, .0, length(f - (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .6)); x += s * vec3(.55, .62, .8) * (1. - c) * smoothstep(.1, .5, h) * (.5 + .5 * sin(t * 2. + r * 900.)) * .5;
        gl_FragColor = vec4(x * k, 1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.userData.shared = true; V.scene.add(sky);

  // ---------- the other two sides of the street, and towers far away ----------
  const wall = V.city.wall.clone(); wall.uniforms.N = { value: 10 }; wall.fragmentShader = wall.fragmentShader.replace('uniform vec3 A, B, haze;', 'uniform float N; uniform vec3 A, B, haze;').replace('length(max(-w.xz, 0.))', 'length(max(max(-w.xz, w.xz - N), 0.))');
  const SHOP = ['#ffb066', '#ffd9a0', '#ff8f7a', '#8fd8ff', '#ffc46a', '#ff9ad0'];
  function towers(list) {
    const A = { position: [], normal: [], aU: [], aS: [], aC: [] }, c = new T.Color(), quad = (v, n, u, s, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { A.position.push(...v[i]); A.normal.push(...n); A.aU.push(...u[i]); A.aS.push(...s); A.aC.push(k.r, k.g, k.b); } };
    for (const { x, z, w, d, h, s, shop } of list) {
      const a = -.3, b = a + h, X = x + w, Z = z + d, k = c.set(SHOP[Math.floor(R(s + 40) * 6)]).convertSRGBToLinear(), f = l => [[0, 0], [l, 0], [l, h], [0, h]], o = shop ? 1 : 0;
      quad([[X, a, z], [x, a, z], [x, b, z], [X, b, z]], [0, 0, -1], f(w), [s, w, h, o], k); quad([[x, a, z], [x, a, Z], [x, b, Z], [x, b, z]], [-1, 0, 0], f(d), [s + .37, d, h, o], k);
      quad([[x, a, Z], [X, a, Z], [X, b, Z], [x, b, Z]], [0, 0, 1], f(w), [s + .1, w, h, o], k); quad([[X, a, Z], [X, a, z], [X, b, z], [X, b, Z]], [1, 0, 0], f(d), [s + .47, d, h, o], k); quad([[x, b, Z], [X, b, Z], [X, b, z], [x, b, z]], [0, 1, 0], [[0, 0], [w, 0], [w, d], [0, d]], [s, w, h, d], k);
    }
    const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aU', 2], ['aS', 4], ['aC', 3]]) g.setAttribute(k, new T.Float32BufferAttribute(A[k], n)); return g;
  }
  const build = V.city.build.bind(V.city);
  V.city.build = (n, city, A, B) => {
    build(n, city, A, B); const own = Math.max(0, D.CITIES.findIndex(c => c.name === city.name)), tall = [.75, .8, 1, 1.25, 1.7][own], list = [], u = wall.uniforms, v = V.city.wall.uniforms; let i = own * 91 + 7;
    u.A.value.copy(v.A.value); u.B.value.copy(v.B.value); u.haze.value.copy(v.haze.value).multiplyScalar(1.6); u.N.value = n; sky.material.uniforms.A.value.copy(v.A.value); sky.material.uniforms.B.value.copy(v.B.value); sky.material.uniforms.base.value.copy(lin(city.sky));
    for (const k of [0, 1]) {
      for (let q = -26; q < n + 11; i++) { const w = 3.2 + R(i) * 1.8, h = 3.4 + R(i + 5) * 3; list.push(k ? { x: q, z: n + 12, w: w - .06, d: 4, h, s: i + 300, shop: 1 } : { x: n + 11.3, z: q, w: 4, d: w - .06, h, s: i + 300, shop: 1 }); q += w; } // over the road
      for (let r = 0; r < 4; r++) for (let q = -40; q < n + 60; i++) { const w = 4 + R(i) * 4, away = n + 18 + r * 9 + R(i + 2) * 3, h = (5 + r * 3.4 + Math.pow(R(i + 5), 2) * 17) * tall; list.push(k ? { x: q, z: away, w: w - .3, d: 6, h, s: i + 500 } : { x: away, z: q, w: 6, d: w - .3, h, s: i + 500 }); q += w + R(i + 8) * 2; }
      for (let q = -70; q < 10; i++) { const w = 4 + R(i) * 4, h = (13 + Math.pow(R(i + 5), 2) * 20) * tall, away = -34 - R(i + 2) * 12; list.push(k ? { x: q, z: away, w: w - .3, d: 6, h, s: i + 700 } : { x: away, z: q, w: 6, d: w - .3, h, s: i + 700 }); q += w + 1 + R(i + 8) * 3; } // behind the club
    }
    const mark = LAND[city.name], g = mark && new Models.Builder(); if (mark) mark(g, list); if (g && g.p.length) { const o = g.build(V.city.dull), k = .66; o.castShadow = o.receiveShadow = false; o.scale.setScalar(k); o.position.set(-9.5 * (1 - k), 0, -9.5 * (1 - k)); V.outside.add(o); }
    const m = new T.Mesh(towers(list), wall); m.matrixAutoUpdate = false; V.outside.add(m);
    const [px, pz] = V.city.posts[2]; for (const o of V.outside.children) { if (o.material === V.city.lampGlow && Math.hypot(o.position.x - px, o.position.z - pz) < .1) o.visible = false; if (o.material !== V.city.dull) continue; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (Math.hypot(q.getX(i) - px, q.getZ(i) - pz) < .3) q.setY(i, -60); } // the lamp post on the club's corner stands in the picture
  };
  // One landmark for each city, made of simple shapes, standing behind the club
  const rod = (g, a, b, r, c, f, seg = 6) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), h = new T.CylinderGeometry(r, r, d.length(), seg); h.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()))); h.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); g.add(h, c, f); };
  const LAND = {
    Tokyo(g) { const X = -9.5, Z = -9.5, H = 25, w = y => 4.4 * Math.pow(1 - y / H, 1.75) + .22, L = 15, C = ['#ff5a26', [.1, .5, .5, 0]], W = ['#fff0dc', [.1, .5, .75, 0]], at = (i, y) => [X + [-1, 1, 1, -1][i % 4] * w(y), y, Z + [-1, -1, 1, 1][i % 4] * w(y)]; for (let k = 0; k < L; k++) { const a = H * (1 - Math.pow(1 - k / L, 1.35)), b = H * (1 - Math.pow(1 - (k + 1) / L, 1.35)), c = Math.floor(k / 3) % 2 ? W : C; for (let i = 0; i < 4; i++) { rod(g, at(i, a), at(i, b), .13 - k * .005, ...c); rod(g, at(i, a), at(i + 1, b), .055, ...c); rod(g, at(i + 1, a), at(i, b), .055, ...c); rod(g, at(i, b), at(i + 1, b), .06, ...c); } }
      for (const [y, h, k] of [[8.8, 1.3, 1.28], [17.2, .8, 1.5]]) g.box(w(y) * 2 * k, h, w(y) * 2 * k, X, y, Z, '#2a2024', 'satin').box(w(y) * 2 * k + .06, h * .45, w(y) * 2 * k + .06, X, y + h * .3, Z, '#ffd9a0', 'glow'); rod(g, [X, H - 1, Z], [X, H + 5, Z], .09, ...W); g.ball(.2, .2, .2, X, H + 5, Z, '#ff2a2a', 'hot'); },
    Berlin(g) { const X = -9, Z = -9, S = ['#aab4c4', [.6, .35, .1, 0]]; g.cyl(.42, .95, 21, X, -.3, Z, ...S, { seg: 24 }).ball(2.15, 2.0, 2.15, X, 22.2, Z, '#c3ccd8', [.9, .22, .16, 0], { seg: 32, rows: 20 }).cyl(2.2, 2.2, .3, X, 22.1, Z, '#ffe0a8', 'glow', { seg: 36 }).cyl(2.12, 2.12, .1, X, 21.5, Z, '#ff3a3a', 'glow', { seg: 36 }).cyl(.55, .8, 1.6, X, 24.1, Z, ...S, { seg: 20 }); for (let i = 0; i < 6; i++) g.cyl(.2 - i * .022, .22 - i * .022, 1.5, X, 25.6 + i * 1.5, Z, i % 2 ? '#f2f2f2' : '#ff3636', [.1, .5, .4, 0], { seg: 10 }); g.ball(.2, .2, .2, X, 34.8, Z, '#ff2a2a', 'hot'); for (let i = 1; i < 5; i++) g.cyl(.5 + (5 - i) * .1, .5 + (5 - i) * .1, .06, X, i * 4.4, Z, '#ff3a3a', 'glow', { seg: 20 }); },
    Lisbon(g) { const c = [-11, -11], q = Math.SQRT1_2, P = (s, y, d = 0) => [c[0] + s * q + d * q, y, c[1] - s * q + d * q], C = ['#d8371c', [.1, .5, .38, 0]], D = 8.2, TOP = 18, A = 8.5; for (const s of [-A, A]) { for (const d of [-.8, .8]) rod(g, P(s, -.3, d), P(s, TOP, d), .3, ...C, 4); for (const y of [4, D + 1, 12.6, 15.4, TOP - .3]) rod(g, P(s, y, -.8), P(s, y, .8), .2, ...C, 4); for (const y of [D + 1, 12.6]) { rod(g, P(s, y, -.8), P(s, y + 2.8, .8), .1, ...C, 4); rod(g, P(s, y, .8), P(s, y + 2.8, -.8), .1, ...C, 4); } g.ball(.18, .18, .18, ...P(s, TOP + .4), '#ff2a2a', 'hot'); }
      for (const d of [-.75, .75]) { rod(g, P(-34, D, d), P(34, D, d), .24, ...C, 4); const y = s => { const a = Math.abs(s); return a < A ? D + 1 + (TOP - D - 1) * (a / A) ** 2 : TOP - (TOP - D) * Math.min(1, (a - A) / 15) ** .8; }; for (let s = -23; s < 23; s++) { rod(g, P(s, y(s), d), P(s + 1, y(s + 1), d), .09, ...C, 5); rod(g, P(s, y(s), d), P(s, D, d), .025, ...C, 4); if (d > 0) g.ball(.13, .13, .13, ...P(s, y(s) + .05, d), '#ffd9a0', 'hot', { seg: 6, rows: 5 }); } for (let s = -33; s < 33; s += 1.5) g.ball(.11, .11, .11, ...P(s, D + .5, d), '#ffc27a', 'hot', { seg: 6, rows: 5 }); } },
    Miami(g) { const X = -7.5, Z = -7.5, r = Math.PI / 4, q = Math.SQRT1_2, F = (a, b) => [X + a * q + b * q, Z - a * q + b * q], bx = (w, h, d, a, y, b, c, f) => { const [x, z] = F(a, b); g.box(w, h, d, x, y, z, c, f, { ry: r }); }, W = '#e8d6e4', M = [.05, .5, .1, 0]; bx(9, 9, 3, 0, 0, 0, W, M); bx(5, 12.5, 3.2, 0, 0, .1, W, M); bx(1.5, 17.5, 1.6, 0, 0, 1.3, W, M);
      for (const y of [2.6, 4.6, 6.6, 8.6]) for (const s of [-1, 1]) { bx(2.9, .5, .1, s * 3.1, y, 1.55, '#ffcf8a', [0, 1, .8, 0]); bx(3.2, .08, .5, s * 3.1, y + .7, 1.7, '#ff4fb0', 'hot'); } for (const s of [-1, 1]) { bx(.09, 16, .09, s * .8, 1.2, 2.1, '#28e0ff', 'hot'); bx(.08, 11, .08, s * 2.55, 1.2, 1.72, '#ff4fb0', 'hot'); bx(9.1, .1, .1, 0, 9, 1.5, '#28e0ff', 'hot'); } for (let i = 0; i < 3; i++) bx(2.2 - i * .6, .14, 1.7, 0, 17.6 + i * .45, 1.3, '#ff4fb0', 'hot'); bx(.12, 3, .12, 0, 18.6, 1.3, W, M); },
    'New York'(g, list) { const X = -10, Z = -10; for (const [w, h] of [[8.4, 13], [6.4, 21], [4.6, 27], [3.2, 30.5]]) list.push({ x: -9.6 - w / 3, z: -9.6 - w / 3, w: w * .66, d: w * .66, h: h * .66, s: 902 + w }); for (const [w, y] of [[4.8, 26.6], [3.4, 30.1]]) g.box(w, .16, w, X, y, Z, '#ff5aa8', 'hot'); g.cyl(.9, 1.5, 1.6, X, 30.2, Z, '#d9c8ff', [0, 1, 1.1, 0], { seg: 12 }).cyl(.45, .9, 1.7, X, 31.8, Z, '#c9a8ff', [0, 1, 1.2, 0], { seg: 12 }).cyl(.05, .2, 6, X, 33.5, Z, '#cfd3e0', [.8, .3, .3, 0], { seg: 8 }).ball(.2, .2, .2, X, 39.6, Z, '#ff2a2a', 'hot'); },
  };

  // ---------- softer floor reflections ----------
  P.soften = (a, b) => { const sh = V.r.shadowMap.autoUpdate, B = P.blur.uniforms; V.r.shadowMap.autoUpdate = false; for (const [x, y] of [[.7, .8], [1.1, 1.6], [.8, 2.6], [.5, 1.1]]) { B.t.value = a.texture; B.d.value.set(x / a.width, 0); P.pass(P.blur, b); B.t.value = b.texture; B.d.value.set(0, y / a.height); P.pass(P.blur, a); } V.r.shadowMap.autoUpdate = sh; };

  // ---------- soft focus and motion blur, worked out from the distance of every pixel ----------
  const NAME = 'varying float vZ;', flat = (skin, inst) => new T.ShaderMaterial({ side: T.DoubleSide, skinning: skin, vertexShader: `${NAME}\n#include <common>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nvec4 m = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nm = instanceMatrix * m;\n#endif\nm = modelViewMatrix * m; vZ = -m.z; gl_Position = projectionMatrix * m; }`, fragmentShader: `${NAME} void main(){ gl_FragColor = vec4(vZ, 0., 0., 1.); }` });
  const PLAIN = flat(false), SKIN = flat(true), quad = (f, u) => new T.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const COC = 'uniform sampler2D tZ; uniform float F, K, M; float coc(float z){ return clamp(K * abs(z - F) / max(z, .05), 0., M); }';
  // Reduces the picture and keeps the distance in the fourth channel
  const small = quad(`${COC} uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, u + px * vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.)).rgb, vec3(24.)); gl_FragColor = vec4(c * .25, texture2D(tZ, u).r); }`, { t: { value: null }, tZ: { value: null }, px: { value: new T.Vector2() }, F: { value: 5 }, K: { value: 0 }, M: { value: 0 } });
  const disc = quad(`uniform sampler2D t; uniform float F, K, M; uniform vec2 px; float coc(float z){ return clamp(K * abs(z - F) / max(z, .05), 0., M); }
    void main(){ vec4 c = texture2D(t, u); float z = c.a, me = coc(z), n = 1., r = .9, near = 0.; vec3 s = c.rgb; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
      for (int i = 0; i < 90; i++) { if (r > M) break; vec4 q = texture2D(t, u + vec2(cos(a), sin(a)) * px * r); float w = coc(q.a); if (q.a > z) w = min(w, me * 2.); float m = smoothstep(r - .6, r + .6, w); s += mix(s / n, q.rgb, m); if (q.a < z - .15) near += m; n += 1.; a += 2.39996; r += 1.15 / r; }
      gl_FragColor = vec4(s / n, max(smoothstep(.35, 1.6, me), clamp(near / n * 3., 0., 1.))); }`, { t: { value: null }, px: { value: new T.Vector2() }, F: { value: 5 }, K: { value: 0 }, M: { value: 0 } });
  const tidy = quad('uniform sampler2D t; uniform vec2 px; void main(){ vec4 s = vec4(0.); for (int i = 0; i < 9; i++) s += texture2D(t, u + px * vec2(float(i - (i / 3) * 3) - 1., float(i / 3) - 1.)); gl_FragColor = s / 9.; }', { t: { value: null }, px: { value: new T.Vector2() } }); // smooths the sampling pattern of the soft focus away
  const join = quad(`uniform sampler2D t, tB, tZ; uniform mat4 was; uniform vec3 eye, dx, dy, dz; uniform float shut, soft; uniform vec2 size;
    vec4 pick(vec2 p){ vec3 a = texture2D(t, p).rgb; if (soft > 0.) { vec4 b = texture2D(tB, p); a = mix(a, b.rgb, b.a); } return vec4(min(a, vec3(40.)), 1.); }
    void main(){ vec2 v = vec2(0.); if (shut > 0.) { float z = texture2D(tZ, u).r; vec3 w = eye + (dz + dx * (u.x * 2. - 1.) + dy * (u.y * 2. - 1.)) * z; vec4 q = was * vec4(w, 1.); v = (u - (q.xy / q.w * .5 + .5)) * shut; float l = length(v * size), m = size.y * .05; if (l > m) v *= m / l; }
      float l = length(v * size); if (l < .8) { gl_FragColor = pick(u); return; } float n = min(56., 3. + floor(l * .5)), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec4 s = vec4(0.);
      for (float i = 0.; i < 56.; i++) { if (i >= n) break; s += pick(clamp(u + v * ((i + j) / n - .5), 0., 1.)); } gl_FragColor = vec4(s.rgb / s.a, 1.); }`,
    { t: { value: null }, tB: { value: null }, tZ: { value: null }, was: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, dx: { value: new T.Vector3() }, dy: { value: new T.Vector3() }, dz: { value: new T.Vector3() }, shut: { value: 0 }, soft: { value: 0 }, size: { value: new T.Vector2() } });
  let Z, B1, B2, OUT; const was = new T.Matrix4(); let known = false; FILM.cut = () => { known = false; }; FILM.mark = () => { was.multiplyMatrices(V.cam.projectionMatrix, V.cam.matrixWorldInverse); known = true; }; // mark = this is where the camera was one frame ago
  const sized = FILM.size; FILM.size = (w, h) => {
    sized(w, h); for (const r of [Z, B1, B2, OUT]) if (r) r.dispose(); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, k = Math.max(1, Math.min(w, h) / 560), W = Math.round(w / k), H = Math.round(h / k);
    Z = new T.WebGLRenderTarget(Math.round(w / 2), Math.round(h / 2), { ...o, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); B1 = new T.WebGLRenderTarget(W, H, { ...o, depthBuffer: false }); B2 = new T.WebGLRenderTarget(W, H, { ...o, depthBuffer: false }); OUT = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
  };
  // Draws the distance of everything solid
  function distance() {
    const swap = [], hide = []; V.scene.traverseVisible(o => { if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine) return; const m = [].concat(o.material)[0]; if (o === sky || !o.isMesh || (m.transparent || m.depthWrite === false) && !o.userData.solid) hide.push(o); else swap.push([o, o.material]); });
    for (const o of hide) o.visible = false; for (const [o] of swap) o.material = o.isSkinnedMesh ? SKIN : PLAIN; const bg = V.scene.background, r = V.r, sh = r.shadowMap.needsUpdate; V.scene.background = null; r.shadowMap.needsUpdate = false; r.setClearColor(new T.Color(FAR, 0, 0), 1); r.setRenderTarget(Z); r.clear(); r.render(V.scene, V.cam); r.setClearColor(0, 1); V.scene.background = bg; r.shadowMap.needsUpdate = sh; for (const [o, m] of swap) o.material = m; for (const o of hide) o.visible = true;
  }
  const plain = P.render.bind(P);
  P.render = (t, k) => {
    sky.material.uniforms.t.value = V.t; const { blur = 0, shutter = .5, ex = 1, glow = 1 } = FILM.cam, c = V.cam, vp = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), U = join.uniforms, shut = known ? shutter : 0; k *= glow; P.mix.uniforms.ex.value = ex; if (!blur && !shut) { was.copy(vp); known = true; return plain(t, k); }
    const auto = V.r.shadowMap.autoUpdate; V.r.shadowMap.autoUpdate = false; distance(); const { p, t: q, focus } = FILM.cam, F = focus || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), M = Math.min(B1.width, B1.height) * .034; U.t.value = P.main.texture; U.tZ.value = Z.texture; U.tB.value = B1.texture; U.soft.value = blur ? 1 : 0;
    if (blur) { for (const m of [small, disc]) { m.uniforms.F.value = F; m.uniforms.K.value = blur * Math.min(B1.width, B1.height) * .01; m.uniforms.M.value = M; } small.uniforms.t.value = P.main.texture; small.uniforms.tZ.value = Z.texture; small.uniforms.px.value.set(.25 / B1.width, .25 / B1.height); P.pass(small, B1); disc.uniforms.t.value = B1.texture; disc.uniforms.px.value.set(1 / B1.width, 1 / B1.height); P.pass(disc, B2); tidy.uniforms.t.value = B2.texture; tidy.uniforms.px.value.set(1 / B1.width, 1 / B1.height); P.pass(tidy, B1); }
    const e = c.matrixWorld.elements, y = Math.tan(c.fov * Math.PI / 360) / c.zoom, x = y * c.aspect; U.eye.value.setFromMatrixPosition(c.matrixWorld); U.dx.value.set(e[0], e[1], e[2]).multiplyScalar(x); U.dy.value.set(e[4], e[5], e[6]).multiplyScalar(y); U.dz.value.set(-e[8], -e[9], -e[10]); U.was.value.copy(was); U.shut.value = shut; U.size.value.set(OUT.width, OUT.height);
    P.pass(join, OUT); V.r.shadowMap.autoUpdate = auto; const main = P.main; P.main = OUT; plain(t, k); P.main = main; was.copy(vp); known = true;
  };
  // Grain is added at the very end, not here
  P.mix.uniforms.ex = { value: 1 }; P.mix.uniforms.tint = { value: new T.Vector3(1, 1, 1) }; P.mix.fragmentShader = P.mix.fragmentShader.replace('* .022', '* .006').replace('uniform float time, k;', 'uniform float time, k, ex; uniform vec3 tint;').replace('film(x * 1.15)', 'film(x * 1.15 * ex * tint)'); P.mix.needsUpdate = true;
  const aim = FILM.aim; V.frame = FILM.aim = (...a) => { aim(...a); sky.position.copy(V.cam.position); };
})();
