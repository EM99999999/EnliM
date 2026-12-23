// Tile grid: occupancy, zones, rotation of multi-tile furniture, A* pathfinding.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
  const { ITEMS, MAX, DOOR_X } = D;

  // Local furniture coordinate -> grid offset for rotation r (quarter turns).
  function rot(x, y, w, d, r) {
    return r === 1 ? [d - 1 - y, x] : r === 2 ? [w - 1 - x, d - 1 - y] : r === 3 ? [y, w - 1 - x] : [x, y];
  }
  function footprint(id, gx, gy, r) {
    const it = ITEMS[id], out = [];
    for (let y = 0; y < it.d; y++) for (let x = 0; x < it.w; x++) {
      const [a, b] = rot(x, y, it.w, it.d, r); out.push([gx + a, gy + b]);
    }
    return out;
  }
  function anchors(o) {
    const it = ITEMS[o.id];
    return (it.guest || []).map(([x, y]) => { const [a, b] = rot(x, y, it.w, it.d, o.r); return [o.x + a, o.y + b]; });
  }

  // Tiles of a floor piece that its built-in furniture fills.
  const solids = o => { const it = ITEMS[o.id]; return (it.solid || []).map(([x, y]) => { const [a, b] = rot(x, y, it.w, it.d, o.r); return [o.x + a, o.y + b]; }); };

  class Grid {
    constructor() { this.version = 0; this.size = 0; this.tiles = []; }
    rebuild(items, size) {
      this.size = size; this.version++;
      this.tiles = Array.from({ length: MAX }, (_, y) => Array.from({ length: MAX }, (_, x) => ({
        isWalkable: x < size && y < size, hasWall: x === 0 || y === 0, roomZone: '', obj: 0, floor: 0, ceil: 0, wall0: 0, wall3: 0,
      })));
      for (const o of items) {
        const it = ITEMS[o.id];
        for (const [x, y] of footprint(o.id, o.x, o.y, o.r)) {
          const t = this.tiles[y][x]; t[it.layer === 'wall' ? 'wall' + o.r : it.layer] = o.uid;
          if (it.layer === 'obj') t.isWalkable = false;
          if (it.zone && it.layer !== 'ceil') t.roomZone = it.zone;
        }
        for (const [x, y] of solids(o)) { const t = this.tiles[y][x]; t.obj = t.obj || o.uid; t.isWalkable = false; }
      }
    }
    get door() { return [DOOR_X, this.size - 1]; }
    at(x, y) { return x >= 0 && y >= 0 && x < this.size && y < this.size ? this.tiles[y][x] : null; }
    walk(x, y) { const t = this.at(x, y); return !!t && t.isWalkable; }

    // Returns '' when the item fits, otherwise the reason it does not.
    whyNot(items, id, gx, gy, r, ignore) {
      const it = ITEMS[id], cells = footprint(id, gx, gy, r), [dx, dy] = this.door;
      if (it.layer === 'wall') { // r 0 = the back wall along x, r 3 = the left wall along y
        if (r !== 0 && r !== 3) return 'This hangs on a wall'; for (const [x, y] of cells) { const t = this.at(x, y); if (!t || (r ? x : y)) return 'This hangs on a wall'; const k = t['wall' + r]; if (k && k !== ignore) return 'Something is already there'; } return '';
      }
      for (const [x, y] of cells) {
        const t = this.at(x, y);
        if (!t) return 'Outside the room';
        if (t[it.layer] && t[it.layer] !== ignore) return 'Something is already there';
        if (it.layer === 'obj' && x === dx && y === dy) return 'Keep the entrance clear';
      }
      for (const [x, y] of solids({ id, x: gx, y: gy, r })) {
        const t = this.at(x, y); if (t.obj && t.obj !== ignore) return 'Move the furniture out of the way first';
        if (x === dx && y === dy) return 'Keep the entrance clear';
      }
      if (it.layer === 'obj' || it.solid) {
        const all = items.filter(o => o.uid !== ignore).concat({ id, x: gx, y: gy, r, uid: -1 });
        const g = new Grid(); g.rebuild(all, this.size);
        const seen = g.flood();
        for (const o of all) {
          const pts = ITEMS[o.id].open ? null : ITEMS[o.id].guest ? anchors(o) : ITEMS[o.id].layer === 'floor' ? footprint(o.id, o.x, o.y, o.r) : null;
          if (pts && !pts.some(([x, y]) => seen.has(y * MAX + x)))
            return o.uid === -1 ? 'Guests could not reach the front' : `That would block the ${ITEMS[o.id].name.toLowerCase()}`;
        }
      }
      return '';
    }
    flood() {
      const seen = new Set(), q = [this.door]; seen.add(q[0][1] * MAX + q[0][0]);
      while (q.length) {
        const [x, y] = q.pop();
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = (y + b) * MAX + x + a;
          if (this.walk(x + a, y + b) && !seen.has(k)) { seen.add(k); q.push([x + a, y + b]); }
        }
      }
      return seen;
    }
    // A* over 8 directions, no corner cutting. Returns tiles after the start, or null.
    path(sx, sy, gx, gy) {
      if (!this.walk(gx, gy)) return null;
      const key = (x, y) => y * MAX + x, h = (x, y) => { const a = Math.abs(x - gx), b = Math.abs(y - gy); return Math.max(a, b) + .414 * Math.min(a, b); };
      const open = [[sx, sy, h(sx, sy)]], g = new Map([[key(sx, sy), 0]]), from = new Map(), done = new Set();
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][2] < open[bi][2]) bi = i;
        const [x, y] = open.splice(bi, 1)[0], k = key(x, y);
        if (done.has(k)) continue; done.add(k);
        if (x === gx && y === gy) {
          const out = []; let c = k; while (from.has(c)) { out.push([c % MAX, Math.floor(c / MAX)]); c = from.get(c); }
          return out.reverse();
        }
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          if (!a && !b || !this.walk(x + a, y + b)) continue;
          if (a && b && !(this.walk(x + a, y) && this.walk(x, y + b))) continue;
          const nk = key(x + a, y + b), ng = g.get(k) + (a && b ? 1.414 : 1);
          if (ng < (g.has(nk) ? g.get(nk) : Infinity)) { g.set(nk, ng); from.set(nk, k); open.push([x + a, y + b, ng + h(x + a, y + b)]); }
        }
      }
      return null;
    }
  }
  const G = { Grid, rot, footprint, anchors, solids };
  if (typeof module !== 'undefined') module.exports = G; else root.G = G;
})(this);
