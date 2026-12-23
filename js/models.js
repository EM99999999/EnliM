// 3D models. Every object is one merged mesh: colour, metalness, roughness and glow are stored per vertex.
// People are skinned meshes with an 11-bone skeleton, so each one is a single draw call.
(function (root) {
  const T = THREE, { ITEMS, SKINS } = D, col = new T.Color();
  const RIM = { value: new T.Color('#ff1f3d') };

  function material(opts = {}, rim = .5) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .6, ...opts });
    m.onBeforeCompile = s => {
      s.uniforms.uRim = RIM; s.uniforms.uRimK = { value: rim };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM; varying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; uniform vec3 uRim; uniform float uRimK;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.x;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vM.z + uRim * uRimK * pow(1. - saturate(normal.z), 3.) * (1. - step(.01, vM.z));');
    };
    m.customProgramCacheKey = () => 'club' + rim; return m;
  }
  const SOLID = material({}, .18), SKIN = material({ skinning: true }, .5);

  // Stack of elliptical rings [y, rx, rz, cx, cz]. sq < 1 squares the ring off for upholstery.
  function loft(rings, seg = 10, sq = 1) {
    const P = [], I = [], pw = v => Math.sign(v) * Math.pow(Math.abs(v), sq);
    for (const [y, rx, rz, cx = 0, cz = 0] of rings) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; P.push(cx + pw(Math.sin(a)) * rx, y, cz + pw(Math.cos(a)) * rz); }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
    const cap = (r, up) => { const [y, , , cx = 0, cz = 0] = rings[r], c = P.length / 3; P.push(cx, y, cz); for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; up ? I.push(a, b, c) : I.push(b, a, c); } };
    cap(0, false); cap(rings.length - 1, true);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  // Finishes: metalness, roughness, glow
  const F = { matte: [0, .85, 0], wool: [0, .72, 0], silk: [.15, .4, 0], satin: [.1, .45, 0], gloss: [.3, .12, 0], brass: [1, .26, 0], steel: [1, .35, 0], velvet: [0, .95, 0], skin: [0, .64, 0], hair: [0, .55, 0], glow: [0, 1, 1.6], soft: [0, 1, .55], hot: [0, 1, 3] };
  class Builder {
    constructor() { this.p = []; }
    add(geo, c, f = 'matte', bone) { this.p.push([geo.index ? geo.toNonIndexed() : geo, c, F[f] || f, bone]); return this; }
    turn(g, x, y, z, o = {}) { if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); return g.translate(x, y, z); }
    box(w, h, d, x, y, z, c, f, o) { return this.add(this.turn(new T.BoxGeometry(w, h, d), x, y + h / 2, z, o), c, f, o && o.bone); }
    cyl(a, b, h, x, y, z, c, f, o = {}) { return this.add(this.turn(new T.CylinderGeometry(a, b, h, o.seg || 16), x, y + h / 2, z, o), c, f, o.bone); }
    ball(rx, ry, rz, x, y, z, c, f, o = {}) { return this.add(this.turn(new T.SphereGeometry(1, o.seg || 12, o.rows || 9).scale(rx, ry, rz), x, y, z, o), c, f, o.bone); }
    ring(r, t, x, y, z, c, f, o = {}) { return this.add(this.turn(new T.TorusGeometry(r, t, 6, o.seg || 40), x, y, z, o), c, f, o.bone); }
    loft(rings, c, f, o = {}) { return this.add(loft(rings, o.seg, o.sq).translate(o.x || 0, o.y || 0, o.z || 0), c, f, o.bone); }
    // Upholstered block with rounded edges
    pad(w, h, d, x, y, z, c, f = 'velvet') { const e = Math.min(.06, h / 3), a = w / 2, b = d / 2; return this.add(loft([[0, a - e, b - e], [e * .4, a - e * .3, b - e * .3], [e, a, b], [h - e, a, b], [h - e * .3, a - e * .3, b - e * .3], [h, a - e, b - e]], 28, .28).translate(x, y, z), c, f); }
    geometry(skinned) {
      const n = this.p.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), M = new Float32Array(n * 3);
      const S = skinned && new Uint16Array(n * 4), W = skinned && new Float32Array(n * 4); let i = 0;
      for (const [g, c, f, bone = 0] of this.p) {
        const pos = g.attributes.position, m = pos.count; P.set(pos.array, i * 3); N.set(g.attributes.normal.array, i * 3); col.set(c).convertSRGBToLinear();
        for (let j = 0; j < m; j++) {
          C.set([col.r, col.g, col.b], (i + j) * 3); M.set(f, (i + j) * 3);
          if (skinned) { // bone: index, or [lower, upper, y0, y1] to blend across a joint
            if (typeof bone === 'number') { S[(i + j) * 4] = bone; W[(i + j) * 4] = 1; } else { let k = Math.max(0, Math.min(1, (pos.getY(j) - bone[2]) / (bone[3] - bone[2]))); k = k * k * (3 - 2 * k); S.set([bone[0], bone[1]], (i + j) * 4); W.set([1 - k, k], (i + j) * 4); }
          }
        }
        i += m; g.dispose();
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.setAttribute('aM', new T.BufferAttribute(M, 3));
      if (skinned) { geo.setAttribute('skinIndex', new T.BufferAttribute(S, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(W, 4)); } return geo;
    }
    build(mat = SOLID) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; return m; }
  }

  // ---------- people: 1.45 units tall, facing +z ----------
  const HIP = 0, CHEST = 1, HEAD = 2, AL = 3, FL = 4, AR = 5, FR = 6, TL = 7, SL = 8, TR = 9, SR = 10;
  function person(look, finish) {
    const b = new Builder(), dress = look.fit === 'dress', jacket = look.fit === 'jacket', w = look.big ? 1.2 : dress ? .82 : 1, skin = finish ? look.top : SKINS[look.skin] || SKINS[2], hair = look.hair;
    const top = look.top, cloth = finish || (look.metal ? 'steel' : jacket ? 'wool' : dress ? 'silk' : 'matte'), fs = finish || 'skin', fh = finish || 'hair', body = [HIP, CHEST, .84, 1], H = { bone: HEAD };
    // head, neck, face
    b.loft([[1.222, .024, .03, 0, .03], [1.24, .045, .05, 0, .022], [1.275, .063, .073, 0, .01], [1.325, .074, .088], [1.375, .075, .092, 0, -.004], [1.42, .06, .076, 0, -.008], [1.442, .03, .04, 0, -.01]], skin, fs, H);
    b.cyl(.036, .046, .12, 0, 1.14, -.004, skin, fs, { bone: [CHEST, HEAD, 1.18, 1.24], seg: 10 });
    b.ball(.011, .022, .016, 0, 1.318, .087, skin, fs, { ...H, seg: 6, rows: 5 }).ball(.022, .008, .01, 0, 1.272, .075, dress ? '#8c2331' : '#7a4638', fs, { ...H, seg: 8, rows: 4 });
    for (const s of [-1, 1]) { b.ball(.0135, .0065, .008, s * .03, 1.342, .0785, '#d9d2ca', finish || 'gloss', { ...H, seg: 8, rows: 5 }).ball(.0062, .0066, .005, s * .03, 1.342, .0845, '#120c0a', finish || 'gloss', { ...H, seg: 7, rows: 5 }).box(.03, .004, .01, s * .03, 1.348, .082, '#0c0809', finish || 'matte', H).box(.034, .007, .012, s * .031, 1.36, .08, hair || '#111', fh, { ...H, rz: -s * .08 }).ball(.01, .022, .016, s * .075, 1.33, 0, skin, fs, { ...H, seg: 6, rows: 5 }); }
    // hair
    if (look.hs === 'bald') { if (look.big) b.loft([[1.222, .03, .035, 0, .032], [1.245, .053, .056, 0, .022], [1.27, .066, .074, 0, .012]], '#1a100c', fh, H); }
    else if (look.hs === 'afro') b.ball(.135, .13, .135, 0, 1.4, -.035, hair, 'matte', { ...H, seg: 16, rows: 12 });
    else {
      b.ball(.081, .068, .1, 0, 1.396, -.02, hair, fh, { ...H, rx: -.4, seg: 16, rows: 12 }).loft([[1.27, .06, .035, 0, -.055], [1.32, .078, .05, 0, -.05], [1.39, .08, .07, 0, -.035]], hair, fh, H);
      if (look.hs === 'quiff') b.ball(.06, .034, .05, 0, 1.452, .045, hair, fh, { ...H, rx: -.35 });
      if (look.hs === 'mohawk') b.loft([[1.42, .03, .1, 0, -.02], [1.47, .02, .095, 0, -.02], [1.51, .006, .07, 0, -.02]], hair, fh, H);
      if (look.hs === 'bun') b.ball(.045, .042, .045, 0, 1.47, -.075, hair, fh, H);
      if (look.hs === 'bob') b.loft([[1.225, .088, .055, 0, -.035], [1.24, .097, .07, 0, -.03], [1.32, .095, .075, 0, -.028], [1.4, .075, .07, 0, -.02]], hair, fh, H);
      if (look.hs === 'long') b.loft([[1.0, .05, .018, 0, -.095], [1.04, .085, .03, 0, -.092], [1.2, .092, .042, 0, -.075], [1.32, .09, .062, 0, -.05], [1.4, .075, .07, 0, -.025]], hair, fh, H);
    }
    if (look.acc === 'shades') { for (const s of [-1, 1]) b.box(.052, .03, .012, s * .033, 1.33, .088, '#050506', 'gloss', H).box(.006, .008, .09, s * .074, 1.348, .045, '#050506', 'gloss', H); b.box(.03, .006, .01, 0, 1.352, .09, '#050506', 'gloss', H); }
    if (look.acc === 'stache') b.box(.05, .012, .014, 0, 1.285, .082, '#0c0a0c', 'hair', H);
    if (look.acc === 'hat') b.cyl(.155, .16, .01, 0, 1.4, -.01, '#0d0c10', 'velvet', { ...H, seg: 24 }).loft([[1.41, .088, .1, 0, -.01], [1.49, .078, .088, 0, -.01], [1.5, .05, .07, 0, -.01]], '#0d0c10', 'velvet', { ...H, seg: 16 }).loft([[1.41, .09, .102, 0, -.01], [1.43, .089, .1, 0, -.01]], '#7d1022', 'satin', { ...H, seg: 16 });
    if (look.acc === 'crown') b.loft([[1.385, .092, .108, 0, -.012], [1.405, .092, .108, 0, -.012]], '#d9ab45', 'brass', { ...H, seg: 18 }).ball(.012, .022, .012, 0, 1.425, .094, '#d9ab45', 'brass', H);
    if (look.acc === 'chain') b.ring(.084, .0055, 0, 1.166, .026, '#d9ab45', 'brass', { rx: Math.PI / 2 + .7, seg: 20, bone: CHEST });
    if (look.acc === 'earrings') for (const s of [-1, 1]) b.ball(.007, .02, .007, s * .078, 1.295, .004, '#d9ab45', 'brass', { ...H, seg: 6, rows: 4 });
    // torso
    if (dress) {
      b.loft([[.5, .118, .1], [.6, .122, .104], [.72, .118, .096], [.8, .108, .084], [.92, .078, .062], [1.02, .096, .076, 0, .004], [1.09, .1, .076, 0, .004], [1.13, .085, .055]], top, cloth, { bone: body, seg: 14 });
      b.loft([[1.1, .098, .058], [1.14, .13, .056], [1.172, .102, .047], [1.205, .046, .04]], skin, fs, { bone: CHEST });
    } else {
      b.loft([[.7, .1 * w, .078], [.8, .11 * w, .08], [.92, .108 * w, .075], [1.04, .135 * w, .088], [1.1, .152 * w, .088], [1.15, .15 * w, .074], [1.182, .112 * w, .058], [1.212, .052, .044]], top, cloth, { bone: body, seg: 14 });
      if (jacket) { // shirt in the V of the jacket, lapels along its edges
        const shirt = finish ? top : look.big || top === '#e9e4da' ? '#141318' : '#cfc8bc', lapel = finish ? top : '#' + new T.Color(top).multiplyScalar(.72).getHexString();
        b.loft([[.95, .003, .006, 0, .078], [1.05, .026, .01, 0, .083], [1.13, .044, .012, 0, .077], [1.18, .05, .02, 0, .045], [1.215, .044, .044, 0, .004]], shirt, finish || 'matte', { bone: CHEST });
        for (const s of [-1, 1]) b.loft([[.93, .008, .006, s * .006, .08], [1.05, .017, .008, s * .036, .087], [1.13, .021, .009, s * .058, .078], [1.18, .017, .014, s * .062, .05], [1.215, .01, .03, s * .046, .0]], lapel, cloth, { bone: CHEST, seg: 8 });
      } else b.loft([[1.196, .05, .046], [1.216, .046, .043]], top, cloth, { bone: CHEST, seg: 14 });
      b.loft([[.735, .112 * w, .083], [.765, .113 * w, .084]], '#0c0b0e', finish || 'gloss', { bone: HIP, seg: 14 }).box(.03, .026, .01, 0, .737, .084, '#c9ced6', finish || 'steel', { bone: HIP });
    }
    // limbs
    for (const s of [-1, 1]) {
      const x = s * .068 * w, L = s < 0, leg = [L ? SL : SR, L ? TL : TR, .33, .45], sh = s * (dress ? .142 : .152) * (look.big ? 1.2 : 1), arm = [L ? FL : FR, L ? AL : AR, .88, .98], foot = L ? SL : SR;
      if (dress) b.loft([[.05, .02, .024, x], [.14, .026, .03, x], [.24, .036, .042, x, -.006], [.39, .037, .042, x], [.58, .055, .058, x]], skin, fs, { bone: leg }).loft([[0, .012, .012, x, -.04], [.06, .022, .025, x, -.03]], '#0b0a0d', 'gloss', { bone: foot }).loft([[0, .026, .05, x, .045], [.03, .024, .05, x, .035], [.06, .018, .03, x, .01]], '#0b0a0d', 'gloss', { bone: foot });
      else b.loft([[.04, .042, .048, x], [.2, .041, .047, x], [.39, .05, .056, x], [.58, .066, .072, x], [.74, .074 * w, .078, x]], look.bot, finish || 'matte', { bone: leg }).loft([[0, .038, .085, x, .035], [.03, .037, .082, x, .033], [.06, .03, .045, x, .005]], '#0b0a0d', 'gloss', { bone: foot });
      const bare = dress, short = look.fit === 'shirt' && !look.big;
      b.loft([[.69, .023, .026, sh], [.8, .031, .034, sh], [.93, .034, .037, sh], [1.04, .038, .043, sh], ...(short ? [[1.07, .036, .04, sh]] : [[1.1, .044, .05, sh * .98], [1.145, .041, .046, sh * .93], [1.17, .026, .034, sh * .84]])], bare || short ? skin : top, bare || short ? fs : cloth, { bone: arm });
      if (short) b.loft([[.99, .045, .05, sh], [1.09, .048, .054, sh * .99], [1.145, .043, .05, sh * .93], [1.174, .027, .036, sh * .83]], top, cloth, { bone: L ? AL : AR });
      b.ball(.02, .045, .03, sh, .655, .004, skin, fs, { bone: L ? FL : FR, seg: 8, rows: 6 });
    }
    const ax = (dress ? .142 : .152) * (look.big ? 1.2 : 1), bones = Array.from({ length: 11 }, () => new T.Bone()), at = [[0, .76, 0], [0, .92, 0], [0, 1.2, 0], [-ax, 1.125, 0], [-ax, .93, 0], [ax, 1.125, 0], [ax, .93, 0], [-.068 * w, .74, 0], [-.068 * w, .39, 0], [.068 * w, .74, 0], [.068 * w, .39, 0]], up = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
    bones.forEach((k, i) => { const p = up[i] < 0 ? [0, 0, 0] : at[up[i]]; k.position.set(at[i][0] - p[0], at[i][1] - p[1], at[i][2] - p[2]); if (up[i] >= 0) bones[up[i]].add(k); });
    const mesh = new T.SkinnedMesh(b.geometry(true), SKIN), g = new T.Group(); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; g.add(mesh);
    g.userData = { bones, mesh, h0: bones[0].position.clone() }; return g;
  }

  const GLASS = new Builder().cyl(.026, .018, .06, 0, 0, 0, '#ff9a3c', 'soft', { seg: 8 }).geometry();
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
    else { const q = Math.sin(ph * .22 + id); dx = q * .015; hz = q * .035; cz = -q * .035; ny = Math.sin(ph * .13 + id * 2) * .5; }
    if (holding && mode !== 'work') { aR = [-.35, 0, .12]; fR = -1.55 - (Math.sin(ph * .3 + id) > .85 ? .7 : 0); }
    B[0].position.set(h0.x + dx, h0.y + dy - .7 * (1 - Math.cos(knee)), h0.z);
    R(0, 0, hy, hz); R(1, cx, cy, cz); R(2, nx - cx, ny, -cz * .5); R(AL, ...aL); R(AR, ...aR); R(FL, fL); R(FR, fR);
    R(TL, tL - knee, 0, -hz * .9 - dx * .9); R(TR, tR - knee, 0, -hz * .9 - dx * .9); R(SL, kL + knee * 2); R(SR, kR + knee * 2);
  }

  // ---------- furniture: local coordinates 0..w by 0..d, front faces +z. u = upgrades and city light colours ----------
  const BLK = '#0e0d11', BR = '#c0924a', MAR = '#141319', WOOD = '#24130c';
  const M = {
    bar(b, u) {
      b.box(3, 2.05, .2, 1.5, 0, .1, BLK, 'satin').box(2.74, 1.1, .02, 1.5, .78, .21, '#ff8a2e', 'soft');
      for (const y of [.78, 1.16, 1.54]) b.box(2.8, .03, .24, 1.5, y, .3, BR, 'brass'); for (const x of [.12, 1.04, 1.96, 2.88]) b.box(.03, 1.14, .24, x, .78, .3, BR, 'brass');
      const G = ['#3a1206', '#0c2a18', '#5a2a08', '#101820', '#6a4a14', '#3a0a12'], n = 12 + u.bar * 5;
      for (let i = 0; i < n; i++) { const r = i % 3, x = .24 + ((i / 3 | 0) * .19 + r * .05) % 2.55, h = .15 + (i * 7 % 4) * .025; b.cyl(.032, .034, h, x, .81 + r * .38, .32, G[i % 6], 'gloss', { seg: 8 }).cyl(.011, .014, .08, x, .81 + r * .38 + h, .32, i % 4 ? '#0b0a0d' : BR, 'satin', { seg: 6 }); }
      b.box(2.94, .86, .5, 1.5, 0, 1.5, WOOD, 'satin'); for (let i = 0; i < 24; i++) b.box(.055, .74, .03, .1 + i * .1217, .06, 1.755, '#2e1a10', 'satin');
      b.box(3, .05, .74, 1.5, .9, 1.5, MAR, 'gloss').box(3, .012, .02, 1.5, .87, 1.86, u.A, 'hot').box(2.94, .015, .02, 1.5, .02, 1.79, u.A, 'glow');
      b.cyl(.018, .018, 2.9, 1.5, .2 - 1.45, 1.86, BR, 'brass', { rz: Math.PI / 2, seg: 8 }); b.cyl(.02, .024, .26, 2.6, .95, 1.42, BR, 'brass').box(.2, .035, .035, 2.6, 1.19, 1.45, BR, 'brass').box(.02, .07, .02, 2.54, 1.22, 1.45, BLK, 'gloss').box(.02, .07, .02, 2.66, 1.22, 1.45, BLK, 'gloss');
      if (u.bar > 2) b.cyl(.13, .1, .16, .4, .95, 1.45, '#b9bec7', 'steel').cyl(.035, .04, .24, .4, .97, 1.45, '#0c2a18', 'gloss', { rz: .25, seg: 8 });
      for (const x of [1.1, 1.24]) b.cyl(.03, .024, .08, x, .95, 1.35, '#ffb066', 'soft', { seg: 8 });
    },
    dj(b, u) {
      b.box(3, 2.2, .1, 1.5, 0, .05, BLK, 'satin');
      b.box(1.7, .92, .52, 1.5, 0, 1.42, BLK, 'gloss').box(1.74, .02, .02, 1.5, .9, 1.69, u.B, 'hot');
      for (let i = 0; i < 13; i++) { const h = .1 + .5 * Math.abs(Math.sin(i * 1.3 + 1)); b.box(.07, h, .012, .78 + i * .12, .12, 1.686, i % 2 ? u.A : u.B, 'glow'); }
      for (const x of [1.0, 2.0]) b.box(.42, .06, .4, x, .92, 1.42, '#1b1a20', 'satin').cyl(.14, .14, .025, x, .98, 1.46, '#08070a', 'gloss', { seg: 24 }).ring(.12, .006, x, 1.007, 1.46, u.A, 'glow', { rx: Math.PI / 2 }).box(.2, .1, .015, x, .98, 1.24, u.B, 'soft', { rx: -.4 });
      b.box(.32, .07, .4, 1.5, .92, 1.42, '#1b1a20', 'satin'); for (let i = 0; i < 8; i++) b.box(.02, .008, .02, 1.4 + (i % 4) * .065, .99, 1.34 + (i >> 2) * .1, i % 3 ? '#3cff8a' : '#ff3b30', 'glow');
      for (const x of [.33, 2.67]) { const H = 1.35 + u.sound * .1; b.box(.56, H, .55, x, 0, 1.25, '#0b0a0d', 'satin'); for (const [y, r] of [[.3, .21], [.82, .21], [H - .16, .09]]) b.cyl(r, r, .02, x, y, 1.53, '#1c1b21', 'gloss', { rx: Math.PI / 2, seg: 24 }).ball(r * .4, r * .4, .03, x, y + .01, 1.545, '#2a2930', 'satin').ring(r + .012, .006, x, y + .01, 1.54, u.sound > 2 ? u.B : '#3a3942', u.sound > 2 ? 'glow' : 'steel'); }
    },
    dance(b, u) { b.box(2.98, .06, 2.98, 1.5, 0, 1.5, '#050506', 'gloss'); for (const [w, d, x, z] of [[3, .02, 1.5, .01], [3, .02, 1.5, 2.99], [.02, 3, .01, 1.5], [.02, 3, 2.99, 1.5]]) b.box(w, .065, d, x, 0, z, u.A, 'soft'); },
    vip(b, u) {
      b.box(3.96, .03, 3.96, 2, 0, 2, '#1d0509', 'velvet').box(3.6, .034, 3.6, 2, 0, 2, '#3d0912', 'velvet').box(3.5, .036, 3.5, 2, 0, 2, '#2a060c', 'velvet'); for (const [w, d, x, z] of [[3.98, .02, 2, .02], [3.98, .02, 2, 3.98], [.02, 3.98, .02, 2], [.02, 3.98, 3.98, 2]]) b.box(w, .045, d, x, 0, z, BR, 'brass');
      for (const [x, z] of [[.12, .12], [3.88, .12], [.12, 3.88], [3.88, 3.88], [2, .12], [.12, 2]]) b.cyl(.09, .1, .03, x, .03, z, BR, 'brass').cyl(.018, .018, .72, x, .05, z, BR, 'brass', { seg: 8 }).ball(.035, .035, .035, x, .78, z, BR, 'brass');
      const rope = (x0, z0, x1, z1) => { for (let i = 0; i < 12; i++) { const t = (i + .5) / 12; b.ball(x0 === x1 ? .022 : .09, .022, x0 === x1 ? .09 : .022, x0 + (x1 - x0) * t, .7 - Math.sin(t * Math.PI) * .2, z0 + (z1 - z0) * t, '#7d1022', 'velvet', { seg: 6, rows: 4 }); } }; rope(.12, .12, 2, .12); rope(2, .12, 3.88, .12); rope(.12, .12, .12, 2); rope(.12, 2, .12, 3.88);
    },
    wc(b, u) {
      b.box(1.98, 2.1, 1.72, 1, 0, .88, '#15141a', 'satin').box(2, .03, 1.76, 1, 2.1, .88, BLK, 'gloss');
      for (const x of [.52, 1.48]) { b.box(.72, 1.66, .03, x, .02, 1.75, '#08070a', 'gloss').box(.03, .3, .03, x + .24, .7, 1.79, BR, 'brass'); for (const [w, h, dx, y] of [[.76, .018, 0, 1.69], [.018, 1.69, -.38, 0], [.018, 1.69, .38, 0]]) b.box(w, h, .02, x + dx, y, 1.77, u.B, 'soft'); b.ball(.035, .035, .01, x, 1.98, 1.76, '#f0ece6', 'glow', { seg: 10 }).loft([[1.8, x < 1 ? .035 : .07, .008], [1.93, x < 1 ? .05 : .02, .008]], '#f0ece6', 'glow', { x, z: 1.76, seg: 10 }); }
    },
    sofa(b, u) {
      b.pad(1.92, .2, .82, 1, .14, .5, '#2e0710').pad(1.92, .62, .24, 1, .2, .14, '#3a0914').pad(.22, .42, .8, .13, .18, .52, '#3a0914').pad(.22, .42, .8, 1.87, .18, .52, '#3a0914').pad(.76, .13, .58, .61, .32, .55, '#4a0d1a').pad(.76, .13, .58, 1.39, .32, .55, '#4a0d1a');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) b.ball(.012, .012, .008, .26 + i * .185 + r * .09, .55 + r * .13, .265, BR, 'brass', { seg: 5, rows: 4 }); for (const [x, z] of [[.14, .14], [1.86, .14], [.14, .86], [1.86, .86]]) b.cyl(.025, .015, .14, x, 0, z, BR, 'brass', { seg: 8 }); b.box(1.7, .01, .6, 1, .1, .5, u.A, 'soft');
    },
    table(b) { b.cyl(.24, .26, .025, .5, 0, .5, BR, 'brass', { seg: 24 }).cyl(.022, .022, .84, .5, .02, .5, BR, 'brass', { seg: 10 }).cyl(.34, .34, .035, .5, .86, .5, MAR, 'gloss', { seg: 28 }).cyl(.035, .03, .07, .46, .895, .5, '#ff9a3c', 'glow', { seg: 10 }).cyl(.028, .02, .09, .64, .895, .42, '#c9642a', 'soft', { seg: 8 }).cyl(.028, .02, .09, .55, .895, .68, '#8a1626', 'soft', { seg: 8 }); },
    plant(b, u) { b.loft([[0, .2, .2], [.42, .27, .27], [.44, .25, .25]], BLK, 'gloss', { x: .5, z: .5, seg: 20 }).ring(.25, .012, .5, .44, .5, u.B, 'glow', { rx: Math.PI / 2 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, k = .45 + (i % 4) * .14, g = new T.SphereGeometry(1, 6, 6).scale(.075, k * .62, .014).translate(0, k * .55, 0).rotateX(.25 + (i % 3) * .24).rotateY(a).translate(.5, .42, .5); b.add(g, i % 2 ? '#0d3320' : '#154a2c', 'satin'); } },
    speaker(b, u) { b.box(.8, .62, .7, .5, 0, .5, '#0b0a0d', 'satin').box(.72, 1.15, .6, .5, .65, .5, '#0d0c10', 'satin'); for (const [y, r] of [[.31, .24], [.98, .2], [1.42, .2], [1.7, .06]]) b.cyl(r, r, .02, .5, y - .01, y < .5 ? .855 : .805, '#1c1b21', 'gloss', { rx: Math.PI / 2, seg: 24 }).ball(r * .38, r * .38, .04, .5, y, y < .5 ? .865 : .815, '#2a2930', 'satin').ring(r + .012, .006, .5, y, y < .5 ? .86 : .81, u.A, y > .5 && y < 1.6 ? 'glow' : 'soft'); },
    lamp(b, u) { b.cyl(.26, .28, .04, .5, 0, .5, BLK, 'gloss', { seg: 24 }); [[.4, 1.9, .45, u.A], [.6, 1.5, .42, u.B], [.52, 1.15, .64, u.A]].forEach(([x, h, z, c]) => b.cyl(.022, .022, h, x, .04, z, c, 'hot', { seg: 8 }).cyl(.03, .03, .05, x, .03, z, BR, 'brass', { seg: 8 })); },
    ball(b) { b.cyl(.008, .008, 1.2, .5, 2.62, .5, '#55545c', 'steel', { seg: 5 }); const g = new T.SphereGeometry(.42, 26, 18).toNonIndexed(); g.computeVertexNormals(); b.add(g.translate(.5, 2.3, .5), '#8b91a0', [1, .1, .02]); },
    neon(b, u) { b.box(1.2, .1, .4, 1, 0, .5, BLK, 'gloss'); b.ring(.78, .03, 1, .92, .5, u.A, 'hot', { seg: 56 }).ring(.6, .018, 1, .92, .5, u.B, 'glow', { seg: 48 }).ring(.84, .03, 1, .92, .47, BLK, 'gloss', { seg: 56 }); },
    flamingo(b) { b.cyl(.3, .32, .4, .5, 0, .5, BLK, 'gloss', { seg: 24 }).ring(.3, .014, .5, .4, .5, BR, 'brass', { rx: Math.PI / 2 }).cyl(.3, .3, .05, .5, 1.75, .5, BLK, 'gloss', { seg: 24 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; b.cyl(.012, .012, 1.35, .5 + Math.sin(a) * .27, .4, .5 + Math.cos(a) * .27, BR, 'brass', { seg: 6 }); } b.loft([[.42, .13, .13], [.6, .16, .16], [.85, .1, .1, .03], [1.1, .05, .05, -.02], [1.32, .008, .008, .02]], '#ff4a0a', 'glow', { x: .5, z: .5 }).loft([[.43, .09, .09], [.6, .1, .1], [.8, .05, .05, -.02], [.98, .006, .006]], '#ffc04a', 'hot', { x: .5, z: .58 }); },
    aquarium(b, u) {
      b.box(2.94, .45, .8, 1.5, 0, .5, BLK, 'gloss').box(2.86, 1.35, .6, 1.5, .47, .47, '#03132b', [0, .15, .5]).box(2.94, .08, .8, 1.5, 1.82, .5, BLK, 'gloss').box(2.8, .02, .02, 1.5, 1.8, .82, '#4aa8ff', 'glow').box(2.8, .02, .02, 1.5, .47, .82, '#4aa8ff', 'glow');
      [[.5, 1.35, '#7ad8ff'], [1.05, .95, '#ff6ab0'], [1.6, 1.42, '#9ab4ff'], [2.1, 1.05, '#7ad8ff'], [2.55, 1.4, '#ff6ab0']].forEach(([x, y, c], i) => { const r = .11 + (i % 3) * .025; b.loft([[0, r, .03], [r * .5, r * .9, .03], [r * .9, r * .45, .02], [r, .01, .01]], c, 'glow', { x, y, z: .79, seg: 14 }); for (let k = -2; k <= 2; k++) b.box(.008, .16 + (k & 1) * .1, .008, x + k * r * .35, y - .2 - (k & 1) * .06, .79, c, 'soft'); });
    },
    tower(b) { b.cyl(.4, .4, .03, .5, .62, .5, MAR, 'gloss', { seg: 28 }).cyl(.05, .2, .62, .5, 0, .5, BR, 'brass'); [[9, .28], [6, .18], [3, .09], [1, 0]].forEach(([n, r], l) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + l * .3, x = .5 + Math.sin(a) * r, z = .5 + Math.cos(a) * r, y = .65 + l * .22; b.cyl(.03, .03, .01, x, y, z, '#fff', 'gloss', { seg: 8 }).cyl(.006, .006, .09, x, y, z, '#fff', 'gloss', { seg: 4 }).cyl(.075, .03, .1, x, y + .09, z, '#f0b04a', 'soft', { seg: 10 }); } }); },
    statue(b, u) {
      b.box(1.3, .9, 1.3, 1, 0, 1, BLK, 'gloss').box(1.4, .05, 1.4, 1, .9, 1, MAR, 'gloss').box(1.32, .015, 1.32, 1, .03, 1, u.A, 'glow'); const k = 3.6, y0 = 1.2, R = r => r.map(([y, rx, rz, cx = 0, cz = 0]) => [1.55 + (y - y0) * k, rx * k, rz * k, cx * k, cz * k]);
      b.loft([[.95, .3, .26], [1.1, .34, .28], [1.25, .52, .3], [1.42, .46, .25], [1.52, .2, .17]], '#121117', 'gloss', { x: 1, z: 1, seg: 20 }).cyl(.15, .19, .4, 1, 1.42, 1, '#121117', 'gloss');
      b.loft(R([[1.222, .024, .03, 0, .03], [1.24, .045, .05, 0, .022], [1.275, .063, .073, 0, .01], [1.325, .074, .088], [1.375, .075, .092, 0, -.004], [1.42, .06, .076, 0, -.008], [1.442, .03, .04, 0, -.01]]), '#121117', 'gloss', { x: 1, z: 1, seg: 20 }).ball(.04, .09, .06, 1, 1.97, 1.31, '#121117', 'gloss').ball(.09, .03, .04, 1, 1.8, 1.27, BR, 'brass').loft(R([[1.36, .079, .096], [1.41, .07, .088], [1.45, .03, .04]]), BR, 'brass', { x: 1, z: .985, seg: 20 });
      for (const s of [-1, 1]) b.box(.16, .025, .03, 1 + s * .115, 2.09, 1.29, BR, 'brass');
    },
  };
  function furniture(id, u, mat) {
    const it = ITEMS[id], b = new Builder(); M[id](b, { A: '#ff1f3d', B: '#2f6bff', bar: 3, sound: 3, dance: 1, ...u }); const m = b.build(mat); m.geometry.translate(-it.w / 2, 0, -it.d / 2);
    const g = new T.Group(); g.add(m); return g;
  }
  // ---------- street ----------
  function car(color) {
    const b = new Builder(), R = (rings, c, f, seg = 20) => b.add(loft(rings.map(([z, hw, hh, y]) => [z, hw, hh, 0, -y]), seg, .5).rotateX(Math.PI / 2).scale(1, 1, 1), c, f);
    R([[-1.86, .5, .1, .46], [-1.8, .68, .17, .46], [-1.2, .76, .24, .46], [0, .78, .24, .44], [1.1, .77, .22, .43], [1.72, .68, .16, .41], [1.86, .5, .09, .39]], color, [.6, .28, 0]);
    R([[-1.45, .5, .03, .7], [-.95, .58, .17, .78], [-.3, .6, .24, .8], [.35, .58, .2, .78], [1.0, .5, .03, .66]], '#07080b', [.4, .08, 0]);
    for (const x of [-.72, .72]) for (const z of [-1.15, 1.18]) b.cyl(.27, .27, .16, x, .19, z, '#08080a', 'matte', { rz: Math.PI / 2, seg: 18 }).cyl(.16, .16, .18, x, .18, z, '#5a5d66', 'steel', { rz: Math.PI / 2, seg: 10 });
    for (const x of [-.48, .48]) b.box(.26, .05, .05, x, .43, 1.77, '#eaf2ff', 'hot').box(.3, .04, .05, x, .48, -1.8, '#ff1020', 'hot'); return b.geometry();
  }

  // ---------- 3D icons for the menus ----------
  const ICONS = {
    expand(b) { b.box(2, .12, 2, 0, 0, 0, '#5a5470', 'satin').box(2, 1.0, .1, 0, .1, -.95, '#8b829f', 'satin').box(.1, 1.0, 2, -.95, .1, 0, '#6f6787', 'satin').box(2, .04, .06, 0, 1.18, -.92, '#ff2440', 'glow').box(.06, .04, 2, -.92, 1.18, 0, '#3f86ff', 'glow'); for (const r of [0, 1]) { const g = new T.ExtrudeGeometry(new T.Shape([[-.17, 0], [-.17, .55], [-.46, .55], [0, 1.15], [.46, .55], [.17, .55], [.17, 0]].map(p => new T.Vector2(...p))), { depth: .12, bevelEnabled: false }); g.rotateX(Math.PI / 2).rotateY(r ? Math.PI / 2 : 0).translate(r ? .45 : 0, .34, r ? 0 : .45); b.add(g, '#ffc94f', [.3, .35, .4]); } },
    up(b) { for (const y of [0, .62]) { const g = new T.ExtrudeGeometry(new T.Shape([[-.8, 0], [0, .72], [.8, 0], [.8, .42], [0, 1.14], [-.8, .42]].map(p => new T.Vector2(...p))), { depth: .26, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }); b.add(g.translate(0, y, 0), y ? '#ff2f4a' : '#e3b458', [.5, .3, y ? .3 : .12]); } },
    star(b) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); b.add(new T.ExtrudeGeometry(s, { depth: .18, bevelEnabled: true, bevelSize: .1, bevelThickness: .16, bevelSegments: 3 }), '#f0b840', [.75, .26, .12]); },
    vinyl(b) { b.cyl(1, 1, .05, 0, 0, 0, '#35313f', [.5, .25, 0], { rx: 1.2, seg: 48 }); for (const r of [.5, .64, .78, .9]) b.ring(r, .008, 0, .025 + .012, .026, '#8a8598', 'steel', { rx: 1.2 - Math.PI / 2, seg: 48 }); b.cyl(.36, .36, .07, 0, -.01, 0, '#ff2440', [0, .4, .5], { rx: 1.2, seg: 32 }).cyl(.05, .05, .1, 0, -.025, 0, '#f3efe9', 'gloss', { rx: 1.2 }); },
    promo(b) { b.add(new T.CylinderGeometry(.72, .2, 1.15, 28, 1, true).rotateZ(-Math.PI / 2).translate(.45, .1, 0), '#e8e3da', 'satin').add(new T.CylinderGeometry(.2, .72, 1.12, 28, 1).rotateZ(Math.PI / 2).scale(1, .96, .96).translate(.43, .1, 0), '#7d1022', 'satin').ring(.72, .06, 1.03, .1, 0, '#ff2440', [.2, .3, .35], { ry: Math.PI / 2 }).cyl(.24, .24, .4, -.3, -.1, 0, '#26242e', 'satin', { rz: Math.PI / 2 }).box(.18, .6, .2, -.12, -.62, 0, '#26242e', 'satin', { rz: -.2 }); },
    cash(b) { for (const [x, y, z, r] of [[0, 0, 0, .1], [.06, .3, .02, -.08], [-.03, .6, 0, .16]]) { b.box(1.7, .26, .8, x, y, z, '#4f8a55', 'matte', { ry: r }).box(1.62, .27, .72, x, y, z, '#8fc48c', 'matte', { ry: r }).box(.36, .275, .82, x, y, z, '#e3c07a', 'satin', { ry: r }); } b.cyl(.2, .2, .012, .42, .865, .02, '#4f8a55', 'matte'); },
    drink(b) { b.loft([[0, .4, .4], [.04, .4, .4], [.07, .05, .05], [.7, .04, .04], [.78, .1, .1], [1.35, .66, .66], [1.37, .66, .66]], '#dfe6f2', [.1, .08, .12], { seg: 28 }).loft([[.84, .13, .13], [1.3, .6, .6], [1.31, .58, .58]], '#ff2f5a', [0, .2, .9], { seg: 28 }).ball(.1, .1, .1, .3, 1.42, .2, '#4f7a30', 'gloss').cyl(.015, .015, 1, .22, .95, .15, '#e3c07a', 'brass', { rz: .6 }); },
    gem(b) { const g = new T.CylinderGeometry(.62, 1, .42, 8).toNonIndexed(), h = new T.CylinderGeometry(1, .01, 1.05, 8).toNonIndexed(); g.computeVertexNormals(); h.computeVertexNormals(); b.add(g.translate(0, .21, 0), '#7fd4ff', [.35, .08, .3]).add(h.translate(0, -.525, 0), '#2f8fe0', [.35, .08, .3]); },
    flame(b) { b.loft([[0, .3, .28], [.25, .58, .5], [.6, .62, .5, -.04], [.95, .42, .36, .06], [1.35, .2, .18, -.06], [1.75, .02, .02, .1]], '#ff4a1c', [0, .4, .75], { seg: 20 }).loft([[.02, .2, .2, 0, .3], [.3, .34, .3, 0, .3], [.62, .24, .2, 0, .32], [1.0, .02, .02, .04, .3]], '#ffc23a', [0, .4, 1], { seg: 16 }); },
    goal(b) { b.loft([[0, .5, .5], [.12, .5, .5], [.16, .34, .34], [.3, .12, .12], [.55, .1, .1], [.7, .3, .3], [.95, .58, .58], [1.45, .7, .7], [1.6, .74, .74]], '#f0b840', 'brass', { seg: 32 }).cyl(.66, .66, .02, 0, 1.585, 0, '#7a5418', 'satin', { seg: 32 }); for (const s of [-1, 1]) b.add(new T.TorusGeometry(.32, .06, 8, 20, Math.PI).rotateZ(-s * Math.PI / 2).translate(s * .62, 1.15, 0), '#f0b840', 'brass'); },
    friends(b) { b.box(1.5, 2.1, .12, 0, 0, -.1, '#1b1922', 'satin').box(1.7, .1, .16, 0, 2.1, -.1, '#ff2440', 'glow').box(.1, 2.2, .16, -.8, 0, -.1, '#ff2440', 'glow').box(.1, 2.2, .16, .8, 0, -.1, '#ff2440', 'glow').box(1.3, .02, 1.3, 0, 0, .7, '#7d1022', 'velvet'); for (const s of [-1, 1]) b.cyl(.16, .18, .05, s * .95, 0, 1, '#e3b458', 'brass').cyl(.035, .035, .95, s * .95, 0, 1, '#e3b458', 'brass').ball(.08, .08, .08, s * .95, 1, 1, '#e3b458', 'brass'); },
  };
  const iconModel = n => { const b = new Builder(); ICONS[n](b); const g = new T.Group(); g.add(b.build()); return g; };
  // A few soft boxes and coloured strips for metal and marble to reflect.
  function environment(renderer, A, B) {
    const s = new T.Scene(), put = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear().multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new T.Color('#050508'); put('#ffffff', 5, 3, 1, 2, 8, 3); put(A, 9, 1.2, 9, 8, 2, -3); put(B, 9, 1.2, 9, -3, 2, 8); put('#ffb066', 5, 4, 1, -8, 2, -2); put('#ffffff', 2.5, 1, 4, 6, 3, 6);
    const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); s.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); return t;
  }
  root.Models = { Builder, person, pose, furniture, material, environment, car, iconModel, ICONS: Object.keys(ICONS), RIM, SOLID, GLASS, FR };
})(this);
