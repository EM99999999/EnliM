// The cut. 128.57 beats a minute at 30 frames a second: one beat is exactly 14 frames, one bar 56.
(function (root) {
  const LIST = [
    ['night1', 3], ['night7', 2], ['night30', 2], ['dark', 1], // the climb
    ['drop', 4], ['crowd', 2], ['decks', 2],
    ['build', 8],
    ['neon', 2], ['ice', 1], ['disco', 1], ['jungle', 1], ['gold', 1], ['space', 2],
    ['boss', 4],
    ['pour', 1], ['play', 1], ['paid', 2],
    ['star', 4],
    ['lisbon', 1], ['berlin', 1], ['miami', 1], ['tokyo', 1], ['york', 2],
    ['end', 10],
  ], BEAT = 14; let at = 0;
  const CUT = LIST.map(([shot, beats]) => { const o = { shot, at, len: beats * BEAT }; at += o.len; return o; });
  const PLAN = { FPS: 30, BEAT, CUT, LEN: at, bpm: 60 * 30 / BEAT, shot: n => CUT.find(c => c.shot === n) };
  // The words. on, off = frames of the film; big = neon, small = the line under it; cut = where the tall version starts a new line; from = the number counts up;
  // hi = how far down in the tall version (0 to 1). It must stay between .14 and .65: TikTok and Reels cover the rest with their own text and buttons
  const w = (a, b, big, o = {}) => ({ on: PLAN.shot(a).at + (o.late || 0), off: typeof b === 'number' ? b : PLAN.shot(b).at + PLAN.shot(b).len, big, ...o });
  PLAN.WORDS = [
    w('night1', 'night1', 'Night 1', { small: 'Club worth $1,240', col: 'ice' }), w('night7', 'night7', 'Night 7', { small: 'Club worth $8,425', col: 'amber' }), w('night30', 'night30', 'Night 30', { small: 'Club worth $51,240', col: 'pink' }),
    w('drop', 'drop', 'Night 100', { small: 'Club worth $315,005', col: 'amber', from: 51240, to: 315005, late: 4 }),
    w('crowd', 'decks', 'Drop the bass.', { cut: 'Drop|the bass.', col: 'pink' }),
    w('build', 280, 'Build it.', { col: 'amber', late: 4 }), w('build', 322, 'Piece by piece.', { col: 'amber', late: 56 }),
    w('neon', 'disco', 'Make it yours.', { small: 'Over 160 pieces to choose from', col: 'amber' }), w('jungle', 'space', 'Visit your friends.', { cut: 'Visit|your friends.', col: 'pink' }),
    w('boss', 'boss', 'Be the boss.', { col: 'amber', hi: .175 }), w('pour', 'pour', 'Pour.', { col: 'pink', hi: .19 }), w('play', 'play', 'Play.', { col: 'ice', hi: .37 }), w('paid', 'paid', 'Get paid.', { col: 'green' }),
    w('star', 'star', 'Stars walk in.', { col: 'amber' }),
    ...[['lisbon', 'Lisbon', 'amber'], ['berlin', 'Berlin', 'red'], ['miami', 'Miami', 'pink'], ['tokyo', 'Tokyo', 'ice'], ['york', 'New York', 'amber']].map(([a, t, col]) => w(a, a, t, { small: 'Take every city.', col, city: 1, hi: a === 'york' ? .285 : .18 })),
  ];
  if (typeof module !== 'undefined') module.exports = PLAN; else { root.PLAN = PLAN; root.FILM.bpm = PLAN.bpm; root.FILM.fps = PLAN.FPS; }
})(this);
