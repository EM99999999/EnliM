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
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; const x = this.ctx = new C(); this.out = x.createGain(); this.out.gain.value = .32; this.out.connect(x.destination);
        const n = this.noise = x.createBuffer(1, x.sampleRate * .3, x.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      this.on = !this.on; this.on ? this.ctx.resume() : this.ctx.suspend(); this.next = this.ctx.currentTime + .05; return this.on;
    },
    // Quiet while an ad plays
    hush(q) { if (this.ctx && this.on) q ? this.ctx.suspend() : this.ctx.resume(); },
    tone(f, t, len, vol, type, to) { const x = this.ctx, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len); },
    hit(t, len, vol, freq) { const x = this.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + len); },
    pump(track, playing) {
      if (!this.on || !playing) { if (this.ctx) this.next = this.ctx.currentTime + .05; return; }
      const p = P[track.genre], len = 60 / track.bpm / 4, hz = m => 440 * Math.pow(2, (m - 69) / 12); if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + .02;
      while (this.next < this.ctx.currentTime + .25) {
        const i = this.step % 16, t = this.next, lift = [0, 0, 5, 3][Math.floor(this.step / 32) % 4];
        if (p.k[i] === 'x') this.tone(150, t, .16, .9, 'sine', 42); if (p.s[i] === 'x') this.hit(t, .14, .32, 1500); if (p.h[i] === 'x') this.hit(t, .04, .12, 8000);
        if (p.b[i]) this.tone(hz(p.b[i] + lift), t, len * 1.6, .3, 'sawtooth'); if (p.cs[i] === 'x') p.c.forEach(n => this.tone(hz(n + lift), t, .17, .07, 'square'));
        this.next += len; this.step++;
      }
    },
    fx(kind) { if (!this.on) return; const t = this.ctx.currentTime; if (kind === 'cash') { this.tone(1200, t, .08, .12, 'triangle'); this.tone(1800, t + .06, .12, .12, 'triangle'); } else [523, 659, 784, 1046].forEach((f, i) => this.tone(f, t + i * .08, .25, .14, 'triangle')); },
  };
  root.Sound = A;
})(this);
