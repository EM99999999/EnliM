// Loaded before the drawing code: everybody gets the detailed face, and thought bubbles can be left out of a shot.
(function () {
  const plain = Models.person; Models.person = (look, fine) => { const g = plain(look, window.CLOSE !== false || fine); if (look.act) g.userData.act = look.act; return g; }; // act = a pose made for the film
  const Sprite = THREE.Sprite; THREE.Sprite = class extends Sprite { constructor(m) { super(m); this.layers.set(1); } };
  // At the big moments everybody jumps on the beat. window.HOP = how hard, 0 to 1.
  const pose = Models.pose; Models.pose = (g, mode, ph, id, hold) => {
    pose(g, mode, ph, id, hold); const k = window.HOP || 0, u = g.userData; if (u.act) return u.act(u.bones, ph, u.h0); if (!k || mode !== 'dance') return;
    const B = u.bones, i = id * 7 % 10, air = Math.abs(Math.sin(ph)), land = Math.pow(1 - air, 1.6), knee = .1 + .42 * land * k, side = Math.sin(ph + id), wild = i < 7;
    B[0].position.y = u.h0.y - .7 * (1 - Math.cos(knee)) + (.1 + i * .008) * k * air; B[0].position.x = u.h0.x + side * .02; for (const [t, q] of [[7, 8], [9, 10]]) { B[t].rotation.set(-knee, 0, (t === 7 ? -1 : 1) * .05); B[q].rotation.set(knee * 2, 0, 0); }
    B[1].rotation.set(.03 + .08 * land, side * .12, 0); B[2].rotation.set(-.12 + .16 * land, side * .1, 0);
    if (wild) { const out = .16 + (i % 4) * .09, pump = .34 * land; for (const [a, f, q] of [[3, 4, -1], [5, 6, 1]]) { if (i === 5 && q < 0) { B[a].rotation.set(-.5, 0, -.3); B[f].rotation.set(-1.7, 0, 0); continue; } B[a].rotation.set(-2.72 + pump + (i % 3) * .1, 0, q * out); B[f].rotation.set(-.22 - pump * 1.4, 0, 0); } }
  };
  // In the close-up of the champagne tower the glasses are made of real glass, see props.js
  const cyl = Models.Builder.prototype.cyl; Models.Builder.prototype.cyl = function (a, b, h, x, y, z, c, ...o) { return window.NOGLASS && (c === '#f0b04a' || c === '#d8b070') ? this : cyl.call(this, a, b, h, x, y, z, c, ...o); };
  // The same film every time
  let q = 20101; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; window.reseed = n => { q = n; };
})();
