// Input, menus, saving and visiting. Connects Sim, View and Sound.
{
  const { ITEMS, SIZES, DRINKS, TINTS, LIGHTS, ROLES, GENRES, TRACKS, STARS, CITIES, WALLS, FLOORS, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS, HYPE, GOALS, RANKS } = D;
  const $ = id => document.getElementById(id), KEY = 'velvet-rope.save.v1', VISITS = 'velvet-rope.visits.v1', QUAL = 'velvet-rope.graphics', SEEN = 'velvet-rope.seen';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => Math.floor(n).toLocaleString('en-US'), money = n => '$' + num(n), low = () => innerWidth >= 620 && innerHeight < 500, wideScreen = () => innerWidth >= 900 || low();
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  // Lengths of time: '45 min', '1 h 30 min', '2 d 4 h'. Countdowns: '12:30', then the same.
  const span = m => { m = Math.max(1, Math.ceil(m - .01)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), k = m % 60; return [d && d + ' d', h && h + ' h', !d && k && k + ' min'].filter(Boolean).join(' '); };
  const clock = ms => { const s = Math.ceil(ms / 1000); return s >= 3600 ? span(s / 60) : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const svg = (d, k = 'fill') => `<svg class="${k}" viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`, PLAY = svg('M5.500 3v14L17.500 10z'), CLOCK = svg('M10 2.800a7.200 7.200 0 1 0 0 14.400 7.200 7.200 0 0 0 0-14.400M10 6v4.300l2.800 1.800', 'line'), RISE = svg('M5 12.500l5-5 5 5', 'line'), CLOSE = '<button class="x" data-act="shut" aria-label="Close">' + svg('M4 4l12 12M16 4L4 16', 'line') + '</button>';
  // Two sample clubs so there is somewhere to visit before a friend sends a code.
  const row = (itemID, gridX, gridY, rotation = 0, color = 0) => ({ itemID, gridX, gridY, rotation, color });
  const SAMPLES = [
    { v: 3, lv: { bar_copper: 6, dj_vinyl: 4, dance_mirror: 10, vip_booth: 5, sofa_shell: 5, table_fire: 3 }, name: 'Rosso', city: 2, room: 1, wall: 0, floor: 3, light: 6, fame: 400, track: 3, avatar: {}, staff: [{ role: 'bartender', skillLevel: 4 }, { role: 'bartender', skillLevel: 3 }], items: [row('bar_copper', 0, 0), row('dj_vinyl', 5, 0), row('dance_mirror', 4, 4, 0, 1), row('dance_mirror', 7, 4, 0, 1), row('ball', 6, 5), row('vip_booth', 9, 0), row('flamingo', 3, 0), row('flamingo', 8, 0), row('sofa_shell', 0, 6, 3), row('sofa', 12, 8, 1), row('sofa', 12, 10, 1), row('table_fire', 8, 9), row('table_fire', 5, 9), row('plant_monstera', 12, 12), row('plant_monstera', 0, 4), row('neon', 6, 11, 2)] },
    { v: 3, lv: { bar_cocktail: 5, dj_arch: 10, speaker_line: 6, dance_led: 5, sofa_low: 2, table_led: 4 }, name: 'Bunker 88', city: 1, room: 1, wall: 1, floor: 1, light: 4, fame: 300, track: 0, avatar: {}, staff: [{ role: 'bartender', skillLevel: 3 }, { role: 'bouncer', skillLevel: 2 }], items: [row('bar_cocktail', 0, 4, 3), row('dj_arch', 5, 0, 0, 4), row('speaker_line', 4, 0, 0, 4), row('speaker_line', 8, 0, 0, 4), row('dance_led', 5, 3), row('dance_led', 5, 6), row('ball', 6, 5), row('wc', 11, 0), row('lamp', 0, 0), row('plant_cactus', 12, 12), row('plant_cactus', 3, 0), row('table_led', 9, 10, 0, 4), row('table_led', 11, 9, 0, 4), row('table_barrel', 3, 9), row('sofa_low', 6, 11, 2, 9)] },
  ];

  let home, visit = null, view, menu = '', cat = 'Bars', ghost = null, sel = 0, target = 0, dyeing = false, bodyNow = '', codeShown = '', saveOk = true, thumbs = {}, lastT = 0, uiT = 0, saveT = 0, started = 0, shownCash = 0, alarm = { k: '', n: 0 }, sure = 0, gift = 0, done = [];
  const cur = () => visit ? visit.sim : home;

  // ---------- club codes ----------
  const encode = s => { const { archive, owned, xp, cash, tips, stats, goal, ups, ...o } = s.toJSON(); const b = new TextEncoder().encode(JSON.stringify(o)); return btoa(Array.from(b, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const decode = t => { t = t.replace(/\s/g, ''); if (!t || t.length > 60000) throw 0; const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!o || typeof o !== 'object' || !Array.isArray(o.items)) throw 0; return o; };
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };

  // ---------- messages ----------
  function toast(text, art) { const box = $('toasts'); if ([...box.children].some(p => p.textContent === text)) return; const p = document.createElement('p'); p.textContent = text; if (art) { const i = new Image(); i.src = art; i.alt = ''; p.prepend(i); } box.append(p); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => p.remove(), art ? 4500 : 3000); }
  function float(text, x, y) { if ($('float').children.length > 10) return; const [px, py] = view.project(x, y, 1.6), s = document.createElement('span'); s.textContent = text; s.style.left = px + 'px'; s.style.top = py + 'px'; $('float').append(s); setTimeout(() => s.remove(), 1100); }
  // Bank notes fly from where they lay to the cash counter.
  function fly(points) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const to = $('cash').getBoundingClientRect();
    points.slice(0, 8).forEach(([x, y], i) => { const m = new Image(); m.src = thumbs.cash; $('float').append(m); const a = `translate(${x - 22}px,${y - 22}px)`, b = `translate(${to.left}px,${to.top}px) scale(.6)`; m.animate([{ transform: a, opacity: 1 }, { transform: b, opacity: .9 }], { duration: 480 + i * 60, delay: i * 40, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' }).finished.then(() => m.remove(), () => m.remove()); });
  }
  function dialog(html) { const d = $('dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
  // Replace the contents only when they changed, and keep keyboard focus where it was.
  function fill(el, html) {
    if (el.now === html) return false; const a = document.activeElement, d = a && a.dataset, f = d && d.act && el.contains(a) ? `[data-act="${d.act}"]${d.v === undefined ? '' : `[data-v="${CSS.escape(d.v)}"]`}` : ''; el.innerHTML = el.now = html; if (f) { const e = el.querySelector(f); e && e.focus({ preventScroll: true }); } return true;
  }
  const party = id => home.items.filter(o => o.id === id).slice(0, 4).forEach(o => view.celebrate(o.uid));

  // ---------- ads: only when the player taps a button that says what it gives ----------
  const STAGE = [['dj_halo', 'Be the show.'], ['bar_ice', 'Served well below zero.'], ['dance_gold', 'Every step shines.'], ['vip_royal', 'For guests who never queue.'], ['sofa_shell', 'Sit like you own the place.'], ['plant_blossom', 'It never stops flowering.']];
  function scene() { const [id, line] = STAGE[Math.floor(Math.random() * STAGE.length)]; return { img: view.itemThumb(id, 0, 640), title: ITEMS[id].name, line }; }
  async function watch(name, reward, give) {
    const r = await Ads.watch({ name, reward, scene }); if (r === 'viewed') give(); else toast(r === 'dismissed' ? 'You closed the ad early, so there is no reward' : 'There is no ad right now. Try again in a few minutes'); drain(home); save(); render(true);
  }
  function drain(sim) {
    for (const e of sim.events.splice(0)) {
      if (visit) continue;
      if (e.type === 'cash') { float('+' + money(e.n), e.x, e.y); Sound.fx('cash'); }
      else if (e.type === 'toast') toast(e.text);
      else if (e.type === 'level') { Sound.fx('win'); const un = Object.values(ITEMS).filter(i => i.lvl === e.level).map(i => i.name).concat(STARS.filter(s => s.lvl === e.level).map(s => s.name)); toast(`Level ${e.level}${un.length ? '. New: ' + un.join(', ') : ''}`); }
      else if (e.type === 'upstart') { Sound.fx('cash'); toast(`Builders are on it. Level ${home.lvOf(e.id) + 1} in ${span(home.upTime(e.id))}`); }
      else if (e.type === 'upgraded') { Sound.fx('win'); home.fresh = []; party(e.id); const r = RANKS.find(k => k[0] === e.level), [t, v] = D.says(e.id, e.level)[0]; toast(r ? `${ITEMS[e.id].name} is now ${r[1].toLowerCase()}, level ${e.level}` : `${ITEMS[e.id].name} is now level ${e.level}. ${t}: ${v}`, thumbs[e.id]); }
      else if (e.type === 'expand') { Sound.fx('win'); toast(`Welcome to your ${e.name.toLowerCase()}`); }
      else if (e.type === 'star') { Sound.fx('win'); toast(`${e.name} is walking in`); }
      else if (e.type === 'hype') { Sound.fx('win'); toast(`The crowd is ${HYPE[e.tier][0].toLowerCase()}. Tips x${HYPE[e.tier][2]}`); }
      else if (e.type === 'promo') { Sound.fx('win'); toast('Word is out. A crowd is on its way'); }
      else if (e.type === 'goal') { Sound.fx('win'); toast(`Done! You earned ${money(e.n)}`); }
      else if (e.type === 'kick') toast('Out they go');
      else if (e.type === 'viral') { Sound.fx('win'); const nx = CITIES[(home.city + 1) % CITIES.length].name; dialog(`<img src="${thumbs.goal}" alt=""><h2>${esc(home.name)} went viral</h2><p>${nx} wants you next. You start again with an empty room and $500. You keep your avatar and every upgrade level, earn 10% more on every sale for good${home.crew < 5 ? ', and get one more builder' : ''}. This club is saved so you can visit it.</p><div class="btns"><button data-act="nextcity">Move to ${nx}</button><button class="alt" data-act="close">Stay for now</button></div>`); }
    }
  }

  // ---------- menus ----------
  const CATS = { build: ['Bars', 'DJ booths', 'Dance floors', 'VIP lounges', 'Sofas', 'Tables', 'Plants', 'Decor', 'Restrooms'], style: ['Walls', 'Floors', 'Lights'] }, SHORT = { 'DJ booths': 'DJ', 'Dance floors': 'Dance', 'VIP lounges': 'VIP' }, SETS = ['bar', 'dj', 'dance', 'vip'], SWAPS = [...SETS, 'sofa', 'table', 'plant', 'speaker'], strip = () => menu in CATS;
  const DOCK = [['build', 'Shop', 'sofaIcon'], ['style', 'Style', 'style'], ['up', 'Upgrade', 'up'], ['staff', 'Staff', 'staffIcon'], ['stars', 'Stars', 'star'], ['friends', 'Friends', 'friends']];
  const TITLES = { up: 'Upgrades', rating: 'What guests think', staff: 'Your team', stars: 'Book a look-alike', friends: 'Visit clubs', music: 'Pick the music', me: 'You and your club' };
  const buy = (act, v, cost, label) => `<button data-act="${act}" data-v="${v}" data-cost="${cost}">${label ? label + ' ' : ''}${money(cost)}</button>`;
  const pips = l => `<div class="pips" role="img" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<u class="${i <= l ? 'f' : ''}"></u>`).join('')}</div>`;
  const wants = () => { const g = home.guests.filter(x => x.state !== 'leave'); return GENRES.map((_, i) => g.filter(x => x.genre === i).length); };
  // ---------- upgrade levels ----------
  // Countdowns and progress bars are filled in by tick(), so the buttons beside them are never redrawn under a finger.
  const badge = L => `<b class="lv r${D.rankOf(L)}"><span class="sr">Level </span>${L}</b>`, left = id => `<span data-left="${id}"></span>`, meter = id => `<i><b data-done="${id}"></b></i>`;
  const shot = (id, L, c = 0) => `<img src="${thumbs[c ? id + ':' + c : id]}" alt="">${L ? badge(L) : ''}`, tierStars = t => `<span class="stars" role="img" aria-label="Class ${t} of 5" style="--p:${t * 20}"><u></u></span>`;
  const adCuts = id => { const u = home.upOf(id), cut = D.adCut(u.total / 6e4); return home.upLeft(u) / 6e4 <= cut ? 0 : cut; }; // 0 = finishes it
  const adBtn = id => `<button class="ad" data-act="rush" data-v="${id}">${PLAY}<span><small>Watch ad</small>${adCuts(id) ? '−' + span(adCuts(id)) : 'Finish now'}</span></button>`;
  const tick = () => {
    for (const e of document.querySelectorAll('[data-left]')) { const u = home.upOf(e.dataset.left), t = u ? clock(home.upLeft(u)) : ''; if (e.textContent !== t) e.textContent = t; }
    for (const e of document.querySelectorAll('[data-done]')) { const u = home.upOf(e.dataset.done), k = u ? 100 - home.upLeft(u) / u.total * 100 : 0; if (e.tagName === 'B') e.style.width = k + '%'; else e.style.setProperty('--p', k); }
  };
  const pane = {
    up() {
      const s = home, idle = s.crew - s.ups.length, nx = SIZES[s.room + 1], own = Object.keys(ITEMS).filter(id => !s.upOf(id) && s.items.some(o => o.id === id));
      const jobs = s.ups.map(({ id }) => `<div class="row pic job"><button class="pc t${ITEMS[id].tier}" data-act="piece" data-v="${id}" aria-label="${ITEMS[id].name}">${shot(id, s.lvOf(id))}</button><div><h3>${ITEMS[id].name}</h3><small>Level ${s.lvOf(id) + 1} in ${left(id)}</small>${meter(id)}</div>${adBtn(id)}</div>`).join('');
      const crew = idle > 0 ? `<div class="row pic"><img src="${thumbs.builder}" alt=""><div><h3>${idle === 1 ? 'One builder is' : idle + ' builders are'} free</h3><small>Pick a piece below to upgrade</small></div></div>` : `<p class="dim">All your builders are busy.${s.crew < 5 ? ' Every new city brings one more.' : ''}</p>`;
      const room = `<div class="rooms">${SIZES.map((z, i) => `<div class="${i < s.room ? 'was' : i === s.room ? 'on' : ''}"><span class="sq"><u style="--n:${z.n}"></u></span><strong>${z.name}</strong><small>${z.cap} guests</small></div>`).join('')}</div>${nx ? `<button class="go" data-act="expand" data-cost="${s.price(nx.cost)}"><span>Expand to ${nx.name.toLowerCase()}<small>Ready straight away</small></span><em>${money(s.price(nx.cost))}</em></button>` : ''}`;
      const list = own.map(id => { const L = s.lvOf(id), n = s.items.filter(o => o.id === id).length, now = D.says(id, L), then = D.says(id, L + 1), k = Math.max(0, now.findIndex(([, v], i) => v !== then[i][1])); return `<div class="row pic"><button class="pc t${ITEMS[id].tier}" data-act="piece" data-v="${id}" aria-label="${ITEMS[id].name}">${shot(id, L)}</button><div><h3>${ITEMS[id].name}${n > 1 ? ` <small>x${n}</small>` : ''}</h3><small>${now[k][0]}</small><p class="gain">${now[k][1]}<b><span class="sr"> then </span>${then[k][1]}</b></p></div><button class="buy" data-act="up" data-v="${id}" data-cost="${s.upCost(id)}" ${idle > 0 ? '' : 'disabled'} aria-label="Upgrade ${ITEMS[id].name} to level ${L + 1}">${money(s.upCost(id))}<small>${CLOCK}${span(s.upTime(id))}</small></button></div>`; }).join('');
      return `<h3>Builders</h3>${jobs}${crew}<h3>Your room</h3>${room}<h3>Your pieces</h3>${list}`;
    },
    rating() {
      const p = home.parts, bar = (n, v, m, tip) => `<div class="row"><div><h3>${n}</h3><small>${tip}</small><i><b style="width:${Math.round(v / m * 100)}%"></b></i></div></div>`;
      return `<p class="dim">A better rating brings more guests, bigger tips and more popularity.</p>${bar('Decor', p.decor, 40, 'Buy nicer pieces in Shop')}${bar('Music', p.music, 30, 'Play what the crowd wants')}${bar('Clean floor', p.clean, 30, 'Tap litter, or hire a cleaner')}${bar('Fast service', Math.max(0, 40 - p.wait), 40, 'Better bars mix faster. Hire and train bartenders')}`;
    },
    staff() {
      const s = home; return Object.entries(ROLES).map(([k, r]) => { const team = s.staff.filter(m => m.role === k); return `<div class="row pic"><img src="${thumbs['r_' + k]}" alt=""><div><h3>${r.name}${team.length ? ` <small>${team.length} of ${r.max}</small>` : ''}</h3><small>${r.text}</small></div>${team.length < r.max ? buy('hire', k, s.price(r.cost * (team.length + 1)), 'Hire') : '<strong>Full</strong>'}</div>${team.map((m, i) => `<div class="row"><div><small>${r.name} ${i + 1}</small>${pips(m.skill)}</div>${m.skill < 5 ? buy('train', m.id, s.trainCost(m), 'Train') : '<strong>Expert</strong>'}</div>`).join('')}`; }).join('');
    },
    music() {
      const s = home, n = wants(), top = Math.max(1, ...n); return `<p class="dim">Play what most guests want. The hotter the crowd, the bigger the tips.</p>${TRACKS.map((t, i) => { const w = n[GENRES.indexOf(t.genre)]; return `<div class="row pic ${s.track === i ? 'on' : ''}"><img src="${thumbs.vinyl}" alt=""><div><h3>${t.genre}</h3><small>${t.name}, ${t.bpm} BPM</small><small class="${w === top && w ? 'ok' : ''}">${w} ${w === 1 ? 'guest wants' : 'guests want'} this</small><i><b style="width:${w / top * 100}%"></b></i></div>${s.track === i ? '<strong>Playing</strong>' : `<button data-act="track" data-v="${i}">Play</button>`}</div>`; }).join('')}`;
    },
    stars() {
      const s = home, busy = s.guests.find(g => g.star); return `<p class="dim">Popularity climbs while they are in your club. Play their music and own their favourite item to get the full amount.</p>${STARS.map(x => { const cd = Math.ceil((s.cool[x.id] || 0) / 10) * 10, lock = s.level < x.lvl, c = s.price(x.cost), m = TRACKS[s.track].genre === x.genre, h = s.has(x.item); return `<div class="row pic ${lock ? 'lock' : ''}"><img src="${thumbs[x.id]}" alt=""><div><h3>${x.name}</h3><small>Up to +${x.fame} popularity</small><small class="${m ? 'ok' : ''}">${x.genre} music${m ? ', playing' : ''}</small><small class="${h ? 'ok' : ''}">${{ plant: 'Any plant', sofa: 'Any sofa', speaker: 'Any speaker' }[x.item] || ITEMS[x.item].name}${h ? ', you have it' : ''}</small></div>${lock ? `<strong>Level ${x.lvl}</strong>` : busy && busy.star === x ? '<strong>Here now</strong>' : busy || cd ? `<strong>${busy ? 'One at a time' : `${cd}s`}</strong>` : buy('star', x.id, c, 'Book')}</div>`; }).join('')}`;
    },
    friends() {
      const s = home, hype = store.get(VISITS) || {}; return `<div class="row pic"><img src="${thumbs.friends}" alt=""><div><h3>Invite friends</h3><small>Send them your club code</small></div><button data-act="mycode">Copy code</button></div>${codeShown ? `<label for="mine">Your club code</label><textarea id="mine" rows="3" readonly>${codeShown}</textarea>` : ''}
      <label for="code">Visit a friend: paste their code</label><textarea id="code" rows="2" autocomplete="off"></textarea><div class="btns"><button data-act="visitcode">Visit</button></div>
      <h3>Sample clubs</h3>${SAMPLES.map((c, i) => `<div class="row"><div><h3>${c.name}</h3><small>${CITIES[c.city].name}${hype[c.name] === today() ? ', cheered today' : ', cheer for $100'}</small></div><button data-act="sample" data-v="${i}">Visit</button></div>`).join('')}
      ${s.archive.length ? '<h3>Your old clubs</h3>' : ''}${s.archive.map((c, i) => `<div class="row"><div><h3>${esc(c.name)}</h3><small>Went viral in ${CITIES[(c.city | 0) % CITIES.length].name}</small></div><button data-act="old" data-v="${i}">Revisit</button></div>`).join('')}`;
    },
    me() {
      const s = home, a = s.avatar, sw = (list, f) => `<div class="sw">${list.map((v, i) => f(v, i)).join('')}</div>`, dot = (k, v, c, n) => `<button class="c ${a[k] === v ? 'on' : ''}" style="background:${c}" data-act="look" data-k="${k}" data-v="${v}" aria-label="${n}"></button>`, word = (k, v) => `<button class="${a[k] === v ? 'on' : ''}" data-act="look" data-k="${k}" data-v="${v}">${{ '': 'None', phones: 'Headphones', stache: 'Moustache', crop: 'Crop top', pony: 'Ponytail', leather: 'Leather jacket', vest: 'Waistcoat' }[v] || v[0].toUpperCase() + v.slice(1)}</button>`;
      return `<div class="me"><img src="${thumbs.me}" alt="Your avatar"><div><label for="cname">Club name</label><input id="cname" maxlength="24" value="${esc(s.name)}" autocomplete="off"></div></div>
      <label>Skin</label>${sw(SKINS, (c, i) => dot('skin', i, c, 'Skin ' + (i + 1)))}<label>Hair</label>${sw(HAIRS, v => word('hs', v))}${sw(HAIRC, (c, i) => dot('hair', c, c, 'Hair colour ' + (i + 1)))}<label>Outfit</label>${sw(FITS, v => word('fit', v))}${sw(COLORS, (c, i) => dot('top', c, c, 'Outfit colour ' + (i + 1)))}<label>Trousers</label>${sw(COLORS, (c, i) => dot('bot', c, c, 'Trouser colour ' + (i + 1)))}<label>Accessory</label>${sw(ACCS, v => word('acc', v))}
      <h3>World tour</h3><div class="row pic"><img src="${thumbs.goal}" alt=""><div><h3>${s.cityInfo.name}</h3><small>${s.viral ? 'You went viral here' : `Go viral with a mega club and ${num(s.cityInfo.goal)} popularity`}</small><i><b style="width:${Math.min(100, s.fame / s.cityInfo.goal * 100)}%"></b></i></div>${s.viral ? `<button data-act="nextcity">Go to ${CITIES[(s.city + 1) % CITIES.length].name}</button>` : ''}</div>
      <h3>Graphics</h3><div class="sw">${['Low', 'Medium', 'High'].map((n, i) => `<button data-act="gfx" data-v="${i}" class="${view.q === i ? 'on' : ''}">${n}</button>`).join('')}</div><div class="btns"><button class="alt" data-act="askreset">Start over</button></div>`;
    },
  };
  // The panel of one piece: its level, what the next one gives, and what else you can do with it
  function panel() {
    const s = home, o = s.byUid(sel), id = o.id, it = ITEMS[id], L = s.lvOf(id), k = D.rankOf(L), nx = RANKS[k + 1], n = s.items.filter(x => x.id === id).length, now = D.says(id, L), then = D.says(id, L + 1);
    const go = s.upOf(id) ? `<div class="job"><div><strong>Level ${L + 1} in ${left(id)}</strong>${meter(id)}</div>${adBtn(id)}</div>`
      : s.ups.length >= s.crew ? '<button class="go alt" data-act="open" data-v="up"><span>Your builders are busy<small>See what they are working on</small></span></button>'
      : `<button class="go" data-act="up" data-v="${id}" data-cost="${s.upCost(id)}"><span>Upgrade to level ${L + 1}<small>${CLOCK}${span(s.upTime(id))}</small></span><em>${money(s.upCost(id))}</em></button>`;
    return `<header><span class="pc t${it.tier}">${shot(id, L, o.c)}</span><div><h2>${it.name}</h2>${tierStars(it.tier)}<p class="rank r${k}"><b>${RANKS[k][1]}</b>${nx ? `<small>${nx[1]} at level ${nx[0]}</small>` : ''}</p>${nx ? `<i><b style="width:${(L - RANKS[k][0]) / (nx[0] - RANKS[k][0]) * 100}%"></b></i>` : ''}</div>${CLOSE}</header>
      <div class="stats">${now.map(([t, v], i) => `<div><small>${t}</small><p class="gain">${v}${then[i][1] === v ? '' : `<b><span class="sr"> then </span>${then[i][1]}</b>`}</p></div>`).join('')}</div>
      <div class="main">${go}${n > 1 ? `<p class="dim">All ${n} of these get better together.</p>` : ''}</div>
      <div class="acts">${SWAPS.includes(it.kind) ? '<button class="alt" data-act="change">Change</button>' : ''}${it.kind === 'dj' ? '<button class="alt" data-act="open" data-v="music">Music</button>' : ''}${it.tint ? '<button class="alt" data-act="dye">Colour</button>' : ''}<button class="alt" data-act="moveitem">Move</button><button class="alt ${sure === sel ? 'sure' : ''}" data-act="sell">${sure === sel ? 'Sure?' : 'Sell'}</button></div>`;
  }
  // What a piece does for the club, in a few words
  function perk(i) { return i.kind === 'bar' ? ['Beer', 'Cocktails', 'Old fashioneds', 'Champagne', 'Bottle service'][i.menu] + `, ${i.store} a refill` : i.kind === 'dance' ? `Tips x${i.tip}` : i.kind === 'dj' ? (i.tip > 1 ? `Floor tips +${Math.round((i.tip - 1) * 100)}%` : 'Basic sound') : i.kind === 'speaker' ? `Hype +${i.hype}` : i.zone === 'Restroom' ? 'Keeps guests happy' : i.kind === 'vip' ? `VIP tips x${i.tip}` : i.kind === 'sofa' ? `Seats ${i.seats.length}, tips x${i.tip}` : i.kind === 'table' ? `Drink tips x${i.tip}` : i.kind === 'plant' ? `Calms guests +${i.calm}` : `Luxury +${Math.round(i.decor * 10)}`; }
  function shop() {
    const s = home, card = (attr, on, art, name, note, foot, t = 0) => `<button ${attr} class="${on ? 'on' : ''} t${t}">${art}<span>${name}${note ? `<small>${note}</small>` : ''}</span><em>${foot}</em></button>`;
    if (menu === 'style') {
      const k = { Walls: 'wall', Floors: 'floor', Lights: 'light' }[cat], art = c => k === 'light' ? `<u class="paint" style="background:radial-gradient(circle at 25% 0,${(c || s.cityInfo.light)[0]},transparent 72%),radial-gradient(circle at 80% 100%,${(c || s.cityInfo.light)[1]},transparent 72%),#0b0a0e"></u>` : `<u class="paint" style="background:${c || s.cityInfo.wall}"></u>`;
      return { wall: WALLS, floor: FLOORS, light: LIGHTS }[k].map(([n, c, cost], i) => { const own = !cost || s.owned.includes(k[0] + i), p = s.price(cost); return card(`data-act="paint" data-k="${k}" data-v="${i}" ${own ? '' : `data-cost="${p}"`}`, s[k] === i, art(c), n, '', s[k] === i ? 'In use' : own ? 'Use' : money(p)); }).join('');
    }
    return Object.entries(ITEMS).filter(([, i]) => i.cat === cat).map(([id, i]) => { const lock = s.level < i.lvl, have = s.items.filter(o => o.id === id).length, off = lock || i.max && have, c = s.price(i.cost), old = i.kind && oldFor(id), L = old ? s.headStart(old.id, id) : s.lvOf(id); return card(`data-act="pick" data-v="${id}" ${off ? 'disabled' : `data-cost="${i.kind && !lock ? priceOf(id) : c}"`}`, ghost ? ghost.id === id : have && i.kind, `${tierStars(i.tier)}${shot(id, L > 1 ? L : 0)}`, i.name, perk(D.atLevel(id, L)), lock ? 'Level ' + i.lvl : i.max && have ? 'In your club' : money(c), i.tier); }).join('');
  }
  // The piece a new model would replace: your only DJ booth, or your simplest bar or floor below its class.
  // If you tapped a piece and chose Change, it is that piece.
  function oldFor(id) { const i = ITEMS[id], T = target && home.byUid(target); if (T && i.kind && ITEMS[T.id].kind === i.kind) return T.id === id ? null : T; if (!SETS.includes(i.kind)) return null; const l = home.kind(i.kind).filter(o => o.id !== id && (i.max || ITEMS[o.id].tier < i.tier)); return l.sort((a, b) => ITEMS[a.id].tier - ITEMS[b.id].tier)[0] || null; }
  const priceOf = id => { const o = oldFor(id); return o ? home.swapCost(o.uid, id) : home.price(ITEMS[id].cost); };

  // A builder is free and there is money for something to upgrade
  const idleUp = () => home.ups.length < home.crew && home.items.some(o => !home.upOf(o.id) && home.cash >= home.upCost(o.id));
  // The one thing worth doing now: an urgent problem, or the next goal.
  function next() {
    const s = home, n = wants(), best = n.indexOf(Math.max(...n)), inside = s.guests.filter(g => g.state !== 'queue').length, nx = SIZES[s.room + 1], warn = (k, t, d, b, go, i) => ({ k, warn: 1, t, s: d, b, go, i, p: 0 });
    let a = null; const g = GOALS[s.goal];
    if (g && s.goalDone) return { k: 'g' + s.goal, t: g.t, s: 'Finished', b: '+' + money(s.price(g.r)), go: ['claim'], i: 'goal', p: 1, done: 1 };
    if (s.stock <= Math.max(4, s.maxStock * .15)) a = warn('stock', 'The bar is almost dry', 'No drinks means angry guests', 'Refill', ['restock'], 'drink');
    else if (!s.has('bar')) a = warn('bar', 'You have no bar', 'Drinks are how you make money', 'Build', ['pick', 'bar'], 'bar');
    else if (!s.has('dance')) a = warn('dance', 'You have no dance floor', 'Dancers leave tips', 'Build', ['pick', 'dance'], 'dance');
    else if (!s.has('dj')) a = warn('dj', 'You have no DJ', 'It is very quiet in here', 'Build', ['pick', 'dj'], 'dj');
    else if (s.goal > 4 && inside > 5 && s.parts.music < 9 && GENRES[best] !== TRACKS[s.track].genre) a = warn('music', `This crowd wants ${GENRES[best]}`, 'Tips drop when the music is wrong', 'Play it', ['track', TRACKS.findIndex(t => t.genre === GENRES[best])], 'vinyl');
    else if (s.goal > 7 && s.tickets.length > 5) a = warn('line', 'Guests are waiting for drinks', 'Hire or train a bartender', 'Staff', ['open', 'staff'], 'r_bartender');
    else if (s.goal > 7 && s.guests.filter(q => q.bladder > 75).length > 5) a = warn('wc', 'Long line for the restroom', 'Add another one', 'Build', ['pick', 'wc'], 'wc');
    if (a && (a.k === 'stock' || alarm.k === a.k && ++alarm.n > 8)) return a; if (!a) alarm = { k: '', n: 0 }; else if (alarm.k !== a.k) alarm = { k: a.k, n: 0 };
    if (s.viral) return { k: 'viral', t: 'You went viral', s: 'A new city is waiting', b: 'Move', go: ['nextcity'], i: 'goal', p: 1, done: 1 };
    if (!s.stats.ups && s.goal > 3) return { k: 'levels', t: 'New: upgrade your bar', s: 'Every piece has levels now', b: 'Go', go: ['piece', 'bar'], i: 'up', p: 0 };
    if (g) return { k: 'g' + s.goal, t: g.t, s: g.s, b: 'Go', go: g.go, i: g.go[0] === 'pick' ? g.go[1] : g.go[0] === 'shop' ? { Bars: 'bar_cocktail', 'Dance floors': 'dance_led', 'VIP lounges': 'vip_booth' }[g.go[1]] || 'sofaIcon' : { tips: 'cash', restock: 'drink', promo: 'promo', music: 'vinyl', up: 'up', bar: 'up', staff: 'staffIcon', expand: 'expand', build: 'sofaIcon', stars: 'star' }[g.go[1] || g.go[0]], p: g.p(s) };
    if (idleUp()) return { k: 'idle', t: 'A builder is free', s: 'Pick your next upgrade', b: 'Go', go: ['open', 'up'], i: 'builder', p: 0 };
    return nx ? { k: 'nx', t: `Become a ${nx.name.toLowerCase()}`, s: `Room for ${nx.cap} guests`, b: 'Go', go: ['open', 'expand'], i: 'expand', p: s.cash / s.price(nx.cost) } : { k: 'fame', t: `Go viral in ${s.cityInfo.name}`, s: `${num(s.fame)} of ${num(s.cityInfo.goal)} popularity`, b: 'Stars', go: ['open', 'stars'], i: 'star', p: s.fame / s.cityInfo.goal };
  }
  let todo = { go: [] };

  const set = (id, t) => { t = String(t); if ($(id).textContent !== t) $(id).textContent = t; }, pct = p => Math.max(0, Math.min(100, p)) + '%', src = (el, k) => { if (el.dataset.k !== k) { el.dataset.k = k; el.src = thumbs[k]; } };
  function render(force) {
    const s = cur(), h = home, st = $('stage').classList, one = menu === 'piece' && !!home.byUid(sel) && !ghost && !dyeing && !visit; st.toggle('menu', !!menu && !strip() && menu !== 'piece'); st.toggle('shop', strip() || !!ghost || dyeing || one); st.toggle('place', !!ghost && !wideScreen()); st.toggle('visit', !!visit);
    set('name', s.name); set('where', `${s.cityInfo.name}, ${s.guests.filter(g => g.state !== 'queue').length} of ${s.cap} guests`); set('lvl', h.level); $('me').style.setProperty('--p', h.xp / h.xpNeed * 100);
    set('pop', num(s.fame)); set('lux', num(s.luxury)); s.lightColors.forEach((c, i) => document.documentElement.style.setProperty(i ? '--b' : '--a', c)); $('rate').firstChild.style.setProperty('--p', s.rating); $('rate').setAttribute('aria-label', (s.rating / 20).toFixed(1) + ' of 5 stars');
    const tr = TRACKS[h.track], T = h.tier; set('trk', tr.name); set('gen', `${tr.genre}, crowd is ${HYPE[T][0].toLowerCase()}`); $('hypeb').style.width = pct(h.hype); set('mult', 'x' + h.mult); $('now').dataset.t = T; $('now').classList.toggle('on', h.has('dj'));
    const cd = h.cool.promo || 0, wait = cd > 0 && !(h.promoT > 0); set('promol', h.promoT > 0 ? 'Running' : 'Promote'); set('promot', h.promoT > 0 ? Math.ceil(h.promoT) + 's' : wait ? clock(cd * 1000) : money(h.promoCost)); $('promo').classList.toggle('run', h.promoT > 0); $('promo').classList.toggle('wait', wait); $('promo').setAttribute('aria-label', wait ? 'Promote your club. Watch an ad to do it right now' : `Promote your club for ${money(h.promoCost)}`);
    todo = next(); set('todot', todo.t); set('todos', todo.s); set('todog', todo.b); $('todob').style.width = pct(todo.p * 100); src($('todoi'), todo.i); $('todo').classList.toggle('warn', !!todo.warn); $('todo').classList.toggle('done', !!todo.done);
    const tip = h.tipTotal; set('tipn', money(tip)); $('tips').classList.toggle('none', tip < 1); $('tips').classList.toggle('full', h.tips >= h.jarMax);
    $('tankb').style.height = pct(h.stock / h.maxStock * 100); set('tankn', h.stock); set('tankc', h.stock < h.maxStock ? money(Math.min(h.restockCost, Math.max(2, h.cash))) : 'Full'); $('tank').classList.toggle('low', h.stock <= h.maxStock * .3); $('tank').setAttribute('aria-label', `Drinks ${h.stock} of ${h.maxStock}. Tap to refill for ${money(h.restockCost)}`);
    // badges: something here is affordable right now
    const nx = SIZES[h.room + 1], better = SETS.filter(k => { const n = Object.keys(ITEMS).find(id => ITEMS[id].kind === k && ITEMS[id].tier === h.best(k) + 1); return n && h.level >= ITEMS[n].lvl && h.cash >= priceOf(n); }).length;
    const can = { build: better, up: nx && h.cash >= h.price(nx.cost) || idleUp(), stars: !h.guests.some(g => g.star) && STARS.filter(x => h.level >= x.lvl && !(h.cool[x.id] > 0) && h.cash >= h.price(x.cost)).length };
    const dock = DOCK.map(([k, n, i]) => `<button data-act="open" data-v="${k}" aria-current="${menu === k}"><img src="${thumbs[i]}" alt="">${n}${can[k] ? `<u>${can[k] === true ? '!' : can[k]}</u>` : ''}</button>`).join(''); fill($('dock'), dock);
    $('strip').hidden = !strip() || !!visit || !!ghost && low(); if (strip()) {
      const cats = CATS[menu].map(c => `<button data-act="cat" data-v="${c}" aria-current="${c === cat}">${SHORT[c] || c}</button>`).join('') + $('sheet').querySelector('.x').outerHTML; if ($('cats').now !== cats) { $('cats').innerHTML = $('cats').now = cats; const e = $('cats').querySelector('[aria-current=true]'); if (e) $('cats').scrollLeft = e.offsetLeft - ($('cats').clientWidth - e.offsetWidth) / 2; }
      const goods = shop(); const x = $('goods').scrollLeft; if (fill($('goods'), goods)) { $('goods').scrollLeft = $('goods').cat === cat ? x : 0; $('goods').cat = cat; }
    }
    $('sheet').hidden = !menu || menu === 'piece' || strip() || !!visit; if (!$('sheet').hidden) {
      set('sheett', TITLES[menu]); const html = pane[menu](), act = document.activeElement, typing = act && $('body').contains(act) && /INPUT|TEXTAREA/.test(act.tagName), held = !force && (typing || menu === 'friends' && $('code') && $('code').value);
      if (html !== bodyNow && !held) { const y = $('body').scrollTop, code = $('code') && $('code').value; fill($('body'), bodyNow = html); $('body').scrollTop = y; if (code && $('code')) $('code').value = code; }
    } else bodyNow = $('body').now = '';
    $('piece').hidden = !one; if (one) fill($('piece'), panel()); else $('piece').now = ''; view.setPick(one ? home.byUid(sel) : null);
    fill($('marks'), visit || ghost || dyeing ? '' : home.ups.map(u => `<button data-act="piece" data-v="${u.id}" aria-label="${ITEMS[u.id].name} is being upgraded"><span><u data-done="${u.id}">${RISE}</u>${left(u.id)}</span></button>`).join('')); tick();
    $('visitbar').hidden = !visit; if (visit) { const v = `<h2>${esc(s.name)}</h2><p class="dim">Tap the floor to walk around.</p><div class="btns">${visit.key ? `<button data-act="cheer" ${(store.get(VISITS) || {})[visit.key] === today() ? 'disabled>Cheered today' : '>Cheer +$100'}</button>` : ''}<button class="alt" data-act="home">Go home</button></div>`; fill($('visitbar'), v); }
    document.querySelectorAll('[data-cost]').forEach(b => b.classList.toggle('poor', +b.dataset.cost > h.cash)); layout();
  }
  // Keep the club inside the free part of the screen, whatever is open.
  function layout() {
    const big = wideScreen(), top = $('top').offsetHeight - 14, side = !$('sheet').hidden ? 'sheet' : low() && !$('piece').hidden ? 'piece' : '', sheet = side === 'sheet', panel = side ? '' : ['strip', 'piece'].find(k => !$(k).hidden), base = panel ? $(panel).offsetHeight + (big ? 14 : 0) : visit ? $('visitbar').offsetHeight + 14 : sheet && !big ? $('sheet').offsetHeight : dyeing ? $('spot').offsetHeight + 12 : $('dock').offsetHeight + (big ? 14 : 0);
    const cards = big ? $('cards').offsetHeight : $('todo').offsetHeight, ui = $('ui').style; ui.setProperty('--top', top + 'px'); ui.setProperty('--base', base + 'px'); ui.setProperty('--cards', (cards ? cards + 16 : 10) + 'px');
    Object.assign(view.want, { top: top + (cards && !big ? cards + 4 : 0), bottom: base + (big ? 6 : !menu && !visit ? Math.min(110, Math.max(14, innerHeight - base - top - cards - 270)) : 14), right: side && big ? $(side).offsetWidth : 0 });
  }

  // ---------- placing furniture ----------
  const size = g => { const it = ITEMS[g.id]; return g.r % 2 ? [it.d, it.w] : [it.w, it.d]; };
  function spot() {
    const c = $('spot'), o = sel && home.byUid(sel); c.hidden = !(ghost || o && dyeing) || !!visit; if (c.hidden) { c.now = ''; return; } let html;
    if (ghost) { const old = ghost.swap && home.byUid(ghost.swap), cost = old ? home.swapCost(ghost.swap, ghost.id) : home.price(ITEMS[ghost.id].cost), head = old ? home.headStart(old.id, ghost.id) : 1; html = `<p class="${ghost.why ? 'no' : ''}">${ghost.why ? esc(ghost.why) : old ? `Replaces your ${ITEMS[old.id].name}${head > 1 ? `<small>Starts at level ${head}</small>` : ''}${ITEMS[ghost.id].max ? '' : '<small>Drag it away to keep both</small>'}` : 'Drag to move'}</p><div><button class="alt" data-act="cancel">Cancel</button><button class="alt" data-act="rotate">Turn</button><button data-act="put" ${ghost.why ? 'disabled' : `data-cost="${ghost.uid ? 0 : cost}"`}>${ghost.uid ? 'Place' : cost < 0 ? 'Get ' + money(-cost) : (old ? 'Swap ' : '') + money(cost)}</button></div>`; }
    else { const own = Models.accent(o.id, 0, view.light); html = `<p>Pick a colour</p><div class="dots">${TINTS.map(([n, col], i) => `<button class="${o.c === i ? 'on' : ''}" data-act="tint" data-v="${i}" aria-label="${n}" style="background:${col || `linear-gradient(135deg,${own.A} 50%,${own.B} 50%)`}"></button>`).join('')}</div><div><button data-act="undye">Done</button></div>`; }
    fill(c, html);
    const g = ghost || o, [w, d] = size(g), [px, py] = view.project(g.x + w / 2, g.y + d / 2), [, by] = view.project(g.x + w, g.y + d), W = c.offsetWidth, H = c.offsetHeight, want = view.want, lo = view.want.top + 4, hi = innerHeight - view.want.bottom - H + 6;
    if (dyeing) c.style.transform = `translate(${(innerWidth - want.right - W) / 2}px,${innerHeight - H - (strip() ? want.bottom : 12)}px)`;
    else c.style.transform = `translate(${Math.max(8, Math.min(innerWidth - W - 8, px - W / 2))}px,${Math.max(lo, Math.min(hi, by + 14 > hi ? py - 90 - H : by + 14))}px)`;
  }
  function aim(x, y) {
    if (x !== undefined) { const [w, d] = size(ghost), n = home.grid.size; ghost.x = Math.max(0, Math.min(n - w, x)); ghost.y = Math.max(0, Math.min(n - d, y)); }
    if (!ghost.uid) { const k = ITEMS[ghost.id].kind, [w, d] = size(ghost), old = SWAPS.includes(k) && home.kind(k).find(o => { if (o.id === ghost.id) return false; if (ITEMS[k].max) return true; const [a, b] = size(o); return ghost.x < o.x + a && o.x < ghost.x + w && ghost.y < o.y + b && o.y < ghost.y + d; }); ghost.swap = old ? old.uid : 0; ghost.c = old ? old.c : 0; }
    ghost.why = home.whyNot(ghost.id, ghost.x, ghost.y, ghost.r, ghost.uid || ghost.swap); ghost.ok = !ghost.why; view.setGhost(ghost); spot();
  }
  const centre = (x, y) => { const [w, d] = size(ghost); aim(x - (w - 1 >> 1), y - (d - 1 >> 1)); };
  // Best free place: against a wall for tall things, near the middle for floors.
  // Avoids putting furniture on a dance floor or in a lounge, and lounges over furniture.
  function firstSpot(id) {
    const over = (id, x, y, r) => ITEMS[id].layer !== 'ceil' && G.footprint(id, x, y, r).some(([a, b]) => { const t = home.grid.at(a, b); return !t || (ITEMS[id].layer === 'obj' ? t.floor : t.obj); });
    const n = home.grid.size, it = ITEMS[id], all = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const r of it.layer === 'obj' && it.guest && !it.open || it.kind === 'vip' ? [0, 3] : [0]) all.push([x, y, r, (over(id, x, y, r) ? 60 : 0) + (it.layer === 'floor' && it.kind !== 'vip' || it.layer === 'ceil' || it.open ? Math.hypot(x + it.w / 2 - n / 2, y + it.d / 2 - n / 2) : r ? x * 3 + Math.abs(y - n / 2) * .1 + .5 : y * 3 + Math.abs(x - n / 2) * .1)]);
    all.sort((a, b) => a[3] - b[3]); return all.find(([x, y, r]) => !home.whyNot(id, x, y, r)) || [n >> 1, n >> 1, 0];
  }
  // Where a new model goes: over the piece it replaces when it fits there, otherwise the best free place.
  function startSpot(id) {
    const o = oldFor(id); if (!o) return firstSpot(id); const n = home.grid.size, all = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const r of [o.r, 0, 3]) all.push([x, y, r, Math.hypot(x - o.x, y - o.y) + (r === o.r ? 0 : 2)]);
    all.sort((a, b) => a[3] - b[3]); return all.find(([x, y, r]) => !home.whyNot(id, x, y, r, o.uid)) || [o.x, o.y, o.r];
  }
  function cancel() { ghost = null; sel = sure = 0; dyeing = false; if (menu === 'piece') menu = ''; view.setGhost(null); spot(); }
  function show(uid) { cancel(); target = 0; sel = uid; menu = 'piece'; }
  function put() {
    if (!ghost) return; const g = ghost;
    if (g.uid) { if (home.move(g.uid, g.x, g.y, g.r)) { cancel(); Sound.fx('cash'); } }
    else if (g.swap) { if (home.swap(g.swap, g.id, g.x, g.y, g.r)) { Sound.fx('win'); toast(`${ITEMS[g.id].name} is in`); cancel(); if (!wideScreen() || target) menu = ''; target = 0; } }
    else if (home.place(g.id, g.x, g.y, g.r)) { Sound.fx('win'); toast(`${ITEMS[g.id].name} placed`); cancel(); target = 0; if (!wideScreen() && (SETS.includes(ITEMS[g.id].kind) || g.id === 'wc')) menu = ''; }
    save(); render(true);
  }

  // ---------- saving ----------
  function save() { const ok = store.set(KEY, home); store.set(SEEN, Date.now()); if (!ok && saveOk) toast('This browser is not saving your progress'); saveOk = ok; }
  function away() { // the club keeps earning a little while you are gone, up to 8 hours, and the builders carry on
    const t = store.get(SEEN), min = t ? Math.min(480, (Date.now() - t) / 60000) : 0; if (min < 5 || !home.has('bar')) return; const n = gift = Math.round(min * home.cap * .12 * DRINKS[Math.max(...home.kind('bar').map(o => ITEMS[o.id].menu))].price / 11); home.tips += n;
    home.checkUps(); done = home.fresh.splice(0); home.events = home.events.filter(e => e.type !== 'upgraded');
    dialog(`<img src="${thumbs.cash}" alt=""><h2>Welcome back</h2><p>Your team kept the doors open. ${money(n)} is waiting in the tips.</p>${done.map(({ id, level }) => `<div class="row pic"><span class="pc t${ITEMS[id].tier}">${shot(id, level)}</span><div><h3>${ITEMS[id].name}</h3><small class="ok">Upgraded to level ${level}</small></div></div>`).join('')}<div class="btns"><button data-act="welcome">Collect ${money(n)}</button><button class="ad" data-act="double">${PLAY}<span><small>Watch ad</small>Collect ${money(n * 2)}</span></button></div>`);
  }
  function go(data, key) { cancel(); menu = ''; const sim = new Sim(data, { visiting: true }); sim.player.look = home.avatar; for (let i = 0; i < 900; i++) { sim.stock = sim.maxStock; sim.step(.05); } sim.events = []; visit = { sim, key }; view.zoom = 1; view.pan = [0, 0]; render(true); }
  function look() { thumbs.me = view.personThumb(home.avatar); $('me').querySelector('img').src = thumbs.me; }

  const acts = {
    open(v) { const room = v === 'expand'; if (room) v = 'up'; cancel(); target = 0; menu = menu === v ? '' : v; if (room) requestAnimationFrame(() => { const e = $('body').querySelector('.rooms'); e && e.scrollIntoView({ block: 'center' }); }); if (strip() && !CATS[menu].includes(cat)) cat = CATS[menu][0]; $('body').scrollTop = 0; }, shut() { cancel(); target = 0; menu = ''; }, cat(v) { cat = v; target = 0; if (ghost) cancel(); },
    piece(v) { const o = home.items.filter(k => k.id === v || ITEMS[k.id].kind === v).sort((a, b) => ITEMS[b.id].tier - ITEMS[a.id].tier)[0]; if (o) show(o.uid); },
    up(v) { if (home.startUp(v)) save(); }, rush(v) { const n = adCuts(v), name = ITEMS[v].name; watch('upgrade', n ? `Take ${span(n)} off` : 'Finish it now', () => { home.rush(v); if (home.upOf(v)) toast(`${name}: ${span(n)} off`, thumbs[v]); }); },
    change() { const uid = sel, o = home.byUid(uid); acts.shop(ITEMS[o.id].cat); target = uid; }, shop(v) { cancel(); target = 0; menu = CATS.style.includes(v) ? 'style' : 'build'; cat = v; }, dye() { dyeing = true; spot(); }, undye() { dyeing = false; spot(); }, tint(v) { home.tint(sel, +v); save(); },
    pick(v) { const c = priceOf(v); if (home.cash < c) { menu = 'build'; cat = ITEMS[v].cat; return toast(`You need ${money(c - home.cash)} more for this`); } menu = 'build'; cat = ITEMS[v].cat; sel = 0; dyeing = false; const [x, y, r] = startSpot(v); ghost = { id: v, x, y, r }; view.zoom = Math.min(view.zoom, 1.4); aim(); requestAnimationFrame(() => { const e = $('goods').querySelector('.on'); e && e.scrollIntoView({ block: 'nearest', inline: 'center' }); }); },
    put, cancel, rotate() { if (ghost) { ghost.r = (ghost.r + 1) % 4; aim(ghost.x, ghost.y); } },
    moveitem() { const o = home.byUid(sel); if (o) { ghost = { id: o.id, x: o.x, y: o.y, r: o.r, uid: o.uid }; sel = 0; aim(); } }, sell() { if (sure !== sel) { sure = sel; return toast(`Tap again to sell for ${money(home.sellValue(home.byUid(sel)))}`); } home.sell(sel); Sound.fx('cash'); cancel(); save(); },
    todo() { const [a, v] = todo.go; if (a === 'open') { menu = ''; } acts[a](v); }, claim() { const r = $('todo').getBoundingClientRect(); if (home.claimGoal()) fly([[r.right - 40, r.top + 30], [r.right - 60, r.top + 20], [r.right - 30, r.top + 40]]); save(); },
    tips() { const b = $('tips').getBoundingClientRect(), pts = home.coins.map(c => view.project(c.x, c.y, .2)); if (home.tips) pts.unshift([b.left + 30, b.top + 26]); const n = home.collectAll(); if (n) { fly(pts); Sound.fx('cash'); } else toast('No tips yet. Happy guests leave cash'); },
    welcome() { $('dlg').close(); acts.tips(); done.splice(0).forEach(u => party(u.id)); save(); }, double() { watch('welcome', `Collect ${money(gift * 2)}`, () => { home.tips += gift; gift = 0; acts.welcome(); }); },
    promo() {
      if (home.promoT > 0) return toast('Your promotion is running'); const wait = home.cool.promo > 0; if (!wait && home.cash >= home.promoCost) return home.promote();
      dialog(`<img src="${thumbs.promo}" alt=""><h2>Promote right now?</h2><p>${wait ? `Your next promotion is ready in ${clock(home.cool.promo * 1000)}.` : `A promotion costs ${money(home.promoCost)}.`} Watch an ad and it starts straight away, for free.</p><div class="btns"><button class="alt" data-act="close">Not now</button><button class="ad" data-act="freepromo">${PLAY}<span><small>Watch ad</small>Promote free</span></button></div>`);
    },
    freepromo() { $('dlg').close(); watch('promote', 'Start the promotion', () => home.promote(true)); },
    expand() { if (home.expand()) { cancel(); menu = ''; view.zoom = 1; view.pan = [0, 0]; } }, hire(v) { home.hire(v) && Sound.fx('win'); }, train(v) { home.train(+v) && Sound.fx('cash'); }, restock() { if (home.restock()) Sound.fx('cash'); else toast(home.stock >= home.maxStock ? 'The bar is full' : 'You cannot afford more drinks. Collect your tips'); },
    track(v) { home.track = +v; home.rate(); if (!wideScreen()) menu = ''; }, star(v) { if (!home.has('dance')) return toast('They want a dance floor first'); if (home.hireStar(v)) menu = ''; }, paint(v, k) { home.paint(k, +v); },
    look(v, k) { home.avatar = cleanLook({ ...home.avatar, [k]: v }); home.player.look = home.avatar; look(); },
    mycode() { codeShown = encode(home); const done = navigator.clipboard && navigator.clipboard.writeText(codeShown); done ? done.then(() => toast('Club code copied. Send it to a friend'), () => toast('Select the code below and copy it')) : toast('Select the code below and copy it'); },
    visitcode() { const t = $('code').value; try { const o = decode(t); if (t.replace(/\s/g, '') === encode(home)) return toast('That is your own club'); go(o, String(o.name || 'Club').slice(0, 24)); } catch { toast('That code does not work. Ask your friend to copy it again'); } },
    sample(v) { go(SAMPLES[v], SAMPLES[v].name); }, old(v) { go(home.archive[v], ''); }, home() { visit = null; view.zoom = 1; view.pan = [0, 0]; },
    cheer() { const h = store.get(VISITS) || {}, d = today(); if (h[visit.key] === d) return; for (const k in h) if (h[k] !== d) delete h[k]; h[visit.key] = d; store.set(VISITS, h); home.cash += 100; Sound.fx('win'); toast('They felt the love. You earned $100'); save(); },
    nextcity() { $('dlg').close(); if (home.nextCity()) { cancel(); view.zoom = 1; menu = ''; toast(`Welcome to ${home.cityInfo.name}`); save(); } }, close() { $('dlg').close(); },
    askreset() { dialog(`<h2>Start over?</h2><p>This erases ${esc(home.name)}, your cash, your trophies and your old clubs. It cannot be undone.</p><div class="btns"><button class="alt" data-act="reset">Erase everything</button><button data-act="close">Keep my club</button></div>`); },
    reset() { $('dlg').close(); home.load({}); cancel(); look(); codeShown = ''; menu = ''; save(); },
    gfx(v) { view.auto = false; view.setQuality(+v); store.set(QUAL, +v); }, sound() { $('snd').setAttribute('aria-pressed', Sound.toggle()); }, zoom(v) { view.zoomBy(+v); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; acts[b.dataset.act](b.dataset.v, b.dataset.k); drain(home); render(true); });
  document.addEventListener('input', e => { if (e.target.id === 'cname') { home.name = e.target.value.trim() || 'My club'; set('name', home.name); } });
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName) || $('dlg').open || Ads.busy) return; if (e.key === 'Escape') { if (dyeing) { dyeing = false; spot(); } else if (ghost || sel) cancel(); else menu = ''; return render(true); } if (!ghost) return;
    const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (e.key === 'r' || e.key === 'R') acts.rotate(); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') put(); else if (m) { e.preventDefault(); aim(ghost.x + m[0], ghost.y + m[1]); }
  });

  // ---------- pointer: tap, drag an item, drag to pan, pinch or wheel to zoom ----------
  function pointers() {
    const c = $('view'), P = new Map(); let moved = 0, gap = 0, hold = null; const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', e => {
      c.setPointerCapture(e.pointerId); const p = at(e); P.set(e.pointerId, p); if (P.size === 1) moved = 0; gap = 0; hold = null;
      if (ghost && P.size === 1) { const t = view.ground(...p), [w, d] = size(ghost); if (t && t[0] >= ghost.x - 1 && t[0] <= ghost.x + w && t[1] >= ghost.y - 1 && t[1] <= ghost.y + d) hold = [t[0] - ghost.x, t[1] - ghost.y]; }
    });
    c.addEventListener('pointermove', e => {
      const p = at(e), o = P.get(e.pointerId); if (!o) return;
      if (P.size === 1) { moved += Math.hypot(p[0] - o[0], p[1] - o[1]); if (hold && ghost) { const t = view.ground(...p); if (t && (t[0] - hold[0] !== ghost.x || t[1] - hold[1] !== ghost.y)) aim(t[0] - hold[0], t[1] - hold[1]); } else if (moved > 9) view.panBy(p[0] - o[0], p[1] - o[1]); }
      P.set(e.pointerId, p); if (P.size === 2) { hold = null; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.zoomBy(d / gap); gap = d; moved = 99; }
    });
    const end = e => { const was = P.delete(e.pointerId); gap = 0; if (was && e.type === 'pointerup' && moved <= 9 && !P.size) tap(...at(e), !!hold); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('wheel', e => { e.preventDefault(); view.zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  }
  function tap(px, py, held) {
    const s = cur(), t = view.ground(px, py); if (ghost) { if (t && !held) centre(...t); return; }
    if (!visit) {
      if (dyeing) { dyeing = false; spot(); return render(true); } if (menu && menu !== 'piece' && !strip() && !wideScreen()) { menu = ''; return render(true); }
      const uid = view.item(px, py), e = view.entity(s, px, py, !!uid); if (e) { ({ coin: () => { const c = s.coins.find(k => k.id === e.id); fly([view.project(c.x, c.y, .2)]); s.collect(e.id); }, trash: () => s.clean(e.id), trouble: () => s.kick(e.id), serve: () => s.serveNow(e.id) })[e.type](); drain(s); return render(); }
      const o = uid && uid !== sel && s.byUid(uid); if (o) { show(uid); if (t && ITEMS[o.id].layer === 'floor' && s.grid.walk(...t)) s.walkPlayer(...t); return render(true); }
      if (sel) { cancel(); return render(true); }
    }
    if (t && s.grid.walk(...t)) s.walkPlayer(...t);
  }

  // Timers float over the pieces that are being upgraded.
  const HIGH = { dance: .5, sofa: 1.15, table: 1.2, vip: 1.3, bar: 2, dj: 2.2 };
  function marks() { home.ups.forEach((u, i) => { const el = $('marks').children[i], o = home.items.find(k => k.id === u.id); if (!el) return; el.hidden = !o; if (!o) return; const [w, d] = size(o), [x, y] = view.project(o.x + w / 2, o.y + d / 2, HIGH[ITEMS[o.id].kind] || 1.8); el.style.transform = `translate(${Math.max(48, Math.min(innerWidth - 48, x))}px,${y}px) translate(-50%,-100%)`; }); }

  // ---------- loop ----------
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now; if (Ads.busy) return; // everything stands still during an ad
    const s = cur(); if (visit) s.stock = s.maxStock;
    if (!$('dlg').open) for (let left = dt; left > 0; left -= .05) s.step(Math.min(.05, left));
    drain(s); if (sel && !home.byUid(sel)) cancel(); view.draw(s, dt); if (ghost || dyeing) spot(); if ($('marks').children.length) marks(); Sound.pump(TRACKS[s.track], s.has('dj'));
    shownCash += (home.cash - shownCash) * Math.min(1, dt * 9); if (Math.abs(home.cash - shownCash) < 1) shownCash = home.cash; set('cashn', money(shownCash));
    if (now - uiT > 400) { uiT = now; render(); } if (now - saveT > 5000) { saveT = now; save(); }
  }
  function start(d) {
    if (started++) return; const saved = store.get(KEY); home = new Sim((d && d.home) || saved || {}); shownCash = home.cash;
    try { view = new View($('view')); } catch (e) { $('stage').innerHTML = '<p style="padding:24px">This game needs 3D graphics (WebGL), which this browser has turned off.</p>'; return; }
    const gq = store.get(QUAL); if (gq !== null) { view.auto = false; view.setQuality(gq); }
    // Pictures of furniture, people and icons are drawn the first time they are shown.
    const make = {}; thumbs = new Proxy({}, { get: (o, k) => { if (!o[k] && make[k]) o[k] = make[k](); else if (!o[k] && k.includes(':')) { const [id, c] = k.split(':'); o[k] = view.itemThumb(id, +c); } return o[k]; } }); // 'sofa:3' = a sofa in colour 3
    for (const id in ITEMS) make[id] = () => view.itemThumb(id); for (const s of STARS) make[s.id] = () => view.personThumb(s.look); for (const n of Models.ICONS) make[n] = () => view.iconThumb(n);
    const uni = { bartender: { skin: 1, hair: '#24160f', hs: 'bun', fit: 'vest', top: '#121116', bot: '#121116' }, bouncer: { skin: 3, hair: '#0c0a0c', hs: 'bald', fit: 'jacket', big: true, top: '#0c0b0e', acc: 'shades' }, cleaner: { skin: 2, hair: '#0c0a0c', hs: 'short', fit: 'shirt', top: '#34343b' }, manager: { skin: 0, hair: '#4a2b1a', hs: 'quiff', fit: 'jacket', top: '#10233f' } }; for (const r in uni) make['r_' + r] = () => view.personThumb({ bot: '#121116', acc: '', ...uni[r] });
    make.staffIcon = () => view.personThumb({ skin: 1, hair: '#0c0a0c', hs: 'quiff', fit: 'jacket', top: '#1b1a20', bot: '#121116', acc: '' }); make.sofaIcon = () => thumbs.sofa; look();
    document.querySelectorAll('[data-i]').forEach(i => { i.src = thumbs[i.dataset.i]; }); $('cash').querySelector('img').src = thumbs.cash;
    home.step(.001); pointers(); render(true); Object.assign(view.inset, view.want); view.stale = true; requestAnimationFrame(loop);
    requestAnimationFrame(() => requestAnimationFrame(() => { $('boot').classList.add('off'); setTimeout(() => $('boot').remove(), 700); }));
    document.fonts && document.fonts.load('40px "Tilt Neon"').then(() => { view.key = ''; }, () => {}); window.game = { get sim() { return home; }, get shown() { return cur(); }, view };
    if (!saved && !(d && d.home)) dialog(`<img src="${thumbs.friends}" alt=""><h2>Your club is open</h2><p>Follow the gold card at the top. It always shows your next step, takes you there, and pays you when it is done.</p><div class="btns"><button data-act="close">Open the doors</button></div>`); else if (!(d && d.home)) away();
  }
  addEventListener('resize', () => home && view && render()); addEventListener('pagehide', () => home && save()); document.addEventListener('visibilitychange', () => { if (home && document.hidden) save(); });
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ home: home.toJSON() })); hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
