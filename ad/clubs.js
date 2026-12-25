// Clubs built for the film. Every one follows the game's own rules, so a player can build each of them.
// items: [model, x, y, quarter turns, { c: colour, g: glow, v: design, t: words }]
(function (root) {
  const pour = [{ role: 'bartender', skillLevel: 4 }, { role: 'bartender', skillLevel: 4 }], busy = [...pour, { role: 'bartender', skillLevel: 4 }, { role: 'bartender', skillLevel: 4 }, { role: 'bouncer', skillLevel: 3 }];
  const owner = { skin: 1, hair: '#24160f', hs: 'slick', fit: 'jacket', top: '#121116', bot: '#121116', acc: '' };
  const ring = (l, id, n) => l.map(([x, y, r = 0, o]) => [id, x, y, r, o || n]);

  const CLUBS = {
    // ---------- night one: what every player starts with ----------
    first: {
      name: 'Nightclub District', city: 4, room: 0, seed: 11, avatar: owner, staff: [{ role: 'bartender', skillLevel: 1 }],
      style: { wall: ['concrete'], panel: ['none'], line: ['none'], floor: ['concrete'], light: ['own', '#8fa3c8', '#5a6a90'], show: ['drift'], sign: ['neon'], door: ['steel'], path: ['plain'], team: ['house'], haze: 1, mood: 0, laser: 0 },
      items: [['bar', 0, 2, 3], ['table_barrel', 4, 3], ['sofa_pallet', 5, 0], ['plant_fern', 0, 0], ['w_poster', 2, 0]],
    },
    // ---------- a week later ----------
    week: {
      name: 'Nightclub District', city: 4, room: 1, seed: 12, avatar: owner, staff: pour, fame: 200,
      style: { wall: ['brick'], panel: ['oak'], line: ['bulbs'], floor: ['oak'], light: ['own', '#ff9a3a', '#ff4a6a'], show: ['drift'], sign: ['neon'], door: ['marquee'], path: ['plain'], team: ['black'], haze: 2, mood: 1, laser: 0 },
      items: [
        ['bar_cocktail', 0, 3, 3], ['dj_vinyl', 5, 0], ['dance_wood', 4, 4], ['w_neon', 2, 0, 0, { v: 1 }], ['w_records', 9, 0], ['sofa', 9, 0], ['table', 9, 3], ['plant', 0, 0], ['plant', 12, 0], ['speaker', 4, 0], ['speaker', 8, 0], ['c_lantern', 3, 3], ['c_lantern', 7, 5], ['sofa', 0, 8, 3], ['plant_snake', 0, 10], ['table', 2, 9], ['w_art', 0, 7, 3, { v: 0 }],
      ],
    },
    // ---------- a month later ----------
    month: {
      name: 'Nightclub District', city: 4, room: 2, seed: 13, avatar: owner, staff: busy, fame: 900,
      style: { wall: ['velvet', '#8c1230'], panel: ['books'], line: ['tubes'], floor: ['resin'], light: ['own', '#ff2f5a', '#7a3dff'], show: ['sweep'], sign: ['neon'], door: ['marquee'], path: ['lit'], team: ['waist'], haze: 2, mood: 1, laser: 1 },
      items: [
        ['bar_champagne', 0, 3, 3], ['dj_arch', 6, 0], ['speaker_line', 5, 0], ['speaker_line', 9, 0], ['dance_led', 5, 4], ['dance_led', 8, 4], ['dance_led', 5, 7], ['dance_led', 8, 7], ['c_balls', 7, 5], ['vip_rope', 12, 0], ['neon', 2, 0], ['plant_monstera', 0, 0], ['sofa_low', 0, 8, 3], ['table_led', 3, 9], ['table_led', 12, 6], ['w_wings', 0, 8, 3],
        ['c_rings', 2, 4], ['plant_monstera', 0, 12], ['sofa_corner', 11, 0], ['lamp', 4, 0], ['lamp', 10, 0],
      ].filter(i => i[0] !== 'sofa_corner'),
    },
    // ---------- night one hundred: the mega club ----------
    hero: {
      name: 'Nightclub District', city: 4, room: 3, seed: 7, avatar: owner, staff: busy, fame: 3000,
      style: { wall: ['velvet', '#5a0f3c'], panel: ['brass'], line: ['crown'], floor: ['marble'], light: ['own', '#ff1f6a', '#6a2dff'], show: ['sweep'], sign: ['neon'], door: ['palace'], path: ['stars'], team: ['suits', '#121116'], haze: 2, mood: 1, laser: 2 },
      items: [
        ['dj_phoenix', 7, 0], ['speaker_wall', 4, 0], ['speaker_wall', 12, 0], ['dance_galaxy', 5, 4], ['dance_galaxy', 10, 4],
        ['bar_champagne', 0, 3, 3], ['bar_jade', 0, 8, 3], ['vip_royal', 16, 0], ['vip_yacht', 15, 12, 1], ['c_orbs', 5, 4], ['c_orbs', 10, 4], ['c_crystal', 2, 9], ['c_crystal', 16, 7],
        ['table_crystal', 4, 11], ['table_fizz', 7, 11], ['plant_blossom', 0, 0], ['plant_blossom', 15, 0], ['d_gem', 0, 14], ['sofa_shell', 0, 15, 3], ['sofa_cloud', 5, 17, 2], ['statue', 17, 5],
        ['flamingo', 3, 0], ['flamingo', 16, 10], ['w_wings', 0, 15, 3],
      ],
    },
    // ---------- six ways to play ----------
    neon: {
      name: 'ネオン', city: 3, room: 2, seed: 21, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['hex'], panel: ['ribs'], line: ['zigzag'], floor: ['grid'], light: ['own', '#ff2bd0', '#12d8ff'], show: ['burst'], sign: ['tech'], door: ['lantern'], path: ['lit'], team: ['leather'], haze: 2, mood: 1, laser: 2 },
      items: [
        ['dj_prism', 6, 0], ['speaker_line', 5, 0], ['speaker_line', 9, 0], ['dance_led', 5, 4], ['dance_led', 8, 4], ['dance_led', 5, 7], ['dance_led', 8, 7], ['bar_aqua', 0, 3, 3],
        ['g_arcade', 11, 0], ['g_arcade', 12, 0], ['g_arcade', 13, 0], ['g_claw', 14, 0], ['g_pinball', 10, 0], ['g_dance', 13, 4, 1], ['g_claw', 0, 0], ['d_vend', 1, 0], ['w_dragon', 0, 8, 3], ['w_screen', 1, 0], ['w_neon', 11, 0, 0, { v: 4 }], ['w_neon', 13, 0, 0, { v: 5 }],
        ['c_grid', 6, 5], ['table_led', 3, 9], ['table_led', 11, 9], ['table_led', 3, 12], ['plant_cactus', 0, 12], ['d_robot', 12, 6], ['d_helix', 0, 8], ['sofa_low', 0, 9, 3], ['neon', 13, 11, 1],
      ],
    },
    ice: {
      name: 'Glacier', city: 1, room: 2, seed: 33, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['mosaic'], panel: ['glass'], line: ['diamonds'], floor: ['white', '#4a5a78'], light: ['own', '#8fd0ff', '#2f6bff'], show: ['circle'], sign: ['script'], door: ['mirror'], path: ['plain', '#1c2c4c', '#7fa8e8'], team: ['suits', '#c9d6ea'], haze: 2, mood: 1, laser: 0 },
      items: [
        ['bar_ice', 0, 2, 3], ['dj_halo', 5, 0], ['dance_water', 5, 4], ['c_crystal', 6, 5], ['vip_igloo', 11, 0], ['d_swan', 3, 0], ['d_swan', 9, 0], ['plant_willow', 0, 7], ['plant_willow', 13, 6], ['sofa_cloud', 0, 10, 3], ['d_gem', 10, 5], ['d_gem', 3, 4],
        ['table_crystal', 4, 10], ['table_crystal', 9, 10], ['c_crystal', 1, 6], ['d_fountain', 11, 10], ['w_water', 0, 0], ['c_rings', 10, 5],
      ],
    },
    disco: {
      name: 'Boogie', city: 2, room: 2, seed: 45, avatar: owner, staff: busy, fame: 2000, track: 2,
      style: { wall: ['curtain', '#7a3a0a'], panel: ['glass'], line: ['bulbs'], floor: ['checker'], light: ['own', '#ff9a1f', '#ff2f6a'], show: ['rainbow'], sign: ['block'], door: ['marquee'], path: ['checker'], team: ['sequin'], haze: 2, mood: 1, laser: 0 },
      items: [
        ['dj_vinyl', 6, 0], ['speaker_horn', 5, 0], ['speaker_horn', 9, 0], ['dance_disco', 5, 4], ['dance_disco', 8, 4], ['dance_disco', 5, 7], ['dance_disco', 8, 7], ['c_balls', 7, 6], ['ball', 4, 3], ['ball', 11, 3], ['ball', 3, 8],
        ['bar_diner', 0, 3, 3], ['g_juke', 0, 7, 3], ['d_letters', 11, 0, 0, { t: 'DISCO' }], ['sofa_lips', 0, 9, 3], ['sofa_lips', 0, 12, 3], ['table_record', 3, 10], ['table_record', 12, 9], ['w_records', 11, 0], ['w_mirror', 3, 0, 0, { v: 2 }], ['c_vinyl', 1, 9], ['d_lava', 14, 0], ['d_lava', 0, 0], ['g_dance', 13, 5, 1], ['sofa_shell', 12, 12, 1],
      ],
    },
    jungle: {
      name: 'Tigre', city: 2, room: 2, seed: 58, avatar: owner, staff: busy, fame: 2000, track: 3,
      style: { wall: ['moss'], panel: ['stone'], line: ['none'], floor: ['herring'], light: ['own', '#1fe07a', '#ff9a2e'], show: ['drift'], sign: ['marker'], door: ['jungle'], path: ['plain', '#14502c'], team: ['shirts', '#23502a'], haze: 2, mood: 1, laser: 0 },
      items: [
        ['bar_tiki', 0, 2, 3], ['bar_tiki', 0, 5, 3], ['dj_boom', 6, 0], ['dance_wood', 5, 4], ['dance_wood', 5, 7], ['vip_tent', 12, 0], ['plant_monstera', 4, 0], ['plant_monstera', 10, 0], ['plant_monstera', 0, 0], ['plant_monstera', 0, 8], ['plant', 11, 0], ['plant', 3, 0],
        ['c_garden', 5, 5], ['c_garden', 8, 8, 0, { v: 1 }], ['c_lantern', 2, 4], ['c_lantern', 10, 3], ['c_lantern', 3, 10], ['d_fire', 11, 8], ['sofa_swing', 0, 9, 3], ['sofa_swing', 0, 12, 3], ['plant_bamboo', 14, 4, 1], ['plant_lotus', 13, 11], ['w_moss', 1, 0], ['table_fire', 4, 11], ['d_surf', 15, 3], ['plant_monstera', 15, 7], ['w_water', 0, 9, 3], ['d_palm', 10, 6],
      ],
    },
    gold: {
      name: 'Goldrush', city: 4, room: 2, seed: 64, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['deco'], panel: ['brass'], line: ['crown'], floor: ['emerald'], light: ['own', '#ffb52e', '#ff6a1f'], show: ['drift'], sign: ['deco'], door: ['palace'], path: ['stars'], team: ['suits', '#121116'], haze: 2, mood: 1, laser: 0 },
      items: [
        ['bar_jade', 0, 2, 3], ['dj_halo', 6, 0], ['dance_gold', 6, 4], ['c_crystal', 7, 5], ['c_crystal', 2, 4], ['c_crystal', 12, 6], ['vip_royal', 12, 0], ['d_throne', 11, 0], ['statue', 4, 0], ['d_piano', 0, 8, 3], ['table_fizz', 4, 10], ['tower', 11, 6], ['tower', 4, 8], ['sofa_shell', 0, 11, 3], ['w_sun', 0, 12, 3], ['plant_blossom', 0, 0], ['d_bottle', 0, 15], ['table_crystal', 10, 10], ['d_car', 10, 13, 2], ['w_sun', 1, 0],
      ],
    },
    space: {
      name: 'Orbit', city: 0, room: 2, seed: 77, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['sky'], panel: ['ribs'], line: ['none'], floor: ['galaxy'], light: ['own', '#8a3dff', '#1fd0ff'], show: ['circle'], sign: ['tech'], door: ['tunnel'], path: ['stars'], team: ['leather', '#1c2f7a'], haze: 2, mood: 1, laser: 2 },
      items: [
        ['dj_halo', 6, 0], ['dance_galaxy', 5, 4], ['c_ufo', 6, 5], ['bar_aqua', 0, 3, 3], ['c_meteor', 11, 3], ['c_meteor', 1, 9], ['w_portal', 12, 0], ['w_portal', 0, 9, 3], ['d_helix', 5, 0], ['d_helix', 10, 0], ['vip_sky', 12, 6, 1], ['d_moon', 12, 0], ['table_led', 3, 8], ['table_led', 4, 11], ['table_crystal', 10, 11], ['sofa_cloud', 0, 10, 3], ['p_rocket', 3, 0], ['speaker_line', 4, 0], ['speaker_line', 11, 0], ['d_gem', 0, 0],
      ],
    },
  };
  // ---------- built piece by piece on the beat ----------
  Object.assign(CLUBS, {
    made: {
      name: 'Nightclub District', city: 4, room: 2, seed: 91, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['quilt', '#0b5f63'], panel: ['brass'], line: ['arches'], floor: ['marble'], light: ['own', '#19e6c8', '#ffab4a'], show: ['burst'], sign: ['neon'], door: ['palace'], path: ['stars'], team: ['suits', '#121116'], haze: 2, mood: 1, laser: 2 },
      items: [
        ['bar_jade', 0, 2, 3], ['dance_mirror', 5, 4], ['dance_mirror', 8, 4], ['dance_mirror', 5, 7], ['dance_mirror', 8, 7], ['dj_halo', 6, 0], ['speaker_line', 5, 0], ['speaker_line', 10, 0], ['c_crystal', 7, 5], ['c_crystal', 2, 9], ['c_crystal', 11, 2],
        ['vip_booth', 12, 0], ['sofa_shell', 0, 8, 3], ['sofa_shell', 0, 12, 3], ['table_fire', 3, 8], ['table_crystal', 3, 12], ['table_fizz', 12, 9], ['plant_blossom', 0, 0], ['plant_blossom', 11, 0], ['plant_blossom', 0, 7], ['d_gem', 4, 0], ['w_sun', 0, 8, 3], ['w_sun', 0, 12, 3], ['w_mirror', 2, 0],
      ],
    },
    // ---------- the tour ----------
    lisbon: {
      name: 'Saudade', city: 0, room: 2, seed: 101, avatar: owner, staff: busy, fame: 2000, track: 3,
      style: { wall: ['mosaic', '#1c4f9c'], panel: ['tile', '#1f5fc0'], line: ['bulbs'], floor: ['tiles'], light: ['own', '#ffb347', '#2f7bff'], show: ['drift'], sign: ['retro'], door: ['lantern'], path: ['plain'], team: ['shirts'], haze: 2, mood: 1, laser: 0 },
      items: [['bar_copper', 0, 2, 3], ['bar_copper', 0, 6, 3], ['dj_vinyl', 6, 0], ['dance_wood', 5, 4], ['dance_wood', 5, 7], ['c_lantern', 3, 3], ['c_lantern', 9, 3], ['c_lantern', 4, 9], ['c_lantern', 11, 8], ['c_lantern', 7, 6], ['sofa_swing', 0, 10, 3], ['d_fire', 11, 10], ['plant', 3, 0], ['plant', 10, 0], ['plant', 15, 5], ['vip_tent', 12, 0], ['table_fire', 4, 11]],
    },
    berlin: {
      name: 'Bunker', city: 1, room: 2, seed: 102, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['steel'], panel: ['ribs'], line: ['tubes'], floor: ['concrete'], light: ['own', '#ff1a2e', '#dfe8ff'], show: ['cross'], sign: ['block'], door: ['steel'], path: ['stripe'], team: ['black'], haze: 3, mood: 0, laser: 2 },
      items: [['bar_keg', 0, 3, 3], ['dj_container', 6, 0], ['speaker_wall', 3, 0], ['speaker_wall', 10, 0], ['dance_led', 5, 4], ['dance_led', 8, 4], ['dance_led', 5, 7], ['dance_led', 8, 7], ['flamingo', 13, 0], ['flamingo', 2, 0], ['flamingo', 12, 8], ['flamingo', 4, 11], ['table_barrel', 3, 9], ['speaker_wall', 0, 9, 3], ['lamp', 14, 4], ['lamp', 14, 8], ['lamp', 0, 13]],
    },
    miami: {
      name: 'Sunset', city: 2, room: 2, seed: 103, avatar: owner, staff: busy, fame: 2000,
      style: { wall: ['palm'], panel: ['none'], line: ['waves'], floor: ['white', '#3a2a4a'], light: ['own', '#ff3fa8', '#19d8f0'], show: ['wave'], sign: ['script'], door: ['mirror'], path: ['lit'], team: ['shirts', '#19a9c0'], haze: 2, mood: 1, laser: 0 },
      items: [['bar_diner', 0, 3, 3], ['dj_boom', 6, 0], ['dance_disco', 5, 4], ['dance_disco', 8, 4], ['dance_disco', 5, 7], ['dance_disco', 8, 7], ['d_palm', 4, 0], ['d_palm', 10, 0], ['d_palm', 14, 9], ['d_palm', 4, 11], ['d_palm', 0, 13], ['d_car', 10, 11], ['sofa_lips', 0, 8, 3], ['w_neon', 12, 0, 0, { v: 3 }], ['w_neon', 0, 8, 3, { v: 2 }], ['sofa_low', 12, 0], ['plant', 15, 5], ['c_balls', 7, 6], ['neon', 14, 3, 1]],
    },
    // An empty yard for the last picture
    end: { name: 'Nightclub District', city: 4, room: 2, seed: 104, avatar: owner, staff: [], style: { wall: ['brick', '#3a1420'], panel: ['none'], line: ['none'], floor: ['resin'], light: ['own', '#ff2f5a', '#7a3dff'], show: ['drift'], sign: ['neon'], door: ['steel'], path: ['plain'], haze: 1, mood: 0, laser: 0 }, items: [] },
  });
  CLUBS.tokyo = { ...CLUBS.neon, seed: 105 }; CLUBS.york = { ...CLUBS.hero, seed: 106 };
  // Prizes stand in a club because its owner won them
  for (const k in CLUBS) CLUBS[k].won = CLUBS[k].items.map(i => i[0]).filter(id => id.startsWith('p_'));
  if (typeof module !== 'undefined') module.exports = CLUBS; else Object.assign(root.FILM.clubs, CLUBS);
})(this);
