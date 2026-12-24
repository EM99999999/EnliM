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
  save(name, c = PAINT.yard, leafy = true) { const ix = new T.BufferAttribute(new Uint16Array(this.I), 1); MODELS[name] = { at: { position: new T.Float32BufferAttribute(this.P, 3), normal: new T.Float32BufferAttribute(this.N, 3), uv: new T.Float32BufferAttribute(this.U, 2) }, hi: ix, lo: ix, c, leafy }; }
}
export function yard() {
  if (MODELS.crate) return; let g;
  for (let i = 0; i < 3; i++) { g = new Shape(); g.pole([0, 0, 0], [0, 4.55, 0], .045, .038); g.pole([-.12, 4.36, .05], [1.24, 4.36, .05], .03, .026); for (const x of [.1, 1.02]) g.pole([x, 4.42, .05], [x, 4.16, .05], .03, .03, 5); g.cloth([i * 196, 2, 192, 427], .03, 4.2, 1.08, 2.42); g.save('banner' + (i + 1)); }
  const L = [624, 2, 196, 406]; g = new Shape(); g.turn(L, 100, .0026, [[8, 0], [16, 16], [34, 30], [52, 33], [64, 36], [66, 52], [80, 60], [92, 54], [96, 78], [112, 88], [140, 93], [200, 95], [270, 95], [320, 93], [346, 86], [366, 72], [376, 56], [378, 46], [398, 45], [402, 0]]); g.save('lampion');
  const C = [824, 2, 236, 406]; g = new Shape(); g.band(C, 119, .0038, 4, 14, 6, 12); g.band(C, 119, .0038, 14, 48, 12, 103, true); g.band(C, 119, .0038, 48, 58, 103, 96, true); g.band(C, 119, .0038, 58, 118, 74, 70); g.band(C, 119, .0038, 118, 134, 86, 84, true); g.band(C, 119, .0038, 134, 288, 70, 70); g.band(C, 119, .0038, 288, 314, 88, 84, true); g.band(C, 119, .0038, 314, 402, 72, 98); g.save('cabin');
  const K = [1066, 2, 240, 240]; g = new Shape(); g.band(K, 120, .004, 1, 239, 117, 117); const r = 117 * .004, y = 239 * .004; g.quad([[-r, y, r, K[0] + 4, K[1] + 236], [r, y, r, K[0] + 236, K[1] + 236], [r, y, -r, K[0] + 236, K[1] + 4], [-r, y, -r, K[0] + 4, K[1] + 4]], [0, 1, 0]); g.save('crate');
  // a post to tie somebody to, a splinter of wood, and a straw barrel of rice wine
  g = new Shape(); g.pole([0, 0, 0], [0, 1.72, 0], .1, .085, 9); g.pole([-.34, 1.42, -.02], [.34, 1.38, -.02], .05, .045); g.save('stake');
  g = new Shape(); g.pole([-.26, 0, 0], [.26, 0, .01], .034, .026, 4); g.save('plank');
  barrel();
}
// wrapped in straw and tied with rope, with a crest brushed on the front
function barrel() {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 512; const c = cv.getContext('2d'), rn = i => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1, H1 = 384;
  c.fillStyle = '#8d7343'; c.fillRect(0, 0, 768, 512); for (let i = 0; i < 2600; i++) { const x = rn(i) * 768, y = rn(i + 5e3) * H1, L = 20 + rn(i + 9e3) * 46, q = rn(i + 2e4); c.strokeStyle = q < .4 ? 'rgba(52,36,15,.42)' : q < .75 ? 'rgba(196,166,106,.30)' : 'rgba(104,80,42,.5)'; c.lineWidth = 1 + q * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rn(i + 7) - .5) * 5, y + L); c.stroke(); }
  for (let y = 30; y < H1; y += 27) { c.fillStyle = 'rgba(52,36,16,.32)'; c.fillRect(0, y, 768, 3); }
  // the crest, twice around: a red disc with a white fox eye, and strokes of ink beside it
  for (const X of [192, 576]) { c.fillStyle = '#8f1c18'; c.beginPath(); c.arc(X, 196, 82, 0, 7); c.fill(); c.strokeStyle = '#1b1310'; c.lineWidth = 9; c.beginPath(); c.arc(X, 196, 92, .3, 5.9); c.stroke(); c.fillStyle = '#e6dcc4'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X + 10 * s, 214); c.quadraticCurveTo(X + 26 * s, 172, X + 58 * s, 164); c.quadraticCurveTo(X + 52 * s, 200, X + 10 * s, 214); c.fill(); c.beginPath(); c.moveTo(X + 22 * s, 150); c.lineTo(X + 44 * s, 128); c.lineTo(X + 38 * s, 154); c.fill(); } c.beginPath(); c.moveTo(X - 7, 232); c.lineTo(X + 7, 232); c.lineTo(X, 246); c.fill(); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(169,143,94,${rn(i + X) * .7})`; c.fillRect(X - 95 + rn(i * 3 + X) * 190, 100 + rn(i * 7 + X) * 190, 1.6, 4 + rn(i) * 12); } }
  const rope = (y, h) => { c.fillStyle = '#6d5530'; c.fillRect(0, y, 768, h); for (let x = -h; x < 780; x += h * .55) { c.strokeStyle = '#c4a870'; c.lineWidth = h * .24; c.beginPath(); c.moveTo(x, y + h - 1); c.quadraticCurveTo(x + h * .35, y + h * .5, x + h * .62, y + 1); c.stroke(); } c.fillStyle = 'rgba(30,20,8,.55)'; c.fillRect(0, y - 2, 768, 3); c.fillRect(0, y + h - 1, 768, 4); }; rope(2, 20); rope(64, 14); rope(306, 14); rope(360, 22);
  // the lid
  c.fillStyle = '#7d6440'; c.fillRect(0, H1 + 4, 128, 124); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#8a7048' : '#6f5836'; c.fillRect(i * 21.5, H1 + 4, 20, 124); c.fillStyle = '#2a1d0e'; c.fillRect(i * 21.5 + 19.5, H1 + 4, 2, 124); }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4;
  const g = new Shape(), N = 20, R = [[0, .40], [.04, .425], [.3, .45], [.62, .45], [.88, .425], [.92, .40]]; R.forEach(([y, r], i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], up = -(b[1] - a[1]) / (b[0] - a[0]), k = Math.hypot(1, up); for (let j = 0; j <= N; j++) { const w = j / N * 6.2832; g.P.push(Math.sin(w) * r, y, Math.cos(w) * r); g.N.push(Math.sin(w) / k, up / k, Math.cos(w) / k); g.U.push(j / N, 1 - (1 - y / .92) * .75); } });
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; g.I.push(a, a + 1, b, b, a + 1, b + 1); }
  const o = g.P.length / 3; g.P.push(0, .895, 0); g.N.push(0, 1, 0); g.U.push(.083, .12); for (let j = 0; j <= N; j++) { const w = j / N * 6.2832; g.P.push(Math.sin(w) * .4, .9, Math.cos(w) * .4); g.N.push(0, 1, 0); g.U.push(.083 + Math.sin(w) * .078, .12 + Math.cos(w) * .11); if (j < N) g.I.push(o, o + 1 + j, o + 2 + j); }
  g.save('barrel', t, false);
}
// how each one is drawn: see skinOf
const wave = { gait: [.17, 0, 0, 5], tone: [0, 1, 1, 1] };
export const YARD = { banner1: ['banner1', wave], banner2: ['banner2', { ...wave, tone: [0, 1, .82, 1] }], banner3: ['banner3', { ...wave, tone: [0, 1.05, 1.25, 1] }], lampion: ['lampion', { glow: [1.5, .62, .16, .05], tone: [0, 1, .95, .6] }], cabin: ['cabin', { glow: [2.1, .95, .25, .22], tone: [0, 1, 1.15, .4] }], crate: ['crate', { tone: [0, 1, 1.15, 1] }], stake: ['stake', { tone: [0, .8, .8, 1] }], plank: ['plank', { tone: [0, .9, 1.1, 1] }], barrel: ['barrel', { tone: [0, .95, 1, 1], rough: 1 }] };
// the camp behind the samurai in the menu: [thing, x, z, size, turn]
export const CAMP = [['banner1', -2.45, -2.7, .74, .12], ['banner3', 1.2, -3, .74, -.1], ['banner2', -4.3, -3.6, .86, .16], ['lampion', -1.72, -1.35, .8, .3], ['cabin', 1.95, -1.5, .78, -.3], ['crate', -3.05, -1.5, .8, .35], ['lampion', -3.05, -1.5, .55, -.15, .765], ['banner1', 3.3, -3.8, .86, -.2], ['crate', 3.1, -1.9, .8, -.4]];
