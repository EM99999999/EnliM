// The samurai: one body that wears any armour, helmet, mask and cape, holds any katana, and fights in the poses of the picture.
import * as T from 'three';
import { G, mir, Cast, MODELS, PICS, CLOTH, GOLDM, STEEL, HAIR, BONE, SHAPES, at, jointAt, bodyOf, skinOf, skinned, loadModels, loadPics, LACQ } from './actors.js';
import { WEAR, wearOf } from './wardrobe.js';
import { spotOn } from './shapes.js';

const ease = k => 1 - (1 - k) ** 3, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CUTS = [['cutA', 0, 1], ['cutB', 0, 1]], MOVES = { katana: CUTS, twin: CUTS, nodachi: CUTS, spear: [['lunge', 0, 1], ['cutB', 0, 1]], chain: [['spin', 0, 1], ['cutB', 0, 1]] };
const FURRY = [.9, 0, .06];

/* ---------- crests, cut out as flat metal: points in the picture around the middle of each helmet ---------- */
// half of an outline, rounded between its points but sharp at the tip, then mirrored
const round = p => new T.CatmullRomCurve3(p.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal').getPoints(p.length * 3).map(v => [v.x, v.y]), BOTH = q => { const i = q.reduce((a, v, j) => v[1] < q[a][1] ? j : a, 0), p = [...round(q.slice(0, i + 1)), ...round(q.slice(i)).slice(1)]; return [...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; }, CREST = {
  moon: [BOTH([[0, 49], [6, 48.2], [11.3, 45.5], [18.3, 39], [22.8, 31], [23.8, 22], [20.8, 12], [17.3, 14.5], [18.8, 20], [18.3, 27], [14.8, 35], [9.3, 41], [0, 45]])],
  flare: [BOTH([[0, 49], [7.6, 47.5], [14.6, 42.5], [19.1, 35], [20.6, 27], [19.6, 20.5], [24.1, 15], [20.6, 14], [15.6, 16.5], [12.1, 18.5], [14.6, 20.5], [15.9, 25], [15.1, 30], [11.6, 37], [6.1, 42.5], [0, 45]])],
  wide: [BOTH([[0, 47], [11.7, 40.5], [16.7, 31], [18, 22], [17, 17], [19.7, 12], [14.7, 13.5], [10.2, 15.5], [12.9, 19], [12.7, 26], [9.2, 34], [4.7, 40], [0, 42.5]])],
  slim: [BOTH([[0, 45.5], [10, 39.5], [15.5, 32], [17, 25], [14, 17], [12.5, 19], [14, 22], [14, 28], [10, 35], [4, 40.5], [0, 42]])],
  horn: [BOTH([[0, 45.5], [4.5, 42], [12.5, 36], [18.5, 28], [20, 21], [18.5, 12], [17.5, 19], [15.5, 26], [9.5, 34], [3.5, 40], [0, 42]])] }, DROP = { moon: 'round', flare: 'pear', wide: 'pear', slim: 'pear', horn: 'round' };
const crest = (k, col, surf = GOLDM, size = 1) => { const y0 = 48, pt = ([x, y]) => [x * size / 172.5, 1.56 + ((350 - y0) / 178 - 1.49) * 1.032 + (y0 - y) * size / 172.5], piece = pts => G.sheet(pts.map(pt), .011, .003), P = [0, -.004, .158], R = [0, 0, 0], round = DROP[k] === 'round', g = G.ball(.028, 14, 10); return [...CREST[k].map(p => [piece(p), col, surf, 'head', P, R]), [g, col, surf, 'head', [0, 1.56 + (308 / 178 - 1.49) * 1.032 - .002 + (round ? 0 : .02), .163], , [round ? 1.05 : .82, round ? 1.05 : 1.25, .42]]]; };
/* ---------- fitting ---------- */
// A helmet sits a little back, so the eyes show below its rim. A full mask covers the whole face: the head under it becomes a dark hood,
// and below a helmet or a hat the mask loses its forehead and horns. All of it in the space of the resting body.
const TIP = -.12, LIFT = .03, HEAD = new T.Vector3(0, 1.72, 0), _x = new T.Vector3(1, 0, 0), tipped = v => { v.sub(HEAD).applyAxisAngle(_x, TIP).add(HEAD); v.y += LIFT; return v; };
const tipParts = L => L.map(([g, c, s, b, p, r, ...x]) => [g, c, s, b, tipped(new T.Vector3(...p)).toArray(), [(r?.[0] || 0) + TIP, r?.[1] || 0, r?.[2] || 0], ...x]);
const about = (y, z, sx, sy, sz, dy, dz) => v => v.set(v.x * sx, y + (v.y - y) * sy + dy, z + (v.z - z) * sz + dz);
const FULL = { onimask: [about(1.655, .075, 1.04, 1, 1.08, .002, .022), about(1.655, .075, .98, .92, 1.05, -.029, .022)], foxmask: [about(1.665, .07, 1.17, 1.17, 1.1, .055, .02), about(1.665, .07, 1.12, 1.1, 1.1, .03, .024)] };
// a mask pushed to the side of the head
const beside = k => v => { v.x *= .92 * k; v.y = 1.70 + (v.y - 1.655) * .92; v.z = .02 + (v.z - .02) * k + .012; v.y -= 1.70; v.applyAxisAngle(_z, -.12); v.y += 1.70; v.applyAxisAngle(_yy, -1.5); return v; }, _z = new T.Vector3(0, 0, 1), _yy = new T.Vector3(0, 1, 0);
// hair pressed down by a helmet
const flat = v => { const k = .10 * clamp((v.y - 1.64) / .06, 0, 1); v.x *= 1 - k; if (v.z < .06) v.z -= (v.z - .06) * k * 1.3; v.y -= k * .25 * Math.max(0, v.y - 1.68); return v; };
const hood = v => { v.x *= .93; if (v.z > 0) v.z *= v.y < 1.62 ? .62 : .7; return v; }, fits = new Map();
// a model of the wardrobe with its points moved, and without the triangles above a height
function fitted(name, hi, key, move, top = 9) {
  const k = name + key + hi; let f = fits.get(k); if (!f) {
    const M = MODELS[name], P = M.at.position, N = M.at.normal, p = new Float32Array(P.count * 3), n = new Int8Array(N.array.length), ix = (hi ? M.hi : M.lo).array, out = [], v = new T.Vector3(), turn = key === 'tip';
    for (let i = 0; i < P.count; i++) { move(v.fromBufferAttribute(P, i)).toArray(p, i * 3); v.set(N.array[i * 4], N.array[i * 4 + 1], N.array[i * 4 + 2]); if (turn) v.applyAxisAngle(_x, TIP); n[i * 4] = v.x; n[i * 4 + 1] = v.y; n[i * 4 + 2] = v.z; }
    for (let i = 0; i < ix.length; i += 3) if (Math.min(p[ix[i] * 3 + 1], p[ix[i + 1] * 3 + 1], p[ix[i + 2] * 3 + 1]) < top && !(key.startsWith('side') && P.getY(ix[i]) < 1.67 && Math.abs(P.getX(ix[i])) > .062)) out.push(ix[i], ix[i + 1], ix[i + 2]);
    fits.set(k, f = { at: { ...M.at, position: new T.BufferAttribute(p, 3), normal: new T.BufferAttribute(n, 4, true) }, ix: new T.BufferAttribute(new Uint16Array(out), 1) }); }
  const g = new T.BufferGeometry(); for (const a in f.at) g.setAttribute(a, f.at[a]); g.setIndex(f.ix); return g;
}
// a head that never shows a face: a dark hood, a mask, and a straw hat pulled down over it
export const faceless = (mask, x = {}, hat) => [{ name: 'head', geo: fitted('head', false, 'hood', hood), tone: [0, .1, .13, 1] }, { name: mask, geo: fitted(mask, false, hat ? 'kasa' : 'bare', FULL[mask][hat ? 1 : 0], hat ? 1.8 : 9), ...x }, ...(hat ? [{ name: 'kasa', ...hat }] : [])];
/* ---------- fox ears and tails ---------- */
export const BITS = {
  ears: (a = '#f4f1f6', b = '#e86a8c') => mir(s => [[G.cone(.05, .16, 5), a, FURRY, 'head', [.078 * s, 1.905, .0], [-.12, 0, -.28 * s], [1, 1, .5]], [G.cone(.028, .1, 4), b, FURRY, 'head', [.078 * s, 1.895, .022], [-.12, 0, -.28 * s], [1, 1, .3]]]),
  tails: (a = '#f4f1f6', b = '#7fc0ff') => [-1, 0, 1].flatMap(i => { const L = 1.02 - Math.abs(i) * .1, p = [.05 * i, .96, -.16], r = [-1.15 + Math.abs(i) * .12, i * .62, 0]; return [[G.plume(L, .115, 1.1, 10), a, FURRY, 'hips', p, r], [G.plume(L * 1.012, .118, 1.1, 10), b, [.6, 0, 1.1], 'hips', p, r, [.7, 1.01, 1.01]]]; }),
};

/* ---------- katanas from the picture ---------- */
// a spear blade is one of them on a long pole, a chain blade has a chain at the end of its handle
const SIZE = { katana: 1, twin: .78, nodachi: 1.4, spear: .84, chain: .82 }, PUSH = { spear: .74 };
export function bladeOf(pic, { k = 'R', size = 1, push = 0 } = {}) {
  const M = MODELS.blades, [from, count] = M.parts[pic - 1], ix = M.hi.array.subarray(from, from + count), P = M.at.position, n = P.count, p = new Float32Array(n * 3), s = k === 'L' ? 1 : -1, bj = new Uint8Array(n * 4), bk = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { p[i * 3] = .83 * s + P.getX(i) * (size > 1.2 ? 1.25 : 1); p[i * 3 + 1] = 1.47 + P.getY(i) * (size > 1.2 ? 1.18 : 1); p[i * 3 + 2] = .02 + push + P.getZ(i) * size + (size - 1) * -.05; bj[i * 4] = BONE['grip' + k]; bk[i * 4] = 255; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', M.at.normal); g.setAttribute('uv', M.at.uv); g.setAttribute('bj', new T.BufferAttribute(bj, 4)); g.setAttribute('bk', new T.BufferAttribute(bk, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
// lightning around a strong blade: two crossed cards of light
function auraOf({ k = 'R', size = 1, len = 1.2, up = .05, push = 0 }) {
  const s = k === 'L' ? 1 : -1, P = [], U = [], I = [], W = [], K = [], z0 = .1 * size, z1 = (len + .02) * size, h = .17 * Math.sqrt(size), n = 8;
  for (const f of [0, 1]) for (let i = 0; i <= n; i++) { const q = i / n, z = z0 + (z1 - z0) * q, y = up * q * q * 1.05; for (const e of [-1, 1]) { P.push(.83 * s + (f ? e * h * .7 : 0), 1.47 + y + (f ? 0 : e * h), .02 + push + z); U.push(1 - q, e * .5 + .5); W.push(BONE['grip' + k], 0, 0, 0); K.push(255, 0, 0, 0); } if (i < n) { const o = f * (n + 1) * 2 + i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('bj', new T.BufferAttribute(new Uint8Array(W), 4)); g.setAttribute('bk', new T.BufferAttribute(new Uint8Array(K), 4, true)); g.setIndex(I); return g;
}
const pole = (col, trim) => { const p = z => [-.83, 1.47, .02 + z], F = [1.571, 0, 0]; return [[G.tube(.0165, .0165, 1.42, 10), col, LACQ, 'gripR', p(-.24), F], [G.tube(.021, .021, .05, 10), trim, GOLDM, 'gripR', p(.46), F], [G.tube(.019, .019, .035, 10), trim, GOLDM, 'gripR', p(-.12), F], [G.cone(.019, .09, 8), trim, GOLDM, 'gripR', p(-.99), [-1.571, 0, 0]]]; };
const auraMat = col => { const m = new T.MeshBasicMaterial({ map: PICS.spark, color: col, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }); return skinned(m, true, null, true, true); };

// everything a samurai holds: layers and sculpted parts for a Cast. art: see ART in data.js. glow: 0 to 1
export function arm(style, [pic, turn = 0, colour = 1, bright = 1, edge], col, glow = 0, ink) {
  const layers = [], parts = [], size = SIZE[style], push = PUSH[style] || 0, I = MODELS.blades.info[pic], shine = Math.max(glow, pic === 3 ? 1 : 0), light = pic === 3 && !turn ? '#9a5cff' : col; let spark = null, aura = null;
  for (const k of style === 'twin' ? ['R', 'L'] : ['R']) {
    layers.push({ name: 'blades', geo: bladeOf(pic, { k, size, push }), tone: [turn, colour, bright * 1.1, 1], edge, lit: pic === 3 ? 2.2 : 0, tint: ink ? '#8a6ad8' : '#fff' });
    if (shine >= .3 && !ink) { const m = auraMat(light); aura = m.color.clone().multiplyScalar(pic === 3 ? 1.5 : .5 + shine * .8); m.color.copy(aura); layers.push({ name: 'blades', geo: auraOf({ k, size, push, len: I.len, up: I.tipy }), mat: m }); (spark ||= []).push(m); }
  }
  if (style === 'spear') parts.push(...pole(ink ? '#2a1c50' : '#2a1012', ink ? '#4a3a78' : '#d8a441')); return { layers, parts, spark, aura };
}

/* ---------- a strip of cloth that trails behind: scarves and the ends of a sash ---------- */
class Ribbon {
  constructor(group, { n = 12, w = .11, len = .15, col = '#a3172a', bone = 2, spot = [0, .2, -.12], out = 0, heavy = 2.6, air = 1 }, shape) {
    Object.assign(this, { n, w, len, bone, out, heavy, air }); this.spot = spotOn(shape, bone, new T.Vector3(...spot)); this.g = new T.BufferGeometry(); for (const k of ['position', 'normal']) this.g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 6), 3)); const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.g.setIndex(ix); const uv = new Float32Array(n * 4); for (let i = 0; i < n; i++) uv.set([0, i / (n - 1), 1, i / (n - 1)], i * 4); this.g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    this.R = [...Array(n)].map(() => ({ x: 0, y: 1.5, z: 0, px: 0, py: 1.5, pz: 0 })); this.m = new T.MeshStandardMaterial({ map: PICS.ribbon, color: col, emissive: col, emissiveMap: PICS.ribbon, emissiveIntensity: .12, roughness: .88, side: T.DoubleSide, alphaTest: .5 }); this.mesh = new T.Mesh(this.g, this.m); this.mesh.castShadow = true; this.mesh.frustumCulled = false; group.add(this.mesh);
  }
  move(dt, S, y, sc, reset) {
    const R = this.R, N = this.n, c = Math.cos(y), s = Math.sin(y), L = this.len * sc; if (reset || Math.hypot(R[0].x - S.x, R[0].z - S.z) > 4) R.forEach((p, i) => { p.x = p.px = S.x - s * i * L * .6; p.y = p.py = S.y - i * L * .7; p.z = p.pz = S.z - c * i * L * .6; }); R[0].x = S.x; R[0].y = S.y; R[0].z = S.z; const d = Math.min(dt, .033), w = this.t = (this.t || this.out * 9 + 1) + d;
    for (let i = 1; i < N; i++) { const p = R[i], vx = (p.x - p.px) * .93, vy = (p.y - p.py) * .93, vz = (p.z - p.pz) * .93; p.px = p.x; p.py = p.y; p.pz = p.z; p.x += vx + (Math.sin(w * 3 + i * .7) * 1.6 - s * 4 + 1.6 + c * this.out) * d * d * 5 * this.air; p.y += vy + (-this.heavy + Math.sin(w * 4.4 + i * .8) * 2.6) * d * d * 4; p.z += vz + (Math.cos(w * 2.3 + i * .6) * 1.4 - c * 4 - s * this.out) * d * d * 5 * this.air; }
    for (let n = 0; n < 3; n++) for (let i = 1; i < N; i++) { const a = R[i - 1], b = R[i], x = b.x - a.x, yy = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, yy, z) || 1, f = (l - L) / l * (i === 1 ? 1 : .5); b.x -= x * f; b.y -= yy * f; b.z -= z * f; if (i > 1) { a.x += x * f; a.y += yy * f; a.z += z * f; } if (b.y < .06) b.y = .06; if (i > 1) { const c = R[i - 2], X = b.x - c.x, Y = b.y - c.y, Z = b.z - c.z, q = Math.hypot(X, Y, Z) || .01, w = 1.72 * L; if (q < w) { const h = (w - q) / q * .5; b.x += X * h; b.y += Y * h; b.z += Z * h; } } }
    return w;
  }
  step(dt, S, y, sc, reset) {
    const w = this.move(dt, S, y, sc, reset), R = this.R, N = this.n, c = Math.cos(y), s = Math.sin(y), v = this.g.attributes.position; R.forEach((p, i) => { const k = i / (N - 1), h = this.w * (.45 + .55 * Math.min(1, k * 2.4)) * sc, t = Math.sin(w * 3.4 - i * .55) * .9 * Math.min(1, k * 1.6), u = Math.cos(t); v.setXYZ(i * 2, p.x + c * h * Math.sin(t), p.y + h * u, p.z - s * h * Math.sin(t)); v.setXYZ(i * 2 + 1, p.x - c * h * Math.sin(t), p.y - h * u, p.z + s * h * Math.sin(t)); }); v.needsUpdate = true; this.g.computeVertexNormals();
  }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.m.dispose(); }
}

// links of iron with a weight at the end
class Chain extends Ribbon {
  constructor(group, col, shape) {
    super(group, { n: 15, w: 0, len: .062, bone: 12, spot: [0, 0, -.3], heavy: 9, air: .12 }, shape); this.mesh.visible = false; const ring = new T.TorusGeometry(.021, .0062, 5, 10); ring.scale(1, 1.55, 1); this.iron = new T.MeshStandardMaterial({ color: '#8d929c', metalness: .8, roughness: .38 }); this.gold = new T.MeshStandardMaterial({ color: col, metalness: .7, roughness: .35 });
    this.links = new T.InstancedMesh(ring, this.iron, 28); this.weight = new T.Mesh(new T.OctahedronGeometry(.058, 1), this.gold); for (const m of [this.links, this.weight]) { m.castShadow = true; m.frustumCulled = false; group.add(m); }
  }
  step(dt, S, y, sc, reset) {
    this.move(dt, S, y, sc, reset); const R = this.R, o = _link; let n = 0; for (let i = 1; i < this.n; i++) for (const h of [.25, .75]) { const a = R[i - 1], b = R[i]; o.position.set(a.x + (b.x - a.x) * h, a.y + (b.y - a.y) * h, a.z + (b.z - a.z) * h); _v.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); o.quaternion.setFromUnitVectors(_up, _v); if (n & 1) o.quaternion.multiply(_qtr); o.scale.setScalar(sc); o.updateMatrix(); this.links.setMatrixAt(n++, o.matrix); }
    this.links.instanceMatrix.needsUpdate = true; const e = R[this.n - 1]; this.weight.position.set(e.x, e.y, e.z); this.weight.scale.set(sc, sc * 1.35, sc);
  }
  dispose() { super.dispose(); for (const m of [this.links, this.weight]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } this.links.dispose(); }
}
const _link = new T.Object3D(), _qtr = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);

/* ---------- a cape: a net of points that hangs from the shoulders and cannot pass through the body ---------- */
const CW = 7, CH = 11, FW = 13, FH = 21, NP = CW * CH;
const BODY = [[2, [0, .1, .0], 1, [0, 0, .0], .152], [1, [0, .06, .0], 0, [0, -.06, .0], .15], [14, [0, -.02, 0], 14, [0, -.4, .02], .1], [18, [0, -.02, 0], 18, [0, -.4, .02], .1], [15, [0, -.04, 0], 15, [0, -.34, -.02], .072], [19, [0, -.04, 0], 19, [0, -.34, -.02], .072]].map(([a, p, b, q, r]) => [a, new T.Vector3(...p), b, new T.Vector3(...q), r]);
const LINKS = (() => { const o = [], id = (i, j) => j * CW + i; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { if (j) o.push([id(i, j - 1), id(i, j), 1]); if (i) o.push([id(i - 1, j), id(i, j), .9]); if (i && j) o.push([id(i - 1, j - 1), id(i, j), .4], [id(i, j - 1), id(i - 1, j), .4]); if (j > 1) o.push([id(i, j - 2), id(i, j), .25]); if (i > 1) o.push([id(i - 2, j), id(i, j), .35]); } return o; })();
// a flat back of iron plates needs more room
const PLATE = [.19, .06, -.08].map(y => [2, new T.Vector3(-.09, y, -.108), 2, new T.Vector3(.09, y, -.108), .085]);
class Cape {
  constructor(group, { w = .53, h = 1.15, map, tint = '#fff', tone, drop = 0, bulk = 0, pin = bulk }, shape) {
    this.all = 1;
    const wide = shape ? shape.S[2][0] : 1, tall = shape ? (shape.at[2][1] + .24 * shape.S[2][1]) / 1.555 : 1; w *= wide; h *= tall; this.body = (bulk > .05 ? [...BODY, ...PLATE] : BODY).map(([a, p, b, q, r]) => { const s = shape?.S[a]; return [a, spotOn(shape, a, p.clone()), b, spotOn(shape, b, q.clone()), (r + (a < 3 ? bulk : 0)) * (s ? (s[0] + s[2]) / 2 : 1)]; });
    this.w = w; this.h = h; this.p = new Float32Array(NP * 3); this.o = new Float32Array(NP * 3); this.rest = LINKS.map(([a, b]) => Math.hypot((a % CW - b % CW) * w / (CW - 1), ((a / CW | 0) - (b / CW | 0)) * h / (CH - 1))); this.t = Math.random() * 9;
    // where the top hangs, as seen from the chest joint
    this.pin = [...Array(CW * 2)].map((_, i) => { const u = (i % CW) / (CW - 1) * 2 - 1, row = i / CW | 0; return new T.Vector3(-u * w * .5, .235 - row * .1 - u * u * .035 - drop, (-.142 - pin * (.8 + row * .2) - row * .036 + u * u * .035) * (shape ? shape.S[2][2] : 1)); });
    const g = this.g = new T.BufferGeometry(), U = [], I = []; for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { U.push(i / (FW - 1), j / (FH - 1)); if (i && j) { const a = (j - 1) * FW + i - 1, b = j * FW + i - 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(FW * FH * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(FW * FH * 3), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = this.m = new T.MeshStandardMaterial({ map, color: tint, roughness: .92, side: T.DoubleSide, alphaTest: .45 }); if (tone) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ vec3 c = diffuseColor.rgb; float a = ${tone[0].toFixed(3)}, gr = dot(c, vec3(.3,.59,.11)); vec3 k = vec3(.57735); c = c*cos(a) + cross(k,c)*sin(a) + k*dot(k,c)*(1.-cos(a)); diffuseColor.rgb = max(vec3(0.), mix(vec3(gr), c, ${tone[1].toFixed(3)}))*${tone[2].toFixed(3)}; }`); }; m.customProgramCacheKey = () => 'cape' + (tone || '');
    this.mesh = new T.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .45, side: T.DoubleSide }); group.add(this.mesh);
  }
  // J: joints in the world, as [position, turn]; sc: size of the samurai
  step(dt, J, y, sc, reset) {
    const P = this.p, O = this.o, c = J[2], s = Math.sin(y), co = Math.cos(y), v = _v; if (reset || Math.hypot(P[0] - c[0].x, P[1] - c[0].y, P[2] - c[0].z) > 2.5) reset = true;
    const pins = this.pin.map(q => v.copy(q).applyQuaternion(c[1]).multiplyScalar(sc).add(c[0]).toArray());
    if (reset) for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const k = (j * CW + i) * 3, a = pins[CW + i], d = Math.max(0, j - 1) * this.h / (CH - 1) * sc; const q = j < 1 ? pins[i] : a; P[k] = O[k] = q[0] - s * d * .12; P[k + 1] = O[k + 1] = q[1] - d; P[k + 2] = O[k + 2] = q[2] - co * d * .12; }
    const body = this.body.map(([a, p, b, q, r]) => [p.clone().applyQuaternion(J[a][1]).multiplyScalar(sc).add(J[a][0]), q.clone().applyQuaternion(J[b][1]).multiplyScalar(sc).add(J[b][0]), r * sc]);
    this.left = Math.min(.05, (this.left || 0) + dt); let n = 0; if (reset) this.left = .0167; while (this.left >= .0166 && n++ < 3) {
      this.left -= .0166; this.t += .0166; const t = this.t, d2 = .0166 * .0166, wx = Math.sin(t * 1.1) * 1.4 + 1.2, wz = Math.cos(t * .8) * 1.2; for (let i = CW * 2; i < NP; i++) { const k = i * 3, u = i % CW, j = i / CW | 0, f = Math.sin(t * 3.1 + u * .7 + j * .45) * 1.6 + Math.sin(t * 5.3 + j * .8) * .8; const vx = (P[k] - O[k]) * .965, vy = (P[k + 1] - O[k + 1]) * .965, vz = (P[k + 2] - O[k + 2]) * .965; O[k] = P[k]; O[k + 1] = P[k + 1]; O[k + 2] = P[k + 2]; P[k] += vx + (wx - s * f) * d2; P[k + 1] += vy - 11 * d2; P[k + 2] += vz + (wz - co * f) * d2; }
      for (let i = 0; i < CW * 2; i++) { const k = i * 3; for (let a = 0; a < 3; a++) { O[k + a] = P[k + a]; P[k + a] = pins[i][a]; } }
      for (let it = 0; it < 4; it++) { for (let l = 0; l < LINKS.length; l++) { const [a, b, st] = LINKS[l], i = a * 3, j = b * 3, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], D = Math.hypot(dx, dy, dz) || 1e-4, R = this.rest[l] * sc, e = (D - R) / D * st; if (st < .5 && D > R) continue; const wa = a < CW * 2 ? 0 : 1, wb = b < CW * 2 ? 0 : 1, w = wa + wb; if (!w) continue; const f = e / w; P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[j] -= dx * f * wb; P[j + 1] -= dy * f * wb; P[j + 2] -= dz * f * wb; }
        if (it & 1) for (let i = CW * 2; i < NP; i++) { const k = i * 3; for (const [a, b, r] of body) { const ax = b.x - a.x, ay = b.y - a.y, az = b.z - a.z, px = P[k] - a.x, py = P[k + 1] - a.y, pz = P[k + 2] - a.z, q = clamp((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az || 1), 0, 1), X = px - ax * q, Y = py - ay * q, Z = pz - az * q, D = Math.hypot(X, Y, Z); if (D < r) { const f = (r - D) / (D || 1e-4); P[k] += X * f; P[k + 1] += Y * f; P[k + 2] += Z * f; // rub a little against the armour
          O[k] += (P[k] - O[k]) * .2; O[k + 1] += (P[k + 1] - O[k + 1]) * .2; O[k + 2] += (P[k + 2] - O[k + 2]) * .2; } } if (P[k + 1] < .03) P[k + 1] = .03; } }
    }
    // a finer net through the same points
    const F = this.g.attributes.position.array, at4 = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k), row = _row; for (let j = 0; j < CH; j++) for (let i = 0; i < FW; i++) { const x = i * (CW - 1) / (FW - 1), b = Math.min(CW - 2, x | 0), k = x - b, a = Math.max(0, b - 1), e = b + 1, f = Math.min(CW - 1, b + 2), J0 = j * CW; for (let z = 0; z < 3; z++) row[(j * FW + i) * 3 + z] = at4(P[(J0 + a) * 3 + z], P[(J0 + b) * 3 + z], P[(J0 + e) * 3 + z], P[(J0 + f) * 3 + z], k); }
    for (let j = 0; j < FH; j++) { const y1 = j * (CH - 1) / (FH - 1), b = Math.min(CH - 2, y1 | 0), k = y1 - b, a = Math.max(0, b - 1), e = b + 1, f = Math.min(CH - 1, b + 2); for (let i = 0; i < FW * 3; i++) F[j * FW * 3 + i] = at4(row[a * FW * 3 + i], row[b * FW * 3 + i], row[e * FW * 3 + i], row[f * FW * 3 + i], k); }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.m.dispose(); this.mesh.customDepthMaterial.dispose(); }
}
const _row = new Float32Array(CH * FW * 3), _v = new T.Vector3(), _spot = new T.Vector3(), _up = new T.Vector3(0, 1, 0), _qy = new T.Quaternion();

/* ---------- hair in a long tail, and the long sleeves of a kimono ---------- */
const TN = 13, TR = 9;
class Tail extends Ribbon {
  constructor(group, shape, low) {
    super(group, { n: TN, w: 0, len: .062, bone: 13, spot: low ? [0, -.055, -.09] : [0, .045, -.105], heavy: 9, air: .3 }, shape); this.m.dispose(); const g = this.g, U = [], I = []; g.dispose();
    for (let i = 0; i < TN; i++) for (let j = 0; j <= TR; j++) { U.push(j / TR * 2, i / (TN - 1)); if (i && j) { const a = (i - 1) * (TR + 1) + j - 1, b = a + TR + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const h = this.g = this.mesh.geometry = new T.BufferGeometry(); for (const k of ['position', 'normal']) h.setAttribute(k, new T.BufferAttribute(new Float32Array(TN * (TR + 1) * 3), 3)); h.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); h.setIndex(I);
    PICS.hair.wrapS = T.RepeatWrapping; this.m = this.mesh.material = new T.MeshStandardMaterial({ map: PICS.hair, color: '#d8d0d8', roughness: .56, envMapIntensity: .7, side: T.DoubleSide, alphaTest: .5 });
  }
  step(dt, S, y, sc, reset, J, body) {
    this.move(dt, S, y, sc, reset); const R = this.R, P = this.g.attributes.position, N = this.g.attributes.normal, s = Math.sin(y), c = Math.cos(y);
    // the first piece leaves the knot backwards, and the hair stays outside the back
    R[1].x = S.x - s * .045 * sc; R[1].y = S.y - .012 * sc; R[1].z = S.z - c * .045 * sc; for (let i = 2; i < TN; i++) outside(R[i], body, .028 * sc);
    for (let i = 0; i < TN; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(TN - 1, i + 1)], k = i / (TN - 1), r = (k < .06 ? .021 : .021 + .034 * Math.sin(Math.min(1, (k - .06) * 2.6) * 1.571) - .043 * k ** 2.6) * sc; _v.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); _ea.set(c, 0, -s).addScaledVector(_v, -_v.dot(_ea)).normalize(); _eb.crossVectors(_v, _ea); for (let j = 0; j <= TR; j++) { const q = j / TR * 6.2832, X = Math.cos(q), Y = Math.sin(q) * .72, o = i * (TR + 1) + j; P.setXYZ(o, R[i].x + (_ea.x * X + _eb.x * Y) * r, R[i].y + (_ea.y * X + _eb.y * Y) * r, R[i].z + (_ea.z * X + _eb.z * Y) * r); N.setXYZ(o, _ea.x * X + _eb.x * Y, _ea.y * X + _eb.y * Y, _ea.z * X + _eb.z * Y); } }
    P.needsUpdate = N.needsUpdate = true;
  }
}
// pushes a point out of the capsules of the body
const outside = (p, body, more) => { for (const [a, b, r0] of body) { const r = r0 + more, ax = b.x - a.x, ay = b.y - a.y, az = b.z - a.z, q = clamp(((p.x - a.x) * ax + (p.y - a.y) * ay + (p.z - a.z) * az) / (ax * ax + ay * ay + az * az || 1), 0, 1), X = p.x - a.x - ax * q, Y = p.y - a.y - ay * q, Z = p.z - a.z - az * q, D = Math.hypot(X, Y, Z); if (D < r) { const f = (r - D) / (D || 1e-4); p.x += X * f; p.y += Y * f; p.z += Z * f; } } };
const SW = 7, SH = 7, SC = 13, SD = 8, SA = 4, SL = SD * 2 + SA - 1; // points of the cloth, then columns, rows and the arc over the arm of what is drawn
class Sleeve {
  constructor(group, side, { map, tint = '#fff', lining = [.42, .045, .12] }, shape) {
    this.all = 1; this.o = side > 0 ? 3 : 8; this.side = side; this.r = .083 * (shape ? shape.S[3][1] * 1.06 : 1); this.long = shape ? (shape.len[0] + shape.len[1]) / .52 : 1; this.P = [...Array(SW * SH)].map(() => ({ x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 })); this.L = [...Array(SW)].map((_, i) => (.09 + .37 * (i / (SW - 1)) ** .8) * this.long / (SH - 1));
    const g = this.g = new T.BufferGeometry(), U = [], I = [], n = SL + 1; for (let i = 0; i < SC; i++) for (let k = 0; k < n; k++) { U.push(i / (SC - 1), k < SD ? 1 - k / (SD - 1) * .94 : k < SD + SA ? .04 : .06 + (k - SD - SA) / (SD - 1) * .94); if (i && k) { const a = (i - 1) * n + k - 1, b = i * n + k - 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(SC * n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(SC * n * 3), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    // silk of another colour on the inside
    this.m = new T.MeshStandardMaterial({ map, color: tint, roughness: .78, side: T.DoubleSide }); this.m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nif (gl_FrontFacing) diffuseColor.rgb = vec3(${lining.join()});`); }; this.m.customProgramCacheKey = () => 'sleeve' + lining; this.mesh = new T.Mesh(g, this.m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; group.add(this.mesh); this.t = side; this.row = [...Array(SC * SD)].map(() => new T.Vector3());
  }
  step(dt, J, y, sc, reset, body) {
    const P = this.P, [A, E, W] = [J[this.o][0], J[this.o + 1][0], J[this.o + 2][0]], pin = [...Array(SW)].map((_, i) => { const k = i / (SW - 1); return k < .32 ? A.clone().lerp(E, .42 + .58 * k / .32) : E.clone().lerp(W, (k - .32) / .68 * .97); }), down = this.r * .55 * sc; for (const p of pin) p.y -= down;
    if (reset || Math.hypot(P[0].x - pin[0].x, P[0].y - pin[0].y, P[0].z - pin[0].z) > 2) { reset = true; for (let i = 0; i < SW; i++) for (let j = 0; j < SH; j++) { const p = P[j * SW + i], q = pin[i]; p.x = p.a = q.x; p.y = p.b = q.y - j * this.L[i] * sc; p.z = p.c = q.z; } }
    this.left = reset ? .0167 : Math.min(.05, (this.left || 0) + dt); const link = (a, b, L, f, soft) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, D = Math.hypot(x, y, z) || 1e-4; if (soft && D > L * .55 && D < L * 1.25) return; const e = (D - (soft ? clamp(D, L * .55, L * 1.25) : L)) / D, u = f ? e * .5 : 0, v = f ? e * .5 : e; a.x += x * u; a.y += y * u; a.z += z * u; b.x -= x * v; b.y -= y * v; b.z -= z * v; };
    for (let n = 0; this.left >= .0166 && n < 3; n++) { this.left -= .0166; this.t += .0166; const d = .0166 ** 2; for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const p = P[j * SW + i]; if (!j) { p.a = p.x; p.b = p.y; p.c = p.z; p.x = pin[i].x; p.y = pin[i].y; p.z = pin[i].z; continue; } const vx = (p.x - p.a) * .955, vy = (p.y - p.b) * .955, vz = (p.z - p.c) * .955, w = Math.sin(this.t * 2.6 + i * .6 + j * .5); p.a = p.x; p.b = p.y; p.c = p.z; p.x += vx + (w * 1.1 + .6) * d; p.y += vy - 10 * d; p.z += vz + Math.cos(this.t * 2.1 + i * .5) * 1.1 * d; }
      for (let it = 0; it < 3; it++) { for (let j = 1; j < SH; j++) for (let i = 0; i < SW; i++) { const p = P[j * SW + i]; link(P[(j - 1) * SW + i], p, this.L[i] * sc, j > 1); if (i) link(P[j * SW + i - 1], p, pin[i - 1].distanceTo(pin[i]) + .004, 1, 1); } } for (let k = SW; k < SW * SH; k++) { outside(P[k], body, .012 * sc); if (P[k].y < .05) P[k].y = .05; } }
    // a finer curtain, then a bag around it: up in front, over the arm, down behind
    const cr = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k), F = this.row, pt = (i, j) => P[clamp(j, 0, SH - 1) * SW + clamp(i, 0, SW - 1)], V = this.g.attributes.position; for (let j = 0; j < SD; j++) for (let i = 0; i < SC; i++) { const x = i * (SW - 1) / (SC - 1), z = j * (SH - 1) / (SD - 1), a = Math.min(SW - 2, x | 0), b = Math.min(SH - 2, z | 0), f = F[j * SC + i]; for (const k of ['x', 'y', 'z']) { const q = []; for (let r = -1; r < 3; r++) q.push(cr(pt(a - 1, b + r)[k], pt(a, b + r)[k], pt(a + 1, b + r)[k], pt(a + 2, b + r)[k], x - a)); f[k] = cr(...q, z - b); } }
    for (let i = 0; i < SC; i++) { const a = F[Math.max(0, i - 1)], b = F[Math.min(SC - 1, i + 1)], r = this.r * sc * (1 - .16 * i / (SC - 1)), n = SL + 1; _v.copy(b).sub(a).normalize(); _ea.copy(F[SC * (SD - 1) + i]).sub(F[i]).normalize(); _eb.crossVectors(_v, _ea).normalize(); _ea.crossVectors(_eb, _v).normalize();
      for (let k = 0; k < n; k++) { const o = i * n + k; if (k >= SD && k < SD + SA) { const q = (k - SD + .5) / SA * Math.PI, c = Math.cos(q), s = Math.sin(q); V.setXYZ(o, F[i].x + (_eb.x * c - _ea.x * s) * r - _ea.x * down * .9, F[i].y + (_eb.y * c - _ea.y * s) * r - _ea.y * down * .9, F[i].z + (_eb.z * c - _ea.z * s) * r - _ea.z * down * .9); continue; } const front = k < SD, j = front ? SD - 1 - k : k - SD - SA, f = F[j * SC + i], w = r * (.12 + .88 * (1 - j / (SD - 1)) ** 1.5) * (front ? 1 : -1); V.setXYZ(o, f.x + _eb.x * w, f.y + _eb.y * w, f.z + _eb.z * w); } }
    V.needsUpdate = true; this.g.computeVertexNormals();
  }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.m.dispose(); }
}
// the hands and legs of the shared body, without the armour between them
const LIMB = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21], limbs = hi => { const k = 'limbs' + hi; let ix = fits.get(k); const g = bodyOf('suit', hi); if (!ix) { const J = MODELS.suit.at.bj.array, K = MODELS.suit.at.bk.array, on = new Uint8Array(J.length / 4), a = g.index.array, out = []; for (let i = 0; i < on.length; i++) { let s = 0; for (let q = 0; q < 4; q++) if (LIMB.includes(J[i * 4 + q])) s += K[i * 4 + q]; const P = MODELS.suit.at.position, x = Math.abs(P.getX(i)), y = P.getY(i); on[i] = s > 150 && (y > 1.2 ? x > .6 : y < .43); } for (let i = 0; i < a.length; i += 3) if (on[a[i]] && on[a[i + 1]] && on[a[i + 2]]) out.push(a[i], a[i + 1], a[i + 2]); fits.set(k, ix = new T.BufferAttribute(new Uint16Array(out), 1)); } g.setIndex(ix); return g; };

/* ---------- a war banner on a pole behind the back ---------- */
const FX = 5, FY = 13;
class Flag {
  constructor(group, map, tint, shape) {
    this.all = 1; this.k = shape ? shape.S[2][1] : 1; this.back = shape ? shape.S[2][2] : 1; this.t = 0; this.vx = this.vz = 0; this.g = new T.PlaneGeometry(1, 1, FX - 1, FY - 1); { const u = this.g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); } this.m = new T.MeshStandardMaterial({ map, color: tint, roughness: .9, side: T.DoubleSide, alphaTest: .45 }); this.mesh = new T.Mesh(this.g, this.m); this.mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .45, side: T.DoubleSide });
    this.wood = new T.MeshStandardMaterial({ color: '#2a1a12', roughness: .55 }); this.gold = new T.MeshStandardMaterial({ color: '#c8923c', metalness: .85, roughness: .35 }); const at = (g, m, x, y, r = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, 0); o.rotation.z = r; o.castShadow = true; return o; };
    this.lean = new T.Quaternion().setFromEuler(new T.Euler(-.10, 0, .17)); this.pole = new T.Group(); this.pole.add(at(new T.CylinderGeometry(.012, .016, 1.2, 8), this.wood, 0, .6), at(new T.CylinderGeometry(.008, .008, .29, 6), this.wood, -.135, 1.15, 1.571), at(new T.ConeGeometry(.026, .09, 8), this.gold, 0, 1.24), at(new T.SphereGeometry(.018, 8, 6), this.gold, -.28, 1.15)); for (const m of [this.mesh, this.pole]) { m.castShadow = true; m.frustumCulled = false; group.add(m); }
  }
  step(dt, J, y, sc, reset) {
    const [p, q] = J[2], P = this.pole; P.position.set(0, -.02 * this.k, -.20 * this.back).multiplyScalar(sc).applyQuaternion(q).add(p); if (reset || !this.last) { this.last = P.position.clone(); this.vx = this.vz = 0; }
    // the pole follows the back, but stays more upright than the man
    P.quaternion.setFromAxisAngle(_up, y).slerp(q, .55).multiply(this.lean); P.scale.setScalar(sc); const d = Math.max(dt, .004), e = Math.min(1, dt * 7); this.vx += ((P.position.x - this.last.x) / d - this.vx) * e; this.vz += ((P.position.z - this.last.z) / d - this.vz) * e; this.last.copy(P.position); this.t += dt;
    const V = this.g.attributes.position, c = Math.cos(y), s = Math.sin(y), slow = clamp((this.vx * s + this.vz * c) * .035, -.22, .22), t = this.t; for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) { const u = i / (FX - 1), v = j / (FY - 1), free = u * (.25 + .75 * v); _v.set(-.012 - (1 - free * .05) * .27 * u, 1.14 - v * .62, -slow * free * 1.6 + Math.sin(t * 4.2 - u * 3.4 - v * 2.6) * .045 * free + Math.sin(t * 2.3 + v * 5) * .02 * v).multiplyScalar(sc).applyQuaternion(P.quaternion).add(P.position); V.setXYZ(j * FX + i, _v.x, _v.y, _v.z); } V.needsUpdate = true; this.g.computeVertexNormals();
  }
  dispose() { for (const m of [this.mesh, this.pole]) m.removeFromParent(); this.g.dispose(); this.m.dispose(); this.mesh.customDepthMaterial.dispose(); for (const o of this.pole.children) o.geometry.dispose(); this.wood.dispose(); this.gold.dispose(); }
}
/* ---------- small lights that follow their caller ---------- */
class Souls {
  constructor(group, n, col) { this.all = 1; this.t = Math.random() * 9; this.m = new T.SpriteMaterial({ map: PICS.soul, color: col, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); this.w = new T.SpriteMaterial({ map: PICS.soul, color: '#eaf4ff', transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); this.l = [...Array(n)].map((_, i) => { const p = new T.Vector3(), dots = [...Array(5)].map((_, k) => { const s = new T.Sprite(k ? this.m : this.w); s.position.y = -9; group.add(s); return s; }); return { p, dots, a: i / n * 6.2832 }; }); }
  step(dt, J, y, sc, reset) {
    this.t += dt; const t = this.t, c = J[2][0]; for (const o of this.l) { const a = o.a + t * .9, r = (.56 + .07 * Math.sin(t * 1.3 + o.a)) * sc; _v.set(c.x + Math.sin(a) * r, c.y + (.12 + .24 * Math.sin(t * 1.1 + o.a * 2)) * sc, c.z + Math.cos(a) * r); if (reset) o.p.copy(_v); else o.p.lerp(_v, 1 - Math.exp(-dt * 7));
      // the light in front, and a tail that lags behind it
      o.dots.forEach((s, k) => { if (reset) s.position.copy(o.p); else if (k) s.position.lerp(o.dots[k - 1].position, 1 - Math.exp(-dt * 16)); else s.position.copy(o.p); s.scale.setScalar(sc * (k ? .30 - k * .045 : .24) * (1 + .12 * Math.sin(t * 9 + o.a + k))); }); }
  }
  dispose() { for (const o of this.l) for (const s of o.dots) s.removeFromParent(); this.m.dispose(); this.w.dispose(); }
}

/* ---------- the light a fast blade leaves in the air. It follows the real edge from one moment to the next ---------- */
const EDGE = 44;
class Edge {
  constructor(group, bone) {
    this.bone = bone; this.a = [...Array(EDGE)].map(() => ({ p: new T.Vector3(), q: new T.Vector3(), t: 9, w: 0 })); const g = this.g = new T.BufferGeometry(), I = []; for (const [k, n] of [['position', 3], ['dat', 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(EDGE * 2 * n), n).setUsage(T.DynamicDrawUsage)); for (let i = 0; i < EDGE - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I);
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uC: { value: new T.Color('#fff') }, uK: { value: 1 } },
      vertexShader: `attribute vec3 dat; varying vec3 vD; void main(){ vD = dat; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vD; uniform vec3 uC; uniform float uK; void main(){ float a = vD.y*pow(max(0., 1.-vD.x), 1.6), e = smoothstep(.5, 1., vD.z), rim = pow(vD.z, 9.); a *= (e*.42 + rim*.9)*(.74 + .26*sin(vD.z*57. + sin(vD.z*19.)*2.4)); if (a < .004) discard; vec3 c = mix(uC, vec3(1.), .55 + rim*.4); gl_FragColor = vec4(c*a*1.5*uK, a*.4); }` });
    this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; group.add(this.mesh); this.last = null; this.on = 0;
  }
  // a new moment of the edge. w: how bright. fresh: a new stroke, which has nothing to do with the last one
  add(p, q, w, fresh) { if (fresh) for (const o of this.a) { o.p.copy(p); o.q.copy(q); o.t = 9; o.w = 0; } this.rise = w > 0 ? Math.min(1, (this.rise || 0) + .16) : 0; const o = this.a.pop(); o.p.copy(p); o.q.copy(q); o.t = 0; o.w = w * this.rise; this.a.unshift(o); this.on = .3; }
  step(dt, life) { if ((this.on -= dt) < 0) { this.mesh.visible = false; return; } this.mesh.visible = true; const P = this.g.attributes.position, D = this.g.attributes.dat; this.a.forEach((o, i) => { o.t += dt; const k = Math.min(1, o.t / life); P.setXYZ(i * 2, o.p.x, o.p.y, o.p.z); P.setXYZ(i * 2 + 1, o.q.x, o.q.y, o.q.z); D.setXYZ(i * 2, k, o.w, 0); D.setXYZ(i * 2 + 1, k, o.w, 1); }); P.needsUpdate = D.needsUpdate = true; }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.m.dispose(); }
}

/* ---------- what a look needs before it can be worn ---------- */
const BASE = ['head', 'blades'];
// who: one of HEROES, if they have a face of their own
export function needs(look, who) { const m = wearOf('suit', look?.suit)?.body ? [...BASE] : ['suit', ...BASE], p = ['spark', 'ribbon', ...(who?.tail ? ['hair'] : []), ...(who?.souls ? ['soul'] : [])], add = x => { m.push(...(x?.models || [])); p.push(...(x?.pics || [])); }; for (const slot in WEAR) add(wearOf(slot, look?.[slot])); if (who?.head) m.push(who.head); return [m, p]; }
export const canWear = (look, who) => { const [m, p] = needs(look, who); return m.every(n => MODELS[n]) && p.every(n => PICS[n]); };
export const fetchLook = (look, step, who) => { const [m, p] = needs(look, who); return Promise.all([loadModels(m, step), loadPics(p)]); };

/* ---------- a samurai ---------- */
export class Hero {
  constructor(o = {}) {
    this.o = { ...o }; this.root = new T.Object3D(); this.scarf = new T.Group(); this.fx = new T.Vector4(0, 0, 0, 0); this.tier = 1; this.style = 'katana'; this.col = '#e8edf4'; this.art = [1]; this.t = Math.random(); this.ph = 0; this.run = 0; this.sw = 9; this.mv = CUTS[0]; this.row = 0; this.mix = [0, 0, 0]; this.dirty = 1; this.strips = []; this.J = [...Array(22)].map(() => [new T.Vector3(), new T.Quaternion()]);
  }
  // who: one of HEROES. look: { suit, helm, mask, cape }, or nothing for their own clothes
  setBody(h, look) { look ||= h.wear; const k = Object.values(look).join(); if (h !== this.o.who || k !== this.lk) { this.o.who = h; this.look = { ...h.wear, ...look }; this.lk = k; this.dirty = 1; } }
  setTier(n) { if (n !== this.tier) { this.tier = n; this.dirty = 1; } }
  setSword(style, col, lv = 1, rank = 0, art) { const k = style + col + (lv >= 10) + rank + art; if (k === this.key) return; this.key = k; this.style = style; this.col = col; this.rank = rank; this.art = art || [1]; this.glow = lv >= 10 ? .9 : [0, 0, 0, .3, .6][rank]; this.dirty = 1; }
  build() {
    this.dirty = 0; const h = this.o.who || {}, shape = SHAPES[this.shape = h.shape], look = this.look || {}, ink = this.o.ink; if (!canWear(look, h)) { this.wait = look; fetchLook(look, undefined, h).then(() => { if (this.wait === look && !this.gone) this.dirty = 1; }).catch(() => {}); return; }
    const t = this.tier, hi = this.o.hi ?? true, L = Object.fromEntries(Object.keys(WEAR).map(s => [s, wearOf(s, look[s])])), lit = [.95, 1.03, 1.12, 1.22][t] * 1.12, sat = ink ? .1 : [.88, .96, 1, 1.04][t], glow = ink ? [.22, .1, .5, -2] : undefined, base = { hi, tint: ink ? '#4a3a78' : '#fff', glow, rough: [1, .92, .82, .72][t] };
    const dress = (name, x = {}, more = {}) => ({ name, ...base, ...more, tint: ink ? base.tint : x.tint || '#fff', tone: [x.tone?.[0] || 0, sat * (x.tone?.[1] ?? 1), lit * (x.tone?.[2] ?? 1), 1] }), S = L.suit, covered = L.helm?.covers, layers = [dress(S.body || 'suit', S, { ...(S.pic && { map: PICS[S.pic + '-c'], orm: PICS[S.pic + '-m'] }), keep: true, lit: S.lit, ...(S.glow && !ink && { glow: S.glow }) })], parts = [];
    for (const m of S.shells || []) layers.push(dress(m, S, { cut: m !== 'plate' })); if (S.limbs) layers.push(dress('suit', {}, { geo: limbs(hi), map: PICS[S.limbs + '-c'], orm: PICS[S.limbs + '-m'], keep: true, tone: [0, .25, .5 * lit, 1] }));
    const aside = L.mask?.aside, full = !aside && FULL[L.mask?.model]; const face = h.head || 'head'; layers.push(dress(face, full ? { tone: [0, .1, .13] } : {}, { hi: hi && !covered, rough: 1, ...(full ? { geo: fitted(face, hi && !covered, 'hood', hood) } : covered && h.head && { geo: fitted(face, false, 'hat', flat) }) }));
    // dark leggings under the kimono, with a rose band below the knee
    if (S.limbs) for (const s of [1, -1]) { const X = .118 * s, c = ink ? '#2a1c50' : '#211c22', b = ink ? '#4a3a78' : '#8f2745', L = s > 0 ? 'L' : 'R'; parts.push([G.tube(.092, .074, .44, 14), c, CLOTH, 'thigh' + L, [X, .72, .006]], [G.ball(.074, 14, 10), c, CLOTH, 'shin' + L, [X, .5, .012]], [G.tube(.072, .07, .12, 14), c, CLOTH, 'shin' + L, [X, .445, .004]], [G.tube(.083, .087, .03, 16), b, CLOTH, 'shin' + L, [X, .425, .0]], [G.tube(.086, .084, .014, 16), ink ? b : '#c08f45', ink ? CLOTH : GOLDM, 'shin' + L, [X, .403, .0]]); }
    const low = covered; if (h.tail) parts.push([G.ring(.026, .011, 6.2832, 14), ink ? '#4a3a78' : h.tail.tie, CLOTH, 'head', low ? [0, 1.6, -.085] : [0, 1.652, -.1], [low ? .9 : .25, 0, 0]], [G.ball(.04, 12, 8), ink ? '#2a1c50' : '#16141a', HAIR, 'head', low ? [0, 1.605, -.07] : [0, 1.647, -.078], , [1, 1.05, .62]]);
    if (L.mask?.model) layers.push(dress(L.mask.model, L.mask, { ...(aside && { geo: fitted('foxmask', hi, covered ? 'side2' : 'side', beside(covered ? 1.04 : 1), covered ? 1.755 : 9) }), ...(full && { geo: fitted(L.mask.model, hi, covered ? L.helm.model : 'bare', full[covered ? 1 : 0], covered ? (L.helm.model === 'kasa' ? 1.8 : 1.775) : 9) }), map: L.mask.pic && PICS[L.mask.pic], rough: L.mask.rough ?? (aside ? 1 : .5), metal: L.mask.model === 'menpo' ? .35 : 1 }));
    // cloth wound around the neck, below a hood
    if (L.helm?.model === 'hood') for (const [y, r, w, c] of [[1.475, .098, .036, '#1b1822'], [1.515, .084, .034, L.cape?.ribbon || '#241f2e'], [1.552, .074, .028, '#1b1822']]) parts.push([G.ring(r, w, 6.2832, 20), ink ? '#2a1c50' : c, CLOTH, 'chest', [0, y, .012 + (y - 1.47) * .15], [1.571 + .16, 0, 0], [1.08, 1, 1]]);
    if (L.helm?.model) layers.push(dress(L.helm.model, L.helm, { ...(L.helm.dye && { dye: L.helm.dye }), ...(L.helm.model === 'kabuto' && { geo: fitted('kabuto', hi, 'tip', tipped) }) })); if (L.helm?.crest) parts.push(...tipParts(crest(L.helm.crest, ink ? '#4a3a78' : L.helm.metal || '#e0a23c', L.helm.steel ? STEEL : GOLDM, L.helm.size))); if (L.helm?.bits) parts.push(...BITS[L.helm.bits](...(L.helm.cols || []))); if (L.cape?.bits) parts.push(...BITS[L.cape.bits](...(L.cape.cols || []))); for (const m of L.cape?.shells || []) layers.push(dress(m, L.cape, { cut: true }));
    // the katana
    const w = arm(this.style, this.art, this.col, this.glow, ink); if (ink) for (const l of w.layers) l.glow = glow; layers.push(...w.layers); parts.push(...w.parts); this.spark = w.spark; this.aura = w.aura;
    this.cast?.dispose(); this.cast = new Cast(this.root, parts, 1, layers, this.shape); this.pop(this.popK || 0);
    // cloth that moves by itself
    for (const s of this.strips) s.dispose(); this.strips = []; const C = L.cape, dark = c => ink ? '#2a1c50' : c; if (S.sash) for (const s of [1, -1]) this.strips.push(new Ribbon(this.scarf, { n: 7, w: .034, len: .105, col: dark(S.sash), bone: 0, spot: [.05 * s, .045, -.16], out: s * 2.2, heavy: 6 }, shape));
    if (C?.ribbon) this.strips.push(new Ribbon(this.scarf, { col: dark(C.ribbon), w: .1, len: .145 }, shape)); if (this.style === 'chain') this.strips.push(new Chain(this.scarf, dark('#d8a441'), shape)); if (C?.pic) this.strips.push(new Cape(this.scarf, { map: PICS[C.pic], w: C.w, h: C.h, tint: dark(C.tint || '#fff'), tone: C.tone, drop: C.drop, bulk: S.bulk, pin: S.pin }, shape)); this.gown = !!S.sleeves; if (h.tail) this.strips.push(new Tail(this.scarf, shape, low)); if (C?.flag) this.strips.push(new Flag(this.scarf, PICS[C.flag], dark('#fff'), shape)); if (h.souls) this.strips.push(new Souls(this.scarf, h.souls, h.col)); if (S.sleeves) for (const s of [1, -1]) this.strips.push(new Sleeve(this.scarf, s, { map: PICS[S.sleeves], tint: ink ? '#4a3a78' : S.tint, lining: S.lining }, shape)); this.fresh = true;
  }
  // how much they stand out from the ground, 0 to 1
  pop(k) { this.popK = k; for (const m of this.cast?.all || []) (m.material.userData.pop ||= { value: 0 }).value = k; }
  attack(side) { this.sw = 0; this.mv = MOVES[this.style][side > 0 ? 0 : 1]; }
  // speed: 0 to 1. pose: '', 'aim', 'home', 'pray', 'dash' or 'dead'; k is how far through it.
  // or [clip, how far through it, legs of the clip instead of running ones, a name for this one time, light behind the blade: 1 white, 2 bright]
  animate(dt, speed, pose = '', k = 0) {
    if (this.dirty) this.build(); if (!this.cast) return; this.t += dt; this.sw += dt; this.run += (speed - this.run) * Math.min(1, dt * 12); const two = this.style === 'twin', r = this.run, M = this.o.who?.moves || {}; this.ph += dt * (.6 + speed * .95) * (M.pace || 1); const idle = M.idle ? at(M.idle, this.t / 3.2) : at(two ? 'guard2' : 'guard', this.t / 2.6), run = at(M.run || (two ? 'sprint2' : 'sprint'), this.ph), p = this.sw / (this.style === 'nodachi' ? .46 : .36), C = this.cast; let a = idle, b = run, up = r, low = r;
    const own = Array.isArray(pose) ? pose : null; if (own) { b = at(own[0], own[1]); a = r > .5 ? run : idle; } else if (pose === 'aim') b = at('iai', this.t * .8); else if (pose === 'pray') b = at('block', this.t); else if (pose === 'dead') b = at('die', k); else if (pose === 'dash') b = at('draw', k); else if (pose === 'whirl') { a = run; b = at('cutB', .72); } else if (pose === 'sky') b = at('leap2', this.t * 1.3); else if (pose === 'slam') b = at('slam', k); else if (pose === 'home' && p >= 1) { a = idle; up = low = 0; }
    else if (p < 1) { const [c, s, e] = this.mv; a = r > .5 ? run : idle; b = at(c, s + (e - s) * ease(p)); up = Math.min(1, (1 - p) * 4, .25 + p * 9); low = up * (1 - r); }
    if (own) { up = 1; low = own[2]; } else if (pose === 'whirl') { up = 1; low = 0; } else if (pose && !(pose === 'home')) { up = low = 1; }
    // a short blend whenever the pose changes, so nothing snaps
    const now = own ? own[3] : pose || (p < 1 ? 'cut' : 'go'); if (now !== this.was) { if (this.was && !(now === 'cut' || this.was === 'dead')) { this.from = this.top; this.fade = 1; this.swift = own ? 15 : this.hand ? 6.5 : 11; } this.was = now; this.hand = own; } if (this.fade > 0) { this.fade -= dt * this.swift; if (this.fade > 0 && up > .5 !== low > .5) { if (own) up = Math.min(up, 1 - this.fade); } else if (this.fade > 0) { a = this.from; if (up < .5) b = up < .01 ? idle : b; up = low = 1 - this.fade; } }
    this.top = up > .5 ? b : a; this.row = a; this.mix = [a, b, up, low]; C.begin(); C.add(0, 0, 0, 0, 1, a, b, up, low, this.fx.y, this.fx.z, this.fx.w); C.end(); if (this.spark) for (const m of this.spark) m.color.copy(this.aura).multiplyScalar(.6 + .4 * Math.sin(this.t * 31) * Math.sin(this.t * 17 + 1) + (Math.random() < .12 ? .5 : 0)); this.trail(dt, own); this.ribbon(dt, this.fresh); this.fresh = false;
  }
  // samples the blade several times between two pictures, so even the fastest cut leaves a smooth curve
  trail(dt, own) {
    const E = this.edges; if (!own?.[4]) { if (E) for (const e of E) { e.last = null; e.step(dt, .15); } return; } if (!E || this.edgeOf !== this.style) { E?.forEach(e => e.dispose()); this.edges = (this.style === 'twin' ? [12, 7] : [12]).map(b => new Edge(this.scarf, b)); this.edgeOf = this.style; return; }
    const o = this.root, sc = o.scale.x, r1 = at(own[0], own[1]), size = SIZE[this.style], L = (MODELS.blades.info[this.art[0]].len * size + (PUSH[this.style] || 0)) * (SHAPES[this.shape]?.blade || 1);
    for (const e of E) { const r0 = e.last?.n === own[3] ? e.last.r : r1, n = Math.min(12, Math.ceil(Math.abs(r1 - r0) * 2)); if (!e.last || e.last.n !== own[3]) e.gap = 1; for (let i = 1; i <= n; i++) { const r = r0 + (r1 - r0) * i / n, f = Math.floor(r); jointAt(e.bone, f, Math.min(f + 1, Math.ceil(r)), r - f, _spot, _qe, this.shape); _spot.multiplyScalar(sc).applyQuaternion(o.quaternion).add(o.position); _qe.premultiply(o.quaternion); _ea.set(0, .02, L * .34).multiplyScalar(sc).applyQuaternion(_qe).add(_spot); _eb.set(0, .05, L * .99).multiplyScalar(sc).applyQuaternion(_qe).add(_spot); const v = _eb.distanceTo(e.tip ||= _eb.clone()) / Math.max(.001, dt / n); e.tip.copy(_eb); e.add(_ea, _eb, e.gap ? 0 : clamp((v - 7) / 12, 0, 1), e.gap); e.gap = 0; }
      e.last = { n: own[3], r: r1 }; e.m.uniforms.uK.value = own[4] > 1 ? 1.7 : 1; e.m.uniforms.uC.value.set(own[4] > 1 ? '#cfe6ff' : this.col); e.step(dt, own[4] > 1 ? .24 : .16); }
  }
  // the joints in the world, then everything that hangs from them
  ribbon(dt, reset) {
    if (!this.strips.length) return; const o = this.root, y = o.rotation.y, sc = o.scale.x, [a, b, up, low] = this.mix.length > 3 ? this.mix : [0, 0, 0, 0], q0 = _qy.copy(o.quaternion); for (const i of [0, 1, 2, 3, 4, 5, 8, 9, 10, 12, 13, 14, 15, 18, 19]) { const j = this.J[i]; jointAt(i, a, b, i === 0 || i > 13 ? low : up, j[0], j[1], this.shape); j[0].multiplyScalar(sc).applyQuaternion(q0).add(o.position); j[1].premultiply(q0); }
    const body = (this.core ||= new Map()).get(this.shape) || (() => { const z = SHAPES[this.shape], l = BODY.map(([a, p, b, q, r]) => [a, spotOn(z, a, p.clone()), b, spotOn(z, b, q.clone()), r * (z ? (z.S[a][0] + z.S[a][2]) / 2 : 1)]); this.core.set(this.shape, l); return l; })(), solid = body.map(([a, p, b, q, r]) => [p.clone().applyQuaternion(this.J[a][1]).multiplyScalar(sc).add(this.J[a][0]), q.clone().applyQuaternion(this.J[b][1]).multiplyScalar(sc).add(this.J[b][0]), r * sc]); if (this.gown) for (const [y0, y1, r] of [[.14, .02, .205], [-.06, -.3, .262]]) solid.push([...[y0, y1].map(h => spotOn(SHAPES[this.shape], 0, _ea.set(0, h, .01)).applyQuaternion(this.J[0][1]).multiplyScalar(sc).add(this.J[0][0]).clone()), r * sc * (SHAPES[this.shape]?.S[0][0] || 1)]);
    for (const s of this.strips) if (s.all) s.step(dt, this.J, y, sc, reset, solid); else { const j = this.J[s.bone]; s.step(dt, _spot.copy(s.spot).applyQuaternion(j[1]).multiplyScalar(sc).add(j[0]), y, sc, reset, this.J, solid); }
  }
  dispose() { this.gone = true; this.cast?.dispose(); for (const s of [...this.strips, ...(this.edges || [])]) s.dispose(); }
}
const _qe = new T.Quaternion(), _ea = new T.Vector3(), _eb = new T.Vector3();
