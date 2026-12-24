// Every sound is synthesised: taiko, plucked strings, steel.
let ac, out, bus, mus, eff, noise, on = true, vol = [.8, .8], mode = 'home', step = 0, nextT = 0, walk = 3;
export const setSound = v => { on = v; if (out) out.gain.value = v ? 1 : 0; };
export const setVolume = (m, f) => { vol = [m, f]; if (mus) { mus.gain.value = m; eff.gain.value = f; } };
export const setMusic = m => { mode = m; };
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new AudioContext(); const c = ac.createDynamicsCompressor(); out = ac.createGain();
    out.gain.value = on ? 1 : 0; out.connect(c).connect(ac.destination); mus = ac.createGain(); eff = ac.createGain(); mus.connect(out); eff.connect(out); bus = eff; setVolume(...vol);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = ac.currentTime + .1; setInterval(music, 60);
  } catch { ac = null; }
}
export const sleep = () => ac?.suspend();
const env = (v, t, d) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(bus); return g; };
function osc(f, to, d, v, type = 'sine', t = ac.currentTime) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(env(v, t, d)); o.start(t); o.stop(t + d); }
function hiss(f, to, d, v, q = 1, t = ac.currentTime) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(b).connect(env(v, t, d)); s.start(t, Math.random() * .5); s.stop(t + d); }
const drum = (f, v, t) => { osc(f * 1.9, f, .32, v, 'sine', t); hiss(900, 200, .05, v * .5, .7, t); };
const pluck = (f, v, t) => { osc(f, f * .998, 1.3, v, 'triangle', t); osc(f * 2.01, f * 2, .5, v * .4, 'sine', t); hiss(f * 4, f * 3, .03, v * .6, 2, t); };
const last = {};
const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
const S = {
  swing: () => gate('w', 70) && hiss(1100 + Math.random() * 700, 3600, .11, .13, 1.2),
  hit: () => gate('h', 45) && (hiss(2600, 500, .07, .16, .8), osc(190, 70, .08, .16, 'triangle')),
  crit: () => gate('c', 70) && (hiss(5200, 900, .13, .2, 1.4), osc(260, 60, .12, .2, 'triangle')),
  aim: () => { osc(90, 45, .8, .25); hiss(300, 90, .9, .1, 3); },
  draw: () => { hiss(6500, 9000, .35, .2, 9); osc(2900, 3100, .5, .05); },
  cut: () => { drum(52, .8, ac.currentTime); hiss(7000, 300, .5, .4, .7); osc(1500, 90, .3, .12, 'sawtooth'); },
  hurt: () => gate('u', 150) && (osc(150, 48, .25, .4, 'square'), hiss(500, 120, .2, .2)),
  gem: n => gate('g', 28) && osc(660 * 2 ** (Math.min(n, 14) / 12), 990 * 2 ** (Math.min(n, 14) / 12), .07, .05),
  level: () => [0, 5, 7, 12].forEach((s, i) => pluck(440 * 2 ** (s / 12), .16, ac.currentTime + i * .07)),
  evolve: () => { drum(60, .7, ac.currentTime); [0, 5, 7, 12, 17, 19, 24].forEach((s, i) => pluck(330 * 2 ** (s / 12), .16, ac.currentTime + i * .06)); },
  zap: () => gate('z', 70) && (hiss(4200, 700, .16, .22, .6), osc(900, 60, .12, .08, 'sawtooth')),
  boom: () => gate('b', 80) && (drum(46, .55, ac.currentTime), hiss(700, 80, .35, .3, .6)),
  roar: () => { osc(120, 42, 1.3, .35, 'sawtooth'); osc(87, 38, 1.4, .3, 'square'); hiss(420, 110, 1.3, .35, .8); drum(40, .8, ac.currentTime); },
  // strikes by hand: the blade through the air, a hit, a deep hit, and getting out of the way
  whoosh: () => gate('w', 60) && (hiss(520, 2700, .14, .42, .9), hiss(2600, 6400, .09, .16, 1.6)),
  heave: () => gate('w', 90) && (hiss(420, 2300, .22, .62, .8), hiss(2200, 5200, .14, .18, 1.4), osc(150, 60, .2, .16, 'triangle')),
  bite: () => gate('h', 45) && (hiss(3400, 420, .1, .5, .8), osc(165, 48, .14, .34, 'triangle'), osc(2350, 2200, .14, .03)),
  gash: () => gate('h', 45) && (hiss(5200, 480, .17, .6, .8), osc(140, 40, .22, .5, 'triangle'), osc(3100, 2900, .32, .045)),
  roll: () => { hiss(320, 1900, .2, .42, .8); hiss(900, 260, .16, .24, .8, ac.currentTime + .1); },
  ward: () => gate('wd', 120) && (hiss(3200, 5200, .08, .3, 3), osc(900, 1200, .06, .05)),
  block: () => gate('bl', 60) && (osc(420, 170, .14, .3, 'square'), hiss(2600, 700, .12, .42, 1.2), osc(1650, 1600, .22, .06)),
  clang: () => { [1870, 2790, 4130, 5480].forEach((f, i) => osc(f * (.99 + Math.random() * .02), f * .985, .55 - i * .09, .11 - i * .02, i ? 'sine' : 'triangle')); hiss(6500, 3800, .12, .32, 1.2); },
  slip: () => { hiss(300, 5200, .32, .44, 1.1); osc(1320, 660, .55, .11); osc(82, 48, .4, .3); },
  open: () => { osc(660, 655, .9, .12); osc(990, 984, .7, .07); drum(70, .4, ac.currentTime); },
  stab: () => { hiss(1500, 260, .16, .34, .8); osc(120, 50, .16, .3, 'triangle'); },
  tread: () => gate('tr', 160) && (drum(44, .22, ac.currentTime), hiss(260, 90, .09, .08, .7)),
  thud: () => gate('th', 90) && (drum(58, .5, ac.currentTime), hiss(420, 120, .16, .22, .7)),
  beat: n => osc(1050 * 2 ** (n / 12), 1050 * 2 ** (n / 12), .08, .045, 'triangle'),
  dash: () => hiss(500, 3800, .22, .22, .9),
  smash: () => gate('sm', 60) && (hiss(1900, 260, .16, .34, .7), osc(240, 70, .1, .24, 'square'), hiss(900, 400, .09, .2, 2, ac.currentTime + .05)),
  flare: () => { hiss(240, 1700, .28, .34, .6); hiss(1500, 180, .7, .24, .5, ac.currentTime + .16); osc(70, 40, .6, .22); },
  rope: () => { hiss(3800, 900, .1, .22, 1.6); osc(330, 140, .08, .12, 'triangle'); },
  gong: () => { [98, 147, 233, 311, 466].forEach((f, i) => osc(f, f * .985, 2.6 - i * .35, .2 - i * .03, i ? 'sine' : 'triangle')); hiss(900, 240, 1.2, .16, .6); drum(48, .7, ac.currentTime); },
  bell: () => { osc(520, 518, 2, .2); osc(1390, 1385, 1.4, .08); },
  ui: () => { osc(210, 130, .06, .18, 'triangle'); hiss(1800, 900, .03, .08); },
  buy: () => { hiss(6000, 7500, .18, .12, 8); [0, 7].forEach((s, i) => pluck(523 * 2 ** (s / 12), .14, ac.currentTime + i * .09)); },
  die: () => { osc(220, 36, 1.6, .35, 'triangle'); drum(38, .8, ac.currentTime); },
  win: () => { [0, 4, 7, 11].forEach(i => drum(55, .6, ac.currentTime + i * .09)); [0, 5, 7, 12, 17].forEach((s, i) => pluck(392 * 2 ** (s / 12), .17, ac.currentTime + .4 + i * .12)); },
};
export const sfx = (k, a) => { if (ac && on && ac.state === 'running') S[k]?.(a); };
const SCALE = [0, 1, 5, 7, 8, 12, 13, 17, 19, 20, 24];
const TAIKO = { battle: 'X..x..X.x.X..xx.', boss: 'X.xxX.x.XxX.xXxx' };
function music() {                                  // looks a little ahead so timing never stutters
  if (!on || !vol[0] || ac.state !== 'running') { nextT = ac.currentTime + .1; return; }
  bus = mus;
  if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05;
  const len = mode === 'boss' ? .118 : mode === 'battle' ? .142 : .27;
  while (nextT < ac.currentTime + .15) {
    const s = step % 16, bar = step >> 4, k = TAIKO[mode]?.[s];
    if (k && k !== '.' ) drum(k === 'X' ? 58 : 92, k === 'X' ? .3 : .12, nextT);
    if (TAIKO[mode] && s % 4 === 2) hiss(7000, 6000, .03, .04, 1, nextT);
    const chance = mode === 'home' ? (s % 2 ? .1 : .42) : s % 2 ? .12 : .4;
    if (Math.random() < chance) { walk = Math.max(0, Math.min(SCALE.length - 1, walk + Math.floor(Math.random() * 5) - 2)); pluck((mode === 'boss' ? 196 : 220) * 2 ** (SCALE[walk] / 12), mode === 'home' ? .09 : .065, nextT); }
    if (s === 0) { const f = (mode === 'boss' ? 49 : 55) * (bar % 4 === 3 ? 1.0595 : 1); osc(f, f, len * 16, .13, 'triangle', nextT); if (mode === 'boss') osc(f * 1.5, f * 1.5, len * 16, .05, 'sawtooth', nextT); }
    step++; nextT += len;
  }
  bus = eff;
}
