// Helpers for the shots: timing, camera paths, crowds, confetti, sparks and flying cash.
(function () {
  const T = THREE, F = FILM, V = F.view, lin = Surfaces.lin, R = F.R = i => { const v = Math.sin(i * 91.7 + 2.1) * 43758.55; return v - Math.floor(v); };
  const clamp = F.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = F.ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }; F.out = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p); F.into = (t, p = 3) => Math.pow(clamp(t), p);
  const mix = F.mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  F.path = (P, t) => { const m = P.length - 1, k = clamp(t) * m, i = Math.min(m - 1, Math.floor(k)), f = k - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(m, i + 2)]; return b.map((v, j) => .5 * (2 * v + (c[j] - a[j]) * f + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * f * f + (3 * v - a[j] - 3 * c[j] + d[j]) * f * f * f)); };
  // A hand holding the camera, and a knock on every hit
  F.hand = (f, k = 1) => [Math.sin(f * .071) * .016 + Math.sin(f * .173 + 2) * .007, Math.sin(f * .093 + 1) * .012 + Math.sin(f * .211) * .006, Math.sin(f * .063 + 4) * .014].map(v => v * k);
  F.knock = (f, hits, k = 1) => { let x = 0, y = 0; hits.forEach((h, i) => { const d = f - h; if (d >= 0 && d < 16) { const e = Math.exp(-d / 3.4) * k; x += Math.sin(d * 2.3 + i) * e * .5; y += Math.cos(d * 2.9 + i * 2) * e; } }); return [x, y]; };
  F.add = (a, b) => a.map((v, i) => v + (b[i] || 0));

  // ---------- people ----------
  F.happy = s => { for (const g of s.guests) { g.thirst = g.bladder = 0; g.patience = g.hype = 100; g.life = 1e3; g.trouble = false; if (g.star) g.t = 0; } };
  F.fill = (s, n) => { let k = 0; while (s.guests.filter(g => g.state !== 'queue').length < n && k++ < 200) { s.spawn(); const g = s.guests[s.guests.length - 1]; g.trouble = false; s.enter(g); } F.happy(s); };
  F.free = g => { g.path = null; g.sit = null; g.goal = null; g.moving = false; g.ticket = null; };
  // Puts guests on these spots, dancing and looking at a point
  F.pack = (s, spots, look, skip = () => false) => {
    const free = s.guests.filter(g => g.state !== 'queue' && !g.star && !g.sit && !skip(g)); let n = 0; for (const [x, y] of spots) { const g = free[n++]; if (!g) break; s.release(g); F.free(g); g.state = 'dance'; g.x = x; g.y = y; g.face = Math.atan2(look[0] - x, look[1] - y) + (R(n) - .5) * .5; g.packed = 1; } s.tickets = s.tickets.filter(t => t.guest.state === 'waitDrink'); return n;
  };
  F.spots = (x0, y0, x1, y1, step, wild = .3, keep = () => true) => { const out = []; let i = 0; for (let y = y0, r = 0; y <= y1; y += step * .88, r++) for (let x = x0 + (r % 2) * step / 2; x <= x1; x += step) { i++; const p = [x + (R(i) - .5) * step * wild, y + (R(i + 77) - .5) * step * wild]; if (keep(p)) out.push(p); } return out; };
  F.shuffle = (l, k = 1) => l.map((v, i) => [R(i + k * 13), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  F.body = id => { const p = V.people.get(id); return p && p.g; };

  // ---------- things that fly ----------
  const strip = new T.PlaneGeometry(1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
  // list of pieces: from, speed, start frame. Air slows them, then they flutter down.
  F.swarm = (n, make, mat, w, h) => { const m = new T.InstancedMesh(strip.clone().scale(w, h, 1), mat, n), L = Array.from({ length: n }, (_, i) => make(i)); m.frustumCulled = false; m.castShadow = false; m.userData.own = true; if (L[0].c) L.forEach((l, i) => m.setColorAt(i, l.c)); V.bits.add(m);
    m.step = f => { L.forEach((l, i) => { const t = (f - l.at) / 30; if (t < 0) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); return; } const k = l.drag || 2.2, e = (1 - Math.exp(-k * t)) / k, y = l.p[1] + l.v[1] * e - (l.fall || .9) * (t - e); P.set(l.p[0] + l.v[0] * e + Math.sin(t * l.w + i) * .12 * Math.min(1, t), Math.max(.16, y), l.p[2] + l.v[2] * e + Math.cos(t * l.w * .8 + i) * .12 * Math.min(1, t)); const on = y > .16 ? t : 0; E.set(i + on * l.s, i * 2 + on * l.s * .7, on * l.w); if (!on) E.set(-Math.PI / 2, 0, i); Q.setFromEuler(E); S.setScalar(1); M.compose(P, Q, S); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }; return m; };
  const paper = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .35, metalness: .55, envMapIntensity: 1.6 });
  F.confetti = (n, from, at, cols, o = {}) => { const C = cols.map(c => lin(c, o.k || 1.5)); return F.swarm(n, i => { const [x, y, z, dx, dz] = from[i % from.length], a = R(i) * 6.283, s = (o.spread || 1.7) * Math.sqrt(R(i + 5)); return { p: [x, y, z], v: [(dx + Math.sin(a) * s) * 3.2, (o.up || 11) * (.55 + R(i + 9) * .75), (dz + Math.cos(a) * s) * 3.2], at: at + (i % from.length) * 0 + R(i + 3) * (o.over || 6), s: 5 + R(i + 1) * 9, w: 2 + R(i + 2) * 5, c: C[i % C.length], fall: .75 + R(i + 4) * .5 }; }, paper, .062, .036); };
  // Banknotes, made up for the game
  const note = () => Surfaces.canvas(256, 112, x => { x.fillStyle = '#7fae84'; x.fillRect(0, 0, 256, 112); x.strokeStyle = '#2f5a3c'; x.lineWidth = 6; x.strokeRect(9, 9, 238, 94); x.lineWidth = 2; for (let i = 0; i < 16; i++) { x.beginPath(); x.ellipse(128, 56, 30 + i * 5, 14 + i * 2.2, 0, 0, 7); x.globalAlpha = .35; x.stroke(); } x.globalAlpha = 1; x.fillStyle = '#e8f0d8'; x.beginPath(); x.arc(128, 56, 31, 0, 7); x.fill(); x.fillStyle = '#23492f'; x.font = '700 46px "Saira Condensed"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VR', 128, 59); x.font = '700 26px "Saira Condensed"'; x.fillText('100', 36, 30); x.fillText('100', 220, 86); });
  let bill; F.cash = (n, make) => { bill = bill || new T.MeshStandardMaterial({ map: note(), side: T.DoubleSide, roughness: .7, envMapIntensity: .8, emissive: new T.Color('#0d1a0e') }); return F.swarm(n, make, bill, .3, .13); };
  // Blasts of cold smoke from the floor: strips of light that rise and fade
  F.jets = (at, list, h = 4.6, col = '#cfd8ff') => { const J = list.map(([x, z, d = 0]) => { const b = new T.Mesh(V.beams[0].b.geometry, V.beams[0].b.material.clone()), u = b.material.uniforms; u.a.value = new T.Vector3(x, .1, z); u.e.value = new T.Vector3(x, .2, z); u.w.value = new T.Vector2(.05, .7); u.c.value = lin(col); b.frustumCulled = false; b.renderOrder = 4; V.fx.add(b); return { b, u, x, z, d }; }); return f => { for (const { b, u, x, z, d } of J) { const t = (f - at - d) / 30; b.visible = t >= 0 && t < 1.5; if (!b.visible) continue; const y = h * F.out(t * 2.6, 2); u.e.value.set(x, .1 + y, z); u.w.value.set(.05 + t * .25, .35 + y * .15 + t * .5); u.k.value = 2.3 * Math.pow(Math.max(0, 1 - t / 1.5), 1.6); u.t.value = t * 6 + x; } }; };
  V.jets = () => {}; // the game's own jets would go off in every shot; here each shot has its own
  // Fountains of sparks
  F.sparks = (list, from, to, h = 1) => { const N = 130, L = list.map(([x, y, z], q) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 6), 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 4; V.fx.add(m); return { m, x, y, z, q }; });
    return f => { for (const { m, x, y, z, q } of L) { const p = m.geometry.attributes.position, c = m.geometry.attributes.color; for (let i = 0; i < N; i++) { const life = .35 + R(i + q * 31) * .4, off = R(i * 3 + q) * life, now = f / 30, born = Math.floor((now - off) / life) * life + off, t = now - born, on = born * 30 >= from && born * 30 < to, a = R(i * 7 + Math.floor((now - off) / life) * 3.3 + q) * 6.283, s = .16 + R(i * 5) * .42, v = (4.2 + R(i * 11) * 3) * h, at = t => [x + Math.sin(a) * s * t, y + v * t - 4.9 * t * t, z + Math.cos(a) * s * t]; if (!on) { p.setXYZ(i * 2, 0, -9, 0); p.setXYZ(i * 2 + 1, 0, -9, 0); continue; } p.setXYZ(i * 2, ...at(t)); p.setXYZ(i * 2 + 1, ...at(Math.max(0, t - .028))); const k = Math.pow(1 - t / life, 1.2) * 4.5; c.setXYZ(i * 2, k, k * .62, k * .24); c.setXYZ(i * 2 + 1, k * .5, k * .26, k * .08); } p.needsUpdate = c.needsUpdate = true; } }; };
  // A light that belongs to the camera crew
  F.lamp = (col, k, at, far = 9) => { const l = new T.PointLight(col, k, far, 1.8); l.position.set(...at); V.scene.add(l); (F.extra = F.extra || []).push(l); return l; };
  F.clear = () => { for (const l of F.extra || []) V.scene.remove(l); F.extra = []; window.HOP = 0; };
})();
