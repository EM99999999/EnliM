// The whole game simulation, with no graphics. Movement runs every frame,
// decisions and economy run on a fixed half-second tick.
(function (root) {
  const node = typeof module !== 'undefined';
  const D = node ? require('./data.js') : root.D, G = node ? require('./grid.js') : root.G;
  const { UP, upTime, upCost, adCut, atLevel, ITEMS, SIZES, DRINKS, TINTS, LIGHTS, ROLES, GENRES, TRACKS, STARS, CITIES, WALLS, FLOORS, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS, DOOR_X, HYPE, GOALS } = D;
  const { Grid, rot, footprint, anchors } = G;
  const TICK = .5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const START_ITEMS = [
    { id: 'bar', x: 0, y: 0, r: 0 }, { id: 'dj', x: 5, y: 0, r: 0 }, { id: 'dance', x: 5, y: 3, r: 0 },
    { id: 'plant_fern', x: 9, y: 0, r: 0 }, { id: 'sofa_pallet', x: 7, y: 8, r: 2 }, { id: 'table_barrel', x: 3, y: 6, r: 0 },
  ];
  const int = (v, a, b, d) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : d;
  const pick = (v, list, d) => list.includes(v) ? v : d;
  const cleanLook = l => {
    l = l && typeof l === 'object' ? l : {};
    return { skin: int(l.skin, 0, SKINS.length - 1, 2), hair: pick(l.hair, HAIRC, HAIRC[0]), hs: pick(l.hs, HAIRS, 'quiff'), fit: pick(l.fit, FITS, 'jacket'), top: pick(l.top, COLORS, '#7d1022'), bot: pick(l.bot, COLORS, '#121116'), acc: pick(l.acc, ACCS, '') };
  };

  // Saves from before furniture models existed had upgrade levels. Turn those into the matching models.
  const OLD = { bar: ['bar', 'bar_cocktail', 'bar_copper', 'bar_copper', 'bar_copper'], dance: ['dance', 'dance_disco', 'dance_led', 'dance_mirror', 'dance_mirror'], dj: ['dj', 'dj_vinyl', 'dj_club', 'dj_arch', 'dj_arch'] };
  // Goals were added in version 3. Old goal number -> new one.
  const GOAL3 = [0, 1, 2, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17];
  function modernise(s) {
    if (+s.v >= 1 && +s.v < 3 && s.goal) s = { ...s, goal: GOAL3[Math.min(15, Math.max(0, Math.round(+s.goal) || 0))] };
    if (!s.upgrades || typeof s.upgrades !== 'object' || +s.v >= 2) return s;
    const u = s.upgrades, lv = { bar: int(u.bar, 1, 5, 1), dance: int(u.dance, 1, 5, 1), dj: int(u.sound, 1, 5, 1) }, back = [0, 0, 0, 0, 3000, 8000][lv.bar] + (lv.dance > 4 ? 5000 : 0) + (lv.dj > 4 ? 5000 : 0);
    return { ...s, v: 2, cash: int(s.cash, 0, 1e9, 500) + back, items: Array.isArray(s.items) ? s.items.map(o => { const id = o && (o.itemID || o.id); return Object.prototype.hasOwnProperty.call(OLD, id) ? { ...o, itemID: OLD[id][lv[id] - 1] } : o; }) : s.items };
  }
  let nonce = 0;
  class Sim {
    constructor(save, opts = {}) {
      this.rng = opts.rng || Math.random; this.now = opts.now || Date.now; this.visiting = !!opts.visiting;
      this.nextId = 1; this.events = []; this.grid = new Grid();
      this.load(save || {});
    }

    // ---------- save and load ----------
    load(s) {
      s = modernise(s && typeof s === 'object' ? s : {});
      this.nonce = ++nonce;
      this.name = String(s.name || 'Club Nova').slice(0, 24);
      this.city = int(s.city, 0, 999, 0);
      this.cash = Math.max(0, int(s.cash, 0, 1e9, 500)); this.level = int(s.level, 1, 99, 1); this.xp = int(s.xp, 0, 1e7, 0);
      this.fame = Math.max(0, +s.fame || 0); this.room = int(s.room, 0, 3, 0);
      this.viral = !!s.viral;
      this.track = int(s.track, 0, TRACKS.length - 1, 0);
      this.wall = int(s.wall, 0, WALLS.length - 1, 0); this.floor = int(s.floor, 0, FLOORS.length - 1, 0); this.light = int(s.light, 0, LIGHTS.length - 1, 0);
      this.owned = Array.isArray(s.owned) ? s.owned.map(String).slice(0, 20) : ['w0', 'f0'];
      this.avatar = cleanLook(s.avatar);
      this.tips = int(s.tips, 0, 1e7, Array.isArray(s.items) ? 0 : 25); this.goal = int(s.goal, 0, GOALS.length, 0); this.goalDone = false;
      const st = s.stats || {}; this.stats = {}; for (const k of ['tips', 'refills', 'promos', 'stars', 'ups', 'built', 'ads']) this.stats[k] = int(st[k], 0, 1e9, 0);
      this.archive = Array.isArray(s.archive) ? s.archive.slice(-12) : [];
      this.loadLevels(s);
      this.items = []; this.grid.rebuild([], SIZES[this.room].n);
      for (const o of (Array.isArray(s.items) ? s.items : START_ITEMS).slice(0, 400)) {
        const id = o && (o.itemID || o.id); if (!Object.prototype.hasOwnProperty.call(ITEMS, id)) continue;
        const x = int(o.gridX ?? o.x, 0, 19, 0), y = int(o.gridY ?? o.y, 0, 19, 0), r = int(o.rotation ?? o.r, 0, 3, 0);
        if (this.grid.whyNot(this.items, id, x, y, r)) continue;
        this.items.push({ uid: this.nextId++, id, x, y, r, c: ITEMS[id].tint ? int(o.color, 0, TINTS.length - 1, 0) : 0 }); this.grid.rebuild(this.items, SIZES[this.room].n);
      }
      this.stock = int(s.stock, 0, this.maxStock, this.maxStock);
      this.staff = [];
      for (const m of (Array.isArray(s.staff) ? s.staff : [{ role: 'bartender', skillLevel: 1 }]).slice(0, 12))
        if (m && Object.prototype.hasOwnProperty.call(ROLES, m.role)) this.addStaff(m.role, int(m.skillLevel, 1, 5, 1));
      this.guests = []; this.tickets = []; this.coins = []; this.trash = []; this.claims = new Map();
      this.cool = {}; this.hype = 0; this.promoT = 0; this.sour = 0; this.spawnT = 0; this.acc = 0; this.time = 0;
      this.crowd = this.track; this.crowdT = 90; this.checkT = 0;
      this.player = this.agent('player', this.avatar, DOOR_X + 1.5, this.grid.size - 1.5); this.player.speed = 2.6;
      this.rate();
    }
    toJSON() {
      return {
        v: 3, name: this.name, city: this.city, cash: Math.round(this.cash), level: this.level, xp: Math.round(this.xp), fame: Math.round(this.fame), viral: this.viral, room: this.room, tips: Math.round(this.tips), goal: this.goal, stats: this.stats,
        stock: this.stock, track: this.track, wall: this.wall, floor: this.floor, light: this.light, owned: this.owned, avatar: this.avatar, archive: this.archive,
        lv: this.lv, ups: this.ups.map(u => ({ id: u.id, end: Math.round(u.end) })),
        items: this.items.map(o => ({ itemID: o.id, gridX: o.x, gridY: o.y, rotation: o.r, color: o.c })),
        staff: this.staff.map(m => ({ staffID: m.id, role: m.role, skillLevel: m.skill })),
      };
    }

    // ---------- upgrade levels ----------
    loadLevels(s) {
      this.lv = {}; this.memo = {}; this.ups = []; this.fresh = []; const own = id => Object.prototype.hasOwnProperty.call(ITEMS, id), t = this.now();
      if (s.lv && typeof s.lv === 'object') { for (const id in s.lv) if (own(id)) { const n = int(s.lv[id], 1, 9999, 1); if (n > 1) this.lv[id] = n; } }
      // Clubs from before levels existed: their bars held more than a level 1 bar does now, so they start at level 3.
      else if (Array.isArray(s.items)) for (const o of s.items) { const id = o && (o.itemID || o.id); if (own(id) && ITEMS[id].kind === 'bar') this.lv[id] = 3; }
      for (const u of Array.isArray(s.ups) ? s.ups.slice(0, 9) : []) if (u && own(u.id) && Number.isFinite(+u.end) && !this.upOf(u.id)) {
        const total = upTime(u.id, this.lvOf(u.id)) * 6e4; this.ups.push({ id: u.id, total, end: t + clamp(+u.end - t, 0, total) }); // a changed clock cannot make it longer
      }
    }
    lvOf(id) { return this.lv[id] || 1; }
    stat(id) { return this.memo[id] || (this.memo[id] = atLevel(id, this.lvOf(id))); }
    setLevel(id, n) { this.lv[id] = n; this.memo = {}; }
    get topLevel() { return Math.max(1, ...Object.values(this.lv)); }
    // How many upgrades can run at once. Every new city adds a builder.
    get crew() { return 2 + Math.min(3, this.city); }
    upOf(id) { return this.ups.find(u => u.id === id); }
    upLeft(u) { return clamp(u.end - this.now(), 0, u.total); }
    upCost(id) { return this.price(upCost(id, this.lvOf(id))); }
    upTime(id) { return upTime(id, this.lvOf(id)); }
    whyNotUp(id) { return !this.has(id) ? 'Buy one first' : this.upOf(id) ? 'Already being upgraded' : this.ups.length >= this.crew ? 'Your builders are busy' : ''; }
    startUp(id) {
      const why = this.whyNotUp(id); if (why) { this.say('toast', { text: why }); return false; }
      if (!this.pay(this.upCost(id))) return false; const total = this.upTime(id) * 6e4;
      this.ups.push({ id, total, end: this.now() + total }); this.stats.ups++; this.say('upstart', { id }); this.checkGoal(); return true;
    }
    // One watched ad. Returns the minutes it took off.
    adMinutes(u) { return Math.min(this.upLeft(u) / 6e4, adCut(u.total / 6e4)); }
    rush(id) { const u = this.upOf(id); if (!u) return 0; const m = this.adMinutes(u); u.end -= adCut(u.total / 6e4) * 6e4; this.stats.ads++; this.checkUps(); return m; }
    checkUps() { const t = this.now(); for (const u of [...this.ups]) if (u.end <= t) { // done
      this.ups = this.ups.filter(k => k !== u); const n = this.lvOf(u.id) + 1, room = this.maxStock; this.setLevel(u.id, n); this.stats.built++; this.stock = Math.min(this.maxStock, this.stock + this.maxStock - room);
      this.addXp(6 + n * 2); this.fresh.push({ id: u.id, level: n }); this.rate(); this.say('upgraded', { id: u.id, level: n });
    } }

    // ---------- derived values ----------
    get maxStock() { return Math.max(20, this.kind('bar').reduce((s, o) => s + this.stat(o.id).store, 0)); }
    kind(k) { return this.items.filter(o => ITEMS[o.id].kind === k); }
    best(k) { return this.kind(k).reduce((m, o) => Math.max(m, ITEMS[o.id].tier), 0); }
    // The best speakers in the club lift every tip.
    get sound() { return this.kind('speaker').reduce((m, o) => Math.max(m, this.stat(o.id).tip), 1); }
    get dj() { const o = this.kind('dj')[0]; return o ? this.stat(o.id) : null; }
    get lightColors() { return LIGHTS[this.light][1] || this.cityInfo.light; }
    get cityInfo() { const c = CITIES[this.city % CITIES.length], tour = Math.floor(this.city / CITIES.length); return { ...c, goal: Math.round(c.goal * (1 + tour)), price: c.price * (1 + tour * .5) }; }
    get bonus() { return 1 + this.city * .1; }
    get cap() { return SIZES[this.room].cap; }
    get xpNeed() { return Math.round(45 * Math.pow(this.level, 1.45)); }
    price(base) { return Math.round(base * this.cityInfo.price / 5) * 5; }
    count(role) { return this.staff.filter(m => m.role === role).length; }
    get luxury() { return Math.round(this.items.reduce((s, o) => s + this.stat(o.id).decor, 0) * 10) + (this.wall ? 20 : 0) + (this.floor ? 20 : 0); }
    get tier() { let i = 0; HYPE.forEach((h, k) => { if (this.hype >= h[1]) i = k; }); return i; }
    get mult() { return HYPE[this.tier][2]; }
    get hot() { return this.tier === HYPE.length - 1; }
    get jarMax() { return 100 + this.level * 100; }
    get tipTotal() { return this.tips + this.coins.reduce((s, c) => s + c.v, 0); }
    has(id) { return this.items.some(o => o.id === id || ITEMS[o.id].kind === id); }
    byUid(uid) { return this.items.find(o => o.uid === uid); }
    say(type, data) { if (this.events.length < 200) this.events.push({ type, ...data }); }
    earn(n, x, y) { n = Math.round(n * this.bonus); this.cash += n; this.say('cash', { n, x, y }); }
    addXp(n) {
      this.xp += n;
      while (this.xp >= this.xpNeed) { this.xp -= this.xpNeed; this.level++; this.say('level', { level: this.level }); }
    }
    pay(n) { if (this.cash < n) { this.say('toast', { text: `You need $${n - Math.floor(this.cash)} more` }); return false; } this.cash -= n; return true; }

    // ---------- player actions ----------
    whyNot(id, x, y, r, ignore) {
      const it = ITEMS[id];
      if (!ignore && it.max && this.kind(it.kind).length >= it.max) return `Only ${it.max} per club`;
      return this.grid.whyNot(this.items, id, x, y, r, ignore);
    }
    place(id, x, y, r) {
      if (this.level < ITEMS[id].lvl) return false;
      const why = this.whyNot(id, x, y, r); if (why) { this.say('toast', { text: why }); return false; }
      if (!this.pay(this.price(ITEMS[id].cost))) return false;
      this.items.push({ uid: this.nextId++, id, x, y, r, c: 0 }); this.addXp(4 + (ITEMS[id].tier || 1) * 2); this.relayout(); return true;
    }
    move(uid, x, y, r) {
      const o = this.byUid(uid); if (!o) return false;
      const why = this.whyNot(o.id, x, y, r, uid); if (why) { this.say('toast', { text: why }); return false; }
      Object.assign(o, { x, y, r }); this.relayout(uid); return true;
    }
    // Replace a piece with another model. The old one is traded in.
    swapCost(uid, id) { const o = this.byUid(uid); return this.price(ITEMS[id].cost) - (o ? this.sellValue(o) : 0); }
    swap(uid, id, x, y, r) {
      const o = this.byUid(uid); if (!o || this.level < ITEMS[id].lvl) return false;
      const why = this.whyNot(id, x, y, r, uid); if (why) { this.say('toast', { text: why }); return false; }
      const cost = this.swapCost(uid, id); if (cost > 0) { if (!this.pay(cost)) return false; } else this.cash -= cost;
      // Know-how carries over: the new model starts at half the level of the one it replaces.
      const head = this.headStart(o.id, id); if (head > this.lvOf(id)) this.setLevel(id, head);
      if (!ITEMS[id].tint) o.c = 0; Object.assign(o, { id, x, y, r }); this.addXp(4 + (ITEMS[id].tier || 1) * 2); this.relayout(uid); this.stock = Math.min(this.stock, this.maxStock); return true;
    }
    headStart(from, to) { return ITEMS[from].kind && ITEMS[from].kind === ITEMS[to].kind ? Math.max(this.lvOf(to), Math.ceil(this.lvOf(from) / 2)) : this.lvOf(to); }
    tint(uid, c) { const o = this.byUid(uid); if (o && ITEMS[o.id].tint && TINTS[c]) { o.c = c; this.look = (this.look || 0) + 1; } }
    sellValue(o) { return Math.round(this.price(ITEMS[o.id].cost) * .6); }
    sell(uid) { const o = this.byUid(uid); if (!o) return; this.cash += this.sellValue(o); this.items = this.items.filter(i => i !== o); this.relayout(uid); this.stock = Math.min(this.stock, this.maxStock); }
    // Furniture changed: refresh the walk map and re-plan everyone affected.
    relayout(changed) {
      this.grid.rebuild(this.items, SIZES[this.room].n);
      for (const g of this.guests) {
        if (g.state === 'queue') continue;
        if (changed && g.claimUid === changed) { this.release(g); g.path = null; g.state = 'idle'; }
        else if (g.path) this.repath(g);
      }
      for (const m of this.staff) if (m.path) this.repath(m);
      if (this.player.path) this.repath(this.player);
      this.trash = this.trash.filter(t => this.grid.walk(Math.floor(t.x), Math.floor(t.y)));
      this.assignBars(); this.rate();
    }
    expand() {
      const nx = SIZES[this.room + 1]; if (!nx || !this.pay(this.price(nx.cost))) return false;
      this.room++; this.addXp(40); this.relayout(); this.say('expand', { name: nx.name }); return true;
    }
    addStaff(role, skill) {
      const m = this.agent('staff', { skin: Math.floor(this.rng() * 5), hair: HAIRC[Math.floor(this.rng() * 3)], hs: role === 'bouncer' ? 'bald' : HAIRS[Math.floor(this.rng() * 5)], fit: role === 'bartender' ? 'vest' : role === 'cleaner' ? 'shirt' : 'jacket', big: role === 'bouncer', top: { bartender: '#121116', bouncer: '#0c0b0e', cleaner: '#34343b', manager: '#10233f' }[role], bot: '#0c0b0e', acc: role === 'bouncer' ? 'shades' : '' }, DOOR_X + .5, this.grid.size - .5);
      Object.assign(m, { role, skill, px: 1, ticket: null, t: 0, speed: 1.6 + skill * .2 }); this.staff.push(m); this.assignBars(); return m;
    }
    hire(role) {
      const n = this.staff.filter(m => m.role === role).length, R = ROLES[role];
      if (n >= R.max || !this.pay(this.price(R.cost * (n + 1)))) return false; this.addStaff(role, 1); this.addXp(10); return true;
    }
    trainCost(m) { return this.price(150 * m.skill * m.skill); }
    train(id) { const m = this.staff.find(s => s.id === id); if (!m || m.skill >= 5 || !this.pay(this.trainCost(m))) return false; m.skill++; m.speed = 1.6 + m.skill * .2; this.addXp(8); return true; }
    get restockCost() { return Math.ceil((this.maxStock - this.stock) * 1.5); }
    restock() {
      const unit = 1.5, n = Math.min(this.maxStock - this.stock, Math.floor(this.cash / unit));
      if (n <= 0) return false; this.cash -= Math.ceil(n * unit); this.stock += n; this.stats.refills++; this.say('restock', {}); return true;
    }
    paint(kind, i) {
      const key = kind[0] + i, cost = { wall: WALLS, floor: FLOORS, light: LIGHTS }[kind][i][2];
      if (!this.owned.includes(key)) { if (!this.pay(this.price(cost))) return false; this.owned.push(key); }
      this[kind] = i; this.rate(); return true;
    }
    hireStar(id) {
      const s = STARS.find(x => x.id === id);
      if (this.level < s.lvl || this.cool[id] > 0 || this.guests.some(g => g.star)) return false;
      if (!this.pay(this.price(s.cost))) return false;
      const g = this.agent('guest', s.look, DOOR_X + .5, this.grid.size + 1.2);
      Object.assign(g, { star: s, state: 'arrive', life: 45, genre: GENRES.indexOf(s.genre), vip: true, thirst: 0, hype: 100, bladder: 0, patience: 1e9, starT: 0 });
      this.guests.push(g); this.cool[id] = 150; this.stats.stars++; this.enter(g); this.say('star', { name: s.name }); return true;
    }
    nextCity() {
      if (!this.viral) return false;
      const { archive, ups, ...old } = this.toJSON();
      this.load({ city: this.city + 1, avatar: this.avatar, name: this.name, items: START_ITEMS.slice(0, 3), archive: [...archive, old], lv: this.lv, ups: this.ups });
      this.say('city', {}); return true;
    }
    collect(id) { const c = this.coins.find(k => k.id === id); if (!c) return; this.coins = this.coins.filter(k => k !== c); this.stats.tips += c.v; this.earn(c.v, c.x, c.y); this.addXp(1); }
    // One tap collects the tip jar and everything on the floor.
    collectAll() {
      const n = this.tipTotal; if (n < 1) return 0; const got = Math.round(n * this.bonus);
      this.addXp(Math.min(12, this.coins.length + 1)); this.coins = []; this.tips = 0; this.stats.tips += n; this.cash += got; this.say('tips', { n: got }); return got;
    }
    get promoCost() { return this.price(80); }
    // free = paid for by watching an ad, which also skips the wait
    promote(free) {
      if (this.promoT > 0 || !free && (this.cool.promo > 0 || !this.pay(this.promoCost))) return false;
      this.promoT = 60; this.cool.promo = 180; this.stats.promos++; this.addXp(6); this.say('promo', {}); return true;
    }
    claimGoal() { const g = GOALS[this.goal]; if (!g || !this.goalDone) return 0; const r = this.price(g.r); this.cash += r; this.goal++; this.goalDone = false; this.addXp(10); this.checkGoal(); this.say('goal', { n: r }); return r; }
    checkGoal() { const g = GOALS[this.goal]; if (g && !this.goalDone && g.p(this) >= 1) this.goalDone = true; }
    // The owner serves a waiting guest in person, straight away.
    serveNow(id) {
      const g = this.guests.find(x => x.id === id && x.state === 'waitDrink'); if (!g) return false;
      if (this.stock <= 0) { this.say('toast', { text: 'The bar is empty. Tap the tank to refill' }); return false; }
      const t = g.ticket; this.sale(g); if (t) { t.dead = true; for (const m of this.staff) if (m.ticket === t) m.ticket = null; } this.addXp(1); return true;
    }
    clean(id) { const n = this.trash.length; this.trash = this.trash.filter(t => t.id !== id); if (this.trash.length < n) { this.addXp(1); this.say('clean', {}); } }
    kick(id) { const g = this.guests.find(x => x.id === id && x.trouble && x.state !== 'leave'); if (!g) return; this.fame += 1; this.addXp(3); this.leave(g, 'kicked'); this.say('kick', {}); }
    walkPlayer(x, y) { this.goTo(this.player, x, y); }

    // ---------- agents ----------
    agent(kind, look, x, y) { return { id: this.nextId++, kind, look, x, y, face: 0, speed: 1.5, path: null, stuck: 0, ghost: 0, moving: false }; }
    tile(a) { return [clamp(Math.floor(a.x), 0, this.grid.size - 1), clamp(Math.floor(a.y), 0, this.grid.size - 1)]; }
    goTo(a, x, y) { const [sx, sy] = this.tile(a), p = this.grid.path(sx, sy, x, y); if (!p) return false; a.path = p; a.goal = [x, y]; a.stuck = 0; a.sit = null; return true; }
    repath(a) { if (a.state === 'leave' && !a.goal) return; const g = a.goal; if (!g || !this.goTo(a, g[0], g[1])) { a.path = null; if (a.kind === 'guest') { this.release(a); a.state = 'idle'; } } }
    claim(g, o, i) { const k = o.uid + ':' + i; this.claims.set(k, g.id); g.claim = k; g.claimUid = o.uid; g.claimIdx = i; }
    release(g) {
      if (g.claim) this.claims.delete(g.claim); g.claim = null; g.claimUid = 0; g.sit = null;
      if (g.ticket) { g.ticket.dead = true; this.tickets = this.tickets.filter(t => t !== g.ticket); g.ticket = null; }
    }
    freeAnchors(id) {
      const out = [];
      for (const o of this.items) if (o.id === id || ITEMS[o.id].kind === id) anchors(o).forEach(([x, y], i) => { if (!this.claims.has(o.uid + ':' + i) && this.grid.walk(x, y)) out.push({ o, i, x, y }); });
      return out;
    }
    nearest(a, list) { return list.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; }

    // Local steering: follow the A* waypoints, sidestep neighbours, never enter furniture.
    steer(a, dt) {
      a.moving = false; if (!a.path) return false;
      if (!a.path.length) { a.path = null; return true; }
      const last = a.path.length === 1, tx = a.path[0][0] + .5, ty = a.path[0][1] + .5, dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
      if (d < (last ? .12 : .35)) { a.path.shift(); a.stuck = 0; if (!a.path.length) { a.path = null; return true; } return false; }
      let vx = dx / d, vy = dy / d;
      if (a.ghost > 0) a.ghost -= dt; else for (const o of this.bodies) {
        if (o === a) continue; const ex = a.x - o.x, ey = a.y - o.y, e = Math.hypot(ex, ey);
        if (e > .6 || e < .001) continue; const f = (.6 - e) / .6;
        vx += ex / e * f * 1.3 - ey / e * f * .7; vy += ey / e * f * 1.3 + ex / e * f * .7;
      }
      const m = Math.hypot(vx, vy) || 1, s = Math.min(a.speed * dt, d) / Math.max(m, .6);
      const nx = a.x + vx * s, ny = a.y + vy * s, cx = Math.floor(a.x), cy = Math.floor(a.y), inside = this.grid.walk(cx, cy);
      if (!inside || this.grid.walk(Math.floor(nx), cy)) a.x = nx;
      if (!inside || this.grid.walk(Math.floor(a.x), Math.floor(ny))) a.y = ny;
      a.face = Math.atan2(vx, vy); a.moving = true; a.stuck += dt;
      if (a.stuck > 2) { a.stuck = 0; a.ghost = 1.2; this.repath(a); }
      return false;
    }

    // ---------- guest state machine ----------
    spawn() {
      const vip = this.rng() < this.kind('vip').reduce((m, o) => Math.max(m, this.stat(o.id).share), 0), r = () => this.rng();
      const any = l => l[Math.floor(r() * l.length)], fem = r() < .5, fit = any(fem ? ['dress', 'dress', 'sequin', 'crop'] : ['jacket', 'shirt', 'shirt', 'leather', 'vest']);
      const look = {
        skin: Math.floor(r() * 5), hair: any(HAIRC), hs: any(fem ? ['long', 'long', 'bob', 'bun', 'afro', 'fringe', 'curls', 'pony', 'braids'] : ['short', 'short', 'quiff', 'slick', 'shag', 'afro', 'mohawk', 'bald']), fit,
        top: vip ? any(['#b18a4a', '#e9e4da', '#121116']) : any(COLORS), bot: fem ? '#121116' : any(['#121116', '#121116', '#34343b', '#10233f', '#4a3327']), acc: vip ? any(['shades', fem ? 'earrings' : 'chain']) : r() < .45 ? any(fem ? ['earrings', 'earrings', 'shades'] : ['shades', 'hat', 'chain', 'beard', 'beard']) : '',
      };
      const g = this.agent('guest', look, DOOR_X + .5 + 6, this.grid.size + 1.2);
      Object.assign(g, {
        state: 'queue', vip, genre: r() < (this.promoT > 0 ? .85 : .7) ? (this.promoT > 0 ? GENRES.indexOf(TRACKS[this.track].genre) : this.crowd) : Math.floor(r() * GENRES.length), trouble: !vip && r() < .07,
        thirst: 40 + r() * 50, hype: 20 + r() * 40, bladder: r() * 30, patience: 100, life: 55 + r() * 40 + (this.dj ? this.dj.tier * 5 : 0), t: 0, wait: 0, spent: 0,
      });
      this.guests.push(g);
    }
    enter(g) { g.state = 'idle'; g.x = DOOR_X + .5; g.y = this.grid.size - .4; if (!g.star) { this.earn(2 + Math.min(8, this.fame / 150) + (g.vip ? 10 : 0), g.x, g.y); this.addXp(1); } }
    leave(g, why) {
      this.release(g); g.state = 'leave'; g.why = why; g.path = null;
      if (why === 'angry') { this.sour = Math.min(25, this.sour + 2.5); this.fame = Math.max(0, this.fame - 1); }
      if (why === 'happy' && !g.star) { this.fame += .6 + this.rating / 80; this.addXp(1); }
      this.goTo(g, ...this.grid.door) || (g.gone = true);
    }
    decide(g) {
      if (g.life <= 0) return this.leave(g, 'happy');
      if (g.patience <= 0) return this.leave(g, 'angry');
      const tryAnchor = (id, state) => {
        const free = this.freeAnchors(id), best = g.vip && id !== 'wc' ? Math.max(...free.map(f => ITEMS[f.o.id].tier)) : 0, spot = this.nearest(g, best > 0 ? free.filter(f => ITEMS[f.o.id].tier === best) : free); if (!spot || !this.goTo(g, spot.x, spot.y)) return false;
        this.claim(g, spot.o, spot.i); g.state = state; return true;
      };
      if (g.bladder > 75) { if (tryAnchor('wc', 'toWc')) return; if (!this.has('wc')) { g.patience -= 4; g.bladder = 55; g.want = 'wc'; } }
      if (g.thirst > 70) { if (tryAnchor('bar', 'toBar')) return; g.patience -= 3; g.want = 'drink'; }
      if (g.vip && !g.star && this.rng() < .85 && tryAnchor('vip', 'toSeat')) return;
      if (g.drink > 2 && !g.star && this.rng() < .5 && tryAnchor('table', 'toTable')) return;
      if (!g.star && this.rng() < .18 && tryAnchor('sofa', 'toSeat')) return;
      if (g.hype > 50 || g.star) {
        const free = [];
        for (const o of this.items) if (ITEMS[o.id].zone === (g.vip && !g.star && this.rng() < .4 ? 'VIP' : 'Dance floor'))
          for (const [x, y] of footprint(o.id, o.x, o.y, o.r)) if (this.grid.walk(x, y) && !this.claims.has('d' + x + ',' + y)) free.push([x, y]);
        const any = () => free[Math.floor(this.rng() * free.length)], tipAt = q => { const o = this.byUid(this.grid.at(q[0], q[1]).floor); return o && this.stat(o.id).tip || 0; };
        let c = any(); if (c) { const e = any(); if (tipAt(e) > tipAt(c)) c = e; }
        if (c && this.goTo(g, c[0], c[1])) { g.claim = 'd' + c[0] + ',' + c[1]; this.claims.set(g.claim, g.id); g.claimUid = this.grid.at(c[0], c[1]).floor; g.state = 'toDance'; return; }
      }
      if (this.rng() < .5 && tryAnchor('sofa', 'toSeat')) return;
      const x = Math.floor(this.rng() * this.grid.size), y = Math.floor(this.rng() * this.grid.size);
      if (this.goTo(g, x, y)) g.state = 'wander';
    }
    arrive(g) {
      const o = this.byUid(g.claimUid), lookAtItem = () => { g.face = -o.r * Math.PI / 2 + Math.PI; };
      g.t = 0;
      if (g.state === 'toBar' && o) { g.state = 'waitDrink'; g.wait = 0; lookAtItem(); g.ticket = { guest: g, bar: o.uid, idx: g.claimIdx, taken: false }; this.tickets.push(g.ticket); }
      else if (g.state === 'toWc') { g.state = 'wc'; lookAtItem(); }
      else if (g.state === 'toDance') g.state = 'dance';
      else if (g.state === 'toSeat' && o) { const it = ITEMS[o.id], [x, y, q = 0] = it.seats[g.claimIdx], [a, b] = rot(x, y, it.w, it.d, o.r); g.state = 'sit'; g.face = -(o.r + q) * Math.PI / 2; g.sit = [o.x + a + .5 + Math.sin(g.face) * .22, o.y + b + .5 + Math.cos(g.face) * .22]; } // near the front edge, so the legs hang free
      else if (g.state === 'toTable' && o) { g.state = 'table'; g.face = Math.atan2(o.x + .5 - g.x, o.y + .5 - g.y); }
      else if (g.state === 'leave') g.gone = true;
      else g.state = 'pause';
    }
    think(g) {
      if (g.state === 'queue') { g.patience -= 1; if (g.patience <= 0) { g.gone = true; this.sour = Math.min(25, this.sour + 1); } return; }
      if (g.state === 'leave') return;
      const match = this.has('dj') && TRACKS[this.track].genre === GENRES[g.genre]; g.match = match;
      g.life -= TICK; g.t += TICK;
      g.thirst = Math.min(100, g.thirst + (g.state === 'dance' ? 1.35 : .55)); g.bladder = Math.min(100, g.bladder + .25);
      if (this.has('dj')) g.hype = Math.min(100, g.hype + (match ? 1.6 : .5) + Math.min(1.5, this.dj.hype * .0625));
      if (!match && !g.star) g.patience -= .35;
      if (g.star) this.starTick(g, match);
      if (g.trouble && this.rng() < .03) this.dropTrash(g);
      switch (g.state) {
        case 'idle': this.decide(g); break;
        case 'pause': if (g.t > 1.5) g.state = 'idle'; break;
        case 'waitDrink': g.wait += TICK; g.patience -= this.stock ? 1.8 : 3; if (g.patience <= 0) this.leave(g, 'angry'); break;
        case 'wc': if (g.t > this.stat('wc').visit) { this.tips = Math.min(Math.max(this.tips, this.jarMax), this.tips + this.stat('wc').fee); g.bladder = 0; g.patience = Math.min(100, g.patience + 10); this.release(g); g.state = 'idle'; } break;
        case 'sit': case 'table': { // getting up is when they tip, except in a lounge, where VIPs tip as they go
          const it = ITEMS[(this.byUid(g.claimUid) || {}).id] || {}, lounge = it.kind === 'vip'; g.patience = Math.min(100, g.patience + 1 + (it.tier || 1) * .3);
          if (lounge && this.rng() < .032) this.dropCoin(g);
          if (g.t > (lounge ? 14 : g.state === 'table' ? 6 : 8) || g.thirst > 80) { if (!lounge && this.rng() < .5) this.dropCoin(g); this.release(g); g.state = 'idle'; } break;
        }
        case 'dance':
          if (!g.star) g.hype -= 3.2;
          if (match) g.patience = Math.min(100, g.patience + .5);
          if (!g.star && this.rng() < .022) this.dropCoin(g);
          if (g.life <= 0 || !g.star && (g.hype < 10 || g.thirst > 85 || g.bladder > 85) || g.star && g.t > 14) { this.release(g); g.state = 'idle'; }
      }
    }
    starTick(g, match) {
      const s = g.star, k = .5 + (match ? .25 : 0) + (this.has(s.item) ? .25 : 0);
      this.fame += s.fame * k / 90; g.starT += TICK;
      if (g.life <= 0 && g.state !== 'leave') { this.leave(g, 'happy'); this.say('toast', { text: `${s.name} left. The city is talking!` }); }
    }
    dropCoin(g) {
      if (this.coins.length > 40) return;
      const o = this.byUid(g.claimUid), it = o ? this.stat(o.id) : {}, v = Math.ceil((3 + this.rating / 20) * (it.tip || 1) * (this.dj && it.kind === 'dance' ? this.dj.tip : 1) * (g.vip ? 2.5 : 1) * this.mult * this.sound);
      this.coins.push({ id: this.nextId++, x: g.x + (this.rng() - .5) * .5, y: g.y + (this.rng() - .5) * .5, v, t: 0 });
    }
    dropTrash(g) { if (this.trash.length < 25 && this.grid.walk(Math.floor(g.x), Math.floor(g.y))) this.trash.push({ id: this.nextId++, x: g.x, y: g.y }); }

    // ---------- staff ----------
    assignBars() {
      const bars = this.kind('bar').sort((a, b) => ITEMS[b.id].tier - ITEMS[a.id].tier); let i = 0;
      for (const m of this.staff) if (m.role === 'bartender') { const b = bars.length ? bars[i++ % bars.length].uid : 0; if (m.bar !== b) { m.bar = b; m.px = 1; if (m.ticket) m.ticket.taken = false; m.ticket = null; } }
    }
    bartend(m, dt) {
      const o = this.byUid(m.bar); m.busy = false; if (!o) return;
      if (m.ticket && m.ticket.dead) m.ticket = null;
      if (!m.ticket && this.stock > 0) { m.ticket = this.tickets.find(t => t.bar === m.bar && !t.taken) || null; if (m.ticket) { m.ticket.taken = true; m.t = 0; } }
      m.moving = false;
      if (m.ticket) {
        const d = m.ticket.idx - m.px;
        if (Math.abs(d) > .05) { m.px += Math.sign(d) * Math.min(Math.abs(d), dt * m.speed); m.moving = true; }
        else { m.busy = true; m.t += dt * (1 + (m.skill - 1) * .3 + this.stat(o.id).speed); if (m.t >= 2) this.serve(m); }
      }
      const [a, b] = rot(m.px, 0, ITEMS[o.id].w, 2, o.r); m.x = o.x + a + .5; m.y = o.y + b + .5; m.face = -o.r * Math.PI / 2;
    }
    serve(m) {
      const g = m.ticket.guest; if (this.stock <= 0) { m.ticket.taken = false; m.ticket = null; return; }
      this.sale(g); m.ticket = null;
    }
    sale(g) {
      this.stock--; if (this.stock === 0) this.say('toast', { text: 'The bar is out of stock. Restock now!' });
      const at = this.byUid(g.claimUid), bar = at ? this.stat(at.id) : ITEMS.bar, top = bar.menu, dr = DRINKS[g.vip ? top : clamp(Math.floor(this.rng() * (top + 1) + this.style * .6), 0, top)];
      const tip = g.wait < 7 ? dr.price * (.1 + this.rating / 500) * this.mult * bar.tip * this.sound : 0;
      this.earn(dr.price + tip, g.x, g.y); this.addXp(2);
      this.tickets = this.tickets.filter(t => t !== g.ticket); g.ticket = null;
      g.thirst = 0; g.hype = Math.min(100, g.hype + 35); g.bladder += 32; g.patience = Math.min(100, g.patience + 30); g.drink = 12;
      this.release(g); g.state = 'idle'; if (this.rng() < .3) this.dropTrash(g);
    }
    patrol(m, dt) {
      const done = this.steer(m, dt); m.busy = false;
      if (m.role === 'cleaner') {
        const t = this.trash.find(k => k.id === m.job);
        if (!t) { m.job = 0; if (this.trash.length) { const n = this.nearest(m, this.trash.filter(k => !this.staff.some(s => s.job === k.id))); if (n && this.goTo(m, Math.floor(n.x), Math.floor(n.y))) { m.job = n.id; m.t = 0; } } }
        else if (!m.path) { m.busy = true; m.t += dt * m.skill; if (m.t > 1.2) { this.trash = this.trash.filter(k => k !== t); m.job = 0; } }
      } else if (m.role === 'bouncer') {
        const bad = this.guests.find(g => g.trouble && g.state !== 'queue' && g.state !== 'leave');
        if (bad) {
          if (Math.hypot(bad.x - m.x, bad.y - m.y) < 1.1) { this.fame += 1; this.leave(bad, 'kicked'); m.path = null; }
          else { m.t += dt; if (!m.path || m.t > 1) { m.t = 0; this.goTo(m, ...this.tile(bad)); } }
        } else if (!m.path && Math.hypot(m.x - 2.5, m.y - this.grid.size + .5) > 1.5) this.goTo(m, 2, this.grid.size - 1);
      } else if (!m.path) { m.t += dt; if (m.t > 5 || done) { m.t = 0; if (this.rng() < .3) this.goTo(m, Math.floor(this.rng() * this.grid.size), Math.floor(this.rng() * this.grid.size)); } }
    }

    // ---------- economy tick ----------
    get style() { return clamp(this.items.reduce((s, o) => s + this.stat(o.id).decor, 0) / (this.grid.size * this.grid.size * .55), 0, 1); }
    rate() {
      const inside = this.guests.filter(g => g.state !== 'queue' && g.state !== 'leave');
      const decor = 38 * this.style + (this.wall ? 1 : 0) + (this.floor ? 1 : 0);
      const music = !this.has('dj') ? 0 : inside.length ? 30 * inside.filter(g => TRACKS[this.track].genre === GENRES[g.genre]).length / inside.length : 15;
      const clean = 30 * clamp(1 - this.trash.length * 6 / this.grid.size / 4, 0, 1);
      const waiting = inside.filter(g => g.state === 'waitDrink'), wait = Math.min(15, waiting.reduce((s, g) => s + g.wait, 0) / Math.max(1, waiting.length)) + this.sour;
      this.parts = { decor, music, clean, wait }; this.rating = clamp(decor + music + clean - wait, 0, 100);
    }
    tick() {
      this.time += TICK; this.sour = Math.max(0, this.sour - .12);
      for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - TICK);
      this.crowdT -= TICK;
      if (this.crowdT <= 0) { this.crowd = (this.crowd + 1 + Math.floor(this.rng() * 3)) % GENRES.length; this.crowdT = 100 + this.rng() * 50; this.say('toast', { text: `New crowd at the door: they want ${GENRES[this.crowd]}` }); }
      const star = this.guests.some(g => g.star && g.state !== 'leave');
      const queue = this.guests.filter(g => g.state === 'queue'), inside = this.guests.length - queue.length;
      this.spawnT -= TICK;
      if (this.spawnT <= 0 && queue.length < 7) {
        this.spawn(); const appeal = this.rating / 100 + Math.min(1, this.fame / 1500) * .5 + (star ? 1 : 0) + (this.promoT > 0 ? .9 : 0);
        this.spawnT = (8 / (1 + 2.4 * appeal)) * (14 / this.cap + .25) * (.7 + this.rng() * .6);
      }
      // Bouncer check at the door. Without one the owner checks, slowly.
      const bouncer = this.staff.filter(m => m.role === 'bouncer').reduce((s, m) => Math.max(s, m.skill), 0);
      this.checkT -= TICK;
      if (this.checkT <= 0 && queue.length && inside < this.cap && queue[0].atDoor) {
        const g = queue[0]; this.checkT = bouncer ? 1 : 2;
        if (g.trouble && bouncer && this.rng() < .4 + bouncer * .1) { g.gone = true; this.say('toast', { text: 'Your bouncer turned a troublemaker away' }); } else this.enter(g);
      }
      for (const g of this.guests) if (!g.gone) this.think(g);
      for (const g of this.guests) if (g.trouble && g.state !== 'queue' && g.state !== 'leave')
        for (const o of this.guests) if (o !== g && !o.star && Math.hypot(o.x - g.x, o.y - g.y) < 2) o.patience -= .8;
      const green = this.kind('plant'); if (green.length) for (const g of this.guests) if (g.state !== 'queue' && g.state !== 'leave' && g.patience > 0) {
        let c = 0; for (const o of green) if (Math.hypot(o.x + .5 - g.x, o.y + .5 - g.y) < 2.6) c = Math.max(c, this.stat(o.id).calm); if (c) g.patience = Math.min(100, g.patience + c * .12);
      }
      const mgr = this.staff.some(m => m.role === 'manager');
      if (mgr && this.stock < Math.max(6, this.maxStock * .3)) this.restock();
      for (const c of [...this.coins]) { c.t += TICK; if (mgr && c.t > 3) this.collect(c.id); else if (c.t > 25) { this.coins = this.coins.filter(k => k !== c); this.tips = Math.min(Math.max(this.tips, this.jarMax), this.tips + c.v); } }
      if (mgr && this.tips) this.collectAll();
      this.promoT = Math.max(0, this.promoT - TICK); this.rate();
      // Hype follows how many guests like the music, plus sound upgrades and a star in the room.
      const was = this.tier, aim = this.has('dj') && inside > 1 ? Math.min(100, this.parts.music / 30 * 74 + Math.min(30, this.dj.hype) + Math.min(18, this.kind('speaker').reduce((s, o) => s + this.stat(o.id).hype, 0)) + (star ? 25 : 0)) : 0;
      this.hype += (aim - this.hype) * .025; if (this.tier > was && this.tier > 1) this.say('hype', { tier: this.tier });
      if (this.ups.length && !this.visiting) this.checkUps(); this.checkGoal();
      if (!this.viral && this.room === SIZES.length - 1 && this.fame >= this.cityInfo.goal) { this.viral = true; this.say('viral', {}); }
    }
    step(dt) {
      this.acc += dt; while (this.acc >= TICK) { this.acc -= TICK; this.tick(); }
      this.bodies = this.guests.filter(g => g.state !== 'queue' && !g.sit).concat(this.staff.filter(m => m.role !== 'bartender'));
      let qi = 0;
      for (const g of this.guests) {
        if (g.drink > 0) g.drink -= dt;
        if (g.state === 'queue') {
          const tx = DOOR_X + .5 + qi++ * .85, d = tx - g.x, s = Math.min(Math.abs(d), dt * 2.2); g.x += Math.sign(d) * s;
          g.moving = Math.abs(d) > .05; g.face = g.moving ? -Math.PI / 2 : Math.PI; g.atDoor = qi === 1 && !g.moving;
        } else if (this.steer(g, dt)) this.arrive(g);
      }
      const n = this.guests.length; this.guests = this.guests.filter(g => { if (g.gone) this.release(g); return !g.gone; });
      for (const m of this.staff) m.role === 'bartender' ? this.bartend(m, dt) : this.patrol(m, dt);
      this.steer(this.player, dt);
      return n;
    }
  }
  if (node) module.exports = { Sim, cleanLook }; else { root.Sim = Sim; root.cleanLook = cleanLook; }
})(this);
