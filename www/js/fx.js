// Sword light, sparks and warnings on the ground.
import * as T from 'three';
import { PICS } from './actors.js';
import { yard } from './yard.js';
import { garden } from './kit.js';
import { World } from './world.js';

const NOISE = `
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
`;
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
// full-strength version of a colour, so light keeps its hue; whites stay white
const _h = {}, vivid = (c, to) => { to.set(c).getHSL(_h, T.SRGBColorSpace); return _h.s > .2 && _h.l < .93 ? to.setHSL(_h.h, Math.min(1, _h.s * 1.25), Math.min(_h.l, .56), T.SRGBColorSpace) : to; };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- the white crescent of the picture: it sweeps across, then dries out along its own streaks ---------- */
const arcGeo = new T.PlaneGeometry(1, 1, 40, 1);
const arcMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  uniforms: { uA: { value: 2 }, uR: { value: new T.Vector2(1, 3) }, uP: { value: 0 }, uC: { value: new T.Color() }, uDir: { value: 1 }, uS: { value: 0 }, tS: { value: PICS.slash } },
  vertexShader: `uniform float uA,uDir,uP; uniform vec2 uR; varying vec2 vU; varying float vN; void main(){ vU = uv; float a=(uv.x-.5)*uA*uDir; float r=mix(uR.x,uR.y,uv.y)*mix(1., .55+.45*(1.-pow(1.-min(1.,uP*1.7),3.)), step(6.2,uA)); vec4 v = modelViewMatrix*vec4(sin(a)*r, 0., cos(a)*r, 1.); vN = smoothstep(1.4, 4.2, -v.z); gl_Position = projectionMatrix*v; }`,
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  fragmentShader: NOISE + `uniform float uP,uS,uA; uniform vec3 uC; uniform sampler2D tS; varying vec2 vU; varying float vN; void main(){
    float ring = step(6.2, uA), x = vU.x, head = mix((1.-pow(1.-uP,2.2))*1.3, 1.4, ring), tail = uP*uP*1.35-.3; if (x > head) discard;
    float at = mix(x, .36+.28*abs(fract(x*2.+uS)*2.-1.), ring); // a whole circle has no thin ends
    float t = texture2D(tS, vec2(at, vU.y*.985)).r, st = n2(vec2(x*7.+uS, vU.y*46.+uS)), dry = smoothstep(uP*1.15-.45, uP*1.15, t*.65+st*.5);
    float f = smoothstep(tail, tail+.5, mix(x, 1., ring))*smoothstep(head, head-.07, x)*(1.-smoothstep(mix(.55,.3,ring),1.,uP))*dry*mix(1., .72, ring)*vN; if (f*t < .004) discard;
    float white = smoothstep(.5,.95,t)*mix(.75, .5, ring) + smoothstep(head-.2, head, x)*t*.5, pale = min(uC.r, min(uC.g, uC.b));
    gl_FragColor = vec4((mix(uC*mix(2.6,1.5,pale), vec3(2.), clamp(white,0.,1.))*t)*f, clamp(t*1.1,0.,1.)*f*.6); }` });
/* ---------- a straight stroke for the perfect slash, aiming and warnings ---------- */
const flat = new T.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
const lineMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  uniforms: { uP: { value: 0 }, uC: { value: new T.Color('#fff') }, uS: { value: 0 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uP,uS; uniform vec3 uC; varying vec2 vU; void main(){ float d=abs(vU.x-.5)*2., t=pow(sin(3.1416*clamp(vU.y,0.,1.)),.5), w=t*(1.-uP*uP)*.42; if (w<.004) discard; if (vU.y > uP*9.) discard;
    float core=smoothstep(w*.5,w*.12,d), halo=exp(-d*d/(w*w+.002)*1.1)*t, st=n2(vec2(vU.x*30.+uS, vU.y*7.)); float f=1.-smoothstep(.5,1.,uP); float pale=min(uC.r,min(uC.g,uC.b)); vec3 c=(vec3(1.)*core*1.7 + uC*(core*1.4+halo*(1.1+st)*mix(1.7,.8,pale)))*f; gl_FragColor=vec4(c, clamp(core+halo*.35,0.,1.)*f*.6); }` });
const zoneMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { uP: { value: 0 }, uRect: { value: 0 }, uC: { value: new T.Color('#d3222a') }, uAsp: { value: 1 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uP,uRect,uAsp; uniform vec3 uC; varying vec2 vU; void main(){ vec2 q=vU-.5; float rim, in1, fr; 
    if(uRect>.5){ vec2 e=.5-abs(q); float b=min(e.x, e.y*uAsp); rim=smoothstep(.05,.0,b)+smoothstep(.022,.012,b)*1.6; in1=step(vU.y,uP); fr=smoothstep(.05,.0,abs(vU.y-uP)); }
    else { float r=length(q)*2.; if(r>1.) discard; rim=smoothstep(.86,1.,r)*.8+smoothstep(.955,.975,r)*1.6; in1=step(r,uP); fr=smoothstep(.07,.0,abs(r-uP)); }
    float n=n2(vU*16.); float a=.13+in1*.2+rim*.4+fr*.45; vec3 c=uC*(.8+in1*.55*(.6+n)+rim*1.7+fr*2.6); c=mix(c, vec3(3.,1.8,1.), smoothstep(.92,1.,uP)*.6); gl_FragColor=vec4(c, clamp(a,0.,.95)); }` });
const premul = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const glowTex = () => canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(.6, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.camp = true; this.few = 1; this.flashK = 1; this.air = true; garden(); yard();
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
    const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['col', 3], ['dat', 3], ['vel', 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * n), n).setUsage(T.DynamicDrawUsage));
    this.uScale = World.scale;
    this.pts = new T.Points(g, new T.ShaderMaterial({ ...premul, uniforms: { uK: this.uScale },
      vertexShader: `attribute vec3 col, vel, dat; varying vec3 vC; varying float vA, vS, vK; varying vec2 vD; uniform float uK; void main(){ vC=col; vA=dat.y; vK=dat.z; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; vec3 v=mat3(modelViewMatrix)*vel; float sp=length(v.xy); float lum=max(col.r,max(col.g,col.b)); vS = lum<.06 ? 0. : clamp(sp*.22,0.,1.); vD=normalize(v.xy+vec2(1e-4,0.)); gl_PointSize=dat.y>0.? dat.x*uK/-p.z*(vK>0. ? 1.7-dat.y*.8 : lum<.06 ? 3.2-dat.y*1.6 : 1.+vS*2.2) : 0.; }`,
      fragmentShader: NOISE + `varying vec3 vC; varying float vA, vS, vK; varying vec2 vD; void main(){ if(vA<=0.) discard; vec2 q=(gl_PointCoord-.5)*2.; q.y=-q.y;
        if(vK>0.){ q.y+=.62; float r=length(q*vec2(1.,1.+step(q.y,0.)*2.)), th=atan(q.x,q.y+.12), sp=n2(vec2(th*7.+vK*91., vK*37.)), ry=mix(.35,1.25,sp*sp)*(.6+.4*cos(th)), a=smoothstep(ry,ry*.15,r)*(.35+.65*n2(vec2(th*22.+vK*50., r*5.-vA*2.)))*smoothstep(0.,.3,vA)*.62; gl_FragColor=vec4(vC*a,a); return; } float l=max(vC.r,max(vC.g,vC.b)); if(l<.06){ float r=length(q); float a=smoothstep(1.,.1,r)*vA*.42; gl_FragColor=vec4(vC*a,a); return; }
        vec2 e=vec2(dot(q,vD), dot(q,vec2(-vD.y,vD.x))); e.y*=1.+vS*7.; float r=length(e); if(r>1.) discard; float a=pow(1.-r,1.6)*min(1.,vA*2.2); gl_FragColor=vec4(vC*a*3.4 + vec3(1.)*pow(1.-r,6.)*a*3., a*.35); }` }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 7; scene.add(this.pts);
    this.world = null; this.lamp = new T.PointLight('#ffd9a0', 0, 14, 1.6); this.flash = new T.PointLight('#fff', 0, 13, 1.5); scene.add(this.lamp, this.flash); this.fl = 0; this.span = [60, 60, 8]; this.gt = glowTex();
    this.aura = new T.Mesh(flat, new T.ShaderMaterial({ ...premul, uniforms: { uC: { value: new T.Color('#ffd9a0') }, uT: { value: 0 }, uF: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vU; uniform vec3 uC; uniform float uT,uF; void main(){ vec2 q=(vU-.5)*2.; float r=length(q); if(r>1.) discard; float ring=smoothstep(.03,.0,abs(r-.72))*.8, dash=smoothstep(.02,.0,abs(r-.84))*step(.45,fract(atan(q.x,q.y)*3.8197/2.+uT*.25))*.7, full=uF*smoothstep(.15,.0,abs(r-.74))*.26; float a=ring+dash+full; gl_FragColor=vec4(uC*a*(.7+uF*1.6), a*.25); }` })); this.aura.renderOrder = 3; this.aura.visible = false; scene.add(this.aura);
  }
  pool(n, f) { return Array.from({ length: n }, () => { const m = f(); m.visible = false; m.frustumCulled = false; m.userData = { t: 0, d: 1 }; this.scene.add(m); return m; }); }
  take(p) { return p.find(m => !m.visible) || p.reduce((a, b) => (a.userData.t / a.userData.d > b.userData.t / b.userData.d ? a : b)); }
  light(x, y, z, col, k = 30) { this.flash.position.set(x, y, z); this.flash.color.set(col); this.fl = Math.max(this.fl, k * this.flashK); }
  arc(x, z, ang, { arc = 2.4, r0 = .8, r1 = 3, col = '#fff', dir = 1, d = .24, y = 1, tilt = 0, vx = 0, vz = 0, delay = 0, lamp = 26 } = {}) {
    const m = this.take(this.arcs), u = m.material.uniforms; m.visible = true; m.position.set(x, y, z); m.rotation.set(tilt, ang, tilt * .6, 'YXZ');
    u.uA.value = arc; u.uR.value.set(r0, r1); vivid(col, u.uC.value); u.uDir.value = dir; u.uP.value = 0; u.uS.value = Math.random() * 50; m.userData = { t: -delay, d, vx, vz }; if (!vx) this.light(x + Math.sin(ang) * r1 * .5, 1.6, z + Math.cos(ang) * r1 * .5, col, lamp); return m;
  }
  line(x, z, ang, len, w, { col = '#d3222a', d = .4, y = 1, delay = 0 } = {}) {
    const m = this.take(this.lines), u = m.material.uniforms; m.visible = delay <= 0; m.position.set(x + Math.sin(ang) * len / 2, y, z + Math.cos(ang) * len / 2); m.rotation.set(0, ang, 0); m.scale.set(w, 1, len); vivid(col, u.uC.value); u.uP.value = 0; u.uS.value = Math.random() * 60; m.userData = { t: -delay, d }; if (delay > 0) m.visible = true; return m;
  }
  zone(x, z, o) {
    const m = this.zones.find(m => !m.visible); if (!m) return null; const u = m.material.uniforms, rect = o.len ? 1 : 0; m.visible = true; u.uRect.value = rect; u.uP.value = 0; u.uAsp.value = rect ? o.len / o.w : 1; u.uC.value.set(o.col || '#d3222a');
    if (rect) { m.position.set(x + Math.sin(o.ang) * o.len / 2, .06, z + Math.cos(o.ang) * o.len / 2); m.rotation.set(0, o.ang + Math.PI, 0); m.scale.set(o.w, 1, o.len); } else { m.position.set(x, .06, z); m.rotation.set(0, 0, 0); m.scale.set(o.r * 2, 1, o.r * 2); }
    return m;
  }
  bolt(x, z) { const m = this.take(this.bolts); m.visible = true; m.position.set(x, 7.4, z); m.scale.x = Math.random() < .5 ? -1 : 1; m.userData = { t: 0, d: .2 }; this.burst(x, .4, z, 7, '#ffe14d', 6, .22); }
  puff(x, y, z, vx, vy, vz, col, size, life, grav = 14) { const p = this.P[this.pi = (this.pi + 1) % this.N]; Object.assign(p, { x, y, z, vx, vy, vz, size, t: life, life, grav, k: 0 }); _c.set(col); p.r = _c.r; p.g = _c.g; p.b = _c.b; }
  burst(x, y, z, n, col, v = 6, size = .22, grav = 14) { n = Math.ceil(n * this.few); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = rnd(.3, 1) * v; this.puff(x, y, z, Math.cos(a) * s, rnd(.2, 1) * v * .9, Math.sin(a) * s, col, size * rnd(.5, 1.3), rnd(.25, .65), grav); } }
  // what the feet throw up, like under the samurai in the picture
  dust(x, z, s = 1, n = 1) { if (this.few < .5) n = Math.min(n, 1); for (let i = 0; i < n; i++) { this.puff(x + rnd(-.25, .25) * s, .32 * s, z + rnd(-.2, .2) * s, 0, 0, 0, this.soil || '#a08c74', .95 * s * rnd(.8, 1.2), rnd(.3, .5), 0); this.P[this.pi].k = Math.random() * .98 + .01; } }
  blot(x, z, s, col = '#17110f') { const i = this.stainN++ % 150; _o.position.set(x, .02 + (i % 50) * .0006, z); _o.rotation.set(0, Math.random() * 6.3, 0); _o.scale.set(s, 1, s * rnd(.7, 1.2)); _o.updateMatrix(); this.stain.setMatrixAt(i, _o.matrix); this.stain.setColorAt(i, _c.set(col)); this.stain.count = Math.min(150, this.stainN); this.stain.instanceMatrix.needsUpdate = this.stain.instanceColor.needsUpdate = true; }
  clear() { for (const p of [this.arcs, this.lines, this.zones, this.bolts]) p.forEach(m => m.visible = false); this.stainN = 0; this.stain.count = 0; this.P.forEach(p => p.t = 0); }
  update(dt, cam, focus) {
    this.t += dt; this.fl *= Math.exp(-dt * 13); this.flash.intensity = this.fl;
    for (const [p, f] of [[this.arcs, 1], [this.lines, 1], [this.bolts, 0]]) for (const m of p) if (m.visible) { const u = m.userData; u.t += dt; if (u.t >= u.d) m.visible = false; else if (f) m.material.uniforms.uP.value = Math.max(0, u.t / u.d); else m.material.opacity = 1 - (u.t / u.d) ** 3; if (u.vx || u.vz) { m.position.x += u.vx * dt; m.position.z += u.vz * dt; } }
    const a = this.pts.geometry.attributes; this.P.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.grav > 0) { p.y = .05; p.vx *= .8; p.vz *= .8; p.vy = 0; } a.position.setXYZ(i, p.x, p.y, p.z); a.col.setXYZ(i, p.r, p.g, p.b); } if (p.t > 0) a.vel.setXYZ(i, p.vx, p.vy, p.vz); a.dat.setXYZ(i, p.size || 0, p.t > 0 ? p.t / p.life : 0, p.k || 0); }); a.vel.needsUpdate = a.position.needsUpdate = a.col.needsUpdate = a.dat.needsUpdate = true;
    if (this.world) { this.world.rain.visible = this.air; this.world.update(dt, focus, this.camp, this.span); }
  }
  // soft blobs stand in when real shadows are off
  shadows(list) { let i = 0; for (const [x, z, r] of list) { if (i >= 420) break; _m.makeScale(r * 2.3, 1, r * 1.7); _m.setPosition(x + r * .35, .035, z + r * .1); this.shade.setMatrixAt(i++, _m); } this.shade.count = i; this.shade.instanceMatrix.needsUpdate = true; }

  setWorld(st, r) {
    if (this.world?.id === st.id) return; this.world?.dispose(); this.world = new World(this.scene, st, r, this.gt); this.soil = '#' + new T.Color(st.look.g1).lerp(new T.Color('#d8c4a6'), .55).getHexString();
  }
  mood() {}
}
const _c = new T.Color(), _o = new T.Object3D(), _m = new T.Matrix4();
