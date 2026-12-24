// The whole game simulation, with no graphics. Movement runs every frame,
// decisions and economy run on a fixed half-second tick.
(function (root) {
  const node = typeof module !== 'undefined';
  const D = node ? require('./data.js') : root.D, G = node ? require('./grid.js') : root.G, Daily = node ? require('./daily.js') : root.Daily;
  const { UP, upTime, upCost, adCut, atLevel, ITEMS, SIZES, DRINKS, TINTS, LIGHTS, STYLE, AIR, CLOTHS, METALS, JOBS, PEOPLE, TOP, OPEN, ROLES, GENRES, TRACKS, STARS, CITIES, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS, DOOR_X, HYPE, GOALS, isHex } = D;
  const { Grid, rot, footprint, anchors } = G, { TASKS, FEATS, GIFTS, WEEK, WEEKLY, SHELF } = Daily;
  const TICK = .5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // A drop: seconds of build-up, then of everybody jumping, and who leaves what they are doing for it. ASKS = how long a DJ takes to give in to a request
  const RISE = 2, DROP = 14, ASKS = 45, CALLED = ['idle', 'pause', 'wander', 'sit', 'table', 'toSeat', 'toTable'];
  const START_ITEMS = [
    { id: 'bar', x: 0, y: 0, r: 0 }, { id: 'dj', x: 5, y: 0, r: 0 }, { id: 'dance', x: 5, y: 3, r: 0 },
    { id: 'plant_fern', x: 9, y: 0, r: 0 }, { id: 'sofa_pallet', x: 7, y: 8, r: 2 }, { id: 'table_barrel', x: 3, y: 6, r: 0 },
  ];
  const int = (v, a, b, d) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : d;
  const pick = (v, list, d) => list.includes(v) ? v : d, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), tone = c => isHex(c) ? c.toLowerCase() : int(c, 0, TINTS.length - 1, 0);
  // Words on neon signs and light letters: letters, digits and simple punctuation
  const words = (t, n) => String(t).replace(/[^\p{L}\p{N} .,!?'&+-]/gu, '').replace(/\s+/g, ' ').slice(0, n);
  const hue = (c, d) => isHex(c) ? c.toLowerCase() : d;
  // One part of the club's style, and its free settings, read from the short form in a save
  const partOf = (k, v) => { const a = Array.isArray(v) ? v : [], O = STYLE[k].opts, id = own(O, a[0]) ? a[0] : Object.keys(O)[0]; return k === 'light' ? { id, a: isHex(a[1]) ? a[1] : '#ff1f3d', b: isHex(a[2]) ? a[2] : '#2f6bff' } : { id, c: isHex(a[1]) ? a[1] : '', ...(k === 'path' && { r: isHex(a[2]) ? a[2] : '' }) }; };
  const airOf = (v, d) => { const o = {}; for (const k in AIR) o[k] = int(v[k], 0, AIR[k][1].length - 1, d(k)); return o; };
  const cleanLook = l => {
    l = l && typeof l === 'object' ? l : {};
    return { skin: int(l.skin, 0, SKINS.length - 1, 2), hair: hue(l.hair, HAIRC[0]), hs: pick(l.hs, HAIRS, 'quiff'), fit: pick(l.fit, FITS, 'jacket'), top: hue(l.top, '#7d1022'), bot: hue(l.bot, '#121116'), acc: pick(l.acc, ACCS, '') };
  };

  // Saves from before furniture models existed had upgrade levels. Turn those into the matching models.
  const OLD = { bar: ['bar', 'bar_cocktail', 'bar_copper', 'bar_copper', 'bar_copper'], dance: ['dance', 'dance_disco', 'dance_led', 'dance_mirror', 'dance_mirror'], dj: ['dj', 'dj_vinyl', 'dj_club', 'dj_arch', 'dj_arch'] };
  // Goals were added in version 3. Old goal number -> new one.
  const GOAL3 = [0, 1, 2, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17];
  // Version 4 added goals for managers and style, the choice of designs, and managers with levels.
  const WALL3 = ['concrete', 'brick', 'velvet', 'slats', 'panels'], FLOOR3 = ['marble', 'concrete', 'oak', 'checker', 'emerald'], LIGHT3 = ['city', 'redblue', 'pinkcyan', 'violetgold', 'greenwhite', 'orangeteal', 'red', 'ice', 'uv'];
  function modernise(s) { s = models(s); return +s.v < 4 ? styles(s) : s; }
  function styles(s) {
    const at = (l, i) => l[int(i, 0, l.length - 1, 0)], old = { w: ['wall', WALL3], f: ['floor', FLOOR3], l: ['light', LIGHT3] }, staff = Array.isArray(s.staff) ? s.staff : null, was = staff && staff.find(m => m && m.role === 'manager');
    const a = s.avatar && typeof s.avatar === 'object' ? s.avatar : {}, out = { ...s, v: 4, avatar: { ...a, hair: pick(a.hair, HAIRC, HAIRC[0]), top: pick(a.top, COLORS, '#7d1022'), bot: pick(a.bot, COLORS, '#121116') }, style: { wall: [at(WALL3, s.wall)], floor: [at(FLOOR3, s.floor)], light: [at(LIGHT3, s.light)] }, owned: (Array.isArray(s.owned) ? s.owned : []).map(k => { const o = old[String(k)[0]]; return o && o[0] + '.' + at(o[1], +String(k).slice(1)); }).filter(Boolean) };
    if (s.goal) out.goal = D.GOAL4[int(s.goal, 0, D.GOAL4.length - 1, 0)];
    // The one manager clubs had before did two jobs. Now two people do them, and they start with that manager's experience.
    if (was) { const lv = int(was.skillLevel, 1, 5, 1) * 2 - 1; out.staff = staff.filter(m => m && m.role !== 'manager'); out.team = [{ id: 'nadia', job: 'bar', lv }, { id: 'marlo', job: 'tips', lv }]; }
    return out;
  }
  function models(s) {
    if (+s.v >= 1 && +s.v < 3 && s.goal) s = { ...s, goal: GOAL3[Math.min(15, Math.max(0, Math.round(+s.goal) || 0))] };
    if (!s.upgrades || typeof s.upgrades !== 'object' || +s.v >= 2) return s;
    const u = s.upgrades, lv = { bar: int(u.bar, 1, 5, 1), dance: int(u.dance, 1, 5, 1), dj: int(u.sound, 1, 5, 1) }, back = [0, 0, 0, 0, 3000, 8000][lv.bar] + (lv.dance > 4 ? 5000 : 0) + (lv.dj > 4 ? 5000 : 0);
    return { ...s, v: 2, cash: int(s.cash, 0, 1e9, 500) + back, items: Array.isArray(s.items) ? s.items.map(o => { const id = o && (o.itemID || o.id); return Object.prototype.hasOwnProperty.call(OLD, id) ? { ...o, itemID: OLD[id][lv[id] - 1] } : o; }) : s.items };
  }
  const STEP = .125, guestStar = s => s.guests.some(g => g.star);
  // What the club counts for targets and medals, for as long as it exists. The last three are the best value so far.
  const COUNTS = ['drinks', 'guests', 'vips', 'happy', 'earn', 'tips', 'serve', 'clean', 'kicked', 'promo', 'ups', 'built', 'star', 'games', 'hot', 'pop', 'drops', 'buy', 'look', 'visit', 'tasks', 'viral', 'luxury', 'rating', 'level'], NONE = {};
  let nonce = 0; const boss = id => typeof id === 'string' && id.startsWith('m:') ? id.slice(2) : '';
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
      this.city = int(s.city, 0, 999, 0); this.reach = int(s.reach, 0, 999, this.city); // reach = clubs opened after the first one
      this.cash = Math.max(0, int(s.cash, 0, 1e9, 500)); this.level = int(s.level, 1, 99, 1); this.xp = int(s.xp, 0, 1e7, 0);
      this.fame = Math.max(0, +s.fame || 0); this.room = int(s.room, 0, 3, 0);
      this.viral = !!s.viral;
      this.track = int(s.track, 0, TRACKS.length - 1, 0);
      this.loadStyle(s); this.avatar = cleanLook(s.avatar);
      this.tips = int(s.tips, 0, 1e7, Array.isArray(s.items) ? 0 : 25); this.goal = int(s.goal, 0, GOALS.length, 0); this.goalDone = false;
      const st = s.stats || {}; this.stats = {}; for (const k of ['tips', 'refills', 'promos', 'stars', 'ups', 'built', 'ads', 'styled']) this.stats[k] = int(st[k], 0, 1e9, 0);
      this.archive = Array.isArray(s.archive) ? s.archive.filter(c => c && typeof c === 'object').slice(-40) : []; for (const c of this.archive) if (!(+c.at > 0 && +c.at <= this.now())) c.at = this.now();
      this.loadLevels(s); this.loadDaily(s);
      this.items = []; this.grid.rebuild([], SIZES[this.room].n);
      for (const o of (Array.isArray(s.items) ? s.items : START_ITEMS).slice(0, 400)) {
        const id = o && (o.itemID || o.id); if (!Object.prototype.hasOwnProperty.call(ITEMS, id)) continue;
        const x = int(o.gridX ?? o.x, 0, 19, 0), y = int(o.gridY ?? o.y, 0, 19, 0), r = int(o.rotation ?? o.r, 0, 3, 0);
        if (this.grid.whyNot(this.items, id, x, y, r)) continue; const it = ITEMS[id];
        this.items.push({ uid: this.nextId++, id, x, y, r, c: it.tint ? tone(o.color) : 0, g: tone(o.glow), f: int(o.cloth, 0, CLOTHS.length - 1, 0), m: int(o.metal, 0, METALS.length - 1, 0), v: it.designs ? int(o.design, 0, it.designs.length - 1, 0) : 0, t: it.words ? words(o.text ?? it.text, it.words) : '' }); this.grid.rebuild(this.items, SIZES[this.room].n);
      }
      this.stock = int(s.stock, 0, this.maxStock, this.maxStock);
      this.staff = [];
      for (const m of (Array.isArray(s.staff) ? s.staff : [{ role: 'bartender', skillLevel: 1 }]).slice(0, 12))
        if (m && Object.prototype.hasOwnProperty.call(ROLES, m.role)) this.addStaff(m.role, int(m.skillLevel, 1, 5, 1));
      this.guests = []; this.tickets = []; this.coins = []; this.trash = []; this.claims = new Map();
      this.cool = {}; this.hype = 0; this.promoT = 0; this.charge = 50; this.dropT = 0; this.dropped = false; this.dropCut = 1; this.ask = -1; this.askT = 0; this.takes = !!s.takes; this.sour = 0; this.spawnT = 0; this.acc = 0; this.time = 0;
      this.crowd = this.track; this.crowdT = 90; this.checkT = 0; this.flow = Math.max(0, Math.min(1e7, +s.flow || 0));
      this.player = this.agent('player', this.avatar, DOOR_X + 1.5, this.grid.size - 1.5); this.player.speed = 2.6;
      this.loadTeam(s); this.rate(); this.best0(s);
    }
    toJSON() {
      return {
        v: 4, name: this.name, city: this.city, reach: this.reach, cash: Math.round(this.cash), level: this.level, xp: Math.round(this.xp), fame: Math.round(this.fame), viral: this.viral, room: this.room, tips: Math.round(this.tips), goal: this.goal, stats: this.stats,
        stock: this.stock, track: this.track, takes: this.takes, flow: Math.round(this.flow), style: this.saveStyle(), owned: this.owned, avatar: this.avatar, archive: this.archive, looks: this.looks,
        lv: this.lv, ups: this.ups.map(u => ({ id: u.id, end: Math.round(u.end), of: Math.round(u.total) })),
        items: this.items.map(o => ({ itemID: o.id, gridX: o.x, gridY: o.y, rotation: o.r, color: o.c, ...(o.g && { glow: o.g }), ...(o.f && { cloth: o.f }), ...(o.m && { metal: o.m }), ...(o.v && { design: o.v }), ...(ITEMS[o.id].words && { text: o.t }) })),
        daily: this.daily, life: Object.fromEntries(Object.entries(this.life).map(([k, v]) => [k, Math.round(v)])), feats: this.feats, store: this.store, won: this.won, had: [...this.had],
        staff: this.staff.map(m => ({ staffID: m.id, role: m.role, skillLevel: m.skill })), team: this.team.map(m => ({ id: m.id, lv: m.lv, job: m.job })),
      };
    }

    // ---------- upgrade levels ----------
    loadLevels(s) {
      this.lv = {}; this.memo = {}; this.ups = []; this.fresh = []; const t = this.now(), team = (Array.isArray(s.team) ? s.team : []).filter(m => m && D.person(m.id));
      if (s.lv && typeof s.lv === 'object') { for (const id in s.lv) if (own(ITEMS, id)) { const n = int(s.lv[id], 1, 9999, 1); if (n > 1) this.lv[id] = n; } }
      // Clubs from before levels existed: their bars held more than a level 1 bar does now, so they start at level 3.
      else if (Array.isArray(s.items)) for (const o of s.items) { const id = o && (o.itemID || o.id); if (own(ITEMS, id) && ITEMS[id].kind === 'bar') this.lv[id] = 3; }
      for (const u of Array.isArray(s.ups) ? s.ups.slice(0, 30) : []) if (u && Number.isFinite(+u.end) && !this.upOf(u.id)) {
        const m = boss(u.id), who = m && team.find(k => k.id === m), lv = who && int(who.lv, 1, TOP, 1); if (m ? !lv || lv >= TOP : !own(ITEMS, u.id)) continue; const full = (m ? D.bossTime(lv) : upTime(u.id, this.lvOf(u.id))) * 6e4, total = clamp(+u.of || full, 1, full); this.ups.push({ id: u.id, total, end: t + clamp(+u.end - t, 0, total) }); // a changed clock cannot make it longer
      }
    }
    lvOf(id) { return this.lv[id] || 1; }
    stat(id) { return this.memo[id] || (this.memo[id] = atLevel(id, this.lvOf(id))); }
    setLevel(id, n) { this.lv[id] = n; this.memo = {}; }
    get topLevel() { return Math.max(1, ...Object.values(this.lv)); }
    // How many upgrades can run at once. Every new city adds a builder.
    get crew() { return 2 + Math.min(3, this.reach); }
    // Upgrades of pieces and managers' courses share one list. A course has the id 'm:' and the manager's name, and needs no builder.
    get works() { return this.ups.filter(u => !boss(u.id)); }
    upOf(id) { return this.ups.find(u => u.id === id); }
    upLeft(u) { return clamp(u.end - this.now(), 0, u.total); }
    upCost(id) { return this.price(upCost(id, this.lvOf(id))); }
    upTime(id) { const k = this.skill('build'); return upTime(id, this.lvOf(id)) * (1 - (k ? D.gainOf('build', k).fast : 0)) * (this.night.fast || 1); }
    whyNotUp(id) { return !this.has(id) ? 'Buy one first' : this.upOf(id) ? 'Already being upgraded' : this.works.length >= this.crew ? 'Your builders are busy' : ''; }
    startUp(id) {
      const why = this.whyNotUp(id); if (why) { this.say('toast', { text: why }); return false; }
      if (!this.pay(this.upCost(id))) return false; const total = this.upTime(id) * 6e4;
      this.ups.push({ id, total, end: this.now() + total }); this.stats.ups++; this.tally('ups'); this.say('upstart', { id }); this.checkGoal(); return true;
    }
    // One watched ad. Returns the minutes it took off.
    adMinutes(u) { return Math.min(this.upLeft(u) / 6e4, adCut(u.total / 6e4)); }
    rush(id) { const u = this.upOf(id); if (!u) return 0; const m = this.adMinutes(u); u.end -= adCut(u.total / 6e4) * 6e4; this.stats.ads++; this.checkUps(); return m; }
    checkUps() { const t = this.now(); for (const u of [...this.ups]) if (u.end <= t) { // done
      this.ups = this.ups.filter(k => k !== u); const m = this.team.find(k => 'm:' + k.id === u.id); if (boss(u.id)) { if (m) { m.lv++; this.addXp(6 + m.lv * 2); this.fresh.push({ id: u.id, level: m.lv }); this.say('trained', { id: m.id, level: m.lv }); } continue; } const n = this.lvOf(u.id) + 1, room = this.maxStock; this.setLevel(u.id, n); this.stats.built++; this.life.built++; this.stock = Math.min(this.maxStock, this.stock + this.maxStock - room);
      this.addXp(6 + n * 2); this.fresh.push({ id: u.id, level: n }); this.rate(); this.say('upgraded', { id: u.id, level: n });
    } }

    // ---------- derived values ----------
    get maxStock() { return Math.max(20, this.kind('bar').reduce((s, o) => s + this.stat(o.id).store, 0)); }
    kind(k) { return this.items.filter(o => ITEMS[o.id].kind === k); }
    best(k) { return this.kind(k).reduce((m, o) => Math.max(m, ITEMS[o.id].tier), 0); }
    // The best speakers in the club lift every tip.
    get sound() { return this.kind('speaker').reduce((m, o) => Math.max(m, this.stat(o.id).tip), 1); }
    // A good floor manager makes guests more generous.
    get nice() { const g = this.gain('tips'); return g ? 1 + g.more : 1; }
    get dj() { const o = this.kind('dj')[0]; return o ? this.stat(o.id) : null; }
    get lightColors() { const l = this.design('light'); return l.id === 'own' ? [l.a, l.b] : LIGHTS[l.id] || this.cityInfo.light; }
    get cityInfo() { const c = CITIES[this.city % CITIES.length], tour = Math.floor(this.city / CITIES.length); return { ...c, goal: Math.round(c.goal * (1 + tour)), price: c.price * (1 + tour * .5) }; }
    get bonus() { return 1 + this.reach * .1; }
    // What this city is known for
    perk(k) { const p = CITIES[this.city % CITIES.length].perk; return p.k === k ? p.n : 1; }
    get cap() { return SIZES[this.room].cap; }
    get xpNeed() { return Math.round(45 * Math.pow(this.level, 1.45)); }
    price(base) { return Math.round(base * this.cityInfo.price / 5) * 5; }
    count(role) { return this.staff.filter(m => m.role === role).length; }
    get luxury() { return Math.round(this.items.reduce((s, o) => s + this.stat(o.id).decor, 0) * 10) + this.chic; }
    // Paid designs count as luxury too: 1 for every $20 they cost.
    get chic() { let n = 0; for (const k in STYLE) n += Math.round(STYLE[k].opts[this.style[k].id].cost / 20); return n; }
    get tier() { let i = 0; HYPE.forEach((h, k) => { if (this.hype >= h[1]) i = k; }); return i; }
    get mult() { return HYPE[this.tier][2]; }
    get hot() { return this.tier === HYPE.length - 1; }
    get jarMax() { return 100 + this.level * 100; }
    fillJar(v) { const was = this.tips; this.tips = Math.min(Math.max(this.tips, this.jarMax), this.tips + v); this.log.jar += v; this.log.lost += v - (this.tips - was); }
    get tipTotal() { return this.tips + this.coins.reduce((s, c) => s + c.v, 0); }
    has(id) { return this.items.some(o => o.id === id || ITEMS[o.id].kind === id); }
    byUid(uid) { return this.items.find(o => o.uid === uid); }
    say(type, data) { if (!this.mute && this.events.length < 200) this.events.push({ type, ...data }); }
    earn(n, x, y) { n = Math.round(n * this.bonus); this.cash += n; this.took(n); this.say('cash', { n, x, y }); }
    addXp(n) {
      this.xp += n; this.log.xp += n;
      while (this.xp >= this.xpNeed) { this.xp -= this.xpNeed; this.level++; this.say('level', { level: this.level }); }
    }
    pay(n) { if (this.cash < n) { this.say('toast', { text: `You need $${n - Math.floor(this.cash)} more` }); return false; } this.cash -= n; return true; }

    // ---------- player actions ----------
    whyNot(id, x, y, r, ignore) {
      const it = ITEMS[id];
      if (!ignore && it.max && this.kind(it.kind).length >= it.max) return `Only ${it.max} per club`;
      return this.grid.whyNot(this.items, id, x, y, r, ignore);
    }
    // extra = colours, design and words chosen before the piece was bought
    place(id, x, y, r, extra) {
      const free = this.store[id] > 0; if (!free && (ITEMS[id].prize || this.level < ITEMS[id].lvl)) return false;
      const why = this.whyNot(id, x, y, r); if (why) { this.say('toast', { text: why }); return false; }
      if (free) { if (!--this.store[id]) delete this.store[id]; } else { if (!this.pay(this.price(ITEMS[id].cost))) return false; this.tally('buy'); } this.had.add(id);
      this.items.push({ uid: this.nextId++, id, x, y, r, c: 0, g: 0, f: 0, m: 0, v: 0, t: ITEMS[id].text || '', ...this.dressing(id, extra) }); this.addXp(4 + (ITEMS[id].tier || 1) * 2); this.relayout(); return true;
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
      const cost = this.swapCost(uid, id); if (cost > 0) { if (!this.pay(cost)) return false; } else this.cash -= cost; this.tally('buy'); this.had.add(id);
      // Know-how carries over: the new model starts at half the level of the one it replaces.
      const head = this.headStart(o.id, id); if (head > this.lvOf(id)) this.setLevel(id, head);
      if (!ITEMS[id].tint) o.c = 0; Object.assign(o, { id, x, y, r, v: 0, t: ITEMS[id].words ? words(o.t || ITEMS[id].text, ITEMS[id].words) : '' }); this.addXp(4 + (ITEMS[id].tier || 1) * 2); this.relayout(uid); this.stock = Math.min(this.stock, this.maxStock); return true;
    }
    headStart(from, to) { return ITEMS[from].kind && ITEMS[from].kind === ITEMS[to].kind ? Math.max(this.lvOf(to), Math.ceil(this.lvOf(from) / 2)) : this.lvOf(to); }
    // How a piece looks: c colour, g glow, f fabric, m metal, v design, t words. Free to change at any time.
    dressing(id, s = {}) {
      const it = ITEMS[id], o = {}; if (s.c !== undefined) o.c = it.tint ? tone(s.c) : 0; if (s.g !== undefined) o.g = tone(s.g); if (s.f !== undefined) o.f = int(s.f, 0, CLOTHS.length - 1, 0); if (s.m !== undefined) o.m = int(s.m, 0, METALS.length - 1, 0);
      if (s.v !== undefined) o.v = it.designs ? int(s.v, 0, it.designs.length - 1, 0) : 0; if (s.t !== undefined) o.t = it.words ? words(s.t, it.words) : ''; return o;
    }
    restyle(uid, s) { const o = this.byUid(uid); if (!o) return false; Object.assign(o, this.dressing(o.id, s)); this.stats.styled = 1; this.tally('look'); this.look = (this.look || 0) + 1; return true; }
    tint(uid, c) { return this.restyle(uid, { c }); }
    // What a piece costs now. One that was won or given waits in the store and is free.
    tag(id) { return this.store[id] ? 0 : this.price(ITEMS[id].cost); }
    // Prize pieces are never sold: they go back into the store.
    sellValue(o) { return ITEMS[o.id].prize ? 0 : Math.round(this.price(ITEMS[o.id].cost) * .6); }
    sell(uid) { const o = this.byUid(uid); if (!o) return; this.cash += this.sellValue(o); if (ITEMS[o.id].prize) this.store[o.id] = (this.store[o.id] || 0) + 1; this.items = this.items.filter(i => i !== o); this.relayout(uid); this.stock = Math.min(this.stock, this.maxStock); }
    // Furniture changed: refresh the walk map and re-plan everyone affected.
    relayout(changed) {
      this.grid.rebuild(this.items, SIZES[this.room].n);
      for (const g of this.guests) {
        if (g.state === 'queue') continue;
        if (changed && g.claimUid === changed) { this.release(g); g.path = null; g.state = 'idle'; }
        else if (g.path) this.repath(g);
      }
      for (const m of [...this.staff, ...this.hands]) if (m.path) this.repath(m);
      if (this.player.path) this.repath(this.player);
      this.trash = this.trash.filter(t => this.grid.walk(Math.floor(t.x), Math.floor(t.y)));
      this.assignBars(); this.rate();
    }
    expand() {
      const nx = SIZES[this.room + 1]; if (!nx || !this.pay(this.price(nx.cost))) return false;
      this.room++; this.addXp(40); this.relayout(); this.say('expand', { name: nx.name }); return true;
    }
    addStaff(role, skill) {
      const m = this.agent('staff', { skin: Math.floor(this.rng() * 5), hair: HAIRC[Math.floor(this.rng() * 3)], hs: role === 'bouncer' ? 'bald' : HAIRS[Math.floor(this.rng() * 5)], fit: role === 'bartender' ? 'vest' : role === 'cleaner' ? 'shirt' : 'jacket', big: role === 'bouncer', top: { bartender: '#121116', bouncer: '#0c0b0e', cleaner: '#34343b' }[role], bot: '#0c0b0e', acc: role === 'bouncer' ? 'shades' : '' }, DOOR_X + .5, this.grid.size - .5);
      Object.assign(m, { role, skill, px: 1, ticket: null, t: 0, speed: 1.6 + skill * .2 }); this.staff.push(m); this.assignBars(); return m;
    }
    hire(role) {
      const n = this.staff.filter(m => m.role === role).length, R = ROLES[role];
      if (n >= R.max || !this.pay(this.price(R.cost * (n + 1)))) return false; this.addStaff(role, 1); this.addXp(10); return true;
    }
    trainCost(m) { return this.price(150 * m.skill * m.skill); }
    train(id) { const m = this.staff.find(s => s.id === id); if (!m || m.skill >= 5 || !this.pay(this.trainCost(m))) return false; m.skill++; m.speed = 1.6 + m.skill * .2; this.addXp(8); return true; }
    get drinkCost() { const g = this.gain('bar'); return 1.5 * (g ? 1 - g.off : 1); }
    get restockCost() { return Math.ceil((this.maxStock - this.stock) * this.drinkCost); }
    restock() {
      const unit = this.drinkCost, n = Math.min(this.maxStock - this.stock, Math.floor(this.cash / unit));
      if (n <= 0) return false; const c = Math.ceil(n * unit); this.cash -= c; this.stock += n; this.stats.refills++; this.log.refills++; this.log.drinkCost += c; this.say('restock', {}); return true;
    }
    // ---------- every day ----------
    // daily: the day it is now, days played, gifts taken, tonight's targets and the week. life: counters that never go back.
    loadDaily(s) {
      const d = s.daily && typeof s.daily === 'object' ? s.daily : {}, old = s.stats || {}, l = s.life && typeof s.life === 'object' ? s.life : { tips: old.tips, promo: old.promos, star: old.stars, ups: old.ups, built: old.built, viral: (Array.isArray(s.archive) ? s.archive.length : 0) + !!s.viral };
      this.life = {}; for (const k of COUNTS) this.life[k] = Math.max(0, Math.min(1e12, +l[k] || 0)); this.on = false; this.night = NONE; this.fameWas = this.fame;
      const list = v => (Array.isArray(v) ? v : []).filter(id => own(ITEMS, id)); this.had = new Set(list(s.had)); this.won = [...new Set(list(s.won))].filter(id => ITEMS[id].prize);
      this.store = {}; if (s.store && typeof s.store === 'object') for (const id in s.store) if (own(ITEMS, id) && int(s.store[id], 0, 99, 0)) this.store[id] = int(s.store[id], 0, 99, 0);
      this.feats = {}; for (const f of FEATS) { const n = int((s.feats || {})[f.id], 0, 4, 0); if (n) this.feats[f.id] = n; } this.told = null;
      const tasks = (Array.isArray(d.tasks) ? d.tasks : []).filter(t => t && own(TASKS, t.k)).slice(0, 3).map(t => ({ k: t.k, n: int(t.n, 1, 1e9, 1), v: Math.max(0, Math.min(1e9, +t.v || 0)), paid: !!t.paid }));
      this.daily = { day: int(d.day, 0, 1e6, 0), days: int(d.days, 0, 1e5, 0), gifts: int(d.gifts, 0, 1e5, 0), gave: int(d.gave, 0, 1e6, 0), tasks, bonus: !!d.bonus, swap: !!d.swap, seen: int(d.seen, 0, 1e6, 0), start: int(d.start, 0, 1e6, 0), done: int(d.done, 0, 99, 0), step: int(d.step, 0, WEEK.length, 0), prize: own(ITEMS, d.prize) && ITEMS[d.prize].prize ? d.prize : '' };
    }
    // Pieces and values an older save did not write down
    best0() { for (const o of this.items) this.had.add(o.id); this.peaks(); }
    peaks() { const l = this.life; l.luxury = Math.max(l.luxury, this.luxury); l.rating = Math.max(l.rating, this.rating); l.level = Math.max(l.level, this.level); }
    // Money for a reward: some minutes of play, a little below what the club earns now
    worth(mins) { return Daily.nice(Math.max(this.price(60 + 40 * this.level), this.flow * .6) * mins); }
    // Counts for medals and for tonight's targets, while the player is there
    tally(k, n = 1) {
      if (this.mute || this.visiting) return; this.life[k] += n;
      for (const t of this.daily.tasks) if (t.k === k && t.v < t.n) { t.v = Math.min(t.n, t.v + n); if (t.v >= t.n) { t.v = t.n; this.daily.done++; this.life.tasks++; this.addXp(8); this.say('target', { k: t.k, n: t.n }); } }
    }
    // Call this now and then: it notices when a new day begins. Whatever was won and not collected yet is paid out first.
    today() {
      if (this.visiting) return false; const d = this.daily, day = Daily.dayOf(this.now()), was = d.day; this.on = true; this.night = Daily.nightOf(was || day);
      if (was === day || was - day === 1) return false; // the same day, or one that a flight to the west gave back
      const cash = this.cash; if (was) { d.tasks.forEach((t, i) => this.claimTask(i)); this.claimAll3(); }
      if (was > day) d.gave = Math.min(d.gave, day); // the clock was wrong before
      d.day = day; d.days++; d.bonus = d.swap = false; this.night = Daily.nightOf(day);
      if (!d.start || day - d.start >= 7 || day < d.start) { while (was && this.stepReady()) this.claimStep(); d.start = day; d.done = 0; d.step = 0; d.prize = WEEKLY.find(id => !this.won.includes(id)) || ''; }
      d.tasks = Daily.targets(this, day, d.tasks.map(t => t.k)); this.say('day', { late: Math.max(0, this.cash - cash) }); return true;
    }
    get weekLeft() { return Math.max(1, 7 - (this.daily.day - this.daily.start)); }
    gain$(mins) { const n = this.worth(mins); this.cash += n; return n; }
    taskPay(i) { return this.worth(Daily.PAY[i]); }
    claimTask(i) { const t = this.daily.tasks[i]; if (!t || t.paid || t.v < t.n) return 0; t.paid = true; return this.gain$(Daily.PAY[i]); }
    get all3() { const l = this.daily.tasks; return l.length > 2 && l.every(t => t.paid); }
    claimAll3() { if (!this.all3 || this.daily.bonus) return 0; this.daily.bonus = true; return this.gain$(Daily.ALL); }
    // One target a day can be changed for another one of the same size.
    swapTask(i, free) { const d = this.daily, t = d.tasks[i]; if (!t || d.swap && !free || t.v >= t.n) return false; d.swap = true; d.tasks[i] = Daily.other(this, d.day, d.tasks, i); return true; }
    // The small club in a new city can not do what the big one could, so open targets shrink with it.
    refit() { const d = this.daily; d.tasks.forEach((t, i) => { if (t.v >= t.n) return; const k = TASKS[t.k]; if (k.ok && !k.ok(this)) d.tasks[i] = Daily.other(this, d.day, d.tasks, i); else t.n = Math.max(1, Math.ceil(t.v), Math.min(t.n, k.n(this))); }); }
    // ---- the daily gift ----
    get giftReady() { return this.daily.day > this.daily.gave; }
    // Later rounds bring a little more money.
    giftMins(k) { return (GIFTS[k % 7].mins || 0) * (1 + Math.min(1, Math.floor(k / 7) * .1)); }
    // Opens today's gift. Returns what was in it: { cash, hours, star, piece }
    openGift() {
      const d = this.daily; if (!this.giftReady) return null; const k = d.gifts, g = GIFTS[k % 7], R = {}; d.gave = d.day; d.gifts++; let mins = this.giftMins(k);
      if (g.skip) { if (this.ups.length) { R.hours = g.skip; this.hurry(g.skip); } else mins = 1.5 + g.skip / 2; }
      if (g.star) { const x = STARS.filter(q => this.level >= q.lvl).pop(); if (x && this.has('dance') && this.hireStar(x.id, true)) R.star = x.id; else mins = 3; }
      if (g.box) { const l = Daily.boxed(this); R.piece = l[Math.floor(Daily.roll(d.day, k, 'box') * l.length)]; this.store[R.piece] = (this.store[R.piece] || 0) + 1; }
      if (mins) R.cash = this.gain$(mins); return R;
    }
    hurry(h) { for (const u of this.ups) u.end -= h * 36e5; this.checkUps(); }
    // ---- the week ----
    stepReady() { const w = WEEK[this.daily.step]; return !!w && this.daily.done >= w.at; }
    claimStep() {
      const w = WEEK[this.daily.step]; if (!this.stepReady()) return null; this.daily.step++; const R = {};
      if (w.skip) { if (this.ups.length) { this.hurry(w.skip); R.hours = w.skip; } else R.cash = this.gain$(3); } else if (w.prize) { if (this.daily.prize && !this.won.includes(this.daily.prize)) { this.win(this.daily.prize); R.piece = this.daily.prize; } else R.cash = this.gain$(20); } else R.cash = this.gain$(w.mins); return R;
    }
    win(id) { if (!this.won.includes(id)) this.won.push(id); this.store[id] = (this.store[id] || 0) + 1; this.say('prize', { id }); }
    // Prize pieces and gifts that are waiting, and the prize pieces that stand in this club: all of it moves along.
    packed() { const o = { ...this.store }; for (const k of this.items) if (ITEMS[k.id].prize) o[k.id] = (o[k.id] || 0) + 1; return o; }
    // ---- medals ----
    reached(f) { const v = f.v(this); return f.at.filter(n => v >= n).length; }
    get medals() { return Object.values(this.feats).reduce((a, b) => a + b, 0); }
    // Steps that are reached and not collected yet
    get ready() { return FEATS.reduce((n, f) => n + Math.max(0, this.reached(f) - (this.feats[f.id] || 0)), 0); }
    checkFeats() {
      this.peaks(); const now = {}; for (const f of FEATS) { now[f.id] = Math.max(this.reached(f), this.feats[f.id] || 0); if (this.told && now[f.id] > this.told[f.id]) this.say('medal', { id: f.id, step: now[f.id] }); } this.told = now;
    }
    claimFeat(id) {
      const f = FEATS.find(q => q.id === id); if (!f) return 0; let n = 0; const to = this.reached(f), was = this.medals;
      for (let i = this.feats[id] || 0; i < to; i++) { this.feats[id] = i + 1; n += this.gain$(Daily.STEPPAY[i]); this.addXp(5 + i * 10); }
      for (const [at, p] of SHELF) if (was < at && this.medals >= at || this.medals >= at && !this.won.includes(p)) if (!this.won.includes(p)) this.win(p); return n;
    }
    claimFeats() { return FEATS.reduce((n, f) => n + this.claimFeat(f.id), 0); }
    // A visit to another club. It counts for the medal once a day.
    visited() { const d = this.daily; this.tally('visit'); if (d.seen === d.day) this.life.visit--; d.seen = d.day; }

    // ---------- style of the club ----------
    // trial holds designs that are being tried on: seen in the club, but not saved, and paid for when the player keeps them.
    loadStyle(s) {
      const v = s.style && typeof s.style === 'object' ? s.style : {}; this.style = {}; this.trial = null;
      for (const k in STYLE) this.style[k] = partOf(k, v[k]); this.airs = airOf(v, k => AIR[k][2]);
      this.owned = Array.isArray(s.owned) ? [...new Set(s.owned.map(String))].filter(k => { const [a, b] = k.split('.'); return own(STYLE, a) && own(STYLE[a].opts, b); }) : []; for (const k in STYLE) if (!this.owns(k, this.style[k].id)) this.owned.push(k + '.' + this.style[k].id); // what is up on the walls is yours
      this.looks = (Array.isArray(s.looks) ? s.looks : []).filter(l => l && typeof l === 'object' && l.style).slice(0, 6).map(l => ({ name: words(l.name || 'My look', 18), style: l.style }));
    }
    saveStyle() { const o = {}; for (const k in STYLE) { const d = this.style[k]; o[k] = k === 'light' ? d.id === 'own' ? [d.id, d.a, d.b] : [d.id] : k === 'path' && d.r ? [d.id, d.c, d.r] : d.c ? [d.id, d.c] : [d.id]; } return Object.assign(o, this.airs); }
    // The design on show: the one being tried on, or the club's own.
    design(k) { return this.trial && this.trial[k] || this.style[k]; }
    get air() { return this.trial && this.trial.air || this.airs; }
    untry(k) { if (!this.trial) return; const { [k]: was, ...t } = this.trial; this.trial = Object.keys(t).some(q => q !== 'air') ? t : null; }
    // Try a design: yours goes up straight away, one you do not have yet is shown until you keep it or leave.
    tryOn(k, id) { if (!own(STYLE, k) || !own(STYLE[k].opts, id)) return false; if (this.owns(k, id)) return this.paint(k, id); this.trial = { ...this.trial, [k]: partOf(k, [id]) }; return true; }
    tryLook(style) { if (!this.lookCost(style)) return this.wear(style); this.trial = { air: airOf(style, k => this.airs[k]) }; for (const k of this.lookParts(style)) this.trial[k] = partOf(k, style[k]); return true; }
    get trialCost() { const t = this.trial; return t ? Object.keys(STYLE).reduce((n, k) => n + (t[k] && !this.owns(k, t[k].id) ? this.price(STYLE[k].opts[t[k].id].cost) : 0), 0) : 0; }
    keepTrial() {
      const t = this.trial; if (!t || !this.pay(this.trialCost)) return false; for (const k in STYLE) if (t[k]) { if (!this.owns(k, t[k].id)) { this.owned.push(k + '.' + t[k].id); this.addXp(6); } this.style[k] = t[k]; }
      if (t.air) this.airs = t.air; this.trial = null; this.stats.styled = 1; this.tally('look'); this.rate(); return true;
    }
    owns(k, id) { return !STYLE[k].opts[id].cost || this.owned.includes(k + '.' + id); }
    get styleKey() { return JSON.stringify([Object.keys(STYLE).map(k => this.design(k)), this.air]); }
    // Put a design up. Buys it the first time.
    paint(k, id) {
      if (!own(STYLE, k) || !own(STYLE[k].opts, id)) return false; if (!this.owns(k, id)) { if (!this.pay(this.price(STYLE[k].opts[id].cost))) return false; this.owned.push(k + '.' + id); this.addXp(6); }
      if (this.style[k].id !== id && k !== 'light') this.style[k] = { ...this.style[k], c: '' }; this.style[k] = { ...this.style[k], id }; this.untry(k); this.stats.styled = 1; this.tally('look'); this.rate(); return true;
    }
    // Colours: part c for the design, r for the ropes, a and b for the two lights. '' = the design's own.
    dye(k, c, part = 'c') {
      if (!own(STYLE, k) || !(k === 'light' ? 'ab' : k === 'path' ? 'cr' : 'c').includes(part) || c && !isHex(c)) return false; this.stats.styled = 1; this.tally('look');
      if (k === 'light') { const [a, b] = this.lightColors; this.untry(k); this.style.light = { id: 'own', a, b, [part]: c || (part === 'a' ? a : b) }; return true; }
      if (this.trial && this.trial[k]) this.trial = { ...this.trial, [k]: { ...this.trial[k], [part]: c } }; else this.style[k] = { ...this.style[k], [part]: c }; return true;
    }
    setAir(k, v) { if (!own(AIR, k)) return; const to = { [k]: int(v, 0, AIR[k][1].length - 1, this.air[k]) }; this.airs = { ...this.airs, ...to }; if (this.trial && this.trial.air) this.trial = { ...this.trial, air: { ...this.trial.air, ...to } }; }
    // A whole look at once. You only pay for the parts you do not have yet.
    lookParts(style) { return Object.keys(STYLE).filter(k => Array.isArray(style[k]) && own(STYLE[k].opts, style[k][0])); }
    lookCost(style) { return this.lookParts(style).reduce((n, k) => n + (this.owns(k, style[k][0]) ? 0 : this.price(STYLE[k].opts[style[k][0]].cost)), 0); }
    wear(style) {
      if (!this.pay(this.lookCost(style))) return false; const parts = this.lookParts(style); for (const k of parts) if (!this.owns(k, style[k][0])) { this.owned.push(k + '.' + style[k][0]); this.addXp(6); }
      const { owned, looks } = this; this.loadStyle({ style: { ...this.saveStyle(), ...style }, owned, looks }); this.stats.styled = 1; this.tally('look'); this.rate(); return true;
    }
    keepLook(name) { if (this.looks.length >= 6) return false; this.looks.push({ name: words(name || 'My look', 18), style: this.saveStyle() }); return true; }

    // ---------- requests and the drop ----------
    // What the guests inside want to hear, by genre
    get asks() { const n = GENRES.map(() => 0); for (const g of this.guests) if (g.state !== 'leave' && g.state !== 'queue') n[g.genre]++; return n; }
    get playing() { return GENRES.indexOf(TRACKS[this.track].genre); }
    // The crowd asks for other music once clearly more of them want it, and until it is played or they change their mind.
    listen() {
      if (!this.has('dj')) { this.ask = -1; return; } const n = this.asks, now = n[this.playing], best = n.indexOf(Math.max(...n));
      if (this.ask >= 0 && (this.ask === this.playing || n[this.ask] <= now)) this.ask = -1;
      if (best !== this.playing && n[best] > 2 && (n[best] > now + 1 || this.ask >= 0 && n[best] > n[this.ask])) this.ask = best;
      this.askT = this.ask < 0 ? 0 : this.askT + TICK;
      // A DJ who takes requests gets there in the end. You are quicker, and so is a good music manager.
      if (this.takes && !this.mute && this.askT >= ASKS && !this.boss('music')) { const genre = this.ask; this.play(TRACKS.findIndex(t => t.genre === GENRES[genre])); this.say('toast', { text: `Your DJ plays ${GENRES[genre]}, as requested` }); }
    }
    play(i) { if (!TRACKS[i]) return false; this.track = i; this.ask = -1; this.askT = 0; this.rate(); return true; }
    // Give them what they asked for. Doing it yourself lifts the room at once.
    playAsked() {
      const genre = this.ask; if (genre < 0 || !this.play(TRACKS.findIndex(t => t.genre === GENRES[genre]))) return false; const fresh = !(this.cool.ask > 0);
      if (fresh) { this.cool.ask = 25; this.hype = Math.min(100, this.hype + 12); this.charge = Math.min(100, this.charge + 15); for (const g of this.guests) if (g.genre === genre && g.state !== 'queue') { g.hype = Math.min(100, g.hype + 30); g.patience = Math.min(100, g.patience + 15); } this.addXp(2); } this.say('asked', { genre, fresh }); return true;
    }
    get crowdIn() { return this.guests.filter(g => g.state !== 'queue' && g.state !== 'leave').length; }
    // What a drop earns now: every guest pays for the moment, more in a better club, for a hotter crowd and with a bigger name.
    get dropPay() { const d = this.dj; if (!d) return 0; const known = 1 + Math.min(2, this.fame / 1500), like = .5 + .5 * this.parts.music / 30; return Math.max(1, Math.round(this.crowdIn * (3 + this.rating / 15) * d.tip * this.sound * this.nice * known * this.mult * like * (this.night.dance || 1))); }
    get whyNotDrop() { return !this.has('dj') ? 'You need a DJ first' : this.crowdIn < 2 ? 'Wait for a few guests first' : this.dropT > 0 ? 'The bass is already dropping' : this.charge < 100 ? 'The DJ is still building up' : ''; }
    // Drop the bass: a short build-up while everybody heads for the floor, then it hits. cut = the share a manager gets out of it
    drop(cut = 1) {
      const why = this.whyNotDrop; if (why) { if (cut === 1) this.say('toast', { text: why }); return false; } this.charge = 0; this.dropT = RISE + DROP; this.dropped = false; this.dropCut = cut; this.say('rise', {});
      for (const g of this.guests) if (CALLED.includes(g.state) && !g.star && !g.trouble && g.thirst < 85 && g.bladder < 85) { this.release(g); g.path = null; g.state = 'idle'; g.t = 0; } return true;
    }
    get rising() { return this.dropT > DROP; }
    get bass() { return this.dropT > 0 && this.dropped; }
    beatDrop() {
      if (this.dropT <= 0) { if (this.crowdIn > 1 && this.has('dj') && !this.mute) this.charge = Math.min(100, this.charge + TICK * (.8 + .3 * this.tier)); return; }
      this.dropT = Math.max(0, this.dropT - TICK); if (this.dropped || this.dropT > DROP) return; this.dropped = true;
      const n = Math.round(this.dropPay * this.dropCut), guests = this.crowdIn, fame = Math.round((1 + guests / 8) * (this.night.fame || 1) * this.dropCut), f = this.kind('dance')[0] || this.kind('dj')[0], it = f && ITEMS[f.id];
      for (const g of this.guests) if (g.state !== 'queue' && g.state !== 'leave') { g.hype = 100; g.patience = Math.min(100, g.patience + 20); }
      this.hype = Math.min(100, this.hype + 20 + this.dj.tier * 3); this.fame += fame; this.addXp(3); this.tally('drops');
      this.earn(n, f ? f.x + it.w / 2 : this.grid.size / 2, f ? f.y + it.d / 2 : this.grid.size / 2); this.say('drop', { n: Math.round(n * this.bonus), fame, guests });
    }

    // ---------- managers ----------
    loadTeam(s) {
      this.team = []; this.duty = null; this.mute = false; this.lastIn = undefined; this.purse = this.visiting ? null : { promo: 0, stars: 0, build: 0 }; this.lag = {}; this.log = { in: 0, xp: 0, drinks: 0, refills: 0, drinkCost: 0, promos: 0, promoCost: 0, tracks: 0, cleaned: 0, kicked: 0, tips: 0, jar: 0, lost: 0, guests: 0, vips: 0, happy: 0, games: 0 };
      for (const m of (Array.isArray(s.team) ? s.team : []).slice(0, PEOPLE.length)) if (m && D.person(m.id) && !this.team.some(k => k.id === m.id)) { const k = { id: m.id, lv: int(m.lv, 1, TOP, 1), job: '' }; this.team.push(k); if (own(JOBS, m.job) && !this.boss(m.job)) this.assign(m.id, m.job, true); }
    }
    bossOf(id) { return this.team.find(m => m.id === id); }
    // Who has a job, whether or not they are on shift
    boss(job) { return this.team.find(m => m.job === job); }
    // How good the manager on duty is at a job. 0 = nobody is there.
    skill(job) { if (!this.team || this.duty && !this.duty.has(job)) return 0; const m = this.boss(job); return m ? D.skillOf(m.id, job, m.lv) : 0; }
    gain(job) { const k = this.skill(job); return k ? D.gainOf(job, k) : null; }
    get bossCost() { return this.price(D.bossCost(this.team.length)); }
    hireBoss(id, job) { if (!D.person(id) || this.bossOf(id) || !this.pay(this.bossCost)) return false; this.team.push({ id, lv: 1, job: '' }); this.addXp(15); return this.assign(id, job); }
    // Give a manager a job. Whoever had it before has nothing to do until you find them something else.
    assign(id, job, quiet) {
      const m = this.bossOf(id); if (!m || job && !own(JOBS, job)) return false; const was = job && this.boss(job); if (was && was !== m) { was.job = ''; was.a = null; } m.job = job || ''; m.a = null; if (!job) return true;
      m.a = this.agent('boss', D.person(id).look, DOOR_X + .5, this.grid.size - .6); Object.assign(m.a, { boss: id, job, t: 0, show: 0, speed: 1.7 }); if (quiet) { const p = this.post(job, m.a); if (this.grid.walk(p[0], p[1])) Object.assign(m.a, { x: p[0] + .5, y: p[1] + .5, face: p[2], t: 4 + this.rng() * 8 }); } else { this.say('assign', { id, job }); this.checkGoal(); } return true;
    }
    // A course: money and time, but no builder. The manager keeps working meanwhile.
    courseCost(m) { return this.price(D.bossUp(m.lv)); }
    whyNotCourse(m) { return !m ? 'Hire this manager first' : m.lv >= TOP ? 'There is nothing left to learn' : this.upOf('m:' + m.id) ? 'Already on a course' : ''; }
    startCourse(id) { const m = this.bossOf(id), why = this.whyNotCourse(m); if (why) { this.say('toast', { text: why }); return false; } if (!this.pay(this.courseCost(m))) return false; const total = D.bossTime(m.lv) * 6e4; this.ups.push({ id: 'm:' + id, total, end: this.now() + total }); this.say('course', { id }); return true; }
    // Money the managers may spend is part of what comes in, never your savings.
    took(n) { this.log.in += n; this.tally('earn', n); const p = this.purse; if (p) { if (this.boss('promo')) p.promo += n * .1; if (this.boss('stars')) p.stars += n * .15; if (this.boss('build')) p.build += n * .5; } }
    acted(job, at) { const m = this.boss(job); if (!m || !m.a) return; m.a.show = 2.6; if (at && this.goTo(m.a, Math.floor(at.x), Math.floor(at.y))) { m.a.spot = null; m.a.t = 5; } }
    // True once every `every` seconds while something is waiting to be done
    due(job, waiting, every) { if (!waiting) { this.lag[job] = 0; return false; } this.lag[job] = (this.lag[job] || 0) + TICK; if (this.lag[job] < every) return false; this.lag[job] = 0; return true; }
    get wants() { const n = GENRES.map(() => 0); for (const g of this.guests) if (g.state !== 'leave') n[g.genre]++; return n; }
    manage() {
      let g; const { purse, guests } = this;
      if (this.gain('bar') && this.stock < Math.max(6, this.maxStock * .3) && this.restock()) this.acted('bar');
      if ((g = this.gain('music')) && this.has('dj') && guests.length > 3) { const n = this.wants, now = GENRES.indexOf(TRACKS[this.track].genre), best = n.indexOf(Math.max(...n)); if (this.due('music', best !== now && n[best] > n[now], g.wait)) { this.play(TRACKS.findIndex(t => t.genre === GENRES[best])); this.log.tracks++; this.acted('music'); } }
      if (g && this.due('drop', !this.whyNotDrop, g.wait + 20) && this.drop(.5)) this.acted('music');
      if (g = this.gain('tips')) { if (this.due('tips', this.tips >= 1 || this.coins.length, g.wait)) { const at = this.coins[0]; this.collectAll(); this.acted('tips', at); } }
      if (g = this.gain('door')) { const bad = guests.find(q => q.trouble && q.state !== 'queue' && q.state !== 'leave'), mess = this.trash[0]; if (this.due('door', bad || mess, g.wait)) { if (bad) this.kick(bad.id); else this.clean(mess.id); this.acted('door', bad || mess); } }
      if (this.gain('promo') && purse.promo >= this.promoCost && this.cash >= this.promoCost) { const c = this.promoCost; if (this.promote()) { purse.promo -= c; this.acted('promo'); } }
      if (this.gain('stars') && this.has('dance')) { const x = this.pickStar(purse.stars, true); if (x) { const c = this.starCost(x); if (this.hireStar(x.id)) { purse.stars -= c; this.acted('stars'); } } }
      if (this.gain('build') && this.works.length < this.crew) { const id = this.pickUp(Math.min(purse.build, this.cash)); if (id) { const c = this.upCost(id); if (this.startUp(id)) { purse.build -= c; this.acted('build'); } } }
      for (const k in purse) purse[k] = Math.min(purse[k], 1e8);
    }
    starCost(x) { const g = this.gain('stars'); return this.price(x.cost * (g ? 1 - g.off : 1) * (this.night.star || 1)); }
    // The biggest name the budget allows. now = somebody who could come straight away
    pickStar(budget, now) { if (now && guestStar(this)) return null; return STARS.filter(x => this.level >= x.lvl && this.starCost(x) <= Math.min(budget, this.cash) && !(now && this.cool[x.id] > 0)).pop() || null; }
    // What to upgrade next: the pieces that earn come first, then whatever costs least.
    pickUp(budget, skip) { const w = { bar: 1, dance: 1.2, dj: 1.2, vip: 1.4, sofa: 2, table: 2, speaker: 2.5 }, l = [...new Set(this.items.map(o => o.id))].filter(id => !this.upOf(id) && this.upCost(id) <= budget && !(skip && skip(id))); return l.sort((a, b) => this.upCost(a) * (w[ITEMS[a].kind] || 5) - this.upCost(b) * (w[ITEMS[b].kind] || 5))[0] || ''; }
    // Managers stand at their post, look around, and walk over when there is something to do.
    tour(m, dt) {
      const a = m.a; if (a.show > 0) a.show -= dt; const done = this.steer(a, dt); a.busy = a.show > 0 && !a.path; if (a.path) return; if (done && a.spot) a.face = a.spot[2]; a.t -= dt; if (a.t > 0) return; a.t = 7 + this.rng() * 9; const p = this.post(m.job, a); if (p && this.goTo(a, p[0], p[1])) a.spot = p;
    }
    post(job, a) {
      const n = this.grid.size, any = l => l[Math.floor(this.rng() * l.length)], by = o => { if (!o) return null; const f = footprint(o.id, o.x, o.y, o.r), taken = anchors(o).map(String), l = []; for (const [x, y] of f) for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (this.grid.walk(x + i, y + j) && !taken.includes([x + i, y + j].join()) && !f.some(([p, q]) => p === x + i && q === y + j)) l.push([x + i, y + j, Math.PI / 4]); return any(l); };
      const w = this.works[0], o = job === 'bar' ? any(this.kind('bar')) : job === 'music' ? this.kind('dj')[0] : job === 'build' ? this.items.find(k => w ? k.id === w.id : false) || any(this.items) : job === 'stars' ? any(this.kind('vip')) || any(this.kind('dance')) : null;
      if (o) { const p = by(o); if (p) return p; } if (job === 'door' || job === 'promo') return [DOOR_X + 1 + Math.floor(this.rng() * 3), n - 2 + Math.floor(this.rng() * 2), Math.PI / 4]; return [Math.floor(this.rng() * n), Math.floor(this.rng() * n), Math.PI / 4];
    }

    // ---------- while you are away ----------
    // The club stays open while somebody is on duty. The real simulation runs for a few minutes per stretch of
    // the night, and the rest of the stretch goes on at the same rate. yields now and then, so a page can stay awake.
    *away(ms) {
      const H = ms / 36e5, R = { hours: H, cash: this.cash, level: this.level, xp: this.log.xp, fame: this.fame, open: 0, dry: 0, lost: 0, log: {}, pot: { stars: 0, build: 0 }, stars: null, built: [] }, t0 = this.now() - ms;
      // When each builder was free: from the start, or once the upgrade that has finished since was done
      R.free = [...Array(Math.max(0, this.crew - this.works.length)).fill(t0), ...this.works.filter(u => u.end <= this.now()).map(u => Math.max(t0, u.end))]; this.mute = true; this.night = NONE; this.checkUps(); for (const k in this.log) R.log[k] = 0;
      if (H <= 1 / 30) { yield* this.sample(H * 60, null, R); } // two minutes or less: just catch up
      else {
        const on = this.team.filter(m => m.job).map(m => [m, D.shiftOf(m.lv)]), cuts = [...new Set([OPEN, ...on.map(k => k[1])].map(h => Math.min(h, H)))].sort((a, b) => a - b); let from = 0;
        for (const to of cuts) {
          if (to < H && to - from < 1 / 6 && to !== cuts[cuts.length - 1]) continue; const here = on.filter(k => k[1] >= to), jobs = new Set(here.map(k => k[0].job)), pace = D.paceOf(here.reduce((n, k) => n + k[0].lv, 0)) / 60;
          const play = (to - from) * 60 * pace + (from ? 0 : 2 * (1 - pace)), a = this.cash; yield* this.stretch(play, jobs, R, from, to, clamp(12 / cuts.length, 2, 5)); R.open = to; const got = Math.max(0, this.cash - a);
          if (jobs.has('stars')) R.pot.stars += got * .15; if (jobs.has('build')) { R.pot.build += got * .5; R.buildTo = to; } from = to;
        }
        this.awayStars(R); this.awayBuild(R, ms);
      }
      this.night = this.on ? Daily.nightOf(this.daily.day) : NONE; this.duty = null; this.mute = false; this.fame = this.fameWas = Math.max(this.fame, R.fame); // medals count what happened meanwhile, targets do not
      for (const [k, q] of [['in', 'earn'], ['drinks', 'drinks'], ['cleaned', 'clean'], ['kicked', 'kicked'], ['tips', 'tips'], ['guests', 'guests'], ['vips', 'vips'], ['happy', 'happy'], ['games', 'games'], ['promos', 'promo']]) this.life[q] += Math.max(0, R.log[k] || 0); if (R.stars) this.life.star += R.stars.n; if (!this.viral && this.room === SIZES.length - 1 && this.fame >= this.cityInfo.goal) { this.viral = true; this.life.viral++; this.say('viral', {}); }
      this.checkGoal(); this.relayout(); return { ...R, cash: Math.round(this.cash - R.cash), xp: Math.round(this.log.xp - R.xp), fame: Math.round(this.fame - R.fame), levels: this.level - R.level };
    }
    // Runs the club for some minutes with the managers in duty (null = all of them)
    *sample(mins, duty, R) {
      const a = { ...this.log }, fame = this.fame; this.duty = duty; for (let i = 0, n = Math.round(mins * 60 / STEP); i < n; i++) { this.step(STEP); if (i % 48 === 47) yield i / n; }
      const g = { fame: Math.max(0, this.fame - fame) }; this.fame = Math.max(this.fame, fame); for (const k in a) { g[k] = this.log[k] - a[k]; R.log[k] += g[k]; } return g;
    }
    *stretch(play, jobs, R, from, to, most) {
      const bar = jobs.has('bar'), tips = jobs.has('tips'), sim = new Set([...jobs].filter(j => j !== 'stars' && j !== 'build')); let left = play;
      for (let turn = 0; left > .02 && turn < 4; turn++) {
        const dry = !bar && this.stock <= 0, len = Math.min(left, dry ? 1.5 : Math.max(2, Math.min(most, play * .4))); if (!this.guests.length) { this.duty = sim; for (let i = 0; i < 400; i++) this.step(STEP); } // the first guests arrive
        const g = yield* this.sample(len, sim, R), pour = g.drinks / len; left -= len; if (!bar && this.stock <= 0 && !R.dry) R.dry = from + (to - from) * (1 - left / play); if (left <= 0) break;
        let more = left; if (!bar && pour > 0) more = Math.min(left, this.stock / pour); const k = more / len, paid = g.drinks * k * this.drinkCost, promos = sim.has('promo') ? Math.min(more / 3, g.in * k * .1 / this.promoCost) : 0;
        const net = g.in * k - (bar ? paid : 0) - promos * this.promoCost; this.cash += Math.max(0, Math.round(net)); this.addXp(Math.round(g.xp * k)); this.fame += g.fame * k;
        const L = R.log; for (const q of ['in', 'drinks', 'tracks', 'cleaned', 'kicked', 'tips', 'guests', 'vips', 'happy', 'games']) L[q] += g[q] * k; L.promos += promos; L.promoCost += promos * this.promoCost; if (bar) { L.refills += g.drinks * k / (this.maxStock * .7); L.drinkCost += paid; }
        // Without a floor manager the tips wait in the jar until it is full.
        if (!tips) { const add = g.jar * k, room = Math.max(0, this.jarMax - this.tips); this.tips += Math.min(add, room); R.lost += Math.max(0, add - room) + g.lost; }
        if (!bar) { this.stock = Math.max(0, Math.round(this.stock - g.drinks * k)); if (this.stock < 1) { this.stock = 0; if (!R.dry && left > more) R.dry = from + (to - from) * (1 - (left - more) / play); } } left -= more;
      }
    }
    awayStars(R) { // the talent manager spends the budget on the biggest name it allows, one every three hours at most
      const x = R.pot.stars && this.has('dance') && this.pickStar(R.pot.stars); if (!x) return; this.duty = null; const c = this.starCost(x), n = Math.min(Math.floor(R.pot.stars / c), Math.max(1, Math.round(R.open / 3))), k = this.gain('stars'), f = Math.round(n * x.fame * (.75 + (this.has(x.item) ? .25 : 0)) * (1 + k.fame) * this.perk('star'));
      this.cash -= n * c; this.fame += f; this.stats.stars += n; R.stars = { id: x.id, n, cost: n * c, fame: f };
    }
    awayBuild(R, ms) { // the works manager keeps the builders going, one upgrade after the other
      if (!R.buildTo) return; this.duty = null; const now = this.now(), t0 = now - ms, len = R.buildTo * 36e5, busy = {}; let spent = 0;
      for (let i = 0; i < 60 && R.free.length; i++) {
        const at = Math.min(...R.free), budget = Math.min(R.pot.build - spent, this.cash), id = this.pickUp(budget, k => (busy[k] || 0) > at); R.free.splice(R.free.indexOf(at), 1); if (!id) continue;
        const c = this.upCost(id), t = Math.max(at, t0 + (spent + c) / R.pot.build * len), total = this.upTime(id) * 6e4; if (t > Math.min(now, t0 + len)) continue; // the money came in too late
        this.cash -= c; spent += c; this.stats.ups++; this.ups.push({ id, total, end: t + total }); R.built.push({ id, level: this.lvOf(id) + 1, cost: c }); busy[id] = t + total; if (t + total <= now) { R.free.push(t + total); this.checkUps(); }
      }
      R.spent = spent;
    }
    // gift = they come for free, whatever the wait
    hireStar(id, gift) {
      const s = STARS.find(x => x.id === id);
      if (this.level < s.lvl || !gift && this.cool[id] > 0 || guestStar(this)) return false;
      if (!gift && !this.pay(this.starCost(s))) return false;
      const g = this.agent('guest', s.look, DOOR_X + .5, this.grid.size + 1.2);
      Object.assign(g, { star: s, state: 'arrive', life: 45, genre: GENRES.indexOf(s.genre), vip: true, thirst: 0, hype: 100, bladder: 0, patience: 1e9, starT: 0 });
      this.guests.push(g); this.cool[id] = 150; this.stats.stars++; this.tally('star'); this.enter(g); this.say('star', { name: s.name }); return true;
    }
// ---------- clubs in several cities ----------
    // City numbers go on after the last city: 5 is the second club in the first city, with a higher goal.
    // Every club that goes viral opens the door to one more city. A place gets a second club when all the others have one.
    get mine() { return [{ city: this.city, viral: this.viral, name: this.name, here: true }, ...this.archive.map((c, i) => ({ city: c.city | 0, viral: c.viral !== false, name: String(c.name || 'Club').slice(0, 24), i, c }))].sort((a, b) => a.city - b.city); }
    get openCities() { const L = CITIES.length, n = CITIES.map((_, i) => this.mine.filter(c => c.city % L === i).length), least = Math.min(...n), last = Math.max(-1, ...this.mine.map(c => c.city)); return CITIES.map((_, i) => i).filter(i => n[i] === least).map(i => { let k = i + least * L; while (this.mine.some(c => c.city === k)) k += L; return k; }).sort((a, b) => (a < last) - (b < last) || a - b); }
    get canOpen() { return !this.visiting && this.mine.every(c => c.viral); }
    // A club you left keeps running quietly. The money waits in its own till.
    parked(c) { const h = clamp((this.now() - c.at) / 36e5, 0, 24), f = Number.isFinite(+c.flow) && c.flow !== null ? +c.flow : 300; return { hours: h, cash: Math.round(clamp(f, 0, 1e7) * 3 * h) }; }
    // This club as it is stored while you are in another one. What belongs to you, and not to the club, stays out.
    pack() { const { archive, reach, lv, ups, looks, team, owned, avatar, daily, life, feats, store, won, had, ...club } = this.toJSON(); return { ...club, avatar, at: this.now() }; }
    enterClub(club, archive, reach, store, looks) {
      const j = this.toJSON(), on = this.on; this.load({ ...club, v: 4, avatar: j.avatar, archive, reach, lv: j.lv, ups: j.ups, looks: looks || j.looks, team: j.team, owned: j.owned, daily: j.daily, life: j.life, feats: j.feats, won: j.won, had: j.had, store });
      if (on) { this.on = true; this.night = Daily.nightOf(this.daily.day); this.refit(); } this.say('city', {});
    }
    nextCity(to = this.openCities[0]) {
      if (!this.canOpen || !this.openCities.includes(to)) return false;
      // The new room is bare, but every design you bought is still yours, and this look is kept for one-tap use.
      const looks = this.chic && this.looks.length < 6 ? [...this.looks, { name: this.cityInfo.name + ' look', style: this.saveStyle() }] : this.looks;
      this.enterClub({ city: to, name: this.name, items: START_ITEMS.slice(0, 3), stats: { styled: 1 } }, [...this.archive, this.pack()], this.reach + 1, this.packed(), looks); return true;
    }
    // Back to a club you own. Returns what it earned meanwhile. Prizes you carry go back to where they stood.
    travel(i) {
      const old = this.archive[i]; if (!old || this.visiting) return null; const c = modernise(old), R = this.parked(old), store = this.packed(), items = (Array.isArray(c.items) ? c.items : START_ITEMS).filter(o => { const id = o && (o.itemID || o.id); if (!own(ITEMS, id) || !ITEMS[id].prize) return true; if (!store[id]) return false; if (!--store[id]) delete store[id]; return true; });
      this.enterClub({ ...c, items, viral: c.viral !== false, cash: Math.max(0, +c.cash || 0) + R.cash }, [...this.archive.filter((_, k) => k !== i), this.pack()], this.reach, store); return R;
    }
    collect(id) { const c = this.coins.find(k => k.id === id); if (!c) return; this.coins = this.coins.filter(k => k !== c); this.stats.tips += c.v; this.log.tips += c.v; this.tally('tips', c.v); this.earn(c.v, c.x, c.y); this.addXp(1); }
    // One tap collects the tip jar and everything on the floor.
    collectAll() {
      const n = this.tipTotal; if (n < 1) return 0; const got = Math.round(n * this.bonus);
      this.addXp(Math.min(12, this.coins.length + 1)); this.coins = []; this.tips = 0; this.stats.tips += n; this.log.tips += got; this.tally('tips', got); this.took(got); this.cash += got; this.say('tips', { n: got }); return got;
    }
    get promoCost() { const g = this.gain('promo'); return this.price(80 * (g ? 1 - g.off : 1)); }
    // free = paid for by watching an ad, which also skips the wait
    promote(free) {
      const c = this.promoCost, g = this.gain('promo'); if (this.promoT > 0 || !free && (this.cool.promo > 0 || !this.pay(c))) return false;
      this.promoT = g ? g.long : 60; this.cool.promo = 180; this.log.promos++; if (!free) this.log.promoCost += c; this.stats.promos++; this.tally('promo'); this.addXp(6); this.say('promo', {}); return true;
    }
    claimGoal() { const g = GOALS[this.goal]; if (!g || !this.goalDone) return 0; const r = this.price(g.r); this.cash += r; this.goal++; this.goalDone = false; this.addXp(10); this.checkGoal(); this.say('goal', { n: r }); return r; }
    checkGoal() { const g = GOALS[this.goal]; if (g && !this.goalDone && g.p(this) >= 1) this.goalDone = true; }
    // The owner serves a waiting guest in person, straight away.
    serveNow(id) {
      const g = this.guests.find(x => x.id === id && x.state === 'waitDrink'); if (!g) return false;
      if (this.stock <= 0) { this.say('toast', { text: 'The bar is empty. Tap the tank to refill' }); return false; }
      const t = g.ticket; this.sale(g); this.tally('serve'); if (t) { t.dead = true; for (const m of this.staff) if (m.ticket === t) m.ticket = null; } this.addXp(1); return true;
    }
    clean(id) { const n = this.trash.length; this.trash = this.trash.filter(t => t.id !== id); if (this.trash.length < n) { this.addXp(1); this.log.cleaned++; this.tally('clean'); this.say('clean', {}); } }
    kick(id) { const g = this.guests.find(x => x.id === id && x.trouble && x.state !== 'leave'); if (!g) return; this.fame += 1; this.addXp(3); this.log.kicked++; this.tally('kicked'); this.leave(g, 'kicked'); this.say('kick', {}); }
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
      const share = this.kind('vip').reduce((m, o) => Math.max(m, this.stat(o.id).share), 0), vip = this.rng() < (this.night.vip ? Math.max(.1, share * this.night.vip) : share) * this.perk('vip'), r = () => this.rng();
      const any = l => l[Math.floor(r() * l.length)], fem = r() < .5, fit = any(fem ? ['dress', 'dress', 'sequin', 'crop'] : ['jacket', 'shirt', 'shirt', 'leather', 'vest']);
      const look = {
        skin: Math.floor(r() * 5), hair: any(HAIRC), hs: any(fem ? ['long', 'long', 'bob', 'bun', 'afro', 'fringe', 'curls', 'pony', 'braids'] : ['short', 'short', 'quiff', 'slick', 'shag', 'afro', 'mohawk', 'bald']), fit,
        top: vip ? any(['#b18a4a', '#e9e4da', '#121116']) : any(COLORS), bot: fem ? '#121116' : any(['#121116', '#121116', '#34343b', '#10233f', '#4a3327']), acc: vip ? any(['shades', fem ? 'earrings' : 'chain']) : r() < .45 ? any(fem ? ['earrings', 'earrings', 'shades'] : ['shades', 'hat', 'chain', 'beard', 'beard']) : '',
      };
      const g = this.agent('guest', look, DOOR_X + .5 + 6, this.grid.size + 1.2);
      Object.assign(g, {
        state: 'queue', vip, genre: r() < (this.promoT > 0 ? .85 : .7) ? (this.promoT > 0 ? GENRES.indexOf(TRACKS[this.track].genre) : this.night.genre ?? this.crowd) : Math.floor(r() * GENRES.length), trouble: !vip && r() < .07,
        thirst: 40 + r() * 50, hype: 20 + r() * 40, bladder: r() * 30, patience: 100, life: (55 + r() * 40 + (this.dj ? this.dj.tier * 5 : 0)) * this.perk('stay'), t: 0, wait: 0, spent: 0,
      });
      this.guests.push(g);
    }
    // What one guest pays at the door. A better known and a better looking club can ask for more.
    get entry() { return Math.round(2 + Math.min(8, this.fame / 150) + Math.min(30, this.luxury / 100)); }
    enter(g) { g.state = 'idle'; g.x = DOOR_X + .5; g.y = this.grid.size - .4; if (!g.star) { this.earn((this.entry + (g.vip ? 10 : 0)) * (this.night.entry || 1), g.x, g.y); this.addXp(1); this.log.guests++; this.tally('guests'); if (g.vip) { this.log.vips++; this.tally('vips'); } } }
    leave(g, why) {
      this.release(g); g.state = 'leave'; g.why = why; g.path = null;
      if (why === 'angry') { this.sour = Math.min(25, this.sour + 2.5); this.fame = Math.max(0, this.fame - 1); }
      if (why === 'happy' && !g.star) { this.fame += .6 + this.rating / 80; this.addXp(1); this.log.happy++; this.tally('happy'); }
      this.goTo(g, ...this.grid.door) || (g.gone = true);
    }
    // A free place on a dance floor, rather one that tips better
    toFloor(g) {
      const free = [];
      for (const o of this.items) if (ITEMS[o.id].zone === (g.vip && !g.star && this.rng() < .4 ? 'VIP' : 'Dance floor'))
        for (const [x, y] of footprint(o.id, o.x, o.y, o.r)) if (this.grid.walk(x, y) && !this.claims.has('d' + x + ',' + y)) free.push([x, y]);
      const any = () => free[Math.floor(this.rng() * free.length)], tipAt = q => { const o = this.byUid(this.grid.at(q[0], q[1]).floor); return o && this.stat(o.id).tip || 0; };
      let c = any(); if (c) { const e = any(); if (tipAt(e) > tipAt(c)) c = e; }
      if (c && this.goTo(g, c[0], c[1])) { g.claim = 'd' + c[0] + ',' + c[1]; this.claims.set(g.claim, g.id); g.claimUid = this.grid.at(c[0], c[1]).floor; g.state = 'toDance'; return true; }
      return false;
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
      if (this.dropT > 0 && !g.star && this.toFloor(g)) return;
      if (g.vip && !g.star && this.rng() < .85 && tryAnchor('vip', 'toSeat')) return;
      if (g.drink > 2 && !g.star && this.rng() < .5 && tryAnchor('table', 'toTable')) return;
      if (!g.star && this.has('game') && this.rng() < (this.night.game ? .4 : .2) && tryAnchor('game', 'toGame')) return;
      if (!g.star && this.rng() < .18 && tryAnchor('sofa', 'toSeat')) return;
      if (g.hype > 50 || g.star) { if (this.toFloor(g)) return; }
      if (this.rng() < .5 && tryAnchor('sofa', 'toSeat')) return;
      const x = Math.floor(this.rng() * this.grid.size), y = Math.floor(this.rng() * this.grid.size);
      if (this.goTo(g, x, y)) g.state = 'wander';
    }
    arrive(g) {
      const o = this.byUid(g.claimUid), lookAtItem = () => { g.face = -o.r * Math.PI / 2 + Math.PI; };
      g.t = 0;
      if (g.state === 'toBar' && o) { g.state = 'waitDrink'; g.wait = 0; lookAtItem(); g.ticket = { guest: g, bar: o.uid, idx: g.claimIdx, taken: false }; this.tickets.push(g.ticket); }
      else if (g.state === 'toWc') { g.state = 'wc'; lookAtItem(); }
      else if (g.state === 'toGame' && o) { const [w, d] = o.r % 2 ? [ITEMS[o.id].d, ITEMS[o.id].w] : [ITEMS[o.id].w, ITEMS[o.id].d]; g.state = 'game'; g.moves = ITEMS[o.id].moves; if (ITEMS[o.id].open) g.face = Math.atan2(o.x + w / 2 - g.x, o.y + d / 2 - g.y); else lookAtItem(); }
      else if (g.state === 'toDance') g.state = 'dance';
      else if (g.state === 'toSeat' && o) { const it = ITEMS[o.id], [x, y, q = 0] = it.seats[g.claimIdx], [a, b] = rot(x, y, it.w, it.d, o.r); g.state = 'sit'; g.face = -(o.r + q) * Math.PI / 2; g.sit = [o.x + a + .5 + Math.sin(g.face) * .22, o.y + b + .5 + Math.cos(g.face) * .22]; } // near the front edge, so the legs hang free
      else if (g.state === 'toTable' && o) { const [w, d] = o.r % 2 ? [ITEMS[o.id].d, ITEMS[o.id].w] : [ITEMS[o.id].w, ITEMS[o.id].d]; g.state = 'table'; g.face = Math.atan2(clamp(g.x, o.x + .5, o.x + w - .5) - g.x, clamp(g.y, o.y + .5, o.y + d - .5) - g.y); }
      else if (g.state === 'leave') g.gone = true;
      else g.state = 'pause';
    }
    think(g) {
      if (g.state === 'queue') { g.patience -= this.perk('calm'); if (g.patience <= 0) { g.gone = true; this.sour = Math.min(25, this.sour + 1); } return; }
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
        case 'waitDrink': g.wait += TICK; g.patience -= (this.stock ? 1.8 : 3) * this.perk('calm'); if (g.patience <= 0) this.leave(g, 'angry'); break;
        case 'wc': { const wc = this.stat((this.byUid(g.claimUid) || { id: 'wc' }).id); if (g.t > wc.visit) { this.fillJar(wc.fee); g.bladder = 0; g.patience = Math.min(100, g.patience + 10); this.release(g); g.state = 'idle'; } break; }
        case 'game': { // one turn, then they pay
          const o = this.byUid(g.claimUid), st = o && this.stat(o.id); g.patience = Math.min(100, g.patience + .6); if (!st || g.t > st.visit) { if (st) { this.earn(st.fee * (g.vip ? 1.5 : 1) * (this.night.game || 1) * this.perk('games'), g.x, g.y); this.log.games++; this.tally('games'); g.hype = Math.min(100, g.hype + 15); } this.release(g); g.state = 'idle'; } break;
        }
        case 'sit': case 'table': { // getting up is when they tip, except in a lounge, where VIPs tip as they go
          const it = ITEMS[(this.byUid(g.claimUid) || {}).id] || {}, lounge = it.kind === 'vip'; g.patience = Math.min(100, g.patience + 1 + (it.tier || 1) * .3);
          if (lounge && this.rng() < .032) this.dropCoin(g);
          if (g.t > (lounge ? 14 : g.state === 'table' ? 6 : 8) || g.thirst > 80) { if (!lounge && this.rng() < .5) this.dropCoin(g); this.release(g); g.state = 'idle'; } break;
        }
        case 'dance':
          if (!g.star) g.hype -= 3.2;
          if (match) g.patience = Math.min(100, g.patience + .5);
          if (!g.star && this.rng() < (this.bass ? .05 : .022)) this.dropCoin(g);
          if (g.life <= 0 || !g.star && (g.hype < 10 || g.thirst > 85 || g.bladder > 85) || g.star && g.t > 14) { this.release(g); g.state = 'idle'; }
      }
    }
    starTick(g, match) {
      const s = g.star, k = .5 + (match ? .25 : 0) + (this.has(s.item) ? .25 : 0);
      const q = this.gain('stars'); this.fame += s.fame * k / 90 * (q ? 1 + q.fame : 1) * (this.night.fame || 1) * this.perk('star'); g.starT += TICK;
      if (g.life <= 0 && g.state !== 'leave') { this.leave(g, 'happy'); this.say('toast', { text: `${s.name} left. The city is talking!` }); }
    }
    dropCoin(g) {
      if (this.coins.length > 40) return;
      const o = this.byUid(g.claimUid), it = o ? this.stat(o.id) : {}, v = Math.ceil((3 + this.rating / 20) * (it.tip || 1) * (this.dj && it.kind === 'dance' ? this.dj.tip : 1) * (it.kind === 'dance' && this.night.dance || 1) * (g.vip ? 2.5 : 1) * this.mult * this.sound * this.nice);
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
      this.stock--; this.log.drinks++; this.tally('drinks'); if (this.stock === 0) this.say('toast', { text: 'The bar is out of stock. Restock now!' });
      const at = this.byUid(g.claimUid), bar = at ? this.stat(at.id) : ITEMS.bar, top = bar.menu, dr = DRINKS[g.vip ? top : clamp(Math.floor(this.rng() * (top + 1) + this.plush * .6), 0, top)];
      const tip = g.wait < 7 ? dr.price * (.1 + this.rating / 500) * this.mult * bar.tip * this.sound * this.nice * (this.night.drink || 1) : 0;
      this.earn(dr.price + tip, g.x, g.y); this.addXp(2);
      this.tickets = this.tickets.filter(t => t !== g.ticket); g.ticket = null;
      g.thirst = 0; g.hype = Math.min(100, g.hype + 35); g.bladder += 32; g.patience = Math.min(100, g.patience + 30); g.drink = 12;
      this.release(g); g.state = 'idle'; if (this.rng() < .3) this.dropTrash(g);
    }
    // A house manager keeps cleaners and bouncers on their toes.
    get brisk() { const g = this.gain('door'); return g ? 1 + g.fast : 1; }
    patrol(m, dt) {
      const done = this.steer(m, dt * (m.role === 'cleaner' || m.role === 'bouncer' ? this.brisk : 1)); m.busy = false;
      if (m.role === 'cleaner') {
        const t = this.trash.find(k => k.id === m.job);
        if (!t) { m.job = 0; if (this.trash.length) { const n = this.nearest(m, this.trash.filter(k => !this.staff.some(s => s.job === k.id))); if (n && this.goTo(m, Math.floor(n.x), Math.floor(n.y))) { m.job = n.id; m.t = 0; } } }
        else if (!m.path) { m.busy = true; m.t += dt * m.skill * this.brisk; if (m.t > 1.2) { this.trash = this.trash.filter(k => k !== t); this.log.cleaned++; this.tally('clean'); m.job = 0; } }
      } else if (m.role === 'bouncer') {
        const bad = this.guests.find(g => g.trouble && g.state !== 'queue' && g.state !== 'leave');
        if (bad) {
          if (Math.hypot(bad.x - m.x, bad.y - m.y) < 1.1) { this.fame += 1; this.log.kicked++; this.tally('kicked'); this.leave(bad, 'kicked'); m.path = null; }
          else { m.t += dt; if (!m.path || m.t > 1) { m.t = 0; this.goTo(m, ...this.tile(bad)); } }
        } else if (!m.path && Math.hypot(m.x - 2.5, m.y - this.grid.size + .5) > 1.5) this.goTo(m, 2, this.grid.size - 1);
      } else if (!m.path) { m.t += dt; if (m.t > 5 || done) { m.t = 0; if (this.rng() < .3) this.goTo(m, Math.floor(this.rng() * this.grid.size), Math.floor(this.rng() * this.grid.size)); } }
    }

    // ---------- economy tick ----------
    get plush() { return clamp(this.items.reduce((s, o) => s + this.stat(o.id).decor, 0) / (this.grid.size * this.grid.size * .55), 0, 1); }
    rate() {
      const inside = this.guests.filter(g => g.state !== 'queue' && g.state !== 'leave');
      const decor = Math.min(40, 38 * this.plush + this.chic / 120);
      const music = !this.has('dj') ? 0 : inside.length ? 30 * inside.filter(g => TRACKS[this.track].genre === GENRES[g.genre]).length / inside.length : 15;
      const clean = 30 * clamp(1 - this.trash.length * 6 / this.grid.size / 4, 0, 1);
      const waiting = inside.filter(g => g.state === 'waitDrink'), wait = Math.min(15, waiting.reduce((s, g) => s + g.wait, 0) / Math.max(1, waiting.length)) + this.sour;
      this.parts = { decor, music, clean, wait }; this.rating = clamp(decor + music + clean - wait, 0, 100);
    }
    tick() {
      this.time += TICK; this.sour = Math.max(0, this.sour - .12);
      for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - TICK);
      this.crowdT -= TICK;
      if (this.crowdT <= 0) { this.crowd = (this.crowd + 1 + Math.floor(this.rng() * 3)) % GENRES.length; this.crowdT = 100 + this.rng() * 50; if (this.night.genre === undefined) this.say('toast', { text: `New crowd at the door: they want ${GENRES[this.crowd]}` }); }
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
      for (const c of [...this.coins]) { c.t += TICK; if (c.t > 25) { this.coins = this.coins.filter(k => k !== c); this.fillJar(c.v); } }
      if (this.team.length && !this.visiting) this.manage();
      if (!this.mute) { const n = this.log.in - this.log.drinkCost; this.flow += ((n - (this.lastIn ?? n)) / TICK * 60 - this.flow) * .0035; this.lastIn = n; }
      this.promoT = Math.max(0, this.promoT - TICK); this.rate(); this.listen(); this.beatDrop();
      // Hype follows how many guests like the music, plus sound upgrades and a star in the room.
      const was = this.tier, aim = this.has('dj') && inside > 1 ? Math.min(100, this.parts.music / 30 * 74 + Math.min(30, this.dj.hype) + Math.min(18, this.kind('speaker').reduce((s, o) => s + this.stat(o.id).hype, 0)) + Math.min(10, this.kind('act').reduce((s, o) => s + this.stat(o.id).hype, 0)) + (this.gain('music') || { hype: 0 }).hype + (star ? 25 : 0) + (this.dropT > 0 ? 15 : 0) + (this.night.heat || 0)) : 0;
      this.hype += (aim - this.hype) * .025; if (this.tier > 1) this.tally('hot', TICK); if (this.fame > this.fameWas) this.tally('pop', this.fame - this.fameWas); this.fameWas = this.fame; if (this.tier > was && this.tier > 1) this.say('hype', { tier: this.tier });
      if (this.ups.length && !this.visiting) this.checkUps(); this.checkGoal(); if (!this.mute && !this.visiting && this.time % 2 < TICK) this.checkFeats();
      if (!this.viral && this.room === SIZES.length - 1 && this.fame >= this.cityInfo.goal) { this.viral = true; this.life.viral++; this.say('viral', {}); }
    }
    // Managers who are in the club
    get hands() { return this.team.filter(m => m.a).map(m => m.a); }
    step(dt) {
      this.acc += dt; while (this.acc >= TICK) { this.acc -= TICK; this.tick(); }
      this.bodies = this.guests.filter(g => g.state !== 'queue' && !g.sit).concat(this.staff.filter(m => m.role !== 'bartender'), this.hands);
      let qi = 0;
      for (const g of this.guests) {
        if (g.drink > 0) g.drink -= dt;
        if (g.state === 'queue') {
          const tx = DOOR_X + .5 + qi++ * .85, d = tx - g.x, s = Math.min(Math.abs(d), dt * 2.2); g.x += Math.sign(d) * s;
          g.moving = Math.abs(d) > .05; g.face = g.moving ? -Math.PI / 2 : Math.PI; g.atDoor = qi === 1 && !g.moving;
        } else if (this.steer(g, dt)) this.arrive(g);
      }
      const n = this.guests.length; this.guests = this.guests.filter(g => { if (g.gone) this.release(g); return !g.gone; });
      for (const m of this.staff) m.role === 'bartender' ? this.bartend(m, dt) : this.patrol(m, dt); for (const m of this.team) if (m.a) this.tour(m, dt);
      this.steer(this.player, dt);
      return n;
    }
  }
  if (node) module.exports = { Sim, cleanLook }; else { root.Sim = Sim; root.cleanLook = cleanLook; }
})(this);
