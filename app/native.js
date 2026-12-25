// Only in the phone app: Google AdMob, consent, saving in the phone's own storage, the back button, turning and pausing.
// The web version never loads this file. app/build.mjs puts it into the app and writes APP_ADS from app/ads.json.
(function (root) {
  const C = root.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const plug = n => C.registerPlugin(n), Ad = plug('AdMob'), Box = plug('Preferences'), Dev = plug('App'), Turn = plug('ScreenOrientation'), Splash = plug('SplashScreen'), Feel = plug('Haptics');
  const ios = C.getPlatform() === 'ios', IDS = root.APP_ADS || {}, unit = (IDS[ios ? 'ios' : 'android'] || {}).rewarded, $ = id => document.getElementById(id), quiet = p => Promise.resolve(p).catch(() => null), wait = ms => new Promise(r => setTimeout(r, ms));
  const SAVE = 'velvet-rope.save.v1', TOUR = 'velvet-rope.tour', MINE = 'velvet-rope.';

  // ---------- the save game. The phone may empty the web storage when it runs out of space, so a copy is kept in the app's own storage ----------
  let last = '';
  async function copy() {
    const all = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(MINE)) all[k] = localStorage.getItem(k); }
    if (!all[SAVE]) return; const s = JSON.stringify(all); if (s === last) return; last = s; await quiet(Box.set({ key: 'game', value: s }));
  }
  async function restore() {
    if (localStorage.getItem(SAVE)) return; const r = await quiet(Promise.race([Box.get({ key: 'game' }), wait(3000)])); if (!r || !r.value) return;
    try { const all = JSON.parse(r.value); for (const k in all) if (k.startsWith(MINE)) localStorage.setItem(k, all[k]); } catch { }
  }

  // ---------- ads: one rewarded ad is loaded ahead, so that it starts at once ----------
  let on = false, ready = '', loading = null, fails = 0, later = 0, options = false, why = ''; const test = !!IDS.testing, said = (what, e) => { why = `${what}: ${e && (e.message || e.code) || e || 'no answer'}`; };
  function load() {
    if (!on || ready) return Promise.resolve(!!ready); if (loading) return loading; clearTimeout(later);
    loading = Ad.prepareRewardVideoAd({ adId: unit, isTesting: test }).then(r => { ready = r && r.adUnitId || unit; fails = 0; why = ''; return true; }, e => { said('Loading the ad', e); later = setTimeout(load, Math.min(300, 15 * 2 ** fails++) * 1000); return false; }).finally(() => { loading = null; }); return loading;
  }
  const events = {}, hear = name => Ad.addListener(name, e => events[name] && events[name](e));
  // Privacy first: Google's own consent form where the law asks for it, then Apple's tracking question, and only then ads
  // While AdMob has no privacy message for this app, Google answers with an error. Real ads then stay off; Google's test ads may still be shown
  async function consent(ask) {
    let i; try { i = await Ad.requestConsentInfo({ tagForUnderAgeOfConsent: false }); if (ask && i.status === 'REQUIRED' && i.isConsentFormAvailable) i = await Ad.showConsentForm(); } catch (e) { said('Privacy message', e); return test; }
    options = i.privacyOptionsRequirementStatus === 'REQUIRED'; if (!i.canRequestAds) { said('Privacy message', i.status); return test; }
    if (ios) { const t = await quiet(Ad.trackingAuthorizationStatus()); if (t && t.status === 'notDetermined') await quiet(Ad.requestTrackingAuthorization()); } return true;
  }
  let starting = null;
  const begin = () => starting = starting || (async () => {
    if (on || !unit) return; if (!await consent(true)) return;
    await Ad.initialize({ initializeForTesting: test, maxAdContentRating: 'Teen' }); for (const e of ['onRewardedVideoAdReward', 'onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow']) await hear(e);
    on = true; load();
  })().catch(e => said('Starting AdMob', e)).finally(() => { starting = null; });
  // A small note while an ad is on its way
  function note(show) { let e = $('adwait'); if (!e) { e = document.createElement('div'); e.id = 'adwait'; e.setAttribute('role', 'status'); e.textContent = 'Loading the ad'; $('frame').append(e); } e.hidden = !show; }
  async function watch() {
    if (!ready) { note(true); try { await Promise.race([(async () => { if (!on) await begin(); await load(); })(), wait(test ? 20000 : 9000)]); } finally { note(false); } } if (!ready) { if (!why) said('Loading the ad', 'took too long'); return 'none'; }
    return new Promise(done => {
      let won = false, open = true; const end = r => { if (!open) return; open = false; ready = ''; events.onRewardedVideoAdReward = events.onRewardedVideoAdDismissed = events.onRewardedVideoAdFailedToShow = null; load(); done(r); };
      events.onRewardedVideoAdReward = () => { won = true; }; events.onRewardedVideoAdFailedToShow = e => { said('Showing the ad', e); end('none'); }; events.onRewardedVideoAdDismissed = () => setTimeout(() => end(won ? 'viewed' : 'dismissed'), 150); // the reward may arrive a moment after the ad has closed
      Ad.showRewardVideoAd({ adId: ready }).then(() => { won = true; }, e => { if (!won) setTimeout(() => { if (open) said('Showing the ad', e); end('none'); }, 400); });
    });
  }

  // ---------- the phone's back button closes what is open ----------
  function back() {
    if (root.Ads && Ads.busy) return; if (root.Tour && Tour.active) return Tour.stop(); const d = $('dlg'); if (d.open) { const b = d.querySelector('[data-act=close]'); return b ? b.click() : d.close(); }
    const shown = ['sheet', 'strip', 'piece', 'spot'].some(i => $(i) && !$(i).hidden); if (shown) return document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const v = $('visitbar'), b = v && !v.hidden && v.querySelector('[data-act=home],button'); if (b) return b.click(); copy().then(() => Dev.minimizeApp());
  }

  root.Native = {
    watch, get why() { return test ? why : ''; }, get privacy() { return options; }, policy: IDS.privacy || '',
    async choices() { await quiet(Ad.showPrivacyOptionsForm()); if (!on) begin(); },
    buzz(ms) { quiet(Feel.impact({ style: ms > 60 ? 'HEAVY' : 'LIGHT' })); },
    turn(mode) { quiet(mode === 'auto' ? Turn.unlock() : Turn.lock({ orientation: mode === 'tall' ? 'portrait' : 'landscape' })); },
    async ready(start) {
      await restore(); start(); Splash.hide({ fadeOutDuration: 300 }).catch(() => { }); if (root.Frame && Frame.mode !== 'auto') this.turn(Frame.mode); setInterval(copy, 30000); setTimeout(copy, 4000); for (const t of [100, 600, 2000]) setTimeout(() => Frame.fit(), t);
      Dev.addListener('backButton', back); Dev.addListener('pause', () => { dispatchEvent(new Event('pagehide')); Sound.hush(true); copy(); }); Dev.addListener('resume', () => { if (!Ads.busy) Sound.hush(false); if (on) load(); });
      // New players see the club and the tour first. Questions about ads come after that.
      while (!localStorage.getItem(TOUR)) await wait(1500); await wait(2500); begin();
    },
  };
})(window);
