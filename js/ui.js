// Input, panels, saving and visiting. Connects Sim, View and Sound.
{
  const { ITEMS, SIZES, DRINKS, UPGRADES, ROLES, GENRES, TRACKS, STARS, CITIES, WALLS, FLOORS, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS } = D;
  const $ = id => document.getElementById(id), KEY = 'velvet-rope.save.v1', VISITS = 'velvet-rope.visits.v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const money = n => '$' + Math.floor(n).toLocaleString('en-US');
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  // Two sample clubs so there is somewhere to visit before a friend sends a code.
  const row = (itemID, gridX, gridY, rotation = 0) => ({ itemID, gridX, gridY, rotation });
  const SAMPLES = [
    { name: 'Rosso', city: 2, room: 1, wall: 0, floor: 3, fame: 400, track: 3, upgrades: { bar: 3, sound: 3, dance: 4 }, avatar: {}, staff: [{ role: 'bartender', skillLevel: 4 }, { role: 'bartender', skillLevel: 3 }], items: [row('bar', 0, 0), row('dj', 6, 0), row('dance', 5, 3), row('dance', 8, 3), row('ball', 8, 4), row('flamingo', 10, 0), row('flamingo', 4, 0), row('aquarium', 0, 8, 0), row('sofa', 11, 8, 1), row('sofa', 11, 10, 1), row('table', 9, 9), row('plant', 12, 0), row('plant', 12, 12), row('lamp', 0, 5), row('neon', 6, 9)] },
    { name: 'Bunker 88', city: 1, room: 1, wall: 1, floor: 1, fame: 300, track: 0, upgrades: { bar: 2, sound: 5, dance: 3 }, avatar: {}, staff: [{ role: 'bartender', skillLevel: 3 }, { role: 'bouncer', skillLevel: 2 }], items: [row('bar', 0, 4, 3), row('dj', 5, 0), row('speaker', 4, 0), row('speaker', 8, 0), row('dance', 5, 3), row('dance', 5, 6), row('speaker', 10, 3), row('speaker', 10, 7), row('ball', 6, 5), row('wc', 11, 0), row('lamp', 0, 0), row('lamp', 12, 12), row('table', 9, 10), row('table', 11, 9), row('sofa', 6, 11, 2)] },
  ];

  let home, visit = null, view, tab = 'build', ghost = null, sel = 0, htmlNow = '', codeShown = '', saveOk = true, thumbs = {}, lastT = 0, uiT = 0, saveT = 0, started = 0;
  const cur = () => visit ? visit.sim : home;

  // ---------- club codes ----------
  const encode = s => { const { archive, owned, xp, cash, ...o } = s.toJSON ? s.toJSON() : s; const b = new TextEncoder().encode(JSON.stringify(o)); return btoa(Array.from(b, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const decode = t => { t = t.replace(/\s/g, ''); if (!t || t.length > 60000) throw 0; const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!o || typeof o !== 'object' || !Array.isArray(o.items)) throw 0; return o; };
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };

  // ---------- messages ----------
  function toast(text) { const box = $('toasts'); if ([...box.children].some(p => p.textContent === text)) return; const p = document.createElement('p'); p.textContent = text; box.append(p); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => p.remove(), 3200); }
  function float(text, x, y) { if ($('float').children.length > 12) return; const [px, py] = view.project(x, y, 1.6), s = document.createElement('span'); s.textContent = text; s.style.left = px + 'px'; s.style.top = py + 'px'; $('float').append(s); setTimeout(() => s.remove(), 1100); }
  function dialog(html) { const d = $('dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
  function drain(sim) {
    for (const e of sim.events.splice(0)) {
      if (visit) continue;
      if (e.type === 'cash') { float('+' + money(e.n), e.x, e.y); Sound.fx('cash'); }
      else if (e.type === 'toast') toast(e.text);
      else if (e.type === 'level') { Sound.fx('win'); const un = Object.values(ITEMS).filter(i => i.lvl === e.level).map(i => i.name).concat(STARS.filter(s => s.lvl === e.level).map(s => s.name)); toast(`Level ${e.level}! ${un.length ? 'Unlocked: ' + un.join(', ') : 'Keep it going'}`); }
      else if (e.type === 'expand') { Sound.fx('win'); toast(`You now run a ${e.name.toLowerCase()}`); }
      else if (e.type === 'star') { Sound.fx('win'); toast(`${e.name} is walking in`); }
      else if (e.type === 'fever') { Sound.fx('win'); toast('Party fever! Tips are doubled for 20 seconds'); }
      else if (e.type === 'kick') toast('Out you go');
      else if (e.type === 'viral') { Sound.fx('win'); const nx = CITIES[(home.city + 1) % CITIES.length].name; dialog(`<h2>${esc(home.name)} went viral</h2><p>All of ${home.cityInfo.name} is talking about your club. ${nx} wants you next.</p><ul><li>You start again with an empty room and $500</li><li>You keep your avatar and earn 10% more on every sale, for good</li><li>This club is saved, so you can visit it</li></ul><div class="btns"><button data-act="nextcity">Move to ${nx}</button><button class="alt" data-act="close">Stay for now</button></div>`); }
    }
  }

  // ---------- panel ----------
  const TABS = { build: 'Build', up: 'Upgrades', staff: 'Staff', music: 'Music', stars: 'Stars', club: 'Club' };
  const buy = (act, v, cost, label) => `<button data-act="${act}" data-v="${v}" data-cost="${cost}">${label || money(cost)}</button>`;
  const pips = l => `<div class="pips" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<u class="${i <= l ? 'f' : ''}"></u>`).join('')}</div>`;
  const pane = {
    build() {
      const s = home, shop = cat => Object.entries(ITEMS).filter(([, i]) => i.cat === cat).map(([id, i]) => { const lock = s.level < i.lvl, c = s.price(i.cost); return `<button data-act="pick" data-v="${id}" ${lock ? 'disabled' : `data-cost="${c}"`} class="${ghost && ghost.id === id ? 'on' : ''}"><img src="${thumbs[id]}" alt="">${i.name}<em>${lock ? 'Level ' + i.lvl : money(c)}</em></button>`; }).join('');
      const nx = SIZES[s.room + 1], paint = (k, list) => list.map(([n, c, cost], i) => { const own = !cost || s.owned.includes((k === 'wall' ? 'w' : 'f') + i); return `<button data-act="paint" data-k="${k}" data-v="${i}" ${own ? '' : `data-cost="${s.price(cost)}"`} class="${s[k] === i ? 'on' : ''}">${n}${own ? '' : ' ' + money(s.price(cost))}</button>`; }).join('');
      return `<div class="row"><div><h3>${SIZES[s.room].name}</h3><small>${nx ? `Expand to a ${nx.name.toLowerCase()}: room for ${nx.cap} guests, up from ${s.cap}` : `The biggest there is: room for ${s.cap} guests`}</small></div>${nx ? buy('expand', '', s.price(nx.cost)) : ''}</div><h2>Rooms</h2><div class="shop">${shop('Rooms')}</div><h2>Decor</h2><div class="shop">${shop('Decor')}</div><h2>Walls</h2><div class="sw">${paint('wall', WALLS)}</div><h2>Floor</h2><div class="sw">${paint('floor', FLOORS)}</div>`;
    },
    up() {
      const s = home, p = s.parts, bar = (n, v, m) => `<div class="row"><div><h3>${n}</h3><i><b style="width:${Math.round(v / m * 100)}%"></b></i></div><strong>${Math.round(v)}/${m}</strong></div>`;
      return Object.entries(UPGRADES).map(([k, u]) => { const l = s.upg[k], c = u.costs[l - 1]; return `<div class="row"><div><h3>${u.name}</h3>${pips(l)}<small>${u.text(l)}</small></div>${c ? buy('upgrade', k, s.price(c)) : ''}</div>`; }).join('') + `<h2>Club rating</h2>${bar('Decor', p.decor, 40)}${bar('Music match', p.music, 30)}${bar('Cleanliness', p.clean, 30)}<div class="row"><div><h3>Waiting and bad mood</h3><small>Slow service and angry guests cost you rating</small></div><strong>−${Math.round(p.wait)}</strong></div>`;
    },
    staff() {
      const s = home, bars = s.items.filter(o => o.id === 'bar').length;
      return `<p class="dim">Orders waiting: ${s.tickets.length}. Bar counters: ${bars}.</p><br>` + Object.entries(ROLES).map(([k, r]) => { const team = s.staff.filter(m => m.role === k); return `<h2>${r.name}s</h2>${team.map(m => `<div class="row"><div><h3>${r.name} ${team.indexOf(m) + 1}</h3>${pips(m.skill)}</div>${m.skill < 5 ? buy('train', m.id, s.trainCost(m), 'Train ' + money(s.trainCost(m))) : '<strong>Expert</strong>'}</div>`).join('')}${team.length < r.max ? `<div class="row"><small>${r.text}</small>${buy('hire', k, s.price(r.cost * (team.length + 1)), 'Hire ' + money(s.price(r.cost * (team.length + 1))))}</div>` : ''}`; }).join('');
    },
    music() {
      const s = home, g = s.guests.filter(x => x.state !== 'leave'), n = GENRES.map((_, i) => g.filter(x => x.genre === i).length), top = Math.max(1, ...n);
      return `<p>Play what the crowd wants. A match brings bigger tips and fills the party fever.</p><br>${TRACKS.map((t, i) => `<div class="row"><div><h3>${t.name}</h3><small>${t.genre}, ${t.bpm} BPM. ${n[GENRES.indexOf(t.genre)]} guests want this</small><i><b style="width:${n[GENRES.indexOf(t.genre)] / top * 100}%"></b></i></div><button data-act="track" data-v="${i}" ${s.track === i ? 'disabled' : ''}>${s.track === i ? 'Playing' : 'Play'}</button></div>`).join('')}`;
    },
    stars() {
      const s = home, busy = s.guests.find(g => g.star);
      return `<p>Pay a look-alike to show up. Fame climbs while they are inside, most of all with their music and favourite item.</p><br>${STARS.map(x => { const cd = Math.ceil((s.cool[x.id] || 0) / 10) * 10, lock = s.level < x.lvl, c = s.price(x.cost); return `<div class="row pic"><img src="${thumbs[x.id]}" alt=""><div><h3>${x.name}</h3><small>Up to ${x.fame} fame<br>Music: ${x.genre}${TRACKS[s.track].genre === x.genre ? ' (playing)' : ''}<br>Wants: ${ITEMS[x.item].name}${s.has(x.item) ? ' (you have it)' : ''}</small></div>${lock ? `<strong>Level ${x.lvl}</strong>` : busy && busy.star === x ? '<strong>Here now</strong>' : busy || cd ? `<strong>${busy ? 'One at a time' : `Back in ${cd}s`}</strong>` : buy('star', x.id, c)}</div>`; }).join('')}`;
    },
    club() {
      const s = home, a = s.avatar, sw = (k, list, f) => `<div class="sw">${list.map((v, i) => f(v, i)).join('')}</div>`, dot = (k, v, c, n) => `<button class="c ${a[k] === v ? 'on' : ''}" style="background:${c}" data-act="look" data-k="${k}" data-v="${v}" aria-label="${n}"></button>`, word = (k, v) => `<button class="${a[k] === v ? 'on' : ''}" data-act="look" data-k="${k}" data-v="${v}">${v || 'none'}</button>`;
      const hype = store.get(VISITS) || {};
      return `<div class="me"><img src="${thumbs.me}" alt="Your avatar"><div><label for="cname">Club name</label><input id="cname" maxlength="24" value="${esc(s.name)}" autocomplete="off"></div></div>
      <label>Skin</label>${sw('skin', SKINS, (c, i) => dot('skin', i, c, 'Skin ' + (i + 1)))}<label>Hair</label>${sw('hs', HAIRS, v => word('hs', v))}${sw('hair', HAIRC, (c, i) => dot('hair', c, c, 'Hair colour ' + (i + 1)))}<label>Outfit</label>${sw('fit', FITS, v => word('fit', v))}<label>Outfit colour</label>${sw('top', COLORS, (c, i) => dot('top', c, c, 'Outfit colour ' + (i + 1)))}<label>Trousers</label>${sw('bot', COLORS, (c, i) => dot('bot', c, c, 'Trouser colour ' + (i + 1)))}<label>Accessory</label>${sw('acc', ACCS, v => word('acc', v))}
      <h2>Visit a friend</h2><p class="dim">Paste a club code from a friend. Cheering for a club once a day earns you $100.</p><label for="code">Friend's club code</label><textarea id="code" rows="2" autocomplete="off"></textarea><div class="btns"><button data-act="visitcode">Visit</button><button class="alt" data-act="mycode">Copy my club code</button></div>${codeShown ? `<label for="mine">Your club code</label><textarea id="mine" rows="3" readonly>${codeShown}</textarea>` : ''}
      <h2>Sample clubs</h2>${SAMPLES.map((c, i) => `<div class="row"><div><h3>${c.name}</h3><small>${CITIES[c.city].name}${hype[c.name] === today() ? '. Cheered today' : ''}</small></div><button data-act="sample" data-v="${i}">Visit</button></div>`).join('')}
      <h2>Tour</h2><div class="row"><div><h3>${s.cityInfo.name}</h3><small>${s.viral ? 'You went viral here' : `To go viral: reach mega club size and ${s.cityInfo.goal.toLocaleString('en-US')} fame`}. City bonus: +${s.city * 10}% on sales</small></div>${s.viral ? `<button data-act="nextcity">Go to ${CITIES[(s.city + 1) % CITIES.length].name}</button>` : ''}</div>${s.archive.map((c, i) => `<div class="row"><div><h3>${esc(c.name)}</h3><small>Went viral in ${CITIES[(c.city | 0) % CITIES.length].name}</small></div><button data-act="old" data-v="${i}">Revisit</button></div>`).join('')}
      <h2>Graphics</h2><div class="sw">${['Low', 'Medium', 'High'].map((n, i) => `<button data-act="gfx" data-v="${i}" class="${view.q === i ? 'on' : ''}">${n}</button>`).join('')}</div><div class="btns"><button class="alt" data-act="askreset">Start over</button></div>`;
    },
  };
  function hint() {
    const s = home, n = SIZES[s.room + 1], inside = s.guests.filter(g => g.state !== 'queue').length;
    if (s.stock <= 5) return 'The bar is almost dry. Tap the stock bar to refill.';
    if (!s.has('bar')) return 'No bar, no drinks, no money. Place a bar counter.';
    if (!s.has('dance')) return 'Guests want to dance. Place a dance floor.';
    if (!s.has('dj')) return 'It is quiet in here. Place a DJ booth.';
    if (s.guests.some(g => g.trouble && g.state !== 'queue' && g.state !== 'leave')) return 'Troublemaker inside! Tap the red mark to throw them out.';
    if (!s.has('wc')) return `Guests need a restroom (${money(s.price(ITEMS.wc.cost))}).`;
    if (s.guests.filter(g => g.bladder > 75).length > 4) return 'Long line for the restroom. Add another one.';
    if (s.parts.music < 10 && inside > 4) return `This crowd wants ${GENRES[s.crowd]}. Change the track in Music.`;
    if (s.tickets.length > 4) return 'Orders are piling up. Hire or train a bartender.';
    if (s.trash.length > 4) return 'The floor is dirty. Tap the litter or hire a cleaner.';
    if (n && inside >= s.cap - 1) return `Full house! Expand to a ${n.name.toLowerCase()} for ${money(s.price(n.cost))}.`;
    if (s.viral) return 'You went viral! Your next city is waiting in the Club tab.';
    if (s.style < .35) return 'Add decor to raise your rating and draw bigger spenders.';
    return n ? `Save ${money(s.price(n.cost))} to become a ${n.name.toLowerCase()}.` : `Reach ${s.cityInfo.goal.toLocaleString('en-US')} fame to go viral. Book look-alikes!`;
  }
  const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }, wide = (id, p) => { $(id).style.width = Math.max(0, Math.min(100, p)) + '%'; };
  function render(force) {
    const s = cur(), h = home;
    set('name', s.name); set('where', visit ? 'Visiting ' + s.cityInfo.name : `${s.cityInfo.name}, ${s.guests.filter(g => g.state !== 'queue').length}/${s.cap} guests`); set('cash', money(h.cash));
    set('lvl', 'Level ' + h.level); wide('xp', h.xp / h.xpNeed * 100); set('rate', 'Rating ' + Math.round(s.rating)); wide('rateb', s.rating);
    set('fame', `Fame ${Math.floor(s.fame).toLocaleString('en-US')}`); wide('fameb', s.fame / s.cityInfo.goal * 100); set('fever', s.feverT > 0 ? 'FEVER x2' : 'Fever'); wide('feverb', s.fever); $('feverbox').classList.toggle('hot', s.feverT > 0);
    $('stock').hidden = $('tabs').hidden = !!visit; set('stockt', `Drink stock ${h.stock}/${h.maxStock}${h.stock < h.maxStock ? `. Tap to refill for ${money(h.restockCost)}` : ''}`); wide('stockb', h.stock / h.maxStock * 100); $('stock').classList.toggle('low', h.stock <= 8);
    set('hint', visit ? '' : hint());
    const tabs = Object.entries(TABS).map(([k, n]) => `<button data-act="tab" data-v="${k}" aria-current="${k === tab}">${n}</button>`).join(''); if ($('tabs').dataset.t !== tab) { $('tabs').innerHTML = tabs; $('tabs').dataset.t = tab; $('tabs').querySelector('[aria-current=true]').scrollIntoView({ block: 'nearest', inline: 'center' }); }
    const html = visit ? `<h2>You are at ${esc(s.name)}</h2><p>Tap the floor to walk around and look at the decor.</p><div class="btns">${visit.key ? `<button data-act="cheer" ${(store.get(VISITS) || {})[visit.key] === today() ? 'disabled>Cheered today' : '>Cheer, earn $100'}</button>` : ''}<button class="${visit.key ? 'alt' : ''}" data-act="home">Go home</button></div>` : pane[tab]();
    const act = document.activeElement, typing = act && $('body').contains(act) && /INPUT|TEXTAREA/.test(act.tagName);
    const held = !force && (typing || tab === 'club' && !visit && $('code') && $('code').value);
    if (html !== htmlNow && !held) {
      const f = act && act.dataset && act.dataset.act && $('body').contains(act) ? `[data-act="${act.dataset.act}"][data-v="${CSS.escape(act.dataset.v || '')}"]` : '', y = $('body').scrollTop, code = $('code') && $('code').value;
      $('body').innerHTML = htmlNow = html; $('body').scrollTop = y; if (code && $('code')) $('code').value = code; if (f) { const e = $('body').querySelector(f); e && e.focus({ preventScroll: true }); }
    }
    document.querySelectorAll('[data-cost]').forEach(b => b.classList.toggle('poor', +b.dataset.cost > h.cash));
  }

  // ---------- placing furniture ----------
  function card() {
    const c = $('card'), o = sel && home.byUid(sel); $('tools').hidden = !!(ghost || o); c.hidden = !(ghost || o); if (c.hidden) return;
    if (ghost) c.innerHTML = `<p><strong>${ITEMS[ghost.id].name}</strong>. ${ghost.why ? esc(ghost.why) : ghost.uid ? 'Tap a new spot, then place' : 'Tap a spot, then place. Yellow tiles are where guests stand'}</p><button data-act="put" ${ghost.why ? 'disabled' : ''}>Place${ghost.uid ? '' : ' ' + money(home.price(ITEMS[ghost.id].cost))}</button><button class="alt" data-act="rotate">Rotate</button><button class="alt" data-act="cancel">Done</button>`;
    else c.innerHTML = `<p><strong>${ITEMS[o.id].name}</strong></p><button data-act="moveitem">Move</button><button class="alt" data-act="sell">Sell ${money(home.sellValue(o))}</button><button class="alt" data-act="cancel">Close</button>`;
  }
  function aim(x, y) {
    if (x !== undefined) { const it = ITEMS[ghost.id], w = ghost.r % 2 ? it.d : it.w, d = ghost.r % 2 ? it.w : it.d, n = home.grid.size; ghost.x = Math.max(0, Math.min(n - w, x - (w - 1 >> 1))); ghost.y = Math.max(0, Math.min(n - d, y - (d - 1 >> 1))); }
    ghost.why = home.whyNot(ghost.id, ghost.x, ghost.y, ghost.r, ghost.uid); ghost.ok = !ghost.why; view.setGhost(ghost); card();
  }
  function firstSpot(id) { const n = home.grid.size, all = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) all.push([x, y, Math.hypot(x - n / 2, y - n / 2)]); all.sort((a, b) => a[2] - b[2]); return all.find(([x, y]) => !home.whyNot(id, x, y, 0)) || [n >> 1, n >> 1]; }
  function cancel() { ghost = null; sel = 0; view.setGhost(null); card(); }
  function put() {
    if (!ghost) return; const g = ghost;
    if (g.uid) { if (home.move(g.uid, g.x, g.y, g.r)) cancel(); }
    else if (home.place(g.id, g.x, g.y, g.r)) { if (ITEMS[g.id].max || home.cash < home.price(ITEMS[g.id].cost)) cancel(); else { if (innerWidth < 900) [g.x, g.y] = firstSpot(g.id); aim(); } }
    save(); render(true);
  }

  // ---------- saving ----------
  function save() { const ok = store.set(KEY, home); if (!ok && saveOk) toast('This browser is not saving. Copy your club code to keep your layout.'); saveOk = ok; }
  function go(data, key) { cancel(); const sim = new Sim(data, { visiting: true }); sim.player.look = home.avatar; for (let i = 0; i < 900; i++) { sim.stock = sim.maxStock; sim.step(.05); } sim.events = []; visit = { sim, key }; view.zoom = 1; view.pan = [0, 0]; render(true); }
  const QUAL = 'velvet-rope.graphics';
  function look() { thumbs.me = view.personThumb(home.avatar); }

  const acts = {
    tab(v) { tab = v; if (ghost) cancel(); $('body').scrollTop = 0; render(true); },
    pick(v) { if (home.cash < home.price(ITEMS[v].cost)) return toast(`You need ${money(home.price(ITEMS[v].cost) - home.cash)} more`); sel = 0; const [x, y] = firstSpot(v); ghost = { id: v, x, y, r: 0 }; aim(); render(true); },
    put, cancel() { cancel(); render(true); }, rotate() { if (ghost) { ghost.r = (ghost.r + 1) % 4; const it = ITEMS[ghost.id], w = ghost.r % 2 ? it.d : it.w, d = ghost.r % 2 ? it.w : it.d, n = home.grid.size; ghost.x = Math.min(ghost.x, n - w); ghost.y = Math.min(ghost.y, n - d); aim(); } },
    moveitem() { const o = home.byUid(sel); if (o) { ghost = { id: o.id, x: o.x, y: o.y, r: o.r, uid: o.uid }; sel = 0; aim(); } }, sell() { home.sell(sel); cancel(); save(); },
    expand() { if (home.expand()) { cancel(); view.zoom = 1; view.pan = [0, 0]; } }, upgrade(v) { home.upgrade(v) && Sound.fx('win'); }, hire(v) { home.hire(v); }, train(v) { home.train(+v); }, restock() { home.restock() || toast(home.stock >= home.maxStock ? 'The storage is full' : 'You cannot afford more stock'); },
    track(v) { home.track = +v; home.rate(); }, star(v) { if (!home.has('dance')) return toast('They want a dance floor first'); home.hireStar(v); }, paint(v, k) { home.paint(k, +v); },
    look(v, k) { home.avatar = cleanLook({ ...home.avatar, [k]: v }); home.player.look = home.avatar; look(); },
    mycode() { codeShown = encode(home); render(true); const done = navigator.clipboard && navigator.clipboard.writeText(codeShown); done ? done.then(() => toast('Club code copied'), () => toast('Select the code below and copy it')) : toast('Select the code below and copy it'); },
    visitcode() { const t = $('code').value; try { const o = decode(t); if (t.replace(/\s/g, '') === encode(home)) return toast('That is your own club'); go(o, String(o.name || 'Club').slice(0, 24)); } catch { toast('That code does not work. Ask your friend to copy it again.'); } },
    sample(v) { go(SAMPLES[v], SAMPLES[v].name); }, old(v) { go(home.archive[v], ''); }, home() { visit = null; view.zoom = 1; view.pan = [0, 0]; render(true); },
    cheer() { const h = store.get(VISITS) || {}, d = today(); if (h[visit.key] === d) return; for (const k in h) if (h[k] !== d) delete h[k]; h[visit.key] = d; store.set(VISITS, h); home.cash += 100; Sound.fx('win'); toast('They felt the love. You earned $100'); save(); render(true); },
    nextcity() { $('dlg').close(); if (home.nextCity()) { cancel(); view.zoom = 1; tab = 'build'; toast(`Welcome to ${home.cityInfo.name}. Build it up again!`); save(); } }, close() { $('dlg').close(); },
    askreset() { dialog(`<h2>Start over?</h2><p>This erases ${esc(home.name)}, your cash, your trophies and your old clubs. It cannot be undone.</p><div class="btns"><button data-act="reset">Erase and start over</button><button class="alt" data-act="close">Keep my club</button></div>`); },
    reset() { $('dlg').close(); home.load({}); cancel(); look(); codeShown = ''; tab = 'build'; save(); },
    gfx(v) { view.auto = false; view.setQuality(+v); store.set(QUAL, +v); },
    sound() { const on = Sound.toggle(); set('snd', on ? 'Music on' : 'Music off'); $('snd').setAttribute('aria-pressed', on); }, zoom(v) { view.zoomBy(+v); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; acts[b.dataset.act](b.dataset.v, b.dataset.k); drain(home); if (!/zoom|sound/.test(b.dataset.act)) render(true); });
  document.addEventListener('input', e => { if (e.target.id === 'cname') { home.name = e.target.value.trim() || 'My club'; set('name', home.name); } });
  document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || !ghost) return; const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (e.key === 'r' || e.key === 'R') acts.rotate(); else if (e.key === 'Escape') acts.cancel(); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') put(); else if (m) { e.preventDefault(); const it = ITEMS[ghost.id], w = ghost.r % 2 ? it.d : it.w, d = ghost.r % 2 ? it.w : it.d; aim(ghost.x + m[0] + (w - 1 >> 1), ghost.y + m[1] + (d - 1 >> 1)); } });

  // ---------- pointer: tap, drag to pan, pinch or wheel to zoom ----------
  function pointers() {
    const c = $('view'), P = new Map(); let moved = 0, gap = 0;
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); if (P.size === 1) moved = 0; gap = 0; });
    c.addEventListener('pointermove', e => {
      const p = at(e), o = P.get(e.pointerId);
      if (!o) { if (ghost && e.pointerType === 'mouse') { const t = view.ground(...p); if (t) { const k = t.join(); if (k !== ghost.k) { ghost.k = k; aim(...t); } } } return; }
      if (P.size === 1) { moved += Math.hypot(p[0] - o[0], p[1] - o[1]); if (moved > 9) view.panBy(p[0] - o[0], p[1] - o[1]); }
      P.set(e.pointerId, p);
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.zoomBy(d / gap); gap = d; moved = 99; }
    });
    const end = e => { const was = P.delete(e.pointerId); gap = 0; if (was && e.type === 'pointerup' && moved <= 9 && !P.size) tap(...at(e), e.pointerType === 'mouse'); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', e => { e.preventDefault(); view.zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  }
  function tap(px, py, mouse) {
    const s = cur(), t = view.ground(px, py);
    if (ghost) { if (t) { aim(...t); if (mouse && ghost.ok) put(); } return; }
    if (!visit) {
      const e = view.entity(s, px, py); if (e) { e.type === 'coin' ? s.collect(e.id) : e.type === 'trash' ? s.clean(e.id) : s.kick(e.id); drain(s); return render(); }
      const uid = view.item(px, py), o = uid && s.byUid(uid), seat = o && ITEMS[o.id].layer === 'floor';
      if (o && !(seat && tab !== 'build')) { sel = uid; card(); if (!seat) return; } else if (sel) cancel();
    }
    if (t && s.grid.walk(...t)) s.walkPlayer(...t);
  }

  // ---------- loop ----------
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now; const s = cur();
    if (visit) s.stock = s.maxStock;
    if (!$('dlg').open) for (let left = dt; left > 0; left -= .05) s.step(Math.min(.05, left));
    drain(s); if (sel && !home.byUid(sel)) cancel(); view.draw(s, dt); Sound.pump(TRACKS[s.track], s.has('dj'));
    if (now - uiT > 400) { uiT = now; const h = $('hud').offsetHeight; if (h !== view.inset.top) { view.inset.top = h; view.frame(); } render(); }
    if (now - saveT > 5000) { saveT = now; save(); }
  }
  function start(d) {
    if (started++) return;
    const saved = store.get(KEY); home = new Sim((d && d.home) || saved || {});
    try { view = new View($('view')); } catch (e) { $('stage').innerHTML = '<p style="padding:24px">This game needs 3D graphics (WebGL), which this browser has turned off.</p>'; return; }
    const gq = store.get(QUAL); if (gq !== null) { view.auto = false; view.setQuality(gq); }
    for (const id in ITEMS) thumbs[id] = view.itemThumb(id); for (const s of STARS) thumbs[s.id] = view.personThumb(s.look); look();
    home.step(.001); pointers(); render(true); card(); requestAnimationFrame(loop);
    document.fonts && document.fonts.load('40px "Tilt Neon"').then(() => { view.key = ''; }, () => {});
    window.game = { get sim() { return home; }, view };
    if (!saved && !(d && d.home)) dialog(`<h2>Your club is open</h2><p>A small room in Lisbon, one bartender and $500. Make it the club everyone talks about.</p><ul><li>Drinks sell themselves. Keep the bar stocked</li><li>Tap cash on the floor to collect tips, tap litter to clean</li><li>Build, upgrade and expand to fit more guests</li><li>Book a look-alike when you want fame fast</li></ul><button data-act="close">Open the doors</button>`);
  }
  addEventListener('pagehide', () => home && save()); document.addEventListener('visibilitychange', () => document.hidden && home && save());
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ home: home.toJSON() }));
  hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
