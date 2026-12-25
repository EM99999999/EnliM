// The streets around the club: the ground (asphalt, pavements, water, parks), trees, street furniture, and traffic that obeys the lights.
// Measures: the club's pavement ends at X (right) and Z (front). Each road is 5.2 wide. Beyond it lies a pavement of 3.8, then water, sand or a park.
(function (root) {
  const T = THREE, { Builder, material, pose } = Models, { lin, canvas, mirror } = Surfaces, { LAMPS, LIT, useLamps } = Cars, PI = Math.PI, ROAD = 5.2, WALK = 3.8;
  let still = Settings.still; Settings.watch(() => { still = Settings.still; }); const R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- the ground ----------
  // CITY: 0 Lisbon, 1 Berlin, 2 Miami, 3 Tokyo, 4 New York. E = edges of the club's pavement, tm = time, hand = 1 where people drive on the right
  const DECL = LIT + `varying vec3 vN0; uniform vec2 uE; uniform float uTm, uHand; uniform vec3 u_hi, u_lo, u_town, u_A, u_B, uMid; float gE;
    float band(float a, float b, float x){ return smoothstep(a - gE, a + gE, x) * (1. - smoothstep(b - gE, b + gE, x)); }
    float gap(vec2 q, float w){ vec2 f = abs(fract(q) - .5); float e = gE * 1.2; return smoothstep(.5 - w - e, .5 - w + e, max(f.x, f.y)); }
    `;
  const GROUND = `
    vec2 p = vW.xz; gE = max(fwidth(p.x), fwidth(p.y)) * .7 + .002; float ax = p.x > uE.x + 2.6 ? p.x - uE.x - 5.2 : uE.x - p.x, az = p.y > uE.y + 2.6 ? p.y - uE.y - 5.2 : uE.y - p.y, de = min(ax, az), fine = 1. - smoothstep(.012, .05, gE), wetK = 0., lampK = 1.;
    float n1 = noise(p * .7), n2 = noise(p * 5.3), n3 = noise(p * 31.); vec3 g = vec3(0.), nw = vec3(0., 1., 0.); float rough = .6; bool home = p.x < uE.x && p.y < uE.y, right = az > 0.; float along = ax < az ? p.y : p.x;
    if (abs(vN0.y) < .5) { g = vec3(.13, .125, .125) * (.7 + .5 * n2) * (1. - .5 * step(.97, fract(vW.x + vW.z))); nw = normalize(vec3(ax < az ? 1. : .2, .3, ax < az ? .2 : 1.)); }
    else if (de < 0.) { // ----- the road
      vec2 r = right ? vec2(p.x - uE.x, p.y) : vec2(p.y - uE.y, p.x); float out1 = max(ax, az), cross1 = step(out1, 0.);
      #if CITY == 0
        vec2 q = r * vec2(5.2, 3.6); q.y += .5 * mod(floor(q.x), 2.); vec2 i = floor(q); g = vec3(.062, .058, .056) * (.6 + .8 * hash(i)) * (1. - .7 * gap(q, .07) * fine) * (.75 + .5 * n1); nw = normalize(vec3((hash(i + 3.) - .5) * .3 * fine, 1., (hash(i + 9.) - .5) * .3 * fine)); rough = .42;
      #else
        g = vec3(.043, .043, .049) * (.62 + .4 * n1 + .22 * n2 + .5 * (n3 - .5) * fine); rough = .5 + .2 * n2; vec2 cell = r / vec2(2.6, 5.3), ci = floor(cell), cf = fract(cell); float h = hash(ci + 5.); // repaired squares and cracks
        if (h > .7) { vec2 a = vec2(.12, .1 + .3 * hash(ci)), b = vec2(.9, .95 - .3 * hash(ci + 2.)); float in1 = step(a.x, cf.x) * step(cf.x, b.x) * step(a.y, cf.y) * step(cf.y, b.y), ed = min(min(abs(cf.x - a.x), abs(cf.x - b.x)) * 2.6, min(abs(cf.y - a.y), abs(cf.y - b.y)) * 5.3); g *= 1. - .3 * in1; g *= 1. - .5 * in1 * smoothstep(.03 + gE, .0, ed); }
        float cr = abs(noise(p * .8 + 2.2 * noise(p * 2.1)) - .5); g *= 1. - .5 * smoothstep(.012 + gE * .5, .0, cr) * smoothstep(.45, .6, noise(p * .27 + 9.));
      #endif
      float lane = right ? r.x : 5.2 - r.x; g *= 1. - .16 * (band(2.1, 2.45, lane) + band(3.0, 3.35, lane) + band(3.8, 4.1, lane) + band(4.65, 5., lane)) * (1. - cross1); g *= 1. - .35 * smoothstep(.62, .75, noise(r * vec2(2.2, .9) + 4.)) * step(lane, 1.8);
      vec2 mh = vec2(r.x - 2.75 - 1.2 * hash(vec2(floor(r.y / 7.), 1.)), fract(r.y / 7.) * 7. - 3.); float ml = length(mh); g = mix(g, vec3(.075, .07, .068) * (.55 + .7 * step(.5, fract(mh.x * 9.)) * step(.5, fract(mh.y * 9.)) + .6 * step(.27, ml)), (1. - smoothstep(.31, .31 + gE, ml)) * (1. - cross1)); // manholes
      float kerb = min(r.x, 5.2 - r.x); if (right || ax > 0.) { g *= .55 + .45 * smoothstep(.0, .22, kerb); vec2 dr = vec2(kerb, abs(fract(r.y / 6.1) - .5) * 6.1); g = mix(g, vec3(.09) * step(.5, fract(dr.y * 14.)), step(kerb, .2) * step(.04, kerb) * step(dr.y, .32)); }
      float worn = .4 + .6 * smoothstep(.22, .5, noise(p * 6.) * .6 + noise(p * 19.) * .4), paint = 0., mid = 0., cl = right ? 3.55 : 1.75; vec3 white = vec3(.5, .5, .48); bool past = right ? p.y > uE.y : p.x > uE.x;
      if (cross1 < .5 && out1 > 2.5) { // lines along the road
        #if CITY == 4
          mid = band(cl - .09, cl - .035, r.x) + band(cl + .035, cl + .09, r.x);
        #else
          mid = band(cl - .035, cl + .035, r.x) * band(.25, .75, fract(r.y / 2.4));
        #endif
        float bay = right ? fract((r.y + 9.) / 4.7 + .5) * 4.7 : fract((r.x + 0. * r.y + p.x + 9. - r.x) / 5.1 + .5) * 5.1; paint += band(1.83, 1.88, lane) * .8 + step(lane, 1.85) * band(.0, .055, bay) * .8;
      }
      if (cross1 < .5) { paint += band(.3, 1.75, out1) * band(.26, .74, fract(r.x / .74)); bool mine = right ? (past ? r.x > 3.6 : r.x < 3.5 && r.x > 1.9) : (past ? r.x < 1.7 : r.x < 3.4 && r.x > 1.8); if (uHand < 0.) mine = right ? (past ? r.x < 3.5 && r.x > 1.9 : r.x > 3.6) : (past ? r.x < 3.4 && r.x > 1.8 : r.x < 1.7); paint += (mine ? 1. : 0.) * band(2.05, 2.28, out1); }
      #if CITY == 3
        if (cross1 > .5) { vec2 c2 = p - uE - 2.6; paint += band(.0, .07, abs(abs(c2.x) + abs(c2.y) - 2.)) * .8; }
      #elif CITY == 4
        if (cross1 > .5) { vec2 c2 = p - uE - 2.6; vec2 y = fract((c2.x + c2.y * vec2(1., -1.)) * .8) - .5; float w = max(abs(c2.x), abs(c2.y)); mid += (band(.0, .04, abs(y.x)) + band(.0, .04, abs(y.y))) * step(w, 2.) + band(2., 2.08, w); } // yellow box
      #endif
      g = mix(g, white * .62, clamp(paint, 0., 1.) * worn * .8); g = mix(g, uMid, clamp(mid, 0., 1.) * worn * .8); wetK = 1.;
      #if CITY == 1
        float sn = smoothstep(.5, .7, noise(p * 1.1) * .6 + noise(p * 4.) * .4 + .22 * smoothstep(.7, .0, kerb) * (1. - cross1) - .16); g = mix(g, vec3(.3, .33, .37), sn * .55);
      #endif
    } else { // ----- the pavement, and what lies behind it
      float d2 = home ? -1. : de - 3.8; bool water = p.y > uE.y + 5.2; float r3 = hash(floor(p / 1.5));
      #if CITY == 0
        float wave = fract((de + .24 * sin(along * 2.1)) / 1.1); vec2 q = p * 13.; q.x += .5 * mod(floor(q.y), 2.); float st = hash(floor(q)), bl = band(.0, .42, wave) * step(.35, de); g = mix(vec3(.19, .175, .155), vec3(.034, .034, .04), bl) * (.8 + .4 * st * fine + .1) * (1. - .35 * gap(q, .08) * fine) * (.75 + .5 * n1); rough = .4;
      #elif CITY == 1
        vec2 q = p * 14.; q.x += .5 * mod(floor(q.y), 2.); vec2 sl = vec2(de - .9, along) / vec2(.8, 1.1); g = de > .9 && de < 2.5 ? vec3(.115, .115, .12) * (.8 + .4 * hash(floor(sl))) * (1. - .6 * gap(sl, .02)) : vec3(.07, .072, .08) * (.65 + .7 * hash(floor(q))) * (1. - .5 * gap(q, .1) * fine); g *= .8 + .4 * n1; float sn = smoothstep(.42, .62, noise(p * .9 + 3.) * .55 + noise(p * 3.7) * .45 + .25 * smoothstep(2.6, 3.4, de) + .2 * smoothstep(.7, .1, de) - .1); g = mix(g, vec3(.36, .39, .44) * (.85 + .3 * n2), sn * .6); rough = .6;
      #elif CITY == 2
        vec2 q = vec2(de, along) / 1.3; g = mix(vec3(.15, .092, .098), vec3(.14, .108, .1), hash(floor(q))) * (.85 + .25 * n2 + .3 * (n3 - .5) * fine) * (1. - .5 * gap(q, .012)); g = mix(g, vec3(.05, .16, .165), band(.32, .42, de) * .6); rough = .36;
      #elif CITY == 3
        vec2 q = vec2(de, along) * vec2(5., 2.5); q.y += .5 * mod(floor(q.x), 2.); g = vec3(.088, .088, .1) * (.72 + .5 * hash(floor(q))) * (1. - .55 * gap(q, .035) * fine) * (.8 + .35 * n1); vec2 t2 = fract(vec2(de, along) * 7.) - .5; g = mix(g, vec3(.22, .15, .03) * (.7 + .6 * (1. - smoothstep(.2, .32, length(t2))) * fine), band(.62, .95, de) * step(de, 3.8)); rough = .34;
      #else
        vec2 q = p / 1.5; g = vec3(.125, .12, .115) * (.72 + .4 * hash(floor(q)) + .25 * (n2 - .5)) * (1. - .6 * gap(q, .013)) * (.8 + .4 * n1); float gum = noise(p * 11.); g *= 1. - .35 * smoothstep(.8, .86, gum); rough = .55;
      #endif
      g = mix(g, vec3(.17, .165, .16) * (.7 + .5 * n2) * (1. - .6 * smoothstep(.02 + gE, .0, abs(fract(along) - .5) * 1.)), step(de, .15)); wetK = .55;
      if (d2 > 0.) {
        #if CITY == 4
          water = false;
        #endif
        #if CITY == 2
          float shore = 3.6 + .5 * sin(along * .55) + .35 * sin(uTm * .7 + along * .2), sand = water ? shore : 99.;
        #else
          float shore = .2, sand = 0.;
        #endif
        if (water && d2 > shore) { // sea, river, canal
          float dp = d2 - shore; vec2 w = p * 2.3, f1 = vec2(noise(w + uTm * vec2(.45, .3)), noise(w * 1.1 + 40. - uTm * vec2(.3, .5))) - .5, f2 = vec2(noise(w * 3.7 - uTm * vec2(.8, .5)), noise(w * 3.9 + 17. + uTm * vec2(.6, .9))) - .5; nw = normalize(vec3((f1.x + f2.x * .8) * .15, 1., (f1.y + f2.y * .8) * .15)); g = mix(vec3(.004, .009, .014), u_hi, .3);
          vec3 v = normalize(cameraPosition - vW), rr = reflect(-v, nw); float F = .05 + .95 * pow(1. - max(dot(nw, v), 0.), 4.); vec3 c = mix(u_lo * 1.4 + u_town * .1, u_hi * 1.4, smoothstep(0., .8, rr.y)) * (.35 + F);
          for (int j = 0; j < 12; j++) { vec3 L = uLp[j] - vW; float d = dot(L, L); if (d > 160.) continue; c += uLc * pow(max(dot(normalize(rr * vec3(1., .6, 1.)), normalize(L * vec3(1., .6, 1.))), 0.), 240.) * .8 * (1. - d / 160.); }
          c += mix(u_A, u_B, smoothstep(-.3, .3, rr.x - rr.z)) * pow(max(dot(normalize(rr.xz + 1e-4), vec2(-.7071)), 0.), 5.) * .045 * (.2 + 1.6 * smoothstep(-.1, .35, f1.x + f2.y)); c += vec3(.9, .95, 1.) * step(.93, noise(w * 6. + uTm)) * .12 * fine;
          if (uRef > .5) c += min(texture2D(tRef, vRef.xy / vRef.w + nw.xz * .11).rgb, vec3(1.)) * .22;
          #if CITY == 2
            g = mix(vec3(.03, .12, .12), g, smoothstep(0., 3.5, dp)); float fo = smoothstep(.5, .1, abs(dp - .25 - .3 * noise(p * 2. + uTm * .3))) + .6 * smoothstep(.16, .0, abs(dp - 1.7 - .6 * noise(p * .8 + uTm * .2))); g += vec3(.4, .4, .42) * fo * (.4 + .6 * n2); c *= smoothstep(-.2, 1.2, dp); lampK = 1.; 
          #else
            lampK = .1;
          #endif
          totalEmissiveRadiance += c; wetK = 0.; rough = .3;
        } else if (d2 < .2) { g = vec3(.2, .19, .18) * (.75 + .4 * n2) * (1. - .5 * step(.96, fract(along * .8))); }
        else if (d2 < sand) { g = vec3(.24, .185, .135) * (.62 + .3 * n1 + .2 * n2 + .5 * (n3 - .5) * fine); nw = normalize(vec3((noise(p * 3.1) - .5) * .5, 1., (noise(p * 3.3 + 5.) - .5) * .5)); g *= 1. - .5 * smoothstep(.9, .0, shore - d2); rough = .9; wetK = 0.; }
        else { // lawn with a winding path
          float bl = noise(p * vec2(26., 9.) + n2 * 3.); g = vec3(.028, .06, .02) * (.45 + .75 * bl + .5 * n1); nw = normalize(vec3((bl - .5) * .7, 1., (noise(p * 17.) - .5) * .7)); rough = .95;
          #if CITY == 1
            g = mix(g, vec3(.3, .33, .38), smoothstep(.35, .6, n1 * .5 + n2 * .5 + .1));
          #elif CITY == 3
            g = mix(vec3(.13, .125, .115) * (.75 + .35 * sin(d2 * 34.) * fine + .2 * n3), g, smoothstep(.48, .52, noise(p * .6 + 11.) + .1 * n2)); // raked gravel and moss
          #endif
          float pa = abs(d2 - 2.6 - .8 * sin(along * .5)); g = mix(g, vec3(.15, .13, .105) * (.75 + .3 * n2 + .3 * n3), 1. - smoothstep(.6, .66, pa)); g *= 1. - .4 * band(.6, .72, pa); wetK = 0.;
        }
      }
    }
    diffuseColor.rgb = g; roughnessFactor = rough; normal = normalize((viewMatrix * vec4(nw, 0.)).xyz); totalEmissiveRadiance += g * (lampLight(vW, nw, .15) * lampK * .85 + (u_hi + u_lo) * .35 + u_town * .03);
    if (uRef > .5 && wetK > .01) { float pud = smoothstep(.52, .66, noise(p * .33) * .62 + noise(p * 1.1 + 7.) * .38), low = step(de, 0.); vec2 rip = (vec2(noise(p * 6.), noise(p * 6. + 31.)) - .5) * .016 * (1. - pud);
      vec3 rf = min(texture2D(tRef, vRef.xy / vRef.w + rip).rgb, vec3(2.2)); totalEmissiveRadiance += rf * wetK * mix(mix(.1, .17, low), mix(.26, .6, low), pud) * (.75 + .25 * noise(p * 9.)); diffuseColor.rgb *= 1. - .4 * pud * wetK; totalEmissiveRadiance *= 1. - .0 * pud; }`;
  function ground(uRef) {
    const m = material({ envMapIntensity: .08 }, 0), base = m.onBeforeCompile, own = m.own = { uE: { value: new T.Vector2() }, uTm: { value: 0 }, uHand: { value: 1 }, uMid: { value: new T.Color() }, uLp: LAMPS.p, uLc: LAMPS.c }; for (const k of ['hi', 'lo', 'town', 'A', 'B']) own['u_' + k] = LAMPS[k];
    m.defines = { ...m.defines, CITY: 0 }; m.extensions = { derivatives: true };
    m.onBeforeCompile = s => { base(s); mirror(s, uRef, '', GROUND, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN0 = normal;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vW;\n', 'varying vec3 vW;\n#define GROUND_HERE\n').replace('void main() {', DECL + '\nvoid main() {'); };
    m.customProgramCacheKey = () => 'ground' + m.defines.CITY; return m;
  }
  // Things that stand in the street are lit by the lamps
  function lampy(opts, sway = 0) {
    const m = material({ envMapIntensity: .14, ...opts }, 0), base = m.onBeforeCompile; m.own = { uTm: { value: 0 } };
    m.onBeforeCompile = s => { base(s); useLamps(s); s.uniforms.uTm = m.own.uTm; s.vertexShader = s.vertexShader.replace('#include <common>', 'varying vec3 vWp; uniform float uTm;\n#include <common>').replace('#include <project_vertex>', (sway ? 'if (aM.w > 19.5) { vec3 a = position * 1.7; transformed += vec3(sin(uTm * 1.3 + a.x + a.z), .5 * sin(uTm * 1.9 + a.z * 2.), cos(uTm * 1.1 + a.x)) * .022; vM.w = 0.; }\n' : '') + '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('totalEmissiveRadiance += vColor * vM.z', 'totalEmissiveRadiance += diffuseColor.rgb * lampLight(vWp, inverseTransformDirection(normal, viewMatrix), .3) * .9 + vColor * vM.z'); };
    m.customProgramCacheKey = () => 'lampy' + sway; return m;
  }

  // ---------- trees and furniture ----------
  const LEAF = [0, .8, 0, 20], UP = new T.Vector3(0, 1, 0);
  const rod = (g, a, b, r, c, f = 'matte', seg = 5, r2 = r) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), h = new T.CylinderGeometry(r2, r, d.length(), seg, 1, true); h.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize()))); h.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); g.add(h, c, f); };
  // A crown of many small leaves around soft lumps. hues = [dark, middle, light]
  function crown(g, x, y, z, r, s, hues, n = 270, flat = .9, glow = [.05, .04, .03]) { // glow: lower, middle and upper leaves, for trees with a light at their foot
    const dark = '#' + new T.Color(hues[3] || hues[0]).multiplyScalar(.7).getHexString(), lumps = Array.from({ length: 6 }, (_, i) => [i ? Math.sin(i * 1.257 + s) * r * .55 : 0, i ? (R(s + i) - .5) * r * .5 : r * .25, i ? Math.cos(i * 1.257 + s) * r * .55 : 0, r * (i ? .5 + R(s + i * 3) * .16 : .62)]), P = [[], [], []], N = [[], [], []];
    for (let i = 0; i < n; i++) { const l = lumps[i % 6], j = Math.floor(i / 6), m6 = Math.ceil(n / 6), u = 1 - 1.55 * (j + .5) / m6, a = j * 2.39996 + i % 6 + R(s + i * 2.3) * .5, q = Math.sqrt(1 - u * u), d = [q * Math.cos(a), u, q * Math.sin(a)], k = l[3] * (.82 + .25 * R(i + s)), c = [x + l[0] + d[0] * k, y + (l[1] + d[1] * k) * flat, z + l[2] + d[2] * k], w = r * (.15 + .07 * R(i * 5.1)); const b = R(i * 7.7 + s) * 6.283, e1 = [Math.cos(b), (R(i) - .5) * .9, Math.sin(b)], e2 = [-Math.sin(b) * .8, .7 * (R(i + 4) - .3), Math.cos(b) * .8];
      const t = Math.max(0, Math.min(2, Math.floor((d[1] * .5 + .5) * 2 + R(i * 3.3) * 1.3 - .2))), v = (m, o) => [c[0] + e1[0] * m * w + e2[0] * o * w, c[1] + e1[1] * m * w + e2[1] * o * w, c[2] + e1[2] * m * w + e2[2] * o * w], q4 = [v(-1, -.25), v(0, -.7), v(1, .2), v(.1, .75)]; for (const j of [0, 1, 2, 0, 2, 3]) { P[t].push(...q4[j]); N[t].push(d[0], d[1] * .8 + .35, d[2]); } }
    P.forEach((p, i) => { if (!p.length) return; const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N[i], 3)); g.add(b, hues[i], [0, .8, glow[i], 20]); }); for (const l of lumps) g.ball(l[3] * .7, l[3] * .66 * flat, l[3] * .7, x + l[0], y + l[1] * flat, z + l[2], dark, 'matte', { seg: 6, rows: 4 });
  }
  const TREE = {
    Lisbon: { h: 1.5, r: .85, hues: ['#35275a', '#7d62bd', '#b9a2ea'], bark: '#4a3a30' }, // jacaranda
    Berlin: { h: 1.2, bare: 1, bark: '#2a2320' }, Miami: { h: 1.1, r: .7, hues: ['#0f3a26', '#1f6a42', '#3a9460'], bark: '#5a4636' },
    Tokyo: { h: 1.35, r: .95, hues: ['#a8567a', '#eb93b6', '#ffd0e0'], bark: '#2e1f1f' }, 'New York': { h: 1.6, r: .95, hues: ['#12331a', '#33753a', '#74a84c'], bark: '#3a2c22' },
  };
  function tree(g, city, x, z, s, k = 1, y0 = -.3) {
    const t = TREE[city], H = t.h * k * (.9 + R(s) * .25), lean = [(R(s + 1) - .5) * .25, (R(s + 2) - .5) * .25], top = [x + lean[0], y0 + H, z + lean[1]]; rod(g, [x, y0, z], top, .085 * k, t.bark, 'matte', 7, .055 * k);
    const arms = t.bare ? 7 : 4; for (let i = 0; i < arms; i++) { const a = i / arms * 6.283 + s, l = (.45 + R(s + i) * .3) * k * (t.bare ? 1.3 : 1), b = [top[0] + Math.cos(a) * l * .75, top[1] + l * (t.bare ? .9 : .55), top[2] + Math.sin(a) * l * .75]; rod(g, [top[0], top[1] - .08 - (t.bare ? i * .07 : 0), top[2]], b, .035 * k, t.bark, 'matte', 5, .014);
      if (t.bare) for (let j = 0; j < 3; j++) { const c = a + (j - 1) * .75, m = .3 + R(s + i * 3 + j) * .25, e = [b[0] + Math.cos(c) * m * .8, b[1] + m * .6, b[2] + Math.sin(c) * m * .8]; rod(g, b, e, .012, t.bark, 'matte', 3, .005); rod(g, [b[0], b[1] + .014, b[2]], [e[0], e[1] + .012, e[2]], .009, '#dfe6ee', 'matte', 3, .004); g.ball(.022, .022, .022, ...e, '#ffd79a', 'hot', { seg: 5, rows: 4 }); } }
    if (!t.bare) crown(g, top[0], top[1] + t.r * k * .45, top[2], t.r * k, s, [t.hues[1], t.hues[1], t.hues[2], t.hues[0]], 430, .9, [.32, .18, .17]);
    for (const q of [-1, 1]) g.cyl(.035, .045, .05, x + q * .24, y0, z + .22, '#ffe0b0', 'hot', { seg: 7 });
  }
  const grate = (g, x, z) => g.box(.8, .012, .8, x, -.3, z, '#1a1a1f', 'steel').box(.62, .02, .62, x, -.3, z, '#120d0a', 'matte');
  const bench = (g, x, z, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry), b = (w, h, d, a, y, e, col, f) => g.box(w, h, d, x + a * c + e * s, y, z - a * s + e * c, col, f, { ry }); for (let i = 0; i < 4; i++) b(1.3, .03, .075, 0, .02, -.14 + i * .095, '#7a4a28', 'wood'); for (let i = 0; i < 3; i++) b(1.3, .075, .025, 0, .12 + i * .1, -.21, '#7a4a28', 'wood'); for (const q of [-.55, .55]) b(.04, .32, .42, q, -.3, 0, '#17171b', 'satin'); };
  const bin = (g, x, z) => g.cyl(.13, .11, .42, x, -.3, z, '#1d2a26', 'satin', { seg: 12 }).cyl(.145, .145, .05, x, .12, z, '#8a8d95', 'steel', { seg: 12 });
  const bollard = (g, x, z) => g.cyl(.05, .06, .42, x, -.3, z, '#1b1b20', 'satin', { seg: 8 }).ball(.055, .055, .055, x, .14, z, '#c9a24a', 'brass', { seg: 8, rows: 6 });
  function railing(g, a, b, style) { // style 1: stone balustrade, 0: iron rail
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.round(L / 1.6), ry = Math.atan2(dx, dz), at = t => [a[0] + dx * t, a[1] + dz * t], bar = (w, h, y, c, f) => g.box(w, h, L, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, c, f, { ry });
    if (style) { bar(.16, .08, .16, '#b3a894', 'matte'); bar(.16, .08, -.3, '#b3a894', 'matte'); for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); g.box(.2, .52, .2, x, -.3, z, '#b3a894', 'matte'); if (i < n) for (let j = 1; j < 5; j++) { const [u, v] = at((i + j / 5) / n); g.cyl(.035, .055, .4, u, -.24, v, '#9c927f', 'matte', { seg: 6 }); } } }
    else { bar(.05, .04, .24, '#2a2c33', 'steel'); bar(.03, .025, .05, '#2a2c33', 'steel'); bar(.03, .025, -.14, '#2a2c33', 'steel'); for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); g.box(.05, .56, .05, x, -.3, z, '#2a2c33', 'steel'); } }
  }
  function shelter(g, x, z, ry, col) { // bus stop with a lit poster
    const c = Math.cos(ry), s = Math.sin(ry), b = (w, h, d, a, y, e, cc, f) => g.box(w, h, d, x + a * c + e * s, y, z - a * s + e * c, cc, f, { ry }), G = [.2, .08, .05, 0]; b(2.5, .06, .95, 0, 1.55, 0, '#1d2026', 'satin'); b(2.3, .02, .8, 0, 1.535, 0, '#fff0d0', [0, 1, .8, 0]); for (const q of [-1.15, 1.15]) for (const e of [-.36, .36]) b(.05, 1.85, .05, q, -.3, e, '#1d2026', 'steel');
    b(2.2, 1.2, .015, 0, .05, -.38, '#2a3a44', G); b(.09, 1.45, .8, -1.17, -.15, 0, '#1d2026', 'satin'); for (const e of [-1, 1]) { b(.012, 1.25, .66, -1.17 + e * .052, -.05, 0, col, [0, 1, .5, 0]); b(.014, .3, .5, -1.17 + e * .053, .1, 0, '#fff4e0', [0, 1, .7, 0]); b(.014, .12, .4, -1.17 + e * .053, .85, 0, '#fff4e0', [0, 1, .7, 0]); } b(1.4, .05, .3, .25, .1, -.18, '#7a4a28', 'wood'); for (const q of [-.3, .8]) b(.05, .4, .25, q, -.3, -.18, '#1d2026', 'steel');
    g.cyl(.025, .025, 2.2, x + 1.6 * c, -.3, z - 1.6 * s, '#8a8d95', 'steel', { seg: 6 }).cyl(.2, .2, .03, x + 1.6 * c, 1.78, z - 1.6 * s, col, [0, 1, .5, 0], { rx: PI / 2, ry, seg: 18 });
  }
  const hedge = (g, x0, x1, z0, z1, s) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / .5)); for (let i = 0; i <= n; i++) crown(g, x0 + (x1 - x0) * i / n, -.05, z0 + (z1 - z0) * i / n, .3, s + i, ['#0f2a18', '#1f5230', '#3a7a44'], 40, .8); };
  function boat(g, x, z, ry, c, k = 1) { const q = new Builder(); q.loft([[-.02, .3, 1.3, 0, 0], [.18, .5, 1.75, 0, .05], [.34, .56, 1.95, 0, .1]], c, 'satin', { seg: 20, sq: .8 }).box(.9, .02, 2.6, 0, .3, 0, '#7a4a28', 'wood').loft([[.3, .36, .7], [.72, .33, .62]], '#f1ece0', 'satin', { seg: 16, sq: .4, z: -.2 }).loft([[.45, .368, .71], [.62, .355, .68]], '#ffcf8a', [0, .3, .7, 0], { seg: 16, sq: .4, z: -.2 }).loft([[.72, .42, .8], [.78, .4, .76]], '#f1ece0', 'satin', { seg: 16, sq: .4, z: -.2 }).cyl(.015, .02, .8, 0, .78, -.5, '#8a8d95', 'steel', { seg: 5 }).ball(.045, .045, .045, 0, 1.6, -.5, '#ff5a3a', 'hot', { seg: 6, rows: 5 }); for (const [G, col, f] of q.p) g.add(G.scale(k, k, k).rotateY(ry).translate(x, -.34, z), col, f); }

  // Everything that every city has: trees along the kerb, benches, a bus stop, the quay
  function furnish(st, city, n, X, Z, E) {
    const x1 = X + ROAD, z1 = Z + ROAD, wet = city !== 'New York', far = n + 24; let s = 11;
    if (city !== 'Miami') { for (let z = Z - 3.2, i = 0; z > -14; z -= 4.7, i++) { if (i % 4 !== 1) { grate(st, x1 + .75, z); tree(st, city, x1 + .75, z, s++); } } for (let x = X - 3.4, i = 0; x > -14; x -= 5.1, i++) if (i % 4 !== 1) { grate(st, x, z1 + .75); tree(st, city, x, z1 + .75, s++); } }
    for (const [x, z, r] of [[x1 + 2.6, Z - 5.4, -PI / 2], [x1 + 2.6, Z - 10, -PI / 2], [X - 5.8, z1 + 2.7, PI], [X - 11, z1 + 2.7, PI]]) bench(st, x, z, r); for (const [x, z] of [[x1 + 2.6, Z - 6.9], [X - 7.3, z1 + 2.7], [X - .5, Z - 4.6]]) bin(st, x, z);
    shelter(st, x1 + 1.5, Z - 7.8, -PI / 2, { Lisbon: '#ffb52e', Berlin: '#ffd23a', Miami: '#2ee0d0', Tokyo: '#ff5a7a', 'New York': '#4aa0ff' }[city]);
    for (const [x, z] of [[X - .25, Z - 1.9], [X - .25, Z - 2.7], [X - 1.9, Z - .25], [X - 2.7, Z - .25]]) bollard(st, x, z);
    if (wet && city !== 'Miami') { const r = city === 'Lisbon' ? 1 : 0, q = z1 + WALK + .1, e = X - WALK - .1, f = x1 + WALK + .1; railing(st, [E * .7, q], [e, q], r); railing(st, [e, q], [e, far], r); railing(st, [f, q], [far, q], r); railing(st, [f, q], [f, far], r); }
    // the park on the right, low plants only
    for (let i = 0; i < 7; i++) { const x = x1 + WALK + 1 + (i % 2) * 3.4 + R(i) * .8, z = Z - 2.2 - i * 2.7; tree(st, city, x, z, 60 + i, .95 + R(i + 8) * .3); } if (city === 'New York') { for (let i = 0; i < 5; i++) tree(st, city, X - WALK - 1.2 - i * 3.3, z1 + WALK + 1.2 + (i % 2) * 2.4, 80 + i, 1); for (const [x, z] of [[x1 + WALK + 1.3, z1 + WALK + 3.2], [x1 + WALK + 3.8, z1 + WALK + 1.2]]) tree(st, city, x, z, 90 + x, 1); }
    if (city !== 'Miami' && city !== 'Tokyo') hedge(st, x1 + WALK + .35, x1 + WALK + .35, Z - 1, Z - 5, 33);
    if (city === 'New York') { hedge(st, X - WALK - .6, X - WALK - 5, z1 + WALK + .35, z1 + WALK + .35, 53); }
    if (city === 'Lisbon') { boat(st, X - 8.5, z1 + WALK + 2.2, 1.45, '#1f4a7a'); boat(st, x1 + WALK + 3.4, z1 + WALK + 3.4, .8, '#a8321e', .9); } if (city === 'Berlin') boat(st, X - 9, z1 + WALK + 2, 1.57, '#22303a', 1.25); if (city === 'Tokyo') { for (let i = 0; i < 3; i++) boat(st, X - 6.5 - i * 4.6, z1 + WALK + 2.1, 1.57, '#3a1418', .85); for (let i = 0; i < 3; i++) tree(st, city, x1 + WALK - .7, z1 + 1.2 + i * 2.4, 120 + i, .95); }
    if (city === 'Miami') { // parasols, sunbeds, a lifeguard hut
      for (let i = 0; i < 5; i++) { const x = X - 5.4 - i * 2.9, z = z1 + WALK + 1.5 + (i % 2) * .7, c = ['#ff5a9a', '#2ec4c8', '#ffb04a'][i % 3]; st.cyl(.02, .02, 1.25, x, -.3, z, '#e8e4da', 'satin', { seg: 6 }).cyl(.03, .72, .24, x, .86, z, c, 'satin', { seg: 10 }).cyl(.035, .37, .125, x, .985, z, '#f4efe4', 'satin', { seg: 10 }); for (const q of [-.42, .42]) st.box(.36, .05, 1.0, x + q, -.12, z + .3, '#e8e4da', 'cloth').box(.36, .05, .42, x + q, -.02, z - .32, '#e8e4da', 'cloth', { rx: .7 }); }
      const x = x1 + WALK + 2.1, z = z1 + WALK + 1.9; for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) st.box(.07, .6, .07, x + a, -.3, z + b, '#e8e4da', 'satin'); st.box(1.7, .06, 1.7, x, .3, z, '#e8e4da', 'satin').box(1.15, .8, 1.15, x, .36, z, '#ff7ab0', 'satin').box(1.45, .08, 1.45, x, 1.16, z, '#2ec4c8', 'satin').box(1.0, .1, 1.0, x, 1.24, z, '#2ec4c8', 'satin').box(.6, .36, .02, x, .6, z - .585, '#ffe0a0', [0, 1, .7, 0]).box(.02, .36, .6, x - .585, .6, z, '#ffe0a0', [0, 1, .7, 0]); for (let i = 0; i < 4; i++) st.box(.5, .04, .2, x - 1 - i * .18, .18 - i * .13, z, '#e8e4da', 'satin'); }
  }

  // ---------- traffic ----------
  const CYCLE = 21, phase = t => { const q = t % CYCLE; return q < 8.5 ? [2, 0] : q < 10 ? [1, 0] : q < 11.5 ? [0, 0] : q < 17.5 ? [0, 2] : q < 19 ? [0, 1] : [0, 0]; }; // [right road, front road]: 2 green, 1 amber, 0 red
  const decal = (w, h, f) => canvas(w, h, x => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = f((i + .5) / w * 2 - 1, (j + .5) / h); im.data.set(v, (j * w + i) * 4); } x.putImageData(im, 0, 0); });
  const quad = (w, l, y, z) => new T.PlaneGeometry(w, l).rotateX(-PI / 2).translate(0, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  class Traffic {
    constructor() {
      this.mat = Cars.paint(); const O = { transparent: true, depthWrite: false }, addv = { ...O, blending: T.AdditiveBlending };
      this.shade = new T.MeshBasicMaterial({ ...O, map: decal(64, 96, (u, v) => { const a = Math.max(0, Math.abs(u) - .52) / .48, b = Math.max(0, Math.abs(v * 2 - 1) - .74) / .26; return [0, 0, 0, 225 * soft(1 - Math.hypot(a, b))]; }) });
      this.beam = new T.MeshBasicMaterial({ ...addv, color: lin('#e8eeff', .62), map: decal(96, 128, (u, v) => { const f = v, w = .16 + f * .62, k = c => Math.exp(-(((u - c * (1 + f * .5)) / w) ** 2) * 1.6), s = 255 * (k(-.36) + k(.36)) * .62 * soft(f / .06) * Math.pow(1 - v, 1.5) * soft((1 - Math.abs(u)) / .2); return [s, s, s, 255]; }) });
      this.tail = new T.MeshBasicMaterial({ ...addv, color: lin('#ff1a14', .5), map: decal(64, 48, (u, v) => { const s = 255 * soft(1 - Math.hypot(u, v * 2 - 1)) * .8; return [s, s, s, 255]; }) }); this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.Eu = new T.Euler(0, 0, 0, 'YXZ'); this.P = new T.Vector3(); this.one = new T.Vector3(1, 1, 1); this.old = [];
    }
    // cars: [{ kind, c, axis 'z' or 'x', at, dir, s, v } or parked { kind, c, x, z, ry }]
    build(group, { n, X, Z, H, cars, hand }) {
      for (const m of this.old) m.dispose(); this.old = []; this.n = n; this.H = H; this.t = null; this.clock = 0; const by = {}; for (const c of cars) (by[c.kind] = by[c.kind] || []).push(c); this.cars = cars.filter(c => c.axis); const put = m => { m.frustumCulled = false; this.old.push(m); group.add(m); return m; };
      const all = put(new T.InstancedMesh(quad(1, 1, 0, 0), this.shade, cars.length)), N = this.cars.length; all.renderOrder = 1; this.blobs = all; this.beams = put(new T.InstancedMesh(quad(2.5, 5, .03, 2.45), this.beam, N)); this.tails = put(new T.InstancedMesh(quad(2, 1.7, .028, -.6), this.tail, N)); this.beams.renderOrder = this.tails.renderOrder = 2;
      for (const k in by) { const f = put(Cars.fleet(k, by[k].length, this.mat)); by[k].forEach((c, i) => { c.f = f; c.i = i; c.col = lin(c.c); }); } cars.forEach((c, i) => { c.b = i; c.L = Cars.KIND[c.kind].L; c.W = Cars.KIND[c.kind].W; });
      this.lo = -17; this.hi = n + 21; this.len = this.hi - this.lo; for (const c of this.cars) { c.v0 = c.v; c.brake = 0; c.roll = 0; c.stop = c.axis === 'z' ? (c.dir > 0 ? Z - 2.35 : Z + ROAD + 2.35) : (c.dir > 0 ? X - 2.35 : X + ROAD + 2.35); c.stop = c.dir > 0 ? c.stop - this.lo : this.hi - c.stop; }
      for (const c of cars) if (!c.axis) this.place(c, c.x, c.z, c.ry, 0, 0); for (let i = 0; i < 300; i++) this.step(.1); this.draw();
    }
    place(c, x, z, ry, on, roll) {
      const H = this.H, fx = Math.sin(ry), fz = Math.cos(ry), l = c.L * .32; const a = H(x + fx * l, z + fz * l), b = H(x - fx * l, z - fz * l), y = -.62 + (a + b) / 2; this.Eu.set(-Math.atan2(a - b, 2 * l), ry, 0); this.Q.setFromEuler(this.Eu); this.M.compose(this.P.set(x, y, z), this.Q, this.one); c.f.put(c.i, this.M, c.set ? null : c.col, on, roll); c.set = 1;
      if (c.axis) { const i = this.cars.indexOf(c), m = new T.Matrix4(), f = (d, w) => m.copy(this.M).multiply(new T.Matrix4().makeTranslation(0, 0, d)); this.beams.setMatrixAt(i, f(c.L / 2 + .1)); this.tails.setMatrixAt(i, f(-c.L / 2 - .1)); this.beams.instanceMatrix.needsUpdate = this.tails.instanceMatrix.needsUpdate = true; }
      this.blobs.setMatrixAt(c.b, this.M.compose(this.P.set(x, y + .016, z), this.Q, new T.Vector3(c.W * 1.42, 1, c.L * 1.12))); this.blobs.instanceMatrix.needsUpdate = true;
    }
    step(dt) {
      this.clock += dt; const L = phase(this.clock), q = this.clock % CYCLE; this.light = L; this.cross = [q > 11.5 && q < 15.5, q < 6.2]; // cross = is there time left to walk over the right road, the front road
      for (const c of this.cars) { let gap = 99, dv = 0; for (const o of this.cars) if (o !== c && o.axis === c.axis && o.at === c.at) { const d = ((o.s - c.s) % this.len + this.len) % this.len - (o.L + c.L) / 2; if (d > -2 && d < gap) { gap = d; dv = c.v - o.v; } }
        const d = c.stop - c.s - c.L / 2, g = L[c.axis === 'z' ? 0 : 1]; if (g < 2 && d > -.4 && (g === 0 || d > c.v * c.v / 9) && d < gap) { gap = d + .7; dv = c.v; }
        gap = Math.max(gap, .05); const want = .9 + Math.max(0, c.v * .7 + c.v * dv / 5.5), acc = clamp(1.9 * (1 - (c.v / c.v0) ** 4 - (want / gap) ** 2), -7, 1.9); c.v = Math.max(0, c.v + acc * dt); c.brake += ((acc < -.6 || c.v < .15 ? 1 : 0) - c.brake) * Math.min(1, dt * 9); c.s += c.v * dt; c.roll += c.v * dt / Cars.KIND[c.kind].r; if (c.s > this.len) c.s -= this.len; }
    }
    draw() { for (const c of this.cars) { const q = c.dir > 0 ? this.lo + c.s : this.hi - c.s; this.place(c, c.axis === 'z' ? c.at : q, c.axis === 'z' ? q : c.at, c.axis === 'z' ? (c.dir > 0 ? 0 : PI) : c.dir * PI / 2, 1 + c.brake * .9, c.roll); } }
    move(t) { if (this.t !== null && !still) { let d = clamp(t - this.t, 0, .5); this.dt = d; while (d > 0) { this.step(Math.min(d, .05)); d -= .05; } this.draw(); } else this.dt = 0; this.t = t; }
  }

  // Traffic lights at the four corners. The bulbs are one mesh; the colours change with the phase.
  function lights(st, X, Z, hand) {
    const spots = [], a = .45, C = [[X - a, Z - a, 0, 1], [X + ROAD + a, Z + ROAD + a, 0, -1], [X + ROAD + a, Z - a, 1, -1], [X - a, Z + ROAD + a, 1, 1]]; // corner, road it is for, direction it faces
    for (const [x, z, road, dir] of C) { st.cyl(.04, .06, 2.15, x, -.3, z, '#1b1c21', 'satin', { seg: 8 }).cyl(.1, .1, .08, x, -.3, z, '#1b1c21', 'satin', { seg: 8 }); const fx = road ? -dir : 0, fz = road ? 0 : -dir; st.box(road ? .17 : .22, .62, road ? .22 : .17, x, 1.45, z, '#0c0c0f', 'satin'); [1.95, 1.76, 1.57].forEach((y, i) => { spots.push([x + fx * .09, y, z + fz * .09, road, 2 - i === 2 ? 0 : 2 - i === 1 ? 1 : 2]); st.box(road ? .1 : .16, .015, road ? .16 : .1, x + fx * .12, y + .075, z + fz * .12, '#0c0c0f', 'satin'); }); }
    const m = new T.InstancedMesh(new T.SphereGeometry(.066, 10, 8), new T.MeshBasicMaterial(), spots.length), M = new T.Matrix4(); m.frustumCulled = false; m.userData.own = true; spots.forEach(([x, y, z], i) => { m.setMatrixAt(i, M.makeTranslation(x, y, z)); m.setColorAt(i, new T.Color()); }); const col = [lin('#ff2a1a', 2.4), lin('#ffa01a', 2.2), lin('#2aff7a', 1.9)], off = [lin('#3a0a08'), lin('#33200a'), lin('#0a2a14')];
    m.show = L => { const k = L.join(); if (m.k === k) return; m.k = k; spots.forEach(([, , , road, i], j) => m.setColorAt(j, (L[road] === i ? col : off)[i])); m.instanceColor.needsUpdate = true; }; return m;
  }
  root.Street = { ground, lampy, tree, crown, bench, furnish, Traffic, lights, rod, ROAD, WALK };
})(this);
