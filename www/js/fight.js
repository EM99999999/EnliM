// Fighting by hand: combos, dodging, blocking, openings and finishing moves. Maps marked with "hand" use it.
import * as D from './data.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => 1 - (1 - k) ** 3;
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/* ---------- combos, one for every kind of sword ----------
   [pose, from, to, seconds, when it lands (0 to 1), weight, how wide (times the width of the sword), longest step, side it comes from, what it does to light enemies] */
const SETS = {
  katana:  [['cutA', .06, 1, .5, .4, 1, 1, 1.9, 1], ['cutB', .04, 1, .47, .4, 1, 1, 1.7, -1], ['twirl', .02, 1, .62, .54, 1.4, 1.7, 1.9, 1], ['crash', .04, 1, .86, .5, 2.4, .9, 2.8, 0, 'up']],
  twin:    [['cutA', .16, 1, .34, .34, 1, 1, 1.6, 1], ['cutB', .12, 1, .32, .35, 1, 1, 1.4, -1], ['cutA', .16, 1, .32, .34, 1, 1, 1.4, 1], ['reap', .15, 1, .38, .4, 1.25, 1.2, 1.4, 1], ['twirl', .1, 1, .52, .54, 2.4, 2, 1.2, 1, 'out']],
  nodachi: [['reap', .04, 1, .8, .46, 1, 1, 2, 1], ['twirl', .02, 1, .86, .54, 1.15, 1.2, 1.7, 1], ['crash', .04, 1, 1.08, .5, 2, .75, 2.8, 0, 'up']],
  spear:   [['lunge', .1, 1, .42, .4, 1, 1, 1.6, 0], ['lunge', .16, 1, .4, .38, 1, 1, 1.6, 0], ['reap', .1, 1, .56, .42, 1.1, 4, 1.2, 1], ['lunge', 0, 1, .7, .42, 2.3, 1.6, 2.8, 0, 'out']],
  chain:   [['spin', .08, .95, .62, .45, 1, 1, .9, 1], ['cutB', .08, 1, .56, .4, 1.05, .6, 1.5, -1], ['reap', .08, 1, .6, .42, 1.2, .8, 1.5, 1], ['heavy', .08, 1, .86, .46, 2.1, .4, 2.1, 0, 'up']],
};
// a strike is not played evenly: it gathers slowly, snaps through, and settles. h: when it lands
const snapOf = (k, h) => { if (k < h) { const u = k / h; return h * (.4 * u + .6 * u ** 4); } const v = (k - h) / (1 - h); return h + (1 - h) * (1 - (1 - v) ** 2.7); };
const LINK = .74, LAST = .9; // how much of a strike must pass before the next one may start

/* ---------- finishing moves ----------
   t: seconds. poses: [from second, to second, pose, from, to]. near: how far you stand from them. beats: what happens, and when */
const ENDS = [
  { t: 1.3, near: .95, poses: [[0, .7, 'pierce', 0, .6], [.7, 1.3, 'pierce', .6, 1]], beats: [[.17, 'in'], [.76, 'out']] },
  { t: 1.35, near: .75, poses: [[0, .44, 'kick', 0, .82], [.44, 1.35, 'heavy', .1, 1]], beats: [[.21, 'kick'], [.87, 'out']] },
  { t: 1.7, near: 1.9, poses: [[0, .4, 'iai', 0, .3], [.4, .8, 'draw', 0, 1], [.8, 1.7, 'draw', .99, 1]], beats: [[.5, 'past'], [1.25, 'out']] },
];

export class Fight {
  constructor(g) {
    const s = g.st, L = this.set = SETS[g.sword.style]; let t = 0, w = 0; for (const m of L) { t += m[3] * (m[9] ? LAST : LINK); w += m[5]; }
    this.g = g; this.unit = 1.38 / s.every * t / w; // a whole combo is worth a fifth more than what the sword does by itself in the same time
    Object.assign(this, { act: null, i: 0, gap: 0, buf: 0, beat: 0, flow: 0, flowT: 0, held: 0, cool: 0, up: false, want: false, upT: 9, lastUp: -9, own: 1, slowT: 0, sharp: 0, calm: 0, n: 0, clock: 0, cine: null, did: { cut: 0, dodge: 0, slip: 0, block: 0, parry: 0, end: 0, turn: 0 } });
  }
  get ending() { return this.act?.k === 'end'; }
  // how fast the world turns. In slow motion you stay quicker than everyone else
  pace() { const f = this.ending ? .1 : this.slowT > 0 ? .3 : 1; this.own = this.ending ? 10 : this.slowT > 0 ? 2.5 : 1; return f; }
  // how much of your walking is left while you do something else
  walk() { const A = this.act; return !A ? this.up ? .45 : 1 : A.k === 'cut' ? A.auto ? .75 : A.m[9] ? .12 : .32 : A.k === 'flinch' ? .3 : A.k === 'sheath' ? 1 : A.k === 'parry' || A.k === 'brace' ? .25 : 0; }

  /* ---------- the buttons ---------- */
  press() { this.held = 1e-4; this.tap(); }
  release() { this.held = 0; }
  tap() {
    const g = this.g, p = g.p, A = this.act; if (g.state !== 'play' || g.aiming || p.hold > 0 || p.bell > 0 || p.spin > 0 || this.ending) return;
    if (A?.k === 'cut') { if (A.t < A.T * A.m[4]) A.early = 1; else if (!A.early) this.beat = 1; } else if (!A && this.gap > 0) this.beat = 1; this.buf = .3;
  }
  // a: where to, or nothing to follow the stick
  dodge(a) {
    const g = this.g, p = g.p, A = this.act; if (g.state !== 'play' || g.aiming || p.hold > 0 || p.root > 0 || p.bell > 0 || this.cool > 0 || this.ending || A?.k === 'dodge') return false;
    const [sx, sz] = g.stick(), foe = g.near(p.x, p.z, 1, 5)[0], to = foe ? Math.atan2(foe.x - p.x, foe.z - p.z) : p.f, w = a ?? (Math.hypot(sx, sz) > .15 ? Math.atan2(sx, sz) : to + Math.PI), back = foe && Math.abs(turn(to, w)) > 2.1; if (p.spin > 0) return false;
    const risk = this.risk(.24); this.act = { k: 'dodge', t: 0, T: (back ? .42 : .38) * (g.who.heft ? 1.22 : 1), a: w, ram: g.who.heft && !back ? new Set() : null, back, went: 0, n: ++this.n }; this.up = this.want = false; this.cool = .95; this.buf = 0; this.did.dodge++; p.f = back ? to : w; p.faceT = .3; p.inv = Math.max(p.inv, .3); sfx('roll'); g.fx.dust(p.x, p.z, .8, 2);
    if (risk && this.calm <= 0) this.slip(risk); return true;
  }
  // a giant does not step aside: whoever is small enough gets pushed over
  ram(A) {
    const g = this.g, p = g.p; for (const e of g.foes) { if (e.dead || A.ram.has(e) || Math.hypot(e.x - p.x, e.z - p.z) > e.r + 1.25) continue; A.ram.add(e); const a = Math.atan2(e.x - p.x, e.z - p.z); g.shake = Math.max(g.shake, .25); sfx('thud'); if (e.elite || e.tough) { this.lean(e, .12); continue; } this.stopTell(e); e.kx += Math.sin(a) * 11; e.kz += Math.cos(a) * 11; e.hitT = Math.max(e.hitT || 0, .5); g.hurtFoe(e, g.dmgBase() * .5, { a, src: 'ram' }); }
  }
  guard(on) {
    const g = this.g, A = this.act; if (!on) { this.want = false; return; } if (g.state !== 'play' || g.aiming || g.p.hold > 0 || g.p.spin > 0 || this.ending || A?.k === 'dodge') return; if (A?.k === 'cut' || A?.k === 'sheath' || (A?.k === 'flinch' && A.t > .12)) this.act = null;
    this.win = this.clock - this.lastUp < .45 ? .11 : .22; this.want = this.up = true; this.upT = 0; this.held = this.buf = 0; sfx('ward');
  }
  // what is about to hit you within T seconds
  risk(T) {
    const g = this.g, p = g.p; for (const e of g.foes) { if (e.dead) continue; const q = Math.hypot(e.x - p.x, e.z - p.z); if (e.blow && e.tell > 0 && e.tell < T && q < e.r + 2.6) return e; if (e.leap && !e.leap.hit && q < 3.2 && Math.abs(turn(e.leap.a, Math.atan2(p.x - e.x, p.z - e.z))) < 1) return e; }
    for (const z of g.zones) if (!z.mute && !z.off && z.dl - z.t < T && g.inZone(z, p.x, p.z)) return z.own || z;
    for (const s of g.sp.shots) { if (s.wait > 0) continue; const x = p.x - s.x, z = p.z - s.z, q = Math.hypot(x, z); if (q < 3 && x * s.vx + z * s.vz > .8 * q * Math.hypot(s.vx, s.vz)) return s; }
    const b = g.boss; return b?.hp > 0 && (b.dash || b.jump) && Math.hypot(b.x - p.x, b.z - p.z) < b.r + 3 ? b : null;
  }
  // out of the way at the last moment: time slows down and the next strike bites
  slip(e) {
    const g = this.g, p = g.p; this.did.slip++; this.calm = 2.4; this.slowT = g.set.slow ? .24 : 0; this.sharp = 2.6; p.focus = Math.min(D.HERO.focus, p.focus + D.HERO.focus * .22); p.inv = Math.max(p.inv, .5); g.moodV = .55; sfx('slip'); g.kick(.35);
    g.word('Dodged', '#cfe6ff'); g.fx.arc(p.x, p.z, 0, { arc: TAU, r0: .7, r1: 2.3, col: '#cfe6ff', d: .35, y: .3 }); if (e.hp > 0) this.lean(e, .16);
  }

  /* ---------- striking ---------- */
  // who the next strike goes for: whoever the stick points at, or else the nearest
  aim(R) {
    const g = this.g, p = g.p, [sx, sz] = g.stick(), s = Math.hypot(sx, sz) > .15 ? Math.atan2(sx, sz) : null; let best = null, v = 1e9;
    for (const e of g.targets()) { if (e.dead || e.gone > 0) continue; const x = e.x - p.x, z = e.z - p.z, q = Math.hypot(x, z) - e.r; if (q > R) continue; const off = Math.abs(turn(s ?? p.f, Math.atan2(x, z))); if (s !== null && off > 1.15 && q > .7) continue; const c = q + off * (s === null ? .45 : 1.7) - (e.open > 0 ? 3 : 0) - (e.elite || e.boss ? .5 : 0); if (c < v) { v = c; best = e; } } return best;
  }
  cut(auto) {
    const g = this.g, p = g.p; if (this.gap <= 0) this.i = 0; const m = this.set[this.i % this.set.length], R = g.reach(), e = this.aim(R + (auto ? .3 : m[7])); if (auto && !e) return false;
    if (this.beat && !auto) { this.flow = Math.min(5, this.flow + 1); this.flowT = 2.6; if (this.flow > 1) sfx('beat', this.flow); } this.beat = 0;
    const [sx, sz] = g.stick(), s = Math.hypot(sx, sz), o = e || auto ? null : g.quests?.things.find(o => o.whole && Math.hypot(o.x - p.x, o.z - p.z) < R + .4 && (s < .15 || Math.abs(turn(Math.atan2(sx, sz), Math.atan2(o.x - p.x, o.z - p.z))) < .9)), a = e || o ? Math.atan2((e || o).x - p.x, (e || o).z - p.z) : s > .15 ? Math.atan2(sx, sz) : p.f, far = e ? Math.hypot(e.x - p.x, e.z - p.z) - e.r : 0;
    const go = e ? clamp(far - Math.min(R * .42, 1.5), 0, auto ? .7 : m[7]) : s > .15 ? .9 : .35, rate = g.quick(), T = m[3] / Math.min(1.6, rate);
    this.act = { k: 'cut', m, t: 0, T, a, go, went: 0, auto, power: Math.max(1, rate / 1.6), sharp: this.sharp > 0, n: ++this.n, e }; this.buf = 0; this.gap = T + .55; p.faceT = T; this.did.cut++; return true;
  }
  land(A) {
    const g = this.g, p = g.p, m = A.m, big = !!m[9], w = m[5]; A.hit = 1; this.i = big ? 0 : this.i + 1; if (A.sharp) this.sharp = 0;
    this.marks = 0; this.now = { w, how: m[9], sharp: A.sharp, a: A.a, side: m[8] }; const n = g.blow(A.a, m[8] || 1, big, w * this.unit * (A.auto ? .85 : 1 + this.flow * .08) * (A.sharp ? 2.2 : 1) * A.power, Math.min(360, g.st.arc * m[6]), { flat: m[8], sharp: A.sharp, pose: m[0] }); this.now = null;
    if (big && m[8] === 0 && g.sword.style !== 'spear') { const x = p.x + Math.sin(A.a) * 2, z = p.z + Math.cos(A.a) * 2; g.fx.dust(x, z, 1.4, 4); g.shake = Math.max(g.shake, .3); if (n) sfx('thud'); }
    if (n) { this.flowT = 2.6; g.stop = Math.max(g.stop, A.auto ? .03 : A.sharp ? .14 : big ? .115 : .055); g.shake = Math.max(g.shake, A.auto ? .06 : big ? .42 : .16); g.kick(big ? .3 : .12); g.buzz?.(big ? 18 : 8); }
  }
  // an enemy has felt one of your blows. It staggers, and what it was about to do is off
  struck(e, src, crit) {
    const N = this.now; if (src === 'dot' || src === 'orb') return; if (e.elite || e.boss || e.tough) { if (N) this.gash(e, N); if (N) this.lean(e, N.w * (e.boss ? .018 : e.elite ? .05 : .09) * (N.sharp ? 3 : 1)); if (e.tough && !e.open && N?.how) e.hitT = Math.max(e.hitT || 0, .3); return; }
    if (N) this.gash(e, N);
    if (!N && !/skill|ult|slash|mark|burst/.test(src)) return; // stars, sparks and shadows only scratch
    e.hitT = Math.max(e.hitT || 0, N?.how ? .5 : N ? .3 : .2); this.stopTell(e); if (N) { e.how = N.sharp || crit ? 'two' : N.how; if (N.how === 'up' && e.hp > 0) g_lift(this.g, e, .55); }
  }
  // what a blade leaves in the air: a short white cut across the body, and dark drops that fly the way it went
  gash(e, N) {
    if (this.marks++ > 3) return; const g = this.g, y = Math.min(1.9, .95 * (e.size || 1)) * (e.boss ? 1.3 : 1), w = N.a + (N.side || 0) * 1.25, big = N.how || N.sharp ? 1 : 0, L = 1.5 + big * .9 + Math.min(1, e.r) * .5, x = e.x - Math.sin(N.a) * e.r * .5, z = e.z - Math.cos(N.a) * e.r * .5;
    if (N.side) g.fx.line(x - Math.sin(w) * L / 2, z - Math.cos(w) * L / 2, w, L, .1 + big * .07, { col: '#fff6e6', d: .13, y: y + .15 }); for (let i = 0; i < 5 + big * 5; i++) { const q = w + rnd(-.45, .45), v = rnd(4, 9 + big * 4); g.fx.puff(x, y + rnd(-.2, .3), z, Math.sin(q) * v, rnd(1, 4 + (N.side ? 0 : 3)), Math.cos(q) * v, i % 3 ? '#8e0f16' : '#0c0a0c', rnd(.05, .13), rnd(.28, .5), 16); }
  }
  stopTell(e) { if (!(e.tell > 0) && !e.leap) return; e.tell = 0; e.blow = 0; e.aim = undefined; e.cd = Math.max(e.cd, .7); if (e.leap) { e.leap = null; e.y = 0; } for (const z of this.g.zones) if (z.own === e && z.t < z.dl) z.off = 1; }
  // big ones lose their balance bit by bit. When it is gone they stand open
  lean(e, v) { if (!(e.elite || e.boss || e.tough) || e.open > 0 || e.hp <= 0) return; e.post = (e.post || 0) + v; e.postT = 2.6; if (e.post >= 1) this.break(e); }
  break(e) {
    const g = this.g; e.post = 0; e.open = 3.4; if (e.boss) g.stagger(e, 3.4); else { this.stopTell(e); e.stun = 3.4; } sfx('open'); g.fx.arc(e.x, e.z, 0, { arc: TAU, r0: e.r, r1: e.r + 1.8, col: '#ffe6b0', d: .4, y: .4 }); g.word('Open', '#ffd98a', e); g.shake = Math.max(g.shake, .4); g.stop = Math.max(g.stop, .08);
  }
  open(R = 3.4) { const g = this.g, p = g.p; let best = null, v = 1e9; for (const e of g.targets()) if (e.open > 0 && !e.dead && e.hp > 0) { const q = Math.hypot(e.x - p.x, e.z - p.z) - e.r; if (q < R && q < v) { v = q; best = e; } } return best; }

  /* ---------- being struck ---------- */
  // a blow arrives. by: who, at: the shot or the circle it came from. Returns what is left of it
  meet(d, by, at) {
    const g = this.g, p = g.p, A = this.act; if (this.ending || (A?.k === 'dodge' && A.t < .32)) return 0; if (!this.up) return d;
    const s = at && at.vx !== undefined ? at : by || at, a = s ? Math.atan2(s.x - p.x, s.z - p.z) : p.f; if (Math.abs(turn(p.f, a)) > 1.9) return d;
    const heavy = at && at.vx === undefined && !(by && Math.hypot(by.x - p.x, by.z - p.z) < by.r + 4); // a circle on the ground without anybody near: too big for a sword
    if (this.upT < this.win && !heavy) { this.parry(by, a, at); return 0; }
    this.did.block++; this.act = { k: 'brace', t: 0, T: .28, n: ++this.n }; p.inv = Math.max(p.inv, .2); this.shove(a + Math.PI, .5); sfx('block'); g.shake = Math.max(g.shake, .22); g.fx.burst(p.x + Math.sin(a) * .8, 1.3, p.z + Math.cos(a) * .8, 8, '#ffc87a', 6, .07); return d * (heavy ? .5 : .2);
  }
  parry(by, a, at) {
    const g = this.g, p = g.p, x = p.x + Math.sin(a) * .9, z = p.z + Math.cos(a) * .9; this.did.parry++; this.act = { k: 'parry', t: 0, T: .3, n: ++this.n }; p.inv = Math.max(p.inv, .4); p.f = a; p.faceT = .3; this.upT = this.win; sfx('clang'); g.stop = Math.max(g.stop, .09); g.shake = Math.max(g.shake, .4); g.kick(.3); g.buzz?.(20);
    g.fx.burst(x, 1.4, z, 18, '#ffd08a', 9, .075); g.fx.burst(x, 1.4, z, 4, '#fff4dc', 4, .11); g.fx.light(x, 1.5, z, '#ffd9a0', 14); g.word('Parried', '#ffe2a8'); p.focus = Math.min(D.HERO.focus, p.focus + D.HERO.focus * .2); this.flow = Math.min(5, this.flow + 1); this.flowT = 2.6;
    if (at?.vx !== undefined) { const v = Math.hypot(at.vx, at.vz) * 1.7, w = by || g.near(at.x, at.z, 1, 14)[0], q = w ? Math.atan2(w.x - p.x, w.z - p.z) : a; g.stars.push({ k: 'back', x: p.x, z: p.z, vx: Math.sin(q) * v, vz: Math.cos(q) * v, t: 1.3, r: .7, d: g.dmgBase() * 3, hit: new Set(), pierce: 1 }); return; }
    if (!by || by.dead || by.hp <= 0) return; if (by.boss) return this.lean(by, .3); this.stopTell(by); by.kx += Math.sin(a) * 9; by.kz += Math.cos(a) * 9;
    if (by.elite || by.tough) { by.hitT = Math.max(by.hitT || 0, .6); this.lean(by, .36); } else { by.open = 1.7; by.hitT = 1.7; }
  }
  // after damage has been done
  hurt(d) { const A = this.act; this.flow = 0; if (this.ending || A?.k === 'dodge') return; if (!A || A.k !== 'cut' || d > this.g.p.max * .13) { this.act = { k: 'flinch', t: 0, T: .3, n: ++this.n }; this.buf = 0; } }
  shove(a, d) { const p = this.g.p; p.x += Math.sin(a) * d * .4; p.z += Math.cos(a) * d * .4; this.push = { a, v: d * 5, t: .12 }; }

  /* ---------- finishing moves ---------- */
  finish(e) {
    const g = this.g, p = g.p, a = Math.atan2(e.x - p.x, e.z - p.z), small = !(e.elite || e.boss || e.tough); this.buf = this.held = 0; this.up = this.want = false; this.did.end++;
    if (small) { this.gap = 0; this.i = 0; const m = [Math.random() < .5 ? 'rise' : 'reap', .12, 1, .5, .42, 1, 1, 3, Math.random() < .5 ? 1 : -1]; this.act = { k: 'cut', m, t: 0, T: .5, a, go: clamp(Math.hypot(e.x - p.x, e.z - p.z) - e.r - .8, 0, 3), went: 0, power: 1, n: ++this.n, e, kill: e }; p.faceT = .5; return; }
    this.last = e.boss ? 0 : ((this.last ?? 0) + 1 + (Math.random() * 2 | 0)) % ENDS.length; // never the same one twice in a row
    const M = ENDS[this.last], q = Math.hypot(e.x - p.x, e.z - p.z) || 1, near = e.r + M.near;
    this.act = { k: 'end', M, e, t: 0, T: M.t, a, n: ++this.n, i: 0, x: p.x, z: p.z, X: e.x - (e.x - p.x) / q * near, Z: e.z - (e.z - p.z) / q * near }; e.open = 9; if (e.boss) e.stunT = Math.max(e.stunT, 9); else e.stun = 9; p.f = a; p.inv = 9; sfx('aim'); g.moodV = .35;
    this.cine = { t: 0, T: M.t, e, a, side: Math.random() < .5 ? 1 : -1 };
  }
  beatOf(A, k) {
    const g = this.g, p = g.p, e = A.e, a = A.a, y = e.boss ? 1.7 : 1.2, ink = (n, v) => { g.fx.burst(e.x, y, e.z, n, '#0c0a0c', v, .3); g.fx.burst(e.x, y, e.z, n * .6 | 0, '#c8141c', v * .8, .2); };
    if (k === 'in') { e.fl = 1.2; g.stop = .12; g.shake = .35; sfx('stab'); ink(10, 5); }
    if (k === 'kick') { e.fl = .8; e.x += Math.sin(a) * .9; e.z += Math.cos(a) * .9; g.shake = .4; g.stop = .06; sfx('thud'); g.fx.dust(e.x, e.z, 1.2, 3); A.x = p.x; A.z = p.z; A.X = e.x - Math.sin(a) * (e.r + .95); A.Z = e.z - Math.cos(a) * (e.r + .95); A.from = A.t; }
    if (k === 'past') { const L = Math.hypot(e.x - p.x, e.z - p.z) + e.r + 1.5; g.fx.line(p.x, p.z, a, L + .8, .34, { col: '#fff', d: .5, y: 1.2 }); A.x = p.x; A.z = p.z; A.X = p.x + Math.sin(a) * L; A.Z = p.z + Math.cos(a) * L; A.from = A.t; A.quick = 1; sfx('draw'); e.fl = 1; }
    if (k === 'out') {
      sfx('cut'); g.stop = .14; g.shake = .8; g.moodV = .9; ink(e.boss ? 40 : 26, 10); g.fx.blot(e.x, e.z, e.boss ? 7 : 4, '#2e0407'); g.fx.line(e.x - Math.sin(a + 1.1) * 2.4, e.z - Math.cos(a + 1.1) * 2.4, a + 1.1, 4.8, .5, { col: '#fff', d: .3, y }); g.buzz?.([12, 30, 45]);
      p.focus = Math.min(D.HERO.focus, p.focus + D.HERO.focus * .35); g.heal(p.max * .08); this.flow = 5; this.flowT = 3; const was = e.hp; e.open = 0; if (e.boss) { e.stunT = Math.min(e.stunT, .5); g.hurtFoe(e, e.max * .09, { src: 'end', a, exact: 1 }); } else { e.stun = .4; e.how = 'two'; g.hurtFoe(e, was + 1, { src: 'end', a, exact: 1, noNum: 1 }); }
    }
  }

  /* ---------- one slice of time ---------- */
  free() { const A = this.act; return !A || (A.k === 'cut' ? A.hit && A.t >= A.T * (A.m[9] ? LAST : LINK) : A.k === 'dodge' ? A.t > .2 : A.k === 'flinch' ? A.t > .14 : A.k === 'parry' ? A.t > .08 : A.k === 'brace' ? A.t > .12 : A.k === 'sheath'); }
  step(dt) {
    const g = this.g, p = g.p, me = dt * this.own, down = k => { if (this[k] > 0) this[k] -= me; }; this.clock += me; for (const k of ['gap', 'cool', 'sharp', 'calm', 'slowT']) down(k); this.upT += me; if (this.flowT > 0 && (this.flowT -= dt) <= 0) this.flow = 0;
    for (const e of g.targets()) { if (e.open > 0) e.open -= dt; if (e.post > 0 && (e.postT -= dt) <= 0) e.post = Math.max(0, e.post - dt * .14); }
    if (this.push) { const q = this.push; p.x += Math.sin(q.a) * q.v * me; p.z += Math.cos(q.a) * q.v * me; if ((q.t -= me) <= 0) this.push = null; }
    const busy = p.hold > 0 || p.slam > 0 || p.spin > 0 || p.bell > 0 || p.dashT > 0 || g.aiming; if (busy && !this.ending) { this.act = null; this.up = false; this.buf = 0; }
    // the button stays down: a perfect slash when you are ready for one, and strike after strike until then
    if (this.held > 0) { this.held += me; if (this.held > .26) { if (p.focus >= D.HERO.focus && !this.ending) { this.held = 0; if (g.aim()) { this.act = null; this.up = false; } } else if (this.free() && !busy) this.buf = .1; } }
    if (this.up) { if (!this.want && this.upT > .45) { this.up = false; this.lastUp = this.clock; } const e = this.risk(.8) || g.near(p.x, p.z, 1, 6)[0]; if (e && !(this.act?.k === 'parry')) { const a = Math.atan2(e.x - p.x, e.z - p.z); p.f += turn(p.f, a) * Math.min(1, me * 16); p.faceT = .1; } }
    if (!busy && this.free()) { if (this.buf > 0) { const e = this.open(); this.up = this.want = false; if (e) this.finish(e); else this.cut(); } else if (g.set.strike === 'auto' && !this.up && !this.act) { const e = g.set.skills === 'auto' && this.open(2.6); if (e) this.finish(e); else this.cut(true); } } if (this.buf > 0) this.buf -= me;
    const A = this.act; if (!A) return; A.t += me; const k = A.t / A.T;
    if (A.k === 'cut') { const w = A.go * clamp(k / A.m[4], 0, 1) ** 2.2, d = w - A.went; A.went = w; p.x += Math.sin(A.a) * d; p.z += Math.cos(A.a) * d; p.f += turn(p.f, A.a) * Math.min(1, me * 26); if (!A.said && k > A.m[4] - .16) { A.said = 1; sfx(A.m[9] ? 'heave' : 'whoosh'); } if (!A.hit && k >= A.m[4]) { this.land(A); if (A.kill && !A.kill.dead && A.kill.hp > 0) { A.kill.how = 'two'; this.did.quick = 1; g.stop = .1; g.hurtFoe(A.kill, A.kill.hp + 1, { src: 'end', a: A.a, exact: 1, noNum: 1 }); g.heal(p.max * .025); p.focus = Math.min(D.HERO.focus, p.focus + D.HERO.focus * .1); } } }
    if (A.k === 'dodge') { const w = (A.back ? 3.4 : 4.7) * ease(Math.min(1, k * 1.1)), d = w - A.went; A.went = w; p.x += Math.sin(A.a) * d; p.z += Math.cos(A.a) * d; if (A.ram && A.t < .4) this.ram(A); if (Math.random() < .5) g.fx.puff(p.x, rnd(.3, 1.4), p.z, 0, .6, 0, '#1a1620', .4, .3, 0); }
    if (A.k === 'end') { const w = ease(clamp((A.t - (A.from || 0)) / (A.quick ? .16 : .18), 0, 1)); p.x = A.x + (A.X - A.x) * w; p.z = A.z + (A.Z - A.z) * w; p.f = A.a; p.faceT = .2; if (this.cine) this.cine.t = A.t; for (const [t, f] of A.M.beats.slice(A.i)) if (A.t >= t) { A.i++; this.beatOf(A, f); if (g.state !== 'play') return; } }
    if (A.t >= A.T) this.done1(A);
  }
  done1(A) {
    const g = this.g, p = g.p; this.act = null; if (A.k !== 'end') return; this.cine = null; p.inv = .7; this.gap = 0; this.i = 0; if (A.e.boss) A.e.stunT = Math.min(A.e.stunT, .4);
    if (/katana|nodachi/.test(g.sword.style) && !g.near(p.x, p.z, 1, 7).length) this.act = { k: 'sheath', t: 0, T: 1.5, n: ++this.n }; // nobody left close by: the sword goes home
  }
  // the pose to stand in: [clip, how far through it, legs (0 the walking ones, 1 those of the pose), number, light behind the blade]
  pose(moving) {
    const A = this.act; if (!A) return this.up ? ['ward', this.clock / 1.8, 1 - moving, 'ward'] : null; const k = clamp(A.t / A.T, 0, 1), n = A.k + A.n;
    if (A.k === 'cut') { const [c, a, b] = A.m; return [c, a + (b - a) * snapOf(k, A.m[4]), A.auto ? 1 - moving * .8 : 1, n, A.sharp ? 2 : 1]; } if (A.k === 'dodge') return [A.back ? this.g.who.moves?.back || 'hopback' : this.g.who.moves?.dodge || 'slip', k, 1, n]; if (A.k === 'sheath') return ['noto', k, 1 - moving, n];
    if (A.k === 'end') { const s = A.M.poses.find(s => A.t < s[1]) || A.M.poses.at(-1), q = clamp((A.t - s[0]) / (s[1] - s[0]), 0, 1); return [s[2], s[3] + (s[4] - s[3]) * q, 1, n + s[2], 2]; } return [A.k, k, A.k === 'flinch' ? 1 - moving * .6 : 1, n];
  }

  /* ---------- drawn over the picture ---------- */
  overlay(c, real) {
    const g = this.g, p = g.p, S = Math.min(1.5, g.sizeAt(p.x, p.z) / 30); // how big things are on the screen just now
    if (this.flow > 0 && !this.ending) { const [x, y] = g.px(p.x, g.barY, p.z); for (let i = 0; i < 5; i++) { const q = x + (i - 2) * 10, r = i < this.flow ? 3.6 : 2.6; c.beginPath(); c.moveTo(q, y + 13 - r); c.lineTo(q + r, y + 13); c.lineTo(q, y + 13 + r); c.lineTo(q - r, y + 13); c.closePath(); c.lineWidth = 2; c.strokeStyle = 'rgba(12,8,10,.7)'; c.stroke(); c.fillStyle = i < this.flow ? '#ffe2a0' : 'rgba(246,238,221,.3)'; c.fill(); } }
    for (const e of g.foes) { // a glint shows who strikes next
      if (!e.blow || !(e.tell > 0)) continue; const k = 1 - e.tell / e.tellD, [x, y, z] = g.px(e.x, (e.boss ? 3 : 1.5) * (e.size || 1) + .2, e.z); if (z > 1 || x < 0 || x > g.W || y < 0 || y > g.H) { this.edge(c, e, k); continue; } const r = (k < .25 ? k * 4 : 1 - (k - .25) * .5) * 17 * S * (e.tough ? 1.35 : 1), w = r * .13; c.save(); c.translate(x, y); c.rotate(k * 1.2); c.fillStyle = 'rgba(255,190,90,.9)'; for (const [q, u] of [[r * 1.12, w * 1.7], [r, w]]) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? u : q; i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(d, 0); } c.closePath(); c.fill(); c.fillStyle = '#fff'; } c.restore(); }
    for (const e of g.targets()) { if (e.dead || e.hp <= 0) continue;
      if (e.open > 0 && !this.ending) { const [x, y, z] = g.px(e.x, (e.boss ? 2.2 : 1.1) * (e.size || 1), e.z); if (z > 1) continue; const q = .5 + .5 * Math.sin(performance.now() / 90), r = (e.elite || e.boss || e.tough ? 30 : 17) * S; c.lineWidth = 2; c.strokeStyle = `rgba(255,232,180,${.45 + q * .4})`; c.beginPath(); c.arc(x, y, r + q * 5, 0, TAU); c.stroke(); if (e.elite || e.boss || e.tough) { g.ink(c, 'Finish', x, y - r - 14, 18, '#ffe6b4'); } continue; }
      if (e.post > .02 && (e.elite || e.tough)) { const [x, y] = g.px(e.x, 2.35 * e.size, e.z); c.fillStyle = 'rgba(12,8,10,.72)'; c.fillRect(x - 27, y + 8, 54, 5); c.fillStyle = e.post > .7 ? '#ff8a3a' : '#f3ead8'; const w = 26 * Math.min(1, e.post); c.fillRect(x - w, y + 9, w * 2, 3); } }
  }
  // somebody you cannot see is about to strike: a mark at the edge of the picture, on their side
  edge(c, e, k) {
    const g = this.g, [dx, dy] = g.eye.flatOf(e.x - g.p.x, e.z - g.p.z), a = Math.atan2(dy, dx), X = g.W / 2 - 26, Y = g.H / 2 - 26, q = Math.min(X / Math.max(1e-3, Math.abs(Math.cos(a))), Y / Math.max(1e-3, Math.abs(Math.sin(a)))); c.save(); c.translate(g.W / 2 + Math.cos(a) * q, g.H / 2 + Math.sin(a) * q); c.rotate(a); c.globalAlpha = Math.min(1, k * 4); const r = 15 + k * 5;
    c.beginPath(); c.moveTo(r * .55, 0); c.quadraticCurveTo(-r * .1, -r * .35, -r * .35, -r); c.quadraticCurveTo(r * .05, 0, -r * .35, r); c.quadraticCurveTo(-r * .1, r * .35, r * .55, 0); c.lineWidth = 4; c.strokeStyle = 'rgba(12,8,10,.7)'; c.stroke(); c.fillStyle = k > .55 ? '#ff5a48' : '#fff'; c.fill(); c.restore();
  }
  // what a new player should know right now
  // a hint for somebody new: the words, and the button they are about
  tip(touch, knows) {
    const g = this.g, D0 = this.did, k = (a, b) => touch ? a : b, I = n => D.icon(n); if (this.ending) return ''; if (g.targets().some(e => e.open > 0 && (e.elite || e.boss || e.tough)) && (knows.end || 0) < 3 && !(g.set.strike === 'auto' && g.set.skills === 'auto')) return ['Strike now to finish it', 'slash'];
    if (g.time < 4) return k(`Drag on the ${g.set.hand === 'left' ? 'right' : 'left'} to move`, 'Move with WASD'); if ((knows.cut || 0) + D0.cut < 9) return g.set.strike === 'auto' ? 'Your sword strikes by itself' : [k('Tap the red button to strike', 'Click or press Space to strike'), 'slash'];
    if ((knows.dodge || 0) + D0.dodge < 3 && g.time > 14) return [k(`A white glint means a blow is coming. Tap ${I('dodge')} to dodge it`, 'A white glint means a blow is coming. Press Shift to dodge it'), 'dodge']; if ((knows.parry || 0) + D0.parry < 2 && g.time > 26) return [k(`Tap ${I('guard')} just before a blow lands to throw it back`, 'Press F or right click just before a blow lands to throw it back'), 'guard'];
    if (touch && g.eye.name === 'close' && !g.eye.rival() && g.time > 38 && (knows.turn || 0) + D0.turn < 1) return 'Drag a second finger to look around';
    return g.p.focus >= D.HERO.focus && (knows.slash || 0) < 3 && g.foes.length > 5 ? k('Hold the red button, slide to aim, let go when the ring is white', 'Hold Space, aim with the mouse, let go when the ring is white') : '';
  }
}
const g_lift = (g, e, t) => { g.lift(e, t); e.hitT = Math.max(e.hitT || 0, t + .35); };
