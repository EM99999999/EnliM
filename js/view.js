// Draws a Sim with three.js. Reads simulation state, never changes it.
(function (root) {
  const T = THREE, { ITEMS, SIZES, WALLS, FLOORS, DOOR_X } = D, { Builder, person, pose, furniture, material, environment, car, iconModel, RIM, GLASS, FR } = Models;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lin = (c, k = 1) => new T.Color(c).convertSRGBToLinear().multiplyScalar(k), mixc = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
  const free = o => { o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); if (m.skeleton) m.skeleton.dispose(); if (m.userData.own) { for (const k of ['map', 'bumpMap']) m.material[k] && m.material[k].dispose(); m.material.dispose(); } }); };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  const noise = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } };
  const radial = canvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const dots = canvas(512, 512, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); for (let r = 1; r < 9; r++) for (let i = 0; i < r * 8; i++) { const a = i / (r * 8) * 6.283 + r * .2; x.fillStyle = `rgba(255,255,255,${1 - r / 9.5})`; x.beginPath(); x.ellipse(256 + Math.cos(a) * r * 28, 256 + Math.sin(a) * r * 28, 4 + r * .5, 3, a, 0, 7); x.fill(); } });

  // Floor finishes, drawn once per material. One texture repeat covers 4 x 4 tiles.
  const floorTex = kind => canvas(512, 512, x => {
    const base = FLOORS[kind][1]; x.fillStyle = base; x.fillRect(0, 0, 512, 512); const c = new T.Color(base), tone = k => '#' + c.clone().lerp(new T.Color('#fff'), k).getHexString();
    if (kind === 2) for (let r = 0; r < 16; r++) { let p = -(r * 97 % 200); while (p < 512) { x.fillStyle = tone(.01 + ((r * 7 + p) % 5 + 5) % 5 * .014); x.fillRect(p, r * 32, 198, 31); p += 200; } }
    else {
      if (kind === 3) for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2) { x.fillStyle = tone(.17); x.fillRect(i % 4 * 128, (i >> 2) * 128, 128, 128); }
      if (kind !== 1) { x.lineCap = 'round'; for (let i = 0; i < 26; i++) { let a = Math.random() * 512, b = Math.random() * 512, d = Math.random() * 6.28; x.strokeStyle = kind === 4 ? 'rgba(120,200,160,.16)' : 'rgba(205,200,215,.14)'; x.lineWidth = .4 + Math.random() * 1.4; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 9; k++) { d += (Math.random() - .5) * 1.1; a += Math.cos(d) * 24; b += Math.sin(d) * 24; x.lineTo(a, b); } x.stroke(); } }
      x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2; for (let i = 0; i <= 512; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    }
    noise(x, 512, 512, kind === 1 ? 9000 : 2500, kind === 1 ? .07 : .03);
  });
  // Wall finishes. One repeat covers 3 units.
  const wallTex = (kind, color) => canvas(384, 384, x => {
    x.fillStyle = color; x.fillRect(0, 0, 384, 384); const c = new T.Color(color), tone = k => '#' + c.clone().lerp(new T.Color(k > 0 ? '#fff' : '#000'), Math.abs(k)).getHexString();
    if (kind === 1) for (let r = 0; r < 16; r++) for (let i = -1; i < 7; i++) { x.fillStyle = tone(((r * 5 + i * 3) % 4) * .022 - .01); x.fillRect(i * 64 + (r % 2) * 32 + 2, r * 24 + 2, 60, 20); }
    else if (kind === 2) for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const px = i * 48 + (r % 2) * 24, py = r * 48, g = x.createRadialGradient(px, py + 12, 2, px, py + 24, 34); g.addColorStop(0, tone(.13)); g.addColorStop(1, tone(-.45)); x.fillStyle = g; x.beginPath(); x.moveTo(px, py - 24); x.lineTo(px + 24, py + 24); x.lineTo(px, py + 72); x.lineTo(px - 24, py + 24); x.fill(); }
    else if (kind === 3) for (let i = 0; i < 24; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, tone(-.7)); g.addColorStop(.4, tone(.2)); g.addColorStop(1, tone(-.6)); x.fillStyle = g; x.fillRect(i * 16, 0, 16, 384); }
    else { x.strokeStyle = tone(-.55); x.lineWidth = 5; x.strokeRect(0, 0, 192, 384); x.strokeRect(192, 0, 192, 384); if (kind === 0) { x.fillStyle = tone(-.6); for (const p of [24, 168, 216, 360]) for (const q of [30, 354]) { x.beginPath(); x.arc(p, q, 4, 0, 7); x.fill(); } } }
    noise(x, 384, 384, 5000, .05);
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
  function neonSign(text, w, h, color) {
    const map = canvas(1024, Math.round(1024 * h / w), x => { const H = x.canvas.height; let s = H * .74; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `${s}px "Tilt Neon", "Saira Condensed", sans-serif`; s *= .94; } while (x.measureText(text).width > 960); x.fillStyle = '#fff'; x.fillText(text, 512, H / 2); });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, color: lin(color, 3.4) })); m.material.color.lerp(new T.Color(1.6, 1.6, 1.6), .18); m.userData.own = true; return m;
  }
  const beamMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { c: { value: new T.Color() }, k: { value: .2 } },
    vertexShader: 'varying float y; varying vec3 n; void main(){ y = position.y; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying float y; varying vec3 n; void main(){ gl_FragColor = vec4(c * k * pow(abs(n.z), 1.6) * (pow(1. - y, 1.4) + .1), 1.); }' });
  // LED wall behind the DJ
  const screenMat = new T.ShaderMaterial({ toneMapped: false, uniforms: { t: { value: 0 }, A: { value: new T.Color() }, B: { value: new T.Color() }, on: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, on; uniform vec3 A, B; varying vec2 u; void main(){ vec2 g = u * vec2(60., 40.), q = (floor(g) + .5) / vec2(60., 40.), f = fract(g) - .5; vec2 p = (q - .5) * vec2(1.5, 1.); float r = length(p), a = atan(p.y, p.x);
      float w = .5 + .5 * sin(r * 26. - t * 3.1416 + sin(a * 3. + t * .4) * 1.6), v = .5 + .5 * sin(q.x * 9. + sin(q.y * 7. + t * .7) * 2. - t * .8);
      vec3 c = mix(A, B, v) * pow(w, 3.) * 1.5 + mix(B, A, v) * .06; gl_FragColor = vec4(c * smoothstep(.5, .28, length(f)) * on, 1.); }` });

  class View {
    constructor(cv) {
      this.canvas = cv; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
      this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200); this.rcam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200);
      this.scene.add(this.hemi = new T.HemisphereLight('#9fb0e0', '#1a1014', .22)); this.sun = new T.DirectionalLight('#c3cdf5', .42); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 4; this.scene.add(this.sun, this.sun.target);
      this.lamps = Array.from({ length: 6 }, () => { const l = new T.PointLight('#fff', 0, 7, 1.6); this.scene.add(l); return l; });
      for (const k of ['outside', 'traffic', 'world', 'things', 'folk', 'bits', 'fx']) this.scene.add(this[k] = new T.Group());
      this.people = new Map(); this.props = new Map(); this.zoom = 1; this.pan = [0, 0]; this.inset = { top: 0, bottom: 0, right: 0 }; this.want = { top: 0, bottom: 0, right: 0 }; this.t = 0; this.ray = new T.Raycaster(); this.key = this.ikey = ''; this.slow = 0; this.frames = 0; this.auto = true;
      this.cash = new Builder().box(.27, .035, .13, 0, 0, 0, '#5f7d5a', 'matte', { ry: .2 }).box(.27, .035, .13, .01, .035, .01, '#7c9a72', 'matte', { ry: -.15 }).box(.06, .078, .14, 0, 0, 0, '#c0924a', 'brass').geometry();
      this.halo = new T.MeshBasicMaterial({ map: radial, color: lin('#ffb84a', .32), transparent: true, blending: T.AdditiveBlending, depthWrite: false }); this.haloGeo = new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2);
      this.dull = material({ envMapIntensity: .12 }, 0); const cone = new T.CylinderGeometry(.03, .5, 1, 28, 1, true).translate(0, .5, 0).rotateX(Math.PI).translate(0, 1, 0), pool = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const add = o => new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
      this.lampGlow = add({ map: radial, color: lin('#ff9d4a', .34) }); this.headGlow = add({ map: radial, color: lin('#cfe0ff', .3) }); this.cars = ['#14161c', '#4a0c16', '#b9bcc4', '#10203a'].map(car); this.carMat = material({ envMapIntensity: .5 }, .1);
      this.beams = Array.from({ length: 7 }, () => { const b = new T.Mesh(cone, beamMat()), p = new T.Mesh(pool, add({ map: radial })); b.renderOrder = 3; p.renderOrder = 2; this.fx.add(b, p); return { b, p, a: new T.Vector3() }; });
      this.mirror = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add({ map: dots })); this.mirror.position.y = .14; this.fx.add(this.mirror);
      this.laser = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false })); this.laser.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(10 * 6), 3)); this.laser.frustumCulled = false; this.fx.add(this.laser);
      this.uRef = { tRef: { value: null }, uTex: { value: new T.Matrix4() }, uRef: { value: 0 } };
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
      for (const p of [[n, 0, 0], [n, 0, n + 1.5], [0, 0, n + 1.5], [0, 2.8, 0], [n, 3.5, 0], [n * .5, 3.7, 0], [0, 2.8, n]]) { const v = new T.Vector3(...p).applyMatrix4(c.matrixWorldInverse); a = Math.min(a, v.x); b = Math.max(b, v.x); e = Math.min(e, v.y); f = Math.max(f, v.y); }
      const { top, bottom, right } = this.inset, u = this.upp = Math.max((b - a) / Math.max(80, this.W - 12 - right), (f - e) / Math.max(80, this.H - top - bottom - 12)) / this.zoom;
      const cx = (a + b) / 2 + right / 2 * u - this.pan[0], cy = (e + f) / 2 + (top - bottom) / 2 * u - this.pan[1], L = cx - this.W / 2 * u, R = cx + this.W / 2 * u, U = cy + this.H / 2 * u, B = cy - this.H / 2 * u;
      Object.assign(c, { left: L, right: R, top: U, bottom: B }); c.updateProjectionMatrix();
      const m = this.rcam; Object.assign(m, { left: -R, right: -L, top: U, bottom: B }); m.position.set(c.position.x, -c.position.y, c.position.z); m.up.set(0, -1, 0); m.lookAt(t); m.updateMatrixWorld(); m.updateProjectionMatrix();
      this.uRef.uTex.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    }
    panBy(dx, dy) { const L = this.n; this.pan[0] = Math.max(-L, Math.min(L, this.pan[0] + dx * this.upp)); this.pan[1] = Math.max(-L, Math.min(L, this.pan[1] - dy * this.upp)); this.frame(); }
    zoomBy(k) { this.zoom = Math.max(.7, Math.min(6, this.zoom * k)); if (this.zoom <= 1) this.pan = [0, 0]; this.frame(); }

    room(sim) {
      const n = this.n = SIZES[sim.room].n, city = sim.cityInfo, [A, B] = this.light = city.light; for (const g of [this.world, this.outside, this.traffic]) while (g.children.length) free(g.children[0]);
      if (this.scene.environment) this.scene.environment.dispose(); this.scene.environment = environment(this.r, A, B); this.scene.background = lin(city.sky); RIM.value.copy(lin(mixc(A, B, .35), .55)); screenMat.uniforms.A.value.copy(lin(A)); screenMat.uniforms.B.value.copy(lin(B));
      // floor
      const map = floorTex(sim.floor); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(n / 4, n / 4); map.anisotropy = 8;
      const fm = new T.MeshStandardMaterial({ map, roughness: sim.floor === 1 ? .8 : .58, metalness: 0, envMapIntensity: .2 }), shine = { value: [.42, .12, .24, .4, .42][sim.floor] };
      fm.onBeforeCompile = s => {
        Object.assign(s.uniforms, this.uRef, { uShine: shine }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uTex; varying vec4 vRef;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRef = uTex * modelMatrix * vec4(position, 1.);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRef; uniform float uRef, uShine; varying vec4 vRef;').replace('#include <emissivemap_fragment>', 'if (uRef > .5) { vec2 q = vRef.xy / vRef.w; totalEmissiveRadiance += min(texture2D(tRef, q).rgb, vec3(1.6)) * uShine; }');
      };
      const fl = this.floorMesh = new T.Mesh(new T.PlaneGeometry(n, n).rotateX(-Math.PI / 2).translate(n / 2, 0, n / 2), fm); fl.receiveShadow = true; fl.userData.own = true; this.world.add(fl);
      // walls
      const color = WALLS[sim.wall][1] || city.wall; for (const s of [0, 1]) { const wt = wallTex(sim.wall, color); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(n / 3, .9); wt.anisotropy = 4; const w = new T.Mesh(new T.PlaneGeometry(n, 2.7), new T.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: .02, roughness: sim.wall === 3 ? .35 : .8, metalness: sim.wall === 3 ? .7 : .05 })); w.position.set(s ? 0 : n / 2, 1.35, s ? n / 2 : 0); if (s) w.rotation.y = Math.PI / 2; w.receiveShadow = true; w.userData.own = true; this.world.add(w); }
      const b = new Builder(), K = '#0a090c'; b.box(n + .24, 2.76, .22, n / 2, 0, -.13, K).box(.22, 2.76, n + .24, -.13, 0, n / 2, K).box(n, .02, .025, n / 2, 2.66, .02, A, 'hot').box(.025, .02, n, .02, 2.66, n / 2, B, 'hot').box(n, .014, .02, n / 2, .03, .015, A, 'glow').box(.02, .014, n, .015, .03, n / 2, B, 'glow');
      for (let i = 1.5, k = 0; i < n; i += 3, k++) { b.box(.05, 1.7, .02, .02, .5, i, k % 2 ? A : B, 'glow', { ry: Math.PI / 2 }); }
      b.box(n + .12, .5, .1, n / 2, -.5, n + .05, K, 'gloss').box(.1, .5, n + .12, n + .05, -.5, n / 2, K, 'gloss').box(n + .1, .012, .02, n / 2, -.05, n + .1, A, 'soft').box(.02, .012, n + .1, n + .1, -.05, n / 2, B, 'soft');
      for (const [i, s] of this.heads(n)) b.box(.16, .1, .2, s ? .12 : i, 2.62, s ? i : .12, '#0c0b0e', 'satin').cyl(.07, .09, .16, s ? .16 : i, 2.48, s ? i : .16, '#141318', 'gloss', { seg: 12 });
      this.world.add(b.build(Models.SOLID));
      const o = new Builder(), w = Math.min(5, n * .5), sign = neonSign(sim.name, w, .95, A); sign.position.set(n - w / 2 - .4, 3.2, -.05); this.world.add(sign);
      // street, queue and dark skyline
      for (const k of [.2, .5, .8]) o.box(.03, .5, .03, n - .4 - w * k, 2.6, -.12, '#26252b', 'steel'); this.street(o, n); o.box(1, .02, 1.9, DOOR_X + .5, -.29, n + 1.05, '#4a0914', 'velvet').box(6.6, .02, .85, DOOR_X + 4.2, -.29, n + 1.25, '#4a0914', 'velvet');
      for (let i = 0; i < 4; i++) { const x = DOOR_X + 1.3 + i * 2; o.cyl(.1, .11, .03, x, -.3, n + 1.8, '#c0924a', 'brass').cyl(.02, .02, .7, x, -.28, n + 1.8, '#c0924a', 'brass', { seg: 8 }).ball(.035, .035, .035, x, .43, n + 1.8, '#c0924a', 'brass'); if (i < 3) for (let k = 0; k < 12; k++) { const t = (k + .5) / 12; o.ball(.1, .022, .022, x + t * 2, .36 - Math.sin(t * Math.PI) * .18, n + 1.8, '#7d1022', 'velvet', { seg: 6, rows: 4 }); } }
      for (const x of [DOOR_X - .1, DOOR_X + 1.1]) o.box(.05, 1.0, .05, x, -.4, n + .16, A, 'glow');
      for (let i = 0; i < 26; i++) { const s = i % 2, k = (i >> 1) * 2.7 - 5, dp = (i * 5 % 3) * 2.6, h = 2 + (i * 7 % 6) * .75, x = s ? k : -4 - dp, z = s ? -4 - dp : k; if (k > n + 4) continue; o.box(2.3, h, 2.3, x, -.5, z, '#0b0b10', [0, .9, 0]); for (let y = .3; y < h - .8; y += .42) for (let q = -.9; q <= .9; q += .3) if (Math.abs(Math.sin(i * 12.9 + y * 78.2 + q * 37.7)) > .86) o.box(s ? .08 : .02, .13, s ? .02 : .08, s ? x + q : x + 1.16, y, s ? z + 1.16 : z + q, i % 5 ? '#c98a4a' : '#7f9cd0', [0, 1, .1]); }
      const g = o.build(this.dull); g.castShadow = false; this.outside.add(g);
      for (const [x, z] of this.posts) { const p = new T.Mesh(this.haloGeo, this.lampGlow); p.userData.shared = true; p.scale.set(6.4, 1, 6.4); p.position.set(x, -.27, z); this.outside.add(p); }
      this.sun.position.set(n / 2 + 7, 17, n / 2 + 3); this.sun.target.position.set(n / 2, 0, n / 2); Object.assign(this.sun.shadow.camera, { left: -n * .85, right: n * .85, top: n * .85, bottom: -n * .85, far: 48 }); this.sun.shadow.camera.updateProjectionMatrix(); this.frame();
    }
    // Pavement, wet road, markings, parked cars, lamps and planters around the club
    street(o, n) {
      const road = [.15, .34, 0], pave = [.05, .7, 0], line = [0, 1, .1], X = n + 2.1, Z = n + 2.6; o.box(120, .1, 120, n / 2, -.72, n / 2, '#0a0a0d', road);
      const slab = (x0, x1, z0, z1) => { o.box(x1 - x0, .3, z1 - z0, (x0 + x1) / 2, -.6, (z0 + z1) / 2, '#1d1c22', pave); for (let x = Math.ceil(x0); x < x1; x += 1.5) o.box(.02, .01, z1 - z0, x, -.302, (z0 + z1) / 2, '#0d0c10', pave); for (let z = Math.ceil(z0); z < z1; z += 1.5) o.box(x1 - x0, .01, .02, (x0 + x1) / 2, -.302, z, '#0d0c10', pave); };
      slab(-26, X, -26, Z); slab(X + 5.2, X + 9, -26, Z); slab(-26, X, Z + 5.2, Z + 9); slab(X + 5.2, X + 9, Z + 5.2, Z + 9);
      for (let i = -26; i < 40; i += 2.4) { if (i < X - 2 || i > X + 7) o.box(1.2, .01, .07, i, -.619, Z + 2.6, '#8d8a80', line); if (i < Z - 2 || i > Z + 7) o.box(.07, .01, 1.2, X + 3.56, -.619, i, '#8d8a80', line); }
      for (let i = 0; i < 7; i++) o.box(.34, .01, 1.5, X + .5 + i * .7, -.618, Z - 1, '#77757a', line).box(1.5, .01, .34, X - 1, -.618, Z + .5 + i * .7, '#77757a', line);
      this.posts = [[X - .35, 1], [X - .35, n * .55 + 1], [X - .35, Z - .4], [n * .45 + 3, Z - .3], [-3, Z - .3], [X + 5.6, n * .3], [n * .4, Z + 5.6]];
      for (const [x, z] of this.posts) o.cyl(.09, .12, .1, x, -.3, z, '#16151a', 'satin', { seg: 10 }).cyl(.03, .045, 2.7, x, -.25, z, '#16151a', 'satin', { seg: 8 }).cyl(.17, .07, .1, x, 2.43, z, '#16151a', 'satin', { seg: 12 }).ball(.12, .14, .12, x, 2.62, z, '#ffc98a', 'glow').cyl(.02, .19, .1, x, 2.73, z, '#16151a', 'satin', { seg: 12 });
      for (const z of [n * .3, n * .78]) { o.box(.7, .34, 1.3, X - .55, -.3, z, '#131217', 'satin'); for (let i = 0; i < 9; i++) o.ball(.2, .17, .2, X - .55 + Math.sin(i * 2.1) * .16, .14 + (i % 3) * .07, z - .48 + i * .12, i % 2 ? '#0d2b1a' : '#123a22', 'matte', { seg: 7, rows: 5 }); }
      const put = (c, x, z, ry) => { const m = new T.Mesh(this.cars[c], this.carMat); m.userData.shared = true; m.castShadow = true; m.position.set(x, -.62, z); m.rotation.y = ry; return m; };
      for (let z = -9, i = 0; z < n + 1; z += 4.7, i++) if (i % 4 !== 2) this.outside.add(put(i % 4, X + .95, z, 0)); for (let x = -9, i = 1; x < n - 2; x += 5.1, i++) this.outside.add(put((i + 1) % 4, x, Z + 4.35, -Math.PI / 2));
      this.drive = [0, 1, 2].map(i => { const m = put((i * 3 + 1) % 4, 0, 0, i % 2 ? 0 : Math.PI), h = new T.Mesh(this.haloGeo, this.headGlow); h.userData.shared = true; h.scale.set(1.7, 1, 4.2); h.position.set(0, .02, 3.3); m.add(h); m.userData.car = { lane: X + (i % 2 ? 2.72 : 4.38), dir: i % 2 ? 1 : -1, v: 4 + i * .9, p: i * 19 }; this.traffic.add(m); return m; });
      this.walkers = Array.from({ length: 6 }, (_, i) => { const dress = i % 3 === 1, p = person({ skin: (i * 2) % 5, hair: D.HAIRC[i % 7], hs: dress ? 'long' : ['short', 'bun', 'quiff', 'afro'][i % 4], fit: dress ? 'dress' : i % 2 ? 'shirt' : 'jacket', top: D.COLORS[(i * 3) % 10], bot: '#121116', acc: '' }); p.userData.way = { side: i % 2, off: i % 2 ? X - 1.15 + (i % 3) * .3 : Z + 6.3 + (i % 3) * .5, dir: i % 4 < 2 ? 1 : -1, v: .75 + (i % 3) * .14, p: i * 6.3 }; this.traffic.add(p); return p; });
    }
    moveStreet(t) {
      const n = this.n, L = n + 34; if (still) t = 20;
      for (const m of this.drive) { const c = m.userData.car, z = ((c.p + t * c.v) % L + L) % L - 17; m.position.set(c.lane, -.62, c.dir > 0 ? z : n - z); }
      for (const w of this.walkers) { const c = w.userData.way, d = ((c.p + t * c.v) % (n + 22)) - 11, q = c.dir > 0 ? d : n - d; w.position.set(c.side ? c.off : q, -.3, c.side ? q : c.off); w.rotation.y = c.side ? (c.dir > 0 ? 0 : Math.PI) : c.dir * Math.PI / 2; pose(w, still ? '' : 'walk', t * 7 + c.p, 1); }
    }
    heads(n) { return [[n * .22, 0], [n * .5, 0], [n * .8, 0], [n * .22, 1], [n * .5, 1], [n * .8, 1]]; }
    furnish(sim) {
      while (this.things.children.length) free(this.things.children[0]); this.floors = []; this.djs = []; this.balls = []; this.flames = []; const [A, B] = this.light, spots = [];
      const mid = o => { const it = ITEMS[o.id], odd = o.r % 2; return [o.x + (odd ? it.d : it.w) / 2, o.y + (odd ? it.w : it.d) / 2]; };
      for (const o of sim.items) {
        const g = furniture(o.id, { ...sim.upg, A, B }), [x, z] = mid(o); g.position.set(x, 0, z); g.rotation.y = -o.r * Math.PI / 2; g.userData.uid = o.uid;
        if (o.id === 'dance') { const m = new T.InstancedMesh(new T.BoxGeometry(.44, .03, .44), new T.MeshBasicMaterial({ color: '#fff' }), 36), M = new T.Matrix4(); m.userData.own = true; m.userData.at = []; for (let i = 0; i < 36; i++) { const a = (i % 6) * .49 - 1.225, c = Math.floor(i / 6) * .49 - 1.225; m.setMatrixAt(i, M.makeTranslation(a, .06, c)); m.setColorAt(i, new T.Color(0)); m.userData.at.push([x + a, z + c]); } m.frustumCulled = false; g.add(m); this.floors.push(m); }
        if (o.id === 'dj') { const p = person({ skin: 1, hair: '#0c0a0c', hs: 'short', fit: 'shirt', top: '#121116', bot: '#121116', acc: 'shades' }), s = new T.Mesh(new T.PlaneGeometry(2.86, 1.9), screenMat); p.position.set(0, 0, -.42); s.position.set(0, 1.2, -.89); s.userData.keep = true; g.add(p, s); this.djs.push({ p, g }); }
        if (o.id === 'ball') this.balls.push(g); if (o.id === 'flamingo') this.flames.push(g);
        this.things.add(g);
      }
      const get = id => sim.items.filter(o => o.id === id).map(mid); this.focus = get('dance').length ? get('dance').reduce((s, p, _, l) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]) : [this.n / 2, this.n / 2];
      get('bar').slice(0, 2).forEach(p => spots.push([p, 1.7, '#ff9a4a', 1.5, 5])); get('dj').forEach(p => spots.push([p, 2.2, B, 1.9, 6.5])); get('dance').slice(0, 2).forEach((p, i) => spots.push([p, 2.6, i ? B : A, 2, 7.5, 1])); spots.push([[this.n * .65, this.n * .62], 4, B, .55, this.n]);
      this.lamps.forEach((l, i) => { const s = spots[i]; l.intensity = s ? s[3] : 0; l.userData = { base: l.intensity, beat: s && s[5] }; if (s) { l.position.set(s[0][0], s[1], s[0][1]); l.color.copy(lin(s[2])); l.distance = s[4]; } });
    }
    setGhost(p) {
      if (this.ghost) { free(this.ghost); this.ghost = null; } if (!p) return;
      const g = new T.Group(), it = ITEMS[p.id], odd = p.r % 2, m = furniture(p.id, { A: this.light[0], B: this.light[1] }, material({ transparent: true, opacity: .92, emissive: '#2a2a30' }, .9)); m.position.set(p.x + (odd ? it.d : it.w) / 2, .06, p.y + (odd ? it.w : it.d) / 2); m.rotation.y = -p.r * Math.PI / 2; m.children.forEach(k => { k.userData.own = true; k.castShadow = false; }); g.add(m);
      const tile = (x, y, c, s, o) => { const q = new T.Mesh(new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: o, depthTest: false })); q.position.set(x + .5, .1, y + .5); q.userData.own = true; g.add(q); };
      for (const [x, y] of G.footprint(p.id, p.x, p.y, p.r)) tile(x, y, p.ok ? '#3ddc84' : '#ff2638', .96, .55); for (const [x, y] of G.anchors(p)) tile(x, y, '#e3c07a', .36, .8);
      this.ghost = g; this.scene.add(g);
    }

    lights(sim, t, bpm, music) {
      const n = this.n, ph = t * bpm / 60, hot = sim.hot, pulse = music && !still ? .82 + .18 * Math.cos(ph * Math.PI * 2) : .9, [A, B] = this.light, up = new T.Vector3(0, 1, 0), v = new T.Vector3(), heads = this.heads(n), star = sim.guests.find(g => g.star), k = (music ? 1 : .3) * (hot ? 1.7 : 1), tt = still ? 3 : t;
      this.beams.forEach((o, i) => {
        const h = heads[i], on = h || star; o.b.visible = o.p.visible = !!on; if (!on) return; let x, z;
        if (h) { o.a.set(h[1] ? .2 : h[0], 2.5, h[1] ? h[0] : .2); const s = .16 + (i % 3) * .035, q = i * 1.9; x = this.focus[0] + Math.sin(tt * s * 2 + q) * n * .3; z = this.focus[1] + Math.cos(tt * s * 1.6 + q * 1.3) * n * .3; x = Math.max(.8, Math.min(n - .6, x)); z = Math.max(.8, Math.min(n - .6, z)); }
        else { o.a.set(star.x - 2, 7, star.y - 2); x = star.x; z = star.y; }
        v.set(x, .05, z).sub(o.a); const L = v.length(), c = lin(h ? (Math.floor(i + tt * .12) % 2 ? A : B) : '#ffe8c0'); o.b.position.copy(o.a); o.b.quaternion.setFromUnitVectors(up, v.normalize()); o.b.scale.set(h ? 1.25 : 1.3, L, h ? 1.25 : 1.3); o.b.material.uniforms.c.value.copy(c); o.b.material.uniforms.k.value = (h ? .34 * k * pulse : .26); o.p.position.set(x, .13, z); o.p.scale.setScalar(h ? 2.4 : 2.2); o.p.material.color.copy(c).multiplyScalar(h ? .3 * k * pulse : .5);
      });
      for (const l of this.lamps) if (l.userData.base) l.intensity = l.userData.base * (l.userData.beat ? pulse * k : 1);
      const ball = this.balls[0]; this.mirror.visible = !!ball && music; if (ball) { this.mirror.position.x = ball.position.x; this.mirror.position.z = ball.position.z; this.mirror.scale.setScalar(Math.min(12, n * .8)); this.mirror.rotation.y = still ? 0 : t * .09; this.mirror.material.color.copy(lin('#dfe6ff', .3 * k)); }
      const dj = this.djs[0]; this.laser.visible = !!dj && music && (sim.upg.sound >= 3 || hot); if (this.laser.visible) { const P = this.laser.geometry.attributes.position, r = dj.g.rotation.y, f = still ? 0 : Math.sin(t * .5) * .5; for (let i = 0; i < 10; i++) { const a = r + f + (i - 4.5) * .13, L = n * .95; P.setXYZ(i * 2, dj.g.position.x + Math.sin(r) * .7, 2.15, dj.g.position.z + Math.cos(r) * .7); P.setXYZ(i * 2 + 1, dj.g.position.x + Math.sin(a) * L, .9 + (still ? 0 : Math.sin(t * .8 + i * .3) * .8), dj.g.position.z + Math.cos(a) * L); } P.needsUpdate = true; this.laser.material.color.copy(lin(Math.floor(tt / 8) % 2 ? A : B, 1.6)); }
      // LED floor: slow colour waves that breathe with the beat
      const a = lin(A), b = lin(B), c = new T.Color(), lum = (.2 + sim.upg.dance * .045) * (music ? 1 : .4) * (hot ? 1.8 : 1), bt = still ? 0 : ph; this.floors.forEach(m => { m.userData.at.forEach(([x, z], i) => { const w = .5 + .5 * Math.sin(Math.hypot(x - this.focus[0], z - this.focus[1]) * 1.9 - bt * Math.PI * .5), e = .5 + .5 * Math.sin(x * .8 + z * .6 + tt * .35); m.setColorAt(i, c.copy(a).lerp(b, e).multiplyScalar(lum * (.12 + w * w * 1.7) * pulse)); }); m.instanceColor.needsUpdate = true; });
      screenMat.uniforms.t.value = still ? 1 : ph; screenMat.uniforms.on.value = music ? (hot ? 1.4 : .9) : .05; if (!still) { for (const g of this.balls) g.children[0].rotation.y = t * .25; for (const f of this.flames) f.children[0].scale.set(1 + Math.sin(t * 9) * .015, 1 + Math.sin(t * 7.3) * .02, 1); }
    }
    draw(sim, dt) {
      for (const k in this.want) { const d = this.want[k] - this.inset[k]; if (d) { this.inset[k] = Math.abs(d) < 1 || still ? this.want[k] : this.inset[k] + d * Math.min(1, dt * 9); this.stale = true; } } if (this.stale && this.n) { this.stale = false; this.frame(); }
      this.t += dt; const t = this.t, bpm = D.TRACKS[sim.track].bpm, music = sim.has('dj'), r = this.r;
      const key = [sim.room, sim.city, sim.wall, sim.floor, sim.name, sim.nonce].join('|'); if (key !== this.key) { if (this.key.split('|')[1] !== '' + sim.city) this.ikey = ''; this.key = key; this.room(sim); }
      const ik = [sim.nonce, sim.city, sim.grid.version, sim.upg.bar, sim.upg.dance, sim.upg.sound].join('|'); if (ik !== this.ikey) { this.ikey = ik; this.furnish(sim); }
      const ph = t * bpm / 60 * Math.PI; for (const d of this.djs) pose(d.p, music && !still ? 'dj' : '', ph, 0); this.lights(sim, t, bpm, music); this.moveStreet(t);

      const seen = new Set();
      for (const a of sim.guests.concat(sim.staff, sim.player)) {
        seen.add(a.id); let p = this.people.get(a.id);
        if (!p || p.look !== a.look) {
          if (p) { if (p.s) p.g.remove(p.s); free(p.g); } p = { g: person(a.look), look: a.look, face: a.face }; const k = a.kind === 'player' ? 1.04 : (a.look.fit === 'dress' ? .95 : 1) + (a.id * 7 % 5 - 2) * .013; p.g.scale.setScalar(k * (a.look.big ? 1.06 : 1)); this.people.set(a.id, p); this.folk.add(p.g);
          if (a.kind === 'player') { const ring = new T.Mesh(new T.RingGeometry(.3, .325, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: lin('#e3c07a', 1.4) })); ring.position.y = .13; ring.userData.own = true; p.g.add(ring); }
        }
        const g = p.g, sit = a.sit, on = sim.grid.at(Math.floor(a.x), Math.floor(a.y)), lift = a.state === 'queue' ? -.28 : on && on.floor && on.roomZone !== 'VIP' ? .08 : on && on.floor ? .04 : 0;
        g.position.set(sit ? sit[0] : a.x, sit ? 0 : lift, sit ? sit[1] : a.y); let df = a.face - p.face; df = Math.atan2(Math.sin(df), Math.cos(df)); p.face += df * Math.min(1, dt * 8); g.rotation.y = p.face;
        const mode = sit ? 'sit' : a.moving ? 'walk' : a.state === 'dance' && music ? 'dance' : a.busy ? 'work' : a.kind === 'player' && on && on.roomZone === 'Dance floor' && music ? 'dance' : '', hold = a.drink > 0;
        pose(g, still && mode !== 'sit' ? '' : mode, mode === 'walk' ? t * 7.5 + a.id : ph + (mode === 'dance' ? a.id % 2 * Math.PI + (a.id * 13 % 7) * .06 : 0), a.id, hold);
        if (hold !== !!p.glass) { if (hold) { p.glass = new T.Mesh(GLASS, Models.SOLID); p.glass.userData.shared = true; p.glass.position.set(0, -.28, .02); p.glass.rotation.x = 1.5; g.userData.bones[FR].add(p.glass); } else { p.glass.parent.remove(p.glass); p.glass = null; } }
        const want = a.kind !== 'guest' ? '' : a.trouble && a.state !== 'queue' ? 'trouble' : a.state === 'leave' ? (a.why === 'angry' ? 'angry' : a.why === 'happy' ? 'love' : '') : a.state === 'waitDrink' ? 'drink' : a.bladder > 75 ? 'wc' : a.patience < 25 ? 'angry' : '';
        if (want !== p.want) { p.want = want; if (p.s) { g.remove(p.s); p.s = null; } if (want) { p.s = new T.Sprite(icon(want)); const z = want === 'trouble' ? .5 : .38; p.s.scale.set(z, z, 1); p.s.position.y = 1.78; p.s.renderOrder = 5; g.add(p.s); } }
      }
      for (const [id, p] of this.people) if (!seen.has(id)) { if (p.s) p.g.remove(p.s); free(p.g); this.people.delete(id); }

      const live = new Set();
      for (const c of sim.coins) { live.add(c.id); let m = this.props.get(c.id); if (!m) { m = new T.Mesh(this.cash, Models.SOLID); const h = new T.Mesh(this.haloGeo, this.halo); m.userData.shared = h.userData.shared = true; h.position.y = .01; m.add(h); m.rotation.y = c.id; this.props.set(c.id, m); this.bits.add(m); } m.position.set(c.x, .14, c.y); m.scale.setScalar(c.t > 20 ? .6 : .88 + (still ? 0 : Math.sin(t * 3 + c.id) * .05)); }
      for (const c of sim.trash) { live.add(c.id); if (!this.props.has(c.id)) { const m = new Builder().cyl(.045, .035, .13, .06, -.02, 0, '#8a8890', 'gloss', { rz: 1.5, seg: 8 }).cyl(.04, .03, .1, -.1, -.01, .07, '#8a1626', 'satin', { rx: 1.5, rz: .5, seg: 8 }).box(.13, .008, .09, .02, .005, -.13, '#5b5750', 'matte', { ry: .6 }).build(); m.position.set(c.x, .1, c.y); this.props.set(c.id, m); this.bits.add(m); } }
      for (const [id, m] of this.props) if (!live.has(id)) { free(m); this.props.delete(id); }

      r.shadowMap.needsUpdate = true;
      if (this.q === 2) { const hide = [this.floorMesh, this.outside, this.traffic, this.fx]; hide.forEach(o => { o.visible = false; }); const bg = this.scene.background; this.scene.background = null; r.setClearColor(0, 1); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.rcam); this.post.soften(this.rt, this.rt2); this.scene.background = bg; hide.forEach(o => { o.visible = true; }); }
      if (this.q) { r.setRenderTarget(this.post.main); r.clear(); r.render(this.scene, this.cam); this.calls = r.info.render.calls; this.post.render(t, 1); } else { r.setRenderTarget(null); r.render(this.scene, this.cam); }
      // Step the effects down if this device cannot keep up.
      if (this.auto && this.q && ++this.frames > 40) { this.slow += dt > .045 ? 1 : -.6; this.slow = Math.max(0, this.slow); if (this.slow > 45) this.setQuality(this.q - 1); }
    }

    // ---------- picking ----------
    project(x, y, h = 0) { const v = new T.Vector3(x, h, y).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
    cast(px, py) { this.ray.setFromCamera({ x: px / this.W * 2 - 1, y: 1 - py / this.H * 2 }, this.cam); }
    ground(px, py) { this.cast(px, py); const v = new T.Vector3(); return this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), v) ? [Math.floor(v.x), Math.floor(v.z)] : null; }
    item(px, py) { this.cast(px, py); for (const h of this.ray.intersectObjects(this.things.children.map(g => g.children[0]), false)) { let o = h.object; while (o && !o.userData.uid) o = o.parent; if (o) return o.userData.uid; } return 0; }
    entity(sim, px, py) {
      let best = null, bd = matchMedia('(pointer: coarse)').matches ? 40 : 30; const test = (type, a, h) => { const [x, y] = this.project(a.x, a.y, h), d = Math.hypot(x - px, y - py) - (type === 'trouble' ? 8 : 0); if (d < bd) { bd = d; best = { type, id: a.id }; } };
      for (const c of sim.coins) test('coin', c, .15); for (const c of sim.trash) test('trash', c, .1);
      for (const g of sim.guests) if (g.trouble && g.state !== 'queue' && g.state !== 'leave') { test('trouble', g, .8); test('trouble', g, 1.78); }
      for (const g of sim.guests) if (g.state === 'waitDrink') { test('serve', g, .8); test('serve', g, 1.78); }
      return best;
    }

    // ---------- thumbnails for the shop ----------
    thumb(make, size = 192) {
      if (!this.tr) {
        const r = this.tr = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(size, size, false); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
        this.ts = new T.Scene(); this.ts.environment = environment(r, '#ff1f3d', '#2f6bff'); this.ts.add(new T.HemisphereLight('#cdd6ff', '#1a1416', .3)); for (const [c, k, x, y, z] of [['#fff1e0', 1.25, 3, 5, 7], ['#ff1f3d', 1, -7, 2, -2], ['#2f6bff', 1.1, 7, 3, -4]]) { const l = new T.DirectionalLight(c, k); l.position.set(x, y, z); this.ts.add(l); } this.tc = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
      }
      const g = make(); this.ts.add(g); g.updateMatrixWorld(true); const s = g.userData.view || new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere()), c = s.center, k = s.radius * .9;
      this.tc.position.set(c.x + 9, c.y + (g.userData.view ? 2.5 : 7), c.z + 12); this.tc.lookAt(c); Object.assign(this.tc, { left: -k, right: k, top: k, bottom: -k }); this.tc.updateProjectionMatrix(); this.tr.render(this.ts, this.tc); const url = this.tr.domElement.toDataURL(); free(g); return url;
    }
    itemThumb(id) { return this.thumb(() => { const g = furniture(id, {}); if (id === 'dance') { const b = new Builder(); for (let i = 0; i < 36; i++) b.box(.44, .03, .44, (i % 6) * .49 - 1.225, .06, (i / 6 | 0) * .49 - 1.225, (i * 5 + (i / 6 | 0)) % 3 ? '#ff1f3d' : '#2f6bff', [0, 1, .2 + (i * 7 % 5) * .22]); g.add(b.build()); } return g; }); }
    iconThumb(name) { return this.thumb(() => iconModel(name)); }
    personThumb(look) { return this.thumb(() => { const g = new T.Group(), p = person(look); pose(p, '', 3, 1); p.rotation.y = .42; g.add(p); g.userData.view = new T.Sphere(new T.Vector3(0, 1.21, 0), .33); return g; }); }
  }
  root.View = View;
})(this);
