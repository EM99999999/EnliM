// Where everything stands on each map. A map is a court with the boss's sign in the middle, rooms around it, and paths of slabs between them.
import { ARENA } from './data.js';

const TAU = Math.PI * 2;
export class Plan {
  constructor(st) { let s = [...st.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0 || 1; this.rand = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 9; i++) this.rand(); this.items = {}; this.courts = []; this.paths = []; this.pools = []; this.grid = new Map(); }
  r(a, b) { return a + this.rand() * (b - a); }
  pick(a) { return a[this.rand() * a.length | 0]; }
  put(k, x, z, s = 1, t, y = 0, room = 0) { (this.items[k] ||= []).push([x, z, s, t ?? this.r(0, TAU), y]); if (room) this.hold(x, z, room); return this; }
  // things placed around x, z and turned by a: at('lamp', right, towards the camera, size, turn)
  at(x, z, a = 0) { const c = Math.cos(a), s = Math.sin(a); return (k, dx, dz, size = 1, t, y = 0, room = 0) => { const X = x + dx * c + dz * s, Z = z - dx * s + dz * c; if (k === 'pool') this.pool(X, Z, size, ...(t === undefined ? [] : [x + t * c + y * s, z - t * s + y * c])); else this.put(k, X, Z, size, t === undefined ? undefined : t + a, y, room); }; }
  hold(x, z, r) { const k = Math.floor(x / 4) + '_' + Math.floor(z / 4); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push([x, z, r]); }
  free(x, z, r) { for (const [a, b, R] of this.courts) if (Math.hypot(x - a, z - b) < R + r) return false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, R] of this.grid.get(Math.floor(x / 4 + i) + '_' + Math.floor(z / 4 + j)) || []) if (Math.hypot(x - a, z - b) < R + r) return false; for (const p of this.pools) if (seg(x, z, p) < p[2] + r) return false; for (const [P, w] of this.paths) for (let i = 1; i < P.length; i++) if (seg(x, z, [...P[i - 1], 0, ...P[i]]) < w + r) return false; return true; }
  court(x, z, R) { this.courts.push([x, z, R, this.courts.length + 1]); return this; }
  pool(x, z, r, x2, z2) { this.pools.push(x2 === undefined ? [x, z, r] : [x, z, r, x2, z2]); return this; }
  path(a, b, w = 1.15, bend = .12) { const dx = b[0] - a[0], dz = b[1] - a[1], k = this.r(-bend, bend), m = [(a[0] + b[0]) / 2 + dz * k, (a[1] + b[1]) / 2 - dx * k], P = []; for (let i = 0; i <= 6; i++) { const t = i / 6, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]); } this.paths.push([P, w]); return this; }
}
const seg = (x, z, [ax, az, , bx = ax, bz = az]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };

/* rooms stand on rings around the middle: the first six are chosen, the rest are dealt from the pack */
function spread(L, { first, pack, link = 1.15 }) {
  const rings = [[17, 6], [31, 11], [45, 16], [59, 21], [71, 25]].filter(([r]) => r < ARENA - 4), all = []; let deal = [];
  rings.forEach(([r, n], i) => { const off = i ? L.r(0, 1) : 0, row = []; for (let j = 0; j < n; j++) { const a = (j + off) / n * TAU, R = r + (i ? L.r(-1.6, 1.6) : 0); row.push([Math.sin(a) * R, -Math.cos(a) * R, a]); } all.push(row); });
  const inner = all[0]; L.path([0, -4], inner[0], 1.3, .02); L.path([0, 4], inner[3], 1.3, .02); inner.forEach((p, j) => L.path(p, inner[(j + 1) % 6], link, -.16));
  for (let i = 1; i < all.length; i++) all[i].forEach((p, j) => { const q = all[i - 1].reduce((a, b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a); L.path(q, p, link * .85, .2); if (j % 3 === 0) L.path(p, all[i][(j + 1) % all[i].length], link * .85, .1); });
  all.forEach((row, i) => row.forEach(([x, z, a], j) => { let f; if (!i) f = first[j]; else { if (!deal.length) deal = pack.map((f, k) => [L.rand(), f]).sort((a, b) => a[0] - b[0]).map(p => p[1]); f = deal.pop(); } f(L, x, z, i ? a + Math.PI : 0, i); }));
}
// what fills the rest: [kind, how often, smallest, biggest, room it needs]
function fill(L, list, k = .05) { const sum = list.reduce((a, q) => a + q[1], 0); for (let i = 0, n = Math.round(ARENA * ARENA * k), px = 0, pz = 0; i < n; i++) { const a = L.rand() * TAU, near = i % 3, q0 = near ? L.r(1.1, 2.1) : Math.sqrt(L.rand()) * (ARENA - 1), x = (near ? px : 0) + Math.sin(a) * q0, z = (near ? pz : 0) + Math.cos(a) * q0, r = Math.hypot(x, z); if (!near) px = x, pz = z; if (r > ARENA - .5) continue; let w = L.rand() * sum; const q = list.find(q => (w -= q[1]) < 0) || list[0]; if (r > 6.4 && !(Math.abs(x) < 3.4 && z > 0 && z < 12) && L.free(x, z, q[4])) L.put(q[0], x, z, L.r(q[2], q[3]), undefined, 0, q[4]); } }
// the wall of things around the arena. low ones stand on the side of the camera
function rim(L, tall, low, step = 1) { for (let row = 0; row < 3; row++) { const R = ARENA + 1.8 + row * 3.6, n = Math.round(R * 2.1 / step); for (let i = 0; i < n; i++) { const a = (i + L.r(-.3, .3)) / n * TAU, r = R + L.r(-1, 1), x = Math.sin(a) * r, z = Math.cos(a) * r; const [k, s0, s1] = L.pick(z > ARENA * .5 && row < 2 ? low : tall); L.put(k, x, z, L.r(s0, s1)); } } }

export const MAPS = {
  // the fox's garden: moss, cherry trees, ponds, blue fire in stone bowls, bamboo all around
  bamboo: L => {
    const cherry = (p, n = 5, R = 3.6) => { for (let i = 0; i < n; i++) p('sakura', Math.sin(i / n * TAU + .5) * R, Math.cos(i / n * TAU + .5) * R, L.r(.62, .8), undefined, 0, 1); };
    L.court(0, 0, 4.4).put('torii', 0, -8, .72, 0).put('steps', 0, 6.1, .92, 0, 0, 2.4);
    for (const [x, z] of [[-3.5, -5.6], [3.6, -5.4], [4.9, 1.7], [-3.5, 4.1], [3.7, 4.7]]) L.put('bowl', x, z, .95, undefined, 0, .9); for (const [x, z, t] of [[-4.9, -3.3, .7], [5, -3, -.7]]) L.put('lamp', x, z, 1.05, t, 0, 1);
    for (const [x, z, s] of [[-6.2, -7.6, .78], [6.3, -7.2, .8], [6.4, 7.2, .72], [-8.8, -2.4, .7], [9.2, 1.2, .72], [-3.7, -11.6, .7], [4.1, -11.8, .72]]) L.put('sakura', x, z, s, undefined, 0, 1.3);
    L.pool(-6.4, -1, 1.15, -6, 2.4).pool(-6, 2.4, 1.3, -5.1, 5.4).pool(-5, 7, 2.15).pool(-6.6, -1.4, 1.1, -10.4, -2.6); L.put('bridge', -6, 1, .9, 1.4); for (const [x, z, s] of [[-5.2, 3.6, .5], [-3.9, 6.6, .62], [-5.4, 7.6, .7], [-6, 5.6, .55], [-4.1, 8.1, .5]]) L.put('lily', x, z, s); for (const [x, z, s] of [[-4.6, 1.9, .42], [-2.9, 9.1, .6], [-8, 4.6, .7], [5.5, 3.6, .5], [-5.6, -5, .5], [5.7, -4.6, .46], [-5, -1.2, .42]]) L.put('boulder', x, z, s, undefined, 0, .9);
    for (const [x, z, s] of [[-2.7, -6.8, .85], [2.8, -6.7, .8], [5.7, .2, .85], [-7.9, 2.2, .9], [5.3, 6.4, .95], [-7.4, 8.6, 1], [3.3, 7.6, .8], [6.4, -3.8, 1.05], [-6.6, -4.6, 1.05]]) L.put(L.pick(['hosta', 'fern', 'bush']), x, z, s, undefined, 0, .7);
    const shrine = (L, x, z, a) => { const p = L.at(x, z, a); L.court(x, z, 3.3); p('torii', 0, -4.6, .62, 0); for (const [i, j] of [[-3.1, -2.7], [3.1, -2.7], [3.1, 2.9], [-3.1, 2.9]]) p('bowl', i, j, .95, undefined, 0, .8); p('sakura', -5.2, -4.2, .74, undefined, 0, 1); p('sakura', 5.2, -3.9, .7, undefined, 0, 1); p('hosta', -4.4, .4, 1, undefined, 0, .7); p('fern', 4.5, .8, 1, undefined, 0, .7); p('boulder', 4.6, 4.4, .6, undefined, 0, .8); };
    const pond = (L, x, z, a) => { const p = L.at(x, z, a); p('pool', -1, 0, 2.7); p('pool', -.8, .4, 1.7, 3.6, 2.6); p('pool', 3.6, 2.6, 1.9); p('bridge', 1.5, 1.4, 1.02, -.5); for (const [i, j, s] of [[-2, .6, 1], [-.4, -1.2, .85], [-1.7, -1.3, .7], [3.8, 3, .8], [4.4, 2, .6]]) p('lily', i, j, s); p('lamp', -3.9, 2.2, 1, .4, 0, 1); p('sakura', -3.6, -3, .82, undefined, 0, 1); p('boulder', 1.6, -2.5, .75, undefined, 0, 1); p('boulder', -4.3, -.3, .5, undefined, 0, .7); p('hosta', 2.7, -.8, 1, undefined, 0, .7); p('fern', -1.2, 3.4, 1.1, undefined, 0, .7); p('bush', 5.8, 1.1, 1, undefined, 0, .7); };
    const grove = (L, x, z) => { const p = L.at(x, z, L.r(0, 6)); for (let i = 0; i < 7; i++) { const w = i / 9 * TAU + .6; p('bamboo', Math.sin(w) * 4.3, Math.cos(w) * 4.3, L.r(.75, 1), undefined, 0, 1); } p('lamp', 0, -1.7, 1.1, 0, 0, 1); p('bowl', -1.7, 1.2, 1, undefined, 0, .8); p('bowl', 1.8, 1.1, 1, undefined, 0, .8); p('fern', 2.4, -1.7, 1.1, undefined, 0, .7); p('boulder', -2.6, -1.2, .6, undefined, 0, .8); };
    const ring = (L, x, z, a) => { const p = L.at(x, z, a); L.court(x, z, 2.7); cherry(p, 5, 4.4); for (const i of [-1, 1]) p('lamp', 2.9 * i, -1.6, 1, -.6 * i, 0, 1); p('hosta', 0, -3.6, 1, undefined, 0, .7); };
    const stones = (L, x, z, a) => { const p = L.at(x, z, a); p('boulder', 0, -1.8, 1.25, undefined, 0, 1.5); p('boulder', 2.1, .3, .8, undefined, 0, 1); p('boulder', -2.2, -.2, .7, undefined, 0, 1); p('bamboo', -3.2, -3, .9, undefined, 0, 1); p('bamboo', 3.4, -2.7, .85, undefined, 0, 1); p('bowl', 0, 1.6, 1, undefined, 0, .8); p('fern', -1.6, 2.2, 1, undefined, 0, .7); p('hosta', 2.2, 2.3, 1, undefined, 0, .7); p('bush', 3.6, 1.8, 1, undefined, 0, .7); };
    spread(L, { first: [shrine, stones, ring, pond, grove, shrine], pack: [shrine, pond, grove, ring, stones, grove] });
    fill(L, [['bush', 4, .8, 1.35, .9], ['fern', 4, .8, 1.3, .9], ['hosta', 4, .8, 1.25, .9], ['boulder', 2.4, .4, .8, 1.1], ['bamboo', 1.2, .75, 1, 1.6], ['sakura', .8, .6, .8, 1.8]], .34); rim(L, [['bamboo', .9, 1.2], ['bamboo', .9, 1.2], ['sakura', .8, 1.1], ['bamboo', .8, 1.1], ['bush', 1, 1.5]], [['bush', 1, 1.5], ['fern', 1, 1.5], ['boulder', .7, 1], ['hosta', 1, 1.5]]);
  },
};
export function plan(st) { const L = new Plan(st); (MAPS[st.id] || MAPS.bamboo)(L); return L; }
