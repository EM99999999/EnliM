// Where the camera stands during a fight: high above, low behind you, or straight from the top. Whatever has to know what you can see asks here.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export class Eye {
  constructor(g) { this.g = g; this.reset(); }
  // x, z: the spot it is about. yaw: 0 looks away from you, like a map. back, up: where it stands. ahead, look: the point it looks at. low: 0 like a map, 1 with the sky in the picture
  reset() { Object.assign(this, { x: 0, z: 0, yaw: 0, back: 10, up: 5, ahead: 0, look: 1, fov: 0, low: 0, s: 0, c: 1, held: 0, name: '', since: 9, calm: 18 }); }
  // goes on from wherever the camera is now
  from(P, L) { this.x = L.x; this.z = L.z; this.yaw = Math.atan2(P.x - L.x, P.z - L.z); this.back = Math.hypot(P.x - L.x, P.z - L.z); this.up = P.y; this.ahead = 0; this.look = L.y; }
  // turned by a finger, in radians
  drag(a) { if (this.name !== 'close') return; this.yaw += a; this.held = 1.6; const F = this.g.fight; if (F && !this.rival()) F.did.turn = 1; }
  // who the camera keeps in sight while it is low
  rival() { const g = this.g, b = g.boss; return b && b.hp > 0 ? b : g.duel && !g.duel.dead ? g.duel : null; }
  want() {
    const g = this.g, F = g.fight, cine = F?.cine; if (cine) return 'cine'; if (g.state === 'win') return g.stage.hand && g.set.close ? 'last' : 'high';
    if (g.set.close && g.stage.hand && (this.rival() || g.time < this.calm)) return 'close'; return g.set.view;
  }
  step(real) {
    const g = this.g, p = g.p, b = g.boss, set = g.set, tall = g.H > g.W, name = this.want(), far = set.far, foe = name === 'close' ? this.rival() : null; if (name !== this.name) { this.name = name; this.since = 0; } this.since += real; if (this.held > 0) this.held -= real;
    let x = p.x, z = p.z, yaw = 0, D0 = (tall ? 25 : g.H < 520 ? 16.5 : 20), back, up, ahead = .6, look = .6, fov = tall ? 46 : 40, low = 0, v = 7, vy = 7;
    if (name === 'cine' || name === 'last') {
      const C = name === 'cine' ? g.fight.cine : null, e = C ? C.e : b, a = C ? C.a : Math.atan2(b.x - p.x, b.z - p.z), k = C ? C.t / C.T : Math.min(1, g.winT / 3), side = C ? C.side : 1, big = e.boss ? 1 : 0; low = 1; v = this.since < .5 ? 11 : 6; vy = C ? 13 : 3; this.held = 0;
      x = (p.x + e.x) / 2; z = (p.z + e.z) / 2; yaw = a + Math.PI + side * (tall ? .62 : 1.05) * (1 + k * .35); back = (tall ? 6 : 5.2) + big * 1.7 - k * .7; up = 1.55 + big * .4 + k * .35; ahead = 0; look = 1.35 + big * .35; fov = tall ? 50 : 40;
      if (!C) { x = p.x; z = p.z; back = 5.6 + k; yaw = a + .5 + k * .6; up = 1.5 + k * .5; look = 1.5; v = 4; }
    } else if (name === 'close') {
      low = 1; const m = Math.hypot(p.vx, p.vz), busy = g.near(p.x, p.z, 9, 8).length > 6 ? 1 : 0; yaw = this.yaw; fov = tall ? 60 : 47; v = this.since < 1 ? 3.6 : 9; back = (tall ? 7 : 6) * far + busy * .9; up = (tall ? 3.9 : 3) * far + busy * .8; ahead = tall ? 4.4 : 4; look = tall ? 1.05 : 1.3;
      if (foe) { const q = Math.hypot(foe.x - p.x, foe.z - p.z), side = foe.boss ? .8 : 1.25, a = Math.atan2(foe.x - p.x, foe.z - p.z) + Math.PI + clamp(side / Math.max(1, q), .08, .46); if (q > .8 && !(this.held > 0)) yaw = this.yaw + turn(this.yaw, a); x += Math.cos(this.yaw) * side * .42; z -= Math.sin(this.yaw) * side * .42; vy = this.since < 1 ? 3 : 2.6; const w = clamp((q - 3) / 9, 0, 1), T1 = foe.boss ? 1 : 0; back += w * 1.6 + T1 * .5; up += w * 1.1 + T1 * .3; ahead = clamp(q * .5, 1.6, 6); look = 1.15 + T1 * .35; }
      else if (!(this.held > 0)) { const F = g.fight, e = F?.act?.k === 'cut' && F.act.e; if (m > 1.2 && !e) yaw = this.yaw + Math.sin(turn(this.yaw, Math.atan2(p.vx, p.vz) + Math.PI)) * .55; else if (e) yaw = this.yaw + turn(this.yaw, Math.atan2(e.x - p.x, e.z - p.z) + Math.PI) * .3; vy = 2.2; }
      if (g.aiming) { up += 2.6; back += 1.6; ahead += 1.4; }
    } else {
      if (b && b.hp > 0) { x += clamp((b.x - p.x) * .28, -3, 3); z += clamp((b.z - p.z) * .28, -3.5, 3.5); D0 *= 1.12; } if (g.state === 'win') { x = b.x; z = b.z; D0 *= .62; } if (g.aiming) D0 *= .9; D0 *= far; if (g.warm > 0) v = 3.5; if (this.since < 1.2 && this.low > .02) v = vy = 4.5;
      const top = name === 'top'; back = D0 * (top ? .1 : .62); up = D0 * (top ? .98 : .77); if (top) ahead = 0;
    }
    const k = 1 - Math.exp(-real * v), mix = (n, to, q = k) => { this[n] += (to - this[n]) * q; }; if (!this.fov) this.fov = fov; mix('x', x); mix('z', z); mix('back', back); mix('up', up); mix('ahead', ahead); mix('look', look); mix('low', low); mix('fov', fov); this.yaw += turn(this.yaw, yaw) * (1 - Math.exp(-real * vy)); if (this.low < .004) this.low = 0;
    this.s = Math.sin(this.yaw); this.c = Math.cos(this.yaw); g.camP.set(this.x + this.s * this.back, this.up, this.z + this.c * this.back); g.camL.set(this.x - this.s * this.ahead, this.look, this.z - this.c * this.ahead);
    // a hard blow pushes the camera a little way in and it swings back
    g.jolt = Math.max(0, (g.jolt || 0) - real * 1.6); const lens = this.fov - (g.jolt || 0) * 5; if (Math.abs(lens - g.fov) > .02) g.lensOf(lens); g.yaw = this.yaw;
  }
  // the camera is at yaw 0 and looks from above, as on every map with the high view
  get flat() { return this.low < .02 && Math.abs(this.yaw) < .01; }
  // is this place in the picture? r: how much room to leave around it. Only for the low views
  sees(x, z, r = 2, far = 60) { const P = this.g.camP, dx = x - P.x, dz = z - P.z, a = -(dx * this.s + dz * this.c); return a > -r - 1 && a < far && Math.abs(dx * this.c - dz * this.s) < r + 1.5 + Math.max(0, a) * this.half; }
  // does something stand between the camera and you? dx, dz: seen from you. w: how wide it is. mid: how much of the picture around you it must leave free, 0 to 1
  blocks(dx, dz, w = .5, deep = .5, mid = 0) { const a = dx * this.s + dz * this.c; return a > deep && a < this.back + w + 1.5 && Math.abs(dx * this.c - dz * this.s) < w + .25 + a * .06 + (mid && a > 1.5 ? mid * this.half * Math.max(0, this.back - a) : 0); }
  get half() { return Math.tan(this.fov * Math.PI / 360) * this.g.W / this.g.H * (1.06 + 2 * Math.abs(this.g.off?.[0] || 0) / this.g.W); }
  // a place seen from the player, turned the way the picture is turned: [to the right, down]
  flatOf(dx, dz) { const y = this.g.yaw, s = Math.sin(y), c = Math.cos(y); return [dx * c - dz * s, dx * s + dz * c]; }
}
