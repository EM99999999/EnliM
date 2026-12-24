// Things to do on a map besides cutting down whatever comes: fires to light, friends to free, a duel, things that break, fire to throw.
// A map takes part when it has "quests" in data.js and marks its places in maps.js.
import * as D from './data.js';
import { Crowd, at } from './actors.js';
import { Kind } from './foes.js';
import { YARD } from './yard.js';
import { sfx, setMusic } from './audio.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => 1 - (1 - k) ** 3;
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const CUT = .08, WARM = ['#ff7a1e', '#ffe0a0']; // how much of the boss's health each finished goal takes away
// the three of your clan on each map: a strong one, a quick one and a healer. Their names are in data.js
const MATES = [{ does: 'fights at your side', hit: .62, every: 1.25, kb: 7 }, { does: 'fights at your side', hit: .4, every: .72, kb: 2 }, { does: 'fights at your side and tends your wounds', hit: .42, every: 1.05, kb: 3, heals: 1 }];
// who comes when a fire is lit, and who guards a prisoner: the first, the second, the third. Numbers stand for the crew of the map, from light to heavy
const AMBUSH = [[0, 0, 0, 0, 1], [1, 1, 1, 0, 0], [2, 2, 1, 1]], GUARDS = [[2, 2, 1, 1], [2, 2, 2, 1, 3], [2, 2, 2, 4, 3]]; // the first of the last group is their captain
export const GOALS = {
  fires: { of: 4 },
  men: { name: 'Free your clan', done: 'Your clan stands with you', of: 3, from: [45, 130, 185] },
  duel: { of: 1, from: 105 },
};

export class Quests {
  constructor(g, S, hunt) {
    const W = this.W = g.fx.world; this.g = g; this.S = S; this.id = g.stage.id; const Q = this.Q = g.stage.quests, foe = Q.duel.replace(/^The/, 'the'); this.text = { fires: Q.fires, men: [GOALS.men.name, GOALS.men.done], duel: [`Duel ${foe}`, `${Q.duel} is beaten`] }; this.P = W.lay.spots; const C = (k, n) => { const c = new Crowd(S, null, n, { body: { name: YARD[k][0], ...YARD[k][1] } }); c.begin(); c.end(); return c; };
    this.C = { crate: C('crate', 60), barrel: C('barrel', 70), plank: C('plank', 120) }; this.kinds = { clan: new Kind(S, 'clan'), tied: new Kind(S, 'tied') }; for (const k in this.kinds) { this.kinds[k].begin(); this.kinds[k].end(); } this.start(hunt);
  }
  dispose() { for (const o of [...Object.values(this.C), ...Object.values(this.kinds)]) o.dispose(); }
  // as it is when a run begins. On a hunt there is only the boss: things to break and fire to throw, but no goals
  start(hunt) {
    const P = this.P, W = this.W, list = W.fires.list; Object.assign(this, { t: 0, done: new Set(), n: { fires: 0, men: 0, duel: 0 }, bits: [], waves: [], goal: null, rival: null, man: null, did: { light: 0, free: 0, smash: 0, spill: 0, duel: 0 }, beat: 0 });
    this.things = ['crate', 'barrel'].flatMap(k => (P[k] || []).map(o => { o.solid[2] = .47 * o[2]; return { k, x: o[0], z: o[1], s: o[2] * 1.06, f: o[3], o, whole: 1, see: 0, lean: 0 }; }));
    this.bowls = ['bowl', 'stand', 'pillar', 'hexfire'].flatMap(k => W.lay.items[k] || []).map(([x, z, s]) => { const f = list.find(f => Math.abs(f[0] - x) < .02 && Math.abs(f[2] - z) < .02); if (f) f[3] = f.full ??= f[3]; return { x, z, s, f, out: 0 }; });
    this.fires = (!hunt && P.fire || []).map(([x, z, s]) => ({ x, z, s, k: 0, lit: 0 })); this.men = (!hunt && P.captive || []).map(([x, z, , f], i) => ({ ...MATES[i % MATES.length], name: this.Q.men[i % 3], i, x, z, f, state: 'tied', t: 0, guards: null })); this.mates = [];
    const d = P.duel?.[0]; this.place = d && !hunt ? { x: d[0], z: d[1], R: d[2], f: d[3], state: '' } : null;
  }

  /* ---------- goals ---------- */
  // where the nearest open part of a goal is
  spotOf(k) {
    const p = this.g.p, near = L => L.reduce((a, b) => !a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a, null);
    return k === 'fires' ? near(this.fires.filter(f => !f.lit)) : k === 'men' ? (this.man?.state === 'tied' ? this.man : near(this.men.filter(m => m.state === 'tied'))) : this.place?.state === 'wait' ? this.place : null;
  }
  // what the line under the clock shows: the duel once it is on, else whatever is nearest. It does not jump back and forth between two
  pick() {
    const g = this.g, p = g.p; if (g.boss || g.duel) return null; if (this.place?.state === 'wait') return 'duel'; let best = null, v = 1e9;
    for (const k of ['fires', 'men']) { if (this.done.has(k) || (k === 'men' && g.time < GOALS.men.from[this.n.men])) continue; const s = this.spotOf(k); if (!s) continue; const q = Math.hypot(s.x - p.x, s.z - p.z) - (k === this.goal ? 6 : 0); if (q < v) { v = q; best = k; } } return best;
  }
  finish(k, x, z) {
    if (this.done.has(k) || this.g.lesson) return; const g = this.g; this.done.add(k); this.beat = 1.6; g.heal(g.p.max * .25); g.item('chest', x, z); for (let i = 0; i < 6; i++) g.item('coin', x + rnd(-1.4, 1.4), z + rnd(-1.4, 1.4), 4); sfx('evolve'); g.ui.say(this.text[k][1], 2); g.shake = Math.max(g.shake, .3);
  }
  // she arrives weaker, the more you have done
  weaken(b) { const n = this.done.size; b.hp = b.max * (1 - CUT * n); this.rival = null; if (this.place) this.place.state = 'over'; if (n) this.word = `Weakened by ${Math.round(CUT * n * 100)}%`; }
  arrive() { const p = this.g.p; this.bits = []; this.waves = []; this.mates.forEach((m, i) => { m.x = p.x + (i - 1) * 2.6 + (this.mates.length === 1 ? 2.6 : 0); m.z = p.z + 1.8; m.f = Math.PI; m.e.sw = m.e.tell = 0; }); }

  /* ---------- what your blows do to the things around you ---------- */
  within(o, r, x, z, ang, half, R) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); return d - r < R && (half > 3.1 || d < r + .5 || Math.abs(turn(ang, Math.atan2(dx, dz))) < half + r / Math.max(d, 1)); }
  // sword: a strike of yours, and not a spell
  cut(x, z, ang, arc, R, sword) {
    const half = arc / 360 * Math.PI; for (const o of this.things) if (o.whole && this.within(o, .5, x, z, ang, half, R)) this.smash(o, Math.atan2(o.x - x, o.z - z));
    if (sword && !this.g.duel) for (const b of this.bowls) if (b.f && !(b.out > 0) && this.within(b, .6, x, z, ang, Math.min(half, 1.2), R * .92)) { this.spill(b, ang); break; }
  }
  smash(o, a) {
    if (!o.whole) return; const g = this.g, n = o.k === 'crate' ? 9 : 7; o.whole = 0; o.o.solid[2] = -9; this.did.smash++; sfx('smash'); g.shake = Math.max(g.shake, .12);
    for (let i = 0; i < n; i++) { const w = a + rnd(-1.1, 1.1), v = rnd(2, 6.5); this.bits.push({ x: o.x + rnd(-.25, .25), y: rnd(.2, .8), z: o.z + rnd(-.25, .25), vx: Math.sin(w) * v, vy: rnd(2, 5.5), vz: Math.cos(w) * v, ry: rnd(0, 6), rx: rnd(0, 6), rz: rnd(0, 6), w: rnd(-13, 13), s: rnd(.75, 1.35), t: 0, T: rnd(3, 5) }); } if (this.bits.length > 118) this.bits.splice(0, this.bits.length - 118);
    g.fx.dust(o.x, o.z, 1.1, 3); if (o.k === 'barrel') for (let i = 0; i < 14; i++) g.fx.puff(o.x, rnd(.3, .9), o.z, Math.sin(a + rnd(-1, 1)) * rnd(1, 5), rnd(1.5, 4.5), Math.cos(a + rnd(-1, 1)) * rnd(1, 5), i % 3 ? '#d8e4e8' : '#c9ad6c', rnd(.05, .12), rnd(.35, .7), 12);
    for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) g.item('coin', o.x + rnd(-.8, .8), o.z + rnd(-.8, .8), 3); if (g.p.hp < g.p.max * .7 ? Math.random() < .3 : Math.random() < .08) g.item('food', o.x + .5, o.z + .4);
  }
  // the fire leaps out of its bowl, the way you struck, and burns whoever stands there. The bowl needs a while to catch again
  spill(b, a) {
    const g = this.g, near = g.foes.some(e => !e.dead && Math.hypot(e.x - b.x, e.z - b.z) < 7.5) || g.boss?.hp > 0; if (!near) return; b.out = 18; b.f[3] = 0; this.did.spill++; this.waves.push({ x: b.x, z: b.z, a, t: 0, hit: new Set(), c: b.f.slice(4) }); sfx('flare'); g.shake = Math.max(g.shake, .3); g.fx.light(b.x, 1.4, b.z, b.f[4], 30); g.fx.burst(b.x, 1, b.z, 16, b.f[4], 9, .12, 2);
  }

  /* ---------- one slice of time ---------- */
  step(dt) {
    const g = this.g, p = g.p; this.t += dt; if (this.beat > 0) this.beat -= dt; if (this.word && g.boss?.hp > 0 && g.boss.t > 4.2) { g.ui.say(this.word, 2); this.word = ''; }
    for (const b of this.bowls) if (b.out > 0) { b.out -= dt; b.f[3] = b.f.full * clamp(1 - b.out / 1.4, 0, 1); }
    this.waves = this.waves.filter(w => { w.t += dt; const L = 6.2 * ease(Math.min(1, w.t / .5)); for (const e of g.targets()) { if (e.dead || w.hit.has(e)) continue; const dx = e.x - w.x, dz = e.z - w.z, q = Math.hypot(dx, dz); if (q - e.r > L || Math.abs(turn(w.a, Math.atan2(dx, dz))) > .72 + e.r / Math.max(1, q)) continue; w.hit.add(e); e.burn = 3; e.burnD = Math.max(e.burnD || 0, g.dmgBase() * .9); g.hurtFoe(e, g.dmgBase() * (e.boss ? 2 : 3.4), { src: 'skill', kb: 7, a: w.a, col: '#a9cdf2' }); } return w.t < .95; });
    for (const o of this.things) if (o.whole) { const dx = o.x - p.x, dz = o.z - p.z, q = Math.hypot(dx, dz); if (q < 1.05 * o.s + .1 && p.run > .3 && dx * p.vx + dz * p.vz > 0) { if ((o.lean += dt) > .28) this.smash(o, Math.atan2(dx, dz)); } else o.lean = 0; } // walk into one and it breaks
    if (!g.boss) { this.fireStep(dt); this.menStep(dt); this.duelStep(dt); if (this.t > 1) { const k = this.pick(); if (k !== this.goal) { this.goal = k; if (k) this.beat = .8; if (k === 'men' && this.man?.state !== 'tied') { this.man = this.spotOf('men'); g.ui.say(`They hold ${this.man.name}`, 1); } } } } else this.goal = null;
    for (const m of this.mates) this.mateStep(m, dt);
  }
  fireStep(dt) {
    const g = this.g, p = g.p; let near = null; for (const f of this.fires) { if (f.lit) continue; const q = Math.hypot(f.x - p.x, f.z - p.z); if (q < 2.5 && !g.duel && (!near || q < near.q)) near = { f, q }; }
    for (const f of this.fires) { if (f.lit) continue; f.k = near?.f === f ? f.k + dt / 1.9 : Math.max(0, f.k - dt * .3); if (f.k > .1 && near?.f === f && Math.random() < .4) g.fx.puff(f.x + rnd(-.25, .25), .8, f.z + rnd(-.25, .25), rnd(-.4, .4), rnd(1.5, 3), rnd(-.4, .4), '#ffae5a', .05, .5, 2); if (f.k >= 1) this.light(f); }
  }
  light(f) {
    const g = this.g, n = ++this.n.fires, c = this.fires.reduce((a, q) => [a[0] + q.x / this.fires.length, a[1] + q.z / this.fires.length], [0, 0]); f.lit = 1e-3; this.did.light++; this.beat = .8; sfx('flare'); g.fx.light(f.x, 1.6, f.z, WARM[0], 34); g.fx.burst(f.x, 1.1, f.z, 26, WARM[0], 8, .1, 1); g.fx.arc(f.x, f.z, 0, { arc: TAU, r0: .8, r1: 4.6, col: WARM[0], d: .5, y: .3 }); g.heal(g.p.max * .06); g.shake = Math.max(g.shake, .25);
    for (const e of g.foes) { const q = Math.hypot(e.x - f.x, e.z - f.z); if (e.dead || q > 4.8) continue; const a = Math.atan2(e.x - f.x, e.z - f.z); e.kx += Math.sin(a) * 12; e.kz += Math.cos(a) * 12; g.hurtFoe(e, g.dmgBase() * 1.6, { src: 'skill', a, col: '#ffc08a' }); }
    if (n >= this.fires.length) return this.finish('fires', ...c); AMBUSH[n - 1]?.forEach((q, i, L) => { const k = this.Q.crew[q], w = i / L.length * TAU + rnd(0, .6); g.spawn(k, c[0] + Math.sin(w) * 8.5, c[1] + Math.cos(w) * 8.5); }); g.ui.say(n === 1 ? this.Q.fires[2] : `${n} of ${this.fires.length} fires burn`, n === 1 ? 1 : 2);
  }
  menStep(dt) {
    const g = this.g, p = g.p; for (const m of this.men) {
      if (m.state === 'tied') {
        const q = Math.hypot(m.x - p.x, m.z - p.z); if (!m.guards) { if (q < 19 && !g.duel) m.guards = GUARDS[Math.min(GUARDS.length - 1, this.n.men)].map((q, i, L) => { const k = this.Q.crew[q], w = m.f + (i - (L.length - 1) / 2) * 1.25, e = g.spawn(k, m.x + Math.sin(w) * 2.5, m.z + Math.cos(w) * 2.5, L.length > 4 && this.n.men > 1 && !i); if (e) { e.post0 = m; e.f = w; } return e; }).filter(Boolean); continue; }
        if (m.guards.some(e => !e.dead && e.hp > 0)) continue; m.open = 1; if (q < 1.9 && !g.duel) { m.k = (m.k || 0) + dt / .55; if (m.k >= 1) { m.state = 'freed'; m.t = 0; this.did.free++; this.n.men++; this.beat = .8; sfx('rope'); for (let i = 0; i < 10; i++) g.fx.puff(m.x, 1.1, m.z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), '#b39a68', .07, .5, 12); g.word(m.name, '#ffe2a8', { x: m.x, z: m.z, size: 1.1 }); g.ui.say(`${m.name} ${m.does}`, 2); if (this.n.men >= this.men.length) this.finish('men', m.x + 1.6, m.z + 1.2); } } else m.k = 0;
      } else if (m.state === 'freed') { m.t += dt; m.f += turn(m.f, Math.atan2(p.x - m.x, p.z - m.z)) * Math.min(1, dt * 4); if (m.t > 1.9) { m.state = 'free'; m.e = { k: 'clan', ph: Math.random() * 9, ph0: Math.random() * 9, size: 1.08, born: 9, fl: 0, stun: 0, tell: 0, step1: 0, pace: 0, y: 0, lunge: 0 }; m.cd = .5; this.mates.push(m); } }
    }
  }
  // a guard stands by the prisoner until you come close or somebody is hurt. True while it only stands there
  guards(e, q) { const m = e.post0; if (!m) return false; if (q < 7.6 || e.hp < e.max || m.alarm) { m.alarm = 1; e.post0 = null; e.cd = rnd(.3, 1.2); return false; } e.pace = 0; e.halt = true; e.f += Math.sin(this.t * .7 + e.ph0) * .004; return true; }

  /* ---------- those you have freed ---------- */
  mateStep(m, dt) {
    const g = this.g, p = g.p, e = m.e, i = this.mates.indexOf(m), D1 = g.duel; e.born += dt; if (e.sw > 0) e.sw -= dt; m.cd -= dt; let tx, tz, foe = null, R = 0;
    if (D1) { const w = Math.atan2(m.x - this.place.x, m.z - this.place.z) + 0; tx = this.place.x + Math.sin(w) * (this.place.R + 1.6); tz = this.place.z + Math.cos(w) * (this.place.R + 1.6); }
    else { const b = g.boss?.hp > 0 && g.state === 'play' && !(g.boss.gone > 0) ? g.boss : null; let v = 1e9; for (const o of b ? [b] : g.foes) { if (o.dead || o.post0) continue; const q = Math.hypot(o.x - m.x, o.z - m.z), far = Math.hypot(o.x - p.x, o.z - p.z); if (far > (b ? 99 : 7.5) || q > (b ? 99 : 9)) continue; const c = q + (this.mates.some(o1 => o1 !== m && o1.foe === o) ? 3 : 0); if (c < v) { v = c; foe = o; } }
      if (foe) { const w = foe.boss ? Math.atan2(m.x - foe.x, m.z - foe.z) + (i ? i * 2 - 3 : .4) * dt * .25 : Math.atan2(m.x - foe.x, m.z - foe.z); R = foe.r + 1.5; tx = foe.x + Math.sin(w) * R; tz = foe.z + Math.cos(w) * R; } else { const low = g.eye.low > .5, w = low ? g.eye.yaw + Math.PI + [-.95, .95, .12][i] : p.f + Math.PI + (i - (this.mates.length - 1) / 2) * 1.05, r = low ? [2.3, 2.3, 4.2][i] : 2.3; tx = p.x + Math.sin(w) * r; tz = p.z + Math.cos(w) * r; } }
    m.foe = foe; const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz), busy = e.sw > .16, v = busy ? 0 : Math.min(d / Math.max(dt, .001), 7.4 * clamp(d / 1.6, .25, 1) * (d > 9 ? 1.5 : 1)); if (d > .12) { m.x += dx / d * v * dt; m.z += dz / d * v * dt; }
    for (const o of this.mates) if (o !== m) { const x = m.x - o.x, z = m.z - o.z, q = Math.hypot(x, z); if (q < 1 && q > .01) { m.x += x / q * dt * 2; m.z += z / q * dt * 2; } } { const x = m.x - p.x, z = m.z - p.z, q = Math.hypot(x, z); if (q < 1.1 && q > .01) { m.x += x / q * dt * 4; m.z += z / q * dt * 4; } } this.W.push(m, .4); if (d > 24) { m.x = tx; m.z = tz; }
    const to = foe && Math.hypot(foe.x - m.x, foe.z - m.z) < R + 1.2 ? Math.atan2(foe.x - m.x, foe.z - m.z) : D1 ? Math.atan2(D1.x - m.x, D1.z - m.z) : v > .6 ? Math.atan2(dx, dz) : m.f; m.f += turn(m.f, to) * Math.min(1, dt * 12); e.pace += (Math.min(1, v / 5) - e.pace) * Math.min(1, dt * 9); e.ph += dt * v * 3.2;
    if (foe && m.cd <= 0 && !busy && Math.hypot(foe.x - m.x, foe.z - m.z) < R + .9) {
      m.cd = m.every * rnd(.85, 1.2); e.step1 = (e.step1 + 1) % 3; e.sw = .42; sfx('swing'); const a = Math.atan2(foe.x - m.x, foe.z - m.z); m.f = a;
      g.later.push([.09, () => { if (foe.dead || foe.hp <= 0 || g.state !== 'play') return; g.fx.arc(m.x, m.z, a, { arc: 2.3, r0: 1.3, r1: 2.5, col: '#fff', dir: e.step1 % 2 ? -1 : 1, d: .18 }); g.hurtFoe(foe, g.dmgBase() * m.hit * (foe.boss ? .55 : 1), { src: 'ally', kb: m.kb, a, col: '#cfe0ee' }); }]);
    }
    if (m.heals && p.hp > 0 && p.hp < p.max && (m.care = (m.care ?? 3) - dt) <= 0) { m.care = 4; g.heal(p.max * .03); for (let j = 0; j < 5; j++) g.fx.puff(p.x + rnd(-.4, .4), rnd(.6, 1.6), p.z + rnd(-.4, .4), 0, rnd(.8, 1.8), 0, '#a8e08a', .08, .7, 0); }
  }

  /* ---------- the duel ---------- */
  duelStep(dt) {
    const g = this.g, p = g.p, P = this.place; if (!P || P.state === 'over') return; const q = Math.hypot(P.x - p.x, P.z - p.z);
    if (P.state === '' && g.time > GOALS.duel.from && !g.ring) { P.state = 'wait'; P.t = 0; P.f = Math.atan2(p.x - P.x, p.z - P.z); g.ui.say(`${this.Q.duel} calls you out`, 1); sfx('gong'); this.beat = 1.6; }
    if (P.state === 'wait') { P.t += dt; P.f += turn(P.f, Math.atan2(p.x - P.x, p.z - P.z)) * Math.min(1, dt * 2); if (q < 4.7 && !g.aiming && g.time < D.RUN_SECONDS - 6) this.challenge(); }
  }
  challenge() {
    const g = this.g, p = g.p, P = this.place, e = g.spawn('rival', P.x, P.z); if (!e) return; P.state = 'fight'; e.hp = e.max *= 1.55 / g.df.hp ** .35; if (p.hp < p.max * .55) g.heal(p.max * .55 - p.hp); Object.assign(e, { f: P.f, born: 9, greet: 1.75, d: { name: this.Q.duel }, rest: 0, dashT: 4, cd: .4 }); this.rival = g.duel = e; g.ring = { x: P.x, z: P.z, R: P.R };
    for (const z of g.zones) z.off = 1; g.sp.clear(); for (const o of g.foes) if (o !== e) { o.tell = 0; o.leap = null; o.y = 0; o.blow = 0; o.aim = undefined; } setMusic('boss'); sfx('gong'); g.ui.duel?.(e.d.name, 'A duel, one against one'); p.inv = Math.max(p.inv, 1.6);
  }
  // the others step back and look on from outside the ring
  watch(e, dt) {
    const g = this.g, P = this.place, w = Math.atan2(e.x - P.x, e.z - P.z), R = P.R + 1.5 + e.r + (e.ph0 % 1) * 2.4, q = Math.hypot(e.x - P.x, e.z - P.z), m = clamp(R - q, -1, 1) * e.spd * 1.3 * dt; e.halt = Math.abs(R - q) < .3; e.pace = e.halt ? 0 : .6; if (!e.halt) { e.x += Math.sin(w) * m; e.z += Math.cos(w) * m; e.ph += Math.abs(m) * 3; } e.f += turn(e.f, w + Math.PI) * Math.min(1, dt * 5); e.y = 0; if (!e.fly) this.W.push(e, e.r * .7);
  }
  // a master does not let every blow through. Returns true when this one is caught
  caught(e, src, a) {
    if (e.greet > 0) return true; if (src !== 'cut' && src !== 'end') return false; const g = this.g, F = g.fight, N = F?.now; if (e.open > 0 || e.stun > 0 || e.tell > 0 || e.sw > 0 || e.rest > 0 || e.leap || N?.sharp || e.hitT > 0) return false;
    if (Math.random() > (e.two2 ? .7 : .55)) { e.rest = Math.max(e.rest, .25); return false; } const x = (e.x + g.p.x) / 2, z = (e.z + g.p.z) / 2; e.wardT = .4; e.cd = Math.min(e.cd, .28); e.kx += Math.sin(a) * 4; e.kz += Math.cos(a) * 4; F?.lean(e, .05); sfx('clang'); g.fx.burst(x, 1.4, z, 12, '#ffd08a', 8, .07); g.fx.light(x, 1.5, z, '#ffd9a0', 11); g.shake = Math.max(g.shake, .2); g.stop = Math.max(g.stop, .04); return true;
  }
  // the first time he is brought down he gets up again
  rises(e, a) { if (e !== this.g.duel || e.two2) return false; const g = this.g; e.two2 = 1; e.hp = Math.max(e.hp, e.max * .5); e.open = 0; e.stun = 0; e.post = 0; e.hitT = .9; e.rest = 0; e.cd = 1.3; e.kx += Math.sin(a) * 26; e.kz += Math.cos(a) * 26; g.word('He gets up again', '#ff8a78', e); sfx('roar'); g.later.push([.5, () => { if (!e.dead) { g.fx.arc(e.x, e.z, 0, { arc: TAU, r0: 1, r1: 3.4, col: '#ff3a26', d: .5, y: .3 }); g.fx.light(e.x, 1.5, e.z, '#ff3a26', 26); } }]); return true; }
  // he is dead. The ring opens
  won(e) { const g = this.g, P = this.place; g.duel = null; g.ring = null; P.state = 'over'; this.n.duel = 1; this.did.duel++; setMusic('battle'); g.later.push([.9, () => { if (g.state === 'play') this.finish('duel', P.x, P.z); }]); for (const o of g.foes) o.cd = Math.max(o.cd, rnd(1, 2.6)); }

  /* ---------- drawn ---------- */
  draw(dt, sh, sees) {
    const g = this.g, E = g.eye, p = g.p, C = this.C, K = this.kinds; for (const k in C) C[k].begin(); for (const k in K) K[k].begin(); const mv = this.W.moving, T1 = g.time;
    for (const o of this.things) { if (!o.whole || !sees(o.x, o.z, 1.5)) continue; o.see += ((E.low > .5 && E.blocks(o.x - p.x, o.z - p.z, .5, .4) ? -1.05 : 0) - o.see) * Math.min(1, g.real * 7); C[o.k].add(o.x, 0, o.z, o.f, o.s, 0, 0, 0, o.see < -.02 ? o.see : 0, o.lean ? .1 * Math.sin(T1 * 40) * o.lean : 0); sh.push([o.x, o.z, .55]); }
    for (const b of this.bits) { b.t += dt; if (b.y > .05 || b.vy > 0) { b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.w * dt; b.ry += b.w * .6 * dt; if (b.y < .05) { b.y = .05; if (b.vy < -2.5) { b.vy *= -.32; b.vx *= .5; b.vz *= .5; b.w *= .5; } else { b.vy = 0; b.rx = 0; b.rz = 0; } } } C.plank.add(b.x, b.y, b.z, b.ry, b.s, 0, 0, 0, Math.max(0, (b.t - b.T + .8) / .8), b.rx, b.rz); } this.bits = this.bits.filter(b => b.t < b.T);
    for (const f of this.fires) { if (f.lit) { f.lit = Math.min(1, f.lit + dt * 2.2); if (sees(f.x, f.z, 1.5)) mv.push([f.x, .66 * f.s, f.z, 1.25 * f.s * ease(f.lit), ...WARM]); } else if (f.k > .06) mv.push([f.x, .6 * f.s, f.z, .55 * f.s * f.k, ...WARM]); }
    for (const w of this.waves) { const k = w.t / .95, L = 6.2 * ease(Math.min(1, w.t / .5)); for (let r = 0; r < 4; r++) for (let j = 0; j < 3 + r; j++) { const n = 2 + r, a = w.a + (j / n - .5) * 1.35, d = L * (r + 1) / 4 - .4; if (d < .5) continue; mv.push([w.x + Math.sin(a) * d, -.05, w.z + Math.cos(a) * d, (1 - k) ** .7 * (.75 + .3 * Math.sin(j * 5 + r * 3)) * Math.min(1, w.t * 8), ...w.c]); } }
    for (const m of this.men) { if (m.state === 'free' || !sees(m.x, m.z, 2)) continue; const s = 1.08 * 1.08, r = m.state === 'tied' ? at('bound', T1 / 3.4 + m.i * .3) : at('freed', Math.min(.999, m.t / 1.9)); K.tied.put(g, m.x, 0, m.z, m.f, s, 0, 0, 0, 0, 0, 0, r, r, 0, 0); sh.push([m.x, m.z, .65]); }
    for (const m of this.mates) { if (!sees(m.x, m.z, 2)) continue; Object.assign(m.e, { x: m.x, z: m.z, f: m.f }); m.e.veil = E.low < .5 ? 0 : (m.e.veil || 0) + ((E.blocks(m.x - p.x, m.z - p.z, .6, .7) ? .8 : 0) - (m.e.veil || 0)) * Math.min(1, g.real * 9); K.clan.draw(g, m.e); sh.push([m.x, m.z, .65]); }
    if (this.place?.state === 'wait' && sees(this.place.x, this.place.z, 2)) { const P = this.place, r = at('wait', T1 / 4), k = g.foeC.rival; k?.put(g, P.x, 0, P.z, P.f, RIVAL, 0, 0, 0, Math.max(0, 1 - P.t * 1.2), 0, 0, r, r, 0, 0); sh.push([P.x, P.z, .75]); }
    for (const k in C) C[k].end(); for (const k in K) K[k].end();
  }
  hide() { for (const o of [...Object.values(this.C), ...Object.values(this.kinds)]) { o.begin(); o.end(); } }
  // marks over the places, and an arrow at the edge of the picture towards the one you are after
  overlay(c) {
    const g = this.g, p = g.p, k = this.goal, on = g.set.goals; if (g.state !== 'play' || g.fight?.ending) return;
    for (const f of this.fires) if (!f.lit && f.k > .02) this.dial(c, f.x, 1.5, f.z, f.k); for (const m of this.men) if (m.state === 'tied' && m.k > .02) this.dial(c, m.x, 2.1, m.z, m.k); for (const m of this.mates) { const [X, Y, w] = g.px(m.x, 2.45, m.z); if (w < 1 && !(m.e.veil > .4)) { c.save(); c.globalAlpha = .85; g.ink(c, m.name, X, Y, 11, '#ffd9b8', 'Zen, sans-serif', 700); c.restore(); } } if (!k || !on) return;
    const L = k === 'fires' ? this.fires.filter(f => !f.lit) : k === 'men' ? this.men.filter(m => m.state === 'tied') : [this.place], s = this.spotOf(k); for (const o of L) if (o !== s) this.mark(c, o, .5, k); if (s) this.mark(c, s, 1, k, true);
  }
  dial(c, x, y, z, k) { const [X, Y, w] = this.g.px(x, y, z); if (w > 1) return; c.lineWidth = 7; c.strokeStyle = 'rgba(12,8,10,.6)'; c.beginPath(); c.arc(X, Y, 19, 0, TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffd98a'; c.beginPath(); c.arc(X, Y, 19, -TAU / 4, -TAU / 4 + TAU * Math.min(1, k)); c.stroke(); }
  mark(c, o, al, k, main) {
    const g = this.g, p = g.p, d = Math.hypot(o.x - p.x, o.z - p.z), [X, Y, w] = g.px(o.x, k === 'fires' ? 2 : 2.75, o.z), T1 = performance.now() / 1000, m = 30, seen = w < 1 && X > m && X < g.W - m && Y > 96 && Y < g.H - 40; if (!seen && !main) return; if (seen && d < 2.6) return;
    let x = X, y = Y + Math.sin(T1 * 3) * 3, a = null; if (!seen) { const [dx, dy] = g.eye.flatOf(o.x - p.x, o.z - p.z); a = Math.atan2(dy, dx); const rx = g.W / 2 - 34, ry = Math.min(g.H / 2 - 128, g.H * .36), q = Math.min(rx / Math.max(1e-3, Math.abs(Math.cos(a))), Math.max(70, ry) / Math.max(1e-3, Math.abs(Math.sin(a)))); x = g.W / 2 + Math.cos(a) * q; y = g.H / 2 + Math.sin(a) * q; }
    const r = main ? 8.5 : 6, col = k === 'duel' ? '#ff6a58' : '#ffd98a'; c.save(); c.globalAlpha = al; c.translate(x, y); if (a !== null) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(25, 0); c.lineTo(15, 6.5); c.lineTo(15, -6.5); c.closePath(); c.lineWidth = 3; c.strokeStyle = 'rgba(12,8,10,.7)'; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
    c.rotate(Math.PI / 4); c.lineWidth = 4; c.strokeStyle = 'rgba(12,8,10,.7)'; c.strokeRect(-r / 1.4, -r / 1.4, r * 1.43, r * 1.43); c.fillStyle = col; c.fillRect(-r / 1.4, -r / 1.4, r * 1.43, r * 1.43); c.fillStyle = 'rgba(30,14,10,.85)'; c.fillRect(-r / 3.2, -r / 3.2, r / 1.6, r / 1.6); c.rotate(-Math.PI / 4);
    if (main && d > 7) g.ink(c, `${Math.round(d)} m`, 0, r + 12, 12, '#f6eedd', 'Zen, sans-serif', 700); c.restore();
  }
  // the line under the clock: [what to do, how far you are, how many there are]
  get line() { const k = this.goal; return k ? [k === 'men' && this.man ? `Free ${this.man.name}` : this.text[k][0], this.n[k], GOALS[k].of] : null; }
  tip(touch, knows) {
    const g = this.g, p = g.p, D0 = this.did, L = (a, b) => (knows[a] || 0) + D0[a] < b; if (g.boss) return ''; if (g.duel) return g.duel.greet > 0 ? '' : g.duel.iai ? 'Dodge off the red line' : L('duel', 2) && g.duel.rest > 0 ? ['Out of breath. Strike now', 'slash'] : '';
    const f = this.spotOf('fires'); if (f && L('light', 2) && Math.hypot(f.x - p.x, f.z - p.z) < 5) return 'Stay beside it until it burns'; const m = this.spotOf('men'); if (m && L('free', 1) && Math.hypot(m.x - p.x, m.z - p.z) < 9) return m.open ? 'Go close to untie your friend' : 'Cut down the guards to free your friend';
    if (L('spill', 1) && g.foes.length > 5 && this.bowls.some(b => b.f && !(b.out > 0) && Math.hypot(b.x - p.x, b.z - p.z) < 3.2)) return 'Strike a fire bowl to throw its fire at them'; return '';
  }
}
export const RIVAL = 1.2 * 1.08; // how big he is drawn
