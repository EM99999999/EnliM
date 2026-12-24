// Animated surfaces: the lit dance floors and the LED walls behind DJs. Each is one quad with its own shader.
(function (root) {
  const T = THREE, lin = (c, k = 1) => new T.Color(c).convertSRGBToLinear().multiplyScalar(k);
  const NOISE = '\n#ifndef NOISE\n#define NOISE\nfloat hash(vec2 q){ vec3 p = fract(vec3(q.xyx) * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }\n' +
    'float noise(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }\n#endif\n';
  const HEAD = 'uniform float t, on, S, Z, uRef; uniform vec3 A, B; uniform sampler2D tRef; varying vec2 p; varying vec4 vRef; varying vec3 vV;\n' + NOISE;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  const radial = canvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#8f8f8f'); g.addColorStop(.65, '#2e2e2e'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  // Adds code to a standard material just before it is lit. vW is the world position. In the second part, tRef at vRef is the mirrored room.
  function mirror(s, ref, code, always = '', uniforms = {}, declare = '') {
    Object.assign(s.uniforms, ref, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uTex; varying vec4 vRef; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 atW = modelMatrix * vec4(position, 1.); vW = atW.xyz; vRef = uTex * atW;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRef; uniform float uRef; varying vec4 vRef; varying vec3 vW;\n' + declare + NOISE).replace('#include <lights_physical_fragment>', always + (code ? 'if (uRef > .5) { ' + code + ' }' : '') + '\n#include <lights_physical_fragment>');
  }
  // The moving heads light up whatever they sweep across. Positions are relative to the camera that is drawing; see lit() in view.js
  const BEAMS = { p: { value: Array.from({ length: 7 }, () => new T.Vector3()) }, d: { value: Array.from({ length: 7 }, () => new T.Vector3(0, 1, 0)) }, c: { value: Array.from({ length: 7 }, () => new T.Color(0, 0, 0)) }, n: { value: 7 } };
  function beams(s) {
    s.uniforms.uBp = BEAMS.p; s.uniforms.uBd = BEAMS.d; s.uniforms.uBc = BEAMS.c; s.uniforms.uBn = BEAMS.n;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBp[7], uBd[7], uBc[7]; uniform int uBn;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ vec3 sum = vec3(0.); for (int i = 0; i < 7; i++) { if (i >= uBn) break; vec3 L = uBp[i] + vViewPosition; float d = length(L); L /= d; float a = smoothstep(.975, .9965, -dot(L, uBd[i])); sum += uBc[i] * a * (.18 + .82 * max(dot(normal, L), 0.)); } totalEmissiveRadiance += material.diffuseColor * sum; }');
  }
  // Each body sets c (light given off) and k (how mirror-like it is). t counts beats.
  const FLOOR = {
    // Big frosted tiles that switch colour on the beat
    dance_disco: `vec2 g = p / S * 5., i = floor(g), f = abs(fract(g) - .5); float b = floor(t), h = hash(i + b * 7.3), h0 = hash(i + (b - 1.) * 7.3), m = smoothstep(0., .25, fract(t)); h = mix(h0, h, m);
      vec3 hue = h < .4 ? A : h < .75 ? B : mix(A, vec3(1., .62, .2), .75); float lit = .16 + .84 * step(.32, hash(i * 1.7 + b)); lit = mix(.45, lit, on > .5 ? 1. : 0.);
      float e = max(f.x, f.y); c = hue * lit * (.34 + .5 * smoothstep(.5, 0., length(f))) * smoothstep(.48, .44, e); k = .12;`,
    // Fine pixels running light patterns that change every eight beats
    dance_led: `vec2 g = p / S * 15., i = floor(g) + .5, f = fract(g) - .5, q = i / 15. - .5; float m = mod(floor(t / 8.), 4.), w, r = length(q);
      if (m < 1.) w = sin(r * 26. - t * 3.1416); else if (m < 2.) w = sin((q.x + q.y) * 16. - t * 3.1416); else if (m < 3.) w = sin(atan(q.y, q.x) * 3. + r * 12. - t * 1.57); else w = sin(max(abs(q.x), abs(q.y)) * 30. - t * 3.1416);
      w = .5 + .5 * w; float v = .5 + .5 * sin(q.x * 4. + q.y * 3. + t * .35); c = mix(A, B, v) * (.05 + pow(w, 2.5) * 1.05) * smoothstep(.5, .3, max(abs(f.x), abs(f.y))); k = .14;`,
    // Black glass over a light well that seems to go down forever
    dance_mirror: `vec2 d = -vV.xz / max(vV.y, .2) * .26; float H = S * .5 - .06; vec3 a = vec3(0.); vec2 q0 = p - S * .5;
      for (int n = 0; n < 13; n++) { float z = float(n); vec2 q = q0 + d * z; float e = max(abs(q.x), abs(q.y)); if (e > H + .02) break; float fall = pow(.8, z), beat = .55 + .45 * cos(z * .8 - t * 3.1416);
        vec3 h = mix(A, B, .5 + .5 * sin(z * .55 + t * .4)); a += h * fall * beat * (1.5 * exp(-abs(e - H) * 34.) + .25 * exp(-abs(e - H) * 7.));
        float s = z * .16 + t * .05; vec2 w = mat2(cos(s), -sin(s), sin(s), cos(s)) * q; float o = abs(max(abs(w.x), abs(w.y)) - H * .5); a += mix(h, B, .5) * fall * beat * .8 * exp(-o * 46.); }
      c = a; k = .5;`,
    // Slow molten metal
    dance_gold: `vec2 q = p * .85; float s = t * .11; vec2 w = vec2(noise(q + s), noise(q + 5.2 - s * .8)); vec2 e = vec2(.03, 0.); 
      #define HT(x) (noise((x) * 1.3 + w * 2.6 + s * .5) + .45 * noise((x) * 2.9 - w * 1.7 - s * .7) + .05 * sin(length((x) - S * .425) * 9. - t * 3.1416))
      float h = HT(q); vec3 n = normalize(vec3(h - HT(q + e), .055, h - HT(q + e.yx))); vec3 V = normalize(vV), R = reflect(-V, n);
      float s1 = pow(max(dot(R, normalize(vec3(-.5, .75, .35))), 0.), 14.), s2 = pow(max(dot(R, normalize(vec3(.75, .5, -.45))), 0.), 9.), fr = pow(1. - max(dot(n, V), 0.), 3.);
      c = A * (.05 + .16 * h * h) + mix(A, vec3(1.), .35) * s1 * 1.5 + B * s2 * .55 + A * fr * .5; k = .42;`,
  };
  const VS = 'uniform mat4 uTex; uniform float S, Z; varying vec2 p; varying vec4 vRef; varying vec3 vV; void main(){ p = uv * vec2(S, Z); vec4 w = modelMatrix * vec4(position, 1.); vRef = uTex * w; vec3 v = normalize(cameraPosition - w.xyz); vV = v * mat3(modelMatrix); gl_Position = projectionMatrix * viewMatrix * w; }';
  const own = m => { m.userData.own = true; return m; };
  function floor(id, size, A, B, ref, deep = size) {
    const S = size - .12, Z = deep - .12, un = { t: { value: 3.2 }, on: { value: ref ? 1 : 1.7 }, S: { value: S }, Z: { value: Z }, A: { value: lin(A) }, B: { value: lin(B) }, ...(ref || { tRef: { value: null }, uTex: { value: new T.Matrix4() }, uRef: { value: 0 } }) };
    const m = new T.ShaderMaterial({ toneMapped: false, uniforms: un, vertexShader: VS, fragmentShader: HEAD + `void main(){ vec3 c = vec3(0.); float k = 0.; ${FLOOR[id]}\n c *= .35 + .65 * on; if (uRef > .5) c += min(texture2D(tRef, vRef.xy / vRef.w).rgb, vec3(1.6)) * k; gl_FragColor = vec4(c, 1.);\n#include <encodings_fragment>\n}` });
    // uv runs with local x and z, so patterns and view direction share one set of axes
    const g = new T.PlaneGeometry(S, Z).rotateX(-Math.PI / 2), uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < 4; i++) uv.setXY(i, P.getX(i) / S + .5, P.getZ(i) / Z + .5);
    const q = own(new T.Mesh(g, m)); q.position.y = .068; return q;
  }
  // What LED walls show. q = position 0..1, c0 = position from the middle, r and a = distance and angle, v = a slow blend of the two colours
  const SHOWS = [
    'float w = .5 + .5 * sin(r * 26. - t * 3.1416 + sin(a * 3. + t * .4) * 1.6), v = .5 + .5 * sin(q.x * 9. + sin(q.y * 7. + t * .7) * 2. - t * .8); vec3 c = mix(A, B, v) * pow(w, 3.) * 1.5 + mix(B, A, v) * .06;',
    'float bars = step(abs(q.y - .5) * 2., .15 + .8 * abs(sin(floor(q.x * 24.) * 1.7 + t * .9)) * (.55 + .45 * cos(t * 3.1416))); float rays = pow(.5 + .5 * cos(a * 10. + t * .6), 6.) * smoothstep(.12, .3, r); float m = step(.5, fract(t / 16.)); float v = .5 + .5 * sin(q.x * 6. + t * .5); vec3 c = mix(A, B, v) * mix(bars * .85, rays * 1.1 + pow(.5 + .5 * sin(r * 30. - t * 3.1416), 8.) * .7, m) + mix(B, A, v) * .05;',
    'float v = sin(c0.x * 5. + t * .6) + sin(c0.y * 7. - t * .5) + sin((c0.x + c0.y) * 6. + t * .4) + sin(r * 9. - t * .9); float k = .5 + .5 * sin(v * 1.7); vec3 c = mix(A, B, k) * (.18 + .95 * pow(.5 + .5 * cos(v * 3.1), 2.));',
    'float z = .3 / max(r, .05) + t * .5, k = step(.5, fract(z * 1.5)) * step(.5, fract(a * 1.2732 + z * .25)) + (1. - step(.5, fract(z * 1.5))) * (1. - step(.5, fract(a * 1.2732 + z * .25))); float v = .5 + .5 * sin(z * 1.2); vec3 c = mix(A, B, v) * k * smoothstep(.02, .5, r) * 1.15;',
    'float i = floor(q.x * W * 5.), e = abs(sin(i * 1.93 + t * 1.3)) * .55 + abs(sin(i * .71 - t * .8)) * .4, o = .72 + .28 * cos(t * 6.2832 + i * .2), on1 = step(q.y, e * o) * step(.16, fract(q.x * W * 5.)) * step(.22, fract(q.y * H * 7.)); vec3 c = mix(A, B, clamp(q.y * 1.3, 0., 1.)) * (on1 * 1.15 + .04);',
    'vec2 g2 = q * vec2(14., 12.), i = floor(g2), f2 = fract(g2) - .5; float s = floor(t * 1.) * .5, row = step(6., i.y) * step(i.y, 10.) * step(1., mod(i.x + s, 14.)) * step(mod(i.x + s, 14.), 10.) * step(.5, fract(i.x * .5 + .25)); float bug = row * step(abs(f2.x) + abs(f2.y) * .7, .42) * (1. - step(abs(abs(f2.x) - .16) + abs(f2.y - .08), .09)); float px = 7. + 4. * sin(t * .5), ship = step(i.y, 1.) * step(abs(g2.x - px), .9 - .45 * i.y), shot = step(abs(g2.x - px), .14) * step(abs(g2.y - 2. - fract(t * .7) * 9.), .5); vec3 c = mix(A, B, step(8., i.y)) * bug * 1.3 + vec3(.8, 1., .9) * (ship + shot) + B * .05;',
  ];
  function screen(w, h, A, B, style = 0) {
    const art = 'vec2 c0 = (q - .5) * vec2(W / H, 1.); float r = length(c0), a = atan(c0.y, c0.x); ' + SHOWS[style];
    const m = new T.ShaderMaterial({ toneMapped: false, uniforms: { t: { value: 2.3 }, on: { value: .9 }, W: { value: w }, H: { value: h }, A: { value: lin(A) }, B: { value: lin(B) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t, on, W, H; uniform vec3 A, B; varying vec2 u; void main(){ vec2 n = floor(vec2(W, H) * ${(21 * Math.max(1, .9 / h)).toFixed(1)}), g = u * n, q = (floor(g) + .5) / n, f = fract(g) - .5; ${art} gl_FragColor = vec4(c * smoothstep(.5, .28, length(f)) * on, 1.);\n#include <encodings_fragment>\n}` });
    return own(new T.Mesh(new T.PlaneGeometry(w, h), m));
  }
  // Adds the animated parts of an item to its group and returns them.
  function dress(g, id, u, ref) {
    const it = D.ITEMS[id], out = {};
    if (FLOOR[id]) g.add(out.floor = floor(id, it.w, u.A, u.B, ref, it.d));
    if (id === 'dj_club') { g.add(out.screen = screen(2.86, 1.9, u.A, u.B)); out.screen.position.set(0, 1.2, -.89); }
    if (id === 'dj_halo') { g.add(out.screen = screen(3.5, 1.9, u.A, u.B, 1)); out.screen.position.set(0, 1.35, -.86); }
    if (id === 'table_fire') { // two nested flames, their own mesh so they can flicker
      const b = new Models.Builder(); b.loft([[0, .1, .1], [.07, .13, .13], [.2, .085, .085, .015], [.34, .035, .035, -.015], [.44, .005, .005, .01]], u.A, 'glow', { seg: 14 }).loft([[.01, .06, .06, 0, .05], [.09, .075, .075, 0, .06], [.19, .035, .035, -.01, .06], [.27, .004, .004, 0, .05]], u.B, 'hot', { seg: 12 });
      g.add(out.flame = b.build()); out.flame.castShadow = false; out.flame.position.y = .9;
    }
    out.move = []; if (root.Decor && Decor.LIVE[id]) Decor.LIVE[id](g, u, out, ref);
    return out;
  }
  root.Surfaces = { beams, BEAMS, FLOOR, SHOWS, dress, lin, canvas, radial, mirror, floor, screen, own, NOISE };
})(this);
