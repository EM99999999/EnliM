// All tunable game content lives here. Loaded as a plain script, or by node for tests.
(function (root) {
  // w,d = footprint in tiles. guest = anchor tiles (local coords, front is +y).
  // layer: obj blocks walking, floor and ceil do not.
  const ITEMS = {
    // Bars. menu = best drink sold, speed = mixing bonus, store = drinks per refill, step = extra drinks per level, tip = tips per drink
    bar:           { name: 'Pub counter', kind: 'bar', tier: 1, cat: 'Bars', w: 3, d: 2, cost: 450, lvl: 1, decor: 1, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 0, speed: 0, store: 20, step: 10, tip: 1, tint: 1 },
    bar_cocktail:  { name: 'Cocktail bar', kind: 'bar', tier: 2, cat: 'Bars', w: 3, d: 2, cost: 900, lvl: 2, decor: 4, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 1, speed: .15, store: 30, step: 15, tip: 1.3, tint: 1 },
    bar_copper:    { name: 'Copper speakeasy', kind: 'bar', tier: 3, cat: 'Bars', w: 3, d: 2, cost: 2200, lvl: 4, decor: 9, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 2, speed: .3, store: 40, step: 20, tip: 1.6, tint: 1 },
    bar_champagne: { name: 'Champagne bar', kind: 'bar', tier: 4, cat: 'Bars', w: 4, d: 2, cost: 5200, lvl: 6, decor: 16, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2]], menu: 3, speed: .45, store: 55, step: 25, tip: 2, tint: 1 },
    bar_ice:       { name: 'Ice bar', kind: 'bar', tier: 5, cat: 'Bars', w: 4, d: 2, cost: 11000, lvl: 8, decor: 26, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2]], menu: 4, speed: .6, store: 75, step: 35, tip: 2.5, tint: 1 },
    // Dance floors. tip = how much dancers leave
    dance:         { name: 'Checker vinyl', kind: 'dance', tier: 1, cat: 'Dance floors', w: 3, d: 3, cost: 350, lvl: 1, decor: 1, layer: 'floor', zone: 'Dance floor', tip: 1, tint: 1 },
    dance_disco:   { name: 'Disco tiles', kind: 'dance', tier: 2, cat: 'Dance floors', w: 3, d: 3, cost: 850, lvl: 2, decor: 4, layer: 'floor', zone: 'Dance floor', tip: 1.5, tint: 1 },
    dance_led:     { name: 'LED wave floor', kind: 'dance', tier: 3, cat: 'Dance floors', w: 3, d: 3, cost: 2000, lvl: 4, decor: 9, layer: 'floor', zone: 'Dance floor', tip: 2.2, tint: 1 },
    dance_mirror:  { name: 'Infinity mirror', kind: 'dance', tier: 4, cat: 'Dance floors', w: 3, d: 3, cost: 4600, lvl: 6, decor: 16, layer: 'floor', zone: 'Dance floor', tip: 3.2, tint: 1 },
    dance_gold:    { name: 'Liquid gold', kind: 'dance', tier: 5, cat: 'Dance floors', w: 4, d: 4, cost: 10000, lvl: 8, decor: 28, layer: 'floor', zone: 'Dance floor', tip: 4.5, tint: 1 },
    // DJ booths. tip = bonus on every dance floor tip, tier also drives hype
    dj:            { name: 'Laptop set', kind: 'dj', tier: 1, cat: 'DJ booths', w: 3, d: 2, cost: 400, lvl: 1, decor: 1, layer: 'obj', zone: 'DJ', max: 1, hype: 4, tip: 1, tint: 1 },
    dj_vinyl:      { name: 'Vinyl booth', kind: 'dj', tier: 2, cat: 'DJ booths', w: 3, d: 2, cost: 1000, lvl: 3, decor: 5, layer: 'obj', zone: 'DJ', max: 1, hype: 8, tip: 1.15, tint: 1 },
    dj_club:       { name: 'LED wall booth', kind: 'dj', tier: 3, cat: 'DJ booths', w: 3, d: 2, cost: 2400, lvl: 5, decor: 11, layer: 'obj', zone: 'DJ', max: 1, hype: 12, tip: 1.3, tint: 1 },
    dj_arch:       { name: 'Neon arch stage', kind: 'dj', tier: 4, cat: 'DJ booths', w: 3, d: 2, cost: 5500, lvl: 7, decor: 19, layer: 'obj', zone: 'DJ', max: 1, hype: 16, tip: 1.5, tint: 1 },
    dj_halo:       { name: 'Halo main stage', kind: 'dj', tier: 5, cat: 'DJ booths', w: 4, d: 2, cost: 12000, lvl: 9, decor: 30, layer: 'obj', zone: 'DJ', max: 1, hype: 20, tip: 1.8, tint: 1 },
    // VIP lounges. share = how many guests are VIPs, tip = what they leave in the lounge.
    // solid = tiles filled by built-in furniture. seats = [x, y, quarter turns], one per guest tile.
    vip_rope:      { name: 'Roped corner', kind: 'vip', tier: 1, cat: 'VIP lounges', w: 3, d: 3, cost: 1400, lvl: 3, decor: 5, layer: 'floor', zone: 'VIP', share: .12, tip: 1.5, tint: 1 },
    vip:           { name: 'Velvet lounge', kind: 'vip', tier: 2, cat: 'VIP lounges', w: 4, d: 4, cost: 3500, lvl: 5, decor: 14, layer: 'floor', zone: 'VIP', share: .18, tip: 2, tint: 1 },
    vip_booth:     { name: 'Private booth', kind: 'vip', tier: 3, cat: 'VIP lounges', w: 4, d: 4, cost: 6800, lvl: 7, decor: 20, layer: 'floor', zone: 'VIP', share: .24, tip: 2.8, tint: 1, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], guest: [[1, 2], [2, 2], [0, 2], [3, 2]], seats: [[1, 0], [2, 0], [0, 1, 3], [3, 1, 1]] },
    vip_sky:       { name: 'Sky deck', kind: 'vip', tier: 4, cat: 'VIP lounges', w: 4, d: 4, cost: 12000, lvl: 8, decor: 28, layer: 'floor', zone: 'VIP', share: .3, tip: 3.8, tint: 1, raise: .3, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [3, 1], [3, 2]], guest: [[1, 1], [2, 1], [1, 1], [1, 2], [2, 1], [2, 2]], seats: [[1, 0], [2, 0], [0, 1, 3], [0, 2, 3], [3, 1, 1], [3, 2, 1]] },
    vip_royal:     { name: 'Royal suite', kind: 'vip', tier: 5, cat: 'VIP lounges', w: 4, d: 4, cost: 20000, lvl: 10, decor: 40, layer: 'floor', zone: 'VIP', share: .38, tip: 5, tint: 1, raise: .2, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [3, 1], [3, 2]], guest: [[2, 1], [1, 1], [1, 2], [2, 1], [2, 2]], seats: [[1.5, 0], [0, 1, 3], [0, 2, 3], [3, 1, 1], [3, 2, 1]] },
    // Sofas. tip = what seated guests leave, better ones also calm guests faster
    sofa_pallet:   { name: 'Pallet bench', kind: 'sofa', tier: 1, cat: 'Sofas', w: 2, d: 1, cost: 70, lvl: 1, decor: 1, layer: 'obj', tip: .6, tint: 1, guest: [[0, 1], [1, 1]], seats: [[0, 0], [1, 0]] },
    sofa:          { name: 'Chesterfield', kind: 'sofa', tier: 2, cat: 'Sofas', w: 2, d: 1, cost: 160, lvl: 1, decor: 3, layer: 'obj', tip: 1, tint: 1, guest: [[0, 1], [1, 1]], seats: [[0, 0], [1, 0]] },
    sofa_low:      { name: 'Low lounge', kind: 'sofa', tier: 3, cat: 'Sofas', w: 3, d: 1, cost: 520, lvl: 3, decor: 6, layer: 'obj', tip: 1.4, tint: 1, guest: [[0, 1], [1, 1], [2, 1]], seats: [[0, 0], [1, 0], [2, 0]] },
    sofa_corner:   { name: 'Velvet corner', kind: 'sofa', tier: 4, cat: 'Sofas', w: 3, d: 2, cost: 1500, lvl: 5, decor: 12, layer: 'obj', tip: 2, tint: 1, guest: [[0, 2], [1, 2], [2, 2], [3, 1]], seats: [[0, 1, 3], [.85, 0], [1.5, 0], [2.15, 0]] },
    sofa_shell:    { name: 'Golden shell', kind: 'sofa', tier: 5, cat: 'Sofas', w: 3, d: 1, cost: 3800, lvl: 8, decor: 22, layer: 'obj', tip: 3, tint: 1, guest: [[0, 1], [1, 1], [2, 1]], seats: [[.35, 0], [1, 0], [1.65, 0]] },
    // Tables. Guests with a drink stand around them. open = fine to box in
    table_barrel:  { name: 'Beer barrel', kind: 'table', tier: 1, cat: 'Tables', w: 1, d: 1, cost: 30, lvl: 1, decor: 1, layer: 'obj', tip: .6, open: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table:         { name: 'Cocktail table', kind: 'table', tier: 2, cat: 'Tables', w: 1, d: 1, cost: 60, lvl: 1, decor: 2, layer: 'obj', tip: 1, open: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_led:     { name: 'Glow cube', kind: 'table', tier: 3, cat: 'Tables', w: 1, d: 1, cost: 280, lvl: 3, decor: 5, layer: 'obj', tip: 1.5, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_fire:    { name: 'Fire table', kind: 'table', tier: 4, cat: 'Tables', w: 1, d: 1, cost: 900, lvl: 5, decor: 10, layer: 'obj', tip: 2.2, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_crystal: { name: 'Crystal table', kind: 'table', tier: 5, cat: 'Tables', w: 1, d: 1, cost: 2400, lvl: 7, decor: 18, layer: 'obj', tip: 3.2, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    // Plants. calm = patience given back to guests standing nearby
    plant_fern:    { name: 'Potted fern', kind: 'plant', tier: 1, cat: 'Plants', w: 1, d: 1, cost: 35, lvl: 1, decor: 1, layer: 'obj', calm: 1, tint: 1 },
    plant:         { name: 'Uplit palm', kind: 'plant', tier: 2, cat: 'Plants', w: 1, d: 1, cost: 80, lvl: 1, decor: 2, layer: 'obj', calm: 2, tint: 1 },
    plant_monstera:{ name: 'Giant monstera', kind: 'plant', tier: 3, cat: 'Plants', w: 1, d: 1, cost: 300, lvl: 3, decor: 6, layer: 'obj', calm: 3, tint: 1 },
    plant_cactus:  { name: 'Neon cactus', kind: 'plant', tier: 4, cat: 'Plants', w: 1, d: 1, cost: 900, lvl: 5, decor: 12, layer: 'obj', calm: 4, tint: 1 },
    plant_blossom: { name: 'Blossom tree', kind: 'plant', tier: 5, cat: 'Plants', w: 1, d: 1, cost: 2600, lvl: 7, decor: 22, layer: 'obj', calm: 5, tint: 1 },
    wc:       { name: 'Restroom', tier: 1, cat: 'Restrooms', w: 2, d: 2, cost: 300, lvl: 1, decor: 0, layer: 'obj', zone: 'Restroom', visit: 4, fee: 1, guest: [[0, 2], [1, 2]] },
    speaker:  { name: 'Speaker stack', kind: 'speaker', tier: 1, cat: 'Decor', w: 1, d: 1, cost: 180, lvl: 2, decor: 3, layer: 'obj', hype: 2, tip: 1.02, step: .02, tint: 1 },
    speaker_line: { name: 'Line array', kind: 'speaker', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 1300, lvl: 5, decor: 10, layer: 'obj', hype: 5, tip: 1.05, step: .03, tint: 1 },
    lamp:     { name: 'LED tubes', tier: 1, cat: 'Decor', w: 1, d: 1, cost: 140, lvl: 2, decor: 3, layer: 'obj', tint: 1 },
    ball:     { name: 'Mirror ball', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 400, lvl: 3, decor: 6, layer: 'ceil' },
    neon:     { name: 'Neon halo', tier: 2, cat: 'Decor', w: 2, d: 1, cost: 520, lvl: 4, decor: 8, layer: 'obj', tint: 1 },
    flamingo: { name: 'Flame column', tier: 3, cat: 'Decor', w: 1, d: 1, cost: 650, lvl: 5, decor: 9, layer: 'obj' },
    aquarium: { name: 'Jellyfish tank', tier: 3, cat: 'Decor', w: 3, d: 1, cost: 1100, lvl: 6, decor: 14, layer: 'obj' },
    tower:    { name: 'Champagne tower', tier: 4, cat: 'Decor', w: 1, d: 1, cost: 1500, lvl: 8, decor: 17, layer: 'obj' },
    statue:   { name: 'Black marble bust', tier: 5, cat: 'Decor', w: 2, d: 2, cost: 3000, lvl: 10, decor: 30, layer: 'obj' },
  };
  // ---------- upgrade levels ----------
  // Every model has its own level, shared by all pieces of that model. There is no top level:
  // each one takes longer and costs more than the one before.
  // Minutes for the first upgrade of the simplest model. Better models take longer.
  const UP = { bar: 30, dj: 30, dance: 30, vip: 40, sofa: 20, table: 10, plant: 10, speaker: 20, wc: 20, decor: 10 };
  const groupOf = id => ITEMS[id].kind || (id === 'wc' ? 'wc' : 'decor');
  const upTime = (id, L) => UP[groupOf(id)] * (1 + (ITEMS[id].tier - 1) * .5) * L;
  const upCost = (id, L) => Math.max(10, ITEMS[id].cost * .4 * Math.pow(L, 1.5));
  // Minutes one ad takes off: half an hour, or a fifth of a long upgrade, so five ads always finish it.
  const adCut = total => Math.max(30, total * .2);
  // What a model does at a level.
  const r2 = v => Math.round(v * 100) / 100;
  function atLevel(id, L) {
    const i = ITEMS[id], n = L - 1, g = groupOf(id), o = { ...i, decor: r2(i.decor * (1 + n * (g === 'decor' ? .2 : .1))) };
    if (g === 'bar') { o.store = i.store + i.step * n; o.tip = r2(i.tip * (1 + .08 * n)); o.speed = r2(i.speed + .04 * n); }
    else if (g === 'dj') { o.tip = r2(i.tip + .05 * n); o.hype = i.hype + n; }
    else if (g === 'dance') o.tip = r2(i.tip * (1 + .1 * n));
    else if (g === 'vip') { o.tip = r2(i.tip * (1 + .1 * n)); o.share = Math.min(.6, r2(i.share + .01 * n)); }
    else if (g === 'sofa' || g === 'table') o.tip = r2(i.tip * (1 + .15 * n));
    else if (g === 'plant') o.calm = i.calm + n * .5;
    else if (g === 'speaker') { o.hype = i.hype + n; o.tip = r2(i.tip + i.step * n); }
    else if (g === 'wc') { o.visit = Math.round(40 / (1 + .12 * n)) / 10; o.fee = i.fee + n; }
    return o;
  }
  // The same as lines of text for the upgrade panel: [label, value]
  const times = v => 'x' + r2(v), plus = v => '+' + Math.round(v * 100) + '%';
  const SAYS = {
    bar: [['Drinks per refill', o => o.store], ['Tips per drink', o => times(o.tip)], ['Mixing speed', o => plus(o.speed)]],
    dj: [['Dance floor tips', o => plus(o.tip - 1)], ['Hype', o => '+' + o.hype]], dance: [['Dancers tip', o => times(o.tip)]],
    vip: [['VIPs tip', o => times(o.tip)], ['Guests who are VIPs', o => Math.round(o.share * 100) + '%']],
    sofa: [['Seated guests tip', o => times(o.tip)]], table: [['Guests at the table tip', o => times(o.tip)]], plant: [['Calms guests nearby', o => '+' + o.calm]],
    speaker: [['All tips', o => plus(o.tip - 1)], ['Hype', o => '+' + o.hype]], wc: [['Attendant earns per visit', o => '$' + o.fee], ['Time in the restroom', o => o.visit + ' s']], decor: [],
  };
  const says = (id, L) => { const o = atLevel(id, L), l = SAYS[groupOf(id)].map(([t, f]) => [t, String(f(o))]); if (o.decor) l.push(['Luxury', String(Math.round(o.decor * 10))]); return l; };
  // How a piece looks as it goes up: plain, bronze, silver, gold, diamond.
  const RANKS = [[1, 'Standard'], [2, 'Bronze'], [5, 'Silver'], [10, 'Gold'], [20, 'Diamond']], rankOf = L => RANKS.reduce((k, r, i) => L >= r[0] ? i : k, 0);

  const SIZES = [
    { n: 10, name: 'Small bar', cap: 14, cost: 0 },
    { n: 13, name: 'Club', cap: 24, cost: 900 },
    { n: 16, name: 'Big club', cap: 38, cost: 3200 },
    { n: 20, name: 'Mega club', cap: 56, cost: 9000 },
  ];
  const DRINKS = [
    { name: 'Beer', price: 11 }, { name: 'Cocktail', price: 17 }, { name: 'Old Fashioned', price: 24 },
    { name: 'Champagne', price: 35 }, { name: 'Bottle service', price: 53 },
  ];
  // Colours for a single piece. The first keeps the design's own colours.
  const TINTS = [['Original', ''], ['Red', '#ff1f3d'], ['Orange', '#ff7a1a'], ['Gold', '#ffc02e'], ['Green', '#1fe07a'], ['Cyan', '#16d6ee'], ['Blue', '#2f6bff'], ['Violet', '#9a4dff'], ['Pink', '#ff3fa0'], ['White', '#e8eeff']];
  // Light schemes for the whole club
  const LIGHTS = [['City lights', null, 0], ['Red and blue', ['#ff1f3d', '#2f6bff'], 250], ['Pink and cyan', ['#ff2a86', '#16c7e8'], 250], ['Violet and gold', ['#9a4dff', '#ffb52e'], 400], ['Green and white', ['#1fe07a', '#dfe9ff'], 400], ['Orange and teal', ['#ff7a1a', '#12c9b0'], 400], ['All red', ['#ff1428', '#ff4a2a'], 600], ['Ice white', ['#e4eeff', '#8fc4ff'], 600], ['Ultraviolet', ['#7a2dff', '#e83fff'], 600]];
  const ROLES = {
    bartender: { name: 'Bartender', cost: 250, max: 6, text: 'Takes orders from the ticket queue' },
    bouncer:   { name: 'Bouncer', cost: 350, max: 2, text: 'Checks the door faster and removes troublemakers' },
    cleaner:   { name: 'Cleaner', cost: 250, max: 3, text: 'Picks up litter' },
    manager:   { name: 'Manager', cost: 900, max: 1, text: 'Restocks the bar and collects tips for you' },
  };
  const GENRES = ['House', 'Hip-hop', '80s', 'Latin'];
  const TRACKS = [
    { name: 'Four on the floor', genre: 'House', bpm: 126 }, { name: 'Block corner', genre: 'Hip-hop', bpm: 92 },
    { name: 'Neon highway', genre: '80s', bpm: 112 }, { name: 'Calle oscura', genre: 'Latin', bpm: 98 },
  ];
  const STARS = [
    { id: 'elvin', name: 'Elvin Parsley', cost: 400, lvl: 2, fame: 45, genre: '80s', item: 'plant', look: { skin: 1, hair: '#0c0a0c', hs: 'quiff', fit: 'jacket', top: '#e9e4da', bot: '#e9e4da', acc: 'shades' } },
    { id: 'marilyn', name: 'Marilyn Monrow', cost: 700, lvl: 3, fame: 80, genre: 'Latin', item: 'sofa', look: { skin: 0, hair: '#e6cf96', hs: 'curls', fit: 'dress', top: '#efe9e0', bot: '#efe9e0', acc: 'earrings' } },
    { id: 'googoo', name: 'Lady Gala', cost: 1200, lvl: 5, fame: 140, genre: 'House', item: 'ball', look: { skin: 0, hair: '#e9e2d2', hs: 'fringe', fit: 'dress', top: '#aeb4bd', bot: '#15141a', acc: 'shades', metal: 1 } },
    { id: 'freddie', name: 'Freddie Mercurial', cost: 2000, lvl: 6, fame: 230, genre: '80s', item: 'speaker', look: { skin: 2, hair: '#0c0a0c', hs: 'short', fit: 'jacket', top: '#d8a51e', bot: '#e9e4da', acc: 'stache' } },
    { id: 'mick', name: 'Mick Jaguar', cost: 3200, lvl: 8, fame: 360, genre: 'Hip-hop', item: 'neon', look: { skin: 1, hair: '#3a2417', hs: 'shag', fit: 'shirt', top: '#a3142a', bot: '#121116', acc: 'chain' } },
    { id: 'cleo', name: 'Cleo Patrick', cost: 5000, lvl: 10, fame: 560, genre: 'Latin', item: 'statue', look: { skin: 3, hair: '#0a090b', hs: 'bob', fit: 'dress', top: '#c79a3c', bot: '#c79a3c', acc: 'crown', metal: 1 } },
  ];
  // light = the two colours that light the club in that city
  const CITIES = [
    { name: 'Lisbon', goal: 700, sky: '#07060a', wall: '#2a1a20', light: ['#ff1f3d', '#2f6bff'], price: 1 },
    { name: 'Berlin', goal: 1100, sky: '#050708', wall: '#22262a', light: ['#cfe2ff', '#ff1420'], price: 1.15 },
    { name: 'Miami', goal: 1700, sky: '#07060c', wall: '#241a2c', light: ['#ff2a86', '#16c7e8'], price: 1.3 },
    { name: 'Tokyo', goal: 2500, sky: '#08050a', wall: '#2b1418', light: ['#ff1a2e', '#8a4dff'], price: 1.5 },
    { name: 'New York', goal: 3600, sky: '#060608', wall: '#2a2119', light: ['#ff9d2e', '#2f7bff'], price: 1.75 },
  ];
  const WALLS = [['House concrete', '', 0], ['Black brick', '#17161a', 200], ['Oxblood velvet', '#4a0d18', 200], ['Brass slats', '#6e5224', 600], ['Midnight panels', '#0f1a30', 600]];
  const FLOORS = [['Black marble', '#0d0c10', 0], ['Raw concrete', '#2a2a2d', 200], ['Dark oak', '#24140c', 200], ['Checker marble', '#1b1a1f', 600], ['Emerald marble', '#06211a', 600]];
  const SKINS = ['#dba888', '#c98f68', '#9c6440', '#6d4028', '#432515'];
  const HAIRS = ['short', 'quiff', 'long', 'bob', 'bun', 'afro', 'mohawk', 'bald', 'slick', 'fringe', 'curls', 'shag', 'pony', 'braids'];
  const HAIRC = ['#0c0a0c', '#24160f', '#4a2b1a', '#7a4a24', '#c9a765', '#e4dccb', '#5c1a12'];
  const FITS = ['jacket', 'shirt', 'dress', 'leather', 'vest', 'sequin', 'crop'];
  const ACCS = ['', 'shades', 'hat', 'chain', 'earrings', 'beard', 'phones'];
  const COLORS = ['#121116', '#34343b', '#e9e4da', '#7d1022', '#b8182f', '#10233f', '#0f3a30', '#b18a4a', '#8d929b', '#4a3327'];
  // Hype tiers: name, minimum hype, tip multiplier
  const HYPE = [['Quiet', 0, 1], ['Warm', 25, 1.5], ['Hot', 50, 2], ['On fire', 80, 3]];
  // The "next step" card. p = progress 0..1, go = what the button does.
  const GOALS = [
    { t: 'Collect $20 in tips', s: 'Tap Tips, or the cash on the floor', r: 60, p: s => s.stats.tips / 20, go: ['tips'] },
    { t: 'Build a restroom', s: 'Guests stay longer when they can go', r: 200, p: s => +s.has('wc'), go: ['pick', 'wc'] },
    { t: 'Refill the bar', s: 'Tap the drink tank any time', r: 50, p: s => s.stats.refills, go: ['restock'] },
    { t: 'Upgrade your bar', s: 'Hold more drinks per refill', r: 200, p: s => s.stats.ups, go: ['piece', 'bar'] },
    { t: 'Get the crowd hot', s: 'Play the music most guests want', r: 100, p: s => s.hype / 50, go: ['open', 'music'] },
    { t: 'Buy a cocktail bar', s: 'Better bars sell better drinks', r: 250, p: s => (s.best('bar') - 1), go: ['shop', 'Bars'] },
    { t: 'Promote your club', s: 'Fill the room for a minute', r: 100, p: s => s.stats.promos, go: ['promo'] },
    { t: 'Hire a second bartender', s: 'Nobody likes waiting for a drink', r: 200, p: s => s.count('bartender') / 2, go: ['open', 'staff'] },
    { t: 'Expand to a bigger room', s: 'More space, more guests, more sales', r: 300, p: s => s.room, go: ['open', 'expand'] },
    { t: 'Put two builders to work', s: 'Two upgrades can run side by side', r: 400, p: s => s.ups.length / 2, go: ['open', 'up'] },
    { t: 'Reach 250 luxury', s: 'Decor brings bigger spenders', r: 250, p: s => s.luxury / 250, go: ['shop', 'Decor'] },
    { t: 'Book a look-alike', s: 'Your popularity climbs while they are in', r: 300, p: s => s.stats.stars, go: ['open', 'stars'] },
    { t: 'Hire a bouncer', s: 'No more troublemakers', r: 300, p: s => s.count('bouncer'), go: ['open', 'staff'] },
    { t: 'Lay an LED wave floor', s: 'Premium floors earn bigger tips', r: 600, p: s => (s.best('dance') - 1) / 2, go: ['shop', 'Dance floors'] },
    { t: 'Become a big club', s: 'Room for 38 guests', r: 800, p: s => s.room / 2, go: ['open', 'expand'] },
    { t: 'Open a VIP lounge', s: 'VIPs only buy the best drinks', r: 1200, p: s => +s.has('vip'), go: ['shop', 'VIP lounges'] },
    { t: 'Become a mega club', s: 'The biggest room there is', r: 2500, p: s => s.room / 3, go: ['open', 'expand'] },
    { t: 'Get a piece to silver', s: 'Reach level 5 with any piece', r: 1500, p: s => s.topLevel / 5, go: ['open', 'up'] },
  ];
  const D = { UP, RANKS, groupOf, upTime, upCost, adCut, atLevel, says, rankOf, HYPE, GOALS, ITEMS, SIZES, DRINKS, TINTS, LIGHTS, ROLES, GENRES, TRACKS, STARS, CITIES, WALLS, FLOORS, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS, MAX: 20, DOOR_X: 1 };
  if (typeof module !== 'undefined') module.exports = D; else root.D = D;
})(this);
