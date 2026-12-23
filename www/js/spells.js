// What enemies and bosses throw, drop and leave on the ground: its rules and its looks. Every map brings its own kinds.
import * as T from 'three';
import { Crowd, G, mir, withDetail } from './actors.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), HOT = [.5, 0, 3.2], SOFT = [.5, 0, 1.5], ICE = [.12, .1, .55];
export const eyes = (c, x, y, z, r = .05) => mir(s => [[G.ball(r, 8, 6), c, [.4, 0, 5], null, [x * s, y, z], [0, 0, .5 * s], [1.6, .75, .7]]]);
// the head of a fox made of flame
export const foxfire = (a = '#2f8cff', b = '#7fd0ff', w = '#e4f6ff') => [[G.ball(.3, 12, 9), a, [.5, 0, 1.7], null, [0, .32, 0], , [1, .92, .9]], [G.horn(.34, .15, -.5, 7), b, [.5, 0, 1.6], null, [0, .28, .16], [1.5, 0, 0], [1, 1, .7]], ...mir(s => [[G.horn(.5, .13, .35, 6), a, [.5, 0, 1.7], null, [.17 * s, .46, 0], [-.12, 0, -.34 * s], [1, 1, .55]], [G.horn(.34, .07, .35, 5), w, [.4, 0, 2.6], null, [.17 * s, .48, .045], [-.12, 0, -.34 * s], [1, 1, .5]]]), ...eyes('#ffffff', .12, .37, .25, .055)];
// a crystal with six sides and a point at both ends, along +z
const gem = (l, r, c, s, rx = 1.571, p = [0, 0, 0]) => [[new T.CylinderGeometry(0, r, l * .62, 6), c, s, null, [p[0], p[1] + Math.cos(rx) * l * .31, p[2] + Math.sin(rx) * l * .31], [rx, 0, 0]], [new T.CylinderGeometry(r, 0, l * .38, 6), c, s, null, [p[0], p[1] - Math.cos(rx) * l * .19, p[2] - Math.sin(rx) * l * .19], [rx, 0, 0]]];

/* parts: what flies, looking along +z. flame: [height, size] of a flame around it. r: how near it has to come. chill: seconds of slowness. spin: turns while it flies */
// a sickle lying flat, its edge forward. R: how wide, w: how thick in the middle, arc: how far round
const crescent = (R, w, arc, h = .07) => { const N = 14, P = [], I = []; for (let i = 0; i <= N; i++) { const t = (i / N - .5) * arc, k = Math.cos(t / arc * Math.PI) ** .7, s = Math.sin(t), c = Math.cos(t), m = R - w * k * .45; P.push(s * R, 0, c * R - R * .55, s * m, h * k, c * m - R * .55, s * (R - w * k), 0, c * (R - w * k) - R * .55, s * m, -h * k, c * m - R * .55); } for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
export const SHOT = {
  fire: { parts: f => [[G.ball(.17, 10, 8), f[0], [.5, 0, 2.4]], [G.ball(.1, 8, 6), f[1], [.5, 0, 3], null, [0, .08, 0]]], flame: [-.3, .72] },
  spirit: { parts: () => foxfire(), flame: [-.18, 1], y: .7, r: .75, size: 1.15 },
  ice: { parts: () => gem(1.25, .17, '#5cb4f4', ICE).concat(gem(.6, .1, '#e4f6ff', [.2, 0, .8], 1.571, [.17, .05, -.35]), gem(.6, .1, '#e4f6ff', [.2, 0, .8], 1.571, [-.17, -.05, -.35])), chill: 1.4 },
  web: { parts: () => [[G.ball(.26, 12, 9), '#f4f2ff', [.7, 0, .5]], ...[0, 1, 2].map(i => [G.ring(.29, .02, 6.28, 14), '#cfc6ff', SOFT, null, , [i * 1.05, i * 2, 0]]), ...[0, 1, 2, 3].map(i => [G.horn(.7, .03, .5, 4), '#ffffff', [.7, 0, .5], null, [0, 0, -.1], [-1.9, 0, i * 1.571]])], chill: 1.8, spin: 5 },
  venom: { parts: () => [[G.ball(.23, 10, 8), '#8cff2a', [.2, 0, 1.5], null, , , [1, 1, 1.25]], [G.ball(.15, 8, 6), '#c8ff5a', [.2, 0, 1.9], null, [.05, .08, -.3]], [G.ball(.1, 8, 6), '#8cff2a', [.2, 0, 1.5], null, [-.05, .02, -.55]]], poison: 1 },
  acid: { parts: () => [[G.ball(.23, 10, 8), '#c04cff', [.2, 0, 1.5], null, , , [1, 1, 1.25]], [G.ball(.15, 8, 6), '#f08cff', [.2, 0, 1.9], null, [.05, .08, -.3]], [G.ball(.1, 8, 6), '#c04cff', [.2, 0, 1.5], null, [-.05, .02, -.55]]], poison: 1 },
  dark: { parts: () => [[G.ball(.25, 14, 10), '#12031e', [.25, .2, .05]], [G.ball(.3, 14, 8), '#c030ff', [.5, 0, 1.5], null, [0, -.09, 0], , [1, .55, 1]], ...[0, 1, 2, 3].flatMap(i => { const a = i * 1.571, S = Math.sin(a), C = Math.cos(a); return [[G.horn(.62, .1, 1.7, 6), i % 2 ? '#8a34ff' : '#ff5ae8', [.5, 0, 1.6], null, [S * .26, -.02, C * .26], [0, a, 1.571], [1, 1, .6]]]; })], flame: [-.22, .85], spin: 11 },
  ghost: { parts: () => [[G.ball(.27, 12, 9), '#b45cff', [.4, 0, 1.6], null, [0, .3, 0]], [G.horn(.8, .25, .5, 7), '#7a34e0', [.5, 0, 1.1], null, [0, .26, -.02], [-1.9, 0, 0]], ...eyes('#ffe6ff', .1, .34, .22, .055), [G.ball(.06, 8, 6), '#1a0526', [.6, 0, 0], null, [0, .2, .24], , [1, 1.5, .5]]], y: .7, r: .7, size: 1.2, flame: [-.1, .8] },
  blade: { parts: () => [0, 1, 2].map(i => [G.horn(.85, .16, 1.5, 5), i ? '#a05cff' : '#ff4a8a', [.3, .2, 1.4], null, [Math.sin(i * 2.094) * .06, 0, Math.cos(i * 2.094) * .06], [1.571, i * 2.094, 0], [1, 1, .45]]), spin: 14, size: 1.25, r: .85 },
  slash: { parts: f => [[crescent(1.05, .62, 2.5), f[0], [.4, 0, 1.7]], [crescent(1.0, .24, 2.2, .1), f[1], [.4, 0, 2.6]]], y: .9, r: 1.05, flame: [-.45, 1.05] },
  rock: { parts: f => [[new T.IcosahedronGeometry(.26, 0), '#2a1a18', [.8, 0, 0]], [G.ball(.2, 8, 6), f[0], [.6, 0, 2.4], null, [0, -.05, .1]]], flame: [-.3, .95], spin: 3 },
};
/* what grows out of the ground for a moment. Tip up, about one unit tall */
export const SPIKE = {
  ice: () => [[0, 0, 0, 1, .17], [.2, .08, -.3, .68, .12], [-.19, .06, .32, .74, .13], [.03, -.17, .1, .55, .11]].flatMap(([x, z, t, h, r]) => [[new T.CylinderGeometry(0, r, h * .4, 5), '#a6dcfa', [.14, .1, .28], null, [x + Math.sin(-t) * -h * .8 * -1, h * .8, z], [0, 0, t]], [new T.CylinderGeometry(r, r * .8, h * .62, 5), '#3b92e0', [.14, .1, .18], null, [x + Math.sin(-t) * h * .3, h * .3, z], [0, 0, t]]]),
  tooth: () => [[0, 0, 0, 1.05, .2], [.22, .1, -.35, .7, .13], [-.2, -.05, .35, .8, .14]].map(([x, z, t, h, r]) => [G.horn(h, r, .5, 7), '#23420e', [.45, .1, .03], null, [x, -.05, z], [0, 0, t], , 0, 0, '#b8b070']),
  fang: () => [[0, 0, 0, 1.05, .2], [.22, .1, -.35, .7, .13], [-.2, -.05, .35, .8, .14]].map(([x, z, t, h, r]) => [G.horn(h, r, .5, 7), '#4a2468', [.35, .1, .12], null, [x, -.05, z], [0, 0, t], , 0, 0, '#d05cff']),
  lava: () => [[0, 0, 0, 1, .24], [.24, .08, -.35, .66, .16], [-.22, 0, .35, .74, .17]].flatMap(([x, z, t, h, r]) => [[G.cone(r, h, 5), '#241614', [.8, 0, 0], null, [x - Math.sin(t) * h * .45, h * .45, z], [0, 0, t]], [G.cone(r * .55, h * .5, 5), '#ff6a1a', HOT, null, [x - Math.sin(t) * h * .78, h * .8, z], [0, 0, t], [1, 1.02, 1]]]),
  claw: () => [[0, 0, 0, 1.15, .17], [.27, .02, -.18, .95, .14], [-.27, .02, .18, .95, .14]].map(([x, z, t, h, r]) => [G.horn(h, r, 1.1, 7), '#2a1838', [.25, .2, .08], null, [x, -.05, z], [0, 0, t], , 0, 0, '#ff5ab0']),
  root: () => [[0, 0, 0, 1, .16], [.2, .1, -.4, .7, .11], [-.2, -.05, .4, .76, .12]].map(([x, z, t, h, r]) => [G.horn(h, r, .7, 6), '#3f7a2a', [.5, 0, .1], null, [x, -.05, z], [0, 0, t], , 0, 0, '#c8ff5a']),
};
/* what comes down from the sky, tip down */
export const FALL = {
  meteor: { parts: f => [[new T.IcosahedronGeometry(.5, 1), '#2a1512', [.85, 0, 0]], [new T.IcosahedronGeometry(.43, 0), f[0], [.6, 0, 2.2], null, [0, -.12, 0]]], flame: [-.35, 2.1], spin: 5 },
  icicle: { parts: () => gem(2.1, .27, '#4fa8ee', [.14, .1, .3], Math.PI).concat(gem(1.2, .16, '#a8dcfa', [.12, .1, .35], Math.PI, [.24, .5, .05]), gem(1.1, .15, '#a8dcfa', [.12, .1, .35], Math.PI, [-.22, .55, -.06])) },
  spirit: { parts: () => foxfire(), flame: [-.1, 1.5], size: 1.5 },
  blob: { parts: () => [[G.ball(.36, 12, 9), '#8cff2a', [.2, 0, 1.2], null, , , [1, 1.2, 1]], [G.ball(.2, 8, 6), '#c8ff5a', [.2, 0, 1.7], null, [.1, .5, 0]], [G.ball(.12, 8, 6), '#8cff2a', [.2, 0, 1.2], null, [-.06, .8, 0]]] },
  goo: { parts: () => [[G.ball(.36, 12, 9), '#b43cff', [.2, 0, 1.2], null, , , [1, 1.2, 1]], [G.ball(.2, 8, 6), '#ee8cff', [.2, 0, 1.7], null, [.1, .5, 0]], [G.ball(.12, 8, 6), '#b43cff', [.2, 0, 1.2], null, [-.06, .8, 0]]] },
  net: { parts: () => SHOT.web.parts(), size: 2, spin: 6 },
};
const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }`;
const PRE = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }, flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/* marks that stay on the ground. slow: how much they hold you back. hurt: damage each half second, as a part of the caster's */
export const FIELD = {
  web: { n: 0, a: '#ffffff', b: '#b8a4ff', slow: .55 }, curse: { n: 1, a: '#ff4cd8', b: '#7a2cff', slow: .3, hurt: .3 }, venom: { n: 2, a: '#8cff2a', b: '#1c5a12', slow: .2, hurt: .25 }, acid: { n: 2, a: '#d85cff', b: '#3a0c5a', slow: .2, hurt: .25 },
  frost: { n: 3, a: '#b4dcf4', b: '#2f86dc', slow: .45 }, fire: { n: 4, a: '#ff7418', b: '#d02404', hurt: .3 }, foxfire: { n: 4, a: '#a8e4ff', b: '#1f5cff', hurt: .3 }, void: { n: 5, a: '#ff5ad0', b: '#5a1cff', slow: .35, hurt: .3 },
};
const fieldMat = () => new T.ShaderMaterial({ ...PRE, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uA: { value: 0 }, uS: { value: 0 }, c1: { value: new T.Color() }, c2: { value: new T.Color() } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: NOISE + `varying vec2 vU; uniform float uT,uK,uA,uS; uniform vec3 c1,c2;
  float tri(vec2 q, float s){ return max(max(q.y*s, -q.y*s*.5+q.x*.866), -q.y*s*.5-q.x*.866)-.40; }
  void main(){ vec2 q=(vU-.5)*2.; float r=length(q), th=atan(q.x,q.y); if(r>1.) discard; vec3 c=vec3(0.); float a=0., g=1.-uA; float edge=smoothstep(1.,.9,r);
    if(uK<.5){ float n=13., s=th/6.2832*n+uS, d=abs(fract(s)-.5), w=d*6.2832/n*r, spoke=smoothstep(.022,.006,w), rr=r*(1.+.30*(.25-d*d)*(1.+.4*h(vec2(floor(s),3.)))), k=rr*5.4+.12*h(vec2(floor(s),floor(rr*5.4)))+.3, ring=smoothstep(.13,.04,abs(fract(k)-.5))*step(r,.95), hub=smoothstep(.13,.0,r); a=max(max(spoke*smoothstep(1.,.9,r),ring),hub*.8)*smoothstep(uA*1.15,uA*1.15-.1,r)*.92; c=mix(c2,c1,.65)*a*1.15+c2*.13*edge*uA; a=a*.9+.08*edge*uA; }
    else if(uK<1.5){ float t=uT*.35, cs=cos(t), sn=sin(t); vec2 p=mat2(cs,-sn,sn,cs)*q; float w=.016, l=smoothstep(w,.0,abs(tri(p,1.)))+smoothstep(w,.0,abs(tri(p,-1.)))+smoothstep(w,.0,abs(r-.83))+smoothstep(w*.8,.0,abs(r-.975))+smoothstep(w,.0,abs(r-.38))*.7; float ca=atan(p.x,p.y)/6.2832*18., ci=floor(ca), rune=step(.42,h(floor(vec2(fract(ca)*5.,(r-.85)*42.))+ci*7.))*step(.86,r)*step(r,.95)*step(.18,fract(ca))*step(fract(ca),.82); l+=rune*.8; float glow=exp(-abs(tri(p,1.))*22.)+exp(-abs(tri(p,-1.))*22.)+exp(-abs(r-.83)*26.); float fill=.16+.12*n2(q*5.+uT*.6); a=(clamp(l,0.,1.)*.9+glow*.16+fill)*edge*uA; c=(c1*l*1.9+mix(c1,c2,.5)*glow*.62+c2*fill*.8)*edge*uA; }
    else if(uK<2.5){ float e=.80+.17*n2(vec2(th*2.2+uS,uS)) - .5*(1.-uA), b=smoothstep(e,e-.06,r), rim=smoothstep(e-.13,e-.03,r)*b, f=n2(q*4.+vec2(uT*.25,uS)), f2=n2(q*9.-vec2(uS,uT*.4)); float bub=0.; for(int i=0;i<4;i++){ float k=float(i), tt=fract(uT*.55+k*.27+uS), z=floor(uT*.55+k*.27+uS); vec2 o=(vec2(h(vec2(k,z)),h(vec2(z,k+3.)))-.5)*1.1; float dd=length(q-o), R=.03+tt*.09; bub+=smoothstep(.022,.0,abs(dd-R))*(1.-tt)+smoothstep(R,.0,dd)*.25*(1.-tt); } c=mix(c2, c1, smoothstep(.35,.8,f*.65+f2*.35)*.75)*b*1.05+c1*(rim*.9+bub*b*1.3); a=b*.9; c*=.55+.45*uA; }
    else if(uK<3.5){ float e=.82+.17*n2(vec2(th*3.+uS,uS)), b=smoothstep(e,e-.2,r)*smoothstep(uA*1.25,uA*1.25-.15,r), v=n2(q*4.5+uS), cr=smoothstep(.045,.0,abs(v-.5))+smoothstep(.03,.0,abs(n2(q*9.+uS*2.)-.5))*.5, sp=step(.985,h(floor(q*46.)+uS))*(.5+.5*sin(uT*5.+h(floor(q*46.))*40.)); c=mix(c2,c1,.35+v*.5)*b*.62+c1*(cr*.5+sp*1.4)*b; a=b*.62; }
    else if(uK<4.5){ float e=.78+.2*n2(vec2(th*2.6+uS,uT*.8)), b=smoothstep(e,e-.3,r)*uA, f=n2(q*5.+vec2(uS,-uT*1.5))*.6+n2(q*11.+vec2(uT*.7,-uT*2.6))*.4, m=smoothstep(.36,.72,f); c=mix(c2*.55,c1,m)*b*(.45+m*1.9); a=b*(.35+m*.5); }
    else { float sw=th+log(r+.06)*3.2+uT*1.6, arm=.5+.5*sin(sw*3.), f=n2(vec2(sw*2.,r*7.-uT)); float b=smoothstep(1.,.75,r)*uA; float core=smoothstep(.55,.1,r); c=mix(c2,c1,arm*f)*b*(.35+arm*f*1.7)*(1.-core*.9)+c1*smoothstep(.05,.0,abs(r-.86+.03*sin(th*9.+uT*4.)))*1.3*uA; a=b*mix(.55,.95,core); }
    if(a+c.r+c.g+c.b<.01) discard; gl_FragColor=vec4(c,clamp(a,0.,1.)); }` });
/* a whirlwind: an open funnel with streaks running round it */
const funnel = (() => { const g = new T.CylinderGeometry(1, 1, 1, 26, 10, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, r = .16 + y ** 1.7 * .92 + .1 * Math.exp(-y * 14); p.setXYZ(i, p.getX(i) * r, y, p.getZ(i) * r); } return g; })();
const windMat = () => new T.ShaderMaterial({ ...PRE, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uS: { value: 0 }, c1: { value: new T.Color() }, c2: { value: new T.Color() } }, vertexShader: `varying vec2 vU; uniform float uT,uS; void main(){ vU=uv; vec3 p=position; p.x+=sin(p.y*5.-uT*3.4+uS)*.13*p.y; p.z+=cos(p.y*4.-uT*2.9+uS)*.13*p.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: NOISE.replace('float n2(vec2 p){ vec2 i=floor(p), f=fract(p);', 'float n2(vec2 p){ vec2 i=floor(p), f=fract(p); i.x=mod(i.x,16.);').replace('h(i+vec2(1,0))', 'h(vec2(mod(i.x+1.,16.),i.y))').replace('h(i+vec2(1,1))', 'h(vec2(mod(i.x+1.,16.),i.y+1.))') + `varying vec2 vU; uniform float uT,uA,uS; uniform vec3 c1,c2; void main(){ float v=vU.y, u=vU.x*8.+v*3.4-uT*3.6; float s=n2(vec2(u,v*4.-uT*1.6+uS))*.55+n2(vec2(u*2.,v*11.-uT*2.2-uS))*.45, k=smoothstep(.42,.74,s), f=smoothstep(0.,.07,v)*smoothstep(1.,.62,v)*uA; vec3 c=mix(c1*.9,mix(c1,c2,.75),k)*(.16+k*.86)*f; gl_FragColor=vec4(c, (.2+k*.55)*f); }` });

export class Spells {
  // st.uses: { shot: [...], spike, fall: [...] }: only those are built
  constructor(g, st) {
    this.g = g; this.st = st; const S = this.S = g.scene, u = st.uses || {}, f = st.look.fire || ['#ff5a14', '#ffd080']; this.f = f; this.C = {}; this.all = []; this.clear();
    const crowd = (id, parts, n) => { if (this.C[id]) return; const c = this.C[id] = new Crowd(S, withDetail(.7, parts), n, { shadow: false, receive: false }); this.all.push(c); };
    for (const k of u.shot || ['fire']) crowd('s_' + k, () => SHOT[k].parts(f), 260); for (const k of u.fall || []) crowd('f_' + k, () => FALL[k].parts(f), 40); if (u.spike) crowd('spike', SPIKE[u.spike], 220);
    const pool = (n, mk) => Array.from({ length: n }, () => { const m = mk(); m.visible = false; m.frustumCulled = false; S.add(m); return m; });
    this.fm = pool(26, () => { const m = new T.Mesh(flat, fieldMat()); m.renderOrder = 0; return m; }); this.wm = pool(6, () => { const g = new T.Group(); for (let i = 0; i < 2; i++) { const m = new T.Mesh(funnel, windMat()); m.renderOrder = 5; m.frustumCulled = false; m.scale.setScalar(i ? .62 : 1); m.scale.y = i ? .92 : 1; m.material.uniforms.uS.value = i * 7; g.add(m); } return g; });
  }
  clear() { this.shots = []; this.spikes = []; this.falls = []; this.fields = []; this.winds = []; for (const m of [...this.fm || [], ...this.wm || []]) m.visible = false; }
  /* ---------- casting ---------- */
  shoot(x, z, a, v, d, k = this.st.uses?.shot?.[0] || 'fire', o) { if (this.shots.length < 250) { const s = { k: this.C['s_' + k] ? k : Object.keys(this.C)[0]?.slice(2) || 'fire', x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, a, v, d, t: 4.5, wait: 0, ...o }; this.shots.push(s); return s; } }
  spike(x, z, s = 1, o) { this.spikes.push({ x, z, s: s * rnd(.85, 1.15), a: Math.random() * TAU, t: -(o?.wait || 0), d: o?.d || .9, tilt: 0, ...o }); }
  // spikes running along a line, or round a circle
  row(x, z, a, L, s = 1, o = {}) { const n = Math.max(2, Math.round(L / (.8 * s))); for (let i = 0; i < n; i++) this.spike(x + Math.sin(a) * (i + .5) / n * L + rnd(-.2, .2), z + Math.cos(a) * (i + .5) / n * L + rnd(-.2, .2), s * rnd(.8, 1.2), { ...o, wait: (o.wait || 0) + i * (o.step ?? .02), a: a + Math.PI, tilt: .35 }); }
  round(x, z, r, s = 1, o = {}) { const n = Math.max(6, Math.round(TAU * r / (.95 * s))); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.1, .1); this.spike(x + Math.sin(a) * r, z + Math.cos(a) * r, s * rnd(.8, 1.2), { ...o, a, tilt: .4 }); } }
  // falls onto x, z and lands after dl seconds
  fall(x, z, dl, k = this.st.uses?.fall?.[0], s = 1) { this.falls.push({ x, z, t: 0, dl, k, s, w: Math.random() * TAU }); }
  field(x, z, r, k, d, o) { if (this.fields.length > 25) this.fields.shift(); const f = { x, z, r, k, d, t: 0, s: Math.random() * 9, dmg: 0, tick: .3, ...o }; this.fields.push(f); return f; }
  wind(x, z, o) { const w = { x, z, vx: 0, vz: 0, t: 0, d: 6, r: 1.3, s: 1, v: 3.4, pull: 1.6, dmg: 0, hit: 0, ...o }; this.winds.push(w); return w; }
  /* ---------- one slice of time ---------- */
  step(dt) {
    const g = this.g, p = g.p; let slow = 0;
    this.shots = this.shots.filter(s => {
      if (s.wait > 0) { s.wait -= dt; if (s.ring) { const b = s.ring; s.ra += dt * 2.6; s.x = b.x + Math.sin(s.ra) * s.rr; s.z = b.z + Math.cos(s.ra) * s.rr; s.a = s.ra + 1.571; if (b.hp <= 0) return false; } if (s.wait <= 0) { s.a = Math.atan2(p.x - s.x, p.z - s.z) + (s.off || 0); s.vx = Math.sin(s.a) * s.v; s.vz = Math.cos(s.a) * s.v; } return true; }
      s.t -= dt; if (s.home && s.t > (s.keep || 0)) { let d = (Math.atan2(p.x - s.x, p.z - s.z) - s.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; s.a += Math.max(-s.home * dt, Math.min(s.home * dt, d)); s.vx = Math.sin(s.a) * s.v; s.vz = Math.cos(s.a) * s.v; }
      if (s.back) { s.v -= dt * s.back; s.vx = Math.sin(s.a) * s.v; s.vz = Math.cos(s.a) * s.v; } if (s.grow) s.big = Math.min(s.top || 3, (s.big || 1) + dt * s.grow);
      s.x += s.vx * dt; s.z += s.vz * dt; const K = SHOT[s.k], d = Math.hypot(s.x - p.x, s.z - p.z); if (d < (K.r || .62) * (s.big || 1)) { g.hurt(s.d); if (g.state !== 'play') return false; if (K.chill && !(p.inv > .6)) g.chill(K.chill); if (K.poison) g.poison(s.d * .12); g.blast(s.x, s.z, s.k, .7, 1); return !!s.pierce; } if (s.t <= 0 && s.pop) s.pop(s); return s.t > 0 && d < 34; }); if (g.state !== 'play') return;
    for (const f of this.fields) { f.t += dt; if (f.smoke && Math.random() < dt * 8 && f.t < f.d - .6) { const w = Math.random() * TAU, q = Math.random() * f.r * .8; g.fx.puff(f.x + Math.sin(w) * q, rnd(.4, 1), f.z + Math.cos(w) * q, 0, .7, 0, f.smoke, rnd(1.2, 2), .9, 0); } if (f.follow) { f.x = f.follow.x; f.z = f.follow.z; } if (f.v) { const a = Math.atan2(p.x - f.x, p.z - f.z); f.x += Math.sin(a) * f.v * dt; f.z += Math.cos(a) * f.v * dt; } const K = FIELD[f.k]; if (f.t < f.d && f.t > .25 && Math.hypot(p.x - f.x, p.z - f.z) < f.r * .92) { slow = Math.max(slow, K.slow || 0); if (K.hurt && f.dmg && (f.tick -= dt) <= 0) { f.tick = .5; g.burn(f.dmg * K.hurt); if (g.state !== 'play') return; } } } this.fields = this.fields.filter(f => f.t < f.d);
    for (const w of this.winds) { w.t += dt; w.hit -= dt; const dx = p.x - w.x, dz = p.z - w.z, q = Math.hypot(dx, dz) || 1; if (w.a === undefined) { w.vx += (dx / q * w.v - w.vx) * Math.min(1, dt * 1.6); w.vz += (dz / q * w.v - w.vz) * Math.min(1, dt * 1.6); } else { w.vx = Math.sin(w.a) * w.v; w.vz = Math.cos(w.a) * w.v; if (w.turn) w.a += w.turn * dt; } w.x += w.vx * dt; w.z += w.vz * dt; if (w.t > .5 && w.t < w.d) { if (q < 5 * w.s) { const k = w.pull * (1 - q / (5 * w.s)) * 2 * dt; p.x -= dx / q * Math.min(k, q); p.z -= dz / q * Math.min(k, q); } if (q < w.r * w.s && w.hit <= 0) { w.hit = .7; g.hurt(w.dmg); if (g.state !== 'play') return; } } } this.winds = this.winds.filter(w => w.t < w.d + .5);
    for (const s of this.spikes) s.t += dt; this.spikes = this.spikes.filter(s => s.t < s.d); for (const f of this.falls) f.t += dt; this.falls = this.falls.filter(f => f.t < f.dl); g.p.mud = slow;
  }
  /* ---------- looks ---------- */
  draw(dt) {
    const g = this.g, C = this.C, M = g.fx.world.moving, T0 = g.time, [f0, f1] = this.f; for (const c of this.all) c.begin();
    for (const s of this.shots) { const K = SHOT[s.k], y = (K.y ?? .95) + (K.flame ? Math.sin(T0 * 6 + s.x) * .06 : 0), z = (K.size || 1) * (s.big || 1) * (s.wait > 0 ? Math.min(1, 1.2 - s.wait * .4) : 1); C['s_' + s.k]?.add(s.x, y, s.z, s.a + (K.spin ? T0 * K.spin : 0), z, 0, 0, 0, 0, 0, 0); if (K.flame) M.push([s.x, y + K.flame[0] * z, s.z, K.flame[1] * z, f0, f1]); }
    for (const s of this.spikes) { if (s.t < 0) continue; const k = s.t / s.d, h = k < .12 ? k / .12 * 1.12 : k < .2 ? 1.12 - (k - .12) * 1.5 : k > .7 ? 1 - (k - .7) / .3 : 1; C.spike?.add(s.x, -(1 - h) * .5 * s.s, s.z, s.a, s.s * 1.5, 0, k < .14 ? .7 : 0, 0, 0, s.tilt, 0, Math.max(.02, h)); }
    for (const f of this.falls) { const K = FALL[f.k], k = f.t / f.dl, T1 = .62, r = Math.min(1, Math.max(0, (f.t - f.dl + T1) / T1)); if (f.dl - f.t > T1 || !K) continue; const h = (1 - r) * 15, x = f.x + (1 - r) * 4.5, z = f.z - (1 - r) * 3.5, s = f.s * (K.size || 1); C['f_' + f.k]?.add(x, h + .4, z, f.w + (K.spin ? T0 * K.spin : 0), s, 0, 0, 0, 0, K.spin ? 0 : .22, K.spin ? 0 : -.28); if (K.flame) { M.push([x, h + K.flame[0] * s, z, K.flame[1] * s, f0, f1]); if (dt > 0) g.fx.puff(x, h + 1, z, rnd(-1, 1), 2, 0, f0, .4, .45, 0); } }
    for (const c of this.all) c.end();
    this.fm.forEach((m, i) => { const f = this.fields[i]; m.visible = !!f; if (!f) return; const u = m.material.uniforms, K = FIELD[f.k]; m.position.set(f.x, .045 + i * .0012, f.z); m.rotation.y = f.s; m.scale.setScalar(f.r * 2); u.uK.value = K.n; u.uT.value = f.t + f.s; u.uS.value = f.s; u.uA.value = Math.min(1, f.t * 3.4) * Math.min(1, (f.d - f.t) * 1.8); u.c1.value.set(K.a); u.c2.value.set(K.b); });
    this.wm.forEach((m, i) => { const w = this.winds[i]; m.visible = !!w; if (!w) return; const k = Math.min(1, w.t * 2) * Math.min(1, Math.max(0, w.d + .5 - w.t) * 2); m.position.set(w.x, 0, w.z); m.scale.set(1.9 * w.s * (.4 + .6 * k), 4.4 * w.s * k + .01, 1.9 * w.s * (.4 + .6 * k)); m.children.forEach(c => { const u = c.material.uniforms; u.uT.value = w.t * 1.15 + i; u.uA.value = k; u.c1.value.set(w.c?.[0] || f0); u.c2.value.set(w.c?.[1] || f1); }); if (dt > 0 && Math.random() < .5) g.fx.puff(w.x + rnd(-.6, .6), .2, w.z + rnd(-.6, .6), rnd(-3, 3), rnd(3, 7), rnd(-3, 3), w.c?.[1] || f1, .16, .5, 4); });
  }
  dispose() { for (const c of this.all) c.dispose(); for (const m of this.fm) { this.S.remove(m); m.material.dispose(); } for (const m of this.wm) { this.S.remove(m); m.children.forEach(c => c.material.dispose()); } }
}
