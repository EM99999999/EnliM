// Brush strokes, ink, weather and scenery.
import * as T from 'three';
import { Crowd, PROPS, DRESS } from './models.js';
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
  fragmentShader: NOISE + `uniform float uP,uS; uniform vec3 uC,uI; varying vec2 vU; void main(){
    float head = uP*1.7, tail = uP*2.1-1.05; float x=vU.x;
    float w = pow(sin(3.1416*clamp(x,0.,1.)), .55); float band = smoothstep(1.-w*.95, 1.-w*.8, vU.y);
    float st = n2(vec2(x*7.+uS, vU.y*26.+uS)); float dry = smoothstep(tail-.15, tail+.45, x);
    float a = band*step(x, head)*smoothstep(.0,.35, dry*1.2 - st*(.35+uP*.6)); if(a<.02) discard;
    float edge = smoothstep(.93,.99,vU.y) + smoothstep(.16,.0, vU.y-(1.-w*.86));
    vec3 c = mix(mix(uC, vec3(1.), smoothstep(.55,.9,vU.y)*.85), uI, clamp(edge,0.,1.));
    gl_FragColor = vec4(c, a*(1.-smoothstep(.75,1.,uP))); }` });
/* ---------- a straight stroke for the perfect slash, aiming and warnings ---------- */
const flat = new T.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
const lineMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
  uniforms: { uP: { value: 0 }, uC: { value: new T.Color('#fff') }, uS: { value: 0 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uP,uS; uniform vec3 uC; varying vec2 vU; void main(){ float d=abs(vU.x-.5)*2.; float t=pow(sin(3.1416*clamp(vU.y,0.,1.)),.4); float w=t*(1.-uP*uP);
    float st=n2(vec2(vU.x*18.+uS, vU.y*5.)); float a=smoothstep(w, w*.75, d+st*.25*uP); if(a<.02||w<.01) discard; vec3 c=mix(vec3(1.), uC, smoothstep(.25,.6,d/max(w,.01))); gl_FragColor=vec4(mix(c,vec3(.06,.03,.03),smoothstep(.8,.95,d/max(w,.01))),a); }` });
const zoneMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { uP: { value: 0 }, uRect: { value: 0 }, uC: { value: new T.Color('#d3222a') }, uAsp: { value: 1 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uP,uRect,uAsp; uniform vec3 uC; varying vec2 vU; void main(){ vec2 q=vU-.5; float a;
    if(uRect>.5){ vec2 e=.5-abs(q); float b=min(e.x, e.y*uAsp); float rim=smoothstep(.07,.03,b); a=max(rim*.95, step(vU.y,uP)*.42+.16); }
    else { float r=length(q)*2.; if(r>1.) discard; float rim=smoothstep(.9,.95,r); a=max(rim*.95, step(r,uP)*.42+.16); }
    a*=.82+.3*n2(vU*22.); gl_FragColor=vec4(mix(uC, vec3(1.,.85,.7), smoothstep(.9,1.,uP)*.6), a); }` });

export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0;
    this.arcs = this.pool(36, () => new T.Mesh(arcGeo, arcMat())); this.lines = this.pool(26, () => new T.Mesh(flat, lineMat())); this.zones = this.pool(34, () => new T.Mesh(flat, zoneMat()));
    this.zones.forEach(m => m.renderOrder = 1); this.arcs.forEach(m => m.renderOrder = 5); this.lines.forEach(m => m.renderOrder = 6);
    const bolt = canvas(64, 512, (g, w, h) => { for (const [lw, c] of [[20, 'rgba(20,14,30,.9)'], [11, '#ffe14d'], [5, '#fff']]) { g.beginPath(); g.moveTo(32, 0); [9, -12, 14, -9, 12, -14, 6, 0].forEach((x, i) => g.lineTo(32 + x, (i + 1) * h / 8)); g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } });
    this.bolts = this.pool(14, () => new T.Mesh(new T.PlaneGeometry(1.6, 15), new T.MeshBasicMaterial({ map: bolt, transparent: true, depthWrite: false, fog: false })));
    // ink stains stay on the ground until newer ones replace them
    const splat = canvas(256, 256, g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 52 + Math.sin(a * 5) * 13 + Math.sin(a * 11 + 1) * 11; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 62 + (i * 37) % 58; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + i % 6 * 1.8, 2 + i % 4, a, 0, 7); g.fill(); } });
    this.stain = new T.InstancedMesh(flat, new T.MeshBasicMaterial({ map: splat, transparent: true, depthWrite: false, opacity: .8 }), 150); this.stain.frustumCulled = false; this.stainN = 0; this.stain.count = 0; scene.add(this.stain);
    this.stain.setColorAt(0, new T.Color('#000'));
    const sh = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(.7, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    this.shade = new T.InstancedMesh(flat, new T.MeshBasicMaterial({ map: sh, color: '#0d0a10', transparent: true, opacity: .38, depthWrite: false }), 420); this.shade.frustumCulled = false; this.shade.renderOrder = 2; scene.add(this.shade);
    // particles
    const N = this.N = 700; this.P = Array.from({ length: N }, () => ({ t: 0 })); this.pi = 0;
    const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['col', 3], ['dat', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * n), n).setUsage(T.DynamicDrawUsage));
    this.uScale = { value: 400 };
    this.pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: this.uScale },
      vertexShader: `attribute vec3 col; attribute vec2 dat; varying vec3 vC; varying float vA; uniform float uK; void main(){ vC=col; vA=dat.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=dat.y>0.? dat.x*uK/-p.z : 0.; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.||vA<=0.) discard; gl_FragColor=vec4(r>.72? vC*.35 : vC, min(1.,vA*2.)); }` }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 7; scene.add(this.pts);
    this.world = null;
  }
  pool(n, f) { return Array.from({ length: n }, () => { const m = f(); m.visible = false; m.frustumCulled = false; m.userData = { t: 0, d: 1 }; this.scene.add(m); return m; }); }
  take(p) { return p.find(m => !m.visible) || p.reduce((a, b) => (a.userData.t / a.userData.d > b.userData.t / b.userData.d ? a : b)); }
  arc(x, z, ang, { arc = 2.4, r0 = .8, r1 = 3, col = '#fff', dir = 1, d = .24, y = 1, tilt = 0, vx = 0, vz = 0, delay = 0 } = {}) {
    const m = this.take(this.arcs), u = m.material.uniforms; m.visible = true; m.position.set(x, y, z); m.rotation.set(tilt, ang, tilt * .6, 'YXZ');
    u.uA.value = arc; u.uR.value.set(r0, r1); u.uC.value.set(col); u.uDir.value = dir; u.uP.value = 0; u.uS.value = Math.random() * 50; m.userData = { t: -delay, d, vx, vz }; return m;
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
    this.t += dt;
    for (const [p, f] of [[this.arcs, 1], [this.lines, 1], [this.bolts, 0]]) for (const m of p) if (m.visible) { const u = m.userData; u.t += dt; if (u.t >= u.d) m.visible = false; else if (f) m.material.uniforms.uP.value = Math.max(0, u.t / u.d); else m.material.opacity = 1 - (u.t / u.d) ** 3; if (u.vx || u.vz) { m.position.x += u.vx * dt; m.position.z += u.vz * dt; } }
    const a = this.pts.geometry.attributes; this.P.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.grav > 0) { p.y = .05; p.vx *= .8; p.vz *= .8; p.vy = 0; } a.position.setXYZ(i, p.x, p.y, p.z); a.col.setXYZ(i, p.r, p.g, p.b); } a.dat.setXY(i, p.size || 0, p.t > 0 ? p.t / p.life : 0); }); a.position.needsUpdate = a.col.needsUpdate = a.dat.needsUpdate = true;
    if (this.world) { const w = this.world, u = w.rain.material.uniforms; u.uT.value += dt; u.uO.value.copy(focus); w.sway += dt; let i = 0; for (const c of w.crowds) { const f = c.fx.array; for (let k = 0; k < c.n; k++) f[k * 4] = Math.sin(w.sway * 1.1 + i++ * 1.7) * .9 + (c.fire ? w.sway * 9 : 0); c.fx.needsUpdate = true; } }
  }
  shadows(list) { let i = 0; for (const [x, z, r] of list) { if (i >= 420) break; _m.makeScale(r * 2.3, 1, r * 1.7); _m.setPosition(x + r * .35, .035, z + r * .1); this.shade.setMatrixAt(i++, _m); } this.shade.count = i; this.shade.instanceMatrix.needsUpdate = true; }

  /* ---------- build a stage ---------- */
  setWorld(st) {
    if (this.world?.id === st.id) return; const S = this.scene, L = st.look;
    if (this.world) { const w = this.world; w.crowds.forEach(c => c.dispose(S)); for (const m of [w.ground, w.rain, w.back]) { S.remove(m); m.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); } }
    const w = this.world = { id: st.id, crowds: [], sway: 0 };
    S.background = new T.Color(L.fog); S.fog = new T.Fog(L.fog, 26, 58);
    // painted ground
    const tex = canvas(1024, 1024, (g, W) => {
      g.fillStyle = L.ground; g.fillRect(0, 0, W, W); const wrap = f => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
      for (let i = 0; i < 34; i++) { const x = rnd(0, W), y = rnd(0, W), r = rnd(50, 210), a = rnd(.05, .17); wrap(() => { const q = g.createRadialGradient(x, y, r * .15, x, y, r); q.addColorStop(0, L.wash); q.addColorStop(.75, L.wash); q.addColorStop(1, 'transparent'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }); }
      g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = rnd(0, W), y = rnd(0, W), l = rnd(40, 170), b = rnd(-14, 14), lw = rnd(1.5, 7), a = rnd(.08, .3); wrap(() => { g.globalAlpha = a; g.strokeStyle = L.ink; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + b, x + l, y + b * .3); g.stroke(); }); }
      for (let i = 0; i < 260; i++) { const x = rnd(0, W), y = rnd(0, W), r = rnd(.8, 3.4), a = rnd(.1, .4); wrap(() => { g.globalAlpha = a; g.fillStyle = i % 9 ? L.ink : L.wcol; g.beginPath(); g.ellipse(x, y, r * 1.6, r, i, 0, 7); g.fill(); }); }
    }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(10, 10); tex.anisotropy = 4;
    w.ground = new T.Mesh(new T.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex })); S.add(w.ground);
    // far away: sun, and mountains painted in washes
    w.back = new T.Group(); S.add(w.back);
    const sun = new T.Mesh(new T.CircleGeometry(15, 60), new T.MeshBasicMaterial({ map: canvas(512, 512, g => { g.fillStyle = L.sun; g.fillRect(0, 0, 512, 512); g.globalAlpha = .22; g.fillStyle = L.sky; for (let i = 0; i < 46; i++) g.fillRect(rnd(-90, 300), 270 + i * 5.4 + rnd(-3, 3), rnd(90, 420), rnd(1, 4.5)); }), fog: false })); sun.position.set(5, 15, -78); w.back.add(sun);
    const skyM = new T.Mesh(new T.PlaneGeometry(320, 120), new T.MeshBasicMaterial({ fog: false, map: canvas(8, 256, (g, a, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, L.sky); q.addColorStop(1, L.fog); g.fillStyle = q; g.fillRect(0, 0, a, h); }) })); skyM.position.set(0, 50, -90); w.back.add(skyM);
    [[-72, 21, .5, 1], [-66, 14, .75, 5], [-59, 8, .95, 9]].forEach(([z, H, al, seed]) => {
      const m = new T.Mesh(new T.PlaneGeometry(230, 34), new T.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, map: canvas(2048, 300, (g, W, h) => {
        const top = x => { const v = x / W * 9 + seed; return h - (H / 34) * h * (.45 + .4 * Math.abs(Math.sin(v * 1.3) * Math.cos(v * .7 + seed)) + .16 * Math.sin(v * 3.1) + .03 * Math.sin(v * 17)); };
        g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= W; x += 6) g.lineTo(x, top(x)); g.lineTo(W, h); const q = g.createLinearGradient(0, h - H / 34 * h, 0, h); q.addColorStop(0, L.hill); q.addColorStop(1, L.fog); g.globalAlpha = al; g.fillStyle = q; g.fill();
        g.globalAlpha = al * .7; g.strokeStyle = L.ink; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 6) g[x ? 'lineTo' : 'moveTo'](x, top(x)); g.stroke(); }) }));
      m.position.set(0, 15.5, z); w.back.add(m);
    });
    w.back.children.forEach((m, i) => m.renderOrder = -20 + [1, 0, 2, 3, 4][i]);
    // scenery: tall things ring the arena, low things stay where they can't hide a fight
    const spots = {}, put = (k, x, z, s) => (spots[k] ||= []).push([x, z, s, Math.random() * 6.3]), D = DRESS[st.id], one = a => a[Math.random() * a.length | 0];
    for (let i = 0; i < 150; i++) { const a = i / 150 * 6.283 + rnd(-.02, .02), r = ARENA + rnd(2, 13), x = Math.sin(a) * r, z = Math.cos(a) * r; put(z > ARENA * .55 ? one(D.low) : one(D.rim), x, z, rnd(.85, 1.35)); }
    for (let i = 0; i < 64; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (ARENA - 3); if (r > 4) put(one(D.mid), Math.sin(a) * r, Math.cos(a) * r, rnd(.6, 1)); }
    [[-7.5, -7, 1], [8.5, -9, 1.1], [-11, -13, 1.2], [12.5, -14, 1.2], [-5, -17, 1], [17, -11, 1]].forEach(([x, z, s]) => put(one(D.rim), x, z, s)); [[-3.4, -1.2], [3.6, -2.2], [2.7, 1.1], [-2.6, 1.9]].forEach(([x, z]) => put(D.mid[0], x, z, .8));
    spots[D.mark] = [[0, -24, 1.4, 0], ...[1, 2, 3].map(i => [Math.sin(i * 1.571) * 31, -Math.cos(i * 1.571) * 31, 1.2, i * 1.571])];
    for (const k in spots) { const c = new Crowd(S, PROPS[k](L.ink), spots[k].length, .04); c.fire = k === 'brazier'; c.begin(); for (const [x, z, s, r] of spots[k]) c.add(x, 0, z, r, s); c.end(); w.crowds.push(c); }
    w.rocks = Object.entries(spots).filter(([k]) => k !== 'grass').flatMap(([, v]) => v).filter(([x, z]) => Math.hypot(x, z) < ARENA).map(([x, z, s]) => [x, z, s * .8]);
    // weather runs entirely on the graphics chip
    const kind = L.weather, n = { leaf: 110, rain: 520, snow: 420, ember: 260 }[kind], pos = new Float32Array(n * 3).map(() => Math.random()), vel = { leaf: [1.6, -1.5, .6], rain: [-2, -26, 0], snow: [1, -2.6, .4], ember: [.9, 2.3, -.4] }[kind];
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3));
    w.rain = new T.Points(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uO: { value: new T.Vector3() }, uV: { value: new T.Vector3(...vel) }, uC: { value: new T.Color(L.wcol) }, uK: this.uScale, uM: { value: { leaf: 0, rain: 1, snow: 2, ember: 3 }[kind] } },
      vertexShader: `uniform float uT,uK,uM; uniform vec3 uO,uV; varying float vS; void main(){ vec3 B=vec3(44.,18.,40.); vec3 p=position*B+uV*uT*(.7+position.y*.6); vS=position.x*40.+uT*3.; if(uM!=1.) p.x+=sin(uT*1.7+position.z*30.)*.9; vec3 o=uO+vec3(-22.,0.,-24.); p=mod(p-o,B)+o; p.y=mod(p.y,18.); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=(uM<.5?.34:uM<1.5?.95:uM<2.5?.17:.15)*uK/-q.z; }`,
      fragmentShader: `uniform vec3 uC; uniform float uM; varying float vS; void main(){ vec2 q=gl_PointCoord-.5; float a=1.; if(uM<.5){ float c=cos(vS),s=sin(vS); q=mat2(c,-s,s,c)*q; q.y*=2.+sin(vS*1.3); if(length(q)>.46) discard; } else if(uM<1.5){ if(abs(q.x+q.y*.07)>.018) discard; a=.5; } else if(length(q)>.48) discard; gl_FragColor=vec4(uC,a); }` }));
    w.rain.frustumCulled = false; w.rain.renderOrder = 8; S.add(w.rain);
    this.base = { fog: new T.Color(L.fog), ground: new T.Color('#fff') };
  }
  // k from 0 to 1 turns the world black and red for the big moments
  mood(k, dark = '#2a0508', tint = '#7a1016') { if (!this.world) return; this.scene.background.copy(this.base.fog).lerp(_c.set(dark), k); this.scene.fog.color.copy(this.scene.background); this.world.ground.material.color.copy(this.base.ground).lerp(_c.set(tint), k); this.world.back.visible = k < .5; }
}
const _c = new T.Color(), _o = new T.Object3D(), _m = new T.Matrix4();
