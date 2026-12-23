// Draws a Sim with three.js. Reads simulation state, never changes it.
(function (root) {
  const T = THREE, { ITEMS, SIZES, WALLS, FLOORS, MAX, DOOR_X } = D, { Builder, person, furniture } = Models;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DANCE = ['#ff5a5f', '#ffd23f', '#2ec4b6', '#e8447a', '#ff8c42'];
  const free = o => { o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.userData.own) { m.material.map && m.material.map.dispose(); m.material.dispose(); } }); };

  const icons = {};
  function icon(kind) {
    if (icons[kind]) return icons[kind];
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    x.fillStyle = { trouble: '#e8251a', angry: '#1c1420', love: '#ffffff' }[kind] || '#fffaf0'; x.beginPath(); x.arc(48, 42, 38, 0, 7); x.fill(); x.beginPath(); x.moveTo(36, 72); x.lineTo(48, 94); x.lineTo(60, 72); x.fill();
    x.fillStyle = x.strokeStyle = { drink: '#d8324a', wc: '#17756f', trouble: '#fff', angry: '#ff8c42', love: '#ff4f7b' }[kind]; x.lineWidth = 7; x.lineCap = 'round'; x.textAlign = 'center';
    if (kind === 'drink') { x.beginPath(); x.moveTo(26, 22); x.lineTo(70, 22); x.lineTo(48, 46); x.closePath(); x.fill(); x.beginPath(); x.moveTo(48, 44); x.lineTo(48, 62); x.moveTo(35, 63); x.lineTo(61, 63); x.stroke(); }
    else if (kind === 'love') { x.beginPath(); x.moveTo(48, 66); x.bezierCurveTo(8, 38, 26, 10, 48, 30); x.bezierCurveTo(70, 10, 88, 38, 48, 66); x.fill(); }
    else if (kind === 'angry') { x.beginPath(); x.moveTo(28, 30); x.lineTo(42, 38); x.moveTo(68, 30); x.lineTo(54, 38); x.stroke(); x.beginPath(); x.arc(48, 64, 13, 3.5, 5.9); x.stroke(); }
    else { x.font = `900 ${kind === 'wc' ? 34 : 60}px Nunito, sans-serif`; x.fillText(kind === 'wc' ? 'WC' : '!', 48, kind === 'wc' ? 54 : 63); }
    return icons[kind] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true });
  }
  function textMesh(text, w, h, color, bg) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    let s = c.height * .72; x.textAlign = 'center'; x.textBaseline = 'middle';
    do { x.font = `${s}px "Lilita One", "Arial Black", sans-serif`; s *= .93; } while (x.measureText(text).width > 940);
    x.shadowColor = color; x.shadowBlur = bg ? 0 : 34; x.fillStyle = color; x.fillText(text, 512, c.height / 2); if (!bg) { x.shadowBlur = 12; x.fillStyle = '#fff6ea'; x.fillText(text, 512, c.height / 2); }
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true })); m.userData.own = true; return m;
  }

  class View {
    constructor(canvas) {
      this.canvas = canvas; this.r = new T.WebGLRenderer({ canvas, antialias: true }); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200);
      this.scene.add(new T.HemisphereLight('#ffe9dc', '#6a3550', .78));
      this.sun = new T.DirectionalLight('#fff0dc', .62); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.002; this.sun.shadow.radius = 3; this.scene.add(this.sun, this.sun.target);
      this.world = new T.Group(); this.things = new T.Group(); this.folk = new T.Group(); this.bits = new T.Group(); this.scene.add(this.world, this.things, this.folk, this.bits);
      this.people = new Map(); this.props = new Map(); this.zoom = 1; this.pan = [0, 0]; this.inset = { top: 0, bottom: 0 }; this.t = 0; this.ray = new T.Raycaster(); this.key = this.ikey = '';
      this.coinGeo = new T.CylinderGeometry(.17, .17, .05, 16).rotateX(Math.PI / 2); this.coinMat = new T.MeshLambertMaterial({ color: '#ffcf33', emissive: '#a86a00' });
      this.cone = new T.Mesh(new T.ConeGeometry(.85, 5, 24, 1, true).translate(0, 2.5, 0), new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); this.cone.visible = false; this.scene.add(this.cone);
      this.resize(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    }
    resize() { const p = this.canvas.parentElement; this.W = p.clientWidth || 1; this.H = p.clientHeight || 1; this.r.setSize(this.W, this.H, false); if (this.n) this.frame(); }
    // Fit the room to the free part of the canvas, then apply zoom and pan.
    frame() {
      const n = this.n, c = this.cam, t = new T.Vector3(n / 2, 0, n / 2); c.position.set(t.x + 50, 48, t.z + 50); c.lookAt(t); c.updateMatrixWorld();
      let a = 1e9, b = -1e9, e = 1e9, f = -1e9;
      for (const p of [[n, 0, 0], [n, 0, n + 1.7], [0, 0, n + 1.7], [0, 2.7, 0], [n, 2.7, 0], [0, 2.7, n]]) { const v = new T.Vector3(...p).applyMatrix4(c.matrixWorldInverse); a = Math.min(a, v.x); b = Math.max(b, v.x); e = Math.min(e, v.y); f = Math.max(f, v.y); }
      const { top, bottom } = this.inset, u = this.upp = Math.max((b - a) / (this.W - 16), (f - e) / Math.max(80, this.H - top - bottom - 16)) / this.zoom;
      const cx = (a + b) / 2 - this.pan[0], cy = (e + f) / 2 + (top - bottom) / 2 * u - this.pan[1];
      Object.assign(c, { left: cx - this.W / 2 * u, right: cx + this.W / 2 * u, top: cy + this.H / 2 * u, bottom: cy - this.H / 2 * u }); c.updateProjectionMatrix();
    }
    panBy(dx, dy) { const L = this.n; this.pan[0] = Math.max(-L, Math.min(L, this.pan[0] + dx * this.upp)); this.pan[1] = Math.max(-L, Math.min(L, this.pan[1] - dy * this.upp)); this.frame(); }
    zoomBy(k) { this.zoom = Math.max(.7, Math.min(4, this.zoom * k)); if (this.zoom <= 1) this.pan = [0, 0]; this.frame(); }

    room(sim) {
      const n = this.n = SIZES[sim.room].n, city = sim.cityInfo; while (this.world.children.length) free(this.world.children[0]);
      this.scene.background = new T.Color(city.sky);
      const b = new Builder(), base = new T.Color(FLOORS[sim.floor][1]), wall = WALLS[sim.wall][1] || city.wall, check = sim.floor === 3;
      const dark = '#' + base.clone().multiplyScalar(check ? .62 : .88).getHexString(), light = '#' + base.getHexString();
      b.box(400, .1, 400, n / 2, -.5, n / 2, new T.Color(city.sky).lerp(new T.Color('#000'), .18));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b.box(.98, .2, .98, x + .5, -.2, y + .5, (x + y) % 2 ? light : dark);
      b.box(n + .3, .3, n + .3, n / 2, -.42, n / 2, '#1a0d14');
      const W = new T.Color(wall), low = '#' + W.clone().multiplyScalar(.62).getHexString();
      b.box(n + .3, 2.6, .25, n / 2, -.1, -.14, wall).box(.25, 2.6, n + .3, -.14, -.1, n / 2, wall).box(n, .7, .06, n / 2, 0, .02, low).box(.06, .7, n, .02, 0, n / 2, low);
      b.box(n + .3, .07, .32, n / 2, 2.5, -.14, '#ffd23f', { glow: true }).box(.32, .07, n + .3, -.14, 2.5, n / 2, '#ffd23f', { glow: true }).box(n, .04, .08, n / 2, .7, .03, '#f0b93a').box(.08, .04, n, .03, .7, n / 2, '#f0b93a');
      for (let i = 1; i < n; i += 3) b.box(.06, .5, .24, .03, 1.25, i + .5, '#ffe9a8', { glow: true });
      // street, red carpet and rope for the queue
      b.box(n + 4, .1, 2.1, n / 2 + 1.5, -.42, n + 1.3, '#4a3a42').box(1, .06, 1.7, DOOR_X + .5, -.2, n + .8, '#c4162f').box(7, .06, .9, DOOR_X + 4.4, -.3, n + 1.25, '#c4162f');
      for (let i = 0; i < 4; i++) b.cyl(.04, .06, .6, DOOR_X + 1.4 + i * 2, -.3, n + 1.85, '#f0b93a').ball(.08, DOOR_X + 1.4 + i * 2, .34, n + 1.85, '#f0b93a');
      for (let i = 0; i < 3; i++) b.box(2, .05, .05, DOOR_X + 2.4 + i * 2, .15, n + 1.85, '#c4162f');
      // skyline behind the walls
      const sky = new T.Color(city.sky);
      for (let i = 0; i < 16; i++) {
        const side = i % 2, k = (i >> 1) * 3.4 - 2, h = 2.5 + (i * 7 % 5) * .9, x = side ? k : -3.4, z = side ? -3.4 : k, tone = sky.clone().lerp(new T.Color(city.wall), .25 + (i % 3) * .1); if (k > n + 1) continue;
        b.box(2.7, h, 2.7, x, -.4, z, tone);
        for (let wy = .5; wy < h - .6; wy += .7) for (let wx = -1; wx <= 1; wx += .5) if ((i * 3 + wy * 10 + wx * 4 | 0) % 3) b.box(side ? .2 : .04, .28, side ? .04 : .2, side ? x + wx : x + 1.37, wy, side ? z + 1.37 : z + wx, '#ffd98a', { glow: true });
      }
      const g = b.build(); g.traverse(m => { m.castShadow = false; }); this.world.add(g);
      const sign = textMesh(sim.name, Math.min(5.5, n * .5), .95, '#ff4f7b'); sign.position.set(n - Math.min(5.5, n * .5) / 2 - .5, 1.78, .03); this.world.add(sign);
      this.sun.position.set(n / 2 + 5, 16, n / 2 + 9); this.sun.target.position.set(n / 2, 0, n / 2);
      Object.assign(this.sun.shadow.camera, { left: -n * .85, right: n * .85, top: n * .85, bottom: -n * .85, far: 45 }); this.sun.shadow.camera.updateProjectionMatrix(); this.frame();
    }
    furnish(sim) {
      while (this.things.children.length) free(this.things.children[0]); this.floors = []; this.djs = []; this.balls = [];
      for (const o of sim.items) {
        const it = ITEMS[o.id], g = furniture(o.id, sim.upg), odd = o.r % 2;
        g.position.set(o.x + (odd ? it.d : it.w) / 2, 0, o.y + (odd ? it.w : it.d) / 2); g.rotation.y = -o.r * Math.PI / 2; g.userData.uid = o.uid;
        if (o.id === 'dance') {
          const m = new T.InstancedMesh(new T.BoxGeometry(.92, .05, .92), new T.MeshBasicMaterial({ color: '#fff' }), 9), M = new T.Matrix4(); m.userData.own = true;
          for (let i = 0; i < 9; i++) { m.setMatrixAt(i, M.makeTranslation(i % 3 - 1, .07, Math.floor(i / 3) - 1)); m.setColorAt(i, new T.Color('#777')); }
          g.add(m); this.floors.push(m);
        }
        if (o.id === 'dj') { const p = person({ skin: 3, hair: '#ffd23f', hs: 'mohawk', top: '#ff5a5f', bot: '#1c1420', acc: 'shades' }); p.position.set(0, .12, -.4); g.add(p); this.djs.push(p); }
        if (o.id === 'ball') this.balls.push(g);
        this.things.add(g);
      }
      this.beat = -1;
    }
    setGhost(p) {
      if (this.ghost) { free(this.ghost); this.ghost = null; } if (!p) return;
      const it = ITEMS[p.id], g = new T.Group(), odd = p.r % 2, m = furniture(p.id, { bar: 1, sound: 1 }, { lit: new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .75 }), glow: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .75 }) });
      m.position.set(p.x + (odd ? it.d : it.w) / 2, .06, p.y + (odd ? it.w : it.d) / 2); m.rotation.y = -p.r * Math.PI / 2; m.children.forEach(k => { k.userData.own = true; k.castShadow = false; }); g.add(m);
      const tile = (x, y, c, s) => { const q = new T.Mesh(new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .65, depthTest: false })); q.position.set(x + .5, .1, y + .5); q.userData.own = true; g.add(q); };
      for (const [x, y] of G.footprint(p.id, p.x, p.y, p.r)) tile(x, y, p.ok ? '#4fe08a' : '#ff3b30', .94);
      for (const [x, y] of G.anchors(p)) tile(x, y, '#ffd23f', .4);
      this.ghost = g; this.scene.add(g);
    }

    draw(sim, dt) {
      this.t += dt; const t = this.t, bpm = D.TRACKS[sim.track].bpm, music = sim.has('dj');
      const key = [sim.room, sim.city, sim.wall, sim.floor, sim.name, sim.nonce].join('|'); if (key !== this.key) { this.key = key; this.room(sim); }
      const ik = [sim.nonce, sim.grid.version, sim.upg.bar, sim.upg.dance, sim.upg.sound].join('|'); if (ik !== this.ikey) { this.ikey = ik; this.furnish(sim); }
      const beat = still ? 0 : Math.floor(t * bpm / 60 / 2);
      if (beat !== this.beat) { this.beat = beat; const c = new T.Color(), lum = sim.feverT > 0 ? 1 : .5 + sim.upg.dance * .09; this.floors.forEach((m, f) => { for (let i = 0; i < 9; i++) { c.set(DANCE[(i * 2 + (i / 3 | 0) + beat + f) % 5]).multiplyScalar((i + beat) % 2 ? lum : lum * .72); m.setColorAt(i, c); } m.instanceColor.needsUpdate = true; }); }
      if (!still) for (const b of this.balls) b.rotation.y += dt * .5;
      const ph = t * bpm / 60 * Math.PI; for (const d of this.djs) this.pose(d, music && !still ? 'dj' : '', ph, 0);

      // people
      const seen = new Set(); let star = null;
      const list = sim.guests.concat(sim.staff, sim.player);
      for (const a of list) {
        seen.add(a.id); let p = this.people.get(a.id);
        if (!p || p.look !== a.look) { if (p) free(p.g); p = { g: person(a.look), look: a.look, face: a.face }; this.people.set(a.id, p); this.folk.add(p.g); if (a.kind === 'player') { const ring = new T.Mesh(new T.RingGeometry(.3, .4, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd23f' })); ring.position.y = .1; ring.userData.own = true; p.g.add(ring); } }
        const g = p.g, sit = a.sit, on = sim.grid.at(Math.floor(a.x), Math.floor(a.y)), lift = a.state === 'queue' ? -.24 : on && on.floor ? .09 : 0;
        g.position.set(sit ? sit[0] : a.x, sit ? .1 : lift, sit ? sit[1] : a.y);
        let df = a.face - p.face; df = Math.atan2(Math.sin(df), Math.cos(df)); p.face += df * Math.min(1, dt * 10); g.rotation.y = p.face;
        const mode = sit ? 'sit' : a.moving ? 'walk' : a.state === 'dance' && music ? 'dance' : a.busy ? 'work' : a.kind === 'player' && on && on.roomZone === 'Dance floor' && music ? 'dance' : '';
        this.pose(g, still && mode !== 'sit' ? '' : mode, mode === 'walk' ? t * 9 : ph, a.id);
        const want = a.kind !== 'guest' ? '' : a.trouble && a.state !== 'queue' ? 'trouble' : a.state === 'leave' ? (a.why === 'angry' ? 'angry' : a.why === 'happy' ? 'love' : '') : a.state === 'waitDrink' ? 'drink' : a.bladder > 75 ? 'wc' : a.patience < 25 ? 'angry' : '';
        if (want !== p.want) { p.want = want; if (p.s) { g.remove(p.s); p.s = null; } if (want) { p.s = new T.Sprite(icon(want)); p.s.scale.set(.62, .62, 1); p.s.position.y = 1.75; p.s.renderOrder = 5; g.add(p.s); } }
        if (a.star) star = a;
      }
      for (const [id, p] of this.people) if (!seen.has(id)) { if (p.s) p.g.remove(p.s); free(p.g); this.people.delete(id); }
      this.cone.visible = !!star; if (star) { this.cone.position.set(star.x, 0, star.y); }

      // tips and litter
      const live = new Set();
      for (const c of sim.coins) { live.add(c.id); let m = this.props.get(c.id); if (!m) { m = new T.Mesh(this.coinGeo, this.coinMat); m.castShadow = true; this.props.set(c.id, m); this.bits.add(m); } m.position.set(c.x, .42 + (still ? 0 : Math.sin(t * 3 + c.id) * .07), c.y); m.rotation.y = still ? .7 : t * 2.4 + c.id; m.scale.setScalar(c.t > 20 ? .6 : 1.15); }
      for (const c of sim.trash) { live.add(c.id); if (!this.props.has(c.id)) { const m = new Builder().cyl(.09, .06, .22, .08, .1, 0, '#fbeedd', { rz: 1.4, seg: 8 }).ball(.09, -.12, .1, .08, '#d9a441', { seg: 5 }).box(.18, .03, .13, .02, .08, -.14, '#8a9a5b', { ry: .6 }).build(); m.position.set(c.x, 0, c.y); this.props.set(c.id, m); this.bits.add(m); } }
      for (const [id, m] of this.props) if (!live.has(id)) { this.bits.remove(m); if (m.geometry !== this.coinGeo) free(m); this.props.delete(id); }
      this.r.render(this.scene, this.cam);
    }
    pose(g, mode, ph, id) {
      const { body, legs, arms } = g.userData, s = Math.sin(ph), c = Math.cos(ph);
      let L = 0, A = [0, 0], Z = [-.12, .12], y = 0, tw = 0;
      if (mode === 'walk') { L = s * .7; A = [-s * .6, s * .6]; y = Math.abs(c) * .03; }
      else if (mode === 'dance' || mode === 'dj') {
        y = Math.abs(s) * .1; const k = mode === 'dj' ? 3 : id % 3;
        if (k === 0) { A = [-2.6 + s * .4, -2.6 - s * .4]; tw = s * .2; } else if (k === 1) { A = [-1.3 + c * .6, -1.3 - c * .6]; tw = c * .4; L = s * .3; } else if (k === 2) { Z = [-1.2 - s * .8, 1.2 - s * .8]; tw = s * .15; } else { A = [-1.1, -2.7 + s * .3]; y *= .5; }
      } else if (mode === 'work') A = [-1.5 + Math.sin(ph * 3) * .35, -1.5 - Math.sin(ph * 3) * .35];
      else if (mode === 'sit') { legs[0].rotation.x = legs[1].rotation.x = -1.45; arms.forEach(a => a.rotation.set(-.6, 0, 0)); body.position.y = 0; body.rotation.y = 0; return; }
      legs[0].rotation.x = L; legs[1].rotation.x = -L; legs.forEach(l => { l.position.y = .38 + y * .4; });
      arms.forEach((a, i) => { a.rotation.set(A[i], 0, Z[i]); a.position.y = .74 + y; }); body.position.y = y; body.rotation.y = tw;
    }

    // ---------- picking ----------
    project(x, y, h = 0) { const v = new T.Vector3(x, h, y).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
    cast(px, py) { this.ray.setFromCamera({ x: px / this.W * 2 - 1, y: 1 - py / this.H * 2 }, this.cam); }
    ground(px, py) { this.cast(px, py); const v = new T.Vector3(); return this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), v) ? [Math.floor(v.x), Math.floor(v.z)] : null; }
    item(px, py) { this.cast(px, py); for (const h of this.ray.intersectObjects(this.things.children, true)) { let o = h.object; while (o && !o.userData.uid) o = o.parent; if (o) return o.userData.uid; } return 0; }
    entity(sim, px, py) {
      let best = null, bd = 30; const test = (type, a, h) => { const [x, y] = this.project(a.x, a.y, h), d = Math.hypot(x - px, y - py) - (type === 'trouble' ? 8 : 0); if (d < bd) { bd = d; best = { type, id: a.id }; } };
      for (const c of sim.coins) test('coin', c, .4); for (const c of sim.trash) test('trash', c, .1);
      for (const g of sim.guests) if (g.trouble && g.state !== 'queue' && g.state !== 'leave') { test('trouble', g, .8); test('trouble', g, 1.75); }
      return best;
    }

    // ---------- thumbnails for the shop ----------
    thumb(make, size = 176) {
      if (!this.tr) { this.tr = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); this.tr.setSize(size, size, false); this.ts = new T.Scene(); this.ts.add(new T.HemisphereLight('#fff4ea', '#7a4a5e', .95)); const l = new T.DirectionalLight('#fff', .55); l.position.set(3, 6, 5); this.ts.add(l); this.tc = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); }
      const g = make(); this.ts.add(g); g.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(g), s = box.getBoundingSphere(new T.Sphere()), c = s.center, k = s.radius * .92; this.tc.position.set(c.x + 9, c.y + 8, c.z + 12); this.tc.lookAt(c); Object.assign(this.tc, { left: -k, right: k, top: k, bottom: -k }); this.tc.updateProjectionMatrix();
      this.tr.render(this.ts, this.tc); const url = this.tr.domElement.toDataURL(); free(g); return url;
    }
    itemThumb(id) { return this.thumb(() => { const g = furniture(id, { bar: 3, sound: 2 }); if (id === 'dance') { const b = new Builder(); for (let i = 0; i < 9; i++) b.box(.92, .05, .92, i % 3 - 1, .07, (i / 3 | 0) - 1, DANCE[(i * 2 + (i / 3 | 0)) % 5], { glow: true }); g.add(b.build()); } return g; }); }
    personThumb(look) { return this.thumb(() => { const p = person(look); this.pose(p, 'dance', .6, 1); p.rotation.y = .5; return p; }); }
  }
  root.View = View;
})(this);
