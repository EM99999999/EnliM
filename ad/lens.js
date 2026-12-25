// Loaded before the drawing code: everybody gets the detailed face, and thought bubbles can be left out of a shot.
(function () {
  const plain = Models.person; Models.person = (look, fine) => { const g = plain(look, window.CLOSE !== false || fine); if (look.act) g.userData.act = look.act; return g; }; // act = a pose made for the film
  const Sprite = THREE.Sprite; THREE.Sprite = class extends Sprite { constructor(m) { super(m); this.layers.set(1); } };
  // At the big moments the whole floor joins in with the wild moves. window.HOP = how hard, 0 to 1.
  const animate = Models.animate, WILD = ['jump', 'pump', 'jump', 'wave', 'jump']; Models.animate = (g, o) => {
    const k = window.HOP || 0, u = g.userData; if (k && o.mode === 'dance') { o.move = WILD[o.id * 7 % 5]; o.energy = .8 + .4 * k; } if (u.act) o.dt = undefined;
    animate(g, o); if (u.act) u.act(u.bones, (o.beat || 0) * Math.PI, u.h0);
  };
  // In the close-up of the champagne tower the glasses are made of real glass, see props.js
  const cyl = Models.Builder.prototype.cyl; Models.Builder.prototype.cyl = function (a, b, h, x, y, z, c, ...o) { return window.NOGLASS && (c === '#f0b04a' || c === '#d8b070') ? this : cyl.call(this, a, b, h, x, y, z, c, ...o); };
  // The same film every time
  let q = 20101; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; window.reseed = n => { q = n; };
})();
