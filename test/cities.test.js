// Clubs in several cities: opening, travelling, and what stays with you
const { test } = require('node:test'), assert = require('node:assert'), D = require('../js/data.js'), { Sim } = require('../js/sim.js');
const copy = s => JSON.parse(JSON.stringify(s)), make = d => { const c = { t: 1e12 }; return [new Sim(d, { now: () => c.t }), c]; }, viral = s => { s.viral = true; return s; };
test('one viral club opens one more city, and you choose which', () => {
  const [s] = make(); assert.ok(!s.canOpen); assert.ok(!s.nextCity()); viral(s); assert.deepEqual(s.openCities, [1, 2, 3, 4]); assert.ok(!s.nextCity(0)); assert.ok(!s.nextCity(7)); assert.ok(s.nextCity(3));
  assert.equal(s.cityInfo.name, 'Tokyo'); assert.equal(s.cash, 500); assert.equal(s.level, 1); assert.equal(s.reach, 1); assert.equal(s.crew, 3); assert.equal(s.bonus, 1.1); assert.ok(!s.canOpen); viral(s); assert.deepEqual(s.openCities, [4, 1, 2]);
});
test('after the fifth city the second tour begins, with higher goals', () => {
  const [s] = make(); for (let i = 0; i < 4; i++) assert.ok(viral(s).nextCity()); assert.equal(s.city, 4); viral(s); assert.deepEqual(s.openCities, [5, 6, 7, 8, 9]); assert.ok(s.nextCity(5)); assert.equal(s.cityInfo.name, 'Lisbon'); assert.equal(s.cityInfo.goal, D.CITIES[0].goal * 2); assert.equal(s.mine.length, 6); assert.equal(s.reach, 5);
});
test('travelling parks one club and wakes the other, and only shared things move', () => {
  const [s, c] = make(); s.cash = 7777; s.level = 9; s.room = 2; s.fame = 800; s.place('table', 4, 7, 0); const n = s.items.length, had = s.cash; viral(s).nextCity(1); s.name = 'Kalt'; s.cash = 60; s.setLevel('bar', 5); s.life.drinks = 44;
  assert.ok(s.travel(0)); assert.equal(s.city, 0); assert.equal(s.cash, had); assert.equal(s.level, 9); assert.equal(s.room, 2); assert.equal(s.items.length, n); assert.equal(s.lvOf('bar'), 5); assert.equal(s.life.drinks, 44); assert.equal(s.reach, 1); assert.ok(s.viral); assert.ok(!s.canOpen); assert.equal(s.archive.length, 1); assert.equal(s.archive[0].name, 'Kalt');
  assert.ok(s.travel(0)); assert.equal(s.name, 'Kalt'); assert.equal(s.cash, 60); assert.ok(!s.viral); assert.equal(s.travel(5), null); for (const k of ['lv', 'team', 'owned', 'daily', 'store', 'archive', 'reach']) assert.ok(!(k in s.archive[0]), k); assert.ok(c.t);
});
test('a parked club earns for a day at most, into its own till', () => {
  const [s, c] = make(); s.cash = 100; s.flow = 50; viral(s).nextCity(1); c.t += 2 * 36e5; assert.equal(s.parked(s.archive[0]).cash, 300); c.t += 99 * 36e5; assert.equal(s.parked(s.archive[0]).cash, 3600); assert.equal(s.cash, 500); const R = s.travel(0); assert.equal(R.cash, 3600); assert.equal(R.hours, 24); assert.equal(s.cash, 3700);
  c.t -= 1e9; assert.equal(s.parked(s.archive[0]).cash, 0);
});
test('prizes are never doubled and return to their place', () => {
  const [s] = make(); s.win('p_cup'); assert.ok(s.place('p_cup', 5, 5, 0)); viral(s).nextCity(1); assert.equal(s.store.p_cup, 1); assert.ok(s.place('p_cup', 6, 7, 0)); s.travel(0); const o = s.items.filter(k => k.id === 'p_cup'); assert.equal(o.length, 1); assert.equal(o[0].x, 5); assert.ok(!s.store.p_cup); s.travel(0); assert.equal(s.items.filter(k => k.id === 'p_cup').length, 1); assert.ok(!s.store.p_cup);
});
test('saves from the one-way tour keep their bonus and can go back', () => {
  const [a] = make(); a.cash = 900; viral(a).nextCity(); viral(a).nextCity(); const j = copy(a); delete j.reach; for (const c of j.archive) { delete c.at; delete c.flow; } const [s, c] = make(j); assert.equal(s.reach, 2); assert.equal(s.crew, 4); c.t += 36e5; assert.equal(s.parked(s.archive[0]).cash, 900); assert.equal(s.travel(0).cash, 900); assert.equal(s.cash, 1800); assert.equal(s.reach, 2);
  const [b] = make({ v: 2, city: 1, items: [{ itemID: 'bar', gridX: 0, gridY: 0 }], archive: [{ v: 2, city: 0, name: 'First', wall: 1, floor: 2, items: [{ itemID: 'bar', gridX: 0, gridY: 0 }], staff: [{ role: 'manager', skillLevel: 3 }] }, null, 7] }); assert.equal(b.archive.length, 1); const team = b.team.length; assert.ok(b.travel(0)); assert.equal(b.name, 'First'); assert.equal(b.team.length, team); for (let i = 0; i < 200; i++) b.step(.05);
});
test('travelling again and again loses nothing', () => {
  const [s] = make(); s.cash = 5000; viral(s).nextCity(2); s.cash = 321; const seen = () => copy(s.mine).map(m => m.city + m.name).join(), was = seen(); for (let i = 0; i < 9; i++) { assert.ok(s.travel(0)); const [k] = make(copy(s)); assert.equal(k.reach, 1); assert.equal(seen(), was); } assert.equal(s.cash + s.archive[0].cash, 5321);
});
test('every city has its own advantage', () => {
  const at = city => new Sim({ city }); assert.deepEqual([0, 1, 2, 3, 4].map(i => ['calm', 'stay', 'vip', 'games', 'star'].filter(k => at(i).perk(k) !== 1).join()), ['calm', 'stay', 'vip', 'games', 'star']); assert.ok(at(5).perk('calm') < 1);
});
