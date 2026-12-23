// The camera's film: glow, colour grade, and the drained world of a perfect slash.
import * as T from 'three';
const VS = `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const mat = (u, f) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
export class Post {
  constructor(r) {
    this.r = r; const hdr = !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); this.type = hdr ? T.HalfFloatType : T.UnsignedByteType;
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad); this.rt = null; this.chain = [];
    this.down = mat({ t: null, px: new T.Vector2(), first: 0 }, `varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ return min(texture2D(t, vU+o*px).rgb, vec3(24.)); } void main(){ vec3 c = s(vec2(0.))*4. + s(vec2(-1.)) + s(vec2(1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)); c /= 8.; if(first>.5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1., 2.2, l); } gl_FragColor = vec4(c, 1.); }`);
    this.up = mat({ t: null, b: null, px: new T.Vector2() }, `varying vec2 vU; uniform sampler2D t, b; uniform vec2 px; vec3 s(vec2 o){ return texture2D(t, vU+o*px).rgb; } void main(){ vec3 c = s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)) + 2.*(s(vec2(1.))+s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))); gl_FragColor = vec4(c/12.*.85 + texture2D(b, vU).rgb, 1.); }`);
    this.out = mat({ t: null, b: null, k: 0, hit: 0, low: 0, tint: new T.Color(), exp: 1, vig: .5, time: 0, asp: 1 }, `varying vec2 vU; uniform sampler2D t, b; uniform float k, hit, low, exp, vig, time, asp; uniform vec3 tint;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      void main(){ vec2 q = vU-.5; float d = dot(q,q); vec3 c; if (hit > .01) { vec2 o = q*hit*.018; c = vec3(texture2D(t, vU+o).r, texture2D(t, vU).g, texture2D(t, vU-o).b); } else c = texture2D(t, vU).rgb;
        c += texture2D(b, vU).rgb*.34; c *= exp; float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, 1.14); c = mix(c, c*tint*1.6, .22);
        if (k > .001) { float red = smoothstep(.12, .5, (c.r-max(c.g,c.b))/(c.r+.02)); vec3 g = vec3(l*.62)*vec3(.92,.96,1.1); g = mix(g, vec3(pow(l,1.5)), .35); c = mix(c, mix(g, c*vec3(1.6,.5,.5), red), k); }
        c = aces(c); c = pow(c, vec3(1./2.2)); c = mix(c, c*c*(3.-2.*c), .16); c *= 1.-smoothstep(.08,.62,d)*(vig+k*.35); c = mix(c, vec3(.45,.02,.03), low*smoothstep(.16,.52,d)*.6);
        c += (fract(sin(dot(gl_FragCoord.xy+time, vec2(12.9898,78.233)))*43758.5453)-.5)*.018; gl_FragColor = vec4(c, 1.); }`);
  }
  size(w, h, msaa) {
    this.rt?.dispose(); this.chain.forEach(p => p.forEach(t => t.dispose())); const o = { type: this.type, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(w, h, { type: this.type, samples: msaa }); this.chain = [];
    for (let i = 0, a = w >> 1, b = h >> 1; i < 5 && a > 8 && b > 8; i++, a >>= 1, b >>= 1) this.chain.push([new T.WebGLRenderTarget(a, b, o), new T.WebGLRenderTarget(a, b, o)]);
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, cam, bloom = true) {
    const r = this.r, C = this.chain, auto = r.shadowMap.autoUpdate; r.setRenderTarget(this.rt); r.render(scene, cam); r.shadowMap.autoUpdate = false; const D = this.down.uniforms, U = this.up.uniforms, O = this.out.uniforms;
    if (bloom) { let src = this.rt; C.forEach(([a], i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.first.value = i ? 0 : 1; this.pass(this.down, a); src = a; }); for (let i = C.length - 2; i >= 0; i--) { U.t.value = src.texture; U.px.value.set(.5 / src.width, .5 / src.height); U.b.value = C[i][0].texture; this.pass(this.up, C[i][1]); src = C[i][1]; } O.b.value = src.texture; }
    O.t.value = this.rt.texture; this.pass(this.out, null); r.shadowMap.autoUpdate = auto;
  }
}
