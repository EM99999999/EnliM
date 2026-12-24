// Everything players can set to their own taste. The menu and the pause screen both build their settings from this list.
import { PRESETS, ratio } from './quality.js';

export const BASE = {
  gfx: 'auto', res: 1, aa: 2, fps: 60, sun: 2, grass: 2, glow: 2, sparks: 2, air: 1, light: 1, colour: 1, meter: 0,
  view: 'high', far: 1, close: 1, shake: 1, slow: 1,
  strike: 'me', skills: 'me', hold: 'auto', hand: 'right', size: 1, stick: 'free', flick: 1, buzz: 1,
  nums: 2, tips: 1, cards: 'me', arrows: 1, goals: 1,
  music: .8, fx: .8,
};
const pc = v => Math.round(v * 100) + '%', yes = [[1, 'On'], [0, 'Off']];
export const TABS = { pic: ['pic', 'Picture'], cam: ['cam', 'Camera'], ctl: ['hand', 'Controls'], hud: ['screen', 'Screen'], snd: ['note', 'Sound'] };
// k: the name it is saved under. of: buttons to choose from. from, to, by: a slider. pic: part of the picture quality, so changing it makes the quality your own
export const OPTS = {
  pic: [
    { k: 'gfx', name: 'Quality', of: [['auto', 'Auto'], ['low', 'Battery'], ['mid', 'Balanced'], ['high', 'High'], ['ultra', 'Ultra']], text: v => ({ auto: 'Finds the sharpest picture your phone can hold', low: 'Longest battery life, 30 pictures a second', mid: 'For most phones', high: 'For strong phones', ultra: 'Every dot of your screen. Uses the most battery', own: 'Your own mix' })[v] },
    { k: 'res', name: 'Resolution', from: .4, to: 1, by: .05, pic: 1, say: v => { const d = ratio(v); return `${Math.round(innerWidth * d)} x ${Math.round(innerHeight * d)}`; } },
    { k: 'fps', name: 'Pictures a second', of: [[30, '30'], [60, '60'], [0, 'Max']], pic: 1 },
    { k: 'sun', name: 'Shadows', of: [[0, 'Simple'], [1, 'Low'], [2, 'High'], [3, 'Best']], pic: 1 },
    { k: 'grass', name: 'Plants', of: [[0, 'Few'], [1, 'Some'], [2, 'Many'], [3, 'Most']], pic: 1 },
    { k: 'aa', name: 'Smooth edges', of: [[0, 'Off'], [2, 'On'], [4, 'Best']], pic: 1 },
    { k: 'glow', name: 'Glow', of: [[0, 'Off'], [1, 'Soft'], [2, 'Full']], pic: 1 },
    { k: 'sparks', name: 'Sparks and dust', of: [[0, 'Few'], [1, 'Some'], [2, 'Full']] },
    { k: 'air', name: 'Leaves, rain and snow in the air', of: yes },
    { k: 'light', name: 'Brightness', from: .7, to: 1.5, by: .05, say: pc },
    { k: 'colour', name: 'Colour strength', from: .4, to: 1.4, by: .05, say: pc },
    { k: 'meter', name: 'Show the speed', of: yes },
  ],
  cam: [
    { k: 'view', name: 'View', of: [['high', 'High'], ['close', 'Close'], ['top', 'From the top']], text: v => ({ high: 'You see everything around you', close: 'Low, right behind your samurai', top: 'Straight down, like a map' })[v] },
    { k: 'far', name: 'Distance', from: .75, to: 1.3, by: .05, say: pc },
    { k: 'close', name: 'Move in close for bosses and duels', of: yes },
    { k: 'shake', name: 'Shaking', of: [[0, 'Off'], [.5, 'Soft'], [1, 'Full']] },
    { k: 'slow', name: 'Slow motion', of: yes },
  ],
  ctl: [
    { k: 'strike', name: 'Strikes', of: [['me', 'I strike'], ['auto', 'By itself']], text: v => (v === 'me' ? 'Tap to strike. Every tap in time adds to your combo' : 'Your samurai strikes alone, with a little less force') },
    { k: 'skills', name: 'Abilities', of: [['me', 'I use them'], ['auto', 'By themselves']], text: v => (v === 'me' ? 'You pick the moment for every ability' : 'Your samurai uses each one when enemies are close') },
    { k: 'hold', name: 'How you hold the phone', of: [['auto', 'Follow the phone'], ['tall', 'Upright'], ['wide', 'Sideways']], touch: 1, text: v => ({ auto: 'Turns with your phone', tall: 'Always upright', wide: 'Always sideways, even when your phone is locked upright' })[v] },
    { k: 'hand', name: 'Buttons', of: [['right', 'On the right'], ['left', 'On the left']] },
    { k: 'size', name: 'Button size', from: .8, to: 1.3, by: .05, say: pc },
    { k: 'stick', name: 'Move stick', of: [['free', 'Under your thumb'], ['fixed', 'Fixed place']] },
    { k: 'flick', name: 'Swipe to dodge', of: yes, text: () => 'Flick a second finger anywhere' },
    { k: 'buzz', name: 'Vibration', of: yes },
  ],
  hud: [
    { k: 'nums', name: 'Damage numbers', of: [[0, 'Off'], [1, 'Big hits'], [2, 'All']] },
    { k: 'arrows', name: 'Arrows to what is off screen', of: yes },
    { k: 'goals', name: 'Goals and the way to them', of: yes },
    { k: 'tips', name: 'Tips', of: yes },
    { k: 'cards', name: 'New powers at level up', of: [['me', 'I choose'], ['auto', 'Choose for me']] },
  ],
  snd: [{ k: 'music', name: 'Music', from: 0, to: 1, by: .05, say: pc }, { k: 'fx', name: 'Sounds', from: 0, to: 1, by: .05, say: pc }],
};
const all = Object.values(OPTS).flat(), find = k => all.find(o => o.k === k);
// a slider or a row of buttons. at: what is chosen now
export const row = (o, at) => o.of
  ? `<div class="opt ${o.of.length > 3 ? 'wide' : ''}"><b>${o.name}</b><div class="seg" role="group" aria-label="${o.name}">${o.of.map(([v, n]) => `<button data-opt="${o.k}:${v}" aria-pressed="${v === at}">${n}</button>`).join('')}</div>${o.text ? `<small>${o.text(at) || ''}</small>` : ''}</div>`
  : `<label class="opt wide"><b>${o.name}</b><output>${o.say(at)}</output><input type="range" data-slide="${o.k}" min="${o.from}" max="${o.to}" step="${o.by}" value="${at}" style="--v:${(at - o.from) / (o.to - o.from) * 100}%">${o.text ? `<small>${o.text(at)}</small>` : ''}</label>`;
// a value picked by hand. shown: what the picture is made of at this moment, the starting point for a mix of your own
export function choose(set, k, raw, shown) {
  const o = find(k), v = o.of ? o.of.find(q => String(q[0]) === String(raw))?.[0] : Math.min(o.to, Math.max(o.from, +raw)); if (v === undefined || Number.isNaN(v)) return;
  if (k === 'gfx') { if (PRESETS[v]) Object.assign(set, PRESETS[v]); else if (v === 'auto') set.fps = 60; }
  if (o.pic && set.gfx !== 'own' && !(k === 'fps' && set.gfx === 'auto')) { Object.assign(set, shown); set.gfx = 'own'; } set[k] = v;
}
export const sayOf = (k, v) => find(k).say(+v);
