// Cut stone for every map: steps, posts, bowls, pillars, obelisks. Built from code, dressed in the painted slab texture. And the flames that burn on them.
import * as T from 'three';
import { MODELS, PAINT, foliage, sculpt, G } from './actors.js';

let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + rand() * (b - a);
/* the slab picture holds shade and relief; three.js wants a grey picture and a normal map */
let skin; const stoneSkin = () => {
  if (skin) return skin; const S = 512, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = S; const im = PAINT.slab.image; if (!im?.width) return { c: PAINT.slab, n: null }; g.drawImage(im, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data, A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S * 4; i += 4) { const v = Math.min(255, 40 + d[i] * 1.28), x = (d[i + 1] / 127.5 - 1) * 1.3, y = (d[i + 2] / 127.5 - 1) * 1.3; A[i] = A[i + 1] = A[i + 2] = v; A[i + 3] = 255; B[i] = Math.max(0, Math.min(255, (x * .5 + .5) * 255)); B[i + 1] = Math.max(0, Math.min(255, (-y * .5 + .5) * 255)); B[i + 2] = Math.sqrt(Math.max(.05, 1 - x * x - y * y)) * 127 + 128; B[i + 3] = 255; }
  const tex = (d, srgb) => { const t = new T.DataTexture(d, S, S, T.RGBAFormat); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }; return skin = { c: tex(A, true), n: tex(B) };
};
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _c = new T.Color(), _c2 = new T.Color();
export class Stone {
  P = []; N = []; U = []; K = []; I = [];
  constructor(s = 7) { seed = s; this.M = new T.Matrix4(); }
  // everything after this stands at x, y, z, turned by r
  move(x = 0, y = 0, z = 0, r = [0, 0, 0], s = 1) { this.M.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(...r)), new T.Vector3(s, s, s)); return this; }
  face(pts, col, shade) { const a = pts.map(p => new T.Vector3(...p).applyMatrix4(this.M)), n = new T.Vector3().crossVectors(a[1].clone().sub(a[0]), a[2].clone().sub(a[0])); if (n.lengthSq() < 1e-12) n.crossVectors(a[2].clone().sub(a[0]), a[a.length - 1].clone().sub(a[0])); n.normalize(); const o = this.P.length / 3, ax = Math.abs(n.y) > .6 ? 0 : Math.abs(n.x) > Math.abs(n.z) ? 1 : 2; a.forEach((v, i) => { this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); this.U.push((ax === 0 ? v.x : ax === 1 ? v.z : v.x) * .42 + this.ou, (ax === 0 ? v.z : v.y) * .42 + this.ov); const k = shade[i]; this.K.push(col.r * k, col.g * k, col.b * k); }); for (let i = 1; i < a.length - 1; i++) this.I.push(o, o + i, o + i + 1); }
  // a cut block or drum: outline (points around), then levels [height, scale, shift x, shift z] from the bottom up. bev breaks the edges, jag tears the top
  block(out, levels, { c = '#fff', cap, bev = .05, jag = 0, ao = .55, jit = .02 } = {}) {
    this.ou = rand(); this.ov = rand(); const n = out.length, base = _c.set(c).clone().multiplyScalar(rr(.86, 1.12)), top = cap ? _c2.set(cap).clone() : base.clone().multiplyScalar(1.12), y0 = levels[0][0], y1 = levels.at(-1)[0], L = [], wob = out.map(() => [rr(-jit, jit), rr(-jit, jit)]), tear = out.map(() => -rand() * jag), R = Math.max(...out.map(p => Math.hypot(...p)));
    const ring = ([y, s, sx = 0, sz = 0], inset, last) => out.map(([x, z], i) => { const k = s * (1 - inset / R); return [(x + wob[i][0]) * k + sx, y + (last ? tear[i] : 0), (z + wob[i][1]) * k + sz]; });
    const A = levels[0], Z = levels.at(-1); L.push(ring([A[0], A[1], A[2], A[3]], bev * .6), ring([A[0] + bev, A[1], A[2], A[3]], 0), ...levels.slice(1, -1).map(l => ring(l, 0)), ring([Z[0] - bev, Z[1], Z[2], Z[3]], 0, 1), ring(Z, bev, 1));
    const k = y => 1 - ao * (1 - Math.min(1, (y - y0) / Math.max(.4, (y1 - y0) * .7))); for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = L[j][i], b = L[j][q], d = L[j + 1][q], e = L[j + 1][i], edge = j === L.length - 2 ? 1.28 : 1; this.face([a, b, d, e], j === L.length - 2 && cap ? top : base, [a, b, d, e].map(p => k(p[1]) * edge)); }
    const t = L.at(-1), mid = [t.reduce((a, p) => a + p[0], 0) / n, t.reduce((a, p) => a + p[1], 0) / n - jag * .25, t.reduce((a, p) => a + p[2], 0) / n]; if (jag) for (let i = 0; i < n; i++) this.face([t[i], t[(i + 1) % n], mid], top, [1, 1, .8]); else this.face(t, top, t.map(() => 1)); return this;
  }
  box(w, h, d, o = {}) { const x = w / 2, z = d / 2, b = Math.min(x, z) * (o.cor ?? .12); return this.block([[-x + b, z], [x - b, z], [x, z - b], [x, -z + b], [x - b, -z], [-x + b, -z], [-x, -z + b], [-x, z - b]], o.lv || [[0, 1], [h, o.top ?? 1]], o); }
  drum(n, r0, h, o = {}) { const t = o.turn || 0; return this.block([...Array(n)].map((_, i) => [Math.sin(-i / n * 6.2832 + t) * r0, Math.cos(-i / n * 6.2832 + t) * r0].map(v => -v)).reverse(), o.lv || [[0, 1], [h, o.top ?? 1]], o); }
  // a round thing with a hollow: rows [height, radius] from the outer foot over the rim and down inside
  bowl(n, rows, c, hollow = '#0a0808') { this.ou = rand(); this.ov = rand(); const base = _c.set(c).clone(), dark = new T.Color(hollow), peak = rows.reduce((a, r, i) => r[0] > rows[a][0] ? i : a, 0); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const p = (r, k) => [Math.sin(k / n * 6.2832) * r[1], r[0], Math.cos(k / n * 6.2832) * r[1]], a = p(rows[j], i), b = p(rows[j], i + 1), d = p(rows[j + 1], i + 1), e = p(rows[j + 1], i), s = j > peak ? .6 : .62 + .5 * (rows[j][0] / rows[peak][0]); this.face([a, b, d, e], j > peak + 1 ? dark : base, [s, s, s * (j === peak - 1 ? 1.3 : 1), s * (j === peak - 1 ? 1.3 : 1)]); } return this; }
  // a boulder: a ball cut flat by planes, so the light finds edges
  rock(r, { c = '#fff', cap, sy = .8, cuts = 9, y = 0, x = 0, z = 0, ao = .6, det = 2 } = {}) {
    this.ou = rand(); this.ov = rand(); const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, F = [...Array(cuts)].map(() => { const v = new T.Vector3(rr(-1, 1), rr(-.25, 1), rr(-1, 1)).normalize(); return [v, rr(.58, .86)]; }), base = _c.set(c).clone().multiplyScalar(rr(.85, 1.12)), top = cap ? new T.Color(cap) : base.clone().multiplyScalar(1.15), V = [];
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); for (const [f, l] of F) { const d = _v.dot(f) - l; if (d > 0) _v.addScaledVector(f, -d); } V.push([x + _v.x * r, y + _v.y * r * sy, z + _v.z * r]); }
    for (let i = 0; i < V.length; i += 3) { const [a, b, d] = [V[i], V[i + 1], V[i + 2]], n = new T.Vector3(...b).sub(new T.Vector3(...a)).cross(new T.Vector3(...d).sub(new T.Vector3(...a))).normalize(), up = n.y > .62; this.face([a, b, d], up ? top : base, [a, b, d].map(q => 1 - ao * (1 - Math.min(1, Math.max(0, (q[1] - y) / (r * sy) * .7 + .55))))); } return this;
  }
  save(name) { const s = stoneSkin(), ix = new T.BufferAttribute(new (this.P.length > 190000 ? Uint32Array : Uint16Array)(this.I), 1); MODELS[name] = { at: { position: new T.Float32BufferAttribute(this.P, 3), normal: new T.Float32BufferAttribute(this.N, 3), uv: new T.Float32BufferAttribute(this.U, 2), color: new T.Float32BufferAttribute(this.K, 3) }, hi: ix, lo: ix, c: s.c, n: s.n, plain: true }; }
}

/* ---------- flames: flat cards that turn to the camera. The shader draws the fire ---------- */
export class Flames {
  constructor(scene, max = 170) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1, 1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.max = max; for (const [k, n] of [['at', 4], ['c1', 3], ['c2', 3]]) { this[k] = new T.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(T.DynamicDrawUsage); g.setAttribute(k, this[k]); }
    this.u = { uT: { value: 0 } }; this.m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 at; attribute vec3 c1, c2; varying vec2 vU; varying vec3 a, b; varying float vS; void main(){ vU = uv; a = c1; b = c2; vS = at.x*1.7+at.z*2.3; vec3 up = normalize(vec3(0.,1.,0.)*.62+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*.38), rt = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 p = at.xyz + rt*position.x*at.w*1.15 + up*(position.y+.42)*at.w*1.9; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 vU; varying vec3 a, b; varying float vS; uniform float uT; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ float t = uT+vS, y = vU.y, x = (vU.x-.5)*2.; float n = n2(vec2(x*3.1+vS*3., y*3.0-t*2.6))*.62+n2(vec2(x*6.7-vS, y*6.2-t*4.1))*.38, d = -1.;
          for (int i = 0; i < 3; i++) { float k = float(i)-1., q = abs(k), h = 1.-q*(.36+.10*sin(t*2.3+k*2.)), Y = y/h, X = x-k*(.24+Y*.20)-(n2(vec2(y*2.4-t*1.7, vS+k*5.))-.5)*.66*y; float body = (.44-.10*q)*sqrt(clamp(Y*6.,0.,1.))*pow(max(0.,1.-Y),.80); d = max(d, body*(.72+n*.66)-abs(X)*.92); }
          if (d < -.35) discard;
          float o = smoothstep(.0,.06,d), m = smoothstep(.08,.26,d), c = smoothstep(.24,.50,d*(1.3-y*.8)); vec3 k = a*o*1.15; k = mix(k, mix(a,b,.55)*1.5, m); k = mix(k, mix(b,vec3(1.),.45)*1.9, c); float halo = exp(-max(0.,-d)*7.)*(1.-o)*smoothstep(0.,.18,y)*smoothstep(1.,.6,y)*smoothstep(1.,.7,abs(x)); k += a*halo*.35; float al = o*.86+halo*.10; gl_FragColor = vec4(k, al); }` })); this.m.frustumCulled = false; this.m.renderOrder = 4; scene.add(this.m); this.list = []; this.n = 0;
  }
  // list: [x, y, z, size, outer colour, inner colour]
  near(f, sx, sz0, sz1, eye, you) { let n = 0; for (const o of this.list) { if (n >= this.max) break; if (eye ? !eye.sees(o[0], o[2], 2) || eye.blocks(o[0] - you.x, o[2] - you.z, .7) : Math.abs(o[0] - f.x) > sx || o[2] - f.z < -sz0 || o[2] - f.z > sz1) continue; this.set(n++, ...o); } this.n = n; }
  set(i, x, y, z, s, a, b) { this.at.setXYZW(i, x, y, z, s); _c.set(a); this.c1.setXYZ(i, _c.r, _c.g, _c.b); _c.set(b); this.c2.setXYZ(i, _c.r, _c.g, _c.b); }
  // more flames that move, after the standing ones
  add(x, y, z, s, a, b) { if (this.n < this.max) this.set(this.n++, x, y, z, s, a, b); }
  end(dt) { this.u.uT.value += dt; this.m.geometry.instanceCount = this.n; this.m.visible = this.n > 0; this.at.needsUpdate = this.c1.needsUpdate = this.c2.needsUpdate = true; }
}

/* ---------- the pieces ---------- */
const P = {
  // three broad steps with a low wall at each side
  steps: (c, cap) => { const s = new Stone(11), snow = cap && _c2.set(cap).r > .6 ? cap : 0; [[0, .34], [-.95, .22], [-1.9, .1]].forEach(([z, h], i) => { let x = -1.95; for (const w of i % 2 ? [1.5, 1.25, 1.15] : [1.2, 1.55, 1.15]) { s.move(x + w / 2, -.03, -z).box(w - .05, h, .92, { c, cap: snow, bev: .05, ao: .3 }); x += w; } }); for (const k of [1, -1]) { for (let i = 0; i < 3; i++) s.move(2.32 * k, 0, i * .95 - .02).box(.55, .62 - i * .1, .9, { c, cap: snow, bev: .06 }); s.move(2.32 * k, 0, 2.75).box(.74, 1.15, .74, { c, cap: snow, bev: .07, top: .92 }); s.move(2.32 * k, 1.13, 2.75).box(.9, .2, .9, { c, cap: snow, bev: .06 }); } return s; },
  // a short post with a cap
  post: c => new Stone(3).move().box(.8, .26, .8, { c }).move(0, .24).box(.56, 1.05, .56, { c, top: .9 }).move(0, 1.27).box(.76, .22, .76, { c, top: .82, bev: .07 }),
  // the bowls that burn
  bowl: c => new Stone(5).move().drum(8, .5, .2, { c, bev: .05 }).move(0, .18).drum(8, .26, .34, { c, top: .92 }).move(0, .5).bowl(12, [[0, .24], [.08, .42], [.2, .62], [.32, .70], [.37, .70], [.37, .56], [.24, .44], [.2, .1]], c),
  // a taller stand with four claws around the bowl
  stand: c => { const s = new Stone(9).move().drum(8, .62, .3, { c, bev: .07 }).move(0, .28).drum(8, .4, .8, { c, top: .74 }).move(0, 1.05).bowl(10, [[0, .28], [.12, .52], [.3, .68], [.38, .68], [.38, .54], [.26, .42], [.22, .1]], c); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; s.move(Math.sin(a) * .62, 1.12, Math.cos(a) * .62, [Math.cos(a) * .22, 0, -Math.sin(a) * .22]).drum(5, .12, .74, { c, lv: [[0, 1], [.35, 1.05, Math.sin(a) * .06, Math.cos(a) * .06], [.74, .15, -Math.sin(a) * .08, -Math.cos(a) * .08]], bev: .02 }); } return s; },
  // six-sided dark pillars in a bundle
  hex: c => { const s = new Stone(21); for (const [x, z, r, h] of [[0, 0, .52, 2.5], [.86, .18, .42, 1.55], [-.74, .4, .4, 1.2], [.32, .84, .36, .8], [-.36, -.78, .46, 1.9]]) s.move(x, -.05, z, [rr(-.03, .03), rr(0, 1), rr(-.03, .03)]).drum(6, r, h, { c, bev: .07, top: .94 }); return s; },
  // a round pillar with a flat head, for a flame or snow on top
  column: (c, cap) => { const s = new Stone(13).move().drum(10, .72, .28, { c, bev: .06 }).move(0, .26).drum(10, .58, .2, { c, bev: .05 }); for (let i = 0; i < 3; i++) s.move(rr(-.02, .02), .44 + i * .62, rr(-.02, .02), [0, i * .4, 0]).drum(10, .46, .63, { c, bev: .045 }); return s.move(0, 2.28).drum(10, .6, .2, { c, bev: .06 }).move(0, 2.46).drum(8, .7, .22, { c, cap, bev: .07 }); },
  // what is left of a pillar
  broken: (c, cap) => { const s = new Stone(17).move().box(1.35, .3, 1.35, { c, cap, bev: .07 }).move(0, .28).drum(10, .56, .16, { c }); s.move(0, .42).drum(10, .46, .72, { c, bev: .045 }).move(.02, 1.13, 0, [0, .5, 0]).drum(10, .46, .85, { c, cap, bev: .03, jag: .5 }); s.move(1.15, .36, .55, [1.45, .4, .5]).drum(10, .45, .82, { c, bev: .03, jag: .18 }); s.move(-.9, 0, .85, [.2, 1, .1]).box(.42, .3, .36, { c }); return s.move(.55, 0, 1.2, [0, .4, .2]).box(.3, .22, .34, { c }); },
  // a needle of stone. its tip and its letters glow
  obelisk: c => new Stone(19).move().box(1.5, .3, 1.5, { c, bev: .07 }).move(0, .28).box(1.15, .28, 1.15, { c, bev: .06 }).move(0, .54).box(.82, 2.7, .82, { c, top: .66, bev: .06, cor: .2 }),
  // an altar for something that floats
  altar: c => new Stone(23).move().drum(8, 1.5, .24, { c, bev: .07 }).move(0, .22).drum(8, 1.12, .24, { c, bev: .06 }).move(0, .44).drum(8, .56, .62, { c, top: .82 }).move(0, 1.04).drum(8, .74, .2, { c, bev: .07 }),
  // slabs shaped like claws, leaning over the court
  talon: c => { const s = new Stone(29); s.move().box(1.3, .34, 1.1, { c, bev: .08 }); for (const [x, h, w] of [[-.42, 1.7, .34], [0, 2.35, .4], [.42, 1.7, .34]]) s.move(x, .28, -.05).block([[-w / 2, .26], [w / 2, .26], [w / 2, -.26], [-w / 2, -.26]], [[0, 1], [h * .45, .92, 0, .02], [h * .78, .62, 0, .3], [h, .1, 0, .72]], { c, bev: .04 }); return s; },
  // a square stand for statues
  plinth: (c, cap) => new Stone(43).move().box(2.5, .3, 2.5, { c, bev: .08 }).move(0, .28).box(2.1, .42, 2.1, { c, bev: .06, top: .95 }).move(0, .68).box(2.3, .16, 2.3, { c, cap, bev: .05 }),
  // a dark way into the rock, between two pillars
  door: (c, cap) => { const s = new Stone(47); for (const k of [1, -1]) { s.move(1.75 * k, 0, .1).drum(6, .78, 3.5, { c, cap, bev: .1, top: .84, turn: .52 }).move(1.75 * k, 3.42, .1).drum(6, .86, .3, { c, cap, bev: .08, turn: .52 }).move(1.7 * k, 3.7, .12, [0, 0, -.2 * k]).drum(5, .4, 1.15, { c, cap, lv: [[0, 1], [.7, .7, -.12 * k], [1.15, .06, -.34 * k]], bev: .03 }).move(2.75 * k, -.05, -.25, [0, .4, .06 * k]).drum(6, .7, 2.3, { c, cap, bev: .1, top: .7 }).move(3.55 * k, -.05, .1, [0, .8, .1 * k]).drum(6, .6, 1.35, { c, cap, bev: .1, top: .7 }); } s.move(0, 2.95, .05).box(3.1, .62, .9, { c, cap, bev: .08 }).move(0, 3.52, .1).box(1.3, .5, .7, { c, cap, bev: .09, top: .7 }); s.move(0, 0, -.25).block([[-1.3, .1], [1.3, .1], [1.3, -.1], [-1.3, -.1]], [[0, 1], [3, 1]], { c: '#07030f', bev: .01, ao: 0 }); for (let i = 0; i < 3; i++) s.move(0, -.02, .5 + i * .5).box(2.5 + i * .3, .3 - i * .1, .55, { c, bev: .05, ao: .3 }); return s; },
wall: (c, cap) => { const s = new Stone(31); for (let r = 0; r < 3; r++) { let x = -1.5 + (r % 2) * .25; while (x < 1.4) { const w = Math.min(rr(.55, 1.05), 1.55 - x); if (!(r === 2 && rand() < .4)) s.move(x + w / 2, r * .46, 0, [0, rr(-.05, .05), 0]).box(w - .03, .46, .62, { c, cap: r > 0 ? cap : 0, bev: .06 }); x += w; } } return s; },
  // a thick round stone that carries a fire
  pillar: (c, cap) => { const s = new Stone(53).move().drum(8, .9, .3, { c, cap, bev: .09 }).move(0, .26, 0, [0, .3, 0]).drum(9, .68, 1.2, { c, bev: .08, top: .93, jit: .04 }).move(0, 1.42, 0, [0, .1, 0]).drum(9, .76, .24, { c, cap, bev: .1, jit: .03 }); return s.rock(.34, { c, cap, x: .95, z: .42, y: -1.36 }).rock(.26, { c, cap, x: -.9, z: .55, y: -1.38 }).rock(.22, { c, cap, x: .55, z: .95, y: -1.38 }); },
  // a gate in a wall, with stairs going up behind it
  gate: (c, cap) => { const s = new Stone(59); for (let i = 0; i < 5; i++) s.move(0, -.05, -.55 - i * .58).box(3.1, .3 + i * .3, .6, { c, cap, bev: .05, ao: .3 }); for (const k of [1, -1]) { s.move(1.95 * k).box(1.2, .42, 1.2, { c, cap, bev: .08 }).move(1.95 * k, .4).box(.92, 2.7, .92, { c, top: .93, bev: .07 }).move(1.95 * k, 3.06).box(1.2, .36, 1.2, { c, cap, bev: .09 }); let x = 3; for (const [w, h] of [[1.15, 1.35], [1.1, 1.05], [1.2, 1.2], [1.0, .8]]) { s.move(k * x, 0, rr(-.08, .08), [0, rr(-.06, .06), 0]).box(w - .05, h, .8, { c, cap, bev: .08, jit: .04 }); x += w; } } return s.move(0, 2.72).box(3.0, .52, .74, { c, cap, bev: .08 }).move(0, 3.2).box(1.1, .34, .6, { c, cap, bev: .07 }); },
  // a rough pillar of black rock with its head broken off
  stub: (c, cap) => { const s = new Stone(61).move(0, -.1, 0, [0, .3, .03]).drum(6, .72, 2.5, { c, cap, bev: .13, jit: .09, jag: .3, lv: [[0, 1.22], [.7, 1, .03, -.02], [1.7, .88, -.04, .03], [2.5, .84, .05, 0]] }); s.move(.85, -.1, .35, [0, 1, -.12]).drum(5, .5, 1.05, { c, cap, bev: .1, jit: .08, jag: .2, top: .8 }); return s.move(-.75, -.1, .5, [0, .4, .16]).drum(5, .42, .7, { c, cap, bev: .09, jit: .08, top: .7 }); },
  // sharp rocks leaning apart
  spur: (c, cap) => { const s = new Stone(67); for (const [x, z, r, h, l] of [[0, 0, .55, 2.2, .08], [.72, .3, .44, 1.35, .35], [-.66, .25, .46, 1.6, -.3], [.12, .78, .4, .85, .1], [-.2, -.6, .5, 1.5, -.1]]) s.move(x, -.1, z, [0, rr(0, 1.5), -l]).drum(5, r, h, { c, cap, bev: .06, jit: .08, lv: [[0, 1.15], [h * .5, .84, rr(-.05, .05), rr(-.05, .05)], [h, .16, rr(-.1, .1), rr(-.1, .1)]] }); return s; },
  // a watchtower of a pillar with a pointed hat, for the ends of a chain
  spire: (c, cap) => new Stone(71).move().box(1.7, .4, 1.7, { c, cap, bev: .1 }).move(0, .38).drum(6, .74, 2.3, { c, bev: .08, top: .66, jit: .04 }).move(0, 2.62).drum(6, .74, .26, { c, cap, bev: .08 }).move(0, 2.84).drum(6, .8, .85, { c, cap, lv: [[0, 1], [.2, .8], [.85, .07]], bev: .05 }),
  // a big rock that carries a bowl of fire
  mesa: (c, cap) => { const s = new Stone(79).move(0, -.1, 0, [0, .2, 0]).drum(7, 1.35, 1.2, { c, cap, bev: .16, jit: .14, lv: [[0, 1.16], [.55, 1.02], [1.2, .92]] }); s.move(1.35, -.1, .55, [0, .5, -.1]).drum(5, .62, .75, { c, cap, bev: .1, jit: .08, top: .8 }).move(-1.2, -.1, .75, [0, 1, .1]).drum(5, .6, .55, { c, cap, bev: .1, jit: .08, top: .8 }); return s.move(0, 1.06).drum(8, .56, .2, { c, cap, bev: .05 }).move(0, 1.22).bowl(12, [[0, .4], [.1, .6], [.26, .74], [.36, .78], [.36, .62], [.24, .48], [.2, .1]], c); },
  // the way up to the keep: stairs, two towers with spikes, a wall with teeth
  keep: (c, cap) => { const s = new Stone(73); for (let i = 0; i < 4; i++) s.move(0, -.05, .75 - i * .5).box(3, .24 + i * .22, .54, { c, cap, bev: .05, ao: .3 });
    for (const k of [1, -1]) { s.move(2.1 * k).box(1.45, .5, 1.45, { c, cap, bev: .1 }).move(2.1 * k, .46).drum(6, .74, 3, { c, bev: .1, top: .84, jit: .04, turn: .52 }).move(2.1 * k, 3.42).drum(6, .86, .36, { c, cap, bev: .1, turn: .52 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; s.move(2.1 * k + Math.sin(a) * .55, 3.7, Math.cos(a) * .55, [Math.cos(a) * .25, 0, -Math.sin(a) * .25]).drum(4, .2, .8, { c, cap, lv: [[0, 1], [.4, .72], [.8, .06]], bev: .03 }); } let x = 3; for (const [w, h] of [[1.2, 2.3], [1.1, 1.75], [1.25, 2.1], [1.1, 1.5]]) { s.move(k * (x + w / 2), -.1, rr(-.1, .1), [0, rr(-.05, .05), 0]).box(w - .04, h, .95, { c, cap, bev: .1, jit: .05 }); if (h > 1.7) s.move(k * (x + w / 2), h - .14, 0).box(w * .5, .5, .8, { c, cap, bev: .08 }); x += w; } }
    return s.move(0, 3.05, -.75).box(3.3, .66, 1.1, { c, cap, bev: .1 }).move(0, 3.66, -.7).drum(4, .62, 1.05, { c, cap, lv: [[0, 1], [.35, .7], [1.05, .06]], bev: .05 }); },
  boulder: (c, cap) => new Stone(37).move().rock(1.02, { c, cap, y: .28, sy: .82 }).rock(.62, { c, cap, x: 1.02, z: .5, y: .16 }).rock(.42, { c, cap, x: -.85, z: .72, y: .1, sy: .7 }),
  crag: (c, cap) => { const s = new Stone(41); for (const [x, z, r, h, l] of [[0, 0, .74, 3.1, .1], [.85, .25, .56, 2.0, .2], [-.8, .2, .6, 2.3, -.16], [.2, .85, .5, 1.25, .06], [-.45, -.7, .6, 2.7, -.05]]) s.move(x, -.1, z, [rr(-.08, .08), rr(0, 1.5), -l]).drum(6, r, h, { c, cap, bev: .11, jit: .1, lv: [[0, 1.12], [h * .55, .96, rr(-.06, .06), rr(-.06, .06)], [h, .56, rr(-.1, .1), rr(-.1, .1)]] }); return s; },
};
export const masonry = (name, kind, c, cap) => { if (!MODELS[name]) P[kind](c, cap).save(name); return name; };

/* ---------- a spider's web of thin strips, standing up or lying flat ---------- */
export function web({ n = 9, rings = 5, r = 1.3, w = .032, sag = .16, flat = false, half = 0 } = {}, sd = 5) {
  seed = sd; const P = [], N = [], I = [], put = (a, b, w0, w1) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = -dy / l / 2, y = dx / l / 2, o = P.length / 3; for (const [q, k] of [[a, w0], [b, w1]]) for (const e of [1, -1]) { const u = q[0] + x * k * e, v = q[1] + y * k * e, d = Math.hypot(u, v) / r; flat ? P.push(u, .03 + d * .02, -v) : P.push(u, v, -.22 * r * d * d); N.push(...(flat ? [0, 1, 0] : [0, .35, .94])); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); };
  const A = [...Array(n)].map((_, i) => [(i + rr(-.24, .24)) / n * (half ? 3.6 : 6.2832) - (half ? .23 : 0), r * rr(.84, 1.16)]), at = (i, k) => { const [a, l] = A[i % n]; return [Math.cos(a) * l * k, Math.sin(a) * l * k]; };
  for (let i = 0; i < n; i++) put([0, 0], at(i, 1.08), w * 1.5, w); for (let j = 1; j <= rings; j++) for (let i = 0; i < (half ? n - 1 : n); i++) { const k = (j + rr(-.12, .12)) / (rings + .15), a = at(i, k), b = at(i + 1, k), m = [(a[0] + b[0]) / 2 * (1 - sag), (a[1] + b[1]) / 2 * (1 - sag)]; if (j === rings && rand() < .2) continue; put(a, m, w, w * .8); put(m, b, w * .8, w); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

/* ---------- plants made of single painted leaves ---------- */
// cells of leaves.webp: 0 broad leaf, 1 fern, 2 jungle leaf, 3 lily pad
const cellOf = (k, u, v) => [(k % 2) * .5 + .004 + u * .492, (k < 2 ? .5 : 0) + .004 + v * .492];
function leafy(name, rows) {
  const P = [], N = [], U = [], I = [], d = new T.Vector3(), s = new T.Vector3(), n = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  for (const { k, n: count, len, wide, rise, fall, y = 0, r = .05, off = 0, seg = 4, roll = .25 } of rows) for (let i = 0; i < count; i++) {
    const a = (i + off + rr(-.25, .25)) / count * 6.2832, L = len * rr(.8, 1.15), w = wide * L * .5 * rr(.85, 1.12), dx = Math.sin(a), dz = Math.cos(a), R = rise * rr(.85, 1.15), F = fall * rr(.8, 1.2), t0 = rr(-roll, roll); let x = dx * r, z = dz * r, h = y, th = R, o = P.length / 3;
    for (let j = 0; j <= seg; j++) { const v = j / seg; d.set(dx * Math.cos(th), Math.sin(th), dz * Math.cos(th)); s.crossVectors(up, new T.Vector3(dx, 0, dz)).normalize().applyAxisAngle(d, t0); n.crossVectors(d, s); if (n.y < 0) n.negate(); const q = new T.Vector3(n.x + dx * .3, n.y + .5, n.z + dz * .3).normalize(); for (const e of [-1, 0, 1]) { const lift = e ? .16 * w : 0; P.push(x + s.x * w * e + n.x * lift, h + s.y * w * e + n.y * lift, z + s.z * w * e + n.z * lift); N.push(q.x + s.x * e * .25, q.y, q.z + s.z * e * .25); U.push(...cellOf(k, e * .5 + .5, v)); } x += d.x * L / seg; h += d.y * L / seg; z += d.z * L / seg; th -= F / seg; }
    for (let j = 0; j < seg; j++) for (let e = 0; e < 2; e++) { const q = o + j * 3 + e; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  }
  const ix = new T.BufferAttribute(new Uint16Array(I), 1); MODELS[name] = { at: { position: new T.Float32BufferAttribute(P, 3), normal: new T.Float32BufferAttribute(N, 3), uv: new T.Float32BufferAttribute(U, 2) }, hi: ix, lo: ix, c: PAINT.leaves, leafy: true };
}
export function garden() {
  if (MODELS.broad) return; seed = 77; const crown = [[0, 4.9, 0, 1.45, .62], [1.75, 4.35, .6, 1.2, .6], [-1.8, 4.55, -.2, 1.25, .6], [.35, 4.2, 1.7, 1.15, .6], [-.3, 4.35, -1.7, 1.15, .6], [1.3, 5.35, -1, 1, .6], [-1.2, 5.5, 1, 1, .6], [2.5, 3.75, -.6, .8, .55], [-2.45, 3.8, .9, .85, .55]];
  foliage('mapleleaf', 'bloom', 150, crown, .62, .12); foliage('blossom', 'bloom', 168, crown, .62, .12); foliage('bambooleaf', 'spray', 74, [[0, 7.2, 0, 1.7, 1], [1.1, 5.8, .5, 1.4, .9], [-1.1, 6.4, -.4, 1.5, 1], [.2, 4.6, -1, 1.2, .8], [.3, 8.3, .2, 1.2, .7]], .85, .35); foliage('shrubs', 'shrub', 44, [[0, .42, 0, .66, .72], [.58, .3, .3, .46, .72], [-.5, .28, -.22, .44, .72], [-.1, .26, .55, .4, .7]], .34);
  leafy('broad', [{ k: 0, n: 7, len: .95, wide: .74, rise: .75, fall: 1.35 }, { k: 0, n: 6, len: .85, wide: .74, rise: 1.15, fall: 1.05, off: .5 }, { k: 0, n: 3, len: .7, wide: .7, rise: 1.45, fall: .6 }]);
  leafy('fronds', [{ k: 1, n: 8, len: 1.35, wide: .5, rise: .95, fall: 1.7, seg: 5 }, { k: 1, n: 6, len: 1.2, wide: .5, rise: 1.3, fall: 1.35, off: .5, seg: 5 }]);
  leafy('jungle', [{ k: 2, n: 7, len: 1.9, wide: .66, rise: .9, fall: 1.7, seg: 5, y: .1 }, { k: 2, n: 6, len: 1.9, wide: .62, rise: 1.25, fall: 1.2, off: .5, seg: 5, y: .15 }]);
  // three pads on the water
  const P = [], N = [], U = [], I = []; for (const [x, z, r, a] of [[0, 0, .62, .4], [.86, .42, .42, 2.6], [-.3, .95, .36, 4.6]]) { const o = P.length / 3, c = Math.cos(a), s = Math.sin(a); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + (u * c + v * s) * r, .05, z + (v * c - u * s) * r); N.push(0, 1, 0); U.push(...cellOf(3, u * .5 + .5, v * .5 + .5)); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const ix = new T.BufferAttribute(new Uint16Array(I), 1); MODELS.lily = { at: { position: new T.Float32BufferAttribute(P, 3), normal: new T.Float32BufferAttribute(N, 3), uv: new T.Float32BufferAttribute(U, 2) }, hi: ix, lo: ix, c: PAINT.leaves, leafy: true };
}
// the flower that floats beside the pads
const petal = (l, w) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -w, l * .55, .02, 0, l * .5, -.03, 0, 0, 0, 0, l * .5, -.03, w, l * .55, .02, -w, l * .55, .02, 0, l, .05, 0, l * .5, -.03, 0, l * .5, -.03, 0, l, .05, w, l * .55, .02], 3)); g.computeVertexNormals(); return g; };
export const lotus = () => [[9, .34, 1.05], [7, .3, .68], [5, .22, .28]].flatMap(([n, l, t], j) => [...Array(n)].map((_, i) => [petal(l, .075), ['#ff9cc8', '#ffc4de', '#fff0f6'][j], [.5, 0, .25], null, [0, .1, 0], [t, (i + j * .5) / n * 6.2832, 0]])).concat([[G.cone(.05, .1, 6), '#ffd23a', [.5, 0, .6], null, [0, .16, 0]]]);
