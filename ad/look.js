// The film look on top of the game's own drawing: houses on every side, soft focus and motion blur.
(function () {
  const T = THREE, V = FILM.view, P = V.post, lin = Surfaces.lin, FAR = 900;
  const R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- night sky ----------
  // The game always looks down, so its sky starts low. The film looks straight ahead: the glow of the town belongs just above the roofs.
  { const m = V.city.sky.material; m.fragmentShader = m.fragmentShader.replace('h = d.y + .42;', 'h = .02 + max(d.y, 0.) * .62;').replace('town * low * .17', 'town * low * .3').replace('h - moon.y) / moon.z', '(h - moon.y - .06) * 1.6) / moon.z'); m.needsUpdate = true; }

  // ---------- the other two sides of the street ----------
  // The game never looks that way, so its city stops at the far kerb. Here a second city, built with the same house shader, stands there turned round.
  const wall = V.city.wall.clone(); wall.uniforms.N = { value: 10 }; wall.fragmentShader = 'uniform float N;\n' + wall.fragmentShader.replace(/cameraPosition/g, '(vec3(N, 0., N) + cameraPosition * vec3(-1., 1., -1.))');
  const build = V.city.build.bind(V.city);
  V.city.build = (n, city, ...o) => {
    const C = V.city; build(n, city, ...o); const own = Math.max(0, D.CITIES.findIndex(c => c.name === city.name)), name = D.CITIES[own].name, tall = [.8, .95, .9, 1.3, 1.5][own], list = [], X = C.X + 5.3 + 2.3 - n, Z = C.Z + 5.3 + 2.3 - n; let i = own * 91 + 7;
    for (const [k, u] of Object.entries(C.wall.uniforms)) { const v = u.value; if (k === 'uLp') wall.uniforms[k].value = v.map(p => p.clone().set(n - p.x, p.y, n - p.z)); else if (v && v.copy) wall.uniforms[k].value.copy(v); else wall.uniforms[k].value = v; } wall.uniforms.t = C.wall.uniforms.t; wall.uniforms.far.value = 60; wall.uniforms.N.value = n; wall.defines.CITY = own; wall.needsUpdate = true;
    const put = (x, z, w, d, h, shop, k, high) => { const b = Facade.style({ x, z, w, d, h, s: i + (shop ? 150 : 250), shop, k, y: 0, lit: high ? 1 : undefined, cover: 1 }, name); list.push(b); return b; }, near = []; C.mark.scale.multiplyScalar({ Lisbon: 1.4, Berlin: 1.5, Miami: 1.2, Tokyo: 1.5 }[name] || 1); // seen from the ground, the landmark must stand out
    for (const side of [0, 1]) { const F = side ? Z : X; for (let q = -46; q < n + 30; i++) { const w = 3 + R(i) * 1.7, d = 3.6, h = (4 + R(i + 5) * 2.6) * Math.max(1, tall * .85); near.push([put(side ? q : -F - d, side ? -F - d : q, side ? w - .06 : d, side ? d : w - .06, h, R(i + 9) > .15, 1.5), side]); q += w; }
      for (let r = 0; r < 4; r++) for (let q = -70; q < n + 60; i++) { const w = 3.4 + R(i) * 2.6, back = -F - 5 - r * 7 - R(i + 2) * 2, h = (6 + r * 3 + Math.pow(R(i + 5), 2) * 15) * tall; put(side ? q : back - 4, side ? back - 4 : q, side ? w - .3 : 4, side ? 4 : w - .3, h, 0, 1.2, 1); q += w + R(i + 8) * 1.6; } }
    const turn = m => { m.rotation.y = Math.PI; m.position.set(n, 0, n); m.castShadow = m.receiveShadow = false; V.outside.add(m); }; turn(new T.Mesh(Facade.geometry(list), wall)); const g = new Models.Builder(); for (const [b, side] of near) if (b.x > -30 && b.z > -30) Roofs.front(g, b, name, side ? 0 : 1); if (g.p.length) turn(g.build(C.dull));
    const [px, pz] = C.posts[2]; for (const o of V.outside.children) { if (o.material === C.lampGlow && Math.hypot(o.position.x - px, o.position.z - pz) < .1) o.visible = false; if (o.material !== C.dull && o.material !== C.leafy || o.rotation.y) continue; const q = o.geometry.attributes.position; for (let j = 0; j < q.count; j++) if (Math.hypot(q.getX(j) - px, q.getZ(j) - pz) < .3) q.setY(j, -60); } // the lamp post on the club's corner stands in the picture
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
    const swap = [], hide = []; V.scene.traverseVisible(o => { if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine) return; const m = [].concat(o.material)[0]; if (o === V.city.sky || !o.isMesh || (m.transparent || m.depthWrite === false) && !o.userData.solid) hide.push(o); else swap.push([o, o.material]); });
    for (const o of hide) o.visible = false; for (const [o] of swap) o.material = o.isSkinnedMesh ? SKIN : PLAIN; const bg = V.scene.background, r = V.r, sh = r.shadowMap.needsUpdate; V.scene.background = null; r.shadowMap.needsUpdate = false; r.setClearColor(new T.Color(FAR, 0, 0), 1); r.setRenderTarget(Z); r.clear(); r.render(V.scene, V.cam); r.setClearColor(0, 1); V.scene.background = bg; r.shadowMap.needsUpdate = sh; for (const [o, m] of swap) o.material = m; for (const o of hide) o.visible = true;
  }
  const plain = P.render.bind(P);
  P.render = (t, k) => {
    const { blur = 0, shutter = .5, ex = 1, glow = 1 } = FILM.cam, c = V.cam, vp = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), U = join.uniforms, shut = known ? shutter : 0; k *= glow; P.mix.uniforms.ex.value = ex; if (!blur && !shut) { was.copy(vp); known = true; return plain(t, k); }
    const auto = V.r.shadowMap.autoUpdate; V.r.shadowMap.autoUpdate = false; distance(); const { p, t: q, focus } = FILM.cam, F = focus || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), M = Math.min(B1.width, B1.height) * .034; U.t.value = P.main.texture; U.tZ.value = Z.texture; U.tB.value = B1.texture; U.soft.value = blur ? 1 : 0;
    if (blur) { for (const m of [small, disc]) { m.uniforms.F.value = F; m.uniforms.K.value = blur * Math.min(B1.width, B1.height) * .01; m.uniforms.M.value = M; } small.uniforms.t.value = P.main.texture; small.uniforms.tZ.value = Z.texture; small.uniforms.px.value.set(.25 / B1.width, .25 / B1.height); P.pass(small, B1); disc.uniforms.t.value = B1.texture; disc.uniforms.px.value.set(1 / B1.width, 1 / B1.height); P.pass(disc, B2); tidy.uniforms.t.value = B2.texture; tidy.uniforms.px.value.set(1 / B1.width, 1 / B1.height); P.pass(tidy, B1); }
    const e = c.matrixWorld.elements, y = Math.tan(c.fov * Math.PI / 360) / c.zoom, x = y * c.aspect; U.eye.value.setFromMatrixPosition(c.matrixWorld); U.dx.value.set(e[0], e[1], e[2]).multiplyScalar(x); U.dy.value.set(e[4], e[5], e[6]).multiplyScalar(y); U.dz.value.set(-e[8], -e[9], -e[10]); U.was.value.copy(was); U.shut.value = shut; U.size.value.set(OUT.width, OUT.height);
    P.pass(join, OUT); V.r.shadowMap.autoUpdate = auto; const main = P.main; P.main = OUT; plain(t, k); P.main = main; was.copy(vp); known = true;
  };
  // Less glow far away from the lights than in the game, so that black stays black, and no mist: the camera would stand in it
  P.mix.fragmentShader = P.mix.fragmentShader.replace('texture2D(c, u).rgb * .5', 'texture2D(c, u).rgb * .4').replace('texture2D(e, u).rgb * .55', 'texture2D(e, u).rgb * .16'); for (const m of V.mist) m.layers.set(2);
  // Grain is added at the very end, not here
  P.mix.uniforms.ex = { value: 1 }; P.mix.uniforms.tint = { value: new T.Vector3(1, 1, 1) }; P.mix.fragmentShader = P.mix.fragmentShader.replace('* .022', '* .006').replace('uniform float time, k, focus;', 'uniform float time, k, focus, ex; uniform vec3 tint;').replace('film(x * 1.18)', 'film(x * 1.18 * ex * tint)'); P.mix.needsUpdate = true;
  const aim = FILM.aim; V.frame = FILM.aim = (...a) => { aim(...a); };
})();
