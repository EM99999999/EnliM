// All tunable game content lives here. Loaded as a plain script, or by node for tests.
(function (root) {
  // w,d = footprint in tiles. guest = anchor tiles (local coords, front is +y).
  // layer: obj blocks walking, floor, ceil and wall do not. Wall pieces hang on the back wall (r 0) or the left wall (r 3).
  // designs = versions to choose from, words = the longest text the player can write on it, good = what it is better at than others of its class.
  const ITEMS = {
    // Bars. menu = best drink sold, speed = mixing bonus, store = drinks per refill, step = extra drinks per level, tip = tips per drink
    bar:           { name: 'Pub counter', kind: 'bar', tier: 1, cat: 'Bars', w: 3, d: 2, cost: 450, lvl: 1, decor: 1, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 0, speed: 0, store: 20, step: 10, tip: 1, tint: 1 },
    bar_cocktail:  { name: 'Cocktail bar', kind: 'bar', tier: 2, cat: 'Bars', w: 3, d: 2, cost: 900, lvl: 2, decor: 4, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 1, speed: .15, store: 30, step: 15, tip: 1.3, tint: 1 },
    bar_copper:    { name: 'Copper speakeasy', kind: 'bar', tier: 3, cat: 'Bars', w: 3, d: 2, cost: 2200, lvl: 4, decor: 9, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 2, speed: .3, store: 40, step: 20, tip: 1.6, tint: 1 },
    bar_champagne: { name: 'Champagne bar', kind: 'bar', tier: 4, cat: 'Bars', w: 4, d: 2, cost: 5200, lvl: 6, decor: 16, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2]], menu: 3, speed: .45, store: 55, step: 25, tip: 2, tint: 1 },
    bar_ice:       { name: 'Ice bar', kind: 'bar', tier: 5, cat: 'Bars', w: 4, d: 2, cost: 11000, lvl: 8, decor: 26, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2]], menu: 4, speed: .6, store: 75, step: 35, tip: 2.5, tint: 1 },
    bar_tiki:      { name: 'Tiki hut', good: 'Fits anywhere', kind: 'bar', tier: 1, cat: 'Bars', w: 2, d: 2, cost: 380, lvl: 1, decor: 3, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2]], menu: 1, speed: .1, store: 14, step: 7, tip: 1.1, tint: 1 },
    bar_keg:       { name: 'Beer hall', good: 'Huge tank', kind: 'bar', tier: 2, cat: 'Bars', w: 4, d: 2, cost: 1150, lvl: 3, decor: 5, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2]], menu: 0, speed: .3, store: 65, step: 32, tip: 1.2, tint: 1 },
    bar_diner:     { name: 'Chrome diner', good: 'Fast service', kind: 'bar', tier: 3, cat: 'Bars', w: 3, d: 2, cost: 2700, lvl: 5, decor: 10, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]], menu: 2, speed: .75, store: 42, step: 20, tip: 1.65, tint: 1 },
    bar_aqua:      { name: 'Aquarium bar', good: 'Biggest tips', kind: 'bar', tier: 4, cat: 'Bars', w: 4, d: 2, cost: 6400, lvl: 7, decor: 21, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2]], menu: 3, speed: .35, store: 45, step: 20, tip: 2.7, tint: 1 },
    bar_jade:      { name: 'Jade palace', good: 'Serves five', kind: 'bar', tier: 5, cat: 'Bars', w: 5, d: 2, cost: 16500, lvl: 10, decor: 36, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], menu: 4, speed: .75, store: 110, step: 45, tip: 2.6, tint: 1 },
    // Dance floors. tip = how much dancers leave
    dance:         { name: 'Checker vinyl', kind: 'dance', tier: 1, cat: 'Dance floors', w: 3, d: 3, cost: 350, lvl: 1, decor: 1, layer: 'floor', zone: 'Dance floor', tip: 1, tint: 1 },
    dance_disco:   { name: 'Disco tiles', kind: 'dance', tier: 2, cat: 'Dance floors', w: 3, d: 3, cost: 850, lvl: 2, decor: 4, layer: 'floor', zone: 'Dance floor', tip: 1.5, tint: 1 },
    dance_led:     { name: 'LED wave floor', kind: 'dance', tier: 3, cat: 'Dance floors', w: 3, d: 3, cost: 2000, lvl: 4, decor: 9, layer: 'floor', zone: 'Dance floor', tip: 2.2, tint: 1 },
    dance_mirror:  { name: 'Infinity mirror', kind: 'dance', tier: 4, cat: 'Dance floors', w: 3, d: 3, cost: 4600, lvl: 6, decor: 16, layer: 'floor', zone: 'Dance floor', tip: 3.2, tint: 1 },
    dance_gold:    { name: 'Liquid gold', kind: 'dance', tier: 5, cat: 'Dance floors', w: 4, d: 4, cost: 10000, lvl: 8, decor: 28, layer: 'floor', zone: 'Dance floor', tip: 4.5, tint: 1 },
    dance_wood:    { name: 'Ballroom parquet', good: 'Extra room', kind: 'dance', tier: 1, cat: 'Dance floors', w: 4, d: 3, cost: 460, lvl: 1, decor: 2, layer: 'floor', zone: 'Dance floor', tip: .95, tint: 1 },
    dance_runway:  { name: 'Catwalk', good: 'Fits a narrow room', kind: 'dance', tier: 2, cat: 'Dance floors', w: 2, d: 5, cost: 1100, lvl: 3, decor: 6, layer: 'floor', zone: 'Dance floor', tip: 1.7, tint: 1 },
    dance_record:  { name: 'Spinning record', good: 'Extra room', kind: 'dance', tier: 3, cat: 'Dance floors', w: 4, d: 4, cost: 2900, lvl: 5, decor: 12, layer: 'floor', zone: 'Dance floor', tip: 2, tint: 1 },
    dance_water:   { name: 'Glass over water', good: 'Extra room', kind: 'dance', tier: 4, cat: 'Dance floors', w: 4, d: 4, cost: 6200, lvl: 7, decor: 22, layer: 'floor', zone: 'Dance floor', tip: 3, tint: 1 },
    dance_galaxy:  { name: 'Galaxy floor', good: 'The biggest', kind: 'dance', tier: 5, cat: 'Dance floors', w: 5, d: 5, cost: 15500, lvl: 10, decor: 38, layer: 'floor', zone: 'Dance floor', tip: 4.4, tint: 1 },
    // DJ booths. tip = bonus on every dance floor tip, tier also drives hype
    dj:            { name: 'Laptop set', kind: 'dj', tier: 1, cat: 'DJ booths', w: 3, d: 2, cost: 400, lvl: 1, decor: 1, layer: 'obj', zone: 'DJ', max: 1, hype: 4, tip: 1, tint: 1 },
    dj_vinyl:      { name: 'Vinyl booth', kind: 'dj', tier: 2, cat: 'DJ booths', w: 3, d: 2, cost: 1000, lvl: 3, decor: 5, layer: 'obj', zone: 'DJ', max: 1, hype: 8, tip: 1.15, tint: 1 },
    dj_club:       { name: 'LED wall booth', kind: 'dj', tier: 3, cat: 'DJ booths', w: 3, d: 2, cost: 2400, lvl: 5, decor: 11, layer: 'obj', zone: 'DJ', max: 1, hype: 12, tip: 1.3, tint: 1 },
    dj_arch:       { name: 'Neon arch stage', kind: 'dj', tier: 4, cat: 'DJ booths', w: 3, d: 2, cost: 5500, lvl: 7, decor: 19, layer: 'obj', zone: 'DJ', max: 1, hype: 16, tip: 1.5, tint: 1 },
    dj_halo:       { name: 'Halo main stage', kind: 'dj', tier: 5, cat: 'DJ booths', w: 4, d: 2, cost: 12000, lvl: 9, decor: 30, layer: 'obj', zone: 'DJ', max: 1, hype: 20, tip: 1.8, tint: 1 },
    dj_boom:       { name: 'Giant boombox', good: 'More hype', kind: 'dj', tier: 1, cat: 'DJ booths', w: 3, d: 2, cost: 560, lvl: 2, decor: 3, layer: 'obj', zone: 'DJ', max: 1, hype: 7, tip: 1, tint: 1 },
    dj_van:        { name: 'Party van', good: 'More hype', kind: 'dj', tier: 2, cat: 'DJ booths', w: 4, d: 2, cost: 1500, lvl: 4, decor: 9, layer: 'obj', zone: 'DJ', max: 1, hype: 12, tip: 1.12, tint: 1, stand: .62 },
    dj_container:  { name: 'Warehouse container', good: 'More hype', kind: 'dj', tier: 3, cat: 'DJ booths', w: 4, d: 2, cost: 3100, lvl: 6, decor: 13, layer: 'obj', zone: 'DJ', max: 1, hype: 17, tip: 1.3, tint: 1 },
    dj_prism:      { name: 'Mirror prism', good: 'Bigger floor tips', kind: 'dj', tier: 4, cat: 'DJ booths', w: 3, d: 2, cost: 6600, lvl: 8, decor: 23, layer: 'obj', zone: 'DJ', max: 1, hype: 14, tip: 1.65, tint: 1 },
    dj_phoenix:    { name: 'Phoenix stage', good: 'The best sound', kind: 'dj', tier: 5, cat: 'DJ booths', w: 5, d: 2, cost: 17500, lvl: 11, decor: 42, layer: 'obj', zone: 'DJ', max: 1, hype: 26, tip: 1.95, tint: 1, stand: .28 },
    // VIP lounges. share = how many guests are VIPs, tip = what they leave in the lounge.
    // solid = tiles filled by built-in furniture. seats = [x, y, quarter turns], one per guest tile.
    vip_rope:      { name: 'Roped corner', kind: 'vip', tier: 1, cat: 'VIP lounges', w: 3, d: 3, cost: 1400, lvl: 3, decor: 5, layer: 'floor', zone: 'VIP', share: .12, tip: 1.5, tint: 1 },
    vip:           { name: 'Velvet lounge', kind: 'vip', tier: 2, cat: 'VIP lounges', w: 4, d: 4, cost: 3500, lvl: 5, decor: 14, layer: 'floor', zone: 'VIP', share: .18, tip: 2, tint: 1 },
    vip_booth:     { name: 'Private booth', kind: 'vip', tier: 3, cat: 'VIP lounges', w: 4, d: 4, cost: 6800, lvl: 7, decor: 20, layer: 'floor', zone: 'VIP', share: .24, tip: 2.8, tint: 1, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], guest: [[1, 2], [2, 2], [0, 2], [3, 2]], seats: [[1, 0], [2, 0], [0, 1, 3], [3, 1, 1]] },
    vip_sky:       { name: 'Sky deck', kind: 'vip', tier: 4, cat: 'VIP lounges', w: 4, d: 4, cost: 12000, lvl: 8, decor: 28, layer: 'floor', zone: 'VIP', share: .3, tip: 3.8, tint: 1, raise: .3, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [3, 1], [3, 2]], guest: [[1, 1], [2, 1], [1, 1], [1, 2], [2, 1], [2, 2]], seats: [[1, 0], [2, 0], [0, 1, 3], [0, 2, 3], [3, 1, 1], [3, 2, 1]] },
    vip_royal:     { name: 'Royal suite', kind: 'vip', tier: 5, cat: 'VIP lounges', w: 4, d: 4, cost: 20000, lvl: 10, decor: 40, layer: 'floor', zone: 'VIP', share: .38, tip: 5, tint: 1, raise: .2, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [3, 1], [3, 2]], guest: [[2, 1], [1, 1], [1, 2], [2, 1], [2, 2]], seats: [[1.5, 0], [0, 1, 3], [0, 2, 3], [3, 1, 1], [3, 2, 1]] },
    vip_tent:      { name: 'Desert tent', good: 'Bigger tips', kind: 'vip', tier: 1, cat: 'VIP lounges', w: 3, d: 3, cost: 1900, lvl: 4, decor: 9, layer: 'floor', zone: 'VIP', share: .1, tip: 2, tint: 1, solid: [[0, 0], [1, 0], [2, 0]], guest: [[0, 1], [1, 1], [2, 1]], seats: [[0, 0], [1, 0], [2, 0]] },
    vip_karaoke:   { name: 'Karaoke room', good: 'Bigger tips', kind: 'vip', tier: 2, cat: 'VIP lounges', w: 4, d: 3, cost: 4200, lvl: 6, decor: 15, layer: 'floor', zone: 'VIP', share: .16, tip: 2.6, tint: 1, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2]], guest: [[1, 1], [2, 1], [1, 1], [1, 2]], seats: [[1, 0], [2, 0], [0, 1, 3], [0, 2, 3]] },
    vip_igloo:     { name: 'Glass igloo', good: 'More VIPs', kind: 'vip', tier: 3, cat: 'VIP lounges', w: 4, d: 4, cost: 7600, lvl: 8, decor: 24, layer: 'floor', zone: 'VIP', share: .32, tip: 2.5, tint: 1, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1]], guest: [[1, 1], [2, 1], [1, 1], [2, 1]], seats: [[1, 0], [2, 0], [.35, 1, 3], [2.65, 1, 1]] },
    vip_library:   { name: 'Whisky library', good: 'Biggest tips', kind: 'vip', tier: 4, cat: 'VIP lounges', w: 4, d: 3, cost: 13500, lvl: 9, decor: 32, layer: 'floor', zone: 'VIP', share: .25, tip: 4.8, tint: 1, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1]], guest: [[1, 1], [2, 1], [0, 2], [3, 2]], seats: [[1, 0], [2, 0], [0, 1, 3], [3, 1, 1]] },
    vip_yacht:     { name: 'Yacht deck', good: 'Most VIPs', kind: 'vip', tier: 5, cat: 'VIP lounges', w: 5, d: 4, cost: 26000, lvl: 11, decor: 52, layer: 'floor', zone: 'VIP', share: .46, tip: 4.8, tint: 1, raise: .24, solid: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [0, 2], [4, 1], [4, 2]], guest: [[1, 1], [2, 1], [3, 1], [1, 1], [1, 2], [3, 1], [3, 2]], seats: [[1, 0], [2, 0], [3, 0], [0, 1, 3], [0, 2, 3], [4, 1, 1], [4, 2, 1]] },
    // Sofas. tip = what seated guests leave, better ones also calm guests faster
    sofa_pallet:   { name: 'Pallet bench', kind: 'sofa', tier: 1, cat: 'Sofas', w: 2, d: 1, cost: 70, lvl: 1, decor: 1, layer: 'obj', tip: .6, tint: 1, guest: [[0, 1], [1, 1]], seats: [[0, 0], [1, 0]] },
    sofa:          { name: 'Chesterfield', kind: 'sofa', tier: 2, cat: 'Sofas', w: 2, d: 1, cost: 160, lvl: 1, decor: 3, layer: 'obj', tip: 1, tint: 1, guest: [[0, 1], [1, 1]], seats: [[0, 0], [1, 0]] },
    sofa_low:      { name: 'Low lounge', kind: 'sofa', tier: 3, cat: 'Sofas', w: 3, d: 1, cost: 520, lvl: 3, decor: 6, layer: 'obj', tip: 1.4, tint: 1, guest: [[0, 1], [1, 1], [2, 1]], seats: [[0, 0], [1, 0], [2, 0]] },
    sofa_corner:   { name: 'Velvet corner', kind: 'sofa', tier: 4, cat: 'Sofas', w: 3, d: 2, cost: 1500, lvl: 5, decor: 12, layer: 'obj', tip: 2, tint: 1, guest: [[0, 2], [1, 2], [2, 2], [3, 1]], seats: [[0, 1, 3], [.85, 0], [1.5, 0], [2.15, 0]] },
    sofa_shell:    { name: 'Golden shell', kind: 'sofa', tier: 5, cat: 'Sofas', w: 3, d: 1, cost: 3800, lvl: 8, decor: 22, layer: 'obj', tip: 3, tint: 1, guest: [[0, 1], [1, 1], [2, 1]], seats: [[.35, 0], [1, 0], [1.65, 0]] },
    sofa_bean:     { name: 'Bean bags', good: 'Bigger tips', kind: 'sofa', tier: 1, cat: 'Sofas', w: 2, d: 1, cost: 110, lvl: 1, decor: 2, layer: 'obj', tip: .85, tint: 1, guest: [[0, 1], [1, 1]], seats: [[0, 0], [1, 0]] },
    sofa_swing:    { name: 'Garden swing', good: 'Bigger tips', kind: 'sofa', tier: 2, cat: 'Sofas', w: 2, d: 1, cost: 260, lvl: 2, decor: 5, layer: 'obj', tip: 1.25, tint: 1, guest: [[0, 1], [1, 1]], seats: [[.1, 0], [.9, 0]] },
    sofa_lips:     { name: 'Red lips', good: 'Bigger tips', kind: 'sofa', tier: 3, cat: 'Sofas', w: 2, d: 1, cost: 680, lvl: 4, decor: 9, layer: 'obj', tip: 1.75, tint: 1, guest: [[0, 1], [1, 1]], seats: [[.1, 0], [.9, 0]] },
    sofa_island:   { name: 'Palm island', good: 'For a crowd', kind: 'sofa', tier: 4, cat: 'Sofas', w: 3, d: 3, cost: 2600, lvl: 6, decor: 20, layer: 'obj', tip: 1.8, tint: 1, guest: [[0, 3], [2, 3], [3, 0], [3, 2], [0, -1], [2, -1], [-1, 0], [-1, 2]], seats: [[.45, 2], [1.55, 2], [2, .45, 3], [2, 1.55, 3], [.45, 0, 2], [1.55, 0, 2], [0, .45, 1], [0, 1.55, 1]] },
    sofa_cloud:    { name: 'Cloud nine', good: 'One more seat', kind: 'sofa', tier: 5, cat: 'Sofas', w: 4, d: 1, cost: 5200, lvl: 9, decor: 28, layer: 'obj', tip: 2.9, tint: 1, guest: [[0, 1], [1, 1], [2, 1], [3, 1]], seats: [[.2, 0], [1.05, 0], [1.95, 0], [2.8, 0]] },
    // Tables. Guests with a drink stand around them. open = fine to box in
    table_barrel:  { name: 'Beer barrel', kind: 'table', tier: 1, cat: 'Tables', w: 1, d: 1, cost: 30, lvl: 1, decor: 1, layer: 'obj', tip: .6, open: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table:         { name: 'Cocktail table', kind: 'table', tier: 2, cat: 'Tables', w: 1, d: 1, cost: 60, lvl: 1, decor: 2, layer: 'obj', tip: 1, open: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_led:     { name: 'Glow cube', kind: 'table', tier: 3, cat: 'Tables', w: 1, d: 1, cost: 280, lvl: 3, decor: 5, layer: 'obj', tip: 1.5, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_fire:    { name: 'Fire table', kind: 'table', tier: 4, cat: 'Tables', w: 1, d: 1, cost: 900, lvl: 5, decor: 10, layer: 'obj', tip: 2.2, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_crystal: { name: 'Crystal table', kind: 'table', tier: 5, cat: 'Tables', w: 1, d: 1, cost: 2400, lvl: 7, decor: 18, layer: 'obj', tip: 3.2, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_reel:    { name: 'Cable reel', good: 'Bigger tips', kind: 'table', tier: 1, cat: 'Tables', w: 1, d: 1, cost: 45, lvl: 1, decor: 2, layer: 'obj', tip: .75, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_long:    { name: 'Long high table', good: 'For a crowd', kind: 'table', tier: 2, cat: 'Tables', w: 3, d: 1, cost: 190, lvl: 2, decor: 4, layer: 'obj', tip: 1, open: 1, tint: 1, guest: [[0, 1], [1, 1], [2, 1], [3, 0], [0, -1], [1, -1], [2, -1], [-1, 0]] },
    table_record:  { name: 'Record table', good: 'Bigger tips', kind: 'table', tier: 3, cat: 'Tables', w: 1, d: 1, cost: 380, lvl: 4, decor: 7, layer: 'obj', tip: 1.75, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_fish:    { name: 'Goldfish table', good: 'Bigger tips', kind: 'table', tier: 4, cat: 'Tables', w: 1, d: 1, cost: 1200, lvl: 6, decor: 14, layer: 'obj', tip: 2.6, open: 1, tint: 1, guest: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    table_fizz:    { name: 'Champagne fountain', good: 'For a crowd', kind: 'table', tier: 5, cat: 'Tables', w: 2, d: 2, cost: 5400, lvl: 9, decor: 34, layer: 'obj', tip: 3.4, open: 1, tint: 1, guest: [[0, 2], [1, 2], [2, 0], [2, 1], [0, -1], [1, -1], [-1, 0], [-1, 1]] },
    // Plants. calm = patience given back to guests standing nearby
    plant_fern:    { name: 'Potted fern', kind: 'plant', tier: 1, cat: 'Plants', w: 1, d: 1, cost: 35, lvl: 1, decor: 1, layer: 'obj', calm: 1, tint: 1 },
    plant:         { name: 'Uplit palm', kind: 'plant', tier: 2, cat: 'Plants', w: 1, d: 1, cost: 80, lvl: 1, decor: 2, layer: 'obj', calm: 2, tint: 1 },
    plant_monstera:{ name: 'Giant monstera', kind: 'plant', tier: 3, cat: 'Plants', w: 1, d: 1, cost: 300, lvl: 3, decor: 6, layer: 'obj', calm: 3, tint: 1 },
    plant_cactus:  { name: 'Neon cactus', kind: 'plant', tier: 4, cat: 'Plants', w: 1, d: 1, cost: 900, lvl: 5, decor: 12, layer: 'obj', calm: 4, tint: 1 },
    plant_blossom: { name: 'Blossom tree', kind: 'plant', tier: 5, cat: 'Plants', w: 1, d: 1, cost: 2600, lvl: 7, decor: 22, layer: 'obj', calm: 5, tint: 1 },
    plant_snake:   { name: 'Snake plant', good: 'Calms more', kind: 'plant', tier: 1, cat: 'Plants', w: 1, d: 1, cost: 55, lvl: 1, decor: 1, layer: 'obj', calm: 1.5, tint: 1 },
    plant_bamboo:  { name: 'Bamboo screen', good: 'Divides the room', kind: 'plant', tier: 2, cat: 'Plants', w: 2, d: 1, cost: 190, lvl: 2, decor: 5, layer: 'obj', calm: 2.5, tint: 1 },
    plant_bonsai:  { name: 'Old bonsai', good: 'Calms more', kind: 'plant', tier: 3, cat: 'Plants', w: 1, d: 1, cost: 440, lvl: 4, decor: 9, layer: 'obj', calm: 3.5, tint: 1 },
    plant_lotus:   { name: 'Lotus pond', good: 'More luxury', kind: 'plant', tier: 4, cat: 'Plants', w: 2, d: 2, cost: 1500, lvl: 6, decor: 20, layer: 'obj', calm: 4.5, tint: 1 },
    plant_willow:  { name: 'Willow of light', good: 'Calms most', kind: 'plant', tier: 5, cat: 'Plants', w: 2, d: 2, cost: 5200, lvl: 9, decor: 38, layer: 'obj', calm: 7, tint: 1 },
    // Restrooms. visit = seconds a guest needs, fee = what the attendant earns. One stall per guest tile.
    wc:       { name: 'Restroom', kind: 'wc', tier: 1, cat: 'Restrooms', w: 2, d: 2, cost: 300, lvl: 1, decor: 0, layer: 'obj', zone: 'Restroom', visit: 4, fee: 1, guest: [[0, 2], [1, 2]] },
    wc_row:   { name: 'Festival cabins', good: 'Most stalls', kind: 'wc', tier: 2, cat: 'Restrooms', w: 4, d: 1, cost: 750, lvl: 3, decor: 1, layer: 'obj', zone: 'Restroom', visit: 4.5, fee: 1, tint: 1, guest: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    wc_neon:  { name: 'Selfie washroom', good: 'Short waits', kind: 'wc', tier: 3, cat: 'Restrooms', w: 3, d: 2, cost: 2000, lvl: 5, decor: 10, layer: 'obj', zone: 'Restroom', visit: 3, fee: 3, tint: 1, guest: [[0, 2], [1, 2], [2, 2]] },
    wc_gold:  { name: 'Golden powder room', good: 'Earns the most', kind: 'wc', tier: 5, cat: 'Restrooms', w: 3, d: 2, cost: 7000, lvl: 9, decor: 28, layer: 'obj', zone: 'Restroom', visit: 2.5, fee: 9, tint: 1, guest: [[0, 2], [1, 2], [2, 2]] },
    speaker:  { name: 'Speaker stack', kind: 'speaker', tier: 1, cat: 'Decor', w: 1, d: 1, cost: 180, lvl: 2, decor: 3, layer: 'obj', hype: 2, tip: 1.02, step: .02, tint: 1 },
    speaker_line: { name: 'Line array', kind: 'speaker', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 1300, lvl: 5, decor: 10, layer: 'obj', hype: 5, tip: 1.05, step: .03, tint: 1 },
    speaker_horn: { name: 'Wooden horns', kind: 'speaker', tier: 3, cat: 'Decor', w: 1, d: 1, cost: 2600, lvl: 7, decor: 17, layer: 'obj', hype: 6, tip: 1.08, step: .03, tint: 1 },
    speaker_wall: { name: 'Wall of bass', kind: 'speaker', tier: 4, cat: 'Decor', w: 3, d: 1, cost: 5600, lvl: 9, decor: 26, layer: 'obj', hype: 11, tip: 1.11, step: .04, tint: 1 },
    // Standing decor
    d_rope:   { name: 'Rope posts', tier: 1, cat: 'Decor', w: 2, d: 1, cost: 60, lvl: 1, decor: 2, layer: 'obj', tint: 1 },
    d_hedge:  { name: 'Box hedge', tier: 1, cat: 'Decor', w: 2, d: 1, cost: 110, lvl: 1, decor: 2, layer: 'obj', tint: 1, designs: ['Fairy lights', 'Roses', 'Plain'] },
    lamp:     { name: 'LED tubes', tier: 1, cat: 'Decor', w: 1, d: 1, cost: 140, lvl: 2, decor: 3, layer: 'obj', tint: 1 },
    d_candles:{ name: 'Candelabra', tier: 1, cat: 'Decor', w: 1, d: 1, cost: 220, lvl: 2, decor: 4, layer: 'obj', tint: 1 },
    d_bricks: { name: 'Glass-brick wall', tier: 2, cat: 'Decor', w: 2, d: 1, cost: 280, lvl: 2, decor: 5, layer: 'obj', tint: 1 },
    d_bubble: { name: 'Bubble tubes', tier: 2, cat: 'Decor', w: 2, d: 1, cost: 380, lvl: 2, decor: 6, layer: 'obj', tint: 1 },
    d_lava:   { name: 'Giant lava lamp', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 440, lvl: 3, decor: 7, layer: 'obj', tint: 1 },
    neon:     { name: 'Neon halo', tier: 2, cat: 'Decor', w: 2, d: 1, cost: 520, lvl: 4, decor: 8, layer: 'obj', tint: 1 },
    d_palm:   { name: 'Neon palm', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 560, lvl: 3, decor: 8, layer: 'obj', tint: 1 },
    d_phone:  { name: 'Phone box', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 600, lvl: 3, decor: 8, layer: 'obj', tint: 1 },
    flamingo: { name: 'Flame column', tier: 3, cat: 'Decor', w: 1, d: 1, cost: 650, lvl: 5, decor: 9, layer: 'obj' },
    d_letters:{ name: 'Light letters', tier: 3, cat: 'Decor', w: 3, d: 1, cost: 900, lvl: 4, decor: 12, layer: 'obj', tint: 1, words: 6, text: 'DANCE' },
    aquarium: { name: 'Jellyfish tank', tier: 3, cat: 'Decor', w: 3, d: 1, cost: 1100, lvl: 6, decor: 14, layer: 'obj' },
    d_podium: { name: 'Dancer podium', kind: 'act', tier: 3, cat: 'Decor', w: 1, d: 1, cost: 1100, lvl: 4, decor: 8, layer: 'obj', hype: 3, tint: 1 },
    d_fire:   { name: 'Fire bowl', tier: 3, cat: 'Decor', w: 2, d: 2, cost: 1200, lvl: 5, decor: 14, layer: 'obj', tint: 1 },
    tower:    { name: 'Champagne tower', tier: 4, cat: 'Decor', w: 1, d: 1, cost: 1500, lvl: 8, decor: 17, layer: 'obj' },
    d_swan:   { name: 'Ice swan', tier: 4, cat: 'Decor', w: 2, d: 1, cost: 1800, lvl: 6, decor: 19, layer: 'obj', tint: 1 },
    d_throne: { name: 'Throne', tier: 4, cat: 'Decor', w: 1, d: 1, cost: 2100, lvl: 7, decor: 21, layer: 'obj', tint: 1 },
    d_fountain:{ name: 'Light fountain', tier: 4, cat: 'Decor', w: 3, d: 3, cost: 2600, lvl: 6, decor: 26, layer: 'obj', tint: 1 },
    d_piano:  { name: 'Grand piano', tier: 4, cat: 'Decor', w: 2, d: 2, cost: 2900, lvl: 7, decor: 27, layer: 'obj', tint: 1 },
    statue:   { name: 'Black marble bust', tier: 5, cat: 'Decor', w: 2, d: 2, cost: 3000, lvl: 10, decor: 30, layer: 'obj' },
    d_gem:    { name: 'Floating diamond', tier: 5, cat: 'Decor', w: 1, d: 1, cost: 5000, lvl: 8, decor: 36, layer: 'obj', tint: 1 },
    d_car:    { name: 'Show car', tier: 5, cat: 'Decor', w: 4, d: 2, cost: 9000, lvl: 9, decor: 54, layer: 'obj', tint: 1 },
    d_surf:   { name: 'Surfboards', tier: 1, cat: 'Decor', w: 1, d: 1, cost: 170, lvl: 1, decor: 3, layer: 'obj', tint: 1 },
    d_vend:   { name: 'Vending machine', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 460, lvl: 3, decor: 7, layer: 'obj', tint: 1 },
    d_ledtree:{ name: 'Tree of lights', tier: 2, cat: 'Decor', w: 1, d: 1, cost: 640, lvl: 3, decor: 9, layer: 'obj', tint: 1 },
    d_moon:   { name: 'Selfie moon', tier: 3, cat: 'Decor', w: 2, d: 1, cost: 1250, lvl: 4, decor: 14, layer: 'obj', tint: 1 },
    d_robot:  { name: 'Tin robot', tier: 3, cat: 'Decor', w: 1, d: 1, cost: 1400, lvl: 5, decor: 15, layer: 'obj', tint: 1 },
    d_bottle: { name: 'Giant champagne', tier: 4, cat: 'Decor', w: 1, d: 1, cost: 2300, lvl: 7, decor: 22, layer: 'obj', tint: 1 },
    d_moto:   { name: 'Café racer', tier: 4, cat: 'Decor', w: 3, d: 1, cost: 3400, lvl: 8, decor: 29, layer: 'obj', tint: 1 },
    d_helix:  { name: 'Helix of light', tier: 5, cat: 'Decor', w: 1, d: 1, cost: 6400, lvl: 9, decor: 42, layer: 'obj', tint: 1 },
    // On the wall
    w_sconce: { name: 'Wall lamps', tier: 1, cat: 'Wall decor', w: 1, d: 1, cost: 90, lvl: 1, decor: 2, layer: 'wall', tint: 1, designs: ['Up and down', 'Globe', 'Candles'] },
    w_art:    { name: 'Framed art', tier: 1, cat: 'Wall decor', w: 2, d: 1, cost: 160, lvl: 1, decor: 3, layer: 'wall', tint: 1, designs: ['Sunset', 'Waves', 'Blocks', 'Splash', 'Skyline', 'Portrait', 'Rings', 'Jungle'] },
    w_neon:   { name: 'Neon shape', tier: 1, cat: 'Wall decor', w: 2, d: 1, cost: 260, lvl: 1, decor: 4, layer: 'wall', tint: 1, designs: ['Heart', 'Cocktail', 'Palm', 'Flamingo', 'Bolt', 'Star', 'Crown', 'Moon', 'Note', 'Cherries', 'Lips', 'Cactus'] },
    w_words:  { name: 'Neon words', tier: 2, cat: 'Wall decor', w: 3, d: 1, cost: 420, lvl: 2, decor: 6, layer: 'wall', tint: 1, words: 14, text: 'Good vibes', designs: ['Script', 'Tube', 'Tag', 'Lightline'] },
    w_mirror: { name: 'Halo mirror', tier: 2, cat: 'Wall decor', w: 2, d: 1, cost: 480, lvl: 2, decor: 7, layer: 'wall', tint: 1, designs: ['Round', 'Arch', 'Three rounds'] },
    w_drape:  { name: 'Velvet drapes', tier: 2, cat: 'Wall decor', w: 2, d: 1, cost: 540, lvl: 3, decor: 8, layer: 'wall', tint: 1 },
    w_records:{ name: 'Gold records', tier: 2, cat: 'Wall decor', w: 3, d: 1, cost: 620, lvl: 3, decor: 8, layer: 'wall', tint: 1 },
    w_moss:   { name: 'Living picture', tier: 3, cat: 'Wall decor', w: 2, d: 1, cost: 860, lvl: 4, decor: 11, layer: 'wall', tint: 1 },
    w_shelf:  { name: 'Bottle display', tier: 3, cat: 'Wall decor', w: 2, d: 1, cost: 980, lvl: 4, decor: 12, layer: 'wall', tint: 1 },
    w_wings:  { name: 'Neon wings', tier: 3, cat: 'Wall decor', w: 3, d: 1, cost: 1300, lvl: 5, decor: 14, layer: 'wall', tint: 1 },
    w_sun:    { name: 'Golden sunburst', tier: 4, cat: 'Wall decor', w: 2, d: 1, cost: 1700, lvl: 6, decor: 18, layer: 'wall', tint: 1 },
    w_stag:   { name: 'Disco stag', tier: 4, cat: 'Wall decor', w: 2, d: 1, cost: 2200, lvl: 6, decor: 21, layer: 'wall', tint: 1 },
    w_fire:   { name: 'Glass fireplace', tier: 4, cat: 'Wall decor', w: 3, d: 1, cost: 2800, lvl: 7, decor: 25, layer: 'wall', tint: 1 },
    w_screen: { name: 'Video wall', tier: 5, cat: 'Wall decor', w: 4, d: 1, cost: 4400, lvl: 7, decor: 32, layer: 'wall', tint: 1, designs: ['Waves', 'Bars', 'Plasma', 'Tunnel', 'Equaliser'] },
    w_portal: { name: 'Infinity portal', tier: 5, cat: 'Wall decor', w: 2, d: 1, cost: 5600, lvl: 8, decor: 38, layer: 'wall', tint: 1 },
    w_poster: { name: 'Gig posters', tier: 1, cat: 'Wall decor', w: 2, d: 1, cost: 120, lvl: 1, decor: 3, layer: 'wall', tint: 1, designs: ['Three in a row', 'Pasted up'] },
    w_clock:  { name: 'Neon clock', tier: 2, cat: 'Wall decor', w: 2, d: 1, cost: 520, lvl: 3, decor: 8, layer: 'wall', tint: 1 },
    w_guitar: { name: 'Guitar wall', tier: 3, cat: 'Wall decor', w: 3, d: 1, cost: 1100, lvl: 4, decor: 13, layer: 'wall', tint: 1 },
    w_dragon: { name: 'Neon dragon', tier: 4, cat: 'Wall decor', w: 4, d: 1, cost: 3200, lvl: 7, decor: 28, layer: 'wall', tint: 1 },
    w_water:  { name: 'Waterfall', tier: 5, cat: 'Wall decor', w: 3, d: 1, cost: 5000, lvl: 8, decor: 36, layer: 'wall', tint: 1 },
    // From the ceiling
    c_balloons:{ name: 'Party balloons', tier: 1, cat: 'Ceiling', w: 2, d: 2, cost: 80, lvl: 1, decor: 2, layer: 'ceil', tint: 1 },
    c_lantern:{ name: 'Paper lanterns', tier: 1, cat: 'Ceiling', w: 2, d: 2, cost: 200, lvl: 1, decor: 4, layer: 'ceil', tint: 1 },
    ball:     { name: 'Mirror ball', tier: 2, cat: 'Ceiling', w: 1, d: 1, cost: 400, lvl: 3, decor: 6, layer: 'ceil', tint: 1 },
    c_clouds: { name: 'Thunder clouds', tier: 2, cat: 'Ceiling', w: 3, d: 2, cost: 600, lvl: 3, decor: 8, layer: 'ceil', tint: 1 },
    c_garden: { name: 'Hanging garden', tier: 2, cat: 'Ceiling', w: 3, d: 2, cost: 680, lvl: 3, decor: 9, layer: 'ceil', tint: 1, designs: ['Wisteria', 'Ivy', 'Roses'] },
    c_rings:  { name: 'Light rings', tier: 3, cat: 'Ceiling', w: 2, d: 2, cost: 1200, lvl: 5, decor: 13, layer: 'ceil', tint: 1 },
    c_balls:  { name: 'Mirror ball cluster', tier: 3, cat: 'Ceiling', w: 2, d: 2, cost: 1600, lvl: 5, decor: 16, layer: 'ceil', tint: 1 },
    c_crystal:{ name: 'Crystal chandelier', tier: 4, cat: 'Ceiling', w: 2, d: 2, cost: 3200, lvl: 7, decor: 27, layer: 'ceil', tint: 1 },
    c_orbs:   { name: 'Dancing orbs', tier: 5, cat: 'Ceiling', w: 4, d: 4, cost: 6800, lvl: 9, decor: 42, layer: 'ceil', tint: 1 },
    c_vinyl:  { name: 'Record mobile', tier: 1, cat: 'Ceiling', w: 2, d: 2, cost: 160, lvl: 1, decor: 3, layer: 'ceil', tint: 1 },
    c_brolly: { name: 'Upside-down umbrellas', tier: 2, cat: 'Ceiling', w: 3, d: 2, cost: 560, lvl: 2, decor: 8, layer: 'ceil', tint: 1 },
    c_grid:   { name: 'Neon ceiling', tier: 3, cat: 'Ceiling', w: 4, d: 4, cost: 1900, lvl: 5, decor: 18, layer: 'ceil', tint: 1 },
    c_meteor: { name: 'Meteor shower', tier: 4, cat: 'Ceiling', w: 3, d: 3, cost: 3600, lvl: 7, decor: 29, layer: 'ceil', tint: 1 },
    c_ufo:    { name: 'Flying saucer', tier: 5, cat: 'Ceiling', w: 3, d: 3, cost: 7800, lvl: 10, decor: 46, layer: 'ceil', tint: 1 },
    // Rugs and floor lights. raise = how high they sit
    r_round:  { name: 'Round rug', tier: 1, cat: 'Rugs', w: 2, d: 2, cost: 70, lvl: 1, decor: 2, layer: 'floor', raise: .02, tint: 1, designs: ['Rings', 'Flower', 'Plain'] },
    r_runner: { name: 'Runner', tier: 1, cat: 'Rugs', w: 1, d: 3, cost: 90, lvl: 1, decor: 2, layer: 'floor', raise: .02, tint: 1, designs: ['Gold trim', 'Stripes', 'Checks'] },
    r_persian:{ name: 'Persian rug', tier: 2, cat: 'Rugs', w: 3, d: 2, cost: 360, lvl: 2, decor: 6, layer: 'floor', raise: .02, tint: 1 },
    r_animal: { name: 'Animal print', tier: 2, cat: 'Rugs', w: 3, d: 2, cost: 460, lvl: 3, decor: 7, layer: 'floor', raise: .02, tint: 1, designs: ['Zebra', 'Leopard', 'Tiger'] },
    r_lights: { name: 'Light path', tier: 3, cat: 'Rugs', w: 1, d: 3, cost: 800, lvl: 4, decor: 10, layer: 'floor', raise: .02, tint: 1 },
    r_name:   { name: 'Name in lights', tier: 3, cat: 'Rugs', w: 4, d: 2, cost: 1400, lvl: 5, decor: 16, layer: 'floor', raise: .01, tint: 1, words: 16, text: '' },
    r_pond:   { name: 'Glass koi pond', tier: 5, cat: 'Rugs', w: 3, d: 3, cost: 5400, lvl: 8, decor: 38, layer: 'floor', raise: .06, tint: 1 },
    r_shape:  { name: 'Shaped rug', tier: 2, cat: 'Rugs', w: 2, d: 2, cost: 300, lvl: 2, decor: 5, layer: 'floor', raise: .02, tint: 1, designs: ['Heart', 'Star', 'Cloud', 'Flame'] },
    r_piano:  { name: 'Floor piano', tier: 3, cat: 'Rugs', w: 4, d: 1, cost: 1600, lvl: 5, decor: 17, layer: 'floor', raise: .03, tint: 1 },
    r_lava:   { name: 'Lava glass', tier: 4, cat: 'Rugs', w: 3, d: 2, cost: 3000, lvl: 7, decor: 27, layer: 'floor', raise: .04, tint: 1 },
    // Prizes: they are won with medals and weekly targets and can not be bought. cost = what the piece would be worth, see js/daily.js
    p_cup:    { name: 'Golden cup', tier: 3, cat: 'Prizes', prize: 1, w: 1, d: 1, cost: 2000, lvl: 1, decor: 18, layer: 'obj', tint: 1 },
    p_discs:  { name: 'Platinum records', tier: 3, cat: 'Prizes', prize: 1, w: 3, d: 1, cost: 3200, lvl: 1, decor: 26, layer: 'wall', tint: 1 },
    p_gem:    { name: 'Giant diamond', tier: 4, cat: 'Prizes', prize: 1, w: 2, d: 2, cost: 5000, lvl: 1, decor: 38, layer: 'obj', tint: 1 },
    p_fizz:   { name: 'Champagne tower', tier: 4, cat: 'Prizes', prize: 1, w: 2, d: 2, cost: 7500, lvl: 1, decor: 52, layer: 'obj', tint: 1 },
    p_globe:  { name: 'World tour globe', tier: 5, cat: 'Prizes', prize: 1, w: 2, d: 2, cost: 11000, lvl: 1, decor: 70, layer: 'obj', tint: 1 },
    p_crown:  { name: 'Crown of the night', tier: 5, cat: 'Prizes', prize: 1, w: 1, d: 1, cost: 16000, lvl: 1, decor: 95, layer: 'obj', tint: 1 },
    p_duck:   { name: 'Disco duck', tier: 4, cat: 'Prizes', prize: 1, w: 2, d: 2, cost: 4000, lvl: 1, decor: 32, layer: 'obj', tint: 1 },
    p_jelly:  { name: 'Glowing jellyfish', tier: 4, cat: 'Prizes', prize: 1, w: 3, d: 3, cost: 4400, lvl: 1, decor: 34, layer: 'ceil', tint: 1 },
    p_rocket: { name: 'Retro rocket', tier: 4, cat: 'Prizes', prize: 1, w: 1, d: 1, cost: 4400, lvl: 1, decor: 34, layer: 'obj', tint: 1 },
    p_rose:   { name: 'Neon rose', tier: 4, cat: 'Prizes', prize: 1, w: 2, d: 1, cost: 4800, lvl: 1, decor: 36, layer: 'wall', tint: 1 },
    p_saturn: { name: 'Saturn', tier: 5, cat: 'Prizes', prize: 1, w: 3, d: 3, cost: 6000, lvl: 1, decor: 42, layer: 'ceil', tint: 1 },
    p_fame:   { name: 'Star of fame', tier: 5, cat: 'Prizes', prize: 1, w: 3, d: 3, cost: 6000, lvl: 1, decor: 42, layer: 'floor', raise: .05, tint: 1 },
    // Games. fee = what one turn costs a guest, visit = seconds it takes
    g_juke:   { name: 'Jukebox', kind: 'game', tier: 1, cat: 'Games', w: 1, d: 1, cost: 240, lvl: 1, decor: 3, layer: 'obj', fee: 3, visit: 6, tint: 1, guest: [[0, 1]] },
    g_arcade: { name: 'Arcade machine', kind: 'game', tier: 2, cat: 'Games', w: 1, d: 1, cost: 520, lvl: 2, decor: 5, layer: 'obj', fee: 6, visit: 9, tint: 1, guest: [[0, 1]] },
    g_pool:   { name: 'Pool table', kind: 'game', tier: 3, cat: 'Games', w: 3, d: 2, cost: 1300, lvl: 4, decor: 9, layer: 'obj', fee: 7, visit: 13, tint: 1, open: 1, guest: [[0, 2], [2, 2], [-1, 1], [3, 0], [1, -1]] },
    g_photo:  { name: 'Photo booth', kind: 'game', tier: 4, cat: 'Games', w: 2, d: 1, cost: 2800, lvl: 6, decor: 14, layer: 'obj', fee: 12, visit: 7, tint: 1, guest: [[0, 1], [1, 1]] },
    g_dance:  { name: 'Dance machine', kind: 'game', tier: 5, cat: 'Games', w: 2, d: 2, cost: 6200, lvl: 8, decor: 22, layer: 'obj', fee: 20, visit: 12, tint: 1, moves: 1, guest: [[0, 2], [1, 2]] },
    g_darts:  { name: 'Darts', kind: 'game', tier: 1, cat: 'Games', w: 1, d: 1, cost: 210, lvl: 1, decor: 2, layer: 'obj', fee: 4, visit: 9, tint: 1, guest: [[0, 1]] },
    g_pinball:{ name: 'Pinball', kind: 'game', tier: 2, cat: 'Games', w: 1, d: 1, cost: 680, lvl: 3, decor: 6, layer: 'obj', fee: 7, visit: 9, tint: 1, guest: [[0, 1]] },
    g_foos:   { name: 'Table football', good: 'For four', kind: 'game', tier: 2, cat: 'Games', w: 2, d: 1, cost: 900, lvl: 3, decor: 6, layer: 'obj', fee: 5, visit: 11, tint: 1, open: 1, guest: [[0, 1], [1, 1], [0, -1], [1, -1]] },
    g_claw:   { name: 'Claw machine', kind: 'game', tier: 3, cat: 'Games', w: 1, d: 1, cost: 1500, lvl: 5, decor: 10, layer: 'obj', fee: 11, visit: 8, tint: 1, guest: [[0, 1]] },
    g_hockey: { name: 'Air hockey', good: 'For four', kind: 'game', tier: 4, cat: 'Games', w: 3, d: 2, cost: 3600, lvl: 7, decor: 16, layer: 'obj', fee: 12, visit: 11, tint: 1, open: 1, guest: [[-1, 0], [-1, 1], [3, 0], [3, 1]] },
    g_karaoke:{ name: 'Karaoke stage', good: 'For three', kind: 'game', tier: 5, cat: 'Games', w: 3, d: 2, cost: 8200, lvl: 10, decor: 30, layer: 'obj', fee: 24, visit: 14, tint: 1, moves: 1, guest: [[0, 2], [1, 2], [2, 2]] },
  };
  // ---------- upgrade levels ----------
  // Every model has its own level, shared by all pieces of that model. There is no top level:
  // each one takes longer and costs more than the one before.
  // Minutes for the first upgrade of the simplest model. Better models take longer.
  const UP = { bar: 30, dj: 30, dance: 30, vip: 40, sofa: 20, table: 10, plant: 10, speaker: 20, wc: 20, game: 20, act: 15, decor: 10 };
  const groupOf = id => ITEMS[id].kind || 'decor';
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
    else if (g === 'act') o.hype = i.hype + n * .5;
    else if (g === 'game') { o.fee = i.fee + Math.max(1, Math.round(i.fee * .2)) * n; o.visit = Math.round(i.visit * 10 / (1 + .04 * n)) / 10; }
    else if (g === 'wc') { o.visit = Math.round(i.visit * 10 / (1 + .12 * n)) / 10; o.fee = i.fee + Math.max(1, Math.round(i.fee * .3)) * n; }
    return o;
  }
  // The same as lines of text for the upgrade panel: [label, value]
  const times = v => 'x' + r2(v), plus = v => '+' + Math.round(v * 100) + '%';
  const SAYS = {
    bar: [['Drinks per refill', o => o.store], ['Tips per drink', o => times(o.tip)], ['Mixing speed', o => plus(o.speed)]],
    dj: [['Dance floor tips', o => plus(o.tip - 1)], ['Hype', o => '+' + o.hype]], dance: [['Dancers tip', o => times(o.tip)]],
    vip: [['VIPs tip', o => times(o.tip)], ['Guests who are VIPs', o => Math.round(o.share * 100) + '%']],
    sofa: [['Seated guests tip', o => times(o.tip)]], table: [['Guests at the table tip', o => times(o.tip)]], plant: [['Calms guests nearby', o => '+' + o.calm]],
    speaker: [['All tips', o => plus(o.tip - 1)], ['Hype', o => '+' + o.hype]], wc: [['Attendant earns per visit', o => '$' + o.fee], ['Time in the restroom', o => o.visit + ' s']], game: [['Guests pay per turn', o => '$' + o.fee], ['One turn takes', o => o.visit + ' s']], act: [['Hype', o => '+' + o.hype]], decor: [],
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
  // Colours to pick from. The first keeps the design's own colours. Saves store the position in this list, so only add at the end.
  const TINTS = [['Original', ''], ['Red', '#ff1f3d'], ['Orange', '#ff7a1a'], ['Gold', '#ffc02e'], ['Green', '#1fe07a'], ['Cyan', '#16d6ee'], ['Blue', '#2f6bff'], ['Violet', '#9a4dff'], ['Pink', '#ff3fa0'], ['White', '#e8eeff'],
    ['Burgundy', '#8c1230'], ['Coral', '#ff6b57'], ['Peach', '#ffb38a'], ['Lemon', '#ffe45c'], ['Lime', '#b6ee2e'], ['Emerald', '#0b8f5a'], ['Teal', '#0fa3a3'], ['Sky', '#8fd0ff'], ['Navy', '#1c2f7a'], ['Purple', '#5a22a8'], ['Lilac', '#cda6ff'], ['Magenta', '#e02be0'], ['Chocolate', '#6b3d22'], ['Sand', '#d8bf94'], ['Grey', '#8a8d98'], ['Black', '#1b1a20']];
  const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  // A colour is a position in TINTS, or any '#rrggbb' the player mixed. '' = the design's own.
  const hexOf = c => isHex(c) ? c : (TINTS[c] || TINTS[0])[1];
  // Cover fabric and metal of a piece: name, finish, and for metals the colour
  const CLOTHS = [['Original'], ['Velvet', 'velvet'], ['Leather', 'leather'], ['Satin', 'silk'], ['Wool', 'wool'], ['Sequins', 'sequin']];
  const METALS = [['Original'], ['Gold', '#e6b04a', [1, .2, .03, 0]], ['Chrome', '#dfe4ec', [1, .14, .02, 0]], ['Rose gold', '#e39a86', [1, .22, .03, 0]], ['Black', '#1a191f', [.7, .28, 0, 0]], ['Copper', '#c8703a', [1, .26, .03, 6]]];

  // ---------- style of the club ----------
  // Every part has a list of designs. cost 0 = yours from the start, c = the design's own colour. Colours are always free.
  const o = (n, cost, c) => ({ n, cost, c: c || '' });
  const STYLE = {
    wall: { name: 'Walls', opts: { concrete: o('House concrete', 0), brick: o('Painted brick', 200, '#17161a'), velvet: o('Tufted velvet', 200, '#4a0d18'), oak: o('Oak slats', 350, '#5a3a20'), panels: o('Gilt panels', 600, '#0f1a30'), slats: o('Metal slats', 600, '#6e5224'), palm: o('Palm house', 700, '#0c3b2c'), graffiti: o('Street art', 800, '#1c1b22'), deco: o('Deco fans', 900, '#101826'), curtain: o('Stage curtain', 1000, '#6a0f1e'), steel: o('Riveted steel', 1100, '#3a3d46'), marble: o('Marble slabs', 1500, '#1b1a20'), quilt: o('Quilted satin', 1600, '#3a1238'), moss: o('Living moss', 1900, '#23502a'), mosaic: o('Mirror mosaic', 2400, '#9aa3b4'), sky: o('Night sky', 2800, '#070b1e'), hex: o('Hive lights', 3600, '#14131a'), pixel: o('Pixel wall', 5200, '#0a0a0e') } },
    panel: { name: 'Lower wall', opts: { none: o('Bare', 0), oak: o('Oak panels', 250, '#4a2a16'), tile: o('Glazed tiles', 350, '#0f4a40'), stone: o('Stacked stone', 450, '#4a4650'), velvet: o('Padded velvet', 700, '#5a1024'), books: o('Library', 900, '#3a2212'), ribs: o('Light ribs', 1200), brass: o('Beaten metal', 1500, '#b98a3e'), glass: o('Mirror panels', 1900, '#aab4c6') } },
    line: { name: 'Wall lights', opts: { twin: o('Twin lines', 0), none: o('None', 0), tubes: o('Neon tubes', 300), zigzag: o('Zigzag', 400), waves: o('Waves', 500), bulbs: o('Show bulbs', 500, '#ffcf8a'), frames: o('Neon frames', 700), diamonds: o('Diamonds', 800), arches: o('Neon arches', 1000), crown: o('Gilded cornice', 1400, '#e6b04a'), rays: o('Sunrays', 1600) } },
    floor: { name: 'Floor', opts: { marble: o('Black marble', 0, '#0d0c10'), concrete: o('Raw concrete', 200, '#2a2a2d'), oak: o('Dark oak', 200, '#24140c'), herring: o('Herringbone', 450, '#4a2a16'), checker: o('Checker marble', 600, '#1b1a1f'), emerald: o('Gold-laid marble', 600, '#06211a'), tiles: o('Patterned tiles', 700, '#123a5a'), terrazzo: o('Terrazzo', 800, '#5a5560'), carpet: o('Deco carpet', 900, '#5a0f22'), steel: o('Tread plate', 1000, '#3a3d46'), zebra: o('Zebra', 1200, '#14131a'), white: o('White marble', 1400, '#8d8880'), resin: o('Poured resin', 1800, '#10183a'), galaxy: o('Galaxy', 2600, '#0a0820'), grid: o('Neon grid', 3400, '#08070c') } },
    light: { name: 'Lights', opts: { city: o('City lights', 0), own: o('Your own two', 0), redblue: o('Red and blue', 250), pinkcyan: o('Pink and cyan', 250), violetgold: o('Violet and gold', 400), greenwhite: o('Green and white', 400), orangeteal: o('Orange and teal', 400), red: o('All red', 600), ice: o('Ice white', 600), uv: o('Ultraviolet', 600), candy: o('Candy', 600), sunset: o('Sunset', 600), acid: o('Acid', 600), gold: o('Champagne', 600), sea: o('Deep sea', 600), rose: o('Rose', 600) } },
    show: { name: 'Light show', opts: { sweep: o('Sweep', 0), drift: o('Slow drift', 0), cross: o('Crossfire', 300), chase: o('Chase', 400), circle: o('Carousel', 500), wave: o('Wave', 600), burst: o('Burst', 800), rainbow: o('Rainbow', 1200) } },
    sign: { name: 'Sign', opts: { neon: o('Neon box', 0), script: o('Neon script', 300), marker: o('Street tag', 400), block: o('Showbiz bulbs', 700, '#ffcf8a'), tech: o('Lightline', 800), retro: o('Sunset strip', 1200), deco: o('Gilded deco', 1600, '#e6b04a') } },
    door: { name: 'Entrance', opts: { marquee: o('Cinema marquee', 0), steel: o('Factory door', 400), tunnel: o('Neon tunnel', 900), jungle: o('Jungle gate', 1100), lantern: o('Lantern gate', 1300), mirror: o('Mirror portal', 1900), palace: o('Palace front', 2600) } },
    path: { name: 'Carpet', opts: { plain: o('Gold trim', 0, '#7a0f22'), stripe: o('Striped', 150, '#7a0f22'), lit: o('Lit edges', 400, '#23212b'), checker: o('Checkerboard', 500, '#e9e4da'), stars: o('Walk of stars', 900, '#34313a') } },
    team: { name: 'Uniforms', opts: { house: o('House style', 0), black: o('All black', 150, '#121116'), shirts: o('Club shirts', 200, '#7d1022'), waist: o('Waistcoats', 300, '#7d1022'), leather: o('Leather', 500, '#121116'), suits: o('Velvet suits', 700, '#4a1a5a'), sequin: o('Sequins', 900, '#b18a4a') } },
  };
  // The two colours of each light scheme. City lights change with the city, and your own two are saved with the club.
  const LIGHTS = { redblue: ['#ff1f3d', '#2f6bff'], pinkcyan: ['#ff2a86', '#16c7e8'], violetgold: ['#9a4dff', '#ffb52e'], greenwhite: ['#1fe07a', '#dfe9ff'], orangeteal: ['#ff7a1a', '#12c9b0'], red: ['#ff1428', '#ff4a2a'], ice: ['#e4eeff', '#8fc4ff'], uv: ['#7a2dff', '#e83fff'], candy: ['#ff5fb8', '#ffd25c'], sunset: ['#ff5a2a', '#b02bff'], acid: ['#b6ff2a', '#ff2ad0'], gold: ['#ffc46a', '#ffe9c0'], sea: ['#1470ff', '#14e0b0'], rose: ['#ff6a8a', '#ffc4d0'] };
  // Settings that are free to change at any time: names of each step, and the one a new club starts with
  const AIR = { haze: ['Haze', ['Clear', 'Light', 'Club', 'Thick'], 2], mood: ['Brightness', ['Dark', 'Club', 'Bright'], 1], laser: ['Lasers', ['Off', 'With the DJ', 'Always'], 1] };
  // Whole looks to try with one tap, in the form the club saves its own
  const LOOKS = [
    { name: 'House style', style: { wall: ['concrete'], panel: ['none'], line: ['twin'], floor: ['marble'], light: ['city'], show: ['sweep'], sign: ['neon'], door: ['marquee'], path: ['plain'], team: ['house'], haze: 2, mood: 1, laser: 1 } },
    { name: 'Speakeasy', style: { wall: ['oak'], panel: ['books'], line: ['none'], floor: ['oak'], light: ['own', '#ffa63a', '#ff5a1f'], show: ['drift'], sign: ['neon'], door: ['marquee'], path: ['plain', '#3a2212', '#8c1230'], team: ['waist', '#4a2a16'], haze: 1, mood: 0, laser: 0 } },
    { name: 'Red velvet', style: { wall: ['velvet'], panel: ['oak'], line: ['twin'], floor: ['checker'], light: ['red'], show: ['drift'], sign: ['script'], door: ['marquee'], path: ['stripe'], team: ['waist'], haze: 2, mood: 1, laser: 0 } },
    { name: 'Back alley', style: { wall: ['graffiti'], panel: ['none'], line: ['none'], floor: ['concrete'], light: ['acid'], show: ['cross'], sign: ['marker'], door: ['steel'], path: ['stripe', '#1b1a20'], team: ['shirts', '#1b1a20'], haze: 2, mood: 1, laser: 1 } },
    { name: 'Bunker', style: { wall: ['steel'], panel: ['none'], line: ['tubes'], floor: ['concrete'], light: ['own', '#e4eeff', '#ff1428'], show: ['chase'], sign: ['tech'], door: ['steel'], path: ['lit'], team: ['black'], haze: 3, mood: 0, laser: 2 } },
    { name: 'Vice', style: { wall: ['palm'], panel: ['tile'], line: ['waves'], floor: ['terrazzo'], light: ['pinkcyan'], show: ['wave'], sign: ['retro'], door: ['tunnel'], path: ['plain', '#c2185b'], team: ['shirts', '#ff3fa0'], haze: 1, mood: 1, laser: 1 } },
    { name: 'Jungle', style: { wall: ['moss'], panel: ['stone'], line: ['none'], floor: ['herring'], light: ['own', '#1fe07a', '#ffb52e'], show: ['drift'], sign: ['marker'], door: ['jungle'], path: ['plain', '#14502c'], team: ['shirts', '#23502a'], haze: 2, mood: 1, laser: 0 } },
    { name: 'Disco', style: { wall: ['curtain', '#7a3a0a'], panel: ['glass'], line: ['bulbs'], floor: ['checker'], light: ['sunset'], show: ['rainbow'], sign: ['block'], door: ['marquee'], path: ['checker'], team: ['sequin'], haze: 2, mood: 1, laser: 1 } },
    { name: 'Roaring', style: { wall: ['deco'], panel: ['brass'], line: ['crown'], floor: ['emerald'], light: ['gold'], show: ['drift'], sign: ['deco'], door: ['palace'], path: ['stars'], team: ['suits', '#121116'], haze: 1, mood: 1, laser: 0 } },
    { name: 'Neon city', style: { wall: ['hex'], panel: ['ribs'], line: ['zigzag'], floor: ['grid'], light: ['uv'], show: ['burst'], sign: ['tech'], door: ['lantern'], path: ['lit'], team: ['leather'], haze: 2, mood: 1, laser: 2 } },
    { name: 'Ice palace', style: { wall: ['mosaic'], panel: ['glass'], line: ['diamonds'], floor: ['white', '#4a5a78'], light: ['own', '#8fc2ff', '#2f6bff'], show: ['circle'], sign: ['script'], door: ['mirror'], path: ['plain', '#1c2c4c', '#7fa8e8'], team: ['suits', '#c9d6ea'], haze: 1, mood: 0, laser: 0 } },
    { name: 'Deep space', style: { wall: ['sky'], panel: ['ribs'], line: ['none'], floor: ['galaxy'], light: ['own', '#7a2dff', '#1fd0ff'], show: ['drift'], sign: ['tech'], door: ['tunnel'], path: ['stars'], team: ['leather', '#1c2f7a'], haze: 3, mood: 1, laser: 2 } },
  ];
  const ROLES = {
    bartender: { name: 'Bartender', cost: 250, max: 6, text: 'Takes orders from the ticket queue' },
    bouncer:   { name: 'Bouncer', cost: 350, max: 2, text: 'Checks the door faster and removes troublemakers' },
    cleaner:   { name: 'Cleaner', cost: 250, max: 3, text: 'Picks up litter' },
  };
  // ---------- managers ----------
  // A manager looks after one job, while you play and while you are away. The player chooses who does what.
  // Skill k is the manager's level, plus 3 in the job that manager is best at. Each entry of gain is one
  // thing that improves with skill; says turns it into text for the menus.
  const pct = v => Math.round(v * 100) + '%';
  const JOBS = {
    bar:   { name: 'Bar', title: 'Bar manager', text: 'Refills the bar before it runs dry', none: 'You refill the bar yourself',
      gain: { off: k => .02 * k }, says: g => [['Refills cost', '−' + pct(g.off)]] },
    music: { name: 'Music', title: 'Music manager', text: 'Plays what the crowd wants', none: 'You pick the music yourself',
      gain: { wait: k => Math.max(2, 44 - 2 * k), hype: k => Math.round(k / 2) }, says: g => [['Reads a new crowd in', g.wait + ' s'], ['Hype', '+' + g.hype]] },
    tips:  { name: 'Tips', title: 'Floor manager', text: 'Collects tips and cash from the floor', none: 'You collect the tips yourself',
      gain: { wait: k => Math.max(1, 21 - k), more: k => .01 * k }, says: g => [['Collects every', g.wait + ' s'], ['All tips', '+' + pct(g.more)]] },
    door:  { name: 'Door', title: 'House manager', text: 'Clears litter and shows troublemakers out', none: 'You clean up and keep order yourself',
      gain: { wait: k => Math.max(1, 12.5 - k / 2), fast: k => .03 * k }, says: g => [['Steps in every', g.wait + ' s'], ['Cleaners and bouncers work', '+' + pct(g.fast)]] },
    promo: { name: 'Promotion', title: 'Promoter', text: 'Runs promotions to fill the room', none: 'You start promotions yourself',
      gain: { long: k => 60 + 2 * k, off: k => .02 * k }, says: g => [['Promotions run for', g.long + ' s'], ['They cost', '−' + pct(g.off)]] },
    stars: { name: 'Guest list', title: 'Talent manager', text: 'Books look-alikes', none: 'You book look-alikes yourself',
      gain: { off: k => .02 * k, fame: k => .02 * k }, says: g => [['Look-alikes cost', '−' + pct(g.off)], ['They bring popularity', '+' + pct(g.fame)]] },
    build: { name: 'Upgrades', title: 'Works manager', text: 'Starts the next upgrade when a builder is free', none: 'You start upgrades yourself',
      gain: { fast: k => .01 * k }, says: g => [['Upgrades take', '−' + pct(g.fast) + ' time']] },
  };
  // Two people are best at each job. The rest is taste.
  const PEOPLE = [
    { id: 'nadia', name: 'Nadia', best: 'bar', line: 'Ten years behind hotel bars', look: { skin: 2, hair: '#24160f', hs: 'bun', fit: 'dress', top: '#121116', bot: '#121116', acc: 'earrings' } },
    { id: 'otis', name: 'Otis', best: 'bar', line: 'Knows every bottle by its sound', look: { skin: 4, hair: '#0c0a0c', hs: 'short', fit: 'vest', top: '#7d1022', bot: '#121116', acc: 'beard' } },
    { id: 'kofi', name: 'Kofi', best: 'music', line: 'Owns nine thousand records', look: { skin: 4, hair: '#0c0a0c', hs: 'afro', fit: 'leather', top: '#121116', bot: '#34343b', acc: 'phones' } },
    { id: 'ines', name: 'Ines', best: 'music', line: 'Hears a crowd change its mind', look: { skin: 1, hair: '#5c1a12', hs: 'bob', fit: 'crop', top: '#b8182f', bot: '#121116', acc: 'phones' } },
    { id: 'suki', name: 'Suki', best: 'tips', line: 'Counts faster than the till', look: { skin: 0, hair: '#0c0a0c', hs: 'fringe', fit: 'sequin', top: '#b18a4a', bot: '#121116', acc: 'earrings' } },
    { id: 'marlo', name: 'Marlo', best: 'tips', line: 'Never lets a coin roll away', look: { skin: 3, hair: '#0c0a0c', hs: 'slick', fit: 'jacket', top: '#0f3a30', bot: '#121116', acc: 'chain' } },
    { id: 'vera', name: 'Vera', best: 'door', line: 'One look ends most arguments', look: { skin: 1, hair: '#e4dccb', hs: 'pony', fit: 'dress', top: '#34343b', bot: '#121116', acc: 'shades' } },
    { id: 'bruno', name: 'Bruno', best: 'door', line: 'Spotless floors and a calm door', look: { skin: 2, hair: '#0c0a0c', hs: 'bald', fit: 'jacket', top: '#121116', bot: '#121116', acc: 'beard' } },
    { id: 'zuri', name: 'Zuri', best: 'promo', line: 'Can fill a room on a Tuesday', look: { skin: 4, hair: '#24160f', hs: 'braids', fit: 'crop', top: '#e9e4da', bot: '#7d1022', acc: 'earrings' } },
    { id: 'dario', name: 'Dario', best: 'promo', line: 'Knows somebody in every bar in town', look: { skin: 1, hair: '#4a2b1a', hs: 'quiff', fit: 'jacket', top: '#10233f', bot: '#121116', acc: 'shades' } },
    { id: 'lola', name: 'Lola', best: 'stars', line: 'Once booked three kings in one night', look: { skin: 3, hair: '#24160f', hs: 'curls', fit: 'sequin', top: '#7d1022', bot: '#121116', acc: 'earrings' } },
    { id: 'felix', name: 'Felix', best: 'stars', line: 'Has every agent on speed dial', look: { skin: 0, hair: '#c9a765', hs: 'shag', fit: 'jacket', top: '#b18a4a', bot: '#121116', acc: 'shades' } },
    { id: 'greta', name: 'Greta', best: 'build', line: 'Runs a building site like clockwork', look: { skin: 0, hair: '#7a4a24', hs: 'long', fit: 'dress', top: '#10233f', bot: '#121116', acc: '' } },
    { id: 'tomas', name: 'Tomas', best: 'build', line: 'Has never once started late', look: { skin: 2, hair: '#24160f', hs: 'short', fit: 'shirt', top: '#4a3327', bot: '#34343b', acc: 'beard' } },
  ];
  const TOP = 20, BEST = 3, person = id => PEOPLE.find(p => p.id === id), skillOf = (id, job, lv) => lv + (person(id).best === job ? BEST : 0);
  const gainOf = (job, k) => { const o = {}; for (const g in JOBS[job].gain) o[g] = JOBS[job].gain[g](k); return o; };
  // Hours a manager keeps going when you are not there: 3 at level 1, one more per level, a full day at the top.
  const shiftOf = lv => lv >= TOP ? 24 : lv + 2;
  // Everything one manager does at a level, as lines of text: [label, value]
  const saysBoss = (id, job, lv) => [...(job ? JOBS[job].says(gainOf(job, skillOf(id, job, lv))) : []), ['Works without you for', shiftOf(lv) + ' h']];
  const bossCost = n => 400 * Math.pow(n + 1, 1.8), bossTime = lv => 20 * lv, bossUp = lv => 300 * Math.pow(lv, 1.6);
  // One hour away is worth this many minutes of play. Every manager level on duty adds a little.
  const paceOf = levels => 5 + .1 * levels, OPEN = 2; // the staff keep the doors open for 2 hours on their own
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
    { name: 'Lisbon', goal: 700, sky: '#07060a', wall: '#2a1a20', light: ['#ff1f3d', '#2f6bff'], price: 1, perk: { k: 'calm', n: .75, name: 'Easy-going crowd', t: 'Guests wait longer before they get angry' }, look: 'Tiled houses, trams and the red bridge' },
    { name: 'Berlin', goal: 1100, sky: '#050708', wall: '#22262a', light: ['#cfe2ff', '#ff1420'], price: 1.15, perk: { k: 'stay', n: 1.25, name: 'Long nights', t: 'Guests stay 25% longer' }, look: 'Concrete, graffiti and snow' },
    { name: 'Miami', goal: 1700, sky: '#07060c', wall: '#241a2c', light: ['#ff2a86', '#16c7e8'], price: 1.3, perk: { k: 'vip', n: 1.4, name: 'Rich and famous', t: '40% more VIP guests' }, look: 'Palms, pastel hotels and neon' },
    { name: 'Tokyo', goal: 2500, sky: '#08050a', wall: '#2b1418', light: ['#ff1a2e', '#8a4dff'], price: 1.5, perk: { k: 'games', n: 1.5, name: 'Game town', t: 'Games and karaoke pay 50% more' }, look: 'Rain, lanterns and giant screens' },
    { name: 'New York', goal: 3600, sky: '#060608', wall: '#2a2119', light: ['#ff9d2e', '#2f7bff'], price: 1.75, perk: { k: 'star', n: 1.25, name: 'City of stars', t: 'Stars bring 25% more popularity' }, look: 'Brick, steam and yellow taxis' },
  ];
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
    { t: 'Make it your own', s: 'Try new walls, floors, lights and signs', r: 150, p: s => s.stats.styled, go: ['open', 'style'] },
    { t: 'Promote your club', s: 'Fill the room for a minute', r: 100, p: s => s.stats.promos, go: ['promo'] },
    { t: 'Put a manager on the bar', s: 'Drinks keep flowing, even when you are away', r: 400, p: s => +!!s.boss('bar'), go: ['who', 'bar'] },
    { t: 'Hire a second bartender', s: 'Nobody likes waiting for a drink', r: 200, p: s => s.count('bartender') / 2, go: ['open', 'crew'] },
    { t: 'Expand to a bigger room', s: 'More space, more guests, more sales', r: 300, p: s => s.room, go: ['open', 'expand'] },
    { t: 'Put two builders to work', s: 'Two upgrades can run side by side', r: 400, p: s => s.works.length / 2, go: ['open', 'up'] },
    { t: 'Hang something on a wall', s: 'Neon, mirrors, art and more', r: 200, p: s => +s.items.some(o => ITEMS[o.id].layer === 'wall'), go: ['shop', 'Wall decor'] },
    { t: 'Reach 250 luxury', s: 'Decor brings bigger spenders', r: 250, p: s => s.luxury / 250, go: ['shop', 'Decor'] },
    { t: 'Book a look-alike', s: 'Your popularity climbs while they are in', r: 300, p: s => s.stats.stars, go: ['open', 'stars'] },
    { t: 'Hire a bouncer', s: 'No more troublemakers', r: 300, p: s => s.count('bouncer'), go: ['open', 'crew'] },
    { t: 'Have three managers on duty', s: 'Tips, music, door: you choose', r: 700, p: s => s.team.filter(m => m.job).length / 3, go: ['open', 'staff'] },
    { t: 'Lay an LED wave floor', s: 'Premium floors earn bigger tips', r: 600, p: s => (s.best('dance') - 1) / 2, go: ['shop', 'Dance floors'] },
    { t: 'Become a big club', s: 'Room for 38 guests', r: 800, p: s => s.room / 2, go: ['open', 'expand'] },
    { t: 'Open a VIP lounge', s: 'VIPs only buy the best drinks', r: 1200, p: s => +s.has('vip'), go: ['shop', 'VIP lounges'] },
    { t: 'Train a manager to level 3', s: 'Better at the job, and longer shifts', r: 900, p: s => Math.max(0, ...s.team.map(m => m.lv)) / 3, go: ['open', 'staff'] },
    { t: 'Become a mega club', s: 'The biggest room there is', r: 2500, p: s => s.room / 3, go: ['open', 'expand'] },
    { t: 'Get a piece to silver', s: 'Reach level 5 with any piece', r: 1500, p: s => s.topLevel / 5, go: ['open', 'up'] },
    { t: 'Fill all seven manager jobs', s: 'A club that runs itself', r: 3000, p: s => s.team.filter(m => m.job).length / 7, go: ['open', 'staff'] },
    // From here on the club is up and running: collecting, prizes and the best of everything
    { t: 'Finish a daily target', s: 'Three new ones are waiting every day', r: 1000, p: s => s.life.tasks, go: ['rewards', 'today'] },
    { t: 'Hang something from the ceiling', s: 'Mirror balls, lanterns, a flying saucer', r: 1000, p: s => +s.items.some(o => ITEMS[o.id].layer === 'ceil'), go: ['shop', 'Ceiling'] },
    { t: 'Win 10 medals', s: 'You may have some to collect already', r: 1500, p: s => s.medals / 10, go: ['rewards', 'medals'] },
    { t: 'Have three games', s: 'Guests pay for every turn', r: 1500, p: s => s.kind('game').length / 3, go: ['shop', 'Games'] },
    { t: 'Reach 800 luxury', s: 'The better the club looks, the more guests pay', r: 2000, p: s => s.luxury / 800, go: ['shop', 'New'] },
    { t: 'Show off a prize piece', s: 'Medals and weekly targets bring them', r: 2000, p: s => +s.items.some(o => ITEMS[o.id].prize), go: ['shop', 'Prizes'] },
    { t: 'Own 10 designs', s: 'Walls, floors, lights, signs and uniforms', r: 2000, p: s => s.owned.length / 10, go: ['open', 'style'] },
    { t: 'Set the crowd on fire', s: 'Good sound, a look-alike and the right music', r: 2500, p: s => s.hype / 80, go: ['open', 'music'] },
    { t: 'Buy a four-star bar', s: 'Guests drink more expensive drinks', r: 3000, p: s => (s.best('bar') - 1) / 3, go: ['shop', 'Bars'] },
    { t: 'Buy a four-star DJ booth', s: 'Every dance floor tips more', r: 3000, p: s => (s.best('dj') - 1) / 3, go: ['shop', 'DJ booths'] },
    { t: 'Train a manager to level 6', s: 'Longer shifts while you are away', r: 3500, p: s => Math.max(0, ...s.team.map(m => m.lv)) / 6, go: ['open', 'staff'] },
    { t: 'Reach 1,500 luxury', s: 'Prize pieces count for a lot', r: 4000, p: s => s.luxury / 1500, go: ['shop', 'New'] },
    { t: 'Get a piece to gold', s: 'Reach level 10 with any piece', r: 5000, p: s => s.topLevel / 10, go: ['open', 'up'] },
    { t: 'Win 30 medals', s: 'Every step brings money and a prize piece closer', r: 5000, p: s => s.medals / 30, go: ['rewards', 'medals'] },
    { t: 'Own a five-star bar, booth and floor', s: 'The best there is, all in one club', r: 8000, p: s => ['bar', 'dj', 'dance'].filter(k => s.best(k) > 4).length / 3, go: ['open', 'build'] },
    { t: 'Reach 3,000 luxury', s: 'A club people talk about for years', r: 10000, p: s => s.luxury / 3000, go: ['shop', 'New'] },
    { t: 'Win 60 medals', s: 'There are 108 of them', r: 15000, p: s => s.medals / 60, go: ['rewards', 'medals'] },
  ];
  // Where goals of version 3 are in this list
  const GOAL4 = [0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 13, 14, 15, 17, 18, 19, 21, 22, 23];
  const D = { GOAL4, JOBS, PEOPLE, TOP, BEST, OPEN, person, skillOf, gainOf, shiftOf, saysBoss, bossCost, bossTime, bossUp, paceOf, UP, RANKS, groupOf, upTime, upCost, adCut, atLevel, says, rankOf, HYPE, GOALS, ITEMS, SIZES, DRINKS, TINTS, isHex, hexOf, CLOTHS, METALS, STYLE, LIGHTS, AIR, LOOKS, ROLES, GENRES, TRACKS, STARS, CITIES, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS, MAX: 20, DOOR_X: 1 };
  if (typeof module !== 'undefined') module.exports = D; else root.D = D;
})(this);
