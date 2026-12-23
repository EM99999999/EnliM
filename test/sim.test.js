const test = require('node:test'), assert = require('node:assert');
const { Sim } = require('../js/sim.js'), { Grid, footprint, anchors, solids } = require('../js/grid.js'), D = require('../js/data.js');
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
  const s = new Sim(null, { rng: seeded(2) }); s.tips = 0; s.coins.push({ id: 1, x: 5, y: 5, v: 7, t: 24.9 }, { id: 2, x: 5, y: 5, v: 5, t: 0 }); s.tick();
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
test('old upgrade levels become furniture models', () => {
  const s = new Sim({ v: 1, cash: 100, upgrades: { bar: 3, sound: 2, dance: 5 }, items: [{ itemID: 'bar', gridX: 0, gridY: 0, rotation: 0 }, { itemID: 'dj', gridX: 5, gridY: 0, rotation: 0 }, { itemID: 'dance', gridX: 5, gridY: 3, rotation: 0 }] });
  assert.deepEqual(s.items.map(o => o.id), ['bar_copper', 'dj_vinyl', 'dance_mirror']); assert.equal(s.cash, 5100); assert.deepEqual(new Sim(JSON.parse(JSON.stringify(s))).items.map(o => o.id), s.items.map(o => o.id)); run(s, 20);
});
test('swap trades in the old piece, keeps its colour, one DJ booth only', () => {
  const s = new Sim(null, { rng: seeded(6) }); s.level = 9; s.cash = 5e4; run(s, 40); const dj = s.kind('dj')[0]; s.tint(dj.uid, 5);
  assert.match(s.whyNot('dj_club', 0, 5, 0), /Only 1/); const c = s.cash, v = s.sellValue(dj); assert.ok(s.swap(dj.uid, 'dj_club', dj.x, dj.y, dj.r)); assert.equal(s.cash, c - 2400 + v); assert.equal(s.kind('dj').length, 1); assert.equal(s.kind('dj')[0].c, 5);
  const bar = s.kind('bar')[0]; assert.ok(s.swap(bar.uid, 'bar_champagne', 0, 0, 0)); assert.equal(s.maxStock, 55); run(s, 60); s.level = 1; assert.ok(!s.swap(bar.uid, 'bar_ice', 0, 0, 0));
});
test('better floors and bars earn more', () => {
  const income = ids => { let sum = 0; for (const seed of [3, 11, 29, 47]) { const s = new Sim(null, { rng: seeded(seed) }); s.level = 9; for (const id in ids) { const o = s.kind(id)[0]; s.cash = 1e5; assert.ok(s.swap(o.uid, ids[id], o.x, o.y, o.r)); } s.stock = 1e6; s.cash = 0; run(s, 240); sum += s.cash + s.tipTotal; } return sum; };
  const base = income({}); assert.ok(income({ dance: 'dance_mirror' }) > base * 1.25); assert.ok(income({ bar: 'bar_copper' }) > base * 1.15);
});
test('built-in lounge furniture blocks walking and placing, and turns with the lounge', () => {
  const s = new Sim(null, { rng: seeded(8) }); s.level = 10; s.cash = 1e6; s.expand(); for (const k of ['sofa', 'table']) for (const o of s.kind(k)) s.sell(o.uid);
  for (let r = 0; r < 4; r++) { assert.equal(s.whyNot('vip_sky', 8, 7, r), ''); assert.ok(s.place('vip_sky', 8, 7, r)); const o = s.kind('vip')[0], cells = solids(o);
    assert.equal(cells.length, 8); for (const [x, y] of cells) { assert.ok(!s.grid.walk(x, y)); assert.ok(s.whyNot('table', x, y, 0)); assert.equal(s.grid.at(x, y).floor, o.uid); } for (const [x, y] of anchors(o)) assert.ok(s.grid.walk(x, y)); s.sell(o.uid); assert.ok(s.grid.walk(...cells[0])); }
  assert.ok(s.place('table', 9, 8, 0)); assert.match(s.whyNot('vip_royal', 9, 8, 0), /out of the way/); assert.equal(s.whyNot('vip_rope', 8, 7, 0), '');
});
test('guests use sofas, tables and lounge seats, and sit on the piece itself', () => {
  const s = new Sim({ v: 2, level: 10, room: 1, goal: 99, items: [['bar_copper', 0, 0, 0], ['dj', 5, 0, 0], ['dance', 5, 4, 0], ['vip_booth', 9, 0, 0], ['sofa_corner', 0, 6, 3], ['sofa_low', 10, 9, 1], ['table_fire', 4, 9, 0]].map(([itemID, gridX, gridY, rotation]) => ({ itemID, gridX, gridY, rotation })) }, { rng: seeded(12) });
  assert.equal(s.items.length, 7); s.stock = 1e6; const used = new Set(), wide = {};
  run(s, 400, () => { for (const g of s.guests) if (g.sit) { const o = s.byUid(g.claimUid); used.add(o.id); (wide[o.id] = wide[o.id] || new Set()).add(g.claimIdx); assert.ok(footprint(o.id, o.x, o.y, o.r).some(([x, y]) => Math.floor(g.sit[0]) === x && Math.floor(g.sit[1]) === y), o.id); } else if (g.state === 'table') { const o = s.byUid(g.claimUid); used.add(o.id); assert.ok(Math.hypot(o.x + .5 - g.x, o.y + .5 - g.y) < 1.5); } });
  assert.deepEqual([...used].sort(), ['sofa_corner', 'sofa_low', 'table_fire', 'vip_booth']); assert.ok(wide.vip_booth.size > 1 && wide.sofa_corner.size > 1);
});
test('a club saved before the new furniture keeps every piece', () => {
  const items = [['bar_copper', 0, 0], ['dj', 5, 0], ['dance_led', 5, 3], ['vip', 9, 9], ['sofa', 9, 9], ['table', 11, 11], ['table', 12, 12], ['plant', 9, 0], ['speaker', 10, 0]].map(([itemID, gridX, gridY]) => ({ itemID, gridX, gridY, rotation: 0, color: 0 }));
  const s = new Sim({ v: 2, room: 1, level: 7, items }); assert.deepEqual(s.items.map(o => o.id), items.map(o => o.itemID)); run(s, 30);
});
// ---------- upgrade levels ----------
const MIN = 6e4, clock = (t = 1e12) => ({ t, now() { return this.t; } }), timed = (save, seed = 5) => { const c = clock(), s = new Sim(save || null, { rng: seeded(seed), now: () => c.t }); return [s, c]; };
test('the pub counter holds 20 drinks, and half an hour later 30, then 40, with no last level', () => {
  const [s, c] = timed(); assert.equal(s.maxStock, 20); assert.equal(s.stock, 20); s.cash = 1e6;
  for (let L = 1; L <= 12; L++) {
    assert.equal(s.upTime('bar'), 30 * L); const cost = s.upCost('bar'), cash = s.cash; assert.ok(s.startUp('bar')); assert.equal(s.cash, cash - cost);
    c.t += 30 * L * MIN - 1; s.tick(); assert.equal(s.lvOf('bar'), L, 'not ready a moment early'); assert.equal(s.maxStock, 10 + 10 * L); c.t += 1; s.stock = 5; s.tick(); assert.equal(s.lvOf('bar'), L + 1); assert.equal(s.maxStock, 20 + 10 * L); assert.ok(s.stock >= 10, 'the new space comes filled');
  }
});
test('every level of every model takes longer, costs more and shows a real improvement', () => {
  for (const id in D.ITEMS) for (let L = 1; L < 120; L++) {
    assert.ok(D.upTime(id, L + 1) > D.upTime(id, L)); assert.ok(L < 2 || D.upCost(id, L + 1) > D.upCost(id, L)); const a = D.says(id, L), b = D.says(id, L + 1); assert.notDeepEqual(a.filter(l => D.groupOf(id) === 'decor' || l[0] !== 'Luxury'), b.filter(l => D.groupOf(id) === 'decor' || l[0] !== 'Luxury'), id + ' ' + L);
    const x = D.atLevel(id, L), y = D.atLevel(id, L + 1); for (const k of ['store', 'tip', 'speed', 'hype', 'share', 'calm', 'decor', 'fee']) if (x[k] !== undefined) assert.ok(y[k] >= x[k], id + ' ' + k); if (x.visit) assert.ok(y.visit <= x.visit);
  }
  assert.ok(D.upTime('bar_ice', 1) > D.upTime('bar', 1)); assert.deepEqual([1, 2, 4, 5, 9, 10, 19, 20, 500].map(D.rankOf), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});
test('one ad takes off half an hour, and five ads finish any upgrade', () => {
  const [s, c] = timed(); s.cash = 1e9; assert.equal(s.rush('bar'), 0); s.startUp('bar'); c.t += 10 * MIN; assert.equal(s.adMinutes(s.upOf('bar')), 20); assert.equal(s.rush('bar'), 20); assert.equal(s.lvOf('bar'), 2); assert.equal(s.stats.ads, 1);
  s.startUp('bar'); assert.equal(s.rush('bar'), 30); assert.ok(s.upOf('bar')); assert.equal(s.upLeft(s.upOf('bar')), 30 * MIN); s.rush('bar'); assert.equal(s.lvOf('bar'), 3);
  for (const L of [4, 7, 30, 200]) { s.setLevel('bar', L); s.startUp('bar'); let n = 0; while (s.upOf('bar')) { s.rush('bar'); n++; } assert.ok(n <= 5, L + ' took ' + n); }
});
test('two upgrades at a time, one more builder per city, nothing for free', () => {
  const [s] = timed(); s.cash = 1e6; assert.ok(s.startUp('bar')); assert.ok(!s.startUp('bar')); assert.ok(s.startUp('dj')); assert.match(s.whyNotUp('dance'), /busy/); assert.ok(!s.startUp('dance')); assert.match(s.whyNotUp('statue'), /Buy one/);
  const [p] = timed(); p.cash = 10; assert.ok(!p.startUp('bar')); assert.equal(p.ups.length, 0); assert.equal(p.cash, 10); p.city = 2; assert.equal(p.crew, 4); p.city = 50; assert.equal(p.crew, 5);
});
test('upgrades carry on while the game is closed, and a changed clock cannot break them', () => {
  const [s, c] = timed(); s.cash = 1e6; s.startUp('bar'); s.startUp('dance'); const j = JSON.parse(JSON.stringify(s));
  const at = (t, save = j) => { const k = { t }, n = new Sim(save, { rng: seeded(1), now: () => k.t }); n.tick(); return [n, k]; };
  assert.equal(at(c.t + 29 * MIN)[0].lvOf('bar'), 1); const [d] = at(c.t + 31 * MIN); assert.equal(d.lvOf('bar'), 2); assert.equal(d.lvOf('dance'), 2); assert.equal(d.maxStock, 30); assert.deepEqual(d.fresh.map(f => f.id).sort(), ['bar', 'dance']); assert.equal(d.ups.length, 0);
  const [b, k] = at(c.t - 1e10); assert.ok(b.upLeft(b.upOf('bar')) <= 30 * MIN); k.t += 30 * MIN; b.tick(); assert.equal(b.lvOf('bar'), 2);
  assert.equal(new Sim(JSON.parse(JSON.stringify(d))).lvOf('bar'), 2);
});
test('levels belong to the model: selling keeps them, a better model starts half way, a new city keeps them all', () => {
  const [s, c] = timed(); s.cash = 1e6; s.level = 9; s.setLevel('bar', 6); const bar = s.kind('bar')[0]; s.sell(bar.uid); assert.ok(s.place('bar', 0, 0, 0)); assert.equal(s.maxStock, 70);
  const b2 = s.kind('bar')[0]; assert.ok(s.swap(b2.uid, 'bar_cocktail', 0, 0, 0)); assert.equal(s.lvOf('bar_cocktail'), 3); assert.equal(s.lvOf('bar'), 6); assert.equal(s.maxStock, 60); assert.equal(s.lvOf('bar_ice'), 1);
  s.startUp('bar_cocktail'); s.viral = true; assert.ok(s.nextCity()); assert.equal(s.level, 1); assert.equal(s.room, 0); assert.equal(s.lvOf('bar'), 6); assert.equal(s.maxStock, 70); assert.equal(s.crew, 3); assert.ok(s.upOf('bar_cocktail')); c.t += 1e9; s.tick(); assert.equal(s.lvOf('bar_cocktail'), 4);
});
test('clubs from before levels keep their drinks and their place in the goals', () => {
  const items = [{ itemID: 'bar_copper', gridX: 0, gridY: 0 }, { itemID: 'dj', gridX: 5, gridY: 0 }], s = new Sim({ v: 2, goal: 7, level: 5, stock: 70, items }); assert.equal(s.lvOf('bar_copper'), 3); assert.ok(s.maxStock >= 70); assert.equal(s.stock, 70); assert.equal(D.GOALS[s.goal].t, 'Expand to a bigger room');
  assert.equal(new Sim(JSON.parse(JSON.stringify(s))).goal, s.goal); assert.equal(D.GOALS[new Sim({ v: 2, goal: 15, items }).goal].t, 'Get a piece to silver'); assert.equal(D.GOALS[new Sim({ v: 2, goal: 14, items }).goal].t, 'Become a mega club'); assert.equal(new Sim({ v: 2, goal: 0, items }).goal, 0);
  const h = new Sim({ v: 3, items, lv: { __proto__: 5, constructor: 9, bar_copper: -4, dj: '7', nope: 3 }, ups: [null, { id: 'constructor', end: 5 }, { id: 'dj', end: 'x' }, { id: 'dj', end: 1 }, { id: 'dj', end: 2 }] }); assert.equal(h.lvOf('bar_copper'), 1); assert.equal(h.lvOf('dj'), 7); assert.equal(h.ups.length, 1); run(h, 2); assert.equal(h.lvOf('dj'), 8);
});
test('upgraded furniture earns more', () => {
  const income = lv => { let sum = 0; for (const seed of [3, 11, 29, 47]) { const s = new Sim({ v: 3, level: 9, room: 1, goal: 99, lv, staff: [{ role: 'bartender', skillLevel: 4 }, { role: 'bartender', skillLevel: 4 }], items: [['bar_copper', 0, 0], ['dj', 5, 0], ['dance_led', 5, 4], ['sofa', 0, 8], ['table', 3, 9]].map(([itemID, gridX, gridY]) => ({ itemID, gridX, gridY, rotation: 0 })) }, { rng: seeded(seed) }); s.cash = 0; run(s, 240, i => { s.stock = s.maxStock; if (i % 200 === 0) s.collectAll(); }); sum += s.cash + s.tipTotal; } return sum; };
  const base = income({}); assert.ok(income({ bar_copper: 6 }) > base * 1.05); assert.ok(income({ dance_led: 8, dj: 8 }) > base * 1.1);
});
test('a promotion paid with an ad needs no money and no waiting', () => {
  const [s] = timed(); s.cash = 0; assert.ok(!s.promote()); assert.ok(s.promote(true)); assert.equal(s.cash, 0); assert.ok(!s.promote(true), 'not while one runs'); s.promoT = 0; assert.ok(s.cool.promo > 0); assert.ok(s.promote(true));
});
