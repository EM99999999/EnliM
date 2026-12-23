// Low-poly 3D models, built from coloured primitives merged into one or two meshes each.
(function (root) {
  const T = THREE, { ITEMS, SKINS } = D;
  const LIT = new T.MeshLambertMaterial({ vertexColors: true }), GLOW = new T.MeshBasicMaterial({ vertexColors: true });
  const col = new T.Color();

  class Builder {
    constructor() { this.parts = { lit: [], glow: [] }; }
    add(geo, color, x, y, z, o = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
      g.translate(x, y, z); this.parts[o.glow ? 'glow' : 'lit'].push([g, color]); return this;
    }
    box(w, h, d, x, y, z, c, o) { return this.add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, o); }
    cyl(a, b, h, x, y, z, c, o = {}) { return this.add(new T.CylinderGeometry(a, b, h, o.seg || 12), c, x, y + h / 2, z, o); }
    ball(r, x, y, z, c, o = {}) { const g = new T.SphereGeometry(r, o.seg || 12, 8); if (o.s) g.scale(...o.s); return this.add(g, c, x, y, z, o); }
    build(mats = {}) {
      const group = new T.Group();
      for (const k of ['lit', 'glow']) {
        const list = this.parts[k]; if (!list.length) continue;
        const n = list.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let i = 0;
        for (const [g, c] of list) {
          P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); col.set(c);
          for (let j = 0; j < g.attributes.position.count; j++) C.set([col.r, col.g, col.b], (i + j) * 3);
          i += g.attributes.position.count; g.dispose();
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3));
        const m = new T.Mesh(geo, mats[k] || (k === 'lit' ? LIT : GLOW)); m.castShadow = k === 'lit'; m.receiveShadow = k === 'lit'; group.add(m);
      }
      return group;
    }
  }

  // ---------- people ----------
  function person(look) {
    const skin = SKINS[look.skin] || SKINS[2], g = new T.Group(), b = new Builder(), h = look.hair;
    b.cyl(.15, .19, .42, 0, .36, 0, look.top).ball(.235, 0, .98, 0, skin, { s: [1, 1.05, .95] }).cyl(.07, .07, .08, 0, .75, 0, skin);
    if (look.acc !== 'shades') b.ball(.032, -.085, 1, .205, '#1a1016', { seg: 6 }).ball(.032, .085, 1, .205, '#1a1016', { seg: 6 });
    b.box(.09, .02, .03, 0, .87, .205, '#9c3b3f');
    if (h && look.hs !== 'bald') {
      if (look.hs === 'afro') b.ball(.34, 0, 1.12, -.07, h);
      else if (look.hs === 'mohawk') for (let i = 0; i < 5; i++) b.box(.07, .2, .12, 0, 1.12 - Math.abs(i - 1.5) * .03, .14 - i * .09, h);
      else {
        b.ball(.25, 0, 1.05, -.035, h, { s: [1.02, .92, 1] });
        if (look.hs === 'quiff') b.ball(.13, 0, 1.24, .13, h, { s: [1.3, .9, 1] });
        if (look.hs === 'bob') b.box(.5, .24, .3, 0, .82, -.09, h);
        if (look.hs === 'long') b.box(.46, .52, .16, 0, .54, -.17, h);
      }
    }
    if (look.acc === 'shades') b.box(.17, .09, .05, -.1, .96, .2, '#120a10').box(.17, .09, .05, .1, .96, .2, '#120a10').box(.08, .025, .04, 0, 1, .215, '#120a10');
    if (look.acc === 'crown') { b.cyl(.2, .18, .09, 0, 1.2, 0, '#ffd23f'); for (let i = 0; i < 6; i++) b.cyl(0, .05, .12, Math.sin(i * 1.047) * .17, 1.28, Math.cos(i * 1.047) * .17, '#ffd23f', { seg: 4 }); }
    if (look.acc === 'hat') b.cyl(.33, .33, .04, 0, 1.16, 0, '#1c1420').cyl(.18, .2, .18, 0, 1.19, 0, '#1c1420').cyl(.205, .205, .05, 0, 1.2, 0, '#ff5a5f');
    if (look.acc === 'bow') b.box(.17, .15, .07, -.11, 1.22, .05, '#ff5a5f', { rz: .3 }).box(.17, .15, .07, .11, 1.22, .05, '#ff5a5f', { rz: -.3 }).ball(.05, 0, 1.3, .06, '#ffd23f');
    const body = b.build(); g.add(body);
    const limb = (c, end, len, w, x, y) => { const m = new Builder().box(w, len, w, 0, -len, 0, c).box(w * 1.15, .07, w * 1.4, 0, -len - .03, w * .2, end).build(); m.position.set(x, y, 0); g.add(m); return m; };
    g.userData = { body, legs: [limb(look.bot, '#1a1016', .34, .12, -.085, .38), limb(look.bot, '#1a1016', .34, .12, .085, .38)], arms: [limb(look.top, skin, .3, .085, -.215, .74), limb(look.top, skin, .3, .085, .215, .74)] };
    return g;
  }

  // ---------- furniture: local coordinates 0..w by 0..d, front faces +z ----------
  const WOOD = '#6e3a2b', GOLD = '#f0b93a', CREAM = '#fbeedd', BOT = ['#ff5a5f', '#ffd23f', '#2ec4b6', '#ff8c42', '#8bc34a', '#e8447a'];
  const M = {
    bar(b, u) {
      b.box(3, 1.5, .22, 1.5, 0, .12, '#4a2030').box(2.8, .06, .3, 1.5, .62, .2, GOLD).box(2.8, .06, .3, 1.5, 1.1, .2, GOLD);
      for (let i = 0; i < 6 + u.bar * 2; i++) { const x = .25 + (i % 8) * .36, y = i < 8 ? .68 : 1.16; b.cyl(.05, .06, .22, x, y, .22, BOT[i % 6], { glow: true, seg: 6 }).cyl(.02, .02, .1, x, y + .22, .22, CREAM, { seg: 5 }); }
      b.box(3, .86, .6, 1.5, 0, 1.5, '#b23a48').box(3.04, .09, .78, 1.5, .86, 1.5, CREAM).box(3.02, .05, .03, 1.5, .7, 1.82, u.bar > 2 ? '#2ec4b6' : GOLD, { glow: true }).box(3.02, .05, .03, 1.5, .12, 1.82, u.bar > 3 ? '#ffd23f' : GOLD, { glow: true });
      for (let i = 0; i < 6; i++) b.box(.38, .42, .03, .27 + i * .49, .22, 1.81, '#8c2838');
      b.cyl(.05, .05, .3, 2.75, .95, 1.4, GOLD).box(.16, .05, .05, 2.75, 1.22, 1.46, GOLD);
    },
    dj(b, u) {
      b.box(1.7, .85, .55, 1.5, 0, 1.4, '#1f1720').box(1.75, .06, .65, 1.5, .85, 1.4, '#3b2c3a');
      for (let i = 0; i < 7; i++) b.box(.16, .12 + .09 * ((i * 5) % 6), .02, .9 + i * .2, .12, 1.69, BOT[i % 3], { glow: true });
      for (const x of [1.05, 1.95]) b.cyl(.2, .2, .04, x, .91, 1.4, '#0f0b10', { seg: 18 }).cyl(.07, .07, .05, x, .91, 1.4, '#ff5a5f', { glow: true });
      b.box(.24, .05, .36, 1.5, .91, 1.4, '#d9ccd2');
      for (const x of [.32, 2.68]) { b.box(.58, 1.5 + u.sound * .12, .6, x, 0, 1.2, '#1b141b'); for (const y of [.35, .95]) b.cyl(.2, .2, .04, x, y, 1.5, '#4a3b46', { rx: Math.PI / 2 }).ball(.09, x, y + .02, 1.52, u.sound > 2 ? '#2ec4b6' : '#ffd23f', { glow: true }); }
    },
    dance(b) { b.box(2.98, .07, 2.98, 1.5, 0, 1.5, '#251a22'); },
    vip(b) { b.box(3.94, .04, 3.94, 2, 0, 2, GOLD).box(3.7, .05, 3.7, 2, 0, 2, '#8f1230').box(2.6, .055, 2.6, 2, 0, 2, '#a8203f'); for (const [x, z] of [[.1, .1], [3.9, .1], [.1, 3.9], [3.9, 3.9]]) b.cyl(.04, .05, .7, x, 0, z, GOLD).ball(.09, x, .75, z, GOLD); },
    wc(b) {
      b.box(1.96, 1.75, 1.7, 1, 0, .9, '#2a8f8a').box(2, .1, 1.8, 1, 1.75, .9, CREAM);
      for (const x of [.52, 1.48]) b.box(.74, 1.35, .05, x, .05, 1.76, CREAM).box(.6, 1.2, .05, x, .1, 1.78, '#ff8c42').ball(.05, x + .2, .7, 1.83, GOLD);
      b.box(.8, .3, .06, 1, 1.42, 1.79, '#fff8ea', { glow: true }).box(.08, .18, .03, .82, 1.48, 1.83, '#3b82c4', { glow: true }).box(.08, .18, .03, 1.18, 1.48, 1.83, '#e8447a', { glow: true });
    },
    sofa(b) { b.box(1.9, .34, .8, 1, .06, .5, '#d8324a').box(1.9, .72, .22, 1, .06, .14, '#b3233a').box(.2, .52, .8, .1, .06, .5, '#b3233a').box(.2, .52, .8, 1.9, .06, .5, '#b3233a').box(.72, .08, .55, .62, .39, .53, '#f0566b').box(.72, .08, .55, 1.38, .39, .53, '#f0566b'); },
    table(b) { b.cyl(.24, .28, .05, .5, 0, .5, GOLD).cyl(.05, .05, .7, .5, .04, .5, GOLD).cyl(.36, .36, .06, .5, .72, .5, CREAM, { seg: 18 }).cyl(.06, .03, .16, .6, .78, .45, '#ff5a5f', { glow: true }).ball(.05, .38, .83, .6, '#ffd23f', { glow: true }); },
    plant(b) { b.cyl(.27, .2, .36, .5, 0, .5, '#f7f2ea').cyl(.05, .07, .7, .5, .3, .5, WOOD); for (let i = 0; i < 8; i++) { const a = i * .785, y = 1.08 + (i % 2) * .16; b.ball(.36, .5 + Math.sin(a) * .28, y, .5 + Math.cos(a) * .28, i % 2 ? '#3f9b57' : '#2c7a48', { s: [.32, .14, 1], ry: a, seg: 7 }); } },
    speaker(b) { b.box(.76, 1.7, .66, .5, 0, .5, '#1b141b'); for (const [y, r] of [[.42, .27], [1.02, .21], [1.45, .1]]) b.cyl(r, r, .05, .5, y, .84, '#55434f', { rx: Math.PI / 2 }).ball(r * .4, .5, y + .02, .87, '#ff5a5f', { glow: true }); },
    lamp(b) { b.cyl(.2, .24, .08, .5, 0, .5, GOLD).cyl(.03, .03, 1.1, .5, .05, .5, GOLD).ball(.27, .5, 1.35, .5, '#ffe9a8', { glow: true }); },
    ball(b) { b.cyl(.012, .012, 1.1, .5, 2.75, .5, '#cbbcc4'); const c = ['#ffffff', '#ffd9e0', '#b9fff6', '#ffeaa0']; for (let i = 0; i < 9; i++) for (let j = 0; j < 16; j++) { const p = (i + .5) / 9 * Math.PI, a = j / 16 * 6.283; b.box(.13, .1, .13, .5 + Math.sin(p) * Math.sin(a) * .36, 2.33 + Math.cos(p) * .36, .5 + Math.sin(p) * Math.cos(a) * .36, c[(i * 3 + j * 5) % 4], { glow: (i + j) % 2 === 0 }); } },
    neon(b) { b.box(1.7, .12, .4, 1, 0, .5, '#251a22').box(.06, .5, .06, 1, .1, .5, GOLD); for (let i = 0; i < 30; i++) { const t = i / 30 * 6.283, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); b.ball(.065, 1 + x * .045, 1.35 + y * .045, .5, '#ff4f7b', { glow: true, seg: 6 }); } },
    flamingo(b) { const P = '#ff6f91'; b.cyl(.3, .34, .08, .5, 0, .5, GOLD).cyl(.025, .025, .7, .45, .06, .5, '#ff9db4').cyl(.025, .025, .7, .57, .06, .5, '#ff9db4').ball(.27, .5, .95, .44, P, { s: [.8, .8, 1.2] }); for (let i = 0; i < 8; i++) b.ball(.075, .5, 1.02 + i * .09, .68 + Math.sin(i * .75) * .1, P, { glow: true, seg: 7 }); b.ball(.12, .5, 1.76, .67, P).box(.06, .06, .2, .5, 1.7, .84, '#1a1016'); },
    aquarium(b) { b.box(2.9, .5, .8, 1.5, 0, .5, '#3a1a28').box(2.8, .95, .66, 1.5, .5, .5, '#2596a8', { glow: true }).box(2.9, .1, .8, 1.5, 1.45, .5, GOLD).box(2.8, .1, .68, 1.5, .5, .5, '#e8c98a'); for (let i = 0; i < 7; i++) b.ball(.1, .4 + i * .37, .85 + (i * 7 % 5) * .11, .85, BOT[i % 4 === 2 ? 5 : i % 4], { glow: true, s: [1.3, .8, .35] }); for (const x of [.3, 1.3, 2.5]) b.cyl(.02, .06, .5, x, .58, .84, '#3fae62', { glow: true, seg: 5 }); },
    tower(b) { b.cyl(.42, .42, .5, .5, 0, .5, CREAM); [[4, .3], [3, .2], [2, .1], [1, 0]].forEach(([n, r], l) => { for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283; b.cyl(.09, .03, .2, .5 + Math.sin(a) * r, .52 + l * .22, .5 + Math.cos(a) * r, '#ffe08a', { glow: true, seg: 7 }); } }); },
    statue(b) { b.box(1.6, .35, 1.6, 1, 0, 1, CREAM).box(1.3, .15, 1.3, 1, .35, 1, GOLD).cyl(.16, .22, .7, .85, .5, 1, GOLD).cyl(.16, .22, .7, 1.15, .5, 1, GOLD).cyl(.36, .24, .75, 1, 1.15, 1, GOLD).ball(.25, 1, 2.12, 1, GOLD).cyl(.09, .09, .75, 1.42, 1.7, 1, GOLD, { rz: 0 }).cyl(.09, .09, .6, .58, 1.2, 1, GOLD).ball(.2, 1.42, 2.6, 1, '#fff0b0', { glow: true }); },
  };
  function furniture(id, u, mats) {
    const it = ITEMS[id], b = new Builder(); M[id](b, u); const g = b.build(mats); g.children.forEach(m => m.geometry.translate(-it.w / 2, 0, -it.d / 2));
    return g;
  }
  root.Models = { Builder, person, furniture, GLOW };
})(this);
