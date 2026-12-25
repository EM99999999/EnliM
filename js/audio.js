// Small step sequencer: four original loops, one per genre, made with Web Audio.
(function (root) {
  const P = {
    'House':   { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', b: [33, 0, 0, 33, 0, 0, 36, 0, 33, 0, 0, 33, 0, 40, 38, 0], c: [57, 60, 64], cs: '..x..x....x..x..' },
    'Hip-hop': { k: 'x..x..x...x.....', s: '....x.......x..x', h: 'x.x.x.xxx.x.x.x.', b: [31, 0, 0, 0, 0, 0, 34, 0, 0, 0, 29, 0, 0, 0, 0, 0], c: [55, 58, 62], cs: 'x.........x.....' },
    '80s':     { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: [36, 36, 48, 36, 36, 36, 48, 36, 32, 32, 44, 32, 34, 34, 46, 34], c: [60, 63, 67], cs: 'x.....x.....x...' },
    'Latin':   { k: 'x...x...x...x...', s: '...x..x....x..x.', h: 'x.xxx.xxx.xxx.xx', b: [38, 0, 0, 38, 0, 0, 45, 0, 36, 0, 0, 36, 0, 0, 43, 0], c: [62, 65, 69], cs: '..x...x...x..x..' },
  };
  const A = {
    on: false, step: 0,
    toggle() {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; const x = this.ctx = new C(); this.out = x.createGain(); this.out.gain.value = .32; const c = x.createDynamicsCompressor(); this.out.connect(c); c.connect(x.destination); this.music = x.createGain(); this.effects = x.createGain(); this.music.connect(this.out); this.effects.connect(this.out); this.bus = this.music; this.level(); Settings.watch(() => this.level());
        const n = this.noise = x.createBuffer(1, x.sampleRate * .3, x.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      this.on = !this.on; this.on ? this.ctx.resume() : this.ctx.suspend(); this.next = this.ctx.currentTime + .05; return this.on;
    },
    // The two volume sliders. The ear hears a square as a straight line
    level() { for (const k of ['music', 'effects']) this[k].gain.setTargetAtTime((Settings[k] / 100) ** 2, this.ctx.currentTime, .03); },
    // Quiet while an ad plays
    hush(q) { if (this.ctx && this.on) q ? this.ctx.suspend() : this.ctx.resume(); },
    tone(f, t, len, vol, type, to, swell) { const x = this.ctx, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(swell || .001, t + len); o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + len); },
    hit(t, len, vol, freq) { const x = this.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(this.bus); s.start(t); s.stop(t + len); },
    // The build-up: noise and a tone that climb for some seconds, and a roll that gets faster
    rise(len) {
      if (!this.on) return; const x = this.ctx, t = x.currentTime, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + len); g.gain.setValueAtTime(.02, t); g.gain.exponentialRampToValueAtTime(.5, t + len); s.connect(f); f.connect(g); g.connect(this.bus); s.start(t); s.stop(t + len);
      this.tone(110, t, len, .001, 'sawtooth', 880, .12); for (let a = 0, d = .25; a < len - .12; a += d, d = Math.max(.06, d * .87)) this.hit(t + a, .09, .14 + .2 * a / len, 1400);
    },
    boom() { if (!this.on) return; const t = this.ctx.currentTime; this.tone(95, t, 1.4, 1.05, 'sine', 27); this.tone(190, t, .3, .5, 'triangle', 40); this.hit(t, .29, .5, 3000); this.hit(t + .02, .29, .35, 6500); this.next = t + .02; this.step = 0; },
    // A growling bass note: a filter that opens and closes n times
    wub(f, t, len, vol, n) { const x = this.ctx, g = x.createGain(), q = x.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = 9; for (let i = 0; i < n; i++) { const a = t + len * i / n; q.frequency.setValueAtTime(140, a); q.frequency.linearRampToValueAtTime(1500, a + len / n * .4); q.frequency.linearRampToValueAtTime(140, a + len / n * .98); } g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * .85); g.gain.linearRampToValueAtTime(.001, t + len); for (const [k, y] of [[1, 'sawtooth'], [1.008, 'square'], [.5, 'sine']]) { const o = x.createOscillator(); o.type = y; o.frequency.value = f * k; o.connect(q); o.start(t); o.stop(t + len); } q.connect(g); g.connect(this.bus); },
    // mode: '' as usual, 'rise' while a drop builds up, 'bass' while it hits
    pump(track, playing, mode) {
      if (!this.on || !playing) { if (this.ctx) this.next = this.ctx.currentTime + .05; return; }
      const p = P[track.genre], len = 60 / track.bpm / 4, hz = m => 440 * Math.pow(2, (m - 69) / 12); if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + .02;
      while (this.next < this.ctx.currentTime + .25) {
        const i = this.step % 16, t = this.next, lift = [0, 0, 5, 3][Math.floor(this.step / 32) % 4];
        if (mode === 'rise') { this.next += len; this.step++; continue; }
        if (mode === 'bass') { if (i % 8 === 0 || p.k[i] === 'x') this.tone(170, t, .22, .95, 'sine', 38); if (i % 2) this.hit(t, .03, .1, 9000); if (i % 8 === 0) this.wub(hz(p.b[0] + lift), t, len * 7.6, .13, [3, 4, 2, 6][(this.step >> 3) % 4]); }
        else if (p.k[i] === 'x') this.tone(150, t, .16, .9, 'sine', 42); if (p.s[i] === 'x') this.hit(t, .14, .32, 1500); if (p.h[i] === 'x') this.hit(t, .04, .12, 8000);
        if (p.b[i] && mode !== 'bass') this.tone(hz(p.b[i] + lift), t, len * 1.6, .3, 'sawtooth'); if (p.cs[i] === 'x') p.c.forEach(n => this.tone(hz(n + lift), t, .17, .07, 'square'));
        this.next += len; this.step++;
      }
    },
    fx(kind) { if (!this.on) return; const t = this.ctx.currentTime; this.bus = this.effects; if (kind === 'cash') { this.tone(1200, t, .08, .12, 'triangle'); this.tone(1800, t + .06, .12, .12, 'triangle'); } else [523, 659, 784, 1046].forEach((f, i) => this.tone(f, t + i * .08, .25, .14, 'triangle')); this.bus = this.music; },
  };
  root.Sound = A;
})(this);
