// The bosses: how each one stands and moves, and what its abilities do. Names and numbers are in data.js.
import { Kind } from './foes.js';
import { at } from './actors.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ease = k => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3, pulse = k => Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);
const mix = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- abilities. b.tl: how long it warns you, b.al: how long it takes, b.act: what happens after the warning ---------- */
export const tools = (g, b) => {
  const p = g.p, dx = p.x - b.x, dz = p.z - b.z, rage = b.ph > 1;
  return { p, a: Math.atan2(dx, dz), q: Math.hypot(dx, dz), F: rage ? .82 : 1, rage, S: g.sp, Z: o => g.zone({ d: b.dmg, b: 1, ...o }), free: o => g.zone({ d: b.dmg, ...o }), at: (t, fn) => g.later.push([t, () => { if (b.hp > 0 && b.s !== 'stun' && g.state === 'play') fn(); }]), lead: k => [p.x + p.vx * k, p.z + p.vz * k] };
};
const dash = (g, b, c, L, o = {}) => { b.act = () => { b.dash = { a: b.f, L, v: o.v || 36, d: 0, ...o }; g.sfx('dash'); }; b.al = L / (o.v || 36) + (o.rest ?? .15); c.Z({ x: b.x, z: b.z, ang: b.f, len: L, w: b.r * (o.w || 1.8), dl: b.tl, on: o.on }); };
// the same move several times in a row: returns how many are already done
const again = (b, name, n) => { const left = b.chain > 0 ? b.chain : n; b.chain = left - 1; b.next = b.chain ? name : null; return n - left; };
// jumps to a place and does something where it lands
const leap = (g, b, c, x, z, T, h, end) => { b.act = () => { b.jump = { x0: b.x, z0: b.z, x, z, t: 0, T, h, end }; g.sfx('dash'); }; b.al = T + .15; };
// little ones come out of the ground around the boss
const kids = (g, b, k, n, r = 3.2) => { for (let i = 0; i < n && g.foes.length < 26; i++) { const a = i / n * TAU + rnd(-.2, .2), x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, e = g.spawn(k, x, z); if (e) { e.kx = Math.sin(a) * 7; e.kz = Math.cos(a) * 7; } g.fx.burst(x, .3, z, 6, g.stage.look.fire[0], 5, .24, 4); } g.blast(b.x, b.z, g.stage.uses.shot[0], r + 1.4); g.sfx('roar'); };
export const ACTS = {
  fox: {
    // nine tails strike in two beats: first every other lane, then the lanes between
    tails(g, b, c) { const n = c.rage ? 9 : 7, L = 12.5; b.tl = 1 * c.F; b.pose = 'fan'; const beat = (odd, dl) => { for (let i = odd; i < n; i += 2) { const a = c.a + (i - (n - 1) / 2) * .25; c.Z({ x: b.x, z: b.z, ang: a, len: L, w: 1.35, dl, fn: () => { b.whips.push({ a, L, t: 0, d: .42 }); g.shake = Math.max(g.shake, .35); for (const k of [.45, .75, 1]) g.fx.burst(b.x + Math.sin(a) * L * k, .3, b.z + Math.cos(a) * L * k, 5, '#6fc4ff', 7, .26, 6); if (i < 2) g.sfx('swing'); if (i < 2) g.sfx('boom'); } }); } }; beat(0, b.tl); c.at(b.tl * .55, () => beat(1, b.tl * .45 + .42)); if (c.rage) c.at(b.tl, () => beat(0, .84)); b.al = c.rage ? 1.15 : .75; },
    dash(g, b, c) { b.tl = .8 * c.F; b.pose = 'low'; dash(g, b, c, c.q + 6, { trail: 'foxfire' }); },
    // spirits circle her, then come for you one by one
    swarm(g, b, c) { const n = c.rage ? 11 : 7; b.tl = .5; b.al = .9; b.pose = 'howl'; for (let i = 0; i < n; i++) c.S.shoot(b.x, b.z, 0, 7.4, b.dmg * .62, 'spirit', { wait: .9 + i * .26, ring: b, ra: i / n * TAU, rr: 3.1, home: 1.75, t: 4.4, keep: 1 }); g.sfx('zap'); },
    tornado(g, b, c) { b.tl = .8 * c.F; b.al = .8; b.pose = 'spin'; b.act = () => { for (let i = 0; i < (c.rage ? 2 : 1); i++) { const a = c.a + (i ? 2.4 : 0); c.S.wind(b.x + Math.sin(a) * 2, b.z + Math.cos(a) * 2, { v: 3.7 + i * .5, d: 7, s: 1.15, dmg: b.dmg * .8 }); } g.sfx('evolve'); }; },
    // angry
    spiritdash(g, b, c) { b.tl = again(b, 'spiritdash', 3) ? .42 : .75; b.pose = 'low'; dash(g, b, c, c.q + 5, { trail: 'foxfire', burn: 1, v: 40, rest: .05 }); },
    storm(g, b, c) { b.tl = 1; b.al = .9; b.pose = 'spin'; c.Z({ x: b.x, z: b.z, r: 5.8, dl: b.tl, fn: () => { g.blast(b.x, b.z, 'fire', 5.8); g.shake = .8; } }); b.act = () => { const o = Math.random() * 6; for (let i = 0; i < 4; i++) c.S.wind(b.x, b.z, { a: o + i * TAU / 4, turn: .85, v: 5.2, d: 4.2, s: .95, dmg: b.dmg * .8 }); g.sfx('evolve'); }; },
  },
  spider: {
    // nets come down around you and stay as webs. Whoever stands under one is stuck
    webs(g, b, c) { const n = c.rage ? 8 : 6, r = 1.95; b.tl = .7 * c.F; b.al = .5; b.pose = 'rear'; g.sfx('swing'); for (let i = 0; i < n; i++) { const dl = b.tl + .5 + i * .15, a = i * 2.4 + c.a, o = i ? rnd(2.2, 5.4) : 0, [px, pz] = c.lead(.45), x = i ? c.p.x + Math.sin(a) * o : px, z = i ? c.p.z + Math.cos(a) * o : pz; c.free({ x, z, r, dl, d: b.dmg * .5, on: () => g.trap(.9, 'Caught in the web'), fn: () => { c.S.field(x, z, r, 'web', 7); g.fx.burst(x, .3, z, 10, '#efe8ff', 6, .2, 3); if (i % 2 < 1) g.sfx('swing'); } }); c.S.fall(x, z, dl, 'net', 1.05); } },
    // three volleys of poison that burst into pools
    spit(g, b, c) { b.tl = .55 * c.F; b.al = 1; b.pose = 'spit'; b.track = 5; for (let j = 0; j < 3; j++) c.at(b.tl + j * .34, () => { const a = Math.atan2(c.p.x - b.x, c.p.z - b.z), q = Math.hypot(c.p.x - b.x, c.p.z - b.z), n = c.rage ? 5 : 3 + j % 2; b.f = a; for (let i = 0; i < n; i++) { const w = a + (i - (n - 1) / 2) * .3, v = 11; c.S.shoot(b.x + Math.sin(w) * 1.6, b.z + Math.cos(w) * 1.6, w, v, b.dmg * .7, 'acid', { big: 1.35, t: Math.max(.35, (q - 1.6 + rnd(-.8, 1.4)) / v), pop: s => { c.S.field(s.x, s.z, 1.5, 'acid', 4.2, { dmg: b.dmg }); g.blast(s.x, s.z, 'acid', 1.4, 1); } }); } g.sfx('swing'); }); },
    brood(g, b, c) { b.tl = .85 * c.F; b.al = .7; b.pose = 'rear'; const R = 4.4; c.Z({ x: b.x, z: b.z, r: R, dl: b.tl, d: b.dmg * .8, fn: () => { g.blast(b.x, b.z, 'dust', R); c.S.round(b.x, b.z, 2.4, .8); } }); b.act = () => { kids(g, b, 'spiderling', c.rage ? 9 : 6); if (c.rage) kids(g, b, 'redspider', 3, 4.6); g.shake = .6; }; },
    // she rears up and drives her fangs into the floor: it breaks open in all directions
    bite(g, b, c) { b.tl = .9 * c.F; b.al = .8; b.pose = 'rear'; const o = Math.min(3, c.q), x = b.x + Math.sin(c.a) * o, z = b.z + Math.cos(c.a) * o, n = c.rage ? 8 : 6; c.Z({ x, z, r: 2.6, dl: b.tl, fn: () => { g.blast(x, z, 'acid', 2.6); c.S.round(x, z, 1.7, 1); g.shake = .9; } }); for (let i = 0; i < n; i++) { const a = c.a + i / n * TAU + (c.rage ? 0 : .26); c.Z({ x, z, ang: a, len: 10, w: 1.25, dl: b.tl + .34, fn: () => { c.S.row(x, z, a, 10, 1.05); if (!i) { g.sfx('boom'); g.shake = Math.max(g.shake, .6); } } }); } if (c.rage) c.at(b.tl + .3, () => { for (let i = 0; i < n; i++) { const a = c.a + (i + .5) / n * TAU; c.Z({ x, z, ang: a, len: 10, w: 1.25, dl: .62, fn: () => c.S.row(x, z, a, 10, 1.05) }); } }); },
    // angry
    pounce(g, b, c) { const i = again(b, 'pounce', 3), [x, z] = c.lead(.35); b.tl = i ? .4 : .7; b.pose = 'low'; const T = .5, R = 3.1; c.Z({ x, z, r: R, dl: b.tl + T, fn: () => { g.blast(x, z, 'acid', R); c.S.round(x, z, 2.2, 1); c.S.field(x, z, 2, 'web', 4); g.shake = .7; } }); leap(g, b, c, x, z, T, 4.6); },
    // a ring of webs closes around you, with one way out. Then the middle bursts
    prison(g, b, c) { const n = 9, R = 4.3, x = c.p.x, z = c.p.z, gap = Math.random() * n | 0; b.tl = .8; b.al = 1.5; b.pose = 'rear'; for (let i = 0; i < n; i++) { if (i === gap) continue; const a = i / n * TAU, X = x + Math.sin(a) * R, Z = z + Math.cos(a) * R, dl = b.tl + i * .03; c.S.fall(X, Z, dl, 'net', 1); c.free({ x: X, z: Z, r: 1.6, dl, d: b.dmg * .4, on: () => g.trap(.7, 'Caught in the web'), fn: () => c.S.field(X, Z, 1.9, 'web', 5) }); } c.at(b.tl + .1, () => { c.Z({ x, z, r: 4.1, dl: 1.5, fn: () => { g.blast(x, z, 'acid', 4.1); for (const r of [1, 2.2, 3.4]) c.S.round(x, z, r, 1.1); g.shake = 1; } }); }); },
  },
  skeleton: {
    // icicles rain down: most of them around you, every third one where you are going
    storm(g, b, c) { const n = c.rage ? 18 : 12; b.tl = .8 * c.F; b.al = 1.3; b.pose = 'cast'; g.sfx('evolve'); for (let i = 0; i < n; i++) c.at(.2 + i * .15, () => { const a = Math.random() * TAU, o = rnd(1.8, 5.8), [px, pz] = c.lead(.55), x = i % 3 ? c.p.x + Math.sin(a) * o : px, z = i % 3 ? c.p.z + Math.cos(a) * o : pz, dl = .95; c.free({ x, z, r: 1.6, dl, on: () => g.chill(1.2), fn: () => { c.S.round(x, z, .8, .8); g.blast(x, z, 'ice', 1.6); c.S.field(x, z, 1.6, 'frost', 3.5); } }); c.S.fall(x, z, dl, 'icicle', 1.15); }); },
    // behind the shield, straight at you. The ice breaks open where he stops
    bash(g, b, c) { b.tl = .75 * c.F; b.pose = 'shield'; dash(g, b, c, Math.min(12, c.q + 3.4), { w: 2.4, v: 30, rest: .3, on: () => g.trap(.6, 'Stunned', '#bfe6ff'), end: () => { const x = b.x + Math.sin(b.f) * 1.2, z = b.z + Math.cos(b.f) * 1.2; g.blast(x, z, 'ice', 3.4); c.S.round(x, z, 2, 1.1); g.shake = .7; } }); },
    // rings of ice, one after the other, going out from him
    nova(g, b, c) { const x = b.x, z = b.z, R = [3, 5.9, 8.8, 11.6].slice(0, c.rage ? 4 : 3), st = .46; b.tl = .9 * c.F; b.al = R.length * st; b.pose = 'slam'; const T = b.tl; R.forEach((r, i) => c.at(i * st, () => c.Z({ x, z, r, hole: i ? R[i - 1] : 0, dl: T, on: () => g.chill(1.6), fn: () => { c.S.round(x, z, r - 1.4, 1.2 + i * .1); if (!i) c.S.round(x, z, .9, .9); g.blast(x, z, 'ice', r); g.shake = Math.max(g.shake, .5); } }))); },
    guards(g, b, c) { b.tl = .8 * c.F; b.al = .8; b.pose = 'cast'; b.act = () => { c.S.round(b.x, b.z, 3.4, 1); kids(g, b, 'iceguard', c.rage ? 5 : 3, 3.4); kids(g, b, 'icespear', c.rage ? 3 : 2, 5.2); g.shake = .5; }; },
    // angry
    shards(g, b, c) { b.tl = .6; b.al = 1.6; b.pose = 'throw'; b.track = 5; for (let j = 0; j < 4; j++) c.at(b.tl + j * .38, () => { const a = Math.atan2(c.p.x - b.x, c.p.z - b.z), n = j % 2 ? 8 : 7; b.f = a; for (let i = 0; i < n; i++) { const w = a + (i - (n - 1) / 2) * .21; c.S.shoot(b.x + Math.sin(w) * 1.7, b.z + Math.cos(w) * 1.7, w, 11.5, b.dmg * .6, 'ice', { big: 1.2 }); } g.sfx('swing'); }); },
    blizzard(g, b, c) { b.tl = .9; b.al = .8; b.pose = 'cast'; b.act = () => { for (let i = 0; i < 3; i++) { const a = c.a + i * TAU / 3; c.S.wind(b.x + Math.sin(a) * 2.4, b.z + Math.cos(a) * 2.4, { v: 3.2 + i * .6, d: 8, s: 1.15, dmg: b.dmg * .75, c: ['#8fd0ff', '#ffffff'] }); } c.S.field(c.p.x, c.p.z, 5, 'frost', 8, { v: 1.7 }); g.sfx('evolve'); }; },
    slam(g, b, c) { const i = again(b, 'slam', 3), [x, z] = c.lead(.4), T = .55, R = 3.1; b.tl = i ? .45 : .75; b.pose = 'crouch'; c.Z({ x, z, r: R, dl: b.tl + T, on: () => g.chill(1.4), fn: () => { g.blast(x, z, 'ice', R); c.S.round(x, z, 1.9, 1.2); g.shake = .8; for (let k = 0; k < 6; k++) { const a = c.a + k * TAU / 6; c.free({ x, z, ang: a, len: 9, w: 1.2, dl: .55, on: () => g.chill(1), fn: () => c.S.row(x, z, a, 9, 1.05) }); } } }); leap(g, b, c, x, z, T, 5); },
  },
  shogun: {
    // three swings of the burning sword, and each one sends its fire across the court
    slash(g, b, c) { const n = c.rage ? 4 : 3; b.tl = .6 * c.F; b.al = n * .42; b.pose = 'sweep'; b.track = 6; for (let j = 0; j < n; j++) c.at(b.tl + j * .42, () => { const a = Math.atan2(c.p.x - b.x, c.p.z - b.z), m = j % 2 ? 2 : 1; b.f = a; b.swing = g.time; g.fx.arc(b.x, b.z, a, { arc: 2.6, r0: 1.4, r1: 4.2, col: '#ff7a1a', d: .28, dir: j % 2 ? -1 : 1 }); for (let i = 0; i < m; i++) { const w = a + (m > 1 ? (i ? .3 : -.3) : 0); c.S.shoot(b.x + Math.sin(w) * 1.8, b.z + Math.cos(w) * 1.8, w, 12.5, b.dmg * .8, 'slash', { big: 1.25, t: 2.2 }); } g.sfx('swing'); g.sfx('zap'); }); },
    // burning rocks. Every third one falls where you are running to
    meteor(g, b, c) { const n = c.rage ? 14 : 10; b.tl = .8 * c.F; b.al = 1.1; b.pose = 'cast'; g.sfx('evolve'); for (let i = 0; i < n; i++) c.at(.2 + i * .19, () => { const a = Math.random() * TAU, o = rnd(2, 6), [px, pz] = c.lead(.6), x = i % 3 ? c.p.x + Math.sin(a) * o : px, z = i % 3 ? c.p.z + Math.cos(a) * o : pz, dl = 1.05; c.free({ x, z, r: 1.95, dl, fn: () => { g.blast(x, z, 'rock', 1.95); c.S.field(x, z, 1.7, 'fire', 3.6, { dmg: b.dmg }); g.shake = Math.max(g.shake, .4); } }); c.S.fall(x, z, dl, 'meteor', 1.15); }); },
    // fire all round him: he walks faster, burns what is near and leaves burning ground behind
    aura(g, b, c) { b.tl = .8 * c.F; b.al = .45; b.pose = 'roar'; c.Z({ x: b.x, z: b.z, r: 3.7, dl: b.tl, fn: () => { g.blast(b.x, b.z, 'fire', 3.7); c.S.round(b.x, b.z, 2.6, 1); g.shake = .6; } }); const D = c.rage ? 7.5 : 5.5; b.act = () => { b.aura = D; b.cd = 0; }; for (let i = 1; i < D / .42; i++) c.at(b.tl + i * .42, () => { if (b.aura > 0 && b.sp) c.S.field(b.x, b.z, 1.25, 'fire', 2.2, { dmg: b.dmg }); }); },
    knights(g, b, c) { b.tl = .8 * c.F; b.al = .8; b.pose = 'slam'; b.act = () => { c.S.round(b.x, b.z, 3.4, 1); kids(g, b, 'hellknight', c.rage ? 4 : 3, 3.6); kids(g, b, 'cultist', c.rage ? 4 : 2, 5.4); g.shake = .6; }; },
    // angry
    hellfire(g, b, c) { b.tl = .7; b.al = 2.1; b.pose = 'cast'; const n = 9, o = Math.random() * TAU; for (let j = 0; j < 7; j++) c.at(b.tl + j * .29, () => { for (let i = 0; i < n; i++) { const w = o + i / n * TAU + j * .21; c.S.shoot(b.x + Math.sin(w) * 1.5, b.z + Math.cos(w) * 1.5, w, 7.6, b.dmg * .6, 'fire', { big: 1.3 }); } if (j % 2 < 1) g.sfx('zap'); }); },
    charge(g, b, c) { b.tl = again(b, 'charge', 3) ? .45 : .8; b.pose = 'shield'; dash(g, b, c, Math.min(13, c.q + 5), { w: 2.1, v: 36, rest: .12, trail: 'fire', burn: 1, end: () => { g.blast(b.x, b.z, 'fire', 2.6); g.shake = .6; } }); },
    // the ground bursts from the edge to the middle: stay close, then step out over the cold ring
    inferno(g, b, c) { const x = b.x, z = b.z, R = [12, 9.2, 6.4, 3.6], st = .62; b.tl = 1; b.al = R.length * st; b.pose = 'slam'; const T = b.tl; R.forEach((r, i) => c.at(i * st, () => c.Z({ x, z, r, hole: R[i + 1] || 0, dl: T, fn: () => { c.S.round(x, z, r - 1.4, 1.25); if (!R[i + 1]) c.S.round(x, z, .8, 1); g.blast(x, z, 'fire', r); g.shake = Math.max(g.shake, .6); } }))); },
  },
  tengu: {
    // big dark orbs that follow you and burst into small ones
    blast(g, b, c) { const n = c.rage ? 5 : 3; b.tl = .8 * c.F; b.al = n * .34; b.pose = 'cast'; b.track = 5; g.sfx('zap'); for (let j = 0; j < n; j++) c.at(b.tl + j * .34, () => { const a = Math.atan2(c.p.x - b.x, c.p.z - b.z) + (n > 1 ? (j / (n - 1) - .5) * 1.3 : 0); c.S.shoot(b.x + Math.sin(a) * 1.8, b.z + Math.cos(a) * 1.8, a, 7.6, b.dmg * .9, 'dark', { big: 1.7, grow: .5, top: 2.4, home: 1.1, t: 2.5, pop: s => { g.blast(s.x, s.z, 'dark', 2); for (let i = 0; i < 8; i++) c.S.shoot(s.x, s.z, i / 8 * TAU, 7.5, b.dmg * .5, 'ghost', { t: 1.5, big: .85 }); } }); g.sfx('swing'); }); },
    // he stands in four places at once, and every one of them shoots
    clone(g, b, c) { const n = c.rage ? 6 : 4, o = Math.random() * TAU, R = 6; b.tl = .6; b.al = c.rage ? 2.9 : 2.3; b.pose = 'cast'; b.act = () => { g.blast(b.x, b.z, 'dark', 2.4); const G = g.ring || { x: 0, z: 0, R: 60 }; for (let i = 0; i < n; i++) { const a = o + i / n * TAU; let x = c.p.x + Math.sin(a) * R, z = c.p.z + Math.cos(a) * R; const q = Math.hypot(x - G.x, z - G.z), m = G.R - 1.4; if (q > m) { x = G.x + (x - G.x) * m / q; z = G.z + (z - G.z) * m / q; } if (i) b.clones.push({ x, z, t: b.al + .2, born: 0 }); else { b.x = x; b.z = z; b.f = Math.atan2(c.p.x - x, c.p.z - z); } g.blast(x, z, 'dark', 1.6, 1); } b.pose = 'cast'; }; for (let j = 0; j < (c.rage ? 4 : 3); j++) c.at(b.tl + .35 + j * .6, () => { for (const k of [b, ...b.clones]) { const a = Math.atan2(c.p.x - k.x, c.p.z - k.z) + rnd(-.1, .1), x = k.x, z = k.z; if (k === b) b.f = a; c.Z({ x, z, ang: a, len: 11, w: 1, dl: .5, d: 0, mute: 1, fn: () => { c.S.shoot(x + Math.sin(a), z + Math.cos(a), a, 15, b.dmg * .65, 'dark', { t: 1.1 }); g.sfx('zap'); } }); } }); },
    // stars of six points light up under you. Whoever stays in one is slowed and burned
    curse(g, b, c) { const n = c.rage ? 8 : 5; b.tl = .7 * c.F; b.al = .8; b.pose = 'slam'; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, o = i ? rnd(2.6, 6.5) : 0, [px, pz] = c.lead(.4), x = i ? c.p.x + Math.sin(a) * o : px, z = i ? c.p.z + Math.cos(a) * o : pz, dl = b.tl + .3 + i * .1; c.free({ x, z, r: 2.3, dl, d: b.dmg * .7, on: () => g.chill(1), fn: () => { g.blast(x, z, 'dark', 2.3); c.S.field(x, z, 2.5, 'curse', c.rage ? 6.5 : 5, { dmg: b.dmg, v: i ? 0 : 1.5 }); } }); } },
    spirits(g, b, c) { const n = c.rage ? 13 : 9; b.tl = .6; b.al = .9; b.pose = 'roar'; for (let i = 0; i < n; i++) c.S.shoot(b.x, b.z, 0, 7.6, b.dmg * .6, 'ghost', { wait: .9 + i * .22, ring: b, ra: i / n * TAU, rr: 3.3, home: 1.8, t: 4.2, keep: 1 }); b.act = () => kids(g, b, 'spirit', c.rage ? 6 : 4, 4); g.sfx('zap'); },
    // angry
    wave(g, b, c) { const n = 26, m = 4; b.tl = .8; b.al = m * .55; b.pose = 'slam'; for (let j = 0; j < m; j++) c.at(b.tl + j * .55, () => { const gap = Math.random() * n | 0; for (let i = 0; i < n; i++) { if ((i - gap + n) % n < 5) continue; const a = i / n * TAU; c.S.shoot(b.x + Math.sin(a) * 1.5, b.z + Math.cos(a) * 1.5, a, 8.2, b.dmg * .7, j % 2 ? 'ghost' : 'dark', { big: 1.1, t: 3 }); } g.blast(b.x, b.z, 'dark', 2.6); g.shake = Math.max(g.shake, .4); }); },
    // chains shoot out in a fan. The one that catches you pulls you in
    chains(g, b, c) { const n = 7, L = 13; b.tl = .85; b.al = .7; b.pose = 'throw'; for (let i = 0; i < n; i++) { const a = c.a + (i - (n - 1) / 2) * .34; c.Z({ x: b.x, z: b.z, ang: a, len: L, w: 1, dl: b.tl, d: b.dmg * .6, on: () => { const p = c.p, dx = b.x - p.x, dz = b.z - p.z, q = Math.hypot(dx, dz) || 1, m = Math.max(0, q - 3); p.x += dx / q * m; p.z += dz / q * m; g.trap(1, 'Chained', '#ff9cf0'); }, fn: () => { for (const k of [-.12, .12]) g.fx.line(b.x + Math.cos(a) * k, b.z - Math.sin(a) * k, a, L, .34, { d: .45, y: 1.1, col: '#e06aff' }); for (let k = 1; k < 8; k++) g.fx.puff(b.x + Math.sin(a) * L * k / 8, 1, b.z + Math.cos(a) * L * k / 8, 0, 1, 0, '#ff9cf0', .35, .5, 0); if (!i) { g.sfx('swing'); g.sfx('zap'); } } }); } },
    graves(g, b, c) { b.tl = .8; b.al = .8; b.pose = 'raise'; b.act = () => { kids(g, b, 'darkmage', 4, 4.4); kids(g, b, 'acolyte', 4, 5.6); g.shake = .5; }; },
  },
};

/* ---------- standing, walking, striking ---------- */
// moves of a body with bones: [clip, how far it goes while it warns, where it ends]
const CLIP = { raise: ['chop', .42, .85], sweep: ['cut1', .34, .9], stab: ['stab', .34, .8], cast: ['cast', .42, .8], slam: ['slam', .48, 1], shield: ['block', .5, .6], throw: ['shoot', .45, .8], punch: ['punch', .35, .85], roar: ['cast', .42, .5], crouch: ['leap', .16, .3] };
const POSE = {
  // on two legs, with a weapon
  fighter(g, b, v) { const { up, w, st, T1, act, k } = v, K = CLIP[b.pose] || CLIP.raise, on = st < .3 && (b.dash || b.jump || up > 0 || act) ? 1 : 0, idle = at(b.body.d.idle || 'idle', T1 * .7), walk = at('walk', b.step * .1); b.o = (b.o || 0) + (on - (b.o || 0)) * Math.min(1, v.dt * 12);
    if (st >= .3) b.row = at('hit', .35); else if (b.dash) b.row = b.pose === 'shield' ? at('block', T1) : at('dash', .3 + .5 * b.dash.d / b.dash.L); else if (b.jump) b.row = at('leap', .3 + .45 * b.jump.t / b.jump.T); else if (up > 0) b.row = at(K[0], K[1] * up); else if (act) b.row = at(K[0], K[1] + (K[2] - K[1]) * Math.min(1, k * 1.6)); const q = Math.max(b.o, st), S = b.body.d.scale;
    const H = b.body.d.hover || 0, up1 = H * (1.3 + Math.sin(T1 * 1.6)) * (1 - st); if (q < .03) return { y: up1, f: b.f, rx: H ? w * .16 : 0, ph: b.step, a: idle, b: walk, u: H ? 0 : w, l: H ? 0 : w }; return { y: up1 - st * .12, f: b.f, rx: st * .1 + (b.dash ? .16 : 0), rz: st * .07 + Math.sin(T1 * 9) * st * .01, ph: b.step, a: w > .15 || b.dash ? at(b.dash ? 'sprint' : 'walk', b.step * .1) : idle, b: b.row, u: q, l: b.dash ? .25 : q * .9 }; },
  // on eight legs
  crawler(g, b, v) { const { up, hit, w, st, T1 } = v, P = b.pose, rear = P === 'rear' ? up : 0, low = P === 'low' ? up : 0, spit = P === 'spit' ? Math.max(up * .6, v.act ? .6 + pulse(v.k * 3 % 1) * .4 : 0) : 0, bite = P === 'rear' && v.act ? pulse(v.k * 1.8) : 0, air = b.jump ? 1 : 0;
    return { y: rear * .5 - low * .3 - st * .42 + Math.abs(Math.sin(b.step * 1.6)) * w * .06, f: b.f, rx: -rear * .62 + bite * .34 + low * .12 - spit * .2 + air * (-.3 + b.jump?.t * .7 || 0) + st * .06, rz: st * .14 + Math.sin(T1 * 1.2) * .012 + (rear > .5 ? Math.sin(T1 * 26) * .012 : 0), ph: b.step * 1.35 + (rear > .3 ? T1 * 9 : 0), sy: 1 - low * .22 - st * .16 }; },
  // on four legs
  beast(g, b, v) { const { up, hit, w, st, T1 } = v, P = b.pose, on = up > 0 || v.act, K = b.body, spin = P === 'spin' && on ? (b.whirl = (b.whirl || 0) + v.dt * (6 + up * 16)) : (b.whirl = 0), run = b.dash ? 1 : w; K.c[0].mesh.material.userData.gait.value.x = .5 * run; const low = P === 'low' ? up : 0, howl = P === 'howl' ? Math.max(up, v.act ? 1 : 0) : 0, fan = P === 'fan' ? Math.max(up, v.act ? 1 - v.k * .4 : 0) : 0;
    return { y: Math.abs(Math.sin(b.step)) * run * .22 - st * .22 - low * .12, f: b.f + spin, rx: (b.dash ? .1 : 0) + low * .16 - howl * .34 - (P === 'spin' ? up * .12 : 0) + hit * .1 + Math.sin(b.step + .6) * .045 * run + st * .1, rz: st * .16 + Math.sin(T1 * 1.4) * .012, ph: b.step, sy: 1 - low * .1 + howl * .05, tail: { lift: .15 + howl * .42 + fan * .55 - (b.dash ? .75 : 0) - st * .7, fan: 1.18 + fan * .3 + howl * .2 - (b.dash ? .7 : 0), n: 9 - (b.broke || 0), beat: 1 + fan * 2 } }; },
};
// kind: its look in foes.js. scale: how big. greet: what it does when it arrives
export const BODY = {
  fox: { kind: 'nine', stand: 'beast', scale: 3, tall: 5.4 }, spider: { kind: 'queen', stand: 'crawler', scale: 2.35, tall: 4.6, greet: 'rear', ghost: -.9 },
  skeleton: { kind: 'gasha', stand: 'fighter', scale: 2.55, tall: 5.6, greet: 'roar' }, shogun: { kind: 'kuro', stand: 'fighter', scale: 2.6, tall: 5.8, greet: 'raise', ghost: .7 }, tengu: { kind: 'karasu', stand: 'fighter', scale: 2.45, tall: 5.8, greet: 'cast', hover: .3, ghost: -.8 },
};
export class Body {
  constructor(g, id, d) { this.K = new Kind(g.scene, d.kind); this.c = this.K.c; this.d = d; this.pose = POSE[d.stand]; }
  dispose() { this.K.dispose(); }
  draw(g, b, dt, rise, gone) {
    const s = b.s, T1 = b.t, act = s === 'act', intro = g.state === 'intro', up = s === 'tell' ? ease(b.k) : intro ? pulse((g.introT - 1.5) / 1.2) : 0, hit = act ? pulse(b.k * 1.6) : 0; b.w = (b.w || 0) + ((b.sp || 0) - (b.w || 0)) * Math.min(1, dt * 8); b.st = (b.st || 0) + ((s === 'stun' ? 1 : 0) - (b.st || 0)) * Math.min(1, dt * 9); b.step = (b.step || 0) + dt * (2 + (b.dash ? 15 : b.w * 9)); if (intro) b.pose = this.d.greet || 'howl'; else if (s === 'walk') b.pose = '';
    const P = this.pose(g, b, { up, hit, w: b.w, st: b.st, T1, k: b.k, act, dt }), S = this.d.scale, y = b.y + P.y * (S / 2.5) - (1 - rise) * (this.d.tall || 5), fl = b.hp > 0 ? b.fl * .32 + (rise < 1 ? (1 - rise) * .8 : 0) : 0, K = this.K, put = (x, z, f, gn, fl2 = fl) => K.put(g, x, y, z, f, S, P.ph || 0, fl2, 0, gn, P.rx || 0, P.rz || 0, P.a, P.b, P.u, P.l, P.sy || 1, P.tail);
    if (!(gone >= 1)) put(b.x, b.z, P.f, gone); for (const q of b.trail) { q.t += dt; if (q.t < .34) put(q.x, q.z, q.f, -(.4 + q.t * 1.5), this.d.ghost ?? -1.1); } b.trail = b.trail.filter(q => q.t < .34); if (P.y2 !== undefined) b.high = P.y2;
    for (const c of b.clones || []) if (c.t > 0) put(c.x, c.z, Math.atan2(g.p.x - c.x, g.p.z - c.z), -Math.max(.36, 1 - c.born * 2.4, 1 - c.t * 3), -.16);
    // a ring of flames while it burns
    if (b.aura > 0 && !(gone >= 1)) { const k = Math.min(1, b.aura * 2), M = g.fx.world.moving, F = g.stage.look.fire; for (let i = 0; i < 11; i++) { const w = i / 11 * TAU + T1 * 1.7, r = b.r + 1 + Math.sin(T1 * 3 + i * 2) * .15; M.push([b.x + Math.sin(w) * r, .15, b.z + Math.cos(w) * r, (1.05 + (i % 2) * .4) * k, F[0], F[1]]); } }
    for (const q of b.whips) { q.t += dt; const k = q.t / q.d, e = k < .22 ? k / .22 : k > .6 ? 1 - (k - .6) / .4 : 1; if (k < 1) this.whip(g, b, q, Math.max(.05, e)); } b.whips = b.whips.filter(q => q.t < q.d);
  }
  // one tail, long and straight, for a moment
  whip(g, b, q, e) { const i = this.K.L.m.findIndex(d => d.tails), s = 4.4; if (i >= 0) this.c[i].add(b.x + Math.sin(q.a) * .8, .75, b.z + Math.cos(q.a) * .8, q.a, s, g.time * 9, .1, 0, 0, 1.5, 0, q.L / s * e * .98); }
}
