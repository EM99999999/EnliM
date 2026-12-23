// Procedural models with a stepped "ink" shade and a drawn outline. No image or model files.
import * as T from 'three';

const ramp = new T.DataTexture(new Uint8Array([95, 170, 255, 255]), 4, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
export const INK = '#15110f', MASK = '#f3ead6', RED = '#d3222a', GOLD = '#e0ab45';

/* ---------- material: limbs swing in the shader, bodies can flash, freeze, dissolve or be cut in two ---------- */
const V0 = `
attribute float limb; attribute float pivot; attribute vec3 onrm;
#ifdef USE_INSTANCING
attribute vec4 aFx;
#else
uniform vec4 uFx;
#endif
varying vec3 vL; varying vec4 vFx;
`;
const V1 = `
vec3 transformed = position;
#ifdef USE_INSTANCING
vFx = aFx;
#else
vFx = uFx;
#endif
float sw = sin(vFx.x) * limb; float hh = pivot - position.y;
transformed.z += sw * hh; transformed.y += abs(sw) * abs(hh) * .25;
vL = position;
`;
const F0 = `
varying vec3 vL; varying vec4 vFx;
float h13(vec3 p){ return fract(sin(dot(floor(p*7.), vec3(12.9,78.2,37.7)))*43758.5); }
`;
const F1 = `
if (abs(vFx.z) > .5 && (vL.y - 1. + vL.x * .7) * vFx.z < 0.) discard;
if (vFx.w > 0. && h13(vL) < vFx.w) discard;
`;
export function inkMat({ outline = 0, fx, glow, color = '#ffffff', outlineColor = INK } = {}) {
  const m = outline ? new T.MeshBasicMaterial({ color: outlineColor, side: T.BackSide }) : new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, color });
  if (glow) { m.emissive = new T.Color(glow); m.emissiveIntensity = .5; }
  m.onBeforeCompile = s => {
    s.uniforms.uFx = { value: fx || new T.Vector4(0, 0, 0, 0) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + V0)
      .replace('#include <begin_vertex>', V1 + (outline ? `transformed += onrm * ${outline.toFixed(3)};` : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + F0)
      .replace('#include <clipping_planes_fragment>', F1)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = vFx.y >= 0. ? mix(gl_FragColor.rgb, vec3(1.), min(vFx.y, 1.)) : mix(gl_FragColor.rgb, vec3(.55,.85,1.), min(-vFx.y, 1.));`);
  };
  m.customProgramCacheKey = () => 'ink' + outline;
  return m;
}

/* ---------- geometry: a list of simple parts becomes one mesh ---------- */
export const box = (w, h, d) => new T.BoxGeometry(w, h, d);
export const sph = (r, a = 12, b = 9) => new T.SphereGeometry(r, a, b);
export const cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n);
export const tor = (r, t, arc = Math.PI * 2, n = 16) => new T.TorusGeometry(r, t, 6, n, arc);
const _e = new T.Euler(), _q = new T.Quaternion(), _m = new T.Matrix4(), _c = new T.Color();
// part: [geometry, colour, position, rotation, scale, limb swing, pivot height]
export function merge(parts) {
  const P = [], N = [], O = [], C = [], L = [], V = [];
  for (const [g0, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], limb = 0, piv = 0] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(_m.compose(new T.Vector3(...p), _q.setFromEuler(_e.set(...r)), new T.Vector3(...(typeof s === 'number' ? [s, s, s] : s))));
    const a = g.attributes.position.array, n = g.attributes.normal.array, sum = new Map(), key = i => `${a[i].toFixed(3)},${a[i + 1].toFixed(3)},${a[i + 2].toFixed(3)}`;
    for (let i = 0; i < a.length; i += 3) { const k = key(i), v = sum.get(k) || [0, 0, 0]; v[0] += n[i]; v[1] += n[i + 1]; v[2] += n[i + 2]; sum.set(k, v); }
    _c.set(col);
    for (let i = 0; i < a.length; i += 3) {
      const v = sum.get(key(i)), d = Math.hypot(...v) || 1;
      P.push(a[i], a[i + 1], a[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); O.push(v[0] / d, v[1] / d, v[2] / d); C.push(_c.r, _c.g, _c.b); L.push(limb); V.push(piv);
    }
  }
  const g = new T.BufferGeometry(), set = (k, v, n) => g.setAttribute(k, new T.Float32BufferAttribute(v, n));
  set('position', P, 3); set('normal', N, 3); set('onrm', O, 3); set('color', C, 3); set('limb', L, 1); set('pivot', V, 1);
  return g;
}
/* ---------- a crowd: one draw call for the bodies and one for the outlines ---------- */
export class Crowd {
  constructor(scene, parts, max, line = .035) {
    const g = merge(parts); this.max = max; this.n = 0;
    this.fx = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.fx.setUsage(T.DynamicDrawUsage);
    g.setAttribute('aFx', this.fx);
    this.body = new T.InstancedMesh(g, inkMat(), max); this.mesh = [this.body];
    if (line) { const o = new T.InstancedMesh(g, inkMat({ outline: line }), max); o.instanceMatrix = this.body.instanceMatrix; this.mesh.push(o); }
    this.body.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (const m of this.mesh) { m.frustumCulled = false; m.count = 0; scene.add(m); }
  }
  begin() { this.n = 0; }
  add(x, y, z, ry, s, phase = 0, flash = 0, cut = 0, gone = 0, rx = 0, rz = 0, sy = 1) {
    if (this.n >= this.max) return;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s * sy, s));
    _m.toArray(this.body.instanceMatrix.array, this.n * 16);
    const a = this.fx.array, i = this.n * 4; a[i] = phase; a[i + 1] = flash; a[i + 2] = cut; a[i + 3] = gone; this.n++;
  }
  end() { for (const m of this.mesh) m.count = this.n; this.body.instanceMatrix.needsUpdate = true; this.fx.needsUpdate = true; }
  dispose(scene) { for (const m of this.mesh) { scene.remove(m); m.material.dispose(); m.dispose(); } this.body.geometry.dispose(); }
}
const _p = new T.Vector3(), _s = new T.Vector3();

/* ---------- enemies, about two units tall, facing +z ---------- */
const legs = (c, y = .62, w = .16) => [[cyl(w, w * .7, y, 6), c, [-.2, y / 2, 0], , , .9, y], [cyl(w, w * .7, y, 6), c, [.2, y / 2, 0], , , -.9, y]];
const eyes = (y, z, c = RED, x = .13, s = .055) => [[sph(s, 6, 5), c, [-x, y, z]], [sph(s, 6, 5), c, [x, y, z]]];
export const FOE = {
  bandit: () => [...legs('#2a2522'), [cyl(.26, .46, .85, 8), '#4b423d', [0, .98, 0]], [cyl(.47, .47, .1, 8), RED, [0, .82, 0], , [.82, 1, .82]],
    [sph(.31), MASK, [0, 1.62, .03]], [cone(.5, .3, 6), '#38343f', [0, 1.93, 0]], [cone(.08, .34, 5), RED, [0, 2.12, 0]], ...eyes(1.64, .31),
    [cyl(.09, .08, .6, 6), '#4b423d', [-.44, 1.08, .1], [-.5, 0, -.35], , -.6, 1.35], [cyl(.09, .08, .6, 6), '#4b423d', [.44, 1.1, .2], [-1, 0, .3], , .6, 1.35],
    [box(.05, 1, .1), '#dfe4e8', [.52, 1.35, .62], [.7, 0, -.1], , .6, 1.35]],
  fox: () => [[sph(.4), MASK, [0, .72, 0], , [.8, .85, 1.5]], [sph(.3), MASK, [0, 1.12, .62], , [1, .9, 1]], [cone(.14, .4, 6), MASK, [0, 1.05, .98], [1.57, 0, 0]], [sph(.05, 6, 5), INK, [0, 1.07, 1.17]],
    [cone(.12, .38, 4), RED, [-.17, 1.45, .55], [0, 0, .2]], [cone(.12, .38, 4), RED, [.17, 1.45, .55], [0, 0, -.2]], ...eyes(1.18, .87, RED, .14),
    ...[[-.2, .42, 1], [.2, .42, -1], [-.2, -.42, -1], [.2, -.42, 1]].map(([x, z, l]) => [cyl(.09, .05, .6, 5), '#2a2522', [x, .3, z], , , l * 1.2, .6]),
    [cone(.24, 1.15, 7), RED, [0, 1.12, -.92], [-.85, 0, 0], , .25, .6], [cone(.13, .35, 7), MASK, [0, 1.52, -1.3], [-.85, 0, 0], , .25, .6]],
  archer: () => [...legs('#2a2522'), [cyl(.24, .42, .85, 8), '#33506b', [0, .98, 0]], [sph(.29), MASK, [0, 1.6, .03]], [cyl(.32, .33, .2, 8), '#1d2f42', [0, 1.72, 0]], [cone(.1, .5, 5), RED, [0, 2.02, -.1], [-.4, 0, 0]], ...eyes(1.6, .3),
    [cyl(.08, .07, .65, 6), '#33506b', [-.36, 1.2, .3], [-1.35, 0, 0]], [cyl(.08, .07, .55, 6), '#33506b', [.36, 1.2, .2], [-1.1, 0, .2]],
    [tor(.72, .04, Math.PI * .9), '#7a3d22', [-.36, 1.2, .1], [0, -1.57, -1.4]], [box(.32, .5, .16), '#7a3d22', [.12, 1.2, -.36], [0, 0, .4]]],
  ghost: () => [[cone(.62, 1.5, 9), '#c9dcea', [0, 1, 0], , , .12, 1.7], [sph(.4), '#e7f1f8', [0, 1.72, .03]], [sph(.44, 10, 7), '#1b1d29', [0, 1.84, -.1], , [1, 1, .95]], [box(.13, .95, .09), '#1b1d29', [-.35, 1.35, .16]], [box(.13, .95, .09), '#1b1d29', [.35, 1.35, .16]],
    ...eyes(1.68, .39, INK, .15, .07), [cyl(.09, .13, .75, 6), '#c9dcea', [-.42, 1.25, .42], [-1.35, 0, 0], , .2, 1.3], [cyl(.09, .13, .75, 6), '#c9dcea', [.42, 1.25, .42], [-1.35, 0, 0], , -.2, 1.3]],
  lantern: () => [[sph(.55, 12, 8), '#ff5a2a', [0, 1.15, 0], , [1, 1.15, 1]], [cyl(.34, .34, .14, 10), INK, [0, 1.8, 0]], [cyl(.34, .34, .14, 10), INK, [0, .52, 0]], [tor(.53, .025), '#a12a12', [0, 1.32, 0], [1.57, 0, 0]], [tor(.55, .025), '#a12a12', [0, 1.05, 0], [1.57, 0, 0]],
    [sph(.2), '#fff6da', [0, 1.35, .46]], [sph(.09, 8, 6), INK, [0, 1.35, .64]], [box(.5, .1, .1), INK, [0, .98, .5]], [box(.18, .4, .06), RED, [.05, .8, .6], [-.3, 0, 0], , .3, .95], [cyl(.1, .07, .5, 6), '#2a2522', [0, .24, 0], , , .5, .5]],
  oni: () => [...legs('#7a1b20', .6, .24), [cyl(.6, .5, .85, 9), '#c3282e', [0, 1.05, 0]], [cyl(.55, .6, .32, 9), '#c98f3a', [0, .72, 0]], [sph(.36), '#c3282e', [0, 1.72, .12]], [sph(.42, 10, 7), '#1b1512', [0, 1.8, -.1], , [1, .9, .9]],
    [cone(.09, .42, 6), MASK, [-.2, 2.1, .2], [.2, 0, .3]], [cone(.09, .42, 6), MASK, [.2, 2.1, .2], [.2, 0, -.3]], ...eyes(1.76, .45, '#ffe14d', .14, .07), [box(.34, .07, .08), MASK, [0, 1.55, .44]],
    [cyl(.2, .16, .85, 7), '#c3282e', [-.72, 1.1, .1], [-.3, 0, -.25], , -.5, 1.4], [cyl(.2, .16, .85, 7), '#c3282e', [.72, 1.1, .25], [-.8, 0, .2], , .5, 1.4], [cyl(.2, .1, 1.3, 7), '#2a2522', [.8, 1.35, .85], [.8, 0, 0], , .5, 1.4], [tor(.18, .05), GOLD, [.8, 1.6, 1.1], [2.35, 0, 0], , .5, 1.4]],
};

/* ---------- scenery ---------- */
export const PROPS = {
  bamboo: ink => { const o = []; [[0, 0, 9], [.7, .4, 7.4], [-.6, .5, 8.2]].forEach(([x, z, h], k) => { o.push([cyl(.13, .17, h, 6), k ? '#5f8a5a' : '#79a463', [x, h / 2, z], , , .012, 0]); for (let y = 1; y < h; y += 1.5) o.push([cyl(.19, .19, .07, 6), ink, [x, y, z], , , .012, 0]); for (let i = 0; i < 6; i++) o.push([cone(.24, 1.7, 4), i % 2 ? '#3f6b46' : '#54834f', [x + Math.cos(i * 1.9) * .75, h - i * .7, z + Math.sin(i * 1.9) * .75], [Math.sin(i * 1.9) * 1.9, 0, -Math.cos(i * 1.9) * 1.9], [1, 1, .3], .02, 0]); }); return o; },
  maple: ink => [[cyl(.2, .42, 3.4, 7), ink, [0, 1.7, 0], [0, 0, .12]], [cyl(.1, .18, 2, 6), ink, [.7, 3.4, 0], [0, 0, -.9]], ...[[0, 4.4, 0, 1.5], [1.4, 4, .3, 1.1], [-1.2, 4.1, -.3, 1.15], [.3, 5.2, -.4, 1]].map(([x, y, z, r], i) => [sph(r, 8, 6), i % 2 ? '#b51d26' : RED, [x, y, z], , [1, .62, 1], .012, 0])],
  rock: ink => [[sph(.8, 7, 5), '#7c857f', [0, .3, 0], [0, .4, .2], [1.2, .8, 1]], [sph(.45, 6, 5), '#5d6663', [.9, .15, .3]]],
  grass: ink => [0, 1, 2, 3, 4].map(i => [cone(.07, .85, 3), i % 2 ? '#48684f' : '#6b8c62', [Math.cos(i * 2.4) * .2, .4, Math.sin(i * 2.4) * .2], [Math.sin(i * 2.4) * .45, 0, -Math.cos(i * 2.4) * .45], , .06, 0]),
  lamp: () => [[cyl(.42, .5, .25, 6), '#8892a0', [0, .12, 0]], [cyl(.17, .22, 1.1, 6), '#8892a0', [0, .8, 0]], [cyl(.45, .3, .2, 6), '#707b8b', [0, 1.4, 0]], [box(.5, .45, .5), '#ffb84d', [0, 1.72, 0]], [cone(.75, .5, 6), '#5c6676', [0, 2.2, 0]], [sph(.12, 6, 5), '#5c6676', [0, 2.5, 0]]],
  grave: () => [[box(.8, 1.3, .3), '#6d7889', [0, .65, 0], [0, 0, .07]], [box(1.1, .2, .6), '#4d586a', [0, .1, 0]]],
  dead: ink => [[cyl(.14, .42, 4.4, 6), ink, [0, 2.2, 0], [0, 0, .1]], [cyl(.05, .15, 2.3, 5), ink, [.85, 3.7, 0], [0, 0, -1]], [cyl(.05, .13, 1.9, 5), ink, [-.95, 3.3, .1], [0, 0, .95]], [cyl(.03, .08, 1.3, 5), ink, [1.7, 4.6, 0], [0, 0, -.3]]],
  pine: ink => [[cyl(.2, .34, 1.8, 6), ink, [0, .9, 0]], ...[0, 1, 2, 3].flatMap(i => [[cone(2 - i * .42, 1.7, 8), '#2b4650', [0, 2.1 + i * 1.15, 0]], [cone(1.65 - i * .36, 1.1, 8), '#f4f9fc', [0, 2.5 + i * 1.15, 0]]])],
  torii: () => [[cyl(.24, .28, 5, 8), RED, [-2.2, 2.5, 0]], [cyl(.24, .28, 5, 8), RED, [2.2, 2.5, 0]], [box(6.4, .42, .6), INK, [0, 5.35, 0]], [box(6, .3, .5), RED, [0, 5.05, 0]], [box(5, .3, .32), RED, [0, 4.1, 0]], [box(.6, .8, .2), INK, [0, 4.6, 0]], [cyl(.34, .36, .5, 8), INK, [-2.2, .25, 0]], [cyl(.34, .36, .5, 8), INK, [2.2, .25, 0]]],
  pillar: ink => [[cyl(.42, .48, 4.6, 8), '#7d2320', [0, 2.3, 0]], [cyl(.6, .66, .4, 8), ink, [0, .2, 0]], [cone(.42, 1, 8), ink, [.05, 4.9, 0]], [box(.3, .3, 2.4), ink, [0, 3.8, .9], [.25, 0, 0]]],
  flag: ink => [[cyl(.05, .06, 5, 5), ink, [0, 2.5, 0]], [box(.9, 2.6, .05), '#c3282e', [.5, 3.5, 0], , , .02, 0], [cyl(.28, .28, .07, 10), '#1c0b0b', [.5, 3.9, 0], [1.57, 0, 0], , .02, 0], [box(1, .06, .06), ink, [.45, 4.85, 0]]],
  brazier: ink => [[cyl(.6, .3, .5, 8), ink, [0, 1, 0]], [cyl(.07, .1, 1, 5), ink, [.25, .4, .1], [0, 0, .3]], [cyl(.07, .1, 1, 5), ink, [-.25, .4, .1], [0, 0, -.3]], [cone(.45, 1.2, 7), '#ff7a1f', [0, 1.75, 0], , , .1, 1], [cone(.25, .8, 7), '#ffe07a', [0, 1.65, .22], , , .12, 1]],
};
export const DRESS = {
  bamboo: { rim: ['bamboo', 'bamboo', 'maple'], low: ['rock', 'grass'], mid: ['grass', 'grass', 'grass', 'rock'], mark: 'torii' },
  temple: { rim: ['dead', 'lamp', 'dead'], low: ['grave', 'lamp'], mid: ['grave', 'rock', 'grass', 'lamp'], mark: 'torii' },
  snow: { rim: ['pine', 'pine', 'dead'], low: ['rock', 'rock'], mid: ['rock', 'grass'], mark: 'torii' },
  castle: { rim: ['pillar', 'flag', 'pillar'], low: ['brazier', 'rock'], mid: ['rock', 'brazier', 'flag'], mark: 'torii' },
};

/* ---------- jointed characters ---------- */
export class Rig {
  constructor(scale = 1, line = .035) { this.root = new T.Group(); this.fx = new T.Vector4(0, 0, 0, 0); this.m = inkMat({ fx: this.fx }); this.o = inkMat({ fx: this.fx, outline: line }); this.root.scale.setScalar(scale); this.j = {}; }
  part(name, parent, pos, list) {
    const g = new T.Group(); g.position.set(...pos);
    if (list) { const geo = merge(list); for (const m of [this.m, this.o]) { const x = new T.Mesh(geo, m); x.frustumCulled = false; g.add(x); } }
    (parent ? this.j[parent] : this.root).add(g); this.j[name] = g; return g;
  }
}
const BLADE = { katana: [1.75, .13], twin: [1.15, .12], nodachi: [2.7, .2], spear: [1.1, .16], chain: [.95, .16] };
export function swordParts(style, col, lv = 1) {
  const [len, w] = BLADE[style], hilt = lv >= 10 ? GOLD : lv >= 5 ? '#7a1b20' : '#3a2c26', o = [];
  if (style === 'spear') { o.push([cyl(.05, .05, 2.6, 6), hilt, [0, .7, 0]], [box(.05, len, w), col, [0, 2.5, 0]], [cone(w * .7, .4, 4), col, [0, 3.2, 0], , [.4, 1, 1]], [tor(.12, .05), RED, [0, 1.95, 0], [1.57, 0, 0]]); return o; }
  o.push([cyl(.055, .055, .5, 6), hilt, [0, -.05, 0]], [cyl(.17, .17, .05, 8), lv >= 5 ? GOLD : INK, [0, .23, 0]]);
  if (style === 'chain') { for (let i = 0; i < 6; i++) o.push([box(.06, len / 6 + .05, w), col, [0, .5 + i * .14, Math.sin(i * .5) * .42 - .1], [i * .33, 0, 0]]); for (let i = 0; i < 5; i++) o.push([tor(.07, .025, 6.28, 6), '#888', [0, -.35 - i * .13, 0], [0, i * 1.57, 0]]); return o; }
  for (let i = 0; i < 5; i++) o.push([box(.045, len / 5 + .03, w), col, [0, .27 + len * (i + .5) / 5, -(i * i) * .012 * len], [-i * .035, 0, 0]]);
  o.push([cone(w * .7, w * 2.2, 4), col, [0, .27 + len + w, -.22 * len * .85], [-.18, 0, 0], [.35, 1, 1]]);
  return o;
}
export class Hero extends Rig {
  constructor({ cloth = '#23252e', trim = RED, hat = true, demon = false, scale = 1 } = {}) {
    super(scale, .03); this.trim = trim; this.t = Math.random() * 9; this.swing = 9; this.side = 1;
    this.part('hips', null, [0, .82, 0], [[cyl(.3, .42, .36, 9), cloth, [0, 0, 0]], [cyl(.33, .33, .13, 9), trim, [0, .16, 0]], [box(.1, 1.15, .08), '#3b2a24', [-.36, -.02, -.25], [.95, 0, .1]]]);
    this.part('body', 'hips', [0, .16, 0], [[cyl(.36, .3, .62, 9), cloth, [0, .32, 0]], [box(.13, .56, .1), MASK, [.07, .36, .29], [-.05, 0, .35]], [sph(.2), cloth, [-.36, .54, 0]], [sph(.2), cloth, [.36, .54, 0]]]);
    this.part('head', 'body', [0, .72, 0], demon
      ? [[sph(.33), '#1a1213', [0, .2, 0]], [box(.5, .34, .22), RED, [0, .12, .22]], [cone(.09, .75, 6), GOLD, [-.3, .62, .08], [0, 0, .55]], [cone(.09, .75, 6), GOLD, [.3, .62, .08], [0, 0, -.55]], [cyl(.38, .55, .3, 9), '#1a1213', [0, .3, -.05]], ...eyes(.2, .35, '#ffe14d', .13, .06), [box(.3, .06, .06), MASK, [0, .02, .34]]]
      : [[sph(.3), '#e8c39e', [0, .17, .02]], [sph(.33, 10, 7), INK, [0, .22, -.06]], [box(.46, .17, .1), trim, [0, .03, .22]], ...eyes(.17, .3, INK, .11, .045), ...(hat ? [[cone(.82, .42, 14), '#b98f52', [0, .5, 0]], [tor(.8, .03, 6.28, 14), '#7d5a2c', [0, .3, 0], [1.57, 0, 0]]] : [[cone(.12, .5, 6), INK, [0, .55, -.2], [-.8, 0, 0]], [box(.62, .07, .64), trim, [0, .32, -.02]]])]);
    for (const [n, x] of [['armL', -.42], ['armR', .42]]) {
      this.part(n, 'body', [x, .54, 0], [[cyl(.13, .2, .5, 7), cloth, [0, -.24, 0]]]);
      this.part(n + '2', n, [0, -.45, 0], [[cyl(.08, .09, .38, 6), '#4a4452', [0, -.14, 0]], [sph(.1, 7, 6), '#e8c39e', [0, -.36, 0]]]);
      this.part(n + 'H', n + '2', [0, -.36, 0]);
    }
    for (const [n, x] of [['legL', -.18], ['legR', .18]]) this.part(n, 'hips', [x, -.1, 0], [[cyl(.18, .27, .58, 7), cloth, [0, -.3, 0]], [box(.17, .13, .33), '#3b2a24', [0, -.64, .05]]]);
    // armour the hero grows into during a run
    this.tier = [
      this.part('t1', 'body', [0, 0, 0], [[box(.4, .12, .42), '#7a1b20', [-.47, .66, 0], [0, 0, .35]], [box(.4, .12, .42), '#7a1b20', [.47, .66, 0], [0, 0, -.35]], [box(.4, .12, .42), '#7a1b20', [-.56, .54, 0], [0, 0, .5]], [box(.4, .12, .42), '#7a1b20', [.56, .54, 0], [0, 0, -.5]]]),
      this.part('t2', 'body', [0, 0, 0], [[box(.56, .5, .16), '#2c2f3d', [0, .34, .27]], [box(.6, .07, .2), GOLD, [0, .55, .28]], [box(.6, .07, .2), GOLD, [0, .16, .28]], [box(.3, .36, .1), '#7a1b20', [-.26, -.22, .36], [.2, 0, -.1]], [box(.3, .36, .1), '#7a1b20', [.26, -.22, .36], [.2, 0, .1]]]),
      this.part('t3', 'head', [0, 0, 0], [[tor(.42, .045, Math.PI), GOLD, [0, .52, .42], [-.25, 0, Math.PI]], [sph(.1, 8, 6), RED, [0, .32, .5]]]),
    ];
    this.setTier(demon ? 2 : 0);
    // scarf: a little rope simulation in world space
    this.rope = Array.from({ length: 9 }, () => ({ x: 0, y: 1.5, z: 0, px: 0, py: 1.5, pz: 0 }));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(9 * 2 * 3), 3));
    const ix = []; for (let i = 0; i < 8; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.scarf = new T.Mesh(g, new T.MeshBasicMaterial({ color: trim, side: T.DoubleSide })); this.scarf.frustumCulled = false;
  }
  setTier(n) { this.tier.forEach((t, i) => t.visible = i < n); }
  setSword(style, col, lv) {
    this.style = style;
    for (const h of ['armRH', 'armLH']) { const g = this.j[h]; while (g.children.length) { g.children[0].geometry.dispose(); g.remove(g.children[0]); } }
    const geo = merge(swordParts(style, col, lv));
    for (const h of style === 'twin' ? ['armRH', 'armLH'] : ['armRH']) for (const m of [this.m, this.o]) { const x = new T.Mesh(geo, m); x.rotation.x = 1.45; x.frustumCulled = false; this.j[h].add(x); }
  }
  attack(side) { this.swing = 0; this.side = side; }
  // speed: 0 to 1 how fast they are running. pose: '', 'aim', 'home', 'pray'
  animate(dt, speed, pose = '') {
    const j = this.j; this.t += dt * (3 + speed * 11); this.swing += dt; const s = Math.sin(this.t), run = speed;
    const k = (o, x, y, z, q = 14) => { const f = Math.min(1, dt * q); o.rotation.x += (x - o.rotation.x) * f; o.rotation.y += (y - o.rotation.y) * f; o.rotation.z += (z - o.rotation.z) * f; };
    j.legL.rotation.x = s * run * .95; j.legR.rotation.x = -s * run * .95;
    j.hips.position.y = .82 + Math.abs(s) * run * .1 + (run < .1 ? Math.sin(this.t * .55) * .015 : 0) - (pose === 'aim' ? .2 : 0);
    const p = this.swing / .24;
    if (pose === 'aim') { k(j.body, .5, -.8, 0, 30); k(j.armR, -.2, .5, .9, 30); k(j.armL, -.9, 0, .5, 30); j.legL.rotation.x = -.8; j.legR.rotation.x = .7; }
    else if (pose === 'home') { k(j.body, .02, -.3, 0); k(j.armR, .3, 0, .42); k(j.armL, -.25, 0, -.18); k(j.head, 0, .3, 0); }
    else if (pose === 'pray') { k(j.armR, -1.3, .5, 0, 30); k(j.armL, -1.3, -.5, 0, 30); }
    else if (p < 1) {
      const e = 1 - (1 - p) ** 3, q = this.side;
      if (this.style === 'spear') { j.body.rotation.set(.25, -.5 + e * .7, 0); j.armR.rotation.set(-1.5, 0, .3 - e * .2); j.armR.position.z = Math.sin(p * Math.PI) * .7; }
      else { j.body.rotation.set(.18, q * (1.3 - e * 2.6), 0); j.armR.rotation.set(-1.45, q * (1.2 - e * 2.2), .25); if (this.style === 'twin') j.armL.rotation.set(-1.45, -q * (1.2 - e * 2.2), -.25); }
    } else { j.armR.position.z = 0; k(j.body, run * .22, 0, 0); k(j.armR, .35 - s * run * .3, 0, .4); k(j.armL, .1 + s * run * .8, 0, -.18); k(j.head, 0, 0, 0); }
    this.ribbon(dt);
  }
  ribbon(dt, reset) {
    const R = this.rope, a = this.root, y = a.rotation.y, sc = a.scale.x, sx = a.position.x - Math.sin(y) * .28 * sc, sz = a.position.z - Math.cos(y) * .28 * sc, sy = a.position.y + 1.72 * sc, L = .2 * sc;
    const jump = Math.hypot(R[0].x - sx, R[0].z - sz) > 4;
    if (reset || jump) R.forEach((p, i) => { p.x = p.px = sx - Math.sin(y) * i * L; p.y = p.py = sy - i * .08; p.z = p.pz = sz - Math.cos(y) * i * L; });
    R[0].x = sx; R[0].y = sy; R[0].z = sz; const d = Math.min(dt, .033), w = this.wt = (this.wt || 0) + d;
    for (let i = 1; i < R.length; i++) {
      const p = R[i], vx = (p.x - p.px) * .93, vy = (p.y - p.py) * .93, vz = (p.z - p.pz) * .93; p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += vx + (Math.sin(w * 3 + i * .7) * 1.6 - Math.sin(y) * 4 + 2.5) * d * d * 5; p.y += vy + (-2.2 + Math.sin(w * 5 + i) * 3.4) * d * d * 4; p.z += vz + (Math.cos(w * 2.3 + i * .6) * 1.4 - Math.cos(y) * 4) * d * d * 5;
    }
    for (let n = 0; n < 3; n++) for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], x = b.x - a.x, yy = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, yy, z) || 1, f = (l - L) / l * (i === 1 ? 1 : .5); b.x -= x * f; b.y -= yy * f; b.z -= z * f; if (i > 1) { a.x += x * f; a.y += yy * f; a.z += z * f; } if (b.y < .1) b.y = .1; }
    const v = this.scarf.geometry.attributes.position; R.forEach((p, i) => { const h = (.15 - i * .008) * sc; v.setXYZ(i * 2, p.x, p.y + h, p.z); v.setXYZ(i * 2 + 1, p.x, p.y - h, p.z); }); v.needsUpdate = true;
  }
}

/* ---------- bosses. pose(t, state, k): state is walk, tell, act or stun; k runs 0 to 1 ---------- */
export function makeBoss(id) {
  let r, breakable = [], pose;
  if (id === 'shogun') {
    r = new Hero({ cloth: '#2a1216', trim: '#ff5a1f', demon: true, scale: 2.1 }); r.setSword('nodachi', '#ff4a2a', 10);
    r.part('cape', 'body', [0, .5, -.3], [[box(1.1, 1.3, .06), '#5a0f16', [0, -.55, -.1], [.2, 0, 0]]]);
    breakable = ['t1', 't2', 'cape'];
    pose = (t, s, k, dt, sp) => r.animate(dt, s === 'walk' ? sp : 0, s === 'tell' ? 'aim' : '');
  } else if (id === 'fox') {
    r = new Rig(2, .03); const W = '#fbf4e6';
    r.part('body', null, [0, 1.15, 0], [[sph(.62), W, [0, 0, .1], , [.85, .9, 1.45]], [sph(.55), W, [0, .15, .6]], [tor(.42, .08), RED, [0, .32, .82], [.5, 0, 0]], [sph(.13, 8, 6), GOLD, [0, -.02, 1.2]]]);
    r.part('head', 'body', [0, .55, .95], [[sph(.42), W, [0, .1, 0]], [cone(.2, .65, 7), W, [0, .02, .5], [1.57, 0, 0]], [sph(.07, 6, 5), INK, [0, .06, .82]], [cone(.17, .62, 4), RED, [-.26, .6, -.05], [0, 0, .22]], [cone(.17, .62, 4), RED, [.26, .6, -.05], [0, 0, -.22]], [sph(.075, 6, 5), GOLD, [-.2, .2, .36]], [sph(.075, 6, 5), GOLD, [.2, .2, .36]], [box(.05, .2, .05), RED, [0, .36, .37], [-.4, 0, 0]], [box(.05, .05, .3), RED, [-.32, .08, .28], [0, .5, 0]], [box(.05, .05, .3), RED, [.32, .08, .28], [0, -.5, 0]]]);
    [[-.3, .7], [.3, .7], [-.3, -.55], [.3, -.55]].forEach(([x, z], i) => r.part('l' + i, 'body', [x, -.25, z], [[cyl(.16, .09, .9, 6), W, [0, -.42, 0]], [sph(.14, 7, 5), INK, [0, -.85, .05]]]));
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; r.part('tail' + i, 'body', [a * .28, .1, -.72], [[cone(.22, 1.1, 7), W, [0, .5, 0], [Math.PI, 0, 0]], [sph(.24, 8, 6), W, [0, 1.1, 0], , [1, 1.6, 1]], [cone(.23, .75, 7), RED, [0, 1.72, 0]]]).userData.a = a; }
    breakable = ['tail0', 'tail8', 'tail4'];
    pose = (t, s, k) => { const j = r.j, w = s === 'walk' ? 1 : .15; for (let i = 0; i < 4; i++) j['l' + i].rotation.x = Math.sin(t * 11 + (i % 3 ? 3.14 : 0)) * .8 * w; for (let i = 0; i < 9; i++) { const q = j['tail' + i]; q.rotation.set(-1 + Math.abs(q.userData.a) * .35 + Math.sin(t * 2.6 + i) * .15 + (s === 'tell' ? k * .7 : 0), 0, -q.userData.a * 1.15 + Math.sin(t * 2 + i * .8) * .12); } j.body.position.y = 1.15 + Math.abs(Math.sin(t * 11)) * .12 * w - (s === 'tell' ? k * .3 : 0) - (s === 'stun' ? .45 : 0); j.head.rotation.x = s === 'tell' ? .35 * k : s === 'stun' ? .7 : Math.sin(t * 2) * .08; };
  } else if (id === 'spider') {
    r = new Rig(1.9, .03); const K = '#241a2e';
    r.part('body', null, [0, 1.25, 0], [[sph(.95), K, [0, .25, -1.05], , [1, .85, 1.2]], [sph(.55), K, [0, 0, 0]], ...[-.5, 0, .5].map(x => [sph(.2, 8, 6), RED, [x, .95 - Math.abs(x) * .4, -1.2 - Math.abs(x) * .3], , [1, .5, 1.5]]), [cone(.26, .6, 6), RED, [0, .1, -2.2], [-1.57, 0, 0]]]);
    r.part('torso', 'body', [0, .3, .3], [[cyl(.22, .34, .9, 8), '#8a1f3a', [0, .45, 0]], [box(.6, .14, .4), GOLD, [0, .2, 0]], [sph(.3), MASK, [0, 1.15, .04]], [sph(.36, 10, 8), INK, [0, 1.24, -.1]], [box(.16, 1.1, .1), INK, [-.3, .85, 0]], [box(.16, 1.1, .1), INK, [.3, .85, 0]], ...eyes(1.13, .31, RED, .12, .05), ...eyes(1.27, .27, RED, .07, .035), [cone(.04, .6, 5), GOLD, [-.24, 1.6, -.05], [0, 0, .7]], [cone(.04, .6, 5), GOLD, [.24, 1.6, -.05], [0, 0, -.7]]]);
    r.part('aL', 'torso', [-.3, .8, 0], [[cyl(.09, .16, .8, 6), '#8a1f3a', [0, -.38, 0]]]); r.part('aR', 'torso', [.3, .8, 0], [[cyl(.09, .16, .8, 6), '#8a1f3a', [0, -.38, 0]]]);
    for (let i = 0; i < 8; i++) { const sd = i < 4 ? -1 : 1, a = (i % 4 - 1.5) * .55; const g = r.part('leg' + i, 'body', [sd * .35, .05, -.1 + (1.5 - i % 4) * .2], [[cyl(.09, .13, 1.6, 6), K, [sd * .62, .42, 0], [0, 0, -sd * .95]], [cyl(.03, .1, 2, 6), K, [sd * 1.5, .02, 0], [0, 0, sd * .28]], [sph(.13, 6, 5), RED, [sd * 1.28, .88, 0]]]); g.userData = { a: a * sd, sd }; }
    breakable = ['leg0', 'leg4', 'leg3'];
    pose = (t, s, k) => { const j = r.j, w = s === 'walk' ? 1 : .2; for (let i = 0; i < 8; i++) { const g = j['leg' + i], u = g.userData, f = Math.sin(t * 12 + i * 2.4) * w; g.rotation.set(0, u.a + f * .22, u.sd * (Math.max(0, f) * .28 + (s === 'tell' && i % 4 === 0 ? k * .8 : 0))); } j.body.position.y = 1.25 + Math.sin(t * 3) * .05 - (s === 'stun' ? .6 : 0); const up = s === 'tell' ? k : 0; j.aL.rotation.set(-.6 - up * 2, 0, -.4); j.aR.rotation.set(-.6 - up * 2, 0, .4); j.torso.rotation.x = s === 'stun' ? .8 : .05; };
  } else {
    r = new Rig(2.5, .026); const B = '#efe7d3', D = '#1a1a22';
    r.part('body', null, [0, .9, 0], [[cyl(.12, .16, 1.5, 7), B, [0, .6, 0]], ...[0, 1, 2, 3].flatMap(i => [[tor(.56 - i * .06, .065, Math.PI * 1.5), B, [0, 1.25 - i * .26, .05], [1.57, 0, 2.35]]]), [box(1.5, .13, .2), B, [0, 1.42, 0]], [sph(.22, 8, 6), '#6fd0ff', [0, .95, .1]]]);
    r.part('head', 'body', [0, 1.65, .15], [[sph(.52), B, [0, .32, 0], , [1, .95, 1.05]], [box(.56, .22, .5), B, [0, -.06, .15]], [sph(.16, 8, 6), D, [-.2, .32, .42]], [sph(.16, 8, 6), D, [.2, .32, .42]], [sph(.06, 6, 5), '#6fd0ff', [-.2, .32, .56]], [sph(.06, 6, 5), '#6fd0ff', [.2, .32, .56]], [cone(.07, .16, 3), D, [0, .12, .52]], [cyl(.56, .68, .26, 10), '#4d1820', [0, .62, -.05]], [cone(.08, .7, 5), GOLD, [-.4, .95, .1], [0, 0, .5]], [cone(.08, .7, 5), GOLD, [.4, .95, .1], [0, 0, -.5]], ...[-.18, -.06, .06, .18].map(x => [box(.08, .13, .05), '#fff', [x, -.02, .42]])]);
    for (const [n, x] of [['aL', -.8], ['aR', .8]]) { r.part(n, 'body', [x, 1.38, 0], [[sph(.17, 8, 6), B], [cyl(.09, .09, .95, 6), B, [0, -.5, 0]], [sph(.13, 7, 5), B, [0, -1, 0]]]); r.part(n + '2', n, [0, -1, 0], [[cyl(.08, .08, .85, 6), B, [0, -.42, 0]], [box(.34, .16, .3), B, [0, -.9, .05]], ...[-.13, 0, .13].map(q => [cone(.055, .45, 5), B, [q, -1.1, .15], [2.6, 0, 0]])]); }
    r.part('rags', 'body', [0, -.1, 0], [[cone(.75, 1.3, 9), '#2b3347', [0, -.35, 0]]]);
    breakable = ['aL2', 'rags', 'aR2'];
    pose = (t, s, k) => { const j = r.j, up = s === 'tell' ? k : 0, dn = s === 'act' ? 1 : 0; j.aL.rotation.set(-.5 - up * 2.2 + dn * .3, 0, -.45 + Math.sin(t * 2) * .08); j.aR.rotation.set(-.5 - up * 2.2 + dn * .3, 0, .45 - Math.sin(t * 2) * .08); j.aL2.rotation.x = j.aR2.rotation.x = -.7 + up * .3; j.body.position.y = .95 + Math.sin(t * 2.2) * .07 - (s === 'stun' ? .5 : 0); j.body.rotation.x = .18 + (s === 'stun' ? .4 : 0) - up * .3; j.head.rotation.set(Math.sin(t * 1.7) * .07, Math.sin(t * 1.1) * .15, 0); };
  }
  return { rig: r, root: r.root, fx: r.fx, breakable: breakable.map(n => r.j[n]), pose };
}
