// The phone app around the game: real ads, the back button and the app going to sleep. In a browser this file does nothing.
// The app is built with Capacitor, which puts its plugins on window.Capacitor before the page loads.
const C = window.Capacitor, native = C?.isNativePlatform?.(), Ads = C?.Plugins?.AdMob, App = C?.Plugins?.App;

/* ---------- ads ----------
   LIVE stays false until the app is in the store: then these are Google's own practice ads, which are safe to watch and tap. Watching your own real ads can close the AdMob account.
   To go live on Android: set LIVE to true. An iPhone app needs its own "Rewarded" ad unit in UNIT first (the number with a /). The app number (with a ~) for Android is already in android/app/src/main/res/values/admob.xml. */
const LIVE = false, UNIT = { android: 'ca-app-pub-8379361809065419/5139785492', ios: '' };
const PRACTICE = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' };
const E = n => 'onRewardedVideoAd' + n, limit = (p, s) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Error('too slow')), s * 1000); })]).finally(() => clearTimeout(t)); };
let ready = null, loaded = null, asked = null;
// Europe's privacy question comes first. Nothing is asked of Google's ad server until it is answered
const start = () => ready ||= (async () => {
  try { let q = await Ads.requestConsentInfo(); if (q.status === 'REQUIRED' && q.isConsentFormAvailable) q = await Ads.showConsentForm(); asked = q; } catch (e) { console.warn('consent', e?.message); }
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

if (native && Ads) {
  // buy is missing on purpose: until Google Play's payments are connected the shop says so and gives nothing away
  window.RoninsGateStore = { ad, test: !LIVE, privacy: () => asked?.privacyOptionsRequirementStatus === 'REQUIRED' ? () => Ads.showPrivacyOptionsForm().catch(() => {}) : null };
  setTimeout(() => load().catch(() => {}), 2500);
}
// the back button does what the Escape key does; on the first page it leaves the app
if (native && App) App.addListener('backButton', () => { if (document.getElementById('store')?.hidden === false) return; if (!window.dispatchEvent(new CustomEvent('back', { cancelable: true }))) return; App.minimizeApp(); });
