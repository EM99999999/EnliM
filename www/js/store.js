// Ads and real-money purchases. In a browser every ad and payment is a clearly marked test.
// In the phone app shell.js sets window.RoninsGateStore = { ad(place) -> Promise<bool>, buy(id, usd) -> Promise<bool>, test }. Without buy, only a test app may pretend to sell.
// ad() must resolve true only when the ad was watched to the end, buy() only when the store confirmed the payment.
const live = () => window.RoninsGateStore, SECONDS = 5;
export let why = ''; // why there was no ad
let box, busy = false;
const show = html => { box ||= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'store' })); box.hidden = false; box.innerHTML = html; return box; };
const hide = v => { box.hidden = true; box.innerHTML = ''; box.onclick = null; busy = false; return v; };
export const isTest = () => !live();
// the price as the player pays it, or nothing when it cannot be bought here
export const usd = n => live() && !live().test ? live().price?.(n) || '' : '$' + n.toFixed(2);
// asks Google Play for its prices, once it is there
export const prices = list => live()?.prices?.(list);

export async function ad(place) {
  why = ''; if (busy) return false; if (live()) { busy = true; show('<div class="adbox" role="status"><p>The ad is on its way</p></div>'); try { return !!await live().ad(place); } catch (e) { console.warn('ad', e?.message); why = navigator.onLine ? 'No ad right now. Try again in a moment' : 'You need internet to watch an ad'; return false; } finally { hide(); } }
  busy = true; return new Promise(done => {
    let left = SECONDS; const b = show(`<div class="adbox" role="dialog" aria-label="Test ad"><small>Test ad</small><div class="count">${left}</div><p>Your ad will play here once the game is in the app stores.</p><button id="adx">Close, no reward</button></div>`);
    const t = setInterval(() => { left--; if (!b.querySelector('.count')) return clearInterval(t); b.querySelector('.count').textContent = left > 0 ? left : '✓'; if (left <= 0) { clearInterval(t); const x = b.querySelector('#adx'); x.textContent = 'Get reward'; x.className = 'go'; x.focus(); } }, 1000);
    b.onclick = e => { if (e.target.id === 'adx') { clearInterval(t); done(hide(left <= 0)); } };
  });
}
export async function buy(id, name, price) {
  why = ''; if (busy) return false; if (live() && !live().buy && !live().test) { why = 'Buying with money opens soon'; return false; } if (live()?.buy) { busy = true; try { return !!await live().buy(id, price); } catch (e) { why = e?.message === 'pending' ? 'Your payment is on its way. Tap buy again when it has arrived' : 'Nothing was bought. Try again in a moment'; return false; } finally { busy = false; } }
  busy = true; return new Promise(done => { show(`<div class="adbox" role="dialog" aria-label="Test purchase"><small>Test purchase</small><h2>${name}</h2><div class="count">${usd(price)}</div><p>This is a test. No money is taken and no card is needed.</p><button class="go" id="yes">Buy</button><button id="no">Cancel</button></div>`).onclick = e => { if (e.target.id === 'yes') done(hide(true)); if (e.target.id === 'no') done(hide(false)); }; });
}
