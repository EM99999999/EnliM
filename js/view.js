// Draws a Sim with three.js. Reads simulation state, never changes it.
(function (root) {
  const T = THREE, { ITEMS, SIZES, DOOR_X } = D, { Builder, person, pose, animate, TOOLS, furniture, dressed, material, environment, iconModel, RIM, HAMMER, FR } = Models;
  let still = Settings.still; Settings.watch(() => { still = Settings.still; });
  const { lin, canvas, radial, mirror } = Surfaces, mixc = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
  const free = o => { o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); if (m.skeleton) m.skeleton.dispose(); if (m.userData.own) { if (!m.userData.keep) for (const k of ['map', 'bumpMap']) m.material[k] && m.material[k].dispose(); m.material.dispose(); } }); };
  const dots = canvas(512, 512, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); for (let r = 1; r < 9; r++) for (let i = 0; i < r * 8; i++) { const a = i / (r * 8) * 6.283 + r * .2; x.fillStyle = `rgba(255,255,255,${1 - r / 9.5})`; x.beginPath(); x.ellipse(256 + Math.cos(a) * r * 28, 256 + Math.sin(a) * r * 28, 4 + r * .5, 3, a, 0, 7); x.fill(); } });
  const blob = canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.45, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

  const icons = {};
  function icon(kind) {
    if (icons[kind]) return icons[kind];
    const hue = { drink: '#f4efe8', wc: '#8fc7ff', trouble: '#ff2638', angry: '#ff9a3c', love: '#ff4a6a', ask: '#f0c878' }[kind];
    const map = canvas(96, 96, x => {
      x.fillStyle = 'rgba(8,7,10,.86)'; x.beginPath(); x.arc(48, 48, 40, 0, 7); x.fill(); x.strokeStyle = hue; x.lineWidth = 3.5; x.stroke(); x.fillStyle = hue; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.textAlign = 'center'; x.beginPath();
      if (kind === 'drink') { x.moveTo(29, 29); x.lineTo(67, 29); x.lineTo(48, 50); x.closePath(); x.moveTo(48, 50); x.lineTo(48, 68); x.moveTo(37, 69); x.lineTo(59, 69); x.stroke(); }
      else if (kind === 'love') { x.moveTo(48, 67); x.bezierCurveTo(16, 44, 30, 22, 48, 38); x.bezierCurveTo(66, 22, 80, 44, 48, 67); x.stroke(); }
      else if (kind === 'angry') { x.moveTo(48, 27); x.lineTo(48, 65); x.moveTo(33, 51); x.lineTo(48, 66); x.lineTo(63, 51); x.stroke(); }
      else if (kind === 'ask') { x.moveTo(39, 62); x.lineTo(39, 33); x.lineTo(62, 28); x.lineTo(62, 57); x.stroke(); for (const [a, b] of [[33, 63], [56, 58]]) { x.beginPath(); x.ellipse(a, b, 7.5, 6, -.3, 0, 7); x.fill(); } }
      else if (kind === 'wc') { x.font = '600 32px "Saira Condensed", sans-serif'; x.fillText('WC', 48, 59); }
      else { x.moveTo(48, 26); x.lineTo(48, 52); x.stroke(); x.beginPath(); x.arc(48, 66, 4, 0, 7); x.fill(); }
    });
    return icons[kind] = new T.SpriteMaterial({ map, depthTest: false, transparent: true, color: lin('#fff', .85) });
  }
  // A shaft of light in haze: a strip that always faces the camera, soft at the sides and thinning out towards the floor
  const beamMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { a: { value: new T.Vector3() }, e: { value: new T.Vector3() }, w: { value: new T.Vector2(.05, .6) }, c: { value: new T.Color() }, k: { value: .2 }, t: { value: 0 } },
    vertexShader: 'uniform vec3 a, e; uniform vec2 w; varying vec2 u; varying vec3 q; void main(){ float s = position.y; q = mix(a, e, s); vec3 v = cameraPosition - q; q += normalize(cross(normalize(e - a), v)) * position.x * mix(w.x, w.y, s); u = vec2(position.x, s); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
    fragmentShader: `uniform vec3 c; uniform float k, t; varying vec2 u; varying vec3 q; ${Surfaces.NOISE} void main(){ float x = clamp(abs(u.x), 0., 1.), s = clamp(u.y, 0., 1.), body = pow(1. - x * x, 2.2), core = exp(-x * x * 26.) * (1. - s); float ribs = .8 + .2 * cos(u.x * 11. + t * .6);
      float air = .55 + .65 * noise(q.xz * 1.5 + vec2(t * .16, -t * .1)) * noise(q.xy * 2.2 + 9. - t * .12) * 2.; gl_FragColor = vec4(c * k * air * (body * ribs * (pow(1. - s, 1.1) * .9 + .1) * (1. - smoothstep(.82, 1., s)) + core * 1.1), 1.); }` });
  // Light shows: where lamp i points at time t (seconds) and beat ph, and how bright it is. F = middle of the dance floor
  const SHOW = {
    sweep: (i, t, ph, F, n) => { const s = .16 + (i % 3) * .035, q = i * 1.9; return [F[0] + Math.sin(t * s * 2 + q) * n * .3, F[1] + Math.cos(t * s * 1.6 + q * 1.3) * n * .3, 1]; },
    drift: (i, t, ph, F, n) => [F[0] + Math.sin(t * .11 + i * 1.9) * n * .36, F[1] + Math.cos(t * .09 + i * 2.5) * n * .36, .8 + .2 * Math.sin(t * .4 + i)],
    cross: (i, t, ph, F, n, h) => { const a = Math.sin(t * .6) * n * .3; return h[1] ? [F[0] + n * .12, h[0] + a, 1] : [h[0] - a, F[1] + n * .12, 1]; },
    chase: (i, t, ph, F, n, h) => { const at = Math.floor(ph) % 6, k = 1 - ph % 1; return h[1] ? [n * .5, h[0], at === [5, 4, 3, 0, 1, 2][i] ? 1.3 * k + .3 : .12] : [h[0], n * .5, at === [5, 4, 3, 0, 1, 2][i] ? 1.3 * k + .3 : .12]; },
    circle: (i, t, ph, F, n) => { const a = t * .55 + i * Math.PI / 3; return [F[0] + Math.cos(a) * n * .27, F[1] + Math.sin(a) * n * .27, 1]; },
    wave: (i, t, ph, F, n, h) => { const q = n * (.46 + .34 * Math.sin(t * 1.1 - (i % 3) * .8 + h[1] * 1.6)); return h[1] ? [q, h[0], 1] : [h[0], q, 1]; },
    burst: (i, t, ph, F, n) => { const e = ph / 8 % 1, r = e < .5 ? 1 - Math.pow(1 - e * 2, 3) : 1 - (e - .5) * 2, a = i * Math.PI / 3 + Math.floor(ph / 8) * .5; return [F[0] + Math.cos(a) * r * n * .4, F[1] + Math.sin(a) * r * n * .4, .7 + .6 * (1 - r)]; },
  }; SHOW.rainbow = SHOW.sweep;
  class View {
    constructor(cv) {
      this.canvas = cv; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(); this.rcam = new T.PerspectiveCamera(); for (const c of [this.cam, this.rcam]) c.updateProjectionMatrix = () => {}; // the lens is set in frame()
      this.scene.add(this.hemi = new T.HemisphereLight('#9fb0e0', '#1a1014', .2)); this.sun = new T.DirectionalLight('#c3cdf5', .42); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 4; this.scene.add(this.sun, this.sun.target);
      this.lamps = Array.from({ length: 6 }, () => { const l = new T.PointLight('#fff', 0, 7, 1.6); this.scene.add(l); return l; });
      for (const k of ['outside', 'traffic', 'world', 'things', 'folk', 'bits', 'fx']) this.scene.add(this[k] = new T.Group());
      this.people = new Map(); this.props = new Map(); this.zoom = 1; this.pan = [0, 0]; this.inset = { top: 0, bottom: 0, right: 0 }; this.want = { top: 0, bottom: 0, right: 0 }; this.t = 0; this.ray = new T.Raycaster(); this.key = this.ikey = ''; this.slow = 0; this.frames = 0; this.auto = true; this.pace = 1 / 60;
      this.cash = new Builder().box(.27, .035, .13, 0, 0, 0, '#5f7d5a', 'matte', { ry: .2 }).box(.27, .035, .13, .01, .035, .01, '#7c9a72', 'matte', { ry: -.15 }).box(.06, .078, .14, 0, 0, 0, '#c0924a', 'brass').geometry();
      this.halo = new T.MeshBasicMaterial({ map: radial, color: lin('#ffb84a', .32), transparent: true, blending: T.AdditiveBlending, depthWrite: false }); this.haloGeo = new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2);
      const strip = new T.PlaneGeometry(2, 1, 1, 8).translate(0, .5, 0), pool = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add = o => new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
      // moving heads: a lamp body that turns towards its target, and the shaft of light it throws
      const body = new Builder().cyl(.1, .07, .1, 0, .07, 0, '#17161c', 'gloss', { seg: 16 }).cyl(.075, .085, .2, 0, -.13, 0, '#0f0e13', 'satin', { seg: 16 }).geometry(), lens = new T.CircleGeometry(.082, 20).rotateX(-Math.PI / 2).translate(0, .172, 0); this.rig = new T.Group(); this.scene.add(this.rig);
      this.beams = Array.from({ length: 7 }, (_, i) => { const b = new T.Mesh(strip, beamMat()), p = new T.Mesh(pool, add({ map: radial })), h = new T.Group(), l = new T.Mesh(lens, new T.MeshBasicMaterial()); b.frustumCulled = false; b.renderOrder = 3; p.renderOrder = 2; this.fx.add(b, p); if (i < 6) { h.add(new T.Mesh(body, Models.SOLID), l); this.rig.add(h); } return { b, p, h, l, a: new T.Vector3() }; });
      this.shine = this.beams.map(() => ({ p: new T.Vector3(), d: new T.Vector3(0, 1, 0), c: new T.Color(), k: 0 }));
      // Mist lying over the dance floor
      this.mist = [.3, .62].map((y, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: { t: { value: 0 }, F: { value: new T.Vector2() }, A: { value: new T.Color() }, B: { value: new T.Color() }, k: { value: 0 }, n: { value: 10 }, s: { value: i * 17 } }, vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float t, k, s, n; uniform vec2 F; uniform vec3 A, B; varying vec2 p; ${Surfaces.NOISE} void main(){ vec2 q = p * .55 + s; float m = noise(q + vec2(t * .12, -t * .07)) * .6 + noise(q * 2.4 - vec2(t * .1, -t * .16)) * .4, d = length(p - F) / (n * .42); vec2 e = smoothstep(0., .9, min(p, n - p)); gl_FragColor = vec4(mix(A, B, noise(p * .3 + t * .1 + s)) * smoothstep(.38, .85, m) * exp(-d * d * 1.6) * k * e.x * e.y, 1.); }` })); m.position.y = y; m.renderOrder = 2; this.fx.add(m); return m; });
      this.mirror = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add({ map: dots })); this.mirror.position.y = .14; this.fx.add(this.mirror);
      const LN = 12, lp = [], li = [], lg = new T.BufferGeometry(); for (let i = 0; i < LN; i++) { lp.push(-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0); li.push(...[0, 1, 2, 0, 2, 3].map(k => i * 4 + k)); } lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setIndex(li); for (const k of ['p0', 'p1']) lg.setAttribute(k, new T.BufferAttribute(new Float32Array(LN * 12), 3)); this.lasers = LN;
      this.laser = new T.Mesh(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { c: { value: new T.Color() } }, vertexShader: 'attribute vec3 p0, p1; varying vec2 u; void main(){ vec3 q = mix(p0, p1, position.y), v = cameraPosition - q; q += normalize(cross(normalize(p1 - p0), v)) * position.x * .035; u = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }', fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ gl_FragColor = vec4(c * (exp(-u.x * u.x * 30.) + .25 * exp(-u.x * u.x * 5.)) * (1. - u.y * .75), 1.); }' })); this.laser.frustumCulled = false; this.laser.renderOrder = 3; this.fx.add(this.laser);
      this.feet = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }), 110); this.feet.frustumCulled = false; this.feet.renderOrder = 1; this.scene.add(this.feet); this.uAO = { value: null }; this.uT = { value: 3 }; this.parts = {}; this.fonts = 0; this.moves = []; this.waves = []; this.gap = 0; Decor.onfont = () => { this.fonts++; }; this.bursts = []; this.confetti = []; this.puffs = [];
      this.uRef = { tRef: { value: null }, uTex: { value: new T.Matrix4() }, uRef: { value: 0 } }; this.city = new City(this);
      this.post = r.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? new Post(r) : null;
      this.setQuality(2); this.auto = Settings.level === 'auto'; const pic = () => JSON.stringify([Settings.level, Settings.fine]); let was = pic();
      Settings.watch(() => { const now = pic(); if (now === was) return; was = now; const a = Settings.level === 'auto'; if (a && !this.auto) this.q = 2; this.auto = a; this.setQuality(this.q); }); new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    }
    // q is a level of Settings.LEVELS. The player can also mix a picture of their own. auto = step down when the device cannot keep up
    setQuality(q) {
      if (Settings.level !== 'auto' && Settings.level !== 'own') q = Settings.level; this.q = Math.max(0, Math.min(3, q)); this.frames = this.slow = 0; const o = Settings.picture(this.q), d = devicePixelRatio || 1; if (!this.post) o.glow = 0; this.glow = !!o.glow; this.mirrors = this.glow ? o.mirror : 0;
      this.r.setPixelRatio([Math.min(d, 1.25), Math.min(d, 1.5), Math.min(d, 2), Math.min(3, Math.max(d, 1.5))][o.sharp]); const px = [0, 2048, 4096][o.shadow], L = this.sun; if (L.castShadow !== !!px) { L.castShadow = !!px; } if (px && L.shadow.mapSize.x !== px) { L.shadow.mapSize.set(px, px); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
      this.life = !!o.life; this.traffic.visible = this.life; this.r.toneMapping = this.glow ? T.NoToneMapping : T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15; this.resize();
    }
    resize() {
      const p = this.canvas.parentElement, r = this.r; this.W = p.clientWidth || 1; this.H = p.clientHeight || 1; r.setSize(this.W, this.H, false); const k = r.getPixelRatio(), w = Math.max(2, this.W * k | 0), h = Math.max(2, this.H * k | 0);
      if (this.glow && !this.post.size(w, h)) { this.post = null; this.glow = false; this.mirrors = 0; r.toneMapping = T.ACESFilmicToneMapping; }
      if (this.rt) { this.rt.dispose(); this.rt2.dispose(); this.rt = null; } if (this.mirrors) { const m = this.mirrors > 1 ? 2 : 3, o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; this.rt = new T.WebGLRenderTarget(w / m | 0, h / m | 0, o); this.rt2 = new T.WebGLRenderTarget(w / m | 0, h / m | 0, { ...o, depthBuffer: false }); }
      this.uRef.tRef.value = this.rt && this.rt.texture; this.uRef.uRef.value = this.rt ? 1 : 0; if (this.n) this.frame();
    }
    // Where the camera stands for a zoom: close up it comes nearer and lower, so the people stand tall.
    stand(z, sway = 0) { const n = this.n, k = Math.max(0, Math.min(1, (z - 1) / 3)), k2 = Math.min(0, z - 1); return { pitch: this.tip - (this.tip - .37) * k * (2 - k) - k2 * .3, D: n * 3.3 / Math.pow(Math.max(z, .6), .62), yaw: Math.PI / 4 + sway }; }
    aim(c, { pitch, D, yaw }, t) { c.position.set(t.x + Math.sin(yaw) * Math.cos(pitch) * D, t.y + Math.sin(pitch) * D, t.z + Math.cos(yaw) * Math.cos(pitch) * D); c.up.set(0, 1, 0); c.lookAt(t); c.updateMatrixWorld(); }
    // Fit the room to the free part of the canvas, then apply zoom and pan. The mirrored camera is used for floor reflections.
    frame() {
      const n = this.n, c = this.cam, { top, bottom, right } = this.inset, w = Math.max(80, this.W - 12 - right), h = Math.max(80, this.H - top - bottom - 12), key = [n, w, h].join(), v = new T.Vector3(), mid = new T.Vector3(n / 2, .8, n / 2);
      if (key !== this.fitted) { // how large the whole room can be: s = pixels for a slope of 1, x y = its middle
        this.fitted = key; this.tip = .54 - .11 * Math.max(0, Math.min(1, w / h - .6)); const st = this.stand(1); this.aim(c, st, mid); let a = 1e9, b = -1e9, e = 1e9, f = -1e9;
        for (const p of [[n, 0, 0], [n, 0, n + 1], [0, 0, n + 1.5], [0, 3, 0], [n, 3.7, 0], [n * .5, 3.9, 0], [0, 3, n], [0, 3 + n * .15 * Math.max(0, Math.min(1, w / h - .9)), 0]]) { v.set(...p).applyMatrix4(c.matrixWorldInverse); const x = -v.x / v.z, y = -v.y / v.z; a = Math.min(a, x); b = Math.max(b, x); e = Math.min(e, y); f = Math.max(f, y); }
        this.fit = { s: Math.min(w / (b - a), h / (f - e)), x: (a + b) / 2, y: (e + f) / 2, D: st.D };
      }
      const z = this.zoom, st = this.stand(z, this.sway || 0), F = this.fit, s = F.s * z * st.D / F.D * (1 + (this.thump || 0)), off = 1 / (z * z), u = this.upp = st.D / s, q = Math.SQRT1_2, up = this.pan[1] / Math.sin(st.pitch); this.pitch = st.pitch; this.lens = s;
      mid.x += (-this.pan[0] + up) * q; mid.z += (this.pan[0] + up) * q; this.aim(c, st, mid); this.dist = st.D;
      const near = Math.max(.4, st.D * .12), far = n * 26, X = F.x * off, Y = F.y * off, px = (this.W - right) / 2, py = top + (this.H - top - bottom) / 2, l = (X - px / s) * near, r = (X + (this.W - px) / s) * near, t = (Y + py / s) * near, b = (Y - (this.H - py) / s) * near;
      c.near = near; c.far = far; c.projectionMatrix.makePerspective(l, r, t, b, near, far); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      const m = this.rcam; m.position.set(c.position.x, -c.position.y, c.position.z); m.up.set(0, -1, 0); m.lookAt(mid.x, -mid.y, mid.z); m.updateMatrixWorld(); m.projectionMatrix.makePerspective(-r, -l, t, b, near, far); m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      this.uRef.uTex.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    }
    panBy(dx, dy) { const L = this.n * .75; this.pan[0] = Math.max(-L, Math.min(L, this.pan[0] + dx * this.upp)); this.pan[1] = Math.max(-L, Math.min(L, this.pan[1] - dy * this.upp)); this.frame(); }
    zoomBy(k) { this.zoom = Math.max(.7, Math.min(6, this.zoom * k)); if (this.zoom <= 1) this.pan = [0, 0]; this.frame(); }

    // The room is built in parts. Only the parts whose design, size or colours changed are built again.
    room(sim) {
      const n = SIZES[sim.room].n, city = sim.cityInfo, [A, B] = sim.lightColors, d = k => sim.design(k), base = [n, A, B, sim.nonce], look = this.gap; this.n = n; this.light = [A, B];
      const part = (k, need, build, home = this.world) => { const key = JSON.stringify([base, need]), was = this.parts[k]; if (was && was.key === key) return; if (was) free(was.g); const out = { move: [] }, g = build(out) || new T.Group(); home.add(g); this.parts[k] = { key, g, out }; };
      const wide = this.W > this.H; part('env', [sim.city, wide], () => { if (this.scene.environment) this.scene.environment.dispose(); this.scene.environment = environment(this.r, A, B); this.scene.background = null; RIM.value.copy(lin(mixc(A, B, .35), .55)); for (const g of [this.outside, this.traffic]) while (g.children.length) free(g.children[0]); this.city.build(n, city, A, B, wide); });
      part('floor', d('floor'), () => this.floorMesh = Style.floor(this, n, d('floor'), A, B));
      part('walls', [d('wall'), d('line').id === 'none', city.wall, d('wall').id === 'graffiti' && sim.name], () => Style.walls(this, n, d('wall'), A, B, city, sim.name, d('line').id === 'none' ? .5 : 1));
      part('panel', d('panel'), () => Style.panel(n, d('panel'), A, B)); this.gap = d('panel').id === 'none' ? 0 : .055; part('line', d('line'), () => Style.lines(n, d('line'), A, B));
      part('frame', 0, () => {
        const b = new Builder(), k0 = '#0a090c', gap = n / Math.round(n / 1.65); b.box(n + .24, 2.8, .22, n / 2, 0, -.13, k0).box(.22, 2.8, n + .24, -.13, 0, n / 2, k0); for (let i = .5; i < n / gap; i++) b.box(.2, .05, .07, i * gap, 0, .09, '#141318', 'satin').box(.07, .05, .2, .09, 0, i * gap, '#141318', 'satin');
        b.box(n + .12, .5, .1, n / 2, -.5, n + .05, k0, 'gloss').box(.1, .5, n + .12, n + .05, -.5, n / 2, k0, 'gloss').box(n + .1, .016, .02, n / 2, -.05, n + .1, A, 'glow').box(.02, .016, n + .1, n + .1, -.05, n / 2, B, 'glow');
        // lighting truss along both walls
        const S = '#3b3d46'; for (const y of [2.84, 3.0]) b.box(n - .2, .024, .024, n / 2 + .1, y, .36, S, 'steel').box(.024, .024, n - .2, .36, y, n / 2 + .1, S, 'steel'); for (let i = .5, k = 0; i < n - .2; i += .32, k++) b.box(.014, .22, .014, i, 2.82, .36, S, 'steel', { rz: k % 2 ? .8 : -.8 }).box(.014, .22, .014, .36, 2.82, i, S, 'steel', { rx: k % 2 ? -.8 : .8 }); for (let i = 2; i < n; i += 3) b.box(.02, .02, .36, i, 2.92, .18, S, 'steel').box(.36, .02, .02, .18, 2.92, i, S, 'steel');
        for (const [i, s] of this.heads(n)) { const x = s ? .36 : i, z = s ? i : .36; b.box(.2, .04, .2, x, 2.8, z, '#101015', 'satin'); for (const q of [-.11, .11]) b.box(s ? .06 : .018, .2, s ? .018 : .06, x + (s ? 0 : q), 2.61, z + (s ? q : 0), '#101015', 'satin'); } const g = new T.Group(); g.add(b.build(Models.SOLID)); return g;
      });
      part('door', [d('door'), sim.name, this.fonts], out => { const g = Style.door(sim.name, d('door'), A, B, out); g.position.set(DOOR_X + .5, 0, n + .12); return g; }); part('path', d('path'), () => { const m = Style.path(d('path'), A, B); m.position.z = n; return m; });
      part('sign', [d('sign'), sim.name, this.fonts], () => { const w = Math.min(6.2, n * .54), h = w * .2, g = Style.sign(sim.name, w, h, d('sign'), A, B); g.position.set(n - w / 2 - .35, 2.98 + h / 2, -.02); return g; });
      if (this.sized !== n) { this.sized = n; this.sun.position.set(n / 2 + 7, 17, n / 2 + 3); this.sun.target.position.set(n / 2, 0, n / 2); Object.assign(this.sun.shadow.camera, { left: -n * .85, right: n * .85, top: n * .85, bottom: -n * .85, far: 48 }); this.sun.shadow.camera.updateProjectionMatrix(); this.frame(); }
    }
    // Soft shade on the floor round everything that stands on it
    shade(sim) {
      const n = this.n, K = 10, S = n * K; let a = new Float32Array(S * S), b = new Float32Array(S * S);
      for (const o of sim.items) { const it = ITEMS[o.id]; if (it.layer === 'ceil' || it.layer === 'wall' || it.layer === 'floor' && !it.kind) continue; const full = it.layer === 'obj' ? .95 : .5; for (const [x, y] of G.footprint(o.id, o.x, o.y, o.r)) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) a[(y * K + j) * S + x * K + i] = full; }
      for (let i = 0; i < S; i++) for (let j = 0; j < 3; j++) { a[j * S + i] = Math.max(a[j * S + i], .6); a[i * S + j] = Math.max(a[i * S + j], .6); }
      for (let p = 0; p < 4; p++) { const R = 2, dx = p % 2 ? S : 1; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let s = 0; const at = p % 2 ? j : i; for (let k = -R; k <= R; k++) s += a[j * S + i + Math.max(-at, Math.min(S - 1 - at, k)) * dx]; b[j * S + i] = s / (2 * R + 1); } [a, b] = [b, a]; }
      if (this.uAO.value) this.uAO.value.dispose(); const t = this.uAO.value = new T.DataTexture(Uint8Array.from(a, v => v * 255), S, S, T.LuminanceFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
    }
    // Height of the floor at a point: dance floors and lounges sit a little higher, some lounges are raised.
    level(sim, x, y, sit) { const t = sim.grid.at(Math.floor(sit ? sit[0] : x), Math.floor(sit ? sit[1] : y)), o = t && t.floor && sim.byUid(t.floor), it = o && ITEMS[o.id]; return !it ? 0 : it.raise || (sit ? 0 : it.kind === 'vip' ? .05 : .08); }
    heads(n) { return [[n * .24, 0], [n * .5, 0], [n * .78, 0], [n * .24, 1], [n * .5, 1], [n * .78, 1]]; }
    // Middle of a piece on the floor plan. Wall pieces stand a little off the wall when it has a lower wall.
    mid(o) { const it = ITEMS[o.id], odd = o.r % 2, k = it.layer === 'wall' ? this.gap : 0; return [o.x + (odd ? it.d : it.w) / 2 + (odd ? k : 0), o.y + (odd ? it.w : it.d) / 2 + (odd ? 0 : k)]; }
    // The colours and choices of a piece, ready for the model
    looks(o) { const u = dressed(o, this.light); if (ITEMS[o.id].words && !u.w) u.w = ITEMS[o.id].text || this.club || ''; return u; }
    furnish(sim) {
      while (this.things.children.length) free(this.things.children[0]); this.floors = []; this.djs = []; this.balls = []; this.flames = []; this.moves = []; this.acts = []; this.club = sim.name; const [A, B] = this.light, spots = []; this.shade(sim);
      for (const o of sim.items) {
        const it = ITEMS[o.id], u = this.looks(o), g = furniture(o.id, u), extra = Surfaces.dress(g, o.id, u, this.uRef), [x, z] = this.mid(o); g.position.set(x, it.layer === 'obj' && this.level(sim, o.x, o.y, [o.x, o.y]) || 0, z); g.rotation.y = -o.r * Math.PI / 2; g.userData.uid = o.uid; g.visible = !(this.ghost && this.ghost.hide === o.uid);
        if (it.kind === 'dance') this.floors.push({ g, m: extra.floor });
        if (it.kind === 'dj') { const p = person({ skin: 1, hair: '#0c0a0c', hs: 'short', fit: 'shirt', top: '#121116', bot: '#121116', acc: 'phones' }); p.position.set(0, it.stand !== undefined ? it.stand : it.tier > 4 ? .28 : 0, -.42); g.add(p); this.djs.push({ p, g, u, tier: it.tier, screen: extra.screen }); }
        this.moves.push(...extra.move); for (const p of extra.act || []) this.acts.push({ p, id: o.uid }); if (it.layer === 'ceil' || it.layer === 'wall') g.children[0].castShadow = false;
        if (o.id === 'ball') { this.balls.push(g); this.moves.push(t => { g.children[0].rotation.y = t * .25; }); } if (o.id === 'c_balls') this.balls.push(g); if (o.id === 'flamingo') this.flames.push(g.children[0]); if (extra.flame) this.flames.push(extra.flame);
        const rank = D.rankOf(sim.lvOf(o.id)); if (rank && it.kind) { const r = Models.trim(it.w, it.d, rank); if (it.raise) r.position.y = .001; g.add(r); }
        this.things.add(g);
      }
      const get = k => sim.kind(k).map(o => ({ p: this.mid(o), u: this.looks(o), t: ITEMS[o.id].tier })), fl = get('dance'); this.focus = fl.length ? fl.reduce((s, { p }) => [s[0] + p[0] / fl.length, s[1] + p[1] / fl.length], [0, 0]) : [this.n / 2, this.n / 2];
      get('bar').slice(0, 2).forEach(({ p, u, t }) => spots.push([p, 1.7, t === 5 || u.t ? mixc(u.A, '#ffffff', .25) : '#ff9a4a', t === 5 ? 1 : 1.2 + t * .12, 5])); get('dj').forEach(({ p, u, t }) => spots.push([p, 2.2, u.B, 1.1 + t * .25, 6.5])); fl.slice(0, 2).forEach(({ p, u, t }, i) => spots.push([p, 2.6, i && !u.t ? u.B : u.A, 1.3 + t * .25, 7.5, 1])); spots.push([[this.n * .65, this.n * .62], 4, B, .55, this.n]);
      this.lamps.forEach((l, i) => { const s = spots[i]; l.intensity = s ? s[3] : 0; l.userData = { base: l.intensity, beat: s && s[5] }; if (s) { l.position.set(s[0][0], s[1], s[0][1]); l.color.copy(lin(s[2])); l.distance = s[4]; } });
    }
    setGhost(p) {
      if (this.ghost) { free(this.ghost); this.ghost = null; } const hide = p ? p.uid || p.swap || 0 : 0; for (const o of this.things.children) o.visible = !hide || o.userData.uid !== hide; if (!p) return;
      const g = new T.Group(), it = ITEMS[p.id], u = this.looks(p), m = furniture(p.id, u, material({ transparent: true, opacity: .92, emissive: '#2a2a30' }, .9)), [x, z] = this.mid(p), wall = it.layer === 'wall'; m.position.set(x, wall ? 0 : .06, z); m.rotation.y = -p.r * Math.PI / 2; m.children.forEach(k => { k.userData.own = true; k.castShadow = false; }); Surfaces.dress(m, p.id, u); g.hide = hide; g.add(m);
      const mat = (c, o) => new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: o, depthTest: false }), tile = (x, y, c, s, o) => { const q = new T.Mesh(new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2), mat(c, o)); q.position.set(x + .5, .1, y + .5); q.userData.own = true; g.add(q); }, ok = p.ok ? '#3ddc84' : '#ff2638';
      if (wall) { const q = new T.Mesh(new T.PlaneGeometry(it.w - .04, 2), mat(ok, p.ok ? .2 : .5)); q.position.set(0, 1.62, -.44); q.userData.own = true; m.add(q); for (let i = 0; i < it.w; i++) tile(p.r ? 0 : p.x + i, p.r ? p.y + i : 0, ok, .5, .5); }
      else for (const [x, y] of G.footprint(p.id, p.x, p.y, p.r)) tile(x, y, ok, .96, p.ok && it.layer === 'floor' ? .1 : .55); for (const [x, y] of G.anchors(p)) tile(x, y, '#e3c07a', .36, .8);
      this.ghost = g; this.scene.add(g);
    }

    lights(sim, t, bpm, music) {
      const n = this.n, ph = this.beat || 0, hot = sim.hot || this.bass, B0 = this.build || 0, pulse = music && Settings.flashing ? .82 + .18 * Math.cos(ph * Math.PI * 2) : .9, [A, B] = this.light, up = new T.Vector3(0, 1, 0), v = new T.Vector3(), heads = this.heads(n), star = sim.guests.find(g => g.star), k = (music ? 1 : .3) * (hot ? 1.4 : 1) * (1 - .7 * B0) * (1 + (still ? 0 : 1.1 * (this.flash || 0)) + (this.bass ? .3 : 0)), tt = still ? 3 : t, show = sim.design('show').id, haze = [0, .45, 1, 1.7][sim.air.haze], F = this.focus, C = Math.max(.8, Math.min(n - .6, 99)), keep = q => Math.max(.8, Math.min(C, q)), near = 1 - .5 * Math.max(0, Math.min(1, (this.zoom - 1) / 2)); this.uT.value = still ? 3 : t;
      const mood = sim.air.mood; this.bright = [.78, 1, 1.2][mood]; this.hemi.intensity = [.1, .2, .55][mood]; this.sun.intensity = [.28, .42, .8][mood]; if (!this.q) this.r.toneMappingExposure = 1.15 * this.bright;
      this.beams.forEach((o, i) => {
        this.shine[i].k = 0;         const h = heads[i], on = h || star; o.b.visible = !!on && (haze > 0 || !h); o.p.visible = !!on; if (!on) return; let x, z, e = 1, c;
        if (h) { o.a.set(h[1] ? .36 : h[0], 2.62, h[1] ? h[0] : .36); [x, z, e] = (SHOW[show] || SHOW.sweep)(i, tt, still ? 2 : ph, F, n, h); x = keep(x + (F[0] - x) * B0); z = keep(z + (F[1] - z) * B0); }
        else { o.a.set(star.x - 2, 7, star.y - 2); x = star.x; z = star.y; }
        const U = o.b.material.uniforms, r = h && show === 'rainbow'; c = r ? new T.Color().setHSL((tt * .06 + i / 6) % 1, 1, .52).convertSRGBToLinear() : lin(h ? (Math.floor(i + tt * .12) % 2 ? A : B) : '#ffe8c0'); v.set(x, .05, z).sub(o.a).normalize(); if (h) { o.h.position.copy(o.a); o.h.quaternion.setFromUnitVectors(up, v); o.l.material.color.copy(c).multiplyScalar(2.4 * k * pulse * (.12 + .88 * e)); o.a.addScaledVector(v, .16); }
        U.a.value.copy(o.a); U.e.value.set(x, .05, z); U.w.value.set(h ? .07 : .1, h ? .62 : .8); U.c.value.copy(c); U.k.value = h ? .62 * k * pulse * e * haze * near : .5; U.t.value = tt; o.p.position.set(x, .13, z); o.p.scale.setScalar(h ? 2.9 : 2.6); o.p.material.color.copy(c).multiplyScalar(h ? .5 * k * pulse * e : .55); const S = this.shine[i]; S.p.copy(o.a); S.d.copy(v); S.c.copy(c); S.k = h ? 1.25 * k * pulse * e : 1.6;
      });
      for (const l of this.lamps) if (l.userData.base) l.intensity = l.userData.base * (l.userData.beat ? pulse * k : 1);
      for (const m of this.mist) { const U = m.material.uniforms; m.visible = this.q > 0 && music && haze > 0; m.scale.set(n, 1, n); m.position.x = m.position.z = n / 2; U.n.value = n; U.t.value = tt; U.F.value.set(...F); U.A.value.copy(lin(A)); U.B.value.copy(lin(B)); U.k.value = haze * (hot ? .2 : .1) * pulse * near; }
      const ball = this.balls[0]; this.mirror.visible = !!ball && music; if (ball) { this.mirror.position.x = ball.position.x; this.mirror.position.z = ball.position.z; this.mirror.scale.setScalar(Math.min(12, n * .8)); this.mirror.rotation.y = still ? 0 : t * .09; this.mirror.material.color.copy(lin('#dfe6ff', .3 * k)); }
      const dj = this.djs[0]; this.laser.visible = !!dj && music && sim.air.laser > 0 && (sim.air.laser > 1 || dj.tier > 3 || dj.tier > 1 && hot || this.bass); if (this.laser.visible) { const { p0, p1 } = this.laser.geometry.attributes, r = dj.g.rotation.y, f = still ? 0 : Math.sin(t * .5) * .5, G = dj.g.position; for (let i = 0; i < this.lasers; i++) { // each ray stops at the edge of the room
          const a = r + f + (i - (this.lasers - 1) / 2) * .12, dx = Math.sin(a), dz = Math.cos(a), x0 = G.x + Math.sin(r) * .7, z0 = G.z + Math.cos(r) * .7, L = Math.max(0, Math.min(dx > .01 ? (n - x0) / dx : dx < -.01 ? -x0 / dx : 99, dz > .01 ? (n - z0) / dz : dz < -.01 ? -z0 / dz : 99)), y1 = .55 + (still ? 0 : Math.sin(t * .8 + i * .3) * .5);
          for (let q = 0; q < 4; q++) { p0.setXYZ(i * 4 + q, x0, 2.2, z0); p1.setXYZ(i * 4 + q, x0 + dx * L, y1, z0 + dz * L); } } p0.needsUpdate = p1.needsUpdate = true; this.laser.material.uniforms.c.value.copy(lin(this.light[Math.floor(tt / 8) % 2], 2.2)); }
      const beat = still ? 2.3 : Settings.flashing ? ph : ph * .25, set = (m, on) => { if (m) { m.material.uniforms.t.value = beat; m.material.uniforms.on.value = on; } };
      for (const f of this.floors) set(f.m, music ? (hot ? 1.5 : 1) * pulse * (1 - .6 * B0) * (1 + (still ? 0 : .8 * (this.flash || 0))) : 0); for (const d of this.djs) set(d.screen, music ? (hot ? 1.4 : .9) : .05); if (!still) { const on = music ? (hot ? 1.4 : 1) * pulse : .35; for (const f of this.moves) f(t, ph, on); for (const f of this.parts.door.out.move) f(t, ph, on); for (const f of this.flames) f.scale.set(1 + Math.sin(t * 9) * .015, 1 + Math.sin(t * 7.3) * .02, 1); }
    }
    // Hands the moving heads to the materials, seen from the camera that is about to draw
    lit(cam) { const { p, d, c, n } = Surfaces.BEAMS, M = cam.matrixWorldInverse; n.value = this.q ? 7 : 0; this.shine.forEach((s, i) => { p.value[i].copy(s.p).applyMatrix4(M); d.value[i].copy(s.d).transformDirection(M); c.value[i].copy(s.c).multiplyScalar(s.k); }); }
    draw(sim, dt) {
      for (const k in this.want) { const d = this.want[k] - this.inset[k]; if (d) { this.inset[k] = Math.abs(d) < 1 || still ? this.want[k] : this.inset[k] + d * Math.min(1, dt * 9); this.stale = true; } } const calm = !still && !this.ghost && !this.pick; this.drift = Math.max(0, Math.min(1, (this.drift || 0) + (calm ? dt : -dt) * .5)); if (this.n && (this.stale || this.drift)) { this.sway = Math.sin(this.t * .13) * .035 * this.drift; this.stale = false; this.frame(); }
      this.t += dt; const t = this.t, bpm = D.TRACKS[sim.track].bpm, music = sim.has('dj'), r = this.r;
      const key = [sim.room, sim.city, this.W > this.H, sim.styleKey, sim.name, sim.nonce, this.fonts].join('|'); if (key !== this.key) { this.key = key; this.room(sim); }
      const ik = [sim.nonce, sim.city, sim.grid.version, this.light, sim.look || 0, this.gap, sim.name, this.fonts].join('|'); if (ik !== this.ikey) { this.ikey = ik; this.furnish(sim); }
      const beat = this.beat = (this.beat || 0) + dt * bpm / 60, bass = sim.bass && music, hot = (sim.hot || bass) && music, live0 = music && !still, style = D.TRACKS[sim.track].genre, tt = still ? 3 : t; if (bass && !this.bass) this.hit(sim); this.bass = bass; const drop = bass || sim.hot && music && !sim.rising && this.beat % 32 < 8; this.build = sim.rising && music ? Math.min(1, (this.build || 0) + dt * .55) : 0; this.flash = Math.max(0, (this.flash || 0) - dt * 1.3); const thump = still || !bass && !this.flash ? 0 : .055 * this.flash * this.flash + (bass ? .012 * Math.exp(-(this.beat % 1) * 5) : 0) - .02 * this.build; if (thump !== this.thump) { this.thump = thump; this.stale = true; }
      if (hot && !this.wasHot && !still && !bass) { this.cheer = 2.4; this.party(sim); } this.wasHot = hot; this.cheer = Math.max(0, (this.cheer || 0) - dt); if (drop && !still && (!this.dropped || bass && Math.floor(this.beat / 8) !== this.jetAt)) { this.jets(); this.jetAt = Math.floor(this.beat / 8); } this.dropped = drop;
      for (const d of this.djs) animate(d.p, { mode: live0 ? 'dj' : 'idle', t: tt, beat: this.beat, id: 3, hot, dt }); for (const a of this.acts) animate(a.p, { mode: live0 ? 'dance' : 'idle', move: live0 && drop ? 'jump' : '', style, t: tt, beat: this.beat, id: a.id, hype: 3, energy: 1.15, dt }); this.lights(sim, t, bpm, music); this.city.move(t); this.sparks(dt); this.fall(dt); this.crew(sim, t); if (this.pick) this.pick.children[0].material.opacity = still ? .9 : .7 + .3 * Math.sin(t * 4); let foot = 0; const M4 = new T.Matrix4();

      const seen = new Set();
      const suit = sim.design('team'); for (const a of sim.guests.concat(sim.staff, sim.hands, sim.player)) {
        seen.add(a.id); let p = this.people.get(a.id); const look = a.kind === 'staff' ? Style.outfit(a.look, suit) : a.look;
        if (!p || p.look !== look) {
          if (p) { if (p.s) p.g.remove(p.s); free(p.g); } p = { g: person(look, a.kind === 'player' || !!a.star), look, face: a.face, star: a.star }; if (a.role === 'cleaner') { const b = p.g.userData.broom = new T.Mesh(TOOLS.broom, Models.SOLID); b.userData.shared = true; b.castShadow = true; p.g.add(b); } const k = a.kind === 'player' ? 1.04 : (Models.FEM[a.look.fit] ? .95 : 1) + (a.id * 7 % 5 - 2) * .013; p.g.scale.setScalar(k * (a.look.big ? 1.06 : 1)); this.people.set(a.id, p); this.folk.add(p.g);
          if (a.kind === 'player' || a.kind === 'boss') { const ring = new T.Mesh(new T.RingGeometry(...(a.kind === 'boss' ? [.24, .255] : [.3, .325]), 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: lin('#e3c07a', 1.4) })); ring.position.y = .13; ring.userData.own = true; p.g.add(ring); }
        }
        const g = p.g, sit = a.sit, on = sim.grid.at(Math.floor(a.x), Math.floor(a.y)), lift = a.state === 'queue' ? -.28 : this.level(sim, a.x, a.y, sit), P = g.position, X = sit ? sit[0] : a.x, Z = sit ? sit[1] : a.y;
        // Glide on to a seat or up a step instead of jumping there.
        const far = !p.seen || still || Math.hypot(X - P.x, Z - P.z) > 3, ease = far ? 1 : Math.min(1, dt * (sit || p.sat > 0 ? 7 : 30)); p.sat = sit ? .6 : Math.max(0, (p.sat || 0) - dt); p.seen = 1; P.set(P.x + (X - P.x) * ease, P.y + (lift - P.y) * (far ? 1 : Math.min(1, dt * 12)), P.z + (Z - P.z) * ease); if (!sit && foot < 110) this.feet.setMatrixAt(foot++, M4.makeScale(.72, 1, .72).setPosition(P.x, P.y + .014, P.z)); const to = a.state === 'dance' && music && !a.moving && this.djs[0] ? Math.atan2(this.djs[0].g.position.x - P.x, this.djs[0].g.position.z - P.z) + ((a.id * 37 % 20) / 10 - 1) * .75 : a.face; let df = to - p.face; df = Math.atan2(Math.sin(df), Math.cos(df)); p.face += df * Math.min(1, dt * 8); g.rotation.y = p.face;
        const moved = far ? 0 : Math.hypot(P.x - p.x0, P.z - p.z0); p.x0 = P.x; p.z0 = P.z; p.v = (p.v || 0) + ((dt ? moved / dt : 0) - (p.v || 0)) * Math.min(1, dt * 10); const stride = Math.max(.1, Math.min(.3, .09 + p.v * .115)); p.step = (p.step || a.id) + moved / (3.33 * stride) * 6.283;
        const o = this.acting(sim, a, p, sit, on, music), hold = a.drink > 0; Object.assign(o, { t: tt + a.id * .7, ph: p.step, stride, id: a.id, hold, style, hype: sim.tier, energy: .75 + sim.tier * .12 + (a.star ? .15 : 0), hot, dt: still ? undefined : dt }); if (music && !still) o.beat = this.beat;
        if (this.cheer > 0 && !sit && a.kind === 'guest' && a.state !== 'queue' && o.mode !== 'walk') o.mode = 'cheer'; else if (o.mode === 'dance') { if (still) o.mode = 'idle'; else if (drop) o.move = 'jump'; else if (this.build) o.move = 'clap'; }
        else if (live0 && a.kind === 'guest' && a.state !== 'queue' && a.state !== 'leave' && !a.trouble && (bass || this.build) && (o.mode === 'idle' || o.mode === 'chat')) { o.mode = 'dance'; o.move = bass ? 'jump' : 'clap'; } // whoever finds no room on the floor joins in on the spot
        const aim = o.mode === 'walk' || sit ? 0 : this.look(a, p, dt); p.gaze = (p.gaze || 0) + (aim - (p.gaze || 0)) * Math.min(1, dt * 3); o.gaze = Math.abs(p.gaze) > .04 ? p.gaze : 0; animate(g, o);
        const tool = hold && o.mode !== 'bar' ? 'glass' : { bar: 'shaker', sing: 'mic', phone: 'phone' }[o.mode] || ''; if (tool !== (p.tool || '')) { p.tool = tool; if (p.held) { p.held.parent.remove(p.held); p.held = null; } if (tool) { p.held = new T.Mesh(TOOLS[tool], Models.SOLID); p.held.userData.shared = true; p.held.position.set(0, -.28, .02); p.held.rotation.x = 1.5; g.userData.bones[FR].add(p.held); } }
        const want = a.kind !== 'guest' ? '' : a.trouble && a.state !== 'queue' ? 'trouble' : a.state === 'leave' ? (a.why === 'angry' ? 'angry' : a.why === 'happy' ? 'love' : '') : a.state === 'waitDrink' ? 'drink' : a.bladder > 75 ? 'wc' : a.patience < 25 ? 'angry' : sim.ask >= 0 && a.genre === sim.ask && a.id % 2 && a.state !== 'queue' ? 'ask' : '';
        if (want !== p.want) { p.want = want; if (p.s) { g.remove(p.s); p.s = null; } if (want) { p.s = new T.Sprite(icon(want)); const z = want === 'trouble' ? .5 : .38; p.s.scale.set(z, z, 1); p.s.position.y = 1.78; p.s.renderOrder = 5; g.add(p.s); } }
      }
      this.feet.count = foot; this.feet.instanceMatrix.needsUpdate = true;
      for (const [id, p] of this.people) if (!seen.has(id)) { if (p.s) p.g.remove(p.s); free(p.g); this.people.delete(id); }

      const live = new Set();
      for (const c of sim.coins) { live.add(c.id); let m = this.props.get(c.id); if (!m) { m = new T.Mesh(this.cash, Models.SOLID); const h = new T.Mesh(this.haloGeo, this.halo); m.userData.shared = h.userData.shared = true; h.position.y = .01; m.add(h); m.rotation.y = c.id; this.props.set(c.id, m); this.bits.add(m); } m.position.set(c.x, .14 + Math.max(0, this.level(sim, c.x, c.y) - .08), c.y); m.scale.setScalar(c.t > 20 ? .6 : .88 + (still ? 0 : Math.sin(t * 3 + c.id) * .05)); }
      for (const c of sim.trash) { live.add(c.id); if (!this.props.has(c.id)) { const m = new Builder().cyl(.045, .035, .13, .06, -.02, 0, '#8a8890', 'gloss', { rz: 1.5, seg: 8 }).cyl(.04, .03, .1, -.1, -.01, .07, '#8a1626', 'satin', { rx: 1.5, rz: .5, seg: 8 }).box(.13, .008, .09, .02, .005, -.13, '#5b5750', 'matte', { ry: .6 }).build(); m.position.set(c.x, .1 + Math.max(0, this.level(sim, c.x, c.y) - .08), c.y); this.props.set(c.id, m); this.bits.add(m); } }
      for (const [id, m] of this.props) if (!live.has(id)) { free(m); this.props.delete(id); }

      r.shadowMap.needsUpdate = true;
      if (this.mirrors) { const hide = [this.floorMesh, this.city.floor, this.city.sky, ...(this.city.air ? [this.city.air] : []), this.feet, this.fx, ...this.floors.map(f => f.g).filter(g => g.visible)]; hide.forEach(o => { o.visible = false; }); const bg = this.scene.background; this.scene.background = null; r.setClearColor(0, 1); this.lit(this.rcam); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.rcam); this.post.soften(this.rt, this.rt2); this.scene.background = bg; hide.forEach(o => { o.visible = true; }); }
      this.lit(this.cam); if (this.glow) { r.setRenderTarget(this.post.main); r.clear(); r.render(this.scene, this.cam); this.calls = r.info.render.calls; this.post.render(t, this.bright, this.blurs()); } else { r.setRenderTarget(null); r.render(this.scene, this.cam); }
      // Step the effects down if this device cannot keep up.
      this.pace += (dt - this.pace) * .05; if (this.auto && this.q && ++this.frames > 40) { this.slow += dt > .045 ? 1 : -.6; this.slow = Math.max(0, this.slow); if (this.slow > 45) this.setQuality(this.q - 1); }
    }

    // Soft focus: everything well behind and in front of the club loses its edge, more so close up
    blurs() { const n = this.n, Y = (x, y, z) => 1 - this.project(x, z, y)[1] / this.H, z = Math.max(0, Math.min(1, (this.zoom - 1.2) / 1.5)); return z > .6 ? [.5 + .2, 1.12, .5 - .24, -.1, z] : [Y(0, 3.4, 0) + .06, Y(0, 3.4, 0) + .4, Y(n, 0, n) - .04, Y(n, 0, n) - .34, .5]; }

    // What somebody is doing right now, as a mode for Models.animate
    acting(sim, a, p, sit, on, music) {
      if (sit) return { mode: 'sit' }; const sour = a.trouble || a.state === 'leave' && a.why === 'angry'; if (a.moving && p.v > .12) return { mode: 'walk', mood: sour ? 'angry' : '' };
      if (a.kind === 'staff') return a.role === 'bouncer' ? { mode: 'guard' } : a.busy ? { mode: a.role === 'bartender' ? 'bar' : 'clean' } : { mode: 'idle' };
      if (a.kind === 'boss') return { mode: a.busy ? 'phone' : a.job === 'door' ? 'guard' : 'idle', mood: a.busy ? '' : 'cross' };
      if (a.kind === 'player') return { mode: music && on && on.roomZone === 'Dance floor' ? 'dance' : 'idle' };
      if (a.trouble && a.state !== 'queue') return { mode: 'rage' }; if (a.state === 'dance') return { mode: music ? 'dance' : 'idle' };
      if (a.state === 'game') { const o = sim.byUid(a.claimUid); return { mode: !a.moves ? 'work' : o && o.id === 'g_karaoke' ? 'sing' : music ? 'dance' : 'idle' }; }
      if (a.state === 'waitDrink') return { mode: 'order', mood: a.patience < 40 || a.wait > 8 ? 'late' : '' }; if (a.state === 'table') return { mode: 'chat' };
      return { mode: p.pal && a.state !== 'queue' ? 'chat' : 'idle' };
    }
    // Heads turn to a star who is in the room, or to whoever stands next to you
    look(a, p, dt) {
      p.see = (p.see || 0) - dt; if (p.see <= 0) { p.see = .4 + (a.id % 5) * .08; p.pal = null; p.at = null; if (a.kind !== 'guest' || a.state === 'dance') return 0; let bd = 1.5; for (const [id, q] of this.people) { if (id === a.id || !q.seen) continue; const d = Math.hypot(q.g.position.x - p.g.position.x, q.g.position.z - p.g.position.z); if (q.star && !a.star && d < 6) { p.at = q; break; } if (d < bd && !(q.v > .3)) { bd = d; p.at = p.pal = q; } } }
      if (!p.at) return 0; const f = Math.atan2(p.at.g.position.x - p.g.position.x, p.at.g.position.z - p.g.position.z) - p.face, d = Math.atan2(Math.sin(f), Math.cos(f)); return Math.abs(d) > 2.2 ? 0 : d;
    }
    // Paper confetti over the dance floor when the party peaks
    party() {
      const N = 240, [A, B] = this.light, C = [A, B, '#ffd27a', '#ffffff'].map(c => lin(c, 1.6)), m = new T.InstancedMesh(new T.PlaneGeometry(.085, .05), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .4, metalness: .5, envMapIntensity: 1.5 }), N), F = this.focus, L = []; m.userData.own = true; m.frustumCulled = false;
      for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, s = Math.sqrt(Math.random()) * this.n * .36; m.setColorAt(i, C[i % 4]); L.push({ x: F[0], z: F[1], dx: Math.sin(a) * s, dz: Math.cos(a) * s, up: 1.2 + Math.random() * 1.9, w: 2 + Math.random() * 4, s: 4 + Math.random() * 8, f: .6 + Math.random() * .5, at: Math.random() * .3 }); } this.fx.add(m); this.confetti.push({ m, L, t: 0 });
    }
    fall(dt) {
      for (const w of this.waves) { w.t += dt; const q = Math.max(0, w.t) / 1.1; w.m.scale.setScalar(.01 + this.n * .58 * (1 - Math.pow(1 - Math.min(1, q), 2))); w.m.material.opacity = Math.pow(Math.max(0, 1 - q), 1.4); if (q >= 1) free(w.m); } this.waves = this.waves.filter(w => w.t < 1.1);
      const M = this.m4 || (this.m4 = new T.Matrix4()), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(); for (const c of this.confetti) { c.t += dt; c.L.forEach((l, i) => { const t = Math.max(0, c.t - l.at), k = 1 - Math.exp(-2.4 * t), y = 1.6 + l.up * k - l.f * Math.max(0, t - k / 2.4), on = y > .16, q = on ? t : (1.6 + l.up) / l.f + .4, fade = Math.max(0, Math.min(1, 7 - c.t)); P.set(l.x + l.dx * k + Math.sin(q * l.w + i) * .13, Math.max(.16, y), l.z + l.dz * k + Math.cos(q * l.w * .8 + i) * .13); on ? E.set(i + t * l.s, i * 2 + t * l.s * .7, t * l.w) : E.set(-Math.PI / 2, 0, i); Q.setFromEuler(E); S.setScalar(t ? fade : 0); c.m.setMatrixAt(i, M.compose(P, Q, S)); }); c.m.instanceMatrix.needsUpdate = true; if (c.t > 7) { free(c.m); c.m.dispose(); } } this.confetti = this.confetti.filter(c => c.t <= 7);
      for (const j of this.puffs) { j.t += dt; const u = j.b.material.uniforms, y = 3 * (1 - Math.pow(1 - Math.min(1, j.t * 2.4), 2)); u.e.value.set(j.x, .1 + y, j.z); u.w.value.set(.05 + j.t * .22, .3 + y * .13 + j.t * .45); u.k.value = 1.5 * Math.pow(Math.max(0, 1 - j.t / 1.5), 1.6); u.t.value = j.t * 6 + j.x; if (j.t > 1.5) free(j.b); } this.puffs = this.puffs.filter(j => j.t <= 1.5);
    }
    // The bass drops: the bar starts over, confetti, smoke, and a ring of light that runs over the floor
    hit() {
      this.beat = Math.ceil((this.beat || 0) / 32) * 32; if (still) return; this.flash = Settings.flashing ? 1 : 0; this.jetAt = -1; this.party(); for (const [i, c] of this.light.entries()) { const geo = new T.RingGeometry(.7, 1, 72, 4).rotateX(-Math.PI / 2), P = geo.attributes.position, C = []; for (let q = 0; q < P.count; q++) { const e = Math.max(0, Math.sin((Math.hypot(P.getX(q), P.getZ(q)) - .7) / .3 * Math.PI)); C.push(e, e, e); } geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: lin(c, .9), vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.userData.own = true; m.position.set(this.focus[0], .2, this.focus[1]); m.scale.setScalar(.01); this.fx.add(m); this.waves.push({ m, t: -i * .22 }); }
    }
    // Cold smoke shoots up at the corners of the dance floor
    jets() {
      const f = this.floors[0]; if (!f) return; const box = new T.Box3().setFromObject(f.g); for (const [x, z] of [[box.min.x, box.min.z], [box.max.x, box.min.z], [box.min.x, box.max.z], [box.max.x, box.max.z]]) { const b = new T.Mesh(this.beams[0].b.geometry, beamMat()), u = b.material.uniforms; u.a.value.set(x, .1, z); u.e.value.set(x, .2, z); u.c.value.copy(lin('#cfd8ff')); b.userData.shared = b.userData.own = true; b.frustumCulled = false; b.renderOrder = 4; this.fx.add(b); this.puffs.push({ b, x, z, t: 0 }); }
    }
    // One builder hammers away beside each piece that is being upgraded.
    crew(sim, t) {
      const key = [this.ikey, ...sim.works.map(u => u.id)].join(); if (key !== this.crewKey) {
        this.crewKey = key; for (const w of this.workers || []) free(w.g); this.workers = [];
        sim.works.forEach((u, i) => {
          const o = sim.items.find(k => k.id === u.id); if (!o) return; const it = ITEMS[o.id], [w, d] = o.r % 2 ? [it.d, it.w] : [it.w, it.d], X = o.x + w / 2, Z = o.y + d / 2, taken = G.anchors(o).map(String), at = [];
          // Beside the piece, away from where guests stand and on the side the camera sees
          for (let x = o.x - 1; x <= o.x + w; x++) for (let y = o.y - 1; y <= o.y + d; y++) if ((x < o.x || x >= o.x + w) !== (y < o.y || y >= o.y + d) && sim.grid.walk(x, y)) at.push([x, y, (taken.includes([x, y].join()) ? 0 : 9) + x + y]);
          if (it.layer === 'ceil') at.push([o.x, o.y, 99]); if (!at.length) return; const [x, y] = at.sort((a, b) => b[2] - a[2])[0];
          const g = person({ skin: (i * 2 + 1) % 5, hair: '#24160f', hs: 'short', fit: 'vest', top: '#c96a14', bot: '#2a2d3a', acc: 'helmet' }), h = new T.Mesh(HAMMER, Models.SOLID); h.userData.shared = true; h.position.set(0, -.27, .015); h.rotation.x = 1.45; g.userData.bones[FR].add(h);
          const flash = new T.Sprite(new T.SpriteMaterial({ map: radial, color: lin('#ffd27a', 3), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); flash.userData.own = true; flash.scale.set(.5, .5, 1); g.add(flash);
          const dx = X - x - .5, dz = Z - y - .5, r = it.layer === 'ceil' ? Math.PI / 4 : Math.atan2(dx, dz), side = Math.abs(dx) > w / 2 ? [Math.sign(dx) * .22, 0] : Math.abs(dz) > d / 2 ? [0, Math.sign(dz) * .22] : [0, 0]; g.position.set(x + .5 + side[0], this.level(sim, x, y), y + .5 + side[1]); g.rotation.y = side[0] ? Math.sign(dx) * Math.PI / 2 : side[1] ? (dz > 0 ? 0 : Math.PI) : r; g.scale.setScalar(1.02); this.folk.add(g); this.workers.push({ g, flash, i });
        });
      }
      for (const { g, flash, i } of this.workers) { const ph = t * 7 + i * 1.7; pose(g, still ? 'work' : 'hammer', ph, i); const k = still ? 0 : Math.max(0, -Math.cos(ph - .25)); flash.position.set(.17, .74, .42); flash.material.opacity = Math.pow(k, 14); }
    }
    // Brackets round the piece whose panel is open
    setPick(o) {
      const key = o ? [o.uid, o.id, o.x, o.y, o.r].join() : ''; if (key === this.pickKey) return; this.pickKey = key; if (this.pick) { free(this.pick); this.pick = null; } if (!o) return;
      const it = ITEMS[o.id], odd = o.r % 2, wall = it.layer === 'wall', [mx, mz] = this.mid(o), w = wall ? it.w / 2 + .04 : (odd ? it.d : it.w) / 2 + .1, d = wall ? 1.02 : (odd ? it.w : it.d) / 2 + .1, m = new T.MeshBasicMaterial({ color: lin('#ffd27a', 2.2), transparent: true, depthWrite: false }), g = new T.Group(), L = .34;
      // Flat on the floor, or upright on the wall
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (const [a, b, px, pz] of [[L, .05, x * (w - L / 2), z * d], [.05, L, x * w, z * (d - L / 2)]]) { const q = new T.Mesh(wall ? new T.PlaneGeometry(a, b) : new T.PlaneGeometry(a, b).rotateX(-Math.PI / 2), m); q.position.set(px, wall ? pz : 0, wall ? -.36 : pz); q.renderOrder = 3; g.add(q); }
      g.children[0].userData.own = true; g.position.set(mx, wall ? 1.62 : .125, mz); if (wall) g.rotation.y = -o.r * Math.PI / 2; this.pick = g; this.fx.add(g);
    }
    // A finished upgrade: a ring runs out from the piece, light shoots up and sparks fall.
    celebrate(uid) {
      const g = this.things.children.find(k => k.userData.uid === uid); if (!g || still) return; const { x, z } = g.position, c = lin('#ffc65a'), add = o => ({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
      const ring = new T.Mesh(new T.RingGeometry(.9, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial(add({ side: T.DoubleSide }))), ray = new T.Mesh(this.beams[0].b.geometry, beamMat()), N = 40, geo = new T.BufferGeometry(), v = Array.from({ length: N }, (_, i) => { const a = i * 2.4, s = .5 + Math.random(); return [Math.sin(a) * s, 2.6 + Math.random() * 1.8, Math.cos(a) * s]; }); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
      const dust = new T.Points(geo, new T.PointsMaterial(add({ size: 7 * this.r.getPixelRatio(), sizeAttenuation: false, map: radial }))); ring.position.set(x, .16, z); ray.userData.shared = true; ray.frustumCulled = dust.frustumCulled = false; ray.material.uniforms.a.value.set(x, .1, z); ray.material.uniforms.e.value.set(x, 4.4, z); ray.material.uniforms.w.value.set(.5, 1.2); ray.material.uniforms.c.value.copy(c); dust.position.set(x, .4, z);
      for (const m of [ring, ray, dust]) { m.userData.own = true; m.renderOrder = 4; this.fx.add(m); } this.bursts.push({ ring, ray, dust, v, c, t: 0 });
    }
    sparks(dt) {
      for (const b of this.bursts) { b.t += dt; const k = b.t / 1.7, f = Math.max(0, 1 - k), P = b.dust.geometry.attributes.position; b.ring.scale.setScalar(.5 + 3.2 * (1 - Math.pow(1 - Math.min(1, k), 3))); b.ring.material.color.copy(b.c).multiplyScalar(2.4 * f * f); b.ray.material.uniforms.k.value = 1.6 * f * f; b.ray.material.uniforms.t.value = b.t; b.v.forEach(([x, y, z], i) => P.setXYZ(i, x * b.t, Math.max(-.25, y * b.t - 2.7 * b.t * b.t), z * b.t)); P.needsUpdate = true; b.dust.material.color.copy(b.c).multiplyScalar(2.6 * f); if (k >= 1) for (const m of [b.ring, b.ray, b.dust]) free(m); }
      this.bursts = this.bursts.filter(b => b.t < 1.7);
    }

    // ---------- picking ----------
    project(x, y, h = 0) { const v = new T.Vector3(x, h, y).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
    cast(px, py) { this.ray.setFromCamera({ x: px / this.W * 2 - 1, y: 1 - py / this.H * 2 }, this.cam); }
    ground(px, py) { this.cast(px, py); const v = new T.Vector3(); return this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), v) ? [Math.floor(v.x), Math.floor(v.z)] : null; }
    // The stretch of wall under the pointer: [x, y, turn] or null
    wallAt(px, py) {
      this.cast(px, py); const n = this.n, v = new T.Vector3(), hit = (axis, a) => this.ray.ray.intersectPlane(new T.Plane(axis, 0), v) && v[a] >= 0 && v[a] < n && v.y > 0 && v.y < 2.9 ? Math.floor(v[a]) : -1, x = hit(new T.Vector3(0, 0, 1), 'x'); if (x >= 0) return [x, 0, 0]; const z = hit(new T.Vector3(1, 0, 0), 'z'); return z >= 0 ? [0, z, 3] : null;
    }
    item(px, py) { this.cast(px, py); for (const h of this.ray.intersectObjects(this.things.children.flatMap(g => g.children.filter(m => m.isMesh && !m.isInstancedMesh && !m.userData.keep)), false)) { let o = h.object; while (o && !o.userData.uid) o = o.parent; if (o) return o.userData.uid; } return 0; }
    entity(sim, px, py, tight) {
      // Reach in pixels. It is shorter over furniture, so a piece with guests or cash in front of it can still be tapped.
      let best = null, bd = 0; const k = (tight ? .5 : 1) * (matchMedia('(pointer: coarse)').matches ? 1.2 : 1), reach = { coin: 26 * k, trash: 24 * k, trouble: 34 * Math.max(.8, k), serve: 24 * k }, test = (type, a, h) => { const [x, y] = this.project(a.x, a.y, h), d = Math.hypot(x - px, y - py) - reach[type]; if (d < bd) { bd = d; best = { type, id: a.id }; } };
      for (const c of sim.coins) test('coin', c, .15); for (const c of sim.trash) test('trash', c, .1);
      for (const g of sim.guests) if (g.trouble && g.state !== 'queue' && g.state !== 'leave') { test('trouble', g, .8); test('trouble', g, 1.78); }
      for (const g of sim.guests) if (g.state === 'waitDrink') { test('serve', g, .8); test('serve', g, 1.78); }
      return best;
    }

    // ---------- thumbnails for the shop ----------
    thumb(make, size = 192, exposure = 1.3) {
      Surfaces.BEAMS.n.value = 0;
      if (!this.tr) {
        const r = this.tr = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
        this.ts = new T.Scene(); this.ts.environment = environment(r, '#ff1f3d', '#2f6bff'); this.ts.add(new T.HemisphereLight('#cdd6ff', '#1a1416', .3)); for (const [c, k, x, y, z] of [['#fff1e0', 1.25, 3, 5, 7], ['#ff1f3d', 1, -7, 2, -2], ['#2f6bff', 1.1, 7, 3, -4]]) { const l = new T.DirectionalLight(c, k); l.position.set(x, y, z); this.ts.add(l); } this.tc = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
      }
      if (this.tr.domElement.width !== size) this.tr.setSize(size, size, false); const g = make(); this.ts.add(g); g.updateMatrixWorld(true); const s = g.userData.view || g.userData.bound || new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere()), c = s.center, k = s.radius * (g.userData.fit || .9);
      this.tc.position.set(c.x + 9, c.y + (g.userData.top ? 13 : g.userData.view ? 2.5 : 7), c.z + 12); this.tc.lookAt(c); Object.assign(this.tc, { left: -k, right: k, top: k, bottom: -k }); this.tc.updateProjectionMatrix(); this.tr.toneMappingExposure = g.userData.view ? .82 : exposure; this.tr.render(this.ts, this.tc); const url = this.tr.domElement.toDataURL(); free(g); return url;
    }
    // o = the choices made for the piece. Wall pieces are shown on a stretch of wall.
    itemThumb(id, o, size) { return this.thumb(() => {
      const it = ITEMS[id], u = dressed({ ...o, id }, ['#ff1f3d', '#2f6bff']); if (it.words && !u.w) u.w = it.text || this.club || 'Club'; const g = furniture(id, u); Surfaces.dress(g, id, u); if (it.layer === 'floor') g.userData.fit = 1;
      if (it.layer === 'wall') { const w = new T.Mesh(new T.PlaneGeometry(it.w + .3, 2.5), new T.MeshStandardMaterial({ color: '#0c0b10', roughness: .9, metalness: 0, envMapIntensity: .3 })); w.userData.own = true; w.position.set(0, 1.55, -.5); g.add(w); g.userData.fit = .82; }
      if (it.prize && it.layer !== 'wall') { const b = new T.Box3(); g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !m.userData.keep) b.union(new T.Box3().setFromObject(m)); }); if (it.layer === 'ceil') { b.min.y -= .5; b.max.y = 2.95; } g.userData.bound = b.getBoundingSphere(new T.Sphere()); } // the glow round a prize does not count
      return g;
    }, size); }
    // A design of the club, on a corner of the room, a patch of floor or a person
    styleThumb(k, id, A, B, name) {
      const d = { id, c: '' }, shot = (g, x, y, z, r) => { g.userData.view = new T.Sphere(new T.Vector3(x, y, z), r / .9); return g; }, v = { uT: { value: 2 }, uAO: { value: this.flat = this.flat || new T.DataTexture(new Uint8Array([0]), 1, 1, T.LuminanceFormat) }, uRef: { tRef: { value: null }, uRef: { value: 0 }, uTex: { value: new T.Matrix4() } } }, city = { wall: '#241c22' };
      if (k === 'look') return this.lookThumb(id, v, city); if (k === 'show') return this.showThumb(id, A, B); Style.px = 192;
      try {
        return this.thumb(() => {
          const g = new T.Group(), n = 3.3, wall = c => g.add(Style.walls(v, n, { id: c, c: '' }, A, B, city, name)), short = (name.split(' ')[0] || 'Club').slice(0, 7);
          if (k === 'wall') { wall(id); return shot(g, 0, 1.35, 0, 1.12); }
          if (k === 'panel') { wall('concrete'); g.add(Style.panel(n, d, A, B)); return shot(g, 0, .74, 0, .82); }
          if (k === 'line') { wall('concrete'); g.add(Style.lines(n, d, A, B)); return shot(g, 0, 1.62, 0, 1.22); }
          if (k === 'floor') { g.add(Style.floor(v, 4, d, A, B)); g.userData.top = 1; return shot(g, 2, 0, 2, 1.1); }
          if (k === 'path') { g.add(Style.path(d, A, B)); g.userData.top = 1; return g; }
          if (k === 'sign') { g.add(Style.sign(short, 2.5, 1, d, A, B)); return g; }
          if (k === 'door') { g.add(Style.door(short, d, A, B, { move: [] })); return g; }
          const p = person(Style.outfit({ skin: 1, hair: '#24160f', hs: 'quiff', fit: 'vest', top: '#121116', bot: '#121116', acc: '' }, d), 1); pose(p, '', 3, 1); p.rotation.y = .42; g.add(p); return shot(g, 0, 1.1, 0, .44);
        }, 192);
      } finally { Style.px = 0; }
    }
    // A whole look: a corner of the room with its floor, walls and lights
    lookThumb(style, v, city) {
      const n = 3.3, d = k => { const [id, c = ''] = style[k] || [Object.keys(D.STYLE[k].opts)[0]]; return { id, c }; }, l = style.light || ['city'], [A, B] = l[0] === 'own' ? l.slice(1) : D.LIGHTS[l[0]] || ['#ff1f3d', '#2f6bff']; Style.px = 192;
      try { return this.thumb(() => { const g = new T.Group(), f = Style.floor(v, 4, d('floor'), A, B); g.add(Style.walls(v, n, d('wall'), A, B, city, this.club || 'Club', d('line').id === 'none' ? .5 : 1), Style.panel(n, d('panel'), A, B), Style.lines(n, d('line'), A, B), f); g.userData.view = new T.Sphere(new T.Vector3(.1, 1.02, .1), 1.52); return g; }, 192); } finally { Style.px = 0; }
    }
    // Where the beams of a light show fall, drawn from the show itself
    showThumb(id, A, B) {
      const c = document.createElement('canvas'), W = c.width = c.height = 192, x = c.getContext('2d'), n = 8, at = (a, b, h) => [W / 2 + (a - b) * W / 18, W * .36 + (a + b) * W / 34 - h * W / 13]; x.fillStyle = '#17151d'; x.beginPath(); for (const p of [[0, 0], [n, 0], [n, n], [0, n]]) x.lineTo(...at(...p, 0)); x.fill(); x.globalCompositeOperation = 'lighter';
      this.heads(n).forEach((h, i) => { const from = at(h[1] ? .36 : h[0], h[1] ? h[0] : .36, 4.4), [px, pz, e] = SHOW[id](i, 3.4, 6.2, [n / 2, n / 2], n, h), to = at(Math.max(.6, Math.min(n - .6, px)), Math.max(.6, Math.min(n - .6, pz)), 0), col = id === 'rainbow' ? `hsl(${i * 60},100%,58%)` : i % 2 ? A : B, dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, w = 9, k = .3 + .7 * e;
        const g = x.createLinearGradient(...from, ...to); g.addColorStop(0, col); g.addColorStop(1, '#000'); x.globalAlpha = k; x.fillStyle = g; x.beginPath(); x.moveTo(...from); x.lineTo(to[0] - dy / L * w, to[1] + dx / L * w); x.lineTo(to[0] + dy / L * w, to[1] - dx / L * w); x.fill(); x.fillStyle = col; x.globalAlpha = k * .8; x.beginPath(); x.ellipse(to[0], to[1], w * 1.5, w * .8, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.globalAlpha = .4 + .6 * e; x.beginPath(); x.arc(...from, 3.5, 0, 7); x.fill(); }); return c.toDataURL();
    }
    iconThumb(name) { return this.thumb(() => iconModel(name), 192, .92); }
    personThumb(look, face) { return this.thumb(() => { const g = new T.Group(), p = person(look, 1); pose(p, '', 3, 1); p.rotation.y = .42; g.add(p); g.userData.view = face ? new T.Sphere(new T.Vector3(0, 1.4, 0), .16) : new T.Sphere(new T.Vector3(0, 1.255, 0), .265); return g; }); }
  }
  root.View = View;
})(this);
