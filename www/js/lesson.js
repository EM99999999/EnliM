// The lesson for new players: they learn the game by doing it, one thing at a time, and choose between how they want to play it.
import * as D from './data.js';
import { sfx } from './audio.js';
const TAU = Math.PI * 2, I = k => D.icon(k);
// the same words fit a finger and a keyboard. set: the player's choices
const T = (touch, a, b) => touch ? a : b;
/* ask: a page of choices that opens first. has: the buttons on the screen from here on. about: the button that glows. of: how often.
   start: sets the scene. done: how far you are. each: every slice of time. wait: seconds to look at what you did */
export const STEPS = [
  { ask: ['hold', 'hand', 'view'], id: 'walk', name: 'Walk', of: 3, text: (t, s) => T(t, s.stick === 'fixed' ? 'Move the stick to walk to the light' : `Drag your ${s.hand === 'left' ? 'right' : 'left'} thumb to walk to the light`, 'Walk to the light with W, A, S and D'),
    start: L => { L.n = 0; L.light(); }, each: L => { const p = L.g.p; if (Math.hypot(L.spot.x - p.x, L.spot.z - p.z) < 1.5) { L.n++; sfx('gem', L.n * 3); L.g.fx.burst(p.x, 1, p.z, 14, '#ffd98a', 6, .1); if (L.n < 3) L.light(); else L.spot = null; } }, done: L => L.n },
  { ask: ['style'], id: 'strike', name: 'Strike', of: 4, has: ['slash'], about: 'slash', text: (t, s) => s.strike === 'auto' ? 'Walk up to the foxes. Your sword strikes by itself' : T(t, 'Go up to the foxes and tap the red button', 'Go up to the foxes and click, or press Space'), start: L => { L.k0 = L.g.kills; L.pack('kit', 4, 6); }, each: L => L.keep('kit', 2, 6), done: L => L.g.kills - L.k0 },
  { id: 'combo', name: 'Strike in time', of: 3, about: 'slash', if: s => s.strike === 'me', text: t => `${T(t, 'Tap', 'Click')} again just as each strike lands. Every one in time hits harder`, start: L => { L.top = 0; L.pack('kit', 5, 5); }, each: L => { L.keep('kit', 4, 5); L.top = Math.max(L.top, L.g.fight.flow); }, done: L => L.top },
  { id: 'dodge', name: 'Dodge', of: 2, has: ['dodge'], about: 'dodge', text: (t, s) => `A white glint shows that a blow is coming. ${T(t, s.flick ? `Tap ${I('dodge')} or flick a second finger` : `Tap ${I('dodge')}`, 'Press Shift')} to get out of the way`, start: L => { L.d0 = L.g.fight.did.dodge; L.master(); }, each: L => L.master(), done: L => L.g.fight.did.dodge - L.d0 },
  { id: 'guard', name: 'Block', of: 2, has: ['guard'], about: 'guard', text: t => `${T(t, `Hold ${I('guard')}`, 'Hold F or the right button')} to block. Just before the blow lands it even throws it back`, start: L => { const d = L.g.fight.did; L.d0 = d.block + d.parry; L.master(); }, each: L => L.master(), done: L => { const d = L.g.fight.did; return d.block + d.parry - L.d0; } },
  { id: 'end', name: 'Finish', of: 1, about: 'slash', wait: 1.6, text: (t, s) => `He has lost his balance. ${s.strike === 'auto' && s.skills === 'auto' ? 'Stay close' : T(t, 'Go close and tap the red button', 'Go close and click')} to finish him`, start: L => { L.d0 = L.g.fight.did.end; L.master(); }, each: L => { const F = L.g.fight; if (F.did.end > L.d0) return; const e = L.master(); e.hp = Math.min(e.hp, e.max * .3); if (!(e.open > .6) && !F.ending && e.born > .5) { e.open = 0; F.break(e); } }, done: L => L.g.fight.did.end - L.d0 },
  { id: 'skill', name: 'Your own ability', of: 1, has: ['skill'], about: 'skill', wait: 2.6, text: (t, s, g) => `${s.skills === 'auto' ? 'Stay close to them. It comes by itself' : T(t, `Tap ${I(g.who.skill.k)}`, 'Press Q')}: ${g.who.skill.name}. It comes back after ${g.who.skill.cd} seconds`, start: L => { L.g.p.skT = 0; L.used = 0; L.pack('kit', 8, 4.5); }, each: L => { if (L.g.p.skT > 0) L.used = 1; else if (!L.used) L.keep('kit', 6, 4.5); }, done: L => L.used },
  { id: 'slash', name: 'The perfect slash', of: 1, about: 'slash', wait: 1.6, text: t => T(t, 'Hold the red button and slide to aim. Let go when the ring turns white', 'Hold Space and aim with the mouse. Let go when the ring turns white'), start: L => { L.g.p.focus = D.HERO.focus; L.was = 0; L.over = 0; L.pack('kit', 9, 5); }, each: L => { const g = L.g; if (L.over) return; if (g.aiming) L.was = 1; else if (L.was) L.over = 1; else { g.p.focus = D.HERO.focus; L.keep('kit', 7, 5); } }, done: L => L.over },
  { id: 'level', name: 'Grow stronger', of: 1, text: () => 'The fallen leave sparks behind. Collect them, then pick a new power', start: L => { const g = L.g, p = g.p; L.lv = p.lv; L.clear(); L.sparks = 1; const n = Math.ceil(p.need) + 1; for (let i = 0; i < n; i++) { const a = i / n * TAU, o = L.free(p.x + Math.sin(a) * 4.5, p.z + Math.cos(a) * 4.5); g.item('gem', o.x, o.z, 1); } }, each: L => { const g = L.g; if (g.p.lv === L.lv && !g.items.some(i => i.k === 'gem' || i.k === 'big')) g.item('gem', g.p.x + 2, g.p.z, 2); }, done: L => L.g.p.lv - L.lv },
  { id: 'goal', name: 'Goals', of: 1, wait: .6, text: () => 'Every map has goals that pay coins. Follow the arrow to the fire bowl and stay beside it until it burns', start: L => { const Q = L.g.quests, p = L.g.p, d = o => Math.hypot(o[0] - p.x, o[1] - p.z), [x, z, s] = [...Q.P.fire].sort((a, b) => d(a) - d(b))[0]; Q.fires = [{ x, z, s, k: 0, lit: 0 }]; L.spot = Q.fires[0]; }, each: L => { if (L.spot?.lit) L.spot = null; }, done: L => L.g.quests.fires[0].lit ? 1 : 0 },
  { id: 'last', name: 'They have seen the smoke', of: 6, text: (t, s) => s.strike === 'auto' && s.skills === 'auto' ? 'Keep moving, dodge the blows and beat them all' : 'Now use everything you have learned and beat them all', start: L => { L.k0 = L.g.kills; L.g.p.focus = D.HERO.focus; L.pack('kit', Math.max(1, 5 - L.g.foes.length), 7); }, each: L => { const left = 6 - (L.g.kills - L.k0); if (L.g.foes.length < Math.min(left, 3)) L.pack('kit', 1, 7); }, done: L => L.g.kills - L.k0 },
];

export class Lesson {
  // to: what the page around the game does. ask(list, then), over()
  constructor(g, to, steps = STEPS) { this.g = g; this.to = to; this.i = -1; this.n = 0; this.t = 0; this.rest = 0; this.has = new Set(); this.steps = steps; g.lesson = this; g.eye.calm = 0; g.p.focus = 0; this.next(); }
  get step1() { return this.steps[this.i]; }
  // all the practice that is left, given what the player has chosen
  get line() { const all = this.steps.filter(s => !s.if || s.if(this.g.set)); return [all.indexOf(this.step1) + 1, all.length]; }
  next() {
    const g = this.g; this.spot = null; do this.i++; while (this.step1?.if && !this.step1.if(g.set)); const s = this.step1; this.on = 0; if (!s) return this.to.over(); if (!['guard', 'end', 'last'].includes(s.id)) this.clear(); g.aiming = null;
    const go = () => { if (!s.start) return this.next(); for (const k of s.has || []) this.has.add(k); this.t = 0; this.rest = 0; this.off = 0; g.p.hp = g.p.max; s.start(this); this.on = 1; }; this.on = 0; s.ask ? this.to.ask(s.ask, go) : go();
  }
  step(dt) {
    const g = this.g, p = g.p, s = this.step1; if (!this.on || !s) return; this.t += dt; p.hp = Math.max(p.hp, p.max * .35); if (!this.off && !['slash', 'last'].includes(s.id)) p.focus = 0; if (!this.sparks) g.items = g.items.filter(i => i.k !== 'gem' && i.k !== 'big');
    if (this.off) { if ((this.rest -= dt) <= 0 && !g.fight.ending && !p.pend) this.next(); return; } s.each?.(this);
    if (s.done(this) >= s.of) { this.off = 1; this.rest = s.wait ?? .9; sfx('level'); this.spot = null; }
  }
  skip() { if (this.on && !this.g.fight.ending) { sfx('ui'); this.next(); } }
  get count() { return this.off ? this.step1.of : Math.min(this.step1.of, Math.max(0, this.step1.done(this))); }

  /* ---------- the scene ---------- */
  free(x, z) { const o = { x, z }; for (let i = 0; i < 3; i++) this.g.fx.world.push(o, .7); return o; }
  clear() { const g = this.g; for (const e of g.foes) g.fx.puff(e.x, 1, e.z, 0, 1, 0, '#1a1620', .8, .5, 0); g.foes = []; for (const z of g.zones) z.off = 1; g.sp.clear(); this.man = null; }
  light() { const p = this.g.p, a = [Math.PI, Math.PI / 2 + .3, -Math.PI / 3][this.n]; this.spot = this.free(p.x + Math.sin(a) * 6.5, p.z + Math.cos(a) * 6.5); }
  pack(k, n, R) { const g = this.g, p = g.p, a0 = Math.random() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, o = this.free(p.x + Math.sin(a) * R, p.z + Math.cos(a) * R), e = g.spawn(k, o.x, o.z); if (e) e.cd = 1.5 + i * .4; } }
  keep(k, n, R) { if (this.g.foes.length < n) this.pack(k, 1, R); }
  // somebody to practise with: he strikes again and again and does not fall
  master() { const g = this.g, p = g.p; if (!this.man || this.man.dead) { const o = this.free(p.x + Math.sin(p.f) * 5, p.z + Math.cos(p.f) * 5); this.man = g.spawn('foxblade', o.x, o.z); this.man.cd = 1.2; } const e = this.man; if (this.step1.id !== 'end') { e.hp = e.max; e.post = 0; e.open = 0; } return e; }
  overlay(c) { const g = this.g; if (!this.spot || g.state !== 'play') return; if (this.step1.id === 'walk') g.quests.mark(c, this.spot, 1, 'fires', true); if ((this.ringT = (this.ringT || 0) - g.real) <= 0 && this.step1.id === 'walk') { this.ringT = .7; g.fx.arc(this.spot.x, this.spot.z, 0, { arc: TAU, r0: 1.1, r1: 1.5, col: '#ffd98a', d: .7, y: .1 }); g.fx.light(this.spot.x, 1, this.spot.z, '#ffcf7a', 12); } }
  text(touch) { return this.step1.text(touch, this.g.set, this.g); }
}
