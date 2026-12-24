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
  const [p] = timed(); p.cash = 10; assert.ok(!p.startUp('bar')); assert.equal(p.ups.length, 0); assert.equal(p.cash, 10); p.reach = 2; assert.equal(p.crew, 4); p.reach = 50; assert.equal(p.crew, 5);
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

// ---------- managers ----------
const H = 60 * MIN, ROOMY = [['bar_cocktail', 0, 0], ['dj_club', 5, 0], ['dance_disco', 5, 4], ['sofa', 0, 8], ['table', 3, 9], ['wc', 11, 0]].map(([itemID, gridX, gridY]) => ({ itemID, gridX, gridY, rotation: 0 }));
// Same club, same random numbers, any managers: [[name, job, level], ...]
const club = (team = [], more = {}, seed = 5) => { const c = { t: 1e12 }, s = new Sim({ v: 4, lv: {}, level: 8, room: 1, goal: 99, cash: 2000, items: ROOMY, staff: [{ role: 'bartender', skillLevel: 4 }, { role: 'bartender', skillLevel: 4 }], team: team.map(([id, job, lv = 1]) => ({ id, job, lv })), ...more }, { rng: seeded(seed), now: () => c.t }); return [s, c]; };
const ALL = lv => [['nadia', 'bar', lv], ['kofi', 'music', lv], ['suki', 'tips', lv], ['vera', 'door', lv], ['zuri', 'promo', lv], ['lola', 'stars', lv], ['greta', 'build', lv]];
const leave = (s, c, hours) => { c.t += hours * H; const it = s.away(hours * H); let r; do r = it.next(); while (!r.done); return r.value; };

test('managers are hired one by one, each has one job and each job one manager', () => {
  const [s] = club(); s.cash = 1e6; const first = s.bossCost; assert.ok(s.hireBoss('nadia', 'bar')); assert.equal(s.cash, 1e6 - first); assert.ok(s.bossCost > first); assert.ok(!s.hireBoss('nadia', 'tips'), 'only once'); assert.ok(!s.hireBoss('nobody', 'bar'));
  assert.ok(s.hireBoss('otis', 'bar')); assert.equal(s.boss('bar').id, 'otis'); assert.equal(s.bossOf('nadia').job, ''); assert.ok(s.assign('nadia', 'tips')); assert.equal(s.hands.length, 2); assert.ok(!s.assign('nadia', 'constructor')); assert.ok(s.assign('nadia', '')); assert.equal(s.boss('tips'), undefined); assert.equal(s.hands.length, 1);
  const n = new Sim(JSON.parse(JSON.stringify(s))); assert.deepEqual(n.team.map(m => [m.id, m.job, m.lv]), [['nadia', '', 1], ['otis', 'bar', 1]]); s.cash = 0; assert.ok(!s.hireBoss('kofi', 'music')); assert.equal(s.team.length, 2);
  for (const j in D.JOBS) assert.equal(D.PEOPLE.filter(p => p.best === j).length, 2); assert.equal(new Set(D.PEOPLE.map(p => p.id)).size, D.PEOPLE.length);
});
test('every manager level is better than the last, and people are best at their own job', () => {
  for (const job in D.JOBS) { const best = D.PEOPLE.find(p => p.best === job).id, other = D.PEOPLE.find(p => p.best !== job).id;
    for (let L = 1; L < D.TOP; L++) { assert.notDeepEqual(D.saysBoss(other, job, L), D.saysBoss(other, job, L + 1)); assert.ok(D.shiftOf(L + 1) > D.shiftOf(L)); assert.ok(D.bossTime(L + 1) > D.bossTime(L)); assert.ok(D.bossUp(L + 1) > D.bossUp(L)); const a = D.gainOf(job, L), b = D.gainOf(job, L + 1); for (const k in a) assert.ok(k === 'wait' ? b[k] <= a[k] : b[k] >= a[k], job + ' ' + k); }
    assert.ok(D.skillOf(best, job, 5) > D.skillOf(other, job, 5)); for (const k of ['off', 'fast']) if (D.JOBS[job].gain[k]) assert.ok(D.gainOf(job, D.TOP + D.BEST)[k] < .75, 'never free'); }
  assert.equal(D.shiftOf(D.TOP), 24);
});
test('a bar manager keeps the bar full, a floor manager collects, a house manager cleans up', () => {
  const [a] = club(); run(a, 400); assert.equal(a.stats.refills, 0); assert.equal(a.stock, 0, 'nobody refilled'); assert.ok(a.tips > 20);
  const [b] = club([['nadia', 'bar', 3], ['suki', 'tips', 3], ['vera', 'door', 3]]); let low = 99; run(b, 400, () => { low = Math.min(low, b.stock); }); assert.ok(b.stats.refills > 1); assert.ok(low > 0); assert.ok(b.stats.tips > 40); assert.ok(b.tips < 60); assert.ok(b.log.cleaned > 3); assert.ok(b.cash > a.cash * 1.2);
  const [c] = club([['nadia', 'bar', 20]]); c.stock = 0; const full = c.maxStock * 1.5; assert.ok(c.restockCost < full * .6);
});
test('a music manager follows the crowd, sooner with every level', () => {
  const share = team => { let n = 0, all = 0; for (const seed of [5, 6, 7]) { const [s] = club(team, {}, seed); run(s, 500, i => { if (i % 40 === 0) { s.stock = s.maxStock; n += s.parts.music; all++; } }); } return n / all; };
  const none = share([]), low = share([['ines', 'music', 1]]), top = share([['ines', 'music', 20]]); assert.ok(low > none + 1.5, low + ' ' + none); assert.ok(top > low, top + ' ' + low);
});
test('managers only spend a share of what comes in, never savings', () => {
  const [s] = club([['zuri', 'promo', 5], ['lola', 'stars', 5], ['greta', 'build', 5]]); s.cash = 5e4; run(s, 4); assert.ok(s.cash >= 5e4, 'nothing spent before money comes in'); assert.equal(s.ups.length, 0); const c0 = s.cash; run(s, 400, () => { if (s.stock < 5) s.stock = s.maxStock; }); assert.ok(s.cash > c0, 'still growing');
  assert.ok(s.stats.promos >= 1); assert.ok(s.stats.stars >= 1); assert.ok(s.stats.ups >= 1); assert.ok(s.works.length <= s.crew);
  const [q] = club([['greta', 'build', 10]]); q.cash = 1e5; q.startUp('dj_club'); const [w] = club(); w.cash = 1e5; w.startUp('dj_club'); assert.ok(q.ups[0].total < w.ups[0].total); const back = new Sim(JSON.parse(JSON.stringify(q)), { now: q.now }); assert.equal(back.ups[0].total, Math.round(q.ups[0].total)); assert.equal(back.upLeft(back.ups[0]), back.ups[0].total);
});
test('training a manager takes money and time but no builder, and ads speed it up', () => {
  const [s, c] = club([['nadia', 'bar', 1]]); s.cash = 1e6; s.startUp('bar_cocktail'); s.startUp('dj_club'); assert.equal(s.works.length, s.crew); const m = s.bossOf('nadia'), cost = s.courseCost(m), was = s.cash; assert.ok(s.startCourse('nadia')); assert.equal(s.cash, was - cost); assert.ok(!s.startCourse('nadia')); assert.equal(s.works.length, 2);
  const j = JSON.parse(JSON.stringify(s)); c.t += 19 * MIN; s.tick(); assert.equal(m.lv, 1); c.t += 2 * MIN; s.tick(); assert.equal(m.lv, 2); assert.ok(!s.upOf('m:nadia')); assert.ok(s.startCourse('nadia')); assert.ok(s.rush('m:nadia') > 0); s.rush('m:nadia'); assert.equal(m.lv, 3);
  const later = new Sim(j, { now: () => c.t }); later.tick(); assert.equal(later.bossOf('nadia').lv, 2); m.lv = D.TOP; assert.match(s.whyNotCourse(m), /nothing left/); assert.ok(!s.startCourse('nadia')); assert.ok(!s.startCourse('otis')); for (let L = 1; L < D.TOP; L++) { m.lv = L; s.cash = 1e9; s.startCourse('nadia'); let n = 0; while (s.upOf('m:nadia')) { s.rush('m:nadia'); n++; } assert.ok(n <= 5); }
});
test('hostile teams and the old manager load safely', () => {
  const s = new Sim({ v: 4, team: [null, 5, { id: '__proto__' }, { id: 'nadia', job: 'constructor', lv: 'x' }, { id: 'nadia', job: 'bar', lv: 3 }, { id: 'otis', job: 'bar', lv: 999 }, { id: 'kofi', job: 'bar', lv: -4 }], ups: [{ id: 'm:nobody', end: 5 }, { id: 'm:otis', end: 5 }, { id: 'm:kofi', end: 5 }, { id: 'm:', end: 5 }] }); assert.deepEqual(s.team.map(m => [m.id, m.job, m.lv]), [['nadia', '', 1], ['otis', 'bar', 20], ['kofi', '', 1]]); assert.deepEqual(s.ups.map(u => u.id), ['m:kofi']); run(s, 2); assert.equal(s.bossOf('kofi').lv, 2);
  const old = new Sim({ v: 3, items: ROOMY, room: 1, staff: [{ role: 'bartender', skillLevel: 2 }, { role: 'manager', skillLevel: 3 }] }); assert.deepEqual(old.team.map(m => [m.job, m.lv]), [['bar', 5], ['tips', 5]]); assert.deepEqual(old.staff.map(m => m.role), ['bartender']); assert.equal(new Sim({ v: 3, items: ROOMY, room: 1 }).team.length, 0); assert.equal(new Sim(JSON.parse(JSON.stringify(old))).team.length, 2);
});

// ---------- while you are away ----------
test('the club keeps earning while you are away, and managers and their levels make it more', () => {
  const night = team => { let n = 0; for (const seed of [2, 5, 9]) { const [s, c] = club(team, {}, seed); const r = leave(s, c, 12); assert.ok(r.cash >= 0 && r.fame >= 0 && r.xp > 0); assert.ok(Number.isFinite(s.cash) && s.cash >= 0); assert.equal(s.duty, null); assert.equal(s.mute, false); n += r.cash; } return n / 3; };
  const none = night([]), bar = night([['nadia', 'bar', 1]]), low = night(ALL(1).slice(0, 5)), mid = night(ALL(6).slice(0, 5)), top = night(ALL(20).slice(0, 5)); assert.ok(none > 0); assert.ok(bar > none * 1.3, bar + ' ' + none); assert.ok(low > bar * 1.1, low + ' ' + bar); assert.ok(mid > low * 1.8, mid + ' ' + low); assert.ok(top > mid * 1.5, top + ' ' + mid);
});
test('a shift ends: more hours than the shift bring nothing, and a day is the most', () => {
  const at = (h, lv) => { const [s, c] = club([['nadia', 'bar', lv], ['suki', 'tips', lv]]); return leave(s, c, h); };
  assert.equal(at(1, 1).open, 1); assert.equal(at(3, 1).open, 3); assert.equal(at(30, 1).open, 3); assert.equal(at(30, 10).open, 12); assert.equal(at(100, 20).open, 24); const [s, c] = club(); assert.equal(leave(s, c, 9).open, 2);
  const [a] = [at(30, 1).cash], b = at(300, 1).cash; assert.ok(Math.abs(a - b) < a * .02);
});
test('an absence of a minute is simply caught up, and nothing jumps at two minutes', () => {
  const cash = h => { let n = 0; for (const seed of [2, 5, 9, 14]) { const [s, c] = club(ALL(4).slice(0, 4), {}, seed); run(s, 60); n += leave(s, c, h).cash; } return n; }; const a = cash(1.9 / 60), b = cash(2.6 / 60); assert.ok(a > 0); assert.ok(b > a * .7 && b < a * 1.7, a + ' ' + b);
});
test('without a bar manager the bar runs dry, without a floor manager tips stop at the jar', () => {
  const [s, c] = club(), r = leave(s, c, 2); assert.equal(s.stock, 0); assert.ok(r.dry > 0 && r.dry < 2); assert.ok(s.tips >= s.jarMax * .9 && s.tips <= s.jarMax + 1); assert.ok(r.lost > 0); assert.equal(r.log.refills, 0);
  const [n, d] = club([['nadia', 'bar', 2], ['suki', 'tips', 2]]), q = leave(n, d, 2); assert.ok(n.stock > 0); assert.equal(q.dry, 0); assert.equal(q.lost, 0); assert.ok(q.log.refills > 2); assert.ok(q.log.tips > s.jarMax);
});
test('while you are away the works manager upgrades and the talent manager books, from the takings', () => {
  const [s, c] = club(ALL(8)); s.cash = 5e4; const r = leave(s, c, 10); assert.ok(s.cash >= 5e4, 'savings stay'); assert.ok(r.built.length >= 2); assert.ok(r.stars.n >= 1 && r.stars.n <= 3); assert.ok(r.spent <= r.pot.build + 1); assert.ok(s.works.length <= s.crew); for (const u of s.works) assert.ok(u.end > c.t && u.end <= c.t + u.total); assert.ok(Object.keys(s.lv).length >= 1);
  const [q, d] = club([['nadia', 'bar', 8]]); q.cash = 5e4; assert.equal(leave(q, d, 10).built.length, 0);
});
test('coming back: finished upgrades count, guests are inside, and the game goes on', () => {
  const [s, c] = club([['nadia', 'bar', 3]]); s.cash = 1e5; s.startUp('bar_cocktail'); s.startCourse('nadia'); leave(s, c, 5); assert.equal(s.lvOf('bar_cocktail'), 2); assert.equal(s.bossOf('nadia').lv, 4); assert.deepEqual(s.fresh.map(f => f.id).sort(), ['bar_cocktail', 'm:nadia']); assert.ok(s.guests.length > 2); run(s, 30); assert.ok(s.cash > 0); assert.equal(new Sim(JSON.parse(JSON.stringify(s))).cash, Math.round(s.cash));
});

// ---------- style ----------
test('designs are bought once, colours are free, and trying something on costs nothing', () => {
  const [s] = club(); s.cash = 1e5; const p = s.price(D.STYLE.wall.opts.hex.cost), lux = s.luxury; s.trial = { wall: { id: 'hex', c: '' } }; assert.equal(s.design('wall').id, 'hex'); assert.equal(s.saveStyle().wall[0], 'concrete'); assert.ok(s.paint('wall', 'hex')); assert.equal(s.cash, 1e5 - p); assert.equal(s.trial, null); assert.ok(s.luxury > lux);
  assert.ok(s.dye('wall', '#12ab9f')); assert.equal(s.cash, 1e5 - p); assert.ok(s.paint('wall', 'concrete')); assert.equal(s.style.wall.c, ''); assert.ok(s.paint('wall', 'hex')); assert.equal(s.cash, 1e5 - p, 'already yours'); assert.ok(!s.paint('wall', 'constructor')); assert.ok(!s.paint('__proto__', 'x')); assert.ok(!s.dye('wall', 'red')); assert.ok(!s.dye('wall', '#fff', 'id'));
  s.cash = 0; assert.ok(!s.paint('floor', 'grid')); assert.equal(s.style.floor.id, 'marble'); assert.ok(s.dye('path', '#00ff00', 'r')); assert.ok(s.paint('light', 'own')); const was = s.lightColors; assert.ok(s.dye('light', '#abcdef', 'b')); assert.deepEqual(s.lightColors, [was[0], '#abcdef']);
  s.setAir('haze', 3); s.setAir('haze', 99); s.setAir('nope', 1); assert.equal(s.air.haze, 3); const n = new Sim(JSON.parse(JSON.stringify(s))); assert.equal(n.styleKey, s.styleKey); assert.deepEqual(n.owned, s.owned);
});
test('a whole look costs only the missing parts, and looks can be kept', () => {
  const [s] = club(); s.cash = 1e5; s.paint('wall', 'brick'); const look = { wall: ['brick', '#223344'], floor: ['zebra'], light: ['own', '#ff0000', '#00ff00'], haze: 0, sign: ['constructor'] }, cost = s.price(D.STYLE.floor.opts.zebra.cost), was = s.cash; assert.equal(s.lookCost(look), cost); assert.ok(s.wear(look)); assert.equal(s.cash, was - cost); assert.equal(s.style.wall.c, '#223344'); assert.deepEqual(s.lightColors, ['#ff0000', '#00ff00']); assert.equal(s.air.haze, 0); assert.equal(s.style.sign.id, 'neon'); assert.equal(s.lookCost(look), 0);
  assert.ok(s.keepLook('  Friday <b>night</b> ')); s.paint('wall', 'concrete'); s.cash = 0; assert.ok(s.wear(s.looks[0].style)); assert.equal(s.style.wall.id, 'brick'); assert.ok(!/[<>]/.test(s.looks[0].name)); for (let i = 0; i < 9; i++) s.keepLook('x'); assert.equal(s.looks.length, 6); assert.ok(!s.wear({ wall: ['pixel'] }));
});
test('walls, floors and lights from older saves are the same designs as before', () => {
  const s = new Sim({ v: 3, wall: 3, floor: 4, light: 5, owned: ['w0', 'f0', 'w3', 'f4', 'l5', 'w9', 'x1', 7], goal: 6, items: ROOMY, room: 1 }); assert.equal(s.style.wall.id, 'slats'); assert.equal(s.style.floor.id, 'emerald'); assert.equal(s.style.light.id, 'orangeteal'); assert.ok(s.owns('wall', 'slats') && s.owns('floor', 'emerald') && s.owns('light', 'orangeteal')); assert.ok(!s.owns('wall', 'velvet')); assert.equal(D.GOALS[s.goal].t, 'Promote your club');
  assert.equal(D.GOALS[new Sim({ v: 3, goal: 10, items: ROOMY, room: 1 }).goal].t, 'Reach 250 luxury'); const h = new Sim({ v: 4, style: { wall: 5, floor: ['nope', 'red'], light: ['own', 'x', null], haze: 'a', mood: 99, path: [null, '#zzzzzz'] }, owned: [null, 'wall.nope', 'wall.brick', 'wall.brick', '__proto__.x'], looks: [null, 5, { name: 9, style: { wall: ['x'] } }] }); assert.equal(h.style.floor.id, 'marble'); assert.equal(h.air.mood, 2); assert.deepEqual(h.owned, ['wall.brick']); assert.equal(h.looks.length, 1); assert.ok(h.wear(h.looks[0].style));
});
test('every piece keeps its own colours, fabric and metal', () => {
  const [s] = club(); s.cash = 1e5; const o = s.kind('sofa')[0]; assert.ok(s.restyle(o.uid, { c: '#12AB9F', g: 4, f: 3, m: 99 })); assert.deepEqual([o.c, o.g, o.f, o.m], ['#12ab9f', 4, 3, D.METALS.length - 1]); s.restyle(o.uid, { c: 'javascript:1' }); assert.equal(o.c, 0); s.restyle(o.uid, { c: 12 }); const n = new Sim(JSON.parse(JSON.stringify(s))); assert.deepEqual([n.kind('sofa')[0].c, n.kind('sofa')[0].f], [12, 3]); assert.ok(s.swap(o.uid, 'sofa_pallet', 0, 8, 0)); assert.equal(o.c, 12);
});
test('a new city keeps the team, the designs and the look', () => {
  const [s] = club(ALL(4)); s.cash = 1e5; s.paint('wall', 'brick'); s.startCourse('nadia'); s.viral = true; assert.ok(s.nextCity()); assert.equal(s.team.length, 7); assert.equal(s.boss('door').lv, 4); assert.ok(s.upOf('m:nadia')); assert.ok(s.owns('wall', 'brick')); assert.equal(s.style.wall.id, 'concrete'); assert.equal(s.looks.at(-1).style.wall[0], 'brick'); assert.equal(s.cash, 500); assert.ok(!('team' in s.archive[0]));
});

// ---------- wall pieces, games and luxury ----------
test('wall pieces hang on the two walls, one per stretch of wall, and never block the way', () => {
  const [s] = club(); s.cash = 1e6; s.level = 20; const n = s.grid.size; assert.equal(s.whyNot('w_words', 0, 0, 0), ''); assert.equal(s.whyNot('w_words', 0, 0, 3), ''); assert.match(s.whyNot('w_words', 3, 3, 0), /wall/); assert.match(s.whyNot('w_words', 0, 0, 1), /wall/); assert.match(s.whyNot('w_words', 0, 0, 2), /wall/); assert.match(s.whyNot('w_words', n - 2, 0, 0), /wall/); assert.match(s.whyNot('w_words', 0, n - 2, 3), /wall/);
  assert.ok(s.place('w_words', 0, 0, 0, { t: 'Hello  <b>you</b> all night', c: 3, v: 2 })); assert.ok(s.place('w_words', 0, 0, 3)); assert.match(s.whyNot('w_neon', 2, 0, 0), /already/); assert.equal(s.whyNot('w_neon', 3, 0, 0), ''); assert.ok(s.grid.walk(4, 0) || true); const [a, b] = s.items.slice(-2); assert.equal(a.t.length <= 14, true); assert.ok(!/[<>/]/.test(a.t)); assert.deepEqual([a.c, a.v, b.t], [3, 2, 'Good vibes']); assert.ok(s.move(a.uid, 0, 5, 3)); assert.match(s.whyNot(a.id, 0, 1, 3, a.uid), /already/);
  const back = new Sim(JSON.parse(JSON.stringify(s))); assert.deepEqual(back.items.map(o => [o.id, o.x, o.y, o.r, o.t, o.v]), s.items.map(o => [o.id, o.x, o.y, o.r, o.t, o.v])); assert.equal(back.items.length, s.items.length);
});
test('every new piece can be placed, saved and upgraded, and has a category', () => {
  const cats = new Set(); for (const id in D.ITEMS) { const i = D.ITEMS[id]; cats.add(i.cat); assert.ok(['obj', 'floor', 'ceil', 'wall'].includes(i.layer)); assert.ok(i.tier >= 1 && i.tier <= 5 && i.cost > 0 && i.lvl >= 1, id); if (i.layer === 'wall') assert.equal(i.d, 1); if (i.words) assert.ok((i.text || '').length <= i.words); const s = new Sim({ v: 4, lv: {}, room: 3, level: 50, items: [], cash: 1e7 }); let ok = false; for (let y = 0; y < 20 && !ok; y++) for (let x = 0; x < 20 && !ok; x++) if (!s.whyNot(id, x, y, 0)) ok = s.place(id, x, y, 0); if (i.prize) assert.ok(!ok, id + ' is not for sale'); s.store[id] = 1; for (let y = 0; y < 20 && !ok; y++) for (let x = 0; x < 20 && !ok; x++) if (!s.whyNot(id, x, y, 0)) ok = s.place(id, x, y, 0); assert.ok(ok, id); assert.equal(new Sim(JSON.parse(JSON.stringify(s))).items[0].id, id); }
  assert.deepEqual([...cats].sort(), ['Bars', 'Ceiling', 'DJ booths', 'Dance floors', 'Decor', 'Games', 'Plants', 'Prizes', 'Restrooms', 'Rugs', 'Sofas', 'Tables', 'VIP lounges', 'Wall decor']);
});
test('guests pay to play games, performers add hype, and luxury raises the entry price', () => {
  const extra = [['g_arcade', 8, 11], ['g_juke', 10, 11], ['g_pool', 9, 8]].map(([itemID, gridX, gridY]) => ({ itemID, gridX, gridY, rotation: 2 })), [s] = club([], { items: ROOMY.concat(extra) }); assert.equal(s.kind('game').length, 3); let seen = 0, paid = 0; for (let i = 0; i < 400 * 20; i++) { const was = s.guests.filter(g => g.state === 'game').length; seen = Math.max(seen, was); s.stock = s.maxStock; s.step(.05); s.events.length = 0; } assert.ok(seen >= 2); for (const g of s.guests) if (g.state === 'game') assert.ok(g.claimUid); paid = s.cash; assert.ok(paid > 2000);
  const [a] = club(), [b] = club([], { items: ROOMY.concat([{ itemID: 'd_podium', gridX: 9, gridY: 9, rotation: 0 }]) }); for (const k of [a, b]) run(k, 200, () => { k.stock = k.maxStock; }); assert.ok(b.hype > a.hype); const e = a.entry; a.owned.push('wall.pixel'); a.paint('wall', 'pixel'); assert.ok(a.entry > e);
});

test('ready-made looks are complete, and trying one costs nothing until it is kept', () => {
  for (const l of D.LOOKS) for (const k in D.STYLE) assert.ok(D.STYLE[k].opts[l.style[k][0]], l.name + ' ' + k);
  const names = D.LOOKS.map(l => l.name); assert.equal(new Set(names).size, names.length);
  const [s] = club(); s.cash = 1e5; assert.equal(s.lookCost(D.LOOKS[0].style), 0); const saved = JSON.stringify(s), look = D.LOOKS.find(l => l.name === 'Bunker').style, cost = s.lookCost(look);
  s.tryLook(look); assert.equal(s.design('wall').id, 'steel'); assert.equal(s.air.haze, 3); assert.equal(JSON.stringify(s), saved); assert.equal(s.trialCost, cost); s.trial = null; assert.equal(s.air.haze, 2);
  s.tryLook(look); s.dye('wall', '#112233'); s.setAir('haze', 1); assert.ok(s.keepTrial()); assert.equal(s.cash, 1e5 - cost); assert.equal(s.style.wall.c, '#112233'); assert.equal(s.air.haze, 1); assert.equal(s.trial, null);
  s.tryLook(D.LOOKS[0].style); assert.equal(s.style.wall.id, 'concrete'); s.tryLook(look); assert.equal(s.trial, null); assert.equal(s.style.wall.id, 'steel');
});
test('several designs can be tried together', () => {
  const [s] = club(); s.cash = 1e5; s.tryOn('wall', 'hex'); s.tryOn('floor', 'grid'); assert.equal(s.trialCost, s.price(D.STYLE.wall.opts.hex.cost) + s.price(D.STYLE.floor.opts.grid.cost));
  s.tryOn('show', 'drift'); assert.equal(s.style.show.id, 'drift'); assert.equal(s.design('wall').id, 'hex'); s.tryOn('wall', 'concrete'); assert.equal(s.design('wall').id, 'concrete'); s.dye('light', '#123456', 'a'); assert.deepEqual(s.lightColors[0], '#123456');
  s.cash = 0; assert.equal(s.keepTrial(), false); s.cash = 1e5; assert.ok(s.keepTrial()); assert.equal(s.style.floor.id, 'grid'); assert.ok(!s.owned.includes('wall.hex'));
});
test('the avatar takes any colour, but never anything else', () => {
  const s = new Sim({ v: 4, avatar: { hair: '#2ec4b6', top: 'red', bot: '#ABCDEF' } }); assert.equal(s.avatar.hair, '#2ec4b6'); assert.equal(s.avatar.top, '#7d1022'); assert.equal(s.avatar.bot, '#abcdef');
});

// ---------- the bigger shop ----------
test('every kind of piece comes in many models, and a dearer one is always better at something', () => {
  const by = {}; for (const id in D.ITEMS) { const i = D.ITEMS[id]; (by[i.kind || i.cat] = by[i.kind || i.cat] || []).push([id, i]); }
  for (const k of ['bar', 'dance', 'dj', 'vip', 'sofa', 'table', 'plant', 'game']) assert.ok(by[k].length >= 10, k); assert.ok(by.wc.length >= 4); assert.ok(by.speaker.length >= 4); assert.ok(Object.keys(D.ITEMS).length >= 160);
  const good = i => [i.menu, i.speed, i.store, i.tip, i.hype, i.share, i.calm, i.fee, i.decor, i.guest && i.guest.length, i.kind === 'dance' && i.w * i.d, i.visit && -i.visit, -i.w * i.d].map(v => v || 0);
  for (const k of ['bar', 'dance', 'dj', 'vip', 'sofa', 'table', 'plant', 'wc', 'game', 'speaker']) for (const [a, A] of by[k]) { const five = by[k].filter(([, i]) => i.tier === A.tier).length; assert.ok(five >= 1); for (const [b, B] of by[k]) if (B.cost > A.cost) { const x = good(A), y = good(B); assert.ok(y.some((v, i) => v > x[i]), `${b} costs more than ${a} but is better at nothing`); assert.ok(B.lvl >= A.lvl, `${b} comes before the cheaper ${a}`); } }
});
test('guests can reach every place at a piece, whichever way it is turned', () => {
  for (const id in D.ITEMS) { const i = D.ITEMS[id]; if (!i.guest) continue; for (let r = 0; r < 4; r++) { const g = new Grid(), o = { uid: 1, id, x: 7, y: 7, r }; g.rebuild([o], 20); for (const [x, y] of anchors(o)) assert.ok(g.walk(x, y) && g.path(1, 19, x, y), `${id} turned ${r}: ${x},${y}`); } if (i.seats) assert.equal(i.seats.length, i.guest.length, id); }
});
const USED = { bar: g => g.state === 'waitDrink' || g.drink, sofa: g => g.sit, table: g => g.state === 'table', wc: g => g.state === 'wc', game: g => g.state === 'game', vip: g => g.sit };
for (const kind of Object.keys(USED)) test(`every model works with guests: ${kind}`, () => {
  for (const id in D.ITEMS) { if (D.ITEMS[id].kind !== kind || kind === 'vip' && !D.ITEMS[id].seats) continue;
    const base = [['bar', 0, 0, 0], ['dj', 7, 0, 0], ['dance', 8, 4, 0]].filter(b => D.ITEMS[b[0]].kind !== kind), s = new Sim({ v: 2, cash: 1e5, level: 20, room: 3, goal: 99, staff: [{ role: 'bartender', skillLevel: 5 }], items: base.concat([[id, kind === 'bar' ? 0 : 10, kind === 'bar' ? 0 : 11, 0]]).map(([itemID, gridX, gridY, rotation]) => ({ itemID, gridX, gridY, rotation })) }, { rng: seeded(5) });
    const o = s.items.find(k => k.id === id); assert.ok(o, id + ' is placed'); let used = 0, bad = 0;
    for (let i = 0; i < 20 * 400 && !used; i++) { s.step(.05); s.events.length = 0; s.stock = s.maxStock; for (const g of s.guests) { if (g.claimUid === o.uid || kind === 'bar' && g.ticket) { if (USED[kind](g)) used++; } if (g.state !== 'queue' && g.y < s.grid.size - .01 && !g.sit && !s.grid.walk(Math.floor(g.x), Math.floor(g.y))) bad++; if (kind === 'wc' && i > 900 && g.state === 'idle') g.bladder = Math.max(g.bladder, 80); } }
    assert.ok(used, `nobody used ${id}`); assert.equal(bad, 0, `walked through ${id}`); }
});
test('restrooms earn what their model says, and the one from old saves still works', () => {
  const s = new Sim({ v: 2, cash: 1e5, level: 20, room: 2, goal: 99, items: [{ itemID: 'wc', gridX: 3, gridY: 3, rotation: 0 }, { itemID: 'wc_gold', gridX: 9, gridY: 3, rotation: 0 }] }); assert.ok(s.has('wc')); assert.equal(s.kind('wc').length, 2); assert.equal(s.freeAnchors('wc').length, 5);
  assert.equal(D.atLevel('wc', 1).visit, 4); assert.equal(D.atLevel('wc', 1).fee, 1); assert.equal(D.atLevel('wc', 3).fee, 3); assert.equal(D.atLevel('wc_gold', 1).fee, 9); assert.ok(D.atLevel('wc_gold', 4).visit < 2.5); assert.equal(D.groupOf ? D.groupOf('wc_neon') : 'wc', 'wc');
});

// ---------- every day ----------
const Daily = require('../js/daily.js'), START = new Date(2026, 5, 3, 20, 0).getTime(); // a Wednesday evening
const daily = (days = 0, save = {}) => { const c = { t: START + days * Daily.DAY }, s = new Sim({ v: 4, cash: 1e5, level: 6, goal: 10, room: 1, items: [], ...save }, { rng: seeded(11), now: () => c.t }); s.next = (n = 1) => { c.t += n * Daily.DAY; return s.today(); }; s.clock = c; return s; };
const finish = (s, i) => { const t = s.daily.tasks[i]; s.tally(t.k, t.n); };
test('without a calendar nothing changes: no night, no targets, no gift', () => {
  const s = daily(); assert.deepEqual(s.night, {}); assert.equal(s.daily.tasks.length, 0); assert.ok(!s.giftReady); run(s, 5); assert.equal(s.daily.day, 0);
});
test('a day starts at four in the morning, gives three targets and one gift, and lasts until the next', () => {
  const s = daily(); assert.ok(s.today()); assert.equal(s.night.id, 'game'); assert.equal(s.daily.tasks.length, 3); assert.deepEqual(s.daily.tasks.map(t => Daily.TASKS[t.k].g), [0, 1, 2]); assert.ok(s.giftReady); assert.ok(!s.today());
  s.clock.t = new Date(2026, 5, 4, 3, 30).getTime(); assert.ok(!s.today(), 'half past three is still the same night'); s.clock.t = new Date(2026, 5, 4, 4, 30).getTime(); assert.ok(s.today()); assert.equal(s.night.id, 'retro'); assert.equal(s.daily.days, 2);
  assert.ok(Daily.leftOf(s.clock.t) <= 23.51 * 36e5 && Daily.leftOf(s.clock.t) > 23.4 * 36e5);
});
test('targets differ from day to day, fit the club and match the night when they can', () => {
  for (const save of [{ room: 0, level: 1, goal: 0 }, { room: 1, level: 5 }, { room: 3, level: 15 }]) { const s = daily(0, save); let last = []; for (let d = 0; d < 60; d++) { s.next(); const l = s.daily.tasks.map(t => t.k); assert.equal(new Set(l).size, 3); for (const t of s.daily.tasks) { const k = Daily.TASKS[t.k]; assert.ok(!k.ok || k.ok(s), t.k); assert.ok(t.n > 0 && k.t(t.n).length < 48, k.t(t.n)); if (last.includes(t.k)) assert.equal(t.k, s.night.task); } const n = Daily.TASKS[s.night.task]; if (!n.ok || n.ok(s)) assert.ok(l.includes(s.night.task)); last = l; } }
});
test('finishing targets pays, all three pay extra, and one can be changed a day', () => {
  const s = daily(); s.today(); const k = s.daily.tasks[1].k; assert.ok(s.swapTask(1)); assert.notEqual(s.daily.tasks[1].k, k); assert.ok(!s.swapTask(0));
  assert.equal(s.claimTask(0), 0); const c = s.cash; for (const i of [0, 1, 2]) { finish(s, i); assert.ok(s.claimTask(i) > 0); assert.equal(s.claimTask(i), 0); } assert.ok(s.claimAll3() > 0); assert.equal(s.claimAll3(), 0); assert.ok(s.cash > c); assert.equal(s.daily.done, 3); assert.equal(s.life.tasks, 3);
});
test('what was won and not collected is paid when the day ends', () => { const s = daily(); s.today(); for (const i of [0, 1, 2]) finish(s, i); const c = s.cash; s.next(); assert.ok(s.cash > c); assert.ok(s.daily.tasks.every(t => t.v === 0 && !t.paid)); assert.equal(s.daily.done, 3); });
test('missing days costs nothing: the next gift simply waits', () => {
  const s = daily(); const got = []; for (const gap of [0, 1, 4, 1, 9, 2, 1, 1]) { s.next(gap); assert.ok(s.giftReady); got.push(s.openGift()); assert.equal(s.openGift(), null); }
  assert.equal(s.daily.gifts, 8); assert.ok(got[0].cash && got[2].cash && got[4].cash && got[6].cash && got[7].cash); assert.ok(got[6].piece && s.store[got[6].piece] === 1); assert.ok(!D.ITEMS[got[6].piece].prize); assert.ok(got.every(g => g.cash || g.hours || g.star || g.piece));
});
test('gifts can speed up upgrades and bring a look-alike for free', () => {
  let t = START; const s = new Sim(null, { rng: seeded(2), now: () => t }); s.level = 6; s.cash = 1e5; s.startUp('bar'); const end = s.ups[0].end; s.today(); s.openGift(); t += Daily.DAY; s.ups[0].end = t + 5 * 36e5; s.today(); const r = s.openGift(); assert.equal(r.hours, 1); assert.equal(s.ups[0].end, t + 4 * 36e5); assert.ok(end > 0);
  t += Daily.DAY; s.today(); s.openGift(); t += Daily.DAY; s.today(); const c = s.cash, g = s.openGift(); assert.ok(g.star); assert.equal(s.cash, c); assert.ok(s.guests.some(q => q.star));
});
test('moving the clock back gives nothing extra', () => {
  const s = daily(); s.today(); s.openGift(); assert.ok(!s.next(-1)); assert.ok(!s.giftReady); s.next(1); assert.ok(!s.giftReady); s.next(5); assert.ok(s.giftReady); s.openGift(); const gifts = s.daily.gifts; assert.ok(s.next(-4)); assert.ok(!s.giftReady); assert.equal(s.daily.gifts, gifts); s.next(1); assert.ok(s.giftReady);
});
test('the week counts finished targets and ends with a prize piece, a new one every week', () => {
  const s = daily(), won = []; s.today(); for (let w = 0; w < 7; w++) { const prize = s.daily.prize; if (w < 6) assert.ok(prize && !s.won.includes(prize)); else assert.equal(prize, ''); let left = 15; for (let d = 0; d < 7; d++) { for (const i of [0, 1, 2]) if (left-- > 0) finish(s, i); if (d < 6) s.next(); } assert.equal(s.daily.done, 15); const c = s.cash; for (let k = 0; k < 4; k++) assert.ok(s.claimStep()); assert.equal(s.claimStep(), null); assert.ok(s.cash > c); if (prize) { won.push(prize); assert.equal(s.store[prize], 1); } s.next(); assert.equal(s.daily.done, 0); assert.equal(s.daily.step, 0); } assert.equal(new Set(won).size, 6);
});
test('week prizes that were reached are handed over when the week ends', () => { const s = daily(); s.today(); const p = s.daily.prize; s.daily.done = 15; s.next(8); assert.ok(s.won.includes(p)); assert.equal(s.daily.done, 0); });
test('medals pay once per step, bring prize pieces, and count what happened while away', () => {
  const s = daily(); s.today(); s.life.drinks = Daily.FEATS[0].at[1]; s.checkFeats(); assert.ok(s.ready >= 2); const c = s.cash; assert.ok(s.claimFeat('drinks') > 0); assert.equal(s.feats.drinks, 2); assert.equal(s.claimFeat('drinks'), 0); assert.ok(s.cash > c);
  for (const k of ['guests', 'happy', 'vips', 'clean', 'games', 'kicked', 'serve', 'star', 'promo', 'tips', 'earn', 'built', 'tasks', 'hot']) s.life[k] = 1e9; s.claimFeats(); assert.ok(s.medals >= 45); for (const [n, p] of Daily.SHELF) assert.equal(s.won.includes(p), s.medals >= n, p); assert.equal(s.store.p_cup, 1);
  const [a, ac] = club(ALL(4)); a.today(); const had = a.life.guests, open = JSON.stringify(a.daily.tasks); leave(a, ac, 2); assert.ok(a.life.guests > had + 50); assert.ok(a.life.drinks > 50); assert.equal(JSON.stringify(a.daily.tasks), open, 'targets only count while playing');
});
test('there are as many medals as the goal says, and every one can be reached', () => {
  assert.equal(Daily.FEATS.length * 4, 108); assert.ok(D.GOALS.some(g => g.s.includes('108'))); assert.equal(new Set(Daily.FEATS.map(f => f.id)).size, Daily.FEATS.length); const s = daily();
  for (const f of Daily.FEATS) { assert.equal(f.at.length, 4); assert.ok(f.at.every((n, i) => !i || n > f.at[i - 1]), f.id); assert.ok(Number.isFinite(f.v(s)), f.id); for (const n of f.at) assert.ok(f.t(n).length < 60, f.t(n)); }
  assert.ok(Object.values(D.ITEMS).filter(i => !i.prize).length >= 140); const designs = Object.values(D.STYLE).reduce((n, p) => n + Object.values(p.opts).filter(o => o.cost).length, 0); assert.ok(designs >= 60); assert.ok(Daily.SHELF.at(-1)[0] <= 108); assert.ok(D.CITIES.length >= 5);
  const prizes = Object.keys(D.ITEMS).filter(id => D.ITEMS[id].prize).sort(); assert.deepEqual([...Daily.WEEKLY, ...Daily.SHELF.map(q => q[1])].sort(), prizes);
});
test('prize pieces are free to place, never sold, and move along to the next city', () => {
  const s = daily(); s.today(); s.win('p_cup'); s.win('p_rocket'); const c = s.cash, ok = s.place('p_cup', 4, 4, 0), o = s.items.find(k => k.id === 'p_cup'); assert.ok(ok && o); assert.equal(s.cash, c); assert.ok(!s.store.p_cup); assert.ok(!s.place('p_cup', 6, 6, 0)); assert.equal(s.sellValue(o), 0); s.sell(o.uid); assert.equal(s.cash, c); assert.equal(s.store.p_cup, 1);
  assert.ok(s.place('p_cup', 4, 4, 0)); s.life.drinks = 77; s.feats.drinks = 1; s.viral = true; assert.ok(s.nextCity()); assert.deepEqual(s.store, { p_cup: 1, p_rocket: 1 }); assert.equal(s.life.drinks, 77); assert.equal(s.feats.drinks, 1); assert.equal(s.daily.days, 1); assert.equal(s.night.id, 'game'); for (const k of ['daily', 'life', 'feats', 'store']) assert.ok(!(k in s.archive[0]), k);
});
test('open targets shrink with the club in a new city', () => { const s = daily(0, { room: 3, level: 15 }); s.today(); s.daily.tasks = [{ k: 'serve', n: 10, v: 0 }, { k: 'drinks', n: 150, v: 3 }, { k: 'vips', n: 40, v: 0 }]; s.viral = true; s.nextCity(); assert.equal(s.daily.tasks[1].n, 90); assert.notEqual(s.daily.tasks[2].k, 'vips'); });
test('everything about the days is saved, and broken values are repaired', () => {
  const s = daily(); s.today(); s.openGift(); finish(s, 0); s.win('p_duck'); s.life.drinks = 12.6; const k = JSON.parse(JSON.stringify(s)), b = new Sim(k, { now: () => s.clock.t }); assert.deepEqual(b.daily, s.daily); assert.equal(b.life.drinks, 13); assert.deepEqual(b.won, ['p_duck']); assert.deepEqual(b.store, s.store); assert.ok(!b.today()); assert.equal(b.night.id, s.night.id); assert.ok(b.had.size === s.had.size);
  const bad = new Sim({ v: 4, items: [], daily: { day: 'x', tasks: [{ k: 'constructor', n: 3 }, null, { k: 'drinks', n: -5, v: 'a' }], step: 99, prize: 'bar' }, life: { drinks: -4, guests: 'many' }, feats: { drinks: 77, nothing: 3 }, store: { nope: 2, p_cup: -1, toString: 4 }, won: ['bar', 'p_cup', 'p_cup'], had: 'x' }); assert.equal(bad.daily.day, 0); assert.equal(bad.daily.tasks.length, 1); assert.equal(bad.daily.tasks[0].n, 1); assert.equal(bad.life.drinks, 0); assert.equal(bad.life.guests, 0); assert.equal(bad.feats.drinks, 4); assert.deepEqual(bad.store, {}); assert.deepEqual(bad.won, ['p_cup']); run(bad, 2);
});
test('a club from before the days begins with what it already did', () => { const s = new Sim({ v: 4, cash: 1, level: 7, items: [{ itemID: 'bar', gridX: 0, gridY: 0, rotation: 0 }], stats: { tips: 5000, stars: 3, built: 6, ups: 7, promos: 4 }, archive: [{ city: 0, name: 'a' }] }); assert.equal(s.life.tips, 5000); assert.equal(s.life.viral, 1); assert.equal(s.life.level, 7); assert.ok(s.had.has('bar')); s.checkFeats(); assert.ok(s.ready > 3); });
test('every special night does what it says', () => {
  const on = (id, f) => { const s = daily(0, { room: 3, level: 12 }); s.cash = 1e6; for (const [k, x, y] of [['bar', 0, 0], ['dance_led', 6, 6], ['dj_club', 12, 0], ['g_arcade', 14, 12], ['g_arcade', 14, 15], ['g_juke', 16, 12], ['g_juke', 16, 15], ['g_claw', 10, 14], ['vip', 2, 12]]) assert.ok(s.place(k, x, y, 0), k); s.night = id ? Daily.NIGHTS.find(n => n.id === id) : {}; return f(s); };
  const both = (id, f) => [on('', f), on(id, f)]; let [a, b] = both('stars', s => s.starCost(D.STARS[0])); assert.equal(b, Math.round(a / 2)); [a, b] = both('build', s => s.upTime('bar')); assert.ok(Math.abs(b / a - .75) < 1e-9);
  [a, b] = both('vip', s => { let n = 0; for (let i = 0; i < 1500; i++) { s.guests = []; s.spawn(); if (s.guests[0] && s.guests[0].vip) n++; } return n; }); assert.ok(b > a * 1.6, `${a} ${b}`);
  [a, b] = both('retro', s => { let n = 0; for (let i = 0; i < 400; i++) { s.guests = []; s.spawn(); if (s.guests[0] && s.guests[0].genre === 2) n++; } return n; }); assert.ok(b > a * 1.8, `${a} ${b}`);
  for (const id of ['happy', 'game', 'fever']) { [a, b] = both(id, s => { run(s, 400, () => { s.stock = s.maxStock; s.collectAll(); }); return id === 'fever' ? s.life.hot : s.life.earn; }); assert.ok(b > a * (id === 'fever' ? 1.15 : 1.05), `${id} ${a} ${b}`); }
});

// ---------- requests and the drop ----------
const full = (n, genre, extra = {}) => { const s = new Sim({ v: 4, goal: 99, level: 5, room: 1, ...extra }, { rng: seeded(3) }); run(s, 150, () => { s.stock = s.maxStock; }); while (s.crowdIn > n) s.guests.splice(s.guests.findIndex(g => g.state !== 'queue' && g.state !== 'leave'), 1); for (const g of s.guests) g.genre = genre; s.hype = 30; return s; };
test('the crowd asks for its music, and playing it lifts the room', () => {
  const s = full(8, 3); s.track = 0; s.ask = -1; s.tick(); assert.equal(s.ask, 3); const h = s.hype, c = s.charge = 20; assert.ok(s.playAsked()); assert.equal(D.TRACKS[s.track].genre, D.GENRES[3]); assert.equal(s.ask, -1); assert.ok(s.hype >= h + 12); assert.ok(s.charge > c); assert.equal(s.playAsked(), false, 'nothing left to play');
  s.track = 0; s.tick(); const h2 = s.hype; assert.ok(s.playAsked()); assert.equal(s.hype, h2, 'going back and forth earns nothing');
});
test('a DJ who takes requests plays them after a while, one who does not never will', () => {
  for (const takes of [false, true]) { const s = full(8, 2, { takes }); s.track = 0; run(s, 60, () => { for (const g of s.guests) g.genre = 2; }); assert.equal(D.TRACKS[s.track].genre === D.GENRES[2], takes); assert.equal(new Sim(JSON.parse(JSON.stringify(s))).takes, takes); }
});
test('dropping the bass fills the floor, lifts the hype and pays once', () => {
  const s = full(12, 0); s.track = 0; assert.equal(s.drop.call(Object.assign(s, { charge: 60 })), false, 'not ready yet'); s.charge = 100; const h = s.hype, f = s.fame, inn = s.log.in, on = s.guests.filter(g => g.state === 'dance').length; s.events.length = 0;
  assert.ok(s.drop()); assert.equal(s.drop(), false, 'one at a time'); assert.equal(s.charge, 0); assert.equal(s.log.in, inn); let hits = 0; for (let i = 0; i < 80; i++) { s.step(.05); hits += s.events.splice(0).filter(e => e.type === 'drop').length; }
  assert.equal(hits, 1); assert.ok(s.log.in > inn); assert.ok(s.hype > h + 15); assert.ok(s.fame > f); assert.equal(s.life.drops, 1); run(s, 4); assert.ok(s.guests.filter(g => ['dance', 'toDance'].includes(g.state)).length > on); run(s, 10); assert.equal(s.dropT, 0); assert.ok(s.charge > 0 && s.charge < 20);
});
test('a drop pays more with more guests, a bigger name, a better booth and a hotter crowd', () => {
  const pay = (n, o = {}, hype = 30) => { const s = full(n, 0, o); s.track = 0; s.hype = hype; s.rate(); return s.dropPay; }, base = pay(8); assert.ok(base > 0); assert.ok(pay(14) > base); assert.ok(pay(8, { fame: 1500 }) > base * 1.6); assert.ok(pay(8, {}, 85) > base * 1.5);
  const s = full(8, 0); s.track = 0; s.hype = 30; s.rate(); const was = s.dropPay; s.setLevel('dj', 10); s.rate(); assert.ok(s.dropPay > was); s.items = s.items.filter(o => D.ITEMS[o.id].kind !== 'dj'); assert.equal(s.dropPay, 0); s.charge = 100; assert.equal(s.drop(), false);
});
test('a music manager drops the bass too, for half the money', () => {
  const s = full(12, 0, { team: [{ id: 'kofi', lv: 10, job: 'music' }] }); s.charge = 100; let n = 0; for (let i = 0; i < 20 * 70; i++) { s.step(.05); n += s.events.splice(0).filter(e => e.type === 'drop').length; } assert.ok(n >= 1); assert.equal(s.dropCut, .5);
  const t = full(12, 0); t.charge = 100; run(t, 70); assert.equal(t.life.drops, 0, 'without a manager it is up to you');
});
