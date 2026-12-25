// The film set. It shows the game's own clubs, people and lights through a cinema camera and saves exact frames.
(function () {
  const T = THREE, { ITEMS, STYLE } = D, FILM = window.FILM = { fps: 30, clubs: {}, shots: {}, sims: {} };
  const V = FILM.view = new View(document.getElementById('v')); V.auto = false;
  const lens = new T.PerspectiveCamera(35, 1, .06, 900), under = new T.PerspectiveCamera(35, 1, .06, 900); V.cam = lens; V.rcam = under;
  FILM.cam = { p: [20, 12, 20], t: [6, 1, 6], fov: 35, roll: 0 };
  // Aim the camera, and the mirrored one under the floor that makes the reflections. dx, dy = shift inside one pixel, ax, ay = shift on the lens
  const aim = FILM.aim = (dx = 0, dy = 0, ax = 0, ay = 0) => {
    const { p, t, fov, roll = 0, focus } = FILM.cam;
    for (const [c, s] of [[lens, 1], [under, -1]]) {
      c.aspect = V.W / V.H; c.fov = fov; c.position.set(p[0], p[1] * s, p[2]); c.up.set(0, s, 0); c.lookAt(t[0], t[1] * s, t[2]); if (roll) c.rotateZ(s * roll);
      c.clearViewOffset(); c.updateProjectionMatrix();
      const F = focus || Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]), e = c.projectionMatrix.elements;
      if (ax || ay) { c.translateX(ax * s); c.translateY(ay); e[8] -= ax * s * e[0] / F; e[9] -= ay * e[5] / F; } // the plane at distance F stays sharp
      e[8] += dx * 2 / V.PW * s; e[9] += dy * 2 / V.PH; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
    }
    V.uRef.uTex.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
  };
  V.frame = () => aim();
  // Beams, lasers and glass floors were written for the game's fixed view. Here they look at the real camera.
  const FLAT = 'vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])', fix = m => {
    if (!m.vertexShader || !m.vertexShader.includes(FLAT)) return;
    m.vertexShader = m.vertexShader.replace('vec3 v = ' + FLAT + '; q += ', 'vec3 v = cameraPosition - q; q += ').replace('v = ' + FLAT + '; q += ', 'v = cameraPosition - q; q += ').replace('vec3 v = ' + FLAT + '; vV', 'vec3 v = normalize(cameraPosition - w.xyz); vV'); m.needsUpdate = true;
  };
  const sweep = FILM.sweep = () => V.scene.traverse(o => { for (const m of [].concat(o.material || [])) fix(m); });
  const furnish = V.furnish.bind(V); V.furnish = s => { furnish(s); sweep(); if (FILM.shot && FILM.shot.placed) FILM.shot.placed(s, V, FILM.at); };

  FILM.size = (w, h) => { const st = document.getElementById('stage').style, d = devicePixelRatio || 1; st.width = w / d + 'px'; st.height = h / d + 'px'; V.PW = w; V.PH = h; V.resize(); V.PW = w; V.PH = h; };
  FILM.quality = q => V.setQuality(q);

  // A club for the film: made with the game's own rules, so everything in it can be built by a player
  FILM.build = name => {
    const c = FILM.clubs[name], bad = []; reseed(c.seed || 20101); let q = c.seed || 4242; const rng = () => (q = (q * 16807) % 2147483647) / 2147483647, day = new Date(2026, 5, 3, 22, 0).getTime(); let clock = day;
    const s = new Sim({ v: 4, name: c.name, city: c.city || 0, room: c.room, cash: 5e6, level: 30, goal: 99, track: c.track || 0, stats: { styled: 1 }, avatar: c.avatar, items: [], staff: c.staff || [], lv: c.lv || {} }, { rng, now: () => clock });
    s.tock = dt => { clock += dt * 1000; }; s.owned = Object.keys(STYLE).flatMap(k => Object.keys(STYLE[k].opts).map(i => k + '.' + i)); if (c.style) s.wear(c.style); if (c.air) Object.assign(s.airs, c.air); for (const id of c.won || []) s.store[id] = 1;
    for (const [id, x, y, r = 0, o = {}] of c.items) { if (!s.place(id, x, y, r, o)) bad.push(`${id} ${x},${y},${r}: ${s.whyNot(id, x, y, r) || 'no'}`); }
    if (bad.length) console.log('NOT PLACED in ' + name + ': ' + bad.join(' | ')); s.events = []; s.fame = c.fame || 0; if (c.after) c.after(s); return s;
  };
  // Let the club run for a while so it fills up
  FILM.run = (s, sec, each) => { const n = Math.round(sec / .05); for (let i = 0; i < n; i++) { s.step(.05); s.tock(.05); if (s.stock < 25) s.stock = s.maxStock; s.events.length = 0; s.trash.length = 0; if (each) each(s, i * .05); } };
})();
// ---------- filming ----------
(function () {
  const { view: V } = FILM, wait = ms => new Promise(r => setTimeout(r, ms)), real = V.r.render.bind(V.r), none = () => {};
  const post = (name, body) => fetch('/save?f=' + encodeURIComponent(name), { method: 'POST', body });
  // Gets a shot ready: the club is built, has been open for a while, and frame 0 is next.
  FILM.open = async (name, tall) => {
    const S = FILM.shot = FILM.shots[name]; FILM.tall = tall; FILM.icons = !!S.icons; for (const t of D.TRACKS) t.bpm = FILM.bpm; const s = FILM.sim = FILM.build(S.club); FILM.at = -1; FILM.bare = false; FILM.cut(); FILM.slow = S.slow || 1;
    await Promise.all(['100px "Tilt Neon"', '700 100px "Saira Condensed"', '100px Yellowtail', '100px Monoton', '100px Limelight', '100px "Permanent Marker"'].map(f => document.fonts.load(f))); if (S.setup) S.setup(s, V); FILM.run(s, S.warm ?? 60, S.each); if (S.ready) S.ready(s, V);
     V.key = V.ikey = ''; for (const [, p] of V.people) V.folk.remove(p.g); V.people.clear(); V.bursts = []; V.cam.layers.set(0); if (FILM.icons) V.cam.layers.enable(1);
    for (let i = 0; i < 2; i++) { V.r.render = none; V.draw(s, 1 / 30); await document.fonts.ready; await wait(300); V.fonts++; } V.r.render = real; V.t = 28 + ((S.at || 0) - 1) / FILM.fps; if (S.dress) S.dress(s, V);
  };
  // The club's sign over the wall can stay out of a picture that would only show a corner of it
  { const sign = Style.sign.bind(Style); Style.sign = (...a) => { const g = sign(...a); g.visible = !FILM.bare; return g; }; }
  // One step of film time
  FILM.next = show => {
    const S = FILM.shot, s = FILM.sim, f = ++FILM.at, dt = 1 / FILM.fps * (typeof FILM.slow === 'function' ? FILM.slow(f) : FILM.slow);
    s.step(dt); s.tock(dt); s.events.length = 0; if (S.step) S.step(s, V, f); const look = f => Object.assign(FILM.cam, { roll: 0, focus: 0, blur: 0, shutter: .5, ex: 1, glow: 1 }, S.cam(f / Math.max(1, S.len - 1), FILM.tall, f, s)); if (f === 0) { look(-1); V.frame(); FILM.mark(); } look(f); V.frame();
    for (const [, p] of V.people) for (const o of p.g.children) if (o.geometry && o.geometry.type === 'RingGeometry') o.visible = false; V.r.render = show ? real : none; V.draw(s, dt); V.r.render = real;
  };
  FILM.shoot = async ({ shot, tall, from = 0, to, only, dir }) => {
    await FILM.open(shot, tall); const S = FILM.shot, end = only ? Math.max(...only) : to ?? S.len - 1, times = [];
    for (let f = 0; f <= end; f++) {
      const show = only ? only.includes(f) : f >= from, a = performance.now(); FILM.next(show); if (!show) continue;
      const blob = await new Promise(r => V.canvas.toBlob(r, 'image/png')), b = performance.now(); await post(`${dir || shot}/${String(f).padStart(4, '0')}.png`, blob); times.push(b - a); if (times.length % 10 === 0) console.log(`${shot} ${f}/${end} ${Math.round(times.slice(-10).reduce((x, y) => x + y) / 10)} ms`);
    }
    if (window.TIMES) console.log(times.map(t => Math.round(t)).join(' ')); return Math.round(times.reduce((x, y) => x + y, 0) / times.length);
  };
})();
