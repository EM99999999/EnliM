// All the content and balance numbers live here. Tune the game from this file.

export const HERO = { hp: 100, speed: 6.2, dmg: 12, crit: .06, critX: 1.8, pickup: 2.6, focus: 42 };
export const RUN_SECONDS = 270;          // the boss arrives at this time
export let ARENA = 40; export const setArena = r => { ARENA = r; }; // every map sets its own size

export const DIFFS = [
  { id: 'ronin', name: 'Ronin', hp: 1, dmg: 1, spd: 1, count: 1, coins: 1, note: 'Learn the blade' },
  { id: 'samurai', name: 'Samurai', hp: 1.9, dmg: 1.5, spd: 1.06, count: 1.15, coins: 2, note: 'Stronger elites' },
  { id: 'oni', name: 'Oni', hp: 3.3, dmg: 2.1, spd: 1.12, count: 1.3, coins: 3.5, note: 'Elites hunt in pairs' },
  { id: 'shogun', name: 'Shogun', hp: 5.6, dmg: 2.8, spd: 1.18, count: 1.45, coins: 6, note: 'The boss gains a third phase' },
  { id: 'novice', name: 'Novice', hp: .65, dmg: .5, spd: .94, count: .85, coins: .5, note: 'Gentle enemies for a relaxed round' },
  { id: 'own', name: 'Own', hp: 1, dmg: 1, spd: 1, count: 1, coins: 1, note: 'You decide how hard it is' },
];
// from easy to hard, the way the menu shows them. Saves count on the order of the list above, so new levels go to its end
export const LEVELS = [4, 0, 1, 2, 3, 5], OWN = 5;
// the sliders of a level of your own
export const MIX = { hp: { name: 'Enemy health', from: .5, to: 6, by: .1 }, dmg: { name: 'Enemy strength', from: .25, to: 3.5, by: .05 }, spd: { name: 'Enemy speed', from: .8, to: 1.3, by: .02 }, count: { name: 'Number of enemies', from: .6, to: 1.6, by: .05 } };
// what a level of your own pays. Set to the numbers of a fixed level it pays the same as that one
export const mixOf = m => { const c = Math.exp(.62 * Math.log(m.hp) + .55 * Math.log(m.dmg) + .5 * Math.log(m.spd) + .2 * Math.log(m.count)); return { ...DIFFS[OWN], ...m, coins: Math.max(.2, c < 1 ? Math.round(c * 20) / 20 : Math.round(c * 10) / 10) }; };
// far: how much of the way you made, 0 to 1. A win always pays in full, and running into a hard fight just to fall pays little more than an easy one
export const earns = (df, far) => df.coins < 1 ? df.coins : 1 + (df.coins - 1) * far;
export const learns = df => 1 + Math.log(df.coins) / Math.log(6) * .9;

// what the picture has in common on every map: a camera's film, small flames, quiet glows
const FILM = { lip: [.30, .008, .012], redAt: .6, clear: 1, split: .6, ring: .35, vig: .72, grain: .03, fringe: .008, bloom: .2, above: .42, pop: .45, near: 1.5, flame: .7, pools: .38, flash: .3, warn: '#e0281e', env: .55, lamp: 0, shine: .4, wear: .58 };
const GREENS = { fronds: ['#d8cfa0', [-.5, .5, .8, 1]], broad: ['#c8c8a0', [-.3, .55, .85, 1]], shrubs: ['#c8c09a', [-.25, .6, .9, 1]] };
// foes: [weight, seconds before that enemy starts to appear]. mult: enemy health. hit: how hard they strike (worked out from mult when left out). models: what this map needs on top of the basics, loaded when you go there
export const STAGES = [
  { id: 'bamboo', hand: 1, name: 'Fox Garden', big: 'Small map', bad: 'Weak enemies', col: '#8fbf4a', mult: 1, size: 38, pay: 1, boss: 'fox',
    // an hour before dark: a low sun, dry grass, cool shadows
    look: { sky: '#e39a70', sky2: '#3f5474', fog: '#ad8570', thick: .0135, amb: '#4e5866', env: .55, light: '#ffc07a', sunI: 4.6, sunDir: [-.74, .44, -.5], sunAt: [-.74, .2, -.9], sunR: .045, hemi: ['#93a9c6', '#4a4630', 1.25], rim: '#c08a58', g1: '#0e1208', g2: '#4b4a20', stone: '#6a6056', crack: '#000', paved: 0, wet: 0, glow: 0, grass: [3600, '#4a4520', '#d9b468', .86, .72, '#8c9450'], plants: [.05, .13, .2], shaft: .035, sun: '#ffd9a0', sunK: 7, hill: '#7a6a72', tint: '#ffe9cc', lamp: 0, weather: 'leaf', wcol: '#d98a94', petal: .55,
      sat: .94, redAt: .6, clear: 1, lip: [.30, .008, .012], olive: .85, split: .6, ring: .35, tints: { blossom: '#ffc4c0', bamboo: ['#cdc09a', [-.12, .62, .9, 1]], bambooleaf: ['#d2c596', [0, .6, .95, 1]], fronds: ['#d8cfa0', [-.5, .5, .8, 1]], broad: ['#c8c8a0', [-.3, .55, .85, 1]], shrubs: ['#c8c09a', [-.25, .6, .9, 1]], lily: ['#b8bf98', [-.2, .55, .8, 1]] }, vig: .72, grain: .03, fringe: .008, bloom: .2, exp: .92, above: .42, pop: .45, near: 1.5, flame: .7, pools: .38, flash: .3, warn: '#e0281e',
      floor: 'moss', sign: 'fox', court: '#80705c', inlay: '#c9ad80', signR: 2.2, cut: '#7c766c', cap: '#4c5a30', pool: ['water', '#2a4446', '#0a181d', '#33474a'], fire: ['#2a55b8', '#a9cdf2'], far: ['temple', 0, -41, 1.5] },
    foes: { kit: [10, 0], redkit: [5, 25], foxblade: [2, 40], wisp: [2.4, 60], greykit: [4, 80], bluekit: [2.4, 110], threetail: [1, 140] }, minion: 'kit', quests: { fires: ['Light the shrine fires', 'The shrine burns again', 'The foxes smell the smoke'], duel: 'The Red Mask', crew: ['kit', 'redkit', 'foxblade', 'greykit', 'bluekit'], men: ['Genzo', 'Mei', 'Jun'] }, more: ['rival'], chief: ['threetail', 'A three-tailed fox hunts you'], uses: { shot: ['fire', 'spirit'] }, models: ['wfox', 'nine', 'bridge', 'suit', 'head', 'blades', 'foxmask', 'robe', 'kasa'], pics: ['suit2-c', 'suit2-m'],
    story: ['The road out of the ruins runs through a garden that should not be in bloom.', 'The foxes here serve one mistress. She has nine tails, and she wears your clan\'s seal around her neck.'],
    after: 'The first piece of the seal is yours. The fox laughed as she fell. "Ask your master who opened the gate."' },
  { id: 'temple', hand: 1, name: 'Spider Cave', big: 'Big map', bad: 'Strong enemies', col: '#a24cff', mult: 2.4, size: 46, pay: 2, cost: { coins: 3000, usd: 1.99, ads: 8 }, boss: 'spider',
    // deep under the mountain: cold light falls through the broken roof, dust and old webs
    look: { ...FILM, sky: '#3a4152', sky2: '#090a0f', fog: '#1d2029', thick: .024, amb: '#3a4050', light: '#cfdcf4', sunI: 4.2, sunDir: [-.42, .84, -.34], sunAt: [-.4, .5, -.8], sunR: .05, hemi: ['#7f8ca8', '#332c26', 1.35], rim: '#8c9cc0', g1: '#15120f', g2: '#40372d', stone: '#5c5751', crack: '#000', paved: 1, wet: .35, glow: 0, shaft: .1, sun: '#dfe8fa', sunK: 1.6, hill: '#12141a', tint: '#eef0f6', weather: 'snow', wcol: '#4c505a', sat: .92, exp: 1.05,
      tints: { gemrock: ['#8f86a8', [.45, .5, 1.1, 0]], sac: ['#d8d0c0', [0, .3, 1, 1]], brood: ['#9a948c', [0, .15, 1.1, 1]] },
      floor: 'floor', sign: 'spider', plain: 1, court: '#6c665d', inlay: '#c9c0ae', signR: 4.9, signLight: 0, slab: .062, cut: '#5a554e', cap: '#6c665c', pool: ['water', '#2a3020', '#0b0e0a', '#4a5238'], fire: ['#6c3aa8', '#e2cdf2'], far: ['temple', 0, -41, 1.5] },
    foes: { spiderling: [10, 0], redspider: [5, 30], spitter: [3, 60], brute: [3, 80], egg: [1.5, 45], broodmother: [1, 130] }, minion: 'spiderling', quests: { fires: ['Burn the spider nests', 'The nests are ash', 'The spiders feel the heat'], duel: 'The Silk Blade', crew: ['spiderling', 'redspider', 'brute', 'brute', 'spitter'], men: ['Sota', 'Hana', 'Riku'] }, more: ['rival'], chief: ['broodmother', 'A brood mother hunts you'], uses: { shot: ['web', 'acid'], spike: 'fang', fall: ['net', 'goo'] }, models: ['tara', 'widow', 'brood', 'jump', 'sac', 'gemrock'],
    story: ['The old temple sank into the mountain. What lives there now has eight legs.', 'Every thread in this cave leads to her. She felt you step on the first one.'],
    after: 'Inside the web you find a letter in your master\'s hand. It thanks the Spider Queen for her patience.' },
  { id: 'snow', hand: 1, name: 'Frozen Pass', big: 'Huge map', bad: 'Fierce enemies', col: '#6fc4ff', mult: 3.3, size: 54, pay: 3, cost: { coins: 12000, usd: 3.99, ads: 20 }, boss: 'skeleton',
    // a pale afternoon in the mountains: low sun behind snow clouds, grey rock, old ice
    look: { ...FILM, sky: '#b3b4b8', sky2: '#56667a', fog: '#8792a0', thick: .017, amb: '#7a8798', light: '#ffe6c8', sunI: 3.3, sunDir: [-.74, .46, -.48], sunAt: [-.74, .2, -.9], sunR: .045, hemi: ['#a4b4cc', '#5a5e66', 1.05], rim: '#b8c6d8', g1: '#75808e', g2: '#d5dbe2', stone: '#565b62', crack: '#000', paved: .06, wet: 0, glow: 0, grass: [900, '#6a6450', '#c4b48c', .6, .8], plants: [0, .05, .08], shaft: .03, sun: '#fff0d8', sunK: 4, hill: '#66758a', tint: '#fbf6ee', weather: 'snow', wcol: '#e8ecf2', sat: .9, exp: .84, above: .12, bloom: .14,
      tints: { gemrock: ['#c8dcec', [-.95, .35, 1.5, 0]], fir: ['#c4ccc4', [0, .55, .85, 1]], iknight: ['#aab4c0', [0, .15, .8, 1]] },
      floor: 'snow', sign: 'ice', plain: 1, court: '#696f77', inlay: '#c6ced8', signR: 3.3, signLight: 0, slab: .07, flat: .5, creep: .85, cut: '#4e535a', cap: '#d6dce4', pool: ['ice', '#6c8798', '#1d3644', '#c4d6e0'], fire: ['#3472b0', '#cfe6f6'], far: ['castle', 0, -46, 1] },
    foes: { iceman: [10, 0], critter: [5, 20], icespear: [4, 35], iceguard: [4, 55], shardling: [3, 75], icegolem: [1.1, 115] }, minion: 'iceman', quests: { fires: ['Light the mountain beacons', 'The beacons show the way', 'The dead turn towards the light'], duel: 'The Frost Ronin', crew: ['iceman', 'critter', 'iceguard', 'iceguard', 'icespear'], men: ['Isamu', 'Yuki', 'Goro'] }, more: ['rival'], chief: ['icegolem', 'An ice golem hunts you'], uses: { shot: ['ice'], spike: 'ice', fall: ['icicle'] }, models: ['onimask', 'isam', 'iknight', 'igolem', 'gasha', 'fir', 'gemrock', 'castle'],
    story: ['Your clan marched into this pass to hold the gate.', 'They are still here, standing under the ice. Their captain never put down his shield.'],
    after: 'Three pieces. The ice lets go and your clan can rest. Only the castle is left, and the man who taught you to hold a sword.' },
  { id: 'castle', hand: 1, name: 'Burning Castle', big: 'Giant map', bad: 'Deadly enemies', col: '#ff6a2a', mult: 5.4, hit: 2.15, size: 64, pay: 5, cost: { coins: 40000, usd: 6.99, ads: 36 }, boss: 'shogun',
    // the last light of a siege: smoke, soot and embers, fire only where something burns
    look: { ...FILM, sky: '#a38a6c', sky2: '#26272e', fog: '#544a42', thick: .021, amb: '#50504f', light: '#ffc795', sunI: 3.9, sunDir: [-.74, .44, -.5], sunAt: [-.74, .17, -.9], sunR: .045, hemi: ['#8d95a6', '#3a3129', 1.35], rim: '#c2a07c', g1: '#120f0d', g2: '#3b322b', stone: '#514c48', crack: '#ff5a14', paved: .16, wet: 0, glow: .12, grass: [1100, '#2a231c', '#7c6444', .6, .8], plants: [0, .04, .06], shaft: .03, sun: '#ffd09a', sunK: 4.5, hill: '#35302e', tint: '#fff4e6', weather: 'ember', wcol: '#e8641c', sat: .94, exp: .95,
      tints: { cowl: ['#8c847c', [0, .2, .9, 1]] },
      floor: 'floor', sign: 'knight', plain: 1, court: '#605850', inlay: '#a8917a', signR: 3.3, signLight: .1, slab: .09, flat: .4, creep: .3, cut: '#4c4641', cap: '#625a52', pool: ['lava', '#b83806', '#1a100d', '#f0862c'], fire: ['#d8500e', '#ffcf8a'], far: ['castle', 0, -46, 1] },
    foes: { cultist: [9, 0], imp: [6, 0], firebat: [5, 20], firemage: [2.5, 40], flameling: [3, 60], hellknight: [2.6, 85], firegolem: [1.2, 115] }, minion: 'cultist', quests: { fires: ['Light the signal fires', 'The whole land has seen it', 'The castle has seen the signal'], duel: 'The Burnt Guard', crew: ['cultist', 'imp', 'hellknight', 'hellknight', 'firemage'], men: ['Hideo', 'Aya', 'Shiro'] }, more: ['rival'], chief: ['firegolem', 'A fire golem hunts you'], uses: { shot: ['fire', 'slash'], spike: 'lava', fall: ['meteor'] }, models: ['onimask', 'cowl', 'imp', 'fbat', 'lgolem', 'hknight', 'kuro', 'castle'],
    story: ['The castle has burned since the night the gate opened.', 'Your master waits inside in a demon\'s armour. He kept your place at the table.'],
    after: 'The rusty blade turns once in the lock, and the gate closes. It was never a sword. It was always the key.' },
  // the second road, behind the gate
  { id: 'sakura', hand: 1, name: 'Shadow Valley', big: 'Giant map', bad: 'Cruel enemies', col: '#ff9fc4', mult: 8, hit: 2.7, size: 66, pay: 7, cost: { coins: 75000, usd: 8.99, ads: 45 }, boss: 'tengu', models: ['cowl', 'karasu', 'wings', 'wstaff', 'eyebat', 'smage', 'warlock', 'gemrock', 'pagoda'],
    // a clear night: the full moon, cold grass, blossoms without colour, small violet flames
    look: { ...FILM, sky: '#4e6184', sky2: '#0b101c', fog: '#2b374b', thick: .015, amb: '#46546e', light: '#c6d8fa', sunI: 4, sunDir: [-.66, .56, -.5], sunAt: [-.6, .26, -.9], sunR: .06, hemi: ['#7389b0', '#2b2d2a', 1.3], rim: '#8ea6d0', g1: '#0c100f', g2: '#343a30', stone: '#54585f', crack: '#000', paved: .16, wet: .1, glow: 0, grass: [3400, '#2a332c', '#97a392', .84, .75, '#7d7f98'], plants: [.05, .16, .26], shaft: .035, sun: '#eaf1ff', sunK: 3.4, hill: '#202b40', tint: '#eaf0fa', weather: 'leaf', wcol: '#cfc0d0', petal: .55, sat: .9, exp: 1.02,
      tints: { ...GREENS, blossom: ['#d8c4d4', [0, .55, 1.15, 1]], gemrock: ['#a89ab8', [.95, .4, 1.1, 0]], cowl: ['#8c8c94', [0, .15, 1, 1]] },
      floor: 'moss', sign: 'shadow', plain: 1, court: '#646870', inlay: '#b9b2c6', signR: 3.3, signLight: .12, slab: .08, flat: .4, creep: .5, cut: '#565a62', cap: '#5c6458', pool: ['water', '#26344a', '#0a101c', '#445674'], fire: ['#6a30b0', '#dcc6f4'], far: ['pagoda', 0, -46, 1] },
    foes: { spirit: [9, 0], acolyte: [7, 0], eyebat: [4, 25], darkmage: [2.6, 40], ghostflame: [3, 60], warlock: [1.1, 85] }, minion: 'spirit', quests: { fires: ['Light the grave lanterns', 'The dead can rest', 'Something woke in the dark'], duel: 'The Moon Mask', crew: ['spirit', 'acolyte', 'acolyte', 'eyebat', 'darkmage'], men: ['Kenta', 'Suzu', 'Toshi'] }, more: ['rival'], chief: ['warlock', 'A warlock hunts you'], uses: { shot: ['dark', 'ghost'] },
    story: ['The knocking did not stop. On the third night the gate opened again.', 'Behind it lies a valley where dead trees glow violet. A wizard with black wings decides who may pass.'],
    after: 'The wizard folds his wings. "The road is open," he says. "But she has smelled you already."' },
  { id: 'marsh', hand: 1, name: 'Snake Jungle', big: 'Giant map', bad: 'Venomous enemies', col: '#7fdc5a', mult: 12, hit: 2.7, size: 68, pay: 10, cost: { coins: 140000, usd: 10.99, ads: 55 }, boss: 'serpent', models: ['orochi', 'cobra', 'asp', 'lizard', 'scorp', 'ruins', 'shroom'],
    // steam after the rain: yellow light through wet leaves, moss on everything
    look: { ...FILM, sky: '#c4b88a', sky2: '#4a5e58', fog: '#767a58', thick: .018, amb: '#56604e', light: '#ffdca0', sunI: 4.4, sunDir: [-.68, .56, -.46], sunAt: [-.7, .24, -.9], sunR: .05, hemi: ['#9aae9c', '#3f3e24', 1.2], rim: '#b8b078', g1: '#0e130a', g2: '#424522', stone: '#66604f', crack: '#000', paved: .14, wet: .4, glow: 0, grass: [3600, '#333c1c', '#a8a458', .88, .7, '#6f8040'], plants: [.1, .24, .4], shaft: .07, sun: '#ffeebc', sunK: 4, hill: '#4e5c48', tint: '#fbf4dc', weather: 'ember', wcol: '#8a8c40', sat: .92, olive: .5, exp: .92,
      tints: { ...GREENS, jungle: ['#c0c090', [-.12, .62, .8, 1]], mapleleaf: ['#7c8440', [0, .7, .85, 1]], shroom: ['#c8b89c', [0, .4, 1, 1]], orochi: ['#a8a284', [0, .1, 2, 1]] },
      floor: 'moss', sign: 'snake', plain: 1, court: '#777058', inlay: '#c0b48c', signR: 3.3, signLight: 0, slab: .075, flat: .42, creep: .75, cut: '#6a6654', cap: '#56603a', pool: ['water', '#3c4420', '#10160a', '#6c7244'], fire: ['#6f8c18', '#eaf0b0'], far: ['ruins', 0, -44, 15] },
    foes: { cobra: [8, 0], viper: [6, 0], spitcobra: [4, 10], coil: [4.5, 30], scorpion: [2.6, 50], lizard: [1.2, 90] }, minion: 'viper', quests: { fires: ['Burn the snake nests', 'The nests are ash', 'The snakes come for their eggs'], duel: 'The Moss Monk', crew: ['viper', 'cobra', 'coil', 'scorpion', 'spitcobra'], men: ['Takeo', 'Rin', 'Osamu'] }, more: ['rival'], chief: ['lizard', 'A lizard lord hunts you'], uses: { shot: ['venom'], spike: 'tooth', fall: ['blob'] },
    story: ['A city stood here once. The jungle ate the walls, and something else ate the people.', 'The snakes still bring her food every night. She has grown very long.'],
    after: 'Inside the snake you find a crown. It was not made for a human head.' },
  { id: 'peak', hand: 1, name: 'Demon Peak', big: 'Giant map', bad: 'Savage enemies', col: '#a07cff', mult: 17, hit: 2.75, size: 70, pay: 14, cost: { coins: 240000, usd: 13.99, ads: 65 }, boss: 'dragon', models: ['onimask', 'raiga', 'dwings', 'mauler', 'gargo', 'fbat', 'imp', 'gemrock', 'castle'],
    // a storm on the summit: black rock, rain, and a hole in the clouds
    look: { ...FILM, sky: '#7c8596', sky2: '#1b1f29', fog: '#434a56', thick: .018, amb: '#4e5664', light: '#dfe7f6', sunI: 3.8, sunDir: [-.7, .52, -.48], sunAt: [-.7, .24, -.9], sunR: .02, hemi: ['#8896b0', '#2f2d2e', 1.3], rim: '#9cabc4', g1: '#101113', g2: '#38383b', stone: '#4e4f54', crack: '#000', paved: .3, wet: .75, glow: 0, grass: [1000, '#26282a', '#6c6e66', .6, .8], plants: [0, .04, .06], shaft: .05, sun: '#e4ecfa', sunK: 1.8, hill: '#2b313d', tint: '#f0f3f8', weather: 'rain', wcol: '#8c9ab0', sat: .92, exp: 1.02,
      tints: { gemrock: ['#8a7a80', [0, .3, 1, 0]], gargo: ['#8c8e94', [0, .12, 1.7, 1]] },
      floor: 'floor', sign: 'claw', plain: 1, court: '#5c5d62', inlay: '#a3a0a6', signR: 3.3, signLight: .08, slab: .085, flat: .4, creep: .35, cut: '#4a4b50', cap: '#5a5b60', pool: ['water', '#262c36', '#090b10', '#4a5464'], fire: ['#a02a3c', '#ffd0c4'], far: ['castle', 0, -46, 1] },
    foes: { purplebat: [8, 0], clawimp: [6, 0], redbat: [4, 35], wingimp: [2.8, 35], mauler: [3, 50], gargoyle: [1.2, 85] }, minion: 'clawimp', quests: { fires: ['Light the watch fires', 'The summit is ours', 'Claws scrape over the rock'], duel: 'The Storm Blade', crew: ['clawimp', 'purplebat', 'wingimp', 'mauler', 'redbat'], men: ['Daiki', 'Emi', 'Noboru'] }, more: ['rival'], chief: ['gargoyle', 'A stone fiend hunts you'], uses: { shot: ['dark', 'blade'], spike: 'claw' },
    story: ['Nobody carved the claws of stone on this peak. They grew here, one for every warrior he tore apart.', 'Raiga guarded the gate before people did. He does not think much of the change.'],
    after: 'The demon folds his claws before he falls. Behind him the mountain is torn open, and red light runs out.' },
  { id: 'other', hand: 1, name: 'Dragon\'s Lair', big: 'Endless map', bad: 'Dragons', col: '#ff3a5e', mult: 24, hit: 3.1, size: 76, pay: 20, cost: { coins: 400000, usd: 16.99, ads: 80 }, boss: 'enma', hazard: 'fire', models: ['onimask', 'ryu', 'dling', 'kaiju', 'degg', 'dskull', 'lgolem', 'hound', 'mauler', 'skull'],
    // the mouth of the mountain: black glass and grey ash that falls like snow
    look: { ...FILM, sky: '#7e3424', sky2: '#0e0c0f', fog: '#2f201e', thick: .019, amb: '#443a3c', light: '#ff9a68', sunI: 4, sunDir: [-.7, .48, -.52], sunAt: [-.7, .15, -.9], sunR: .05, hemi: ['#78747e', '#34201a', 1.25], rim: '#b4684a', g1: '#0e0c0c', g2: '#332c2a', stone: '#454041', crack: '#ff4c0c', paved: .14, wet: 0, glow: .2, shaft: .025, sun: '#ff8a50', sunK: 4, hill: '#1f1513', tint: '#ffece0', weather: 'snow', wcol: '#8a7d76', sat: .95, exp: .98,
      floor: 'floor', sign: 'dragon', plain: 1, court: '#514b4a', inlay: '#9c8472', signR: 3.3, signLight: .14, slab: .1, flat: .4, creep: .1, cut: '#403b3b', cap: '#544e4c', pool: ['lava', '#c03404', '#160d0b', '#f07a22'], fire: ['#cc420c', '#ffc27c'], far: ['skull', 0, -46, 1] },
    foes: { hound: [9, 0], dragonling: [5, 8], clawdemon: [3.4, 45], dragonegg: [1.6, 35], flamegolem: [2.2, 55], magmabeast: [1.2, 85] }, minion: 'hound', quests: { fires: ['Burn the dragon eggs', 'No more will hatch', 'The brood hears them crack'], duel: 'The Ash Captain', crew: ['hound', 'dragonling', 'clawdemon', 'flamegolem', 'dragonling'], men: ['Makoto', 'Kiku', 'Tetsu'] }, more: ['rival'], chief: ['magmabeast', 'A magma beast hunts you'], uses: { shot: ['fire'], spike: 'lava', fall: ['meteor'] },
    story: ['This is where the gate was always leading.', 'Enma has slept in the fire here since the beginning. Tonight the last of the dragons is awake, and hungry.'],
    after: 'Enma lays his head on the stone. "Then you keep the gate," he says, "from this side." And for the first time in three hundred years, nothing knocks.' },
];
export const hitOf = s => s.hit || 1 + (s.mult - 1) * .35;
export const PROLOGUE = ['For three hundred years your clan guarded a gate.', 'Last night someone opened it from the inside.', 'You wake in the ash with no lord, no brothers, and your master\'s rusty sword.', 'Four demon lords hold the four pieces of the seal. Go and take them back.'];

export const FOES = {
  // the fox's garden. do: what it does, see foes.js. kb: how easily it is thrown back
  kit:       { do: 'weave', hp: 14, spd: 3, dmg: 8, r: .48, xp: 1, size: .8 },
  redkit:    { do: 'leap', hp: 17, spd: 3.4, dmg: 9, r: .5, xp: 1, size: .95 },
  wisp:      { do: 'shoot', shot: 'fire', hp: 14, spd: 2.4, dmg: 9, r: .5, xp: 2, size: 1 },
  greykit:   { do: 'run', hp: 34, spd: 2.6, dmg: 12, r: .62, xp: 2, size: 1.22, kb: .6 },
  bluekit:   { do: 'bomb', cast: 'fire', hp: 20, spd: 4.3, dmg: 17, r: .52, xp: 2, size: .92 },
  foxblade:  { do: 'blade', hp: 44, spd: 3.2, dmg: 14, r: .5, xp: 5, size: 1.12, kb: .6, row: 2, tough: 1, cap: 5 }, // cap: never more than this many at once
  rival:     { do: 'rival', hp: 170, spd: 3.9, dmg: 16, r: .55, xp: 10, size: 1.2, kb: .15, tough: 1 }, // waits in the stone ring of the fox garden, see quests.js
  threetail: { do: ['slam', 'leap'], cast: 'fire', hp: 95, spd: 2.4, dmg: 18, r: .95, xp: 7, size: 1.6, kb: .4 },
  // the spider's cave
  spiderling:  { do: 'weave', hp: 18, spd: 3.6, dmg: 7, r: .5, xp: 2, size: .95 },
  redspider:   { do: 'leap', hp: 20, spd: 3.8, dmg: 9, r: .55, xp: 2, size: 1.1 },
  spitter:     { do: 'shoot', shot: 'web', hp: 20, spd: 2.4, dmg: 8, r: .58, xp: 3, size: 1.15 },
  brute:       { do: 'run', hp: 44, spd: 2.4, dmg: 13, r: .75, xp: 4, size: 1.05, kb: .4 },
  egg:         { do: 'egg', into: 'spiderling', n: 4, hatch: 6, cast: 'web', hp: 26, spd: 0, dmg: 0, r: .6, xp: 4, size: .95, kb: 0 },
  broodmother: { do: ['slam', 'leap'], cast: 'web', hp: 110, spd: 2.5, dmg: 17, r: 1.05, xp: 9, size: 1.75, kb: .3 },
  // the ice pass
  iceman:    { do: 'weave', hp: 22, spd: 2.9, dmg: 8, r: .5, xp: 2, size: .98 },
  critter:   { do: 'leap', chill: 1.1, hp: 17, spd: 4, dmg: 8, r: .5, xp: 2, size: 1 },
  icespear:  { do: 'shoot', shot: 'ice', hp: 18, spd: 2.5, dmg: 9, r: .5, xp: 3, size: 1.05 },
  iceguard:  { do: 'charge', hp: 50, spd: 2.3, dmg: 12, r: .7, xp: 4, size: 1.1, kb: .35 },
  shardling: { do: 'bomb', cast: 'ice', chill: 1.4, hp: 20, spd: 3.5, dmg: 15, r: .5, xp: 3, size: .95 },
  // the burning castle
  cultist:    { do: 'weave', hp: 26, spd: 2.8, dmg: 10, r: .5, xp: 2, size: 1.02 },
  imp:        { do: 'leap', hp: 18, spd: 4.4, dmg: 9, r: .5, xp: 2, size: 1.12 },
  firebat:    { do: 'bat', hp: 13, spd: 4.9, dmg: 8, r: .5, xp: 2, size: 1.12 },
  firemage:   { do: 'mage', cast: 'fire', hp: 35, spd: 2.2, dmg: 12, r: .5, xp: 4, size: 1.1 },
  flameling:  { do: 'bomb', cast: 'fire', hp: 19, spd: 3.8, dmg: 15, r: .5, xp: 3, size: 1.05 },
  hellknight: { do: 'charge', hp: 63, spd: 2.5, dmg: 13, r: .7, xp: 5, size: 1.18, kb: .3 },
  firegolem:  { do: 'slam', cast: 'fire', split: 'flameling', hp: 132, spd: 2.1, dmg: 18, r: 1.1, xp: 10, size: 1.55, kb: .2 },
  // the lair of the red dragon
  dragonling: { do: 'shoot', shot: 'fire', far: 9, v: 9.5, hp: 23, spd: 3.2, dmg: 11, r: .5, xp: 3, size: 1.05 },
  hound:      { do: 'charge', hp: 22, spd: 4.4, dmg: 11, r: .55, xp: 2, size: 1.1 },
  clawdemon:  { do: 'leap', hp: 71, spd: 3, dmg: 16, r: .85, xp: 4, size: 1.05, kb: .4 },
  dragonegg:  { do: 'egg', into: 'dragonling', n: 3, hatch: 7, cast: 'fire', hp: 45, spd: 0, dmg: 0, r: .7, xp: 5, size: 1, kb: 0 },
  flamegolem: { do: 'slam', cast: 'fire', hp: 93, spd: 2.3, dmg: 17, r: 1, xp: 6, size: 1.25, kb: .3 },
  magmabeast: { do: ['slam', 'shoot'], cast: 'fire', shot: 'fire', bolts: 5, far: 9, v: 9, hp: 128, spd: 2.6, dmg: 19, r: 1.1, xp: 11, size: 1.75, kb: .2 },
  // the peak of the demon claws
  purplebat: { do: 'bat', hp: 20, spd: 4.4, dmg: 9, r: .45, xp: 2, size: .95 },
  redbat:    { do: 'dive', hp: 25, spd: 4.2, dmg: 12, r: .5, xp: 3, size: 1.15 },
  clawimp:   { do: 'leap', hp: 27, spd: 3.2, dmg: 11, r: .5, xp: 2, size: .85 },
  wingimp:   { do: 'shoot', shot: 'dark', bolts: 2, far: 10, v: 8.5, hp: 34, spd: 2.8, dmg: 11, r: .5, xp: 4, size: 1 },
  mauler:    { do: 'charge', hp: 90, spd: 2.9, dmg: 15, r: .85, xp: 5, size: 1.05, kb: .4 },
  gargoyle:  { do: ['leap', 'slam'], cast: 'dark', hp: 134, spd: 3, dmg: 17, r: 1, xp: 10, size: 1.45, kb: .2 },
  // the giant snake's jungle
  cobra:     { do: 'run', hp: 28, spd: 3, dmg: 10, r: .5, xp: 2, size: .95 },
  viper:     { do: 'weave', hp: 17, spd: 4.5, dmg: 9, r: .4, xp: 2, size: .66 },
  spitcobra: { do: 'shoot', shot: 'venom', far: 10, v: 9.5, hp: 32, spd: 2.3, dmg: 11, r: .55, xp: 4, size: 1.12 },
  coil:      { do: 'leap', hp: 37, spd: 3, dmg: 14, r: .7, xp: 3, size: .74 },
  scorpion:  { do: 'slam', cast: 'venom', hp: 93, spd: 2.5, dmg: 16, r: .95, xp: 5, size: 1.2, kb: .4 },
  lizard:    { do: ['charge', 'shoot'], shot: 'venom', bolts: 3, far: 9, v: 9, hp: 117, spd: 2.9, dmg: 17, r: .85, xp: 10, size: 1.6, kb: .2 },
  // the shadow wizard's valley
  spirit:     { do: 'weave', hp: 20, spd: 3.5, dmg: 11, r: .45, xp: 2, size: 1 },
  acolyte:    { do: 'run', hp: 32, spd: 2.8, dmg: 12, r: .5, xp: 2, size: 1.05 },
  eyebat:     { do: 'dive', hp: 30, spd: 3.9, dmg: 14, r: .6, xp: 3, size: .82 },
  darkmage:   { do: 'shoot', shot: 'dark', bolts: 3, far: 10, v: 8, hp: 40, spd: 2.2, dmg: 13, r: .5, xp: 4, size: 1.12 },
  ghostflame: { do: 'bomb', cast: 'ghost', hp: 23, spd: 4, dmg: 18, r: .5, xp: 3, size: 1.05 },
  warlock:    { do: ['mage', 'shoot'], cast: 'dark', shot: 'ghost', bolts: 5, n: 3, v: 7.5, far: 11, blink: 1, hp: 132, spd: 2.3, dmg: 17, r: .8, xp: 10, size: 1.6, kb: .2 },
  icegolem:  { do: 'slam', cast: 'ice', hp: 120, spd: 2.1, dmg: 18, r: 1.1, xp: 9, size: 1.5, kb: .2 },
};
export const BOSSES = {
  fox:      { name: 'Tamako', title: 'The Nine-Tailed Fox', hp: 19000, r: 1.6, spd: 4.4, part: 'tail', her: 1, acts: { tails: 'Tail Barrage', dash: 'Dash Attack', swarm: 'Spirit Swarm', tornado: 'Fox Tornado' }, rage: { spiritdash: 'Spirit Dash', storm: 'Tornado Tails' } },
  spider:   { name: 'Orihime', title: 'The Dark Spider', hp: 21500, r: 2, spd: 3.8, part: 'leg', her: 1, acts: { webs: 'Web Trap', spit: 'Poison Spit', brood: 'Spider Swarm', bite: 'Ground Bite' }, rage: { pounce: 'Shadow Pounce', prison: 'Web Prison' } },
  skeleton: { name: 'Gasha', title: 'The Ice Warrior', hp: 24000, r: 1.7, spd: 3.5, part: 'armour', acts: { storm: 'Ice Storm', bash: 'Shield Bash', nova: 'Frost Nova', guards: 'Summon Guards' }, rage: { shards: 'Ice Shards', blizzard: 'Blizzard Zone', slam: 'Frost Slam' } },
  shogun:   { name: 'Master Kuro', title: 'The Hell Knight', hp: 27000, r: 1.7, spd: 3.9, part: 'armour', acts: { slash: 'Fire Slash', meteor: 'Meteor Strike', aura: 'Flame Aura', knights: 'Summon Knights' }, rage: { hellfire: 'Hellfire Balls', charge: 'Demon Charge', inferno: 'Infernal Ring' } },
  tengu:    { name: 'Karasu', title: 'The Shadow Wizard', hp: 28000, r: 1.6, spd: 3.6, part: 'pride', acts: { blast: 'Dark Blast', clone: 'Shadow Clone', curse: 'Curse Field', spirits: 'Summon Spirits' }, rage: { wave: 'Death Wave', chains: 'Soul Chains', graves: 'Raise the Dead' } },
  serpent:  { name: 'Orochi', title: 'The Giant Snake', hp: 30000, r: 2.2, spd: 3.4, part: 'scales', her: 1, acts: { spray: 'Poison Spray', tail: 'Tail Slam', summon: 'Summon Snakes', pool: 'Venom Pool' }, rage: { strike: 'Venom Strike', clouds: 'Poison Clouds', coils: 'Crushing Coils' } },
  dragon:   { name: 'Raiga', title: 'The Demon Claws', hp: 32000, r: 1.8, spd: 4.4, part: 'claw', acts: { swipe: 'Claw Swipe', shadow: 'Shadow Dash', shock: 'Area Shock', minions: 'Demon Minions' }, rage: { blades: 'Void Blades', rift: 'Space Rift', annihilate: 'Annihilation' } },
  enma:     { name: 'Enma', title: 'The Red Dragon', hp: 35000, r: 2.1, spd: 4, part: 'horn', acts: { breath: 'Fire Breath', dive: 'Dragon Dive', storm: 'Meteor Storm', fury: 'Dragon Rage' }, rage: { roar: 'Dragon Roar', eruption: 'Eruption', hatch: 'Call the Brood' } },
};

// The samurai, cheapest first. str multiplies damage and (partly) health. cost: coins, real money, or ads watched. hp, spd and dmg multiply the HERO numbers. body, tone and bits are how they look; cloth is the scarf.
export const HEROES = [
  { id: 'ren', name: 'Ren', title: 'The Last Blade', role: 'Fighter', ease: 'Easy to play', str: 1, col: '#ff4a3c', cloth: '#a3172a', wear: { suit: 'crow', helm: 'moon', mask: 'war', cape: 'red' }, hp: 1.12, spd: 1, dmg: 1,
    pas: { k: 'unbroken', name: 'Unbroken', text: 'The lower your health, the harder you hit. Up to 60% more damage' },
    skill: { k: 'spin', name: 'Crimson Wheel', cd: 9, text: 'Spin for 2.5 seconds, cutting everything around you and taking half damage' },
    ult: { k: 'cuts', name: 'Thousand Cuts', cd: 38, text: 'Everything near you is cut again and again' } },
  { id: 'hayate', name: 'Hayate', title: 'The Wandering Wind', role: 'Duelist', ease: 'Hard to master', str: 1.12, cost: { coins: 2500, usd: 1.99, ads: 6 }, col: '#6fd8ff', cloth: '#1f8fd0', wear: { suit: 'windworn', helm: 'straw', mask: 'none', cape: 'samurai' }, shape: 'lean', head: 'hayate', tail: { tie: '#5a1a16' }, moves: { idle: 'poise', run: 'lope', dodge: 'slide', back: 'hopback' }, hp: .95, spd: 1.06, dmg: 1, crit: .1,
    pas: { k: 'walker', name: 'Wind Walker', text: 'Running builds a wind shield that blocks one hit. +10% critical chance' },
    skill: { k: 'thrust', name: 'Gale Thrust', cd: 3.5, text: 'Stab through a line. Every third thrust throws a whirlwind that lifts enemies off the ground' },
    ult: { k: 'sky', name: 'Falling Sky', cd: 36, text: 'Leap into the thickest crowd, lift everyone and cut them apart in the air' } },
  { id: 'tomoe', name: 'Tomoe', title: 'The Petal Dancer', role: 'Dancer', ease: 'Takes some practice', str: 1.26, cost: { coins: 7000, usd: 2.99, ads: 12 }, col: '#ff9fc4', cloth: '#e0608f', wear: { suit: 'crane', helm: 'none', mask: 'none', cape: 'none' }, shape: 'girl', head: 'tomoe', tail: { tie: '#c23a5c' }, moves: { idle: 'petal', run: 'flit', dodge: 'whirl', back: 'whirl' }, hp: 1, spd: 1.03, dmg: .95,
    pas: { k: 'tempo', name: 'Rising Rhythm', text: 'Every cut that lands makes you attack 7% faster, up to 8 times' },
    skill: { k: 'step', name: 'Blossom Step', cd: 6, text: 'Dash through an enemy. If it falls, you can dash again at once' },
    ult: { k: 'petals', name: 'Storm of Petals', cd: 36, text: 'For 6 seconds razor petals circle you, cutting and slowing everything inside' } },
  { id: 'kohana', name: 'Kohana', title: 'The Spirit Caller', role: 'Mage', ease: 'Takes some practice', str: 1.42, cost: { coins: 16000, usd: 4.99, ads: 20 }, col: '#6fb4ff', cloth: '#f2f4ff', wear: { suit: 'shrine', helm: 'none', mask: 'shrinefox', cape: 'none' }, shape: 'girl', head: 'kohana', souls: 3, moves: { idle: 'hover', run: 'drift', dodge: 'waft', back: 'waft' }, hp: .85, spd: 1.05, dmg: .95,
    pas: { k: 'thief', name: 'Soul Thief', text: 'Every 15 enemies you cut down heal 5% of your health' },
    skill: { k: 'orb', name: 'Soul Orb', cd: 4.5, text: 'Throw a spirit orb that flies out and comes back, burning everything both ways' },
    ult: { k: 'rush', name: 'Spirit Rush', cd: 38, text: 'Dash up to 3 times. Each dash sends spirit fire at the 6 nearest enemies' } },
  { id: 'kage', name: 'Kage', title: 'The Second Shadow', role: 'Assassin', ease: 'Hard to master', str: 1.62, cost: { coins: 35000, usd: 7.99, ads: 32 }, col: '#b48cff', cloth: '#5a2f9c', wear: { suit: 'nightwrap', helm: 'shadehood', mask: 'half', cape: 'nightscarf' }, shape: 'slight', moves: { idle: 'lurk', run: 'prowl', dodge: 'tumble', back: 'hopback' }, hp: .9, spd: 1.05, dmg: 1.05,
    pas: { k: 'weak', name: 'Weak Point', text: '40% more damage to enemies below 40% health' },
    skill: { k: 'shadow', name: 'Living Shadow', cd: 10, text: 'Send out a shadow that fights for 6 seconds. Press again to trade places with it' },
    ult: { k: 'mark', name: 'Final Mark', cd: 34, text: 'Mark the 8 strongest enemies nearby. After 3 seconds the marks burst, harder for every hit you landed' } },
  { id: 'daichi', name: 'Daichi', title: 'The Iron Mountain', role: 'Tank', ease: 'Easy to play', str: 1.9, cost: { coins: 75000, usd: 12.99, ads: 50 }, col: '#ffc85a', cloth: '#c98a22', wear: { suit: 'ember', helm: 'flare', mask: 'lord', cape: 'banner' }, shape: 'giant', size: 1.2, moves: { idle: 'mount', run: 'march', dodge: 'charge', back: 'hopback', pace: .76 }, heft: 1.25, hp: 1.4, spd: .86, dmg: 1,
    pas: { k: 'stone', name: 'Stone Skin', text: 'A shield worth 20% of your health. It grows back when nothing hits you for 6 seconds' },
    skill: { k: 'stomp', name: 'Mountain Breaker', cd: 8, text: 'Slam the ground. Throws enemies into the air and repairs half your shield' },
    ult: { k: 'dragon', name: 'Sleeping Dragon', cd: 34, text: 'Wake a dragon of ink that tears across the battlefield' } },
  { id: 'tenka', name: 'Tenka', title: 'The Golden Shogun', role: 'Commander', ease: 'Easy to play', str: 2.25, cost: { coins: 150000, usd: 19.99, ads: 80 }, col: '#ffcf4a', cloth: '#c98a22', wear: { suit: 'lion', helm: 'shogun', mask: 'none', cape: 'warlord' }, size: 1.06, shape: 'lord', head: 'tenka', moves: { idle: 'rule', run: 'lead', dodge: 'aside', back: 'hopback', pace: .92 }, hp: 1.3, spd: 1, dmg: .95,
    pas: { k: 'throne', name: 'Fear of the Throne', text: 'Enemies close to you walk 20% slower, hit 25% weaker and take 20% more damage' },
    skill: { k: 'banner', name: 'War Banner', cd: 11, text: 'Plant your banner for 7 seconds. It strikes everything around it. Near it you hit 30% harder and take 35% less damage' },
    ult: { k: 'army', name: 'Golden Army', cd: 40, text: 'Three lines of golden samurai charge across the battlefield and cut down everything in their way' } },
];
export const ULT_LEVEL = 6;
// Chests. coins: always inside. rolls: how many prizes on top, each drawn with these chances (they add up to 100 and are shown to the player).
// scroll counts as that many ads towards the next samurai. sure: at least one new sword
// ranks: how likely each rank is when the prize is a sword (0 is Common, 4 is Mythic). up: the highest rank this chest can add a level to
export const CHESTS = [
  { id: 'bronze', name: 'Bronze chest', col: '#e09a5a', daily: true, cost: { coins: 500 }, coins: [150, 350], rolls: 1, odds: { gold: 55, up: 25, scroll: 17, sword: 3 }, scroll: 1, ranks: { 0: 80, 1: 20 }, up: 1 },
  { id: 'silver', name: 'Silver chest', col: '#c4d4ee', cost: { ads: 3, coins: 1500 }, coins: [400, 800], rolls: 2, odds: { gold: 36, up: 34, scroll: 24, sword: 6 }, scroll: 1, ranks: { 0: 55, 1: 37, 2: 8 }, up: 1 },
  { id: 'gold', name: 'Gold chest', col: '#ffc93a', cost: { coins: 5000, usd: 1.99 }, coins: [1500, 2800], rolls: 3, odds: { gold: 22, up: 34, scroll: 30, sword: 14 }, scroll: 2, ranks: { 0: 20, 1: 50, 2: 27, 3: 3 }, up: 2 },
  { id: 'jade', name: 'Jade chest', col: '#3fe0a4', cost: { coins: 14000, usd: 4.99 }, coins: [4500, 7500], rolls: 4, odds: { gold: 18, up: 32, scroll: 32, sword: 18 }, scroll: 4, ranks: { 1: 52, 2: 38, 3: 9, 4: 1 }, up: 3 },
  { id: 'vip', name: 'VIP chest', col: '#c07bff', cost: { usd: 9.99 }, coins: [12000, 18000], rolls: 6, odds: { gold: 10, up: 28, scroll: 32, sword: 30 }, scroll: 6, sure: true, ranks: { 2: 76, 3: 20, 4: 4 }, up: 4 },
];
// Power-ups for one fight. Bought with coins, one ad each, or a pack of five for real money. You choose which to use before a fight
export const PACK = 5;
export const BOOSTS = {
  fury: { name: 'Dragon Tea', text: '+30% damage for one fight', col: '#ff6a3a', cost: { coins: 400, usd: .99, ads: 1 } },
  hide: { name: 'Iron Skin', text: '+40% health for one fight', col: '#7fb2e8', cost: { coins: 400, usd: .99, ads: 1 } },
  head: { name: 'Head Start', text: 'Begin the fight with 3 powers', col: '#ffd15a', cost: { coins: 600, usd: .99, ads: 1 } },
  life: { name: 'Second Life', text: 'Stand up once more with full health', col: '#ff5a7d', cost: { coins: 900, usd: .99, ads: 1 } },
};
export const goldOf = c => Math.round(c.coins[1] * .3); // the 'gold' prize
export const DROPS = { gold: 'Extra coins', up: 'Sword level', scroll: 'Samurai scrolls', sword: 'New sword' };

// arc in degrees, every = seconds between attacks, kb = knockback
export const STYLES = {
  katana: { name: 'Katana', arc: 140, range: 3.3, every: .6, dmg: 1, kb: 4, text: 'Balanced cuts in front of you' },
  twin:   { name: 'Twin blades', arc: 210, range: 2.8, every: .36, dmg: .58, kb: 2, text: 'Very fast, short reach' },
  nodachi:{ name: 'Nodachi', arc: 230, range: 4.3, every: 1, dmg: 1.75, kb: 10, text: 'Slow, huge swings that throw enemies back' },
  spear:  { name: 'Spear blade', arc: 42, range: 6.2, every: .52, dmg: 1.25, kb: 5, text: 'Long thrusts through a line' },
  chain:  { name: 'Chain blade', arc: 360, range: 3.8, every: .8, dmg: .95, kb: 3, text: 'Cuts everything around you' },
};
// What a katana can do besides cutting. The rarer the blade, the more of these it has
export const ABILITIES = {
  crit:    { name: 'Keen', col: '#ff6a6a', text: '+12% critical chance' },
  reach:   { name: 'Long arm', col: '#a9cf9a', text: '20% more reach' },
  swift:   { name: 'Swift', col: '#9ad66b', text: 'Attacks 15% faster' },
  calm:    { name: 'Calm mind', col: '#e9dcc0', text: 'Perfect Slash charges 40% faster' },
  fortune: { name: 'Fortune', col: '#ffd15a', text: 'Enemies drop twice as many coins' },
  quake:   { name: 'Quake', col: '#d8a25a', text: 'Every 5th attack shakes the ground and stuns' },
  blood:   { name: 'Life drinker', col: '#ff4a5e', text: 'Every hit heals you a little' },
  fire:    { name: 'Burning', col: '#ff7a2a', text: 'Hits set enemies on fire for 3 seconds' },
  ice:     { name: 'Freezing', col: '#8fdcff', text: 'Hits slow enemies and sometimes freeze them' },
  venom:   { name: 'Venom', col: '#8fe04a', text: 'Hits poison, stacking up to 5 times' },
  storm:   { name: 'Thunder', col: '#ffe14d', text: 'Every 4th attack chains lightning' },
  wave:    { name: 'Flying cut', col: '#7fe0c4', text: 'Every 3rd attack sends a cut across the field' },
  soul:    { name: 'Soul eater', col: '#b88cff', text: '1% more damage for every 24 enemies you cut down' },
  echo:    { name: 'Echo', col: '#cdd6e4', text: '1 in 4 attacks strikes twice' },
  exec:    { name: 'Last word', col: '#ff5a7d', text: 'Finishes weakened enemies at once, and hits weak bosses harder' },
  ward:    { name: 'Ward', col: '#5fe0a8', text: 'Blocks one hit every 14 seconds' },
  burst:   { name: 'Shatter', col: '#ff9a4a', text: '1 in 4 enemies explodes when it falls' },
  stars:   { name: 'Star ring', col: '#dfe8f2', text: 'Throws a ring of 8 blades every 3.5 seconds' },
  phoenix: { name: 'Phoenix', col: '#ffb040', text: 'Once a fight, you rise from the ashes with half your health' },
  meteor:  { name: 'Falling star', col: '#ff8a5a', text: 'A star falls on the thickest crowd every 5 seconds' },
  dragon:  { name: 'Ink dragon', col: '#5fe8c8', text: 'A dragon of ink tears across the field every 13 seconds' },
};
// up multiplies what every level costs, mod what an edge or a handle costs
export const RANKS = [
  { name: 'Common', col: '#c9bfae', up: 1, mod: 1 }, { name: 'Rare', col: '#6db3ff', up: 2, mod: 2 }, { name: 'Epic', col: '#c07bff', up: 4, mod: 3 },
  { name: 'Legendary', col: '#ffb13a', up: 8, mod: 5 }, { name: 'Mythic', col: '#ff5470', up: 16, mod: 8 },
];
// get: how it unlocks for free. abs: its abilities. pow: damage at level 1
const blade = (rank, id, name, style, pow, col, coins, usd, ads, abs, get, text) => ({ id, name, style, rank, pow, col, abs, text, get: get || { t: 'coins' }, ...(coins ? { cost: { coins, usd, ads } } : {}) });
const clear = (s, d = 0) => ({ t: 'clear', s, d });
export const SWORDS = [
  blade(0, 'rusty', 'Rusty Katana', 'katana', .82, '#a0714f', 0, 0, 0, [], { t: 'start' }, 'Chipped, slow and a little sad. It hums near the gate.'),
  blade(0, 'ash', 'Ash Willow', 'katana', 1.05, '#e9eef2', 500, .99, 2, ['crit'], { t: 'level', n: 2 }, 'Light, plain and very sharp.'),
  blade(0, 'reed', 'Reed Piercer', 'spear', 1.08, '#a9cf9a', 700, .99, 3, ['reach'], 0, 'Finds the gap in a whole row of armour.'),
  blade(0, 'crows', 'Twin Crows', 'twin', 1.05, '#8f9bb8', 900, .99, 4, ['swift'], { t: 'level', n: 4 }, 'Two short blades that never stop.'),
  blade(0, 'promise', 'Old Promise', 'katana', 1.1, '#d8c8a0', 1000, .99, 4, ['calm'], 0, 'Someone carved a name into the handle and then scratched it out.'),
  blade(0, 'cleaver', 'Mountain Cleaver', 'nodachi', 1.1, '#cfd6cf', 1200, .99, 5, ['quake'], clear(0), 'Longer than its owner is tall.'),
  blade(0, 'hook', 'Fisher\'s Hook', 'chain', 1.1, '#9fc4c0', 1400, .99, 5, ['fortune'], 0, 'It never caught a fish. It found a lot of purses.'),

  blade(1, 'lily', 'Blood Lily', 'katana', 1.2, '#e0243a', 1800, 1.99, 6, ['blood', 'crit'], 0, 'It blooms when it is fed.'),
  blade(1, 'moon', 'Chain Moon', 'chain', 1.22, '#f2dfa0', 2200, 1.99, 7, ['wave', 'reach'], { t: 'kills', n: 1500 }, 'A blade on a chain. Nobody gets close.'),
  blade(1, 'storm', 'Thunder Tooth', 'twin', 1.25, '#ffe14d', 3000, 1.99, 8, ['storm', 'swift'], clear(1), 'You can hear it before you see it.'),
  blade(1, 'viper', 'Viper\'s Kiss', 'twin', 1.27, '#9be04a', 3400, 2.99, 9, ['venom', 'crit'], 0, 'The cut is small. The rest takes a minute.'),
  blade(1, 'ember', 'Ember Fang', 'nodachi', 1.28, '#ff7a2a', 4000, 2.99, 10, ['fire', 'quake'], { t: 'hunt', n: 2 }, 'Pulled out of a volcano by someone very brave.'),
  blade(1, 'crane', 'White Crane', 'spear', 1.3, '#f4f0ff', 4600, 2.99, 11, ['wave', 'swift'], 0, 'It moves like a bird that has seen you.'),
  blade(1, 'soul', 'Soul Drinker', 'chain', 1.32, '#b06cff', 5500, 2.99, 13, ['soul', 'blood'], { t: 'total', n: 20000 }, 'It gets heavier with every name.'),
  blade(1, 'wasp', 'Queen Wasp', 'spear', 1.34, '#f0c02a', 6200, 2.99, 14, ['venom', 'echo'], 0, 'It stings, and then it stings again.'),
  blade(1, 'kite', 'Paper Kite', 'katana', 1.36, '#7fd0f0', 6800, 3.99, 15, ['calm', 'wave'], 0, 'So thin that the wind helps you swing it.'),
  blade(1, 'sisters', 'Winter Sisters', 'twin', 1.38, '#a8dcff', 7500, 3.99, 16, ['ice', 'swift'], 0, 'One freezes you. The other one says sorry.'),

  blade(2, 'frost', 'Frost Petal', 'spear', 1.5, '#8fdcff', 9000, 3.99, 18, ['ice', 'wave', 'reach'], clear(2), 'Flowers of ice grow where it points.'),
  blade(2, 'raven', 'Night Raven', 'twin', 1.55, '#6f6a9c', 10500, 4.99, 20, ['exec', 'crit', 'swift'], 0, 'It waits until you are tired.'),
  blade(2, 'mirror', 'Still Water', 'chain', 1.55, '#5fe0c8', 0, 0, 0, ['ice', 'ward', 'calm'], { t: 'secret' }, 'A blade that only showed itself to a mirror.'),
  blade(2, 'tide', 'Great Wave', 'nodachi', 1.58, '#3f9fe8', 12000, 4.99, 22, ['wave', 'quake', 'ice'], 0, 'Every swing is followed by the sea.'),
  blade(2, 'dawn', 'Last Dawn', 'katana', 1.62, '#ffcf5a', 15000, 5.99, 25, ['fire', 'crit', 'calm'], clear(3), 'Taken from your master. It still burns.'),
  blade(2, 'gong', 'Temple Thunder', 'nodachi', 1.64, '#d8a441', 16500, 5.99, 27, ['quake', 'ward', 'echo'], 0, 'Made from a melted bell. It still rings.'),
  blade(2, 'cutter', 'Demon Cutter', 'katana', 1.68, '#ff5a5a', 18000, 6.99, 29, ['exec', 'blood', 'fire'], { t: 'hunt', n: 8 }, 'Nine demons are marked on the handle. There is room for more.'),
  blade(2, 'silk', 'Widow\'s Silk', 'chain', 1.7, '#e08cff', 20000, 6.99, 32, ['venom', 'ice', 'reach'], 0, 'The chain is spun, not forged.'),
  blade(2, 'wisp', 'Lost Lantern', 'spear', 1.74, '#7fffd0', 22000, 7.99, 34, ['soul', 'burst', 'fire'], 0, 'It lights the way for those who are already gone.'),
  blade(2, 'tiger', 'White Tiger', 'twin', 1.78, '#fff4e0', 24000, 7.99, 36, ['blood', 'echo', 'crit'], 0, 'Two claws. It has never been tamed.'),

  blade(3, 'raijin', 'Raijin\'s Drum', 'katana', 2.1, '#ffe84a', 45000, 9.99, 45, ['storm', 'swift', 'echo', 'crit'], clear(6), 'The thunder god wants it back.'),
  blade(3, 'rain', 'Crimson Rain', 'twin', 2.16, '#ff2a4a', 50000, 9.99, 50, ['blood', 'burst', 'swift', 'crit'], clear(4), 'It has not stopped raining since these were drawn.'),
  blade(3, 'longwinter', 'The Long Winter', 'spear', 2.22, '#c4f0ff', 55000, 10.99, 54, ['ice', 'stars', 'wave', 'reach'], 0, 'Where it stands, spring does not come.'),
  blade(3, 'splitter', 'World Splitter', 'nodachi', 2.3, '#ff8a3a', 60000, 11.99, 58, ['quake', 'meteor', 'fire', 'exec'], 0, 'There is a valley where it was last used.'),
  blade(3, 'harvest', 'Death\'s Harvest', 'chain', 2.36, '#a05cff', 66000, 11.99, 62, ['soul', 'exec', 'blood', 'burst'], { t: 'total', n: 150000 }, 'The reaper lent it out. The reaper is patient.'),
  blade(3, 'feather', 'Phoenix Feather', 'katana', 2.42, '#ffb040', 72000, 12.99, 66, ['phoenix', 'fire', 'burst', 'swift'], 0, 'It has been broken nine times and never once stayed broken.'),
  blade(3, 'anchor', 'Drowned Anchor', 'chain', 2.5, '#4affc0', 78000, 13.99, 70, ['venom', 'quake', 'wave', 'reach'], clear(5), 'Something at the bottom let go of it.'),
  blade(3, 'emperor', 'Emperor\'s Silence', 'nodachi', 2.6, '#fff0b0', 85000, 14.99, 75, ['ward', 'calm', 'exec', 'fortune'], 0, 'When it is drawn, everyone stops talking.'),

  blade(4, 'inkfang', 'Fang of the Ink Dragon', 'nodachi', 3, '#3fffd0', 160000, 19.99, 90, ['dragon', 'quake', 'wave', 'reach', 'fire'], 0, 'The dragon lives in the blade. It likes to come out.'),
  blade(4, 'nothing', 'Nothing At All', 'twin', 3.1, '#c06cff', 190000, 22.99, 105, ['soul', 'exec', 'echo', 'burst', 'crit'], 0, 'Two cuts in the world, held by the handle.'),
  blade(4, 'heavens', 'Falling Heaven', 'spear', 3.25, '#8fb4ff', 220000, 24.99, 120, ['meteor', 'storm', 'stars', 'reach', 'swift'], 0, 'Point it at the sky and step aside.'),
  blade(4, 'eternity', 'Eternity', 'chain', 3.4, '#ff8ae0', 260000, 27.99, 135, ['phoenix', 'ward', 'blood', 'ice', 'stars'], 0, 'The chain has no last link. People have looked.'),
  blade(4, 'yomi', 'Yomi, the Final Blade', 'katana', 3.6, '#ff3050', 300000, 29.99, 150, ['dragon', 'phoenix', 'soul', 'exec', 'echo'], clear(7, 1), 'The other side of the gate, folded a thousand times.'),
];
// Which of the nine katanas in the picture each one is made from: [number, turn of its colours, strength of its colours, brightness, colour of the steel].
// 1 steel, 2 red blossoms, 3 violet lightning, 4 black and gold, 5 blood, 6 white handle, 7 short red, 8 short black, 9 wooden
const ART = { rusty: [1, 0, .5, .85, '#b8693a'], ash: [1], reed: [9, .55, .9, 1], crows: [8, 0, 1, .9, '#7f8db8'], promise: [9], cleaver: [1, 0, .6, 1.1, '#dfeadf'], hook: [8, 0, .5, 1.1, '#9fd6d0'],
  lily: [2], moon: [6, 0, 1, 1, '#ffe39a'], storm: [7, 1.05, 1.1, 1.25, '#ffe14d'], viper: [7, 2.2, 1, 1.1, '#a6e85a'], ember: [7, .35, 1.3, 1.25, '#ff8a3a'], crane: [6, 0, 1, 1.15], soul: [3, 0, .75, .8], wasp: [7, .95, 1.2, 1.2, '#ffd23a'], kite: [6, 3.4, 1.1, 1.1, '#8fdcff'], sisters: [6, 3.6, 1.2, 1.05, '#a8dcff'],
  frost: [3, -.95, .8, 1.15], raven: [8, 4.2, 1.2, 1.1, '#8a7cd8'], mirror: [3, -1.75, .8, 1], tide: [3, -.8, 1.05, 1], dawn: [4, 0, 1.2, 1.4], gong: [4, 0, 1, 1.15, '#e8b860'], cutter: [5], silk: [2, -.75, 1, 1.15, '#f0b0ff'], wisp: [3, -1.85, .9, 1.2], tiger: [6, 0, .7, 1.25, '#fff0d8'],
  raijin: [3, 2.4, 1.1, 1.25], rain: [5, 0, 1.25, 1.15, '#ff7080'], longwinter: [3, -1.1, .55, 1.35], splitter: [2, .4, 1.3, 1.3, '#ff9a4a'], harvest: [3], feather: [2, .55, 1.3, 1.4, '#ffc060'], anchor: [3, -2, 1, 1], emperor: [4, 0, .9, 1.7, '#fff2c0'],
  inkfang: [3, -1.65, 1.15, 1.15], nothing: [3, .15, 1.25, 1.1], heavens: [3, -.6, 1.1, 1.25], eternity: [2, -.55, 1.2, 1.3, '#ff9ae4'], yomi: [5, 0, 1.4, 1.35, '#ff5a6a'] };
for (const s of SWORDS) s.art = ART[s.id];
export const AWAKE = { name: 'Gatekeeper', pow: 1.6, col: '#ff3b3b', rank: 2, art: [2, 0, 1.2, 1.1, '#ff8a80'], abs: ['soul', 'wave', 'crit'], text: 'The rust was a seal. Now it remembers what it is.' };
export const SWORD_MAX = 10;
// what a sword is right now: the rusty one turns into something else at the last level
export const formOf = (s, lv) => s.id === 'rusty' && lv >= SWORD_MAX ? { ...s, ...AWAKE } : s;
export const powOf = (s, lv) => formOf(s, lv).pow * (1 + .17 * (lv - 1));
export const upCost = (lv, s) => Math.round(70 * 1.42 ** (lv - 1) * RANKS[s.rank].up / 5) * 5;

export const EDGES = {
  fire: { name: 'Fire edge', text: 'Hits burn for 3 seconds', cost: 350 }, venom: { name: 'Poison edge', text: 'Hits poison, stacking up to 5 times', cost: 350 },
  ice: { name: 'Ice edge', text: 'Hits slow by 30%', cost: 300 }, crit: { name: 'Razor edge', text: '+10% critical chance', cost: 400 },
};
export const GRIPS = {
  haste: { name: 'Silk grip', text: 'Attack 12% faster', cost: 350 }, reach: { name: 'Long grip', text: '+15% reach', cost: 350 },
  heal: { name: 'Prayer grip', text: 'Heal 1 health every 8 kills', cost: 400 },
};

export const CHARMS = {
  paper: { name: 'Paper Charm', text: 'Brings you back once with 40% health', lv: 1 },
  mirror: { name: 'Jade Mirror', cost: { coins: 1500, usd: 0.99, ads: 5 }, text: 'Blocks one hit every 18 seconds', lv: 3 },
  thorn: { name: 'Thorn Mail', cost: { coins: 3000, usd: 1.99, ads: 8 }, text: 'Enemies that hurt you take heavy damage', lv: 5 },
};
export const TOOLS = {
  sandals: { name: 'Wind Sandals', text: 'Dash through enemies', cd: 7, lv: 1 },
  bell: { name: 'Frozen Bell', cost: { coins: 2000, usd: 0.99, ads: 6 }, text: 'Nothing can hurt you for 2.2 seconds, but you cannot move', cd: 24, lv: 4 },
  drum: { name: 'War Drum', cost: { coins: 3500, usd: 1.99, ads: 9 }, text: 'Attack twice as fast for 5 seconds', cd: 22, lv: 6 },
};

export const MAXP = 5;
export const POWERS = {
  fire: { name: 'Fire Breath', a: 1, text: l => `Your cuts burn for ${5 + l * 4} a second${l > 2 ? ', and burning enemies explode' : ''}` },
  wind: { name: 'Wind Blades', a: 1, text: l => `Send out ${1 + (l >> 1)} flying cuts that pass through enemies` },
  storm: { name: 'Storm Call', a: 1, text: l => `Lightning strikes ${1 + l} enemies again and again` },
  foxes: { name: 'Fox Fire', a: 1, text: l => `${1 + l} spirit flames circle you` },
  star: { name: 'Shuriken', a: 1, text: l => `Throw ${l} stars at the nearest enemies` },
  frost: { name: 'Frost Step', a: 1, text: l => `A cold field slows enemies by ${25 + l * 5}% and hurts them` },
  clone: { name: 'Ink Double', a: 1, text: l => `A shadow copies your cuts for ${35 + l * 10}% damage` },
  iron: { name: 'Iron Body', text: () => '+18% max health, 5% less damage taken' },
  swift: { name: 'Swift Feet', text: () => '+8% movement speed' },
  keen: { name: 'Keen Eye', text: () => '+7% critical chance, +12% critical damage' },
  rhythm: { name: 'Battle Rhythm', text: () => '+10% attack speed' },
  lure: { name: 'Soul Lure', text: () => '+35% pickup range, +8% experience' },
};
// base at level 5 + any level of the partner = evolution
export const EVOS = {
  tornado: { base: 'wind', with: 'fire', name: 'Fire Tornado', text: 'Two burning tornadoes hunt on their own and drag enemies in' },
  heaven: { base: 'storm', with: 'keen', name: 'Heaven\'s Verdict', text: 'Twice as many strikes, and each one stuns' },
  nine: { base: 'foxes', with: 'lure', name: 'Nine Tails', text: 'Nine great flames sweep in and out' },
  rainfall: { base: 'star', with: 'rhythm', name: 'Steel Rain', text: 'Stars fly in every direction without stopping' },
  winter: { base: 'frost', with: 'iron', name: 'Dead of Winter', text: 'A huge field that freezes enemies solid' },
  legion: { base: 'clone', with: 'swift', name: 'Shadow Legion', text: 'Three shadows fight beside you' },
};
const I = {
  throne: 'M2 20h20v3H2zM3 18L1 6l6 5 5-9 5 9 6-5-2 12zM12 12l-2.500 2.500L12 17l2.500-2.500z',
  banner: 'M4 1h2.200v2H21v1.800h-1.500V17l-3-2.200-2.800 2.700-2.700-2.700L8 17V4.800H6.200V23H4zM13.700 6.500a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600z',
  army: 'M12 1l3 4-1.500 1L15 14h-2v8h-2v-8H9l1.500-8L9 5zM4.500 6l2.400 3.200-1.200.8 1.100 6H5.300v6H3.700v-6H2.200l1.100-6-1.200-.8zM19.500 6l2.400 3.200-1.200.8 1.100 6h-1.500v6h-1.600v-6h-1.500l1.100-6-1.200-.8z',
  fire: 'M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 1-5 3-7 0 2 1 3 2 3 1-3 0-6 2-10z',
  wind: 'M2 8c5-6 14-7 20-3-6 0-12 2-16 6zM4 15c5-5 12-6 18-3-6 0-10 2-14 6zM9 21c3-3 7-4 12-3-4 1-7 2-9 4z',
  storm: 'M14 1L4 14h7l-3 9 12-14h-8z',
  foxes: 'M12 2c1 4 4 5 4 9a4 4 0 0 1-8 0c0-4 3-5 4-9zM5 12c1 3 3 4 3 6a3 3 0 0 1-6 0c0-2 2-3 3-6zM19 12c1 3 3 4 3 6a3 3 0 0 1-6 0c0-2 2-3 3-6z',
  star: 'M12 0l3 8 9 4-9 3-3 9-3-9-9-3 9-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  frost: 'M11 1h2v5l3-2 1 2-4 3v2l2-1 4-3 1 2-3 2 3 2-1 2-6-3v2l4 3-1 2-3-2v6h-2v-6l-3 2-1-2 4-3v-2l-6 3-1-2 3-2-3-2 1-2 6 4v-3L7 6l1-2 3 2z',
  clone: 'M8 3a4 4 0 0 1 4 4c0 2-1 3-2 4 3 1 5 4 5 10H1C1 15 3 12 6 11 5 10 4 9 4 7a4 4 0 0 1 4-4zM17 5a3 3 0 0 1 2 6c3 1 4 4 4 9h-6c0-5-1-8-4-10 1-1 1-5 4-5z',
  iron: 'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM12 5v13c3-2 5-4 5-8V7z',
  swift: 'M8 2h6l1 9 6 4v5H5l1-6zM1 6h4v2H1zM0 11h4v2H0zM1 16h2v2H1z',
  keen: 'M12 5c5 0 9 4 11 7-2 3-6 7-11 7S3 15 1 12c2-3 6-7 11-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  rhythm: 'M4 7c0-6 16-6 16 0v10c0 6-16 6-16 0zm2 1c3 3 9 3 12 0-3-3-9-3-12 0z',
  lure: 'M12 2a10 10 0 0 1 10 10h-4a6 6 0 1 0-6 6v4A10 10 0 0 1 12 2zm0 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm5 6l5 5-2 2-5-5z',
  cuts: 'M1 21L20 1l2 2L4 23zM3 5l2-2 17 16-2 3zM11 0h2v24h-2z',
  dragon: 'M2 20c4 2 9 1 10-3s-5-4-4-9c1-4 6-6 10-5l4-2-1 4 2 3-5 1-2 2c-2-1-4 0-4 2 1 3 5 3 4 8-2 5-10 5-14 0zM17 5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  paper: 'M6 1h12v22l-6-4-6 4zm3 4v2h6V5zm2 4v7h2V9z',
  mirror: 'M12 1a8 8 0 0 1 2 16v3h2v3H8v-3h2v-3A8 8 0 0 1 12 1zm0 3a5 5 0 0 0-5 5h2a3 3 0 0 1 3-3z',
  thorn: 'M12 0l2 6 6-3-3 6 7 3-7 3 3 6-6-3-2 6-2-6-6 3 3-6-7-3 7-3-3-6 6 3z',
  bell: 'M10 1h4v2c4 1 5 5 5 9l2 6H3l2-6c0-4 1-8 5-9zm-1 19h6a3 3 0 0 1-6 0z',
  slash: 'M2 22C5 11 12 4 23 1 17 8 13 15 11 22c0-5 1-9 3-13C9 12 5 16 2 22z',
  skull: 'M12 1c6 0 10 4 10 9 0 4-2 6-4 7v5h-3v-3h-2v3h-2v-3H9v3H6v-5c-2-1-4-3-4-7 0-5 4-9 10-9zM8 9a2 2 0 1 0 0 5 2 2 0 0 0 0-5zm8 0a2 2 0 1 0 0 5 2 2 0 0 0 0-5z',
  coin: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM8 8v8h8V8z',
};
Object.assign(I, {
  spin: 'M12 2a10 10 0 1 1-9 5.600l-2-1L7 3l1 7-2.600-1.300A7 7 0 1 0 12 5z', thrust: 'M1 21L16 6l-5-1L23 1l-4 12-1-5L3 23z', stomp: 'M9 1h6v8h4l-7 7-7-7h4zM1 18h5l2 3h8l2-3h5v3h-4l-2 3H7l-2-3H1z', orb: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  step: 'M12 11C8 8 9 2 12 1c3 1 4 7 0 10zM13 12c1-5 7-6 10-4-1 4-6 6-10 4zM12.500 13c5 0 8 5 6 8-4 0-7-4-6-8zM11.500 13c1 4-2 8-6 8-2-3 1-8 6-8zM11 12C7 14 2 12 1 8c3-2 9-1 10 4z',
  sky: 'M2 6c4-5 10-5 14-2 3-1 6 1 6 4H4c-2 0-2-1-2-2zM11 10h2v7h4l-5 6-5-6h4zM4 11h2v5H4zM18 11h2v5h-2z', mark: 'M3 1l9 8 9-8 2 2-8 9 8 9-2 2-9-8-9 8-2-2 8-9-8-9z', rush: 'M1 5l10 7L1 19l3-7zM8 5l10 7-10 7 3-7zM16 5l7 7-7 7 2-7z',
  petals: 'M12 0c2 4 2 6 0 9-2-3-2-5 0-9zM12 15c2 3 2 5 0 9-2-4-2-6 0-9zM0 12c4-2 6-2 9 0-3 2-5 2-9 0zM15 12c3-2 5-2 9 0-4 2-6 2-9 0zM4 4c4 1 5 3 6 6-3-1-5-2-6-6zM20 4c-1 4-3 5-6 6 1-3 2-5 6-6zM4 20c1-4 3-5 6-6-1 3-2 5-6 6zM20 20c-4-1-5-3-6-6 3 1 5 2 6 6z',
  unbroken: 'M12 22C4 16 1 12 1 8c0-6 8-8 11-2 3-6 11-4 11 2 0 4-3 8-11 14zM13 7l-5 7h3l-1 5 6-8h-3z', shadow: I.clone, walker: I.wind, weak: I.skull, tempo: I.rhythm, stone: I.iron, thief: I.lure });
Object.assign(I, {
  life: 'M12 22C5 16 1 12 1 7.500a5.800 5.800 0 0 1 11-2.500 5.800 5.800 0 0 1 11 2.500C23 12 19 16 12 22z', fury: 'M13 1c1 5 7 7 7 13a8 8 0 0 1-16 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 1-6 3-9z', hide: 'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM10.500 6v4h-4v3h4v4h3v-4h4v-3h-4V6z', head: 'M12 2l9 9-3 3-6-6-6 6-3-3zM12 10l9 9-3 3-6-6-6 6-3-3z',
  none: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 5a7 7 0 0 1 4.300 1.500L6.500 16.300A7 7 0 0 1 12 5zM12 19a7 7 0 0 1-4.300-1.500L17.500 7.700A7 7 0 0 1 12 19z', suit: 'M8 1.500l4 4.500 4-4.500 6.500 4-2.500 8.500-3-1V16H7v-3l-3 1L1.500 5.500zM7 17.500h10l2 5h-6l-1-3-1 3H5z', mask: 'M3 5l5 1.500L12 5l4 1.500L21 5v8c0 5-4 9-9 9s-9-4-9-9zM6 11c1.500 2 3.500 2 4.500 1L6 10zM18 11c-1.500 2-3.500 2-4.500 1L18 10zM8 16l1.500 2.500L11 17l1 1.500L13 17l1.500 1.500L16 16l-4 .8z', cape: 'M8 2h8l1.500 4 4 14-3.500-1.500-2 3.500-2-3-2 3-2-3-2 3-2-3.500L2.500 20l4-14zM9.500 4l-.7 2h6.400l-.7-2z',
  shop: 'M7 8V6a5 5 0 0 1 10 0v2h4l1 14H2L3 8zM9.500 8h5V6a2.500 2.500 0 0 0-5 0z', helm: 'M12 2c5 0 8 4 8 9l3 5h-5l-1 6h-3v-6h-4v6H7l-1-6H1l3-5c0-5 3-9 8-9z', map: 'M2 5l6-3v17l-6 3zM9.500 2l5 3v17l-5-3zM16 5l6-3v17l-6 3z',
  tick: 'M9 20L2 13l3-3 4 4L19 4l3 3z', lock: 'M12 1a6 6 0 0 1 6 6v3h2v13H4V10h2V7a6 6 0 0 1 6-6zm0 3a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3zm-1.500 10v5h3v-5z', ad: 'M2 4h20v16H2zM9 8v8l7-4z', box: 'M4 4h16l2 6v11H2V10zM10 9v5h4V9z', up: 'M12 1l9 10h-5v5H8v-5H3zM8 18h8v4H8z', scroll: 'M4 2h14c3 0 4 2 4 5h-4v11c0 3-1 4-4 4H5c-3 0-4-2-4-5h11v2h2V6c0-1 0-1 1-2H4zM6 8h7v2H6zM6 12h7v2H6z', gold: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM8 8v8h8V8z', sword: 'M20 1l3 3-12 13-3-3zM5 13l6 6-2 2-2-2-4 4-2-2 4-4-2-2z' });
Object.assign(I, {
  blood: 'M12 1c4 6 7 9 7 14a7 7 0 0 1-14 0c0-5 3-8 7-14zM8 14c0 3 2 5 4 5v-2c-1 0-2-1-2-3z', venom: 'M12 1c4 6 7 9 7 14a7 7 0 0 1-14 0c0-5 3-8 7-14zM9 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM10 18v2h4v-2z',
  meteor: 'M9 10a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM13.500 9L23 1l-6.500 11zM8 8.500L14 1l-3 7.500zM17 14l6-4-5.500 7.500z', phoenix: 'M12 2c1 3 2 5 4 6 3 0 5-2 7-5 0 8-3 12-8 13l3 7-6-3-6 3 3-7C4 15 1 11 1 3c2 3 4 5 7 5 2-1 3-3 4-6z',
  echo: 'M2 16C5 8 10 3 18 1 13 6 10 11 8 17 7 13 8 11 9 9 6 11 4 13 2 16zM6 23c3-8 8-13 16-15-5 5-8 10-10 16-1-4 0-6 1-8-3 2-5 4-7 7z',
  ice: I.frost, crit: I.keen, reach: I.thrust, calm: I.slash, fortune: I.coin, quake: I.stomp, wave: I.wind, soul: I.orb, exec: I.skull, ward: I.iron, burst: I.thorn, stars: I.star });
Object.assign(I, { sandals: I.swift, drum: I.rhythm, tornado: I.wind, heaven: I.storm, nine: I.foxes, rainfall: I.star, winter: I.frost, legion: I.clone });
Object.assign(I, {
  gear: 'M9.8 4.1L10.1 1.0L13.9 1.0L14.2 4.1L16.0 4.9L18.5 2.9L21.1 5.5L19.1 8.0L19.9 9.8L23.0 10.1L23.0 13.9L19.9 14.2L19.1 16.0L21.1 18.5L18.5 21.1L16.0 19.1L14.2 19.9L13.9 23.0L10.1 23.0L9.8 19.9L8.0 19.1L5.5 21.1L2.9 18.5L4.9 16.0L4.1 14.2L1.0 13.9L1.0 10.1L4.1 9.8L4.9 8.0L2.9 5.5L5.5 2.9L8.0 4.9zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', pic: 'M2 4h20v16H2zM4.500 6.500v9l5-5 4 4 2.500-2.500 3.500 3.500v-9zM16 7.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3z', cam: 'M2 6h13v12H2zM16.500 10l5.500-4v12l-5.500-4z', screen: 'M2 3h20v14H2zM4.500 5.500v9h15v-9zM8 19h8v2H8zM6.500 7.500h6v2h-6zM6.500 11h3.500v1.800H6.500z',
  hand: 'M7 6h10c4 0 6 5 5 10-1 3-4 3-6 0H8c-2 3-5 3-6 0C1 11 3 6 7 6zM6.200 8.500v2H4.200v2h2v2h2v-2h2v-2h-2v-2zM16 8.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM18.500 11.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z', note: 'M9 3l12-2v15a3.500 3.500 0 1 1-2.500-3.300V6l-7 1.200V18A3.500 3.500 0 1 1 9 14.700z',
  goal: 'M4 1h2.500v22H4zM8 3h13l-4 5 4 5H8z',
  dodge: 'M2 4l8 8-8 8h4.500l8-8-8-8zM10.500 4l8 8-8 8H15l8-8-8-8z', guard: 'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM5.200 17.500L18.800 5.200l1 1.500L6.300 19z' });
export const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${I[id] || I.slash}"/></svg>`;
export const TINT = { fire: '#ff6a2b', wind: '#7fe0c4', storm: '#ffd93b', foxes: '#58b6ff', star: '#cdd6e4', frost: '#8fdcff', clone: '#9a86c9', iron: '#d8a25a', swift: '#9ad66b', keen: '#ff5a5a', rhythm: '#f0a0c8', lure: '#6fe39b', tornado: '#ff8b2b', heaven: '#ffe14d', nine: '#4da3ff', rainfall: '#ffffff', winter: '#bfeaff', legion: '#b79cff' };
