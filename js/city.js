// The city around the club: five cities, each with its own buildings, landmark, street life, sky and weather.
(function (root) {
  const T = THREE, { DOOR_X } = D, { Builder, person, pose } = Models, { lin, canvas, radial, NOISE } = Surfaces, { LAMPS } = Cars, { ROAD, WALK } = Street;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const add = o => new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
  // Shop names, drawn as neon
  const SIGNS = {
    Lisbon: ['Fado', 'Cinema', 'Pastelaria', 'Hotel', 'Tasca', 'Livraria'], Berlin: ['Kino', 'Imbiss', 'Hotel', 'Kneipe', 'Platten', 'Theater'], Miami: ['Motel', 'Arcade', 'Cubano', 'Tattoo', 'Records', 'Diner'],
    Tokyo: ['ラーメン', 'カラオケ', 'ホテル', '居酒屋', '喫茶店', '映画館'], 'New York': ['Deli', 'Jazz', 'Hotel', 'Pizza', 'Diner', 'Cinema'],
  };
  const NEON = ['#ff2f56', '#2fd8ff', '#ffb43a', '#ff4fc4', '#59ff9c', '#8f6bff'], SHOP = ['#ffb066', '#ffd9a0', '#ff8f7a', '#8fd8ff', '#ffc46a', '#ff9ad0'];
  // tall = height of the buildings, tags = neon signs per building, cars = [kind, paint], bus = its paint, left = drives on the left, sky = [top, horizon, glow of the town], stars, clouds, moon = [turn, height, size],
  // air = rain, snow or nothing, lamp = colour of the street lamps
  const PLACE = {
    Lisbon: { tall: .82, roof: 1, tags: 1, cars: [['hatch', '#8f1a22'], ['sedan', '#15171d'], ['kei', '#c9ccd2'], ['hatch', '#1d3f7a'], ['taxi', '#101216'], ['suv', '#5b6068'], ['coupe', '#0f2f2a'], ['hatch', '#aba697']], bus: '#c8940f', tram: 1, sky: ['#04061a', '#2a1634', '#ff7a4a'], stars: 1, clouds: .35, moon: [.12, .15, .03], lamp: '#ff9d4a' },
    Berlin: { tall: 1, tags: 1, cars: [['sedan', '#15171d'], ['suv', '#2b3038'], ['taxi', '#e2d6b0'], ['hatch', '#8b919a'], ['coupe', '#6a1018'], ['sedan', '#23406a'], ['van', '#8d939c'], ['hatch', '#1c3a2c']], bus: '#cf9c10', sky: ['#03060a', '#16242c', '#9fc4d8'], stars: .1, clouds: 1, air: 'snow', lamp: '#ffc890' },
    Miami: { tall: .95, tags: 1, cars: [['cabrio', '#5fc9c4'], ['coupe', '#c4c2bc'], ['cabrio', '#f08fae'], ['suv', '#15161b'], ['coupe', '#e2541a'], ['taxi', '#f0b81e'], ['cabrio', '#b01828'], ['coupe', '#1f3a86']], bus: '#1d8f8a', sky: ['#0a0628', '#4c1648', '#ff5a6a'], stars: .9, clouds: .55, moon: [.14, .15, .04], lamp: '#ff9ac0' },
    Tokyo: { tall: 1.25, tags: 2.6, cars: [['kei', '#b4b8c0'], ['taxi', '#14305a'], ['hatch', '#15171d'], ['kei', '#7fb8c8'], ['van', '#9298a2'], ['sedan', '#c9ccd2'], ['coupe', '#b8141e'], ['taxi', '#1f6a3a']], bus: '#24703f', left: 1, sky: ['#060312', '#1f0f2c', '#ff3a6a'], stars: 0, clouds: 1, air: 'rain', lamp: '#cfe0ff' },
    'New York': { tall: 1.32, tags: 1, cars: [['cab', '#f0a800'], ['suv', '#101217'], ['sedan', '#8d939c'], ['cab', '#f0a800'], ['van', '#8f949c'], ['cab', '#f0a800'], ['sedan', '#1b2a48'], ['suv', '#6a1018']], bus: '#7d8896', sky: ['#040714', '#20283e', '#ffb060'], stars: .3, clouds: .7, moon: [.12, .17, .026], lamp: '#ffb060' },
  };
  // Behind the club the ground falls away like a hill, so the roofs make a skyline with the sky above it.
  const hill = n => (x, z) => { const s = (n - x - z) * Math.SQRT1_2 - n * .6; return s > 0 ? -.5 / n * s * s : 0; };
  const sink = (geo, f, dy = 0) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + dy + f(p.getX(i), p.getZ(i))); return geo; };

  // ---------- buildings: one mesh. Windows, ledges and shop fronts are drawn by the shader. CITY picks the style ----------
  const wallMat = () => new T.ShaderMaterial({
    toneMapped: false, extensions: { derivatives: true }, defines: { CITY: 0 }, uniforms: { A: { value: new T.Color() }, B: { value: new T.Color() }, haze: { value: new T.Color() }, far: { value: 24 }, t: { value: 0 }, uLp: LAMPS.p, uLc: LAMPS.c },
    vertexShader: 'attribute vec2 aU; attribute vec4 aS; attribute vec3 aC; varying vec2 q; varying vec4 s; varying vec3 n, w, sc; void main(){ q = aU; s = aS; n = normal; w = position; sc = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 A, B, haze; uniform float t, far; varying vec2 q; varying vec4 s; varying vec3 n, w, sc; ${NOISE} ${Cars.LIT}
      float rect(vec2 f, vec2 lo, vec2 hi, vec2 e){ vec2 a = smoothstep(lo - e, lo + e, f) * (1. - smoothstep(hi - e, hi + e, f)); return a.x * a.y; }
      void main(){
        float sd = s.x, k = hash(vec2(sd, 1.)), k2 = hash(vec2(sd, 2.)); vec3 wall, c;
        #if CITY == 0
          wall = k < .24 ? vec3(.105, .05, .042) : k < .46 ? vec3(.115, .083, .036) : k < .66 ? vec3(.1, .095, .088) : k < .84 ? vec3(.03, .055, .098) : vec3(.045, .075, .062);
        #elif CITY == 1
          wall = k < .5 ? vec3(.05, .053, .057) : k < .75 ? vec3(.066, .06, .05) : vec3(.036, .042, .05);
        #elif CITY == 2
          wall = k < .3 ? vec3(.115, .06, .085) : k < .6 ? vec3(.05, .1, .105) : k < .85 ? vec3(.11, .1, .095) : vec3(.1, .085, .045);
        #elif CITY == 3
          wall = k < .5 ? vec3(.034, .035, .046) : k < .8 ? vec3(.05, .045, .055) : vec3(.062, .06, .06);
        #else
          wall = k < .5 ? vec3(.085, .032, .023) : k < .78 ? vec3(.062, .04, .03) : vec3(.07, .06, .05);
        #endif
        float tower = step(900., sd); wall *= .75 + .4 * k2; if (tower > .5) wall = vec3(.2, .165, .14); float dist = length(max(-w.xz, 0.));
        if (n.y > .35) {
          #if CITY == 0
            float r = q.x * 5.2, y = q.y * 6.5; c = vec3(.15, .05, .03) * (.55 + .5 * abs(sin(r * 3.1416))) * (.75 + .35 * fract(y)) * (.7 + .6 * noise(w.xz * 2.5)) * (n.z > .2 ? .95 : n.x > .2 ? .62 : .42);
          #else
            vec2 m = min(q, s.yw - q); float rim = 1. - smoothstep(.07, .09, min(m.x, m.y)); c = mix(vec3(dot(wall, vec3(.333))), wall, .5) * (.3 + .9 * rim) * (.7 + .6 * noise(w.xz * 2.5));
            #if CITY == 1
              c += vec3(.03, .034, .038) * smoothstep(.35, .7, noise(w.xz * 1.3 + sd)); // a little snow
            #endif
          #endif
        } else {
          float G = 1.2, H = .64, cols = max(2., floor(s.y / (.44 + .16 * hash(vec2(sd, 5.))))), style = hash(vec2(sd, 6.));
          #if CITY == 1
            cols = max(3., floor(s.y / .42)); H = .56;
          #elif CITY == 3
            cols = max(3., floor(s.y / (.34 + .12 * k2))); H = .5;
          #endif
          float W = s.y / cols; vec2 g = vec2(q.x / W, (q.y - G) / H), i = floor(g), f = fract(g), e = fwidth(g) * .75; float top = step(s.z - .3, q.y);
          float ledge = 1. - smoothstep(.0, .06 + e.y, abs(f.y - .02)), grain = .82 + .36 * noise(q * vec2(9., 14.) + sd), side = min(q.x, s.y - q.x);
          c = wall * grain * (1. + .9 * ledge + .7 * top) * (1. + .5 * (1. - smoothstep(.05, .08, side)));
          #if CITY == 0
            if (k > .66 && k < .84) { vec2 z = fract(q * 6.) - .5; float o = abs(length(z) - .33); c = mix(c * 2.1, c * .8, smoothstep(.05, .13, min(o, abs(abs(z.x) - abs(z.y))))); } // painted tiles
          #elif CITY == 1
            c = wall * grain * (1. - .45 * smoothstep(.045, .02, min(abs(f.x), abs(f.y)))) * (1. + .5 * top); // concrete slabs
          #elif CITY == 2
            c *= 1. + 1.4 * smoothstep(.12, .0, abs(f.y - .06)); // ledges that shade the windows
          #elif CITY == 4
            vec2 b = q * vec2(9., 22.); b.x += .5 * mod(floor(b.y), 2.); float fade = 1. - smoothstep(.25, .8, max(fwidth(b.x), fwidth(b.y))); c *= 1. + fade * (.35 * hash(floor(b)) - .4 * max(step(.86, fract(b.x)), step(.8, fract(b.y))) + .02); c *= 1. + 1.2 * step(s.z - .16, q.y);
          #endif
          if (q.y > G && top < .5) {
            vec2 lo = style < .4 ? vec2(.24, .16) : style < .75 ? vec2(.14, .24) : vec2(.04, .3), hi = style < .4 ? vec2(.76, .88) : style < .75 ? vec2(.86, .84) : vec2(.96, .8);
            #if CITY == 0
              lo = vec2(.3, .1); hi = vec2(.7, .84); float fr = rect(f, lo - vec2(.07, .05), hi + vec2(.07, .06), e); c = mix(c, vec3(.13, .125, .115), fr * .75);
            #elif CITY == 1
              lo = vec2(.16, .3); hi = vec2(.84, .82);
            #elif CITY == 2
              lo = vec2(.08, .28); hi = vec2(.92, .78);
            #elif CITY == 3
              lo = style < .5 ? vec2(.0, .32) : vec2(.1, .22); hi = style < .5 ? vec2(1., .8) : vec2(.9, .84);
            #elif CITY == 4
              lo = vec2(.26, .18); hi = vec2(.74, .86); c = mix(c, vec3(.09, .08, .07), rect(f, vec2(.2, .1), vec2(.8, .19), e) * .8);
            #endif
            float in1 = rect(f, lo, hi, e), r = hash(i + sd * 17.), r2 = hash(i * 1.7 + sd * 5.); vec3 dark = vec3(.007, .01, .019) * (1. + 2. * f.y) + mix(A, B, step(.5, n.x)) * .012;
            #if CITY == 3
              r2 = fract(r2 + .3 * step(.4, r2)); 
            #endif
            vec3 lamp = r2 < .52 ? vec3(1., .56, .2) : r2 < .78 ? vec3(1., .78, .5) : r2 < .93 ? vec3(.5, .7, 1.) : vec3(1., .3, .62); float up = (f.y - lo.y) / (hi.y - lo.y), across = abs(f.x - .5) / (hi.x - .5);
            float cloth = r2 * 7. - floor(r2 * 7.) < .5 ? 1. - .6 * smoothstep(.55, .75, across) : 1.; if (r2 > .86 && r2 < .93) lamp *= .7 + .3 * noise(vec2(t * 2.5 + r * 90., sd)); // a TV
            float lit = .2 + .28 * hash(vec2(sd, 8.));
            #if CITY == 3 || CITY == 4
              lit += .14;
            #endif
            float on = step(1. - lit, r), bar = 1. - .75 * smoothstep(.06, .03, abs(f.x - .5) * (hi.x - lo.x));
            c = mix(c, mix(dark, lamp * (.16 + .62 * up * up + .22 * r) * cloth, on) * bar * (1. - .6 * smoothstep(hi.y - .1, hi.y, f.y)), in1); c *= 1. + .8 * (1. - in1) * smoothstep(.05, .0, abs(f.y - lo.y + .035)) * step(abs(f.x - .5), hi.x - .45); c += wall * on * lamp * 1.1 * exp(-length((f - vec2(.5, .4)) * vec2(1.6, 1.3)) * 3.) * (1. - in1);
            #if CITY == 0
              float rail = step(.45, hash(i + sd * 3.)) * step(abs(f.x - .5), .34); c = mix(c, vec3(.008), rail * (step(abs(f.y - .33), .018 + e.y * .5) + step(f.y, .33) * step(.08, f.y) * step(.6, fract(f.x * 14.)) * step(e.x, .05)) * .85); // balconies
            #elif CITY == 4
              float esc = step(.45, style) * step(abs(q.x - s.y * .5), W * 1.05), slope = abs(fract((q.x - s.y * .5) / W * .5 + .5) * 1. - fract(f.y)); c = mix(c, vec3(.006), esc * max(step(abs(f.y - .1), .035), max(step(slope, .03 + e.y), step(abs(f.y - .3), .012 + e.y * .4))) * .9); // fire escape
            #endif
          } else if (q.y <= G) {
            float pw = .58, u = q.x / pw; vec2 p = vec2(fract(u), q.y); vec2 ep = vec2(fwidth(u), fwidth(q.y)) * .75;
            if (s.w > .5) { // open shop: glass, shelves of goods, a lit fascia
              // A room is drawn behind the glass: the view ray is followed to the floor, the back wall or a side wall
              float id = floor(u), kind = floor(hash(vec2(sd, 31.)) * 4.), Rw = pw * 2., rid = floor(q.x / Rw), door = step(abs(id - floor(s.y / pw * .5)), .1), glass = rect(p, vec2(.05, mix(.16, .03, door)), vec2(.95, .84), ep), fwq = fwidth(q.x) * 8., fine = 1. - smoothstep(.25, .8, fwq); vec3 V = normalize(w - cameraPosition), rd = vec3(n.x > .5 ? -V.z : V.x, V.y, max(n.x > .5 ? -V.x : -V.z, .06)), ro = vec3(q.x - rid * Rw, q.y, 0.), room;
              float tb = .95 / rd.z, ts = rd.x > 0. ? (Rw - ro.x) / rd.x : ro.x / max(-rd.x, 1e-3), tf = rd.y < 0. ? (ro.y - .03) / -rd.y : (.98 - ro.y) / max(rd.y, 1e-3), th = min(tb, min(ts, tf)); vec3 h = ro + rd * th; float dim = 1. - .5 * h.z;
              vec2 g2 = vec2(h.x * 8., h.y * 5.), gi = floor(g2), gf = fract(g2) - .5; float r1 = hash(gi + sd + rid * 7.), item = smoothstep(.02, -.04, max(abs(gf.x) - .2 - .2 * r1, abs(gf.y + .1) - .2 - .14 * hash(gi + 9.))) * step(.18, r1); vec3 goods = .5 + .5 * cos(6.283 * (r1 * 3. + vec3(0., .33, .62)));
              if (th == tb) { vec3 back = sc * (.5 + .5 * h.y); room = kind == 1. ? sc * vec3(.55, .42, .36) * (.8 + .3 * step(.5, fract(h.x * 5.))) : kind == 3. ? mix(sc * 1.1, goods * .1, item * fine) : mix(back, goods * sc * .75, item * fine * .85); if (kind != 1.) room *= 1. - .6 * smoothstep(.06, .02, abs(gf.y + .45)) * fine; }
              else if (th == ts) room = sc * vec3(.5, .45, .42) * (.5 + .5 * h.y); else room = h.y < .5 ? sc * (kind == 2. ? .4 + .2 * mod(floor(h.x * 6.) + floor(h.z * 6.), 2.) : .3 + .12 * step(.5, fract(h.x * 7.))) : sc * .9; room *= dim;
              for (int j = 0; j < 2; j++) { float zz = j == 0 ? .6 : .22; vec3 a = ro + rd * (zz / rd.z); if (zz / rd.z > th) continue; float ci = floor(a.x / .38), hh = hash(vec2(ci + float(j) * 5. + rid * 3., sd + 3.)), x = a.x - (ci + .5) * .38, on = 0.; vec3 k3 = .5 + .5 * cos(6.283 * (hh * 5. + vec3(0., .3, .6))); // two rows of things: guests, dummies, tables, crates
                if (kind == 2. || (kind == 0. && j == 1 && hh > .5)) { on = step(a.y, .2) * step(abs(x), .17); k3 = mix(vec3(.25, .13, .06), .5 + .5 * cos(6.283 * (hash(floor(a.xy * 22.)) * .5 + hh + vec3(0., .33, .67))), step(.13, a.y)); }
                else if (hh > .42) { float bw = mix(.055, .1, smoothstep(.62, .3, a.y)) * (kind == 0. && a.y < .32 ? 1.25 : 1.); on = max(step(abs(x), bw) * step(a.y, .57), step(length(vec2(x, a.y - .65)), .055)); if (a.y > .58) k3 = kind == 0. ? vec3(.7) : vec3(.4, .24, .16); else if (kind != 0. && a.y < .3) k3 = vec3(.05); }
                else if (kind == 1. || kind == 3.) { on = max(step(abs(a.y - .3), .015) * step(abs(x), .14), step(abs(x), .012) * step(a.y, .3)); k3 = vec3(.4, .22, .1); }
                room = mix(room, k3 * sc * (.28 + .5 * a.y) * (j == 0 ? .8 : 1.), on); }
              float pend = length(vec2(fract(h.x / .29) - .5, (h.y - .82) * 3.)); if (th == tb && kind != 2.) room += sc * 1.6 * smoothstep(.2, .05, pend); room += sc * .1; room = mix(room, vec3(.02, .025, .04) + mix(A, B, step(.5, n.x)) * .05, .16);
              c = mix(wall * (.7 + .5 * step(q.y, .16)), room * .8, glass); c *= 1. - .6 * glass * smoothstep(.03, .0, abs(p.y - .66)) * (1. - door * .0) * step(.3, hash(vec2(sd, 77.))); float knob = door * step(abs(p.x - .82), .035) * step(abs(p.y - .4), .09); c = mix(c, vec3(.5, .4, .2), knob);
              float fas = rect(vec2(side, q.y), vec2(.05, .9), vec2(9., 1.12), vec2(.01, ep.y)); c = mix(c, sc * .1 + wall * .4, fas); c += sc * .4 * (1. - smoothstep(.0, .025, abs(q.y - .885)));
            } else { float sh = rect(p, vec2(.08, .0), vec2(.92, .92), ep); c = mix(c, wall * (.35 + .3 * step(.5, fract(q.y * 11.))), sh);
              #if CITY == 1
                float a1 = noise(q * 2.2 + sd * 9.), a2 = noise(q * 3.1 + sd * 5. + 20.); c = mix(c, a2 < .4 ? vec3(.2, .02, .09) : a2 < .6 ? vec3(.02, .12, .2) : vec3(.2, .14, .02), smoothstep(.02, .0, abs(a1 - .5) - .06) * .9); // painted walls
              #endif
            }
          }
          #if CITY == 2
            float fl = floor(g.y), row = step(.5, fract(fl * .5 + .25)); vec3 tube = k2 < .5 ? vec3(1., .12, .5) : vec3(.05, .75, 1.); if (q.y > G) c += tube * row * (smoothstep(.05 + e.y, .0, abs(f.y - .97)) * 1.5 + .16 * exp(-abs(f.y - .97) * 5.)); c += tube * smoothstep(.05, .02, abs(side - .1)) * step(.6, k) * .9; c += wall * tube * 3. * exp(-q.y * .7);
          #elif CITY == 3
            float ad = step(.52, hash(vec2(sd, 44.))) * step(.5, s.w); vec2 z = (q - vec2(s.y * .16, G + .5)) / vec2(s.y * .68, 1.5); // moving pictures on the walls
            if (ad > .5 && z.x > 0. && z.x < 1. && z.y > 0. && z.y < 1.) { float v = sin(z.x * 6. + t * 1.1 + sd) + sin(z.y * 8. - t * .8) + sin((z.x + z.y) * 9. + t * .6); vec3 h = mix(vec3(1., .1, .35), vec3(.05, .6, 1.), .5 + .5 * sin(v + sd * 3.)); h = mix(h, vec3(1., .75, .2), step(.8, sin(v * 2. + t))); vec2 d = fract(q * 22.) - .5; float px = mix(.55, smoothstep(.55, .2, length(d)), 1. - smoothstep(.1, .35, fwidth(q.x) * 22.)); c = h * px * 1.15 * (.65 + .35 * step(.5, fract(z.y * 3. + floor(t * .5 + sd) * .33))); }
          #endif
          c += wall * vec3(1., .5, .2) * 1.7 * exp(-q.y * 1.1);
        }
        c += wall * lampLight(w, n, .3) * 1.1; c += wall * mix(A, B, step(w.z, w.x)) * (n.y > .35 ? .9 : 2.2) * exp(-dist * .3) * (.25 + .75 * smoothstep(.0, 3.5, w.y)); if (tower > .5 && n.y < .35) c += vec3(1., .62, .4) * (.34 * exp(-(s.z - q.y) * .9) + .1); c = mix(c, haze, clamp((dist - 2.) / far, 0., .86) * (1. - .6 * tower));
        gl_FragColor = vec4(c, 1.);
        #include <encodings_fragment>
      }` });
  // Each building: corner x z, size w d h, foot y, number s for its random details, shop, point = pitched roof
  function buildings(list) {
    const P = [], N = [], U = [], S = [], C = [], c = new T.Color(), put = (v, n, u, s, k, order) => { for (const i of order) { P.push(...v[i]); N.push(...n); U.push(...u[i]); S.push(...s); C.push(k.r, k.g, k.b); } }, quad = (v, n, u, s, k) => put(v, n, u, s, k, [0, 1, 2, 0, 2, 3]);
    for (const { x, z, w: w0, d: d0, h: h0, s, shop, y = 0, point, k: K = 1 } of list) { // K = size of the windows and doors
      const w = w0 / K, d = d0 / K, h = h0 / K;
      const y0 = y - .3, y1 = y0 + h0, X = x + w0, Z = z + d0, k = c.set(SHOP[Math.floor(R(s + 40) * SHOP.length)]).convertSRGBToLinear(), f = l => [[0, 0], [l, 0], [l, h], [0, h]];
      quad([[x, y0, Z], [X, y0, Z], [X, y1, Z], [x, y1, Z]], [0, 0, 1], f(w), [s, w, h, shop ? 1 : 0], k); quad([[X, y0, Z], [X, y0, z], [X, y1, z], [X, y1, Z]], [1, 0, 0], f(d), [s + .37, d, h, shop ? 1 : 0], k);
      if (!point) { quad([[x, y1, Z], [X, y1, Z], [X, y1, z], [x, y1, z]], [0, 1, 0], [[0, 0], [w, 0], [w, d], [0, d]], [s, w, h, d], k); continue; }
      const o = .09, r = Math.min(w0, d0) / 2, t = y1 + r * .62, lx = w0 > d0, a = lx ? [x + r, t, z + r] : [x + r, t, z + r], b = lx ? [X - r, t, z + r] : [x + r, t, Z - r], q = [[x - o, y1 - .04, Z + o], [X + o, y1 - .04, Z + o], [X + o, y1 - .04, z - o], [x - o, y1 - .04, z - o]], A = [s, w, h, d], e = r / K, face = (v, n, l) => put(v, n, v.length > 3 ? [[0, 0], [l, 0], [l - e, e], [e, e]] : [[0, 0], [l, 0], [l / 2, e]], A, k, v.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
      if (lx) { face([q[0], q[1], b, a], [0, .85, .53], w); face([q[1], q[2], b], [.53, .85, 0], d); face([q[2], q[3], a, b], [0, .85, -.53], w); face([q[3], q[0], a], [-.53, .85, 0], d); } else { face([q[1], q[2], a, b], [.53, .85, 0], d); face([q[0], q[1], b], [0, .85, .53], w); face([q[3], q[0], b, a], [-.53, .85, 0], d); face([q[2], q[3], a], [0, .85, -.53], w); }
    }
    const g = new T.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['aU', U, 2], ['aS', S, 4], ['aC', C, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.Float32BufferAttribute(a, n))); return g;
  }

  // ---------- real depth for the houses on the club's street: awnings, balconies, ledges, fire escapes ----------
  const CLOTH = [['#8f1d24', '#d9cfbc'], ['#1f5a48', '#d9cfbc'], ['#23365e', '#d9cfbc'], ['#a8641c', '#e2d6bf'], ['#2a2a30', '#8a8478']];
  function relief(g, b, city, face) {
    const K = b.k, L = face ? b.d : b.w, y0 = b.y - .3, top = y0 + b.h, G = y0 + 1.2 * K, H = { Berlin: .56, Tokyo: .5 }[city] || .64, F = H * K, lv = Math.floor((b.h - 1.2 * K - .3 * K) / F + 1e-6), s = b.s, zf = face ? b.x + b.w : b.z + b.d;
    // u along the house, out = distance from the wall
    const box = (w, h, d, u, y, out, c, f) => face ? g.box(d, h, w, zf + out, y, b.z + b.d - u, c, f) : g.box(w, h, d, b.x + u, y, zf + out, c, f), pt = (u, y, out) => face ? [zf + out, y, b.z + b.d - u] : [b.x + u, y, zf + out], bar = (a, e, r, c, f = 'steel') => Street.rod(g, pt(...a), pt(...e), r, c, f, 4);
    const rail = (u0, u1, y, out, c, step = .13, h = .4) => { for (const q of [y + h, y + .06]) bar([u0, q, out], [u1, q, out], .014, c); const n = Math.round((u1 - u0) / step); for (let i = 0; i <= n; i++) bar([u0 + (u1 - u0) * i / n, y, out], [u0 + (u1 - u0) * i / n, y + h, out], .007, c); for (const u of [u0, u1]) { bar([u, y + h, 0], [u, y + h, out], .014, c); bar([u, y + h * .5, 0], [u, y + h * .5, out], .008, c); } };
    if (b.shop) {
      box(L - .16, .33, .07, L / 2, y0 + .905 * K, .03, ['#1a1a20', '#2a1618', '#14241f', '#1b2236'][s % 4], 'satin');
      if (R(s + 61) > .38) { const [c1, c2] = CLOTH[Math.floor(R(s + 62) * 5)], n = Math.round((L - .4) / .21), w = (L - .4) / n, ya = y0 + .92 * K, yb = ya - .36, out = .72; for (let i = 0; i < n; i++) { const a = .2 + i * w, e = a + w, Q = [pt(a, yb, out), pt(e, yb, out), pt(e, ya, .07), pt(a, ya, .07)], V = [pt(a, yb - .11, out), pt(e, yb - .11, out), pt(e, yb, out), pt(a, yb, out)], P = []; for (const q of [Q, V]) for (const j of [0, 1, 2, 0, 2, 3]) P.push(...q[j]); const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(P, 3)); m.computeVertexNormals(); g.add(m, i % 2 ? c1 : c2, [0, .85, .05, 0]); } bar([.2, yb, out], [.2, ya - .25, 0], .012, '#1a1a1f'); bar([L - .2, yb, out], [L - .2, ya - .25, 0], .012, '#1a1a1f'); }
      for (const u of [.12, L - .12]) { box(.05, .16, .06, u, y0 + 1.02, .06, '#17171b', 'satin'); g.ball(.045, .06, .045, ...pt(u, y0 + .98, .13), '#ffd9a0', 'glow', { seg: 7, rows: 6 }); }
    }
    if (city === 'New York' || city === 'Berlin') { const c = city === 'Berlin' ? '#4a4e55' : ['#4a3a30', '#3a2a24', '#5a5044'][s % 3]; box(L + .1, .12, .2, L / 2, top - .12, .06, c, 'matte'); box(L + .04, .08, .1, L / 2, top - .24, .03, c, 'matte'); box(L, .07, .08, L / 2, G - .04, .03, c, 'matte'); if (city === 'New York') for (let u = .12; u < L; u += .3) box(.07, .13, .13, u, top - .24, .05, c, 'matte'); else box(L + .08, .035, .22, L / 2, top, .06, '#cfd8e2', 'matte'); }
    if (city === 'Lisbon') { box(L + .1, .07, .12, L / 2, top - .1, .05, '#b8ad98', 'matte'); box(L, .05, .06, L / 2, G - .04, .02, '#b8ad98', 'matte'); for (let i = 0; i < lv; i++) if (R(s + i * 3 + 5) > .35) { const y = G + i * F + .06, u0 = .3, u1 = L - .3; box(u1 - u0 + .06, .05, .34, L / 2, y - .05, .16, '#a59a86', 'matte'); rail(u0, u1, y, .31, '#0f1512'); if (R(s + i) > .5) for (let u = u0 + .25; u < u1; u += .75) { box(.3, .1, .1, u, y + .28, .36, '#8a4a2a', 'matte'); for (let j = 0; j < 5; j++) g.ball(.07, .06, .07, ...pt(u - .12 + j * .06, y + .41 + (j % 2) * .04, .37), j % 2 ? '#c22a4a' : '#2a6a3a', 'matte', { seg: 5, rows: 4 }); } } }
    if (city === 'Miami') { const c = ['#d9c0c4', '#a8ccc8', '#ddd3bf'][s % 3]; for (let i = 0; i <= lv; i++) box(L + .06, .06, .26, L / 2, G + i * F - .03, .1, c, 'matte'); box(L + .08, .16, .1, L / 2, top - .1, .03, c, 'matte'); box(.34, b.h - 1.5 * K + .5, .16, L / 2, G + .1, .05, c, 'matte'); for (const e of [-.21, .21]) box(.035, b.h - 1.5 * K + .5, .035, L / 2 + e, G + .1, .1, s % 2 ? '#ff4fb0' : '#28e0ff', [0, 1, 1.6, 0]); }
    if (city === 'Tokyo') { for (let i = 0; i < lv * 3; i++) if (R(s * 2 + i) > .55) { const u = .35 + R(s + i * 5) * (L - .7), y = G + Math.floor(i / 3) * F + .02; box(.34, .24, .16, u, y, .08, '#8d9098', 'satin'); face ? g.cyl(.085, .085, .02, zf + .17, y + .11, b.z + b.d - u, '#24262c', 'matte', { rz: Math.PI / 2, seg: 10 }) : g.cyl(.085, .085, .02, b.x + u, y + .11, zf + .17, '#24262c', 'matte', { rx: Math.PI / 2, seg: 10 }); }
      for (let i = 0; i < 2; i++) { const u = i ? L - .14 : .14, c = NEON[(s + i * 3) % 6]; if (R(s + i * 9) < .3) continue; for (let j = 0; j < Math.min(4, Math.floor((b.h - 2.2) / .5)); j++) { const q = [c, '#fff0dc', NEON[(s + j) % 6]][(j + s) % 3], y = G + .15 + j * .47; box(.09, .43, .5, u, y, .32, '#101014', 'satin'); box(.1, .36, .43, u, y + .035, .32, q, [0, 1, .38, 0]); for (let m = 0; m < 2; m++) box(.105, .05, .26, u, y + .1 + m * .14, .32, '#17131a', 'matte'); } } box(L, .05, .05, L / 2, top - .06, .02, '#4a4c55', 'matte'); }
    if (city === 'New York' && lv > 0 && R(s + 71) > .3) { const c = '#0d0d10', u0 = L / 2 - .75, u1 = L / 2 + .75; for (let i = 0; i < lv; i++) { const y = G + i * F + .05; for (let q = 0; q < 5; q++) bar([u0, y, .06 + q * .1], [u1, y, .06 + q * .1], .011, c); rail(u0, u1, y, .5, c, .17, .36); if (i < lv - 1) for (const o of [.18, .34]) bar([u0 + .2 + (i % 2) * .9, y, o], [u1 - .2 - (i % 2) * .9, y + F, o], .016, c); } bar([u0 + .1, G + .05, .5], [u0 + .1, G - .75, .5], .012, c); bar([u0 + .32, G + .05, .5], [u0 + .32, G - .75, .5], .012, c); for (let i = 0; i < 5; i++) bar([u0 + .1, G - .7 + i * .16, .5], [u0 + .32, G - .7 + i * .16, .5], .009, c); }
  }

  // ---------- neon shop signs: one texture and one mesh for all of them ----------
  function signs(list, words) {
    const row = 96, W = 1024, map = canvas(W, row * words.length, x => { x.textBaseline = 'middle'; x.lineJoin = 'round'; words.forEach((t, i) => { // '|' marks upright characters for a sign that hangs downwards
        x.font = '62px "Tilt Neon", "Saira Condensed", "Hiragino Sans", "Noto Sans JP", sans-serif'; const up = t[0] === '|', w = up ? (t.length - 1) * 68 : Math.min(980, x.measureText(t).width), y = (i + .5) * row; x.fillStyle = '#fff';
        if (up) { x.textAlign = 'center'; [...t.slice(1)].forEach((q, k) => { x.save(); x.translate(56 + k * 68, y); x.rotate(-Math.PI / 2); x.fillText(q, 0, 4); x.restore(); }); x.textAlign = 'left'; } else x.fillText(t, 22, y + 3, 980);
        x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(5, y - row / 2 + 7, w + 34, row - 14); words[i] = { t, k: (w + 44) / W, a: (w + 44) / row }; }); });
    const P = [], U = [], C = [], c = new T.Color();
    for (const { x, y, z, i, h, face, tall, col } of list) {
      const s = words[i], w = h * s.a; c.set(col).convertSRGBToLinear().multiplyScalar(2.6); const n = words.length, v0 = 1 - (i + 1) / n, v1 = 1 - i / n;
      // corners run left to right, bottom to top. A tall sign is turned to read downwards.
      const at = (a, b) => { const [p, q] = tall ? [b, -a] : [a, b]; return face ? [x, y + q, z - p] : [x + p, y + q, z]; }, v = [at(0, 0), at(w, 0), at(w, h), at(0, h)], u = [[0, v0], [s.k, v0], [s.k, v1], [0, v1]]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...v[j]); U.push(...u[j]); C.push(c.r, c.g, c.b); }
    }
    const g = new T.BufferGeometry(); [['position', P, 3], ['uv', U, 2], ['color', C, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.userData.own = true; return m;
  }

  // ---------- the sky: stars, moon, clouds lit by the town ----------
  const skyMat = () => new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { hi: { value: new T.Color() }, lo: { value: new T.Color() }, town: { value: new T.Color() }, A: { value: new T.Color() }, B: { value: new T.Color() }, stars: { value: 1 }, clouds: { value: 1 }, moon: { value: new T.Vector4() }, t: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 hi, lo, town, A, B; uniform float stars, clouds, t; uniform vec4 moon; varying vec3 w; ${NOISE}
      void main(){ vec3 d = normalize(w); float turn = atan(d.x - d.z, -d.x - d.z), h = d.y + .42; // turn = left or right of the club, h = height above the roofs
        vec2 q = vec2(turn * 2.6, h * 7.); float m = noise(q + vec2(t * .008, 0.)) * .55 + noise(q * 2.3 + 7. - vec2(t * .012, 0.)) * .3 + noise(q * 5.1 + 3.) * .15, c = smoothstep(.62 - .3 * clouds, .92 - .2 * clouds, m);
        vec3 x = mix(lo, hi, smoothstep(.0, .34, h)); float low = exp(-max(h, 0.) * 9.); x += town * low * .2 + mix(A, B, smoothstep(-.5, .5, turn)) * low * .09;
        vec2 g = vec2(turn * 46., h * 52.), i = floor(g), f = fract(g) - .5; float r = hash(i), s = step(.93, r) * smoothstep(.13, .0, length(f - (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .6)); x += s * stars * vec3(.75, .82, 1.) * smoothstep(.04, .2, h) * (.55 + .45 * sin(t * 1.7 + r * 900.)) * fract(r * 57.);
        if (moon.z > 0.) { vec2 p = vec2(turn - moon.x, h - moon.y) / moon.z; float l = length(p), rim = smoothstep(1., .93, l), sea = noise(p * 2.2 + 4.); x += vec3(1., .93, .8) * (rim * (.8 - .45 * sea * sea) + .1 * exp(-l * .55)); }
        x = mix(x, (lo * .9 + town * .16 * low * 2. + hi) * (.5 + .9 * m), c * .8); gl_FragColor = vec4(x, 1.);
        #include <encodings_fragment>
      }` });

  // ---------- rain and snow, outside the club only ----------
  const airMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: { t: { value: 0 }, n: { value: 10 }, snow: { value: 0 }, c: { value: new T.Color() }, px: { value: 1 } },
    vertexShader: `attribute float aE; uniform float t, n, snow, px; varying float k; float h1(float v){ return fract(sin(v) * 43758.5453); }
      void main(){ vec3 p = position; float v = mix(11., .75, snow), H = 9., y = mod(p.y * H - t * v * (.8 + .4 * h1(p.x * 7.)), H); vec3 q = vec3(p.x * n * 3.1 - n * 1.1, y - .6, p.z * n * 3.1 - n * 1.1); q.x += snow * sin(t * .7 + p.z * 60.) * .35 + (1. - snow) * y * .08; q.z += snow * cos(t * .6 + p.x * 60.) * .35;
        float room = step(-.5, q.x) * step(q.x, n + .6) * step(-.5, q.z) * step(q.z, n + .6); k = (1. - room) * smoothstep(0., .5, y) * (1. - aE * .9); q.y += aE * .55 * (1. - snow); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); gl_PointSize = px * min(n * 4.6 / gl_Position.w, 1.9) * (1.9 + 1.7 * h1(p.z * 9.)); if (room > .5) gl_Position = vec4(9., 9., 9., 1.); }`,
    fragmentShader: 'uniform vec3 c; uniform float snow; varying float k; void main(){ float a = k; if (snow > .5) a *= smoothstep(.5, .1, length(gl_PointCoord - .5)); gl_FragColor = vec4(c * a, 1.); }' });
  function weather(kind, mat) {
    const snow = kind === 'snow', N = snow ? 420 : 620, P = [], E = []; for (let i = 0; i < N; i++) for (let e = 0; e < (snow ? 1 : 2); e++) { P.push(R(i * 3.1), R(i * 5.7 + 2), R(i * 7.3 + 5)); E.push(e); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 1)); mat.uniforms.snow.value = snow ? 1 : 0; mat.uniforms.c.value.copy(snow ? lin('#dfe8f2', .7) : lin('#a8bee0', .26)); const m = snow ? new T.Points(g, mat) : new T.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = 4; return m;
  }
  // Steam rising from the street
  const steamMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'uniform float t; varying vec2 u; varying float s; void main(){ u = uv; vec4 o = modelMatrix * vec4(0., 0., 0., 1.); s = o.x * 3.1 + o.z; vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 q = o.xyz + r * position.x * (.35 + 1.1 * uv.y) + vec3(.5 * uv.y * uv.y, position.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
    fragmentShader: `uniform float t; varying vec2 u; varying float s; ${NOISE} void main(){ vec2 q = vec2(u.x * 2.4 + s, u.y * 2.6 - t * .7); float m = noise(q) * .6 + noise(q * 2.3 - t * .3) * .4, x = abs(u.x - .5) * 2.; gl_FragColor = vec4(vec3(1., .82, .62) * .34 * smoothstep(.32, .8, m) * (1. - x * x) * smoothstep(0., .12, u.y) * pow(1. - u.y, 1.4), 1.); }` });

  // ---------- one landmark for each city, made of simple shapes, 25 to 35 units tall before it is scaled ----------
  const UP = new T.Vector3(0, 1, 0), rod = (g, a, b, r, c, f, seg = 5) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), h = new T.CylinderGeometry(r, r, d.length(), seg); h.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize()))); h.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); g.add(h, c, f); };
  const LAND = {
    Tokyo: { k: .46, side: -.4, back: 1.1, make(g) { const H = 25, w = y => 4.4 * Math.pow(1 - y / H, 1.75) + .22, L = 13, C = ['#ff5a26', [.1, .5, .62, 0]], W = ['#fff0dc', [.1, .5, .8, 0]], at = (i, y) => [[-1, 1, 1, -1][i % 4] * w(y), y, [-1, -1, 1, 1][i % 4] * w(y)]; for (let k = 0; k < L; k++) { const a = H * (1 - Math.pow(1 - k / L, 1.35)), b = H * (1 - Math.pow(1 - (k + 1) / L, 1.35)), c = Math.floor(k / 3) % 2 ? W : C; for (let i = 0; i < 4; i++) { rod(g, at(i, a), at(i, b), .19 - k * .007, ...c); rod(g, at(i, a), at(i + 1, b), .085, ...c, 4); rod(g, at(i + 1, a), at(i, b), .085, ...c, 4); rod(g, at(i, b), at(i + 1, b), .09, ...c, 4); } }
      for (const [y, h, k] of [[8.8, 1.3, 1.28], [17.2, .8, 1.5]]) g.box(w(y) * 2 * k, h, w(y) * 2 * k, 0, y, 0, '#2a2024', 'satin').box(w(y) * 2 * k + .06, h * .45, w(y) * 2 * k + .06, 0, y + h * .3, 0, '#ffd9a0', 'glow'); rod(g, [0, H - 1, 0], [0, H + 5, 0], .13, ...W); g.ball(.3, .3, .3, 0, H + 5, 0, '#ff2a2a', 'hot'); } },
    Berlin: { k: .42, side: -.4, back: 1.1, make(g) { const S = ['#aab4c4', [.6, .35, .16, 0]]; g.cyl(.45, 1, 21, 0, -.3, 0, ...S, { seg: 20 }).ball(2.3, 2.15, 2.3, 0, 22.2, 0, '#c3ccd8', [.9, .22, .24, 0], { seg: 32, rows: 20 }).cyl(2.36, 2.36, .36, 0, 22.1, 0, '#ffe0a8', 'glow', { seg: 36 }).cyl(2.26, 2.26, .16, 0, 21.4, 0, '#ff3a3a', 'glow', { seg: 36 }).cyl(.55, .8, 1.6, 0, 24.1, 0, ...S, { seg: 20 }); for (let i = 0; i < 6; i++) g.cyl(.26 - i * .026, .28 - i * .026, 1.5, 0, 25.6 + i * 1.5, 0, i % 2 ? '#f2f2f2' : '#ff3636', [.1, .5, .6, 0], { seg: 10 }); g.ball(.3, .3, .3, 0, 34.8, 0, '#ff2a2a', 'hot'); for (let i = 1; i < 5; i++) g.cyl(.55 + (5 - i) * .11, .55 + (5 - i) * .11, .12, 0, i * 4.4, 0, '#ff3a3a', 'glow', { seg: 20 }); } },
    Lisbon: { k: .56, side: -.3, back: 1.2, turn: 1, make(g) { const P = (s, y, d = 0) => [s, y, d], C = ['#e03c1e', [.1, .5, .5, 0]], D = 8.2, TOP = 18, A = 8.5; for (const s of [-A, A]) { for (const d of [-.8, .8]) rod(g, P(s, -3, d), P(s, TOP, d), .34, ...C, 4); for (const y of [4, D + 1, 12.6, 15.4, TOP - .3]) rod(g, P(s, y, -.8), P(s, y, .8), .24, ...C, 4); g.ball(.24, .24, .24, ...P(s, TOP + .5), '#ff2a2a', 'hot'); }
      for (const d of [-.75, .75]) { rod(g, P(-34, D, d), P(34, D, d), .28, ...C, 4); const y = s => { const a = Math.abs(s); return a < A ? D + 1 + (TOP - D - 1) * (a / A) ** 2 : TOP - (TOP - D) * Math.min(1, (a - A) / 15) ** .8; }; for (let s = -23; s < 23; s++) { rod(g, P(s, y(s), d), P(s + 1, y(s + 1), d), .11, ...C, 4); rod(g, P(s, y(s), d), P(s, D, d), .04, ...C, 3); if (d > 0) g.ball(.16, .16, .16, ...P(s, y(s) + .05, d), '#ffd9a0', 'hot', { seg: 6, rows: 5 }); } if (d > 0) for (let s = -33; s < 33; s += 1.5) g.ball(.13, .13, .13, ...P(s, D + .5, d), '#ffc27a', 'hot', { seg: 6, rows: 5 }); } } },
    Miami: { k: .56, side: -.42, back: 1.05, turn: 1, make(g) { const bx = (w, h, d, x, y, z, c, f) => g.box(w, h, d, x, y, z, c, f), W = '#c9a8c4', M = [.05, .5, .1, 0]; bx(9, 9, 3, 0, 0, 0, W, M); bx(5, 12.5, 3.2, 0, 0, .1, W, M); bx(1.5, 17.5, 1.6, 0, 0, 1.3, W, M);
      for (const y of [2.6, 4.6, 6.6]) for (const s of [-1, 1]) { bx(2.9, .6, .1, s * 3.1, y, 1.55, '#ffcf8a', [0, 1, .9, 0]); bx(3.2, .12, .5, s * 3.1, y + .85, 1.7, '#ff4fb0', 'hot'); } for (const s of [-1, 1]) { bx(.14, 16, .14, s * .8, 1.2, 2.1, '#28e0ff', 'hot'); bx(.12, 11, .12, s * 2.55, 1.2, 1.72, '#ff4fb0', 'hot'); } bx(9.1, .16, .16, 0, 9, 1.5, '#28e0ff', 'hot'); for (let i = 0; i < 3; i++) bx(2.2 - i * .6, .2, 1.7, 0, 17.6 + i * .45, 1.3, '#ff4fb0', 'hot'); bx(.16, 3, .16, 0, 18.6, 1.3, W, M); } },
    'New York': { k: .44, side: -.4, back: 1.1, make(g, tower) { for (const [w, h] of [[8.4, 13], [6.4, 21], [4.6, 27], [3.2, 30.5]]) tower(w, h); for (const [w, y] of [[4.8, 26.7], [3.4, 30.2]]) g.box(w, .22, w, 0, y, 0, '#ff5aa8', 'hot'); g.cyl(.9, 1.5, 1.6, 0, 30.2, 0, '#d9c8ff', [0, 1, 1.1, 0], { seg: 12 }).cyl(.45, .9, 1.7, 0, 31.8, 0, '#c9a8ff', [0, 1, 1.2, 0], { seg: 12 }).cyl(.08, .24, 6, 0, 33.5, 0, '#cfd3e0', [.8, .3, .3, 0], { seg: 8 }).ball(.3, .3, .3, 0, 39.6, 0, '#ff2a2a', 'hot'); } },
  };

  // ---------- things on the pavement that belong to one city ----------
  const leaf = (g, x, y, z, a, len, drop, c) => { const P = [], N = 5, w = i => .13 * Math.sin(Math.PI * (.12 + .86 * i / N)), at = (i, s) => { const t = i / N, r = len * t, h = .34 * len * t - drop * t * t; return [x + Math.sin(a) * r + Math.cos(a) * s * w(i), y + h - Math.abs(s) * w(i) * .55, z + Math.cos(a) * r - Math.sin(a) * s * w(i)]; }; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const q = [at(i, 0), at(i + 1, 0), at(i + 1, s), at(i, s)]; for (const j of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) P.push(...q[j]); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.computeVertexNormals(); g.add(b, c, 'matte'); };
  const palm = (g, x, z, s) => { const H = 3.1 + R(s) * 1.1, dx = (R(s + 1) - .5) * .7, dz = (R(s + 2) - .5) * .7; let p = [x, -.3, z]; for (let i = 1; i <= 7; i++) { const t = i / 7, q = [x + dx * t * t, -.3 + H * t, z + dz * t * t]; rod(g, p, q, .1 - t * .04, i % 2 ? '#6a4a3a' : '#54392e', 'matte', 7); p = q; } for (let i = 0; i < 11; i++) leaf(g, ...p, i * .571 + R(s + 3) * 6, 1.15 + (i % 3) * .14, .75 + (i % 2) * .45, i % 2 ? '#1f6a4a' : '#2a7f52'); g.ball(.05, .05, .05, x + .16, -.2, z + .16, '#ff5ac0', 'hot').ball(.05, .05, .05, x - .16, -.2, z + .16, '#2ae0ff', 'hot'); };
  const lantern = (g, x, y, z, c) => g.ball(.15, .19, .15, x, y, z, c, [0, 1, 1.1, 0], { seg: 10, rows: 8 }).cyl(.07, .07, .03, x, y + .17, z, '#0c0a0c', 'matte', { seg: 8 }).cyl(.07, .07, .03, x, y - .2, z, '#0c0a0c', 'matte', { seg: 8 });
  // Bulbs on a wire that sags between two points
  const string = (g, a, b, sag, n, c) => { let p = null; for (let i = 0; i <= n; i++) { const t = i / n, q = a.map((v, k) => v + (b[k] - v) * t); q[1] -= sag * 4 * t * (1 - t); if (p) rod(g, p, q, .009, '#0c0c10', 'matte', 3); if (i && i < n) g.ball(.05, .06, .05, q[0], q[1] - .06, q[2], typeof c === 'function' ? c(i) : c, 'hot', { seg: 6, rows: 5 }); p = q; } };
  const PROPS = {
    Lisbon(g, n, X, Z) { const col = i => ['#ffd27a', '#ff8a5a', '#ffd27a', '#7ad0ff'][i % 4]; for (const x of [-4.4, -9, -14]) string(g, [x, 2.7, Z - 2.4], [x - 1.6, 2.5, Z + 8.6], .55, 15, col); for (const z of [-3.6, -8.4]) string(g, [X - 1.8, 2.7, z], [X + 8.6, 2.5, z - 1.6], .55, 15, col); // street party lights
      for (const [x, z] of [[-3, Z - .8], [-6.2, Z - .8], [X - .8, -3.2]]) { g.cyl(.3, .3, .03, x, .1, z, '#c9ccd2', 'steel', { seg: 14 }).cyl(.025, .025, .4, x, -.3, z, '#2a2a30', 'steel', { seg: 6 }); for (const s of [-1, 1]) g.box(.26, .03, .26, x + s * .5, -.02, z, '#c23a24', 'satin').box(.26, .3, .03, x + s * .5, .02, z - .13, '#c23a24', 'satin').box(.03, .28, .03, x + s * .5, -.3, z, '#2a2a30', 'steel'); } // café tables
      for (const q of [-.52, .52]) g.box(.05, .012, 26 + n, X + 2.72 + q, -.62, n / 2 - 6, '#7d8088', 'steel'); },
    Berlin(g, n, X, Z) { const x = -4.2, z = Z - .9; g.box(.06, 2.5, .06, x, -.3, z, '#24262c', 'steel').box(.62, .62, .1, x, 1.95, z, '#1f5fd0', [0, 1, .9, 0]).box(.07, .34, .02, x - .13, 2.12, z + .056, '#ffffff', 'glow').box(.07, .34, .02, x + .13, 2.12, z + .056, '#ffffff', 'glow').box(.3, .07, .02, x, 2.08, z + .056, '#ffffff', 'glow'); // the underground
      for (const s of [-1, 1]) g.box(.05, .5, 1.7, x + s * .62, -.3, z - .1, '#30343c', 'steel').box(.05, .04, 1.7, x + s * .62, .2, z - .1, '#8a919c', 'steel'); g.box(1.24, .02, 1.7, x, -.296, z - .1, '#050507', 'matte'); for (let i = 0; i < 6; i++) g.box(1.16, .012, .05, x, -.284, z - .8 + i * .26, '#ffd9a0', [0, 1, .5 - i * .06, 0]);
      for (let i = 0; i < 4; i++) { const q = X - .75, w = -2.4 - i * .5; g.ring(.17, .012, q - .22, -.1, w, '#9aa0a8', 'steel', { seg: 16 }).ring(.17, .012, q + .22, -.1, w, '#9aa0a8', 'steel', { seg: 16 }).box(.3, .025, .02, q, .1, w, ['#c23a24', '#2a7f52', '#d8b03a', '#3a6fc2'][i], 'satin').box(.02, .22, .02, q - .06, -.08, w, '#22242a', 'steel').box(.1, .03, .05, q - .06, .15, w, '#101014', 'matte'); } }, // bicycles
    Miami(g, n, X, Z) { let s = 5; for (let x = -2.2; x > -16; x -= 3.1) palm(g, x, Z - .85, s++); for (let z = -1.6; z > -16; z -= 3.1) palm(g, X - .8, z, s++); for (let x = -8; x < n + 2; x += 4.4) palm(g, x, Z + 6.4, s++); },
    Tokyo(g, n, X, Z) { for (let i = 0, x = -2.2; x > -13; x -= 1.5, i++) lantern(g, x, 1.5 + (i % 2) * .08, Z - 2.3, i % 3 ? '#ff3a2a' : '#ffd9a8'); for (let i = 0, z = -2.4; z > -13; z -= 1.5, i++) lantern(g, X - 1.85, 1.5 + (i % 2) * .08, z, i % 3 ? '#ff3a2a' : '#ffd9a8');
      for (const [x, z, c, r] of [[-1.7, Z - 2.2, '#e8ecf4', 0], [-2.5, Z - 2.2, '#c22a2a', 0], [X - 1.75, -1.75, '#2a5ac2', 1]]) { const b = (w, h, d, a, y, e, col, f) => r ? g.box(d, h, w, x + e, y, z - a, col, f) : g.box(w, h, d, x + a, y, z + e, col, f); b(.66, 1.35, .5, 0, -.3, 0, c, 'satin'); b(.54, .72, .02, 0, .22, .255, '#dff0ff', [0, 1, 1.1, 0]); for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) b(.06, .14, .02, -.2 + i * .1, .28 + k * .22, .27, ['#ff4a4a', '#2a7fff', '#3ac26a', '#ffb03a'][(i + k) % 4], 'soft'); b(.5, .1, .02, 0, 0, .255, '#0c0c10', 'gloss'); } // drinks machines
      for (const [x, z] of [[-6.6, Z - .5], [-15, Z - .5]]) { g.cyl(.05, .07, 4.4, x, -.3, z, '#3a3a40', 'matte', { seg: 8 }).box(1, .05, .05, x, 3.7, z, '#2a2a30', 'matte').cyl(.15, .15, .5, x + .2, 3, z, '#4a4a52', 'steel', { seg: 10 }); for (const q of [-.4, 0, .4]) rod(g, [x + q, 3.78, z], [x - 8.4 + q, 3.6, z], .012, '#0a0a0c', 'matte', 3); } },
    'New York'(g, n, X, Z) { for (const [x, z] of [[-2.8, Z - .5], [X - .5, -2.8]]) g.cyl(.1, .12, .42, x, -.3, z, '#b8231a', 'satin', { seg: 10 }).ball(.11, .1, .11, x, .13, z, '#b8231a', 'satin').cyl(.05, .05, .3, x, -.06, z, '#8a1a14', 'satin', { rz: Math.PI / 2, seg: 8 }); // hydrants
      for (const x of [-7.6, -12.4]) { g.box(1.5, .34, .95, x, .15, Z - .75, '#c9ccd2', 'steel').box(1.4, .12, .85, x, .5, Z - .75, '#ffd9a0', 'soft').box(.06, .7, .06, x, .5, Z - .75, '#8a8d94', 'steel').cyl(.05, .95, .4, x, 1.2, Z - .75, '#d8432a', 'satin', { seg: 10 }); for (const s of [-.5, .5]) g.cyl(.2, .2, .08, x + s, -.3, Z - .25, '#101014', 'matte', { rx: Math.PI / 2, seg: 12 }); } }, // food carts
  };
  const UMB = new T.SphereGeometry(.42, 12, 5, 0, 6.2832, 0, 1.15).scale(1, .72, 1), POLE = new T.CylinderGeometry(.008, .008, .8, 5);

  class City {
    constructor(view) {
      this.v = view; this.wall = wallMat(); this.dull = Street.lampy(); this.leafy = Street.lampy({ side: T.DoubleSide }, 1); this.ground = Street.ground(view.uRef); this.traffic = new Street.Traffic();
      this.halo = new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2); this.lampGlow = add({ map: radial, color: lin('#ff9d4a', .3) });
      this.sky = new T.Mesh(new T.SphereGeometry(1, 32, 24), skyMat()); this.sky.frustumCulled = false; this.sky.renderOrder = 1; view.scene.add(this.sky); this.airMat = airMat(); this.steam = steamMat(); this.steamGeo = new T.PlaneGeometry(1, 1, 1, 6).translate(0, .5, 0).scale(1, 2.6, 1);
      this.spill = add({ vertexColors: true, side: T.DoubleSide, map: canvas(64, 64, x => { const im = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const e = Math.min(1, Math.min(i, 63 - i) / 15), v = 255 * e * e * (3 - 2 * e) * Math.pow(1 - j / 63, 2.4); im.data.set([v, v, v, 255], (j * 64 + i) * 4); } x.putImageData(im, 0, 0); }) });
    }
    // Fills view.outside and view.traffic for a room of n x n tiles.
    build(n, city, A, B, wide) {
      const out = this.v.outside, U = this.wall.uniforms, own = Math.max(0, D.CITIES.findIndex(c => c.name === city.name)), name = D.CITIES[own].name, pl = PLACE[name], jp = name === 'Tokyo', H = this.hill = hill(n), S = this.sky.material.uniforms, [hi, lo, town] = pl.sky;
      this.n = n; this.name = name; U.A.value.copy(lin(A)); U.B.value.copy(lin(B)); U.haze.value.copy(lin(lo, .42)).add(lin(town, .012)).add(lin(A, .004)).add(lin(B, .004)); U.far.value = n * 1.9; if (this.wall.defines.CITY !== own) { this.wall.defines.CITY = own; this.wall.needsUpdate = true; }
      S.hi.value.copy(lin(hi)); S.lo.value.copy(lin(lo, .8)); S.town.value.copy(lin(town)); S.A.value.copy(lin(A)); S.B.value.copy(lin(B)); S.stars.value = pl.stars; S.clouds.value = pl.clouds; S.moon.value.set(...(pl.moon || [0, 0, 0]), 0); this.lampGlow.color.copy(lin(pl.lamp, .12));
      LAMPS.c.value.copy(lin(pl.lamp, 1.25)); LAMPS.hi.value.copy(lin(hi)); LAMPS.lo.value.copy(lin(lo)); LAMPS.town.value.copy(lin(town)); LAMPS.A.value.copy(lin(A)); LAMPS.B.value.copy(lin(B)); LAMPS.club.value.set(n * .4, 1.2, n * .4);
      const X = this.X = n + 2.1, Z = this.Z = n + 2.6, list = [], tags = [], words = [...SIGNS[name], ...(jp ? SIGNS.Tokyo.map(w => '|' + w) : [])], shared = (g, m) => { const o = new T.Mesh(g, m); o.userData.shared = true; return o; };
      // Where the landmark stands: behind the right-hand wall, turned to the viewer
      const L = LAND[name], q2 = Math.SQRT1_2, k = L.k * n / 10 * (wide ? .56 : .74), at = [n / 2 + (L.side * n - L.back * n) * q2, n / 2 - (L.side * n + L.back * n) * q2], ly = H(...at) - (wide ? -.06 : .05) * n;
      const put = (x, z, w, d, h, shop, k = 1.2, high = pl.tall) => { const s = list.length + 1 + own * 37, a = Math.hypot(x + w / 2 - at[0], z + d / 2 - at[1]); if (a < n * .27) return s; const front = (x + w / 2 - at[0] + z + d / 2 - at[1]) * q2, off = Math.abs(x + w / 2 - at[0] - z - d / 2 + at[1]) * q2; if (front > 0 && front < n * .5 && off < n * .3) h = Math.min(h, 2.6 / high); list.push({ x, z, w, d, h: h * high, s, shop, k, y: H(x + w / 2, z + d / 2), point: pl.roof && h * high < 7 }); return s; };
      const sign = (i, face, along, y0, s) => { const up = (R(s * 3.3) < .5) === !!(i % 2), h = .5, col = NEON[(s * 5) % 6], id = s % 6, p = face ? { x: n + (up ? .12 : .2), z: along, y: y0 + (up ? 3.75 : 1.95) } : { x: along, z: n + (up ? .12 : .2), y: y0 + (up ? 3.75 : 1.95) }; tags.push(up ? { ...p, i: id + (jp ? 6 : 0), h, face, tall: 1, col } : { ...p, i: id, h, face, col }); };
      // Neighbours on the club's own street, left and right, with shops on the ground floor
      let i = own * 53; for (let x = -1.1; x > -26; i++) { const w = 2.7 + R(i) * 1.5; x -= w; const s = put(x, n - 3.4, w - .06, 3.4, 4 + R(i + 5) * 2.4, R(i + 9) > .2, 1.5), y = H(x + w / 2, n - 1.7) - .3; for (let k = 0; k < pl.tags - R(i + 21) * .6; k++) sign(i + k, 0, x + w * [.28, .74, .06][k % 3], y, s + k); }
      for (let z = -1.1; z > -26; i++) { const w = 2.7 + R(i) * 1.5; z -= w; const s = put(n - 3.4, z, 3.4, w - .06, 4 + R(i + 5) * 2.6, R(i + 9) > .2, 1.5), y = H(n - 1.7, z + w / 2) - .3; for (let k = 0; k < pl.tags - R(i + 21) * .6; k++) sign(i + k, 1, z + w * [.8, .3, .98][k % 3], y, s + k); }
      // The blocks behind, down the hill
      const rows = Math.round(n * .5); for (let k = 0; k < 2; k++) for (let r = 0; r < rows; r++) for (let q = n - 4.6; q > -n * 1.7 - 6; i++) { const w = 2.6 + R(i) * 1.7, dp = 3.1; q -= w; const back = -1.3 - (r + 1) * (dp + .35), h = 2.3 + Math.min(r, 3) * .7 + R(i + 5) * (r ? 2.2 : 1.1) + (r > 2 && R(i + 31) > .7 ? 2.8 : 0); if (k && q > back - dp && back < -1 && q < -1.2) continue; k ? put(q, back, w - .1, dp, h) : q + w > -1 || q < back ? put(back, q, dp, w - .1, h) : 0; }
      const g2 = new Builder(); L.make(g2, (w, h) => list.push({ x: at[0] - w * k / 2, z: at[1] - w * k / 2, w: w * k, d: w * k, h: h * k + .3, s: 902 + w, y: ly }));
      const mark = this.mark = g2.build(this.dull); mark.castShadow = mark.receiveShadow = false; mark.scale.setScalar(k); mark.position.set(at[0], ly, at[1]); mark.rotation.y = L.turn ? Math.PI / 4 : 0; out.add(mark);
      const mesh = new T.Mesh(buildings(list), this.wall); mesh.castShadow = mesh.receiveShadow = false; mesh.matrixAutoUpdate = false; out.add(mesh);
      out.add(signs(tags, words));
      // Flat strips, cut into short pieces so that they can follow the hill
      const g = new Builder(), o = new Builder(), road = [0, .5, 0], pave = [0, .7, 0], flat = (x0, x1, z0, z1, y, c, f, cut = 2.6) => { const w = x1 - x0, d = z1 - z0; g.add(new T.PlaneGeometry(w, d, Math.ceil(w / cut), Math.ceil(d / cut)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), c, f); }, E = -n * 1.4 - 12, F = n + 60, x1 = X + ROAD, z1 = Z + ROAD;
      flat(X, x1, E, F, -.62, '#ffffff', road, 3); flat(E, X, Z, z1, -.62, '#ffffff', road, 3); flat(x1, F, Z, z1, -.62, '#ffffff', road, 6); for (const q of [[E, X, E, Z, 2.6], [x1, x1 + 14, E, Z, 3], [x1 + 14, F, E, Z, 9], [E, X, z1, z1 + 14, 3], [E, X, z1 + 14, F, 9], [x1, F, z1, F, 9]]) flat(...q.slice(0, 4), -.3, '#ffffff', pave, q[4]);
      const kerb = (a, b, c, d) => { const r = a === b, len = r ? d - c : b - a; g.add(new T.PlaneGeometry(len, .32, Math.ceil(len / 2.6), 1).rotateY(r ? Math.PI / 2 : 0).translate((a + b) / 2, -.46, (c + d) / 2), '#ffffff', pave); }; kerb(E, X, Z, Z); kerb(X, X, E, Z); kerb(x1, F, Z, Z); kerb(X, X, z1, F);
      const G = this.ground, gu = G.own; gu.uE.value.set(X, Z); gu.uHand.value = pl.left ? -1 : 1; gu.uMid.value.copy(lin(name === 'New York' ? '#d8a51e' : '#a8a498')); if (G.defines.CITY !== own) { G.defines.CITY = own; G.needsUpdate = true; }
      const floor = this.floor = g.build(this.ground); sink(floor.geometry, H); floor.castShadow = false; out.add(floor);
      // light from the shop windows on the pavement
      const P = [], C = [], Q = [], c = new T.Color(), spill = (a, b, k) => { for (const [p, u, l] of [[a[0], 0, 1], [a[1], 1, 1], [b[1], 1, 0], [a[0], 0, 1], [b[1], 1, 0], [b[0], 0, 0]]) { P.push(p[0], -.28, p[1]); Q.push(u, l); C.push(k.r * .3, k.g * .3, k.b * .3); } };
      for (const b of list) if (b.shop) { c.set(SHOP[Math.floor(R(b.s + 40) * SHOP.length)]).convertSRGBToLinear(); if (b.z === n - 3.4) spill([[b.x - .5, n], [b.x + b.w + .5, n]], [[b.x - .5, n + 2.5], [b.x + b.w + .5, n + 2.5]], c); else spill([[n, b.z + b.d + .5], [n, b.z - .5]], [[n + 2.1, b.z + b.d + .5], [n + 2.1, b.z - .5]], c); }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); sg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const sm = new T.Mesh(sink(sg, H), this.spill); sm.renderOrder = 1; out.add(sm);
      for (const b of list) if (b.k === 1.5 && b.x > -17 && b.z > -17) relief(o, b, name, b.z === n - 3.4 ? 0 : 1);
      // roofs: tanks, air units, aerials
      if (!pl.roof) for (const b of list) { const y = -.3 + b.y + b.h, x = b.x + b.w * (.3 + R(b.s) * .4), z = b.z + b.d * (.3 + R(b.s + 1) * .4), k = R(b.s + 2) * (name === 'New York' ? .55 : 1); if (b.s > 900 || b.x < -16 || b.z < -16) continue; if (k < .3) { o.cyl(.34, .34, .62, x, y + .38, z, '#3a271f', 'matte', { seg: 10 }).cyl(.02, .38, .24, x, y + 1.0, z, '#1c1614', 'matte', { seg: 10 }); for (const [a, e] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) o.box(.04, .4, .04, x + a, y, z + e, '#15141a', 'matte'); } else if (k < .75) o.box(.7, .34, .5, x, y, z, '#1f1f27', 'satin').cyl(.16, .16, .03, x, y + .34, z, '#0c0c10', 'matte', { seg: 10 }).box(.4, .22, .4, x - .5, y, z + .6, '#1a1a21', 'satin'); else o.cyl(.012, .02, 1.5, x, y, z, '#2a2a33', 'steel', { seg: 5 }).box(.02, .02, .5, x, y + 1.1, z, '#2a2a33', 'steel').ball(.035, .035, .035, x, y + 1.52, z, '#ff2a2a', 'hot', { seg: 6, rows: 5 }); }
      else for (const b of list) if (R(b.s + 2) < .5 && b.x > -14 && b.z > -14) o.box(.26, .7, .26, b.x + b.w * .3, -.3 + b.y + b.h + .1, b.z + b.d * .62, '#8a7a6a', 'matte').box(.32, .06, .32, b.x + b.w * .3, .5 + b.y + b.h, b.z + b.d * .62, '#7a3a26', 'matte');
      // lamps, planters. The parts are placed on flat ground and sink with the hill.
      const st = new Builder(); this.posts = [[X - .35, 1], [X - .35, n * .55 + 1], [n * .45 + 3, Z - .3], [-3.4, Z - .3], [-10, Z - .3], [X - .35, -6], [x1 + .4, n * .3], [n * .4, z1 + .4], [x1 + .4, -7], [x1 + 3.2, z1 + 3.2], [-5, z1 + .4], [x1 + .4, z1 + 6.5]]; this.posts.forEach(([x, z], i) => LAMPS.p.value[i].set(x, 2.45 + H(x, z), z));
      for (const [x, z] of this.posts) st.cyl(.09, .12, .1, x, -.3, z, '#16151a', 'satin', { seg: 10 }).cyl(.03, .045, 2.7, x, -.25, z, '#16151a', 'satin', { seg: 8 }).cyl(.17, .07, .1, x, 2.43, z, '#16151a', 'satin', { seg: 12 }).ball(.12, .14, .12, x, 2.62, z, pl.lamp, 'glow').cyl(.02, .19, .1, x, 2.73, z, '#16151a', 'satin', { seg: 12 });
      if (name !== 'Miami') for (const z of [n * .3, n * .78]) { st.box(.7, .34, 1.3, X - .55, -.3, z, '#131217', 'satin').box(.74, .02, 1.34, X - .55, -.02, z, A, 'soft'); for (let i = 0; i < 16; i++) st.ball(.17, .15, .17, X - .55 + Math.sin(i * 2.1) * .2, .12 + (i % 3) * .08, z - .52 + i * .07, i % 2 ? '#0f3320' : '#174a2c', 'matte', { seg: 7, rows: 5 }); }
      PROPS[name](st, n, X, Z); Street.furnish(st, name, n, X, Z, E); this.signal = Street.lights(st, X, Z); this.v.traffic.add(this.signal); const roofs = o.p.length ? o.build(this.dull) : null; if (roofs) { roofs.castShadow = false; out.add(roofs); } const street = st.build(this.leafy); sink(street.geometry, H); street.castShadow = false; out.add(street);
      for (const [x, z] of this.posts) { const p = shared(this.halo, this.lampGlow); p.scale.set(5, 1, 5); p.position.set(x, -.27 + H(x, z), z); out.add(p); }
      const cars = [], pick = i => { const [kind, c] = pl.cars[i % pl.cars.length]; return { kind, c }; }, hand = pl.left ? -1 : 1; let ci = 0;
      for (let z = -9; z < Z - 4; z += 4.7, ci++) if (ci % 4 !== 2) cars.push({ ...pick(ci * 3), x: X + .98, z, ry: pl.left ? Math.PI : 0 }); for (let x = -9; x < X - 4; x += 5.1, ci++) if (ci % 5 !== 1) cars.push({ ...pick(ci * 3 + 1), x, z: Z + 4.27, ry: pl.left ? -Math.PI / 2 : Math.PI / 2 });
      for (const [axis, at, dir, list] of [['z', X + 2.72, 1, [pl.tram ? { kind: 'tram', c: '#f2ae12' } : pick(0), pick(4), pick(2)]], ['z', X + 4.38, -1, [pick(5), pick(1), pick(3)]], ['x', Z + 2.6, 1, [pick(6), { kind: 'bus', c: pl.bus }]], ['x', Z + .92, -1, [pick(7), pick(0), pick(4)]]]) list.forEach((c, i) => cars.push({ ...c, axis, at, dir: dir * hand, s: (i + .2) * (n + 38) / list.length, v: c.kind === 'bus' || c.kind === 'tram' ? 2.9 : 3.9 + R(i * 3 + at) * 1.3 }));
      this.traffic.build(this.v.traffic, { n, X, Z, H, cars, hand });
      this.walkers = Array.from({ length: 8 }, (_, i) => { const dress = i % 3 === 1, p = person({ skin: (i * 2) % 5, hair: D.HAIRC[i % 7], hs: dress ? 'long' : ['short', 'bun', 'quiff', 'afro'][i % 4], fit: dress ? 'dress' : i % 2 ? 'shirt' : 'jacket', top: D.COLORS[(i * 3) % 10], bot: '#121116', acc: '' }); p.userData.way = { side: i % 2, off: i % 2 ? X - 1.15 + (i % 3) * .3 : Z + 6.3 + (i % 3) * .5, dir: i % 4 < 2 ? 1 : -1, v: .75 + (i % 3) * .14, p: i * 6.3 % (n + 22), step: i }; p.userData.way.off = i % 2 ? X - 1.35 + (i % 3) * .3 : z1 + .65 + (i % 3) * .4;
        if (pl.air === 'rain') { const u = new T.Mesh(UMB, this.umb = this.umb || ['#c22a3a', '#e8ecf4', '#1b2440'].map(c => new T.MeshStandardMaterial({ color: lin(c), side: T.DoubleSide, roughness: .4, envMapIntensity: .8 }))), s = new T.Mesh(POLE, Models.SOLID.clone()); u.material = this.umb[i % 3]; s.material = this.umb[2]; u.userData.shared = s.userData.shared = true; u.position.set(.12, 1.42, .1); s.position.set(.12, 1.32, .1); u.castShadow = true; p.add(u, s); p.userData.hold = 1; }
        this.v.traffic.add(p); return p; });
      this.sky.scale.setScalar(n * 16); this.air = null; if (pl.air) { this.air = weather(pl.air, this.airMat); this.airMat.uniforms.n.value = n; out.add(this.air); }
      if (name === 'New York') for (const [x, z] of [[X + 3.6, n * .35], [-5, Z + 2.6], [X + 2.6, -8]]) { const m = shared(this.steamGeo, this.steam); m.position.set(x, -.6 + H(x, z), z); m.renderOrder = 4; m.frustumCulled = false; out.add(m); }
    }
    move(t) {
      const n = this.n, H = this.hill; if (still) t = 20; this.wall.uniforms.t.value = this.steam.uniforms.t.value = t; this.airMat.uniforms.t.value = t; this.airMat.uniforms.px.value = this.v.H / 760 * this.v.r.getPixelRatio(); this.sky.material.uniforms.t.value = t; this.sky.position.copy(this.v.cam.position);
      this.ground.own.uTm.value = this.leafy.own.uTm.value = t; this.traffic.move(t); const dt = this.traffic.dt, L2 = this.traffic.light; this.signal.show(L2);
      for (const w of this.walkers) { const c = w.userData.way, k = c.side ? this.Z : this.X, at = d => c.dir > 0 ? d - 11 : n + 11 - d; let d = c.p, q = at(d); // wait at the kerb while cars have green
        const next = q + c.dir * .5, on = v => v > k && v < k + ROAD, wait = !on(q) && on(next) && !this.traffic.cross[c.side]; if (!c.set) { c.set = 1; if (on(q)) { c.p = (c.p + ROAD + .6) % (n + 22); q = at(c.p); d = c.p; } } c.go = (c.go || 0) + ((wait ? 0 : 1) - (c.go || 0)) * Math.min(1, dt * 6); if (still) c.go = 1; const v = c.v * (on(q) ? 1.5 : 1) * c.go; c.p = (d + v * dt) % (n + 22); c.step += v * dt * 9; q = at(c.p);
        const x = c.side ? c.off : q, z = c.side ? q : c.off, low = Math.max(0, Math.min(1, (q - k + .1) / .2)) * Math.max(0, Math.min(1, (k + ROAD + .1 - q) / .2)); w.position.set(x, -.3 - .32 * low + H(x, z), z); w.rotation.y = c.side ? (c.dir > 0 ? 0 : Math.PI) : c.dir * Math.PI / 2; pose(w, still || c.go < .15 ? '' : 'walk', c.step, 1, w.userData.hold); }
    }
  }
  root.City = City; City.PLACE = PLACE;
})(this);
