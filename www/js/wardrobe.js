// Clothes for the samurai: armour, helmets, masks and capes. Every piece fits every samurai and only changes how they look.
// of: comes with that samurai. cost: coins, usd and ads are separate ways to buy; a piece with only ads can only be earned by watching.
// week: sold only in its week, then again a few weeks later.
const suit = (id, n, name, text, x) => ({ id, name, text, pic: 'suit' + n, pics: [`suit${n}-c`, `suit${n}-m`], shells: { 2: ['robe'], 6: ['ragged'], 7: ['coat'] }[n] || [], models: { 2: ['robe'], 6: ['ragged'], 7: ['coat'] }[n] || [], sash: { 1: '#9c1a22', 2: '#8f1a20', 3: '#7d1418', 4: '#e8e6e2', 5: '#dcd8d2', 6: '#8a1016', 7: '#a57a28' }[n], ...x });
// armour with a body of its own instead of the one the others share
const own = (id, body, name, text, x) => ({ id, name, text, body, models: [body], ...(body === 'iron' && { bulk: .06, pin: .1 }), ...x });
// the kimono: hands and legs come from the shared body, plates lie over the silk, and the long sleeves are real cloth
const silk = { models: ['kimono', 'plate', 'suit'], pics: ['suit1-c', 'suit1-m', 'sleeve'], shells: ['plate'], limbs: 'suit1', sleeves: 'sleeve', bulk: .025 };
const helm = (id, crest, dye, name, text, x) => ({ id, name, text, model: 'kabuto', models: ['kabuto'], crest, dye, covers: true, ...x });
const hat = (id, name, text, x) => ({ id, name, text, model: 'kasa', models: ['kasa'], covers: true, ...x });
const menpo = (id, pic, name, text, x) => ({ id, name, text, model: 'menpo', models: ['menpo'], pic: 'mask-' + pic, pics: ['mask-' + pic], ...x });
const mask = (id, model, name, text, x) => ({ id, name, text, model, models: [model], whole: true, ...x });
const cape = (id, n, name, text, x) => ({ id, name, text, pic: 'cape-' + n, pics: ['cape-' + n], w: n === 'tomoe' ? .65 : .53, h: 1.15, shells: { samurai: ['poncho'], tomoe: ['scarf'] }[n] || [], models: { samurai: ['poncho'], tomoe: ['scarf'] }[n] || [], ...x });
const scarf = (id, ribbon, name, text, x) => ({ id, name, text, ribbon, ...x });
const pay = (coins, usd, ads) => ({ cost: { ...(coins && { coins }), ...(usd && { usd }), ...(ads && { ads }) } }), film = ads => ({ cost: { ads }, only: true }), none = (name, text) => ({ id: 'none', name, text, free: true });

export const SLOTS = { suit: 'Armour', helm: 'Helmets', mask: 'Masks', cape: 'Capes' };
export const WEAR = {
  suit: [
    suit('crow', 1, 'Crow Armour', 'Black plates, gold edges, a red sash.', { of: 'ren' }),
    suit('road', 2, 'Wanderer\'s Robe', 'It has slept under every bridge in the country.', { of: 'hayate' }),
    own('crane', 'kimono', 'White Crane', 'Clean sleeves. That is how good the wearer is.', { ...silk, sash: '#b03a5e', of: 'tomoe' }),
    suit('tide', 4, 'Blue Tide', 'Lacquer as dark as the deep sea.', { of: 'kohana' }),
    suit('ruin', 6, 'Ruin', 'What was left after the fire, sewn back together.', { of: 'kage' }),
    own('ember', 'iron', 'Ember General', 'Three men carry it to him every morning.', { sash: '#8f1a16', of: 'daichi' }),
    suit('sun', 7, 'Golden Shogun', 'People kneel before they see who is inside.', { of: 'tenka' }),
    own('windworn', 'wander', 'Windworn Robe', 'One robe, one sword, no address.', { of: 'hayate' }),
    own('shrine', 'miko', 'Shrine Robe', 'White for the living, red for the others.', { ...silk, models: ['miko'], pics: ['sleeve2'], shells: [], limbs: null, sleeves: 'sleeve2', lining: [.40, .02, .025], of: 'kohana' }),
    own('nightwrap', 'shade', 'Night Wraps', 'If you can see it, it is already too late.', { of: 'kage' }),
    own('lion', 'gold', 'Old Lion', 'Forty battles. The gold is only scratched.', { sash: '#7a1a16', bulk: .03, pin: .05, of: 'tenka' }),
    suit('moss', 2, 'Moss Monk', 'Smells of rain and old trees.', { tone: [1.5, 1.6, 1.15], tint: '#dff0d0', sash: '#5d7a34', ...pay(1500, .99, 3) }),
    suit('violet', 4, 'Violet Storm', 'The colour of the sky just before it breaks.', { tone: [0, .22, 3.6], tint: '#8a45ff', sash: '#d9c8f2', ...pay(6000, 1.99, 8) }),
    own('jade', 'iron', 'Jade General', 'Carved, some say, from one single stone.', { tint: '#5fe0a4', tone: [0, 1.1, 1.05], sash: '#1f6b46', ...pay(9000, 2.99, 10) }),
    own('rose', 'kimono', 'Cherry Blossom', 'Worn once a year, when the trees open.', { ...silk, tint: '#ff9dbd', tone: [0, 1.25, 1.05], sash: '#f0a0bc', ...pay(12000, 2.99, 12) }),
    suit('frost', 1, 'First Frost', 'It never warms up. Neither does the wearer.', { tone: [0, .35, 2.5], tint: '#8fc4ff', sash: '#cfe4ff', ...pay(16000, 3.99, 16) }),
    suit('royal', 7, 'Royal Blood', 'Seven kings wore it. Seven kings were buried in it.', { tint: '#ff9a94', tone: [0, 1.25, 1.05], sash: '#8a1016', ...pay(24000, 4.99, 22) }),
    own('gild', 'iron', 'Living Gold', 'So heavy that only the vain can carry it.', { tone: [0, .8, 2.3], tint: '#ffb84a', sash: '#e8b04a', ...pay(60000, 9.99) }),
    suit('abyss', 6, 'Deep Abyss', 'Something down there gave it back.', { tone: [3.0, 1.7, 1.7], sash: '#0f7f86', glow: [0, .5, .55, .05], ...film(20) }),
    suit('thunder', 1, 'Thunder God', 'You can feel your hair stand up.', { tone: [0, 1.5, 1.15], tint: '#fff04a', sash: '#ffd93b', lit: 5, ...film(35) }),
  ],
  helm: [
    none('No helmet', 'Let them see your face.'),
    helm('moon', 'moon', ['#1b1a1d', '#d79a34', '#7d1a1e'], 'Crescent Helmet', 'The moon goes where you go.', { of: 'ren' }),
    hat('straw', 'Old Straw Hat', 'Keeps off the rain, the sun and most questions.', { of: 'hayate' }),
    hat('travel', 'Travel Hat', 'Tilt it down and nobody knows you.', { tone: [0, .8, 1.12], of: 'tomoe' }),
    helm('silver', 'slim', ['#1a2744', '#aeb9cc', '#3c5a96'], 'Silver Horns', 'Thin as a needle and twice as sharp.', { metal: '#e2b45a', of: 'kohana' }),
    helm('wraith', 'horn', ['#1a1718', '#7d7872', '#4d1216'], 'Demon Horns', 'Nobody asks where the horns came from.', { metal: '#8d857b', steel: true, of: 'kage' }),
    helm('flare', 'flare', ['#2b2725', '#c08f45', '#8f1c1e'], 'General\'s Helmet', 'You can see it from the far side of the battle.', { of: 'daichi' }),
    helm('shogun', 'wide', ['#17151a', '#e8ab3e', '#2a2024'], 'Shogun\'s Helmet', 'The whole country bows to this shape.', { of: 'tenka' }),
    { id: 'shadehood', name: 'Shadow Hood', text: 'Nobody has ever described the face under it.', model: 'hood', models: ['hood'], covers: true, of: 'kage' },
    hat('rain', 'Red Rain Hat', 'It was not red when they bought it.', { tint: '#e0483c', tone: [0, 1.1, .8], ...pay(1200, .99, 3) }),
    helm('jadehelm', 'flare', ['#0f4a32', '#e0b050', '#2f8a5c'], 'Jade Helmet', 'Cool to the touch, even in summer.', pay(5000, 1.99, 7)),
    helm('ivory', 'moon', ['#e6ddcf', '#d79a34', '#a3202c'], 'Ivory Moon', 'White, so the enemy knows where to look.', pay(8000, 2.99, 10)),
    helm('dusk', 'slim', ['#3a2160', '#c9b3ff', '#7a4ad0'], 'Dusk Horns', 'Put it on and the evening starts.', { metal: '#c9b3ff', steel: true, ...pay(11000, 2.99, 12) }),
    helm('blood', 'horn', ['#120f12', '#c21f28', '#c21f28'], 'Blood Horns', 'It gets darker every time it is worn.', { metal: '#d8202c', size: 1.12, ...pay(18000, 3.99, 18) }),
    helm('crown', 'wide', ['#d9a23a', '#ffd98a', '#8a1016'], 'Crown of the Sun', 'Too bright to look at, which is the point.', { size: 1.15, ...pay(50000, 8.99) }),
    { id: 'ears', name: 'Fox Ears', text: 'They move when you lie.', bits: 'ears', ...film(6) },
    helm('storm', 'flare', ['#2b2f38', '#ffe14d', '#ffd93b'], 'Storm Helmet', 'Lightning finds it every time.', { metal: '#ffe14d', ...film(18) }),
  ],
  mask: [
    none('No mask', 'Nothing to hide.'),
    menpo('war', 'iron', 'Iron War Mask', 'A moustache for people who cannot grow one.', { of: 'ren' }),
    menpo('cloth', 'cloth', 'Black Cloth', 'For quiet work.', { rough: .95, of: 'tomoe' }),
    menpo('spirit', 'blue', 'Spirit Mask', 'It breathes even when you do not.', { of: 'kohana' }),
    mask('skull', 'skullmask', 'White Skull', 'It is only paint. Probably.', { of: 'kage' }),
    mask('lord', 'onimask', 'Warlord\'s Mask', 'Made to look angry so the general does not have to.', { tone: [0, .55, .5], of: 'daichi' }),
    menpo('gold', 'gold', 'Shogun\'s Mask', 'The mouth never moves. The order is still heard.', { of: 'tenka' }),
    menpo('half', 'half', 'Half Mask', 'The other half is a secret too.', { rough: .95, of: 'kage' }),
    mask('shrinefox', 'foxmask', 'Shrine Fox', 'Worn to one side, so the fox can watch her back.', { whole: false, aside: true, of: 'kohana' }),
    menpo('scarlet', 'cloth', 'Scarlet Cloth', 'The last colour many of them saw.', { rough: .95, tint: '#ff5a4a', tone: [0, 1.2, 2.6], ...pay(800, .99, 2) }),
    mask('oni', 'onimask', 'Red Oni', 'Demons see it and wait their turn.', pay(4000, 1.99, 6)),
    mask('oniblack', 'onimask', 'Black Oni', 'Carved from a tree that was hit by lightning.', { tone: [0, .12, .42], ...pay(7500, 2.99, 9) }),
    mask('kitsune', 'foxmask', 'Fox Mask', 'The fox is always smiling. That is not good news.', pay(10000, 2.99, 11)),
    mask('jadeskull', 'skullmask', 'Jade Skull', 'It glows a little at night.', { tint: '#8affc0', tone: [0, .7, 1.1], ...pay(14000, 3.99, 14) }),
    mask('goldoni', 'onimask', 'Golden Oni', 'Even its teeth are worth more than your horse.', { tone: [.52, .8, 1.9], tint: '#ffc860', ...pay(40000, 7.99) }),
    mask('oniwhite', 'onimask', 'White Oni', 'Only shown to those who are patient.', { tone: [0, .1, 1.9], ...film(10) }),
    mask('nightfox', 'foxmask', 'Night Fox', 'You will not hear it laugh.', { tone: [3.6, 1.1, .3], ...film(24) }),
  ],
  cape: [
    none('No cape', 'Nothing to get caught in a door.'),
    scarf('red', '#a3172a', 'Red Scarf', 'Your master\'s. Do not lose it.', { of: 'ren' }),
    cape('samurai', 'samurai', 'Samurai Cloak', 'One word on the back. It is enough.', { of: 'hayate' }),
    cape('crest', 'tomoe', 'White Crest', 'Three drops of water, chasing each other for ever.', { of: 'tomoe' }),
    scarf('white', '#e9ecf4', 'White Scarf', 'Still clean. Nobody knows how.', { of: 'kohana' }),
    cape('end', 'ruin', 'Cape of Ruin', 'The red word means: the end.', { of: 'kage' }),
    cape('banner', 'bloom', 'War Banner', 'He took it off the pole and never gave it back.', { of: 'daichi', w: .47, drop: .02 }),
    cape('golden', 'gold', 'Golden Hem', 'Dragged through mud, always spotless.', { of: 'tenka' }),
    scarf('nightscarf', '#35124f', 'Night Scarf', 'The last thing they see is a bit of violet.', { of: 'kage' }),
    cape('warlord', 'gold', 'Warlord\'s Fur', 'A wolf\'s winter coat, and his banner above it.', { shells: ['fur'], models: ['fur'], flag: 'flag', pics: ['cape-gold', 'flag'], of: 'tenka' }),
    scarf('black', '#17161b', 'Black Scarf', 'Somebody always recognises it too late.', pay(1000, .99, 3)),
    cape('ghost', 'moon', 'Ghost Banner', 'The army it belonged to is gone.', { w: .47, drop: .02, ...pay(5500, 1.99, 7) }),
    cape('dragon', 'dragon', 'Dragon Banner', 'On windy nights the dragon moves.', { w: .47, drop: .02, ...pay(13000, 2.99, 13) }),
    cape('snowcloak', 'samurai', 'Snow Cloak', 'The same word, in winter.', { tone: [0, .2, 2.6], tint: '#e4efff', ...pay(17000, 3.99, 17) }),
    cape('deepsea', 'gold', 'Deep Sea Hem', 'Woven by someone who had never seen land.', { tone: [3.4, 1.2, 1.25], ...pay(26000, 4.99, 24) }),
    { id: 'tails', name: 'Three Tails', text: 'Sit down carefully.', bits: 'tails', ...film(14) },
    cape('curse', 'ruin', 'Violet Curse', 'Read the word out loud and see what happens.', { tone: [-1.25, 1.3, 1.5], ...film(28) }),
  ],
};
// one special set piece a week, for that week only
export const WEEKLY = [
  ['mask', mask('iceoni', 'onimask', 'Ice Oni', 'It melts if you stop being angry.', { tone: [3.5, .8, 1.5], tint: '#cfeaff', cost: { usd: 4.99, ads: 15 } })],
  ['suit', suit('moonlit', 4, 'Moonlit Armour', 'You can only find it when the moon is full.', { tone: [0, .12, 3.3], tint: '#eef2ff', sash: '#f4f6ff', cost: { usd: 5.99, ads: 18 } })],
  ['cape', cape('fire', 'gold', 'Burning Hem', 'Warm. A little too warm.', { tone: [-.55, 1.5, 1.35], tint: '#ffb48a', cost: { usd: 4.99, ads: 15 } })],
  ['helm', helm('comet', 'wide', ['#0d2a4a', '#7fe0ff', '#1f8fd0'], 'Comet Helmet', 'It fell. Someone caught it.', { metal: '#8fe6ff', steel: true, size: 1.12, cost: { usd: 4.99, ads: 15 } })],
];
const WEEK = 7 * 864e5, START = Date.UTC(2026, 11, 21); // a Monday
export const weekly = (now = Date.now()) => { const n = Math.floor((now - START) / WEEK), [slot, item] = WEEKLY[((n % WEEKLY.length) + WEEKLY.length) % WEEKLY.length]; return { slot, item, left: START + (n + 1) * WEEK - now }; };
for (const [slot, item] of WEEKLY) { item.week = true; WEAR[slot].push(item); }
export const wearOf = (slot, id) => WEAR[slot].find(x => x.id === id) || WEAR[slot][0];
