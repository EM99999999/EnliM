// The enemies: what each one is made of, how it moves and what it does. Their numbers are in data.js.
import * as T from 'three';
import { Cast, Crowd, at, jointAt, withDetail, weapon, MODELS, PICS, G, loft, mir, BONE as BONES } from './actors.js';
import { bladeOf, faceless } from './hero.js';
import { sfx } from './audio.js';
import { foxfire, eyes } from './spells.js';
import * as D from './data.js';

const REST = at('idle', 0), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _w = new T.Vector3(), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ease = k => 1 - (1 - k) ** 3;

/* a fat tail that waves along its length. White at the root, coloured and shining at the tip */
export function tails() {
  if (MODELS.tail) return; const N = 11, S = 9, P = [], Q = [], U = [], I = [], prof = k => (.16 + .84 * Math.sin(Math.min(1, k * 1.12) * Math.PI * .86) ** .9) * (k > .78 ? Math.max(0, Math.cos((k - .78) / .22 * 1.5708)) ** .75 : 1), c = [];
  for (let i = 0; i <= N; i++) { const k = i / N, a = -.35 + k * 1.75, y = i ? c[i - 1][0] + Math.cos(a) / N : 0, z = i ? c[i - 1][1] - Math.sin(a) / N * .8 : 0; c.push([y, z, a]); const r = prof(k) * .165 + .004; for (let j = 0; j <= S; j++) { const t = j / S * TAU, x = Math.sin(t) * r, v = Math.cos(t) * r * .82; P.push(x, y + v * Math.sin(a) * .8, z + v * Math.cos(a)); Q.push(Math.sin(t), Math.cos(t) * Math.sin(a) + (k - .5) * .5, Math.cos(t) * Math.cos(a)); U.push(j / S * 3, k); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const cv = (fn, srgb) => { const e = document.createElement('canvas'); e.width = 192; e.height = 512; const g = e.getContext('2d'); g.scale(2, 2); fn(g); const t = new T.CanvasTexture(e); t.wrapS = T.RepeatWrapping; t.flipY = true; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  const lock = (g, y, h, c) => { for (let i = 0; i < 7; i++) { const x = i * 96 / 6; g.fillStyle = c; g.beginPath(); g.moveTo(x - 10, y - 90); g.quadraticCurveTo(x - 9, y, x, y + h); g.quadraticCurveTo(x + 9, y, x + 10, y - 90); g.fill(); } };
  const c1 = cv(g => { g.fillStyle = '#eef0fa'; g.fillRect(0, 0, 96, 256); const q = g.createLinearGradient(0, 0, 0, 150); q.addColorStop(0, '#ff2a2e'); q.addColorStop(.55, '#ff5a58'); q.addColorStop(1, 'rgba(255,190,190,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 150); g.globalAlpha = .5; lock(g, 70, 34, '#ff4a4a'); for (let i = 0; i < 620; i++) { const x = i * 37.3 % 108 - 6, y = i * 61.7 % 280 - 16, d = i * 7 % 5; g.globalAlpha = .10 + i * 13 % 7 * .025; g.strokeStyle = d < 2 ? '#6f7488' : d < 3 ? '#a8a0a0' : '#ffffff'; g.lineWidth = .5 + d * .14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 - d, y + 9, x + d - 2, y + 17 + d * 3); g.stroke(); } g.globalAlpha = 1; const s = g.createLinearGradient(0, 190, 0, 256); s.addColorStop(0, 'rgba(60,70,120,0)'); s.addColorStop(1, 'rgba(60,70,120,.55)'); g.fillStyle = s; g.fillRect(0, 190, 96, 66); }, true);
  const m1 = cv(g => { g.fillStyle = '#00c800'; g.fillRect(0, 0, 96, 256); const q = g.createLinearGradient(0, 0, 0, 120); q.addColorStop(0, '#ffc800'); q.addColorStop(.5, '#80c800'); q.addColorStop(1, '#00c800'); g.fillStyle = q; g.fillRect(0, 0, 96, 120); });
  const ix = new T.BufferAttribute(new Uint16Array(I), 1); MODELS.tail = { at: { position: new T.Float32BufferAttribute(P, 3), normal: new T.Float32BufferAttribute(Q, 3), uv: new T.Float32BufferAttribute(U, 2) }, hi: ix, lo: ix, c: c1, m: m1 };
}
const BLUE = 4.12; // turns red marks into blue ones
const tail = (n, at, size, o) => ({ tails: n, at, size, o: { name: 'tail', lit: 1.1, gait: [.13, 3, 0, 4], ...o } });

/* m: layers. [model, options] a textured body, {cast, hold} a body with bones, {parts} a sculpted piece, {tails} waving tails, {fire} a flame. move: how it gets about */
const trot = { gait: [.72, .47, .03, 1] };
// a swordsman without a master. tone and tint: the robe. mask and hat: how they are painted
const ronin = (tone, tint, mask, hat, geo, edge, skirt) => [{ name: 'suit', map: PICS['suit2-c'], orm: PICS['suit2-m'], keep: true, tone, tint }, { name: 'robe', tone, tint, cut: true, ...skirt }, ...faceless('foxmask', mask, hat), { name: 'blades', geo, tone: [0, 1, 1.1, 1], edge, lit: 0 }];
export const LOOKS = {
  // wild ones: a red fox, a dark one that jumps, a big silver one, and a pale one that carries the cold fire on its back
  kit: { m: [['wfox', { ...trot, tone: [0, .86, 1.12, 1], lit: .9 }]], move: 'hop' },
  redkit: { m: [['wfox', { ...trot, tone: [-.1, .55, .40, 1], tint: '#ffd9cc', lit: 1.3 }]], move: 'hop' },
  bluekit: { m: [['wfox', { ...trot, tone: [0, .06, 1.75, 1], tint: '#a9c8f4', lit: 1.8 }], { fire: [.72, -.78, .72] }, { fire: [.86, .02, .5] }], move: 'hop' },
  greykit: { m: [['wfox', { ...trot, tone: [0, .10, .95, 1], tint: '#c3cad6', lit: 1 }]], move: 'hop' },
  // a mask of white clay with nobody behind it, only flames
  wisp: { m: [{ cast: () => [{ name: 'foxmask', tone: [0, 1.05, 1.05, 1] }], mask: 2.7 }, { fire: [.06, -.3, .92] }], move: 'float', y: .75 },
  nine: { m: [['nine', { gait: [.5, .52, 0, 1], tone: [0, 1.15, .98, 1], lit: 2.2, hi: true }], tail(9, [0, .8, -.5], .86, { tone: [BLUE, 1, 1, 1], lit: .75, hi: true })], move: 'hop', max: 5, fan: 1.18 },
  // she keeps swordsmen too: a worn robe in the blue of her fire, a straw hat and a smiling mask
  foxblade: { m: [{ cast: () => ronin([0, .9, 4.4, 1], '#8094dc', { tone: [0, 1.1, 1.1, 1] }, { tone: [0, .8, .82, 1] }, bladeOf(6), '#e9eef2', { tone: [0, .95, 4.6, 1], tint: '#5f7cd6' }) }], duel: 1, move: 'duel', max: 12 },
  threetail: { m: [['wfox', { ...trot, tone: [0, .08, 3.6, 1], tint: '#f3ece0', lit: 1.4, hi: true }], tail(2, [0, .70, -.36], .95, { tone: [0, .1, .95, 1], tint: '#efe6da', lit: .1 })], move: 'hop', max: 24, fan: .62 },
};
// people of your own clan: white robes and red hats, with a sword and while their hands are tied
const clan = armed => [{ name: 'suit', map: PICS['suit2-c'], orm: PICS['suit2-m'], keep: true, tone: [0, .1, 4.4, 1], tint: '#f4eadd' }, { name: 'robe', tone: [0, .08, 7.6, 1], tint: '#f6eee2', cut: true }, { name: 'head' }, { name: 'kasa', tone: [0, .92, .95, 1], tint: '#e2301f' }, ...(armed ? [{ name: 'blades', geo: bladeOf(2), tone: [0, 1, 1.1, 1], edge: '#e9eef2', lit: 0 }] : [])];
// the one who waits in the stone ring: black clothes, a red mask, and a white mane that falls down his back
const mane = (cols = ['#efe9de', '#d4cabb', '#fbf7ee', '#e4dccf']) => { const L = [], lock = (w, out, low, r, lift, col) => { const s = Math.sin(w), c = -Math.cos(w), p = (d, y) => [s * d, y, c * d * 1.05 - .005], j = Math.random() * .03; L.push([loft([[p(.03, 1.875 + lift * .5), r * .5, r * .5, 'head'], [p(.075, 1.9 + lift), r, r, 'head'], [p(out * .8 + j, 1.815 + lift * .6), r * 1.15, r, 'head'], [p(out + j, 1.68), r * 1.1, r * .8, 'head'], [p(out * 1.06 + j, 1.54), r, r * .7, 'head', 'chest', .45], [p(out + .02, (1.54 + low) / 2), r * .8, r * .6, 'head', 'chest', .8], [p(out + .035 + j, low), r * .12, r * .1, 'chest']], { seg: 6 }), col, [.5, 0, 0], 'head']); };
  for (let i = 0; i < 17; i++) { const w = (i / 16 - .5) * 3.9, b = Math.cos(w * .62); lock(w, .155, 1.44 - .36 * b + Math.random() * .1, .034, .0, cols[i % 3 ? 0 : 1]); } for (let i = 0; i < 11; i++) { const w = (i / 10 - .5) * 3.3; lock(w, .19, 1.52 - .26 * Math.cos(w * .6) + Math.random() * .12, .028, .035, cols[i % 2 ? 2 : 3]); } return L; };
Object.assign(LOOKS, { clan: { m: [{ cast: () => clan(true) }], duel: 1, move: 'duel', max: 4 }, tied: { m: [{ cast: () => clan(false) }], move: 'duel', max: 4 }, rival: { m: [{ cast: () => ronin([0, .5, 1.25, 1], '#b4a6ac', { tone: [0, .9, .8, 1], tint: '#ff2a1a' }, null, bladeOf(5, { size: 1.32 }), '#ffd08a'), hold: mane }], duel: 1, move: 'duel', max: 2 } });
// the one who waits in the ring of every other map: cloth, mask, hair and blade of his own
const master = (tone, tint, face, mask, hair, n, edge, hat) => ({ m: [{ cast: () => { const L = ronin(tone, tint, mask, hat || null, bladeOf(n, { size: 1.32 }), edge); if (face === 'oni') L.find(o => o.name === 'foxmask').name = 'onimask'; return L; }, ...(hair && { hold: () => mane(hair) }) }], duel: 1, move: 'duel', max: 2 });
const WHITE = undefined, BLACK = ['#1c1a1e', '#121014', '#2a272c', '#18161a'], GREY = ['#8a8680', '#6c6862', '#a29d96', '#7a756e'];
const RIVALS = {
  temple: master([0, .08, 6.4, 1], '#e8e2d6', 'fox', { tone: [0, .1, 1.1, 1], tint: '#f2ece0' }, BLACK, 5, '#d8d4e6'), snow: master([0, .15, 5.4, 1], '#b9cfe4', 'oni', { tone: [3.5, .5, 1.5, 1], tint: '#dcecfa' }, WHITE, 7, '#cfe8ff'),
  castle: master([0, .4, .9, 1], '#a07a68', 'oni', { tone: [0, .9, .7, 1], tint: '#ff5a3a' }, BLACK, 8, '#ffb27a'), sakura: master([0, .5, 3.4, 1], '#8f7fb8', 'fox', { tone: [0, .3, .9, 1], tint: '#c9b4ee' }, WHITE, 9, '#e6d4ff'),
  marsh: master([0, .5, 3, 1], '#8c9a5c', 'fox', { tone: [0, .3, .8, 1], tint: '#cfc48c' }, null, 6, '#e4ecb0', { tone: [0, .6, .6, 1] }), peak: master([0, .3, 1.6, 1], '#7a8aa4', 'oni', { tone: [0, .1, .8, 1], tint: '#aab4c4' }, GREY, 7, '#cfe0ff'),
  other: master([0, .1, 2.2, 1], '#a49c94', 'oni', { tone: [.52, .8, 1.3, 1], tint: '#ffc860' }, GREY, 4, '#ffc48a'),
};
/* ---------- spiders ---------- */
const legs = (x, k = 9) => ({ gait: [x, 0, k, 2] }), HOT = '#ff2a14', EYE = [.4, 0, 5], BONE = [.42, 0, .06];
// the queen's head: a dark horned mask with burning eyes, and the orb she carries
const queenly = () => [
  [G.ball(.235, 14, 11), '#2c1e42', [.4, .1, 0], null, [0, .9, .42], [.25, 0, 0], [1.05, .9, 1.15], 0, 0, '#46345e'], [G.ball(.14, 12, 9), '#1c1228', [.4, .1, 0], null, [0, .77, .57], , [1.15, .7, .95]], [G.horn(.36, .075, .7, 7), '#8d7a92', BONE, null, [0, 1.05, .40], [-.55, 0, 0], , 0, 0, '#f0e0d8'],
  ...mir(s => [[G.horn(.52, .085, 1, 8), '#8d7a92', BONE, null, [.14 * s, 1, .40], [-.25, 0, -.7 * s], , 0, 0, '#f6e8e0'], [G.horn(.28, .05, .8, 6), '#8d7a92', BONE, null, [.2 * s, .88, .38], [-.1, 0, -1.25 * s], , 0, 0, '#f6e8e0'], [G.horn(.3, .065, .5, 6), '#150c20', [.4, .1, 0], null, [.02 * s, .95, .66], [-.3, 0, -1.2 * s], [1, 1, .8]], [G.ball(.028, 8, 6), '#ff5a1a', EYE, null, [.06 * s, 1.01, .62]],
    [G.horn(.38, .062, 1.5, 7), '#e8d6cc', BONE, null, [.15 * s, .77, .60], [2.55, 0, .75 * s]], [G.horn(.2, .04, 1.2, 5), '#e8d6cc', BONE, null, [.07 * s, .72, .66], [2.7, 0, .35 * s]], [G.horn(.2, .012, 1, 4), HOT, [.4, 0, 3], null, [.05 * s, 1.02, .55], [-.8, 0, -.5 * s]], [G.ball(.034, 8, 6), '#ffe08a', [.4, 0, 6], null, [.115 * s, .885, .675], [0, 0, .5 * s], [1.6, .6, .6]]]), ...eyes('#ff3a0a', .115, .885, .635, .072),
  [G.ball(.15, 14, 10), '#ff2a7a', [.2, 0, 1.1], null, [0, .34, .86]], [G.ball(.085, 10, 8), '#ffd0e4', [.4, 0, 3], null, [0, .37, .9]], [G.ring(.185, .008, 6.28, 20), '#ff8ac0', [.4, 0, 2], null, [0, .34, .86], [1.2, .3, 0]],
];
Object.assign(LOOKS, {
  spiderling: { m: [['tara', { ...legs(.24), tone: [0, .8, 1.05, 1], lit: 2 }]], move: 'crawl' },
  redspider: { m: [['tara', { ...legs(.24), tone: [0, 1.35, 1.9, 1], tint: '#ff5a50', lit: 1.8 }]], move: 'crawl' },
  spitter: { m: [['tara', { ...legs(.24), tone: [.95, 1.1, 1.9, 1], tint: '#a6e070', lit: 1.8 }]], move: 'crawl' },
  brute: { m: [['jump', { ...legs(.42, 8), tone: [0, 1.15, 1.25, 1], lit: 2.4 }]], move: 'crawl', max: 60 },
  egg: { m: [['sac', { lit: 1.4 }]], move: 'sit', max: 60 },
  broodmother: { m: [['brood', { ...legs(.36, 8.4), tone: [0, 1.15, 1.35, 1], lit: 2.4, hi: true }]], move: 'crawl', max: 24 },
  queen: { m: [['widow', { ...legs(.5, 5), tone: [0, 1.1, 1.25, 1], lit: 3, hi: true }], { parts: () => withDetail(1, queenly) }], move: 'crawl', max: 5 },
});
/* ---------- the ice clan ---------- */
const ICE = [.14, .1, .16], TIP = [.12, .1, .3], ico = (r, d = 1) => new T.IcosahedronGeometry(r, d), _m = new T.Matrix4(), _m2 = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
// puts something that points along +z into the hand of a body without bones. It swings with the arm: limb and pivot say how
export const carry = (parts, [x, y, z], turn, swing, pivot, rz = 0) => parts.map(([g, c, s, , p = [0, 0, 0], r = [0, 0, 0], k = 1, , , top]) => { const q = g.clone(); _m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(turn, 0, rz)), one).multiply(_m2.compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), typeof k === 'number' ? new T.Vector3(k, k, k) : new T.Vector3(...k))); q.applyMatrix4(_m); return [q, c, s, null, undefined, undefined, undefined, swing, pivot, top]; });
const F = [1.571, 0, 0], WOOD = [.7, .1, 0], shard = (l, r, c = '#2c86dc', s = ICE, n = 5) => [[G.cone(r, l * .62, n), '#8ccdf6', TIP, null, [0, l * .69, 0]], [G.tube(r, r * .72, l * .4, n), c, s, null, [0, l * .19, 0]]], stick = (parts, p, r, k = 1) => parts.map(([g, c, s, b, q = [0, 0, 0]]) => { const m = g.clone().translate(...q).scale(k, k, k); return [m, c, s, b, p, r]; });
const iceclub = () => [[G.tube(.028, .034, .72, 7), '#1c2748', WOOD, null, [0, 0, .2], F], [ico(.15, 0), '#6fc0f4', ICE, null, [0, 0, .66], [.4, .3, 0], [1, 1, 1.35]], ...[0, 1, 2, 3, 4, 5].map(i => [G.cone(.055, .24, 5), '#8ccdf6', TIP, null, [Math.sin(i * 1.047) * .15, Math.cos(i * 1.047) * .15, .6 + i % 2 * .13], [0, 0, -i * 1.047]]), [G.cone(.08, .26, 5), '#8ccdf6', TIP, null, [0, 0, .92], F]];
const icepike = () => [[G.tube(.02, .024, 1.9, 7), '#1c2748', WOOD, null, [0, 0, .25], F], [G.ring(.045, .016, 6.28, 8), '#dcf5ff', ICE, null, [0, 0, 1.14]], ...stick(shard(.62, .075), [0, 0, 1.14], F), ...[1, -1].flatMap(q => stick(shard(.26, .04), [0, .03 * q, 1.16], [1.571 - q * .75, 0, 0]))];
const icecritter = () => [[ico(.33, 1), '#1c57b4', [.28, .1, .12], null, [0, .37, 0], , [1.05, .92, 1], 0, 0, '#6db2ee'], ...[[0, .62, -.02, .46, .1, 0, -.12], [.13, .58, .02, .34, .08, -.32, 0], [-.13, .58, .02, .34, .08, .32, 0], [.06, .56, -.2, .3, .075, -.15, -.6], [-.08, .55, -.2, .28, .07, .2, -.6]].flatMap(([x, y, z, l, r, rz, rx]) => stick(shard(l, r), [x, y, z], [rx, 0, rz])),
  ...mir(s => [...stick(shard(.6, .13), [.22 * s, .42, -.02], [-.12, 0, -1.0 * s]), ...stick(shard(.3, .07), [.27 * s, .3, 0], [0, 0, -1.55 * s]), [ico(.11, 0), '#1f56b0', [.3, .1, .15], null, [.16 * s, .07, .05], , [1, .75, 1.4]], [G.cone(.028, .11, 4), '#ffffff', [.2, 0, .8], null, [.07 * s, .27, .31], [2.9, 0, 0]]]), [G.ball(.13, 10, 7), '#06122e', [.6, 0, 0], null, [0, .265, .235], , [1.25, .55, .6]], ...mir(s => [[G.ball(.085, 8, 6), '#06122e', [.5, 0, 0], null, [.13 * s, .43, .245], , [1.25, .85, .6]]]), ...eyes('#eaffff', .13, .435, .285, .05)];
const iceshard = () => [[ico(.27, 0), '#1d59c0', [.25, .1, .5], null, [0, .3, 0]], ...[[0, .34, 0, .75, .13, 0, 0], [.16, .3, .02, .6, .11, -.62, .1], [-.16, .3, .02, .62, .11, .6, .05], [.02, .32, -.16, .6, .11, 0, -.65], [.17, .22, -.1, .45, .09, -1.15, -.4], [-.17, .22, -.1, .42, .09, 1.2, -.4], [.1, .2, .17, .34, .075, -.8, .95], [-.1, .2, .17, .34, .075, .8, .95]].flatMap(([x, y, z, l, r, rz, rx]) => stick(shard(l, r, '#2a86ee', [.14, .1, .3]), [x, y, z], [rx, 0, rz])), ...mir(s => [[G.ball(.075, 8, 6), '#04102a', [.5, 0, 0], null, [.1 * s, .36, .22], , [1.2, .9, .6]]]), ...eyes('#ffffff', .1, .365, .25, .042)];
const golemice = () => [[-.34, 1.62, -.24, .7, .13, .35, -.55], [.3, 1.66, -.26, .78, .14, -.3, -.55], [0, 1.6, -.34, .95, .16, 0, -.8], [-.14, 1.35, -.36, .6, .12, .3, -1.15], [.2, 1.3, -.36, .55, .12, -.3, -1.2], [-.55, 1.72, -.05, .42, .1, .55, -.1], [.55, 1.74, -.05, .46, .1, -.55, -.1], [0, 1.78, .22, .3, .06, 0, .15], [.09, 1.76, .2, .22, .05, -.35, .1], [-.09, 1.76, .2, .22, .05, .35, .1]].flatMap(([x, y, z, l, r, rz, rx]) => stick(shard(l, r), [x, y, z], [rx, 0, rz]));
// the captain's gear: horns of ice, a collar of white fur, a shield with a star of eight points, a spear as long as a tree
const STEELB = [.3, .75, .06], icegear = () => { const p = (z, y = 0) => [-.83, 1.47 + y, .02 + z], S = [.6, 1.56, .0], out = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, k = i % 2; out.push([G.plume(.2 + k * .05, .055, .5, 5), k ? '#c9d6f0' : '#93a8d4', [.95, 0, .02], 'chest', [Math.sin(a) * (.17 + k * .03), 1.555 - k * .03, Math.cos(a) * .13 - .01], [1.9 * Math.cos(a), 0, -1.9 * Math.sin(a)]]); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, k = i % 2; out.push([G.cone(k ? .06 : .085, k ? .26 : .4, 4), k ? '#5f9fe0' : '#d4ecff', [.25, .4, k ? .15 : .35], 'foreL', [S[0] - Math.sin(a) * (k ? .13 : .2), S[1] + .03, S[2] + Math.cos(a) * (k ? .13 : .2)], [1.571, 0, a], [1, 1, .16]]); }
  return [...out, [G.tube(.47, .45, .05, 26), '#14213f', STEELB, 'foreL', S], [G.ring(.46, .034, 6.28, 26), '#8fb0dc', [.25, .85, .05], 'foreL', [S[0], S[1] + .02, S[2]], F], [G.ring(.3, .012, 6.28, 22), '#5f86c4', [.25, .85, .05], 'foreL', [S[0], S[1] + .028, S[2]], F], [G.ball(.095, 14, 10), '#bfeaff', [.1, .2, 1.1], 'foreL', [S[0], S[1] + .045, S[2]], , [1, .75, 1]], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [G.ball(.022, 6, 5), '#dfeaff', [.3, .8, .05], 'foreL', [S[0] + Math.sin(i * .785 + .39) * .4, S[1] + .03, S[2] + Math.cos(i * .785 + .39) * .4]]),
    ...mir((s, k) => [[G.horn(.5, .06, .95, 9), '#5a7cb8', [.35, .2, .05], 'head', [.12 * s, 1.80, .0], [-.12, 0, -.95 * s], , 0, 0, '#eef8ff'], [G.ring(.062, .016, 6.28, 10), '#a9c4ea', [.25, .85, .05], 'head', [.135 * s, 1.81, 0], [0, 1.571, .9 * s]], ...[[.27, 1.6, -.02, .38, .07, -.5, -.15], [.35, 1.57, .03, .28, .055, -.85, .1], [.2, 1.6, -.08, .26, .05, -.2, -.4]].flatMap(([x, y, z, l, r, rz, rx]) => stick(shard(l, r), [x * s, y, z], [rx, 0, rz * s]).map(q => (q[3] = 'arm' + k, q)))]), ...stick(shard(.34, .05), [0, 1.86, -.01], [-.12, 0, 0]).map(q => (q[3] = 'head', q)),
    [G.tube(.021, .024, 2.0, 8), '#1a2342', [.45, .5, 0], 'gripR', p(.12), F], [G.tube(.036, .03, .16, 8), '#a9c4ea', [.25, .85, .05], 'gripR', p(1.08), F], [G.blade(1.0, .2, .036, 0), '#5fb8f4', [.12, .1, .3], 'gripR', p(1.12), F], [G.blade(.8, .08, .05, 0), '#e4f8ff', [.12, .1, .9], 'gripR', p(1.18), F], ...[1, -1].flatMap(q => [...stick(shard(.42, .06), p(1.16, .05 * q), [1.571 - q * .8, 0, 0]), ...stick(shard(.24, .04), p(1.08, .04 * q), [1.571 - q * 1.35, 0, 0])]).map(q => (q[3] = 'gripR', q)), ...stick(shard(.3, .045), p(-.88), [-1.571, 0, 0]).map(q => (q[3] = 'gripR', q)), ...[0, 1, 2, 3, 4].map(i => [G.plume(.26, .03, .6, 5), '#dfe9ff', [.95, 0, .04], 'gripR', p(1.02), [2.6 + i * .02, 0, i * 1.257]])]; };
const walkers = { isam: [.55, .78, .2, 6.142], iknight: [.5, .74, .25, 6.135], igolem: [.4, .8, .42, 6.148] };
Object.assign(LOOKS, {
  iceman: { m: [['isam', { gait: walkers.isam, lit: 1.8, tone: [0, 1.05, 1.4, 1] }], { parts: () => carry(iceclub(), [-.385, .86, .07], -.75, -.44, 1.42) }], move: 'march', one: 1 },
  icespear: { m: [['isam', { gait: walkers.isam, lit: 1.8, tone: [-.35, 1.25, .95, 1] }], { parts: () => carry(icepike(), [-.385, .86, .07], .18, -.44, 1.42) }], move: 'march', one: 1, raise: .5 },
  iceguard: { m: [['iknight', { gait: walkers.iknight, lit: 1.6, tone: [0, 1.15, 1.1, 1] }]], move: 'march', one: 1, raise: .7 },
  critter: { m: [{ parts: icecritter }], move: 'hop' }, shardling: { m: [{ parts: iceshard }], move: 'hop' },
  icegolem: { m: [['igolem', { gait: walkers.igolem, lit: 3, hi: true, tone: [0, 1.2, .78, 1] }], { parts: golemice }], move: 'march', sway: .1, max: 24 },
  gasha: { m: [{ cast: [{ name: 'gasha', hi: true, lit: 3, tone: [0, .92, 1.75, 1], tint: '#dfe8ff' }], hold: () => withDetail(1, icegear) }], max: 5 },
});
/* ---------- the burning castle ---------- */
const COAL = [.55, .35, 0], LAVA = [.4, 0, 1.8], HEAT = [.4, 0, 3.4];
// a shield with a point at the bottom. rows: [how big, how far out] from the rim to the middle
const EDGE = [[0, .56], [.2, .5], [.4, .58], [.44, .28], [.41, 0], [.31, -.33], [.16, -.62], [0, -.84]], kite = rows => { const O = [...EDGE, ...EDGE.slice(1, -1).reverse().map(([x, y]) => [-x, y])], n = O.length, P = [], I = []; rows.forEach(([k, z]) => O.forEach(([x, y]) => P.push(x * k, y * k - (1 - k) * .06, z + (1 - Math.abs(x) / .44) * .1))); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
const hands = c => [-1, 1].flatMap(s => carry([[G.ball(.062, 8, 6), c, [.7, 0, 0]], [G.ball(.05, 6, 5), c, [.7, 0, 0], null, [0, -.02, .06]]], [.41 * s, .83, .06], 0, .2 * s, 1.42)), hood = (c, k = 1) => [[G.ball(.15, 10, 8), '#0a0508', [.9, 0, 0], null, [0, 1.655, .02], , [.95, 1.15, .8]], ...eyes(c, .055, 1.665, .135, .033 * k)];
const pike = () => [[G.tube(.02, .024, 1.75, 7), '#2a1a1e', WOOD, null, [0, 0, .25], F], [G.tube(.036, .03, .12, 7), '#8a5a2a', [.4, .8, .05], null, [0, 0, 1.08], F], [G.blade(.5, .16, .03, 0), '#ff6a1a', LAVA, null, [0, 0, 1.1], F], [G.blade(.38, .07, .04, 0), '#ffd27a', HEAT, null, [0, 0, 1.13], F], ...[1, -1].map(q => [G.horn(.24, .03, 1.1, 6), '#3a2a30', COAL, null, [0, .03 * q, 1.06], q > 0 ? [.5, 0, 0] : [.5, 0, 3.142], , 0, 0, '#ff8a3a'])];
const firestaff = () => [[G.tube(.022, .03, 1.7, 7), '#2a1a1e', WOOD, null, [0, 0, .1], F], [G.ball(.075, 8, 6), '#ffb040', HEAT, null, [0, 0, 1.03]], ...[0, 1, 2].map(i => [G.horn(.3, .034, 1.5, 6), '#4a3038', COAL, null, [Math.sin(i * 2.094) * .05, Math.cos(i * 2.094) * .05, .93], [.75, 0, -i * 2.094], , 0, 0, '#ff8a3a'])];
const skullmask = () => [[G.ball(.092, 10, 8), '#e6d8c4', [.6, 0, .05], null, [0, 1.665, .10], , [.95, 1.12, .7]], [G.cone(.045, .13, 6), '#e6d8c4', [.6, 0, .05], null, [0, 1.60, .165], [2.35, 0, 0], [1.1, 1, .8]], ...mir(s => [[G.ball(.026, 7, 5), '#140608', [.8, 0, 0], null, [.036 * s, 1.685, .152], [0, 0, .3 * s], [1.2, .8, .6]], [G.ball(.013, 6, 4), '#ffb040', [.4, 0, 6], null, [.036 * s, 1.685, .166]]])];
// a little devil of embers: a round glowing head with horns, hands and feet of coal
const ember = () => [[ico(.27, 1), '#3a1410', [.7, .1, .1], null, [0, .52, 0], , [1.08, .95, .98], 0, 0, '#a03010'], [G.ball(.255, 12, 9), '#d83408', [.45, 0, .75], null, [0, .505, .045], , [.98, .86, .95]], [G.ball(.15, 10, 7), '#3a1410', [.7, .1, .1], null, [0, .22, 0], , [1.1, 1.1, .9]], [G.ball(.09, 8, 6), '#ffb040', HEAT, null, [0, .23, .07]],
  ...mir(s => [[G.horn(.3, .055, 1.3, 7), '#2c1512', COAL, null, [.2 * s, .66, 0], [-.1, 0, -1.0 * s], , 0, 0, '#ff9a4a'], [G.horn(.22, .05, .8, 6), '#3a1410', COAL, null, [.13 * s, .28, .03], [.5, 0, -2.0 * s]], [G.ball(.06, 6, 5), '#ff5a14', LAVA, null, [.31 * s, .19, .1]], [G.ball(.075, 7, 5), '#2c1512', COAL, null, [.085 * s, .05, .04], , [1, .7, 1.4]], [G.ball(.062, 8, 6), '#ffd870', [.4, 0, 2.6], null, [.1 * s, .55, .25], [0, 0, .5 * s], [1.3, .75, .5]]]), [G.ball(.1, 9, 6), '#2a0804', [.8, 0, 0], null, [0, .41, .245], , [1.5, .5, .4]], ...[-2, -1, 0, 1, 2].map(i => [G.cone(.02, .07, 4), '#ffc86a', [.4, 0, 1.4], null, [i * .05, .425 - Math.abs(i) * .004, .285], [3.142, 0, 0]])];
const boulders = () => [[-.52, 1.7, -.08, .36, .1, .6, -.1], [.52, 1.72, -.08, .4, .1, -.6, -.1], [-.3, 1.66, -.26, .5, .12, .3, -.6], [.28, 1.68, -.28, .56, .12, -.25, -.6], [0, 1.55, -.36, .6, .13, 0, -.9], [.14, 1.3, -.36, .4, .1, -.3, -1.2], [-.16, 1.32, -.36, .42, .1, .3, -1.2]].map(([x, y, z, l, r, rz, rx]) => [G.cone(r, l, 5), '#4a1a10', COAL, null, [x - Math.sin(rz) * l * .4, y + l * .32, z + Math.sin(rx) * l * .35], [rx, 0, rz], , 0, 0, '#ff5a14']);
// Master Kuro: a sword on fire, a shield with a burning eye, horns on the shoulders
const hellgear = () => { const p = (z, y = 0) => [-.83, 1.47 + y, .02 + z], C = [.64, 1.55, .02], R = [-1.571, 0, 2.55], on = (g, c, s, u = 0, v = 0, w = 0, r = 0, k = 1) => { const m = g.clone(); if (r) m.rotateZ(r); m.translate(u, v, w).scale(.84 * k, .84 * k, .84 * k); return [m, c, s, 'foreL', C, R]; };
  return [on(kite([[1, -.03], [1.01, .045], [.88, .06], [.86, .035]]), '#8d828c', [.28, .85, .05]), on(kite([[.87, .035], [.6, .05], [.02, .07]]), '#221a21', [.4, .6, 0]), on(kite([[1, -.03], [.02, -.035]]), '#1a1217', COAL), on(new T.OctahedronGeometry(.1, 0), '#ff7a1a', HEAT, 0, .03, .175), on(new T.OctahedronGeometry(.135, 0), '#a08a80', [.3, .85, .05], 0, .03, .14),
    ...[1, -1].flatMap(s => [on(G.horn(.4, .045, 1.5 * -s, 6).rotateY(1.571), '#ff6a1a', LAVA, .10 * s, .06, .16, -.75 * s), on(G.horn(.32, .032, .8 * s, 6).rotateY(1.571), '#ff6a1a', LAVA, .05 * s, -.10, .15, -2.6 * s)]),
    [G.tube(.022, .024, .42, 8), '#2a1418', [.8, 0, 0], 'gripR', p(-.06), F], [G.ball(.045, 8, 6), '#ff8a2a', HEAT, 'gripR', p(-.3)], [G.ball(.07, 8, 6), '#ff9a3a', HEAT, 'gripR', p(.17), , [.7, 1, 1]], [G.blade(1.5, .25, .05, 0), '#e8380a', [.4, 0, 1.5], 'gripR', p(.19), F], [G.blade(1.36, .13, .066, 0), '#ff9a2a', [.4, 0, 2.6], 'gripR', p(.2), F], [G.blade(1.1, .05, .08, 0), '#ffe6a0', HEAT, 'gripR', p(.22), F],
    ...[1, -1].flatMap(q => [[G.horn(.34, .045, 1.2, 7), '#2a2026', [.35, .8, 0], 'gripR', p(.15, .03 * q), q > 0 ? [.35, 0, 0] : [.35, 0, 3.142], , 0, 0, '#c86a2a'], ...[.45, .75, 1.05].map((z, i) => [G.horn(.2 - i * .03, .03, .9, 5), '#ff6a14', LAVA, 'gripR', p(.2 + z, .1 * q), q > 0 ? [.75, 0, 0] : [.75, 0, 3.142]])]),
    ...mir((s, k) => [[.26, 1.60, -.03, .40, .05, -.35, -.2], [.34, 1.57, .0, .32, .045, -.75, 0], [.2, 1.6, -.1, .28, .04, -.1, -.45]].map(([x, y, z, l, r, rz, rx]) => [G.horn(l, r, .7, 7), '#2a2026', [.35, .7, 0], 'arm' + k, [x * s, y, z], [rx, 1.571 * -s, rz * s], , 0, 0, '#ff7a24']))]; };
const robed = [.22, -.2, .2, 6.142];
Object.assign(LOOKS, {
  cultist: { m: [['cowl', { gait: robed, lit: .8, dye: ['#54305e', '#d8742a', '#000'] }], { parts: () => [...hood('#ffa030'), ...hands('#2a1a20'), ...carry(pike(), [-.41, .83, .08], .2, -.18, 1.42)] }], move: 'march', one: 1, raise: .5 },
  firemage: { m: [['cowl', { gait: robed, lit: 1.6, dye: ['#b01c20', '#ff9a30', '#000'] }], { parts: () => [...hood('#ffd060'), ...skullmask(), ...hands('#e6d8c4'), ...carry(firestaff(), [-.41, .83, .08], -1.15, -.18, 1.42)] }, { fire: [1.72, .48, .42, -.41] }], move: 'march', one: 1, raise: .45, max: 60 },
  imp: { m: [['imp', { gait: [.2, .78, .7, 3], tone: [0, 1.1, 1.15, 1], lit: 1.7 }]], move: 'hop', flap: 9 },
  firebat: { m: [['fbat', { gait: [.15, -1, .75, 3], tone: [0, 1.15, 1.25, 1], lit: 2 }]], move: 'fly', y: 1.05, beat: 15 },
  flameling: { m: [{ parts: ember }, { fire: [.72, -.03, .62] }], move: 'hop' },
  hellknight: { m: [['hknight', { gait: walkers.iknight, lit: 2.4, tone: [0, 1.05, 1.5, 1] }]], move: 'march', one: 1, raise: .7 },
  firegolem: { m: [['lgolem', { gait: walkers.igolem, lit: 2.4, hi: true, tone: [0, 1, 1.25, 1] }], { parts: boulders }, { fire: [1.78, .0, .85] }], move: 'march', sway: .1, max: 24 },
  kuro: { m: [{ cast: [{ name: 'kuro', hi: true, lit: 2.6, tone: [0, 1.05, 1.5, 1] }], hold: () => withDetail(1, hellgear) }, { fire: 1, bone: 12, along: [.5, .82, 1.14, 1.45], size: .34 }], max: 5 },
});
/* ---------- the shadow wizard's valley ---------- */
const PALE = '#d9c8f6', GLO = [.4, 0, 2.4], STAR = [.4, 0, 4];
const orb = () => [[G.ball(.17, 12, 9), '#5a24e0', [.3, 0, .9], null, [0, 0, 0]], [G.ball(.1, 10, 8), '#ff9cf4', [.4, 0, 2.2], null, [0, 0, .09]], ...[0, 1, 2, 3, 4].map(i => [G.cone(.05, .24, 4), '#ff8af0', [.4, 0, 1.5], null, [Math.sin(i * 1.257) * .15, Math.cos(i * 1.257) * .15, .06], [0, 0, -i * 1.257], [1, 1, .5]]), [G.ring(.34, .028, 6.28, 22), '#6a34f0', [.4, 0, 1.3], null, [0, 0, 0]], [G.ring(.38, .014, 6.28, 22), '#ff4cd8', [.4, 0, 1.3], null, [0, 0, 0], [.5, .5, 0]], ...[0, 1, 2, 3, 4, 5].map(i => [G.cone(.035, .16, 4), '#5a2ce0', [.3, .2, .6], null, [Math.sin(i * 1.047) * .42, Math.cos(i * 1.047) * .42, 0], [0, 0, -i * 1.047]])];
// a ghost made of fire: a mask with horns over a curling tail
const phantom = () => [[G.ball(.27, 12, 10), '#6a28d8', [.45, 0, .35], null, [0, .82, .06], , [.92, 1.1, .9], 0, 0, '#a860f0'], [G.horn(1.05, .27, 1.7, 9), '#4a14b8', [.5, 0, .35], null, [0, .86, .02], [-2.55, 0, 0], , 0, 0, '#ff6ae8'], [G.horn(.7, .14, 1.5, 7), '#5a1cc8', [.5, 0, .35], null, [.10, .62, -.02], [-2.2, 0, .5], , 0, 0, '#ff8af0'], [G.horn(.7, .14, 1.5, 7), '#5a1cc8', [.5, 0, .35], null, [-.10, .62, -.02], [-2.2, 0, -.5], , 0, 0, '#ff8af0'], [G.ball(.2, 10, 8), '#1a0636', [.6, 0, 0], null, [0, .80, .17], , [.98, .95, .7]],
  ...mir(s => [[G.horn(.38, .07, .7, 7), '#7a3ce0', [.4, 0, .4], null, [.15 * s, 1.0, .05], [-.15, 0, -.35 * s], , 0, 0, '#ffd0ff'], [G.horn(.42, .06, 1.6, 6), '#6a28d8', [.5, 0, .4], null, [.2 * s, .66, .1], [1.2, .5 * s, -1.2 * s], , 0, 0, '#ff9cf4'], [G.ball(.05, 8, 6), '#ffc0ff', [.4, 0, 3.2], null, [.085 * s, .84, .29], [0, 0, .55 * s], [1.5, .7, .6]]]), [G.ball(.05, 8, 6), '#ff8af0', [.4, 0, 3], null, [0, .70, .29], , [1.5, .6, .5]]];
const dagger = () => [[G.tube(.018, .022, .14, 6), '#1c1230', WOOD, null, [0, 0, 0], F], [G.box(.14, .03, .03), '#a48ad8', STEELB, null, [0, 0, .08]], [G.blade(.42, .1, .025, .25), '#e45cff', [.3, .2, 1.3], null, [0, 0, .09], F]];
// Karasu: the mask of a crow in the hood, thin pale hands
const fingers = (s, k) => { const x = .845 * s, z = .02; return [[G.ball(.052, 10, 8), PALE, [.55, 0, .05], 'hand' + k, [x, 1.47, z], , [1.1, .6, 1]], ...[-1.4, -.5, .5, 1.4].map((q, i) => [G.horn(.17 - Math.abs(q) * .015, .017, .9, 5), PALE, [.55, 0, .05], 'hand' + k, [x + .04 * s, 1.475, z + q * .022], [0, 0, -1.45 * s], , 0, 0, '#f6ecff']), [G.horn(.12, .018, .7, 5), PALE, [.55, 0, .05], 'hand' + k, [x + .01 * s, 1.47, z + .045], [.9, 0, -1.2 * s]]]; };
const crowmask = () => [[G.ball(.125, 14, 10), '#06030d', [.9, 0, 0], 'head', [0, 1.71, .0], , [.95, 1.2, .85]], [G.ball(.088, 14, 10), '#b7a6dc', [.35, .5, .05], 'head', [0, 1.725, .055], , [.95, 1.1, .75]], [G.horn(.25, .05, .7, 8), '#8f7cc0', [.35, .5, .05], 'head', [0, 1.70, .10], [1.75, 0, 0], [.75, 1, 1.05], 0, 0, '#2a1c4a'], ...mir(s => [[G.ball(.03, 8, 6), '#0a0414', [.8, 0, 0], 'head', [.042 * s, 1.745, .108], [0, 0, .35 * s], [1.3, .8, .6]], [G.ball(.02, 8, 6), '#ff7aff', [.4, 0, 7], 'head', [.042 * s, 1.745, .122], [0, 0, .35 * s], [1.5, .7, .6]], [G.horn(.3, .034, 1.1, 7), '#4a3a78', [.4, .4, 0], 'head', [.09 * s, 1.86, -.02], [-.5, 0, -.55 * s], , 0, 0, '#d8a4ff']]), ...fingers(1, 'L'), ...fingers(-1, 'R'), ...mir((s, k) => [[.24, 1.54, -.02, .34, .05, -.55, -.2], [.32, 1.51, .02, .26, .042, -1, .05]].map(([x, y, z, l, r, rz, rx]) => [G.horn(l, r, .8, 7), '#3a2c62', [.4, .5, 0], 'arm' + k, [x * s, y, z], [rx, 1.571 * -s, rz * s], , 0, 0, '#c88cff']))];
Object.assign(LOOKS, {
  spirit: { m: [{ parts: orb, shadow: false }, { fire: [-.2, -.1, .72] }], move: 'float', y: .85 },
  acolyte: { m: [['cowl', { gait: robed, lit: 1, dye: ['#4a3a86', '#d84cd0', '#000'] }], { parts: () => [...hood('#ff5ac8'), ...hands('#c8b4ea'), ...carry(dagger(), [-.41, .82, .1], .1, -.18, 1.42)] }], move: 'march', one: 1, raise: .7 },
  eyebat: { m: [['eyebat', { gait: [.55, -1, .85, 3], tone: [0, 1.15, 1.7, 1], lit: 1.2 }]], move: 'fly', y: .7, beat: 12, tilt: -.5 },
  darkmage: { m: [['smage', { tone: [0, 1.2, 2.1, 1], lit: 2.4 }], { fire: [1.72, .40, .5, -.45] }], move: 'glide', y: .08, max: 60 },
  ghostflame: { m: [{ parts: phantom }, { fire: [1.05, -.1, .7] }], move: 'float', y: .1 },
  warlock: { m: [['warlock', { tone: [0, 1.15, 2.2, 1], lit: 2.6, hi: true }], { fire: [1.72, .28, .55, -.40] }], move: 'glide', y: .1, max: 24 },
  karasu: { m: [{ cast: [{ name: 'karasu', hi: true, lit: 1.7, tone: [0, 1.15, 2, 1] }], hold: () => withDetail(1, crowmask) }, ['wings', { on: 2, pin: [0, 1.40, -.13], at: [0, .05, -.13], size: 1.5, beat: 2.6, gait: [.1, -1, .3, 3], tone: [0, 1.15, 2.3, 1], lit: 1.4, hi: true }], ['wstaff', { on: 12, pin: [0, .86, 0], at: [0, 0, 0], rot: [1.571, 0, 0], size: .98, tone: [0, 1.15, 1.35, 1], lit: 1.15, hi: true }], { fire: 1, bone: 12, along: [.72], size: .62 }, { fire: [.06, -.12, .7] }, { fire: [.08, .1, .5, .16] }, { fire: [.08, .1, .5, -.16] }], max: 9 },
});
/* ---------- the giant snake's jungle ---------- */
// the end of a giant tail, one unit long, straight up
const snaketail = () => { const r = t => .175 * (1 - t) ** .62 + .004, N = 22, M = 12, P = [], I = [], shell = (k, dz, w) => { const P = [], I = []; for (let i = 0; i <= N; i++) { const t = i / N; for (let j = 0; j <= M; j++) { const a = j / M * 6.2832; P.push(Math.sin(a) * r(t) * k * w, t, Math.cos(a) * r(t) * k + dz * r(t)); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * (M + 1) + j; I.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  return [[shell(1, 0, 1), '#0f6a68', [.42, .1, 0], null, [0, 0, 0], , , 0, 0, '#5fd0a4'], [shell(.8, .3, .9), '#c9c68a', [.5, 0, 0], null, [0, 0, 0], , , 0, 0, '#f0eec0'], ...[...Array(10)].map((_, i) => { const t = .05 + i * .088; return [G.horn(.17 - i * .011, .036 - i * .0024, .8, 5), '#0a3a42', [.4, .1, .05], null, [0, t, -r(t) * .9], [-.8, 0, 0], , 0, 0, '#7af0b0']; })]; };
Object.assign(LOOKS, {
  cobra: { m: [['cobra', { gait: [.13, 1.7, 0, 4], lit: 2.4, dye: ['#2f86d8', '#e8dc9c', '#ffd23a'] }]], move: 'slide' },
  viper: { m: [['cobra', { gait: [.2, 2, 0, 4], lit: 2.6, dye: ['#8a34e8', '#e8a4ff', '#ffe23a'] }]], move: 'slide' },
  spitcobra: { m: [['cobra', { gait: [.12, 1.7, 0, 4], lit: 2.6, dye: ['#8cc81e', '#f4f09a', '#ff4a1a'] }]], move: 'slide' },
  coil: { m: [['asp', { gait: [.05, 1.6, 0, 4], lit: 2.4, dye: ['#2fae34', '#dff06a', '#ff5a1a'] }]], move: 'slide' },
  scorpion: { m: [['scorp', { gait: [.24, 0, 3, 2], lit: 1.7, tone: [0, 1.15, 1.5, 1] }]], move: 'crawl' },
  lizard: { m: [['lizard', { gait: [.5, .72, 9, 6.15], lit: 1.6, tone: [0, 1.1, 1.35, 1], hi: true }]], move: 'march', raise: 0, max: 24 },
  orochi: { m: [['orochi', { gait: [0, .84, 0, 9], lit: 2, tone: [0, 1.1, 1.35, 1], hi: true }], { parts: snaketail, whip: 1 }], max: 9 },
});
/* ---------- the peak of the demon claws ---------- */
const DEMON = [-1.15, 1.2, 1.3, 1];
const talons = (s, k) => { const x = .85 * s, z = .02, C = '#5a1238', T1 = '#ff8a9c', M = [.25, .15, .12]; return [[G.ball(.085, 12, 9), '#2a1c52', [.55, .1, 0], 'hand' + k, [x, 1.465, z], , [1.2, .8, 1.25]], ...[-1.5, -.5, .5, 1.5].map(q => [G.horn(.56 - Math.abs(q) * .05, .05, 1.15, 7), C, M, 'hand' + k, [x + .05 * s, 1.475, z + q * .052], [q * .16, 0, -1.2 * s], , 0, 0, T1]), [G.horn(.36, .045, 1, 7), C, M, 'hand' + k, [x - .01 * s, 1.45, z + .1], [1.1, 0, -1 * s], , 0, 0, T1]]; };
const fiendgear = () => [...talons(1, 'L'), ...talons(-1, 'R'), ...mir((s, k) => [[.27, 1.53, .0, .30, .055, -.7], [.36, 1.52, .0, .24, .046, -1]].map(([x, y, z, l, r, rz]) => [G.horn(l, r, .7, 7), '#2a2050', [.4, .3, 0], 'arm' + k, [x * s, y, z], [0, 1.571 * -s, rz * s], , 0, 0, '#c07cff']))];
Object.assign(LOOKS, {
  purplebat: { m: [['fbat', { gait: [.15, -1, .75, 3], tone: DEMON, lit: 1.5 }]], move: 'fly', y: 1.05, beat: 15 },
  redbat: { m: [['fbat', { gait: [.15, -1, .75, 3], tone: [-.28, 1.2, 1.3, 1], lit: 1.7 }]], move: 'fly', y: 1.1, beat: 13 },
  clawimp: { m: [['imp', { gait: [.2, .78, .7, 3], tone: DEMON, lit: 1.5 }]], move: 'hop', flap: 9 },
  wingimp: { m: [['imp', { gait: [.2, .78, .85, 3], tone: [-.55, 1.25, 1.2, 1], lit: 1.8 }]], move: 'fly', y: .75, beat: 12 },
  mauler: { m: [['mauler', { gait: [.55, .34, .46, 6.115], tone: [0, 1.2, 1.7, 1], lit: 1.7 }]], move: 'march', raise: .5 },
  gargoyle: { m: [['gargo', { gait: [.42, .55, .1, 1], tone: [0, 1.15, 1.35, 1], lit: 1.6, hi: true }]], move: 'hop', max: 24 },
  raiga: { m: [{ cast: [{ name: 'raiga', hi: true, lit: 1.8, tone: [0, 1.15, 1.6, 1] }], hold: () => withDetail(1, fiendgear) }, ['dwings', { on: 2, pin: [0, 1.30, -.06], at: [0, .02, -.1], size: 1.75, beat: 3, gait: [.12, -1, .32, 3], tone: [0, 1.15, 1.5, 1], lit: 1.3, hi: true }], { fire: [.05, -.1, .6, .2] }, { fire: [.05, .05, .5, -.22] }], max: 9 },
});
/* ---------- the lair of the red dragon ---------- */
Object.assign(LOOKS, {
  dragonling: { m: [['dling', { gait: [.2, .55, .8, 3], tone: [0, 1.1, 1.2, 1], lit: 1.6 }]], move: 'fly', y: .55, beat: 11 },
  hound: { m: [['hound', { gait: [.62, .56, .1, 1], tone: [0, 1.2, 1.7, 1], glow: [1.6, .55, .1, .2] }], { fire: [1.02, .5, .5] }, { fire: [1, .1, .45] }], move: 'hop' },
  clawdemon: { m: [['mauler', { gait: [.55, .34, .46, 6.115], tone: [0, .12, 2.6, 1], tint: '#ff4a2c', lit: 1.9 }]], move: 'march', raise: .5 },
  dragonegg: { m: [['degg', { lit: 2.2 }]], move: 'sit', max: 60 },
  flamegolem: { m: [['lgolem', { gait: walkers.igolem, lit: 2.4, tone: [0, 1.1, 1, 1] }], { fire: [1.78, .0, .95] }], move: 'march', sway: .1 },
  magmabeast: { m: [['kaiju', { gait: [.42, .6, .46, 6.13], lit: 2.2, tone: [0, 1.1, 1.3, 1], hi: true }], { fire: [1.7, .1, .6] }], move: 'march', raise: .6, max: 24 },
  ryu: { m: [['ryu', { gait: [0, 0, .25, 10], lit: 1.8, tone: [0, 1.12, 1.15, 1], hi: true }], { fire: [.02, .1, .6, .3] }, { fire: [.02, .1, .6, -.3] }], max: 9 },
});
const layer = (S, d, max, act) => {
  if (Array.isArray(d)) return new Crowd(S, null, max, { body: { name: d[0], ...d[1] }, act: d[1]?.on === undefined && act }); if (d.tails) { tails(); return new Crowd(S, null, max * d.tails, { body: d.o }); } if (d.parts) return new Crowd(S, d.parts(), max, { shadow: d.shadow !== false, act }); if (d.cast) return new Cast(S, d.hold?.() || null, max, typeof d.cast === 'function' ? d.cast() : d.cast); return null;
};
/* ---------- how a body gives way ----------
   Every enemy hangs on three springs: forward, to the side, and long or short. What it does pulls at them, and so does every blow it takes. */
const GIVE = { x: 0, y: 0, z: 0 };
// what it wants to do with its back right now
const posture = (g, e, four) => {
  const t = e.tell > 0 ? (1 - e.tell / (e.tellD || .8)) ** .6 : 0, T1 = g.time + e.ph0, P = GIVE, s = e.side || 1; P.k = 170; P.c = 15; P.x = P.y = P.z = 0;
  if (e.stun > 0) { P.x = four ? .3 : .34; P.y = Math.sin(T1 * 4) * .22; } else if (e.hitT > 0) P.k = 120;
  else if (t) { P.k = 260; P.c = 26; P.x = four ? .42 * t : -.5 * t; P.y = four ? 0 : .5 * s * t; P.z = -.24 * t; if (t > .8) P.y += Math.sin(g.time * 55) * .035; }
  else if (e.lunge > 0 || e.sw > .16) { P.k = 900; P.c = 38; P.x = four ? -.3 : .72; P.y = four ? 0 : -.55 * s; P.z = .42; }
  else if (e.leap) { P.k = 500; P.c = 32; P.x = four ? -.42 + e.leap.k * .8 : .5 - e.leap.k * .3; P.z = .34 - e.leap.k * .3; }
  else if (e.halt) { P.x = Math.sin(T1 * 2.3) * .045; P.y = Math.sin(T1 * .9) * .2; } else { P.x = (four ? .1 : .13) + Math.sin(e.ph * (four ? 1 : 2)) * (four ? .11 : .05); P.y = Math.max(-.4, Math.min(.4, (e.turn || 0) * .28)) + (four ? 0 : Math.sin(e.ph) * .13); P.z = four ? Math.cos(e.ph) * .07 : 0; }
  return P;
};
export const sway = (g, e, four, want) => {
  const S = e.give ||= { x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, t: g.time, hit: -9 }, P = want || posture(g, e, four), d = Math.min(.05, Math.max(0, g.time - S.t)), n = d > .02 ? 2 : 1, h = d / n; S.t = g.time;
  for (let i = 0; i < n; i++) { S.u += ((P.x - S.x) * P.k - S.u * P.c) * h; S.v += ((P.y - S.y) * P.k - S.v * P.c) * h; S.w += ((P.z - S.z) * P.k - S.w * P.c) * h; S.x += S.u * h; S.y += S.v * h; S.z += S.w * h; } return S;
};
// a blow: a: which way it drives. v: how hard, 1 is an ordinary cut. side: where the blade goes, -1 or 1
export const jolt = (g, e, a, v = 1, side = 0) => {
  const S = e.give ||= { x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, t: g.time, hit: -9 }, q = v / (1 + Math.max(0, e.r - .5) * (e.boss ? 2.6 : 1.5)), f = Math.cos(a - e.f), s = Math.sin(a - e.f) + side * .7; S.hit = g.time;
  S.x = Math.max(-.85, Math.min(.85, S.x + f * .42 * q)); S.y = Math.max(-.9, Math.min(.9, S.y + s * .4 * q)); S.z = Math.max(-.4, S.z - .16 * q); S.u += f * 5 * q; S.v += s * 6 * q; S.w -= 2 * q;
};
export class Kind {
  constructor(S, k, id) { const act = this.act = {}, L = this.L = k === 'rival' && RIVALS[id] || LOOKS[k]; this.max = L.max || 170; this.c = withDetail(.5, () => L.m.map(d => layer(S, d, this.max, act))); this.human = L.m.some(d => d.cast && !d.mask); this.four = act.value?.z > .5; }
  begin() { for (const c of this.c) c?.begin(); } end() { for (const c of this.c) c?.end(); } dispose() { for (const c of this.c) c?.dispose(); }
  put(g, x, y, z, ry, s, ph, fl, cut, gone, rx = 0, rz = 0, a, b, up, low, sy = 1, tl, bend) {
    this.L.m.forEach((d, i) => { const c = this.c[i];
      if (d.bone) { if (cut || gone > .5) return; jointAt(d.bone, a, b, up, _v, _q2); _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); for (const k of d.along) { _w.set(0, 0, k).applyQuaternion(_q2).add(_v).multiplyScalar(s).applyQuaternion(_q); g.fx.world.moving.push([x + _w.x, y + _w.y - .12 * s, z + _w.z, d.size * s * (1.2 - k * .35), ...(d.col || g.stage.look.fire)]); } return; }
      if (d.whip) return;
      if (d.fire) { if (!cut) { const n = Math.sin(ry), q = Math.cos(ry); let [Y, Z, , X = 0] = d.fire; const V = this.act.value; if (bend && V) { // the flame goes where the back goes
        const H = V.x, o = this.four, u = o ? Z / V.y : Math.min(1.2, Math.max(0, Y / H)), w = o ? bend.x * Math.min(1, Math.max(-.4, u)) : bend.x * u * (.45 + .55 * u), v = bend.y * u * (o ? .8 : 1), p = H * (o ? .5 : .12), c = Math.cos(w), i = Math.sin(w); Z += bend.z * (o ? V.y * u : H * .3 * u); const h = Y - p, r = h * i + Z * c; Y = p + h * c - Z * i; Z = r * Math.cos(v) - X * Math.sin(v); X = X * Math.cos(v) + r * Math.sin(v); }
        g.fx.world.moving.push([x + (n * Z + q * X) * s, y + Y * s, z + (q * Z - n * X) * s, d.fire[2] * s * (1 - Math.abs(gone)), ...(d.col || g.stage.look.fire)]); } return; }
      if (d.tails) { if (cut) return; const n = tl?.n ?? d.tails, fan = tl?.fan ?? this.L.fan ?? .6, lift = tl?.lift ?? 0, beat = tl?.beat ?? 1; _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); _v.set(...d.at).multiplyScalar(s).applyQuaternion(_q); for (let j = 0; j < n; j++) { const w = n > 1 ? j / (n - 1) * 2 - 1 : 0; _q2.setFromEuler(_e.set(-.5 + Math.abs(w) * .16 + lift + Math.sin(g.time * 2.1 * beat + j * 1.3) * .08, 0, -w * fan + Math.sin(g.time * 1.5 * beat + j * 2) * .07, 'ZXY')); _e.setFromQuaternion(_q2.premultiply(_q), 'YXZ'); c.add(x + _v.x + Math.cos(ry) * w * .07 * s, y + _v.y, z + _v.z - Math.sin(ry) * w * .07 * s, _e.y, s * d.size * (1 - Math.abs(w) * .1), g.time * 2.4 + ph * .2 + j * 1.3, fl, 0, gone, _e.x, _e.z); } return; }
      const o = d[1]; if (o?.on !== undefined) { if (cut) return; jointAt(o.on, a, b, up, _v, _q2); _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); if (o.rot) _q2.multiply(_q3.setFromEuler(_e.set(...o.rot, 'XYZ'))); const k = o.size || 1; _w.set(...o.pin).multiplyScalar(-k).applyQuaternion(_q2).add(_v); _v.set(...o.at); if (o.rot) _q2.multiply(_q3.invert()); _w.add(_v.applyQuaternion(_q2)).multiplyScalar(s).applyQuaternion(_q); if (o.rot) _q2.multiply(_q3.invert()); _e.setFromQuaternion(_q.multiply(_q2), 'YXZ'); c.add(x + _w.x, y + _w.y, z + _w.z, _e.y, s * k, o.beat ? g.time * o.beat : ph, fl, 0, gone, _e.x, _e.z); return; }
      // a mask is made for a head: it is lifted out of the place where that head would be
      if (d.mask) { if (cut && s < .01) return; const k = s * d.mask; jointAt(BONES.head, REST, REST, 0, _w, _q2); _w.y += .04; _v.copy(_w).multiplyScalar(-k).applyQuaternion(_q.setFromEuler(_e.set(rx, ry, rz, 'YXZ'))); c.add(x + _v.x, y + _v.y + .36 * s, z + _v.z, ry, k, REST, REST, 0, 0, fl, 0, gone, rx, rz); return; }
      if (d.cast) c.add(x, y, z, ry, s, a, b, up, low, fl, cut, gone, rx, rz); else c.add(x, y, z, ry, s, ph, fl, cut, gone, rx, rz, sy, bend); });
  }
  draw(g, e) {
    const L = this.L, t = e.tell > 0 ? e.tell : 0, wide = e.tellD || .8, k = t ? 1 - t / wide : 0, s = e.size * 1.08, gone = Math.max(0, 1 - e.born * 1.7) || (e.veil > .02 ? -e.veil : 0), fl = e.stun > 0 ? g.fight ? -.025 : -.75 : e.slowT > 0 && e.slow > .2 ? g.fight ? -.035 : -.35 : t ? .08 + .5 * k * k : Math.max(e.fl * .13, e.elite ? .14 : 0), lu = e.lunge > 0 ? e.lunge * 2 : 0, shiver = g.stop > 0 && !g.still && e.give && g.time - e.give.hit < .03 ? Math.sin(performance.now() * .11) * .055 : 0, x = e.x + Math.sin(e.f) * lu + shiver, z = e.z + Math.cos(e.f) * lu, up = (e.air > 0 ? Math.sin(e.air / e.airD * Math.PI) * 2.1 : 0) + (e.y || 0), T1 = g.time, m = L.move, hit = e.lunge > 0 ? Math.sin((1 - e.lunge / .25) * 3.1) : 0, sore = e.hitT > 0 ? Math.min(1, e.hitT * 5) : 0, S = sway(g, e, this.four); if (L.duel) return this.duel(g, e, s, gone, x, up, z);
    if (m === 'hop') { const fly = e.leap ? 1 : 0; return this.put(g, x, up + (fly ? 0 : Math.abs(Math.sin(e.ph)) * .13) - (t ? k * .1 * s : 0), z, e.f, s, L.flap ? T1 * L.flap * (fly ? 1.8 : 1) + e.ph : e.ph, fl, 0, gone, fly ? -.35 + e.leap.k * .9 : t ? 0 : Math.sin(e.ph) * .07 + hit * .1 - sore * .12, sore * .1 * e.side, 0, 0, 0, 0, t ? 1 - k * .16 : 1 - sore * .06, undefined, S); }
    if (m === 'crawl') { const fly = e.leap ? 1 : 0; return this.put(g, x, up - (t ? k * .08 * s : 0), z, e.f, s, e.ph * 1.4, fl, 0, gone, fly ? -.3 + e.leap.k * .6 : t ? 0 : hit * .12, 0, 0, 0, 0, 0, t ? 1 - k * .14 : 1, undefined, S); }
    if (m === 'float') return this.put(g, x, up + (L.y ?? .55) + Math.sin(T1 * 3 + e.ph) * .13, z, e.f, s * (t ? 1 + k * .22 + Math.sin(t * 40) * .04 : 1), T1 * 3 + e.ph, fl, 0, gone, t ? -.3 * k : .12 + hit * .3 - sore * .6, Math.sin(T1 * 1.9 + e.ph) * .09 - S.y * .4, 0, 0, 0, 0, 1, undefined, S);
    if (m === 'fly') return this.put(g, x, up + (L.y ?? 1) * (e.leap ? 1 - e.leap.dive * .75 : 1) + Math.sin(T1 * 3 + e.ph) * .16, z, e.f, s, T1 * (L.beat || 13) * (e.leap ? .3 : 1) + e.ph, fl, 0, gone, (e.leap ? .45 : t ? -.4 * k : .12) + (L.tilt || 0) + Math.min(0, S.x) * .5, Math.sin(T1 * 2.2 + e.ph) * .12 - S.y * .5, 0, 0, 0, 0, 1, undefined, S);
    if (m === 'glide') return this.put(g, x, up + (L.y ?? .1) + Math.sin(T1 * 2.6 + e.ph) * .07, z, e.f + Math.sin(T1 * 2 + e.ph) * .07 - hit * .6, s, T1 * 2.4 + e.ph, fl, 0, gone, t ? 0 : .08, Math.sin(T1 * 1.7 + e.ph) * .045 - S.y * .1, 0, 0, 0, 0, 1, undefined, S);
    // on two legs, with a weapon or bare fists. one: only the right arm strikes
    if (m === 'march') { const w = L.one ? 200 : 100, lift = (L.raise ?? 1) * (t ? k ** .6 : e.sw > 0 ? Math.max(0, (e.sw / .42 - .62) / .38) : hit), busy = t > 0 || e.sw > 0 || e.lunge > 0, st = Math.sin(e.ph); return this.put(g, x, up + Math.abs(Math.cos(e.ph)) * .07 * s * (busy ? 0 : 1), z, e.f, s, busy ? w + Math.min(.99, lift) : e.leap ? w + .8 * (1 - e.leap.k) : e.ph, fl, 0, gone, e.leap ? .25 : t || e.sw > 0 ? 0 : .04, busy ? 0 : st * (L.sway ?? .06), 0, 0, 0, 0, 1, undefined, S); }
    if (m === 'slide') return this.put(g, x, up, z, e.f + Math.sin(e.ph * .8) * .16, s, e.ph * .7 + T1 * 2, fl, 0, gone, e.leap ? .5 : 0, Math.sin(e.ph * .8 + 1) * .05, 0, 0, 0, 0, t ? 1 + k * .12 : 1 - hit * .12, undefined, S);
    if (m === 'sit') { const q = e.life > 0 ? 1 - Math.min(1, e.life / 2) : 0; return this.put(g, x, up, z, e.f0 ??= Math.random() * 6, s * (1 + Math.sin(T1 * (4 + q * 26) + e.ph) * (.025 + q * .05)), 0, q > 0 && Math.sin(T1 * 30) > .3 ? .5 : fl, 0, gone, 0, Math.sin(T1 * (3 + q * 30) + e.ph) * (.02 + q * .08)); }
    // bodies with bones
    const big = L.big, stand = L.stand, shot = L.shoots; let a = big ? at('walk', e.ph * .145) : stand ? at('float', T1 * .6 + e.ph * .02) : at('run', e.ph * .145), b = a, u = 0, w = 0; if (e.halt) a = at('rest', T1 + e.ph);
    if (e.leap) { b = at(L.dash || 'stab', .6); u = 1; w = .8; } else if (e.stun > 0) { b = at('hit', .4); u = w = 1; } else if (t) { b = shot ? at(shot, .1 + k * .3) : at('chop', k * .4); u = 1; w = shot ? 0 : .8; } else if (e.sw > 0) { b = shot ? at(shot, .8 - e.sw * .8) : at('chop', .4 + (1 - e.sw / .42) * .32); u = Math.min(1, e.sw * 8); w = shot ? 0 : u * .7; } else if (e.lunge > 0) { b = at(L.hit || 'cut1', .3 + (1 - e.lunge / .25) * .4); u = 1; } else if (e.fl > 0) { b = at('hit', .3); u = e.fl * .7; }
    this.put(g, x, up + (stand ? .2 + Math.sin(T1 * 3 + e.ph) * .1 : 0), z, e.f, s, 0, fl, 0, gone, (stand ? .14 : 0) + S.x * .3, -S.y * .2, a, b, u, w);
  }
  // somebody with a sword, who moves like you do
  duel(g, e, s, gone, x, y, z) {
    const t = e.tell > 0 ? 1 - e.tell / e.tellD : 0, M = MOVES[(e.step1 || 0) % MOVES.length], go = Math.min(1, e.pace || 0), run = at('sprint', e.ph * .13), stand = at('guard', g.time / 2.6 + e.ph0); let a = go > .5 ? run : stand, b = stand, up = 0, low = 0;
    if (e.greet > 0) { a = b = at('greet', Math.min(.999, 1 - e.greet / 1.75)); up = low = 1; } else if (e.leap) { b = at('draw', Math.min(.99, .1 + e.leap.k * .8)); up = low = 1; } else if (e.open > 0) { b = at('flinch', .42 + .1 * Math.sin(g.time * 5)); up = low = 1; } else if (e.rest > .12) { b = at('brace', .3 + .12 * Math.sin(g.time * 7)); up = low = Math.min(1, e.rest * 4); } else if (t && e.iai) { b = at('iai', g.time / 1.2); up = low = Math.min(1, t * 7); } else if (e.stun > 0 || e.hitT > 0) { b = at('flinch', .5 - Math.min(.45, e.hitT || .2)); up = low = 1; } else if (e.wardT > 0) { b = at('ward', g.time); up = 1; low = 1 - go; } else if (t) { b = at(M[0], M[1] * Math.min(1, t * 1.5) ** .7); up = Math.min(1, t * 6); low = up; } else if (e.sw > 0) { b = at(M[0], M[1] + (1 - M[1]) * (1 - e.sw / .42) ** .8); up = low = Math.min(1, e.sw * 9); } else { a = stand; b = run; up = low = go; }
    this.put(g, x, y, z, e.f, s, 0, Math.max(g.fight?.ending ? 0 : Math.min(.03, e.fl * .03), t > 0 ? t * t * .7 : 0), 0, gone, e.give.x * .3, -e.give.y * .22, a, b, up, low);
  }
  // thrown through the air or knocked over, then it lies still for a while
  drop(g, q) {
    const W = g.fight ? 0 : 1, T1 = q.how === 'up' ? .62 : .34, j = Math.min(1, q.t / T1), h = Math.sin(j * Math.PI) * (q.how === 'up' ? 1.9 : .35), lie = j ** .8, rest = Math.max(0, q.t - T1), b = rest < .22 ? Math.sin(rest / .22 * Math.PI) * .12 : 0, gone = Math.max(0, (q.t / q.d - .7) / .3), f = q.a + Math.PI, y = h + b + lie * .2 * q.size; if (rest > 0) q.vx = q.vz = 0;
    if (this.L.duel || this.human) { const w = at('die', q.t * 1.25); return this.put(g, q.x, h + b, q.z, f, q.size * 1.08, 0, q.t < .08 ? W : 0, 0, gone, -h * .3, 0, w, w, 0, 0); }
    if (this.L.move === 'float') return this.put(g, q.x, (this.L.y ?? .55) * (1 - lie) + h, q.z, f, q.size * (1 - lie * .5), q.t * 9, q.t < .08 ? W : 0, 0, Math.min(1, q.t / T1), -lie, 0);
    this.put(g, q.x, y, q.z, f + q.spin * lie, q.size * 1.08, 1 + q.t * (rest ? 0 : 6), q.t < .08 ? W : 0, 0, gone, -lie * (q.how === 'up' ? 1.35 : .9), lie * (q.spin > 0 ? 1 : -1) * (q.how === 'up' ? .5 : 1.25));
  }
  // cut in two
  fall(g, q) { if (q.how) return this.drop(g, q); const k = q.t / q.d, o = k * 1.15, w = at('hit', k * .5), h = /fly|float/.test(this.L.move) ? (this.L.y || .6) * (1 - k) : 0; for (const s of [1, -1]) this.put(g, q.x + Math.cos(q.f) * s * -o * .6, h + (s > 0 ? Math.max(0, .55 * Math.sin(k * 3)) * q.size : -.02), q.z - Math.sin(q.f) * s * -o * .6, q.f, q.size * 1.08, 1, k < .15 && !g.fight ? 1 : 0, s, Math.max(0, k * 1.5 - .5), s > 0 ? -k * 1.1 : k * .4, s * k * .8, w, w, 0, 0); }
}

// how close it comes to you: nobody walks through anybody
export const keep = e => e.r * 1.25 + .6;
/* ---------- what they do. Each returns how fast to walk: 1 towards you, 0 stand still, -1 away ---------- */
const tell = (e, t, cd) => { e.tell = e.tellD = t; e.cd = cd; };
// flies at you in an arc or a straight dive, and hurts what it lands on
const spring = (g, e, a, L, T0, y, dive) => { e.leap = { a, v: L / T0, t: 0, T: T0, y, k: 0, dive: 0, flat: dive, hit: 0 }; };
// they take turns: only so many jump or shoot in the same moment
const turn = (g, k, gap) => { const w = (g[k] || 0) - g.time; if (w > 0 && w <= gap) return false; g[k] = g.time + gap; return true; };
// where you fight by hand they stand around you, and step in one after the other
const SHY = { run: 1, weave: 1, leap: 1, bat: 1, charge: 1, shoot: 1 };
const circle = (g, e, q, dt) => {
  const F = g.fight, near = e.r + 1.45 + (e.ph0 % 1) * .8; if (q > near + .5) return null; if (e.cd <= 0 && !F.ending && turn(g, 'biteAt', g.gap())) { tell(e, .5 / Math.min(1.25, g.df.spd), rnd(1.5, 2.6)); e.blow = 1; return 0; }
  const s = (e.r < .6 ? .9 : .5) * e.side * dt, a = Math.atan2(g.p.x - e.x, g.p.z - e.z); e.x += Math.cos(a) * s; e.z -= Math.sin(a) * s; e.ph += dt * 5; return q < near - .4 ? -.7 : 0;
};
// a blow with teeth or claws: a short jump at you, and it only hurts if you are still there
const snap = (g, e, q) => { const m = Math.min(1.7, Math.max(0, q - keep(e) - .05)); e.blow = 0; e.lunge = .25; e.kx += Math.sin(e.f) * m * 9; e.kz += Math.cos(e.f) * m * 9; g.later.push([.08, () => { const p = g.p; if (!e.dead && !(e.hitT > 0) && !(e.stun > 0) && Math.hypot(p.x - e.x, p.z - e.z) < e.r + 1.5) { g.hurt(e.dmg, e); const d = D.FOES[e.k]; if (d.chill && g.state === 'play') g.chill(d.chill); } }]); };
// how a swordsman strikes: [pose, how much of it is winding up]
const MOVES = [['cutA', .3], ['cutB', .26], ['reap', .3], ['heavy', .36]];
export const HABITS = {
  // keeps a sword's length away, circles, then one to three cuts in a row
  blade: (g, e, q, d) => {
    e.step1 ??= 0; e.pace = 0; const F = g.fight, far = 2.7; if (e.more > 0 && e.cd <= 0) { e.more--; e.step1++; tell(e, .34 / Math.min(1.2, g.df.spd), .42); e.blow = 1; return 0; } if (e.sw > 0) return 0;
    if (q < far + .7 && e.cd <= 0 && (e.tough || turn(g, 'biteAt', g.gap()))) { e.step1 = Math.random() * (e.tough ? 4 : 3) | 0; e.more = d.row ? 1 + (Math.random() * d.row | 0) : 0; tell(e, (e.step1 === 3 ? .8 : .62) / Math.min(1.25, g.df.spd), .42); e.blow = 1; return 0; }
    const go = q > far + .3 ? 1 : q < far - .7 ? -.6 : 0; if (q < far + 2) { e.turn = 1.2 * e.side; if (Math.random() < .004) e.side = -e.side; } e.pace = go > 0 ? (q > 6 ? 1 : .45) : .25; return go || .3;
  },
  // the one in the stone ring: he keeps his distance, answers every blow he catches, strikes in rows, and now and then crosses the whole ring in one stroke
  rival: (g, e, q) => {
    e.step1 ??= 0; e.pace = 0; const F = g.fight, hot = e.two2 ? 1 : 0, rate = Math.min(1.35, g.df.spd) * (1 + hot * .16); if (e.greet > 0 || F.ending) return 0; if (e.rest > 0) return q < 2 ? -.35 : 0;
    if (e.more > 0 && e.cd <= 0) { e.more--; e.step1 = e.more ? e.step1 + 1 : Math.random() < .5 ? 3 : 2; tell(e, (e.step1 % 4 === 3 ? .6 : .36) / rate, .42); e.blow = 1; return 0; } if (e.sw > 0) return 0;
    if (e.dashT <= 0 && e.cd <= 0 && q > 3 && q < 9) { e.iai = 1; e.dashT = rnd(6, 9) - hot * 2; tell(e, .95 / rate, 2); e.aim = e.f; g.zone({ x: e.x, z: e.z, ang: e.f, len: q + 3.4, w: 1.5, dl: .95 / rate, own: e, d: 0, mute: 1, col: g.stage.look.warn }); sfx('aim'); return 0; }
    if (q < 3.5 && e.cd <= 0) { e.step1 = Math.random() * 3 | 0; e.more = 1 + (Math.random() * (2 + hot) | 0); tell(e, .56 / rate, .42); e.blow = 1; return 0; }
    const far = 2.9; if (Math.random() < .006) e.side = -e.side; e.turn = 1.25 * e.side; const go = e.cd > .5 ? (q > far + 1.4 ? .8 : q < far ? -.7 : .32) : 1; if (go === 1) e.turn = .25 * e.side; e.pace = go === 1 && q > 5 ? 1 : .3; return go;
  },
  run: () => 1,
  weave: (g, e) => { e.turn = Math.sin(g.time * 3 + e.ph0) * .75; return 1; },
  bat: (g, e) => { e.turn = Math.sin(g.time * 4.6 + e.ph0) * 1.15 + Math.sin(g.time * 1.7 + e.ph0 * 3) * .5; return .8 + .5 * Math.sin(g.time * 2.3 + e.ph0); },
  leap: (g, e, q) => { if (q > 2 && q < 6.2 && e.cd <= 0 && turn(g, 'leapAt', .28)) { tell(e, .5, rnd(2.6, 4)); return 0; } e.turn = Math.sin(g.time * 2 + e.ph0) * .3; return 1; },
  dive: (g, e, q) => { if (q < 8 && e.cd <= 0 && turn(g, 'leapAt', .28)) { tell(e, .6, rnd(2.6, 3.8)); g.zone({ x: e.x, z: e.z, ang: e.f, len: q + 4, w: 1.1, dl: .6, own: e, d: 0, mute: 1 }); e.aim = e.f; return 0; } e.turn = q < 6.5 ? 1.35 * e.side : .3 * e.side; return 1; },
  charge: (g, e, q) => { if (q > 2.6 && q < 8 && e.cd <= 0 && turn(g, 'leapAt', .28)) { tell(e, .75, rnd(3, 4)); e.aim = e.f; g.zone({ x: e.x, z: e.z, ang: e.f, len: 7, w: e.r * 2.2, dl: .75, own: e, d: 0, mute: 1 }); return 0; } return 1; },
  shoot: (g, e, q, d) => { const far = d.far || 9.5; if (q < far) { if (e.cd <= 0 && (e.elite || turn(g, 'shotAt', .4))) tell(e, .65, rnd(2.5, 3.1)); return q < far * .53 ? -.7 : 0; } return 1; },
  mage: (g, e, q, d) => { if (q < 11) { if (e.cd <= 0) { tell(e, .5, rnd(3.2, 4.2)); const p = g.p, n = d.n || 1; for (let i = 0; i < n; i++) { const w = Math.random() * TAU, o = i ? rnd(2, 3.4) : 0; g.zone({ x: p.x + p.vx * .35 + Math.sin(w) * o, z: p.z + p.vz * .35 + Math.cos(w) * o, r: d.zr || 1.9, dl: 1.15 + i * .15, d: e.dmg, own: e, col: g.stage.look.warn, fn: z => g.blast(z.x, z.z, d.cast || 'fire', z.r) }); } } return q < 6 ? -.7 : 0; } return 1; },
  bomb: (g, e, q, d) => { if (q < 2.1 && !(e.tell > 0)) { tell(e, .75, 9); g.zone({ x: e.x, z: e.z, r: d.zr || 2.6, dl: .75, d: e.dmg, own: e, col: g.stage.look.warn }); return 0; } e.turn = Math.sin(g.time * 2.4 + e.ph0) * .4; return 1; },
  slam: (g, e, q, d) => { if (q < e.r + 2 && e.cd <= 0) { tell(e, .85, 2.6); const p = g.p, r = e.elite ? 3.8 : 2.7; g.zone({ x: e.x + (p.x - e.x) / q * 1.2, z: e.z + (p.z - e.z) / q * 1.2, r, dl: .85, d: e.dmg, own: e, col: g.stage.look.warn, fn: o => { g.blast(o.x, o.z, d.cast || 'dust', r); g.shake = Math.max(g.shake, .3); } }); return 0; } return 1; },
  egg: (g, e, q, d) => { e.life ??= d.hatch || 7; return 0; },
};
// one enemy, one slice of time. Returns true when it is gone
export function think(g, e, dt) {
  if (e.post0 && g.quests.guards(e, Math.hypot(g.p.x - e.x, g.p.z - e.z))) return false; const p = g.p, d = D.FOES[e.k], dx = p.x - e.x, dz = p.z - e.z, q = Math.hypot(dx, dz) || 1, habit = Array.isArray(d.do) ? d.do[e.turnN % d.do.length] : d.do; let v = e.spd; if (e.slowT > 0) { e.slowT -= dt; v *= 1 - e.slow; } else e.slow = 0;
  if (e.life !== undefined && (e.life -= dt) <= 0) { if (d.into) { hatch(g, e, d); return true; } }
  if (e.leap) { // in the air
    const j = e.leap; j.t += dt; j.k = Math.min(1, j.t / j.T); const m = j.v * dt; e.x += Math.sin(j.a) * m; e.z += Math.cos(j.a) * m; e.f = j.a; if (j.flat) j.dive = Math.sin(Math.min(1, j.k * 1.15) * Math.PI); else e.y = Math.sin(j.k * Math.PI) * j.y; if (!j.hit && Math.hypot(p.x - e.x, p.z - e.z) < e.r + .75) { j.hit = 1; g.hurt(e.dmg * .75, e); if (d.chill) g.chill(d.chill); if (g.state !== 'play') return false; } if (j.k >= 1) { e.leap = null; e.y = 0; e.cd = Math.max(e.cd, 1); g.fx.dust(e.x, e.z, .8, 1); } return false;
  }
  const sword = habit === 'blade' || habit === 'rival'; if (!(e.tell > 0 && e.aim !== undefined) && !(sword && e.sw > .2)) e.f = Math.atan2(dx, dz); if (e.wardT > 0) e.wardT -= dt; if (habit === 'rival') { for (const k of ['greet', 'rest', 'dashT']) if (e[k] > 0) e[k] -= dt; }
  if (e.tell > 0) { e.tell -= dt; if (e.tell > 0) return false; e.sw = .42; e.turnN++;
    if (e.iai) { e.iai = 0; e.sw = 0; const L = Math.min(11, q + 2.6); spring(g, e, e.aim, L, .2, 0, true); e.aim = undefined; e.rest = 1.25; g.fx.line(e.x, e.z, e.f, L + 1, .5, { col: '#fff', d: .4, y: 1.1 }); sfx('draw'); return false; }
    if (e.blow && !sword) { e.turnN--; e.sw = 0; snap(g, e, q); return false; }
    if (sword) { e.blow = 0; const w = MOVES[e.step1 % 4], wide = e.step1 % 4 === 3 ? .7 : 1.25, m = Math.min(1.9, Math.max(0, q - 1.7)); e.kx += Math.sin(e.f) * m * 9; e.kz += Math.cos(e.f) * m * 9; if (!(e.more > 0)) { e.cd = rnd(1.2, 2.2) * (e.tough ? .8 : 1.2); if (habit === 'rival') { e.rest = 1.05; e.cd = rnd(1.5, 2.1); } } sfx('swing'); g.later.push([.07, () => { const p = g.p; if (e.dead || e.stun > 0 || e.hitT > 0) return; g.fx.arc(e.x, e.z, e.f, { arc: wide * 2, r0: 1.5, r1: 2.7 * e.size, col: d.light || '#fff', dir: w[0] === 'cutB' ? -1 : 1, d: .2, lamp: 5 }); const a = Math.atan2(p.x - e.x, p.z - e.z), o = Math.abs((a - e.f + 9.4248) % 6.2832 - 3.1416); if (Math.hypot(p.x - e.x, p.z - e.z) < e.r + 2.3 && o < wide) g.hurt(e.dmg * (e.step1 % 4 === 3 ? 1.4 : 1), e); }]); return false; }
    if (habit === 'leap') { spring(g, e, e.f, Math.min(6.4, q + 1), .46, 1.25); return false; }
    if (habit === 'dive') { spring(g, e, e.aim, q + 4, .5, 0, true); e.aim = undefined; e.side = -e.side; return false; }
    if (habit === 'charge') { spring(g, e, e.aim, 7, .36, 0, true); e.aim = undefined; return false; }
    // some vanish after a spell and come back somewhere else
    if (d.blink) { g.blast(e.x, e.z, d.cast || 'dark', 1.6, 1); const w = Math.random() * TAU, r = rnd(5.5, 7); e.x = p.x + Math.sin(w) * r; e.z = p.z + Math.cos(w) * r; e.born = .1; g.blast(e.x, e.z, d.cast || 'dark', 1.6, 1); }
    if (habit === 'shoot') { const n = d.bolts || 1; for (let i = 0; i < n; i++) g.sp.shoot(e.x, e.z, e.f + (i - (n - 1) / 2) * .3, d.v || (n > 1 ? 8.5 : 10), e.dmg * .75, d.shot); }
    if (habit === 'bomb') { e.dead = true; g.blast(e.x, e.z, d.cast || 'fire', 2.6); g.item('gem', e.x, e.z, 2); if (d.chill && q < 2.9) g.chill(d.chill); for (const o of g.foes) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.z - e.z) < 2.6) g.hurtFoe(o, 40 * g.stage.mult * g.df.hp, { src: 'dot' }); return true; }
    return false; }
  e.turn = 0; const ring = g.fight && SHY[habit] ? circle(g, e, q, dt) : null, go = ring ?? HABITS[habit](g, e, q, d); e.halt = !go;
  if (go && !(e.tell > 0)) { const a = e.f + e.turn * Math.min(1, q / 3); if (q > e.r + .35 || go < 0) { e.x += Math.sin(a) * v * go * dt; e.z += Math.cos(a) * v * go * dt; } e.ph += dt * v * 3.4; if (e.turn > .5 || e.turn < -.5) e.f = a; }
  if (!g.fight && q < e.r + .55 && e.cd <= 0 && habit !== 'bomb' && habit !== 'slam' && habit !== 'egg') { e.cd = .9; e.lunge = .25; g.hurt(e.dmg, e); if (d.chill) g.chill(d.chill); }
  if (e.lunge > 0) e.lunge -= dt; return false;
}
// what comes out of an egg, or out of something that breaks apart
export function hatch(g, e, d) { for (let i = 0, n = d.n || 3; i < n; i++) { const a = i / n * TAU + e.ph, o = g.spawn(d.into, e.x + Math.sin(a) * .7, e.z + Math.cos(a) * .7); if (o) { o.born = .3; o.kx = Math.sin(a) * 9; o.kz = Math.cos(a) * 9; } } g.blast(e.x, e.z, d.cast || 'goo', 1.4); }
