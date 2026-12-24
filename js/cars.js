// Cars for the street. A body is a skin over cross-sections from the tail to the nose; the cabin is a second skin with real windows between its pillars.
// Every model is drawn once for all cars of its kind (instances). Paint, lights and the turning wheels are decided in the shader.
(function (root) {
  const T = THREE, { Builder, material } = Models, { NOISE } = Surfaces, PI = Math.PI;
  // Markers in the fourth finish value: paint of this car, wheel, headlight, tail light
  const PAINT = [.35, .3, 0, 10], WHEEL = 11, HEAD = [0, .2, 3.2, 12], TAIL = [0, .3, 2.2, 13], GLASS = [.0, .04, 0, 14], BLACK = [.1, .5, 0, 0], RUBBER = [0, .9, 0, WHEEL], ALLOY = [.85, .3, 0, WHEEL], CHROME = [1, .12, 0, 0];
  const lerp = (a, b, t) => a + (b - a) * t, ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const curve = pts => z => { let i = 0; while (i < pts.length - 2 && z > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return lerp(a[1], b[1], t * .55 + ss(t) * .45); };
  // A grid of points: rows x cols. pick(r, c) names the part each square belongs to.
  function skin(b, P, cols, pick, parts) {
    const rows = P.length / cols / 3, g = new T.BufferGeometry(), I = []; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c; I.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array, out = {};
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const k = pick(r, c); if (!k) continue; const o = out[k] || (out[k] = { p: [], n: [] }), a = r * cols + c; for (const j of [a, a + 1, a + cols, a + 1, a + cols + 1, a + cols]) { o.p.push(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); o.n.push(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]); } }
    for (const k in out) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(out[k].p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(out[k].n, 3)); b.add(q, ...parts[k]); }
  }
  // L, W = length, width. top = height of bonnet, waist and boot along z. axle = [rear, front]. cab = [rear foot, rear roof, front roof, front foot, roof height, width at the foot, at the roof]
  const KIND = {
    sedan: { L: 3.95, W: 1.56, r: .3, top: [[-1.98, .62], [-1.86, .77], [-1.3, .8], [-.4, .77], [.75, .75], [1.55, .66], [1.86, .56], [1.98, .46]], axle: [-1.17, 1.24], cab: [-1.52, -.82, .18, .98, 1.22, .72, .55], doors: [-.62, .1, .72], posts: [-.52, .1] },
    hatch: { L: 3.35, W: 1.5, r: .29, top: [[-1.68, .6], [-1.6, .78], [-1, .82], [0, .8], [.7, .78], [1.3, .7], [1.58, .58], [1.68, .46]], axle: [-1.03, 1.08], cab: [-1.6, -1.24, .1, .92, 1.28, .7, .55], doors: [-.55, .12, .7], posts: [-.62, .1], hatch: 1 },
    suv: { L: 3.9, W: 1.62, r: .35, sill: .29, top: [[-1.95, .72], [-1.88, .92], [-1, .95], [0, .93], [.85, .92], [1.55, .86], [1.86, .74], [1.95, .58]], axle: [-1.16, 1.2], cab: [-1.86, -1.62, .22, .98, 1.5, .75, .62], doors: [-.6, .14, .78], posts: [-.98, -.55, .12], rails: 1, hatch: 1, grille: .2 },
    coupe: { L: 3.95, W: 1.66, r: .315, sill: .15, top: [[-1.98, .62], [-1.9, .74], [-1.35, .76], [-.5, .72], [.55, .71], [1.25, .7], [1.6, .6], [1.86, .47], [1.98, .36]], axle: [-1.16, 1.24], cab: [-1.62, -.62, .02, .92, 1.03, .72, .5], doors: [-.42, .72], posts: [-.42], wing: 1, grille: .1, spokes: 10 },
    cabrio: { L: 4.15, W: 1.6, r: .31, top: [[-2.08, .66], [-1.98, .84], [-1.4, .78], [-.6, .74], [.7, .73], [1.6, .69], [1.96, .62], [2.08, .5]], axle: [-1.24, 1.3], open: 1, doors: [-.35, .68], fins: 1, white: 1, grille: .15 },
    van: { L: 4.1, W: 1.62, r: .31, top: [[-2.05, .7], [-2, .92], [0, .92], [1.1, .92], [1.62, .84], [1.96, .7], [2.05, .52]], axle: [-1.2, 1.3], cab: [-2.03, -1.98, .82, 1.5, 1.86, .8, .73], doors: [-.1, .62, 1.12], posts: [.62], box: 1 },
    kei: { L: 3.0, W: 1.34, r: .26, top: [[-1.5, .66], [-1.46, .8], [0, .8], [.9, .8], [1.32, .74], [1.5, .56]], axle: [-.92, .98], cab: [-1.48, -1.4, .74, 1.24, 1.6, .65, .59], doors: [-.62, .12, .8], posts: [-.72, .1], hatch: 1 },
  };
  KIND.taxi = { ...KIND.sedan, sign: 1 }; KIND.cab = { ...KIND.sedan, sign: 1, check: 1 };
  KIND.bus = { L: 7.6, W: 1.68, r: .37, sill: .24, top: [[-3.8, .8], [-3.76, .98], [0, .98], [3.6, .98], [3.76, .94], [3.8, .8]], axle: [-2.1, 2.35], cab: [-3.78, -3.74, 3.66, 3.78, 2.3, .83, .79], doors: [1.2, 1.75], posts: [-2.5, -1.25, 0, 1.2, 2.45], bus: 1 };
  KIND.tram = { L: 4.7, W: 1.5, r: .2, axle: [-1, 1], make: tram };
  function build(k) {
    if (k.make) return k.make();
    const b = new Builder(), sill = k.sill || .2, h = k.L / 2, w2 = k.W / 2, top = curve(k.top), R = k.r, ra = R * 1.14, dark = '#0b0b0e';
    const wide = z => { const e = Math.abs(z) / h; return w2 * (1 - .035 * e * e - .16 * Math.pow(Math.max(0, (e - .84) / .16), 2.2)) * (k.fins && z < -1 ? 1 + .02 * Math.min(1, -z - 1) : 1); };
    const arch = z => { let y = sill + .1 * Math.pow(Math.max(0, (Math.abs(z) / h - .88) / .12), 1.5); for (const a of k.axle) { const d = Math.abs(z - a); if (d <= ra + 1e-5) y = Math.max(y, R + Math.sqrt(Math.max(0, ra * ra - d * d))); } return y; };
    // A point of the right side: s from 0 (sill) over the shoulder (.7) to 1 (middle of the bonnet)
    const S = [[0, .955], [.05, .98], [.22, .995], [.42, 1], [.62, .985], [.72, .955], [.79, .9], [.85, .78], [.93, .4], [1, 0]];
    const at = (z, i, off = 0) => { const [s, x] = S[i], y0 = arch(z), y1 = top(z), W = wide(z), ys = y1 - .045; let y = s <= .72 ? lerp(y0, Math.max(y0 + .02, ys - .02), s / .72) : s <= .79 ? ys : y1 + .012 + (.03 * (1 - x * x)); if (s === .72) y = Math.max(y0 + .02, ys - .012); if (s === .79) y = y1 + .004; const fin = k.fins && z < -.7 && s > .6 && s < .8 ? .1 * ss((-z - .7) / 1.1) : 0; return [W * x + off, y + fin, z]; };
    let Z = []; for (let i = 0; i <= 14; i++) Z.push(lerp(-h, h, i / 14)); Z.push(-h + .02, -h + .06, h - .06, h - .02); for (const a of k.axle) { Z = Z.filter(z => Math.abs(z - a) > ra + .03); Z.push(a - ra - .004, a + ra + .004); for (let i = 0; i <= 8; i++) Z.push(a - ra * Math.cos(i / 8 * PI)); } Z.sort((a, c) => a - c);
    const P = [], n = S.length, cols = n * 2 - 1; for (const z of Z) { for (let i = 0; i < n; i++) P.push(...at(z, i)); for (let i = n - 2; i >= 0; i--) { const q = at(z, i); P.push(-q[0], q[1], q[2]); } }
    const low = (x, y, z) => paintOr(y < sill + .075); const paintOr = d => d ? col1 : col2; const col1 = new T.Color(dark).convertSRGBToLinear(), col2 = new T.Color(1, 1, 1);
    skin(b, P.map((v, i) => v), cols, (r, c) => { const z = (Z[r] + Z[r + 1]) / 2; return k.open && z > -.75 && z < .62 && c >= 6 && c < cols - 7 ? null : 'body'; }, { body: [low, PAINT] });
    // nose and tail: closed with a flat face
    for (const e of [-1, 1]) { const z = e * h, L = []; for (let i = 0; i < n; i++) L.push(at(z, i)); for (let i = n - 2; i >= 0; i--) { const q = at(z, i); L.push([-q[0], q[1], q[2]]); } const F = [], c = [0, lerp(arch(z), top(z), .5), z]; for (let i = 0; i < L.length; i++) { const a = L[i], d = L[(i + 1) % L.length]; e > 0 ? F.push(...c, ...a, ...d) : F.push(...c, ...d, ...a); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(F, 3)); g.computeVertexNormals(); b.add(g, low, PAINT); }
    b.box(w2 * 2 - .44, .3, k.L - .3, 0, sill - .05, 0, '#050506', 'matte'); // floor and wheel houses
    // strips that lie on the body: gaps between doors, trims, lights
    const strip = (z0, z1, i0, i1, off, c, f, nz = 1) => { for (const s of [1, -1]) { const Q = [], C = i1 - i0 + 1; for (let r = 0; r <= nz; r++) for (let i = i0; i <= i1; i++) { const q = at(lerp(z0, z1, r / nz), i, off); Q.push(s * q[0], q[1] + (i > 6 ? off : 0), q[2]); } if (s < 0) for (let r = 0; r <= nz; r++) { const row = []; for (let i = 0; i < C; i++) row.push(Q.slice((r * C + i) * 3, (r * C + i) * 3 + 3)); row.reverse().forEach((q, i) => Q.splice((r * C + i) * 3, 3, ...q)); } skin(b, Q, C, () => 'x', { x: [c, f] }); } };
    for (const z of k.doors) strip(z - .008, z + .008, 1, 6, .004, '#050506', 'matte'); const D0 = k.doors[0], D1 = k.doors[k.doors.length - 1]; strip(D0, D1, 0, 1, .012, '#0d0d10', BLACK, 6); strip(D0, D1, 5, 5 + 0 || 6, .005, k.white ? '#dfe3ea' : '#17171b', k.white ? CHROME : BLACK, 6);
    for (let i = 0; i < k.doors.length - 1; i++) { const z = k.doors[i] + .1, y = lerp(arch(z), top(z), .72); for (const s of [1, -1]) b.box(.022, .03, .17, s * (wide(z) + .006), y, z, '#c9ccd4', CHROME); }
    const F0 = k.cab ? k.cab[3] : .8; for (const s of [-1, 1]) b.box(.012, .004, h - .22 - F0, s * w2 * .74, 0, (h - .2 + F0) / 2, '#050506', 'matte', {}); // bonnet gaps, lifted on the bonnet below
    for (const p of b.p.slice(-2)) { const a = p[0].attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + top(a.getZ(i)) + .024); }
    // lights at the corners, wrapped round the side
    strip(h - .2, h - .002, 4, 5, .007, '#eef4ff', HEAD, 4); strip(-h + .002, -h + .2, 4, 5, .007, '#ff1420', TAIL, 4);
    const face = (e, w, y, H, x, c, f, d = .03) => b.box(w, H, d, x, y, e * (h + d / 2 - .012), c, f), cap = wide(h) * .97, yl = lerp(arch(h), top(h), .5), yb = lerp(arch(-h), top(-h), .56), G = k.grille || .13;
    for (const s of [-1, 1]) { face(1, .3, yl + .02, .085, s * (cap - .17), '#eef4ff', HEAD); face(1, .34, yl - .0, .02, s * (cap - .18), '#101014', BLACK, .036); face(-1, .34, yb + .04, .09, s * (cap - .19), '#ff1420', TAIL); b.cyl(.05, .05, .02, s * (cap - .16), arch(h) + .05, h + .002, '#fff0d0', HEAD, { rx: PI / 2, seg: 8 }).cyl(.035, .035, .1, s * (cap - .2), sill - .02, -h + .02, '#8a8d95', CHROME, { rx: PI / 2, seg: 8 }); }
    if (k.grille !== .1) { face(1, .74, yl - G * .3, G, 0, '#08080a', BLACK); for (let i = 0; i < 4; i++) face(1, .72, yl - G * .3 + G * (i + .3) / 4, .012, 0, '#c9ccd4', CHROME, .038); } face(1, 1.0, arch(h) + .015, .09, 0, '#08080a', BLACK, .02); face(-1, .95, arch(-h) + .01, .08, 0, '#08080a', BLACK, .02); if (!k.fins && !k.box && !k.bus) face(-1, .5, yb + .075, .025, 0, '#ff1420', TAIL, .02);
    for (const e of [-1, 1]) face(e, .34, (e > 0 ? arch(h) + .02 : yb - .1), .085, 0, '#e9e6dc', 'satin', .045); if (k.white) for (const e of [-1, 1]) { b.box(w2 * 1.86, .07, .09, 0, (e > 0 ? arch(h) : arch(-h)) + .02, e * (h + .01), '#dfe3ea', CHROME); }
    // mirrors
    const mz = k.cab ? k.cab[3] - .3 : .56, my = top(mz) + .05; for (const s of [-1, 1]) b.loft([[0, .045, .03], [.02, .075, .05], [.09, .075, .05], [.11, .05, .03]], '#ffffff', PAINT, { x: s * (w2 + .07), y: my, z: mz, seg: 10, sq: .6 }).box(.1, .02, .03, s * (w2 - .01), my + .01, mz, '#0b0b0e', BLACK);
    // wheels: tyre, rim, spokes, brake disc
    for (const zc of k.axle) for (const s of [-1, 1]) { const x = s * (w2 - .105), T1 = s < 0 ? [[-.08, R], [.065, R], [.09, R * .93], [.09, R * .7]] : [[-.09, R * .7], [-.09, R * .93], [-.065, R], [.08, R]], q = new T.LatheGeometry(T1.map(([a, r]) => new T.Vector2(r, a)), 14).rotateZ(PI / 2).translate(x, R, zc); b.add(q, '#0a0a0b', RUBBER); const o = x + s * .055, disc = (r, d, c, f) => b.cyl(r, r, .02, o + s * d, R - .01, zc, c, f, { rz: PI / 2, seg: r > R * .5 ? 16 : 10 }); disc(R * .72, -.05, '#1a1a1e', ALLOY); if (k.white) disc(R * .9, .03, '#e8e4da', [0, .6, 0, WHEEL]); disc(R * .4, -.03, '#8a8d95', ALLOY);
      const rim = new T.TorusGeometry(R * .7, .018, 3, 14).rotateY(PI / 2).translate(o + s * .038, R, zc); b.add(rim, '#d5d8e0', ALLOY); const M = k.spokes || 5; if (k.white || k.box) { disc(R * .62, .034, '#d5d8e0', ALLOY); disc(R * .2, .046, '#8a8d95', ALLOY); } else for (let i = 0; i < M; i++) b.add(new T.BoxGeometry(.03, R * .66, R * (M > 6 ? .1 : .2)).translate(0, R * .35, 0).rotateX(i / M * 2 * PI).translate(o + s * .028, R, zc), '#c4c8d0', ALLOY); disc(R * .15, .036, '#9da1aa', ALLOY); }
    if (k.cab) cabin(b, k, top); else open(b, k, top, wide);
    if (k.wing) b.box(w2 * 1.7, .025, .16, 0, .83, -h + .14, '#ffffff', PAINT, { rx: .12 }).box(.04, .09, .08, -.5, .75, -h + .16, dark, BLACK).box(.04, .09, .08, .5, .75, -h + .16, dark, BLACK);
    const H = k.cab && k.cab[4];
    if (k.sign) b.box(.46, .13, .16, 0, H + .02, -.3, '#ffe9b0', [0, .4, 1.5, 0]).box(.5, .03, .2, 0, H + .005, -.3, '#0b0b0e', BLACK);
    if (k.check) for (const s of [-1, 1]) for (let i = 0; i < 13; i++) for (const j of [0, 1]) if ((i + j) % 2) b.box(.006, .05, .1, s * (w2 + .004), .47 + j * .05, -.58 + i * .1, '#0b0b0e', BLACK);
    if (k.bus) { b.box(1.1, .17, 1.5, 0, H + .02, -1.6, '#c9ccd2', 'satin').box(.9, .13, 1, 0, H + .02, 1.3, '#c9ccd2', 'satin').box(1.1, .2, .12, 0, 1.98, h + .0, '#ffb347', [0, 1, 1.4, 0]); }
    return b.geometry();
  }
  // The yellow tram of Lisbon: round ends, a row of lit windows, one big lamp
  function tram() {
    const b = new Builder(), Y = '#ffffff', W = '#a89c82', wood = '#5a3018', ring = (y, w, l) => [y, w, l], O = { seg: 32, sq: .42 };
    b.loft([ring(.2, .6, 1.9), ring(.26, .7, 2.2), ring(.34, .74, 2.32), ring(.9, .75, 2.34), ring(.93, .72, 2.3)], Y, PAINT, O).loft([ring(.93, .735, 2.32), ring(.98, .735, 2.32)], '#c9a24a', 'brass', O).loft([ring(.98, .69, 2.24), ring(1.58, .67, 2.2)], '#120d0a', [0, .1, 0, 14], O).loft([ring(1.56, .74, 2.32), ring(1.68, .76, 2.36), ring(1.76, .72, 2.28), ring(1.82, .5, 1.9)], W, 'satin', O).loft([ring(1.8, .4, 1.6), ring(1.93, .4, 1.6), ring(1.99, .3, 1.5)], W, 'satin', O).box(1, .2, 3.4, 0, .04, 0, '#0b0b0e', 'matte');
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = -1.5 + i * .6; b.box(.03, .5, .44, s * .672, 1.03, z, '#ffc47a', [0, .3, .4, 0]).box(.02, .5, .02, s * .69, 1.03, z, wood, 'satin'); } for (let i = 0; i < 7; i++) b.box(.05, .62, .1, s * .69, .97, -1.8 + i * .6, i % 6 ? W : Y, i % 6 ? 'satin' : PAINT);
      b.box(.9, .5, .03, 0, 1.03, s * 2.235, '#ffc47a', [0, .3, .32, 0]); for (const q of [-.47, -.16, .16, .47]) b.box(.05, .6, .06, q, .98, s * 2.24, W, 'satin'); b.box(.5, .17, .06, 0, 1.6, s * 2.36, '#fff0c8', [0, 1, 1.1, 0]).cyl(.13, .13, .08, 0, .62, s * 2.36, '#c9a24a', 'brass', { rx: PI / 2, seg: 16 }).cyl(.1, .1, .05, 0, .635, s * 2.41, s > 0 ? '#fff4d8' : '#ff2a1a', s > 0 ? HEAD : TAIL, { rx: PI / 2, seg: 14 }).box(1.0, .1, .12, 0, .22, s * 2.32, '#2a2a30', 'steel'); }
    for (const s of [-1, 1]) b.box(.012, .02, 4, s * .752, .6, 0, '#c9a24a', 'brass').box(.012, .02, 4, s * .752, .42, 0, '#fff6dc', 'satin'); b.box(.04, .04, 2, 0, 1.98, -.9, '#24262c', 'steel', { rx: .32 }).box(.5, .06, .4, 0, 1.97, .5, '#8a8478', 'satin'); return b.geometry();
  }
  function cabin(b, k, top) {
    const [r0, r1, f1, f0, H, wa, wb] = k.cab, V = [0, .05, .1, .36, .62, .86, .93, 1, 1.02, 1.03], posts = k.posts, C = .12, nS = [];
    // once round, seen from above, starting in the middle of the back: [name, share] pieces
    const side = []; let last = 0; const zs = [...posts].sort((a, c) => a - c), rel = z => (z - r0) / (f0 - r0), hold = .035;
    side.push([0, 'c']); const edges = [.13, ...zs.flatMap(z => [rel(z) - hold / 2, rel(z) + hold / 2]), .84]; edges.forEach((e, i) => side.push([e, i % 2 ? 'b' : 'g'])); side.push([1, 'a']); if (k.box) for (const s of side) if (s[1] === 'g' && s[0] < rel(posts[0]) - .05) s[1] = 'c';
    const U = [], tag = []; // each point: function of the height share
    const ring = v => { const t = Math.min(1, v), e = 1 - Math.pow(1 - t, 1.25) * 0 - 0, zr = lerp(r0, r1, t), zf = lerp(f0, f1, t), w = lerp(wa, wb, Math.pow(t, 1.15)), inset = v > 1 ? (v - 1) * 9 : 0; return { zr: zr + inset * .55, zf: zf - inset * .55, w: w - inset * .9, y: 0 }; };
    const plan = [['x', 0], ['x', .4], ['x', .8]]; const pts = []; for (const [, q] of plan) pts.push(['r', q]); for (const [e, t] of side) pts.push(['s', e, t]); for (const q of [.86, .5, 0]) pts.push(['f', q]); const half = pts.length, all = [...pts.map(p => [1, p]), ...pts.slice(1, -1).reverse().map(p => [-1, p]), [1, pts[0]]];
    const P = []; for (const v of V) { const o = ring(v), H1 = z => { const base = top(z) - .03; return v <= 1 ? lerp(base, H - .035 * Math.pow(Math.abs(2 * (z - o.zr) / (o.zf - o.zr) - 1), 3), v) : H + (v === 1.02 ? .012 : .02); }; for (const [s, p] of all) { let x, z; if (p[0] === 'r') { x = p[1] * (o.w - .06); z = o.zr - .03 * (1 - p[1] * p[1]); } else if (p[0] === 'f') { x = p[1] * (o.w - .06) / .86; z = o.zf + .09 * (1 - (p[1] / .86) ** 2) * (v > 1 ? .4 : 1); } else { const e = p[1]; z = lerp(o.zr, o.zf, e); x = o.w * (1 + .025 * Math.sin(PI * e)) - (e === 0 || e === 1 ? .045 : 0); } P.push(-s * x, H1(z), z); } }
    { const o = ring(1.03); for (const [s, p] of all) P.push(0, H + .024, lerp(o.zr, o.zf, p[0] === 'r' ? 0 : p[0] === 'f' ? 1 : p[1])); } // the roof closes along its middle
    const cols = all.length, R3 = 3, name = c => { const m = c < half - 1 ? c : 2 * half - 3 - c; if (m < R3 - 1) return k.box ? 'c' : 'rear'; if (m === R3 - 1) return 'c'; if (m < R3 + side.length - 1) { return side[m - R3 + 1][1] === 'g' ? 'c0' : side[m - R3][1]; } if (m === R3 + side.length - 1) return 'a'; return 'front'; };
    // name(c) = the piece between point c and c + 1. For the side the piece carries the tag of its first point.
    const tags = []; for (let c = 0; c < cols - 1; c++) { const m = c < half - 1 ? c : 2 * half - 3 - c; let t; if (m < 2) t = k.box ? 'pillar' : 'glass'; else if (m === 2) t = 'pillar'; else if (m < 3 + side.length - 1) { const s = side[m - 3]; t = s[1] === 'g' ? 'glass' : s[1] === 'b' ? 'post' : 'pillar'; } else if (m === 3 + side.length - 1) t = 'pillar'; else t = 'glass'; tags.push(t); }
    const flip = P.slice(); skin(b, flip, cols, (r, c) => { const t = tags[c]; if (r >= 6) return 'roof'; if (r === 0) return t === 'pillar' ? 'paint' : 'trim'; return t === 'glass' ? 'glass' : t === 'post' ? 'post' : 'paint'; }, { paint: ['#ffffff', PAINT], roof: ['#ffffff', PAINT], glass: k.bus ? ['#5a3a1c', [0, .06, .6, 14]] : ['#0a0d12', GLASS], trim: ['#101014', BLACK], post: ['#0b0b0e', [.2, .2, 0, 0]] });
    if (k.rails) for (const s of [-1, 1]) b.box(.03, .03, (f1 - r1) * .92, s * (wb - .05), H + .02, (f1 + r1) / 2, '#8a8d95', CHROME); if (!k.box && !k.bus) b.box(.02, .07, .12, 0, H + .01, r1 + .14, '#0b0b0e', BLACK);
    for (const s of [-.22, .3]) b.box(.4, .008, .014, s, 0, 0, '#050506', 'matte', { ry: .12 }).p.slice(-1).forEach(([g]) => g.translate(0, top(f0) + .035, f0 + .02)); // wipers
  }
  // An open car: seats, steering wheel, windscreen frame
  function open(b, k, top, wide) {
    const y = .3, red = '#7a1420', z0 = -.75, z1 = .62; b.box(1.3, .03, z1 - z0, 0, y, (z0 + z1) / 2, '#120a0c', 'matte'); for (const s of [-1, 1]) b.box(.05, .42, z1 - z0, s * .67, y, (z0 + z1) / 2, red, 'leather').pad(.52, .16, .46, s * .33, y + .02, .06, red, 'leather').box(.5, .44, .12, s * .33, y + .14, -.22, red, 'leather', { rx: -.2 });
    b.pad(1.24, .16, .34, 0, y + .02, -.5, red, 'leather').box(1.22, .4, .1, 0, y + .14, -.7, red, 'leather', { rx: -.15 }).box(1.34, .2, .16, 0, .54, .58, '#1a0d10', 'leather').ring(.13, .014, -.33, .7, .42, '#e8e4da', 'satin', { rx: -.35, seg: 16 });
    const w = .66, H = 1.06; for (const s of [-1, 1]) b.add(new T.BoxGeometry(.03, .42, .03).rotateX(-.62).translate(s * w, .9, .56), '#dfe3ea', CHROME); b.box(w * 2, .03, .03, 0, H, .43, '#dfe3ea', CHROME); b.add(new T.PlaneGeometry(w * 2, .38).rotateX(-.62).translate(0, .9, .56), '#141a24', GLASS); b.pad(1.3, .1, .26, 0, .74, -.86, '#e8e4da', 'cloth');
  }

  // ---------- one shader for all cars ----------
  // Lamps along the street: they light the cars and shine back from the paint
  const N = 12, LAMPS = { p: { value: Array.from({ length: N }, () => new T.Vector3(0, -99, 0)) }, c: { value: new T.Color() }, hi: { value: new T.Color() }, lo: { value: new T.Color() }, town: { value: new T.Color() }, A: { value: new T.Color() }, B: { value: new T.Color() }, club: { value: new T.Vector3() } };
  const LIT = `uniform vec3 uLp[${N}], uLc; vec3 lampLight(vec3 w, vec3 n, float wrap){ vec3 s = vec3(0.); for (int i = 0; i < ${N}; i++) { vec3 L = uLp[i] - w; float d2 = dot(L, L); if (d2 > 60.) continue; s += uLc * max((dot(n, L) / sqrt(d2) + wrap) / (1. + wrap), 0.) * pow(1. - d2 / 60., 2.) / (.55 + d2 * .3); } return s; }\n`;
  const useLamps = s => { s.uniforms.uLp = LAMPS.p; s.uniforms.uLc = LAMPS.c; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIT); };
  function paint() {
    const m = material({ envMapIntensity: .3 }, 0), base = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      base(s); useLamps(s); for (const k of ['hi', 'lo', 'town', 'A', 'B', 'club']) s.uniforms['u_' + k] = LAMPS[k];
      s.vertexShader = s.vertexShader.replace('#include <common>', 'attribute vec4 aI; attribute float aR; varying vec3 vWp; varying float vGl;\n#include <common>').replace('#include <color_vertex>', 'vColor = color; if (aM.w > 9.5 && aM.w < 10.5 && color.r > .9) vColor = instanceColor; if (aM.w > 11.5 && aM.w < 13.5) vColor *= mix(.45, 1., min(aI.x, 1.));')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat wc = cos(aI.y), ws = sin(aI.y); bool turns = aM.w > 10.5 && aM.w < 11.5; if (turns) objectNormal.yz = mat2(wc, ws, -ws, wc) * objectNormal.yz;')
        .replace('vM = aM;', 'vM = aM; vGl = step(13.5, aM.w); if (aM.w > 11.5 && aM.w < 13.5) vM.z *= aM.w > 12.5 ? mix(.05, .7, min(aI.x, 1.)) + 1.6 * max(aI.x - 1., 0.) : mix(.035, 1., min(aI.x, 1.)); if (aM.w > 9.5) vM.w = 0.; if (turns) { vec2 cc = vec2(aR, position.z > 0. ? aI.z : aI.w); transformed.yz = mat2(wc, ws, -ws, wc) * (transformed.yz - cc) + cc; }')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying float vGl; uniform vec3 u_hi, u_lo, u_town, u_A, u_B, u_club;\n').replace('totalEmissiveRadiance += vColor * vM.z', `{
        vec3 nw = inverseTransformDirection(normal, viewMatrix), v = normalize(cameraPosition - vWp), r = reflect(-v, nw); float nv = max(dot(nw, v), 0.), f = pow(1. - nv, 5.), gloss = pow(1. - vM.y, 2.);
        // what a car sees at night: sky, a row of lit houses, lamps, the club
        float az = atan(r.x, r.z) * 5.1, e = r.y, roofs = .14 + .2 * noise(vec2(floor(az * 1.3), 3.)); vec3 c = mix(u_lo * 1.6 + u_town * .05, u_hi, smoothstep(.1, .9, e)); vec2 g = vec2(az * 3.4, e * 17.), i = floor(g), q = abs(fract(g) - .5); float px = max(fwidth(g.x), fwidth(g.y)), on = step(.6, hash(i)); vec3 win = mix(vec3(1., .6, .25), vec3(.8, .85, 1.), step(.8, hash(i + 3.))) * 1.5;
        float lit = mix(on * smoothstep(.36, .28, q.x) * smoothstep(.4, .3, q.y), .2, smoothstep(.25, .9, px)); c = mix(c, u_town * .02 + win * lit, smoothstep(roofs + .03, roofs - .03, e) * step(.0, e)); c = mix(c, vec3(.012, .012, .016), smoothstep(.02, -.06, e));
        c += u_town * .5 * exp(-abs(e - .03) * 16.); vec3 k = normalize(u_club - vWp); c += mix(u_A, u_B, smoothstep(-.4, .4, r.x - r.z)) * pow(max(dot(r, k), 0.), 7.) * .9;
        vec3 sp = vec3(0.), li = vec3(0.); for (int j = 0; j < ${N}; j++) { vec3 L = uLp[j] - vWp; float d2 = dot(L, L); if (d2 > 60.) continue; L /= sqrt(d2); float a = max(dot(r, L), 0.), near = 1. - d2 / 60.; if (a > .8) sp += (pow(a, 420.) * 9. + pow(a, 26.) * .22) * near; li += max((dot(nw, L) + .25) * .8, 0.) * near * near / (.55 + d2 * .3); } sp *= uLc; li *= uLc;
        float mir = vGl > .5 ? .09 + .9 * f : (.05 + .6 * f) * step(vM.w, 9.); vec3 tint = mix(vec3(1.), diffuseColor.rgb * 2.2, vM.x * .8); totalEmissiveRadiance += (c + sp) * gloss * mix(vec3(mir), tint * .8, vM.x * (1. - f)) + diffuseColor.rgb * (li * .5 + u_town * .035 + (u_hi + u_lo) * .12); }
        float glowK = vM.z; if (vGl > .5 && vM.z > .3) { float up = clamp((vL.y - 1.) / 1.05, 0., 1.), z = vL.z * 1.7, ci = floor(z), x = fract(z) - .5; glowK *= .25 + 2.2 * up * up; float seat = step(abs(x), .3) * step(up, .3), who = step(.45, hash(vec2(ci, 3. + step(0., vL.x)))) * max(step(length(vec2(x * .62, (up - .52) * 1.05)), .11), step(abs(x), .27) * step(up, .42)); glowK *= 1. - .75 * max(seat, who); }
        totalEmissiveRadiance += vColor * glowK`);
      if (!s.fragmentShader.includes('float hash(')) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE);
    };
    m.customProgramCacheKey = () => 'cars'; return m;
  }
  // Room for some cars of one kind. put(i, matrix, colour, lights on 0 to 1, turn of the wheels)
  function fleet(kind, count, mat) {
    const k = KIND[kind], src = shape(kind), g = new T.InstancedBufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); const I = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), m = new T.InstancedMesh(g, mat, count); g.setAttribute('aI', I); g.setAttribute('aR', new T.InstancedBufferAttribute(new Float32Array(count).fill(k.r), 1)); m.frustumCulled = false; m.userData.own = false;
    for (let i = 0; i < count; i++) { m.setColorAt(i, new T.Color(1, 1, 1)); I.setXYZW(i, 0, 0, k.axle[1], k.axle[0]); } m.kind = k; m.put = (i, M, c, on, turn) => { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; if (c) { m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } I.setX(i, on); I.setY(i, turn); I.needsUpdate = true; }; return m;
  }
  const made = {}; const shape = k => made[k] || (made[k] = build(KIND[k]));
  root.Cars = { KIND, shape, fleet, paint, LAMPS, LIT, useLamps };
})(this);
