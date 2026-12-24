// Upright or sideways, as the player likes it. A web page may not turn a phone, so the game turns itself: it works with the rotation lock on, too.
// W, H: the size of the game as the player sees it. turn: 0 not turned, 1 a quarter to the right, -1 a quarter to the left
export const pane = { W: innerWidth, H: innerHeight, turn: 0 };
const SWAP = { width: 'height', height: 'width', landscape: 'portrait', portrait: 'landscape' }, media = [], pans = [];
const list = rules => { for (const r of rules) { if (r.media) { if (/width|height|orientation/.test(r.media.mediaText)) media.push([r.media, r.media.mediaText]); list(r.cssRules); } else if (/^pan-[xy]$/.test(r.style?.touchAction)) pans.push([r.style, r.style.touchAction]); } };
try { for (const s of document.styleSheets) list(s.cssRules); } catch {}
// where the notch and the bottom bar end up: the game's top, bottom, left, right
const SIDES = { 0: ['top', 'bottom', 'left', 'right'], 1: ['right', 'left', 'top', 'bottom'], '-1': ['left', 'right', 'bottom', 'top'] };
// way: 'auto' follows the phone, 'tall' upright, 'wide' sideways. Returns true when something has changed
export function hold(way, touch) {
  const w = innerWidth, h = innerHeight, tall = h > w, want = way === 'tall' ? true : way === 'wide' ? false : tall, V = pane, was = V.turn, W = V.W, H = V.H;
  V.turn = !touch || want === tall ? 0 : !want ? 1 : (window.screen.orientation?.angle ?? window.orientation) % 360 === 270 || window.orientation === -90 ? 1 : -1; V.W = V.turn ? h : w; V.H = V.turn ? w : h;
  const b = document.body.style, r = document.documentElement.style;
  if (V.turn) { Object.assign(b, { position: 'fixed', left: 0, top: 0, width: V.W + 'px', height: V.H + 'px', transformOrigin: '0 0', transform: V.turn > 0 ? `translateX(${w}px) rotate(90deg)` : `translateY(${h}px) rotate(-90deg)` }); r.setProperty('--vw', V.W / 100 + 'px'); r.setProperty('--vh', V.H / 100 + 'px'); }
  else if (was) { for (const k of ['position', 'left', 'top', 'width', 'height', 'transformOrigin', 'transform']) b[k] = ''; r.removeProperty('--vw'); r.removeProperty('--vh'); }
  if (V.turn !== was) {
    for (const [m, t] of media) m.mediaText = V.turn ? t.replace(/width|height|landscape|portrait/g, k => SWAP[k]) : t; for (const [s, t] of pans) s.touchAction = V.turn ? 'pan-x pan-y' : t;
    ['--t', '--b', '--sl', '--sr'].forEach((k, i) => { const s = SIDES[V.turn][i]; r.setProperty(k, `var(--safe-area-inset-${s},env(safe-area-inset-${s},0px))`); });
  }
  return V.turn !== was || V.W !== W || V.H !== H;
}
// where a finger or the mouse is, seen by the player
export const at = e => { const V = pane; return V.turn > 0 ? { x: e.clientY, y: innerWidth - e.clientX } : V.turn < 0 ? { x: innerHeight - e.clientY, y: e.clientX } : { x: e.clientX, y: e.clientY }; };
