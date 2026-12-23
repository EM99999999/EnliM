// The city around the club: wet streets, lit buildings, neon signs, lamps, cars and people walking by.
(function (root) {
  const T = THREE, { DOOR_X } = D, { Builder, person, pose, car, material } = Models, { lin, canvas, radial, NOISE, mirror } = Surfaces;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const add = o => new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
  // Shop names, drawn as neon
  const SIGNS = {
    Lisbon: ['Fado', 'Cinema', 'Pastelaria', 'Hotel', 'Tasca', 'Livraria'], Berlin: ['Kino', 'Imbiss', 'Hotel', 'Kneipe', 'Platten', 'Theater'], Miami: ['Motel', 'Arcade', 'Cubano', 'Tattoo', 'Records', 'Diner'],
    Tokyo: ['ラーメン', 'カラオケ', 'ホテル', '居酒屋', '喫茶店', '映画館'], 'New York': ['Deli', 'Jazz', 'Hotel', 'Pizza', 'Diner', 'Cinema'],
  };
  const NEON = ['#ff2f56', '#2fd8ff', '#ffb43a', '#ff4fc4', '#59ff9c', '#8f6bff'], SHOP = ['#ffb066', '#ffd9a0', '#ff8f7a', '#8fd8ff', '#ffc46a', '#ff9ad0'];

  // ---------- buildings: one mesh. Windows, ledges and shop fronts are drawn by the shader ----------
  const wallMat = () => new T.ShaderMaterial({
    toneMapped: false, extensions: { derivatives: true }, uniforms: { A: { value: new T.Color() }, B: { value: new T.Color() }, haze: { value: new T.Color() }, t: { value: 0 } },
    vertexShader: 'attribute vec2 aU; attribute vec4 aS; attribute vec3 aC; varying vec2 q; varying vec4 s; varying vec3 n, w, sc; void main(){ q = aU; s = aS; n = normal; w = position; sc = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 A, B, haze; uniform float t; varying vec2 q; varying vec4 s; varying vec3 n, w, sc; ${NOISE}
      float rect(vec2 f, vec2 lo, vec2 hi, vec2 e){ vec2 a = smoothstep(lo - e, lo + e, f) * (1. - smoothstep(hi - e, hi + e, f)); return a.x * a.y; }
      void main(){
        float sd = s.x, k = hash(vec2(sd, 1.)); vec3 wall = k < .4 ? vec3(.04, .033, .043) : k < .7 ? vec3(.06, .035, .032) : vec3(.03, .038, .052), c; wall *= .7 + .4 * hash(vec2(sd, 2.));
        if (n.y > .5) { vec2 m = min(q, s.yw - q); float rim = 1. - smoothstep(.07, .09, min(m.x, m.y)); c = mix(vec3(dot(wall, vec3(.333))), wall, .5) * (.3 + .9 * rim) * (.7 + .6 * noise(w.xz * 2.5)); }
        else {
          float G = 1.2, H = .64, cols = max(2., floor(s.y / (.44 + .16 * hash(vec2(sd, 5.))))), W = s.y / cols, style = hash(vec2(sd, 6.));
          vec2 g = vec2(q.x / W, (q.y - G) / H), i = floor(g), f = fract(g), e = fwidth(g) * .75; float top = step(s.z - .3, q.y);
          float ledge = 1. - smoothstep(.0, .06 + e.y, abs(f.y - .02)), grain = .82 + .36 * noise(q * vec2(9., 14.) + sd);
          c = wall * grain * (1. + .9 * ledge + .7 * top); float side = min(q.x, s.y - q.x); c *= 1. + .5 * (1. - smoothstep(.05, .08, side));
          if (q.y > G && top < .5) {
            vec2 lo = style < .4 ? vec2(.24, .16) : style < .75 ? vec2(.14, .24) : vec2(.04, .3), hi = style < .4 ? vec2(.76, .88) : style < .75 ? vec2(.86, .84) : vec2(.96, .8);
            float in1 = rect(f, lo, hi, e), r = hash(i + sd * 17.), r2 = hash(i * 1.7 + sd * 5.); vec3 dark = vec3(.007, .01, .019) * (1. + 2. * f.y) + mix(A, B, step(.5, n.x)) * .012;
            vec3 lamp = r2 < .52 ? vec3(1., .56, .2) : r2 < .78 ? vec3(1., .78, .5) : r2 < .93 ? vec3(.5, .7, 1.) : vec3(1., .3, .62); float up = (f.y - lo.y) / (hi.y - lo.y), across = abs(f.x - .5) / (hi.x - .5);
            float cloth = r2 * 7. - floor(r2 * 7.) < .5 ? 1. - .6 * smoothstep(.55, .75, across) : 1.; if (r2 > .86 && r2 < .93) lamp *= .7 + .3 * noise(vec2(t * 2.5 + r * 90., sd)); // a TV
            float on = step(1. - (.2 + .28 * hash(vec2(sd, 8.))), r), bar = 1. - .75 * smoothstep(.06, .03, abs(f.x - .5) * (hi.x - lo.x));
            c = mix(c, mix(dark, lamp * (.16 + .62 * up * up + .22 * r) * cloth, on) * bar, in1); c += wall * on * lamp * 1.1 * exp(-length((f - vec2(.5, .4)) * vec2(1.6, 1.3)) * 3.) * (1. - in1);
          } else if (q.y <= G) {
            float pw = .58, u = q.x / pw; vec2 p = vec2(fract(u), q.y); vec2 ep = vec2(fwidth(u), fwidth(q.y)) * .75;
            if (s.w > .5) { // open shop: glass, shelves of goods, a lit fascia
              float glass = rect(p, vec2(.06, .14), vec2(.94, .84), ep), y = (q.y - .14) / .7, id = floor(u); vec2 g2 = vec2(p.x - .5 + .16 * (hash(vec2(id, sd)) - .5), y);
              float shelf = smoothstep(.03, .0, abs(fract(y * 3. + .1) - .5) - .44) * step(.45, hash(vec2(sd, 31.))), body = smoothstep(.02, -.03, length((g2 - vec2(0., .3)) * vec2(1.7, .62)) - .2) + smoothstep(.02, -.02, length((g2 - vec2(0., .66)) * vec2(1.3, 1.)) - .075); body *= step(.45, hash(vec2(id * 3.1, sd)));
              vec3 lit = sc * (.32 + .95 * smoothstep(.0, 1., y)) * (.85 + .3 * noise(q * 7.)); lit = mix(lit, sc * .1, clamp(body, 0., 1.) * .8); lit *= 1. - .55 * shelf; c = mix(wall * .6, lit, glass); float fas = rect(vec2(side, q.y), vec2(.05, .9), vec2(9., 1.12), vec2(.01, ep.y)); c = mix(c, sc * .13, fas); c += sc * .5 * (1. - smoothstep(.0, .025, abs(q.y - .885)));
            } else { float sh = rect(p, vec2(.08, .0), vec2(.92, .92), ep); c = mix(c, wall * (.35 + .3 * step(.5, fract(q.y * 11.))), sh); }
          }
          c += wall * vec3(1., .5, .2) * 1.7 * exp(-q.y * 1.1);
        }
        float d = length(max(-w.xz, 0.)); c += wall * mix(A, B, step(w.z, w.x)) * (n.y > .5 ? .9 : 2.2) * exp(-d * .3) * (.25 + .75 * smoothstep(.0, 3.5, w.y)); c = mix(c, haze, clamp((d - 2.) / 24., 0., .8));
        gl_FragColor = vec4(c, 1.);
        #include <encodings_fragment>
      }` });
  function buildings(list) {
    const P = [], N = [], U = [], S = [], C = [], c = new T.Color();
    const quad = (v, n, u, s, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...v[i]); N.push(...n); U.push(...u[i]); S.push(...s); C.push(k.r, k.g, k.b); } };
    for (const { x, z, w, d, h, s, shop } of list) {
      const y0 = -.3, y1 = y0 + h, X = x + w, Z = z + d, k = c.set(SHOP[Math.floor(R(s + 40) * SHOP.length)]).convertSRGBToLinear(), f = l => [[0, 0], [l, 0], [l, h], [0, h]];
      quad([[x, y0, Z], [X, y0, Z], [X, y1, Z], [x, y1, Z]], [0, 0, 1], f(w), [s, w, h, shop ? 1 : 0], k); quad([[X, y0, Z], [X, y0, z], [X, y1, z], [X, y1, Z]], [1, 0, 0], f(d), [s + .37, d, h, shop ? 1 : 0], k); quad([[x, y1, Z], [X, y1, Z], [X, y1, z], [x, y1, z]], [0, 1, 0], [[0, 0], [w, 0], [w, d], [0, d]], [s, w, h, d], k);
    }
    const g = new T.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['aU', U, 2], ['aS', S, 4], ['aC', C, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.Float32BufferAttribute(a, n))); return g;
  }

  // ---------- neon shop signs: one texture and one mesh for all of them ----------
  function signs(list, words) {
    const row = 96, W = 1024, map = canvas(W, row * words.length, x => { x.textBaseline = 'middle'; x.lineJoin = 'round'; words.forEach((t, i) => { // '|' marks upright characters for a sign that hangs downwards
        x.font = '62px "Tilt Neon", "Saira Condensed", "Hiragino Sans", "Noto Sans JP", sans-serif'; const up = t[0] === '|', w = up ? (t.length - 1) * 68 : Math.min(980, x.measureText(t).width), y = (i + .5) * row; x.fillStyle = '#fff';
        if (up) { x.textAlign = 'center'; [...t.slice(1)].forEach((q, k) => { x.save(); x.translate(56 + k * 68, y); x.rotate(-Math.PI / 2); x.fillText(q, 0, 4); x.restore(); }); x.textAlign = 'left'; } else x.fillText(t, 22, y + 3, 980);
        x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(5, y - row / 2 + 7, w + 34, row - 14); words[i] = { t, k: (w + 44) / W, a: (w + 44) / row }; }); });
    const P = [], U = [], C = [], c = new T.Color();
    for (const { x, y, z, i, h, face, tall, col } of list) {
      const s = words[i], w = h * s.a; c.set(col).convertSRGBToLinear().multiplyScalar(2.6); const n = words.length, v0 = 1 - (i + 1) / n, v1 = 1 - i / n;
      // corners run left to right, bottom to top. A tall sign is turned to read downwards.
      const at = (a, b) => { const [p, q] = tall ? [b, -a] : [a, b]; return face ? [x, y + q, z - p] : [x + p, y + q, z]; }, v = [at(0, 0), at(w, 0), at(w, h), at(0, h)], u = [[0, v0], [s.k, v0], [s.k, v1], [0, v1]]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...v[j]); U.push(...u[j]); C.push(c.r, c.g, c.b); }
    }
    const g = new T.BufferGeometry(); [['position', P, 3], ['uv', U, 2], ['color', C, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.userData.own = true; return m;
  }

  // ---------- ground: asphalt with puddles that mirror the club ----------
  function wet(uRef) {
    const m = material({ envMapIntensity: .1 }, 0), base = m.onBeforeCompile;
    m.onBeforeCompile = s => { base(s); mirror(s, uRef, `float pud = smoothstep(.5, .66, noise(vW.xz * .33) * .62 + noise(vW.xz * 1.1 + 7.) * .38), low = 1. - smoothstep(-.6, -.58, vW.y); vec2 rip = (vec2(noise(vW.xz * 6.), noise(vW.xz * 6. + 31.)) - .5) * .016 * (1. - pud);
      vec3 rf = min(texture2D(tRef, vRef.xy / vRef.w + rip).rgb, vec3(2.2)); totalEmissiveRadiance += rf * mix(mix(.1, .2, low), mix(.26, .62, low), pud) * (.75 + .25 * noise(vW.xz * 9.)); diffuseColor.rgb *= 1. - .45 * pud;`); };
    m.customProgramCacheKey = () => 'wet'; return m;
  }

  class City {
    constructor(view) {
      this.v = view; this.wall = wallMat(); this.dull = material({ envMapIntensity: .14 }, 0); this.ground = wet(view.uRef); this.carMat = material({ envMapIntensity: .55 }, .1); this.cars = ['#14161c', '#4a0c16', '#b9bcc4', '#10203a'].map(car);
      this.halo = new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2); this.lampGlow = add({ map: radial, color: lin('#ff9d4a', .3) }); this.headGlow = add({ map: radial, color: lin('#cfe0ff', .3) });
      this.spill = add({ vertexColors: true, side: T.DoubleSide, map: canvas(64, 64, x => { const im = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const e = Math.min(1, Math.min(i, 63 - i) / 15), v = 255 * e * e * (3 - 2 * e) * Math.pow(1 - j / 63, 2.4); im.data.set([v, v, v, 255], (j * 64 + i) * 4); } x.putImageData(im, 0, 0); }) });
    }
    // Fills view.outside and view.traffic for a room of n x n tiles.
    build(n, city, A, B) {
      const out = this.v.outside, U = this.wall.uniforms; U.A.value.copy(lin(A)); U.B.value.copy(lin(B)); U.haze.value.copy(lin(city.sky, 1.2)).add(lin(A, .006)).add(lin(B, .006)); this.n = n;
      const X = this.X = n + 2.1, Z = this.Z = n + 2.6, list = [], tags = [], own = Math.max(0, D.CITIES.findIndex(c => c.name === city.name)), jp = city.name === 'Tokyo', tall = [1, .92, .95, 1.22, 1.5][own], words = [...SIGNS[city.name], ...(jp ? SIGNS.Tokyo.map(w => '|' + w) : [])], shared = (g, m) => { const o = new T.Mesh(g, m); o.userData.shared = true; return o; };
      const put = (x, z, w, d, h, shop) => { const s = list.length + 1 + own * 37; list.push({ x, z, w, d, h: h * tall, s, shop }); return s; };
      // Neighbours on the club's own street, left and right, with shops on the ground floor
      let i = own * 53; for (let x = -1.1; x > -26; i++) { const w = 2.7 + R(i) * 1.5; x -= w; const s = put(x, n - 3.4, w - .06, 3.4, 3.2 + R(i + 5) * 2.4, R(i + 9) > .2), h = .5; tags.push(i % 2 ? { x: x + w * .28, y: 1.06, z: n + .2, i: s % 6, h, face: 0, col: NEON[(s * 5) % 6] } : { x: x + w - .3, y: 2.9, z: n + .1, i: s % 6 + (jp ? 6 : 0), h: .5, face: 0, tall: 1, col: NEON[(s * 5) % 6] }); }
      for (let z = -1.1; z > -26; i++) { const w = 2.7 + R(i) * 1.5; z -= w; const s = put(n - 3.4, z, 3.4, w - .06, 3.2 + R(i + 5) * 2.6, R(i + 9) > .2), h = .5; tags.push(i % 2 ? { x: n + .2, y: 1.06, z: z + w * .8, i: s % 6, h, face: 1, col: NEON[(s * 5) % 6] } : { x: n + .1, y: 3, z: z + w - .4, i: s % 6 + (jp ? 6 : 0), h: .5, face: 1, tall: 1, col: NEON[(s * 5) % 6] }); }
      // The blocks behind, taller further back
      for (let k = 0; k < 2; k++) for (let r = 0; r < 4; r++) for (let q = n - 4.6; q > -24; i++) { const w = 2.6 + R(i) * 1.7, dp = 3.1; q -= w; const back = -1.3 - (r + 1) * (dp + .35), h = 2.9 + r * 1.15 + R(i + 5) * 2.6; if (k && q > back - dp && q < 40 && back < -1 && q < -1.2) continue; k ? put(q, back, w - .1, dp, h) : q + w > -1 || q < back ? put(back, q, dp, w - .1, h) : 0; }
      const mesh = new T.Mesh(buildings(list), this.wall); mesh.castShadow = mesh.receiveShadow = false; mesh.matrixAutoUpdate = false; out.add(mesh);
      out.add(signs(tags, words));
      const g = new Builder(), o = new Builder(), road = [.1, .42, 0], pave = [0, .7, 0], line = [0, 1, .07]; g.box(120, .1, 120, n / 2, -.72, n / 2, '#0c0c10', road);
      const slab = (x0, x1, z0, z1) => { g.box(x1 - x0, .3, z1 - z0, (x0 + x1) / 2, -.6, (z0 + z1) / 2, '#201f26', pave); for (let x = Math.ceil(x0); x < x1; x += 1.5) g.box(.02, .01, z1 - z0, x, -.302, (z0 + z1) / 2, '#0d0c10', pave); for (let z = Math.ceil(z0); z < z1; z += 1.5) g.box(x1 - x0, .01, .02, (x0 + x1) / 2, -.302, z, '#0d0c10', pave); };
      slab(-26, X, -26, Z); slab(X + 5.2, X + 9, -26, Z); slab(-26, X, Z + 5.2, Z + 9); slab(X + 5.2, X + 9, Z + 5.2, Z + 9);
      for (let i = -26; i < 40; i += 2.4) { if (i < X - 2 || i > X + 7) g.box(1.2, .01, .07, i, -.619, Z + 2.6, '#a8a498', line); if (i < Z - 2 || i > Z + 7) g.box(.07, .01, 1.2, X + 3.56, -.619, i, '#a8a498', line); }
      for (let i = 0; i < 7; i++) g.box(.34, .01, 1.5, X + .5 + i * .7, -.618, Z - 1, '#8b8990', line).box(1.5, .01, .34, X - 1, -.618, Z + .5 + i * .7, '#8b8990', line);
      const floor = this.floor = g.build(this.ground); floor.castShadow = false; out.add(floor);
      // light from the shop windows on the pavement
      const P = [], C = [], Q = [], c = new T.Color(), spill = (a, b, k) => { for (const [p, u, l] of [[a[0], 0, 1], [a[1], 1, 1], [b[1], 1, 0], [a[0], 0, 1], [b[1], 1, 0], [b[0], 0, 0]]) { P.push(p[0], -.285, p[1]); Q.push(u, l); C.push(k.r * .3, k.g * .3, k.b * .3); } };
      for (const b of list) if (b.shop) { c.set(SHOP[Math.floor(R(b.s + 40) * SHOP.length)]).convertSRGBToLinear(); if (b.z === n - 3.4) spill([[b.x - .5, n], [b.x + b.w + .5, n]], [[b.x - .5, n + 2.5], [b.x + b.w + .5, n + 2.5]], c); else spill([[n, b.z + b.d + .5], [n, b.z - .5]], [[n + 2.1, b.z + b.d + .5], [n + 2.1, b.z - .5]], c); }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); sg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const sm = new T.Mesh(sg, this.spill); sm.renderOrder = 1; out.add(sm);
      // roofs: tanks, air units, aerials
      for (const b of list) { const y = -.3 + b.h, x = b.x + b.w * (.3 + R(b.s) * .4), z = b.z + b.d * (.3 + R(b.s + 1) * .4), k = R(b.s + 2); if (b.x < -14 || b.z < -14) continue; if (k < .3) { o.cyl(.34, .34, .62, x, y + .38, z, '#2a1f1a', 'matte', { seg: 12 }).cyl(.02, .38, .24, x, y + 1.0, z, '#1c1614', 'matte', { seg: 12 }); for (const [a, e] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) o.box(.04, .4, .04, x + a, y, z + e, '#15141a', 'matte'); } else if (k < .75) o.box(.7, .34, .5, x, y, z, '#1f1f27', 'satin').cyl(.16, .16, .03, x, y + .34, z, '#0c0c10', 'matte', { seg: 10 }).box(.4, .22, .4, x - .5, y, z + .6, '#1a1a21', 'satin'); else o.cyl(.012, .02, 1.5, x, y, z, '#2a2a33', 'steel', { seg: 5 }).box(.02, .02, .5, x, y + 1.1, z, '#2a2a33', 'steel').ball(.035, .035, .035, x, y + 1.52, z, '#ff2a2a', 'hot', { seg: 6, rows: 5 }); }
      // lamps, planters, hydrant
      this.posts = [[X - .35, 1], [X - .35, n * .55 + 1], [X - .35, Z - .4], [n * .45 + 3, Z - .3], [-3.4, Z - .3], [-10, Z - .3], [X - .35, -6], [X + 5.6, n * .3], [n * .4, Z + 5.6]];
      for (const [x, z] of this.posts) o.cyl(.09, .12, .1, x, -.3, z, '#16151a', 'satin', { seg: 10 }).cyl(.03, .045, 2.7, x, -.25, z, '#16151a', 'satin', { seg: 8 }).cyl(.17, .07, .1, x, 2.43, z, '#16151a', 'satin', { seg: 12 }).ball(.12, .14, .12, x, 2.62, z, '#ffc98a', 'glow').cyl(.02, .19, .1, x, 2.73, z, '#16151a', 'satin', { seg: 12 });
      for (const z of [n * .3, n * .78]) { o.box(.7, .34, 1.3, X - .55, -.3, z, '#131217', 'satin').box(.74, .02, 1.34, X - .55, -.02, z, A, 'soft'); for (let i = 0; i < 16; i++) o.ball(.17, .15, .17, X - .55 + Math.sin(i * 2.1) * .2, .12 + (i % 3) * .08, z - .52 + i * .07, i % 2 ? '#0f3320' : '#174a2c', 'matte', { seg: 7, rows: 5 }); }
      const st = o.build(this.dull); st.castShadow = false; out.add(st);
      for (const [x, z] of this.posts) { const p = shared(this.halo, this.lampGlow); p.scale.set(6.4, 1, 6.4); p.position.set(x, -.27, z); out.add(p); }
      const auto = (c, x, z, ry) => { const m = shared(this.cars[c], this.carMat); m.castShadow = true; m.position.set(x, -.62, z); m.rotation.y = ry; return m; };
      for (let z = -9, i = 0; z < n + 1; z += 4.7, i++) if (i % 4 !== 2) out.add(auto(i % 4, X + .95, z, 0)); for (let x = -9, i = 1; x < n - 2; x += 5.1, i++) out.add(auto((i + 1) % 4, x, Z + 4.35, -Math.PI / 2));
      this.drive = [0, 1, 2].map(i => { const m = auto((i * 3 + 1) % 4, 0, 0, i % 2 ? 0 : Math.PI), h = shared(this.halo, this.headGlow); h.scale.set(1.7, 1, 4.2); h.position.set(0, .02, 3.3); m.add(h); m.userData.car = { lane: X + (i % 2 ? 2.72 : 4.38), dir: i % 2 ? 1 : -1, v: 4 + i * .9, p: i * 19 }; this.v.traffic.add(m); return m; });
      this.walkers = Array.from({ length: 6 }, (_, i) => { const dress = i % 3 === 1, p = person({ skin: (i * 2) % 5, hair: D.HAIRC[i % 7], hs: dress ? 'long' : ['short', 'bun', 'quiff', 'afro'][i % 4], fit: dress ? 'dress' : i % 2 ? 'shirt' : 'jacket', top: D.COLORS[(i * 3) % 10], bot: '#121116', acc: '' }); p.userData.way = { side: i % 2, off: i % 2 ? X - 1.15 + (i % 3) * .3 : Z + 6.3 + (i % 3) * .5, dir: i % 4 < 2 ? 1 : -1, v: .75 + (i % 3) * .14, p: i * 6.3 }; this.v.traffic.add(p); return p; });
    }
    move(t) {
      const n = this.n, L = n + 34; if (still) t = 20; this.wall.uniforms.t.value = t;
      for (const m of this.drive) { const c = m.userData.car, z = ((c.p + t * c.v) % L + L) % L - 17; m.position.set(c.lane, -.62, c.dir > 0 ? z : n - z); }
      for (const w of this.walkers) { const c = w.userData.way, d = ((c.p + t * c.v) % (n + 22)) - 11, q = c.dir > 0 ? d : n - d; w.position.set(c.side ? c.off : q, -.3, c.side ? q : c.off); w.rotation.y = c.side ? (c.dir > 0 ? 0 : Math.PI) : c.dir * Math.PI / 2; pose(w, still ? '' : 'walk', t * 7 + c.p, 1); }
    }
  }
  root.City = City;
})(this);
