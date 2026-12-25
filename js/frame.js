// The screen the game is drawn on. It can be upright or sideways, whatever way the device is held:
// on a phone the whole game turns, on a computer it becomes a tall or a wide window in the middle.
(function (root) {
  const KEY = 'velvet-rope.screen', MODES = ['auto', 'tall', 'wide'], $ = id => document.getElementById(id);
  const F = {
    w: innerWidth, h: innerHeight, mode: 'auto', turned: false, x: 0, y: 0, safe: { t: 0, r: 0, b: 0, l: 0 },
    get wide() { return this.w > this.h; },
    // A device that is held in the hand. On those the picture turns, instead of getting smaller.
    get touch() { return matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches || matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900; },
    fit() {
      const W = innerWidth, H = innerHeight, el = $('frame'), a = document.activeElement, typing = a && /INPUT|TEXTAREA/.test(a.tagName) && !/color|range/.test(a.type); if (!el || !W || !H) return;
      // A keyboard that slides in makes the window lower. That is no reason to turn anything.
      if (this.seen && W === this.W && typing && this.turned) return; if (W !== this.W || !typing) this.natural = W > H; this.W = W; this.seen = true;
      const want = this.mode === 'auto' ? this.natural : this.mode === 'wide', other = want !== this.natural, was = [this.w, this.h, this.turned].join(); this.turned = other && this.touch; this.x = this.y = 0; let s = '';
      if (this.turned) { this.w = H; this.h = W; s = `inset:auto;left:0;top:0;width:${H}px;height:${W}px;transform:translateX(${W}px) rotate(90deg)`; }
      else if (other) { this.w = want ? W : Math.round(Math.min(W, Math.max(360, H * .54))); this.h = want ? Math.round(Math.min(H, Math.max(360, W * .54))) : H; this.x = Math.round((W - this.w) / 2); this.y = Math.round((H - this.h) / 2); s = `inset:auto;left:${this.x}px;top:${this.y}px;width:${this.w}px;height:${this.h}px`; }
      else { this.w = W; this.h = H; }
      el.style.cssText = s; const c = document.documentElement.classList; c.toggle('turned', this.turned); c.toggle('window', other && !this.turned);
      // Notch, rounded corners and the bar at the bottom of a phone, as seen from the game (only the app draws under them)
      const g = document.createElement('i'), side = k => `max(env(safe-area-inset-${k}, 0px), var(--safe-area-inset-${k}, 0px))`; g.style.cssText = `position:fixed;visibility:hidden;padding:${['top', 'right', 'bottom', 'left'].map(side).join(' ')}`; document.documentElement.append(g); const q = getComputedStyle(g), v = ['Top', 'Right', 'Bottom', 'Left'].map(k => other && !this.turned ? 0 : parseFloat(q['padding' + k]) || 0); g.remove();
      const [t, r, b, l] = this.turned ? [v[1], v[2], v[3], v[0]] : v, old = JSON.stringify(this.safe); this.safe = { t, r, b, l }; for (const k in this.safe) el.style.setProperty('--s' + k, this.safe[k] + 'px');
      if ((was !== [this.w, this.h, this.turned].join() || old !== JSON.stringify(this.safe)) && this.onchange) this.onchange();
    },
    // Asking for the way the device is held anyway means: follow the device again
    set(mode) { this.mode = MODES.includes(mode) ? mode : 'auto'; try { localStorage.setItem(KEY, JSON.stringify(this.mode)); } catch { } if (root.Native) Native.turn(this.mode); this.fit(); },
    turn() { const to = !this.wide; this.set(to === this.natural ? 'auto' : to ? 'wide' : 'tall'); return to; },
    // From the glass of the screen to the game's own coordinates
    at(x, y) { return this.turned ? [y, this.W - x] : [x - this.x, y - this.y]; },
    pt(e) { return this.at(e.clientX, e.clientY); },
    rect(el) { const r = el.getBoundingClientRect(), [a, b] = this.at(r.left, r.top), [c, d] = this.at(r.right, r.bottom), left = Math.min(a, c), top = Math.min(b, d), right = Math.max(a, c), bottom = Math.max(b, d); return { left, top, right, bottom, width: right - left, height: bottom - top }; },
  };
  try { const m = JSON.parse(localStorage.getItem(KEY)); if (MODES.includes(m)) F.mode = m; } catch { }
  F.fit(); addEventListener('resize', () => F.fit()); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => setTimeout(() => F.fit(), 200)); addEventListener('focusout', () => setTimeout(() => F.fit(), 60));
  root.Frame = F;
})(window);
