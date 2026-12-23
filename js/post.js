// Post-processing: HDR scene -> three blurred glow layers -> filmic tone curve, vignette, grain.
(function (root) {
  const T = THREE, V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  class Post {
    constructor(r) {
      this.r = r; const gl = r.getContext(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
      const mk = (f, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
      this.bright = mk('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, u + px * vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.)).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.45, 1.3, l), 1.); }', { t: { value: null }, px: { value: new T.Vector2() } });
      this.blur = mk('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, u).rgb * .227; c += (texture2D(t, u + d * 1.385).rgb + texture2D(t, u - d * 1.385).rgb) * .3162; c += (texture2D(t, u + d * 3.231).rgb + texture2D(t, u - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new T.Vector2() } });
      this.mix = mk(`uniform sampler2D t, a, b, c; uniform float time, k;
        vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
        void main(){ vec3 x = texture2D(t, u).rgb + (texture2D(a, u).rgb * .5 + texture2D(b, u).rgb * .55 + texture2D(c, u).rgb * .6) * k;
          vec2 q = u - .5; x *= 1. - dot(q, q) * 1.05; x = pow(film(x * 1.15), vec3(1. / 2.2));
          x += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022; gl_FragColor = vec4(x, 1.); }`,
        { t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, time: { value: 0 }, k: { value: 1 } });
      this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mix); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad); this.cam = new T.Camera(); this.rts = [];
    }
    size(w, h) {
      this.rts.forEach(t => t.dispose()); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
      this.main = new T.WebGLMultisampleRenderTarget(w, h, o); this.main.samples = 4; this.lv = [4, 8, 16].map(d => [0, 1].map(() => new T.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), { ...o, depthBuffer: false })));
      this.rts = [this.main, ...this.lv.flat()]; const gl = this.r.getContext(); this.r.setRenderTarget(this.main); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; this.r.setRenderTarget(null); return ok;
    }
    pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
    // Soft blur used on the floor reflection
    soften(a, b) { const sh = this.r.shadowMap.autoUpdate, B = this.blur.uniforms; for (let n = 1; n <= 2; n++) { B.t.value = a.texture; B.d.value.set(n * .7 / a.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, n * 1.5 / a.height); this.pass(this.blur, a); } this.r.shadowMap.autoUpdate = sh; }
    render(t, k) {
      let src = this.main; const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
      this.lv.forEach(([a, b], i) => {
        if (!i) { this.bright.uniforms.t.value = src.texture; this.bright.uniforms.px.value.set(1.2 / src.width, 1.2 / src.height); this.pass(this.bright, a); }
        const B = this.blur.uniforms; for (let n = 0; n < 2; n++) { B.t.value = (i || n) && !n ? src.texture : a.texture; B.d.value.set((1 + n) / b.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, (1 + n) / b.height); this.pass(this.blur, a); }
        src = a;
      });
      const M = this.mix.uniforms; M.t.value = this.main.texture; [M.a.value, M.b.value, M.c.value] = this.lv.map(l => l[0].texture); M.time.value = t % 7; M.k.value = k; this.pass(this.mix, null); this.r.shadowMap.autoUpdate = sh;
    }
  }
  root.Post = Post;
})(this);
