// People: one skinned mesh each, 1.45 units tall, facing +z, 11 bones. fine = portrait quality, used in the menus.
(function (root) {
  const T = THREE, { SKINS } = D, { Builder, material } = Models, lin = c => new T.Color(c).convertSRGBToLinear();
  const G = (d, w) => Math.exp(-d * d / (w * w)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, rnd = i => { const v = Math.sin(i * 91.7 + 2.1) * 43758.55; return v - Math.floor(v); };
  const SKIN = material({ skinning: true }, .5), HIP = 0, CHEST = 1, HEAD = 2, AL = 3, FL = 4, AR = 5, FR = 6, TL = 7, SL = 8, TR = 9, SR = 10;

  // ---------- head ----------
  // Outline by height: half width, front, back
  const PROF = [[1.221, .012, .050, .020], [1.228, .031, .064, .006], [1.242, .044, .0705, -.012], [1.260, .0535, .0730, -.034], [1.280, .0605, .0742, -.056], [1.300, .0665, .0752, -.073], [1.325, .0715, .0765, -.086], [1.345, .0730, .0768, -.0925], [1.365, .0735, .0800, -.096], [1.390, .0725, .0800, -.096], [1.412, .0670, .0725, -.090], [1.430, .0560, .0570, -.077], [1.444, .0370, .0340, -.054], [1.452, .0005, -.0095, -.0105]];
  const prof = y => {
    y = clamp(y, 1.221, 1.452); let i = 0; while (i < PROF.length - 2 && PROF[i + 1][0] < y) i++;
    const a = PROF[Math.max(0, i - 1)], b = PROF[i], c = PROF[i + 1], d = PROF[Math.min(PROF.length - 1, i + 2)], L = c[0] - b[0], t = (y - b[0]) / L, t2 = t * t, t3 = t2 * t;
    return [1, 2, 3].map(k => b[k] * (2 * t3 - 3 * t2 + 1) + (c[k] - a[k]) / (c[0] - a[0]) * L * (t3 - 2 * t2 + t) + c[k] * (3 * t2 - 2 * t3) + (d[k] - b[k]) / (d[0] - b[0]) * L * (t3 - t2));
  };
  const pw = v => Math.sign(v) * Math.pow(Math.abs(v), .9);
  // Point on the skull at angle a (0 = face) and height y, lifted by off
  const skull = (a, y, off = 0) => { const [rx, f, b] = prof(y), x = pw(Math.sin(a)) * rx, z = (f + b) / 2 + pw(Math.cos(a)) * (f - b) / 2; if (!off) return [x, y, z]; const n = new T.Vector3(x / .075, (y - 1.345) / .11, (z + .01) / .09).normalize(); return [x + n.x * off, y + n.y * off, z + n.z * off]; };
  const beard = (x, y, z) => { const a = Math.abs(x), top = 1.2965 - .0125 * step(.02, .044, a) + .05 * step(.05, .069, a); return step(top + .0035, top - .0035, y) * step(-.04, -.015, z); };
  const relief = (x, y, fem) => {
    const a = Math.abs(x), t = (1.362 - y) / .058, n = fem ? .85 : 1; let d = -.011 * G(a - .0305, .0145) * G(y - 1.3425, .0095) + (fem ? .0015 : .0042) * G(a - .027, .021) * G(y - 1.3625, .0065);
    if (t > 0) d += n * (t < 1 ? .003 + .0185 * Math.pow(t, 1.25) : .0215 * Math.max(0, 1 - (t - 1) * 5.5)) * G(x, .0062 + .0056 * Math.min(1, t));
    d += .0042 * n * G(a - .0112, .0055) * G(y - 1.3055, .0055) + .003 * G(x, .018) * G(y - 1.279, .009);
    return d + .004 * G(x, .015) * G(y - 1.243, .0095) + .003 * G(a - .045, .014) * G(y - 1.321, .013);
  };
  const FINE = [1.221, 1.225, 1.231, 1.238, 1.245, 1.252, 1.259, 1.2655, 1.2695, 1.2735, 1.2765, 1.279, 1.2815, 1.2845, 1.288, 1.292, 1.297, 1.3015, 1.306, 1.311, 1.3165, 1.322, 1.328, 1.3335, 1.3385, 1.343, 1.3475, 1.352, 1.357, 1.3625, 1.369, 1.377, 1.387, 1.398, 1.41, 1.422, 1.433, 1.442, 1.4485, 1.452], ROUGH = [1.221, 1.231, 1.245, 1.26, 1.2735, 1.279, 1.2845, 1.296, 1.306, 1.318, 1.33, 1.343, 1.355, 1.3635, 1.38, 1.402, 1.425, 1.443, 1.452];
  const grid = (P, rows, seg, flip) => { const I = []; for (let r = 0; r < rows; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; flip ? I.push(b, a, a + seg, b, a + seg, b + seg) : I.push(a, b, a + seg, b, b + seg, a + seg); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const heads = {};
  function headGeo(fem, hairy, fine) {
    const key = [fem, hairy, fine].join(); if (!heads[key]) {
      const rows = fine ? FINE : ROUGH, seg = fine ? 36 : 16, P = [];
      for (const y of rows) for (let i = 0; i < seg; i++) { const u = i / seg * 2 - 1, a = Math.PI * Math.sign(u) * Math.pow(Math.abs(u), 1.6), jaw = 1 + (fem ? -.15 : -.01) * step(1.322, 1.245, y); let [x, , z] = skull(a, y); x *= jaw; z += relief(x, y, fem) * step(0, .35, Math.cos(a)); if (hairy) { const k = beard(x, y, z) * .0055; x += Math.sin(a) * k; z += Math.cos(a) * k; } P.push(x, y, z); }
      heads[key] = grid(P, rows.length - 1, seg).toNonIndexed();
    }
    return heads[key].clone();
  }
  // Depth of the face at x, y
  const faceZ = (x, y, fem) => { const [rx, f, b] = prof(y), s = Math.min(.98, Math.pow(Math.abs(x) / rx, 1 / .9)); return (f + b) / 2 + Math.pow(Math.sqrt(1 - s * s), .9) * (f - b) / 2 + relief(x, y, fem); };
  // Skin with blush, eye shadow and beard shade worked into it
  function complexion(skin, hair, fem, hairy) {
    const s = lin(skin), rose = s.clone().multiply(new T.Color(1.06, .62, .6)), lid = fem ? s.clone().lerp(lin('#35101f'), .6) : s.clone().multiplyScalar(.62), fuzz = hairy ? lin(hair).lerp(s, .06) : s.clone().multiply(new T.Color(.74, .74, .78)), o = new T.Color();
    return (x, y, z) => { const a = Math.abs(x), f = step(.03, .06, z); o.copy(s).lerp(rose, (fem ? .5 : .28) * f * G(a - .044, .017) * G(y - 1.312, .015)).lerp(lid, (fem ? .85 : .5) * f * G(a - .0305, .0165) * G(y - 1.3465, .0085)); return fem ? o : o.lerp(fuzz, (hairy ? 1 : .55) * beard(x, y, z)); };
  }

  // ---------- hair ----------
  // A lock along a path. r = radii along the way. Flattened against the head.
  function tube(pts, r, o = {}) {
    const seg = o.seg || 5, n = o.n || 8, flat = o.flat || .6, P = [], m = pts.length - 1, p = new T.Vector3(), q = new T.Vector3(), t = new T.Vector3(), out = new T.Vector3(), side = new T.Vector3();
    const at = (u, v) => { const k = clamp(u * m, 0, m - 1e-6), i = Math.floor(k), f = k - i, A = pts[Math.max(0, i - 1)], B = pts[i], C = pts[Math.min(m, i + 1)], E = pts[Math.min(m, i + 2)]; for (let d = 0; d < 3; d++) v.setComponent(d, .5 * (2 * B[d] + (C[d] - A[d]) * f + (2 * A[d] - 5 * B[d] + 4 * C[d] - E[d]) * f * f + (3 * B[d] - A[d] - 3 * C[d] + E[d]) * f * f * f)); return v; };
    for (let i = 0; i <= n; i++) {
      const u = i / n, k = u * (r.length - 1), j = Math.min(r.length - 2, Math.floor(k)), R = r[j] + (r[j + 1] - r[j]) * (k - j); at(Math.min(1, u + .02), q); at(Math.max(0, u - .02), t); t.subVectors(q, t).normalize(); at(u, p);
      o.out ? out.set(...o.out) : out.set(p.x, (p.y - 1.34) * .6, p.z + .012); out.addScaledVector(t, -out.dot(t)).normalize(); side.crossVectors(t, out);
      for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2, c = Math.cos(a) * R, e = Math.sin(a) * R * flat; P.push(p.x + side.x * c + out.x * e, p.y + side.y * c + out.y * e, p.z + side.z * c + out.z * e); }
    }
    return grid(P, n, seg, 1);
  }
  const LINE = [[0, 1.407], [.5, 1.404], [.9, 1.386], [1.15, 1.345], [1.35, 1.322], [1.55, 1.348], [1.85, 1.335], [2.3, 1.288], [3.15, 1.266]];
  const hairline = a => { a = Math.abs(a); let i = 0; while (i < LINE.length - 2 && LINE[i + 1][0] < a) i++; const p = LINE[i], q = LINE[i + 1]; return p[1] + (q[1] - p[1]) * step(p[0], q[0], a); };
  const mul = (c, k) => { const q = new T.Color(c).multiplyScalar(k); return '#' + q.setRGB(Math.min(1, q.r), Math.min(1, q.g), Math.min(1, q.b)).getHexString(); };
  const FLOW = { bone: [CHEST, HEAD, 1.06, 1.2] }, R = Math.PI;
  function hairdo(b, look, fine) {
    const base = new T.Color(look.hair), dark = base.getHSL({ h: 0, s: 0, l: 0 }).l < .12, shade = i => mul(look.hair, .82 + rnd(i * 3.7) * .42), some = fine ? 1 : .62; let seed = 1;
    // Scalp: follows the skull from crown to hairline and thins out there
    const cap = (off, c = look.hair, f = 'hair', part = 0) => { const seg = fine ? 32 : 16, rows = fine ? 9 : 5, P = []; for (let r = 0; r <= rows; r++) for (let i = 0; i < seg; i++) { const a = i / seg * R * 2 - R, t = r / rows, front = part * G(a, .75), y = 1.4515 + (hairline(a) + .016 * front - 1.4515) * Math.pow(t, 1.15); P.push(...skull(a, y, (typeof off === 'function' ? off(a, t) : off) * (1 - .72 * front * t) * Math.sqrt(1 - Math.pow(t, 5)) + .0012)); } b.add(grid(P, rows, seg, 1), c, f, HEAD); };
    const lock = (pts, r, o = {}) => b.add(tube(pts, r, { n: fine ? 11 : 6, seg: fine ? 7 : 4, ...o }), o.c || shade(seed++), 'hair', o.bone === undefined ? HEAD : o.bone);
    const each = (n, f) => { n = Math.max(3, Math.round(n * some)); for (let i = 0; i < n; i++) f(n > 1 ? i / (n - 1) : 0, i); };
    // Hair that hangs: from the parting over the skull, past the shoulders. t = 0 at the face, 1 at the back.
    const fall = (n, end, wave, r, front = 1) => { for (const s of [-1, 1]) each(n, (t, i) => {
      const a = s * (1.0 + t * 2.1), x = Math.sin(a) * .088, z = Math.cos(a) * .093 - .014, fw = t < .3 && front, w = k => Math.sin(k * 2.6 + i * 1.7 + s) * wave, y1 = end + rnd(seed + i) * .06, low = y1 < 1.19, X = low ? x * (fw ? 1 : .92) : x * .97, Z = low ? (fw ? .083 : Math.min(z, -.088)) : z, up = (i % 2) * .003;
      const p = [[-.013 + s * .002, 1.4655, .034 - t * .062], skull(a * .66, 1.443, .0165 + up), skull(a * .86, 1.412, .0195 + up), skull(a * .97, 1.36, .0165 + up), [x * 1.03 + w(1) * .5, 1.315, z], [x * 1.04 + w(2), 1.245, z + (Z - z) * .3 + w(1.4) * .5]]; if (low) p.push([X + w(3), (1.245 + y1) / 2 + .01, Z + w(2.5) * .4], [X * .97 + w(4), y1, Z + w(3.6) * .4]); else p.push([X * .92, y1, Z * .93]);
      lock(p, [r * .45, r * .9, r, r, r, r * .95, r * .75, .0012], { ...(low ? FLOW : {}), n: fine ? 17 : 7 }); }); };
    const bangs = (y, n = 9) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 1.75 / n; lock([[-.013, 1.463, .03], skull(a * .8, 1.436, .0185), skull(a, 1.402, .018), skull(a, y + rnd(i) * .004, .0125)], [.008, .0125, .013, .008], { flat: .4 }); } };
    ({
      short() { cap((a, t) => .01 + .008 * (1 - t)); each(11, (t, i) => { const a = (t - .5) * 1.75; lock([skull(a * .45, 1.4505, .008), skull(a * .75, 1.434, .019), skull(a * .95 + .05, 1.413 + rnd(i) * .006, .017), skull(a + .12, 1.397 + rnd(i + 5) * .008, .005)], [.007, .013, .0115, .002]); }); each(8, (t, i) => { const a = R + (t - .5) * 3.4; lock([skull(a, 1.4495, .009), skull(a * 1.01, 1.436, .018), skull(a * 1.03, 1.412, .013), skull(a * 1.04, 1.39, .004)], [.008, .013, .011, .003]); }); },
      quiff() { cap((a, t) => .0075 + .007 * (1 - t) * (Math.cos(a) * .5 + .5)); each(9, (t, i) => { const q = t * 2 - 1, x = q * .05, h = 1 - q * q * .55; lock([skull(q * .82, 1.402, .004), [x * 1.08, 1.43 + h * .012, .083 - q * q * .02], [x, 1.45 + h * .032, .062 - q * q * .02], [x * .86, 1.45 + h * .03, .008], [x * .8, 1.446 + h * .008, -.045]], [.006, .014, .0165, .014, .003], { flat: .8 }); }); },
      slick() { cap(.0095); each(13, (t, i) => { const a = (t - .5) * 2.3; lock([skull(a, hairline(a) - .001, .002), skull(a * 1.02, 1.428, .012), [Math.sin(a) * .045, 1.4635, -.012], [Math.sin(a) * .05, 1.43, -.088], [Math.sin(a) * .045, 1.35, -.1]], [.004, .0085, .009, .009, .003], { flat: .5 }); }); },
      long() { cap(.0095, look.hair, 'hair', 1); fall(13, .99, .008, .0128); },
      fringe() { cap(.0095); fall(13, .96, .002, .0128); bangs(1.368, 11); },
      bob() { cap(.0095); fall(12, 1.228, .001, .0142); bangs(1.372, 11); },
      curls() { cap(.014); each(46, (t, i) => { const h = 1 - 2 * (i + .5) / Math.round(46 * some), a = i * 2.39996, q = Math.sqrt(1 - h * h), y = 1.352 + h * .094, f = Math.cos(a) * q; if (f > .5 && h < .6 || h < -.86) return; const c = [Math.sin(a) * q * .09, y + .008 * h, f * .1 - .014], r = .013 + rnd(i) * .004, s = i % 2 ? 1 : -1, N = 5; lock(Array.from({ length: N + 1 }, (_, k) => { const g = k / N * 7.2 * s; return [c[0] + Math.sin(a) * Math.cos(g) * r * .3 + Math.cos(a) * Math.sin(g) * r, c[1] + Math.cos(g) * r + (.5 - k / N) * .016, c[2] + Math.cos(a) * Math.cos(g) * r * .3 - Math.sin(a) * Math.sin(g) * r]; }), [.006, .0105, .0105, .004], { n: fine ? 14 : 8, flat: .9 }); }); },
      shag() { cap(.012, look.hair, 'hair', 1); for (const s of [-1, 1]) each(14, (t, i) => { const a = s * (.78 + t * 2.3), e = 1.215 + (t < .3 ? .05 : 0) + rnd(i * 2 + s) * .035; lock([[s * .004, 1.464, .034 - t * .05], skull(a * .6, 1.442, .021), skull(a * .92, 1.4, .025), skull(a * 1.06, 1.335, .025), [Math.sin(a * 1.04) * (.1 + rnd(i) * .012), e, Math.cos(a * 1.04) * .102 - .012]], [.007, .0135, .0145, .0125, .0012]); }); },
      bun() { cap(.0085); each(15, (t, i) => { const a = (t - .5) * 5.3; lock([skull(a, hairline(a) + .001, .002), skull(a * 1.0, 1.415, .0105), [Math.sin(a) * .03, 1.462, -.03], [Math.sin(a) * .014, 1.468, -.062]], [.004, .0095, .0095, .006], { flat: .45 }); }); b.ball(.036, .034, .036, 0, 1.483, -.068, look.hair, 'hair', { bone: HEAD, seg: fine ? 16 : 10 }); for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(.0265, .0135, fine ? 8 : 5, fine ? 18 : 10).rotateX(i * 1.1 + .4).rotateY(i * 2.1).translate(0, 1.484, -.068), shade(i), 'hair', HEAD); for (const s of [-1, 1]) lock([skull(s * 1.0, 1.392, .004), [s * .0775, 1.345, .038], [s * .076, 1.296, .042], [s * .07, 1.262, .046]], [.002, .003, .0025, .0008]); },
      pony() { cap(.0085); each(15, (t, i) => { const a = (t - .5) * 5.3; lock([skull(a, hairline(a) + .001, .002), skull(a, 1.415, .0105), [Math.sin(a) * .032, 1.452, -.05], [Math.sin(a) * .012, 1.447, -.092]], [.004, .0095, .0095, .006], { flat: .45 }); }); each(9, (t, i) => { const a = i * 2.4, x = Math.sin(a) * .017, z = Math.cos(a) * .013; lock([[x * .4, 1.448, -.088], [x * .8, 1.474, -.122 + z * .4], [x * 1.3, 1.42, -.156 + z], [x * 1.5, 1.28, -.15 + z], [x * 1.2 + Math.sin(i) * .008, 1.11 + rnd(i) * .03, -.125 + z * .5]], [.007, .0125, .014, .0125, .0015], { bone: [CHEST, HEAD, 1.02, 1.3], out: [Math.sin(a), 0, Math.cos(a)] }); }); b.ring(.0165, .006, 0, 1.462, -.108, '#0b0a0d', 'satin', { bone: HEAD, rx: 1.0, seg: 14 }); },
      afro() { b.ball(.112, .106, .112, 0, 1.408, -.03, look.hair, 'hair', { bone: HEAD, seg: fine ? 20 : 12, rows: fine ? 14 : 8 }); const n = fine ? 130 : 74; for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - h * h), f = Math.cos(a) * q; if (f > .5 && h < -.02) continue; const r = (fine ? .02 : .025) + rnd(i) * .009; b.ball(r, r, r, Math.sin(a) * q * .118, 1.408 + h * .112, -.03 + f * .118, shade(i), 'hair', { bone: HEAD, seg: fine ? 7 : 5, rows: fine ? 6 : 4 }); } },
      braids() { cap(.006, look.hair, 'hair', 1); for (const s of [-1, 1]) each(13, (t, i) => { const a = s * (.72 + t * 2.4), x = Math.sin(a) * .09, z = Math.cos(a) * .094 - .013, fw = t < .28, y1 = 1.0 + rnd(i + s) * .07, Z = fw ? .083 : Math.min(z, -.088), e = [x * .95, y1, Z]; lock([[s * .004, 1.458, .03 - t * .06], skull(a * .65, 1.43, .011), skull(a * .93, 1.385, .013), [x, 1.31, z], [x * 1.02, 1.215, z + (Z - z) * .55], [x * .98, 1.1, Z], e], [.0055, .007, .007, .007, .007, .0065, .005], { ...FLOW, flat: 1, n: fine ? 14 : 8 }); if (i % 2) b.cyl(.0085, .0085, .014, e[0], y1 + .012, e[2], '#d9ab45', 'brass', { ...FLOW, seg: 8 }); }); },
      mohawk() { cap(.0025, '#' + base.clone().lerp(new T.Color(SKINS[look.skin] || SKINS[2]), .5).getHexString(), 'matte'); each(11, (t, i) => { const a = 1.12 - t * 3.3, y = 1.37 + Math.cos(a - .1) * .085, z = -.014 + Math.sin(a) * .1, uy = Math.cos(a), uz = Math.sin(a), h = .05 + .02 * Math.sin(t * R); lock([[0, y - .012, z], [0, y + uy * h * .5, z + uz * h * .5], [0, y + uy * h + .012, z + uz * h - .008]], [.017, .0155, .002], { flat: 1.15, out: [1, 0, 0] }); }); },
      bald() {},
    }[look.hs] || (() => cap(.011)))();
    return dark;
  }

  // ---------- body ----------
  const FEM = { dress: 1, sequin: 1, crop: 1 };
  function person(look, fine) {
    const b = new Builder(), fem = !!FEM[look.fit], dress = look.fit === 'dress' || look.fit === 'sequin', jacket = look.fit === 'jacket', leather = look.fit === 'leather', vest = look.fit === 'vest', crop = look.fit === 'crop', big = look.big, short0 = look.fit === 'shirt' && !big, w = big ? 1.2 : fem ? .82 : 1, skin = SKINS[look.skin] || SKINS[2], top = look.top;
    const cloth = look.cloth ? look.cloth : look.fit === 'sequin' || look.metal ? 'sequin' : leather ? 'leather' : jacket ? 'wool' : fem ? 'silk' : 'cloth', body = [HIP, CHEST, .84, 1], H = { bone: HEAD }, sg = n => fine ? n : Math.max(6, Math.round(n * .7)); const hairy = look.acc === 'beard' || big && look.hs === 'bald';
    // head and face
    b.add(headGeo(fem, hairy, !!fine), complexion(skin, hairy && look.hs === 'bald' ? '#1a100c' : look.hair, fem, hairy), 'skin', HEAD).cyl(fem ? .03 : .036, fem ? .038 : .046, .12, 0, 1.145, -.006, skin, 'skin', { bone: [CHEST, HEAD, 1.18, 1.24], seg: sg(14) });
    const iris = ['#4a2a12', '#3a2010', '#2c5a78', '#3d6a4a', '#5a3a18'][(look.skin * 3 + look.hair.charCodeAt(3)) % 5], hairs = mul(look.hair, dimmer(look.hair));
    for (const s of [-1, 1]) {
      b.ball(.0127, .0072, .0085, s * .0305, 1.3425, .0668, '#d8d2cb', [0, .22, 0, 0], { ...H, seg: sg(14), rows: sg(9) }).ball(.0064, .0066, .004, s * .0302, 1.3427, .0728, iris, [.1, .15, .04, 0], { ...H, seg: sg(12), rows: 6 });
      if (fine) b.ball(.0031, .0032, .002, s * .0302, 1.3427, .0762, '#030203', [0, .1, 0, 0], { ...H, seg: 8, rows: 5 }).ball(.0013, .0013, .001, s * .0302 + .0022, 1.3451, .0778, '#ffffff', 'glow', { ...H, seg: 6, rows: 4 });
      b.add(tube([[s * .0172, 1.3418, .0725], [s * .0232, 1.3478, .0752], [s * .031, 1.35, .0752], [s * .039, 1.3472, .0715], [s * (fem ? .0462 : .0438), fem ? 1.3448 : 1.3425, .0655]], [.0009, .0016, .0018, .0018, .0006], { seg: 4, n: fine ? 10 : 5, flat: 1, out: [0, 0, 1] }), '#080506', [0, .5, 0, 0], HEAD);
      b.add(tube((fem ? [[.0125, 1.3622], [.024, 1.3658], [.036, 1.3668], [.0475, 1.3615]] : [[.012, 1.361], [.024, 1.364], [.036, 1.3642], [.048, 1.3592]]).map(([x, y]) => [s * x, y, faceZ(x, y, fem) + .001]), fem ? [.0016, .0024, .0019, .0005] : [.0026, .0036, .003, .001], { seg: 5, n: fine ? 9 : 5, flat: .55, out: [0, 0, 1] }), hairs, 'hair', HEAD);
      b.ball(.0085, .0205, .0145, s * .0745, 1.335, -.006, skin, 'skin', { ...H, seg: sg(9), rows: 6, rz: -s * .16 });
    }
    const lipC = fem ? ['#a3142e', '#7c1230', '#b8433e', '#8f1f4a', '#6d1424'][(look.skin + look.top.charCodeAt(2)) % 5] : mul(skin, .74), lipF = fem ? [.05, .28, 0, 0] : [0, .5, 0, 8], mouth = (pts, r) => b.add(tube(pts.map(([x, y]) => [x, y, faceZ(x, y, fem) + .0003]), r, { seg: 6, n: fine ? 16 : 8, flat: .62, out: [0, 0, 1] }), lipC, lipF, HEAD), full = fem ? 1 : .74;
    mouth([[-.0225, 1.2787], [-.011, 1.2818], [-.0045, 1.2828], [0, 1.2817], [.0045, 1.2828], [.011, 1.2818], [.0225, 1.2787]], [.0006, .0024 * full, .0031 * full, .0027 * full, .0031 * full, .0024 * full, .0006]);
    mouth([[-.0205, 1.2782], [-.011, 1.2752], [0, 1.2738], [.011, 1.2752], [.0205, 1.2782]], [.0006, .0031 * full, .0039 * full, .0031 * full, .0006]);
    hairdo(b, look, fine);
    // things worn on the head
    const gold = '#d9ab45', acc = look.acc;
    if (acc === 'shades') { for (const s of [-1, 1]) b.ball(.0225, .0175, .0055, s * .0305, 1.3405, .0845, '#060608', [.5, .06, 0, 0], { ...H, seg: 16, rows: 8, ry: s * .22 }).add(new T.TorusGeometry(.0195, .0017, 5, fine ? 24 : 12).scale(1.12, .88, 1).rotateY(s * .22).translate(s * .0305, 1.3405, .0865), gold, 'brass', HEAD).add(tube([[s * .05, 1.3455, .081], [s * .0735, 1.346, .045], [s * .078, 1.343, -.006]], [.0018, .0018, .0018], { seg: 4, n: 4, flat: 1 }), gold, 'brass', HEAD); b.add(tube([[-.012, 1.346, .0895], [0, 1.348, .0925], [.012, 1.346, .0895]], [.0016, .0016], { seg: 4, n: 4, flat: 1, out: [0, 1, 0] }), gold, 'brass', HEAD); }
    if (acc === 'stache') for (const s of [-1, 1]) b.add(tube([[.0008, 1.2915], [.011, 1.2912], [.0225, 1.2872], [.0295, 1.2805]].map(([x, y]) => [s * x, y, faceZ(x, y) + .0022]), [.0034, .0046, .0036, .0006], { seg: 6, n: 8, flat: .8, out: [0, 0, 1] }), hairs, 'hair', HEAD);
    if (acc === 'hat') { const c = '#17151b'; b.loft([[1.4035, .158, .172, 0, -.012], [1.4085, .160, .174, 0, -.012], [1.411, .150, .164, 0, -.012]], c, 'velvet', { ...H, seg: sg(32) }).loft([[1.41, .094, .108, 0, -.012], [1.462, .087, .1, 0, -.014], [1.492, .078, .088, 0, -.016], [1.5, .05, .062, 0, -.018]], c, 'velvet', { ...H, seg: sg(24) }).loft([[1.41, .0965, .1105, 0, -.012], [1.434, .0935, .1075, 0, -.013]], '#7d1022', 'silk', { ...H, seg: sg(24) }); }
    if (acc === 'helmet') { const c = '#f0a81e', f = [.05, .3, 0, 0]; b.loft([[1.392, .118, .142, 0, .006], [1.397, .121, .146, 0, .008], [1.402, .108, .124, 0, -.004]], c, f, { ...H, seg: sg(30) }).loft([[1.398, .102, .117, 0, -.012], [1.43, .1, .115, 0, -.012], [1.462, .086, .099, 0, -.012], [1.486, .058, .068, 0, -.012], [1.496, .02, .024, 0, -.012]], c, f, { ...H, seg: sg(26) }).add(tube([[0, 1.41, .106], [0, 1.468, .088], [0, 1.5, .03], [0, 1.502, -.03], [0, 1.476, -.09], [0, 1.41, -.128]], [.01, .012, .012, .01], { seg: 6, n: 14, flat: 1.4 }), c, f, HEAD); }
    if (acc === 'crown') b.loft([[1.392, .1045, .1205, 0, -.012], [1.396, .1055, .1215, 0, -.012], [1.409, .1035, .1195, 0, -.012], [1.413, .1015, .117, 0, -.012]], gold, 'brass', { ...H, seg: sg(32) }).ball(.0085, .0205, .007, 0, 1.427, .1085, gold, 'brass', H).ball(.0055, .0055, .0055, 0, 1.4025, .1105, '#1fa5c8', [.2, .1, .4, 0], { ...H, seg: 8, rows: 6 });
    if (acc === 'phones') { b.add(new T.TorusGeometry(.099, .0075, 6, fine ? 26 : 14, R).scale(1, 1.08, 1).translate(0, 1.352, -.012), '#131218', 'satin', HEAD); for (const s of [-1, 1]) b.cyl(.031, .031, .026, s * .0935, 1.322, -.006, '#131218', 'satin', { ...H, rz: R / 2, seg: sg(18) }).cyl(.02, .02, .03, s * .0965, 1.32, -.006, '#ff2f56', 'glow', { ...H, rz: R / 2, seg: sg(14) }); }
    if (acc === 'chain') b.add(tube([[-.052, 1.196, .0], [-.05, 1.165, .05], [-.026, 1.112, .087], [0, 1.092, .096], [.026, 1.112, .087], [.05, 1.165, .05], [.052, 1.196, .0]], [.0042, .0042], { seg: 5, n: fine ? 26 : 12, flat: 1, out: [0, 0, 1] }), gold, 'brass', CHEST);
    if (acc === 'earrings') for (const s of [-1, 1]) b.add(new T.TorusGeometry(.0125, .0016, 5, fine ? 18 : 9).rotateY(R / 2 - s * .3).translate(s * .0805, 1.302, .0), gold, 'brass', HEAD);

    // torso
    if (fem) {
      const waist = crop ? [[.70, .105, .088], [.76, .108, .087], [.84, .092, .073], [.905, .08, .064]] : [[.5, .117, .101], [.58, .121, .104], [.68, .121, .1], [.76, .112, .089], [.84, .093, .073], [.905, .08, .064]], bust = [[.98, .088, .073, 0, .004], [1.03, .099, .085, 0, .012], [1.07, .1035, .083, 0, .01], [1.097, .1025, .073, 0, .005], [1.103, .1, .069, 0, .004]];
      if (crop) b.loft([...waist, [.99, .087, .07, 0, .003]], skin, 'skin', { bone: body, seg: sg(18) }).loft([[.70, .108, .091], [.8, .108, .086], [.865, .0895, .0715], [.872, .086, .068]], look.bot, 'leather', { bone: HIP, seg: sg(18) }).loft([[.968, .09, .075, 0, .004], ...bust.map(r => [r[0], r[1] * 1.02, r[2] * 1.02, 0, r[4]])], top, cloth, { bone: CHEST, seg: sg(22) });
      else b.loft([...waist, ...bust], top, cloth, { bone: body, seg: sg(22) }).loft([[.496, .114, .098], [.504, .119, .1035]], mul(top, .6), cloth, { bone: HIP, seg: sg(22) });
      b.loft([[1.08, .086, .064, 0, .006], [1.105, .101, .062, 0, .002], [1.126, .124, .057, 0, -.001], [1.144, .126, .052, 0, -.004], [1.162, .106, .047, 0, -.006], [1.178, .075, .042, 0, -.007], [1.19, .053, .039, 0, -.007], [1.206, .037, .036, 0, -.006]], skin, 'skin', { bone: CHEST, seg: sg(22) });
      if (look.skin % 2 || crop) for (const s of [-1, 1]) b.add(tube([[s * .06, 1.1, .066], [s * .067, 1.145, .05], [s * .072, 1.1765, -.006], [s * .064, 1.12, -.062]], [.0036, .0036], { seg: 5, n: fine ? 10 : 6, flat: .6 }), top, 'silk', CHEST);
    } else {
      const T0 = [[.7, .099 * w, .079], [.78, .106 * w, .081], [.88, .105 * w, .078], [.97, .118 * w, .083, 0, .002], [1.05, .139 * w, .09, 0, .004], [1.1, .147 * w, .088, 0, .002], [1.135, .146 * w, .076], [1.156, .131 * w, .066, 0, -.003], [1.174, .101 * w, .057, 0, -.005], [1.19, .069 * w, .05, 0, -.006], [1.213, .05, .045, 0, -.004]]; const main = vest ? '#dcd6cb' : top;
      if (jacket || leather || big) T0.splice(0, 1, [.655, .123 * w, .094], [.715, .1165 * w, .089]); else T0[0] = [.745, .103 * w, .081];
      b.loft(T0, main, cloth, { bone: body, seg: sg(22) }).loft([[.595, .03 * w, .03], [.612, .07 * w, .058], [.65, .113 * w, .084], [.705, .1135 * w, .086], [.75, .103 * w, .081]], look.bot || '#121116', jacket ? 'wool' : 'cloth', { bone: HIP, seg: sg(18) });
      if (jacket || leather) { // shirt in the V of the jacket, lapels along its edges
        const shirt = leather ? '#e6e1d8' : big || top === '#e9e4da' ? '#141318' : '#dcd6cb', lapel = mul(top, leather ? 1.25 : .72), z = .006;
        b.loft([[.95, .003, .006, 0, .078 + z], [1.05, .026, .01, 0, .085 + z], [1.13, .044, .012, 0, .073 + z], [1.18, .05, .02, 0, .04 + z], [1.216, .046, .046, 0, .0]], shirt, 'cloth', { bone: CHEST, seg: sg(14) });
        for (const s of [-1, 1]) b.loft([[.93, .007, .006, s * .006, .081 + z], [1.05, .017, .008, s * .036, .087 + z], [1.09, .025, .0085, s * .052, .083 + z], [1.12, .019, .009, s * .057, .077 + z], [1.18, .016, .014, s * .062, .045 + z], [1.218, .011, .034, s * .047, .0]], lapel, leather ? 'leather' : 'silk', { bone: CHEST, seg: sg(10) });
        if (leather) b.add(tube([[.004, .72, .087], [.005, .85, .085], [.006, .95, .09]], [.0028, .0028], { seg: 4, n: 4, flat: 1, out: [0, 0, 1] }), '#cfd6e0', 'steel', body); else { for (const y of [.86, .925]) b.ball(.006, .006, .004, .006, y, .083 + z * .6, mul(top, .45), 'gloss', { bone: body, seg: 8, rows: 5 }); b.box(.034, .012, .006, .085 * w, 1.085, .079, '#e9e4da', 'silk', { bone: CHEST, rz: .1 }); }
        if (!leather && !big && look.skin % 2 === 0) { for (const s of [-1, 1]) b.add(new T.CylinderGeometry(.0125, .0035, .026, 10).scale(1, 1, .5).rotateZ(-s * R / 2).translate(s * .0155, 1.186, .0635 + z), '#0b0a0d', 'silk', CHEST); b.ball(.0055, .006, .005, 0, 1.186, .0655 + z, '#0b0a0d', 'silk', { bone: CHEST, seg: 8, rows: 6 }); }
      } else if (vest) {
        b.loft([[.715, .108 * w, .087]].concat(T0.slice(1, 6).map(([y, a, c, x, z]) => [y, a * 1.055, c * 1.06, x, z]), [[1.135, .124 * w, .089], [1.158, .102 * w, .078, 0, -.002], [1.18, .072 * w, .064, 0, -.004]]), top, 'wool', { bone: body, seg: sg(22) }).loft([[.98, .003, .006, 0, .089], [1.07, .026, .01, 0, .0925], [1.14, .04, .012, 0, .078], [1.18, .046, .02, 0, .045], [1.216, .047, .046, 0, 0]], main, 'cloth', { bone: CHEST, seg: sg(14) });
        for (const y of [.8, .86, .92]) b.ball(.006, .006, .004, 0, y, .0905, gold, 'brass', { bone: body, seg: 8, rows: 5 });
      } else if (big) b.loft([[1.196, .053, .049], [1.222, .049, .046]], top, cloth, { bone: CHEST, seg: sg(16) });
      else { // open collar
        b.loft([[1.1, .003, .005, 0, .087], [1.15, .02, .01, 0, .071], [1.19, .034, .022, 0, .034], [1.215, .037, .04, 0, -.002]], skin, 'skin', { bone: CHEST, seg: sg(12) }); for (const s of [-1, 1]) b.loft([[1.105, .006, .004, s * .009, .087], [1.15, .012, .006, s * .031, .072], [1.19, .012, .014, s * .046, .034], [1.222, .009, .036, s * .046, -.004]], mul(top, 1.2), cloth, { bone: CHEST, seg: sg(8) });
      }
      if (short0) b.loft([[.735, .108 * w, .085], [.762, .109 * w, .086]], '#0c0b0e', 'leather', { bone: HIP, seg: sg(18) }).box(.03, .022, .008, 0, .738, .087, '#c9ced6', 'steel', { bone: HIP });
    }
    // limbs
    const sh = (fem ? .1335 : .149) * (big ? 1.2 : 1), bare = fem, short = short0;
    for (const s of [-1, 1]) {
      const x = s * .062 * w, L = s < 0, leg = [L ? SL : SR, L ? TL : TR, .33, .45], X = s * sh, arm = [L ? FL : FR, L ? AL : AR, .88, .98], foot = L ? SL : SR;
      if (dress) b.loft([[.05, .019, .023, x], [.13, .025, .029, x], [.24, .035, .041, x, -.007], [.32, .033, .037, x, -.003], [.385, .035, .039, x, .002], [.48, .044, .047, x], [.6, .055, .058, x]], skin, 'skin', { bone: leg, seg: sg(12) });
      else b.loft(crop ? [[.035, .036, .041, x], [.2, .036, .042, x, -.003], [.385, .037, .043, x, .002], [.58, .052, .062, x], [.68, .049, .066, x], [.735, .03, .045, x]] : [[.04, .043, .05, x], [.2, .042, .048, x, -.002], [.385, .047, .054, x], [.56, .059, .069, x], [.66, .055 * w, .072, x], [.735, .035 * w, .05, x]], look.bot, crop ? 'leather' : jacket ? 'wool' : 'cloth', { bone: leg, seg: sg(12) });
      if (fem) b.loft([[0, .011, .011, x, -.04], [.055, .021, .023, x, -.03]], '#0b0a0d', 'gloss', { bone: foot, seg: 8 }).loft([[0, .025, .05, x, .047], [.012, .026, .052, x, .045], [.035, .022, .044, x, .03], [.06, .018, .028, x, .008]], '#0b0a0d', 'gloss', { bone: foot, seg: sg(10) });
      else b.loft([[0, .039, .088, x, .036], [.014, .039, .088, x, .036], [.036, .036, .078, x, .03], [.065, .03, .045, x, .004]], '#0b0a0d', 'leather', { bone: foot, seg: sg(12) });
      const up = [[.69, .0215, .0245, X], [.78, .029, .0325, X, .001], [.88, .0315, .035, X], [.94, .032, .035, X], [1.03, .038, .043, X], [1.08, .042, .048, X * .985], [1.112, .0405, .046, X * .95], [1.138, .031, .038, X * .88], [1.153, .013, .02, X * .78]], fat = (r, k) => r.map(([y, a, c, xx, z]) => [y, a * k, c * k, xx, z]), sleeve = vest ? '#dcd6cb' : top;
      if (bare) b.loft(up.map(([y, a, c, xx]) => [y, a * .82, c * .82, xx]), skin, 'skin', { bone: arm, seg: sg(12) });
      else if (short) b.loft(up.slice(0, 6), skin, 'skin', { bone: arm, seg: sg(12) }).loft(fat([[.985, .037, .042, X], ...up.slice(4)], 1.12), top, cloth, { bone: L ? AL : AR, seg: sg(12) });
      else b.loft(fat(up, big ? 1.22 : 1.12), sleeve, cloth, { bone: arm, seg: sg(12) }).loft([[.672, .0225, .0255, X], [.692, .0245, .028, X]], leather ? skin : '#dcd6cb', leather ? 'skin' : 'cloth', { bone: L ? FL : FR, seg: sg(10) });
      b.ball(.0135, .034, .0215, X, .652, .003, skin, 'skin', { bone: L ? FL : FR, seg: sg(9), rows: 6 }).ball(.007, .022, .008, X - s * .009, .66, .021, skin, 'skin', { bone: L ? FL : FR, seg: 6, rows: 5, rx: -.3 });
      if (look.skin % 3 === 1 && !L) b.cyl(.0265, .0265, .014, X, .69, 0, gold, 'brass', { bone: FR, seg: sg(14) });
    }
    const bones = Array.from({ length: 11 }, () => new T.Bone()), at = [[0, .76, 0], [0, .92, 0], [0, 1.2, 0], [-sh, 1.11, 0], [-sh, .93, 0], [sh, 1.11, 0], [sh, .93, 0], [-.062 * w, .74, 0], [-.062 * w, .39, 0], [.062 * w, .74, 0], [.062 * w, .39, 0]], up = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
    bones.forEach((k, i) => { const p = up[i] < 0 ? [0, 0, 0] : at[up[i]]; k.position.set(at[i][0] - p[0], at[i][1] - p[1], at[i][2] - p[2]); if (up[i] >= 0) bones[up[i]].add(k); });
    const mesh = new T.SkinnedMesh(b.geometry(true), SKIN), g = new T.Group(); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; g.add(mesh);
    g.userData = { bones, mesh, h0: bones[0].position.clone() }; return g;
  }
  // Fair hair gets darker brows
  function dimmer(c) { const l = new T.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l; return l > .5 ? .5 : l > .2 ? .7 : 1; }

  const GLASS = new Builder().cyl(.026, .018, .06, 0, 0, 0, '#ff9a3c', 'soft', { seg: 8 }).geometry();
  const HAMMER = new Builder().cyl(.0115, .0135, .24, 0, 0, 0, '#8a5a2c', 'wood', { seg: 8 }).box(.04, .042, .125, 0, .225, .012, '#c9ccd4', 'steel').geometry();
  function pose(g, mode, ph, id, holding) {
    const { bones: B, h0 } = g.userData, s = Math.sin(ph), c = Math.cos(ph), s2 = Math.sin(ph * 2), R = (i, x = 0, y = 0, z = 0) => B[i].rotation.set(x, y, z);
    let dx = 0, dy = 0, knee = 0, hz = 0, hy = 0, cz = 0, cy = 0, cx = 0, nx = 0, ny = 0, aL = [.02, 0, -.05], aR = [.02, 0, .05], fL = -.18, fR = -.18, tL = 0, tR = 0, kL = 0, kR = 0;
    if (mode === 'walk') { tL = -s * .48; tR = s * .48; kL = Math.max(0, c) * .75 + .06; kR = Math.max(0, -c) * .75 + .06; aL[0] = s * .4; aR[0] = -s * .4; fL = fR = -.35; dy = -Math.abs(s) * .025; cy = s * .1; hy = -s * .08; }
    else if (mode === 'sit') { B[0].position.set(0, .5, -.12); R(0, -.12); R(1, .02); R(2, .06, Math.sin(ph * .25) * .3); R(TL, -1.4, 0, -.06); R(TR, -1.4, 0, .06); R(SL, 1.42); R(SR, 1.42); R(AL, -.5, 0, -.12); R(AR, -.45, 0, .12); R(FL, -.75); R(FR, holding ? -1.5 : -.75); return; }
    else if (mode === 'dance' || mode === 'dj') {
      knee = .16 + s2 * .13; nx = .08 + s2 * .09;
      switch (mode === 'dj' ? 9 : id % 5) {
        case 0: dx = s * .035; hz = s * .1; cz = -s * .13; aL = [-.55 + c * .2, 0, -.25]; aR = [-.55 - c * .2, 0, .25]; fL = -1.5 - s * .25; fR = -1.5 + s * .25; break;
        case 1: dx = s * .025; hz = s * .07; cz = -s * .08; aR = [-2.65 + s2 * .12, 0, .15]; fR = -.35 - s2 * .15; aL = [-.35, 0, -.18]; fL = -1.2; ny = s * .2; break;
        case 2: dx = s * .075; hy = s * .22; cy = -s * .3; tL = s * .12; tR = -s * .12; aL = [-.3 + s * .4, 0, -.2]; aR = [-.3 - s * .4, 0, .2]; fL = fR = -1.05; break;
        case 3: dx = s * .045; hz = s * .13; cz = -s * .16; aL = [-2.35, 0, -.35 + s * .1]; aR = [-2.35, 0, .35 + s * .1]; fL = fR = -1.25; ny = c * .25; break;
        case 4: cy = s * .32; hy = -s * .12; cx = .1; aL = [-.7, 0, -.35]; aR = [-.7, 0, .35]; fL = fR = -1.35 + s2 * .15; break;
        default: cx = .16; nx = .16 + s2 * .12; aL = [-.85, 0, -.08]; aR = [-.8 + s * .05, 0, .08]; fL = -.75 + s * .1; fR = -.75 - s * .1; if (Math.sin(ph / 16) > .5) { aR = [-2.7 + s2 * .1, 0, .1]; fR = -.25; } knee *= .6;
      }
    } else if (mode === 'work') { aL = [-.8 + s * .12, 0, -.05]; aR = [-.8 - s * .12, 0, .05]; fL = -1.2; fR = -1.2 + Math.sin(ph * 3) * .25; nx = .22; }
    else if (mode === 'hammer') { const k = Math.pow(.5 + .5 * Math.cos(ph), 2); knee = .2; cx = .2; nx = .3; aR = [-.75 - k * 1.15, 0, .1]; fR = -.75 - k * .6; aL = [-.7, 0, -.12]; fL = -.9; dy = 0; }
    else { const q = Math.sin(ph * .22 + id); dx = q * .015; hz = q * .035; cz = -q * .035; ny = Math.sin(ph * .13 + id * 2) * .5; }
    if (holding && mode !== 'work') { aR = [-.35, 0, .12]; fR = -1.55 - (Math.sin(ph * .3 + id) > .85 ? .7 : 0); }
    B[0].position.set(h0.x + dx, h0.y + dy - .7 * (1 - Math.cos(knee)), h0.z);
    R(0, 0, hy, hz); R(1, cx, cy, cz); R(2, nx - cx, ny, -cz * .5); R(AL, ...aL); R(AR, ...aR); R(FL, fL); R(FR, fR);
    R(TL, tL - knee, 0, -hz * .9 - dx * .9); R(TR, tR - knee, 0, -hz * .9 - dx * .9); R(SL, kL + knee * 2); R(SR, kR + knee * 2);
  }
  Object.assign(Models, { person, pose, GLASS, HAMMER, FR, FEM, tube });
})(this);
