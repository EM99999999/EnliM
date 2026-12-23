// Draws a Sim with three.js. Reads simulation state, never changes it.
(function (root) {
  const T = THREE, { ITEMS, SIZES, WALLS, FLOORS, DOOR_X } = D, { Builder, person, pose, furniture, accent, material, environment, car, iconModel, RIM, GLASS, HAMMER, FR } = Models;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { lin, canvas, radial, mirror } = Surfaces, mixc = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
  const free = o => { o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); if (m.skeleton) m.skeleton.dispose(); if (m.userData.own) { if (!m.userData.keep) for (const k of ['map', 'bumpMap']) m.material[k] && m.material[k].dispose(); m.material.dispose(); } }); };
  const dots = canvas(512, 512, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); for (let r = 1; r < 9; r++) for (let i = 0; i < r * 8; i++) { const a = i / (r * 8) * 6.283 + r * .2; x.fillStyle = `rgba(255,255,255,${1 - r / 9.5})`; x.beginPath(); x.ellipse(256 + Math.cos(a) * r * 28, 256 + Math.sin(a) * r * 28, 4 + r * .5, 3, a, 0, 7); x.fill(); } });
  const blob = canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.45, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

  // Smooth random values for stone, concrete and wood
  const LAT = Float32Array.from({ length: 65536 }, Math.random), vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), L = (a, b) => LAT[(a & 255) | (b & 255) << 8], p = L(i, j), q = L(i + 1, j), r = L(i, j + 1); return p + (q - p) * u + (r - p + (p - q - r + L(i + 1, j + 1)) * u) * v; };
  const fbm = (x, y, o) => { let a = .5, s = 0; for (let k = 0; k < o; k++) { s += a * vn(x, y); x = x * 2.03 + 17.3; y = y * 2.01 + 5.7; a *= .5; } return s; };
  const paint = (x, w, h, f) => { const im = x.createImageData(w, h), d = im.data; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const c = f(i, j); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } x.putImageData(im, 0, 0); };
  const rgb = c => { const k = new T.Color(c); return [k.r * 255, k.g * 255, k.b * 255]; }, mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Floor finishes, drawn once per material. One texture repeat covers 4 x 4 tiles.
  const floorTex = kind => canvas(512, 512, x => {
    const base = rgb(FLOORS[kind][1]), W = [255, 255, 255];
    if (kind === 1) return paint(x, 512, 512, (i, j) => { const c = fbm(i / 90, j / 90, 5), seam = i % 256 < 3 || j % 256 < 3, hole = Math.hypot(i % 256 - 30, j % 256 - 30) < 5 || Math.hypot(i % 256 - 226, j % 256 - 226) < 5; return mix3(base, seam || hole ? [0, 0, 0] : W, seam || hole ? .7 : Math.max(0, (c - .36) * .26 + (Math.random() - .5) * .03)); });
    if (kind === 2) return paint(x, 512, 512, (i, j) => { const r = j >> 5, off = i + r * 97 % 200, p = Math.floor(off / 200), k = LAT[(r * 7 + (p % 3) * 31) & 65535], g = fbm(off / 60 + k * 40, j / 3.2 + k * 90, 4); if (j % 32 < 2 || off % 200 < 2) return [4, 3, 3]; return mix3(base, [150, 92, 48], .03 + k * .12 + Math.pow(g, 2) * .5); });
    const S = kind === 3 ? 128 : 256, gold = kind === 4 ? [150, 225, 190] : [206, 178, 132], cool = kind === 4 ? [60, 130, 104] : [120, 118, 134];
    const vein = (q, w) => Math.pow(1 - Math.abs(Math.sin(q)), w);
    paint(x, 512, 512, (i, j) => {
      const a = Math.floor(i / S), b = Math.floor(j / S), u = i % S, v = j % S, light = kind === 3 && (a + b) % 2, ox = a * 37.7 + b * 11.3, oy = a * 5.1 + b * 71.9, px = u / 118 + ox, py = v / 118 + oy; if (u < 2 || v < 2) return kind === 4 ? [128, 96, 44] : [3, 3, 4];
      const wx = fbm(px * 1.1, py * 1.1, 4), wy = fbm(px * 1.1 + 31, py * 1.1 + 17, 4), fade = Math.max(0, Math.min(1, (fbm(px * .9 + 60, py * .9, 2) - .27) * 3.2)), m = (px * 1.15 + py * .7) * 1.5 + (wx - .47) * 7.5, f = (px * .6 - py * 1.1) * 3.1 + (wy - .47) * 11;
      const c = mix3(light ? [104, 98, 94] : base, light ? [66, 60, 60] : cool, Math.max(0, wx - .28) * (light ? .5 : .24)); return mix3(mix3(c, light ? [34, 30, 34] : gold, vein(m, 15) * fade * (light ? .6 : .55)), light ? [50, 45, 47] : cool, vein(f, 26) * (1.1 - fade * .7) * .3);
    });
  });
  // Wall finishes. One repeat covers 3 units.
  const wallTex = (kind, color) => canvas(384, 384, x => {
    const c = new T.Color(color), tone = k => '#' + c.clone().lerp(new T.Color(k > 0 ? '#fff' : '#000'), Math.abs(k)).getHexString(), base = rgb(color), grain = a => { for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; x.fillRect(Math.random() * 384, Math.random() * 384, 1 + Math.random() * 3, 1 + Math.random() * 2); } };
    if (kind === 0) return paint(x, 384, 384, (i, j) => { const u = i % 192, n = fbm(i / 70, j / 70, 5), h = Math.min(Math.hypot(u - 26, j - 34), Math.hypot(u - 166, j - 34), Math.hypot(u - 26, j - 350), Math.hypot(u - 166, j - 350)); if (u < 4 || j < 4 || j > 379) return mix3(base, [0, 0, 0], .75); if (h < 6) return mix3(base, [0, 0, 0], .7); return mix3(base, n > .47 ? [255, 255, 255] : [0, 0, 0], Math.abs(n - .47) * (n > .47 ? .28 : .6) + Math.random() * .025); });
    x.fillStyle = color; x.fillRect(0, 0, 384, 384);
    if (kind === 1) for (let r = 0; r < 16; r++) for (let i = -1; i < 7; i++) { const k = LAT[(r * 13 + i + 2) & 65535]; x.fillStyle = tone(k * .16 - .02); x.fillRect(i * 64 + (r % 2) * 32 + 3, r * 24 + 3, 58, 18); x.fillStyle = tone(k * .16 + .07); x.fillRect(i * 64 + (r % 2) * 32 + 3, r * 24 + 3, 58, 3); }
    else if (kind === 2) for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const px = i * 48 + (r % 2) * 24, py = r * 48, g = x.createRadialGradient(px, py + 12, 2, px, py + 24, 34); g.addColorStop(0, tone(.2)); g.addColorStop(1, tone(-.55)); x.fillStyle = g; x.beginPath(); x.moveTo(px, py - 24); x.lineTo(px + 24, py + 24); x.lineTo(px, py + 72); x.lineTo(px - 24, py + 24); x.fill(); x.fillStyle = '#b08a48'; x.beginPath(); x.arc(px, py - 24, 2.2, 0, 7); x.fill(); }
    else if (kind === 3) for (let i = 0; i < 24; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, tone(-.8)); g.addColorStop(.35, tone(.3)); g.addColorStop(.6, tone(.05)); g.addColorStop(1, tone(-.7)); x.fillStyle = g; x.fillRect(i * 16, 0, 16, 384); }
    else for (let i = 0; i < 2; i++) { const X = i * 192; x.fillStyle = tone(-.7); x.fillRect(X, 0, 192, 384); for (const [a, b, h] of [[10, 12, 230], [10, 254, 118]]) { x.fillStyle = tone(.16); x.fillRect(X + a, b, 172, h); x.fillStyle = tone(-.5); x.fillRect(X + a + 5, b + 5, 162, h - 10); const g = x.createLinearGradient(X, b, X + 160, b + h); g.addColorStop(0, tone(.1)); g.addColorStop(1, tone(-.12)); x.fillStyle = g; x.fillRect(X + a + 12, b + 12, 148, h - 24); x.strokeStyle = '#a07c3c'; x.lineWidth = 1.6; x.strokeRect(X + a + 9, b + 9, 154, h - 18); } }
    grain(.05);
  });

  const icons = {};
  function icon(kind) {
    if (icons[kind]) return icons[kind];
    const hue = { drink: '#f4efe8', wc: '#8fc7ff', trouble: '#ff2638', angry: '#ff9a3c', love: '#ff4a6a' }[kind];
    const map = canvas(96, 96, x => {
      x.fillStyle = 'rgba(8,7,10,.86)'; x.beginPath(); x.arc(48, 48, 40, 0, 7); x.fill(); x.strokeStyle = hue; x.lineWidth = 3.5; x.stroke(); x.fillStyle = hue; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.textAlign = 'center'; x.beginPath();
      if (kind === 'drink') { x.moveTo(29, 29); x.lineTo(67, 29); x.lineTo(48, 50); x.closePath(); x.moveTo(48, 50); x.lineTo(48, 68); x.moveTo(37, 69); x.lineTo(59, 69); x.stroke(); }
      else if (kind === 'love') { x.moveTo(48, 67); x.bezierCurveTo(16, 44, 30, 22, 48, 38); x.bezierCurveTo(66, 22, 80, 44, 48, 67); x.stroke(); }
      else if (kind === 'angry') { x.moveTo(48, 27); x.lineTo(48, 65); x.moveTo(33, 51); x.lineTo(48, 66); x.lineTo(63, 51); x.stroke(); }
      else if (kind === 'wc') { x.font = '600 32px "Saira Condensed", sans-serif'; x.fillText('WC', 48, 59); }
      else { x.moveTo(48, 26); x.lineTo(48, 52); x.stroke(); x.beginPath(); x.arc(48, 66, 4, 0, 7); x.fill(); }
    });
    return icons[kind] = new T.SpriteMaterial({ map, depthTest: false, transparent: true, color: lin('#fff', .85) });
  }
  // The club's name in glass tube: white-hot core, coloured edge
  function neonSign(text, w, h, color) {
    const map = canvas(1024, Math.round(1024 * h / w), x => { const H = x.canvas.height; let s = H * .82; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; do { x.font = `${s}px "Tilt Neon", "Saira Condensed", sans-serif`; s *= .94; } while (x.measureText(text).width > 950); x.strokeStyle = '#fff'; x.lineWidth = H * .045; x.strokeText(text, 512, H * .53); x.fillStyle = '#fff'; x.fillText(text, 512, H * .53); });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, color: lin(color, 3.4) })); m.material.color.lerp(new T.Color(1.9, 1.9, 1.9), .12); m.userData.own = true; return m;
  }
  // Cinema letters on a lit panel over the entrance
  function marquee(text, w, h) {
    const map = canvas(768, Math.round(768 * h / w), x => { const H = x.canvas.height, g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe9c4'); g.addColorStop(1, '#ffcf8a'); x.fillStyle = g; x.fillRect(0, 0, 768, H); x.strokeStyle = 'rgba(80,40,10,.35)'; x.lineWidth = 2; for (const k of [.36, .92]) { x.beginPath(); x.moveTo(0, H * k); x.lineTo(768, H * k); x.stroke(); } x.fillStyle = '#1a0b08'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${H * .26}px "Saira Condensed", sans-serif`; x.fillText('Open tonight', 384, H * .2); let s = H * .56; do { x.font = `700 ${s}px "Saira Condensed", sans-serif`; s *= .94; } while (x.measureText(text).width > 700); x.fillText(text, 384, H * .66); });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: lin('#ffd9a0', .82) })); m.userData.own = true; return m;
  }
  // A shaft of light in haze: a strip that always faces the camera, soft at the sides and thinning out towards the floor
  const beamMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { a: { value: new T.Vector3() }, e: { value: new T.Vector3() }, w: { value: new T.Vector2(.05, .6) }, c: { value: new T.Color() }, k: { value: .2 }, t: { value: 0 } },
    vertexShader: 'uniform vec3 a, e; uniform vec2 w; varying vec2 u; varying vec3 q; void main(){ float s = position.y; q = mix(a, e, s); vec3 v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); q += normalize(cross(normalize(e - a), v)) * position.x * mix(w.x, w.y, s); u = vec2(position.x, s); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
    fragmentShader: `uniform vec3 c; uniform float k, t; varying vec2 u; varying vec3 q; ${Surfaces.NOISE} void main(){ float x = clamp(abs(u.x), 0., 1.), s = clamp(u.y, 0., 1.), body = pow(1. - x * x, 2.2), core = exp(-x * x * 26.) * (1. - s); float ribs = .8 + .2 * cos(u.x * 11. + t * .6);
      float air = .55 + .65 * noise(q.xz * 1.5 + vec2(t * .16, -t * .1)) * noise(q.xy * 2.2 + 9. - t * .12) * 2.; gl_FragColor = vec4(c * k * air * (body * ribs * (pow(1. - s, 1.1) * .9 + .1) * (1. - smoothstep(.82, 1., s)) + core * 1.1), 1.); }` });
  class View {
    constructor(cv) {
      this.canvas = cv; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
      this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200); this.rcam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200);
      this.scene.add(this.hemi = new T.HemisphereLight('#9fb0e0', '#1a1014', .2)); this.sun = new T.DirectionalLight('#c3cdf5', .42); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 4; this.scene.add(this.sun, this.sun.target);
      this.lamps = Array.from({ length: 6 }, () => { const l = new T.PointLight('#fff', 0, 7, 1.6); this.scene.add(l); return l; });
      for (const k of ['outside', 'traffic', 'world', 'things', 'folk', 'bits', 'fx']) this.scene.add(this[k] = new T.Group());
      this.people = new Map(); this.props = new Map(); this.zoom = 1; this.pan = [0, 0]; this.inset = { top: 0, bottom: 0, right: 0 }; this.want = { top: 0, bottom: 0, right: 0 }; this.t = 0; this.ray = new T.Raycaster(); this.key = this.ikey = ''; this.slow = 0; this.frames = 0; this.auto = true;
      this.cash = new Builder().box(.27, .035, .13, 0, 0, 0, '#5f7d5a', 'matte', { ry: .2 }).box(.27, .035, .13, .01, .035, .01, '#7c9a72', 'matte', { ry: -.15 }).box(.06, .078, .14, 0, 0, 0, '#c0924a', 'brass').geometry();
      this.halo = new T.MeshBasicMaterial({ map: radial, color: lin('#ffb84a', .32), transparent: true, blending: T.AdditiveBlending, depthWrite: false }); this.haloGeo = new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2);
      const strip = new T.PlaneGeometry(2, 1, 1, 8).translate(0, .5, 0), pool = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add = o => new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
      // moving heads: a lamp body that turns towards its target, and the shaft of light it throws
      const body = new Builder().cyl(.1, .07, .1, 0, .07, 0, '#17161c', 'gloss', { seg: 16 }).cyl(.075, .085, .2, 0, -.13, 0, '#0f0e13', 'satin', { seg: 16 }).geometry(), lens = new T.CircleGeometry(.082, 20).rotateX(-Math.PI / 2).translate(0, .172, 0); this.rig = new T.Group(); this.scene.add(this.rig);
      this.beams = Array.from({ length: 7 }, (_, i) => { const b = new T.Mesh(strip, beamMat()), p = new T.Mesh(pool, add({ map: radial })), h = new T.Group(), l = new T.Mesh(lens, new T.MeshBasicMaterial()); b.frustumCulled = false; b.renderOrder = 3; p.renderOrder = 2; this.fx.add(b, p); if (i < 6) { h.add(new T.Mesh(body, Models.SOLID), l); this.rig.add(h); } return { b, p, h, l, a: new T.Vector3() }; });
      this.mirror = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add({ map: dots })); this.mirror.position.y = .14; this.fx.add(this.mirror);
      const LN = 12, lp = [], li = [], lg = new T.BufferGeometry(); for (let i = 0; i < LN; i++) { lp.push(-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0); li.push(...[0, 1, 2, 0, 2, 3].map(k => i * 4 + k)); } lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setIndex(li); for (const k of ['p0', 'p1']) lg.setAttribute(k, new T.BufferAttribute(new Float32Array(LN * 12), 3)); this.lasers = LN;
      this.laser = new T.Mesh(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { c: { value: new T.Color() } }, vertexShader: 'attribute vec3 p0, p1; varying vec2 u; void main(){ vec3 q = mix(p0, p1, position.y), v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); q += normalize(cross(normalize(p1 - p0), v)) * position.x * .035; u = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }', fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ gl_FragColor = vec4(c * (exp(-u.x * u.x * 30.) + .25 * exp(-u.x * u.x * 5.)) * (1. - u.y * .75), 1.); }' })); this.laser.frustumCulled = false; this.laser.renderOrder = 3; this.fx.add(this.laser);
      this.feet = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }), 110); this.feet.frustumCulled = false; this.feet.renderOrder = 1; this.scene.add(this.feet); this.uAO = { value: null }; this.bursts = [];
      this.uRef = { tRef: { value: null }, uTex: { value: new T.Matrix4() }, uRef: { value: 0 } }; this.city = new City(this);
      this.post = r.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? new Post(r) : null;
      this.setQuality(this.post ? 2 : 0); new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    }
    // 2 = reflections and glow, 1 = glow only, 0 = plain
    setQuality(q) { this.q = this.post ? q : 0; this.frames = this.slow = 0; const d = devicePixelRatio || 1; this.r.setPixelRatio(Math.min(d, [1.25, 1.5, 2][this.q])); this.r.toneMapping = this.q ? T.NoToneMapping : T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15; this.resize(); }
    resize() {
      const p = this.canvas.parentElement, r = this.r; this.W = p.clientWidth || 1; this.H = p.clientHeight || 1; r.setSize(this.W, this.H, false); const k = r.getPixelRatio(), w = Math.max(2, this.W * k | 0), h = Math.max(2, this.H * k | 0);
      if (this.q && !this.post.size(w, h)) { this.post = null; this.q = 0; r.toneMapping = T.ACESFilmicToneMapping; }
      if (this.rt) { this.rt.dispose(); this.rt2.dispose(); this.rt = null; } if (this.q === 2) { const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; this.rt = new T.WebGLRenderTarget(w / 3 | 0, h / 3 | 0, o); this.rt2 = new T.WebGLRenderTarget(w / 3 | 0, h / 3 | 0, { ...o, depthBuffer: false }); }
      this.uRef.tRef.value = this.rt && this.rt.texture; this.uRef.uRef.value = this.rt ? 1 : 0; if (this.n) this.frame();
    }
    // Fit the room to the free part of the canvas, then apply zoom and pan. The mirrored camera is used for floor reflections.
    frame() {
      const n = this.n, c = this.cam, t = new T.Vector3(n / 2, 0, n / 2); c.position.set(t.x + 50, 44, t.z + 50); c.lookAt(t); c.updateMatrixWorld();
      let a = 1e9, b = -1e9, e = 1e9, f = -1e9;
      for (const p of [[n, 0, 0], [n, 0, n + 1.5], [0, 0, n + 1.5], [0, 3, 0], [n, 3.7, 0], [n * .5, 3.9, 0], [0, 3, n]]) { const v = new T.Vector3(...p).applyMatrix4(c.matrixWorldInverse); a = Math.min(a, v.x); b = Math.max(b, v.x); e = Math.min(e, v.y); f = Math.max(f, v.y); }
      const { top, bottom, right } = this.inset, u = this.upp = Math.max((b - a) / Math.max(80, this.W - 12 - right), (f - e) / Math.max(80, this.H - top - bottom - 12)) / this.zoom;
      const cx = (a + b) / 2 + right / 2 * u - this.pan[0], cy = (e + f) / 2 + (top - bottom) / 2 * u - this.pan[1], L = cx - this.W / 2 * u, R = cx + this.W / 2 * u, U = cy + this.H / 2 * u, B = cy - this.H / 2 * u;
      Object.assign(c, { left: L, right: R, top: U, bottom: B }); c.updateProjectionMatrix();
      const m = this.rcam; Object.assign(m, { left: -R, right: -L, top: U, bottom: B }); m.position.set(c.position.x, -c.position.y, c.position.z); m.up.set(0, -1, 0); m.lookAt(t); m.updateMatrixWorld(); m.updateProjectionMatrix();
      this.uRef.uTex.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    }
    panBy(dx, dy) { const L = this.n; this.pan[0] = Math.max(-L, Math.min(L, this.pan[0] + dx * this.upp)); this.pan[1] = Math.max(-L, Math.min(L, this.pan[1] - dy * this.upp)); this.frame(); }
    zoomBy(k) { this.zoom = Math.max(.7, Math.min(6, this.zoom * k)); if (this.zoom <= 1) this.pan = [0, 0]; this.frame(); }

    room(sim) {
      const n = this.n = SIZES[sim.room].n, city = sim.cityInfo, [A, B] = this.light = sim.lightColors; for (const g of [this.world, this.outside, this.traffic]) while (g.children.length) free(g.children[0]);
      if (this.scene.environment) this.scene.environment.dispose(); this.scene.environment = environment(this.r, A, B); this.scene.background = lin(city.sky); RIM.value.copy(lin(mixc(A, B, .35), .55));
      const cA = { value: lin(A) }, cB = { value: lin(B) };
      // floor: polished, mirrors the room, darker under furniture, lit along the walls
      const map = floorTex(sim.floor); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(n / 4, n / 4); map.anisotropy = 8;
      const fm = new T.MeshStandardMaterial({ map, roughness: sim.floor === 1 ? .8 : .55, metalness: 0, envMapIntensity: .2 });
      fm.onBeforeCompile = s => mirror(s, this.uRef, 'totalEmissiveRadiance += min(texture2D(tRef, vRef.xy / vRef.w).rgb, vec3(1.8)) * uShine * (.88 + .24 * noise(vW.xz * 4.)) * (1. - .3 * ao);',
        'float ao = texture2D(tAO, vW.xz / uN).r; totalEmissiveRadiance += (diffuseColor.rgb + .004) * (cA * exp(-vW.z * 1.15) + cB * exp(-vW.x * 1.15)) * 5. * (1. - ao); diffuseColor.rgb *= 1. - .8 * ao;',
        { tAO: this.uAO, uN: { value: n }, uShine: { value: [.46, .1, .24, .42, .46][sim.floor] }, cA, cB }, 'uniform sampler2D tAO; uniform float uN, uShine; uniform vec3 cA, cB;');
      const fl = this.floorMesh = new T.Mesh(new T.PlaneGeometry(n, n).rotateX(-Math.PI / 2).translate(n / 2, 0, n / 2), fm); fl.receiveShadow = true; fl.userData.own = true; this.world.add(fl);
      // walls: washed by the strip above, the strip below and a row of uplights
      const color = WALLS[sim.wall][1] || city.wall, gap = n / Math.round(n / 1.65), lum = lin(color), K = Math.min(26, .34 / Math.max(.006, (lum.r + lum.g + lum.b) / 3));
      for (const s of [0, 1]) {
        const wt = wallTex(sim.wall, color); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(n / 3, .9); wt.anisotropy = 4; const wm = new T.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: .03, roughness: sim.wall === 3 ? .35 : .8, metalness: sim.wall === 3 ? .7 : .05 });
        wm.onBeforeCompile = q => mirror(q, this.uRef, '', `float h = vW.y, a = (uSide > .5 ? vW.z : vW.x) / uGap, d = abs(fract(a) - .5) * uGap, lift = dot(normal - geometryNormal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz);
          float cone = exp(-pow(d / (.1 + h * .27), 2.)) * exp(-h * .85) * smoothstep(-.03, .12, h), odd = step(.5, fract(floor(a) * .5 + .25));
          totalEmissiveRadiance += diffuseColor.rgb * uK * (cTop * (1.05 * exp(-(2.66 - h) * 1.75) + .05) * clamp(1. + 3. * lift, .2, 3.) + (cTop * .35 * exp(-h * 4.) + mix(cUp, cTop, .35 * odd) * cone * 1.25) * clamp(1. - 3. * lift, .2, 3.));`,
          { uSide: { value: s }, uGap: { value: gap }, uK: { value: K }, cTop: s ? cB : cA, cUp: s ? cA : cB }, 'uniform float uSide, uGap, uK; uniform vec3 cTop, cUp;');
        const w = new T.Mesh(new T.PlaneGeometry(n, 2.7), wm); w.position.set(s ? 0 : n / 2, 1.35, s ? n / 2 : 0); if (s) w.rotation.y = Math.PI / 2; w.receiveShadow = true; w.userData.own = true; this.world.add(w);
      }
      const b = new Builder(), k0 = '#0a090c', px = DOOR_X + .5, pz = n + .12; b.box(n + .24, 2.8, .22, n / 2, 0, -.13, k0).box(.22, 2.8, n + .24, -.13, 0, n / 2, k0).box(n, .022, .03, n / 2, 2.66, .02, A, 'hot').box(.03, .022, n, .02, 2.66, n / 2, B, 'hot').box(n, .014, .02, n / 2, .03, .015, A, 'glow').box(.02, .014, n, .015, .03, n / 2, B, 'glow');
      for (let i = .5; i < n / gap; i++) b.box(.2, .05, .07, i * gap, 0, .05, '#141318', 'satin').box(.07, .05, .2, .05, 0, i * gap, '#141318', 'satin');
      b.box(n + .12, .5, .1, n / 2, -.5, n + .05, k0, 'gloss').box(.1, .5, n + .12, n + .05, -.5, n / 2, k0, 'gloss').box(n + .1, .016, .02, n / 2, -.05, n + .1, A, 'glow').box(.02, .016, n + .1, n + .1, -.05, n / 2, B, 'glow');
      // lighting truss along both walls
      const S = '#3b3d46'; for (const y of [2.84, 3.0]) b.box(n - .2, .024, .024, n / 2 + .1, y, .36, S, 'steel').box(.024, .024, n - .2, .36, y, n / 2 + .1, S, 'steel'); for (let i = .5, k = 0; i < n - .2; i += .32, k++) b.box(.014, .22, .014, i, 2.82, .36, S, 'steel', { rz: k % 2 ? .8 : -.8 }).box(.014, .22, .014, .36, 2.82, i, S, 'steel', { rx: k % 2 ? -.8 : .8 }); for (let i = 2; i < n; i += 3) b.box(.02, .02, .36, i, 2.92, .18, S, 'steel').box(.36, .02, .02, .18, 2.92, i, S, 'steel');
      for (const [i, s] of this.heads(n)) { const x = s ? .36 : i, z = s ? i : .36; b.box(.2, .04, .2, x, 2.8, z, '#101015', 'satin'); for (const q of [-.11, .11]) b.box(s ? .06 : .018, .2, s ? .018 : .06, x + (s ? 0 : q), 2.61, z + (s ? q : 0), '#101015', 'satin'); }
      // entrance: neon frame under a lit marquee
      for (const s of [-1, 1]) b.box(.22, 2.5, .3, px + s * .82, -.3, pz, k0, 'gloss').box(.03, 2.3, .03, px + s * .7, -.28, pz + .16, A, 'hot').box(.03, 2.42, .03, px + s * .93, -.28, pz + .16, B, 'hot'); b.box(1.86, .22, .3, px, 2.0, pz, k0, 'gloss').box(1.43, .03, .03, px, 2.0, pz + .16, A, 'hot').box(1.89, .03, .03, px, 2.13, pz + .16, B, 'hot');
      b.box(2.5, .62, .46, px, 2.22, pz + .06, '#121015', 'satin').box(.012, .5, .36, px + 1.256, 2.28, pz + .06, '#ffd9a0', 'soft'); for (let i = 0; i < 15; i++) for (const y of [2.225, 2.835]) b.ball(.026, .026, .026, px - 1.2 + i * .1714, y, pz + .3, '#ffcf8a', i % 2 ? 'hot' : 'glow', { seg: 6, rows: 5 }); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) b.ball(.026, .026, .026, px + s * 1.24, 2.225 + i * .1525, pz + .3, '#ffcf8a', i % 2 ? 'glow' : 'hot', { seg: 6, rows: 5 });
      this.world.add(b.build(Models.SOLID)); const lit = marquee(sim.name, 2.34, .5); lit.position.set(px, 2.53, pz + .295); this.world.add(lit);
      // roof sign on its frame
      const w = Math.min(6.2, n * .54), h = w * .2, sx = n - w / 2 - .35, sy = 2.98 + h / 2, sign = neonSign(sim.name, w * .94, h * .84, A), o = new Builder(); sign.position.set(sx, sy, -.02); this.world.add(sign);
      o.box(w, h, .03, sx, sy - h / 2, -.09, '#08070a', 'satin').box(w, .03, .05, sx, sy - h / 2, -.1, '#1a191f', 'steel').box(w, .03, .05, sx, sy + h / 2, -.1, '#1a191f', 'steel'); for (let i = 0; i < 7; i++) o.box(.03, h + .3, .03, sx - w / 2 + .02 + i * (w - .04) / 6, sy - h / 2 - .3, -.12, '#1a191f', 'steel'); for (const y of [-h / 2 - .02, h / 2 + .02]) o.box(w + .06, .022, .022, sx, sy + y, -.03, B, 'hot'); for (const s of [-1, 1]) o.box(.022, h + .06, .022, sx + s * (w / 2 + .02), sy - h / 2 - .02, -.03, B, 'hot'); this.world.add(o.build(Models.SOLID));
      // red carpet and ropes for the queue
      const q = new Builder(); q.box(1.5, .02, 1.9, px, -.29, n + 1.05, '#7a0f22', 'velvet').box(6.6, .02, .85, DOOR_X + 4.2, -.29, n + 1.25, '#7a0f22', 'velvet').box(6.6, .024, .02, DOOR_X + 4.2, -.29, n + .85, '#c0924a', 'brass').box(6.6, .024, .02, DOOR_X + 4.2, -.29, n + 1.65, '#c0924a', 'brass');
      for (let i = 0; i < 4; i++) { const x = DOOR_X + 1.3 + i * 2; q.cyl(.12, .13, .03, x, -.3, n + 1.8, '#d9a94e', 'brass').cyl(.024, .024, .7, x, -.28, n + 1.8, '#d9a94e', 'brass', { seg: 8 }).ball(.045, .045, .045, x, .44, n + 1.8, '#d9a94e', 'brass'); if (i < 3) for (let k = 0; k < 12; k++) { const t = (k + .5) / 12; q.ball(.1, .028, .028, x + t * 2, .36 - Math.sin(t * Math.PI) * .18, n + 1.8, '#a01530', 'velvet', { seg: 6, rows: 4 }); } }
      const g = q.build(material({ envMapIntensity: .3 }, .1)); g.castShadow = false; this.outside.add(g);
      this.city.build(n, city, A, B);
      this.sun.position.set(n / 2 + 7, 17, n / 2 + 3); this.sun.target.position.set(n / 2, 0, n / 2); Object.assign(this.sun.shadow.camera, { left: -n * .85, right: n * .85, top: n * .85, bottom: -n * .85, far: 48 }); this.sun.shadow.camera.updateProjectionMatrix(); this.frame();
    }
    // Soft shade on the floor round everything that stands on it
    shade(sim) {
      const n = this.n, K = 10, S = n * K; let a = new Float32Array(S * S), b = new Float32Array(S * S);
      for (const o of sim.items) { const it = ITEMS[o.id]; if (it.layer === 'ceil') continue; const full = it.layer === 'obj' ? .95 : .5; for (const [x, y] of G.footprint(o.id, o.x, o.y, o.r)) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) a[(y * K + j) * S + x * K + i] = full; }
      for (let i = 0; i < S; i++) for (let j = 0; j < 3; j++) { a[j * S + i] = Math.max(a[j * S + i], .6); a[i * S + j] = Math.max(a[i * S + j], .6); }
      for (let p = 0; p < 4; p++) { const R = 2, dx = p % 2 ? S : 1; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let s = 0; const at = p % 2 ? j : i; for (let k = -R; k <= R; k++) s += a[j * S + i + Math.max(-at, Math.min(S - 1 - at, k)) * dx]; b[j * S + i] = s / (2 * R + 1); } [a, b] = [b, a]; }
      if (this.uAO.value) this.uAO.value.dispose(); const t = this.uAO.value = new T.DataTexture(Uint8Array.from(a, v => v * 255), S, S, T.LuminanceFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
    }
    // Height of the floor at a point: dance floors and lounges sit a little higher, some lounges are raised.
    level(sim, x, y, sit) { const t = sim.grid.at(Math.floor(sit ? sit[0] : x), Math.floor(sit ? sit[1] : y)), o = t && t.floor && sim.byUid(t.floor), it = o && ITEMS[o.id]; return !it ? 0 : it.raise || (sit ? 0 : it.kind === 'vip' ? .05 : .08); }
    heads(n) { return [[n * .24, 0], [n * .5, 0], [n * .78, 0], [n * .24, 1], [n * .5, 1], [n * .78, 1]]; }
    furnish(sim) {
      while (this.things.children.length) free(this.things.children[0]); this.floors = []; this.djs = []; this.balls = []; this.flames = []; const [A, B] = this.light, spots = []; this.shade(sim);
      const mid = o => { const it = ITEMS[o.id], odd = o.r % 2; return [o.x + (odd ? it.d : it.w) / 2, o.y + (odd ? it.w : it.d) / 2]; };
      for (const o of sim.items) {
        const it = ITEMS[o.id], u = accent(o.id, o.c, this.light), g = furniture(o.id, u), extra = Surfaces.dress(g, o.id, u, this.uRef), [x, z] = mid(o); g.position.set(x, it.layer === 'obj' && this.level(sim, o.x, o.y, [o.x, o.y]) || 0, z); g.rotation.y = -o.r * Math.PI / 2; g.userData.uid = o.uid; g.visible = !(this.ghost && this.ghost.hide === o.uid);
        if (it.kind === 'dance') this.floors.push({ g, m: extra.floor });
        if (it.kind === 'dj') { const p = person({ skin: 1, hair: '#0c0a0c', hs: 'short', fit: 'shirt', top: '#121116', bot: '#121116', acc: 'phones' }); p.position.set(0, it.tier > 4 ? .28 : 0, -.42); g.add(p); this.djs.push({ p, g, u, tier: it.tier, screen: extra.screen }); }
        if (o.id === 'ball') this.balls.push(g); if (o.id === 'flamingo') this.flames.push(g.children[0]); if (extra.flame) this.flames.push(extra.flame);
        const rank = D.rankOf(sim.lvOf(o.id)); if (rank && it.layer !== 'ceil') { const r = Models.trim(it.w, it.d, rank); if (it.raise) r.position.y = .001; g.add(r); }
        this.things.add(g);
      }
      const get = k => sim.kind(k).map(o => ({ p: mid(o), u: accent(o.id, o.c, this.light), t: ITEMS[o.id].tier })), fl = get('dance'); this.focus = fl.length ? fl.reduce((s, { p }) => [s[0] + p[0] / fl.length, s[1] + p[1] / fl.length], [0, 0]) : [this.n / 2, this.n / 2];
      get('bar').slice(0, 2).forEach(({ p, u, t }) => spots.push([p, 1.7, t === 5 || u.t ? mixc(u.A, '#ffffff', .25) : '#ff9a4a', t === 5 ? 1 : 1.2 + t * .12, 5])); get('dj').forEach(({ p, u, t }) => spots.push([p, 2.2, u.B, 1.1 + t * .25, 6.5])); fl.slice(0, 2).forEach(({ p, u, t }, i) => spots.push([p, 2.6, i && !u.t ? u.B : u.A, 1.3 + t * .25, 7.5, 1])); spots.push([[this.n * .65, this.n * .62], 4, B, .55, this.n]);
      this.lamps.forEach((l, i) => { const s = spots[i]; l.intensity = s ? s[3] : 0; l.userData = { base: l.intensity, beat: s && s[5] }; if (s) { l.position.set(s[0][0], s[1], s[0][1]); l.color.copy(lin(s[2])); l.distance = s[4]; } });
    }
    setGhost(p) {
      if (this.ghost) { free(this.ghost); this.ghost = null; } const hide = p ? p.uid || p.swap || 0 : 0; for (const o of this.things.children) o.visible = !hide || o.userData.uid !== hide; if (!p) return;
      const g = new T.Group(), it = ITEMS[p.id], odd = p.r % 2, u = accent(p.id, p.c || 0, this.light), m = furniture(p.id, u, material({ transparent: true, opacity: .92, emissive: '#2a2a30' }, .9)); m.position.set(p.x + (odd ? it.d : it.w) / 2, .06, p.y + (odd ? it.w : it.d) / 2); m.rotation.y = -p.r * Math.PI / 2; m.children.forEach(k => { k.userData.own = true; k.castShadow = false; }); Surfaces.dress(m, p.id, u); g.hide = hide; g.add(m);
      const tile = (x, y, c, s, o) => { const q = new T.Mesh(new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: o, depthTest: false })); q.position.set(x + .5, .1, y + .5); q.userData.own = true; g.add(q); };
      for (const [x, y] of G.footprint(p.id, p.x, p.y, p.r)) tile(x, y, p.ok ? '#3ddc84' : '#ff2638', .96, p.ok && it.layer === 'floor' ? .1 : .55); for (const [x, y] of G.anchors(p)) tile(x, y, '#e3c07a', .36, .8);
      this.ghost = g; this.scene.add(g);
    }

    lights(sim, t, bpm, music) {
      const n = this.n, ph = t * bpm / 60, hot = sim.hot, pulse = music && !still ? .82 + .18 * Math.cos(ph * Math.PI * 2) : .9, [A, B] = this.light, up = new T.Vector3(0, 1, 0), v = new T.Vector3(), heads = this.heads(n), star = sim.guests.find(g => g.star), k = (music ? 1 : .3) * (hot ? 1.7 : 1), tt = still ? 3 : t;
      this.beams.forEach((o, i) => {
        const h = heads[i], on = h || star; o.b.visible = o.p.visible = !!on; if (!on) return; let x, z;
        if (h) { o.a.set(h[1] ? .36 : h[0], 2.62, h[1] ? h[0] : .36); const s = .16 + (i % 3) * .035, q = i * 1.9; x = this.focus[0] + Math.sin(tt * s * 2 + q) * n * .3; z = this.focus[1] + Math.cos(tt * s * 1.6 + q * 1.3) * n * .3; x = Math.max(.8, Math.min(n - .6, x)); z = Math.max(.8, Math.min(n - .6, z)); }
        else { o.a.set(star.x - 2, 7, star.y - 2); x = star.x; z = star.y; }
        const U = o.b.material.uniforms, c = lin(h ? (Math.floor(i + tt * .12) % 2 ? A : B) : '#ffe8c0'); v.set(x, .05, z).sub(o.a).normalize(); if (h) { o.h.position.copy(o.a); o.h.quaternion.setFromUnitVectors(up, v); o.l.material.color.copy(c).multiplyScalar(2.4 * k * pulse); o.a.addScaledVector(v, .16); }
        U.a.value.copy(o.a); U.e.value.set(x, .05, z); U.w.value.set(h ? .07 : .1, h ? .62 : .8); U.c.value.copy(c); U.k.value = h ? .62 * k * pulse : .5; U.t.value = tt; o.p.position.set(x, .13, z); o.p.scale.setScalar(h ? 2.9 : 2.6); o.p.material.color.copy(c).multiplyScalar(h ? .5 * k * pulse : .55);
      });
      for (const l of this.lamps) if (l.userData.base) l.intensity = l.userData.base * (l.userData.beat ? pulse * k : 1);
      const ball = this.balls[0]; this.mirror.visible = !!ball && music; if (ball) { this.mirror.position.x = ball.position.x; this.mirror.position.z = ball.position.z; this.mirror.scale.setScalar(Math.min(12, n * .8)); this.mirror.rotation.y = still ? 0 : t * .09; this.mirror.material.color.copy(lin('#dfe6ff', .3 * k)); }
      const dj = this.djs[0]; this.laser.visible = !!dj && music && (dj.tier > 3 || dj.tier > 1 && hot); if (this.laser.visible) { const { p0, p1 } = this.laser.geometry.attributes, r = dj.g.rotation.y, f = still ? 0 : Math.sin(t * .5) * .5, G = dj.g.position; for (let i = 0; i < this.lasers; i++) { // each ray stops at the edge of the room
          const a = r + f + (i - (this.lasers - 1) / 2) * .12, dx = Math.sin(a), dz = Math.cos(a), x0 = G.x + Math.sin(r) * .7, z0 = G.z + Math.cos(r) * .7, L = Math.max(0, Math.min(dx > .01 ? (n - x0) / dx : dx < -.01 ? -x0 / dx : 99, dz > .01 ? (n - z0) / dz : dz < -.01 ? -z0 / dz : 99)), y1 = .55 + (still ? 0 : Math.sin(t * .8 + i * .3) * .5);
          for (let q = 0; q < 4; q++) { p0.setXYZ(i * 4 + q, x0, 2.2, z0); p1.setXYZ(i * 4 + q, x0 + dx * L, y1, z0 + dz * L); } } p0.needsUpdate = p1.needsUpdate = true; this.laser.material.uniforms.c.value.copy(lin(Math.floor(tt / 8) % 2 ? dj.u.A : dj.u.B, 2.2)); }
      const beat = still ? 2.3 : ph, set = (m, on) => { if (m) { m.material.uniforms.t.value = beat; m.material.uniforms.on.value = on; } };
      for (const f of this.floors) set(f.m, music ? (hot ? 1.5 : 1) * pulse : 0); for (const d of this.djs) set(d.screen, music ? (hot ? 1.4 : .9) : .05); if (!still) { for (const g of this.balls) g.children[0].rotation.y = t * .25; for (const f of this.flames) f.scale.set(1 + Math.sin(t * 9) * .015, 1 + Math.sin(t * 7.3) * .02, 1); }
    }
    draw(sim, dt) {
      for (const k in this.want) { const d = this.want[k] - this.inset[k]; if (d) { this.inset[k] = Math.abs(d) < 1 || still ? this.want[k] : this.inset[k] + d * Math.min(1, dt * 9); this.stale = true; } } if (this.stale && this.n) { this.stale = false; this.frame(); }
      this.t += dt; const t = this.t, bpm = D.TRACKS[sim.track].bpm, music = sim.has('dj'), r = this.r;
      const key = [sim.room, sim.city, sim.wall, sim.floor, sim.light, sim.name, sim.nonce].join('|'); if (key !== this.key) {  this.key = key; this.room(sim); }
      const ik = [sim.nonce, sim.city, sim.grid.version, sim.light, sim.look || 0].join('|'); if (ik !== this.ikey) { this.ikey = ik; this.furnish(sim); }
      const ph = t * bpm / 60 * Math.PI; for (const d of this.djs) pose(d.p, music && !still ? 'dj' : '', ph, 0); this.lights(sim, t, bpm, music); this.city.move(t); this.sparks(dt); this.crew(sim, t); if (this.pick) this.pick.children[0].material.opacity = still ? .9 : .7 + .3 * Math.sin(t * 4); let foot = 0; const M4 = new T.Matrix4();

      const seen = new Set();
      for (const a of sim.guests.concat(sim.staff, sim.player)) {
        seen.add(a.id); let p = this.people.get(a.id);
        if (!p || p.look !== a.look) {
          if (p) { if (p.s) p.g.remove(p.s); free(p.g); } p = { g: person(a.look, a.kind === 'player' || !!a.star), look: a.look, face: a.face }; const k = a.kind === 'player' ? 1.04 : (Models.FEM[a.look.fit] ? .95 : 1) + (a.id * 7 % 5 - 2) * .013; p.g.scale.setScalar(k * (a.look.big ? 1.06 : 1)); this.people.set(a.id, p); this.folk.add(p.g);
          if (a.kind === 'player') { const ring = new T.Mesh(new T.RingGeometry(.3, .325, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: lin('#e3c07a', 1.4) })); ring.position.y = .13; ring.userData.own = true; p.g.add(ring); }
        }
        const g = p.g, sit = a.sit, on = sim.grid.at(Math.floor(a.x), Math.floor(a.y)), lift = a.state === 'queue' ? -.28 : this.level(sim, a.x, a.y, sit), P = g.position, X = sit ? sit[0] : a.x, Z = sit ? sit[1] : a.y;
        // Glide on to a seat or up a step instead of jumping there.
        const far = !p.seen || still || Math.hypot(X - P.x, Z - P.z) > 3, ease = far ? 1 : Math.min(1, dt * (sit || p.sat > 0 ? 7 : 30)); p.sat = sit ? .6 : Math.max(0, (p.sat || 0) - dt); p.seen = 1; P.set(P.x + (X - P.x) * ease, P.y + (lift - P.y) * (far ? 1 : Math.min(1, dt * 12)), P.z + (Z - P.z) * ease); if (!sit && foot < 110) this.feet.setMatrixAt(foot++, M4.makeScale(.72, 1, .72).setPosition(P.x, P.y + .014, P.z)); let df = a.face - p.face; df = Math.atan2(Math.sin(df), Math.cos(df)); p.face += df * Math.min(1, dt * 8); g.rotation.y = p.face;
        const mode = sit ? 'sit' : a.moving ? 'walk' : a.state === 'dance' && music ? 'dance' : a.busy ? 'work' : a.kind === 'player' && on && on.roomZone === 'Dance floor' && music ? 'dance' : '', hold = a.drink > 0;
        pose(g, still && mode !== 'sit' ? '' : mode, mode === 'walk' ? t * 7.5 + a.id : ph + (mode === 'dance' ? a.id % 2 * Math.PI + (a.id * 13 % 7) * .06 : 0), a.id, hold);
        if (hold !== !!p.glass) { if (hold) { p.glass = new T.Mesh(GLASS, Models.SOLID); p.glass.userData.shared = true; p.glass.position.set(0, -.28, .02); p.glass.rotation.x = 1.5; g.userData.bones[FR].add(p.glass); } else { p.glass.parent.remove(p.glass); p.glass = null; } }
        const want = a.kind !== 'guest' ? '' : a.trouble && a.state !== 'queue' ? 'trouble' : a.state === 'leave' ? (a.why === 'angry' ? 'angry' : a.why === 'happy' ? 'love' : '') : a.state === 'waitDrink' ? 'drink' : a.bladder > 75 ? 'wc' : a.patience < 25 ? 'angry' : '';
        if (want !== p.want) { p.want = want; if (p.s) { g.remove(p.s); p.s = null; } if (want) { p.s = new T.Sprite(icon(want)); const z = want === 'trouble' ? .5 : .38; p.s.scale.set(z, z, 1); p.s.position.y = 1.78; p.s.renderOrder = 5; g.add(p.s); } }
      }
      this.feet.count = foot; this.feet.instanceMatrix.needsUpdate = true;
      for (const [id, p] of this.people) if (!seen.has(id)) { if (p.s) p.g.remove(p.s); free(p.g); this.people.delete(id); }

      const live = new Set();
      for (const c of sim.coins) { live.add(c.id); let m = this.props.get(c.id); if (!m) { m = new T.Mesh(this.cash, Models.SOLID); const h = new T.Mesh(this.haloGeo, this.halo); m.userData.shared = h.userData.shared = true; h.position.y = .01; m.add(h); m.rotation.y = c.id; this.props.set(c.id, m); this.bits.add(m); } m.position.set(c.x, .14 + Math.max(0, this.level(sim, c.x, c.y) - .08), c.y); m.scale.setScalar(c.t > 20 ? .6 : .88 + (still ? 0 : Math.sin(t * 3 + c.id) * .05)); }
      for (const c of sim.trash) { live.add(c.id); if (!this.props.has(c.id)) { const m = new Builder().cyl(.045, .035, .13, .06, -.02, 0, '#8a8890', 'gloss', { rz: 1.5, seg: 8 }).cyl(.04, .03, .1, -.1, -.01, .07, '#8a1626', 'satin', { rx: 1.5, rz: .5, seg: 8 }).box(.13, .008, .09, .02, .005, -.13, '#5b5750', 'matte', { ry: .6 }).build(); m.position.set(c.x, .1 + Math.max(0, this.level(sim, c.x, c.y) - .08), c.y); this.props.set(c.id, m); this.bits.add(m); } }
      for (const [id, m] of this.props) if (!live.has(id)) { free(m); this.props.delete(id); }

      r.shadowMap.needsUpdate = true;
      if (this.q === 2) { const hide = [this.floorMesh, this.city.floor, this.feet, this.fx, ...this.floors.map(f => f.g).filter(g => g.visible)]; hide.forEach(o => { o.visible = false; }); const bg = this.scene.background; this.scene.background = null; r.setClearColor(0, 1); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.rcam); this.post.soften(this.rt, this.rt2); this.scene.background = bg; hide.forEach(o => { o.visible = true; }); }
      if (this.q) { r.setRenderTarget(this.post.main); r.clear(); r.render(this.scene, this.cam); this.calls = r.info.render.calls; this.post.render(t, 1); } else { r.setRenderTarget(null); r.render(this.scene, this.cam); }
      // Step the effects down if this device cannot keep up.
      if (this.auto && this.q && ++this.frames > 40) { this.slow += dt > .045 ? 1 : -.6; this.slow = Math.max(0, this.slow); if (this.slow > 45) this.setQuality(this.q - 1); }
    }

    // One builder hammers away beside each piece that is being upgraded.
    crew(sim, t) {
      const key = [this.ikey, ...sim.ups.map(u => u.id)].join(); if (key !== this.crewKey) {
        this.crewKey = key; for (const w of this.workers || []) free(w.g); this.workers = [];
        sim.ups.forEach((u, i) => {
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
      const it = ITEMS[o.id], odd = o.r % 2, w = (odd ? it.d : it.w) / 2 + .1, d = (odd ? it.w : it.d) / 2 + .1, m = new T.MeshBasicMaterial({ color: lin('#ffd27a', 2.2), transparent: true, depthWrite: false }), g = new T.Group(), L = .34;
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (const [a, b, px, pz] of [[L, .05, x * (w - L / 2), z * d], [.05, L, x * w, z * (d - L / 2)]]) { const q = new T.Mesh(new T.PlaneGeometry(a, b).rotateX(-Math.PI / 2), m); q.position.set(px, 0, pz); q.renderOrder = 3; g.add(q); }
      g.children[0].userData.own = true; g.position.set(o.x + (odd ? it.d : it.w) / 2, .125, o.y + (odd ? it.w : it.d) / 2); this.pick = g; this.fx.add(g);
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
    item(px, py) { this.cast(px, py); for (const h of this.ray.intersectObjects(this.things.children.map(g => g.children[0]), false)) { let o = h.object; while (o && !o.userData.uid) o = o.parent; if (o) return o.userData.uid; } return 0; }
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
      if (!this.tr) {
        const r = this.tr = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
        this.ts = new T.Scene(); this.ts.environment = environment(r, '#ff1f3d', '#2f6bff'); this.ts.add(new T.HemisphereLight('#cdd6ff', '#1a1416', .3)); for (const [c, k, x, y, z] of [['#fff1e0', 1.25, 3, 5, 7], ['#ff1f3d', 1, -7, 2, -2], ['#2f6bff', 1.1, 7, 3, -4]]) { const l = new T.DirectionalLight(c, k); l.position.set(x, y, z); this.ts.add(l); } this.tc = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
      }
      if (this.tr.domElement.width !== size) this.tr.setSize(size, size, false); const g = make(); this.ts.add(g); g.updateMatrixWorld(true); const s = g.userData.view || new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere()), c = s.center, k = s.radius * (g.userData.fit || .9);
      this.tc.position.set(c.x + 9, c.y + (g.userData.view ? 2.5 : 7), c.z + 12); this.tc.lookAt(c); Object.assign(this.tc, { left: -k, right: k, top: k, bottom: -k }); this.tc.updateProjectionMatrix(); this.tr.toneMappingExposure = g.userData.view ? .82 : exposure; this.tr.render(this.ts, this.tc); const url = this.tr.domElement.toDataURL(); free(g); return url;
    }
    itemThumb(id, c = 0, size) { return this.thumb(() => { const u = accent(id, c, ['#ff1f3d', '#2f6bff']), g = furniture(id, u); Surfaces.dress(g, id, u); if (ITEMS[id].layer === 'floor') g.userData.fit = 1; return g; }, size); }
    iconThumb(name) { return this.thumb(() => iconModel(name), 192, .92); }
    personThumb(look) { return this.thumb(() => { const g = new T.Group(), p = person(look, 1); pose(p, '', 3, 1); p.rotation.y = .42; g.add(p); g.userData.view = new T.Sphere(new T.Vector3(0, 1.255, 0), .265); return g; }); }
  }
  root.View = View;
})(this);
