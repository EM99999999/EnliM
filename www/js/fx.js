// Sword light, sparks, weather and the ground underfoot.
import * as T from 'three';
import { Crowd, uRim, withDetail } from './actors.js';
import { PROPS, DRESS, GLOWS } from './creatures.js';
import { ARENA } from './data.js';

const NOISE = `
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
`;
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- a crescent brush stroke that sweeps across and dries out ---------- */
const arcGeo = new T.PlaneGeometry(1, 1, 40, 1);
const arcMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  uniforms: { uA: { value: 2 }, uR: { value: new T.Vector2(1, 3) }, uP: { value: 0 }, uC: { value: new T.Color() }, uI: { value: new T.Color('#120d0c') }, uDir: { value: 1 }, uS: { value: 0 } },
  vertexShader: `uniform float uA,uDir; uniform vec2 uR; varying vec2 vU; void main(){ vU = uv; float a=(uv.x-.5)*uA*uDir; float r=mix(uR.x,uR.y,uv.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(sin(a)*r, 0., cos(a)*r, 1.); }`,
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  fragmentShader: NOISE + `uniform float uP,uS; uniform vec3 uC,uI; varying vec2 vU; void main(){
    float e = 1.-pow(1.-uP,2.2), head = e*1.25, tail = uP*uP*1.35-.3, x = vU.x; if (x > head) discard; float w = pow(sin(3.1416*clamp(x,0.,1.)), .6); float y = (vU.y-(1.-w))/max(w,.001); if (y < 0.) discard;
    float trail = smoothstep(tail, tail+.55, x), st = n2(vec2(x*5.+uS, vU.y*34.+uS))*.6 + n2(vec2(x*14.-uS, vU.y*70.))*.4;
    float edge = smoothstep(.84,.95,y)*(1.-smoothstep(.985,1.,y)), body = pow(y,2.6)*(.35+.65*st), tip = smoothstep(head-.16, head, x)*smoothstep(.45,1.,y);
    float f = trail*(1.-smoothstep(.55,1.,uP)); vec3 c = uC*(body*1.5 + edge*3.4) + vec3(1.)*(edge*2.6 + tip*2.4); float a = clamp(body*.55+edge,0.,1.)*f; gl_FragColor = vec4(c*f, a*.55); }` });
/* ---------- a straight stroke for the perfect slash, aiming and warnings ---------- */
const flat = new T.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
const lineMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  uniforms: { uP: { value: 0 }, uC: { value: new T.Color('#fff') }, uS: { value: 0 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uP,uS; uniform vec3 uC; varying vec2 vU; void main(){ float d=abs(vU.x-.5)*2., t=pow(sin(3.1416*clamp(vU.y,0.,1.)),.5), w=t*(1.-uP*uP)*.42; if (w<.004) discard; if (vU.y > uP*9.) discard;
    float core=smoothstep(w*.5,w*.12,d), halo=exp(-d*d/(w*w+.002)*1.1)*t, st=n2(vec2(vU.x*30.+uS, vU.y*7.)); float f=1.-smoothstep(.5,1.,uP); vec3 c=(vec3(1.)*core*5. + uC*halo*(1.1+st))*f; gl_FragColor=vec4(c, clamp(core+halo*.35,0.,1.)*f*.6); }` });
const zoneMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { uP: { value: 0 }, uRect: { value: 0 }, uC: { value: new T.Color('#d3222a') }, uAsp: { value: 1 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uP,uRect,uAsp; uniform vec3 uC; varying vec2 vU; void main(){ vec2 q=vU-.5; float rim, in1, fr; 
    if(uRect>.5){ vec2 e=.5-abs(q); float b=min(e.x, e.y*uAsp); rim=smoothstep(.05,.0,b)+smoothstep(.022,.012,b)*1.6; in1=step(vU.y,uP); fr=smoothstep(.05,.0,abs(vU.y-uP)); }
    else { float r=length(q)*2.; if(r>1.) discard; rim=smoothstep(.86,1.,r)*.8+smoothstep(.955,.975,r)*1.6; in1=step(r,uP); fr=smoothstep(.07,.0,abs(r-uP)); }
    float n=n2(vU*16.); float a=.13+in1*.2+rim*.4+fr*.45; vec3 c=uC*(.8+in1*.55*(.6+n)+rim*1.7+fr*2.6); c=mix(c, vec3(3.,1.8,1.), smoothstep(.92,1.,uP)*.6); gl_FragColor=vec4(c, clamp(a,0.,.95)); }` });
// one repeating texture feeds every ground: soft noise, grit, stone edges, stone shade. The second is its relief
let baked; const bakeGround = () => {
  if (baked) return baked; const S = 512, A = new Uint8Array(S * S * 4), H = new Float32Array(S * S), hs = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = n => ((n % p) + p) % p; return (hs(m(i), m(j), s) * (1 - u) + hs(m(i + 1), m(j), s) * u) * (1 - v) + (hs(m(i), m(j + 1), s) * (1 - u) + hs(m(i + 1), m(j + 1), s) * u) * v; }, C = 9;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S; let a = 0, w = .5; for (let o = 0; o < 5; o++) { const p = 4 << o; a += vn(u * p, v * p, p, o) * w; w *= .5; } const g = vn(u * 128, v * 128, 128, 9) * .6 + vn(u * 64, v * 64, 64, 8) * .4, cx = u * C + (a - .5) * .35, cy = v * C + (g - .5) * .05, ci = Math.floor(cx), cj = Math.floor(cy); let d1 = 9, d2 = 9, id = 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const m = n => ((n % C) + C) % C, px = ci + i + .5 + (hs(m(ci + i), m(cj + j), 21) - .5) * .7, py = cj + j + .5 + (hs(m(ci + i), m(cj + j), 22) - .5) * .7, d = Math.hypot(px - cx, py - cy); if (d < d1) { d2 = d1; d1 = d; id = hs(m(ci + i), m(cj + j), 23); } else if (d < d2) d2 = d; }
    const e = Math.min(1, (d2 - d1) * 3.2), k = (y * S + x) * 4; A[k] = a * 255; A[k + 1] = g * 255; A[k + 2] = e * 255; A[k + 3] = 55 + id * 200; H[y * S + x] = a * 1.6 + g * .35 + Math.min(1, e * 2) * .55;
  }
  const B = new Uint8Array(S * S * 4), h = (x, y) => H[((y + S) % S) * S + (x + S) % S]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (h(x + 1, y) - h(x - 1, y)) * 2.4, dy = (h(x, y + 1) - h(x, y - 1)) * 2.4, l = 1 / Math.hypot(dx, dy, 1), k = (y * S + x) * 4; B[k] = (-dx * l * .5 + .5) * 255; B[k + 1] = (-dy * l * .5 + .5) * 255; B[k + 2] = l * 255; B[k + 3] = 255; }
  return baked = [A, B].map(d => { const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
};
const premul = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const glowTex = () => canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(.6, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0;
    this.arcs = this.pool(36, () => new T.Mesh(arcGeo, arcMat())); this.lines = this.pool(26, () => new T.Mesh(flat, lineMat())); this.zones = this.pool(34, () => new T.Mesh(flat, zoneMat()));
    this.zones.forEach(m => m.renderOrder = 1); this.arcs.forEach(m => m.renderOrder = 5); this.lines.forEach(m => m.renderOrder = 6);
    const bolt = canvas(64, 512, (g, w, h) => { for (const [lw, c] of [[22, 'rgba(120,160,255,.16)'], [12, 'rgba(255,220,90,.55)'], [4, '#fff']]) { g.beginPath(); g.moveTo(32, 0); [9, -12, 14, -9, 12, -14, 6, 0].forEach((x, i) => g.lineTo(32 + x, (i + 1) * h / 8)); g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } });
    this.bolts = this.pool(14, () => new T.Mesh(new T.PlaneGeometry(1.6, 15), new T.MeshBasicMaterial({ map: bolt, color: new T.Color(4, 3.6, 2.6), transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending })));
    // ink stains stay on the ground until newer ones replace them
    const splat = canvas(256, 256, g => { g.fillStyle = '#fff'; g.filter = 'blur(1.2px)'; for (let i = 0; i < 60; i++) { const a = i * 2.4, d = Math.sqrt(i / 60) * 62, r = 34 - i * .42; g.globalAlpha = .55; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, r * .7, a, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 34; i++) { const a = i * 2.4, d = 66 + (i * 37) % 52; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + i % 5 * 2.2, 1.5 + i % 3, a, 0, 7); g.fill(); } });
    this.stain = new T.InstancedMesh(flat, new T.MeshBasicMaterial({ map: splat, transparent: true, depthWrite: false, opacity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 150); this.stain.frustumCulled = false; this.stainN = 0; this.stain.count = 0; scene.add(this.stain);
    this.stain.setColorAt(0, new T.Color('#000'));
    const sh = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(.7, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    this.shade = new T.InstancedMesh(flat, new T.MeshBasicMaterial({ map: sh, color: '#0d0a10', transparent: true, opacity: .38, depthWrite: false }), 420); this.shade.frustumCulled = false; this.shade.renderOrder = 2; scene.add(this.shade);
    // particles
    const N = this.N = 700; this.P = Array.from({ length: N }, () => ({ t: 0 })); this.pi = 0;
    const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['col', 3], ['dat', 2], ['vel', 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * n), n).setUsage(T.DynamicDrawUsage));
    this.uScale = { value: 400 };
    this.pts = new T.Points(g, new T.ShaderMaterial({ ...premul, uniforms: { uK: this.uScale },
      vertexShader: `attribute vec3 col, vel; attribute vec2 dat; varying vec3 vC; varying float vA, vS; varying vec2 vD; uniform float uK; void main(){ vC=col; vA=dat.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; vec3 v=mat3(modelViewMatrix)*vel; float sp=length(v.xy); float lum=max(col.r,max(col.g,col.b)); vS = lum<.06 ? 0. : clamp(sp*.22,0.,1.); vD=normalize(v.xy+vec2(1e-4,0.)); gl_PointSize=dat.y>0.? dat.x*uK/-p.z*(lum<.06 ? 3.2-dat.y*1.6 : 1.+vS*2.2) : 0.; }`,
      fragmentShader: `varying vec3 vC; varying float vA, vS; varying vec2 vD; void main(){ if(vA<=0.) discard; vec2 q=(gl_PointCoord-.5)*2.; q.y=-q.y; float l=max(vC.r,max(vC.g,vC.b)); if(l<.06){ float r=length(q); float a=smoothstep(1.,.1,r)*vA*.42; gl_FragColor=vec4(vC*a,a); return; }
        vec2 e=vec2(dot(q,vD), dot(q,vec2(-vD.y,vD.x))); e.y*=1.+vS*7.; float r=length(e); if(r>1.) discard; float a=pow(1.-r,1.6)*min(1.,vA*2.2); gl_FragColor=vec4(vC*a*3.4 + vec3(1.)*pow(1.-r,6.)*a*3., a*.35); }` }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 7; scene.add(this.pts);
    this.world = null; this.lamp = new T.PointLight('#ffd9a0', 0, 14, 1.6); this.flash = new T.PointLight('#fff', 0, 13, 1.5); scene.add(this.lamp, this.flash); this.fl = 0; this.span = [60, 60, 8]; this.gt = glowTex();
    this.aura = new T.Mesh(flat, new T.ShaderMaterial({ ...premul, uniforms: { uC: { value: new T.Color('#ffd9a0') }, uT: { value: 0 }, uF: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vU; uniform vec3 uC; uniform float uT,uF; void main(){ vec2 q=(vU-.5)*2.; float r=length(q); if(r>1.) discard; float ring=smoothstep(.03,.0,abs(r-.72))*.8, dash=smoothstep(.02,.0,abs(r-.84))*step(.45,fract(atan(q.x,q.y)*3.8197/2.+uT*.25))*.7, full=uF*smoothstep(.35,.0,abs(r-.72))*.5; float a=ring+dash+full; gl_FragColor=vec4(uC*a*(.7+uF*1.6), a*.25); }` })); this.aura.renderOrder = 3; this.aura.visible = false; scene.add(this.aura);
  }
  pool(n, f) { return Array.from({ length: n }, () => { const m = f(); m.visible = false; m.frustumCulled = false; m.userData = { t: 0, d: 1 }; this.scene.add(m); return m; }); }
  take(p) { return p.find(m => !m.visible) || p.reduce((a, b) => (a.userData.t / a.userData.d > b.userData.t / b.userData.d ? a : b)); }
  light(x, y, z, col, k = 30) { this.flash.position.set(x, y, z); this.flash.color.set(col); this.fl = Math.max(this.fl, k); }
  arc(x, z, ang, { arc = 2.4, r0 = .8, r1 = 3, col = '#fff', dir = 1, d = .24, y = 1, tilt = 0, vx = 0, vz = 0, delay = 0 } = {}) {
    const m = this.take(this.arcs), u = m.material.uniforms; m.visible = true; m.position.set(x, y, z); m.rotation.set(tilt, ang, tilt * .6, 'YXZ');
    u.uA.value = arc; u.uR.value.set(r0, r1); u.uC.value.set(col); u.uDir.value = dir; u.uP.value = 0; u.uS.value = Math.random() * 50; m.userData = { t: -delay, d, vx, vz }; if (!vx) this.light(x + Math.sin(ang) * r1 * .5, 1.6, z + Math.cos(ang) * r1 * .5, col, 26); return m;
  }
  line(x, z, ang, len, w, { col = '#d3222a', d = .4, y = 1, delay = 0 } = {}) {
    const m = this.take(this.lines), u = m.material.uniforms; m.visible = delay <= 0; m.position.set(x + Math.sin(ang) * len / 2, y, z + Math.cos(ang) * len / 2); m.rotation.set(0, ang, 0); m.scale.set(w, 1, len); u.uC.value.set(col); u.uP.value = 0; u.uS.value = Math.random() * 60; m.userData = { t: -delay, d }; if (delay > 0) m.visible = true; return m;
  }
  zone(x, z, o) {
    const m = this.zones.find(m => !m.visible); if (!m) return null; const u = m.material.uniforms, rect = o.len ? 1 : 0; m.visible = true; u.uRect.value = rect; u.uP.value = 0; u.uAsp.value = rect ? o.len / o.w : 1; u.uC.value.set(o.col || '#d3222a');
    if (rect) { m.position.set(x + Math.sin(o.ang) * o.len / 2, .06, z + Math.cos(o.ang) * o.len / 2); m.rotation.set(0, o.ang + Math.PI, 0); m.scale.set(o.w, 1, o.len); } else { m.position.set(x, .06, z); m.rotation.set(0, 0, 0); m.scale.set(o.r * 2, 1, o.r * 2); }
    return m;
  }
  bolt(x, z) { const m = this.take(this.bolts); m.visible = true; m.position.set(x, 7.4, z); m.scale.x = Math.random() < .5 ? -1 : 1; m.userData = { t: 0, d: .2 }; this.burst(x, .4, z, 7, '#ffe14d', 6, .22); }
  puff(x, y, z, vx, vy, vz, col, size, life, grav = 14) { const p = this.P[this.pi = (this.pi + 1) % this.N]; Object.assign(p, { x, y, z, vx, vy, vz, size, t: life, life, grav }); _c.set(col); p.r = _c.r; p.g = _c.g; p.b = _c.b; }
  burst(x, y, z, n, col, v = 6, size = .22, grav = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = rnd(.3, 1) * v; this.puff(x, y, z, Math.cos(a) * s, rnd(.2, 1) * v * .9, Math.sin(a) * s, col, size * rnd(.5, 1.3), rnd(.25, .65), grav); } }
  blot(x, z, s, col = '#17110f') { const i = this.stainN++ % 150; _o.position.set(x, .02 + (i % 50) * .0006, z); _o.rotation.set(0, Math.random() * 6.3, 0); _o.scale.set(s, 1, s * rnd(.7, 1.2)); _o.updateMatrix(); this.stain.setMatrixAt(i, _o.matrix); this.stain.setColorAt(i, _c.set(col)); this.stain.count = Math.min(150, this.stainN); this.stain.instanceMatrix.needsUpdate = this.stain.instanceColor.needsUpdate = true; }
  clear() { for (const p of [this.arcs, this.lines, this.zones, this.bolts]) p.forEach(m => m.visible = false); this.stainN = 0; this.stain.count = 0; this.P.forEach(p => p.t = 0); }
  update(dt, cam, focus) {
    this.t += dt; this.fl *= Math.exp(-dt * 13); this.flash.intensity = this.fl;
    for (const [p, f] of [[this.arcs, 1], [this.lines, 1], [this.bolts, 0]]) for (const m of p) if (m.visible) { const u = m.userData; u.t += dt; if (u.t >= u.d) m.visible = false; else if (f) m.material.uniforms.uP.value = Math.max(0, u.t / u.d); else m.material.opacity = 1 - (u.t / u.d) ** 3; if (u.vx || u.vz) { m.position.x += u.vx * dt; m.position.z += u.vz * dt; } }
    const a = this.pts.geometry.attributes; this.P.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.grav > 0) { p.y = .05; p.vx *= .8; p.vz *= .8; p.vy = 0; } a.position.setXYZ(i, p.x, p.y, p.z); a.col.setXYZ(i, p.r, p.g, p.b); } if (p.t > 0) a.vel.setXYZ(i, p.vx, p.vy, p.vz); a.dat.setXY(i, p.size || 0, p.t > 0 ? p.t / p.life : 0); }); a.vel.needsUpdate = a.position.needsUpdate = a.col.needsUpdate = a.dat.needsUpdate = true;
    if (this.world) { const w = this.world, u = w.rain.material.uniforms; u.uT.value += dt; u.uO.value.copy(focus); w.sway += dt; w.uni.uT.value = w.sway; w.uni.uO.value.copy(focus); w.shafts?.position.set(focus.x, 0, focus.z); this.gather(focus); for (const c of w.crowds) { const f = c.fx.array; for (let k = 0; k < c.n; k++) f[k * 4] = c.fire ? w.sway * 9 + c.ph[k] : Math.sin(w.sway * 1.1 + c.ph[k]) * .9; c.fx.needsUpdate = true; } }
  }
  // only scenery the camera can reach is drawn. span is [sideways, away, towards]
  gather(f, span = this.span) { const w = this.world, k = span.join(); if (w.at && w.key === k && Math.abs(w.at.x - f.x) < 1.5 && Math.abs(w.at.z - f.z) < 1.5) return; w.key = k; w.at = { x: f.x, z: f.z }; for (const c of w.crowds) { c.begin(); c.ph = []; for (const [x, z, s, r] of c.list) if (Math.abs(x - f.x) < span[0] && z - f.z > -span[1] && z - f.z < span[2]) { c.add(x, 0, z, r, s); c.ph.push(x * 1.7 + z); } c.end(); } }
  // soft blobs stand in when real shadows are off
  shadows(list) { let i = 0; for (const [x, z, r] of list) { if (i >= 420) break; _m.makeScale(r * 2.3, 1, r * 1.7); _m.setPosition(x + r * .35, .035, z + r * .1); this.shade.setMatrixAt(i++, _m); } this.shade.count = i; this.shade.instanceMatrix.needsUpdate = true; }

  /* ---------- build a stage ---------- */
  setWorld(st, r) {
    if (this.world?.id === st.id) return; const S = this.scene, L = st.look;
    if (this.world) { const w = this.world; w.crowds.forEach(c => c.dispose()); w.env?.dispose(); for (const m of [w.ground, w.rain, w.back, w.grass, w.glow, w.shafts]) if (m) { S.remove(m); m.traverse(o => { o.geometry?.dispose(); if (o.material) { if (o.material.map !== this.gt) o.material.map?.dispose(); o.material.dispose(); } }); m.dispose?.(); } }
    const w = this.world = { id: st.id, crowds: [], sway: 0, uni: { uT: { value: 0 }, uO: { value: new T.Vector3() }, uP: { value: new T.Vector3(0, 0, 0) } } };
    S.background = new T.Color(L.fog); S.fog = new T.FogExp2(L.fog, L.thick); uRim.value.set(L.rim);
    // what metal and lacquer reflect
    { const e = new T.Scene(); e.background = new T.Color(L.amb); const add = (g, c, k, p) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); e.add(m); }; add(new T.SphereGeometry(3), L.light, 9, [-7, 7, 5]); add(new T.BoxGeometry(12, .5, 5), L.sky, 2.6, [2, 9, -4]); add(new T.BoxGeometry(24, 1, 24), L.g1, .5, [0, -5, 0]); add(new T.BoxGeometry(1, 4, 10), L.rim, 2.5, [10, 3, 0]); const P = new T.PMREMGenerator(r); w.env = P.fromScene(e, .04); P.dispose(); S.environment = w.env.texture; S.environmentIntensity = L.env ?? .7; e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
    const [tA, tB] = bakeGround(), col = c => ({ value: new T.Color(c) }), gm = new T.MeshStandardMaterial({ color: '#fff', roughness: 1 });
    gm.onBeforeCompile = s => { Object.assign(s.uniforms, { tA: { value: tA }, tB: { value: tB }, g1: col(L.g1), g2: col(L.g2), g3: col(L.stone), g4: col(L.crack), gK: { value: new T.Vector4(L.paved, L.wet, L.glow, 0) }, uT: w.uni.uT });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D tA,tB; uniform vec3 g1,g2,g3,g4; uniform vec4 gK; uniform float uT; float gPave, gWet, gHot;')
        .replace('#include <map_fragment>', `vec4 a1 = texture2D(tA, vW*.1), a2 = texture2D(tA, vW*.0131+.37), a3 = texture2D(tA, vW*.31); float big = a2.r*.75+a1.r*.25;
          gPave = smoothstep(.56-gK.x*.5, .66-gK.x*.5, big+(a1.r-.5)*.35); float stoneM = gPave*smoothstep(.1,.34,a1.b); vec3 soil = mix(g1, g2, smoothstep(.3,.62,a1.r*.6+a2.r*.4+(a3.g-.5)*.25)); soil *= .78+a3.g*.45;
          vec3 stn = g3*(.62+a1.a*.6)*(.8+a3.g*.4); vec3 gc = mix(soil, stn, stoneM); gc = mix(gc, g1*.35, gPave*(1.-smoothstep(.0,.2,a1.b))*.8); gWet = gK.y*smoothstep(.43,.56,a2.r*.55+a1.r*.45); gc *= 1.-gWet*.55; gHot = gK.z*gPave*(1.-smoothstep(.0,.16,a1.b))*smoothstep(.42,.6,a2.r*.6+a1.r*.4); diffuseColor.rgb = gc;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95-stoneM*.2, .2, gWet*(1.-stoneM*.25));')
        .replace('#include <normal_fragment_maps>', 'vec3 nt = texture2D(tB, vW*.1).xyz*2.-1.; nt.xy += (texture2D(tB, vW*.31+.2).xy*2.-1.)*.35; nt.xy *= mix(.75, .1, gWet); if (gWet > .3) nt.xy += (texture2D(tB, vW*.2+vec2(uT*.06,uT*.04)).xy-.5)*.12; normal = normalize((viewMatrix*vec4(normalize(vec3(nt.x, max(nt.z,.2), nt.y)), 0.)).xyz);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += g4*gHot*(2.2+sin(uT*2.+vW.x+vW.y)*.8);'); };
    w.ground = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), gm); w.ground.receiveShadow = true; S.add(w.ground);
    // grass travels with the camera and bends away from feet
    if (L.grass) { const n = L.grass[0], P = [], K = [], I = []; for (let b = 0; b < 6; b++) { const a = b * 1.05 + rnd(-.3, .3), rx = Math.cos(a), rz = Math.sin(a), ox = rnd(-.16, .16), oz = rnd(-.16, .16), h = rnd(.6, 1.1), l = rnd(.1, .35), o = P.length / 3; for (const [u, k] of [[-1, 0], [1, 0], [-.7, .5], [.7, .5], [0, 1]]) { P.push(ox + rx * u * .042 - rz * l * k * k, h * k, oz + rz * u * .042 + rx * l * k * k); K.push(k); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('kk', new T.Float32BufferAttribute(K, 1)); g.setIndex(I); const F = new Float32Array(n * 4); for (let i = 0; i < n; i++) F.set([Math.random(), Math.random(), rnd(.55, 1.25), Math.random() * 6.3], i * 4); g.setAttribute('off', new T.InstancedBufferAttribute(F, 4)); g.instanceCount = n;
      const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, w.uni, { tA: { value: tA }, c1: col(L.grass[1]), c2: col(L.grass[2]), gP: { value: L.paved } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kk; attribute vec4 off; uniform float uT, gP; uniform vec3 uO, uP; uniform sampler2D tA; varying float vK, vR;')
          .replace('#include <begin_vertex>', `vec2 B = vec2(34., 38.), c0 = uO.xz - vec2(17., 25.); vec2 gp = mod(off.xy*B - c0, B) + c0; float big = texture2D(tA, gp*.0131+.37).r*.75+texture2D(tA, gp*.1).r*.25; float dens = 1.-smoothstep(.5-gP*.5, .66-gP*.5, big); dens *= smoothstep(.3, .55, texture2D(tA, gp*.04+.1).r+.12);
            float sz = off.z*dens*${(L.grass[3]).toFixed(2)}, ca = cos(off.w), sa = sin(off.w); vec3 transformed = vec3(position.x*ca-position.z*sa, position.y, position.x*sa+position.z*ca)*vec3(.6+sz*.7, sz, .6+sz*.7); float wd = sin(uT*1.6+gp.x*.35+gp.y*.22)+sin(uT*3.7+gp.x*1.1)*.35; transformed.xz += vec2(wd*.13, wd*.06)*kk*kk*sz; vec2 aw = gp-uP.xz; float dd = length(aw); float pu = smoothstep(1.3, .2, dd); transformed.xz += aw/max(dd,.01)*pu*.6*kk*sz; transformed.y *= 1.-pu*.55; transformed.xz += gp; if (sz < .12) transformed = vec3(0., -9., 0.); vK = kk; vR = off.z;`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK, vR; uniform vec3 c1, c2;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(c1, c2, vK*vK*.9+(vR-.9)*.3)*(.55+.45*vK);').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
      w.grass = new T.Mesh(g, m); w.grass.frustumCulled = false; w.grass.receiveShadow = true; S.add(w.grass); }
    // far away: sky, a huge sun or moon, mountains fading into mist. Only the camp view looks this far
    w.back = new T.Group(); S.add(w.back); const sky = new T.Mesh(new T.PlaneGeometry(420, 170), new T.MeshBasicMaterial({ fog: false, depthWrite: false, map: canvas(8, 512, (g, a, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, L.sky2); q.addColorStop(.55, L.sky); q.addColorStop(.86, L.fog); g.fillStyle = q; g.fillRect(0, 0, a, h); }) })); sky.position.set(0, 62, -120); w.back.add(sky);
    const sun = new T.Mesh(new T.CircleGeometry(17, 64), new T.MeshBasicMaterial({ color: new T.Color(L.sun).multiplyScalar(L.sunK), fog: false, depthWrite: false })); sun.position.set(7, 25, -112); w.back.add(sun); const halo = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshBasicMaterial({ map: this.gt, color: new T.Color(L.sun).multiplyScalar(.45), transparent: true, blending: T.AdditiveBlending, fog: false, depthWrite: false })); halo.position.set(7, 25, -111); w.back.add(halo);
    [[-104, 30, .55, 1], [-92, 21, .8, 5], [-80, 12, 1, 9]].forEach(([z, H, al, seed]) => { const m = new T.Mesh(new T.PlaneGeometry(330, 44), new T.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, map: canvas(2048, 300, (g, W, h) => { const top = x => { const v = x / W * 11 + seed, rg = q => 1 - Math.abs(Math.sin(q)); return h - (H / 44) * h * (.3 + .42 * rg(v * .9) * rg(v * .37 + seed) + .2 * rg(v * 2.3 + 1) + .07 * rg(v * 6.1) + .025 * Math.sin(v * 41)); }; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= W; x += 4) g.lineTo(x, top(x)); g.lineTo(W, h); const q = g.createLinearGradient(0, h - H / 44 * h * .9, 0, h * .97); q.addColorStop(0, L.hill); q.addColorStop(1, L.fog); g.globalAlpha = al; g.fillStyle = q; g.fill(); }) })); m.position.set(0, 21, z); w.back.add(m); }); w.back.children.forEach((m, i) => m.renderOrder = -20 + i);
    // shafts of light
    if (L.shaft) { w.shafts = new T.Group(); const g = new T.PlaneGeometry(1, 1), tex = canvas(64, 256, (g, a, h) => { for (let x = 0; x < a; x++) { const k = Math.sin(x / a * Math.PI) ** 1.6 * (.6 + .4 * Math.sin(x * .7)); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.25, `rgba(255,255,255,${k})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 1, h); } }); for (let i = 0; i < 7; i++) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, color: new T.Color(L.light).multiplyScalar(L.shaft), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); m.scale.set(rnd(1.5, 3.6), 26, 1); m.position.set(-13 + i * 4.4 + rnd(-1, 1), 8, -14 + rnd(-5, 8)); m.rotation.z = -.5; m.renderOrder = 9; w.shafts.add(m); } S.add(w.shafts); }
    // scenery: tall things ring the arena, low things stay where they can't hide a fight
    const spots = {}, put = (k, x, z, s) => (spots[k] ||= []).push([x, z, s, Math.random() * 6.3]), D = DRESS[st.id], one = a => a[Math.random() * a.length | 0];
    for (let i = 0; i < 150; i++) { const a = i / 150 * 6.283 + rnd(-.02, .02), r = ARENA + rnd(2, 13), x = Math.sin(a) * r, z = Math.cos(a) * r; put(z > ARENA * .45 ? one(D.low) : one(D.rim), x, z, rnd(.85, 1.3)); }
    for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (ARENA - 3); if (r > 5) put(one(D.mid), Math.sin(a) * r, Math.cos(a) * r, rnd(.6, 1)); }
    [[-7, -9, 1], [8.5, -10, 1.1], [-11, -13, 1.2], [12.5, -14, 1.2], [-5.5, -19, 1], [17, -11, 1], [-16, -8, 1.1], [6, -21, 1]].forEach(([x, z, s]) => put(one(D.rim), x, z, s)); [[-4.4, -2.6], [4.6, -3.2]].forEach(([x, z]) => put(D.low[st.id === 'castle' ? 0 : 1], x, z, .85));
    spots[D.mark] = [[0, -13, 1.35, 0], ...[1, 2, 3].map(i => [Math.sin(i * 1.571) * 31, -Math.cos(i * 1.571) * 31, 1.2, i * 1.571])]; const gl = [];
    for (const k in spots) { const c = new Crowd(S, withDetail(.7, () => PROPS[k](D.c)), spots[k].length); c.fire = k === 'brazier'; c.list = spots[k]; c.ph = []; for (const [x, z, s] of spots[k]) if (GLOWS[k]) gl.push([GLOWS[k], x, z, s]); w.crowds.push(c); }
    if (gl.length) { const g = new T.PlaneGeometry(1, 1), m = w.glow = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: this.gt, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), gl.length * 2); m.frustumCulled = false; m.renderOrder = 4; gl.forEach(([[c, y, r], x, z, s], i) => { _o.rotation.set(-Math.PI / 2, 0, 0); _o.position.set(x, .05, z); _o.scale.setScalar(r * 1.7 * s); _o.updateMatrix(); m.setMatrixAt(i * 2, _o.matrix); m.setColorAt(i * 2, _c.set(c).multiplyScalar(.75)); _o.rotation.set(-.75, 0, 0); _o.position.set(x, y * s, z + .3); _o.scale.setScalar(r * .62 * s); _o.updateMatrix(); m.setMatrixAt(i * 2 + 1, _o.matrix); m.setColorAt(i * 2 + 1, _c.multiplyScalar(.9)); }); S.add(m); }
    w.rocks = Object.entries(spots).filter(([k]) => !['bush', 'path'].includes(k)).flatMap(([, v]) => v).filter(([x, z]) => Math.hypot(x, z) < ARENA).map(([x, z, s]) => [x, z, s * .8]);
    // weather runs entirely on the graphics chip
    const kind = L.weather, n = { leaf: 130, rain: 620, snow: 520, ember: 300 }[kind], pos = new Float32Array(n * 3).map(() => Math.random()), vel = { leaf: [1.6, -1.5, .6], rain: [-2, -26, 0], snow: [1, -2.6, .4], ember: [.9, 2.3, -.4] }[kind];
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3));
    w.rain = new T.Points(rg, new T.ShaderMaterial({ ...premul, uniforms: { uT: { value: 0 }, uO: { value: new T.Vector3() }, uV: { value: new T.Vector3(...vel) }, uC: { value: new T.Color(L.wcol) }, uK: this.uScale, uM: { value: { leaf: 0, rain: 1, snow: 2, ember: 3 }[kind] } },
      vertexShader: `uniform float uT,uK,uM; uniform vec3 uO,uV; varying float vS,vR; void main(){ vec3 B=vec3(44.,18.,44.); vec3 p=position*B+uV*uT*(.7+position.y*.6); vS=position.x*40.+uT*3.; vR=position.z; if(uM!=1.) p.x+=sin(uT*1.7+position.z*30.)*.9; vec3 o=uO+vec3(-22.,0.,-28.); p=mod(p-o,B)+o; p.y=mod(p.y,18.); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(uM>.5&&uM<1.5?200.:uK*.022,(uM<.5?.17:uM<1.5?.95:uM<2.5?.13:.12)*(.6+position.x*.8)*uK/-q.z); }`,
      fragmentShader: `uniform vec3 uC; uniform float uM; varying float vS,vR; void main(){ vec2 q=gl_PointCoord-.5; if(uM<.5){ float c=cos(vS),s=sin(vS); q=mat2(c,-s,s,c)*q; q.y*=2.6+sin(vS*1.3); if(length(q)>.46) discard; vec3 k=mix(uC, uC*vec3(1.5,2.6,.6), vR)*(.55+.6*abs(sin(vS*1.3))); gl_FragColor=vec4(k,1.); } else if(uM<1.5){ float x=abs(q.x+q.y*.07); if(x>.014) discard; float a=.32*(1.-abs(q.y)*2.); gl_FragColor=vec4(uC*a,a*.5); } else { float r=length(q)*2.; if(r>1.) discard; float a=uM<2.5 ? smoothstep(1.,.3,r)*.9 : pow(1.-r,1.5)*(.6+.4*sin(vS*4.)); gl_FragColor=uM<2.5 ? vec4(uC*a,a) : vec4(uC*a*7.,a*.3); } }` }));
    w.rain.frustumCulled = false; w.rain.renderOrder = 8; S.add(w.rain);
  }
  mood() {}
}
const _c = new T.Color(), _o = new T.Object3D(), _m = new T.Matrix4();
