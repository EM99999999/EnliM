// Things from the picture that stand around: three war banners, the samurai lantern, a wooden lantern and a crate. All cut from yard.webp.
import * as T from 'three';
import { MODELS, PAINT } from './actors.js';

const W = 1312, H = 432, WOOD = [590, 2, 28, 427], NAMES = ['banner1', 'banner2', 'banner3', 'lampion', 'cabin', 'crate'];
class Shape {
  P = []; N = []; U = []; I = [];
  at(x, y, z, n, u, v) { this.P.push(x, y, z); this.N.push(...n); this.U.push(u / W, 1 - v / H); return this.P.length / 3 - 1; }
  quad(q, n) { const [a, b, c, d] = q.map(([x, y, z, u, v]) => this.at(x, y, z, n, u, v)); this.I.push(a, b, c, a, c, d); }
  // a box whose four sides all show the same part of the picture. rows in picture points from its top, half widths in picture points
  band([X, Y, , h], cx, s, y0, y1, a, b, lid) {
    const t = (h - y0) * s, l = (h - y1) * s, A = a * s, B = b * s, up = (b - a) / Math.max(1, y1 - y0), k = Math.hypot(1, up);
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const e = (r, side) => [nx * r + nz * r * side, nz * r - nx * r * side]; const p = (r, side, y, row) => [e(r, side)[0], y, e(r, side)[1], X + cx + side * (r / s) * .985, Y + row]; this.quad([p(B, -1, l, y1), p(B, 1, l, y1), p(A, 1, t, y0), p(A, -1, t, y0)], [nx / k, up / k, nz / k]); }
    if (lid) for (const [y, r, d] of [[t, A, 1], [l, B, -1]]) { const row = Y + (d > 0 ? y0 + 2 : y1 - 2); this.quad([[-r, y, r * d, X + cx - r / s * .9, row], [r, y, r * d, X + cx + r / s * .9, row], [r, y, -r * d, X + cx + r / s * .9, row + 3 * d], [-r, y, -r * d, X + cx - r / s * .9, row + 3 * d]], [0, d, 0]); }
  }
  // a round thing, seen from the front on both sides. rows: [picture row, half width]
  turn([X, Y, , h], cx, s, rows, seg = 18) {
    const o = this.P.length / 3; rows.forEach(([y, r], i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], up = (b[1] - a[1]) / Math.max(1, b[0] - a[0]), k = Math.hypot(1, up); for (let j = 0; j <= seg; j++) { const t = j / seg * 6.2832, x = Math.sin(t), z = Math.cos(t); this.at(x * r * s, (h - y) * s, z * r * s, [x / k, up / k, z / k], X + cx + x * r * .97, Y + y); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * (seg + 1) + j, b = a + seg + 1; this.I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  // a wooden pole from a to b
  pole([ax, ay, az], [bx, by, bz], r0, r1, seg = 7) {
    const a = new T.Vector3(ax, ay, az), d = new T.Vector3(bx, by, bz).sub(a), L = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), v = new T.Vector3(), o = this.P.length / 3;
    for (const [e, r] of [[0, r0], [1, r1]]) for (let j = 0; j <= seg; j++) { const t = j / seg * 6.2832; v.set(Math.sin(t), 0, Math.cos(t)).applyQuaternion(q); const n = v.toArray(); this.at(ax + d.x * L * e + v.x * r, ay + d.y * L * e + v.y * r, az + d.z * L * e + v.z * r, n, WOOD[0] + 3 + j / seg * 22, WOOD[1] + 4 + e * Math.min(1, L / 4) * 418); }
    for (let j = 0; j < seg; j++) { const a = o + j, b = a + seg + 1; this.I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  // cloth: hangs from the bar, free at the other three sides
  cloth([X, Y, w, h], x, y, cw, ch, nx = 5, ny = 12) { const o = this.P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) this.at(x + i / nx * cw, y - j / ny * ch, 0, [0, 0, 1], X + 1 + i / nx * (w - 2), Y + 1 + j / ny * (h - 2)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = o + j * (nx + 1) + i, b = a + nx + 1; this.I.push(a, b, a + 1, a + 1, b, b + 1); } }
  save(name) { const ix = new T.BufferAttribute(new Uint16Array(this.I), 1); MODELS[name] = { at: { position: new T.Float32BufferAttribute(this.P, 3), normal: new T.Float32BufferAttribute(this.N, 3), uv: new T.Float32BufferAttribute(this.U, 2) }, hi: ix, lo: ix, c: PAINT.yard, leafy: true }; }
}
export function yard() {
  if (MODELS.crate) return; let g;
  for (let i = 0; i < 3; i++) { g = new Shape(); g.pole([0, 0, 0], [0, 4.55, 0], .045, .038); g.pole([-.12, 4.36, .05], [1.24, 4.36, .05], .03, .026); for (const x of [.1, 1.02]) g.pole([x, 4.42, .05], [x, 4.16, .05], .03, .03, 5); g.cloth([i * 196, 2, 192, 427], .03, 4.2, 1.08, 2.42); g.save('banner' + (i + 1)); }
  const L = [624, 2, 196, 406]; g = new Shape(); g.turn(L, 100, .0026, [[8, 0], [16, 16], [34, 30], [52, 33], [64, 36], [66, 52], [80, 60], [92, 54], [96, 78], [112, 88], [140, 93], [200, 95], [270, 95], [320, 93], [346, 86], [366, 72], [376, 56], [378, 46], [398, 45], [402, 0]]); g.save('lampion');
  const C = [824, 2, 236, 406]; g = new Shape(); g.band(C, 119, .0038, 4, 14, 6, 12); g.band(C, 119, .0038, 14, 48, 12, 103, true); g.band(C, 119, .0038, 48, 58, 103, 96, true); g.band(C, 119, .0038, 58, 118, 74, 70); g.band(C, 119, .0038, 118, 134, 86, 84, true); g.band(C, 119, .0038, 134, 288, 70, 70); g.band(C, 119, .0038, 288, 314, 88, 84, true); g.band(C, 119, .0038, 314, 402, 72, 98); g.save('cabin');
  const K = [1066, 2, 240, 240]; g = new Shape(); g.band(K, 120, .004, 1, 239, 117, 117); const r = 117 * .004, y = 239 * .004; g.quad([[-r, y, r, K[0] + 4, K[1] + 236], [r, y, r, K[0] + 236, K[1] + 236], [r, y, -r, K[0] + 236, K[1] + 4], [-r, y, -r, K[0] + 4, K[1] + 4]], [0, 1, 0]); g.save('crate');
}
// how each one is drawn: see skinOf
const wave = { gait: [.17, 0, 0, 5], tone: [0, 1, 1, 1] };
export const YARD = { banner1: ['banner1', wave], banner2: ['banner2', { ...wave, tone: [0, 1, .82, 1] }], banner3: ['banner3', { ...wave, tone: [0, 1.05, 1.25, 1] }], lampion: ['lampion', { glow: [1.5, .62, .16, .05], tone: [0, 1, .95, .6] }], cabin: ['cabin', { glow: [2.1, .95, .25, .22], tone: [0, 1, 1.15, .4] }], crate: ['crate', { tone: [0, 1, 1.15, 1] }] };
// the camp behind the samurai in the menu: [thing, x, z, size, turn]
export const CAMP = [['banner1', -2.45, -2.7, .74, .12], ['banner3', 1.2, -3, .74, -.1], ['banner2', -4.3, -3.6, .86, .16], ['lampion', -1.72, -1.35, .8, .3], ['cabin', 1.95, -1.5, .78, -.3], ['crate', -3.05, -1.5, .8, .35], ['lampion', -3.05, -1.5, .55, -.15, .765], ['banner1', 3.3, -3.8, .86, -.2], ['crate', 3.1, -1.9, .8, -.4]];
