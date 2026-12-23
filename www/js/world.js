// Builds a map from its plan: ground, plants, scenery, flames, sky and weather. Only what the camera can reach is drawn.
import * as T from 'three';
import { Crowd, uRim, withDetail, PAINT } from './actors.js';
import { EXTRA } from './creatures.js';
import { YARD, CAMP } from './yard.js';
import { ARENA } from './data.js';
import { groundMat, bakeMap, bakeGround, WHERE } from './ground.js';
import { masonry, Flames, lotus, web } from './kit.js';
import { plan } from './maps.js';
import { SPIKE } from './spells.js';

const rnd = (a, b) => a + Math.random() * (b - a), col = c => ({ value: new T.Color(c) }), _c = new T.Color(), _o = new T.Object3D();
export const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const premul = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

/* what a thing is made of. m: [model, options] layers. cut: a piece of cut stone. more: sculpted parts in the same place. fire: [height, size]. glow: [colour, height, reach]. solid: how wide it is for feet. shade: the dark under it */
const both = x => [[x, 0], [-x, 0]];
const WEB = ['#d9ceff', [.8, 0, .55]], net = (o, sd, p, r, s) => [web(o, sd), ...WEB, null, p, r, s];
export const KIND = {
  // the spider's cave
  hex: { cut: 'hex', solid: 1.05, shade: 2, tall: 1 }, hexfire: { cut: 'hex', fire: [2.5, 1.7], solid: 1.05, shade: 2, tall: 1 }, door: { cut: 'door', glow: ['#a03cff', 1.4, 4.4], tall: 1, solids: [[1.75, .1, .85], [-1.75, .1, .85], [2.75, -.2, .8], [-2.75, -.2, .8], [0, -.4, 1.2]], shades: [[1.9, 0, 1.6], [-1.9, 0, 1.6]] },
  gems: { m: [['gemrock', { tone: [.45, 1.35, 1.3, 0], glow: [1.5, .16, 1.55, .13], size: 1.25 }]], glow: ['#c83cff', .7, 4], solid: .7, shade: 1.4 }, idol: { cut: 'plinth', m: [['brood', { tone: [0, .35, 1.3, 1], tint: '#a596d8', rough: 1.6, lit: 1.3, up: .8, size: 1.5 }]], glow: ['#ff2a3c', 1.4, 2.6], solid: 1.35, shade: 2.4 },
  eggs: { m: [['sac', { lit: .5 }]], solid: .55, shade: 1.1 }, deadwood: { m: [['dead', { tone: [0, .2, .62, 1], tint: '#a99be0' }]], tall: 1, solid: .5, shade: 1.4 },
  web1: { more: () => [net({ n: 9, rings: 5, r: 1.35 }, 5, [0, 1.15, 0], [-.42, 0, 0])] }, web2: { more: () => [net({ n: 7, rings: 4, r: 1.7, half: 1 }, 8, [0, .06, 0], [-.55, 0, 0])] }, webfloor: { more: () => [net({ n: 10, rings: 6, r: 1.6, flat: true }, 11)], flat: 1 },
  // the ice pass
  pillar: { cut: 'pillar', fire: [1.62, 1.35], solid: .82, shade: 1.8 }, gate: { cut: 'gate', tall: 1, solids: [[1.95, 0, .85], [-1.95, 0, .85], [3, 0, .75], [-3, 0, .75], [4.1, 0, .75], [-4.1, 0, .75], [5.2, 0, .75], [-5.2, 0, .75], [0, -1.7, 1.6]], shades: [[1.95, 0, 1.7], [-1.95, 0, 1.7], [3.6, 0, 1.5], [-3.6, 0, 1.5], [5, 0, 1.4], [-5, 0, 1.4]] },
  fir: { m: [['fir', { limb: .004 }]], tall: 1, solid: .6, shade: 2.6 }, wall: { cut: 'wall', solids: [[-1, 0, .6], [0, 0, .6], [1, 0, .6]], shades: [[-.9, 0, 1.2], [.9, 0, 1.2]] }, column: { cut: 'column', tall: 1, solid: .8, shade: 1.6 }, broken: { cut: 'broken', solid: 1, shade: 1.9 },
  icegems: { m: [['gemrock', { tone: [-.95, 1.25, 1.7, 0], glow: [.1, .8, 1.5, .13], size: 1.25 }]], glow: ['#3fa4ff', .7, 4], solid: .7, shade: 1.4 }, icespike: { more: () => SPIKE.ice(), solid: .35, shade: .9 },
  frozen: { cut: 'plinth', m: [['iknight', { tone: [0, .3, .8, 1], tint: '#a4b8e6', rough: 1.2, lit: 1.2, up: .84, size: 1.3 }]], tall: 1, solid: 1.35, shade: 2.4 },
  torii: { m: [['torii', { tone: [0, 1.05, 1.05, 1] }]], tall: 1, solids: both(2.55).map(p => [...p, .55]), shades: both(2.55).map(p => [...p, 1.1]) },
  sakura: { m: [['dead', { tone: [0, .9, .34, 1], tint: '#c9a08c' }], ['blossom', { limb: .007, tint: '#ff9ad2', tone: [0, 1.12, 1.32, 1], glow: [.05, .012, .035, -1] }]], tall: 1, solid: .5, shade: 1.6 },
  maple: { m: [['dead', { tone: [0, .8, .3, 1] }], ['mapleleaf', { limb: .007, tint: '#e0301a', tone: [0, 1.1, .85, 1] }]], tall: 1, solid: .5, shade: 1.5 },
  bamboo: { m: [['bamboo', { limb: .012, tone: [0, 1, .8, 1], size: 1.15 }], ['bambooleaf', { limb: .012, tone: [0, 1.1, 1.25, 1], size: 1.15 }]], tall: 1, solid: .7, shade: 1.8 },
  pine: { m: [['pine', { limb: .004 }]], tall: 1, solid: .6, shade: 2.2 }, dead: { m: [['dead', { tone: [0, .7, .36, 1] }]], tall: 1, solid: .5, shade: 1.4 },
  bush: { m: [['shrubs', { limb: .05, tone: [0, 1.15, 1.1, 1] }]], shade: 1.3 }, hosta: { m: [['broad', { limb: .04, tone: [0, 1.1, 1.05, 1] }]], shade: 1.2 }, fern: { m: [['fronds', { limb: .04, tone: [0, 1.1, 1.05, 1] }]], shade: 1.2 },
  lamp: { m: [['lamp', { tone: [0, .9, .72, 1] }]], more: () => EXTRA.lamp(), glow: ['#ff9a2c', 1.35, 3], solid: .55, shade: 1.1 }, lampion: { m: [YARD.lampion], glow: ['#ff9a3c', 1, 3.4], solid: .3, shade: .7 }, cabin: { m: [YARD.cabin], glow: ['#ffae4c', 1.1, 3.8], solid: .35, shade: .8 }, crate: { m: [YARD.crate], solid: .5, shade: 1 },
  banner1: { m: [YARD.banner1], wave: 1, tall: 1 }, banner2: { m: [YARD.banner2], wave: 1, tall: 1 }, banner3: { m: [YARD.banner3], wave: 1, tall: 1 },
  bowl: { cut: 'bowl', fire: [.66, 1.15], solid: .62, shade: 1.15 }, stand: { cut: 'stand', fire: [1.24, 1.3], solid: .66, shade: 1.3 }, steps: { cut: 'steps', shade: 2.6, solids: [[2.32, 2.75, .5], [-2.32, 2.75, .5]] }, post: { cut: 'post', solid: .5, shade: .9 }, boulder: { cut: 'boulder', solid: .95, shade: 1.7 }, crag: { cut: 'crag', solid: 1.2, shade: 2, tall: 1 },
  bridge: { m: [['bridge', { tone: [0, 1.05, .9, 1] }]] }, lily: { m: [['lily', { tone: [0, 1.15, 1.05, 1] }]], more: () => lotus(), flat: 1 },
};
const FAR = { temple: ['temple', { tone: [0, 1, .85, 1] }], castle: ['castle', { tone: [0, .9, .55, 1] }], pagoda: ['pagoda', { tone: [0, 1, .8, 1] }], shrine: ['shrine', { tone: [0, .75, .42, 1] }], skull: ['skull', { tone: [0, .8, .62, 1] }] };

export class World {
  constructor(S, st, r, gt) {
    const L = st.look, w = this; Object.assign(this, { S, id: st.id, L, crowds: [], sway: 0, gt, uni: { uT: { value: 0 }, uO: { value: new T.Vector3() }, uP: { value: new T.Vector3(0, 0, 0) }, uB: { value: new T.Vector4(0, 0, 15, 0) }, uBc: col(L.fire?.[0] || L.crack) }, bits: [] });
    S.background = new T.Color(L.fog); S.fog = new T.FogExp2(L.fog, L.thick); uRim.value.set(L.rim);
    // what metal and lacquer reflect
    { const e = new T.Scene(); e.background = new T.Color(L.amb); const add = (g, c, k, p) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); e.add(m); }; add(new T.SphereGeometry(3), L.light, 9, [-7, 7, 5]); add(new T.BoxGeometry(12, .5, 5), L.sky, 2.6, [2, 9, -4]); add(new T.BoxGeometry(24, 1, 24), L.g1, .5, [0, -5, 0]); add(new T.BoxGeometry(1, 4, 10), L.rim, 2.5, [10, 3, 0]); const P = new T.PMREMGenerator(r); w.env = P.fromScene(e, .04); P.dispose(); S.environment = w.env.texture; S.environmentIntensity = L.env ?? .7; e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
    // the plan, the picture made from it and the ground that reads it
    const lay = this.lay = plan(st); lay.shade = []; lay.solids = []; for (const k in lay.items) { const K = KIND[k]; if (!K) continue; for (const [x, z, s, t] of lay.items[k]) { const c = Math.cos(t), n = Math.sin(t), P = (a, b) => [x + a * s * c + b * s * n, z - a * s * n + b * s * c]; if (K.shade) lay.shade.push([x, z, K.shade * s]); for (const [a, b, r] of K.shades || []) lay.shade.push([...P(a, b), r * s]); if (K.solid) lay.solids.push([x, z, K.solid * s]); for (const [a, b, r] of K.solids || []) lay.solids.push([...P(a, b), r * s]); } }
    this.map = bakeMap(st, lay); w.ground = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), groundMat(st, this.map, w.uni)); w.ground.receiveShadow = true; S.add(w.ground); this.solidGrid();
    if (L.grass) this.plants(L); this.sky(L); this.scenery(st, L, lay); this.weather(L);
  }
  // plants travel with the camera and bend away from feet. Which of the four cards stands where is decided by the place
  plants(L) {
    const w = this, [tA, tB] = bakeGround(), n = L.grass[0], P = [], K = [], I = [], UV = []; for (let b = 0; b < 3; b++) { const a = b * 2.094 + .4, rx = Math.cos(a), rz = Math.sin(a); for (const y of [0, 1]) for (const u of [-1, 1]) { P.push(rx * u * .58 + rz * (y * .62 - .1), y * .92, rz * u * .58 - rx * (y * .62 - .1)); K.push(y); UV.push(u * .5 + .5, y); } const o = b * 4; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('kk', new T.Float32BufferAttribute(K, 1)); g.setIndex(I); const F = new Float32Array(n * 4); for (let i = 0; i < n; i++) F.set([Math.random(), Math.random(), rnd(.55, 1.25), Math.random() * 6.3], i * 4); g.setAttribute('off', new T.InstancedBufferAttribute(F, 4)); g.instanceCount = n;
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .72, map: PAINT.plants, alphaTest: .42 }), mix = L.plants || [.34, .5, .62]; m.onBeforeCompile = s => { Object.assign(s.uniforms, w.uni, { tA: { value: tA }, tB: { value: tB }, tM: { value: w.map }, gK: w.ground.material.userData.u.gK, c1: col(L.grass[1]), c2: col(L.grass[2]), uMix: { value: new T.Vector4(...mix, L.grass[4] ?? 0) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kk; attribute vec4 off; uniform float uT; uniform vec3 uO, uP; uniform vec4 uMix; varying float vK, vR;' + WHERE)
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nfloat pick = fract(off.x*17.31+off.y*9.17); vec2 cell = pick < uMix.x ? vec2(0.,.5) : pick < uMix.y ? vec2(.5,.5) : pick < uMix.z ? vec2(0.) : vec2(.5,0.); vMapUv = uv*vec2(.5)*.985+cell+.00375;')
        .replace('#include <begin_vertex>', `vec2 B = vec2(34., 40.), c0 = uO.xz - vec2(17., 27.); vec2 gp = mod(off.xy*B - c0, B) + c0; vec4 mm = texture2D(tM, gp/(2.*gK.w)+.5); float dens = mm.a*(1.-slabAt(gp)*.96)*step(mm.r, .47);
          float sz = off.z*dens*${(L.grass[3]).toFixed(2)}*(pick >= uMix.z ? 1.12 : pick >= uMix.y ? .8 : 1.), ca = cos(off.w), sa = sin(off.w); vec3 transformed = vec3(position.x*ca-position.z*sa, position.y, position.x*sa+position.z*ca)*vec3(.6+sz*.7, sz, .6+sz*.7); float wd = sin(uT*1.6+gp.x*.35+gp.y*.22)+sin(uT*3.7+gp.x*1.1)*.35; transformed.xz += vec2(wd*.11, wd*.05)*kk*kk*sz; vec2 aw = gp-uP.xz; float dd = length(aw); float pu = smoothstep(mix(1.3, 2.3, uP.y), .2+uP.y*.5, dd); transformed.xz += aw/max(dd,.01)*pu*.6*kk*sz; transformed.y *= 1.-pu*(.55+uP.y*.33); transformed.xz += gp; if (sz < .16) transformed = vec3(0., -9., 0.); vK = kk; vR = off.z*(.55+.45*mm.b);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK, vR; uniform vec3 c1, c2; uniform vec4 uMix;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(max(diffuseColor.g, diffuseColor.r)*1.5), uMix.w)*mix(c1, c2, smoothstep(.0,.8,vK+(vR-.9)*.5));').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    w.grass = new T.Mesh(g, m); w.grass.frustumCulled = false; w.grass.receiveShadow = true; this.S.add(w.grass);
  }
  // far away: sky, a huge sun or moon, mountains fading into mist. Only the camp view looks this far
  sky(L) {
    const w = this, S = this.S; w.back = new T.Group(); S.add(w.back); const sky = new T.Mesh(new T.PlaneGeometry(420, 170), new T.ShaderMaterial({ fog: false, depthWrite: false, uniforms: { a: col(L.sky2), b: col(L.sky), c: col(L.fog), s: { value: new T.Color(L.sun).multiplyScalar(L.sunK) }, h: { value: new T.Color(L.sun).multiplyScalar(L.sunK > 2 ? .45 : .9) }, t: { value: PAINT.cloud }, uT: w.uni.uT }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vU; uniform vec3 a,b,c,s,h; uniform sampler2D t; uniform float uT; void main(){ float y=vU.y; vec3 k=mix(c, b, smoothstep(.12,.42,y)); k=mix(k, a, smoothstep(.4,.95,y)); vec2 q=vec2((vU.x-.517)*2.47, y-.282); float d=length(q), disc=smoothstep(.094,.088,d); k+=h*(exp(-d*9.)*.55+exp(-d*2.6)*.2); vec2 p=vec2(vU.x*1.6+uT*.0016, y*2.6); float f=texture2D(t,p).r*.6+texture2D(t,p*2.3+vec2(uT*.002,0.)).g*.4, e=texture2D(t,p+vec2(.01,-.02)).r*.6+texture2D(t,p*2.3+vec2(.02,-.04)).g*.4; float m=smoothstep(.47,.68,f)*smoothstep(.1,.3,y); k=mix(k, s*(1.15-q.y*2.2)*mix(vec3(1.),c+.15,.35)+k*.3, disc); vec3 lit=mix(b*.62+a*.25, b*1.1+h*.3*exp(-d*3.), smoothstep(-.06,.1,e<f?.08:f-e+.02)); k=mix(k, lit, m*.72); gl_FragColor=vec4(k,1.); }` })); sky.position.set(0, 62, -120); w.back.add(sky);
    [[-104, 30, .55, 1], [-92, 21, .8, 5], [-80, 12, 1, 9]].forEach(([z, H, al, seed]) => { const m = new T.Mesh(new T.PlaneGeometry(330, 44), new T.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, map: canvas(2048, 300, (g, W, h) => { const top = x => { const v = x / W * 11 + seed, rg = q => 1 - Math.abs(Math.sin(q)); return h - (H / 44) * h * (.3 + .42 * rg(v * .9) * rg(v * .37 + seed) + .2 * rg(v * 2.3 + 1) + .07 * rg(v * 6.1) + .025 * Math.sin(v * 41)); }; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= W; x += 4) g.lineTo(x, top(x)); g.lineTo(W, h); const q = g.createLinearGradient(0, h - H / 44 * h * .9, 0, h * .97); q.addColorStop(0, L.hill); q.addColorStop(1, L.fog); g.globalAlpha = al; g.fillStyle = q; g.fill(); }) })); m.position.set(0, 21, z); w.back.add(m); }); w.back.children.forEach((m, i) => m.renderOrder = -20 + i);
    // shafts of light
    if (L.shaft) { w.shafts = new T.Group(); const g = new T.PlaneGeometry(1, 1), tex = canvas(64, 256, (g, a, h) => { for (let x = 0; x < a; x++) { const k = Math.sin(x / a * Math.PI) ** 1.6 * (.6 + .4 * Math.sin(x * .7)); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.25, `rgba(255,255,255,${k})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 1, h); } }); for (let i = 0; i < 7; i++) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, color: new T.Color(L.light).multiplyScalar(L.shaft), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); m.scale.set(rnd(1.5, 3.6), 26, 1); m.position.set(-13 + i * 4.4 + rnd(-1, 1), 8, -14 + rnd(-5, 8)); m.rotation.z = -.5; m.renderOrder = 9; w.shafts.add(m); } S.add(w.shafts); }
  }
  scenery(st, L, lay) {
    const w = this, S = this.S, gl = []; w.fires = new Flames(S);
    for (const [k, x, z, s, r, y] of CAMP) { const c = new Crowd(S, null, 1, { body: { name: YARD[k][0], ...YARD[k][1] } }); c.camp = true; c.wave = /^banner/.test(k); c.size = 1; c.list = [[x, z, s, r, y]]; c.ph = []; w.crowds.push(c); }
    if (L.far) { const [k, x, z, s] = L.far, M = FAR[k]; const c = new Crowd(S, null, 1, { body: { name: M[0], ...M[1] } }); Object.assign(c, { far: true, still: true, size: 1, list: [[x, z, s, 0]], ph: [] }); w.crowds.push(c); }
    for (const k in lay.items) {
      const K = KIND[k], list = lay.items[k], many = Math.min(list.length, 340); if (!K) { console.warn('no such thing', k); continue; }
      const L1 = [...(K.m || []).map(([name, o]) => [new Crowd(S, null, many, { shadow: !K.flat, body: { name, ...o } }), o]), ...(K.cut ? [[new Crowd(S, null, many, { body: { name: masonry(`${K.cut}|${L.cut}|${L.cap || ''}`, K.cut, L.cut, L.cap), rough: 1 } }), {}]] : []), ...(K.more ? [[new Crowd(S, withDetail(.7, () => K.more(L)), many, { shadow: false }), {}]] : [])];
      for (const [c, o] of L1) { c.wave = K.wave; c.still = !o.limb && !K.wave; c.size = o.size || (K.cut ? 1 : K.m?.[0][1].size) || 1; c.up = o.up || 0; c.list = list; c.ph = []; c.tall = K.tall; w.crowds.push(c); }
      if (K.fire) for (const [x, z, s, , y = 0] of list) { const f = K.cold ? L.fire2 || L.fire : L.fire; w.fires.list.push([x, y + K.fire[0] * s, z, K.fire[1] * s, f[0], f[1]]); gl.push([[f[0], K.fire[0] + .5, 3.6], x, z, s, y]); } if (K.glow) for (const [x, z, s, , y = 0] of list) gl.push([K.glow, x, z, s, y]);
    }
    // a soft light around everything that burns
    const lights = L => { const g = new T.PlaneGeometry(1, 1), m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: this.gt, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), L.length * 2); m.frustumCulled = false; m.renderOrder = 4; L.forEach(([[c, y, r], x, z, s, up = 0], i) => { _o.rotation.set(-Math.PI / 2, 0, 0); _o.position.set(x, .05, z); _o.scale.setScalar(r * 1.7 * s); _o.updateMatrix(); m.setMatrixAt(i * 2, _o.matrix); m.setColorAt(i * 2, _c.set(c).multiplyScalar(.3)); _o.rotation.set(-.75, 0, 0); _o.position.set(x, up + y * s, z + .3); _o.scale.setScalar(r * .62 * s); _o.updateMatrix(); m.setMatrixAt(i * 2 + 1, _o.matrix); m.setColorAt(i * 2 + 1, _c.multiplyScalar(1.7)); }); S.add(m); return m; };
    if (gl.length) w.glow = lights(gl); w.campfire = lights(CAMP.filter(c => KIND[c[0]].glow).map(([k, x, z, s, , y]) => [KIND[k].glow, x, z, s, y]));
  }
  // weather runs entirely on the graphics chip
  weather(L) {
    const w = this, kind = L.weather, n = { leaf: 130, rain: 620, snow: 520, ember: 300 }[kind], pos = new Float32Array(n * 3).map(() => Math.random()), vel = { leaf: [1.6, -1.5, .6], rain: [-2, -26, 0], snow: [1, -2.6, .4], ember: [.9, 2.3, -.4] }[kind];
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3));
    w.rain = new T.Points(rg, new T.ShaderMaterial({ ...premul, uniforms: { uT: { value: 0 }, uO: { value: new T.Vector3() }, uV: { value: new T.Vector3(...vel) }, uC: { value: new T.Color(L.wcol) }, uK: World.scale, uM: { value: { leaf: 0, rain: 1, snow: 2, ember: 3 }[kind] } },
      vertexShader: `uniform float uT,uK,uM; uniform vec3 uO,uV; varying float vS,vR; void main(){ vec3 B=vec3(44.,18.,44.); vec3 p=position*B+uV*uT*(.7+position.y*.6); vS=position.x*40.+uT*3.; vR=position.z; if(uM!=1.) p.x+=sin(uT*1.7+position.z*30.)*.9; vec3 o=uO+vec3(-22.,0.,-28.); p=mod(p-o,B)+o; p.y=mod(p.y,18.); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(uM>.5&&uM<1.5?200.:uK*.022,(uM<.5?.17:uM<1.5?.95:uM<2.5?.13:.12)*(.6+position.x*.8)*uK/-q.z); }`,
      fragmentShader: `uniform vec3 uC; uniform float uM; varying float vS,vR; void main(){ vec2 q=gl_PointCoord-.5; if(uM<.5){ float c=cos(vS),s=sin(vS); q=mat2(c,-s,s,c)*q; q.y*=2.6+sin(vS*1.3); if(length(q)>.46) discard; vec3 k=mix(uC, uC*vec3(1.2,1.5,1.3), vR)*(.55+.6*abs(sin(vS*1.3))); gl_FragColor=vec4(k,1.); } else if(uM<1.5){ float x=abs(q.x+q.y*.07); if(x>.014) discard; float a=.32*(1.-abs(q.y)*2.); gl_FragColor=vec4(uC*a,a*.5); } else { float r=length(q)*2.; if(r>1.) discard; float a=uM<2.5 ? smoothstep(1.,.3,r)*.9 : pow(1.-r,1.5)*(.6+.4*sin(vS*4.)); gl_FragColor=uM<2.5 ? vec4(uC*a,a) : vec4(uC*a*7.,a*.3); } }` }));
    w.rain.frustumCulled = false; w.rain.renderOrder = 8; this.S.add(w.rain);
  }
  /* ---------- while playing ---------- */
  solidGrid() { const G = this.solid = new Map(); for (const o of this.lay.solids) { const [x, z, r] = o; for (let i = Math.floor((x - r - 1) / 3); i <= Math.floor((x + r + 1) / 3); i++) for (let j = Math.floor((z - r - 1) / 3); j <= Math.floor((z + r + 1) / 3); j++) { const k = i * 512 + j; G.has(k) ? G.get(k).push(o) : G.set(k, [o]); } } }
  // keeps a walker with radius q out of posts, bowls and rocks: slides it around them
  push(e, q) { const L = this.solid.get(Math.floor(e.x / 3) * 512 + Math.floor(e.z / 3)); if (L) for (const [x, z, r] of L) { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz), m = r + q; if (d < m) { if (d < .01) { e.x = x + m; continue; } const k = (m - d) / d; e.x += dx * k - dz * k * .35; e.z += dz * k + dx * k * .35; } } }
  update(dt, focus, camp, span) {
    const w = this, u = w.rain.material.uniforms; u.uT.value += dt; u.uO.value.copy(focus); w.sway += dt; w.uni.uT.value = w.sway; w.uni.uO.value.copy(focus); w.shafts?.position.set(focus.x, 0, focus.z); this.gather(focus, span, camp); const q = w.uni.uP.value; w.fires.near(focus, span[0] + 2, span[1] + 4, span[2] + 1); for (const f of w.moving || []) w.fires.add(...f); w.fires.end(dt);
    for (const c of w.crowds) { if (c.still && !c.tall) continue; const f = c.fx.array; for (let k = 0; k < c.n; k++) { if (!c.still) f[k * 4] = c.wave ? w.sway * 2.4 + c.ph[k] : Math.sin(w.sway * 1.1 + c.ph[k]) * .9; if (c.tall) { const [x, z, s] = c.on[k], a = q.y && Math.abs(x - q.x) < 2.7 * s && z - q.z > -1.2 && z - q.z < 8.5 * s ? -.72 : 0; f[k * 4 + 3] = c.see[k] += (a - c.see[k]) * Math.min(1, dt * 7); } } c.fx.needsUpdate = true; }
  }
  // span is [sideways, away, towards]
  gather(f, span, camp) {
    const w = this, k = span.join() + camp; if (w.at && w.key === k && Math.abs(w.at.x - f.x) < 1.5 && Math.abs(w.at.z - f.z) < 1.5) return; w.key = k; w.at = { x: f.x, z: f.z }; w.campfire.visible = camp;
    const C = [...w.lay.courts].sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.z) - a[2] - Math.hypot(b[0] - f.x, b[1] - f.z) + b[2]), u = w.ground.material.userData.u.uC.value; for (let i = 0; i < 4; i++) C[i] ? u[i].set(...C[i]) : u[i].set(0, 0, -1, 0);
    for (const c of w.crowds) { c.begin(); c.ph = []; const old = new Map((c.on || []).map((o, i) => [o, c.see[i]])); c.on = []; c.see = []; if (!c.camp || camp) for (const o of c.list) { const [x, z, s, r, y = 0] = o; if (c.far ? span[1] > 40 : Math.abs(x - f.x) < span[0] && z - f.z > -span[1] && z - f.z < span[2]) { c.add(x, y + (c.up || 0) * s, z, r, s * c.size); c.ph.push(x * 1.7 + z); c.on.push(o); c.see.push(old.get(o) || 0); } } c.end(); }
  }
  dispose() { const w = this, S = this.S; w.crowds.forEach(c => c.dispose()); w.env?.dispose(); w.map.dispose(); for (const m of [w.ground, w.rain, w.back, w.grass, w.glow, w.campfire, w.shafts, w.fires.m]) if (m) { S.remove(m); m.traverse(o => { o.geometry?.dispose(); if (o.material) { if (o.material.map !== this.gt && !Object.values(PAINT).includes(o.material.map)) o.material.map?.dispose(); o.material.dispose(); } }); m.dispose?.(); } }
}
World.scale = { value: 400 };
