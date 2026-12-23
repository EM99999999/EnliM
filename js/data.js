// All tunable game content lives here. Loaded as a plain script, or by node for tests.
(function (root) {
  // w,d = footprint in tiles. guest = anchor tiles (local coords, front is +y).
  // layer: obj blocks walking, floor and ceil do not.
  const ITEMS = {
    bar:      { name: 'Bar counter', cat: 'Rooms', w: 3, d: 2, cost: 450, lvl: 1, decor: 1, layer: 'obj', zone: 'Bar', guest: [[0, 2], [1, 2], [2, 2]] },
    dance:    { name: 'Dance floor', cat: 'Rooms', w: 3, d: 3, cost: 350, lvl: 1, decor: 2, layer: 'floor', zone: 'Dance floor' },
    dj:       { name: 'DJ booth', cat: 'Rooms', w: 3, d: 2, cost: 600, lvl: 1, decor: 3, layer: 'obj', zone: 'DJ', max: 1 },
    wc:       { name: 'Restroom', cat: 'Rooms', w: 2, d: 2, cost: 300, lvl: 1, decor: 0, layer: 'obj', zone: 'Restroom', guest: [[0, 2], [1, 2]] },
    vip:      { name: 'VIP lounge', cat: 'Rooms', w: 4, d: 4, cost: 3500, lvl: 7, decor: 14, layer: 'floor', zone: 'VIP' },
    sofa:     { name: 'Velvet sofa', cat: 'Decor', w: 2, d: 1, cost: 160, lvl: 1, decor: 3, layer: 'obj', seat: true, guest: [[0, 1], [1, 1]] },
    table:    { name: 'High table', cat: 'Decor', w: 1, d: 1, cost: 60, lvl: 1, decor: 1, layer: 'obj' },
    plant:    { name: 'Palm', cat: 'Decor', w: 1, d: 1, cost: 80, lvl: 1, decor: 2, layer: 'obj' },
    speaker:  { name: 'Speaker stack', cat: 'Decor', w: 1, d: 1, cost: 180, lvl: 2, decor: 3, layer: 'obj' },
    lamp:     { name: 'Glow lamp', cat: 'Decor', w: 1, d: 1, cost: 140, lvl: 2, decor: 3, layer: 'obj' },
    ball:     { name: 'Disco ball', cat: 'Decor', w: 1, d: 1, cost: 400, lvl: 3, decor: 6, layer: 'ceil' },
    neon:     { name: 'Neon heart', cat: 'Decor', w: 2, d: 1, cost: 520, lvl: 4, decor: 8, layer: 'obj' },
    flamingo: { name: 'Flamingo', cat: 'Decor', w: 1, d: 1, cost: 650, lvl: 5, decor: 9, layer: 'obj' },
    aquarium: { name: 'Aquarium', cat: 'Decor', w: 3, d: 1, cost: 1100, lvl: 6, decor: 14, layer: 'obj' },
    tower:    { name: 'Champagne tower', cat: 'Decor', w: 1, d: 1, cost: 1500, lvl: 8, decor: 17, layer: 'obj' },
    statue:   { name: 'Golden statue', cat: 'Decor', w: 2, d: 2, cost: 3000, lvl: 10, decor: 30, layer: 'obj' },
  };
  const SIZES = [
    { n: 10, name: 'Small bar', cap: 14, cost: 0 },
    { n: 13, name: 'Club', cap: 24, cost: 900 },
    { n: 16, name: 'Big club', cap: 38, cost: 3200 },
    { n: 20, name: 'Mega club', cap: 56, cost: 9000 },
  ];
  const DRINKS = [
    { name: 'Beer', price: 9 }, { name: 'Cocktail', price: 14 }, { name: 'Tiki bowl', price: 20 },
    { name: 'Champagne', price: 29 }, { name: 'Bottle service', price: 44 },
  ];
  const UPGRADES = {
    bar:   { name: 'Bar menu', costs: [300, 900, 2400, 6000], text: l => l < 5 ? `Next: ${DRINKS[l].name} at $${DRINKS[l].price}, faster mixing, more storage` : 'Full menu unlocked' },
    sound: { name: 'Sound system', costs: [250, 800, 2200, 5500], text: l => l < 5 ? 'Guests get hyped faster and stay longer' : 'Loudest in town' },
    dance: { name: 'Dance floor lights', costs: [350, 1000, 2600, 6500], text: l => l < 5 ? 'Brighter tiles, more and bigger tips' : 'Fully lit' },
  };
  const ROLES = {
    bartender: { name: 'Bartender', cost: 250, max: 6, text: 'Takes orders from the ticket queue' },
    bouncer:   { name: 'Bouncer', cost: 350, max: 2, text: 'Checks the door faster and removes troublemakers' },
    cleaner:   { name: 'Cleaner', cost: 250, max: 3, text: 'Picks up litter' },
    manager:   { name: 'Manager', cost: 900, max: 1, text: 'Restocks the bar and collects tips for you' },
  };
  const GENRES = ['House', 'Hip-hop', '80s', 'Latin'];
  const TRACKS = [
    { name: 'Four on the floor', genre: 'House', bpm: 126 }, { name: 'Block corner', genre: 'Hip-hop', bpm: 92 },
    { name: 'Neon highway', genre: '80s', bpm: 112 }, { name: 'Calle caliente', genre: 'Latin', bpm: 98 },
  ];
  const STARS = [
    { id: 'elvin', name: 'Elvin Parsley', cost: 400, lvl: 2, fame: 45, genre: '80s', item: 'plant', look: { skin: 1, hair: '#15101a', hs: 'quiff', top: '#ffffff', bot: '#ffffff', acc: 'shades' } },
    { id: 'marilyn', name: 'Marilyn Monrow', cost: 700, lvl: 3, fame: 80, genre: 'Latin', item: 'sofa', look: { skin: 0, hair: '#f6e08d', hs: 'bob', top: '#fff4ea', bot: '#fff4ea', acc: '' } },
    { id: 'googoo', name: 'Lady Googoo', cost: 1200, lvl: 5, fame: 140, genre: 'House', item: 'ball', look: { skin: 0, hair: '#fff2b8', hs: 'long', top: '#3fe0d0', bot: '#e8447a', acc: 'bow' } },
    { id: 'freddie', name: 'Freddie Mercurial', cost: 2000, lvl: 6, fame: 230, genre: '80s', item: 'speaker', look: { skin: 2, hair: '#15101a', hs: 'short', top: '#ffd23f', bot: '#ffffff', acc: 'crown' } },
    { id: 'mick', name: 'Mick Jaguar', cost: 3200, lvl: 8, fame: 360, genre: 'Hip-hop', item: 'neon', look: { skin: 1, hair: '#6b3d22', hs: 'long', top: '#e23a3a', bot: '#1c1420', acc: '' } },
    { id: 'cleo', name: 'Cleo Patrick', cost: 5000, lvl: 10, fame: 560, genre: 'Latin', item: 'statue', look: { skin: 3, hair: '#0d0a12', hs: 'bob', top: '#f3c13a', bot: '#f8f0dc', acc: 'crown' } },
  ];
  const CITIES = [
    { name: 'Lisbon', goal: 700, sky: '#3b1230', wall: '#8c2f4b', price: 1 },
    { name: 'Berlin', goal: 1100, sky: '#10242b', wall: '#2f5d62', price: 1.15 },
    { name: 'Miami', goal: 1700, sky: '#4a1240', wall: '#c8456b', price: 1.3 },
    { name: 'Tokyo', goal: 2500, sky: '#2a0d1a', wall: '#a3202f', price: 1.5 },
    { name: 'New York', goal: 3600, sky: '#1d1512', wall: '#8a4b2c', price: 1.75 },
  ];
  const WALLS = [['House colour', '', 0], ['Teal', '#1f7a78', 200], ['Coral', '#e0584f', 200], ['Gold', '#b9852a', 600], ['Hot pink', '#d23a80', 600]];
  const FLOORS = [['Dark wood', '#4b2a2c', 0], ['Slate', '#3a3f45', 200], ['Terracotta', '#93492f', 200], ['Checker cream', '#cbb79c', 600], ['Emerald', '#1d5b48', 600]];
  const SKINS = ['#f4cdb0', '#e0aa82', '#b97b52', '#8a5637', '#57341f'];
  const HAIRS = ['short', 'long', 'afro', 'mohawk', 'quiff', 'bob', 'bald'];
  const ACCS = ['', 'shades', 'crown', 'hat', 'bow'];
  const COLORS = ['#ff5a5f', '#ffd23f', '#2ec4b6', '#f7f2ea', '#e8447a', '#3b82c4', '#8bc34a', '#ff8c42', '#1c1420', '#9b5a34'];
  const D = { ITEMS, SIZES, DRINKS, UPGRADES, ROLES, GENRES, TRACKS, STARS, CITIES, WALLS, FLOORS, SKINS, HAIRS, ACCS, COLORS, MAX: 20, DOOR_X: 1 };
  if (typeof module !== 'undefined') module.exports = D; else root.D = D;
})(this);
