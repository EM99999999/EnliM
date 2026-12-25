// Ads the player chooses to watch for a reward. Nothing ever plays by itself.
// Ads.watch({ name, reward, scene }) answers 'viewed' (give the reward), 'dismissed' (closed early) or 'none' (no ad to show).
(function (root) {
  // Real ads: once the game has its own website and Google has approved it for H5 Games Ads,
  // put the AdSense publisher id here ('ca-pub-…'). While it is empty the sample ad below plays.
  // The phone app brings its own: Google AdMob, see app/native.js.
  const CLIENT = '';
  const SECONDS = 5;

  // Google H5 Games Ads. If the ad script is blocked or has nothing to show, the game carries on without an ad.
  function google(client, wait = 4000) {
    const q = root.adsbygoogle = root.adsbygoogle || [], s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client); document.head.append(s);
    q.push({ preloadAdBreaks: 'on', sound: 'on' });
    return ask => new Promise(done => {
      let end = 'none', open = true; const finish = r => { if (open) { open = false; clearTimeout(late); done(r); } }, late = setTimeout(() => finish('none'), wait);
      q.push({ type: 'reward', name: ask.name, beforeReward: show => { if (open) { clearTimeout(late); show(); } }, adViewed: () => { end = 'viewed'; }, adDismissed: () => { end = 'dismissed'; }, adBreakDone: () => finish(end) });
    });
  }

  // Stands in for a real ad and shows off something from the game. Watch it to the end for the reward, or close it at any time.
  function sample(ask) {
    return new Promise(done => {
      const d = document.createElement('dialog'), { img, title, line } = ask.scene(), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); d.id = 'ad'; d.setAttribute('aria-label', 'Sample ad');
      d.innerHTML = `<header><strong>Sample ad</strong><span class="ring" role="timer"><b>${SECONDS}</b></span><button class="x" aria-label="Close the ad"><svg viewBox="0 0 20 20" width="20" height="20"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header>
        <div class="scene"><img src="${img}" alt=""><h2>${esc(title)}</h2><p>${esc(line)}</p></div><p class="note">Real ads will play here once the game has its own website or app.</p><button class="win" disabled>${esc(ask.reward)}</button>`;
      const win = d.querySelector('.win'), ring = d.querySelector('.ring'), t0 = performance.now(); let full = false;
      const tick = setInterval(() => { const t = (performance.now() - t0) / 1000; ring.style.setProperty('--p', Math.min(100, t / SECONDS * 100)); ring.firstChild.textContent = Math.max(0, Math.ceil(SECONDS - t)); if (t >= SECONDS) { full = true; clearInterval(tick); ring.hidden = true; win.disabled = false; win.focus(); } }, 100);
      const close = () => { clearInterval(tick); d.close(); d.remove(); done(full ? 'viewed' : 'dismissed'); };
      d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.querySelector('.x').onclick = win.onclick = e => { e.stopPropagation(); close(); };
      document.getElementById('frame').append(d); d.showModal(); d.querySelector('.x').focus({ preventScroll: true });
    });
  }

  const Ads = {
    busy: false, google, play: root.Native ? ask => Native.watch(ask) : CLIENT ? google(CLIENT) : sample,
    // The game stops and the music pauses for as long as this is running.
    async watch(ask) { if (this.busy) return 'none'; this.busy = true; Sound.hush(true); try { return await this.play(ask); } catch { return 'none'; } finally { this.busy = false; Sound.hush(false); } },
  };
  root.Ads = Ads;
})(this);
