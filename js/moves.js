// How people move. A move writes hips, chest, head, hands and feet into S. The arms and legs then reach for those points,
// so feet stay planted while the body dances. Changing from one move to another is blended.
(function (root) {
  const T = THREE, { FEM } = Models, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rnd = i => { const v = sin(i * 91.7 + 2.1) * 43758.55; return v - Math.floor(v); };
  const HIP = 0, CHEST = 1, HEAD = 2, AL = 3, FL = 4, AR = 5, FR = 6, TL = 7, SL = 8, TR = 9, SR = 10, LEG = .35, UP = .18, LOW = .265;
  // hip = shift of the hips, r… = turns, foot = [side, height, forward, toe turned out], hand = null (hangs) or [side, height, forward, elbow turned out, in the room's axes instead of the chest's]
  const S = { hip: [0, 0, 0], rh: [0, 0, 0], rc: [0, 0, 0], rn: [0, 0, 0], foot: [[0, 0, 0, 0], [0, 0, 0, 0]], hand: [null, null], arm: [[0, 0, 0, 0], [0, 0, 0, 0]], turn: 0 };
  const set = (a, x, y, z, w) => { a[0] = x; a[1] = y; a[2] = z; if (w !== undefined) a[3] = w; };
  function reset(w = .085) { set(S.hip, 0, 0, 0); set(S.rh, 0, 0, 0); set(S.rc, 0, 0, 0); set(S.rn, 0, 0, 0); set(S.foot[0], -w, 0, 0, .16); set(S.foot[1], w, 0, 0, .16); S.hand[0] = S.hand[1] = null; set(S.arm[0], .02, 0, -.07, -.2); set(S.arm[1], .02, 0, .07, -.2); S.turn = 0; }
  // k = 0 left, 1 right. x counts outwards from the middle on that side
  const hand = (k, x, y, z, out = .5, room = 0) => { S.hand[k] = [k ? x : -x, y, z, out, room]; };
  const foot = (k, x, y, z, toe = .16) => set(S.foot[k], k ? x : -x, y, z, toe);
  const arm = (k, x, y, z, bend) => set(S.arm[k], x, k ? y : -y, k ? z : -z, bend);
  const pulse = b => { b -= Math.floor(b); return b < .25 ? ease(b / .25) : 1 - ease((b - .25) / .75); }, swing = b => { const f = Math.floor(b), t = b - f, k = ease(t / .62); return f % 2 ? 1 - 2 * k : 2 * k - 1; }; // swing: from side to side, one beat each, resting at the ends

  // ---------- dance moves. b = beats, e = energy .6 to 1.2, i = a number for the person, f = feminine ----------
  const DANCE = {
    step(b, e) { const s = swing(b), k = pulse(b), f = Math.floor(b), t = ease((b - f) / .62), R = f % 2 === 0; // side to side, one foot follows the other
      S.hip[0] = s * .085 * e; S.hip[1] = -.02 - .035 * k * e; S.rh[2] = -s * .07; S.rc[2] = s * .1; S.rc[1] = s * .16 * e; S.rn[0] = .08 * k; S.rn[2] = -s * .06;
      const lift = .07 * sin(PI * t); foot(0, R ? .13 - .1 * t : .03 + .1 * t, R ? lift : lift * .5, 0); foot(1, R ? .03 + .1 * t : .13 - .1 * t, R ? lift * .5 : lift, 0); hand(0, .17 - s * .04, .9 + .06 * k, .17 + s * .07); hand(1, .17 + s * .04, .9 + .06 * k, .17 - s * .07); },
    pump(b, e, i) { const k = pulse(b), a = Math.floor(b / 8 + i) % 2; S.hip[1] = -.03 - .06 * k * e; S.hip[2] = -.01; S.rc[0] = .06 + .1 * k * e; S.rc[1] = (a ? .2 : -.2); S.rn[0] = .16 * k - .06; foot(0, .15, 0, a ? .06 : -.05); foot(1, .15, 0, a ? -.05 : .06); // fist in the air on the beat
      hand(a, .12, 1.52 - .17 * k * e, .1 + .05 * k, .7); hand(1 - a, .13, .98, .2, .6); },
    wave(b, e) { const s = sin(b * PI / 2), k = pulse(b); S.hip[0] = s * .06 * e; S.hip[1] = -.02 - .03 * k; S.rh[2] = -s * .06; S.rc[2] = -s * .15 * e; S.rn[2] = -s * .1; S.rn[0] = -.14; foot(0, .12, 0, 0); foot(1, .12, 0, 0); hand(0, .16 - s * .14, 1.5 - .02 * k, .04, .8); hand(1, .16 + s * .14, 1.5 - .02 * k, .04, .8); }, // both arms sway overhead
    shuffle(b, e) { const f = Math.floor(b), t = b - f, R = f % 2, k = ease(t / .5), up = sin(PI * clamp(t / .55, 0, 1)); S.hip[1] = -.05 + .03 * up; S.hip[2] = -.02; S.rc[0] = .12; S.rc[1] = (R ? 1 : -1) * mix(-.2, .2, k); // running on the spot
      foot(R, .07, .15 * up * e, mix(-.15, .13, k), .05); foot(1 - R, .07, 0, mix(.13, -.15, k), .05); for (const q of [0, 1]) { const g = (q === R ? -1 : 1) * mix(-1, 1, k); hand(q, .17, .9 + .05 * g, .13 + .13 * g, .4); } S.rn[0] = .05; },
    hips(b, e, i, f) { const a = b * PI, k = f ? 1.25 : .8; S.hip[0] = sin(a) * .06 * k; S.hip[2] = cos(a) * .035 * k; S.hip[1] = -.035 - .015 * cos(a * 2); S.rh[2] = -sin(a) * .16 * k; S.rh[1] = cos(a) * .1; S.rc[2] = sin(a) * .15 * k; S.rn[2] = -sin(a) * .07; S.rn[1] = .3 * sin(a / 4); foot(0, .09, .02 * Math.max(0, sin(a)), 0); foot(1, .09, .02 * Math.max(0, -sin(a)), .03); // rolling hips
      if (Math.floor(b / 8 + i) % 2) { hand(0, .1, 1.36 + .03 * sin(a), -.02, 1.2); hand(1, .2, .98 + .05 * cos(a), .16, .7); } else { hand(0, .22, 1.02 + .08 * sin(a), .14, .8); hand(1, .22, 1.02 - .08 * sin(a), .14, .8); } },
    bounce(b, e, i) { const k = pulse(b), s = sin(b * PI / 2); S.hip[1] = -.06 - .07 * k * e; S.hip[0] = s * .05; S.rc[0] = .14 + .1 * k; S.rc[2] = -s * .14; S.rc[1] = s * .2; S.rn[0] = .08 + .14 * k; S.rh[1] = s * .1; foot(0, .17, 0, .03, .35); foot(1, .17, 0, -.02, .35); // low and heavy
      hand(0, .15 + .05 * s, .84 - .05 * k + .12 * Math.max(0, s), .2 + .06 * k, .6); hand(1, .15 - .05 * s, .84 - .05 * k + .12 * Math.max(0, -s), .2 + .06 * k, .6); },
    clap(b, e) { const t = b % 2, near = Math.exp(-Math.pow((t > 1.5 ? t - 2 : t) * 5.5, 2)) + Math.exp(-Math.pow((t - 1) * 5.5, 2)) * 0, s = swing(b / 1), k = pulse(b); S.hip[0] = s * .05; S.hip[1] = -.02 - .035 * k * e; S.rh[2] = -s * .06; S.rc[2] = s * .07; S.rn[0] = -.05 + .06 * k; foot(0, .12, 0, 0); foot(1, .12, 0, 0); const x = mix(.21, .022, clamp(near, 0, 1)); hand(0, x, 1.24 + .05 * near, .23, .9); hand(1, x, 1.24 + .05 * near, .23, .9); },
    point(b, e, i) { const f = Math.floor(b / 2), t = ease((b / 2 - f) * 2.6), a = f % 2, u = a ? 1 - t : t, k = pulse(b); S.hip[0] = mix(-.05, .05, u); S.hip[1] = -.02 - .03 * k; S.rh[2] = mix(.12, -.12, u); S.rc[1] = mix(-.3, .3, u) * e; S.rc[2] = mix(-.06, .1, u); S.rn[1] = mix(.1, -.35, u); S.rn[0] = mix(.1, -.12, u); foot(0, .15, 0, 0, .1); foot(1, .15, mix(.0, .03, u), .02, .5); hand(1, mix(-.1, .27, u), mix(.76, 1.5, u), mix(.2, .1, u), .5); hand(0, .13, .8, .05, 1.3, 0); }, // finger from the floor to the sky
    twist(b, e) { const s = sin(b * PI), d = .5 + .5 * sin(b * PI / 8); S.hip[1] = -.05 - .1 * d * e; S.rh[1] = s * .5; S.rc[1] = -s * .85; S.rc[0] = .08; S.rn[1] = s * .3; for (const q of [0, 1]) { foot(q, .085, 0, 0, .1); S.foot[q][3] = (q ? 1 : -1) * s * .55; } hand(0, .19, .95, .15 + .1 * s, .7); hand(1, .19, .95, .15 - .1 * s, .7); },
    salsa(b, e, i, f) { const c = b % 4, k = c < 2 ? 1 : -1, t = c % 2, go = sin(PI * clamp(t / 1.6, 0, 1)), q = c < 2 ? 0 : 1, a = b * PI; S.hip[2] = .05 * k * go; S.hip[0] = sin(a) * .035; S.hip[1] = -.03 - .02 * pulse(b); S.rh[2] = -sin(a) * .15 * (f ? 1.3 : .9); S.rh[1] = .16 * sin(a / 2); S.rc[2] = sin(a) * .13; S.rn[1] = .2 * sin(a / 2); foot(q, .06, .04 * abs(sin(2 * PI * clamp(t / 1.6, 0, 1))), .19 * k * go * e, .1); foot(1 - q, .06, 0, 0, .1); // forward, back
      hand(0, .2, .96 + .05 * sin(a), .19, .9); hand(1, .2, .96 - .05 * sin(a), .19, .9); },
    spin(b, e, i) { const t = (b % 8) / 8, go = clamp((t - .5) / .3, 0, 1); if (!go || go >= 1) DANCE.step(b, e, i); else { S.hip[1] = -.02; S.rc[0] = -.04; foot(0, .05, 0, 0); foot(1, .05, .05 * sin(PI * go), -.03); const o = sin(PI * go); hand(0, .16 + .08 * o, 1.12 + .3 * o, .08, 1); hand(1, .16 + .08 * o, 1.12 + .3 * o, .08, 1); } S.turn = 2 * PI * ease(go); },
    jump(b, e, i) { const air = abs(sin(b * PI)), land = Math.pow(1 - air, 1.6), d = .02 + .12 * land, side = sin(b * PI + i); S.hip[1] = -d + (.12 + (i % 5) * .012) * e * air; S.hip[0] = side * .02; S.rc[0] = .02 + .08 * land; S.rc[1] = side * .12; S.rn[0] = -.14 + .2 * land; const up = Math.max(0, S.hip[1] + .045); foot(0, .1, up, 0); foot(1, .1, up, 0); // the whole floor jumps
      if (i % 4 === 3) { hand(1, .12, 1.53 - .15 * land, .08, .7); hand(0, .13, .98, .19, .6); } else { const o = .12 + (i % 4) * .05; hand(0, o, 1.52 - .16 * land, .06 + .04 * land, .8); hand(1, o, 1.52 - .16 * land, .06 + .04 * land, .8); } },
    nod(b, e, i) { const k = pulse(b), s = sin(b * PI / 4); S.hip[0] = s * .035; S.hip[1] = -.012 - .02 * k; S.rh[2] = -s * .05; S.rc[2] = s * .05; S.rn[0] = .02 + .12 * k; foot(0, .1, 0, .03); foot(1, .1, 0, 0, .3); arm(0, -.08, .1, .1, -.45 - .1 * k); arm(1, -.08, .1, .1, -.45 - .1 * k); }, // cool: hardly more than the beat in the neck
  };
  // What people dance to each kind of music
  const STYLE = { House: ['step', 'pump', 'shuffle', 'wave', 'clap', 'hips', 'nod', 'jump'], 'Hip-hop': ['bounce', 'nod', 'bounce', 'pump', 'step', 'hips', 'wave', 'clap'], '80s': ['point', 'twist', 'step', 'clap', 'spin', 'wave', 'twist', 'pump'], Latin: ['salsa', 'hips', 'salsa', 'spin', 'clap', 'hips', 'step', 'wave'] };
  // Every 16 beats each guest picks something new, not all at the same moment
  const pick = (style, b, id, hype) => { const l = STYLE[style] || STYLE.House, n = Math.floor((b + id * 5 % 16) / 16), k = rnd(n * 3.7 + id * 1.9); let m = l[Math.floor(k * l.length)]; if (m === 'jump' && hype < 2) m = 'step'; return m; };

  // ---------- everything else ----------
  const sip = (t, id, every = 9) => { const q = (t + id * 2.3) % every; return ease(q / .7) * (1 - ease((q - 1.7) / .8)); };
  const MODE = {
    // u = where the stride is, a = its length
    walk(o) { const u = o.ph, a = o.stride || .2, F = o.fem, w = F ? .035 : .06; for (const k of [0, 1]) { let p = ((u / (2 * PI) + k * .5) % 1 + 1) % 1; if (p < .6) foot(k, w, 0, mix(a, -a, p / .6), .06); else { const q = (p - .6) / .4; foot(k, w, .085 * sin(PI * Math.pow(q, .8)) * (.6 + a * 1.6), mix(-a, a, ease(q)), .06); } }
      const s = cos(u); S.hip[1] = -.012 - a * a * .42 + .012 * cos(2 * u + .6); S.hip[0] = -sin(u + .5) * (F ? .022 : .014) * -1; S.rh[1] = -s * .12; S.rh[2] = sin(u + .5) * (F ? .07 : .035); S.rc[1] = s * .2; S.rc[0] = .03 + a * .1; S.rc[2] = -S.rh[2] * .9; S.rn[1] = -s * .07; const g = 1.5 * a; arm(0, s * g + .06, 0, .07, -.32 - Math.max(0, -s) * g * .9); arm(1, -s * g + .06, 0, .07, -.32 - Math.max(0, s) * g * .9); if (o.mood === 'angry') { S.rn[0] = .3; S.rc[0] = .14; } },
    // Waiting, looking around. Everyone has a few habits and changes between them.
    idle(o) { const t = o.t, id = o.id, n = Math.floor((t + id * 3.1) / 11), h = rnd(n * 2.3 + id), s = sin(t * .55 + id * 1.7), side = sin(t * .23 + id * 2.1) > 0 ? 1 : -1, w = clamp(sin(t * .23 + id * 2.1) * 4, -1, 1), br = sin(t * 1.7 + id) * .008; S.hip[0] = w * .035; S.hip[1] = -.008; S.rh[2] = -w * .06; S.rc[2] = w * .055; S.rc[0] = br; S.rn[1] = sin(t * .31 + id * 2) * .5; S.rn[0] = .02 * s; S.rn[2] = -w * .03; foot(0, .08, 0, w > 0 ? .05 : 0, w > 0 ? .4 : .16); foot(1, .08, 0, w > 0 ? 0 : .05, w > 0 ? .16 : .4);
      if (o.beat !== undefined && h < .55) S.rn[0] += .07 * pulse(o.beat);
      if (o.mood === 'cross' || h > .78) { hand(0, -.05, .985, .125, .9); hand(1, -.05, 1.015, .15, .9); } else if (h > .62) { hand(1, .05, 1.0, .22, .5); hand(0, .11, .9, .14, .6); S.rn[0] = .34; S.rn[1] = .06 * s; } else if (h > .45) { hand(side > 0 ? 0 : 1, .135, .845, .03, 1.5); } else { arm(0, .05 + br, .1, .09, -.28); arm(1, .05 - br, .1, .09, -.28); } },
    // Standing together: one tells a story, the others listen
    chat(o) { const t = o.t, id = o.id; MODE.idle({ ...o, id: id * 1.3 }); S.hand[0] = S.hand[1] = null; const talk = rnd(Math.floor((t + id) / 4) + id * 7.7) > .5, g = sin(t * 3.1 + id), g2 = sin(t * 2.3 + id * 2); if (talk) { hand(0, .16 + .05 * g, 1.0 + .05 * g2, .2 + .03 * g, .6); if (!o.hold) hand(1, .16 + .04 * g2, .98 + .06 * g, .2, .6); S.rn[0] = .05 * sin(t * 4.2 + id); S.rn[1] = .15 * g2; S.rc[1] = .08 * g; } else { S.rn[0] = .06 * Math.max(0, sin(t * 2.6 + id * 3)); S.rn[1] = .2 * sin(t * .4 + id); if (rnd(Math.floor(t / 7) + id) > .8) { S.rc[0] = -.1 + .03 * sin(t * 13); S.rn[0] = -.14; } } }, // now and then a laugh
    // At the bar: leaning on the counter, waving when it takes too long
    order(o) { const t = o.t; MODE.idle(o); S.hand[0] = S.hand[1] = null; S.rc[0] = .16; S.hip[2] = -.03; S.rn[0] = -.06; S.rn[1] = .35 * sin(t * .6 + o.id); hand(0, .12, .985, .26, 1, 1); if (o.mood === 'late') hand(1, .16 + .05 * sin(t * 9), 1.42, .12, .7); else hand(1, .13, .985, .25, 1, 1); },
    dance(o) { const b = o.beat, e = o.energy; DANCE[o.move](b, e, o.id, o.fem); if (o.fem) for (const f of S.foot) f[0] *= .72; },
    sit(o) { const t = o.t, id = o.id, v = Math.floor(rnd(id * 5.1 + Math.floor((t + id * 7) / 24)) * 4), k = o.beat === undefined ? 0 : pulse(o.beat); S.seat = 1; S.rc[0] = [-.1, -.2, .12, -.12][v]; S.rn[0] = [.06, .14, -.08, .08][v] + .05 * k; S.rn[1] = sin(t * .37 + id) * .45; S.rc[1] = .06 * sin(t * .3 + id);
      foot(0, .09, 0, .25, .12); foot(1, .09, .02 * k, .27, .12); if (v === 3 || o.fem && v < 2) { S.cross = 1; foot(1, -.02, .3 + .012 * sin(t * 2 + id), .36, 0); foot(0, .05, 0, .24, .1); } // legs crossed
      const g = sin(t * 2.7 + id); if (v === 1) { hand(0, .34, 1.16, -.06, 1.3); hand(1, .1, .72, .22, .8); } else if (v === 2) { hand(0, .1 + .05 * g, .86 + .05 * sin(t * 3.3 + id), .28, .7); hand(1, .12, .72 + .04 * g, .3, .7); S.rn[1] = .3 * sin(t * .8 + id); } else { hand(0, .09, .66, .24, .7); hand(1, .09, .66, .26, .7); } },
    // The bar staff shake, pour and wipe
    bar(o) { const t = o.t, q = (t * .5 + o.id * .37) % 3, s = sin(t * 17), k = pulse(o.beat || 0); S.hip[1] = -.01; S.rc[0] = .1; S.rn[0] = .14; foot(0, .11, 0, 0); foot(1, .11, 0, .03); if (q < 1.1) { hand(0, .03, 1.2 + .055 * s, .2 + .03 * s, 1); hand(1, .05, 1.13 + .055 * s, .22 + .03 * s, 1); S.rc[1] = .2; S.rn[0] = 0; S.rc[2] = .03 * s; } else if (q < 2) { const p = ease((q - 1.1) * 4); hand(1, .1, mix(1.05, 1.32, p), .2, 1.1); hand(0, .06, .97, .27, .6); S.rn[0] = .25; } else { const c = t * 5; hand(1, .08 + .07 * cos(c), .965, .3 + .05 * sin(c), .6, 1); hand(0, .14, .965, .24, .8, 1); S.rn[0] = .25; } S.rn[0] += .04 * k; },
    clean(o) { const s = sin(o.t * 5.2); S.rc[0] = .24; S.rc[1] = s * .25; S.hip[0] = s * .03; S.hip[1] = -.03; S.rn[0] = .3; foot(0, .11, 0, .08); foot(1, .11, 0, -.05); hand(0, -.02 + .07 * s, 1.02, .24, .8); hand(1, .04 + .16 * s, .8, .27, .5); },
    guard(o) { const t = o.t; S.rn[1] = .6 * sin(t * .5 + o.id) * ease(abs(sin(t * .25)) * 2); S.hip[1] = -.004; foot(0, .13, 0, 0, .3); foot(1, .13, 0, 0, .3); hand(0, .015, .735, .135, .9); hand(1, .03, .74, .15, .9); S.rc[0] = -.03; },
    work(o) { const t = o.t, s = sin(t * 6), s2 = sin(t * 4.3 + 1); S.rc[0] = .13; S.rn[0] = .16; S.hip[1] = -.02; foot(0, .11, 0, .02); foot(1, .11, 0, -.03); hand(0, .1 + .02 * s, .97 + .02 * s2, .25, .7); hand(1, .1 + .03 * s2, .97 + .025 * s, .25, .7); if (rnd(Math.floor(t / 3) + o.id) > .75) { hand(0, .14, 1.45, .06, .8); hand(1, .14, 1.45, .06, .8); S.rn[0] = -.15; S.hip[1] = -.02 + .03 * abs(sin(t * 7)); } },
    phone(o) { MODE.idle({ ...o, id: 3 }); S.hand[0] = S.hand[1] = null; hand(1, .1, 1.29, .045, 1.1); S.rn[2] = .12; hand(0, .15 + .04 * sin(o.t * 2.6), 1.02 + .05 * sin(o.t * 3.4), .19, .6); S.rn[1] = .3 * sin(o.t * .7); },
    hammer(o) { const k = Math.pow(.5 + .5 * cos(o.ph), 2); S.rc[0] = .22; S.hip[1] = -.05; S.rn[0] = .24; foot(0, .12, 0, .1); foot(1, .12, 0, -.1); hand(1, .14, .84 + .5 * k, .27 - .14 * k, .5); hand(0, .1, .82, .24, .6); },
    sing(o) { const b = o.beat, s = sin(b * PI / 2), k = pulse(b); DANCE.step(b, .7); hand(1, .015, 1.235, .125, 1.1); hand(0, .24 + .08 * s, 1.12 + .22 * Math.max(0, sin(b * PI / 8)), .16, .7); S.rn[0] = -.12 + .06 * k; },
    rage(o) { const t = o.t, s = sin(t * 7), s2 = sin(t * 5.1); S.hip[0] = .05 * sin(t * 2.1); S.hip[2] = .03 * s2; S.rc[0] = .1 + .1 * s2; S.rc[1] = .4 * sin(t * 3.3); S.rc[2] = .12 * sin(t * 2.1); S.rn[0] = -.1 + .1 * s; foot(0, .15, 0, .05); foot(1, .15, Math.max(0, .06 * s2), -.05); hand(0, .2, 1.18 + .16 * s, .2, .8); hand(1, .2, 1.18 - .16 * s2, .22, .8); },
    cheer(o) { const a = abs(sin(o.t * 7 + o.id)); S.hip[1] = -.05 + .09 * a; const up = Math.max(0, S.hip[1] + .03); foot(0, .1, up, 0); foot(1, .1, up, 0); hand(0, .2, 1.48, .06, .8); hand(1, .2, 1.48, .06, .8); S.rn[0] = -.18; },
    // The DJ mixes, listens on one ear and brings the hands up
    dj(o) { const b = o.beat, k = pulse(b), n = Math.floor(b / 8), h = rnd(n * 1.7 + 3), s = sin(b * PI); S.hip[1] = -.015 - .035 * k; S.hip[0] = .02 * sin(b * PI / 2); S.rc[0] = .15; S.rn[0] = .12 + .16 * k; S.rn[1] = .25 * sin(b * .21); foot(0, .12, 0, .02); foot(1, .12, .015 * k, -.02); hand(0, .24 + .02 * s, .98, .3, .6, 1); hand(1, .22 + .03 * s, .98, .31, .6, 1);
      if (o.hot && (b % 32) < 8) { DANCE.jump(b, .8, 1); } else if (h > .72) { hand(1, .14, 1.52 - .15 * k, .1, .7); } else if (h > .46) { hand(0, .085, 1.3, .0, 1.2); S.rn[2] = -.16; S.rn[1] = -.3; } else if (h > .3) { const q = sin(b * PI * 4); hand(1, .24 + .05 * q, .98, .32 + .04 * q, .6, 1); } },
  };

  // ---------- from S to the bones ----------
  const v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), e = new T.Euler(), QH = new T.Quaternion(), QC = new T.Quaternion(), DOWN = new T.Vector3(0, -1, 0), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), out = Array.from({ length: 11 }, () => new T.Quaternion()), hipAt = new T.Vector3();
  // Two bones of length a and b that reach for v. bend = 1 for knees, -1 for elbows
  function reach(i, a, b, bend, turn) {
    const L = clamp(v.length(), abs(a - b) + .02, a + b - .002), up = Math.acos(clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1)), k = PI - Math.acos(clamp((a * a + b * b - L * L) / (2 * a * b), -1, 1)); v.normalize();
    e.set(Math.atan2(-v.z, -v.y), 0, Math.asin(clamp(v.x, -1, 1))); out[i].setFromEuler(e); if (turn) out[i].multiply(q.setFromAxisAngle(Y, turn)); out[i].multiply(q.setFromAxisAngle(X, -bend * up)); out[i + 1].setFromAxisAngle(X, bend * k);
  }
  function solve(g) {
    const { bones: B, h0 } = g.userData, seat = S.seat; hipAt.set(S.hip[0], S.hip[1], S.hip[2]).add(h0); if (seat) hipAt.set(S.hip[0], .5, -.12);
    e.set(S.rh[0], S.rh[1] + S.turn, S.rh[2]); QH.setFromEuler(e); out[HIP].copy(QH); e.set(...S.rc); QC.setFromEuler(e); out[CHEST].copy(QC); e.set(S.rn[0] - S.rc[0] * .8, S.rn[1], S.rn[2] - S.rc[2] * .5); out[HEAD].setFromEuler(e);
    for (const k of [0, 1]) {
      // leg: the foot in the axes of the hips
      const f = S.foot[k], i = k ? TR : TL, p = B[i].position; v.set(f[0], f[1] + .04, f[2]); if (S.turn) v.applyAxisAngle(Y, S.turn); v.sub(hipAt).applyQuaternion(q2.copy(QH).invert()).sub(p); reach(i, LEG, LEG, 1, (k ? 1 : -1) * f[3]);
      // arm: hanging, or the hand at a point of the chest or of the room
      const h = S.hand[k], j = k ? AR : AL, a = S.arm[k], c = B[CHEST].position; if (!h) { e.set(a[0], a[1], a[2]); out[j].setFromEuler(e); out[j + 1].setFromAxisAngle(X, a[3]); continue; }
      if (h[4]) { v.set(h[0], h[1], h[2]).sub(hipAt).applyQuaternion(q2.copy(QH).invert()).sub(c).applyQuaternion(q2.copy(QC).invert()); } else v.set(h[0], h[1] - h0.y - c.y, h[2]); v.sub(B[j].position); reach(j, UP, LOW, -1, (k ? -1 : 1) * h[3]);
    }
  }
  // Puts a person into a pose. o = { mode, t seconds, ph, beat, id, hold, move, energy, hype, style, hot, fem, gaze, mood, dt }. With dt, a new pose is blended in.
  function animate(g, o) {
    const u = g.userData, B = u.bones; o.id = o.id || 0; o.t = o.t || 0; o.energy = o.energy || 1; if (o.fem === undefined) o.fem = u.fem; reset(o.fem ? .06 : .085); S.seat = S.cross = 0;
    if (o.mode === 'dance' && !o.move) o.move = pick(o.style, o.beat, o.id, o.hype || 0); (MODE[o.mode] || MODE.idle)(o);
    if (o.hold && !['bar', 'clean', 'work', 'sing'].includes(o.mode)) { const up = sip(o.t, o.id); if (o.mode === 'dance' && o.hot && o.move === 'jump') hand(1, .16, 1.42, .1, .7); else hand(1, mix(.15, .035, up), mix(.95, 1.235, up), mix(.17, .135, up), mix(.5, .95, up)); S.rn[0] -= .2 * up; }
    if (u.broom) { const b = u.broom, k = sin(o.t * 5.2); if (o.mode === 'clean') { b.position.set(.04 + .22 * k, .01, .44); v.set(-.02 + .07 * k, 1.02, .24).sub(b.position).normalize(); b.quaternion.setFromUnitVectors(Y, v); } else { hand(1, .2, .93, .13, .4, 1); b.position.set(.2, .01, .13); b.quaternion.identity(); } }
    if (o.gaze) S.rn[1] = mix(S.rn[1], clamp(o.gaze, -.95, .95), .8); if (S.seat && o.fem) S.foot[0][0] *= .7;
    solve(g);
    const key = o.mode + '|' + (o.move || '') + '|' + (o.hold ? 1 : 0), a = u.anim || (u.anim = { key, w: 1, from: out.map(() => new T.Quaternion()), at: new T.Vector3(), dur: .4 });
    if (o.dt === undefined) { a.w = 1; a.key = key; } else if (key !== a.key) { B.forEach((b, i) => a.from[i].copy(b.quaternion)); a.at.copy(B[0].position); a.key = key; a.w = 0; a.dur = o.mode === 'walk' ? .22 : S.seat ? .5 : .4; }
    if (a.w < 1) { a.w = Math.min(1, a.w + o.dt / a.dur); const k = ease(a.w); B.forEach((b, i) => b.quaternion.copy(a.from[i]).slerp(out[i], k)); B[0].position.lerpVectors(a.at, hipAt, k); } else { B.forEach((b, i) => b.quaternion.copy(out[i])); B[0].position.copy(hipAt); }
  }
  // The short form, used for pictures and extras on the street
  const pose = (g, mode, ph, id, hold) => animate(g, { mode: mode || 'idle', ph, t: mode === 'walk' || mode === 'hammer' ? 0 : ph, beat: ph / PI, id, hold, stride: .2 });
  Object.assign(Models, { pose, animate, DANCES: Object.keys(DANCE), MOODS: Object.keys(MODE) });
})(this);
