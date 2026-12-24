// The floor of every map: moss or ash, stone courts with a carved sign, paths of whole slabs, and what fills the pools.
import * as T from 'three';
import { PAINT, picture } from './actors.js';
import { ARENA } from './data.js';

const hs = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/* two repeating pictures feed every ground. A: soft noise, grit, distance to the edge of a slab, which slab. B: relief, and the way to the middle of the slab */
const S0 = 512, C = 9; let baked, rawA;
export const bakeGround = () => {
  if (baked) return baked; const S = S0, A = rawA = new Uint8Array(S * S * 4), H = new Float32Array(S * S), O = new Uint8Array(S * S * 2);
  const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = n => ((n % p) + p) % p; return (hs(m(i), m(j), s) * (1 - u) + hs(m(i + 1), m(j), s) * u) * (1 - v) + (hs(m(i), m(j + 1), s) * (1 - u) + hs(m(i + 1), m(j + 1), s) * u) * v; }, m = n => ((n % C) + C) % C;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S; let a = 0, w = .5; for (let o = 0; o < 5; o++) { const p = 4 << o; a += vn(u * p, v * p, p, o) * w; w *= .5; } const g = vn(u * 128, v * 128, 128, 9) * .6 + vn(u * 64, v * 64, 64, 8) * .4, cx = u * C + (a - .5) * .35, cy = v * C + (g - .5) * .05, ci = Math.floor(cx), cj = Math.floor(cy); let d1 = 9, d2 = 9, id = 0, qx = 0, qy = 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const px = ci + i + .5 + (hs(m(ci + i), m(cj + j), 21) - .5) * .7, py = cj + j + .5 + (hs(m(ci + i), m(cj + j), 22) - .5) * .7, d = Math.hypot(px - cx, py - cy); if (d < d1) { d2 = d1; d1 = d; id = hs(m(ci + i), m(cj + j), 23); qx = px; qy = py; } else if (d < d2) d2 = d; }
    const e = Math.min(1, (d2 - d1) * 2), q = y * S + x, k = q * 4; A[k] = a * 255; A[k + 1] = g * 255; A[k + 2] = e * 255; A[k + 3] = 55 + id * 200; O[q * 2] = ((qx - u * C) * .4 + .5) * 255; O[q * 2 + 1] = ((qy - v * C) * .4 + .5) * 255; H[q] = a * .5 + g * .12 + Math.min(1, e * 3) * .5;
  }
  const B = new Uint8Array(S * S * 4), h = (x, y) => H[((y + S) % S) * S + (x + S) % S]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (h(x + 1, y) - h(x - 1, y)) * 2.4, dy = (h(x, y + 1) - h(x, y - 1)) * 2.4, l = 1 / Math.hypot(dx, dy, 1), q = y * S + x, k = q * 4; B[k] = (-dx * l * .5 + .5) * 255; B[k + 1] = (-dy * l * .5 + .5) * 255; B[k + 2] = O[q * 2]; B[k + 3] = O[q * 2 + 1]; }
  return baked = [A, B].map(d => { const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
};
const noise = (x, z, f) => { const m = v => ((v % 1) + 1) % 1; return rawA[((m(z * f) * S0 | 0) * S0 + (m(x * f) * S0 | 0)) * 4] / 255; };

/* one picture says what lies where. red: how deep in a liquid, green: slabs, blue: shade under things, alpha: how lush */
const N = 512, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function bakeMap(st, lay) {
  bakeGround(); const L = st.look, H = ARENA + 14, px = 2 * H / N, Q = new Float32Array(N * N).fill(-9), G = new Float32Array(N * N), B = new Float32Array(N * N).fill(1), A = new Float32Array(N * N), at = v => (v + H) / px - .5;
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) { const x = (i + .5) * px - H, z = (j + .5) * px - H, big = noise(x + 28.2, z + 28.2, .0131) * .72 + noise(x, z, .043) * .28; G[q] = ss(.62 - L.paved * .55, .72 - L.paved * .55, big); A[q] = ss(.3, .56, noise(x + 9, z - 5, .031) * .6 + noise(x, z, .009) * .4 + .08); }
  const box = (x0, z0, x1, z1, f) => { const i0 = Math.max(0, Math.floor(at(x0))), i1 = Math.min(N - 1, Math.ceil(at(x1))), j0 = Math.max(0, Math.floor(at(z0))), j1 = Math.min(N - 1, Math.ceil(at(z1))); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * N + i, (i + .5) * px - H, (j + .5) * px - H); };
  const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  for (const [P, w] of lay.paths) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = w + 1.5; box(Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, (q, x, z) => { const d = seg(x, z, a, b); G[q] = Math.max(G[q], 1 - ss(w - .1, w + .9, d)); }); }
  for (const p of lay.pools) { const a = [p[0], p[1]], b = p.length > 3 ? [p[3], p[4]] : a, r = p[2], m = r + 2.2; box(Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, (q, x, z) => { const d = r - seg(x, z, a, b), k = Math.max(0, 1 - Math.abs(Q[q] - d) / 1.1); Q[q] = Math.max(Q[q], d) + k * k * k * .18; }); }
  for (const [x, z, r] of lay.courts) box(x - r - 3, z - r - 3, x + r + 3, z + r + 3, (q, X, Z) => { const d = Math.hypot(X - x, Z - z); if (L.plain) G[q] = Math.max(G[q], 1 - ss(r, r + 1, d)); else if (d < r) G[q] = 0; A[q] *= ss(r - .25, r + .3, d); Q[q] = Math.min(Q[q], (d - r) - .35); });
  for (let q = 0; q < N * N; q++) { if (Q[q] > -1) G[q] *= ss(.1, -.35, Q[q]); A[q] *= 1 - G[q] * .55; }
  for (const [x, z, r, k = .62] of lay.shade) box(x - r * 1.7, z - r * 1.7, x + r * 1.7, z + r * 1.7, (q, X, Z) => { const d = Math.hypot(X - x, Z - z) / r; B[q] *= 1 - k * Math.exp(-d * d * 1.8); });
  const D = new Uint8Array(N * N * 4); for (let q = 0; q < N * N; q++) { D[q * 4] = Math.max(0, Math.min(255, (Q[q] / 4 + .5) * 255)); D[q * 4 + 1] = G[q] * 255; D[q * 4 + 2] = B[q] * 255; D[q * 4 + 3] = A[q] * 255; }
  lay.deep = (x, z) => { const i = Math.round(at(x)), j = Math.round(at(z)); return i < 0 || j < 0 || i >= N || j >= N ? -9 : Q[j * N + i]; };
  const t = new T.DataTexture(D, N, N, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// shared by the ground and the plants on it
export const WHERE = `
uniform sampler2D tA, tB, tM; uniform vec4 gK;
float slabAt(vec2 w){ vec2 su = w*gK.x; vec4 c = texture2D(tA, su), b = texture2D(tB, su); vec2 mid = w + (b.zw-.5)/(3.6*gK.x); return smoothstep(.46,.54, texture2D(tM, mid/(2.*gK.w)+.5).g + (c.a-.6)*.36)*smoothstep(.06,.2,c.b); }
`;
const HEAD = `
varying vec2 vW; uniform sampler2D tF, tS, tE; uniform vec3 g1, g2, g3, g4, g5, g6, l1, l2, l3, uBc; uniform vec4 gL, gN, uB; uniform vec4 uC[4]; uniform float uT;
vec2 tilt; float rough, inL, inC, stoneM; vec3 lightUp; float H1(float n){ return fract(sin(n*91.345+4.7)*43758.5453); }
`;
const BODY = `
vec4 a1 = texture2D(tA, vW*.1), a2 = texture2D(tA, vW*.0131+.37), mm = texture2D(tM, vW/(2.*gK.w)+.5); lightUp = vec3(0.);
vec4 fl = texture2D(tF, vW*.2), sl = texture2D(tS, vW*.17); mat2 rt = mat2(.8,.6,-.6,.8);
// whole slabs lie where the map says so at their middle
vec2 su = vW*gK.x; vec4 c1 = texture2D(tA, su), b1 = texture2D(tB, su); vec2 mid = vW + (b1.zw-.5)/(3.6*gK.x);
float on = smoothstep(.46,.54, texture2D(tM, mid/(2.*gK.w)+.5).g + (c1.a-.6)*.36), e = c1.b + (a1.g-.5)*.07, id = c1.a;
stoneM = on*smoothstep(.055,.115,e); tilt = (b1.xy*2.-1.)*on*1.15 + (vec2(H1(id), H1(id+.31))-.5)*.16*on; float gap = on*(1.-smoothstep(.0,.22,e)), hotJ = on*(1.-smoothstep(.015,.075,e)); vec3 tone = g3*(.7+id*.5); float sign_ = 0., inlay = 0.;
inC = 0.; vec2 cp = vec2(0.); float cR = 1., cW = 0.; for (int i = 0; i < 4; i++) { vec2 d = vW-uC[i].xy; if (length(d) < uC[i].z*1.03) { cp = d; cR = uC[i].z; cW = uC[i].w; inC = 1.; } }
float s = cR/5.4; if (inC > .5 && gL.w < .5) { // rings of cut stone around a disc
  float r = length(cp)/s + (a1.r-.5)*.09, k = r<2.32?0.:r<2.76?1.:r<3.6?2.:r<4.48?3.:4., a = k<.5?0.:k<1.5?2.32:k<2.5?2.76:k<3.5?3.6:4.48, b = k<.5?2.32:k<1.5?2.76:k<2.5?3.6:k<3.5?4.48:5.4, n = k<1.5?20.:k<2.5?12.:k<3.5?15.:17., sd = k*31.+cW*7.;
  float u = (atan(cp.x,-cp.y)/6.2831853+.5)*n + k*.37, i = floor(u), f = u-i, j0 = (H1(mod(i,n)+sd)-.5)*.42, j1 = (H1(mod(i+1.,n)+sd)-.5)*.42;
  if (f < j0) { i -= 1.; j1 = j0; j0 = (H1(mod(i,n)+sd)-.5)*.42; } else if (f > 1.+j1) { i += 1.; j0 = j1; j1 = (H1(mod(i+1.,n)+sd)-.5)*.42; }
  float lo = u-(i+j0), hi = (i+1.+j1)-u, da = min(lo,hi)/n*6.2831853*r, dr = min(k<.5?9.:r-a, b-r); if (k<.5) da = 9.; float d = min(min(da,dr), .16-length(max(vec2(0.), .16-vec2(da,dr)))) + (a1.g-.5)*.05, sid = H1(mod(i,n)*3.7+sd*1.9);
  float has = k<3.5 ? 1. : step(sid, .86), st = has*smoothstep(.03,.062,d); vec2 rd = cp/max(length(cp),.001), td = vec2(-rd.y, rd.x), way = da<dr ? td*(lo<hi?-1.:1.) : rd*(k<.5||b-r<r-a?1.:-1.);
  vec2 tc = way*smoothstep(.17,.03,d)*1.15 + (vec2(sid,H1(sid*9.))-.5)*.2*step(.5,k); tilt = mix(tilt*(1.-smoothstep(5.2,5.5,r)), tc, has*step(r,5.4)); stoneM = mix(stoneM*step(5.4,r), st, step(r,5.4)); gap = has*(1.-smoothstep(.02,.16,d)); hotJ = has*(1.-smoothstep(.01,.06,d)); tone = k<.5 ? g5 : (k<1.5 ? g5*.86 : mix(g3, g5, .35))*(.78+sid*.42);
}
if (inC > .5) { vec2 eu = cp/(s*gL.y); if (gL.w > .5) tone = mix(tone, g5*(.7+id*.5), smoothstep(cR,cR*.8,length(cp))); if (max(abs(eu.x),abs(eu.y)) < 1.) { eu = eu*.5+.5; vec3 E = texture2D(tE, eu).rgb; float q = 1./380.; vec2 dh = vec2(texture2D(tE, eu+vec2(q,0.)).r, texture2D(tE, eu+vec2(0.,q)).r)-E.r; tilt -= dh*gN.x; inlay = E.g; sign_ = E.b; }
}
float lush = mm.a; vec3 soil = mix(g1, g2, clamp(fl.r*.95 + (a2.r-.5)*1.1 + (a1.r-.5)*.7 + lush*.22, 0., 1.))*(gN.y+fl.r*(1.-gN.y)*2.6); soil *= (1.-gap*.62)*mix(.62, 1.16, smoothstep(.34,.62,a2.r+(a1.r-.5)*.35));
vec3 stn = tone*(.34+sl.r*1.32); float creep = smoothstep(.62,.32,a1.r)*smoothstep(.34,.05,inC>.5&&gL.w<.5?gap*-.3+.34:e)*gN.w; stn = mix(stn, soil*1.05, clamp(creep,0.,.85)*(1.-inlay)); stn = mix(stn, g6*(.45+sl.r*1.1), inlay*gN.z);
vec3 gc = mix(soil, stn, stoneM); float gWet = gK.y*smoothstep(.40,.55,a2.r*.5+a1.r*.5); gc *= 1.-gWet*.42; rough = mix(.93-stoneM*(.16+sl.r*.24), .13, gWet*(1.-stoneM*.2)); tilt += mix((fl.gb-.5)*2.4*(1.-gap*.5), (sl.gb-.5)*1.5, stoneM); tilt *= mix(1., .3, gWet); if (gWet > .3) tilt += (texture2D(tB, vW*.2+vec2(uT*.06,uT*.04)).xy-.5)*.14;
float beat = .8+.2*sin(uT*1.7+vW.x*.4+vW.y*.3); lightUp += g4*gK.z*hotJ*(1.-stoneM)*smoothstep(.40,.60,a2.r*.55+a1.r*.45+inC*.12)*2.4*beat; lightUp += g4*sign_*gL.z*beat;
// water, poison, lava or ice
inL = 0.; if (gL.x > -.5) { float lq = (mm.r-.5)*4.; if (lq > -.9) { lq += ((a1.r-.5)*.8+(a1.g-.5)*.1)*smoothstep(1.2,.1,abs(lq)); inL = smoothstep(.0,.045,lq); float sh = smoothstep(-.6,-.03,lq)*(1.-inL); gc *= 1.-sh*.55; rough = mix(rough, .35, sh*.7);
  float n1 = texture2D(tA, vW*.13+vec2(uT*.010,uT*.016)).r, n2 = texture2D(tA, rt*vW*.21-vec2(uT*.017,uT*.009)).r, dep = smoothstep(.0,1.25,lq), ca = smoothstep(.055,.0,abs(n1-n2)), rim = smoothstep(.17,.03,lq); vec3 c; vec2 wt = (texture2D(tB, vW*.23+vec2(uT*.03,uT*.022)).xy+texture2D(tB, rt*vW*.17-vec2(uT*.026,uT*.012)).xy-1.);
  if (gL.x < .5) { c = mix(l1, l2, dep); c += l3*(ca*.30*(1.-dep*.6)+rim*.42); lightUp += inL*(c*.10+l3*ca*.06); tilt = mix(tilt, wt*.34, inL); rough = mix(rough, .07, inL); }
  else if (gL.x < 1.5) { float bub = texture2D(tA, vW*.42+vec2(0.,uT*.02)).b; c = mix(l1, l2, dep*.8+(n1-.5)*.8); vec3 g = l3*(ca*.8+rim*1.5+smoothstep(.09,.0,bub)*.0)+c*.85; lightUp += inL*g*.75+l3*sh*.10; tilt = mix(tilt, wt*.5, inL); rough = mix(rough, .16, inL); }
  else if (gL.x < 2.5) { vec2 fw = vW + (texture2D(tA, vW*.045+vec2(uT*.004,-uT*.003)).rg-.5)*3.4; float f1 = texture2D(tA, fw*vec2(.066,.10)+vec2(uT*.005,uT*.008)).r, f2 = texture2D(tA, rt*fw*.15-vec2(uT*.008,uT*.003)).r, grit = texture2D(tA, fw*.55).r, vein = smoothstep(.062,.0,abs(f1-.5+(f2-.5)*.55+(grit-.5)*.10)), heat = clamp(vein*(.55+.6*f2)+smoothstep(.62,.95,f2*.6+f1*.5+(grit-.5)*.2)*.5, 0., 1.), crust = (1.-smoothstep(.10,.55,heat))*smoothstep(.02,.4,lq); c = l2*(.6+sl.r); vec3 hot = mix(l1*.62, l1*1.25, smoothstep(.15,.5,heat)); hot = mix(hot, l3*1.35, smoothstep(.6,1.,heat)); hot = mix(hot, l3*1.1, rim*.7); lightUp += inL*mix(hot, l1*vec3(.34,.12,.08)*(.25+1.5*sl.r), crust*.88)*(.9+.12*beat)+l1*sh*(.30+.25*beat); tilt = mix(tilt, wt*.6*crust, inL); rough = mix(rough, .75, inL); }
  else { float cr = texture2D(tA, vW*.075).b, cr2 = texture2D(tA, rt*vW*.19+.3).b, w = smoothstep(.035,.0,cr)+smoothstep(.02,.0,cr2)*.5; c = mix(l1, l2, dep*.75+(a1.r-.5)*.6)+l3*(w*.8+rim*.5); lightUp += inL*l1*.10; tilt = mix(tilt, wt*0.+(a1.rg-.5)*.1, inL); rough = mix(rough, .10+w*.3, inL); }
  gc = mix(gc, c, inL); } }
gc *= mm.b; lightUp *= .45+.55*mm.b; float far = smoothstep(gK.w-14., gK.w-4., length(vW)); gc *= 1.-far*.55;
if (uB.w > 0.) { float q = abs(length(vW-uB.xy)-uB.z); lightUp += uBc*uB.w*(smoothstep(.16,.02,q)*2.2+smoothstep(1.7,.0,q)*(.25+.3*texture2D(tA, vec2(atan(vW.x-uB.x,vW.y-uB.y)*1.6, q*.3-uT*.25)).r)); }
diffuseColor.rgb = gc;`;

// what fills the pools, in the order of the shader
export const LIQUID = { water: 0, poison: 1, lava: 2, ice: 3 };
const col = c => ({ value: new T.Color(c) });
export const signs = {}; export const loadSign = async n => signs[n] ||= await picture('sign-' + n, false, 8);
export function groundMat(st, map, uni) {
  const [tA, tB] = bakeGround(), L = st.look, q = L.pool || ['none', '#000', '#000', '#000'], m = new T.MeshStandardMaterial({ color: '#fff', roughness: 1 }), U = m.userData.u = { tA: { value: tA }, tB: { value: tB }, tM: { value: map }, tF: { value: PAINT[L.floor || 'floor'] }, tS: { value: PAINT.slab }, tE: { value: signs[L.sign] || null }, uT: uni.uT, uC: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, -1, 0)) }, uB: uni.uB, uBc: uni.uBc,
    g1: col(L.g1), g2: col(L.g2), g3: col(L.stone), g4: col(L.crack), g5: col(L.court || L.stone), g6: col(L.inlay || '#fff'), l1: col(q[1]), l2: col(q[2]), l3: col(q[3]),
    gK: { value: new T.Vector4(L.slab || .075, L.wet, L.glow, ARENA + 14) }, gL: { value: new T.Vector4(LIQUID[q[0]] ?? -1, L.signR || 2.3, L.signLight || 0, L.plain ? 1 : 0) }, gN: { value: new T.Vector4(L.relief ?? 9, L.flat ?? .32, L.inlayK ?? .8, L.creep ?? .6) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA, tB, tM; uniform vec4 gK;' + HEAD).replace('#include <map_fragment>', BODY).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, .05, 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(normalize(vec3(tilt.x, 1., tilt.y)), 0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lightUp;'); };
  return m;
}
