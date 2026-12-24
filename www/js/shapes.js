// The skeleton, and the proportions of every kind of body. One set of movements moves them all: a shape makes bones longer or shorter and limbs
// thicker or thinner, reshapes every piece of clothing the same way, and bends the arms anew so that both hands stay on the sword.
import * as T from 'three';

/* ---------- skeleton in adult proportions, standing in a T pose and facing +z ---------- */
const NAMES = ['hips', 'spine', 'chest', 'armL', 'foreL', 'wristL', 'handL', 'gripL', 'armR', 'foreR', 'wristR', 'handR', 'gripR', 'head', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
export const PARENT = [-1, 0, 1, 2, 3, 4, 5, 6, 2, 8, 9, 10, 11, 2, 0, 14, 15, 16, 0, 18, 19, 20], NB = 22;
const arm = s => [[.2 * s, 1.5, 0], [.47 * s, 1.5, -.01], [.72 * s, 1.5, 0], [.78 * s, 1.5, 0], [.83 * s, 1.47, .02]], leg = s => [[.115 * s, .93, 0], [.12 * s, .5, .015], [.12 * s, .1, -.02], [.12 * s, .03, .12]];
export const POS = [[0, .98, 0], [0, 1.1, 0], [0, 1.32, 0], ...arm(1), ...arm(-1), [0, 1.6, 0], ...leg(1), ...leg(-1)];
export const BONE = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const B = BONE, LEG = 1.75, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (x, m, s) => Math.exp(-(((x - m) / s) ** 2) / 2);

/* ---------- proportions ---------- */
// legs, arms: length of the upper and lower part. hip, shoulder: how wide they sit. belly, seat, chest: [to the side, to the front] or only to the front.
// neck: [higher, further forward]. blade: size of what they hold. form: last touches in the resting pose, for skin, cloth and armour alike
const make = ({ legs = [1, 1], arms = [1, 1], hip = 1, shoulder = 1, torso = 1, neck = [0, 0], head = 1, hand = 1, foot = 1, blade = 1, belly = [1, 1], chest = 1, seat = 1, upper = 1, fore = 1, thigh = 1, shin = 1, form }) => {
  const at = [], S = [], put = (n, p, s) => { at[B[n]] = p; S[B[n]] = Array.isArray(s) ? s : [s, s, s]; }, fy = .1 * foot, ky = fy + .4 * legs[1], hy = ky + .43 * legs[0], y0 = hy + .05 * torso;
  put('hips', [0, y0, 0], [hip, torso, seat]); put('spine', [0, y0 + .12 * torso, 0], [belly[0], torso, belly[1]]); put('chest', [0, y0 + .34 * torso, 0], [shoulder, torso, chest]); put('head', [0, y0 + .62 * torso + neck[0], neck[1]], head);
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const x0 = .2 * s * shoulder, y1 = y0 + .52 * torso, x1 = x0 + .27 * s * arms[0], x2 = x1 + .25 * s * arms[1], h = .115 * s * hip, n = h + .005 * s * thigh;
    put('arm' + k, [x0, y1, 0], [arms[0], upper, upper]); put('fore' + k, [x1, y1, -.01], [arms[1], fore, fore]); put('wrist' + k, [x2, y1, 0], hand); put('hand' + k, [x2 + .06 * s * hand, y1, 0], hand); put('grip' + k, [x2 + .11 * s * hand, y1 - .03 * hand, .02 * hand], blade);
    put('thigh' + k, [h, hy, 0], [thigh, legs[0], thigh]); put('shin' + k, [n, ky, .015], [shin, legs[1], shin]); put('foot' + k, [n, fy, -.02], foot); put('toe' + k, [n, .03 * foot, -.02 + .14 * foot], foot);
  }
  const reach = (.52 * 0 + .27 * arms[0] + .25 * arms[1]) / .52;
  return { at, S, form, blade, head, reach: [(.2 * shoulder + .52 * reach) / .72, (torso + reach) / 2, reach], legs: (legs[0] + legs[1]) / 2, len: [.27 * arms[0], .25 * arms[1]] };
};
export const SHAPES = {
  // slim, narrow shoulders, a waist, long legs
  girl: make({ legs: [1.04, 1.03], arms: [.93, .94], hip: .96, shoulder: .8, torso: .97, neck: [-.022, .008], head: .96, hand: .82, foot: .86, belly: [.8, .84], chest: .86, seat: .95, upper: .72, fore: .74, thigh: .74, shin: .74,
    form(p) {
      const y = p.y, t = step(.86, .96, y) * step(1.52, 1.44, y) * step(.27, .2, Math.abs(p.x)); if (t < .001) return; const w = 1 - .13 * bump(y, 1.12, .075) + .05 * bump(y, .93, .06);
      p.x *= 1 + (w - 1) * t; p.z *= 1 + (w - 1) * t; if (p.z > .02) p.z += t * step(.02, .1, p.z) * .02 * bump(Math.abs(p.x), .075, .05) * bump(y, 1.335, .05); } }),
  // tall and thin, with long arms and legs
  lean: make({ legs: [1.06, 1.06], arms: [1.04, 1.05], hip: .93, shoulder: .93, torso: 1.01, neck: [0, .006], head: .97, belly: [.86, .86], chest: .9, seat: .9, upper: .84, fore: .86, thigh: .86, shin: .84 }),
  // small and wiry
  slight: make({ legs: [.97, .98], arms: [1.02, 1.03], hip: .9, shoulder: .9, torso: .94, neck: [-.01, .014], head: .97, hand: .94, foot: .92, belly: [.84, .86], chest: .88, seat: .88, upper: .84, fore: .86, thigh: .84, shin: .84 }),
  // an old bull: broad in the chest and shoulders, thick in the middle
  lord: make({ legs: [1, .99], arms: [1.02, 1.03], hip: 1.1, shoulder: 1.16, torso: 1.03, neck: [.006, .012], head: 1.02, hand: 1.08, foot: 1.08, blade: 1.04, belly: [1.12, 1.16], chest: 1.14, seat: 1.1, upper: 1.14, fore: 1.12, thigh: 1.08, shin: 1.08 }),
  // a mountain: twice as wide, short legs, long heavy arms, a small head that sits low and far forward
  giant: make({ legs: [.95, .93], arms: [1.1, 1.13], hip: 1.4, shoulder: 1.42, torso: 1.03, neck: [-.035, .05], head: .98, hand: 1.38, foot: 1.36, blade: 1.12, belly: [1.45, 1.5], chest: 1.42, seat: 1.42, upper: 1.5, fore: 1.52, thigh: 1.42, shin: 1.46,
    form(p) {
      const y = p.y, t = step(.86, .98, y) * step(1.53, 1.42, y) * step(.27, .2, Math.abs(p.x)); if (t < .001) return;
      if (p.z > 0) p.z += t * .032 * bump(y, 1.13, .1) * step(.2, .05, Math.abs(p.x)) * step(0, .08, p.z); p.y += .02 * bump(Math.abs(p.x), .12, .05) * bump(y, 1.5, .05); } }),
};

/* ---------- everything a body wears, made to fit ---------- */
const _p = new T.Vector3();
const moved = (sh, x, y, z, j, w, o, at) => { _p.set(x, y, z); sh.form?.(_p); let X = 0, Y = 0, Z = 0; for (let i = 0; i < j.length; i++) { const k = w[i]; if (!k) continue; const b = j[i], P = POS[b], Q = sh.at[b], s = sh.S[b]; X += k * (Q[0] + s[0] * (_p.x - P[0])); Y += k * (Q[1] + s[1] * (_p.y - P[1])); Z += k * (Q[2] + s[2] * (_p.z - P[2])); } o[at] = X; o[at + 1] = Y; o[at + 2] = Z; };
// a copy of a geometry in the resting pose with the points of another shape. It shares everything else with the first one
export function shaped(g, sh) {
  if (!sh) return g; const A = g.attributes, P = A.position, N = A.normal, n = P.count, p = new Float32Array(n * 3), q = N ? new Float32Array(n * 3) : null, f = new Float32Array(9), a = new Float32Array(3), J = A.bj, K = A.bk, W = A.bw, j = J ? [0, 0, 0, 0] : [0, 0], w = J ? [0, 0, 0, 0] : [0, 0], E = .004;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (J) for (let k = 0; k < 4; k++) { j[k] = J.array[i * 4 + k]; w[k] = K.array[i * 4 + k] / 255; } else { j[0] = W.getX(i); j[1] = W.getY(i); w[1] = W.getZ(i); w[0] = 1 - w[1]; }
    moved(sh, x, y, z, j, w, a, 0); p.set(a, i * 3); if (!q) continue; moved(sh, x + E, y, z, j, w, f, 0); moved(sh, x, y + E, z, j, w, f, 3); moved(sh, x, y, z + E, j, w, f, 6); for (let k = 0; k < 9; k++) f[k] -= a[k % 3];
    // the outside stays the outside: normals turn against the stretch
    const X = N.getX(i), Y = N.getY(i), Z = N.getZ(i), [a0, a1, a2, b0, b1, b2, c0, c1, c2] = f, u = (b1 * c2 - b2 * c1) * X + (c1 * a2 - c2 * a1) * Y + (a1 * b2 - a2 * b1) * Z, v = (b2 * c0 - b0 * c2) * X + (c2 * a0 - c0 * a2) * Y + (a2 * b0 - a0 * b2) * Z, r = (b0 * c1 - b1 * c0) * X + (c0 * a1 - c1 * a0) * Y + (a0 * b1 - a1 * b0) * Z, l = Math.hypot(u, v, r) || 1; q[i * 3] = u / l; q[i * 3 + 1] = v / l; q[i * 3 + 2] = r / l;
  }
  const o = new T.BufferGeometry(); for (const k in A) o.setAttribute(k, A[k]); o.setIndex(g.index); o.setAttribute('position', new T.BufferAttribute(p, 3)); if (q) o.setAttribute('normal', new T.BufferAttribute(q, 3)); return o;
}
// a point that hangs on a bone (given from its joint), as this shape has it
export const spotOn = (sh, b, v) => { if (sh) { const s = sh.S[b]; v.x *= s[0]; v.y *= s[1]; v.z *= s[2]; } return v; };

/* ---------- movement ---------- */
// D: rows of 3 + 22 x 4 numbers, where the hips are and how every bone is turned. Returns where every joint is and how it is turned, for one shape
const v3 = () => new T.Vector3(), q4 = () => new T.Quaternion(), rest = POS.map(p => new T.Vector3(...p));
export function joints(D, rows, sh) {
  const S = 3 + NB * 4, turn = new Float32Array(rows * NB * 4), spot = new Float32Array(rows * NB * 3), q = [...Array(NB)].map(q4), w = [...Array(NB)].map(v3), o = [...Array(NB)].map(v3), to = sh && sh.at.map(p => new T.Vector3(...p));
  const G = [v3(), v3()], H = [v3(), v3()], a = v3(), b = v3(), c = v3(), d = v3(), e = v3(), f = v3(), m = v3(), h = v3(), r = q4(), hand = [q4(), q4()], mid = new T.Vector3(0, .18, 0), join = (X, P, i) => X[i].copy(P[i]).sub(P[PARENT[i]]).applyQuaternion(q[PARENT[i]]).add(X[PARENT[i]]);
  for (let n = 0; n < rows; n++) {
    const k = n * S; for (let i = 0; i < NB; i++) { q[i].set(D[k + 3 + i * 4], D[k + 4 + i * 4], D[k + 5 + i * 4], D[k + 6 + i * 4]).normalize(); if (i) join(w, rest, i); else w[0].set(D[k] / 8000 * 1.3, POS[0][1] + D[k + 1] / 8000 * LEG, D[k + 2] / 8000 * 1.3); }
    if (sh) {
      // the same steps with other legs: whichever foot is lower stays at its height
      o[0].set(w[0].x * sh.legs, w[0].y, w[0].z * sh.legs); for (const i of [1, 2, 13, 14, 15, 16, 17, 18, 19, 20, 21]) join(o, to, i); const lo = Math.min(w[16].y, w[20].y), fy = sh.at[16][1] - .1; let up = 0, all = 0; for (const i of [16, 20]) { const g = Math.exp((lo - w[i].y) * 18); up += g * (w[i].y + fy - o[i].y); all += g; } up /= all; for (const i of [0, 1, 2, 13, 14, 15, 16, 17, 18, 19, 20, 21]) o[i].y += up;
      // where the hands go: as far from the shoulders as these arms are long. Two hands on one sword stay together
      r.copy(q[2]).invert(); [7, 12].forEach((i, s) => { G[s].copy(w[i]).sub(w[2]).applyQuaternion(r).sub(mid); G[s].x *= sh.reach[0]; G[s].y *= sh.reach[1]; G[s].z *= sh.reach[2]; G[s].add(d.copy(to[3]).sub(to[2]).setX(0)).applyQuaternion(q[2]).add(o[2]); hand[s].copy(q[i - 1]); });
      const near = 1 - step(.24, .46, w[7].distanceTo(w[12])); if (near > 0) { m.addVectors(G[0], G[1]).multiplyScalar(.5); d.subVectors(w[7], w[12]).multiplyScalar(sh.blade * .5); G[0].lerp(a.copy(m).add(d), near); G[1].lerp(a.copy(m).sub(d), near); }
      join(o, to, 3); join(o, to, 8); const most = (sh.len[0] + sh.len[1]) * .992, grip = [3, 8].map((i, s) => d.copy(to[i + 4]).sub(to[i + 2]).applyQuaternion(hand[s]).clone());
      for (let t = 0; t < 4; t++) for (const [i, s] of [[3, 0], [8, 1]]) { a.copy(G[s]).sub(grip[s]).sub(o[i]); const l = a.length(); if (l > most) { a.multiplyScalar((most - l) / l); G[s].add(a); if (near > 0) G[1 - s].addScaledVector(a, near); } }
      for (const [i, s] of [[3, 0], [8, 1]]) {
        H[s].copy(G[s]).sub(grip[s]); a.copy(H[s]).sub(o[i]); const L = Math.min(most, Math.max(.06, a.length())); a.normalize(); // the elbow points where it did before
        b.copy(w[i + 2]).sub(w[i]).normalize(); e.copy(w[i + 1]).sub(w[i]); e.addScaledVector(b, -e.dot(b)); e.addScaledVector(c.set(0, -.25, -1).applyQuaternion(q[i]), .025); r.setFromUnitVectors(b, a); e.applyQuaternion(r); e.addScaledVector(a, -e.dot(a)).normalize();
        const [A, C] = sh.len, x = Math.min(A, Math.max(-A, (A * A + L * L - C * C) / (2 * L))), y = Math.sqrt(Math.max(0, A * A - x * x)); f.copy(o[i]).addScaledVector(a, x).addScaledVector(e, y); h.copy(o[i]).addScaledVector(a, L);
        b.copy(w[i + 1]).sub(w[i]).normalize(); q[i].premultiply(r.setFromUnitVectors(b, c.copy(f).sub(o[i]).normalize())); b.copy(w[i + 2]).sub(w[i + 1]).normalize(); q[i + 1].premultiply(r.setFromUnitVectors(b, c.copy(h).sub(f).normalize())); q[i + 2].copy(q[i + 1]).slerp(hand[s], .5);
        for (let t = 1; t < 5; t++) join(o, to, i + t); a.copy(G[s]).sub(o[i + 4]); for (const t of [2, 3, 4]) o[i + t].add(a);
      }
    }
    const W = sh ? o : w; for (let i = 0; i < NB; i++) { q[i].toArray(turn, (n * NB + i) * 4); W[i].toArray(spot, (n * NB + i) * 3); }
  }
  return { turn, spot, rest: sh ? sh.at : POS };
}
