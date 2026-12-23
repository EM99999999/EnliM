// All the content and balance numbers live here. Tune the game from this file.

export const HERO = { hp: 100, speed: 6.2, dmg: 12, crit: .06, critX: 1.8, pickup: 2.6, focus: 42 };
export const RUN_SECONDS = 270;          // the boss arrives at this time
export let ARENA = 40; export const setArena = r => { ARENA = r; }; // every map sets its own size

export const DIFFS = [
  { id: 'ronin', name: 'Ronin', hp: 1, dmg: 1, spd: 1, count: 1, coins: 1, note: 'Learn the blade' },
  { id: 'samurai', name: 'Samurai', hp: 1.9, dmg: 1.5, spd: 1.06, count: 1.15, coins: 2, note: 'Stronger elites' },
  { id: 'oni', name: 'Oni', hp: 3.3, dmg: 2.1, spd: 1.12, count: 1.3, coins: 3.5, note: 'Elites hunt in pairs' },
  { id: 'shogun', name: 'Shogun', hp: 5.6, dmg: 2.8, spd: 1.18, count: 1.45, coins: 6, note: 'The boss gains a third phase' },
];

// w: enemy weights, from: seconds before that enemy starts to appear
export const STAGES = [
  { id: 'bamboo', name: 'Bamboo Forest', mult: 1, size: 38, pay: 1, boss: 'fox',
    look: { sky: '#f2cf96', sky2: '#6f9c9a', fog: '#a9b89a', thick: .016, amb: '#5c7068', light: '#ffdca6', sunI: 3.7, hemi: ['#b8d4c4', '#3e4a2c', 1.1], rim: '#9db58a', g1: '#2a2717', g2: '#38451f', stone: '#4a4d42', crack: '#000', paved: .05, wet: 0, glow: 0, grass: [3600, '#1b3416', '#6f9238', .74], shaft: .1, sun: '#ff5a3a', sunK: 1.1, hill: '#6a8a7c', tint: '#ffe9c8', lamp: 0, weather: 'leaf', wcol: '#b32418' },
    foes: { bandit: [10, 0], fox: [5, 35], archer: [3, 75], oni: [1.1, 130], guard: [4, 60], hound: [3, 130] },
    story: ['The road out of the ruins runs through bamboo.', 'Bandits serve a new master here. She has nine tails, and she wears your clan\'s seal around her neck.'],
    after: 'The first piece of the seal is yours. The fox laughed as she fell. "Ask your master who opened the gate."' },
  { id: 'temple', name: 'Haunted Temple', mult: 2.4, size: 46, pay: 2, cost: { coins: 3000, usd: 1.99, ads: 8 }, boss: 'spider',
    look: { sky: '#31456e', sky2: '#0c1328', fog: '#1d2a45', thick: .022, amb: '#26375c', light: '#a8c6ff', sunI: 2.6, hemi: ['#6f8cc8', '#1b2436', 1.15], rim: '#7fa4ff', g1: '#262e36', g2: '#33453f', stone: '#5c6a7e', crack: '#000', paved: .3, wet: 1, glow: 0, grass: [1300, '#16302c', '#5d8a78', .6], shaft: .05, sun: '#eef2ff', sunK: 2.2, hill: '#16213c', tint: '#a9c0ff', lamp: 11, weather: 'rain', wcol: '#b9cdf0' },
    foes: { ghost: [9, 0], bandit: [4, 0], lantern: [3, 45], guard: [4, 60], archer: [2.5, 80], reaper: [3, 110], oni: [1.1, 140], lich: [.8, 160] },
    story: ['It has rained on this temple for eleven years.', 'The monks still pray at night. None of them are alive. Something with eight legs is listening.'],
    after: 'Inside the web you find a letter in your master\'s hand. It thanks the Spider Queen for her patience.' },
  { id: 'snow', name: 'Snow Pass', mult: 3.3, size: 54, pay: 3, cost: { coins: 12000, usd: 3.99, ads: 20 }, boss: 'skeleton',
    look: { sky: '#ffd3b8', sky2: '#7f9fc8', fog: '#bccde2', thick: .018, amb: '#8aa3c4', light: '#ffd9b4', sunI: 2.9, hemi: ['#9dbdee', '#6f80a4', .85], rim: '#a9c8f0', g1: '#8fa3c2', g2: '#c3cfe2', stone: '#67748a', crack: '#000', paved: .02, wet: 0, glow: 0, grass: [260, '#8f93c4', '#c4c6ff', .42], shaft: .05, sun: '#ff7a5a', sunK: 1.5, hill: '#8ea6c6', tint: '#dbe6ff', lamp: 0, exp: .86, weather: 'snow', wcol: '#ffffff' },
    foes: { archer: [4, 0], fox: [6, 0], guard: [6, 0], ghost: [3, 40], hound: [4, 60], were: [1.5, 80], oni: [1.2, 100], reaper: [2.5, 140], lich: [.9, 170] },
    story: ['Your clan marched into this pass to hold the gate.', 'They are still here, under the snow. Someone has put their bones back together as one.'],
    after: 'Three pieces. Your clan can rest. Only the castle is left, and the man who taught you to hold a sword.' },
  { id: 'castle', name: 'Burning Castle', mult: 5.4, size: 64, pay: 5, cost: { coins: 40000, usd: 6.99, ads: 36 }, boss: 'shogun',
    look: { sky: '#8a3420', sky2: '#170c18', fog: '#2a1a24', thick: .019, amb: '#3c3a52', light: '#ffd2aa', sunI: 2.5, hemi: ['#8f9ccc', '#2a2028', 1.15], rim: '#e07a4a', g1: '#1f1b20', g2: '#332d32', stone: '#4c474f', crack: '#ff4a10', paved: .2, wet: 0, glow: 1, grass: [700, '#1c1210', '#7a3a1c', .5], shaft: .05, sun: '#ff8a2a', sunK: 2.4, hill: '#260c0c', tint: '#ffe6da', lamp: 7, weather: 'ember', wcol: '#ff7a24' },
    foes: { guard: [7, 0], hound: [5, 0], oni: [2, 0], lantern: [4, 20], archer: [3, 0], reaper: [4, 50], were: [1.6, 90], lich: [1.1, 110], captain: [1.1, 140] },
    story: ['The castle has burned since the night the gate opened.', 'Your master waits inside in a demon\'s armour. He kept your place at the table.'],
    after: 'The rusty blade turns once in the lock, and the gate closes. It was never a sword. It was always the key.' },
];
export const PROLOGUE = ['For three hundred years your clan guarded a gate.', 'Last night someone opened it from the inside.', 'You wake in the ash with no lord, no brothers, and your master\'s rusty sword.', 'Four demon lords hold the four pieces of the seal. Go and take them back.'];

export const FOES = {
  bandit:  { hp: 16, spd: 2.7, dmg: 8, r: .5, xp: 1, size: 1 },
  fox:     { hp: 11, spd: 4.4, dmg: 7, r: .5, xp: 1, size: 1 },
  archer:  { hp: 14, spd: 2.4, dmg: 9, r: .5, xp: 2, size: 1 },
  ghost:   { hp: 24, spd: 2.3, dmg: 10, r: .55, xp: 2, size: 1.05 },
  lantern: { hp: 18, spd: 3.3, dmg: 20, r: .55, xp: 2, size: 1 },
  oni:     { hp: 95, spd: 1.9, dmg: 18, r: 1, xp: 7, size: 1.55 },
  // stronger ones. as: whose habits they share
  guard:   { as: 'bandit', hp: 32, spd: 2.6, dmg: 12, r: .52, xp: 2, size: 1.06 },
  hound:   { as: 'fox', hp: 22, spd: 4.8, dmg: 11, r: .55, xp: 2, size: 1.05 },
  reaper:  { as: 'ghost', hp: 44, spd: 2.6, dmg: 15, r: .6, xp: 3, size: 1.02 },
  lich:    { as: 'archer', hp: 70, spd: 1.8, dmg: 13, r: .6, xp: 6, size: 1.1, bolts: 3 },
  were:    { as: 'oni', hp: 120, spd: 3, dmg: 20, r: .85, xp: 8, size: 1.25 },
  captain: { as: 'oni', hp: 150, spd: 2.5, dmg: 22, r: .75, xp: 10, size: 1.2 },
};
// what leads a pack: the bigger enemy that hunts you every minute
export const CHIEFS = { bandit: 'captain', guard: 'captain', archer: 'captain', fox: 'were', hound: 'were', ghost: 'reaper', lantern: 'lich' };
export const BOSSES = {
  fox:      { name: 'Tamako', title: 'The Nine-Tailed Fox', hp: 19000, r: 1.7, spd: 4.6, moves: ['charge', 'fan', 'slam', 'rain'], minion: 'fox', part: 'tail' },
  spider:   { name: 'Orihime', title: 'The Spider Queen', hp: 21500, r: 2, spd: 3.4, moves: ['ring', 'summon', 'charge', 'rain'], minion: 'lantern', part: 'leg' },
  skeleton: { name: 'Gasha', title: 'The Clan of Bones', hp: 24000, r: 2.2, spd: 2.6, moves: ['sweep', 'slam', 'rain', 'summon', 'ring'], minion: 'ghost', part: 'rib' },
  shogun:   { name: 'Master Kuro', title: 'The Demon Shogun', hp: 27000, r: 1.5, spd: 4.4, moves: ['charge', 'cross', 'fan', 'slam', 'ring'], minion: 'oni', part: 'armour' },
};

// The samurai, cheapest first. str multiplies damage and (partly) health. cost: coins, real money, or ads watched. hp, spd and dmg multiply the HERO numbers. body, tone and bits are how they look; cloth is the scarf.
export const HEROES = [
  { id: 'ren', name: 'Ren', title: 'The Last Blade', role: 'Fighter', ease: 'Easy to play', str: 1, col: '#ff4a3c', cloth: '#a3172a', body: 'samurai', hp: 1.12, spd: 1, dmg: 1,
    pas: { k: 'unbroken', name: 'Unbroken', text: 'The lower your health, the harder you hit. Up to 60% more damage' },
    skill: { k: 'spin', name: 'Crimson Wheel', cd: 9, text: 'Spin for 2.5 seconds, cutting everything around you and taking half damage' },
    ult: { k: 'cuts', name: 'Thousand Cuts', cd: 38, text: 'Everything near you is cut again and again' } },
  { id: 'hayate', name: 'Hayate', title: 'The Wandering Wind', role: 'Duelist', ease: 'Hard to master', str: 1.12, cost: { coins: 2500, usd: 1.99, ads: 6 }, col: '#6fd8ff', cloth: '#1f8fd0', body: 'hayate', bright: .78, hp: .95, spd: 1.06, dmg: 1, crit: .1,
    pas: { k: 'walker', name: 'Wind Walker', text: 'Running builds a wind shield that blocks one hit. +10% critical chance' },
    skill: { k: 'thrust', name: 'Gale Thrust', cd: 3.5, text: 'Stab through a line. Every third thrust throws a whirlwind that lifts enemies off the ground' },
    ult: { k: 'sky', name: 'Falling Sky', cd: 36, text: 'Leap into the thickest crowd, lift everyone and cut them apart in the air' } },
  { id: 'tomoe', name: 'Tomoe', title: 'The Petal Dancer', role: 'Dancer', ease: 'Takes some practice', str: 1.26, cost: { coins: 7000, usd: 2.99, ads: 12 }, col: '#ff9fc4', cloth: '#e0608f', body: 'tomoe', bright: 1.15, hp: 1, spd: 1.03, dmg: .95,
    pas: { k: 'tempo', name: 'Rising Rhythm', text: 'Every cut that lands makes you attack 7% faster, up to 8 times' },
    skill: { k: 'step', name: 'Blossom Step', cd: 6, text: 'Dash through an enemy. If it falls, you can dash again at once' },
    ult: { k: 'petals', name: 'Storm of Petals', cd: 36, text: 'For 6 seconds razor petals circle you, cutting and slowing everything inside' } },
  { id: 'kohana', name: 'Kohana', title: 'The Fox Witch', role: 'Mage', ease: 'Takes some practice', str: 1.42, cost: { coins: 16000, usd: 4.99, ads: 20 }, col: '#6fb4ff', cloth: '#f2f4ff', body: 'kohana', bright: .85, bits: 'fox', hp: .85, spd: 1.05, dmg: .95,
    pas: { k: 'thief', name: 'Soul Thief', text: 'Every 15 enemies you cut down heal 5% of your health' },
    skill: { k: 'orb', name: 'Soul Orb', cd: 4.5, text: 'Throw a spirit orb that flies out and comes back, burning everything both ways' },
    ult: { k: 'rush', name: 'Spirit Rush', cd: 38, text: 'Dash up to 3 times. Each dash sends foxfire at the 6 nearest enemies' } },
  { id: 'kage', name: 'Kage', title: 'The Second Shadow', role: 'Assassin', ease: 'Hard to master', str: 1.62, cost: { coins: 35000, usd: 7.99, ads: 32 }, col: '#b48cff', cloth: '#5a2f9c', body: 'kage', bright: 1.75, hp: .9, spd: 1.05, dmg: 1.05,
    pas: { k: 'weak', name: 'Weak Point', text: '40% more damage to enemies below 40% health' },
    skill: { k: 'shadow', name: 'Living Shadow', cd: 10, text: 'Send out a shadow that fights for 6 seconds. Press again to trade places with it' },
    ult: { k: 'mark', name: 'Final Mark', cd: 34, text: 'Mark the 8 strongest enemies nearby. After 3 seconds the marks burst, harder for every hit you landed' } },
  { id: 'daichi', name: 'Daichi', title: 'The Iron Mountain', role: 'Tank', ease: 'Easy to play', str: 1.9, cost: { coins: 75000, usd: 12.99, ads: 50 }, col: '#ffc85a', cloth: '#c98a22', body: 'daichi', bright: 1.25, size: 1.04, hp: 1.4, spd: .92, dmg: .95,
    pas: { k: 'stone', name: 'Stone Skin', text: 'A shield worth 20% of your health. It grows back when nothing hits you for 6 seconds' },
    skill: { k: 'stomp', name: 'Mountain Breaker', cd: 8, text: 'Slam the ground. Throws enemies into the air and repairs half your shield' },
    ult: { k: 'dragon', name: 'Sleeping Dragon', cd: 34, text: 'Wake a dragon of ink that tears across the battlefield' } },
];
export const ULT_LEVEL = 6;
// Chests. coins: always inside. rolls: how many prizes on top, each drawn with these chances (they add up to 100 and are shown to the player).
// scroll counts as that many ads towards the next samurai. sure: at least one new sword
export const CHESTS = [
  { id: 'bronze', name: 'Bronze chest', col: '#e09a5a', daily: true, cost: { coins: 500 }, coins: [150, 350], rolls: 1, odds: { gold: 55, up: 25, scroll: 17, sword: 3 }, scroll: 1 },
  { id: 'silver', name: 'Silver chest', col: '#c4d4ee', cost: { ads: 3, coins: 1500 }, coins: [400, 800], rolls: 2, odds: { gold: 36, up: 34, scroll: 24, sword: 6 }, scroll: 1 },
  { id: 'gold', name: 'Gold chest', col: '#ffc93a', cost: { coins: 5000, usd: 1.99 }, coins: [1500, 2800], rolls: 3, odds: { gold: 22, up: 34, scroll: 30, sword: 14 }, scroll: 2 },
  { id: 'jade', name: 'Jade chest', col: '#3fe0a4', cost: { coins: 14000, usd: 4.99 }, coins: [4500, 7500], rolls: 4, odds: { gold: 14, up: 32, scroll: 32, sword: 22 }, scroll: 4 },
  { id: 'vip', name: 'VIP chest', col: '#c07bff', cost: { usd: 9.99 }, coins: [12000, 18000], rolls: 6, odds: { gold: 10, up: 28, scroll: 32, sword: 30 }, scroll: 6, sure: true },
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
  chain:  { name: 'Chain sickle', arc: 360, range: 3.8, every: .8, dmg: .95, kb: 3, text: 'Cuts everything around you' },
};
// get: how it unlocks. pas: special ability
export const SWORDS = [
  { id: 'rusty', name: 'Rusty Katana', style: 'katana', pow: .82, col: '#a0714f', get: { t: 'start' }, text: 'Chipped, slow and a little sad. It hums near the gate.' },
  { id: 'ash', name: 'Ash Willow', style: 'katana', cost: { coins: 500, usd: 0.99, ads: 2 }, pow: 1.05, col: '#e9eef2', pas: 'crit', get: { t: 'level', n: 2 }, text: '+12% critical chance.' },
  { id: 'crows', name: 'Twin Crows', style: 'twin', cost: { coins: 900, usd: 0.99, ads: 4 }, pow: 1.05, col: '#8f9bb8', get: { t: 'level', n: 4 }, text: 'Two short blades that never stop.' },
  { id: 'cleaver', name: 'Mountain Cleaver', style: 'nodachi', cost: { coins: 1200, usd: 0.99, ads: 5 }, pow: 1.1, col: '#cfd6cf', get: { t: 'clear', s: 0, d: 0 }, text: 'Longer than its owner is tall.' },
  { id: 'reed', name: 'Reed Piercer', style: 'spear', cost: { coins: 700, usd: 0.99, ads: 3 }, pow: 1.08, col: '#a9cf9a', get: { t: 'coins', n: 700 }, text: 'Finds the gap in a whole row of armour.' },
  { id: 'moon', name: 'Chain Moon', style: 'chain', cost: { coins: 2000, usd: 1.99, ads: 7 }, pow: 1.12, col: '#f2dfa0', get: { t: 'kills', n: 1500 }, text: 'A sickle on a chain. Nobody gets close.' },
  { id: 'lily', name: 'Blood Lily', style: 'katana', cost: { coins: 1600, usd: 1.99, ads: 6 }, pow: 1.15, col: '#e0243a', pas: 'blood', get: { t: 'coins', n: 1600 }, text: 'Heals you on every hit, but lowers max health by 20%.' },
  { id: 'storm', name: 'Thunder Tooth', style: 'twin', cost: { coins: 3000, usd: 1.99, ads: 8 }, pow: 1.2, col: '#ffe14d', pas: 'storm', get: { t: 'clear', s: 1, d: 0 }, text: 'Every 4th attack chains lightning.' },
  { id: 'ember', name: 'Ember Fang', style: 'nodachi', cost: { coins: 4000, usd: 2.99, ads: 10 }, pow: 1.22, col: '#ff7a2a', pas: 'fire', get: { t: 'hunt', n: 2 }, text: 'Everything it touches keeps burning.' },
  { id: 'frost', name: 'Frost Petal', style: 'spear', cost: { coins: 7000, usd: 3.99, ads: 16 }, pow: 1.28, col: '#8fdcff', pas: 'ice', get: { t: 'clear', s: 2, d: 0 }, text: 'Slows, and sometimes freezes.' },
  { id: 'soul', name: 'Soul Drinker', style: 'chain', cost: { coins: 5500, usd: 2.99, ads: 13 }, pow: 1.25, col: '#b06cff', pas: 'soul', get: { t: 'total', n: 20000 }, text: 'Gains 1% damage for every 24 kills in a run.' },
  { id: 'dawn', name: 'Last Dawn', style: 'katana', cost: { coins: 15000, usd: 5.99, ads: 25 }, pow: 1.45, col: '#ffcf5a', pas: 'fire', get: { t: 'clear', s: 3, d: 0 }, text: 'Taken from your master. It still burns.' },
  { id: 'mirror', name: 'Still Water', style: 'chain', pow: 1.35, col: '#5fe0c8', pas: 'ice', get: { t: 'secret' }, text: 'A blade that only showed itself to a mirror.' },
];
export const AWAKE = { name: 'Gatekeeper', pow: 1.6, col: '#ff3b3b', text: 'The rust was a seal. Now it remembers what it is.' };
export const SWORD_MAX = 10;
export const upCost = lv => Math.round(70 * 1.42 ** (lv - 1) / 5) * 5;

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
  shop: 'M7 8V6a5 5 0 0 1 10 0v2h4l1 14H2L3 8zM9.500 8h5V6a2.500 2.500 0 0 0-5 0z', helm: 'M12 2c5 0 8 4 8 9l3 5h-5l-1 6h-3v-6h-4v6H7l-1-6H1l3-5c0-5 3-9 8-9z', map: 'M2 5l6-3v17l-6 3zM9.500 2l5 3v17l-5-3zM16 5l6-3v17l-6 3z',
  tick: 'M9 20L2 13l3-3 4 4L19 4l3 3z', lock: 'M12 1a6 6 0 0 1 6 6v3h2v13H4V10h2V7a6 6 0 0 1 6-6zm0 3a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3zm-1.500 10v5h3v-5z', ad: 'M2 4h20v16H2zM9 8v8l7-4z', box: 'M4 4h16l2 6v11H2V10zM10 9v5h4V9z', up: 'M12 1l9 10h-5v5H8v-5H3zM8 18h8v4H8z', scroll: 'M4 2h14c3 0 4 2 4 5h-4v11c0 3-1 4-4 4H5c-3 0-4-2-4-5h11v2h2V6c0-1 0-1 1-2H4zM6 8h7v2H6zM6 12h7v2H6z', gold: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM8 8v8h8V8z', sword: 'M20 1l3 3-12 13-3-3zM5 13l6 6-2 2-2-2-4 4-2-2 4-4-2-2z' });
Object.assign(I, { sandals: I.swift, drum: I.rhythm, tornado: I.wind, heaven: I.storm, nine: I.foxes, rainfall: I.star, winter: I.frost, legion: I.clone });
export const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${I[id] || I.slash}"/></svg>`;
export const TINT = { fire: '#ff6a2b', wind: '#7fe0c4', storm: '#ffd93b', foxes: '#58b6ff', star: '#cdd6e4', frost: '#8fdcff', clone: '#9a86c9', iron: '#d8a25a', swift: '#9ad66b', keen: '#ff5a5a', rhythm: '#f0a0c8', lure: '#6fe39b', tornado: '#ff8b2b', heaven: '#ffe14d', nine: '#4da3ff', rainfall: '#ffffff', winter: '#bfeaff', legion: '#b79cff' };
