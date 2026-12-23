const test = require('node:test'), assert = require('node:assert');
const { Sim } = require('../js/sim.js'), { Grid, footprint, anchors } = require('../js/grid.js'), D = require('../js/data.js');
const seeded = (s = 1) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const run = (sim, secs, each) => { for (let i = 0; i < secs * 20; i++) { sim.step(.05); if (each) each(i); sim.events.length = 0; } };

test('multi-tile items occupy and rotate', () => {
  assert.deepEqual(footprint('dj', 2, 3, 0).length, 6);
  const f = footprint('bar', 0, 0, 1); assert.ok(f.every(([x, y]) => x >= 0 && x < 2 && y >= 0 && y < 3));
  for (let r = 0; r < 4; r++) for (const [x, y] of anchors({ id: 'bar', x: 5, y: 5, r })) assert.ok(!footprint('bar', 5, 5, r).some(([a, b]) => a === x && b === y));
});
test('placement rejects overlap, outside and blocked routes', () => {
  const s = new Sim(); s.cash = 1e5;
  assert.ok(s.whyNot('table', 0, 0, 0)); assert.ok(s.whyNot('sofa', 9, 5, 0)); assert.ok(s.whyNot('table', 1, 9, 0));
  assert.ok(s.place('table', 0, 8, 0)); assert.equal(s.whyNot('table', 1, 8, 0), ''); assert.ok(s.place('table', 1, 8, 0));
  assert.match(s.whyNot('table', 2, 9, 0), /block/);
});
test('A* goes round furniture', () => {
  const g = new Grid(); g.rebuild([{ uid: 1, id: 'aquarium', x: 0, y: 5, r: 0 }], 10);
  const p = g.path(1, 9, 1, 2); assert.ok(p.every(([x, y]) => g.walk(x, y))); assert.deepEqual(p.at(-1), [1, 2]);
});
test('a night runs: drinks sell, nobody walks through furniture, claims do not leak', () => {
  const s = new Sim(null, { rng: seeded(7) }); let bad = 0, served = 0, start = s.stock;
  run(s, 300, () => { for (const g of s.guests) if (g.state !== 'queue' && g.y < 9.99 && !s.grid.walk(Math.floor(g.x), Math.floor(g.y))) bad++; if (s.stock < 10) { served += s.maxStock - s.stock; s.restock(); } });
  assert.equal(bad, 0); assert.ok(served + start - s.stock > 25, 'sold drinks'); assert.ok(s.cash > 500);
  const ids = new Set(s.guests.map(g => g.id)); for (const v of s.claims.values()) assert.ok(ids.has(v));
});
test('no stock means angry guests', () => {
  const s = new Sim(null, { rng: seeded(3) }); s.stock = 0; s.cash = 0; let angry = 0;
  run(s, 120, () => { angry = Math.max(angry, s.sour); s.cash = 0; }); assert.ok(angry > 5);
});
test('selling the bar mid-service is safe', () => {
  const s = new Sim(null, { rng: seeded(5) }); run(s, 60); s.sell(s.items.find(o => o.id === 'bar').uid);
  assert.equal(s.tickets.length, 0); run(s, 60);
});
test('save round trip, and hostile saves', () => {
  const s = new Sim(); s.cash = 9e4; s.place('table', 4, 7, 0); s.hire('cleaner'); s.expand();
  const j = JSON.parse(JSON.stringify(s)); assert.deepEqual(JSON.parse(JSON.stringify(new Sim(j))).items, j.items);
  const h = new Sim({ items: [{ itemID: '__proto__' }, null, { itemID: 'bar', gridX: 99 }], staff: [{ role: 'constructor' }], avatar: { hair: '<b>' }, cash: 'x' });
  assert.equal(h.avatar.hair, D.HAIRC[0]); run(h, 5);
});
test('moving city restarts but keeps avatar and archive', () => {
  const s = new Sim(); s.viral = true; s.cash = 9e5; s.level = 9; s.nextCity();
  assert.equal(s.city, 1); assert.equal(s.level, 1); assert.equal(s.cash, 500); assert.equal(s.archive.length, 1);
});
module.exports = { seeded, run };
test('saves from the first version still load', () => {
  const s = new Sim({ v: 1, cash: 900, level: 4, avatar: { skin: 2, hair: '#2ec4b6', hs: 'afro', top: '#ff5a5f', bot: '#1c1420', acc: 'bow' }, wall: 2, floor: 3, items: [{ itemID: 'flamingo', gridX: 4, gridY: 4, rotation: 0 }, { itemID: 'ball', gridX: 5, gridY: 5, rotation: 0 }] });
  assert.equal(s.items.length, 2); assert.equal(s.avatar.hs, 'afro'); assert.ok(D.HAIRC.includes(s.avatar.hair)); assert.equal(s.avatar.acc, ''); run(s, 5);
});
test('tips: one tap collects floor and jar, old tips go to the jar', () => {
  const s = new Sim(null, { rng: seeded(2) }); s.coins.push({ id: 1, x: 5, y: 5, v: 7, t: 24.9 }, { id: 2, x: 5, y: 5, v: 5, t: 0 }); s.tick();
  assert.equal(s.tips, 7); const c = s.cash; assert.equal(s.collectAll(), s.cash - c); assert.ok(s.cash - c >= 12); assert.equal(s.tipTotal, 0); assert.equal(s.collectAll(), 0);
});
test('owner can serve a waiting guest once, and the bartender moves on', () => {
  const s = new Sim(null, { rng: seeded(7) }); let g; for (let i = 0; i < 4000 && !g; i++) { s.step(.05); g = s.guests.find(x => x.state === 'waitDrink'); }
  const n = s.stock; assert.ok(s.serveNow(g.id)); assert.equal(s.stock, n - 1); assert.ok(!s.serveNow(g.id)); assert.ok(!s.tickets.some(t => t.guest === g)); assert.ok(!s.staff.some(m => m.ticket && m.ticket.guest === g)); run(s, 30);
});
test('goals latch, pay once and continue; promo has a cooldown', () => {
  const s = new Sim(null, { rng: seeded(4) }); assert.equal(s.claimGoal(), 0); s.stats.tips = 50; s.checkGoal(); const c = s.cash; assert.ok(s.claimGoal() > 0); assert.ok(s.cash > c); assert.equal(s.goal, 1); assert.equal(s.claimGoal(), 0);
  assert.ok(s.promote()); assert.ok(!s.promote()); assert.equal(new Sim(JSON.parse(JSON.stringify(s))).goal, 1);
});
