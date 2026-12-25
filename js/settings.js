// What the player likes: picture, sound and comfort. Kept on this device, not in the save game.
(function (root) {
  const KEY = 'velvet-rope.settings', OLD = 'velvet-rope.graphics', mq = matchMedia('(prefers-reduced-motion: reduce)');
  // sharp: 0 soft, 1 normal, 2 sharp, 3 as fine as the screen can show, and finer. shadow: 0 off, 1 soft, 2 fine
  const LEVELS = [
    { name: 'Low', text: 'Plain and light. For older phones and a long battery life.', sharp: 0, glow: 0, mirror: 0, shadow: 1, life: 1 },
    { name: 'Medium', text: 'Neon glow and soft focus.', sharp: 1, glow: 1, mirror: 0, shadow: 1, life: 1 },
    { name: 'High', text: 'Glow, and a dance floor that mirrors the club.', sharp: 2, glow: 1, mirror: 1, shadow: 1, life: 1 },
    { name: 'Ultra', text: 'The finest picture: extra sharp, clear mirrors and fine shadows. Needs a strong device.', sharp: 3, glow: 1, mirror: 2, shadow: 2, life: 1 },
  ];
  const PICTURE = ['sharp', 'glow', 'mirror', 'shadow', 'life'], START = { level: 'auto', fine: null, fps: 60, sound: null, music: 100, effects: 100, buzz: true, calm: false, flash: true, big: false, awake: false }, heard = [];
  const S = {
    ...START, LEVELS, START,
    // A light picture stands still in more ways than one: the device can ask for less movement too
    get still() { return this.calm || mq.matches; }, get flashing() { return this.flash && !this.still; },
    // What the 3D view should draw, for a level or for the player's own mix
    picture(q) { return this.level === 'own' && this.fine ? { ...this.fine } : { ...LEVELS[this.level === 'auto' ? q : this.level] }; },
    set(k, v) { if (!(k in START)) return; this[k] = v; this.keep(); },
    tune(k, v, q) { this.fine = Object.fromEntries(PICTURE.map(p => [p, this.picture(q)[p]])); this.fine[k] = v; if (this.fine.mirror) this.fine.glow = k === 'glow' ? v : 1; if (!this.fine.glow) this.fine.mirror = 0; this.level = 'own'; this.keep(); },
    reset() { Object.assign(this, START); this.keep(); },
    keep() { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.keys(START).map(k => [k, this[k]])))); } catch { } this.tell(); }, watch(f) { heard.push(f); }, tell() { const c = document.documentElement.classList; c.toggle('calm', this.calm); c.toggle('big', this.big); c.toggle('steady', !this.flash); heard.forEach(f => f()); },
  };
  const num = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d, read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const d = read(KEY), old = read(OLD); // before there were settings, only the level was kept
  if (d && typeof d === 'object') {
    for (const k of ['buzz', 'calm', 'flash', 'big', 'awake']) if (typeof d[k] === 'boolean') S[k] = d[k]; if (typeof d.sound === 'boolean') S.sound = d.sound; S.music = num(d.music, 0, 100, 100); S.effects = num(d.effects, 0, 100, 100); if ([30, 60, 120].includes(d.fps)) S.fps = d.fps;
    if (d.fine && typeof d.fine === 'object') S.fine = { sharp: num(d.fine.sharp, 0, 3, 2) | 0, glow: d.fine.glow ? 1 : 0, mirror: num(d.fine.mirror, 0, 2, 0) | 0, shadow: num(d.fine.shadow, 0, 2, 1) | 0, life: d.fine.life ? 1 : 0 }; if ([0, 1, 2, 3].includes(d.level) || d.level === 'own' && S.fine) S.level = d.level;
  } else if ([0, 1, 2].includes(old)) S.level = old;
  mq.addEventListener && mq.addEventListener('change', () => S.tell()); S.tell(); root.Settings = S;
})(window);
