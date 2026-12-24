// Reasons to come back: the daily gift, special nights, tonight's targets, the weekly prize and medals.
// Only content and small helpers here. The club keeps the score, see "every day" in sim.js.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.D, { STYLE, ITEMS, GENRES } = D;
  const DAY = 864e5, num = n => Math.round(n).toLocaleString('en-US'), money = n => '$' + num(n);
  // A night out ends at four in the morning, so that is when the next day begins. Days are numbered in the player's own time.
  const shift = t => new Date(t).getTimezoneOffset() * 6e4 + 4 * 36e5, dayOf = t => Math.floor((t - shift(t)) / DAY), leftOf = t => DAY - ((t - shift(t)) % DAY), weekday = d => (d + 4) % 7;
  // Two leading digits, so targets and rewards are easy to read: 1,234 -> 1,200
  const nice = n => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1)); return Math.max(1, Math.round(n / p) * p); };

  // ---------- a special night for every day of the week, Sunday first ----------
  // task = the target that goes with the night. The other fields are read by the simulation.
  const NIGHTS = [
    { id: 'stars', name: 'Look-alike night', s: 'Look-alikes cost half and bring 50% more popularity', icon: 'star', task: 'star', star: .5, fame: 1.5, go: ['open', 'stars'] },
    { id: 'build', name: 'Builders’ night', s: 'Upgrades you start tonight take 25% less time', icon: 'builder', task: 'ups', fast: .75, go: ['open', 'up'] },
    { id: 'happy', name: 'Happy hour', s: 'Tips on drinks are three times as big', icon: 'drink', task: 'drinks', drink: 3, go: ['shop', 'Bars'] },
    { id: 'game', name: 'Game night', s: 'Guests play more, and games pay double', icon: 'g_arcade', task: 'games', game: 2, go: ['shop', 'Games'] },
    { id: 'retro', name: 'Throwback night', s: 'Most guests want 80s music and pay double at the door', icon: 'vinyl', task: 'guests', genre: GENRES.indexOf('80s'), entry: 2, go: ['open', 'music'] },
    { id: 'fever', name: 'Dance fever', s: 'The crowd gets hotter, and dancers tip 50% more', icon: 'ball', task: 'hot', heat: 15, dance: 1.5, go: ['shop', 'Dance floors'] },
    { id: 'vip', name: 'VIP night', s: 'Twice as many VIPs come to your club', icon: 'vip_booth', task: 'vips', vip: 2, go: ['shop', 'VIP lounges'] },
  ];
  const nightOf = day => NIGHTS[weekday(day)];

  // ---------- targets: three a day, one quick, one longer and one big ----------
  // n = how much, worked out from the club on that day. They count what happens while the player is there.
  const TASKS = {
    serve: { g: 0, n: () => 10, t: n => `Serve ${n} guests yourself`, s: 'Tap guests who are waiting for a drink', i: 'drink', go: ['shut'] },
    clean: { g: 0, n: () => 10, t: n => `Get litter cleaned up ${n} times`, s: 'Tap it, or leave it to your cleaner', i: 'r_cleaner', go: ['shut'] },
    promo: { g: 0, n: () => 1, t: () => 'Run a promotion', s: 'Fill the room for a minute', i: 'promo', go: ['promo'] },
    ups: { g: 0, n: () => 1, t: () => 'Start an upgrade', s: 'Any piece will do', i: 'up', go: ['open', 'up'], ok: s => s.works.length < s.crew },
    drops: { g: 0, n: () => 3, t: n => `Drop the bass ${n} times`, s: 'Hotter crowds are ready for it sooner', i: 'bass', go: ['shut'], ok: s => s.has('dj') },
    buy: { g: 0, n: () => 1, t: () => 'Buy something for the club', s: 'Big or small, it all counts', i: 'sofaIcon', go: ['open', 'build'] },
    look: { g: 0, n: () => 1, t: () => 'Change something about your look', s: 'A wall, a light, a colour: you choose', i: 'style', go: ['open', 'style'] },
    visit: { g: 0, n: () => 1, t: () => 'Visit another club', s: 'See how others do it', i: 'friends', go: ['open', 'friends'], ok: s => s.goal > 7 },
    drinks: { g: 1, n: s => 90 + s.room * 20, t: n => `Sell ${n} drinks`, s: 'Keep the bar filled', i: 'drink', go: ['piece', 'bar'] },
    guests: { g: 1, n: s => 60 + s.room * 20, t: n => `Welcome ${n} guests`, s: 'A promotion brings them faster', i: 'promo', go: ['promo'] },
    happy: { g: 1, n: s => 50 + s.room * 20, t: n => `Send ${n} guests home happy`, s: 'Right music, quick drinks, clean floor', i: 'flame', go: ['open', 'rating'] },
    tips: { g: 1, n: s => nice(s.worth(2.7)), t: n => `Collect ${money(n)} in tips`, s: 'Hot crowds tip more', i: 'cash', go: ['tips'] },
    games: { g: 1, n: s => 12 + 4 * Math.min(4, s.kind('game').length), t: n => `Get ${n} turns on your games`, s: 'More games, more turns', i: 'g_arcade', go: ['shop', 'Games'], ok: s => s.has('game') },
    star: { g: 2, n: () => 1, t: () => 'Book a look-alike', s: 'Play their music for full effect', i: 'star', go: ['open', 'stars'], ok: s => s.level > 2 && s.has('dance') },
    vips: { g: 2, n: s => 25 + s.room * 5, t: n => `Welcome ${n} VIPs`, s: 'A better lounge brings more of them', i: 'vip_booth', go: ['shop', 'VIP lounges'], ok: s => s.has('vip') },
    hot: { g: 2, n: () => 360, t: n => `Keep the crowd hot for ${n / 60} minutes`, s: 'Play what most guests want', i: 'flame', go: ['open', 'music'], ok: s => s.has('dj') },
    earn: { g: 2, n: s => nice(s.worth(8)), t: n => `Make ${money(n)}`, s: 'Drinks, tips, games and the door', i: 'cash', go: ['shut'] },
    pop: { g: 2, n: s => 90 + s.room * 50, t: n => `Gain ${n} popularity`, s: 'Happy guests and look-alikes bring it', i: 'flame', go: ['open', 'stars'] },
  };
  // What a target pays, in minutes of what the club earns: quick, longer, big, and extra for all three
  const PAY = [.5, .8, 1.4], ALL = 1.3;
  const roll = (...l) => { let h = 2166136261; for (const v of l) for (const c of String(v) + '/') h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  // Three targets for a day. Never the same as the day before, and one of them fits the special night if the club is ready for it.
  function targets(s, day, last = []) {
    const night = nightOf(day).task; return [0, 1, 2].map(g => {
      const fit = k => TASKS[k].g === g && (!TASKS[k].ok || TASKS[k].ok(s)), l = Object.keys(TASKS).filter(k => fit(k) && k !== night && !last.includes(k)), k = TASKS[night].g === g && fit(night) ? night : l[Math.floor(roll(day, g) * l.length)]; return { k, n: TASKS[k].n(s), v: 0, paid: false };
    });
  }
  // Another one of the same size instead of target i
  function other(s, day, l, i) { const g = TASKS[l[i].k].g, can = Object.keys(TASKS).filter(k => TASKS[k].g === g && k !== l[i].k && (!TASKS[k].ok || TASKS[k].ok(s))), k = can[Math.floor(roll(day, i, 'other') * can.length)]; return { k, n: TASKS[k].n(s), v: 0, paid: false }; }

  // ---------- the daily gift: seven in a row, then again and a little bigger ----------
  // A missed day changes nothing: the next gift waits. mins = money, in minutes of what the club earns.
  const GIFTS = [{ mins: 2 }, { skip: 1 }, { mins: 3 }, { star: 1 }, { mins: 4 }, { skip: 3 }, { box: 1, mins: 6 }];
  const giftIcon = g => g.box ? 'gift' : g.star ? 'star' : g.skip ? 'builder' : 'cash';

  // ---------- the week: targets that were finished count towards these ----------
  // The last one can be reached with two whole days off.
  const WEEK = [{ at: 3, mins: 2 }, { at: 7, skip: 2 }, { at: 11, mins: 6 }, { at: 15, prize: 1 }];
  const WEEKLY = ['p_duck', 'p_jelly', 'p_rocket', 'p_rose', 'p_saturn', 'p_fame'];

  // ---------- medals ----------
  // Four steps each: bronze, silver, gold, diamond. v = the value now, t = what to do. They stay when the player moves to a new city.
  const L = k => s => s.life[k] || 0, designs = s => s.owned.filter(k => { const [a, b] = k.split('.'); return STYLE[a].opts[b].cost; }).length;
  const FEATS = [
    { id: 'drinks', name: 'Last orders', i: 'drink', at: [300, 2500, 15000, 100000], v: L('drinks'), t: n => `Sell ${num(n)} drinks` },
    { id: 'guests', name: 'Full house', i: 'promo', at: [200, 1500, 10000, 60000], v: L('guests'), t: n => `Welcome ${num(n)} guests` },
    { id: 'happy', name: 'Best night ever', i: 'flame', at: [150, 1200, 8000, 40000], v: L('happy'), t: n => `Send ${num(n)} guests home happy` },
    { id: 'earn', name: 'Money talks', i: 'cash', at: [25000, 300000, 3e6, 4e7], v: L('earn'), t: n => `Earn ${money(n)} in all` },
    { id: 'tips', name: 'Keep the change', i: 'cash', at: [10000, 100000, 1e6, 1e7], v: L('tips'), t: n => `Collect ${money(n)} in tips` },
    { id: 'serve', name: 'Hands on', i: 'drink', at: [25, 150, 800, 3000], v: L('serve'), t: n => `Serve ${num(n)} guests yourself` },
    { id: 'hot', name: 'Feel the heat', i: 'flame', at: [900, 10800, 72000, 360000], v: L('hot'), t: n => n < 3600 ? `Keep the crowd hot for ${n / 60} minutes` : `Keep the crowd hot for ${num(n / 3600)} hours`, say: n => n < 3600 ? Math.floor(n / 60) + ' min' : Math.floor(n / 360) / 10 + ' h' },
    { id: 'drops', name: 'Shake the walls', i: 'bass', at: [10, 100, 600, 3000], v: L('drops'), t: n => `Drop the bass ${num(n)} times` },
    { id: 'vips', name: 'Red carpet', i: 'vip_booth', at: [50, 400, 3000, 15000], v: L('vips'), t: n => `Welcome ${num(n)} VIPs` },
    { id: 'star', name: 'Name dropper', i: 'star', at: [1, 15, 75, 300], v: L('star'), t: n => n < 2 ? 'Book a look-alike' : `Book ${num(n)} look-alikes` },
    { id: 'promo', name: 'Talk of the town', i: 'promo', at: [5, 40, 250, 1500], v: L('promo'), t: n => `Run ${num(n)} promotions` },
    { id: 'games', name: 'Player one', i: 'g_arcade', at: [25, 300, 2500, 15000], v: L('games'), t: n => `Get ${num(n)} turns on your games` },
    { id: 'clean', name: 'Spotless', i: 'r_cleaner', at: [60, 500, 3000, 15000], v: L('clean'), t: n => `Clean up litter ${num(n)} times` },
    { id: 'kicked', name: 'Not tonight', i: 'r_bouncer', at: [10, 80, 400, 2000], v: L('kicked'), t: n => `Show ${num(n)} troublemakers out` },
    { id: 'built', name: 'Under construction', i: 'builder', at: [3, 30, 150, 500], v: L('built'), t: n => `Finish ${num(n)} upgrades` },
    { id: 'polish', name: 'Polished', i: 'up', at: [3, 5, 10, 20], v: s => s.topLevel, t: n => `Get a piece to level ${n}` },
    { id: 'kinds', name: 'Collector', i: 'sofaIcon', at: [20, 45, 85, 140], v: s => s.had.size, t: n => `Own ${n} different pieces over time` },
    { id: 'luxury', name: 'Good taste', i: 'gem', at: [600, 2000, 4500, 8000], v: L('luxury'), t: n => `Reach ${num(n)} luxury` },
    { id: 'styled', name: 'Interior designer', i: 'style', at: [3, 12, 30, 60], v: designs, t: n => `Own ${n} designs for walls, floors, lights and more` },
    { id: 'rating', name: 'Five stars', i: 'star', at: [70, 84, 94, 98], v: L('rating'), t: n => `Get a rating of ${(n / 20).toFixed(1)} stars or more`, say: n => (n / 20).toFixed(1) },
    { id: 'team', name: 'Dream team', i: 'staffIcon', at: [1, 3, 7, 14], v: s => s.team.length, t: n => n < 2 ? 'Hire a manager' : `Have ${n} managers` },
    { id: 'boss', name: 'Old hands', i: 'staffIcon', at: [3, 6, 12, 20], v: s => Math.max(0, ...s.team.map(m => m.lv)), t: n => `Train a manager to level ${n}` },
    { id: 'level', name: 'Big name', i: 'goal', at: [5, 10, 16, 25], v: L('level'), t: n => `Reach level ${n}` },
    { id: 'viral', name: 'World tour', i: 'goal', at: [1, 2, 3, 5], v: L('viral'), t: n => n < 2 ? 'Go viral in a city' : `Go viral in ${n} cities` },
    { id: 'days', name: 'Regular', i: 'today', at: [3, 7, 30, 100], v: s => s.daily.days, t: n => `Play on ${n} different days` },
    { id: 'tasks', name: 'On target', i: 'today', at: [5, 30, 100, 300], v: L('tasks'), t: n => `Finish ${n} daily targets` },
    { id: 'visit', name: 'Good neighbour', i: 'friends', at: [1, 7, 30, 100], v: L('visit'), t: n => n < 2 ? 'Visit another club' : `Visit clubs on ${n} different days` },
  ];
  const STEPS = ['Bronze', 'Silver', 'Gold', 'Diamond'], STEPPAY = [.1, .4, 1.5, 4];
  // Pieces that medals bring. They can not be bought.
  const SHELF = [[5, 'p_cup'], [20, 'p_discs'], [35, 'p_gem'], [50, 'p_fizz'], [70, 'p_globe'], [92, 'p_crown']];
  // How a prize piece is won, in a few words
  const howTo = id => { const m = SHELF.find(k => k[1] === id); return m ? `${m[0]} medals` : 'Weekly prize'; };
  // What a mystery box can hold: decoration and games
  const BOXES = ['Decor', 'Wall decor', 'Ceiling', 'Rugs', 'Games'], boxed = s => { const all = Object.keys(ITEMS).filter(id => BOXES.includes(ITEMS[id].cat) && !ITEMS[id].prize && [undefined, 'game', 'act'].includes(ITEMS[id].kind) && ITEMS[id].cost >= 300 && ITEMS[id].lvl <= Math.max(5, s.level + 2)), fresh = all.filter(id => !s.had.has(id) && !s.store[id]); return fresh.length ? fresh : all; };

  const Daily = { DAY, dayOf, leftOf, weekday, nice, NIGHTS, nightOf, TASKS, PAY, ALL, roll, targets, other, GIFTS, giftIcon, WEEK, WEEKLY, FEATS, STEPS, STEPPAY, SHELF, howTo, boxed, money };
  if (node) module.exports = Daily; else root.Daily = Daily;
})(this);
