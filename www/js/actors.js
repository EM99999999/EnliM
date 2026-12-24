// Samurai, soldiers and demons: sculpted here, moved by real animation clips on the graphics chip.
import * as T from 'three';
import { CLIPS, ROWS, DATA } from './motion.js';
import { POS, BONE, NB, SHAPES, joints, shaped } from './shapes.js';

/* ---------- movement: every joint of every pose, for each shape of body ---------- */
export { POS, BONE, SHAPES };
let raw; const RIGS = {};
function motion(shape = '') {
  if (RIGS[shape]) return RIGS[shape];
  if (!raw) { const t = atob(DATA), u = new Uint8Array(t.length); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i); raw = new Int16Array(u.buffer); }
  const J = joints(raw, ROWS, SHAPES[shape]), px = new Uint16Array(NB * 3 * ROWS * 4), h = T.DataUtils.toHalfFloat, q = new T.Quaternion(), w = new T.Vector3(), v = new T.Vector3(), m = new T.Matrix4();
  for (let r = 0; r < ROWS; r++) for (let b = 0; b < NB; b++) {
    q.fromArray(J.turn, (r * NB + b) * 4); w.fromArray(J.spot, (r * NB + b) * 3); m.makeRotationFromQuaternion(q); v.set(...J.rest[b]).applyQuaternion(q); const e = m.elements, tx = w.x - v.x, ty = w.y - v.y, tz = w.z - v.z, i = (r * NB * 3 + b * 3) * 4;
    [e[0], e[4], e[8], tx, e[1], e[5], e[9], ty, e[2], e[6], e[10], tz].forEach((x, k) => px[i + k] = h(x));
  }
  const tex = new T.DataTexture(px, NB * 3, ROWS, T.RGBAFormat, T.HalfFloatType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true; return RIGS[shape] = { ...J, u: { value: tex } };
}
/* time in a clip becomes a row in the texture; k from 0 to 1 */
export const at = (clip, k) => { const c = CLIPS[clip]; k = c[3] ? k - Math.floor(k) : Math.min(1, Math.max(0, k)); return c[0] + k * (c[1] - 1); };
export const secs = clip => CLIPS[clip][2];
// where joint b is between two rows, k of the way from the first to the second
const _qa = new T.Quaternion(), _va = new T.Vector3();
export const jointAt = (b, r0, r1, k, p, q, shape) => { const R = motion(shape), i = Math.round(r0) * NB + b, j = Math.round(r1) * NB + b; p.fromArray(R.spot, i * 3); q.fromArray(R.turn, i * 4); if (k > .01 && i !== j) { p.lerp(_va.fromArray(R.spot, j * 3), k); q.slerp(_qa.fromArray(R.turn, j * 4), k); } };

/* ---------- material shared by every solid thing in the game ---------- */
const SK0 = `
#ifndef TEX
attribute vec3 surf;
#endif
varying vec3 vSurf; varying vec3 vL; varying vec4 vFx;
#ifdef USE_INSTANCING
attribute vec4 aFx;
#else
uniform vec4 uFx;
#endif
#ifdef SKIN
#ifdef TEX
attribute vec4 bj; attribute vec4 bk;
#else
attribute vec3 bw;
#endif
attribute vec4 aAnim; uniform highp sampler2D uBones;
mat4 boneAt(float b, float row){ vec2 s=vec2(1./${(NB * 3).toFixed(1)}, 1./${ROWS.toFixed(1)}); float x=b*3.+.5, y=(row+.5)*s.y; vec4 a=texture2D(uBones,vec2(x*s.x,y)), c=texture2D(uBones,vec2((x+1.)*s.x,y)), d=texture2D(uBones,vec2((x+2.)*s.x,y)); return mat4(a.x,c.x,d.x,0., a.y,c.y,d.y,0., a.z,c.z,d.z,0., a.w,c.w,d.w,1.); }
mat4 boneMix(float b){ float up = b < .5 || b > 13.5 ? aAnim.w : aAnim.z; if(up<.01) return boneAt(b,aAnim.x); if(up>.99) return boneAt(b,aAnim.y); return boneAt(b,aAnim.x)*(1.-up)+boneAt(b,aAnim.y)*up; }
#elif defined(TEX)
uniform float uLimb; uniform vec4 uGait;
#else
attribute float limb; attribute float pivot;
#endif
#if defined(USE_INSTANCING) && !defined(SKIN)
attribute vec3 aAct; uniform vec3 uBody;
#endif
`;
const SK1 = `
#ifdef USE_INSTANCING
vFx = aFx;
#else
vFx = uFx;
#endif
vL = position; vec3 P = position;
#ifdef TEX
vSurf = vec3(1.);
#else
vSurf = surf;
#endif
#ifdef SKIN
#ifdef TEX
mat4 bm = boneMix(bj.x)*bk.x; if (bk.y > .01) bm += boneMix(bj.y)*bk.y; if (bk.z > .01) bm += boneMix(bj.z)*bk.z; if (bk.w > .01) bm += boneMix(bj.w)*bk.w;
#else
mat4 bm = boneMix(bw.x); if (bw.z > .01) bm = bm*(1.-bw.z) + boneMix(bw.y)*bw.z;
#endif
P = (bm*vec4(position,1.)).xyz;
#else
float tw = 0., tp = 0., ba = 0., bb = 0., lf = vFx.x > 99. ? vFx.x - (vFx.x > 199. ? 200. : 100.) : 0.;
{
#ifdef TEX
float up1 = max(0., position.y); P.x += sin(vFx.x+position.z*.7)*up1*up1*uLimb; P.z += cos(vFx.x*.8+position.x*.9)*up1*up1*uLimb*.7; float limb = 0., pivot = uGait.y;
if (uGait.w > 9.5) { // a dragon: wings beat, the neck aims. gait: [neck down, neck to the side, how far the wings swing, 10]
float wn = smoothstep(.36,.80,position.z)*smoothstep(.52,.34,abs(position.x))*smoothstep(.62,.86,position.y), pa = uGait.x*wn, ya = uGait.y*wn, cp = cos(pa), sp = sin(pa), cy = cos(ya), sy = sin(ya), dy = P.y-1.08, dz = P.z-.34; P.y = 1.08+dy*cp-dz*sp; dz = dy*sp+dz*cp; P.z = .34+dz*cy-P.x*sy; P.x = P.x*cy+dz*sy;
float ox = max(0., abs(position.x)-.34), fl = sin(vFx.x-ox*.8)*uGait.z; P.y += ox*fl; P.x -= sign(position.x)*ox*abs(fl)*.35; P.z -= cos(vFx.x)*ox*uGait.z*.3; P.x += sin(vFx.x*.4)*max(0., -.35-position.z)*.16; }
else if (uGait.w > 8.5) { // a long neck that bends. gait: [forward, from which height, to the side, 9]
float wn = smoothstep(uGait.y-.12, uGait.y+.72, position.y)*smoothstep(.66,.4,abs(position.x)), ya = (uGait.z+sin(vFx.x)*.05)*wn, cy = cos(ya), sy = sin(ya); tw = (uGait.x+sin(vFx.x*.7)*.03)*wn; tp = uGait.y; P.xz = vec2(P.x*cy+P.z*sy, P.z*cy-P.x*sy); }
else if (uGait.w > 5.5) { // walks on two legs and swings its arms. gait: [how far, hips, where the arms begin, 6 + shoulders / 10]. A phase over 100 lifts both arms, over 200 the right one
float sh = (uGait.w-6.)*10., sd = position.x > 0. ? 1. : -1., x0 = uGait.z+max(0., sh-position.y)*.18, ax = smoothstep(x0-.05, x0+.05, abs(position.x))*smoothstep(sh+.16, sh-.02, position.y), lg = smoothstep(uGait.y+.06, uGait.y-.1, position.y)*smoothstep(0., .05, abs(position.x))*(1.-ax), s0 = vFx.x > 99. ? 0. : sin(vFx.x)*uGait.x;
tw = lg*s0*sd - ax*(s0*sd*.8 + lf*2.6*(vFx.x > 199. && sd > 0. ? .2 : 1.)); tp = lg > ax ? uGait.y : sh; }
else if (uGait.w > 4.5) { if (uv.x < .44) P.z += (sin(vFx.x+position.y*2.6+position.x*1.7)*.6+sin(vFx.x*1.7+position.y*4.1)*.4)*uGait.x*(.3+position.x)*smoothstep(4.3,2.2,position.y); } // cloth on a pole
else if (uGait.w > 3.5) { float sy = position.y*uGait.y; P.x += sin(vFx.x+sy)*uGait.x*min(1., position.y); P.z += cos(vFx.x*.7+sy)*uGait.x*.6*min(1., position.y); } // a snake sways
else if (uGait.w > 2.5) { float ox = max(0., abs(position.x)-uGait.x)*smoothstep(uGait.y, uGait.y+.25, position.y), fl = sin(vFx.x)*uGait.z; P.y += ox*fl; P.x -= sign(position.x)*ox*abs(fl)*.3; P.z -= cos(vFx.x)*ox*uGait.z*.35; } // wings beat
else if (uGait.w > 1.5) { float ox = max(0., abs(position.x)-uGait.x), ph = vFx.x + position.z*uGait.z + (position.x > 0. ? 3.14 : 0.); P.z += sin(ph)*ox*.42; P.y += max(0., cos(ph))*ox*.4; }
else if (uGait.w > .5) { limb = uGait.x*(position.x > 0. ? 1. : -1.)*smoothstep(.02, .12, abs(position.z-uGait.z))*(position.z > uGait.z ? 1. : -1.); if (position.y > pivot || position.z < -.62) limb = 0.; if (position.z < -.5) P.x += sin(vFx.x*.5)*(-.5-position.z)*.35; }
#endif
float sw = sin(vFx.x)*limb, hh = pivot-position.y; if (vFx.x > 99. && limb != 0.) { tw = -lf*2.6; tp = pivot; } else { P.z += sw*hh; P.y += abs(sw)*abs(hh)*.25; }
if (tw != 0.) { float ct = cos(tw), st = sin(tw), dy = P.y-tp; P.y = tp+dy*ct-P.z*st; P.z = dy*st+P.z*ct; } }
#ifdef USE_INSTANCING
// the back bends. aAct: [forward or down, to the side, how far it stretches]. uBody: [height, half its length, 1 for whatever stands on four legs or more]
if (uBody.x > 0. && dot(aAct, aAct) > 1e-6) { float py = uBody.x*.12;
if (uBody.z > .5) { float zz = position.z/uBody.y, hi = smoothstep(.08, .5, position.y/uBody.x); ba = aAct.x*(smoothstep(-.1, .75, zz)-.4*smoothstep(.1, -.8, zz))*hi; bb = aAct.y*zz*.8*hi; py = uBody.x*.5; P.z += aAct.z*uBody.y*zz*(.35+.65*hi); }
else { float yy = clamp(position.y/uBody.x, 0., 1.2); ba = aAct.x*yy*(.45+.55*yy); bb = aAct.y*yy; P.z += aAct.z*uBody.x*.3*yy; }
float ca = cos(ba), sa = sin(ba), cb = cos(bb), sb = sin(bb), dy = P.y-py, qz = dy*sa+P.z*ca; P.y = py+dy*ca-P.z*sa; P.z = qz*cb-P.x*sb; P.x = P.x*cb+qz*sb; }
#endif
#endif
`;
const FR0 = `
#if defined(TEX) && !defined(SKIN)
#define MID .6
#else
#define MID 1.05
#endif
varying vec3 vSurf; varying vec3 vL; varying vec4 vFx;
float h13(vec3 p){ return fract(sin(dot(floor(p*16.), vec3(12.9,78.2,37.7)))*43758.5); }
`;
const FR1 = `
if (abs(vFx.z) > .5 && (vL.y - MID + vL.x * .6) * vFx.z < 0.) discard;
float lip = abs(vFx.z) > .5 ? 1.-smoothstep(0., .07, abs(vL.y - MID + vL.x * .6)) : 0.; float dis = vFx.w > 0. ? h13(vL) - vFx.w : vFx.w < 0. ? fract(52.983*fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) + vFx.w : 1.; if (dis < 0.) discard;
`;
// models can be shifted in hue, colour and brightness; bright red-hot parts of a texture can glow
const TONE = `
#include <map_fragment>
{ vec3 c0 = diffuseColor.rgb;
#ifdef DYE
{ vec3 k0 = texture2D(map, vMapUv).rgb; c0 = uDye[0]*k0.r*k0.r*1.25 + uDye[1]*k0.g + uDye[2]*k0.b; }
#endif
float gr = dot(c0, vec3(.3,.59,.11)); if (uTone.x != 0.) { float a = uTone.x, cs = cos(a), sn = sin(a); vec3 k = vec3(.57735); float w = smoothstep(.02,.12, max(c0.r,max(c0.g,c0.b))-min(c0.r,min(c0.g,c0.b)));
#ifdef KEEP
w *= 1. - smoothstep(.3,.6, texture2D(metalnessMap, vMapUv).b);
#endif
 c0 = mix(c0, c0*cs + cross(k,c0)*sn + k*dot(k,c0)*(1.-cs), w); } diffuseColor.rgb = max(vec3(0.), mix(vec3(gr), c0, uTone.y))*uTone.z; diffuseColor.rgb = min(diffuseColor.rgb, vec3(.8));
#ifdef EDGE
diffuseColor.rgb *= mix(vec3(1.), uEdge, smoothstep(.2,.45, texture2D(metalnessMap, vMapUv).b));
#endif
#if !defined(LEAFY) && !defined(DYE)
if (!gl_FrontFacing) diffuseColor.rgb *= .3;
#endif
}
vec3 glowOf = uGlow.rgb * smoothstep(uGlow.w, uGlow.w+.25, texture2D(map, vMapUv).r - max(texture2D(map, vMapUv).g, texture2D(map, vMapUv).b)*uTone.w);
#ifdef LIT
#ifdef KEEP
glowOf += diffuseColor.rgb * smoothstep(.25, .6, texture2D(metalnessMap, vMapUv).b) * uLit;
#else
glowOf += diffuseColor.rgb * texture2D(metalnessMap, vMapUv).r * uLit;
#endif
#endif
`;
const patch = (m, skin, fx, depth, tex) => {
  m.defines = { ...m.defines }; if (skin) m.defines.SKIN = 1; if (tex) m.defines.TEX = 1;
  m.onBeforeCompile = s => {
    s.uniforms.uBones = motion(m.userData.shape).u; s.uniforms.uLimb = m.userData.limb || (m.userData.limb = { value: 0 }); s.uniforms.uGait = m.userData.gait || (m.userData.gait = { value: new T.Vector4(0, 0, 0, 0) }); s.uniforms.uBody = m.userData.body ||= { value: new T.Vector3() }; s.uniforms.uGlow = m.userData.glow || (m.userData.glow = { value: new T.Vector4(0, 0, 0, 0) }); s.uniforms.uTone = m.userData.tone || (m.userData.tone = { value: new T.Vector4(0, 1, 1, 0) }); s.uniforms.uFx = { value: fx || new T.Vector4(0, 0, 0, 0) }; s.uniforms.uPop = m.userData.pop ||= { value: 0 }; if (m.userData.dye) { s.uniforms.uDye = m.userData.dye; s.uniforms.uLit = m.userData.lit; s.uniforms.uEdge = m.userData.edge; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SK0).replace('#include <begin_vertex>', (depth ? SK1 : '') + 'vec3 transformed = P;')
      .replace('#include <beginnormal_vertex>', SK1 + (skin ? 'vec3 objectNormal = mat3(bm)*normal;' : 'vec3 objectNormal = normal; if (tw != 0.) { float ct = cos(tw), st = sin(tw); objectNormal.yz = vec2(normal.y*ct-normal.z*st, normal.y*st+normal.z*ct); } if (ba != 0. || bb != 0.) { float ca = cos(ba), sa = sin(ba), cb = cos(bb), sb = sin(bb); objectNormal.yz = vec2(objectNormal.y*ca-objectNormal.z*sa, objectNormal.y*sa+objectNormal.z*ca); objectNormal.xz = vec2(objectNormal.x*cb+objectNormal.z*sb, objectNormal.z*cb-objectNormal.x*sb); }'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FR0).replace('#include <clipping_planes_fragment>', FR1);
    if (!depth && !tex) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;');
    if (tex && !depth) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef LEAFY\nnormal = normalize(vNormal);\n#endif').replace('#include <map_fragment>', TONE);
    if (!depth) s.fragmentShader = s.fragmentShader
      .replace('#include <emissivemap_fragment>', `if (uPop <= 0.) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))), diffuseColor.rgb, uWear);\n${tex ? 'totalEmissiveRadiance += glowOf;' : 'totalEmissiveRadiance += diffuseColor.rgb*vSurf.z;'} if (uShine < 1. && uPop <= 0.) { float eg = dot(totalEmissiveRadiance, vec3(.3,.59,.11)); totalEmissiveRadiance = mix(vec3(eg), totalEmissiveRadiance, .4+.6*uShine)*uShine; } if (dis < .09 && vFx.w > 0.) totalEmissiveRadiance += vec3(3.,.55,.12);
        totalEmissiveRadiance += lip*uLip; totalEmissiveRadiance += vFx.y >= 0. ? vec3(1.,.16,.06)*vFx.y*.035 : vec3(.12,.4,.7)*-vFx.y;`)
      .replace('#include <opaque_fragment>', `float rim = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.), softRim = 1., leafRim = 1.;\n#ifdef LEAFY\nleafRim = .12;\n#endif\n#ifdef KEEP\nsoftRim = mix(.3, 1., smoothstep(0., .1, dot(diffuseColor.rgb, vec3(.33))));\n#endif\noutgoingLight += rim*uRim*(.35+.65*saturate(normal.y*.6+.5))${tex ? '*(gl_FrontFacing ? .55 : 0.)*softRim*leafRim' : ''}; outgoingLight += max(vFx.y,0.)*pow(1.-saturate(dot(normal, normalize(vViewPosition))), 2.6)*vec3(1.5,.16,.05); if (uPop > 0.) { float pr = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 2.4)${tex ? '*(gl_FrontFacing ? 1. : .2)' : ''}; vec3 pc = max(vec3(0.), mix(vec3(dot(diffuseColor.rgb, vec3(.33))), diffuseColor.rgb, 1.5)); float pk = 1.-smoothstep(.05, .34, max(pc.r, max(pc.g, pc.b))); outgoingLight += uPop*(pc*1.35*pk + pr*(pc*3.*pk + vec3(.12,.085,.055)*(.3+pk))); }\n#include <opaque_fragment>`)
      .replace('void main() {', 'uniform vec3 uRim; uniform vec4 uGlow; uniform vec4 uTone; uniform vec3 uDye[3]; uniform float uLit; uniform vec3 uEdge; uniform float uPop; uniform vec3 uLip; uniform float uShine, uWear;\nvoid main() {'); s.uniforms.uRim = uRim; s.uniforms.uLip = uLip; s.uniforms.uShine = uShine; s.uniforms.uWear = uWear;
  };
  m.customProgramCacheKey = () => 'ink23' + !!skin + !!depth + !!tex + !!m.alphaTest; return m;
};
export const uRim = { value: new T.Color('#6a7890') };
// the edge of something that was cut in two
// how strongly things shine by themselves: quiet on maps that look like film. The samurai keeps the light of the blade
export const uShine = { value: 1 };
// how colourful everything but the samurai is
export const uWear = { value: 1 };
export const uLip = { value: new T.Vector3(5, .7, .2) };
export const solid = (skin, fx) => patch(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }), skin, fx);
export const shadowMat = (skin, tex, u) => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); if (u?.leafy) { m.map = u.leafy; m.alphaTest = .42; } if (u) { m.userData.limb = u.limb; m.userData.gait = u.gait; m.userData.body = u.body; } return patch(m, skin, null, true, tex); };

/* ---------- textured models from www/models ---------- */
export const MODELS = {}; const loader = new T.TextureLoader(), F0 = T.ClampToEdgeWrapping;
export const picture = (n, srgb, aniso) => new Promise(ok => loader.load(new URL(`../models/${n}.webp`, import.meta.url).href, t => { t.flipY = false; t.wrapS = t.wrapT = F0; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; ok(t); }, undefined, () => ok(null)));
// painted textures: floor, moss, slab and cloud repeat; the plants have see-through edges
export const PAINT = {}; export const loadPaint = names => Promise.all(names.map(async n => { const flat = /floor|slab|cloud|moss|snow/.test(n), t = await new Promise(ok => loader.load(new URL(`../models/${n}.webp`, import.meta.url).href, ok, undefined, () => ok(new T.Texture()))); if (flat) t.wrapS = t.wrapT = T.RepeatWrapping; else t.colorSpace = T.SRGBColorSpace; t.anisotropy = flat ? 8 : 4; PAINT[n] = t; }));
// foliage made of painted cards around a few round clumps. blobs: [x, y, z, radius, flatness]
export function foliage(name, paint, n, blobs, size, droop = 0) {
  const P = [], N = [], U = [], I = [], K = [], d = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), r = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < n; i++) { const [bx, by, bz, R, fl = .8] = blobs[i % blobs.length]; d.set(r(-1, 1), r(-.55, 1), r(-1, 1)).normalize(); const q = R * r(.45, 1), x = bx + d.x * q, y = by + d.y * q * fl, z = bz + d.z * q, s = size * r(.75, 1.25); v.set(d.x + r(-.4, .4), d.y * .6 + r(.1, .8) - droop, d.z + r(-.4, .4)).normalize(); u.set(r(-1, 1), r(-.3, .3), r(-1, 1)).cross(v).normalize(); const o = P.length / 3, dark = (.34 + .66 * Math.min(1, Math.max(0, d.y * .55 + .5))) * (.45 + .62 * q / R) * r(.85, 1.15); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { K.push(dark, dark, dark); P.push(x + (u.x * a + v.x * b) * s, y + (u.y * a + v.y * b) * s, z + (u.z * a + v.z * b) * s); const e = 1 / Math.hypot(d.x, d.y * .7 + .45, d.z); N.push(d.x * e, (d.y * .7 + .45) * e, d.z * e); U.push(a * .5 + .5, b * .5 + .5); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const ix = new T.BufferAttribute(new Uint16Array(I), 1); MODELS[name] = { at: { position: new T.Float32BufferAttribute(P, 3), normal: new T.Float32BufferAttribute(N, 3), uv: new T.Float32BufferAttribute(U, 2), color: new T.Float32BufferAttribute(K, 3) }, hi: ix, lo: ix, c: PAINT[paint], leafy: true };
}
export async function loadModels(names, step = () => {}) {
  await Promise.all(names.filter(n => !MODELS[n]).map(n => coming[n] ||= fetchModel(n, step).catch(e => { delete coming[n]; throw e; })));
}
// pieces of the wardrobe that bring only some of the usual pictures: c colour, n bumps, m shine
const PLAIN = { suit: 'n', menpo: '', robe: 'c', ragged: 'c', coat: 'c', poncho: 'c', scarf: 'c', skullmask: 'c', kasa: 'c', hood: 'c', fur: 'c', blades: 'cm' };
// bodies that share a shape and differ only in their paint
const SAME = { lgolem: 'igolem', hknight: 'iknight' };
const coming = {}, fetchModel = async (n, step) => {
    const p0 = PLAIN[n], src = SAME[n] || n, pic = (k, ...a) => p0 === undefined || p0.includes(k) ? picture(`${k === 'n' ? src : n}-${k}`, ...a) : null, [{ default: d }, c, nr, m] = await Promise.all([import(`../models/${src}.js`), pic('c', n !== 'kabuto', 4), pic('n', false, 2), pic('m', false, 1)]), raw = atob(d.data), u = new Uint8Array(raw.length); for (let i = 0; i < u.length; i++) u[i] = raw.charCodeAt(i);
    let o = 0; const cut = (K, k) => { const a = new K(u.buffer.slice(o, o += k * K.BYTES_PER_ELEMENT)); return a; }, N = d.n, q = cut(Uint16Array, N * 4), nn = cut(Int8Array, N * 4), uv = cut(Uint16Array, N * 2), p = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = d.min[k] + q[i * 4 + k] / 65535 * (d.max[k] - d.min[k]);
    const at = { position: new T.BufferAttribute(p, 3), normal: new T.BufferAttribute(nn, 4, true), uv: new T.BufferAttribute(uv, 2, true) }; if (d.skin) { at.bj = new T.BufferAttribute(cut(Uint8Array, N * 4), 4); at.bk = new T.BufferAttribute(cut(Uint8Array, N * 4), 4, true); }
    MODELS[n] = { at, hi: new T.BufferAttribute(cut(Uint16Array, d.hi), 1), lo: new T.BufferAttribute(cut(Uint16Array, d.lo), 1), c, n: nr, m, skin: !!d.skin, min: d.min, max: d.max, parts: d.parts, info: d.info }; step(n);
};
export const PICS = {}; const fetching = {};
export const loadPics = names => Promise.all(names.filter(n => !PICS[n]).map(n => fetching[n] ||= picture(n, !/-m$|spark/.test(n), /^cape/.test(n) ? 4 : 2).then(t => { if (!t) { delete fetching[n]; throw new Error(n); } PICS[n] = t; })));
// tone: [turn hue, colour, brightness, ignore]. glow: [r, g, b, from how red]. map and orm replace the model's own pictures.
// dye: [lacquer, metal, laces] for grey pieces. keep: gold stays gold when the hue turns. lit: how much the marked parts shine by themselves
export function skinOf(name, { fx, tone, glow, gait, limb = 0, rough = 1, metal = 1, bump = 1, tint = '#fff', map, orm, dye, keep, lit, cut, geo, edge } = {}) {
  const M = MODELS[name], O = orm || M.m || null, m = new T.MeshStandardMaterial({ map: map || M.c, normalMap: M.n || null, roughnessMap: O, metalnessMap: O, roughness: rough, metalness: metal, color: tint, normalScale: new T.Vector2(bump, bump), side: M.plain ? T.FrontSide : T.DoubleSide, shadowSide: T.DoubleSide, vertexColors: !!M.at.color });
  if (M.plain) { m.roughness = .86; m.metalness = 0; }
  if (M.leafy) { m.alphaTest = .42; m.defines = { ...m.defines, LEAFY: 1 }; m.normalMap = m.roughnessMap = m.metalnessMap = null; m.roughness = .75; m.metalness = 0; }
  if (!O && metal === 1) m.metalness = 0; if (dye) { m.defines = { ...m.defines, DYE: 1 }; } if (keep && O) m.defines = { ...m.defines, KEEP: 1 }; if (lit !== undefined) m.defines = { ...m.defines, LIT: 1 }; if (edge) m.defines = { ...m.defines, EDGE: 1 };
  m.userData = { dye: { value: (dye || ['#fff', '#fff', '#fff']).map(c => new T.Color(c)) }, lit: { value: lit ?? 0 }, edge: { value: new T.Color(edge || '#fff') }, leafy: M.leafy && M.c, limb: { value: limb }, gait: { value: new T.Vector4(...(gait || [0, 0, 0, 0])) }, tone: { value: new T.Vector4(...(tone || [0, 1, 1, 1])) }, glow: { value: new T.Vector4(...(glow || [0, 0, 0, 9])) } }; if (cut) m.alphaTest = .5; return patch(m, M.skin || !!geo, fx, false, true);
}
export { patch as skinned };
export const bodyOf = (name, hi) => { const M = MODELS[name], g = new T.BufferGeometry(); for (const k in M.at) g.setAttribute(k, M.at[k]); g.setIndex(hi ? M.hi : M.lo); return g; };

/* ---------- sculpting ---------- */
let lod = 1; const sg = (n, m = 5) => Math.max(m, Math.round(n * lod));
export const withDetail = (k, f) => { const o = lod; lod = k; try { return f(); } finally { lod = o; } };
export const CLOTH = [.92, 0, 0], STEEL = [.24, .95, 0], IRON = [.5, .7, 0], LACQ = [.32, .15, 0], SKIN = [.65, 0, 0], GOLDM = [.3, .9, .04], HAIR = [.55, 0, 0], GLOW = [.6, 0, 2.6], BONEM = [.6, 0, 0], WOOD = [.8, 0, 0];
// rings: [centre, radius x, radius z, bone A, bone B, weight of B]. axis is the direction the tube runs
export function loft(rings, { seg = 14, axis = 'y', pleat = 0, n = 12, from = 0, to = 1, cap = true, wob = 0 } = {}) {
  seg = sg(seg, to - from > .999 ? 6 : 3); const P = [], B = [], I = [], R = rings.length, full = to - from > .999;
  rings.forEach(([c, rx, rz, a = 'hips', b = a, w = 0, pl = 1]) => { for (let i = 0; i <= seg; i++) { const t = (from + (to - from) * i / seg) * Math.PI * 2, k = 1 + pleat * pl * Math.abs(Math.sin(t * n / 2)) - pleat * pl * .5 + wob * Math.sin(t * 3 + c[1] * 9), x = Math.sin(t) * rx * k, z = Math.cos(t) * rz * k; P.push(...(axis === 'y' ? [c[0] + x, c[1], c[2] + z] : axis === 'z' ? [c[0] + x, c[1] + z, c[2]] : [c[0], c[1] + x, c[2] + z])); B.push(BONE[a], BONE[b], w); } });
  for (let r = 0; r < R - 1; r++) for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  if (cap && full) for (const r of [0, R - 1]) { const c = P.length / 3, [p, , , a = 'hips', b = a, w = 0] = rings[r]; P.push(...p); B.push(BONE[a], BONE[b], w); for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i; r ? I.push(a, c, a + 1) : I.push(a, a + 1, c); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('bw', new T.Float32BufferAttribute(B, 3)); g.setIndex(I); g.computeVertexNormals();
  if (full) { const n = g.attributes.normal; for (let r = 0; r < R; r++) { const a = r * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } } return g;
}
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _c = new T.Color(), _v = new T.Vector3(), _s = new T.Vector3();
// part: [geometry, colour, surface, bone or null, position, rotation, scale]. A loft carries its own bones.
export function sculpt(parts, shade = .3) {
  const A = { position: [], normal: [], color: [], surf: [], bw: [], limb: [], pivot: [] }, I = [];
  for (const [g0, col, surf, bone, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], limb = 0, pivot = 0, top] of parts) {
    const g = g0.clone(); g.applyMatrix4(_m.compose(_v.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...(typeof s === 'number' ? [s, s, s] : s))));
    const P = g.attributes.position, N = g.attributes.normal, W = g.attributes.bw, o = A.position.length / 3, jit = 1 + (Math.random() - .5) * .08; if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < P.count; i++) I.push(i + o);
    for (let i = 0; i < P.count; i++) { const ny = N.getY(i); _c.set(top && ny > .35 ? top : col); A.position.push(P.getX(i), P.getY(i), P.getZ(i)); A.normal.push(N.getX(i), ny, N.getZ(i)); const ao = (1 - shade + shade * Math.min(1, Math.max(0, .5 + ny * .5)) + (surf[2] ? shade : 0)) * jit; A.color.push(_c.r * ao, _c.g * ao, _c.b * ao); A.surf.push(...surf); A.limb.push(limb); A.pivot.push(pivot); if (bone && !W) A.bw.push(BONE[bone], 0, 0); else if (W) A.bw.push(W.getX(i), W.getY(i), W.getZ(i)); else A.bw.push(0, 0, 0); }
  }
  const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, new T.Float32BufferAttribute(A[k], k === 'limb' || k === 'pivot' ? 1 : 3)); g.setIndex(I); return g;
}
export const G = {
  box: (w, h, d) => new T.BoxGeometry(w, h, d), ball: (r, a = 16, b = 12) => new T.SphereGeometry(r, sg(a), sg(b, 4)), dome: (r, k = .5, a = 18) => new T.SphereGeometry(r, sg(a, 7), sg(9, 4), 0, 6.2832, 0, Math.PI * k),
  tube: (a, b, h, n = 12, open = false, f = 0, t = 6.2832) => new T.CylinderGeometry(a, b, h, sg(n, 5), 1, open, f, t), cone: (r, h, n = 12) => new T.ConeGeometry(r, h, sg(n, 4)), ring: (r, t, arc = 6.2832, n = 20) => new T.TorusGeometry(r, t, lod < .7 ? 3 : 6, sg(n, 6), arc),
  // a horn, fang or strand that bends as it narrows
  horn: (len, r, bend, n = 8, prof = k => 1 - k * .97) => { n = sg(n, 4); const M = lod < .7 ? 4 : 9, S = n + 1, c = new T.CatmullRomCurve3([...Array(7)].map((_, i) => { const k = i / 6; return new T.Vector3(0, Math.sin(k * bend) / bend * len, (1 - Math.cos(k * bend)) / bend * len); })), g = new T.TubeGeometry(c, M, 1, n, false), p = g.attributes.position; for (let i = 0; i <= M; i++) { const k = i / M, q = c.getPointAt(k), f = r * prof(k); for (let j = 0; j < S; j++) { const o = i * S + j; p.setXYZ(o, q.x + (p.getX(o) - q.x) * f, q.y + (p.getY(o) - q.y) * f, q.z + (p.getZ(o) - q.z) * f); } } g.computeVertexNormals(); return g; },
  // a flat outline with some thickness: [[x, y], ...]
  sheet: (pts, d = .012, round = .003) => { const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: round > 0, bevelThickness: round, bevelSize: round * .8, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; },
  plume: (len, r, bend, n = 10) => G.horn(len, r, bend, n, k => .3 + Math.sin(Math.min(1, k * 1.08) * Math.PI * .93) ** .8 * .95 * (k > .97 ? .2 : 1)),
  // a curved single-edged blade along +y, edge towards +z
  blade: (len, w, t = .012, curve = .1) => { const P = [], I = [], N = 14; for (let i = 0; i <= N; i++) { const k = i / N, y = k * len, tip = k > .9 ? 1 - (k - .9) / .1 : 1, z = -curve * len * k * k, e = w * (1 - k * .22); P.push(0, y, z + e * .5 * (tip * 1.9 - .9), -t, y, z - e * .1, 0, y, z - e * .5, t, y, z - e * .1); } for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; },
};
export const mir = f => [f(1, 'L'), f(-1, 'R')].flat();

/* ---------- wardrobe ---------- */
const W = {
  legs: (c, r = 1) => mir((s, k) => [
    [loft([[[.1 * s, .96, 0], .14 * r, .15 * r, 'hips', 'thigh' + k, .4, .3], [[.125 * s, .8, .005], .165 * r, .17 * r, 'thigh' + k], [[.13 * s, .58, .015], .175 * r, .185 * r, 'thigh' + k, 'shin' + k, .35], [[.13 * s, .4, .01], .17 * r, .185 * r, 'shin' + k], [[.125 * s, .23, 0], .13 * r, .15 * r, 'shin' + k]], { seg: 24, pleat: .16, n: 14 }), c, CLOTH],
    [loft([[[.12 * s, .34, 0], .072, .08, 'shin' + k], [[.12 * s, .2, -.01], .06, .068, 'shin' + k], [[.12 * s, .07, -.015], .05, .06, 'foot' + k]], { seg: 12 }), '#2c2a30', CLOTH],
    [G.box(.095, .035, .25), '#5a4326', WOOD, 'foot' + k, [.12 * s, .018, .055]], [G.ball(.055), '#cfc6b4', CLOTH, 'foot' + k, [.12 * s, .06, .07], , [.85, .75, 1.9]]]),
  hakama: (c, r = 1) => mir((s, k) => [
    [loft([[[.09 * s, .99, 0], .13 * r, .145 * r, 'hips', 'thigh' + k, .35, .4], [[.12 * s, .8, .005], .15 * r, .16 * r, 'thigh' + k], [[.13 * s, .55, .012], .165 * r, .185 * r, 'thigh' + k, 'shin' + k, .4], [[.135 * s, .32, 0], .185 * r, .215 * r, 'shin' + k], [[.14 * s, .13, -.02], .205 * r, .245 * r, 'shin' + k]], { seg: 28, pleat: .2, n: 12, cap: false }), c, CLOTH],
    [G.box(.095, .035, .25), '#5a4326', WOOD, 'foot' + k, [.12 * s, .018, .055]], [G.ball(.055), '#cfc6b4', CLOTH, 'foot' + k, [.12 * s, .06, .07], , [.85, .75, 1.9]]]),
  shin: c => mir((s, k) => [[loft([[[.122 * s, .47, .012], .1, .115, 'shin' + k], [[.122 * s, .33, .004], .092, .108, 'shin' + k], [[.12 * s, .13, -.01], .068, .08, 'shin' + k]], { from: -.27, to: .27, seg: 10 }), c, LACQ], [G.ball(.06), c, LACQ, 'shin' + k, [.122 * s, .49, .1], , [1, 1.1, .5]]]),
  torso: (c, r = 1) => [[loft([[[0, .9, 0], .175 * r, .13 * r, 'hips'], [[0, 1.04, 0], .165 * r, .122 * r, 'hips', 'spine', .5], [[0, 1.2, .005], .185 * r, .135 * r, 'spine', 'chest', .4], [[0, 1.38, .005], .205 * r, .145 * r, 'chest'], [[0, 1.5, 0], .175 * r, .11 * r, 'chest'], [[0, 1.57, 0], .075, .075, 'chest', 'head', .3]], { seg: 18 }), c, CLOTH]],
  sleeve: (c, r = 1, under = '#2c2a30') => mir((s, k) => [[loft([[[.13 * s, 1.49, 0], .1 * r, .105 * r, 'chest', 'arm' + k, .5], [[.24 * s, 1.5, 0], .098 * r, .1 * r, 'arm' + k], [[.42 * s, 1.485, 0], .115 * r, .105 * r, 'arm' + k, 'fore' + k, .35], [[.56 * s, 1.465, 0], .14 * r, .11 * r, 'fore' + k]], { axis: 'x', seg: 14, pleat: .05, n: 8 }), c, CLOTH], [loft([[[.5 * s, 1.5, 0], .052, .052, 'fore' + k], [[.7 * s, 1.5, 0], .042, .045, 'fore' + k, 'wrist' + k, .4], [[.76 * s, 1.5, 0], .045, .047, 'wrist' + k]], { axis: 'x', seg: 10 }), under, CLOTH]]),
  hand: (c = '#d9ab82') => mir((s, k) => [[G.ball(.052, 10, 8), c, SKIN, 'hand' + k, [.82 * s, 1.49, .01], , [1.15, .85, 1]]]),
  bracer: c => mir((s, k) => [0, 1, 2].map(i => [G.tube(.062 - i * .003, .06 - i * .003, .055, 10, true, -1.1, 3.6), c, LACQ, 'fore' + k, [(.57 + i * .06) * s, 1.505, 0], [0, 0, 1.571]])),
  sash: c => [[loft([[[0, 1.07, 0], .186, .143, 'hips', 'spine', .5], [[0, 1.0, 0], .192, .15, 'hips'], [[0, .93, 0], .19, .15, 'hips']], { seg: 18, cap: false }), c, CLOTH], [G.ball(.045), c, CLOTH, 'hips', [.05, 1.0, .155], , [1.3, 1, .7]], ...[[.03, -.2], [.085, .18]].map(([x, r]) => [G.box(.05, .34, .012), c, CLOTH, 'hips', [x, .83, .17], [-.1, 0, r]])],
  collar: c => [[G.box(.05, .42, .02), c, CLOTH, 'chest', [.045, 1.38, .135], [-.12, 0, .4]], [G.box(.05, .42, .02), c, CLOTH, 'chest', [-.045, 1.38, .13], [-.12, 0, -.4]]],
  // layered chest armour with laced plates
  cuirass: (c, lace, trim) => [[loft([[[0, 1.06, .005], .19, .152, 'spine'], [[0, 1.16, .01], .208, .168, 'spine', 'chest', .4], [[0, 1.3, .012], .222, .178, 'chest'], [[0, 1.42, .01], .205, .165, 'chest'], [[0, 1.5, 0], .15, .12, 'chest']], { seg: 20, cap: false }), c, LACQ], ...[1.1, 1.17, 1.24, 1.31].map((y, i) => [loft([[[0, y + .017, .01], .203 + i * .007, .164 + i * .006, 'chest', 'spine', .8 - i * .25], [[0, y, .01], .213 + i * .007, .174 + i * .006, 'chest', 'spine', .8 - i * .25]], { seg: 22, cap: false }), i % 2 ? lace : trim, i % 2 ? CLOTH : GOLDM]), [G.ring(.045, .01), trim, GOLDM, 'chest', [0, 1.4, .172]], [G.ball(.03), trim, GOLDM, 'chest', [0, 1.4, .168], , [1, 1, .5]]],
  // hanging skirt plates
  tassets: (c, lace) => [...Array(7)].flatMap((_, i) => { const a = (i - 3) * .88, front = Math.abs(a) < 1.4, k = a > 0 ? 'thighL' : 'thighR'; return [0, 1, 2, 3].map(j => { const R = .19 + j * .02, x = Math.sin(a) * R * 1.12, z = Math.cos(a) * R * .95, g = loft([[[0, .042, 0], .098 + j * .003, .02, 'hips', front ? k : 'hips', front ? .2 + j * .14 : 0], [[0, -.042, 0], .108 + j * .004, .03, 'hips', front ? k : 'hips', front ? .25 + j * .14 : 0]], { seg: 6, from: -.25, to: .25 }); return [g, j % 2 ? lace : c, j % 2 ? CLOTH : LACQ, null, [x, .93 - j * .073, z], [-.1, a, 0]]; }); }),
  // shoulder guards
  sode: (c, lace, trim, n = 5, w = 1) => mir((s, k) => [...Array(n)].map((_, i) => { const g = loft([[[0, .04, 0], .115 * w, .035, 'arm' + k], [[0, -.03, 0], .125 * w, .045, 'arm' + k]], { seg: 8, from: -.25, to: .25 }); return [g, i === 0 ? trim : i % 2 ? lace : c, i === 0 ? GOLDM : i % 2 ? CLOTH : LACQ, null, [(.235 + i * .058) * s, 1.605 - i * .012, 0], [1.35, 0, -1.45 * s]]; })),
  neck: c => [[loft([[[0, 1.6, .01], .13, .12, 'chest', 'head', .4], [[0, 1.54, .015], .175, .15, 'chest'], [[0, 1.49, .02], .15, .13, 'chest']], { seg: 16, cap: false, wob: .06 }), c, CLOTH]],
  head: (skin = '#d9ab82') => [[G.ball(.112), skin, SKIN, 'head', [0, 1.72, .01], , [.92, 1.12, 1]], [G.cone(.022, .05, 6), skin, SKIN, 'head', [0, 1.71, .125], [.5, 0, 0]]],
  hair: (c = '#0e0d12') => [[G.dome(.124, .56), c, HAIR, 'head', [0, 1.735, -.014], [-.42, 0, 0], [.98, 1.08, 1.05]], [G.horn(.3, .035, -1.9), c, HAIR, 'head', [0, 1.84, -.07], [-.5, 0, 0]], ...mir(s => [[G.horn(.17, .02, .5), c, HAIR, 'head', [.09 * s, 1.79, .05], [2.9, 0, .1 * s]]])],
  mask: (c, fang = false) => [[loft([[[0, 1.735, .012], .108, .125, 'head'], [[0, 1.69, .018], .106, .128, 'head'], [[0, 1.63, .018], .08, .105, 'head']], { seg: 12, from: -.28, to: .28 }), c, LACQ], [G.cone(.03, .07, 5), c, LACQ, 'head', [0, 1.715, .142], [.45, 0, 0]], [G.box(.085, .014, .02), '#080507', CLOTH, 'head', [0, 1.665, .143]], ...(fang ? mir(s => [[G.cone(.008, .035, 5), '#f2e6cc', BONEM, 'head', [.03 * s, 1.672, .15]]]) : [])],
  brow: (glow, c = '#0b090c') => [[G.box(.18, .034, .03), c, CLOTH, 'head', [0, 1.757, .105]], ...mir(s => [[G.ball(.013, 8, 6), glow, GLOW, 'head', [.042 * s, 1.755, .121], [0, 0, .25 * s], [1.7, .62, .7]]])],
  // wide straw hat, woven in bands
  kasa: (c, c2, r = .43) => { const Y = 1.79, prof = [[0, .2], [.07, .185], [.18, .125], [.31, .052], [r, -.02]], o = []; for (let i = 0; i < 4; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; for (let j = 0; j < 3; j++) { const a = j / 3, b = (j + 1) / 3; o.push([loft([[[0, Y + y0 + (y1 - y0) * a, 0], Math.max(.002, r0 + (r1 - r0) * a), Math.max(.002, r0 + (r1 - r0) * a), 'head'], [[0, Y + y0 + (y1 - y0) * b - .004, 0], r0 + (r1 - r0) * b + .004, r0 + (r1 - r0) * b + .004, 'head']], { seg: 30, cap: false, pleat: .012, n: 40 }), (i * 3 + j) % 2 ? c2 : c, WOOD]); } } o.push([G.ring(r, .009, 6.2832, 32), c2, WOOD, 'head', [0, Y - .022, 0], [1.571, 0, 0]], [G.ball(.022), '#7d1420', CLOTH, 'head', [0, Y + .2, 0]]); return o; },
  // lord's helmet
  kabuto: (c, lace, trim, crest = 'moon') => [[G.dome(.142, .5, 24), c, LACQ, 'head', [0, 1.755, 0], , [1, 1.02, 1.08]], ...[...Array(9)].map((_, i) => [G.ring(.144, .005, Math.PI, 14), trim, GOLDM, 'head', [0, 1.757, 0], [0, i / 9 * Math.PI, 0], [1, 1.02, 1.03]]), [G.tube(.02, .034, .03, 10), trim, GOLDM, 'head', [0, 1.905, 0]], [loft([[[0, 1.775, .02], .142, .17, 'head'], [[0, 1.76, .05], .15, .19, 'head']], { from: -.23, to: .23, seg: 12 }), trim, GOLDM],
    ...[0, 1, 2, 3].map(i => [loft([[[0, 1.765 - i * .042, -.012], .15 + i * .024, .158 + i * .026, 'head'], [[0, 1.72 - i * .042, -.018], .172 + i * .026, .18 + i * .028, 'head']], { from: .27, to: .73, seg: 16 }), i % 2 ? lace : c, i % 2 ? CLOTH : LACQ]), ...mir(s => [[G.box(.05, .075, .012), trim, GOLDM, 'head', [.165 * s, 1.79, .06], [0, .6 * s, -.35 * s]]]),
    ...(crest === 'moon' ? mir(s => [[G.horn(.34, .02, 1.5), trim, GOLDM, 'head', [.01 * s, 1.8, .15], [0, 1.571 * -s, -.95 * s], [1, 1, 1]]]) : mir(s => [[G.horn(.5, .032, .9), crest === 'fire' ? '#ff6a1f' : trim, crest === 'fire' ? [.4, 0, 1.6] : GOLDM, 'head', [.07 * s, 1.83, .1], [0, 1.571 * -s, -.42 * s]]])), [G.ball(.026), trim, GOLDM, 'head', [0, 1.81, .165]]],
  coat: (c, trim, len = .5) => { const k = [[.98, .19, .155], [.8, .235, .2], [.62, .275, .245], [.98 - len, .3, .275]]; const f = (a, b, bone) => [loft(k.map(([y, x, z], i) => [[0, y, -.005], x, z, 'hips', bone, i * .16]), { seg: 12, from: a, to: b, pleat: .05, n: 16, cap: false }), c, CLOTH]; return [f(.1, .5, 'thighL'), f(.5, .9, 'thighR'), [loft([[[0, 1.0 - len, -.005], .302, .277, 'hips', 'thighL', .48], [[0, .965 - len, -.005], .306, .281, 'hips', 'thighL', .5]], { seg: 12, from: .1, to: .5, cap: false }), trim, CLOTH], [loft([[[0, 1.0 - len, -.005], .302, .277, 'hips', 'thighR', .48], [[0, .965 - len, -.005], .306, .281, 'hips', 'thighR', .5]], { seg: 12, from: .5, to: .9, cap: false }), trim, CLOTH]]; },
  sheath: (c, trim) => [[G.blade(.78, .05, .022, .1), c, LACQ, 'hips', [.19, 1.03, .1], [-2.05, .1, 0]], [G.tube(.028, .028, .03, 10), trim, GOLDM, 'hips', [.19, 1.02, .09], [-2.05, 0, 0]], [G.blade(.45, .042, .018, .08), c, LACQ, 'hips', [.165, 1.0, .13], [-1.9, .25, 0]], [G.tube(.017, .017, .16, 8), '#e9dfc8', CLOTH, 'hips', [.15, 1.06, .2], [1.2, .2, 0]]],
};
// weapons sit in the T pose hand, pointing forwards (+z)
// rank 1 adds a tassel, 2 a horned guard, 3 a burning core, 4 a crown of spikes and a stone
export function weapon(style, col, { rank = 0, ...o } = {}) {
  const parts = forged(style, col, o); if (!rank) return parts; const { k = 'R', trim = '#d8a441' } = o, s = k === 'L' ? 1 : -1, b = 'grip' + k, p = (z, y = 0) => [.83 * s, 1.47 + y, .02 + z], F = [1.571, 0, 0], HOT = [.3, 0, 2.6];
  const L = { twin: [.66, .055, .1, .13], nodachi: [1.45, .085, .09, .13], spear: [.55, .09, .12, 1.05], katana: [1.02, .062, .09, .13] }[style], back = q => L[2] * L[0] * q * q + L[1] * .4;
  parts.push([G.horn(.3, .02, .6, 6), col, CLOTH, b, p(style === 'spear' ? -.84 : style === 'chain' ? -.2 : -.17), [2.7, 0, 0]]);
  if (rank > 1) parts.push(...(style === 'chain' ? [[G.horn(.2, .024, .8), trim, GOLDM, b, p(.24, .03), [.5, 0, 0]], [G.horn(.2, .024, .8), trim, GOLDM, b, p(.24, -.03), [2.6, 0, 0]]] : [1, -1].flatMap(q => [[G.horn(style === 'nodachi' ? .24 : .17, .022, .9), trim, GOLDM, b, p(L[3] - .015, .045 * q), q > 0 ? [.45, 0, 0] : [.45, 0, 3.1416]]])));
  if (rank > 2) parts.push(style === 'chain' ? [G.horn(.5, .02, 2), col, HOT, b, p(.27, .012), [0, 0, 0], [.9, 1, 1]] : [G.blade(L[0] * .86, L[1] * .24, L[1] * .24, L[2]), col, HOT, b, p(L[3] + .04), F]);
  if (rank > 3) parts.push([G.ball(.034, 10, 8), col, [.3, 0, 4], b, p(style === 'chain' ? .24 : L[3] - .02), , [1.25, 1, 1]], ...(style === 'chain' ? [0, 1, 2].map(i => [G.horn(.15, .02, .5), col, HOT, b, p(.26 - i * .09, .02), [-.3 - i * .2, 0, 0]]) : [.14, .3, .46, .62, .78].map((q, i) => [G.horn((.13 - i * .014) * (style === 'nodachi' ? 1.5 : 1), .016, .5), i % 2 ? trim : col, i % 2 ? GOLDM : HOT, b, p(L[3] + L[0] * q, back(q)), [-.55, 0, 0]])));
  return parts;
}
function forged(style, col, { k = 'R', hilt = '#1c1a22', trim = '#d8a441', glow = 0 } = {}) {
  const s = k === 'L' ? 1 : -1, b = 'grip' + k, p = (z, y = 0) => [.83 * s, 1.47 + y, .02 + z], F = [1.571, 0, 0], S = glow ? [.25, .7, glow] : STEEL;
  const sword = (len, w, c = .09) => [[G.blade(len, w, w * .16, c), col, S, b, p(.13), F], [G.blade(len * .97, w * .34, w * .2, c), '#59606c', IRON, b, p(.13, .014), F], [G.tube(.017, .019, .27, 8), hilt, CLOTH, b, p(-.03), F], ...[0, 1, 2, 3].map(i => [G.ring(.019, .005, 6.2832, 8), trim, CLOTH, b, p(-.12 + i * .055), [.4, 0, 0]]), [G.tube(.052, .052, .012, 16), trim, GOLDM, b, p(.115), F], [G.tube(.021, .021, .02, 8), trim, GOLDM, b, p(-.17), F]];
  if (style === 'twin') return sword(.66, .055, .1);
  if (style === 'nodachi') return sword(1.45, .085, .09);
  if (style === 'spear') return [[G.tube(.018, .018, 1.9, 8), '#4a1118', LACQ, b, p(.1), F], [G.blade(.55, .09, .016, .12), col, S, b, p(1.05), F], [G.tube(.03, .022, .1, 8), trim, GOLDM, b, p(1.03), F], [G.cone(.055, .22, 8), '#a3202c', CLOTH, b, p(.94), F]];
  if (style === 'chain') return [[G.tube(.02, .022, .5, 8), hilt, WOOD, b, p(.02), F], [G.horn(.62, .05, 2), col, S, b, p(.25), [0, 0, 0], [.3, 1, 1]], [G.horn(.3, .03, -1.4), col, S, b, p(.25), [2.8, 0, 0], [.3, 1, 1]], ...[...Array(7)].map((_, i) => [G.ring(.022, .006, 6.2832, 8), '#8b8f99', IRON, b, p(-.25 - i * .035, -i * i * .009), [0, i % 2 * 1.57, 0]])];
  return sword(1.02, .062);
}
export const LOOK = {
  hero: ({ tier = 1, style = 'katana', col = '#e8edf4', glow = 0, cloth = '#2c3654', red = '#a3172a', hat = true } = {}) => [...W.hakama('#262d45', 1.02), ...W.torso(cloth), ...W.sleeve(cloth, 1.05), ...W.hand(), ...W.collar('#d8cdb8'), ...W.sash(red), ...W.neck(red), ...W.head(), ...W.hair(), ...W.mask('#14131a'), ...W.brow('#ffd9a0'), ...W.coat(cloth, red, .52), ...W.sheath('#3a0d14', '#d8a441'), ...W.bracer(tier > 1 ? red : '#2b2430'), ...W.shin(tier > 1 ? red : '#2b2430'),
    ...(tier >= 1 ? W.sode('#39415f', red, '#d8a441', tier > 1 ? 5 : 4) : []), ...(tier >= 2 ? [...W.cuirass('#333b58', red, '#d8a441'), ...W.tassets('#333b58', red)] : []), ...(tier >= 3 || !hat ? W.kabuto('#2a3048', red, '#e6b24a') : W.kasa('#8a6a3c', '#6d5230')), ...weapon(style, col, { glow }), ...(style === 'twin' ? weapon(style, col, { k: 'L', glow }) : [])],
  bandit: () => [...W.legs('#4a4438', .98), ...W.torso('#5d5545'), ...W.sleeve('#5d5545', .95, '#a08a66'), ...W.hand('#b98d68'), ...W.sash('#7a2a20'), ...W.head('#b98d68'), ...W.mask('#c9bda2', true), ...W.brow('#ff5a30'), ...W.cuirass('#3a3a40', '#5a3a28', '#7a7468').slice(0, 5), ...W.sode('#3a3a40', '#5a3a28', '#7a7468', 3, .85), ...W.shin('#3a3a40'), [G.cone(.3, .17, 18), '#33343c', IRON, 'head', [0, 1.86, 0]], [G.ring(.3, .008, 6.2832, 22), '#6c675c', IRON, 'head', [0, 1.776, 0], [1.571, 0, 0]], ...weapon('katana', '#c4ccd6', { trim: '#6c675c' })],
  archer: () => [...W.legs('#1c2a3c', .9), ...W.torso('#22354c', .95), ...W.sleeve('#22354c', .85), ...W.hand('#22354c'), ...W.sash('#c8963c'), ...W.head('#c59a72'), ...W.mask('#16222f'), ...W.brow('#7fe3ff', '#16222f'), [G.dome(.142, .62, 18), '#1a2a3d', CLOTH, 'head', [0, 1.725, -.015], [-.35, 0, 0], [1, 1.1, 1.1]], [G.horn(.4, .05, 1.2), '#1a2a3d', CLOTH, 'head', [0, 1.7, -.12], [2.6, 0, 0]], ...W.neck('#1a2a3d'), ...W.bracer('#c8963c'), ...W.shin('#101a26'), [G.tube(.06, .05, .42, 10), '#4c3322', WOOD, 'chest', [.06, 1.34, -.2], [0, 0, .45]], ...[0, 1, 2].map(i => [G.cone(.02, .12, 5), '#d9d2c0', CLOTH, 'chest', [-.07 + i * .035, 1.58, -.2 - i * .01], [Math.PI, 0, .45]]), [G.ring(.62, .014, 2.6, 22), '#5c2e1c', LACQ, 'gripL', [.83, 1.47, -.4], [0, -1.571, -1.3]], [G.tube(.004, .004, 1.18, 4), '#e8dfc9', CLOTH, 'gripL', [.83, 1.47, -.24]]],
  ghost: () => [[loft([[[0, 1.55, 0], .1, .085, 'chest'], [[0, 1.42, 0], .19, .13, 'chest'], [[0, 1.12, 0], .16, .125, 'spine'], [[0, .85, 0], .24, .21, 'hips'], [[0, .5, -.03], .3, .27, 'hips'], [[0, .12, -.1], .2, .2, 'hips'], [[0, -.08, -.18], .03, .03, 'hips']], { seg: 22, pleat: .16, n: 13 }), '#c7dbe8', [.8, 0, .28]], ...mir((s, k) => [[loft([[[.13 * s, 1.48, 0], .09, .09, 'chest', 'arm' + k, .5], [[.4 * s, 1.46, 0], .14, .09, 'arm' + k, 'fore' + k, .4], [[.7 * s, 1.36, 0], .27, .07, 'fore' + k]], { axis: 'x', seg: 14 }), '#c7dbe8', [.8, 0, .28]], ...[-.02, .01, .04].map(z => [G.horn(.17, .012, .9), '#9fb6c6', SKIN, 'hand' + k, [.78 * s, 1.5, z], [0, 0, -1.4 * s]])]), ...W.sash('#5c7f9c'), ...W.head('#dfeaf0'), ...W.brow('#8ff0ff', '#141420'), [G.dome(.15, .62, 18), '#0c0c14', HAIR, 'head', [0, 1.73, -.01], [-.25, 0, 0], [1, 1.12, 1.05]], ...[...Array(11)].map((_, i) => { const a = (i - 5) * .42 + Math.PI; return [G.horn(.85, .05, .25), '#0c0c14', HAIR, 'head', [Math.sin(a) * .115, 1.79, Math.cos(a) * .115], [2.95, a, 0]]; }), ...mir(s => [[G.horn(.62, .042, .2), '#0c0c14', HAIR, 'head', [.08 * s, 1.82, .09], [3.05, 0, .12 * s]]])],
  oni: () => { const R = '#a02320', D = '#6d1417'; return [...mir((s, k) => [[loft([[[.12 * s, .96, 0], .15, .15, 'hips', 'thigh' + k, .4], [[.14 * s, .72, 0], .15, .16, 'thigh' + k], [[.13 * s, .5, .01], .105, .115, 'thigh' + k, 'shin' + k, .5], [[.13 * s, .34, -.015], .115, .13, 'shin' + k], [[.125 * s, .1, -.01], .07, .08, 'foot' + k]], { seg: 14 }), R, SKIN], [G.ball(.1), D, SKIN, 'foot' + k, [.13 * s, .06, .06], , [1, .6, 1.5]]]),
    [loft([[[0, .92, 0], .21, .17, 'hips'], [[0, 1.08, .02], .22, .19, 'hips', 'spine', .5], [[0, 1.25, .02], .27, .2, 'spine', 'chest', .5], [[0, 1.42, .02], .33, .21, 'chest'], [[0, 1.55, 0], .24, .15, 'chest'], [[0, 1.62, .02], .11, .11, 'chest']], { seg: 20 }), R, SKIN], ...mir(s => [[G.ball(.13), '#b32c26', SKIN, 'chest', [.12 * s, 1.41, .15], , [1.1, .75, .55]], [G.ball(.15), R, SKIN, 'chest', [.27 * s, 1.52, 0], , [1, .85, 1]]]), ...[1.08, 1.17, 1.26].flatMap(y => mir(s => [[G.ball(.055), '#b32c26', SKIN, 'spine', [.055 * s, y, .19], , [1, .75, .5]]])),
    ...mir((s, k) => [[loft([[[.2 * s, 1.5, 0], .12, .12, 'arm' + k], [[.33 * s, 1.5, 0], .115, .12, 'arm' + k], [[.47 * s, 1.5, 0], .08, .085, 'arm' + k, 'fore' + k, .5], [[.58 * s, 1.5, 0], .1, .1, 'fore' + k], [[.74 * s, 1.5, 0], .06, .065, 'fore' + k]], { axis: 'x', seg: 14 }), R, SKIN], [G.ball(.085, 12, 9), D, SKIN, 'hand' + k, [.83 * s, 1.48, .02]], ...[.62, .7].map(x => [G.ring(.082, .02, 6.2832, 14), '#d8a441', GOLDM, 'fore' + k, [x * s, 1.5, 0], [0, 1.571, 0]])]),
    [loft([[[0, 1.06, .01], .235, .2, 'hips'], [[0, .96, .01], .245, .21, 'hips'], [[0, .72, .02], .29, .26, 'hips']], { seg: 26, pleat: .13, n: 11, cap: false }), '#c98a2e', CLOTH], ...[...Array(9)].map((_, i) => { const a = i * .7; return [G.box(.045, .2, .01), '#1a1210', CLOTH, 'hips', [Math.sin(a) * .29, .84, Math.cos(a) * .265], [0, a, .35 * (i % 2 ? 1 : -1)]]; }), [G.ring(.225, .035, 6.2832, 24), '#e6dcc2', CLOTH, 'hips', [0, 1.06, .01], [1.571, 0, 0], [1.05, .93, 1]],
    [G.ball(.14), R, SKIN, 'head', [0, 1.75, .04], , [1, 1.1, 1]], [G.box(.22, .035, .06), D, SKIN, 'head', [0, 1.79, .15]], ...mir(s => [[G.ball(.02), '#ffd23a', GLOW, 'head', [.055 * s, 1.765, .162], , [1.4, .8, .7]], [G.horn(.34, .045, .9), '#efe3c8', BONEM, 'head', [.075 * s, 1.86, .06], [-.2, .5 * s, -.35 * s]], [G.cone(.017, .09, 6), '#efe3c8', BONEM, 'head', [.05 * s, 1.69, .165], [.1, 0, 0]]]), [G.box(.14, .05, .05), '#1c0506', CLOTH, 'head', [0, 1.675, .135]], [G.ball(.045), D, SKIN, 'head', [0, 1.725, .175]],
    ...[...Array(22)].map((_, i) => { const a = i * 2.4, r = Math.sqrt(i / 22); return [G.horn(.3 + r * .16, .05, 1.1), i % 3 ? '#1a1216' : '#2c1c20', HAIR, 'head', [Math.sin(a) * r * .13, 1.86 - r * .1, -.05 + Math.cos(a) * r * .1], [-.9 - r * .6, a, 0]]; }),
    [G.tube(.085, .035, 1.05, 10), '#33343c', IRON, 'gripR', [-.83, 1.47, .5], [1.571, 0, 0]], ...[...Array(20)].map((_, i) => { const a = i * 1.257, z = .45 + (i / 5 | 0) * .16, r = .055 + (z - .02) * .035; return [G.cone(.022, .06, 5), '#8f9098', STEEL, 'gripR', [-.83 + Math.sin(a) * r, 1.47 + Math.cos(a) * r, z], [0, 0, -a]]; }), [G.ring(.05, .014, 6.2832, 12), '#d8a441', GOLDM, 'gripR', [-.83, 1.47, -.08], [0, 0, 0]]]; },
  // the clan of bones: a giant put together from fallen samurai
  bones: ({ broke = 0 } = {}) => { const B = '#d9cfb4', D = '#8d8266', C = '#57e6ff'; return [
    ...[...Array(9)].map((_, i) => [G.tube(.045, .052, .055, 8), i % 2 ? B : D, BONEM, i < 3 ? 'hips' : i < 5 ? 'spine' : 'chest', [0, 1 + i * .068, -.035]]), [loft([[[0, .86, 0], .06, .05, 'hips'], [[0, .95, 0], .2, .11, 'hips'], [[0, 1.02, -.01], .23, .13, 'hips'], [[0, 1.05, -.02], .12, .09, 'hips']], { seg: 12, wob: .12 }), B, BONEM],
    ...(broke > 0 ? [0, 2, 4] : [0, 1, 2, 3, 4]).map(i => [G.ring(.21 - Math.abs(i - 2) * .018, .02, 5.3, 22), i % 2 ? D : B, BONEM, 'chest', [0, 1.2 + i * .068, .03], [1.45, 0, 2.06], [1.12, .82, 1]]), [G.box(.05, .3, .03), D, BONEM, 'chest', [0, 1.35, .19], [-.1, 0, 0]], [G.ball(.075), C, [.5, 0, 3.4], 'chest', [0, 1.34, .04]],
    ...mir((s, k) => [[G.tube(.018, .024, .28, 7), B, BONEM, 'chest', [.12 * s, 1.52, .03], [0, 0, 1.45]], [G.ball(.065), B, BONEM, 'arm' + k, [.21 * s, 1.5, 0]], [G.tube(.03, .026, .24, 7), B, BONEM, 'arm' + k, [.34 * s, 1.5, 0], [0, 0, 1.571]], [G.ball(.05), D, BONEM, 'fore' + k, [.47 * s, 1.5, -.01]], ...[-.018, .02].map(z => [G.tube(.016, .02, .24, 6), B, BONEM, 'fore' + k, [.6 * s, 1.5, z], [0, 0, 1.571]]), [G.ball(.045), D, BONEM, 'hand' + k, [.75 * s, 1.5, 0]], ...[-.05, -.017, .017, .05].map(z => [G.horn(.17, .016, 1.7), B, BONEM, 'hand' + k, [.78 * s, 1.5, z], [0, 1.571 * s, -1.4 * s]]),
      [G.ball(.06), D, BONEM, 'thigh' + k, [.12 * s, .92, 0]], [G.tube(.036, .032, .4, 7), B, BONEM, 'thigh' + k, [.12 * s, .72, .005]], [G.ball(.06), B, BONEM, 'shin' + k, [.12 * s, .5, .02], , [1, .8, 1.1]], [G.tube(.032, .024, .38, 7), B, BONEM, 'shin' + k, [.115 * s, .3, 0]], [G.box(.09, .05, .24), D, BONEM, 'foot' + k, [.12 * s, .04, .05]], ...[-.03, 0, .03].map(x => [G.horn(.1, .015, .7), B, BONEM, 'toe' + k, [.12 * s + x, .04, .14], [1.3, 0, 0]])]),
    [G.ball(.135), B, BONEM, 'head', [0, 1.76, 0], , [.95, 1, 1.08]], [G.box(.17, .07, .1), B, BONEM, 'head', [0, 1.67, .1]], [loft([[[0, 1.635, .02], .085, .11, 'head'], [[0, 1.585, .03], .07, .1, 'head']], { from: -.3, to: .3, seg: 10 }), D, BONEM], ...[...Array(7)].map((_, i) => [G.box(.017, .035, .014), '#f4ecd6', BONEM, 'head', [(i - 3) * .021, 1.627, .143 - Math.abs(i - 3) * .006]]), ...mir(s => [[G.ball(.042, 10, 8), '#050608', CLOTH, 'head', [.052 * s, 1.75, .113], , [1, 1, .55]], [G.ball(.02, 8, 6), C, [.5, 0, 5], 'head', [.052 * s, 1.75, .14]], [G.box(.075, .022, .03), B, BONEM, 'head', [.055 * s, 1.797, .125], [0, 0, .28 * s]]]), [G.cone(.018, .04, 4), '#050608', CLOTH, 'head', [0, 1.705, .15]],
    ...W.kabuto('#3b1d22', '#6b2a30', '#a8863f', 'horns').slice(0, broke > 1 ? 3 : 99), ...(broke > 2 ? [] : W.sode('#3b1d22', '#6b2a30', '#a8863f', 5, 1.15)), ...W.tassets('#3b1d22', '#6b2a30'),
    ...mir(s => [[G.tube(.012, .012, 1.1, 5), '#2a1d18', WOOD, 'chest', [.15 * s, 1.95, -.2], [-.12, 0, -.16 * s]], [G.box(.24, .55, .008), '#7d1a22', CLOTH, 'chest', [.32 * s, 2.15, -.25], [-.12, 0, -.16 * s]], [G.ring(.06, .013, 6.2832, 14), '#d9cfb4', CLOTH, 'chest', [.32 * s, 2.2, -.25], [-.12, 0, 0]]]), ...weapon('nodachi', '#9fb6c0', { trim: '#7a6a40', glow: .12 })]; },
  // the woman above the spider
  queen: () => [...W.torso('#5b1230', .92), ...W.sleeve('#5b1230', 1.35, '#e6d6d0'), ...W.hand('#efe2dc'), ...W.collar('#e8d8c0'), ...W.sash('#d8a441').slice(0, 1), ...W.head('#efe2dc'), ...W.brow('#ff2a5a', '#120a14').slice(1), ...mir(s => [[G.ball(.009, 6, 5), '#ff2a5a', GLOW, 'head', [.03 * s, 1.8, .118]], [G.ball(.007, 6, 5), '#ff2a5a', GLOW, 'head', [.055 * s, 1.815, .108]], ...[0, 1, 2].map(i => [G.horn(.34 - i * .06, .009, .4), '#f0b850', GOLDM, 'head', [.08 * s, 1.86, -.03], [-.1, 0, (-.6 - i * .4) * s]]), [G.horn(.75, .06, .25), '#0c0810', HAIR, 'head', [.1 * s, 1.8, -.03], [3.05, 0, .06 * s]]]), [G.box(.03, .012, .01), '#b3122c', SKIN, 'head', [0, 1.66, .122]], [G.dome(.135, .6, 18), '#0c0810', HAIR, 'head', [0, 1.735, -.012], [-.42, 0, 0], [1, 1.1, 1.08]], [G.ball(.085), '#0c0810', HAIR, 'head', [0, 1.89, -.06]], ...[...Array(7)].map((_, i) => { const a = (i - 3) * .4 + Math.PI; return [G.horn(1.05, .07, .25), '#0c0810', HAIR, 'head', [Math.sin(a) * .1, 1.78, Math.cos(a) * .1], [2.95, a, 0]]; })],
  shogun: ({ broke = 0 } = {}) => [...W.hakama('#2a1216', 1.1), ...W.torso('#2a0d12'), ...W.sleeve('#2a0d12', 1.08), ...W.hand('#1a0d10'), ...W.sash('#d8a441'), ...W.neck('#15080a'), ...W.head('#2a1014'), ...W.mask('#a01418', true), ...W.brow('#ff7a1f'), ...W.coat('#3a0c12', '#d8a441', .62), ...W.sheath('#1a0d10', '#d8a441'), ...W.bracer('#6f1018'), ...W.shin('#6f1018'), ...(broke > 1 ? [] : W.sode('#6f1018', '#d8a441', '#ffb54a', 6, 1.3)), ...(broke > 2 ? [] : W.cuirass('#561019', '#d8a441', '#ffb54a')), ...W.tassets('#561019', '#c8862e'), ...(broke > 0 ? [] : W.kabuto('#3a0a10', '#7d1420', '#ffb54a', 'fire')), ...(broke > 0 ? W.hair('#d9d2cc') : []), ...weapon('nodachi', '#ff5a2a', { glow: 1.6 })],
};

/* ---------- any number of one character in a single draw ---------- */
/* what a sculpted fighter holds, for a textured one to carry */
export const held = (k, o) => LOOK[k](o || {}).filter(p => /^grip/.test(p[3]));
export class Cast {
  // parts: sculpted pieces. body: a textured model from MODELS, with sculpted pieces such as a sword on top. shape: one of SHAPES, or nothing for a grown man
  constructor(scene, parts, max, body, shape) {
    motion(shape); this.shape = shape; this.max = max; this.n = 0; this.scene = scene; this.all = [];
    for (const k of ['anim', 'fx']) { this[k] = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this[k].setUsage(T.DynamicDrawUsage); } this.at = new T.InstancedBufferAttribute(new Float32Array(max * 16), 16); this.at.setUsage(T.DynamicDrawUsage);
    for (const b of [body || []].flat()) { const mat = b.mat || skinOf(b.name, b), m = this.put(b.geo || bodyOf(b.name, b.hi), mat, true, b.cut && mat.map); m.name = b.name || ''; if (b.mat) { m.castShadow = false; m.renderOrder = 5; } this.mesh ||= m; } if (parts?.length) { const m = this.put(sculpt(parts), solid(true), false); this.mesh ||= m; }
    this.geo = this.mesh.geometry; this.tris = this.all.reduce((a, m) => a + m.geometry.index.count / 3, 0);
  }
  put(g, mat, tex, holes) { g = shaped(g, SHAPES[this.shape]); mat.userData.shape = this.shape; g.setAttribute('aAnim', this.anim); g.setAttribute('aFx', this.fx); const m = new T.InstancedMesh(g, mat, this.max); m.customDepthMaterial = shadowMat(true, tex, holes && { leafy: holes, limb: { value: 0 }, gait: { value: new T.Vector4() } }); m.customDepthMaterial.userData.shape = this.shape; m.instanceMatrix = this.at; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; this.scene.add(m); this.all.push(m); return m; }
  begin() { this.n = 0; }
  // a and b are rows from at(); up and low say how far the upper and lower body follow b
  add(x, y, z, ry, s, a, b = a, up = 0, low = up, flash = 0, cut = 0, gone = 0, rx = 0, rz = 0) {
    if (this.n >= this.max) return; const i = this.n++; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.setScalar(s)); _m.toArray(this.at.array, i * 16);
    const A = this.anim.array, F = this.fx.array, k = i * 4; A[k] = a; A[k + 1] = b; A[k + 2] = up; A[k + 3] = low; F[k] = 0; F[k + 1] = flash; F[k + 2] = cut; F[k + 3] = gone;
  }
  end() { for (const m of this.all) { m.count = this.n; m.visible = this.n > 0; } this.at.needsUpdate = this.anim.needsUpdate = this.fx.needsUpdate = true; }
  dispose() { for (const m of this.all) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial.dispose(); m.dispose(); } }
}

/* the same for things without bones: legs and tails swing in the shader */
export class Crowd {
  constructor(scene, parts, max, { shadow = true, receive = true, body, act } = {}) {
    const g = this.geo = body ? bodyOf(body.name, body.hi) : sculpt(parts), mat = body ? skinOf(body.name, body) : solid(false); this.max = max; this.n = 0; this.scene = scene; this.fx = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.fx.setUsage(T.DynamicDrawUsage); g.setAttribute('aFx', this.fx);
    // act: it can bend its back. The first layer of a body says how tall and long it is, the others follow
    if (act) { this.act = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.act.setUsage(T.DynamicDrawUsage); g.setAttribute('aAct', this.act); if (!act.value) { g.computeBoundingBox(); const b = g.boundingBox, w = body?.gait?.[3] || 0; act.value = new T.Vector3(b.max.y, Math.max(b.max.z, -b.min.z), w > .5 && w < 2.5 || w > 9.5 ? 1 : 0); } mat.userData.body = act; }
    const m = this.mesh = new T.InstancedMesh(g, mat, max); m.customDepthMaterial = shadowMat(false, !!body, (body || act) && mat.userData); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = receive; m.count = 0; scene.add(m);
  }
  begin() { this.n = 0; }
  add(x, y, z, ry, s, phase = 0, flash = 0, cut = 0, gone = 0, rx = 0, rz = 0, sy = 1, bend) {
    if (this.n >= this.max) return; const i = this.n++, F = this.fx.array, k = i * 4; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s * sy, s)); _e.order = 'XYZ'; _m.toArray(this.mesh.instanceMatrix.array, i * 16); F[k] = phase; F[k + 1] = flash; F[k + 2] = cut; F[k + 3] = gone; if (this.act) { const A = this.act.array, j = i * 3; A[j] = bend ? bend.x : 0; A[j + 1] = bend ? bend.y : 0; A[j + 2] = bend ? bend.z : 0; }
  }
  end() { if (this.act) this.act.needsUpdate = true; this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = this.fx.needsUpdate = true; }
  dispose() { this.scene.remove(this.mesh); this.geo.dispose(); this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose(); this.mesh.dispose(); }
}
/* jointed things made of rigid parts */
export class Rig {
  constructor(scale = 1) { this.root = new T.Group(); this.root.scale.setScalar(scale); this.fx = new T.Vector4(0, 0, 0, 0); this.m = solid(false, this.fx); this.j = {}; }
  part(name, parent, pos, list) { const g = new T.Group(); g.position.set(...pos); if (list) { const x = new T.Mesh(sculpt(list), this.m); x.frustumCulled = false; x.castShadow = x.receiveShadow = true; g.add(x); } (parent ? this.j[parent] : this.root).add(g); this.j[name] = g; return g; }
  dispose() { this.root.traverse(o => o.geometry?.dispose()); this.m.dispose(); }
}
