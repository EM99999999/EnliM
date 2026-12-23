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
  const GL = ['#3a1206', '#0c2a18', '#5a2a08', '#101820', '#6a4a14', '#3a0a12'], ICY = ['#5fb8e6', '#8fd8f0', '#e6f6ff', '#3f8fd0', '#a8e0e8', '#d0dcff'];
  const dye = (u, base, k) => u.t ? '#' + new T.Color(u.t).multiplyScalar(k).getHexString() : base;
  function bottles(b, x0, x1, y, z, n, seed, icy) { for (let i = 0; i < n; i++) { const s = i * 7 + seed * 5, x = x0 + (x1 - x0) * (i + .35 * (s % 3) / 3) / n, h = .15 + (s % 4) * .022; b.cyl(.03, .032, h, x, y, z, (icy ? ICY : GL)[(i + seed) % 6], icy ? [.1, .1, .35] : 'gloss', { seg: 8 }).cyl(.011, .013, .07, x, y + h, z, s % 4 ? '#0b0a0d' : BR, 'satin', { seg: 6 }); } }
  function glass(b, x, y, z, c) { b.cyl(.026, .026, .008, x, y, z, '#cfd6e0', 'gloss', { seg: 8 }).cyl(.005, .005, .06, x, y, z, '#cfd6e0', 'gloss', { seg: 4 }).cyl(.045, .02, .06, x, y + .06, z, c, 'soft', { seg: 10 }); }
  function bucket(b, x, y, z, spark) { b.cyl(.1, .075, .15, x, y, z, '#cfd3dc', 'steel', { seg: 18 }).cyl(.034, .038, .2, x + .01, y + .06, z, '#0f2a18', 'gloss', { rz: .16, seg: 8 }).cyl(.014, .017, .09, x - .03, y + .25, z, '#e3b04a', 'brass', { rz: .16, seg: 7 }); if (spark) for (let i = 0; i < 9; i++) b.box(.007, .09 + (i % 3) * .03, .007, x - .045 + Math.sin(i * .7) * .045, y + .35 + (i % 2) * .02, z + Math.cos(i * .7) * .045, '#ffe2a0', 'hot', { rz: Math.sin(i) * .8, rx: Math.cos(i) * .8 }); }
  function decks(b, x, y, z, u) {
    for (const s of [-.5, .5]) b.box(.42, .06, .4, x + s, y, z, '#1b1a20', 'satin').cyl(.14, .14, .025, x + s, y + .06, z + .04, '#08070a', 'gloss', { seg: 24 }).ring(.12, .006, x + s, y + .087, z + .04, u.A, 'glow', { rx: Math.PI / 2 }).box(.2, .1, .015, x + s, y + .06, z - .18, u.B, 'soft', { rx: -.4 });
    b.box(.32, .07, .4, x, y, z, '#1b1a20', 'satin'); for (let i = 0; i < 8; i++) b.box(.02, .008, .02, x - .1 + (i % 4) * .065, y + .07, z - .08 + (i >> 2) * .1, i % 3 ? '#3cff8a' : '#ff3b30', 'glow');
  }
  function stack(b, x, z, H, c) { b.box(.56, H, .55, x, 0, z, '#0b0a0d', 'satin'); for (const [y, r] of [[.3, .21], [.82, .21], [H - .16, .09]]) b.cyl(r, r, .02, x, y, z + .28, '#1c1b21', 'gloss', { rx: Math.PI / 2, seg: 24 }).ball(r * .4, r * .4, .03, x, y + .01, z + .295, '#2a2930', 'satin').ring(r + .012, .006, x, y + .01, z + .29, c, 'glow'); }
  function edge(b, s, h, c, f, w = .035) { const o = s > 3.5 ? 2 : 1.5, e = s / 2 - w / 2; for (const k of [-1, 1]) b.box(s, h, w, o, 0, o + k * e, c, f).box(w, h, s, o + k * e, 0, o, c, f); }
  const M = {
    // ----- bars -----
    bar(b, u) { // pub counter: planks, beer taps, a fridge
      b.box(3, 1.25, .12, 1.5, 0, .08, '#2a1a10', 'matte'); for (let i = 0; i < 15; i++) b.box(.18, 1.2, .02, .11 + i * .199, .02, .145, i % 3 ? '#3a2414' : '#2f1c10', 'matte');
      b.box(1.7, .05, .26, 2.05, 1.02, .27, '#5a3a20', 'satin'); bottles(b, 1.3, 2.8, 1.07, .28, 9, 0); b.box(1.1, .55, .03, 2.05, 1.35, .1, '#15201a', 'matte').box(1.18, .63, .02, 2.05, 1.31, .08, '#4a2f1a', 'matte'); for (let i = 0; i < 4; i++) b.box(.5 + (i % 2) * .25, .025, .01, 1.98, 1.76 - i * .11, .12, '#c9c4b8', 'soft');
      b.box(.95, .86, .34, .6, 0, .24, '#1b1a1f', 'steel').box(.83, .66, .02, .6, .1, .415, '#bfe0ff', 'soft'); bottles(b, .28, .95, .14, .42, 6, 1); b.box(.03, .5, .04, 1.03, .18, .43, '#8d929c', 'steel');
      b.box(2.9, .86, .46, 1.5, 0, 1.5, '#2b190e', 'matte'); for (let i = 0; i < 16; i++) b.box(.172, .84, .04, .13 + i * .183, .01, 1.74, ['#5b3a20', '#4a2d18', '#543419'][i % 3], 'matte');
      b.box(3, .08, .72, 1.5, .87, 1.5, '#6d4626', 'satin').box(2.8, .012, .02, 1.5, .84, 1.79, u.A, 'glow');
      for (const [x, c] of [[1.2, '#a8231f'], [1.38, '#d9a02a'], [1.56, '#2c6b3a'], [1.74, '#e8e3da']]) b.cyl(.016, .016, .24, x, 1.02, 1.42, BR, 'brass', { seg: 8 }).cyl(.022, .012, .13, x, 1.24, 1.44, c, 'gloss', { rx: .25, seg: 8 }); b.box(.76, .1, .12, 1.47, .95, 1.42, BR, 'brass');
      for (const [x, z] of [[.5, 1.55], [2.35, 1.6], [2.55, 1.45]]) b.cyl(.045, .038, .13, x, .95, z, '#d98a1a', 'soft', { seg: 10 }).cyl(.046, .046, .025, x, 1.08, z, '#f4ead6', 'soft', { seg: 10 });
    },
    bar_cocktail(b, u) { // backlit bottles, black marble, neon edge
      b.box(3, 2.05, .2, 1.5, 0, .1, BLK, 'satin').box(2.74, 1.1, .02, 1.5, .78, .21, '#ff8a2e', 'soft');
      for (const y of [.78, 1.16, 1.54]) { b.box(2.8, .03, .24, 1.5, y, .3, BR, 'brass'); bottles(b, .24, 2.8, y + .03, .32, 13, y * 5 | 0); } for (const x of [.12, 1.04, 1.96, 2.88]) b.box(.03, 1.14, .24, x, .78, .3, BR, 'brass');
      b.box(2.94, .86, .5, 1.5, 0, 1.5, WOOD, 'satin'); for (let i = 0; i < 24; i++) b.box(.055, .74, .03, .1 + i * .1217, .06, 1.755, '#2e1a10', 'satin');
      b.box(3, .05, .74, 1.5, .9, 1.5, MAR, 'gloss').box(3, .02, .02, 1.5, .868, 1.86, u.A, 'hot').box(2.94, .02, .02, 1.5, .02, 1.79, u.A, 'glow').box(2.9, .02, .03, 1.5, 2.05, .2, u.A, 'hot');
      b.cyl(.018, .018, 2.9, 1.5, .2 - 1.45, 1.86, BR, 'brass', { rz: Math.PI / 2, seg: 8 }).cyl(.13, .1, .16, .4, .95, 1.45, '#b9bec7', 'steel').cyl(.035, .04, .24, .4, .97, 1.45, '#0c2a18', 'gloss', { rz: .25, seg: 8 });
      for (const [x, c] of [[1.0, '#ff5a78'], [1.16, '#ffb066'], [2.4, '#7fe3c0']]) glass(b, x, .95, 1.42, c);
    },
    bar_copper(b, u) { // speakeasy: arched shelves, copper drum front, pendant lamps
      b.box(3, 2.2, .16, 1.5, 0, .08, '#0d1f18', 'satin');
      for (const x of [.52, 1.5, 2.48]) { const g = new T.Shape(); g.moveTo(-.4, 0); g.lineTo(-.4, .8); g.absarc(0, .8, .4, Math.PI, 0, true); g.lineTo(.4, 0); g.closePath(); b.add(new T.ShapeGeometry(g, 20).translate(x, .75, .17), '#ff9c4a', 'soft'); b.add(new T.TorusGeometry(.42, .03, 8, 24, Math.PI).translate(x, 1.55, .19), '#b8703c', 'brass'); for (const s of [-.42, .42]) b.box(.055, .82, .06, x + s, .74, .19, '#b8703c', 'brass'); for (const y of [.75, 1.08, 1.41]) { b.box(.8, .025, .2, x, y, .28, '#b8703c', 'brass'); bottles(b, x - .32, x + .36, y + .025, .29, 4, x * 7 + y * 9 | 0); } }
      b.box(2.9, .86, .46, 1.5, 0, 1.48, '#1a0f0a', 'satin'); for (let i = 0; i < 9; i++) b.cyl(.158, .158, .74, .18 + i * .33, .07, 1.62, '#c47a44', [1, .3, .02], { seg: 18 }); for (const y of [.05, .8]) b.box(2.98, .04, .52, 1.5, y, 1.54, '#8a4f2a', 'brass');
      b.box(3.02, .07, .8, 1.5, .88, 1.48, '#26140c', 'gloss').box(3.04, .03, .82, 1.5, .87, 1.48, '#c47a44', 'brass').box(2.9, .016, .02, 1.5, .015, 1.8, u.A, 'glow');
      for (const x of [.6, 1.5, 2.4]) b.cyl(.008, .008, .55, x, 2.05, 1.3, '#1a1a1e', 'satin', { seg: 5 }).cyl(.05, .17, .16, x, 1.92, 1.3, '#c47a44', 'brass', { seg: 20 }).ball(.055, .055, .055, x, 1.91, 1.3, u.A, 'hot', { seg: 10 }); b.box(2.3, .04, .04, 1.5, 2.58, 1.3, '#8a4f2a', 'brass'); for (const x of [.4, 2.6]) b.box(.04, .04, 1.22, x, 2.58, .7, '#8a4f2a', 'brass').box(.04, .42, .04, x, 2.18, .12, '#8a4f2a', 'brass');
      glass(b, .9, .95, 1.5, '#d9761e'); glass(b, 2.0, .95, 1.58, '#d9761e'); b.cyl(.07, .05, .2, 2.7, .95, 1.4, '#c47a44', 'brass', { seg: 14 });
    },
    bar_champagne(b, u) { // white marble, gold lattice of bottles, ice buckets
      b.box(4, 2.3, .14, 2, 0, .07, '#cfc8bd', 'gloss').box(3.6, 1.35, .02, 2, .75, .15, u.t || '#ffcf86', 'soft');
      for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const x = .37 + i * .296, y = .9 + r * .32; b.cyl(.055, .055, .02, x, y + .02, .3, '#0f2a18', 'gloss', { rx: Math.PI / 2, seg: 12 }).cyl(.026, .03, .13, x, y, .37, '#e3b04a', 'brass', { rx: Math.PI / 2, seg: 8 }); } for (let i = 0; i < 13; i++) b.box(.018, 1.36, .1, .22 + i * .296, .75, .24, '#d9a94e', 'brass'); for (let r = 0; r < 5; r++) b.box(3.6, .018, .1, 2, .75 + r * .335, .24, '#d9a94e', 'brass');
      b.box(3.75, .08, .2, 2, 2.12, .2, '#d9a94e', 'brass'); for (const x of [.1, 3.9]) b.box(.12, 2.2, .24, x, 0, .2, '#d9a94e', 'brass');
      b.box(3.9, .86, .42, 2, 0, 1.46, '#d8d2c8', 'satin'); for (let i = 0; i < 19; i++) b.cyl(.1, .1, .74, .11 + i * .21, .08, 1.68, '#ece6dc', 'satin', { seg: 12 });
      b.box(4.02, .07, .84, 2, .88, 1.48, '#f0ebe2', 'gloss').box(4.05, .03, .86, 2, .865, 1.48, '#d9a94e', 'brass').box(4, .08, .6, 2, 0, 1.52, '#d9a94e', 'brass').box(3.9, .02, .02, 2, .845, 1.88, u.A, 'glow');
      for (const x of [.75, 3.0]) { b.cyl(.17, .12, .24, x, .95, 1.42, '#e3b04a', 'brass', { seg: 22 }); for (const [d, z] of [[-.06, .2], [.07, -.18]]) b.cyl(.036, .042, .26, x + d, 1.06, 1.42, '#0f2a18', 'gloss', { rz: z, seg: 8 }).cyl(.018, .02, .12, x + d - z * .19, 1.3, 1.42, '#e3b04a', 'brass', { rz: z, seg: 7 }); }
      for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) glass(b, 1.7 + i * .15 + l * .075, .95 + l * .14, 1.46, '#ffca6a');
      for (const x of [.2, 3.8]) b.cyl(.03, .05, .42, x, .95, 1.5, '#d9a94e', 'brass', { seg: 10 }).ball(.1, .1, .1, x, 1.45, 1.5, '#ffe6b8', 'glow', { seg: 14 });
    },
    bar_ice(b, u) { // carved glowing ice
      const ice = (k, g) => [new T.Color(u.A).lerp(new T.Color('#ffffff'), k * .5).multiplyScalar(.6), [.05, .1, g * .5]], R = i => (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1, put = (w, h, d, x, y, z, i) => { const [c, f] = ice(.15 + R(i) * .45, .16 + R(i + 9) * .34); b.box(w - .02, h - .02, d, x, y + .01, z, c, f); };
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const w = 4 / 8, x = i * w - (r % 2) * w / 2, l = Math.max(0, x), e = Math.min(4, x + w); if (e - l > .05) put(e - l, .36, .18, (l + e) / 2, r * .36, .1, r * 9 + i); }
      for (let i = 0; i < 16; i++) { const h = .2 + R(i * 3) * .75 + (Math.abs(i - 7.5) > 5 ? .25 : 0), [c, f] = ice(.3 + R(i) * .5, .4); b.add(new T.CylinderGeometry(.01, .13, h, 6).translate(.13 + i * .25, 1.44 + h / 2, .1), c, f); }
      b.box(3.7, .04, .26, 2, 1.08, .3, '#cfeefa', [0, .1, .22]); bottles(b, .3, 3.8, 1.12, .32, 15, 2, 1); b.box(3.7, .03, .26, 2, .7, .3, '#cfeefa', [0, .1, .22]); bottles(b, .3, 3.8, .73, .32, 15, 5, 1);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const w = .56, x = i * w - (r % 2) * w / 2, l = Math.max(.02, x), e = Math.min(3.98, x + w); if (e - l > .05) put(e - l, .43, .5, (l + e) / 2, r * .43, 1.5, 50 + r * 9 + i); }
      b.box(4.04, .08, .8, 2, .87, 1.48, ...ice(.75, .3)).box(4, .02, .02, 2, .85, 1.87, u.A, 'hot').box(4, .025, .03, 2, .01, 1.79, u.B, 'hot');
      for (const [x, h, a] of [[3.45, .62, 0], [3.6, .4, .3], [3.3, .36, -.35], [3.5, .3, .6]]) b.add(new T.CylinderGeometry(.005, .09, h, 5).rotateZ(-a * .7).translate(x, .95 + h * .45, 1.4), ...ice(.6, .55));
      for (const x of [.6, 1.7]) { b.cyl(.15, .11, .22, x, .95, 1.42, ...ice(.8, .3), { seg: 18 }).cyl(.04, .045, .28, x, 1.05, 1.42, '#101318', 'gloss', { rz: .12, seg: 8 }).cyl(.006, .006, .12, x - .05, 1.38, 1.42, '#ffd27a', 'hot', { seg: 5 }); for (let i = 0; i < 6; i++) b.box(.008, .07, .008, x - .05 + Math.sin(i * 1.05) * .05, 1.5 + (i % 2) * .03, 1.42 + Math.cos(i * 1.05) * .05, '#ffe2a0', 'hot', { rz: Math.sin(i) * .8, rx: Math.cos(i) * .8 }); }
      glass(b, 2.4, .95, 1.5, '#bff4ff'); glass(b, 2.6, .95, 1.4, '#bff4ff');
    },
    // ----- DJ booths. The DJ stands at the middle of the back row -----
    dj(b, u) { // laptop on a folding table
      b.box(1.9, .05, .62, 1.5, .84, 1.35, '#2a2930', 'satin'); for (const x of [.65, 2.35]) for (const s of [-.28, .28]) b.cyl(.016, .016, .86, x, 0, 1.35 + s, '#6a6d76', 'steel', { rx: s * .5, seg: 6 });
      b.box(1.9, .72, .015, 1.5, .14, 1.665, '#141319', 'matte').box(1.4, .035, .012, 1.5, .62, 1.678, u.A, 'soft').box(1.0, .035, .012, 1.5, .52, 1.678, u.B, 'soft').box(.6, .035, .012, 1.5, .42, 1.678, u.A, 'soft');
      b.box(.42, .02, .28, 1.28, .89, 1.36, '#8f939c', 'steel').box(.42, .28, .015, 1.28, .9, 1.51, '#8f939c', 'steel', { rx: .25 }).box(.38, .23, .01, 1.28, .925, 1.495, '#bcd4ff', 'soft', { rx: .25 }); b.box(.5, .05, .3, 1.86, .89, 1.36, '#1b1a20', 'satin'); for (const x of [1.73, 1.99]) b.cyl(.08, .08, .02, x, .94, 1.36, '#3a3942', 'steel', { seg: 18 });
      for (const x of [.3, 2.7]) { b.cyl(.02, .02, 1.05, x, .1, 1.0, '#2a2930', 'steel', { seg: 8 }); for (let i = 0; i < 3; i++) b.cyl(.012, .012, .45, x + Math.sin(i * 2.09) * .15, -.05, 1.0 + Math.cos(i * 2.09) * .15, '#2a2930', 'steel', { rx: Math.cos(i * 2.09) * .8, rz: -Math.sin(i * 2.09) * .8, seg: 6 }); b.box(.36, .56, .32, x, 1.12, 1.0, '#16151a', 'satin').cyl(.13, .13, .02, x, 1.28, 1.165, '#2a2930', 'gloss', { rx: Math.PI / 2, seg: 20 }).cyl(.05, .05, .02, x, 1.53, 1.165, '#2a2930', 'gloss', { rx: Math.PI / 2, seg: 14 }); }
    },
    dj_vinyl(b, u) { // walnut booth, two turntables, a wall of records
      const W2 = '#4a2a16', SL = ['#7a1f1c', '#1d3a4a', '#8a6a24', '#24402a', '#5a2140', '#8d8576', '#1c1b22', '#a34a1c'];
      b.box(3, 1.95, .34, 1.5, 0, .17, '#1e110a', 'matte'); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { let x = .06 + k * .485, i = r * 7 + k * 3; const e = x + .43; while (x < e - .02) { const w = .018 + (i * 7 % 5) * .006; b.box(w, .36 + (i * 3 % 4) * .012, .3, x + w / 2, .06 + r * .465, .22, SL[i * 5 % 8], 'matte'); x += w + .004; i++; if (i % 11 === 5) x += .05; } }
      for (let r = 0; r < 5; r++) b.box(3, .035, .38, 1.5, r * .465 + .015, .19, W2, 'satin'); for (let k = 0; k < 7; k++) b.box(.035, 1.9, .38, .02 + k * .493, .02, .19, W2, 'satin'); b.box(2.9, .02, .02, 1.5, 1.93, .4, u.A, 'glow');
      b.box(1.95, .86, .56, 1.5, 0, 1.4, '#2a170c', 'satin'); for (let i = 0; i < 20; i++) b.box(.06, .8, .04, .575 + i * .0975, .03, 1.69, i % 2 ? '#6b3f20' : '#57321a', 'satin'); b.box(2.05, .05, .68, 1.5, .87, 1.4, '#6b3f20', 'gloss').box(1.9, .015, .02, 1.5, .84, 1.725, u.A, 'glow');
      for (const [x, c] of [[.95, u.A], [2.05, u.B]]) b.box(.56, .08, .46, x, .92, 1.4, '#a9adb6', 'steel').cyl(.2, .2, .02, x - .04, 1.0, 1.4, '#5a5d66', 'steel', { seg: 28 }).cyl(.185, .185, .012, x - .04, 1.02, 1.4, '#08070a', 'gloss', { seg: 28 }).cyl(.06, .06, .008, x - .04, 1.032, 1.4, c, 'soft', { seg: 16 }).cyl(.022, .022, .07, x + .21, 1.0, 1.26, '#c9ccd4', 'steel', { seg: 8 }).box(.012, .012, .24, x + .16, 1.06, 1.38, '#c9ccd4', 'steel', { ry: -.45 });
      b.box(.3, .1, .4, 1.5, .92, 1.4, '#1b1a20', 'satin'); for (let i = 0; i < 6; i++) b.cyl(.014, .014, .02, 1.42 + (i % 3) * .08, 1.02, 1.3 + (i / 3 | 0) * .12, '#e3c07a', 'brass', { seg: 8 });
      for (const x of [.24, 2.76]) { b.box(.44, 1.3, .46, x, 0, 1.3, '#57321a', 'satin').box(.38, 1.24, .02, x, .03, 1.535, '#14110f', 'matte'); for (const [y, r] of [[.34, .15], [.75, .12], [1.08, .06]]) b.cyl(r, r * .5, .03, x, y, 1.55, '#d9b36a', 'satin', { rx: Math.PI / 2, seg: 22 }).ball(r * .3, r * .3, .02, x, y + .015, 1.57, '#14110f', 'gloss'); }
    },
    dj_club(b, u) { // LED wall, twin club stacks (the screen itself is in surfaces.js)
      b.box(3, 2.2, .1, 1.5, 0, .05, BLK, 'satin').box(1.7, .92, .52, 1.5, 0, 1.42, BLK, 'gloss').box(1.74, .02, .02, 1.5, .9, 1.69, u.B, 'hot');
      for (let i = 0; i < 13; i++) { const h = .1 + .5 * Math.abs(Math.sin(i * 1.3 + 1)); b.box(.07, h, .012, .78 + i * .12, .12, 1.686, i % 2 ? u.A : u.B, 'glow'); }
      decks(b, 1.5, .92, 1.42, u); for (const x of [.33, 2.67]) stack(b, x, 1.25, 1.65, u.B);
    },
    dj_arch(b, u) { // neon tunnel of arches around a faceted booth
      b.box(3, 2.3, .08, 1.5, 0, .04, BLK, 'satin'); const mid = '#' + new T.Color(u.A).lerp(new T.Color(u.B), .5).getHexString();
      [[1.42, .14, u.A], [1.2, .3, mid], [.99, .46, u.B]].forEach(([r, z, c]) => { b.add(new T.TorusGeometry(r, .032, 8, 44, Math.PI).translate(1.5, .95, z), c, 'hot').add(new T.TorusGeometry(r + .05, .045, 6, 44, Math.PI).translate(1.5, .95, z - .05), BLK, 'gloss'); for (const s of [-1, 1]) b.cyl(.032, .032, .95, 1.5 + s * r, 0, z, c, 'hot', { seg: 8 }); });
      for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 1) / 10; b.box(.015, .5, .01, 1.5 + Math.cos(a) * .68, .7 + Math.sin(a) * .68, .09, mid, 'soft', { rz: a - Math.PI / 2 }); }
      // faceted front
      const X = [.5, 1.0, 1.5, 2.0, 2.5], P = []; for (let i = 0; i < 4; i++) { const m = (X[i] + X[i + 1]) / 2, z0 = 1.6, z1 = 1.8; P.push([[X[i], 0, z0], [X[i + 1], 0, z0], [m, .45, z1]], [[X[i + 1], 0, z0], [X[i + 1], .9, z0], [m, .45, z1]], [[X[i + 1], .9, z0], [X[i], .9, z0], [m, .45, z1]], [[X[i], .9, z0], [X[i], 0, z0], [m, .45, z1]]); }
      P.forEach((q, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.flat(), 3)); g.computeVertexNormals(); g.setIndex([0, 1, 2]); b.add(g, ['#2b2836', '#1d1b26', '#3a3648', '#24222e'][i % 4], [.7, .22, 0]); });
      for (const x of X) b.box(.018, .9, .018, x, 0, 1.61, x === 1.5 ? u.B : u.A, 'hot'); b.box(2.02, .018, .018, 1.5, .01, 1.61, u.B, 'glow').box(2, .9, .4, 1.5, 0, 1.4, BLK, 'satin').box(2.1, .04, .6, 1.5, .9, 1.36, BLK, 'gloss').box(2.12, .018, .02, 1.5, .9, 1.665, u.A, 'hot');
      decks(b, 1.5, .94, 1.36, u);
    },
    dj_halo(b, u) { // festival stage: platform, truss, ring of light, line arrays
      b.box(4, .28, 1.94, 2, 0, .98, BLK, 'gloss').box(3.96, .02, .02, 2, .24, 1.96, u.A, 'hot').box(3.96, .02, .02, 2, .03, 1.96, u.B, 'glow'); for (let i = 0; i < 9; i++) b.box(.26, .1, .012, .32 + i * .42, .1, 1.955, i % 2 ? u.A : u.B, 'soft');
      b.box(3.7, 2.1, .08, 2, .28, .06, BLK, 'satin'); const S = '#8d929c';
      for (const x of [.12, 3.88]) for (const z of [.12, 1.7]) { for (const [p, q] of [[-.07, -.07], [.07, -.07], [-.07, .07], [.07, .07]]) b.box(.022, 2.3, .022, x + p, .28, z + q, S, 'steel'); for (let i = 0; i < 9; i++) b.box(.19, .014, .014, x, .4 + i * .25, z + .07, S, 'steel', { rz: i % 2 ? .75 : -.75 }).box(.014, .014, .19, x + .07, .4 + i * .25, z, S, 'steel', { rx: i % 2 ? .75 : -.75 }); }
      for (const z of [.12, 1.7]) for (const y of [2.46, 2.6]) b.box(3.9, .024, .024, 2, y, z, S, 'steel'); for (const x of [.12, 3.88]) for (const y of [2.46, 2.6]) b.box(.024, .024, 1.6, x, y, .91, S, 'steel');
      b.ring(1.0, .05, 2, 2.42, .95, u.A, 'hot', { rx: Math.PI / 2 - .32, seg: 64 }).ring(.78, .025, 2, 2.42, .95, u.B, 'hot', { rx: Math.PI / 2 - .32, seg: 56 }).ring(1.08, .05, 2, 2.44, .95, BLK, 'gloss', { rx: Math.PI / 2 - .32, seg: 64 });
      b.box(1.9, .84, .5, 2, .28, 1.4, BLK, 'gloss'); for (let i = 0; i < 7; i++) for (let r = 0; r < 3; r++) { const x = 1.22 + i * .26 + (r % 2) * .13; if (x < 2.88) b.add(new T.CylinderGeometry(.125, .125, .02, 6).rotateX(Math.PI / 2).translate(x, .44 + r * .23, 1.66), (i + r) % 3 ? (i % 2 ? u.A : u.B) : '#d9dce6', (i + r) % 3 ? 'soft' : 'steel'); }
      b.box(1.98, .04, .6, 2, 1.12, 1.4, BLK, 'gloss').box(2, .02, .02, 2, 1.12, 1.705, u.A, 'hot'); decks(b, 2, 1.16, 1.4, u);
      for (const x of [.55, 3.45]) for (let i = 0; i < 6; i++) b.box(.5, .15, .3, x, 1.05 + i * .165, 1.25 - Math.abs(i - 3.5) * .02, '#14131a', 'satin', { rx: (2.5 - i) * -.07 }).box(.44, .012, .01, x, 1.05 + i * .165, 1.405, i % 2 ? u.A : u.B, 'soft'); for (const x of [.55, 3.45]) b.box(.62, .74, .5, x, .28, 1.25, '#0d0c10', 'satin').cyl(.23, .23, .02, x, .64, 1.505, '#26242c', 'gloss', { rx: Math.PI / 2, seg: 26 }).ring(.25, .01, x, .65, 1.51, u.B, 'glow');
    },
    // ----- dance floors: frames here, the animated top is in surfaces.js -----
    dance(b, u) { // cheap checker vinyl
      b.box(2.98, .03, 2.98, 1.5, 0, 1.5, '#0c0b0e', 'matte'); const lt = u.t ? '#' + new T.Color(u.t).multiplyScalar(.62).getHexString() : '#9a958b'; for (let i = 0; i < 36; i++) b.box(.478, .012, .478, .3 + (i % 6) * .48, .03, .3 + (i / 6 | 0) * .48, (i % 6 + (i / 6 | 0)) % 2 ? lt : '#17161b', [0, .5, 0]);
      edge(b, 3, .045, '#7d8088', 'steel');
    },
    dance_disco(b, u) { b.box(2.98, .06, 2.98, 1.5, 0, 1.5, '#050506', 'gloss'); edge(b, 3, .07, '#aeb3bd', 'steel'); edge(b, 3.03, .03, u.A, 'soft'); },
    dance_led(b, u) { b.box(2.98, .06, 2.98, 1.5, 0, 1.5, '#050506', 'gloss'); edge(b, 3, .07, u.A, 'glow'); },
    dance_mirror(b, u) { b.box(2.98, .06, 2.98, 1.5, 0, 1.5, '#020203', 'gloss'); edge(b, 3, .085, '#cfd3dc', 'steel', .07); for (const x of [.06, 2.94]) for (const z of [.06, 2.94]) b.cyl(.05, .05, .13, x, 0, z, '#cfd3dc', 'steel', { seg: 12 }).ball(.045, .03, .045, x, .14, z, u.A, 'hot', { seg: 10 }); },
    dance_gold(b, u) { b.box(3.98, .06, 3.98, 2, 0, 2, '#1a1006', 'gloss'); const g = u.t || '#e0a63c'; edge(b, 4, .1, g, [1, .22, .04], .09); edge(b, 4.04, .03, u.A, 'glow'); for (const x of [.09, 3.91]) for (const z of [.09, 3.91]) b.cyl(.07, .09, .24, x, 0, z, g, [1, .22, .04], { seg: 14 }).ball(.075, .075, .075, x, .3, z, u.A, 'glow', { seg: 12 }); },
    // ----- VIP lounges -----
    vip_rope(b, u) { // a carpet and black belt posts
      const c = dye(u, '#5a0f1a', .34), c2 = dye(u, '#a8222f', .75); b.box(2.96, .025, 2.96, 1.5, 0, 1.5, '#0c0b0e', 'matte').box(2.84, .03, 2.84, 1.5, 0, 1.5, c, 'velvet');
      for (const [x, z, h, r] of [[.86, 1.75, .8, -.32], [1.1, 1.75, .8, .32], [1.42, 1.75, .8, 0], [1.74, 1.75, .8, 0], [1.92, 1.41, .1, 0], [1.92, 1.75, .1, 0]]) b.box(h < .2 ? .36 : .1, .004, h < .2 ? .1 : h, x, .031, z, '#d9b36a', 'soft', { ry: h < .2 ? 0 : -r }); b.box(.1, .004, .42, 2.08, .031, 1.58, '#d9b36a', 'soft');
      const P = [[.1, 2.9], [.1, 1.5], [.1, .1], [1.5, .1], [2.9, .1], [2.9, 1.5]]; for (const [x, z] of P) b.cyl(.13, .14, .025, x, .02, z, BLK, 'gloss', { seg: 18 }).cyl(.026, .026, .86, x, .04, z, '#1b1a20', 'gloss', { seg: 10 }).cyl(.04, .04, .1, x, .82, z, '#8d929c', 'steel', { seg: 12 });
      for (let i = 0; i < 5; i++) { const [a, c0] = P[i], [d, e] = P[i + 1]; b.box(a === d ? .012 : 1.4, .06, a === d ? 1.4 : .012, (a + d) / 2, .83, (c0 + e) / 2, c2, 'silk'); }
    },
    vip_booth(b, u) { // curved banquette round a marble table
      const c0 = dye(u, '#2a0b3a', .24), c1 = dye(u, '#3b1250', .32), c2 = dye(u, '#4d1a66', .42); b.box(3.98, .05, 3.98, 2, 0, 2, BLK, 'gloss').box(3.8, .054, 3.8, 2, 0, 2, dye(u, '#150820', .1), 'velvet'); for (const [w, d, x, z] of [[3.98, .025, 2, 3.98], [.025, 3.98, .02, 2], [.025, 3.98, 3.98, 2], [3.98, .025, 2, .02]]) b.box(w, .05, d, x, .015, z, u.A, 'glow');
      b.pad(3.9, .3, .8, 2, .14, .52, c0).pad(3.9, .13, .6, 2, .4, .6, c2); for (const s of [0, 1]) { const x = s ? 3.48 : .52; b.pad(.8, .3, 1.1, x, .14, 1.35, c0).pad(.6, .13, 1.1, s ? 3.4 : .6, .4, 1.38, c2); }
      for (let i = 0; i < 21; i++) b.loft([[.4, .1, .07], [1.12, .1, .07], [1.24, .06, .04]], c1, 'velvet', { x: .12 + i * .188, z: .13, seg: 8 }); for (const x of [.12, 3.88]) for (let i = 0; i < 9; i++) b.loft([[.4, .07, .1], [1.12, .07, .1], [1.24, .04, .06]], c1, 'velvet', { x, z: .28 + i * .19, seg: 8 });
      b.box(3.96, .03, .06, 2, 1.24, .06, BR, 'brass').box(.06, .03, 1.86, .06, 1.24, .95, BR, 'brass').box(.06, .03, 1.86, 3.94, 1.24, .95, BR, 'brass').box(2.5, .02, .02, 2, .1, .93, u.A, 'glow');
      b.cyl(.16, .3, .5, 2, .05, 1.5, BR, 'brass', { seg: 24 }).loft([[.55, .74, .4], [.6, .78, .44], [.63, .76, .42]], MAR, 'gloss', { x: 2, z: 1.5, seg: 36 }); bucket(b, 2.0, .63, 1.46); for (const [x, z, c] of [[1.55, 1.42, '#ffca6a'], [1.72, 1.66, '#ff8aa0'], [2.35, 1.64, '#ffca6a'], [2.5, 1.42, '#bff4ff']]) glass(b, x, .63, z, c); b.ball(.035, .035, .035, 1.4, .68, 1.52, '#ffb45a', 'hot', { seg: 8 }).ball(.035, .035, .035, 2.62, .68, 1.55, '#ffb45a', 'hot', { seg: 8 });
      for (const x of [.16, 3.84]) b.cyl(.02, .02, .55, x, 1.24, .16, BR, 'brass', { seg: 8 }).ball(.13, .13, .13, x, 1.88, .16, u.B, 'glow', { seg: 14 });
      for (const [x, z, r] of [[1.0, .36, .2], [3.05, .36, -.2]]) b.pad(.4, .34, .13, x, .54, z, dye(u, '#8a5a24', .7), 'silk');
    },
    vip_sky(b, u) { // raised glass deck with railings and floating globes
      const R = .3, c0 = dye(u, '#77736c', .4), c1 = dye(u, '#928d85', .6); b.box(3.96, R - .04, 3.6, 2, 0, 1.82, '#0e0f14', 'gloss').box(3.96, .04, 3.6, 2, R - .04, 1.82, '#141a24', [.3, .08, .05]).box(3.0, .1, .36, 2, 0, 3.78, '#14151b', 'gloss').box(3.0, .02, .02, 2, .09, 3.96, u.A, 'hot');
      for (const [w, d, x, z] of [[3.96, .02, 2, 3.63], [.02, 3.6, .01, 1.82], [.02, 3.6, 3.99, 1.82], [3.96, .02, 2, .01]]) b.box(w, .03, d, x, R - .06, z, u.A, 'hot').box(w, .02, d, x, .03, z, u.B, 'glow'); for (let i = 0; i < 5; i++) b.ring(.28 + i * .2, .008, 2, R + .002, 2.1, i % 2 ? u.B : u.A, 'glow', { rx: Math.PI / 2, seg: 48 });
      // glass railing
      for (const s of [0, 1]) { const x = s ? 3.95 : .05; b.box(.03, .5, 3.4, x, R + .06, 1.8, '#3d5a74', [.2, .05, .1]).box(.05, .03, 3.5, x, R + .58, 1.8, '#cfd6e0', 'steel'); for (const z of [.1, 1.2, 2.4, 3.5]) b.box(.04, .6, .04, x, R, z, '#cfd6e0', 'steel'); } b.box(3.9, .5, .03, 2, R + .06, .05, '#3d5a74', [.2, .05, .1]).box(3.95, .03, .05, 2, R + .58, .05, '#cfd6e0', 'steel');
      const pod = (w, d, x, z) => b.pad(w, .22, d, x, R + .06, z, c0, 'wool').pad(w - .08, .14, d - .08, x, R + .27, z, c1, 'wool').box(w - .2, .02, d - .2, x, R + .03, z, u.B, 'glow'); pod(2.0, .78, 2, .54); for (const x of [.54, 3.46]) pod(.78, 2.0, x, 1.98);
      b.pad(2.0, .42, .2, 2, R + .24, .2, c1, 'wool'); for (const x of [.2, 3.8]) b.pad(.2, .42, 2.0, x, R + .24, 1.98, c1, 'wool');
      for (const x of [.5, 3.5]) { b.cyl(.3, .3, .5, x, R, .5, '#1a1c24', 'gloss', { seg: 24 }).ring(.3, .014, x, R + .5, .5, u.A, 'glow', { rx: Math.PI / 2 }); bucket(b, x, R + .5, .5); }
      for (const [x, y, z, r, k] of [[1.3, 2.35, .5, .17, 0], [2.0, 2.15, .75, .22, 1], [2.65, 2.42, .45, .14, 0], [1.75, 2.62, .35, .1, 1]]) b.ball(r, r, r, x, y, z, k ? u.A : u.B, 'glow', { seg: 16, rows: 12 }).cyl(.006, .006, 2.9 - y, x, y + r - .02, z, '#2a2b33', 'satin', { seg: 5 }); b.box(1.8, .04, .04, 2, 2.88, .5, '#8d929c', 'steel'); for (const x of [1.1, 2.9]) b.box(.04, 2.6, .04, x, R, .05, '#8d929c', 'steel').box(.04, .04, .5, x, 2.88, .28, '#8d929c', 'steel');
    },
    vip_royal(b, u) { // marble dais, gold columns, drapes, a throne and a chandelier
      const R = .2, G = u.t ? '#d9a94e' : '#e0ac48', gold = [1, .22, .03], c0 = dye(u, '#3a0a14', .26), c1 = dye(u, '#6a1022', .42), c2 = dye(u, '#8a1a2e', .55), W = '#d9d3c8';
      b.box(3.98, R - .03, 3.7, 2, 0, 1.87, W, 'gloss').box(3.7, R - .022, 3.42, 2, 0, 1.87, '#17151b', 'gloss').box(3.3, .1, .3, 2, 0, 3.83, W, 'gloss'); for (const [w, d, x, z] of [[3.98, .05, 2, 3.7], [.05, 3.7, .02, 1.87], [.05, 3.7, 3.98, 1.87], [3.3, .04, 2, 3.98]]) b.box(w, .04, d, x, z > 3.9 ? .08 : R - .05, z, G, gold); b.box(1.5, R + .004, 2.9, 2, 0, 2.17, c1, 'velvet').box(1.56, R - .006, 2.96, 2, 0, 2.17, G, gold);
      for (const x of [.16, 3.84]) for (const z of [.16, 3.5]) { b.box(.3, .12, .3, x, R - .02, z, G, gold).cyl(.075, .085, 2.1, x, R + .1, z, W, 'gloss', { seg: 14 }); for (let i = 0; i < 8; i++) b.cyl(.012, .012, 2.06, x + Math.sin(i * .785) * .08, R + .12, z + Math.cos(i * .785) * .08, G, gold, { seg: 5 }); b.cyl(.15, .08, .16, x, R + 2.16, z, G, gold, { seg: 16 }); }
      for (const z of [.16, 3.5]) b.box(3.96, .09, .1, 2, R + 2.32, z, G, gold); for (const x of [.16, 3.84]) b.box(.1, .09, 3.4, x, R + 2.32, 1.83, G, gold);
      // drapes: straight at the back, tied at the corners
      for (let i = 0; i < 17; i++) b.loft([[0, .11, .05], [1.4, .1, .035], [2.1, .11, .045]], i % 2 ? c0 : c1, 'velvet', { x: .3 + i * .212, y: R, z: .1, seg: 8 }); for (const x of [.2, 3.8]) for (let k = 0; k < 3; k++) b.loft([[0, .07, .09], [.7, .03, .035], [1.4, .08, .11, 0, .06], [2.12, .1, .16, 0, .12]], k % 2 ? c1 : c2, 'velvet', { x, y: R, z: 3.12 - k * .1, seg: 8 });
      for (let i = 0; i < 18; i++) { const t = i / 17; b.ball(.13, .1 + .02 * (i % 2), .05, .35 + t * 3.3, R + 2.26 - Math.abs(Math.sin(t * Math.PI * 3)) * .2, 3.5, i % 2 ? c1 : c2, 'velvet', { seg: 8, rows: 6 }); }
      // throne
      b.pad(1.0, .22, .8, 2, R + .14, .56, c2).pad(.86, .14, .66, 2, R + .34, .6, c2); for (const x of [1.48, 2.52]) b.box(.09, .09, .74, x, R + .62, .56, G, gold).ball(.07, .07, .07, x, R + .67, .95, G, gold, { seg: 10 }).box(.07, .5, .07, x, R + .14, .9, G, gold);
      b.loft([[.3, .46, .07], [1.15, .5, .07], [1.42, .4, .06], [1.6, .18, .05]], G, gold, { x: 2, y: R, z: .25, seg: 24 }).loft([[.4, .37, .05], [1.1, .4, .05], [1.32, .3, .05], [1.45, .1, .04]], c2, 'velvet', { x: 2, y: R, z: .31, seg: 24 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r % 2; i++) b.ball(.016, .016, .012, 1.76 + (r % 2) * .08 + i * .16, R + .72 + r * .2, .365, G, gold, { seg: 6, rows: 4 }); for (const [x, y, h] of [[2, 1.62, .15], [1.87, 1.57, .1], [2.13, 1.57, .1]]) b.cyl(.004, .035, h, x, R + y, .25, G, gold, { seg: 6 });
      // side sofas, chandelier
      for (const s of [0, 1]) { const x = s ? 3.44 : .56; b.pad(.76, .24, 2.0, x, R + .12, 1.98, c0).pad(.66, .14, 1.9, s ? 3.4 : .6, R + .34, 1.98, c2).pad(.2, .55, 2.0, s ? 3.76 : .24, R + .3, 1.98, c1).box(.05, .04, 2.0, s ? 3.8 : .2, R + .85, 1.98, G, gold); }
      b.cyl(.012, .012, .45, 2, R + 1.9, 1.85, G, gold, { seg: 6 }).box(3.7, .04, .05, 2, R + 2.34, 1.85, G, gold); for (const [r, y, n] of [[.42, 1.78, 14], [.26, 1.62, 9], [.1, 1.48, 4]]) { b.ring(r, .016, 2, R + y, 1.85, G, gold, { rx: Math.PI / 2, seg: 32 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = 2 + Math.sin(a) * r, z = 1.85 + Math.cos(a) * r; b.ball(.022, .05, .022, x, R + y - .06, z, '#fff0cf', [.1, .1, .7], { seg: 6, rows: 5 }); if (r > .4) b.ball(.02, .035, .02, x, R + y + .05, z, u.A, 'hot', { seg: 6, rows: 5 }); } }
    },
    vip(b, u) {
      b.box(3.96, .03, 3.96, 2, 0, 2, dye(u, '#1d0509', .13), 'velvet').box(3.6, .034, 3.6, 2, 0, 2, dye(u, '#3d0912', .28), 'velvet').box(3.5, .036, 3.5, 2, 0, 2, dye(u, '#2a060c', .19), 'velvet'); for (const [w, d, x, z] of [[3.98, .02, 2, .02], [3.98, .02, 2, 3.98], [.02, 3.98, .02, 2], [.02, 3.98, 3.98, 2]]) b.box(w, .045, d, x, 0, z, BR, 'brass');
      for (const [x, z] of [[.12, .12], [3.88, .12], [.12, 3.88], [3.88, 3.88], [2, .12], [.12, 2]]) b.cyl(.09, .1, .03, x, .03, z, BR, 'brass').cyl(.018, .018, .72, x, .05, z, BR, 'brass', { seg: 8 }).ball(.035, .035, .035, x, .78, z, BR, 'brass');
      const rc = dye(u, '#7d1022', .5), rope = (x0, z0, x1, z1) => { for (let i = 0; i < 12; i++) { const t = (i + .5) / 12; b.ball(x0 === x1 ? .022 : .09, .022, x0 === x1 ? .09 : .022, x0 + (x1 - x0) * t, .7 - Math.sin(t * Math.PI) * .2, z0 + (z1 - z0) * t, rc, 'velvet', { seg: 6, rows: 4 }); } }; rope(.12, .12, 2, .12); rope(2, .12, 3.88, .12); rope(.12, .12, .12, 2); rope(.12, 2, .12, 3.88);
    },
    wc(b, u) {
      b.box(1.98, 2.1, 1.72, 1, 0, .88, '#15141a', 'satin').box(2, .03, 1.76, 1, 2.1, .88, BLK, 'gloss');
      for (const x of [.52, 1.48]) { b.box(.72, 1.66, .03, x, .02, 1.75, '#08070a', 'gloss').box(.03, .3, .03, x + .24, .7, 1.79, BR, 'brass'); for (const [w, h, dx, y] of [[.76, .018, 0, 1.69], [.018, 1.69, -.38, 0], [.018, 1.69, .38, 0]]) b.box(w, h, .02, x + dx, y, 1.77, u.B, 'soft'); b.ball(.035, .035, .01, x, 1.98, 1.76, '#f0ece6', 'glow', { seg: 10 }).loft([[1.8, x < 1 ? .035 : .07, .008], [1.93, x < 1 ? .05 : .02, .008]], '#f0ece6', 'glow', { x, z: 1.76, seg: 10 }); }
    },
    // ----- sofas -----
    sofa_pallet(b, u) { // two pallets, thin cushions
      const W = ['#7a5836', '#6a4a2c', '#86643e'], c = dye(u, '#5b6068', .42), c2 = dye(u, '#a8522a', .7); for (const y of [0, .16]) { for (const z of [.18, .5, .82]) b.box(1.9, .07, .09, 1, y, z, W[1], 'matte'); for (let i = 0; i < 7; i++) b.box(1.92, .025, .1, 1, y + .07, .12 + i * .127, W[i % 3], 'matte'); }
      for (let i = 0; i < 6; i++) b.box(1.92, .085, .025, 1, .3 + i * .1, .1 - i * .012, W[(i * 2) % 3], 'matte', { rx: -.12 }); for (const x of [.15, 1, 1.85]) b.box(.08, .62, .05, x, .27, .05, W[1], 'matte', { rx: -.12 });
      for (const x of [.53, 1.47]) b.pad(.9, .12, .74, x, .31, .54, c, 'wool'); b.pad(.4, .34, .12, .36, .44, .26, c2, 'wool').pad(.34, .3, .12, 1.62, .44, .27, dye(u, '#3a3f46', .28), 'wool');
    },
    sofa_low(b, u) { // wide modular seat floating on light
      const c = dye(u, '#6f6a62', .5), c1 = dye(u, '#7d776e', .62); b.box(2.7, .1, .66, 1.5, .02, .5, BLK, 'gloss').box(2.74, .025, .02, 1.5, .09, .84, u.A, 'hot').box(.02, .025, .68, .14, .09, .5, u.A, 'glow').box(.02, .025, .68, 2.86, .09, .5, u.A, 'glow').pad(2.94, .16, .86, 1.5, .13, .5, c, 'wool');
      for (const x of [.52, 1.5, 2.48]) b.pad(.94, .17, .68, x, .28, .57, c1, 'wool').pad(.9, .34, .22, x, .42, .18, c1, 'wool'); for (const x of [.1, 2.9]) b.pad(.17, .34, .84, x, .2, .5, c, 'wool');
      b.pad(.42, .36, .14, .42, .44, .36, dye(u, '#1d1c22', .16), 'silk').pad(.36, .3, .14, 2.62, .44, .36, u.B, 'silk').pad(.3, .26, .12, 2.3, .44, .38, dye(u, '#1d1c22', .16), 'silk');
    },
    sofa_corner(b, u) { // channel-tufted velvet on a brass plinth, with its own table
      const c0 = dye(u, '#07281d', .2), c1 = dye(u, '#0c3b2a', .3), c2 = dye(u, '#125039', .42); b.box(2.9, .09, .72, 1.5, 0, .5, BR, 'brass').box(.72, .09, 1.6, .5, 0, 1.1, BR, 'brass').pad(2.94, .24, .84, 1.5, .09, .5, c0).pad(.84, .24, 1.84, .5, .09, 1.0, c0).pad(2.0, .14, .64, 1.9, .31, .56, c2).pad(.64, .14, 1.6, .56, .31, 1.06, c2);
      for (let i = 0; i < 17; i++) b.loft([[.3, .09, .08], [.86, .092, .085], [.95, .05, .05]], c1, 'velvet', { x: .1 + i * .175, z: .13, seg: 9 }); for (let i = 0; i < 10; i++) b.loft([[.3, .08, .09], [.86, .085, .092], [.95, .05, .05]], c1, 'velvet', { x: .13, z: .24 + i * .175, seg: 9 });
      b.pad(.2, .4, .82, 2.88, .12, .5, c1).pad(.82, .4, .2, .5, .12, 1.88, c1).box(2.7, .015, .02, 1.6, .075, .87, u.A, 'glow').pad(.4, .34, .13, 1.15, .45, .32, dye(u, '#a8762a', .8), 'silk').pad(.34, .3, .13, 2.55, .45, .32, dye(u, '#d8cfc0', 1), 'silk');
      b.cyl(.03, .03, .34, 2.05, .02, 1.45, BR, 'brass', { seg: 10 }).cyl(.26, .28, .025, 2.05, 0, 1.45, BR, 'brass', { seg: 26 }).cyl(.44, .44, .035, 2.05, .36, 1.45, MAR, 'gloss', { seg: 32 }).ring(.44, .012, 2.05, .378, 1.45, BR, 'brass', { rx: Math.PI / 2 }); glass(b, 1.85, .395, 1.36, '#ffca6a'); glass(b, 2.2, .395, 1.6, '#ff8aa0'); b.ball(.035, .035, .035, 2.1, .43, 1.35, '#ffb45a', 'hot', { seg: 8 });
    },
    sofa_shell(b, u) { // scallop of velvet petals edged in gold
      const c1 = dye(u, '#4a1020', .34), c2 = dye(u, '#661a2c', .48), G = '#e0ac48', gold = [1, .22, .03]; for (const [x, z] of [[.4, .22], [2.6, .22], [.55, .82], [2.45, .82]]) b.cyl(.028, .014, .2, x, 0, z, G, gold, { seg: 8 });
      b.loft([[.18, 1.2, .34], [.24, 1.34, .4], [.36, 1.36, .41], [.4, 1.3, .38]], c1, 'velvet', { x: 1.5, z: .53, seg: 36, sq: .7 }).loft([[.38, 1.22, .34], [.46, 1.26, .36], [.52, 1.16, .3]], c2, 'velvet', { x: 1.5, z: .56, seg: 36, sq: .7 }).loft([[.17, 1.27, .37], [.2, 1.3, .39], [.22, 1.27, .37]], G, gold, { x: 1.5, z: .53, seg: 36, sq: .7 });
      for (let i = 0; i < 9; i++) { const a = (i - 4) * .34, sx = Math.sin(a), cy = Math.cos(a), r = .62 + .1 * cy, x = 1.5 + sx * .82, y = .42 + cy * .42; b.ball(.175, r * .72, .1, x, y, .17 + Math.abs(sx) * .1, i % 2 ? c1 : c2, 'velvet', { rz: -a, seg: 12, rows: 10 }).ball(.19, r * .75, .07, x, y, .13 + Math.abs(sx) * .1, G, gold, { rz: -a, seg: 14, rows: 10 }); }
      for (const x of [.34, 2.66]) b.cyl(.09, .09, .5, x, .48, .32, c1, 'velvet', { rx: Math.PI / 2, seg: 14 }).cyl(.05, .05, .02, x, .73 - .02, .58, G, gold, { rx: Math.PI / 2, seg: 14 });
    },
    // ----- tables -----
    table_barrel(b) { b.loft([[0, .25, .25], [.2, .3, .3], [.42, .32, .32], [.64, .3, .3], [.84, .25, .25]], '#5c3b20', 'matte', { x: .5, z: .5, seg: 18 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; b.box(.008, .26, .008, .5 + Math.sin(a) * .312, .29, .5 + Math.cos(a) * .312, '#2f1c0e', 'matte'); } for (const [y, r] of [[.07, .272], [.24, .31], [.58, .312], [.76, .272]]) b.cyl(r, r, .045, .5, y, .5, '#6d7078', 'steel', { seg: 20 }); b.cyl(.35, .35, .035, .5, .84, .5, '#7a5430', 'satin', { seg: 22 }); for (const [x, z] of [[.36, .42], [.62, .36], [.58, .66]]) b.cyl(.042, .036, .12, x, .875, z, '#d98a1a', 'soft', { seg: 10 }).cyl(.043, .043, .022, x, .995, z, '#f4ead6', 'soft', { seg: 10 }); b.cyl(.06, .06, .008, .4, .876, .62, '#d9d2c2', 'matte', { seg: 14 }); },
    table_led(b, u) { // lit cube
      b.box(.56, .05, .56, .5, 0, .5, BLK, 'gloss').add(loft([[0, .27, .27], [.03, .3, .3], [.67, .3, .3], [.7, .27, .27]], 28, .28).translate(.5, .06, .5), u.A, [0, .25, .45]).box(.66, .03, .66, .5, .78, .5, '#0c0c10', 'gloss').box(.68, .012, .68, .5, .77, .5, '#cfd6e0', 'steel');
      glass(b, .36, .81, .4, '#bff4ff'); glass(b, .64, .81, .44, '#ff8aa0'); glass(b, .5, .81, .68, '#ffca6a');
    },
    table_fire(b, u) { // black stone drum, copper rim, open flame (the flame moves, see surfaces.js)
      b.loft([[0, .26, .26], [.06, .28, .28], [.5, .2, .2], [.74, .36, .36], [.84, .4, .4], [.87, .4, .4]], '#17161b', 'gloss', { x: .5, z: .5, seg: 30 }).ring(.4, .02, .5, .86, .5, '#c47a44', 'brass', { rx: Math.PI / 2 }).cyl(.17, .14, .05, .5, .86, .5, '#c47a44', 'brass', { seg: 24 }).ring(.29, .012, .5, .06, .5, u.A, 'glow', { rx: Math.PI / 2 }); for (let i = 0; i < 9; i++) b.ball(.035, .025, .03, .5 + Math.sin(i * 2.4) * .1, .915, .5 + Math.cos(i * 2.4) * .1, i % 3 ? '#1a1412' : u.A, i % 3 ? 'matte' : 'glow', { seg: 6, rows: 4 }); for (const [x, z] of [[.24, .4], [.76, .42], [.52, .8]]) glass(b, x, .87, z, '#ffca6a');
    },
    table_crystal(b, u) { // cut crystal under a gold top
      const cr = (k, g) => ['#' + new T.Color(u.A).lerp(new T.Color('#ffffff'), k).multiplyScalar(.8).getHexString(), [.15, .05, g]], G = '#e0ac48', gold = [1, .2, .04], facet = (r1, r2, h, x, y, z, k, g, o = {}) => { let q = new T.CylinderGeometry(r1, r2, h, 6).toNonIndexed(); if (o.rz) q.rotateZ(o.rz); if (o.rx) q.rotateX(o.rx); q.translate(x, y + h / 2, z); q.computeVertexNormals(); b.add(q, ...cr(k, g)); };
      b.cyl(.27, .3, .04, .5, 0, .5, G, gold, { seg: 28 }); facet(.05, .21, .42, .5, .04, .5, .35, .4); facet(.27, .05, .4, .5, .44, .5, .55, .28); for (let i = 0; i < 6; i++) { const a = i * 1.047; facet(.004, .055, .26 + (i % 3) * .1, .5 + Math.sin(a) * .18, .03, .5 + Math.cos(a) * .18, .2 + (i % 3) * .2, .5, { rz: -Math.sin(a) * .35, rx: Math.cos(a) * .35 }); }
      b.cyl(.39, .39, .035, .5, .85, .5, G, gold, { seg: 36 }).cyl(.35, .35, .01, .5, .885, .5, '#f3eee4', 'gloss', { seg: 32 }); bucket(b, .5, .895, .46, 1); for (const [x, z] of [[.26, .58], [.42, .76], [.72, .66]]) glass(b, x, .895, z, '#ffca6a');
    },
    // ----- plants -----
    plant_fern(b, u) { b.loft([[0, .15, .15], [.24, .2, .2], [.25, .22, .22], [.31, .22, .22], [.31, .18, .18]], dye(u, '#8a4a2c', .55), 'matte', { x: .5, z: .5, seg: 18 }); for (let i = 0; i < 20; i++) { const a = i * 2.4, k = .34 + (i % 4) * .07, up = .5 + (i % 5) * .16; for (let j = 0; j < 3; j++) { const t = (j + .5) / 3; b.add(new T.SphereGeometry(1, 5, 4).scale(.05 * (1 - t * .5), .012, k * .24).rotateX(-1.25 + t * 1.5 * (1 - up * .4)).translate(0, .3 + Math.sin(t * 2) * k * up, .05 + t * k).rotateY(a).translate(.5, 0, .5), i % 3 ? '#24592c' : '#357a3a', 'satin'); } } },
    plant_monstera(b, u) { const W = dye(u, '#d6d0c4', .8); b.loft([[0, .2, .2], [.06, .24, .24], [.42, .29, .29], [.46, .28, .28], [.46, .24, .24]], W, 'satin', { x: .5, z: .5, seg: 28 }); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; b.cyl(.018, .015, .36, .5 + Math.sin(a) * .265, .06, .5 + Math.cos(a) * .265, W, 'satin', { seg: 5 }); } b.cyl(.24, .24, .02, .5, .43, .5, '#1a120c', 'matte', { seg: 20 });
      for (let i = 0; i < 16; i++) { const a = i * 2.4, h = .3 + (i * 5 % 16) * .075, r = .2 + (i % 4) * .08 + (h < .7 ? .08 : 0), x = .5 + Math.sin(a) * r, z = .5 + Math.cos(a) * r, L = Math.hypot(r, h), s = .25 + (i % 3) * .04; b.add(new T.CylinderGeometry(.009, .014, L, 5).translate(0, L / 2, 0).rotateX(Math.atan2(r, h)).rotateY(a).translate(.5, .43, .5), '#2c5a2e', 'satin');
        const f = new T.Shape(); f.moveTo(0, -.55); f.bezierCurveTo(-.5, -1.0, -1.15, -.35, -.9, .2); f.lineTo(-.45, .12); f.lineTo(-.72, .55); f.lineTo(-.28, .4); f.lineTo(0, 1.15); f.lineTo(.28, .4); f.lineTo(.72, .55); f.lineTo(.45, .12); f.lineTo(.9, .2); f.bezierCurveTo(1.15, -.35, .5, -1.0, 0, -.55); const lf = new T.ExtrudeGeometry(f, { depth: .05, bevelEnabled: false, curveSegments: 5 }).scale(s, s, s).rotateX(1.05 + (i % 3) * .16).rotateY(a).translate(x, .43 + h, z); b.add(lf, ['#1f5c33', '#2a7040', '#184a2a'][i % 3], [.05, .32, .03]); } },
    plant_cactus(b, u) { // dark body with lit ribs
      b.loft([[0, .22, .22], [.3, .28, .28], [.33, .27, .27]], BLK, 'gloss', { x: .5, z: .5, seg: 24 }).ring(.275, .013, .5, .3, .5, u.B, 'glow', { rx: Math.PI / 2 }).cyl(.25, .25, .02, .5, .315, .5, '#3a3430', 'matte', { seg: 20 });
      const stalk = (x, y, z, r, h, n) => { b.loft([[0, r * .8, r * .8], [r * .6, r, r], [h - r, r, r], [h - r * .4, r * .8, r * .8], [h, r * .25, r * .25]], '#0b2a1c', 'satin', { x, y, z, seg: 14 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283, sx = Math.sin(a), cz = Math.cos(a); b.cyl(.012, .012, h - r * 1.1, x + sx * r * 1.03, y + r * .4, z + cz * r * 1.03, u.A, 'hot', { seg: 5 }); b.add(new T.TorusGeometry(r * .82, .011, 5, 8, Math.PI / 2).rotateY(-Math.PI / 2 + a).scale(1, .85, 1).translate(x + sx * r * .2, y + h - r * .72, z + cz * r * .2), u.A, 'hot'); } };
      stalk(.5, .32, .5, .15, 1.35, 7); for (const [s, y, h, r] of [[-1, .85, .52, .085], [1, 1.05, .46, .08]]) { b.cyl(r * .9, r * .9, .24, .5 + s * .22, y - .1, .5, '#0b2a1c', 'satin', { rz: Math.PI / 2, seg: 10 }); stalk(.5 + s * .34, y - .04, .5, r, h, 5); } for (let i = 0; i < 6; i++) b.ball(.05, .02, .03, .5 + Math.sin(i * 1.047) * .05, 1.7, .5 + Math.cos(i * 1.047) * .05, u.B, 'glow', { ry: i * 1.047 + 1.57, rz: .5, seg: 6, rows: 4 });
    },
    plant_blossom(b, u) { // black trunk, a cloud of glowing petals
      const hi = '#' + new T.Color(u.A).lerp(new T.Color('#ffffff'), .45).getHexString(), lo = '#' + new T.Color(u.A).multiplyScalar(.7).getHexString(); b.box(.84, .3, .84, .5, 0, .5, BLK, 'gloss').box(.86, .02, .86, .5, .27, .5, u.A, 'glow').box(.76, .02, .76, .5, .3, .5, '#17120e', 'matte');
      const br = (x0, y0, z0, x1, y1, z1, r) => { const d = new T.Vector3(x1 - x0, y1 - y0, z1 - z0), L = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); b.add(new T.CylinderGeometry(r * .65, r, L, 7).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), '#2a1c1a', 'satin'); };
      br(.5, .3, .5, .58, .75, .46, .075); br(.58, .72, .46, .46, 1.2, .52, .055); br(.46, 1.18, .52, .3, 1.65, .42, .035); br(.46, 1.18, .52, .74, 1.6, .62, .035); br(.55, .95, .48, .88, 1.32, .3, .03); br(.47, 1.15, .52, .42, 1.75, .78, .03);
      const B = [[.3, 1.82, .36, .3], [.74, 1.78, .62, .32], [.92, 1.48, .26, .22], [.42, 1.9, .84, .26], [.5, 2.05, .54, .3]]; let n = 0; for (const [x, y, z, r] of B) for (let i = 0; i < 26; i++, n++) { const a = i * 2.4, h = 1 - 2 * (i + .5) / 26, q = Math.sqrt(1 - h * h), k = r * (.8 + (n * 7 % 5) * .07), s = .055 + (n % 3) * .016; b.ball(s, s * .7, s, x + Math.sin(a) * q * k, y + h * k * .72, z + Math.cos(a) * q * k, [u.A, hi, lo][n % 3], [0, .7, .2 + (n % 4) * .14], { seg: 5, rows: 4 }); }
      for (let i = 0; i < 12; i++) b.ball(.03, .008, .022, .5 + Math.sin(i * 2.4) * (.15 + i * .02), .325, .5 + Math.cos(i * 2.4) * (.15 + i * .02), hi, 'soft', { seg: 5, rows: 3 }); for (const [x, y, z] of [[.1, 1.1, .5], [.95, .9, .75], [.7, 1.2, .95]]) b.ball(.022, .008, .018, x, y, z, hi, 'glow', { seg: 5, rows: 3 });
    },
    sofa(b, u) {
      const c0 = dye(u, '#2e0710', .2), c1 = dye(u, '#3a0914', .27), c2 = dye(u, '#4a0d1a', .36);
      b.pad(1.92, .2, .82, 1, .14, .5, c0).pad(1.92, .62, .24, 1, .2, .14, c1).pad(.22, .42, .8, .13, .18, .52, c1).pad(.22, .42, .8, 1.87, .18, .52, c1).pad(.76, .13, .58, .61, .32, .55, c2).pad(.76, .13, .58, 1.39, .32, .55, c2);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) b.ball(.012, .012, .008, .26 + i * .185 + r * .09, .55 + r * .13, .265, BR, 'brass', { seg: 5, rows: 4 }); for (const [x, z] of [[.14, .14], [1.86, .14], [.14, .86], [1.86, .86]]) b.cyl(.025, .015, .14, x, 0, z, BR, 'brass', { seg: 8 }); b.box(1.7, .01, .6, 1, .1, .5, u.A, 'soft');
    },
    table(b) { b.cyl(.24, .26, .025, .5, 0, .5, BR, 'brass', { seg: 24 }).cyl(.022, .022, .84, .5, .02, .5, BR, 'brass', { seg: 10 }).cyl(.34, .34, .035, .5, .86, .5, MAR, 'gloss', { seg: 28 }).cyl(.035, .03, .07, .46, .895, .5, '#ff9a3c', 'glow', { seg: 10 }).cyl(.028, .02, .09, .64, .895, .42, '#c9642a', 'soft', { seg: 8 }).cyl(.028, .02, .09, .55, .895, .68, '#8a1626', 'soft', { seg: 8 }); },
    plant(b, u) { b.loft([[0, .2, .2], [.42, .27, .27], [.44, .25, .25]], BLK, 'gloss', { x: .5, z: .5, seg: 20 }).ring(.25, .012, .5, .44, .5, u.B, 'glow', { rx: Math.PI / 2 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, k = .45 + (i % 4) * .14, g = new T.SphereGeometry(1, 6, 6).scale(.075, k * .62, .014).translate(0, k * .55, 0).rotateX(.25 + (i % 3) * .24).rotateY(a).translate(.5, .42, .5); b.add(g, i % 2 ? '#0d3320' : '#154a2c', 'satin'); } },
    speaker(b, u) { b.box(.8, .62, .7, .5, 0, .5, '#0b0a0d', 'satin').box(.72, 1.15, .6, .5, .65, .5, '#0d0c10', 'satin'); for (const [y, r] of [[.31, .24], [.98, .2], [1.42, .2], [1.7, .06]]) b.cyl(r, r, .02, .5, y - .01, y < .5 ? .855 : .805, '#1c1b21', 'gloss', { rx: Math.PI / 2, seg: 24 }).ball(r * .38, r * .38, .04, .5, y, y < .5 ? .865 : .815, '#2a2930', 'satin').ring(r + .012, .006, .5, y, y < .5 ? .86 : .81, u.A, y > .5 && y < 1.6 ? 'glow' : 'soft'); },
    speaker_line(b, u) {
      b.box(.86, .56, .78, .5, 0, .48, '#0b0a0d', 'satin').cyl(.24, .24, .02, .5, .27, .875, '#1c1b21', 'gloss', { rx: Math.PI / 2, seg: 26 }).ring(.255, .01, .5, .28, .885, u.A, 'glow').box(.1, 1.75, .1, .5, .56, .16, '#8d929c', 'steel').box(.12, .04, .5, .5, 2.28, .36, '#8d929c', 'steel');
      for (let i = 0; i < 8; i++) { const a = (i - 6) * .075, z = .5 - Math.pow((7 - i) / 7, 2) * .12; b.box(.82, .185, .36, .5, .68 + i * .197, z, '#121117', 'satin', { rx: -a }).box(.76, .014, .012, .5, .765 + i * .197, z + .184, i % 2 ? u.A : u.B, 'glow', { rx: -a }); for (const s of [-.24, .24]) b.cyl(.062, .062, .012, .5 + s, .77 + i * .197, z + .183, '#2a2930', 'gloss', { rx: Math.PI / 2 - a, seg: 14 }); }
    },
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
  // The two glow colours of a piece: its own tint, the design's colours, or the club's lights.
  const OWN = { bar: ['#ffb066', '#ff8a2e'], bar_copper: ['#ffa552', '#ff7a1a'], bar_champagne: ['#ffd58a', '#fff0d0'], bar_ice: ['#6fdcff', '#3f8fff'], dj_vinyl: ['#ff9a4a', '#ffd08a'], dance_gold: ['#ffab2e', '#ff5a1a'], vip_royal: ['#ffd58a', '#ffb052'], sofa_pallet: ['#a8522a', '#5b6068'], sofa_corner: ['#ffc46a', '#1f8a60'], sofa_shell: ['#ffb08a', '#e0ac48'], table_fire: ['#ff5a14', '#ffc04a'], table_crystal: ['#9fd8ff', '#ffd58a'], plant_fern: ['#8a4a2c', '#357a3a'], plant_monstera: ['#d6d0c4', '#2a7040'], plant_cactus: ['#1fe08a', '#ff3fa0'], plant_blossom: ['#ff5fa8', '#ffc0da'] };
  function accent(id, c, light) { const t = c ? D.TINTS[c][1] : ''; if (t) return { A: t, B: '#' + new T.Color(t).offsetHSL(.09, 0, .06).getHexString(), t }; const o = OWN[id] || light; return { A: o[0], B: o[1], t: '' }; }
  function furniture(id, u, mat) {
    const it = ITEMS[id], b = new Builder(); M[id](b, u || accent(id, 0, ['#ff1f3d', '#2f6bff'])); const m = b.build(mat); m.geometry.translate(-it.w / 2, 0, -it.d / 2);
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
    style(b) { b.cyl(.62, .52, .95, 0, 0, 0, '#c9ccd4', 'steel', { seg: 28 }).ring(.63, .04, 0, .95, 0, '#eef0f5', 'steel', { rx: Math.PI / 2 }).cyl(.6, .6, .03, 0, .93, 0, '#ff2f6a', [0, .25, .5], { seg: 28 }).loft([[0, .02, .01], [.1, .1, .03], [.5, .12, .03], [.56, .12, .03]], '#ff2f6a', [0, .25, .5], { x: .16, y: .4, z: .59 }).loft([[0, .02, .01], [.08, .08, .03], [.26, .09, .03]], '#ff2f6a', [0, .25, .5], { x: -.14, y: .7, z: .6 }); b.add(new T.TorusGeometry(.66, .025, 6, 24, Math.PI).rotateX(-.75).translate(0, .95, 0), '#eef0f5', 'steel').box(.34, .5, .1, .3, .75, -.05, '#3f86ff', [0, .3, .35], { rz: -.5 }).box(.36, .16, .14, .53, 1.12, -.05, '#e3b458', 'brass', { rz: -.5 }).cyl(.05, .07, .75, .76, 1.22, -.05, '#7a3a1c', 'satin', { rz: -.5 }); },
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
  root.Models = { Builder, person, pose, furniture, accent, material, environment, car, iconModel, ICONS: Object.keys(ICONS), RIM, SOLID, GLASS, FR };
})(this);
