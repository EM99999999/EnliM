// The tour: shows how the game is played on the real screen. It darkens everything except one control, says what it is for
// and, where that is quicker than reading, waits until the player has used it.
(function (root) {
  const $ = id => document.getElementById(id), dock = k => () => document.querySelector(`#dock [data-v="${k}"]`);
  const inside = s => s.guests.filter(g => g.state !== 'queue' && g.state !== 'leave');
  // at = the control, art = a picture, say = the text. ready = whether it can be tried right now, prep = make sure of that the first time,
  // rest = seconds to watch what happens before the tour goes on
  const STEPS = [
    { t: () => 'Welcome to your club', art: 'friends', go: 'Show me', say: s => `Guests pay at the door, buy drinks, dance and leave tips. You keep the party going and turn this room into the hottest club in ${s.cityInfo.name}.` },
    { t: () => 'Keep the bar full', at: () => $('tank'), art: 'drink', say: () => 'Every drink you sell empties this glass a little. Guests get angry when it is dry, so refill it in time.', act: 'Tap the glass to refill it', ready: s => s.stock < s.maxStock && s.cash > 1, prep: s => { s.stock = Math.min(s.stock, s.maxStock - 5); } },
    { t: () => 'Collect your tips', at: () => $('tips'), art: 'cash', say: () => 'Happy guests leave cash on the floor and in the tip jar. One tap collects all of it.', act: 'Tap Tips to collect it', ready: s => s.tipTotal >= 1, prep: s => { if (s.tipTotal < 5) s.fillJar(15); } },
    { t: () => 'Play what they ask for', at: () => $($('ask').hidden ? 'now' : 'ask'), art: 'vinyl', say: () => 'When the crowd wants other music, a card like this appears. The right music makes them hotter, and a hot crowd tips up to three times as much.', act: 'Tap the card to change the music', ready: s => s.ask >= 0,
      prep: s => { if (s.ask >= 0) return; const to = (s.playing + 3) % D.GENRES.length; s.crowd = to; for (const g of s.guests) if (!g.star) g.genre = to; s.listen(); } },
    { t: () => 'Drop the bass', at: () => $('bass'), art: 'bass', say: () => 'The ring fills up while the party runs. When it glows, tap it: everybody jumps, the hype shoots up and you earn extra. The bigger and more famous your club, the more it pays.', act: 'Tap Drop and watch', ready: s => !s.whyNotDrop, prep: s => { s.charge = 100; }, rest: 7 },
    { t: () => 'Build your dream club', at: dock('build'), art: 'sofaIcon', say: () => 'Buy bars, DJ booths, dance floors, lounges and decor here. Better pieces bring more guests and bigger tips. Style, right next to it, changes walls, floors and lights.' },
    { t: () => 'Upgrade what you own', at: dock('up'), art: 'up', say: () => 'Every piece has levels, and you can move to a bigger room. Your builders need time, so start an upgrade before you leave.' },
    { t: () => 'Get a team', at: dock('staff'), art: 'staffIcon', say: () => 'Bartenders, bouncers and cleaners help during the night. Managers refill the bar, play requests and collect tips, even while you are away.' },
    { t: () => 'Become famous', at: () => $('pop').closest('button'), art: 'flame', say: s => `Happy guests, bass drops and look-alikes from the Stars menu raise your popularity. With a mega club and ${s.cityInfo.goal.toLocaleString('en-US')} popularity you go viral, and the next city opens.` },
    { t: () => 'Not sure what to do?', at: () => $('todo'), art: 'goal', go: 'Start the night', say: () => 'This card always shows a good next step. Tap it to go there, and it pays you when you are done. To see this tour again, tap your picture at the top left.' },
  ];
  const Tour = {
    active: false, STEPS,
    // api = { sim, pic, arts, end }. first = a new player: every step can be tried
    start(api, first) {
      if (this.active) return; this.api = api; this.first = first; this.active = true; let el = this.el; if (!el) {
        el = this.el = document.createElement('div'); el.id = 'guide'; el.innerHTML = '<b></b><b></b><b></b><b></b><u></u><i></i><section role="dialog" aria-labelledby="guidet" aria-describedby="guides" tabindex="-1"></section>'; $('stage').append(el); this.card = el.lastChild; this.shades = [...el.querySelectorAll('b')]; this.ring = el.querySelector('i'); this.block = el.querySelector('u');
        this.card.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g === 'skip') this.stop(); else this.next(); });
      }
      // Only the control that is being explained can be used
      this.guard = e => { if (e.target.closest && e.target.closest('dialog[open]')) return; if (e.type === 'keydown') { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.stop(); } return; } if (this.card.contains(e.target)) return; const t = this.target; if (!this.waiting && this.can && t && t.contains(e.target)) { this.used = true; return; } e.preventDefault(); e.stopImmediatePropagation(); };
      for (const k of ['click', 'keydown']) root.addEventListener(k, this.guard, true); el.hidden = false; this.go(0);
    },
    go(i) {
      const s = this.api.sim, S = this.step = STEPS[i]; this.i = i; this.used = false; this.waiting = 0; if (this.first && S.prep) S.prep(s); this.can = !!(S.ready && S.ready(s)); this.place = ''; this.el.classList.remove('watch');
      const last = i === STEPS.length - 1; this.card.innerHTML = `<div class="gp" role="img" aria-label="Step ${i + 1} of ${STEPS.length}">${STEPS.map((_, k) => `<u class="${k <= i ? 'f' : ''}"></u>`).join('')}</div><div class="gt">${this.api.pic(S.art)}<div><h2 id="guidet">${S.t()}</h2><p id="guides">${S.say(s)}${this.can ? ` <b>${S.act}.</b>` : ''}</p></div></div><div class="gb">${last ? '' : '<button class="alt" data-g="skip">Skip tour</button>'}<button class="${this.can ? 'alt' : ''}" data-g="next">${S.go || 'Next'}</button></div>`;
      this.api.arts(this.card); this.tick(); this.card.focus({ preventScroll: true });
    },
    next() { if (this.i + 1 >= STEPS.length) this.stop(true); else this.go(this.i + 1); },
    stop(done) { if (!this.active) return; this.active = false; this.el.hidden = true; for (const k of ['click', 'keydown']) root.removeEventListener(k, this.guard, true); this.api.end(!!done); },
    // Called every frame: keeps the light on the control and notices when it was used
    tick() {
      if (!this.active) return; const S = this.step, s = this.api.sim; if (this.waiting) { if (performance.now() > this.waiting) this.next(); return; }
      if (this.used) { this.used = false; this.waiting = performance.now() + (S.rest || .7) * 1000; this.el.classList.add('watch'); return; }
      if (this.can && !S.ready(s)) { if (this.first && S.prep) S.prep(s); } // the crowd changed its mind while the player was reading
      const t = this.target = S.at ? S.at() : null, W = innerWidth, H = innerHeight, q = t && t.getBoundingClientRect(), r = q && q.width ? [q.left - 7, q.top - 7, q.right + 7, q.bottom + 7].map(Math.round) : null, C = this.card, w = C.offsetWidth, h = C.offsetHeight, key = [r, W, H, w, h].join(); if (key === this.place) return; this.place = key;
      const box = (e, l, u, a, b) => { e.style.cssText = `left:${l}px;top:${u}px;width:${Math.max(0, a - l)}px;height:${Math.max(0, b - u)}px`; }, [A, B, X, Y] = this.shades, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); this.ring.hidden = !r; this.block.hidden = !r || this.can; let x = (W - w) / 2, y = (H - h) / 2;
      if (!r) { box(A, 0, 0, W, H); for (const e of [B, X, Y]) box(e, 0, 0, 0, 0); }
      else {
        const [l, u, a, b] = r; box(A, 0, 0, W, u); box(B, 0, b, W, H); box(X, 0, u, l, b); box(Y, a, u, W, b); box(this.ring, l, u, a, b); box(this.block, l, u, a, b); this.ring.style.borderRadius = parseFloat(getComputedStyle(t).borderTopLeftRadius) > 30 || t.id === 'bass' ? '50%' : '20px';
        x = clamp((l + a - w) / 2, 10, W - w - 10); if (u - h - 14 > 8) y = u - h - 14; else if (b + h + 14 < H - 8) y = b + 14; else { y = clamp((u + b - h) / 2, 8, H - h - 8); x = l > W - a ? l - w - 14 : a + 14; }
      }
      C.style.transform = `translate(${Math.round(clamp(x, 8, W - w - 8))}px,${Math.round(y)}px)`;
    },
  };
  root.Tour = Tour;
})(window);
