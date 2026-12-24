// The houses of the city. A style is picked for each one (stone, loft, glass or ribbon windows), then a shader draws its front:
// frames, glass that mirrors the sky, rooms with depth behind the lit windows, shop fronts, light that washes up the walls, and the roof.
// All houses together are one mesh. Real parts (sills, cornices, balconies, roof gardens) are added in city.js and roofs.js.
(function (root) {
  const T = THREE, { NOISE } = Surfaces, { LAMPS } = Cars, R = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const SHOP = ['#ffb066', '#ffd9a0', '#ff8f7a', '#8fd8ff', '#ffc46a', '#ff9ad0'];
  // kinds: 0 stone front with single windows, 1 loft with big steel windows, 2 glass, 3 long bands of windows. up = share of houses with light on the front
  const LOOK = {
    Lisbon: { kinds: [0], walls: ['#e8c39a', '#d98468', '#e2ab4e', '#8fb4c9', '#efe4d2', '#a9c39c', '#e6a08c'], up: .55 },
    Berlin: { kinds: [0, 0, 1, 2, 0], walls: ['#bdb5a2', '#969ba4', '#c9a27c', '#7b8390', '#d6cdb8', '#a8786a'], up: .5 },
    Miami: { kinds: [3, 3, 2, 3], walls: ['#f2c6cf', '#b4dfda', '#f6e7cd', '#f4bf98', '#e4ebf4', '#d8c4ea'], up: .7 },
    Tokyo: { kinds: [2, 3, 1, 2], walls: ['#878ea0', '#b7bac6', '#666c7c', '#a8988e', '#75869a'], up: .4 },
    'New York': { kinds: [0, 1, 0, 1, 2], walls: ['#a04a34', '#7f3a2a', '#bd8a60', '#cfc0a4', '#8a5442'], up: .5 },
  };
  const G = 1.2, TOP = .42, FLOOR = [.84, .96, .74, .78], WIDE = [.66, 1.02, .5, .9]; // ground floor, cornice, height of a floor and width of a window for each kind, before k
  // Fills in the missing facts of a house: kind, colour, light, floors. Whole floors only, so that no window is cut off.
  function style(b, city) {
    const l = LOOK[city], s = b.s, k = b.k || 1; b.kind = b.kind ?? l.kinds[Math.floor(R(s * 1.9 + 11) * l.kinds.length)]; b.wall = b.wall || l.walls[Math.floor(R(s * 2.7 + 5) * l.walls.length)]; b.lit = b.lit ?? (R(s * 3.1 + 2) < l.up ? 1 : 0);
    const F = b.F = FLOOR[b.kind], g = b.g = b.high ? .12 : G; b.lv = Math.max(1, Math.round((b.h / k - g - TOP) / F)); b.h = (g + b.lv * F + TOP) * k; b.edge = b.kind === 2 ? .06 : .2; b.cols = w => Math.max(b.kind === 1 ? 1 : 2, Math.round((w / k - b.edge * 2) / WIDE[b.kind])); return b;
  }
  const mat = () => new T.ShaderMaterial({
    toneMapped: false, extensions: { derivatives: true }, defines: { CITY: 0 },
    uniforms: { A: { value: new T.Color() }, B: { value: new T.Color() }, haze: { value: new T.Color() }, far: { value: 24 }, t: { value: 0 }, uHi: LAMPS.hi, uLo: LAMPS.lo, uTown: LAMPS.town, uLp: LAMPS.p, uLc: LAMPS.c },
    vertexShader: 'attribute vec2 aU; attribute vec4 aS, aT; attribute vec3 aC, aW; varying vec2 q; varying vec4 s, k; varying vec3 n, w, sc, wc; void main(){ q = aU; s = aS; k = aT; n = normal; w = position; sc = aC; wc = aW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // s = random number, width, height, shop (roof: depth). k = kind (roof: what covers it), light on the front, height of a floor, windows in a row
    fragmentShader: `uniform vec3 A, B, haze, uHi, uLo, uTown; uniform float t, far; varying vec2 q; varying vec4 s, k; varying vec3 n, w, sc, wc; ${NOISE} ${Cars.LIT}
      float rect(vec2 f, vec2 lo, vec2 hi, vec2 e){ vec2 a = smoothstep(lo - e, lo + e, f) * (1. - smoothstep(hi - e, hi + e, f)); return a.x * a.y; }
      float line(float x, float w, float e){ return 1. - smoothstep(w - e, w + e, abs(x)); }
      void main(){
        float sd = floor(s.x * 100. + .5) * .01, h1 = hash(vec2(sd, 1.)), h2 = hash(vec2(sd, 2.)), h3 = hash(vec2(sd, 3.)), dist = length(max(-w.xz, 0.)), club = exp(-dist * .28), street = exp(-max(q.y, 0.) * .85); bool sideOn = n.x > .5; vec3 wall = wc * (.82 + .3 * h1), c = vec3(0.), glow = vec3(0.), lampC = uLc * .8;
        vec3 sky = mix(uLo, uHi, .45) * 1.1 + vec3(.05, .06, .095), light;
        if (n.y > .35) { // ---------- roofs
          light = sky * 1.35 + mix(A, B, step(w.z, w.x)) * .1 * club; float grit = noise(w.xz * 2.5);
          #if CITY == 0
          if (n.y < .95) { float r = q.x * 5.2, y = q.y * 6.5; vec3 tile = mix(vec3(.62, .24, .13), vec3(.78, .42, .24), hash(vec2(floor(r), floor(y)) + sd)); float round = abs(sin(r * 3.1416)); c = tile * (.45 + .65 * round) * (.7 + .4 * fract(y)) * (.75 + .45 * grit) * (n.z > .2 ? 1.15 : n.x > .2 ? .7 : .45) * light; c += tile * (uTown * .05 + lampC * .1) * (n.z > .2 ? 1. : .5) * round; }
          else
          #endif
          { vec2 m = min(q, s.yw - q); float rim = min(m.x, m.y), kind = floor(k.x + .5), e = fwidth(q.x) * 1.2 + .003; vec2 mid = (q - s.yw * .5) / (s.yw * .5);
            if (rim < .1) c = mix(wall, vec3(.7), .3) * light * 1.7; // the top of the wall
            else {
              if (kind < .5) c = vec3(.2, .2, .215) * (.6 + .5 * noise(w.xz * 14.) + .3 * grit); // gravel
              else if (kind < 1.5) { vec2 g = abs(fract(q / vec2(1.1, 2.3)) - .5); c = vec3(.34, .35, .38) * (.7 + .4 * grit) * (1. - .4 * line(max(g.x - .5, g.y - .5), .012, e)); }
              else if (kind < 2.5 || kind > 3.5) { float p = q.x / .16; c = vec3(.42, .25, .14) * (.65 + .5 * hash(vec2(floor(p), floor(q.y / 1.7 + hash(vec2(floor(p), 3.)) * 5.)) + sd)) * (1. - .55 * line(abs(fract(p) - .5) - .5, .05, e * 6.)); } // wooden deck
              else { float gr = noise(w.xz * 9.) * .5 + noise(w.xz * 23.) * .5; c = mix(vec3(.07, .16, .06), vec3(.2, .3, .1), gr); c = mix(c, vec3(.36, .33, .29) * (.8 + .3 * grit), step(abs(mid.x * .9), .16)); } // garden with a path
              c *= light * (.5 + .5 * smoothstep(.1, .5, rim)); if (kind > 1.5) { vec3 warm = vec3(1., .6, .28); glow += c / (light + .02) * warm * (.42 * exp(-dot(mid, mid) * 1.7) + .5 * exp(-rim * 5.)); }
              #if CITY == 1
                c = mix(c, vec3(.75, .8, .9) * light * .85, smoothstep(.35, .62, noise(w.xz * 1.3 + sd) * .7 + grit * .3) * (kind > 1.5 ? .35 : .8)); // snow
              #elif CITY == 3
                if (kind < 1.5) glow += mix(uLo, uTown, .25) * .16 * smoothstep(.45, .7, noise(w.xz * .9 + sd)); // rain water
              #endif
            }
          }
        } else { // ---------- fronts
          float G = s.w < -.5 ? .12 : ${G.toFixed(2)}, H = k.z, cols = floor(k.w + .5), kind = floor(k.x + .5), mg = kind > 1.5 && kind < 2.5 ? .06 : .2, W = (s.y - 2. * mg) / cols, side = min(q.x, s.y - q.x), top = s.z - ${TOP}, fw = fwidth(q.x) + fwidth(q.y); vec2 g = vec2((q.x - mg) / W, (q.y - G) / H), i = floor(g), f = fract(g), e = fwidth(g) * .8; e = min(e, vec2(.3));
          float face = sideOn ? .5 : 1., grain = .86 + .28 * noise(q * vec2(3., 1.6) + sd) , fine = 1. - smoothstep(.018, .07, fw); vec3 V = normalize(w - cameraPosition); float tall = q.y * 1.3;
          light = sky * face * (.75 + .25 * smoothstep(0., s.z, q.y)) + lampC * .2 * street + (sideOn ? B : A) * .36 * club * smoothstep(.5, 3.5, w.y);
          vec3 alb = wall * grain; float edgeL = line(side - .035, .035, .012 + fw), storey = q.y > G && q.y < top ? 1. : 0.; // the lit corner of the house
          if (k.y > .5) { float y = max(q.y - G * .75, 0.), px = abs(fract(g.x + .5) - .5) * W, cone = exp(-pow(px / (.07 + .16 * y), 2.)) * exp(-y * .62) * smoothstep(0., .1, y); vec3 warm = mix(vec3(1., .66, .34), vec3(1., .84, .62), h3); light += warm * (kind > 1.5 ? .24 * exp(-(top - q.y) * .8) * step(q.y, top + .3) : .62 * cone + .2 * exp(-max(top - q.y, 0.) * 1.6) * step(q.y, top)); }
          #if CITY == 0
            if (h2 > .52 && storey > .5) { vec2 z = fract(q * 5.) - .5; float o = min(abs(length(z) - .34), abs(abs(z.x) - abs(z.y))), on = smoothstep(.1, .03, o); alb = mix(alb, mix(vec3(.86, .88, .9), vec3(.12, .24, .5), on * .85), .72 * (.35 + .65 * fine)); if (fine < .5) alb = mix(alb, vec3(.42, .5, .64), .4); } // painted tiles
          #elif CITY == 4
            if (kind < 1.5) { vec2 b = q * vec2(7., 17.); b.x += .5 * mod(floor(b.y), 2.); float fd = 1. - smoothstep(.2, .7, max(fwidth(b.x), fwidth(b.y))); alb *= 1. + fd * (.3 * hash(floor(b)) - .32 * max(step(.88, fract(b.x)), step(.82, fract(b.y)))); }
          #elif CITY == 1
            if (kind < .5 && q.y < G + H) alb *= 1. - .3 * line(fract(q.y / .24) - .5, .06, .02 + fwidth(q.y) * 4.) * fine; // cut stone
          #endif
          if (q.y >= top || (q.y < G && s.w < 0.)) { // cornice, or the foot of an upper part
            float y = (q.y - top) / ${TOP}; alb = mix(wall, vec3(.8, .76, .68), kind < 1.5 ? .35 : .05) * (.8 + .2 * step(.42, y)) * (1. - .5 * line(y - .42, .04, .02 + fw * 2.) - .4 * line(y - .05, .05, .03 + fw * 2.)); if (kind < 1.5) alb *= 1. - .35 * step(.12, y) * step(y, .38) * step(.5, fract(q.x * 5.)) * fine; c = alb * light * 1.15;
            #if CITY != 2
            if (kind > 1.5 && k.y > .5) { glow += mix(mix(A, vec3(1., .75, .45), .5), vec3(.75, .88, 1.), step(.6, h2)) * line(y - .55, .1, .04 + fw) * .85; }
            #endif
          } else if (q.y > G) { // ---------- the floors with windows
            bool inside = g.x > 0. && g.x < cols; float r = hash(i + sd * 17.), r2 = hash(i * 1.7 + sd * 5.), r3 = hash(i * 2.3 + sd * 3.); vec2 lo, hi; vec3 frame = mix(vec3(.9, .87, .8), wall, .25); float stone = 0., bars = 0.;
            if (kind < .5) { lo = vec2(.27, .16); hi = vec2(.73, .84); if (h3 > .55) { float a = (f.x - .5) / .23; hi.y = .86 - .1 * a * a; } } else if (kind < 1.5) { lo = vec2(.09, .13); hi = vec2(.91, .86); if (h3 > .5) { float a = (f.x - .5) / .41; hi.y = .88 - .1 * a * a; } frame = vec3(.05); }
            else if (kind < 2.5) { lo = vec2(.03, .13); hi = vec2(.97, .985); frame = vec3(.12, .13, .15); } else { lo = vec2(-.1, .33); hi = vec2(1.1, .86); frame = vec3(.1); }
            vec2 a = (f - lo) / (hi - lo); float win = inside ? rect(f, lo, hi, e * .7) : 0.; if (kind > 2.5) win = rect(vec2(g.x / cols, f.y), vec2(0., lo.y), vec2(1., hi.y), vec2(.004 + e.x / cols, e.y));
            if (kind < .5 && inside) { stone = rect(f, lo - vec2(.075, .05), hi + vec2(.075, .07), e); float head = rect(f, vec2(lo.x - .11, hi.y + .05), vec2(hi.x + .11, hi.y + .11), e), sill = rect(f, vec2(lo.x - .12, lo.y - .075), vec2(hi.x + .12, lo.y - .01), e); alb = mix(alb, mix(vec3(.82, .78, .7), wall, .25), max(max(stone, head) * .85, sill)); light *= 1. + .45 * max(sill, head); alb *= 1. - .45 * line(f.y - lo.y + .115, .035, e.y) * step(abs(f.x - .5), .34); alb *= 1. - .16 * line(f.y, .03, e.y); }
            else if (kind < 1.5) { float pier = step(abs(f.x - .5), .41); alb = mix(alb, mix(wall, vec3(.75, .7, .62), .3) * .9, (1. - pier) * .5); alb = mix(alb, vec3(.09, .1, .11), pier * step(f.y, .12) * .7); }
            else if (kind < 2.5) alb = frame; else { alb *= 1. + .25 * line(f.y - .27, .03, e.y); alb *= 1. - .5 * smoothstep(.06, .0, f.y - .27) * step(.27, f.y); }
            c = alb * light;
            if (win > .001) {
              // glass: it mirrors the sky above and the street below, each pane at its own angle
              float fr = .16 + .84 * pow(1. - abs(dot(V, n)), 3.), tilt = (r3 - .5) * .25, up = clamp(.25 + (q.y / s.z) * .7 + tilt + a.y * .12, 0., 1.); vec3 refl = mix(uTown * .1 + lampC * .06 + uLo * 1.2, uHi * 1.6 + uLo * .5 + .012, up); refl += vec3(.7, .8, 1.) * .035 * smoothstep(.06, .0, abs(fract(q.x * .21 + q.y * .13 + h1) - .5) - .1) * (kind > 1.5 ? 1.6 : .6); refl += (sideOn ? B : A) * .16 * club * smoothstep(1., .2, up); vec3 pane = vec3(.006, .009, .015) + refl * (kind > 1.5 ? 1.25 : .8) * (.35 + fr);
              #if CITY == 3
                float share = .5;
              #elif CITY == 4
                float share = .42;
              #else
                float share = .36;
              #endif
              float who = kind > 1.5 && kind < 2.5 ? mix(hash(vec2(i.y, floor(i.x / 3.) + sd)), r, .35) : r; float on = step(1. - share * (.7 + .6 * h2), who);
              if (on > .5) { // ---------- a room behind the glass
                vec3 lampL = r2 < .62 ? vec3(1., .6, .27) : r2 < .86 ? vec3(1., .77, .48) : r2 < .95 ? vec3(.62, .78, 1.) : vec3(1., .38, .62); if (kind > 1.5 && kind < 2.5) lampL = mix(vec3(1., .78, .5), vec3(.75, .87, 1.), step(.6, h2)); vec3 paint = .55 + .45 * cos(6.283 * (r3 + vec3(0., .12, .25)));
                vec3 rd = vec3(sideOn ? -V.z : V.x, V.y, max(sideOn ? -V.x : -V.z, .15)); vec2 size = (hi - lo) * vec2(W, H), p0 = a * size, dir = rd.xy / rd.z; float deep = .5, tx = dir.x > 0. ? (size.x + .12 - p0.x) / dir.x : (p0.x + .12) / max(-dir.x, 1e-3), ty = dir.y < 0. ? (p0.y + .22) / -dir.y : (size.y - p0.y) / max(dir.y, 1e-3), th = min(deep, min(tx, ty)); vec2 p = p0 + dir * th; vec3 room;
                if (kind > 1.5 && kind < 2.5) tx = 9.; 
                if (th == deep) { room = mix(vec3(.9, .85, .78), paint, .55) * (.45 + .75 * smoothstep(-.2, 1., p.y / size.y)); vec2 pic = (p / size - vec2(.3 + .4 * r, .55)) / vec2(.16, .2); if (r3 > .35 && max(abs(pic.x), abs(pic.y)) < 1.) room *= mix(vec3(.25, .2, .2), .5 + .5 * cos(6.283 * (r * 9. + vec3(0., .4, .7))), step(max(abs(pic.x), abs(pic.y)), .8)) * 1.1; float sh = step(r3, .35) * step(.35, fract(p.y / size.y * 3.)); room *= 1. - .35 * sh * step(.3, fract(p.x * 14.)); }
                else if (th == ty) room = dir.y < 0. ? vec3(.42, .26, .15) * .8 : vec3(1.1); else room = mix(vec3(.8), paint, .5) * .55;
                room *= 1. - .35 * th / deep; float bulb = exp(-dot(p / size - vec2(.5, .95), p / size - vec2(.5, .95)) * 7.); room += .7 * bulb; 
                if (r3 > .82 && fine > .3) { vec2 z = (p0 + dir * .2) - vec2(size.x * (.3 + .4 * r + .06 * sin(t * .4 + r * 40.)), 0.); float body = max(step(abs(z.x), .095) * step(z.y, .4), step(length(z - vec2(0., .47)), .06)); room *= 1. - .82 * body; } // somebody is at home
                float cl = r2 * 9. - floor(r2 * 9.); if (kind < 1.5 && cl < .55) { float ax = abs(a.x - .5) * 2., cu = smoothstep(.52, .62, ax + .12 * a.y); room = mix(room, mix(vec3(.9, .8, .7), paint, .6) * (.42 + .25 * sin(a.x * 40.) * fine), cu); } else if (cl > .8) { float bl = step(.45 + .3 * r3, a.y); room = mix(room, vec3(.95, .85, .7) * (.55 + .12 * step(.5, fract(a.y * 14.)) * fine), bl); }
                float power = r2 > .95 || (r2 > .86 && r2 < .95 && kind < 1.5) ? .8 + .25 * noise(vec2(t * 1.7 + r * 90., sd)) : 1.; pane = room * lampL * (.62 + .3 * r) * power + refl * .35; glow += lampL * win * .4 * smoothstep(far * .25, far * .7, dist); // far lights shine through the haze
              }
              // shade under the top edge and the frames
              pane *= .45 + .55 * smoothstep(.0, .13, (1. - a.y)) ; pane *= .7 + .3 * smoothstep(.0, .1, sideOn ? 1. - a.x : a.x);
              if (kind < .5) bars = max(line(a.x - .5, .035, e.x), line(a.y - .66, .022, e.y)); else if (kind < 1.5) bars = max(line(abs(fract(a.x * 4.) - .5) - .5, .055, e.x * 5.), line(abs(fract(a.y * 3.) - .5) - .5, .05, e.y * 4.)) * .9; else if (kind < 2.5) bars = line(a.y - .22, .012, e.y) * .7; else { float m = abs(fract(f.x * 2.) - .5) - .5; bars = line(m, .035, e.x * 2.); }
              if (kind > 1.5 && kind < 2.5) pane = mix(pane, pane * .45 + refl * .5, step(a.y, .22) * .7); c = mix(c, mix(pane, frame * (light * .8 + pane * .15), bars * (.35 + .65 * fine)), win); 
              if (on > .5 && kind < 1.5) c += alb * vec3(1., .6, .28) * .35 * (1. - win) * exp(-abs(f.y - lo.y) * 9.) * step(f.y, lo.y);
            } else if (kind < .5 && inside && who_lit(i, sd, r, h2) > .5) c += alb * vec3(1., .58, .27) * .28 * exp(-length(max(max(lo - f, f - hi), 0.) * vec2(W, H)) * 9.);
            #if CITY == 0
              float rail = step(.4, hash(i + sd * 3.)) * step(abs(f.x - .5), .35); if (kind < .5) c = mix(c, vec3(.006), rail * (line(f.y - .36, .014, e.y * .7) + step(f.y, .36) * step(.1, f.y) * step(.62, fract(f.x * 13.)) * step(e.x, .06)) * .9);
            #endif
          } else { // ---------- the ground floor
            float pw = .58, u = q.x / pw; vec2 p = vec2(fract(u), q.y); vec2 ep = vec2(fwidth(u), fwidth(q.y)) * .75;
            if (s.w > .5) { // open shop: glass, goods, a lit fascia. The view ray is followed to the floor, the back wall or a side wall
              float id = floor(u), shop = floor(hash(vec2(sd, 31.)) * 4.), Rw = pw * 2., rid = floor(q.x / Rw), door = step(abs(id - floor(s.y / pw * .5)), .1), glass = rect(p, vec2(.05, mix(.16, .03, door)), vec2(.95, .84), ep), fwq = fwidth(q.x) * 8., fn = 1. - smoothstep(.25, .8, fwq); vec3 rd = vec3(sideOn ? -V.z : V.x, V.y, max(sideOn ? -V.x : -V.z, .06)), ro = vec3(q.x - rid * Rw, q.y, 0.), room;
              float tb = .95 / rd.z, ts = rd.x > 0. ? (Rw - ro.x) / rd.x : ro.x / max(-rd.x, 1e-3), tf = rd.y < 0. ? (ro.y - .03) / -rd.y : (.98 - ro.y) / max(rd.y, 1e-3), th = min(tb, min(ts, tf)); vec3 h = ro + rd * th; float dim = 1. - .5 * h.z;
              vec2 g2 = vec2(h.x * 8., h.y * 5.), gi = floor(g2), gf = fract(g2) - .5; float r1 = hash(gi + sd + rid * 7.), item = smoothstep(.02, -.04, max(abs(gf.x) - .2 - .2 * r1, abs(gf.y + .1) - .2 - .14 * hash(gi + 9.))) * step(.18, r1); vec3 goods = .5 + .5 * cos(6.283 * (r1 * 3. + vec3(0., .33, .62)));
              if (th == tb) { vec3 back = sc * (.5 + .5 * h.y); room = shop == 1. ? sc * vec3(.55, .42, .36) * (.8 + .3 * step(.5, fract(h.x * 5.))) : shop == 3. ? mix(sc * 1.1, goods * .1, item * fn) : mix(back, goods * sc * .75, item * fn * .85); if (shop != 1.) room *= 1. - .6 * smoothstep(.06, .02, abs(gf.y + .45)) * fn; }
              else if (th == ts) room = sc * vec3(.5, .45, .42) * (.5 + .5 * h.y); else room = h.y < .5 ? sc * (shop == 2. ? .4 + .2 * mod(floor(h.x * 6.) + floor(h.z * 6.), 2.) : .3 + .12 * step(.5, fract(h.x * 7.))) : sc * .9; room *= dim;
              for (int j = 0; j < 2; j++) { float zz = j == 0 ? .6 : .22; vec3 a = ro + rd * (zz / rd.z); if (zz / rd.z > th) continue; float ci = floor(a.x / .38), hh = hash(vec2(ci + float(j) * 5. + rid * 3., sd + 3.)), x = a.x - (ci + .5) * .38, on = 0.; vec3 k3 = .5 + .5 * cos(6.283 * (hh * 5. + vec3(0., .3, .6))); // two rows of things: guests, dummies, tables, crates
                if (shop == 2. || (shop == 0. && j == 1 && hh > .5)) { on = step(a.y, .2) * step(abs(x), .17); k3 = mix(vec3(.25, .13, .06), .5 + .5 * cos(6.283 * (hash(floor(a.xy * 22.)) * .5 + hh + vec3(0., .33, .67))), step(.13, a.y)); }
                else if (hh > .42) { float bw = mix(.055, .1, smoothstep(.62, .3, a.y)) * (shop == 0. && a.y < .32 ? 1.25 : 1.); on = max(step(abs(x), bw) * step(a.y, .57), step(length(vec2(x, a.y - .65)), .055)); if (a.y > .58) k3 = shop == 0. ? vec3(.7) : vec3(.4, .24, .16); else if (shop != 0. && a.y < .3) k3 = vec3(.05); }
                else if (shop == 1. || shop == 3.) { on = max(step(abs(a.y - .3), .015) * step(abs(x), .14), step(abs(x), .012) * step(a.y, .3)); k3 = vec3(.4, .22, .1); }
                room = mix(room, k3 * sc * (.28 + .5 * a.y) * (j == 0 ? .8 : 1.), on); }
              float pend = length(vec2(fract(h.x / .29) - .5, (h.y - .82) * 3.)); if (th == tb && shop != 2.) room += sc * 1.6 * smoothstep(.2, .05, pend); room += sc * .1; room = mix(room, vec3(.02, .025, .04) + mix(A, B, step(.5, n.x)) * .05, .16);
              c = mix(mix(wall, vec3(.2), .6) * light * (.7 + .5 * step(q.y, .16)), room * 1.05, glass); c *= 1. - .6 * glass * smoothstep(.03, .0, abs(p.y - .66)) * step(.3, hash(vec2(sd, 77.))); float knob = door * step(abs(p.x - .82), .035) * step(abs(p.y - .4), .09); c = mix(c, vec3(.5, .4, .2), knob);
              float fas = rect(vec2(side, q.y), vec2(.05, .9), vec2(9., 1.12), vec2(.01, ep.y)); c = mix(c, sc * .1 + wall * light * .4, fas); c += sc * .5 * (1. - smoothstep(.0, .03, abs(q.y - .885)));
            } else { // closed: a gate, or a front door with a lamp
              float sh = rect(p, vec2(.08, .0), vec2(.92, .92), ep), id = floor(u), door = step(abs(id - floor(s.y / pw * .4)), .1); c = alb * light; vec3 gate = mix(wall, vec3(.25), .5) * light * (.4 + .35 * step(.5, fract(q.y * 11.)) * fine + .15); 
              #if CITY == 1
                float a1 = noise(q * 2.2 + sd * 9.), a2 = noise(q * 3.1 + sd * 5. + 20.); gate = mix(gate, (a2 < .4 ? vec3(.9, .1, .4) : a2 < .6 ? vec3(.1, .55, .9) : vec3(.9, .65, .1)) * light * .8, smoothstep(.02, .0, abs(a1 - .5) - .06) * .9); // painted walls
              #endif
              vec3 dr = vec3(.2, .07, .05) * light * (.7 + .6 * rect(fract(p * vec2(2., 3.)), vec2(.15), vec2(.85), vec2(.04))); dr = mix(dr, vec3(1., .66, .34) * .7, step(.76, p.y)); c = mix(c, mix(gate, dr, door), sh); glow += vec3(1., .64, .32) * alb * door * .9 * exp(-length(p - vec2(.5, 1.05)) * 3.);
            }
          }
          #if CITY == 2
            vec3 tube = h2 < .34 ? vec3(1., .12, .5) : h2 < .67 ? vec3(.05, .75, 1.) : vec3(1., .42, .16); float ln = q.y > G ? line(f.y - .9, .022, e.y) * step(q.y, top) + line(q.y - top - .3, .03, fw) : 0.; glow += tube * ln * (kind > 1.5 ? .95 : .5); if (storey > .5) glow += alb * tube * (.38 * exp(-max(.9 - f.y, 0.) * 6.) + .2 * exp(-max(f.y - .9, 0.) * 9.)); glow += alb * tube * .5 * exp(-q.y * .8);
          #elif CITY == 3
            float ad = step(.5, hash(vec2(sd, 44.))) * step(.5, s.w); vec2 z = (q - vec2(s.y * .14, G + .45)) / vec2(s.y * .72, 1.7); // moving pictures on the walls
            if (ad > .5 && z.x > -.02 && z.x < 1.02 && z.y > -.03 && z.y < 1.03) { float v = sin(z.x * 5. + t * .9 + sd) + sin(z.y * 7. - t * .7) + sin((z.x + z.y) * 8. + t * .5); vec3 pc = mix(vec3(1., .1, .38), vec3(.06, .55, 1.), .5 + .5 * sin(v + sd * 3.)); pc = mix(pc, vec3(1., .78, .3), smoothstep(.75, .9, sin(v * 2. + t * .8))); vec2 d2 = (z - vec2(.5 + .16 * sin(t * .5 + sd), .42)) * vec2(1.3, 1.); pc = mix(pc, vec3(1., .93, .85), smoothstep(.24, .22, length(d2)) * .85); pc = mix(pc, vec3(.08, .02, .12), step(.78, z.y) * step(z.y, .93) * step(.12, z.x) * step(z.x, .88) * step(.28, hash(vec2(floor(z.x * 15.), sd)))); vec2 d = fract(q * 22.) - .5; float px = mix(.62, smoothstep(.55, .2, length(d)), 1. - smoothstep(.1, .35, fwidth(q.x) * 22.)); float inn = step(0., z.x) * step(z.x, 1.) * step(0., z.y) * step(z.y, 1.); c = mix(vec3(.012), pc * px * 1.05, inn); glow *= 0.; }
          #endif
          c *= .82 + .18 * smoothstep(0., .12, side); c += alb * light * .5 * edgeL; c += alb * lampC * .1 * exp(-q.y * .9);
        }
        c += wall * lampLight(w, n, .3) * .16; c = mix(c, haze, clamp((dist - 2.) / far, 0., .84)) + glow * (1. - .75 * clamp((dist - 2.) / far, 0., 1.));
        gl_FragColor = vec4(c, 1.);
        #include <encodings_fragment>
      }`.replace('void main(){\n        float sd', 'float who_lit(vec2 i, float sd, float r, float h2){ return step(1. - .36 * (.7 + .6 * h2), r); }\n      void main(){\n        float sd') });
  // list = corner x z, size w d h, foot y, number s for its random details, shop, k = size of the windows and doors, point = pitched roof, cover = what lies on the roof, high = stands on another part
  function geometry(list) {
    const P = [], N = [], U = [], S = [], C = [], W = [], K = [], c = new T.Color(), wc = new T.Color(); let cur;
    const put = (v, n, u, s, k, order) => { for (const i of order) { P.push(...v[i]); N.push(...n); U.push(...u[i]); S.push(...s); K.push(...k); C.push(c.r, c.g, c.b); W.push(wc.r, wc.g, wc.b); } }, quad = (v, n, u, s, k) => put(v, n, u, s, k, [0, 1, 2, 0, 2, 3]);
    for (cur of list) {
      const { x, z, w: w0, d: d0, h: h0, s, shop, y = 0, point, k = 1, kind, lit, F, cols, high, cover = 0 } = cur, w = w0 / k, d = d0 / k, h = h0 / k, y0 = y - .3, y1 = y0 + h0, X = x + w0, Z = z + d0, f = l => [[0, 0], [l, 0], [l, h], [0, h]], sh = high ? -1 : shop ? 1 : 0;
      c.set(SHOP[Math.floor(R(s + 40) * SHOP.length)]).convertSRGBToLinear(); wc.set(cur.wall).convertSRGBToLinear();
      quad([[x, y0, Z], [X, y0, Z], [X, y1, Z], [x, y1, Z]], [0, 0, 1], f(w), [s, w, h, sh], [kind, lit, F, cols(w0)]); quad([[X, y0, Z], [X, y0, z], [X, y1, z], [X, y1, Z]], [1, 0, 0], f(d), [s + .37, d, h, sh], [kind, lit, F, cols(d0)]);
      if (!point) { // a wall runs round the edge, the roof lies a little lower
        const p = .3 * k, e = .1 * k, y2 = y1 - p, K4 = [cover, 0, 1, 1], A = [s, w, h, d], uv = (a, b) => [(a - x) / k, (b - z) / k], top = (a, b, c1, d1, yy) => quad([[a, yy, d1], [c1, yy, d1], [c1, yy, b], [a, yy, b]], [0, 1, 0], [uv(a, d1), uv(c1, d1), uv(c1, b), uv(a, b)], A, K4);
        top(x, z, X, z + e, y1); top(x, Z - e, X, Z, y1); top(x, z + e, x + e, Z - e, y1); top(X - e, z + e, X, Z - e, y1); top(x + e, z + e, X - e, Z - e, y2);
        const g = h - .12, t = l => [[0, g], [l, g], [l, h], [0, h]]; quad([[x, y2, z + e], [X, y2, z + e], [X, y1, z + e], [x, y1, z + e]], [0, 0, 1], t(w), [s, w, h, sh], [0, 0, F, 3]); quad([[x + e, y2, Z], [x + e, y2, z], [x + e, y1, z], [x + e, y1, Z]], [1, 0, 0], t(d), [s, d, h, sh], [0, 0, F, 3]); continue; }
      const o = .09, r = Math.min(w0, d0) / 2, t = y1 + r * .62, lx = w0 > d0, a = [x + r, t, z + r], b = lx ? [X - r, t, z + r] : [x + r, t, Z - r], q = [[x - o, y1 - .04, Z + o], [X + o, y1 - .04, Z + o], [X + o, y1 - .04, z - o], [x - o, y1 - .04, z - o]], A = [s, w, h, d], e = r / k, face = (v, n, l) => put(v, n, v.length > 3 ? [[0, 0], [l, 0], [l - e, e], [e, e]] : [[0, 0], [l, 0], [l / 2, e]], A, [0, 0, 1, 1], v.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
      if (lx) { face([q[0], q[1], b, a], [0, .85, .53], w); face([q[1], q[2], b], [.53, .85, 0], d); face([q[2], q[3], a, b], [0, .85, -.53], w); face([q[3], q[0], a], [-.53, .85, 0], d); } else { face([q[1], q[2], a, b], [.53, .85, 0], d); face([q[0], q[1], b], [0, .85, .53], w); face([q[3], q[0], b, a], [-.53, .85, 0], d); face([q[2], q[3], a], [0, .85, -.53], w); }
    }
    const g = new T.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['aU', U, 2], ['aS', S, 4], ['aC', C, 3], ['aW', W, 3], ['aT', K, 4]].forEach(([n, a, i]) => g.setAttribute(n, new T.Float32BufferAttribute(a, i))); return g;
  }
  root.Facade = { mat, style, geometry, LOOK, SHOP, G, TOP };
})(this);
