// The phone app around the game: real ads, the back button and the app going to sleep. In a browser this file does nothing.
// The app is built with Capacitor, which puts its plugins on window.Capacitor before the page loads.
const C = window.Capacitor, native = C?.isNativePlatform?.(), Ads = C?.Plugins?.AdMob, App = C?.Plugins?.App;

/* ---------- ads ----------
   Whether the ads are real is decided when the app is built (LIVE_ADS in android/app/build.gradle). A test app shows Google's own practice ads, which are safe to watch and tap. Watching your own real ads can close the AdMob account.
   UNIT: the "Rewarded" ad unit of each system. The app number (with a ~) is in android/app/src/main/res/values/admob.xml. */
const UNIT = { android: 'ca-app-pub-8379361809065419/5139785492', ios: '' }, Shop = C?.Plugins?.Shop, TEST = !!C?.DEBUG; let LIVE = false;
const PRACTICE = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' };
const E = n => 'onRewardedVideoAd' + n, limit = (p, s) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Error('too slow')), s * 1000); })]).finally(() => clearTimeout(t)); };
let ready = null, loaded = null, asked = null;
// Europe's privacy question comes first. Nothing is asked of Google's ad server until it is answered
const start = () => ready ||= (async () => {
  try { LIVE = !!(await Shop.info()).liveAds; } catch { LIVE = false; } try { let q = await Ads.requestConsentInfo(); if (q.status === 'REQUIRED' && q.isConsentFormAvailable) q = await Ads.showConsentForm(); asked = q; } catch (e) { console.warn('consent', e?.message); }
  if (asked && !asked.canRequestAds) throw Error('no consent'); await Ads.initialize({ initializeForTesting: !LIVE, maxAdContentRating: 'Teen' });
})().catch(e => { ready = null; throw e; });
// one ad always waits in the background, so it opens at once
const load = () => loaded ||= start().then(() => limit(Ads.prepareRewardVideoAd({ adId: (LIVE ? UNIT : PRACTICE)[C.getPlatform()], isTesting: !LIVE, immersiveMode: true }), 20)).then(() => Date.now()).catch(e => { loaded = null; throw e; });

async function ad() {
  if (loaded && Date.now() - await loaded.catch(() => 0) > 50 * 6e4) loaded = null; await load(); loaded = null; // an ad goes stale after an hour
  let won = false; const on = [], hear = async (n, f) => on.push(await Ads.addListener(E(n), f));
  try {
    return await new Promise(async (done, no) => {
      try { await hear('Reward', () => { won = true; }); await hear('Dismissed', () => setTimeout(() => done(won), 150)); await hear('FailedToShow', () => no(Error('not shown'))); Ads.showRewardVideoAd({}).then(() => { won = true; }, no); } catch (e) { no(e); }
    });
  } finally { on.forEach(h => h.remove()); setTimeout(() => load().catch(() => {}), 1000); }
}

/* ---------- payments ----------
   One product in the Play Console for each price: price_0099 costs $0.99. A price that is not switched on there has no button in the shop. */
const idOf = usd => 'price_' + String(Math.round(usd * 100)).padStart(4, '0'), USED = 'ronins-gate-paid'; let tags = {};
const used = () => { try { return JSON.parse(localStorage.getItem(USED)) || []; } catch { return []; } };
const prices = async list => { try { tags = (await Shop.prices({ ids: list.map(idOf) })).prices || {}; } catch (e) { console.warn('prices', e?.message); } };
async function buy(what, usd) {
  const id = idOf(usd); let q = await Shop.unfinished({ id });
  if (q.token && used().includes(q.token)) { await Shop.finish({ token: q.token }); q = {}; } // handed over before, Google just had not heard of it
  if (!q.token && !q.pending) q = await Shop.buy({ id }); if (q.pending) throw Error('pending'); if (!q.token) return false;
  localStorage.setItem(USED, JSON.stringify([...used(), q.token].slice(-40))); setTimeout(() => Shop.finish({ token: q.token }).catch(() => {}), 1500); return true;
}

if (native && Ads) {
  // a test app only pretends to sell. The real one asks Google Play
  window.RoninsGateStore = { ad, test: TEST, ...(TEST ? {} : { buy, price: usd => tags[idOf(usd)] || '', prices }), privacy: () => asked?.privacyOptionsRequirementStatus === 'REQUIRED' ? () => Ads.showPrivacyOptionsForm().catch(() => {}) : null };
  setTimeout(() => load().catch(() => {}), 2500);
}
// the back button does what the Escape key does; on the first page it leaves the app
if (native && App) App.addListener('backButton', () => { if (document.getElementById('store')?.hidden === false) return; if (!window.dispatchEvent(new CustomEvent('back', { cancelable: true }))) return; App.minimizeApp(); });
