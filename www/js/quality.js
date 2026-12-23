// How sharp and how rich the picture is. The player can choose, or "Auto" finds out what the phone can hold.
const median = L => [...L].sort((a, b) => a - b)[L.length >> 1], mean = L => { const q = [...L].sort((a, b) => a - b).slice(0, -2); return q.reduce((a, b) => a + b, 0) / q.length; };
const phone = () => matchMedia('(pointer:coarse)').matches;

// what every choice costs, best first. res: share of the screen's own dots. aa: smooth edges. sun: shadows, 0 are soft blobs. grass: how many plants
export const STEPS = [
  { res: 1, aa: 4, sun: 3, grass: 3, glow: 2 }, { res: 1, aa: 2, sun: 2, grass: 2, glow: 2 }, { res: .88, aa: 2, sun: 2, grass: 2, glow: 2 }, { res: .85, aa: 2, sun: 1, grass: 1, glow: 2 },
  { res: .76, aa: 2, sun: 1, grass: 1, glow: 2 }, { res: .72, aa: 2, sun: 0, grass: 0, glow: 2 }, { res: .62, aa: 2, sun: 0, grass: 0, glow: 1 }, { res: .5, aa: 0, sun: 0, grass: 0, glow: 1 },
];
export const PRESETS = {
  low: { res: .6, aa: 2, sun: 0, grass: 0, glow: 1, fps: 30 }, mid: { res: .76, aa: 2, sun: 1, grass: 1, glow: 2, fps: 60 },
  high: { res: .9, aa: 2, sun: 2, grass: 2, glow: 2, fps: 60 }, ultra: { res: 1, aa: 4, sun: 3, grass: 3, glow: 2, fps: 60 },
};
// dots per point. Never so few that you could count them, and never more than a big tablet can fill
export const ratio = (res, w = innerWidth, h = innerHeight, own = devicePixelRatio || 1) => Math.min(Math.max(own >= 2 ? 1.4 : own * .7, own * res), Math.sqrt(4.4e6 / (w * h)));

// where to start on a new device. The very best step wants more memory than a phone should be asked for, so there it is only a choice of your own
const guess = () => { const r = devicePixelRatio || 1, big = Math.max(screen.width, screen.height); return !phone() ? 1 : /iPhone/.test(navigator.userAgent) && r >= 3 ? big >= 844 ? 1 : 3 : r >= 2.6 ? 2 : 4; };
/* Battery savers and some apps hold every page at 30 pictures a second. A slow phone looks just the same from in here, so this never trusts the clock alone:
   it does less work for a moment, and if that changes nothing, the work was not the problem and the sharp picture comes back. */
export class Auto {
  constructor(mem = {}) { this.mem = mem; this.cap = this.beat = 1 / 60; this.mode = 'home'; this.top = phone() ? 1 : 0; for (const k in mem) for (const i in mem[k].bad) if (--mem[k].bad[i] < 1) delete mem[k].bad[i]; this.reset(); }
  // how fast the screen turns when there is nothing to draw, measured while the game loads
  pace(list) { if (list.length > 12) this.cap = this.beat = Math.min(.05, Math.max(1 / 144, median(list))); }
  get now() { const m = this.mem[this.mode] ||= { i: guess(), bad: {} }; m.i = Math.min(STEPS.length - 1, Math.max(this.top, m.i)); return m; }
  get step() { return STEPS[this.now.i]; }
  reset(skip = 14) { this.t = []; this.rest = []; this.calm = 0; this.skip = skip; this.good = 0; this.trial = null; this.want = false; }
  to(i) { this.now.i = Math.max(this.top, Math.min(STEPS.length - 1, i)); this.t = []; this.skip = 12; this.good = 0; this.want = false; return true; }
  use(mode) { if (mode === this.mode) return false; this.mode = mode; this.reset(); return true; }
  // the screen went round once without anything to draw: this is how fast it goes by itself
  idle(dt) { this.t = []; if (dt > .2 || ++this.calm < 6) return; this.rest.push(dt); if (this.rest.length > 13) { const c = this.beat = median(this.rest); this.rest = []; if (!(this.sure > performance.now()) || c > this.cap) this.cap = c; } }
  // dt: seconds since the last picture. least: how far apart the player wants them. Returns true when the picture should be made in another way
  drew(dt, least = 0) {
    if (this.calm) { this.calm = 0; this.rest = []; this.skip = Math.max(this.skip, 6); if (this.want) return this.climb(); }
    if (dt > .3) { this.skip = 10; this.t = []; return false; } if (this.skip-- > 0) return false; this.t.push(dt); if (this.t.length < 36) return false;
    const m = mean(this.t); if (m < this.beat * .8) this.beat = m; if (m < this.cap * .8) this.cap = m; const cap = Math.max(this.cap, least), slow = m > cap * 1.18 + .0005, N = this.now, T = this.trial; this.t = []; this.trial = null; this.fps = 1 / m;
    if (T?.up && slow) { N.bad[N.i] = (N.bad[N.i] || 0) + 1; this.block = performance.now() + 2e4 * 2 ** N.bad[N.i]; return this.to(T.from); }
    if (T && !T.up && slow && m > T.m * .9) { // less to draw, and no faster
      if (T.n > 1 || N.i === STEPS.length - 1) { this.cap = m; this.sure = performance.now() + (this.hold = Math.min(6e5, (this.hold || 3e4) * 2)); return this.to(T.from); }
      this.trial = { m: T.m, from: T.from, n: T.n + 1 }; return this.to(N.i + 2);
    }
    if (slow) { this.good = 0; if (N.i === STEPS.length - 1) return false; this.trial = { m, from: N.i, n: 1 }; return this.to(N.i + (m > cap * 2.4 ? 2 : 1)); }
    this.good += m * 36; const up = N.i - 1; if (up < this.top || this.good < (this.mode === 'home' ? 1.5 : 5) || (N.bad[up] && (N.bad[up] > 2 || performance.now() < (this.block || 0)))) return false;
    if (this.mode === 'home' || this.good > 16) return this.climb(); this.want = true; return false; // better in the shadow of the next menu, where nobody sees it
  }
  climb() { const from = this.now.i; this.trial = { up: true, from }; return this.to(from - 1); }
}
