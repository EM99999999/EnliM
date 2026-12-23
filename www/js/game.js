// The fight itself. step(dt) is the rules; draw() only shows the result.
import * as T from 'three';
import { Cast, Crowd, Hero, held, at, withDetail } from './actors.js';
import { BEAST, DROP, KIT, makeBoss, RED, GOLD } from './creatures.js';
import { Post } from './post.js';
import { FX } from './fx.js';
import { sfx, setMusic } from './audio.js';
import * as D from './data.js';

const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export class Game {
  constructor(gl, over, ui) {
    this.ui = ui; this.cv = gl; this.ov = over; this.g2 = over.getContext('2d');
    this.r = new T.WebGLRenderer({ canvas: gl, antialias: false, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.info.autoReset = false; this.post = new Post(this.r); this.level = matchMedia('(pointer:coarse)').matches ? 1 : 2;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(38, 1, .5, 240);
    this.scene.add(this.hemi = new T.HemisphereLight('#fff', '#888', 1)); this.sun = new T.DirectionalLight('#fff', 3); this.sunDir = new T.Vector3(-.62, .74, .26).normalize(); this.sun.castShadow = true; Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -19, near: 1, far: 70 }); this.sun.shadow.normalBias = .035; this.sun.shadow.bias = -.0006; this.scene.add(this.sun, this.sun.target);
    this.fx = new FX(this.scene);
    const S = this.scene; this.foeC = withDetail(.5, () => ({ bandit: new Cast(S, held('bandit'), 170, { name: 'ronin', tone: [0, .9, .62, 1] }), archer: new Cast(S, held('archer'), 170, { name: 'ninja', tone: [0, 1, 2.6, 1] }), ghost: new Cast(S, null, 170, { name: 'yurei', glow: [.1, .16, .24, -1] }), oni: new Cast(S, held('oni'), 60, { name: 'oni', tone: [0, 1.1, 1.05, 1] }),
      fox: new Crowd(S, null, 170, { body: { name: 'wolf', tone: [0, .12, 7, 1], gait: [.75, .52, 0, 1] } }), lantern: new Crowd(S, null, 170, { body: { name: 'lantern', tone: [0, 1, 1.2, 1], glow: [.75, .16, .03, .3] } }) }));
    this.drop = {}; for (const [k, n] of [['gem', 420], ['big', 120], ['coin', 80], ['food', 20], ['chest', 12]]) this.drop[k] = k === 'chest' ? new Crowd(this.scene, null, n, { body: { name: 'chest', tone: [0, 1.1, 1.2, 1] } }) : new Crowd(this.scene, withDetail(k === 'coin' ? .6 : 1, DROP[k]), n, { shadow: false });
    withDetail(.7, () => { for (const [f, k, n] of [['shotC', 'shot', 260], ['starC', 'star', 160], ['fireC', 'fire', 24], ['twistC', 'twist', 4], ['dragC', 'dragon', 34], ['dragH', 'dragonHead', 1]]) this[f] = new Crowd(this.scene, KIT[k](), n, { shadow: false, receive: false }); });
    this.hero = new Hero(); this.hero.root.scale.setScalar(1.18); this.scene.add(this.hero.root, this.hero.scarf); this.shadows = [];
    this.nums = []; this.mode = 'home'; this.time = 0; this.camP = new T.Vector3(0, 3, 9); this.camL = new T.Vector3(); this.shake = 0; this.moodV = 0; this.v3 = new T.Vector3(); this.input = { x: 0, z: 0 }; this.quality = 1; this.slowFrames = 0;
    this.foes = []; this.allies = []; this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, [1.25, 1.75, 2][this.level]) * this.quality; this.W = w; this.H = h;
    this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.post.size(Math.round(w * d), Math.round(h * d), [0, 2, 4][this.level]); this.fx.uScale.value = h * d * 1.18; this.cam.fov = h > w ? 46 : 40; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.post.out.uniforms.asp.value = w / h; if (this.r.capabilities) this.sun.castShadow = this.level > 0; const m = [512, 1024, 2048][this.level]; if (this.sun.shadow.mapSize.x !== m) { this.sun.shadow.mapSize.set(m, m); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } this.fx.shade.visible = !this.level; const g = this.fx.world?.grass; if (g) g.geometry.instanceCount = this.stage.look.grass[0] * [.35, .7, 1][this.level];
    this.od = Math.min(devicePixelRatio || 1, 2); this.ov.width = w * this.od; this.ov.height = h * this.od;
  }
  look(i) { const s = D.STAGES[i], L = s.look; this.stage = s; this.fx.setWorld(s, this.r); this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2]; this.sun.color.set(L.light); this.sun.intensity = L.sunI; const u = this.post.out.uniforms; u.tint.value.set(L.tint); u.exp.value = L.exp || 1; this.fx.lamp.color.set('#ffb468'); if (this.fx.world.grass) this.fx.world.grass.geometry.instanceCount = L.grass[0] * [.35, .7, 1][this.level]; }
  dress(sw, lv) { const a = sw.id === 'rusty' && lv >= D.SWORD_MAX ? D.AWAKE : sw; this.hero.setSword(sw.style, a.col, lv); this.swCol = a.col; }

  /* ---------- home ---------- */
  home(i) { this.end(); this.mode = 'home'; this.look(i); this.hero.setTier(1); this.hero.fx.set(0, 0, 0, 0); this.hero.root.visible = this.hero.scarf.visible = true; this.hero.root.position.set(0, 0, 0); this.hero.root.rotation.set(0, .35, 0); this.hero.ribbon(.016, true); this.moodV = 0; this.fx.mood(0); setMusic('home'); this.camP.set(1.5, 1, 11); this.camL.set(0, 1, 0); this.snap = 1; }
  end() { if (this.boss) { this.scene.remove(this.boss.root); this.boss.dispose(); this.boss = null; } for (const a of this.allies || []) this.scene.remove(a.rig.root, a.rig.scarf), a.rig.dispose(); this.allies = []; this.foes = []; this.corpses = []; this.shots = []; this.stars = []; this.items = []; this.zones = []; this.twists = []; this.later = []; this.dragon = null; this.nums = []; this.fx.clear(); this.state = ''; this.aiming = null; }

  /* ---------- start a run ---------- */
  start({ stage, diff, sword, lv, edge, grip, charm, tool, level, hunt }) {
    this.end(); this.look(stage); this.mode = 'run'; this.state = 'play'; this.si = stage; this.di = diff; this.df = D.DIFFS[diff]; this.hunt = !!hunt;
    const awake = sword.id === 'rusty' && lv >= D.SWORD_MAX, st = D.STYLES[sword.style], pow = (awake ? D.AWAKE.pow : sword.pow) * (1 + .17 * (lv - 1));
    Object.assign(this, { sword, st, edge, grip, charm, tool, awake, pas: awake ? 'soul' : sword.pas, time: 0, kills: 0, coins: 0, best: 0, combo: 0, comboT: 0, taken: 0, spawnT: 0, eliteT: hunt ? 1e9 : 62, spawned: false, won: false });
    this.dress(sword, lv); this.pw = { base: pow };
    const p = this.p = { x: 0, z: 0, f: 0, vx: 0, vz: 0, lv: 1, xp: 0, need: 5, pend: 0, L: {}, evo: {}, ult: null, ultT: 0, focus: D.HERO.focus, atkT: .3, n: 0, inv: 0, toolT: 0, bell: 0, drum: 0, moon: 0, mirror: 0, paper: charm === 'paper', dashT: 0, healK: 0, tick: {}, rerolls: 2, lvBonus: level };
    p.max = this.maxHp(); p.hp = p.max; this.hero.setTier(0); this.hero.fx.set(0, 0, 0, 0); this.hero.root.visible = this.hero.scarf.visible = true; this.hero.root.position.set(0, 0, 0); this.hero.root.rotation.set(0, 0, 0);
    if (hunt) {
      p.pend = 6; ['#2d4a6b', '#4d2d55'].forEach((c, i) => { const rig = new Hero({ hue: [2.3, 4.6][i], red: ['#2a7fd0', '#d08a1e'][i] }); rig.root.scale.setScalar(1.15); const s = ['spear', 'nodachi'][i]; rig.setSword(s, '#e9eef2', 5); rig.setTier(2); rig.root.position.set(i ? 3 : -3, 0, 1.5); this.scene.add(rig.root, rig.scarf); this.allies.push({ rig, x: i ? 3 : -3, z: 1.5, cd: 1, st: s, a: i ? 1 : -1 }); });
    }
    this.hpS = undefined; this.done = 0; this.perfects = 0; this.camP.set(0, 5, 10); this.warm = 1.1; this.slow = 0; this.stop = 0; this.moodV = 0; setMusic('battle'); this.ui.hud(this, true);
  }
  maxHp() { const p = this.p; return Math.round(D.HERO.hp * (1 + .03 * ((p.lvBonus || 1) - 1)) * (1 + .18 * (p.L.iron || 0)) * (this.pas === 'blood' ? .8 : 1)); }
  lvl(k) { return this.p.L[k] || 0; }
  dmgBase() { const p = this.p; return D.HERO.dmg * this.pw.base * (1 + p.lv * .025) * (p.moon > 0 ? 2 : 1) * (this.pas === 'soul' ? 1 + Math.min(1, this.kills / 2400) : 1); }
  crit() { return D.HERO.crit + .07 * this.lvl('keen') + (this.pas === 'crit' ? .12 : 0) + (this.edge === 'crit' ? .1 : 0); }
  reach() { return this.st.range * (this.grip === 'reach' ? 1.15 : 1); }

  /* ---------- enemies ---------- */
  spawn(k, x, z, elite) {
    if (this.foes.length > 230) return; const b = D.FOES[k], m = this.df.hp * this.stage.mult * (1 + this.time / 60 * .42 + (this.time / 60) ** 2 * .1);
    if (x === undefined) { let a, i = 0; do { a = Math.random() * TAU; const d = this.W < this.H ? rnd(16, 19) : rnd(18, 22); x = this.p.x + Math.sin(a) * d; z = this.p.z + Math.cos(a) * d; } while (Math.hypot(x, z) > D.ARENA && i++ < 12); }
    const e = { k, x, z, r: b.r * (elite ? 1.7 : 1), size: b.size * (elite ? 1.75 : 1) * rnd(.93, 1.07), hp: b.hp * m * (elite ? 16 : 1), spd: b.spd * this.df.spd * rnd(.9, 1.1) * (elite ? .85 : 1), dmg: b.dmg * this.df.dmg * (1 + (this.stage.mult - 1) * .35) * (elite ? 1.4 : 1) * (.75 + this.time / 480), xp: b.xp, elite, f: 0, ph: Math.random() * 9, fl: 0, kx: 0, kz: 0, cd: rnd(.2, .8), slow: 0, slowT: 0, stun: 0, burn: 0, burnD: 0, ven: 0, venT: 0, born: 0, tell: 0, dead: false };
    e.max = e.hp; this.foes.push(e); return e;
  }
  director(dt) {
    const t = this.time, S = this.stage; if (this.boss || this.hunt) { if (this.boss && this.state === 'play') { this.spawnT -= dt; const cap = this.hunt ? 14 : 22; if (this.spawnT <= 0 && this.foes.length < cap) { this.spawnT = .7; this.spawn(D.BOSSES[S.boss].minion === 'oni' ? 'bandit' : D.BOSSES[S.boss].minion); } } if (this.hunt && !this.spawned && t > 1.6) this.summonBoss(); return; }
    const want = (14 + t * .42) * this.df.count * (1 + .35 * Math.sin(t / 60 * TAU - 1.2)), pool = Object.entries(S.foes).filter(([, [, f]]) => t >= f);
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.foes.length < Math.min(want, 190)) { this.spawnT = .5; const n = Math.min(9, Math.ceil((want - this.foes.length) / 5)); for (let i = 0; i < n; i++) { let s = pool.reduce((a, [, [w]]) => a + w, 0) * Math.random(); this.spawn(pool.find(([, [w]]) => (s -= w) < 0)?.[0] || pool[0][0]); } }
    this.eliteT -= dt; if (this.eliteT <= 0 && t < D.RUN_SECONDS - 20) { this.eliteT = 58; const n = this.di >= 2 ? 2 : 1; for (let i = 0; i < n; i++) this.spawn(pool[(Math.random() * pool.length) | 0][0], undefined, undefined, true); this.ui.say('A demon captain hunts you', 1); sfx('roar'); }
    if (!this.circled && t > 150) { this.circled = 1; this.ui.say('You are surrounded', 1); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; this.spawn(pool[0][0], this.p.x + Math.sin(a) * 12, this.p.z + Math.cos(a) * 12); } } if (t < 1) this.circled = 0;
    if (t > D.RUN_SECONDS && !this.spawned) this.summonBoss();
  }
  summonBoss() {
    this.spawned = true; this.dragon = null; this.aiming = null; const id = this.stage.boss, d = D.BOSSES[id], b = this.boss = makeBoss(id), p = this.p; this.scene.add(b.root); if (b.rig.scarf) this.scene.add(b.rig.scarf);
    for (const e of this.foes) if (!e.elite) e.hp = 0, e.flee = 1; this.foes = this.foes.filter(e => { if (e.flee) this.fx.burst(e.x, .8, e.z, 3, '#0c0a0c', 4); return !e.flee; }); this.shots = [];
    const a = Math.hypot(p.x, p.z) > 22 ? Math.atan2(-p.x, -p.z) : Math.PI;
    Object.assign(b, { id, d, boss: true, x: p.x + Math.sin(a) * 9, z: p.z + Math.cos(a) * 9, r: d.r, hp: 0, dmg: 17 * this.df.dmg * (1 + (this.stage.mult - 1) * .3), f: a + Math.PI, s: 'walk', k: 0, cd: 1.6, last: '', ph: 1, broke: 0, fl: 0, stunT: 0, t: 0, slow: 0, slowT: 0, burn: 0, burnD: 0, ven: 0, venT: 0, sp: 0, kx: 0, kz: 0, y: 0 });
    b.max = b.hp = d.hp * this.stage.mult * this.df.hp * (this.hunt ? 2.1 : 1); this.state = 'intro'; this.introT = 0; setMusic('boss'); sfx('roar'); this.ui.bossIntro(d, true);
  }
  hurtFoe(e, dmg, { kb = 0, a = 0, col = '#fff', src = 'cut', noNum } = {}) {
    if (e.dead || e.hp <= 0) return; let c = false; const p = this.p; if (src !== 'dot') { c = Math.random() < this.crit(); if (c) dmg *= D.HERO.critX + .12 * this.lvl('keen'); dmg *= rnd(.9, 1.1); }
    if (e.boss && e.stunT > 0) dmg *= 1.35; e.hp -= dmg; e.fl = src === 'dot' ? Math.max(e.fl, .25) : 1;
    if (kb && !e.boss) { const k = kb * (e.elite ? .2 : e.k === 'oni' ? .4 : 1); e.kx += Math.sin(a) * k; e.kz += Math.cos(a) * k; }
    if (!noNum && this.nums.length < 70) this.nums.push({ x: e.x + rnd(-.3, .3), y: e.boss ? 3.4 : 1.7 * (e.size || 1), z: e.z, s: Math.max(1, Math.round(dmg)), t: 0, c, col: c ? '#ffd23b' : src === 'dot' ? '#ff9a4a' : col });
    if (src !== 'dot') { sfx(c ? 'crit' : 'hit'); this.fx.burst(e.x, 1, e.z, c ? 5 : 2, Math.random() < .3 ? RED : '#0c0a0c', c ? 8 : 5); }
    if (p.moon > 0 && src !== 'dot') this.heal(.6); if (e.boss) { if (src !== 'slash') p.focus = Math.min(D.HERO.focus, p.focus + .22); this.bossParts(e); }
    if (e.hp <= 0) this.kill(e, a, src);
  }
  onCut(e) { // things that only a sword hit triggers
    const f = this.lvl('fire'), b = this.dmgBase(); if (f || this.pas === 'fire' || this.edge === 'fire') { e.burn = 3; e.burnD = Math.max(e.burnD, ((f ? 5 + f * 4 : 0) + (this.pas === 'fire' ? 9 : 0) + (this.edge === 'fire' ? 5 : 0)) * b / 12); }
    if (this.edge === 'venom') { e.ven = Math.min(5, e.ven + 1); e.venT = 4; } if (this.edge === 'ice' || this.pas === 'ice') { e.slow = .35; e.slowT = 1.5; if (this.pas === 'ice' && !e.boss && Math.random() < .12) e.stun = 1.3; } if (this.pas === 'blood') this.heal(.55);
  }
  kill(e, a, src) {
    if (e.boss) return this.bossDown(e); e.dead = true; this.kills++; this.combo++; this.comboT = 2.2; this.best = Math.max(this.best, this.combo); const p = this.p; if (src !== 'slash') p.focus = Math.min(D.HERO.focus, p.focus + 1);
    if (this.grip === 'heal' && ++p.healK >= 8) { p.healK = 0; this.heal(1); }
    this.corpses.push({ k: e.k, x: e.x, z: e.z, f: e.f, size: e.size, t: 0, vx: Math.sin(a) * 3, vz: Math.cos(a) * 3, d: src === 'slash' ? 1 : .55 }); if (this.corpses.length > 60) this.corpses.shift();
    this.fx.burst(e.x, 1, e.z, e.elite ? 26 : 5, '#0c0a0c', e.elite ? 11 : 6.5, .28); if (Math.random() < .5 || e.elite) this.fx.blot(e.x, e.z, e.elite ? 5 : rnd(1.5, 2.8), Math.random() < .3 ? '#2e0407' : '#0c0a0c');
    if (e.burn > 0 && this.lvl('fire') > 2) { this.fx.burst(e.x, .8, e.z, 8, '#ff7a2a', 7); for (const o of this.foes) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.z - e.z) < 2.3) this.later.push([.06, () => this.hurtFoe(o, e.burnD * .9, { src: 'dot' })]); }
    this.item(e.xp > 3 || e.elite ? 'big' : 'gem', e.x, e.z, e.xp * (e.elite ? 5 : 1)); if (e.elite) { this.item('chest', e.x + .8, e.z); this.stop = .06; this.shake = Math.max(this.shake, .5); } else if (Math.random() < .035) this.item('coin', e.x + .4, e.z, 4); else if (Math.random() < .007) this.item('food', e.x, e.z + .4);
  }
  item(k, x, z, v = 1) { if (k === 'gem' && this.items.length > 380) { const g = this.items.find(i => i.k === 'gem'); if (g) { g.v += v; return; } } this.items.push({ k, x, z, v, t: Math.random() * 6, m: 0 }); }
  heal(n) { const p = this.p; if (p.hp > 0) p.hp = Math.min(p.max, p.hp + n); }

  /* ---------- the player ---------- */
  hurt(d, by) {
    const p = this.p; if (p.inv > 0 || p.bell > 0 || this.state !== 'play' || this.aiming) return;
    if (this.charm === 'mirror' && p.mirror <= 0) { p.mirror = 18; p.inv = .7; this.fx.arc(p.x, p.z, 0, { arc: TAU, r0: 1, r1: 1.7, col: '#5fe0a8', d: .4 }); sfx('bell'); this.nums.push({ x: p.x, y: 2.6, z: p.z, s: 'Blocked', t: 0, c: true, col: '#5fe0a8' }); return; }
    d *= 1 - .05 * this.lvl('iron'); p.hp -= d; this.taken += d; p.inv = .55; this.hero.fx.y = 1; this.shake = Math.max(this.shake, .4); sfx('hurt'); this.ui.hurt(); if (this.combo > 20) this.combo = 0;
    if (this.charm === 'thorn') { const q = this.dmgBase() * 2.2; if (by) this.hurtFoe(by, q, { kb: 9, a: Math.atan2(by.x - p.x, by.z - p.z), col: '#9ad66b' }); this.fx.arc(p.x, p.z, 0, { arc: TAU, r0: .8, r1: 2.6, col: '#9ad66b', d: .3 }); }
    if (p.hp <= 0) {
      if (p.paper) { p.paper = false; p.hp = p.max * .4; p.inv = 2.5; this.ui.say('The paper charm burns away', 1); sfx('bell'); this.fx.arc(p.x, p.z, 0, { arc: TAU, r0: 1, r1: 7, col: '#fff3c4', d: .6 }); for (const e of this.foes) { const q = Math.hypot(e.x - p.x, e.z - p.z); if (q < 8) { const a = Math.atan2(e.x - p.x, e.z - p.z); e.kx = Math.sin(a) * 22; e.kz = Math.cos(a) * 22; e.stun = 1; } } return; }
      p.hp = 0; this.state = 'dead'; this.deadT = 0; sfx('die'); setMusic('home'); this.fx.burst(p.x, 1, p.z, 40, RED, 9, .3);
    }
  }
  near(x, z, n = 1, max = 99, skip) { const a = []; for (const e of this.targets()) { if (skip?.has(e)) continue; const d = Math.hypot(e.x - x, e.z - z) - e.r; if (d < max) a.push([d, e]); } a.sort((p, q) => p[0] - q[0]); return a.slice(0, n).map(q => q[1]); }
  targets() { return this.boss && this.boss.hp > 0 && this.state === 'play' ? [...this.foes, this.boss] : this.foes; }
  cutArea(x, z, ang, arc, R, dmg, o = {}) { let n = 0; const half = arc / 360 * Math.PI; for (const e of this.targets()) { if (e.dead) continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d - e.r > R) continue; const a = Math.atan2(dx, dz); if (arc < 359 && d > e.r + .5 && Math.abs(turn(ang, a)) > half + e.r / Math.max(d, 1)) continue; this.hurtFoe(e, dmg, { ...o, a }); if (!o.src) this.onCut(e); n++; } return n; }
  attack() {
    const p = this.p, s = this.st, R = this.reach(), t = this.near(p.x, p.z, 1, R + .5)[0]; if (!t) return false;
    const a = Math.atan2(t.x - p.x, t.z - p.z), n = ++p.n, big = n % 3 === 0, dir = n % 2 ? 1 : -1, col = this.edge === 'fire' || this.pas === 'fire' || this.lvl('fire') ? '#ff7a2a' : p.moon > 0 ? '#ff3346' : this.swCol === '#a0714f' ? '#e8d9c0' : this.swCol;
    p.f = a; p.faceT = .3; this.hero.attack(dir); sfx('swing'); const dmg = this.dmgBase() * s.dmg * (big ? 1.45 : 1), arc = big ? Math.min(360, s.arc * 1.25) : s.arc;
    const strike = (x, z, k, c) => { if (this.sword.style === 'spear') { for (const q of big ? [-.22, 0, .22] : [0]) this.fx.line(x, z, a + q, R + .6, big ? 1 : .75, { col: c, d: .2 }); } else this.fx.arc(x, z, a, { arc: arc / 360 * TAU * 1.05, r0: R * .32, r1: R * (big ? 1.12 : 1), col: c, dir, tilt: dir * .13, d: .25 }); this.cutArea(x, z, a, arc + (this.sword.style === 'spear' && big ? 30 : 0), R * (big ? 1.1 : 1), dmg * k, { kb: s.kb * (big ? 1.6 : 1), src: k < 1 ? 'clone' : undefined }); };
    strike(p.x, p.z, 1, col); if (this.sword.style === 'twin') this.later.push([.09, () => this.fx.arc(p.x, p.z, a, { arc: 3.2, r0: 1, r1: R, col, dir: -dir, tilt: -dir * .2 })]);
    const c = this.lvl('clone'); if (c) for (let i = 0; i < (p.evo.legion ? 3 : 1); i++) { const q = a + 2.1 + i * 1.05 * (i % 2 ? -1 : 1), x = p.x + Math.sin(q) * 2, z = p.z + Math.cos(q) * 2; this.later.push([.12 + i * .07, () => { strike(x, z, (.35 + c * .1) * (p.evo.legion ? 1.2 : 1), '#8a78b8'); this.fx.burst(x, 1, z, 5, '#2a2140', 3, .4, 0); }]); }
    if (this.pas === 'storm' && n % 4 === 0) this.chain(p.x, p.z, 4, dmg * 1.6); return true;
  }
  chain(x, z, n, d) { const hit = new Set(); for (let i = 0; i < n; i++) { const t = this.near(x, z, 1, 7, hit)[0]; if (!t) break; hit.add(t); this.fx.bolt(t.x, t.z); this.hurtFoe(t, d, { col: '#ffe14d', src: 'zap' }); x = t.x; z = t.z; } if (hit.size) sfx('zap'); }
  powers(dt) {
    const p = this.p, B = this.dmgBase() / 12, every = (k, s) => { p.tick[k] = (p.tick[k] ?? s * .5) - dt; if (p.tick[k] <= 0) { p.tick[k] = s; return true; } return false; }; let l;
    if ((l = this.lvl('wind')) && every('wind', p.evo.tornado ? 2.2 : 1.9 - l * .12)) { const t = this.near(p.x, p.z, 1, 14)[0], a = t ? Math.atan2(t.x - p.x, t.z - p.z) : p.f, n = 1 + (l >> 1); for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .38; this.stars.push({ k: 'wind', x: p.x, z: p.z, vx: Math.sin(q) * 15, vz: Math.cos(q) * 15, t: .85, r: 1.35, d: (11 + 6 * l) * B, hit: new Set(), pierce: 99 }); this.fx.arc(p.x, p.z, q, { arc: 2, r0: .9, r1: 1.7, col: '#7fe0c4', d: .85, vx: Math.sin(q) * 15, vz: Math.cos(q) * 15 }); } sfx('swing'); }
    if ((l = this.lvl('storm')) && every('storm', p.evo.heaven ? 1.3 : 2.5 - l * .2)) { const c = this.targets().filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 12); for (let i = 0; i < (1 + l) * (p.evo.heaven ? 2 : 1) && c.length; i++) { const e = c.splice(Math.random() * c.length | 0, 1)[0]; this.later.push([i * .045, () => { if (e.dead) return; this.fx.bolt(e.x, e.z); sfx('zap'); if (p.evo.heaven && !e.boss) e.stun = 1; this.hurtFoe(e, (20 + 11 * l) * B, { col: '#ffe14d', src: 'zap' }); }]); } }
    if ((l = this.lvl('foxes'))) { const n = p.evo.nine ? 9 : 1 + l, R = p.evo.nine ? 3.6 + Math.sin(this.time * 2.2) * 1.5 : 2.9; p.orb = { n, R }; if (every('foxes', .16)) for (let i = 0; i < n; i++) { const a = this.time * 2.7 + i / n * TAU, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R; for (const e of this.targets()) if (!e.dead && Math.hypot(e.x - x, e.z - z) < e.r + (p.evo.nine ? .85 : .6) && (e.orbT || 0) < this.time) { e.orbT = this.time + .4; this.hurtFoe(e, (8 + 4 * l) * B * (p.evo.nine ? 1.5 : 1), { kb: 3, a, col: '#8fd0ff', src: 'orb' }); } } } else p.orb = null;
    if ((l = this.lvl('star')) && every('star', p.evo.rainfall ? .55 : 1.25)) { const aim = this.near(p.x, p.z, l, 13), n = p.evo.rainfall ? 10 : l; if (aim.length || p.evo.rainfall) for (let i = 0; i < n; i++) { const t = aim[i % Math.max(1, aim.length)], a = p.evo.rainfall ? i / n * TAU + this.time * 2 : Math.atan2(t.x - p.x, t.z - p.z) + (i >= aim.length ? rnd(-.4, .4) : 0); this.stars.push({ k: 'star', x: p.x, z: p.z, vx: Math.sin(a) * 19, vz: Math.cos(a) * 19, t: .9, r: .4, d: (11 + 4 * l) * B, hit: new Set(), pierce: 1 + (l >> 1) }); } }
    if ((l = this.lvl('frost'))) { const R = p.evo.winter ? 6 : 2.7 + l * .35; p.frost = R; if (every('frost', .4)) { for (const e of this.targets()) if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < R + e.r) { e.slow = Math.max(e.slow, .25 + l * .05); e.slowT = .6; if (p.evo.winter && !e.boss && Math.random() < .1) e.stun = 1.5; this.hurtFoe(e, (3 + 2.2 * l) * B * (p.evo.winter ? 1.6 : 1), { src: 'dot', noNum: Math.random() < .6 }); } for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R; this.fx.puff(p.x + Math.sin(a) * d, .1, p.z + Math.cos(a) * d, 0, 1.6, 0, '#d9f3ff', .2, .7, 0); } } } else p.frost = 0;
    if (p.evo.tornado) { while (this.twists.length < 2) this.twists.push({ x: p.x + rnd(-3, 3), z: p.z + rnd(-3, 3), t: 0 }); for (const [i, w] of this.twists.entries()) { const t = this.near(w.x, w.z, 6, 20)[i * 3] || this.near(w.x, w.z, 1, 20)[0], tx = t ? t.x : p.x, tz = t ? t.z : p.z, d = Math.hypot(tx - w.x, tz - w.z) || 1; w.x += (tx - w.x) / d * Math.min(d, 5.5 * dt); w.z += (tz - w.z) / d * Math.min(d, 5.5 * dt); w.t -= dt; const h = w.t <= 0; if (h) w.t = .3; for (const e of this.targets()) { const q = Math.hypot(e.x - w.x, e.z - w.z); if (e.dead || q > 3.3 + e.r) continue; if (!e.boss) { e.x += (w.x - e.x) * dt * 1.5; e.z += (w.z - e.z) * dt * 1.5; } if (h && q < 2 + e.r) { e.burn = 3; e.burnD = Math.max(e.burnD, 20 * B); this.hurtFoe(e, 17 * B, { col: '#ffb04a', src: 'orb' }); } } if (Math.random() < .5) this.fx.puff(w.x + rnd(-1, 1), rnd(.2, 3), w.z + rnd(-1, 1), rnd(-2, 2), 4, rnd(-2, 2), '#ff8b2b', .3, .5, 0); } }
  }

  /* ---------- perfect slash ---------- */
  aim() { const p = this.p; if (this.state !== 'play' || p.focus < D.HERO.focus || this.aiming || p.pend) return false; this.aiming = { t: 0, dir: null }; sfx('aim'); return true; }
  slashLen() { return Math.min(15, 9.5 + this.reach() * .6); }
  autoDir() { const p = this.p, L = this.slashLen(); let best = p.f, s = -1; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, sx = Math.sin(a), cz = Math.cos(a); if (Math.hypot(p.x + sx * L, p.z + cz * L) > D.ARENA + 3) continue; let n = 0; for (const e of this.targets()) { const dx = e.x - p.x, dz = e.z - p.z, al = dx * sx + dz * cz; if (al > -1 && al < L + 1 && Math.abs(dx * cz - dz * sx) < 1.7 + e.r) n += e.boss ? 14 : e.elite ? 5 : 1; } if (n > s) { s = n; best = a; } } return best; }
  ringAt(t) { return 1 - (t % 1.15) / 1.15; }             // 1 = wide open, 0 = closed
  isPerfect(t) { const r = this.ringAt(t); return r > .14 && r < .36; }
  slash() {
    const A = this.aiming; if (!A) return; this.aiming = null; const p = this.p, L = this.slashLen(), a = A.dir ?? this.autoDir(), ok = this.isPerfect(A.t), sx = Math.sin(a), cz = Math.cos(a), x0 = p.x, z0 = p.z, W = ok ? 2.3 : 1.7;
    let d = L; while (d > 1 && Math.hypot(x0 + sx * d, z0 + cz * d) > D.ARENA) d -= .5; p.x += sx * d; p.z += cz * d; p.f = a; p.faceT = .6; p.inv = 1.1; p.focus = ok ? D.HERO.focus * .4 : 0; this.hero.attack(1);
    const hit = this.targets().filter(e => { const dx = e.x - x0, dz = e.z - z0, al = dx * sx + dz * cz; return !e.dead && al > -1.5 && al < d + 1.8 && Math.abs(dx * cz - dz * sx) < W + e.r; });
    const n = this.dmgBase() * (ok ? 11 : 6.5); this.fx.line(x0, z0, a, d + 1, ok ? 2.6 : 1.7, { d: .55, col: RED, y: 1.1 }); sfx('draw'); this.moodV = 1; this.stop = ok ? .34 : .22; for (const e of hit) e.fl = 1.4;
    for (let i = 0; i < 9; i++) this.fx.puff(x0 + sx * d * i / 9, rnd(.4, 1.8), z0 + cz * d * i / 9, rnd(-1, 1), 1, rnd(-1, 1), '#0c0a0c', .5, .6, 0);
    this.later.push([.02, () => {
      sfx('cut'); this.shake = ok ? 1.1 : .7; let k = 0; for (const e of hit) { const was = !e.dead; this.hurtFoe(e, n * (e.boss ? .8 : 1), { kb: 7, a: a + (Math.random() < .5 ? 1.4 : -1.4), src: 'slash', col: '#ff5a5a' }); this.onCut(e); if (was && e.dead) k++; if (hit.length < 26) this.fx.line(e.x - Math.sin(a + .9) * 1.6, e.z - Math.cos(a + .9) * 1.6, a + rnd(.5, 1.3), 3.2, .35, { d: .3, col: '#fff' }); }
      if (ok) { this.ui.say(k > 2 ? `Perfect\n${k} cut down` : 'Perfect', 2); this.fx.arc(p.x, p.z, 0, { arc: TAU, r0: 2, r1: 4, col: RED, d: .4 }); this.cutArea(p.x, p.z, 0, 360, 4, n * .35, { src: 'slash', kb: 12 }); } else if (k > 4) this.ui.say(`${k} cut down`, 2);
      this.perfects = (this.perfects || 0) + (ok ? 1 : 0); p.xp += k * .3;
      for (const q of this.allies) if (this.boss?.hp > 0) { const b = this.boss, w = Math.atan2(b.x - q.x, b.z - q.z), D2 = Math.hypot(b.x - q.x, b.z - q.z) + 3; this.fx.line(q.x, q.z, w, D2, 1.3, { d: .5, col: q.a > 0 ? '#ffb02e' : '#58b6ff', delay: .12 }); q.x += Math.sin(w) * D2; q.z += Math.cos(w) * D2; q.rig.attack(1); this.later.push([.2, () => b.hp > 0 && this.hurtFoe(b, n * .45, { src: 'ally', col: '#8fd0ff' })]); }
    }]);
  }
  useTool() {
    const p = this.p, t = this.tool; if (this.state !== 'play' || p.toolT > 0 || this.aiming || !t) return false; p.toolT = D.TOOLS[t].cd;
    if (t === 'sandals') { const m = Math.hypot(this.input.x, this.input.z), a = m > .1 ? Math.atan2(this.input.x, this.input.z) : p.f; p.dash = a; p.dashT = .2; p.inv = Math.max(p.inv, .45); p.dhit = new Set(); sfx('dash'); this.fx.line(p.x, p.z, a, 6.4, 1.5, { col: '#9ad6ff', d: .35, y: .5 }); }
    if (t === 'bell') { p.bell = 2.2; sfx('bell'); this.fx.arc(p.x, p.z, 0, { arc: TAU, r0: 1, r1: 4.5, col: '#8fdcff', d: .5 }); for (const e of this.foes) if (Math.hypot(e.x - p.x, e.z - p.z) < 5) e.stun = 1.5; }
    if (t === 'drum') { p.drum = 5; sfx('boom'); this.fx.arc(p.x, p.z, 0, { arc: TAU, r0: 1, r1: 5, col: '#ffb02e', d: .5 }); } return true;
  }
  useUlt() {
    const p = this.p; if (this.state !== 'play' || !p.ult || p.ultT > 0 || this.aiming) return false; p.ultT = D.ULTS[p.ult].cd; const B = this.dmgBase(); this.shake = .8; this.ui.say(D.ULTS[p.ult].name, 2);
    if (p.ult === 'cuts') { sfx('draw'); p.inv = 2; this.moodV = 1; for (let i = 0; i < 26; i++) this.later.push([i * .06, () => { const a = Math.random() * TAU, d = rnd(0, 5), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, q = Math.random() * TAU; this.moodV = Math.max(this.moodV, .7); this.fx.line(x - Math.sin(q) * 4, z - Math.cos(q) * 4, q, 8, .7, { col: i % 2 ? RED : '#fff', d: .25, y: rnd(.5, 2) }); if (i % 2) this.cutArea(p.x, p.z, 0, 360, 7.5, B * 1.15, { src: 'ult', kb: 1 }); sfx('swing'); }]); }
    if (p.ult === 'moon') { p.moon = 8; sfx('roar'); }
    if (p.ult === 'dragon') { sfx('roar'); const a = this.autoDir(); this.dragon = { t: 0, a, x: p.x - Math.sin(a) * 12, z: p.z - Math.cos(a) * 12, hit: new Map(), B, path: [] }; } return true;
  }

  /* ---------- levels ---------- */
  gain(v) { const p = this.p; p.xp += v * (1 + .08 * this.lvl('lure')); while (p.xp >= p.need) { p.xp -= p.need; p.lv++; p.need = Math.round(5 + p.lv * 3.6 + p.lv ** 1.75 * .75); p.pend++; } }
  choices() {
    const p = this.p; if (!p.ult && (p.lv >= 6 || (this.hunt && p.pend <= 1))) return Object.keys(D.ULTS).map(k => ({ t: 'ult', k, name: D.ULTS[k].name, text: D.ULTS[k].text, tag: 'Ultimate' }));
    const evo = Object.entries(D.EVOS).filter(([k, e]) => !p.evo[k] && this.lvl(e.base) >= D.MAXP && this.lvl(e.with) > 0).map(([k, e]) => ({ t: 'evo', k, name: e.name, text: e.text, tag: 'Evolution' }));
    const own = k => this.lvl(k) > 0, A = Object.keys(D.POWERS).filter(k => D.POWERS[k].a && own(k)).length, Q = Object.keys(D.POWERS).filter(k => !D.POWERS[k].a && own(k)).length;
    const pool = Object.keys(D.POWERS).filter(k => this.lvl(k) < D.MAXP && (own(k) || (D.POWERS[k].a ? A < 4 : Q < 4))).map(k => { const mate = Object.values(D.EVOS).find(e => e.base === k || e.with === k), o = mate && (mate.base === k ? mate.with : mate.base); return { w: Math.random() * (own(k) ? 1.5 : 1) * (o && own(o) ? 1.35 : 1), t: 'pow', k, lv: this.lvl(k) + 1, name: D.POWERS[k].name, text: D.POWERS[k].text(this.lvl(k) + 1), mate: mate && { name: mate.name, k: o, own: own(o), base: mate.base === k }, tag: own(k) ? 'Upgrade' : 'New' }; }).sort((a, b) => b.w - a.w);
    const out = [...evo, ...pool].slice(0, 3); if (!out.length) out.push({ t: 'food', k: 'food', name: 'Rice and rest', text: 'Heal 40% of your health', tag: 'Rest' }); return out;
  }
  take(c) {
    const p = this.p; if (c.t === 'ult') { p.ult = c.k; p.ultT = 0; } else if (c.t === 'evo') { p.evo[c.k] = 1; sfx('evolve'); this.ui.say(c.name, 2); this.shake = .8; this.moodV = .8; } else if (c.t === 'food') this.heal(p.max * .4); else { p.L[c.k] = this.lvl(c.k) + 1; if (c.k === 'iron') { const m = this.maxHp(); p.hp += m - p.max; p.max = m; } }
    const n = Object.values(p.L).reduce((a, b) => a + b, 0); this.hero.setTier(n > 17 ? 3 : n > 10 ? 2 : n > 4 ? 1 : 0); p.inv = Math.max(p.inv, .8); this.ui.powers(this);
  }
  chest() { const n = Math.random() < .12 ? 5 : Math.random() < .35 ? 3 : 1, got = []; for (let i = 0; i < n; i++) { const c = this.choices().filter(c => c.t !== 'ult')[0]; if (!c) break; this.take(c); got.push(c); } const gold = Math.round(rnd(12, 24)) * n; this.coins += gold; this.ui.chest(got, gold); }

  /* ---------- the boss ---------- */
  bossParts(b) { const q = 1 - b.hp / b.max; while (b.broke < 3 && q > [.25, .5, .75][b.broke] && b.hp > 0) { const m = b.breakable[b.broke++]; if (m) m.visible = false; b.stunT = 2.6; b.s = 'stun'; b.k = 0; for (const z of b.zs || []) z.off = 1; b.zs = []; this.stop = .12; this.shake = 1; this.moodV = .9; sfx('cut'); this.fx.burst(b.x, 2, b.z, 40, GOLD, 12, .35); this.fx.blot(b.x, b.z, 7, '#2e0407'); this.ui.say(`You broke ${b.id === 'fox' || b.id === 'spider' ? 'her' : 'his'} ${b.d.part}`, 2); this.coins += 15; for (let i = 0; i < 10; i++) this.item('big', b.x + rnd(-3, 3), b.z + rnd(-3, 3), 4); if (b.broke === 2) b.ph = 2; if (b.broke === 3 && this.di === 3) b.ph = 3; if (b.broke === 1 || b.broke === 3) this.item('food', b.x + rnd(-3, 3), b.z + 3); } }
  zone(o) { o.t = 0; o.m = this.fx.zone(o.x, o.z, o); this.zones.push(o); if (o.b && this.boss) (this.boss.zs ||= []).push(o); return o; }
  shoot(x, z, a, v, d) { if (this.shots.length < 250) this.shots.push({ x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, a, d, t: 4.5 }); }
  bossMove(b, name) {
    const p = this.p, dx = p.x - b.x, dz = p.z - b.z, a = Math.atan2(dx, dz), q = Math.hypot(dx, dz), F = b.ph > 1 ? .8 : 1; b.f = a; b.last = name; b.zs = []; b.s = 'tell'; b.k = 0; b.act = null; const Z = o => this.zone({ d: b.dmg, b: 1, ...o });
    const boom = o => { this.fx.burst(o.x, .3, o.z, 16, '#0c0a0c', 9, .35); this.shake = Math.max(this.shake, .45); sfx('boom'); };
    if (name === 'charge') { const n = b.ph > 1 ? 3 : 1; b.chain = n; b.tl = .85 * F; const L = q + 6; Z({ x: b.x, z: b.z, ang: a, len: L, w: b.r * 1.9, dl: b.tl }); b.act = () => { b.dash = { a, L, v: 34, d: 0 }; sfx('dash'); }; b.al = L / 34 + .1; }
    if (name === 'slam') { b.tl = 1 * F; const x = p.x + p.vx * .25, z = p.z + p.vz * .25; Z({ x, z, r: 4.2, dl: b.tl + .28, fn: boom }); b.act = () => { b.jump = { x0: b.x, z0: b.z, x, z, t: 0 }; }; b.al = .4; if (b.ph > 1) b.after = () => { for (let i = 0; i < 14; i++) this.shoot(x, z, i / 14 * TAU, 8, b.dmg * .6); }; }
    if (name === 'sweep') { b.tl = 1.05 * F; Z({ x: b.x, z: b.z, r: 7, dl: b.tl, fn: o => { boom(o); this.fx.arc(b.x, b.z, a, { arc: TAU, r0: 2, r1: 7, col: '#efe7d3', d: .35 }); } }); b.al = .4; }
    if (name === 'fan') { b.tl = .7 * F; const v = b.ph > 1 ? 4 : 2; b.act = () => { for (let k = 0; k < v; k++) this.later.push([k * .28, () => { if (b.hp <= 0 || b.s === 'stun') return; const w = Math.atan2(p.x - b.x, p.z - b.z); for (let i = -3; i <= 3; i++) this.shoot(b.x, b.z, w + (i + (k % 2) * .5) * .21, 9.5, b.dmg * .6); sfx('swing'); }]); }; b.al = v * .28; }
    if (name === 'ring') { b.tl = .9 * F; const v = b.ph > 1 ? 4 : 2; b.act = () => { for (let k = 0; k < v; k++) this.later.push([k * .42, () => { if (b.hp <= 0 || b.s === 'stun') return; for (let i = 0; i < 20; i++) this.shoot(b.x, b.z, (i + k * .5) / 20 * TAU, 7, b.dmg * .6); sfx('boom'); }]); }; b.al = v * .42; }
    if (name === 'rain') { b.tl = .6 * F; const n = b.ph > 1 ? 12 : 7; for (let i = 0; i < n; i++) { const w = Math.random() * TAU, d = i ? rnd(1.5, 8) : 0; Z({ x: p.x + Math.sin(w) * d, z: p.z + Math.cos(w) * d, r: 2.1, dl: .95 + i * .13, b: 0, fn: o => { boom(o); if (b.id === 'skeleton' || b.id === 'fox') this.fx.bolt(o.x, o.z); } }); } b.al = .5; }
    if (name === 'cross') { b.tl = 1 * F; const n = b.ph > 1 ? 8 : 4, o = Math.random() * 3; for (let i = 0; i < n; i++) Z({ x: b.x, z: b.z, ang: o + i / n * TAU, len: 17, w: 2, dl: b.tl, fn: k => { this.fx.line(k.x, k.z, k.ang, 17, 2.2, { col: '#ff5a1f', d: .45 }); this.shake = .6; sfx('cut'); } }); b.al = .45; }
    if (name === 'summon') { b.tl = .8 * F; b.act = () => { const k = D.BOSSES[b.id].minion; for (let i = 0; i < (b.ph > 1 ? 10 : 6); i++) { const w = i / 6 * TAU; this.spawn(k, b.x + Math.sin(w) * 4, b.z + Math.cos(w) * 4); } sfx('roar'); }; b.al = .6; }
  }
  bossStep(b, dt) {
    const p = this.p; b.t += dt; b.fl = Math.max(0, b.fl - dt * 7); const dx = p.x - b.x, dz = p.z - b.z, q = Math.hypot(dx, dz) || 1; b.slowT -= dt; const slow = b.slowT > 0 ? .85 : 1; b.sp = 0;
    if (b.burn > 0) { b.burn -= dt; b.dot = (b.dot || 0) - dt; if (b.dot <= 0) { b.dot = .5; this.hurtFoe(b, b.burnD * .5, { src: 'dot' }); } } if (b.venT > 0) { b.venT -= dt; b.vd = (b.vd || 0) - dt; if (b.vd <= 0) { b.vd = .5; this.hurtFoe(b, b.ven * this.dmgBase() * .13, { src: 'dot' }); } }
    if (b.hp <= 0) return; if (b.stunT > 0) { b.stunT -= dt; b.dash = b.jump = null; b.y = 0; if (b.stunT <= 0) { b.s = 'walk'; b.cd = .5; } return; }
    if (b.dash) { const m = b.dash.v * dt; b.x += Math.sin(b.dash.a) * m; b.z += Math.cos(b.dash.a) * m; b.dash.d += m; this.fx.puff(b.x, .4, b.z, 0, 2, 0, '#0c0a0c', .7, .4, 0); if (b.dash.d >= b.dash.L) b.dash = null; }
    if (b.jump) { const j = b.jump; j.t += dt / .28; const k = Math.min(1, j.t); b.x = j.x0 + (j.x - j.x0) * k; b.z = j.z0 + (j.z - j.z0) * k; b.y = Math.sin(k * Math.PI) * 3.5; if (k >= 1) { b.jump = null; b.y = 0; b.after?.(); b.after = null; } }
    const R = Math.hypot(b.x, b.z); if (R > D.ARENA + 1) { b.x *= (D.ARENA + 1) / R; b.z *= (D.ARENA + 1) / R; }
    if (b.s === 'walk') { b.f += turn(b.f, Math.atan2(dx, dz)) * Math.min(1, dt * 6); if (q > b.r + 1.6) { const v = b.d.spd * this.df.spd * slow * (q > 12 ? 1.7 : 1); b.x += dx / q * v * dt; b.z += dz / q * v * dt; b.sp = 1; } b.cd -= dt; if (b.cd <= 0) { const m = b.d.moves.filter(m => m !== b.last && !(m === 'sweep' && q > 8)); this.bossMove(b, m[Math.random() * m.length | 0]); } }
    else if (b.s === 'tell') { b.k += dt / b.tl; if (b.k >= 1) { b.s = 'act'; b.k = 0; b.act?.(); } }
    else if (b.s === 'act') { b.k += dt / b.al; if (b.k >= 1) { if (b.last === 'charge' && --b.chain > 0) { const n = b.chain; this.bossMove(b, 'charge'); b.tl *= .7; b.zs[0].dl = b.tl; b.chain = n; } else { b.s = 'walk'; b.cd = (this.hunt ? 1.2 : 1.5) / (1 + (b.ph - 1) * .35) / this.df.spd; } } }
    if (q < b.r + .5 && !b.jump) this.hurt(b.dmg * .7, b);
  }
  bossDown(b) {
    b.hp = 0; this.won = true; this.state = 'win'; this.winT = 0; this.stop = .5; this.shake = 1.6; this.moodV = 1; sfx('cut'); sfx('roar'); setMusic('home'); this.zones = []; this.fx.zones.forEach(m => m.visible = false); this.shots = []; this.dragon = null; this.later = [];
    for (let i = 0; i < 7; i++) this.fx.line(b.x + rnd(-1, 1) - Math.sin(i) * 6, b.z + rnd(-1, 1) - Math.cos(i) * 6, i, 12, .9, { d: .9, delay: i * .07, y: 2 }); this.fx.burst(b.x, 2, b.z, 80, RED, 15, .4); for (let i = 0; i < 6; i++) this.fx.blot(b.x + rnd(-4, 4), b.z + rnd(-4, 4), rnd(4, 9), i % 2 ? '#2e0407' : '#0c0a0c'); for (const e of this.foes) { e.dead = true; this.corpses.push({ k: e.k, x: e.x, z: e.z, f: e.f, size: e.size, t: 0, vx: 0, vz: 0, d: 1 }); } this.foes = []; this.corpses = this.corpses.slice(-60); this.ui.bossIntro(b.d, false);
  }

  /* ---------- one slice of time ---------- */
  step(dt) {
    const p = this.p;
    for (const l of this.later) l[0] -= dt; const now = this.later.filter(l => l[0] <= 0); this.later = this.later.filter(l => l[0] > 0); now.forEach(l => l[1]());
    if (this.state === 'intro') { this.introT += dt; const b = this.boss; b.t += dt; if (this.introT > 2.7) { this.state = 'play'; p.inv = 1; this.ui.bossIntro(b.d, false); } return this.corpseStep(dt); }
    if (this.state === 'win') { this.winT += dt; for (const i of this.items) i.m = 1; this.itemStep(dt); this.corpseStep(dt); if (this.winT > 2.6 && !this.done) { this.done = 1; this.ui.result(this); } return; }
    if (this.state === 'dead') { this.deadT += dt; this.corpseStep(dt); if (this.deadT > 1.5 && !this.done) { this.done = 1; this.ui.result(this); } return; }
    if (this.state !== 'play') return; this.done = 0; this.time += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    for (const k of ['inv', 'toolT', 'ultT', 'bell', 'drum', 'moon', 'mirror', 'faceT']) if (p[k] > 0) p[k] -= dt; p.focus = Math.min(D.HERO.focus, p.focus + dt * 1.1);
    // move
    let ix = this.input.x, iz = this.input.z; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } const sp = D.HERO.speed * (1 + .08 * this.lvl('swift')); if (p.bell > 0) ix = iz = 0; const ox = p.x, oz = p.z;
    if (p.dashT > 0) { p.dashT -= dt; p.x += Math.sin(p.dash) * 32 * dt; p.z += Math.cos(p.dash) * 32 * dt; for (const e of this.targets()) if (!e.dead && !p.dhit.has(e) && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 1) { p.dhit.add(e); this.hurtFoe(e, this.dmgBase() * 1.6, { kb: 5, a: p.dash, col: '#9ad6ff' }); } } else { p.x += ix * sp * dt; p.z += iz * sp * dt; }
    const R = Math.hypot(p.x, p.z); if (R > D.ARENA) { p.x *= D.ARENA / R; p.z *= D.ARENA / R; } p.vx = dt ? (p.x - ox) / dt : 0; p.vz = dt ? (p.z - oz) / dt : 0; p.run = Math.min(1, il); if (il > .1 && !(p.faceT > 0)) p.f += turn(p.f, Math.atan2(ix, iz)) * Math.min(1, dt * 14);
    p.atkT -= dt * (1 + .1 * this.lvl('rhythm') + (this.grip === 'haste' ? .12 : 0)) * (p.drum > 0 ? 2 : 1); if (p.atkT <= 0 && p.bell <= 0) p.atkT = this.attack() ? this.st.every : .05;
    this.powers(dt); this.director(dt); if (this.state !== 'play') return;
    // enemies
    const F = this.foes;
    for (let i = 0; i < F.length; i++) {
      const e = F[i]; if (e.dead) continue; e.born += dt; e.fl = Math.max(0, e.fl - dt * 8); e.cd -= dt; const dx = p.x - e.x, dz = p.z - e.z, q = Math.hypot(dx, dz) || 1;
      if (q > 27 && !e.elite) { const a = Math.atan2(p.vx || rnd(-1, 1), p.vz || rnd(-1, 1)) + rnd(-1, 1), nx = p.x + Math.sin(a) * 18, nz = p.z + Math.cos(a) * 18; if (Math.hypot(nx, nz) < D.ARENA) { e.x = nx; e.z = nz; e.born = 0; continue; } }
      if (e.burn > 0) { e.burn -= dt; e.dot = (e.dot || .3) - dt; if (e.dot <= 0) { e.dot = .5; this.fx.puff(e.x, 1.2, e.z, rnd(-1, 1), 3, 0, '#ff7a2a', .3, .4, 0); this.hurtFoe(e, e.burnD * .5, { src: 'dot' }); if (e.dead) continue; } }
      if (e.venT > 0) { e.venT -= dt; e.vd = (e.vd || .5) - dt; if (e.vd <= 0) { e.vd = .5; this.fx.puff(e.x, 1.4, e.z, 0, 2, 0, '#7ed957', .25, .4, 0); this.hurtFoe(e, e.ven * this.dmgBase() * .13, { src: 'dot' }); if (e.dead) continue; } }
      e.x += e.kx * dt; e.z += e.kz * dt; const fr = Math.exp(-9 * dt); e.kx *= fr; e.kz *= fr; if (e.stun > 0) { e.stun -= dt; continue; } let v = e.spd; if (e.slowT > 0) { e.slowT -= dt; v *= 1 - e.slow; } else e.slow = 0; e.f = Math.atan2(dx, dz); let go = 1;
      if (e.tell > 0) { e.tell -= dt; go = 0; if (e.tell <= 0) { if (e.k === 'archer') this.shoot(e.x, e.z, e.f, 10, e.dmg); if (e.k === 'lantern') { e.dead = true; this.fx.burst(e.x, 1, e.z, 20, '#ff7a2a', 10, .35); sfx('boom'); this.item('gem', e.x, e.z, 2); for (const o of F) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.z - e.z) < 2.6) this.hurtFoe(o, 40 * this.stage.mult * this.df.hp, { src: 'dot' }); continue; } } }
      else if (e.k === 'archer') { if (q < 9.5) { go = q < 5 ? -.7 : 0; if (e.cd <= 0) { e.tell = .65; e.cd = 2.8; } } }
      else if (e.k === 'lantern') { if (q < 2) { e.tell = .75; this.zone({ x: e.x, z: e.z, r: 2.6, dl: .75, d: e.dmg, own: e }); } }
      else if (e.k === 'oni' || e.elite) { if (q < e.r + 2 && e.cd <= 0) { e.tell = .85; e.cd = 2.6; const r = e.elite ? 3.8 : 2.7; this.zone({ x: e.x + dx / q * 1.2, z: e.z + dz / q * 1.2, r, dl: .85, d: e.dmg, own: e, fn: o => { this.fx.burst(o.x, .2, o.z, 12, '#0c0a0c', 8, .3); this.shake = Math.max(this.shake, .3); sfx('boom'); } }); } }
      if (go) { let a = e.f; if (e.k === 'fox') a += Math.sin(this.time * 3 + e.ph) * .75; if (q > e.r + .35 || go < 0) { e.x += Math.sin(a) * v * go * dt; e.z += Math.cos(a) * v * go * dt; } e.ph += dt * v * 3.4; }
      if (q < e.r + .55 && e.cd <= 0 && e.k !== 'lantern' && e.k !== 'oni') { e.cd = .9; e.lunge = .25; this.hurt(e.dmg, e); if (this.state !== 'play') return; } if (e.lunge > 0) e.lunge -= dt;
      for (let j = i + 1; j < F.length; j++) { const o = F[j], ex = o.x - e.x; if (ex > 2 || ex < -2) continue; const ez = o.z - e.z, m = (e.r + o.r) * .92; if (ez > 2 || ez < -2) continue; const s = ex * ex + ez * ez; if (s < m * m && s > 1e-4) { const d = Math.sqrt(s), k = (m - d) / d * .5 * Math.min(1, dt * 14), w = o.r > e.r * 1.4 ? 0 : 1; e.x -= ex * k; e.z -= ez * k; o.x += ex * k * w; o.z += ez * k * w; } }
    }
    if (this.boss) this.bossStep(this.boss, dt); if (this.state !== 'play') return;
    for (const a of this.allies) { const b = this.boss; if (!b || b.hp <= 0) { a.sp = 0; continue; } const w = Math.atan2(a.x - b.x, a.z - b.z) + a.a * dt * .5, R = b.r + (a.st === 'spear' ? 3.4 : 2.2), tx = b.x + Math.sin(w) * R, tz = b.z + Math.cos(w) * R, d = Math.hypot(tx - a.x, tz - a.z); const m = Math.min(d, 6.4 * dt); if (d > .01) { a.x += (tx - a.x) / d * m; a.z += (tz - a.z) / d * m; } a.sp = d > .4 ? 1 : .25; a.f = Math.atan2(b.x - a.x, b.z - a.z); a.cd -= dt; if (a.cd <= 0 && d < 2) { a.cd = a.st === 'spear' ? .7 : 1.1; a.rig.attack(a.n = -(a.n || 1)); if (a.st === 'spear') this.fx.line(a.x, a.z, a.f, 5, .7, { col: '#58b6ff', d: .2 }); else this.fx.arc(a.x, a.z, a.f, { arc: 2.6, r0: 1.2, r1: 3.8, col: '#ffb02e', dir: a.n }); this.hurtFoe(b, this.dmgBase() * (a.st === 'spear' ? .8 : 1.2), { src: 'ally', col: '#bcd8f0' }); } }
    // enemy shots, your shots, warnings
    this.shots = this.shots.filter(s => { s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < .62) { this.hurt(s.d); return false; } return s.t > 0 && d < 34; }); if (this.state !== 'play') return;
    this.stars = this.stars.filter(s => { s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; for (const e of this.targets()) if (!e.dead && !s.hit.has(e) && Math.hypot(e.x - s.x, e.z - s.z) < e.r + s.r) { s.hit.add(e); this.hurtFoe(e, s.d, { kb: 2.5, a: Math.atan2(s.vx, s.vz), src: 'star', col: s.k === 'wind' ? '#a8f0dc' : '#fff' }); if (--s.pierce < 0) return false; } return s.t > 0; });
    this.zones = this.zones.filter(z => { z.t += dt; const off = z.off || z.own?.dead && z.t < z.dl - .05; if (off) { if (z.m) z.m.visible = false; return false; } if (z.m) z.m.material.uniforms.uP.value = Math.min(1, z.t / z.dl); if (z.t < z.dl) return true; if (z.m) z.m.visible = false; const dx = p.x - z.x, dz = p.z - z.z; if (z.len ? (() => { const s = Math.sin(z.ang), c = Math.cos(z.ang), al = dx * s + dz * c; return al > -.3 && al < z.len && Math.abs(dx * c - dz * s) < z.w / 2 + .25; })() : Math.hypot(dx, dz) < z.r + .25) this.hurt(z.d, z.own); z.fn?.(z); return false; });
    if (this.dragon) { const g = this.dragon; g.t += dt; const s = g.t * 21, w = Math.sin(g.t * 4.4) * 3.6; g.hx = g.x + Math.sin(g.a) * s + Math.cos(g.a) * w; g.hz = g.z + Math.cos(g.a) * s - Math.sin(g.a) * w; { const y = 1.7 + Math.sin(g.t * 6), o = g.path[0] || [g.hx, y, g.hz], m = Math.max(1, Math.ceil(Math.hypot(g.hx - o[0], g.hz - o[2]) / .36)); for (let i = 1; i <= m; i++) g.path.unshift([o[0] + (g.hx - o[0]) * i / m, o[1] + (y - o[1]) * i / m, o[2] + (g.hz - o[2]) * i / m]); } for (let i = 0; i < g.path.length; i += 4) { const [x, , z] = g.path[i]; for (const e of this.targets()) if (!e.dead && Math.hypot(e.x - x, e.z - z) < e.r + 1.9 && (g.hit.get(e) || 0) < g.t) { g.hit.set(e, g.t + .3); this.hurtFoe(e, g.B * 3, { kb: 9, a: g.a + (Math.random() < .5 ? 1.5 : -1.5), src: 'ult', col: '#7ff0d0' }); } } if (g.path.length > 110) g.path.length = 110; if (Math.random() < .6) this.fx.blot(g.hx, g.hz, rnd(1.5, 3)); this.shake = Math.max(this.shake, .25); if (g.t > 2.6) this.dragon = null; }
    this.itemStep(dt); this.corpseStep(dt); this.foes = this.foes.filter(e => !e.dead); if (p.pend > 0 && !this.aiming && this.state === 'play') { p.pend--; this.ui.levelUp(this); }
  }
  itemStep(dt) { const p = this.p, R = D.HERO.pickup * (1 + .35 * this.lvl('lure')); this.items = this.items.filter(i => { i.t += dt; const dx = p.x - i.x, dz = p.z - i.z, d = Math.hypot(dx, dz); if (d < R) i.m = Math.max(i.m, .01); if (i.m && i.k !== 'chest') { i.m += dt; const v = Math.min(d, (4 + i.m * 34) * dt); if (d > .01) { i.x += dx / d * v; i.z += dz / d * v; } } if (d > (i.k === 'chest' ? 1.4 : .6)) return true; if (i.k === 'gem' || i.k === 'big') { this.gs = performance.now() - (this.gt || 0) < 500 ? (this.gs || 0) + 1 : 0; this.gt = performance.now(); sfx('gem', this.gs); if (this.state === 'play') this.gain(i.v); } if (i.k === 'coin') { this.coins += i.v; sfx('gem', 12); } if (i.k === 'food') { this.heal(p.max * .25); this.nums.push({ x: p.x, y: 2.6, z: p.z, s: '+' + Math.round(p.max * .25), t: 0, c: true, col: '#7ee08a' }); sfx('level'); } if (i.k === 'chest') { if (this.state === 'play') this.chest(); } return false; }); }
  corpseStep(dt) { this.corpses = this.corpses.filter(c => { c.t += dt; c.x += c.vx * dt; c.z += c.vz * dt; return c.t < c.d; }); }

  /* ---------- a frame ---------- */
  frame(real, paused) {
    this.real = real; const run = this.mode === 'run'; let dt = 0;
    if (run && !paused) {
      if (this.stop > 0) this.stop -= real; else { let ts = 1; if (this.aiming) { this.aiming.t += real; ts = .06; if (this.aiming.t > 3.4) this.slash(); } if (this.state === 'dead') ts = .35; if (this.state === 'win') ts = this.winT < .5 ? .25 : 1; this.warm = Math.max(0, this.warm - real); dt = Math.min(real, .05) * ts; this.step(dt); }
      this.shake = Math.max(0, this.shake - real * 2.6); if (!(this.stop > 0)) this.moodV = Math.max(this.p.moon > 0 ? .55 : this.aiming ? Math.min(.85, this.moodV + real * 5) : 0, this.moodV - real * 2.4); this.fx.mood(this.moodV);
    }
    if (!paused) this.draw(run ? dt : real, real); if (run) this.ui.hud(this);
    if (!paused && document.visibilityState === 'visible') { this.slowFrames = real > .027 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - .4); if (this.slowFrames > 60 && (this.level > 0 || this.quality > .6)) { if (this.level > 0) this.level--; else this.quality -= .15; this.slowFrames = 0; this.resize(); } } // give up shadows and resolution before frames
  }
  draw(dt, real) {
    const H = this.hero, c = this.cam, tall = this.H > this.W, run = this.mode === 'run', sh = [], tgt = this.v3;
    for (const k in this.foeC) this.foeC[k].begin(); for (const k in this.drop) this.drop[k].begin(); for (const k of ['shotC', 'starC', 'fireC', 'twistC', 'dragC', 'dragH']) this[k].begin();
    if (!run) {
      H.animate(real, 0, 'home'); H.root.rotation.y = .35 + Math.sin(performance.now() / 2600) * .08; sh.push([0, 0, .65]); tgt.set(0, 0, 0); this.fx.world.uni.uP.value.copy(tgt); this.fx.aura.visible = false; const k = this.snap ? 1 : 1 - Math.exp(-real * 2.6), sway = Math.sin(performance.now() / 5200) * .35;
      const wide = this.W > 860; this.camP.lerp(tgt.set((wide ? 1.2 : -.5) + sway, wide ? 1.15 : .95, wide ? 5.8 : tall ? 9.2 : 6.4), k); this.camL.lerp(tgt.set(wide ? 1.35 : 0, wide ? 1.4 : tall ? -.1 : .9, 0), k); this.snap = 0; this.fx.span = [34, 58, 8]; this.fx.update(real, c, _z);
    } else {
      const p = this.p, moving = this.state === 'play' ? p.run : 0; H.root.position.set(p.x, 0, p.z); H.root.rotation.y = p.f; H.fx.y = Math.max(0, H.fx.y - real * 6); if (p.bell > 0) H.fx.y = -.8; else if (H.fx.y < 0) H.fx.y = 0;
      if (this.aiming) { const d = this.aiming.dir ?? (this.aiming.auto = this.autoDir()); p.f += turn(p.f, d) * Math.min(1, real * 14); }
      H.animate(this.aiming ? real : dt, moving, this.state === 'dead' ? 'dead' : this.aiming ? 'aim' : p.dashT > 0 ? 'dash' : p.bell > 0 ? 'pray' : '', this.state === 'dead' ? this.deadT * 1.3 : 1 - p.dashT / .2); const au = this.fx.aura, fk = p.focus / D.HERO.focus; au.visible = this.state === 'play'; au.position.set(p.x, .05, p.z); au.rotation.y = p.f; au.scale.setScalar(2.9); au.material.uniforms.uT.value += real; au.material.uniforms.uF.value = fk >= 1 ? .8 + Math.sin(this.time * 7) * .3 : 0; au.material.uniforms.uC.value.set(fk >= 1 ? '#ff3a30' : '#ffe2b0'); this.fx.world.uni.uP.value.set(p.x, 0, p.z); H.scarf.visible = H.root.visible = this.state !== 'play' || !(p.inv > 0 && p.inv < .5 && Math.sin(this.time * 40) > .4); sh.push([p.x, p.z, .65]);
      if (p.moon > 0 && Math.random() < .5) this.fx.puff(p.x + rnd(-.6, .6), .2, p.z + rnd(-.6, .6), 0, 4, 0, '#ff3346', .3, .5, 0);
      for (const a of this.allies) { a.rig.root.position.set(a.x, 0, a.z); a.rig.root.rotation.y = a.f ?? Math.PI; a.rig.animate(dt, a.sp || 0); sh.push([a.x, a.z, .65]); }
      const cx = this.camL.x, cz = this.camL.z, vx = tall ? 11 : 24, F = this.foeC;
      for (const e of this.foes) {
        const t = e.tell > 0 ? e.tell : 0; if (e.sw > 0) e.sw -= dt; if (!t && e.pt > 0) e.sw = .42; e.pt = t; sh.push([e.x, e.z, e.r * 1.2]); if (Math.abs(e.x - cx) > vx || e.z - cz > 17 || e.z - cz < -28) continue;
        const s = e.size * 1.08, gone = Math.max(0, 1 - e.born * 1.7), fl = e.stun > 0 ? -.75 : e.slowT > 0 && e.slow > .2 ? -.35 : t ? (Math.sin(t * 30) > 0 ? .5 : 0) : Math.max(e.fl, e.elite ? .14 : 0), lu = e.lunge > 0 ? e.lunge * 2 : 0, x = e.x + Math.sin(e.f) * lu, z = e.z + Math.cos(e.f) * lu;
        if (e.k === 'fox' || e.k === 'lantern') { const fox = e.k === 'fox'; F[e.k].add(x, fox ? Math.abs(Math.sin(e.ph)) * .12 : .2 + Math.abs(Math.sin(e.ph)) * .35, z, e.f, s * (t && !fox ? 1.15 + Math.sin(t * 40) * .12 : 1), e.ph, fl, 0, gone, fox ? Math.sin(e.ph) * .1 : .1); continue; }
        const gh = e.k === 'ghost'; let a = gh ? at('float', this.time * .6 + e.ph * .02) : at(e.k === 'oni' ? 'walk' : 'run', e.ph * .145), b = a, up = 0, low = 0;
        if (e.stun > 0) { b = at('hit', .4); up = low = 1; } else if (t) { b = e.k === 'archer' ? at('shoot', .35) : at('chop', (1 - t / .85) * .4); up = 1; low = e.k === 'archer' ? 0 : .8; if (e.k === 'archer') a = at('rest', this.time); } else if (e.sw > 0) { b = e.k === 'archer' ? at('shoot', .8) : at('chop', .4 + (1 - e.sw / .42) * .32); up = Math.min(1, e.sw * 8); low = up * .7; } else if (e.lunge > 0) { b = at(gh ? 'cast' : 'cut1', .3 + (1 - e.lunge / .25) * .4); up = 1; } else if (e.fl > 0) { b = at('hit', .3); up = e.fl * .7; }
        F[e.k].add(x, gh ? .28 + Math.sin(this.time * 3 + e.ph) * .13 : 0, z, e.f, s, a, b, up, low, fl, 0, gone, gh ? .16 : 0);
      }
      for (const q of this.corpses) { const k = q.t / q.d, o = k * 1.15, B = q.k === 'fox' || q.k === 'lantern', w = at('hit', k * .5); for (const s of [1, -1]) { const x = q.x + Math.cos(q.f) * s * -o * .6, y = s > 0 ? Math.max(0, .55 * Math.sin(k * 3)) * q.size : -.02, z = q.z - Math.sin(q.f) * s * -o * .6, g = Math.max(0, k * 1.5 - .5), rx = s > 0 ? -k * 1.1 : k * .4, rz = s * k * .8, c = s * (B ? 1 : 1); if (B) F[q.k].add(x, y, z, q.f, q.size * 1.08, 1, k < .15 ? 1 : 0, c, g, rx, rz); else F[q.k].add(x, y, z, q.f, q.size * 1.08, w, w, 0, 0, k < .15 ? 1 : 0, c, g, rx, rz); } }
      for (const i of this.items) if (Math.abs(i.x - p.x) < 24 && Math.abs(i.z - p.z) < 26) this.drop[i.k].add(i.x, i.k === 'chest' ? 0 : .12 + Math.sin(i.t * 3) * .1, i.z, i.k === 'chest' ? 0 : i.t * 2, i.k === 'chest' ? 1.15 + Math.sin(i.t * 5) * .05 : 1);
      for (const s of this.shots) this.shotC.add(s.x, .95, s.z, s.a, 1.05); for (const s of this.stars) if (s.k === 'star') this.starC.add(s.x, 1, s.z, this.time * 24, 1); if (p.orb) for (let i = 0; i < p.orb.n; i++) { const a = this.time * 2.7 + i / p.orb.n * TAU; this.fireC.add(p.x + Math.sin(a) * p.orb.R, .9 + Math.sin(a * 3) * .15, p.z + Math.cos(a) * p.orb.R, a + 1.57, p.evo.nine ? 1.5 : 1); } for (const w of this.twists) this.twistC.add(w.x, 0, w.z, this.time * 13, 1.05);
      if (this.dragon?.path.length) { const P = this.dragon.path, [x, y, z] = P[0], [x1, , z1] = P[Math.min(3, P.length - 1)]; this.dragH.add(x, y, z, Math.atan2(x - x1, z - z1), 1.45); for (let i = 0; i < 32; i++) { const q = P[(i + 1) * 2]; if (!q) break; const o = P[i * 2]; this.dragC.add(q[0], q[1], q[2], Math.atan2(o[0] - q[0], o[2] - q[2]), 1.2 * (1 - i / 38) * (i < 3 ? .8 + i * .07 : 1)); } }
      const b = this.boss; if (b) { const rise = this.state === 'intro' ? Math.min(1, this.introT / 1.1) : 1; b.root.position.set(b.x, b.y - (1 - rise) * 6, b.z); b.root.rotation.y = b.f; b.fx.y = b.hp > 0 ? b.fl * .32 : 0; if (b.hp <= 0) { b.fx.w = Math.min(1, this.winT / 1.6); b.root.visible = b.fx.w < 1; if (b.rig.scarf) b.rig.scarf.visible = b.root.visible; } b.pose(b.t, this.state === 'intro' ? (this.introT > 1.1 && this.introT < 2.2 ? 'tell' : 'walk') : b.s, Math.min(1, this.state === 'intro' ? (this.introT - 1.1) * 2 : b.k), dt, b.sp); if (b.root.visible) sh.push([b.x, b.z, b.r * 1.25 * rise]); if (this.state === 'intro' && this.introT < 1.1) { this.shake = .5; this.fx.burst(b.x + rnd(-2, 2), .2, b.z + rnd(-2, 2), 2, '#0c0a0c', 6, .4); } }
      if (p.frost) { this.frostM ||= (() => { const m = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#4aa8e0', transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending })); this.scene.add(m); return m; })(); this.frostM.position.set(p.x, .045, p.z); this.frostM.scale.setScalar(p.frost); }
      let D0 = tall ? 25 : 20, k = 1 - Math.exp(-real * 7); if (this.state === 'intro') { const m = Math.min(1, this.introT / .8) * (this.introT > 2.2 ? Math.max(0, 1 - (this.introT - 2.2) * 2) : 1); this.camP.lerp(tgt.set(b.x * m + p.x * (1 - m), 4.5 + (1 - m) * 12, (b.z + (tall ? 17 : 13)) * m + (p.z + 12) * (1 - m)), k); this.camL.lerp(tgt.set(b.x * m + p.x * (1 - m), 3 * m, b.z * m + p.z * (1 - m)), k); }
      else { let x = p.x, z = p.z; if (b && b.hp > 0) { x += clamp((b.x - p.x) * .28, -3, 3); z += clamp((b.z - p.z) * .28, -3.5, 3.5); D0 *= 1.12; } if (this.state === 'win') { x = b.x; z = b.z; D0 *= .62; } if (this.aiming) D0 *= .9; k = this.warm > 0 ? 1 - Math.exp(-real * 3.5) : k; this.camP.lerp(tgt.set(x, D0 * .77, z + D0 * .62), k); this.camL.lerp(tgt.set(x, .6, z - .6), k); }
      this.fx.span = this.state === 'intro' || this.state === 'win' ? [32, 46, 18] : tall ? [15, 27, 13] : [27, 27, 12]; this.fx.update(dt, c, this.camL);
    }
    if (this.frostM) this.frostM.visible = run && this.p.frost > 0; for (const k in this.foeC) this.foeC[k].end(); for (const k in this.drop) this.drop[k].end(); for (const k of ['shotC', 'starC', 'fireC', 'twistC', 'dragC', 'dragH']) this[k].end(); if (!this.level) this.fx.shadows(sh);
    this.scene.fog.density = this.stage.look.thick * (run && this.state !== 'intro' ? .5 : 1); const s = this.still ? 0 : this.shake * .32; c.position.copy(this.camP); c.position.x += rnd(-s, s); c.position.y += rnd(-s, s); c.lookAt(this.camL); const W = this.fx.world; W.back.position.set(c.position.x * .85, 0, run ? c.position.z - 8 : 0); W.back.visible = !run || this.state === 'intro';
    // the sun's shadow window follows the fight, moving in whole texels so edges don't crawl
    const f = run ? this.camL : _z, S = this.sun, q = 38 / S.shadow.mapSize.x; S.target.position.set(Math.round(f.x / q) * q, 0, Math.round((f.z - 3) / q) * q); S.position.copy(S.target.position).addScaledVector(this.sunDir, 36); const pl = this.hero.root.position; this.fx.lamp.position.set(pl.x + .6, 2.6, pl.z + 1.2); this.fx.lamp.intensity = this.stage.look.lamp;
    const u = this.post.out.uniforms, p = this.p; u.k.value = run ? Math.min(1, this.moodV) : 0; u.hit.value = run && !this.still ? Math.min(1, this.shake) : 0; u.low.value = run && this.state === 'play' && p.hp / p.max < .3 ? .75 + Math.sin(performance.now() / 180) * .25 : 0; u.time.value = Math.random() * 99; this.r.info.reset(); this.post.render(this.scene, c); this.overlay(real);
  }
  px(x, y, z) { const v = this.v3.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H, v.z]; }
  overlay(real) {
    const g = this.g2, d = this.od; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.W, this.H); if (this.mode !== 'run') return; const p = this.p; g.textAlign = 'center'; g.lineJoin = 'round'; g.textBaseline = 'middle';
    if (this.state === 'play') { // health bar with a tick every 25, so damage reads at a glance
      const [x, y] = this.px(p.x, 3.05, p.z), w = 70, h = 7; g.fillStyle = '#120d0c'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 9, 3); g.fill(); this.hpS = this.hpS === undefined ? p.hp : this.hpS + (p.hp - this.hpS) * Math.min(1, real * 5); g.fillStyle = '#f7e6c0'; g.fillRect(x - w / 2, y, w * clamp(this.hpS / p.max, 0, 1), h); g.fillStyle = p.hp / p.max < .3 ? '#e8303a' : '#4fbf67'; g.fillRect(x - w / 2, y, w * p.hp / p.max, h); g.fillStyle = '#120d0c'; for (let q = 25; q < p.max; q += 25) g.fillRect(x - w / 2 + w * q / p.max, y, 1, h * .6); g.fillStyle = p.focus >= D.HERO.focus ? '#ff4a50' : '#c9a24a'; g.fillRect(x - w / 2, y + h + 2, w * p.focus / D.HERO.focus, 4);
      for (const e of this.foes) if (e.elite) { const [x, y] = this.px(e.x, 2.35 * e.size, e.z); g.fillStyle = '#120d0c'; g.fillRect(x - 32, y - 1, 64, 8); g.fillStyle = '#e0ab45'; g.fillRect(x - 31, y, 62 * e.hp / e.max, 6); }
      for (const t of [...this.foes.filter(e => e.elite), ...this.items.filter(i => i.k === 'chest'), ...(this.boss?.hp > 0 ? [this.boss] : [])]) { const [x, y] = this.px(t.x, 1, t.z); if (x > 10 && x < this.W - 10 && y > 60 && y < this.H - 10) continue; const a = Math.atan2(t.z - p.z, t.x - p.x), R = Math.min(this.W, this.H) * .4; g.save(); g.translate(this.W / 2 + Math.cos(a) * R, this.H / 2 + Math.sin(a) * R); g.rotate(a); g.fillStyle = t.k === 'chest' ? '#e0ab45' : '#d3222a'; g.strokeStyle = '#120d0c'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, 10); g.lineTo(-3, 0); g.lineTo(-8, -10); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    }
    if (this.aiming) { // aim line and the closing ring
      const A = this.aiming, a = A.dir ?? A.auto ?? p.f, L = this.slashLen(), [x, y] = this.px(p.x, 1, p.z), ok = this.isPerfect(A.t), s = Math.sin(a), c = Math.cos(a), w = 1.7; const q = [[-w, 0], [-w * .8, L], [0, L + 1.6], [w * .8, L], [w, 0]].map(([u, v]) => this.px(p.x + s * v + c * u, .1, p.z + c * v - s * u)); g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); const [ex, ey] = this.px(p.x + s * (L + 1.6), .1, p.z + c * (L + 1.6)), gr = g.createLinearGradient(x, y, ex, ey), cl = ok ? '255,250,235' : '255,52,48'; gr.addColorStop(.08, `rgba(${cl},0)`); gr.addColorStop(.75, `rgba(${cl},.42)`); gr.addColorStop(1, `rgba(${cl},.9)`); g.fillStyle = gr; g.fill(); g.strokeStyle = gr; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(x, y, 34, 0, TAU); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(); g.beginPath(); g.arc(x, y, 20 + this.ringAt(A.t) * 62, 0, TAU); g.lineWidth = ok ? 7 : 4; g.strokeStyle = ok ? '#fff' : '#ff4a50'; g.stroke(); }
    for (const n of this.nums) { n.t += real; const k = n.t / .75; if (k > 1) continue; const [x, y, z] = this.px(n.x, n.y + k * 1.1, n.z); if (z > 1) continue; const pop = n.t < .1 ? .6 + n.t * 9 : 1.5 - Math.min(.5, (n.t - .1) * 3); g.globalAlpha = Math.min(1, (1 - k) * 2.5); g.font = `900 ${(n.c ? 23 : 15) * pop}px Zen, sans-serif`; g.lineWidth = n.c ? 5 : 3.5; g.strokeStyle = '#120d0c'; g.strokeText(n.s, x, y); g.fillStyle = n.col; g.fillText(n.s, x, y); } g.globalAlpha = 1; this.nums = this.nums.filter(n => n.t < .75);
  }
}
const _z = new T.Vector3();
