// While a new player chooses between ways to play, the game behind the page shows what each one looks like.
// kind: 'hold', 'hand', 'view' or 'style'. A pretend thumb shows what you would do yourself. What the samurai does alone carries a label.
import * as D from './data.js';
const $ = id => document.getElementById(id), TAU = Math.PI * 2;
export class Demo {
  constructor(g, kind, phone) {
    const p = g.p, at = g.lesson ? g.lesson.home ||= { x: p.x, z: p.z } : p; Object.assign(this, { g, kind, phone, t: 0, x: at.x, z: at.z, tapT: .6, skillT: 1, dodgeT: 0 }); g.demo = this; this.has = new Set({ hold: ['slash', 'dodge', 'guard', 'skill'], hand: ['slash', 'dodge', 'guard', 'skill'], view: [], style: ['slash', 'dodge', 'skill'] }[kind]);
    p.skT = 1; this.fresh();
  }
  get fights() { return this.kind === 'view' || this.kind === 'style'; }
  // another answer was picked: shows it from the start
  fresh() { this.g.p.skT = Math.min(this.g.p.skT, 1); this.skillT = 1; this.tapT = .5; this.label(); }
  label() {
    const s = this.g.set, on = this.kind === 'style', me = this.phone ? 'You tap' : 'You press', by = v => !on ? '' : v === 'auto' ? 'By itself' : me; for (const [k, v] of [['slash', s.strike], ['skill', s.skills]]) { const b = $(k); b.dataset.by = by(v); b.classList.toggle('self', on && v === 'auto'); }
    $('dodge').dataset.by = on ? me : ''; $('thumb').hidden = true;
  }
  // the thumb goes to a button and presses it
  tap(k) { const b = $(k), a = $('thumb'); if (b.hidden) return; a.hidden = false; a.style.left = b.offsetLeft + b.offsetWidth / 2 + 'px'; a.style.top = b.offsetTop + b.offsetHeight / 2 + 'px'; a.getAnimations().forEach(q => q.cancel()); a.animate([{ transform: 'scale(1.35)', opacity: .5 }, { transform: 'scale(.85)', opacity: 1, offset: .35 }, { transform: 'scale(1.2)', opacity: .55 }], 300); b.animate([{ filter: 'none' }, { filter: 'brightness(1.7)', offset: .35 }, { filter: 'none' }], 300); }
  step(dt) {
    const g = this.g, p = g.p, F = g.fight, s = g.set, I = g.input; this.t += dt; p.hp = p.max; p.focus = 0; g.items = []; if (p.skT > 3.5) p.skT = 3.5;
    let dx = 0, dz = 0; const back = Math.hypot(this.x - p.x, this.z - p.z), e = this.fights && g.near(this.x, this.z, 4, 4.6).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (back > 3.4 || (this.fights && !e && back > 1)) { dx = this.x - p.x; dz = this.z - p.z; } else if (e && Math.hypot(e.x - p.x, e.z - p.z) - e.r > g.reach() * .75) { dx = e.x - p.x; dz = e.z - p.z; } else if (!this.fights) { const a = this.t * 1.1; dx = this.x + Math.sin(a) * 2.6 - p.x; dz = this.z + Math.cos(a) * 2.6 - p.z; }
    const q = Math.hypot(dx, dz), [X, Y] = g.eye.flatOf(dx, dz), m = q > .3 ? (this.fights ? 1 : .8) / q : 0; I.x = X * m; I.z = Y * m; const st = $('stick'); if (!st.hidden) st.firstChild.style.transform = `translate(${I.x * 34}px,${I.z * 34}px)`;
    if (!this.fights) { if ((this.tapT -= dt) <= 0) { this.tapT = 1.1; this.tap('slash'); F.tap(); } return; }
    if (g.foes.length < 5 && (this.bornT = (this.bornT || 0) - dt) <= 0) { this.bornT = .5; const a = Math.random() * TAU, o = { x: this.x + Math.sin(a) * 6, z: this.z + Math.cos(a) * 6 }; g.fx.world.push(o, .7); const n = g.spawn('kit', o.x, o.z); if (n) n.cd = 1.5 + Math.random() * 2; }
    const near = e && Math.hypot(e.x - p.x, e.z - p.z) - e.r < g.reach() + .8, mine = s.strike === 'me';
    if (mine && near && (this.tapT -= dt) <= 0) { this.tapT = .42; if (this.kind === 'style') this.tap('slash'); F.tap(); }
    if (this.kind !== 'style') return; if (s.skills === 'me' && p.skT <= 0 && (this.skillT -= dt) <= 0 && g.near(p.x, p.z, 3, 6).length > 1) { this.skillT = .6; this.tapT = .7; this.tap('skill'); g.useSkill(); }
    this.dodgeT -= dt; if (this.dodgeT <= 0 && !(p.spin > 0) && F.risk(.22)) { this.dodgeT = 2.5; this.tapT = .5; this.tap('dodge'); F.dodge(); }
  }
  stop() {
    const g = this.g, p = g.p; g.demo = null; g.input.x = g.input.z = 0; g.foes = []; g.items = []; g.nums = []; for (const z of g.zones) z.off = 1; g.sp.clear(); p.skT = p.spin = 0; p.hp = p.max; g.aiming = null;
    for (const k of ['slash', 'skill', 'dodge']) { $(k).dataset.by = ''; $(k).classList.remove('self'); } $('thumb').hidden = true; $('stick').hidden = true;
  }
}
