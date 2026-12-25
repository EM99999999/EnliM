// Input, menus, saving and visiting. Connects Sim, View and Sound.
{
  const { ITEMS, SIZES, TINTS, LIGHTS, STYLE, AIR, LOOKS, CLOTHS, METALS, JOBS, PEOPLE, TOP, ROLES, GENRES, TRACKS, STARS, CITIES, SKINS, HAIRS, HAIRC, FITS, ACCS, COLORS, HYPE, GOALS, RANKS } = D, { TASKS, FEATS, GIFTS, WEEK, SHELF, STEPS, STEPPAY } = Daily;
  // The saves keep the name the game had at first, so nobody loses a club.
  const $ = id => document.getElementById(id), KEY = 'velvet-rope.save.v1', VISITS = 'velvet-rope.visits.v1', SEEN = 'velvet-rope.seen', TOUR = 'velvet-rope.tour';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => Math.floor(n).toLocaleString('en-US'), money = n => '$' + num(n), low = () => Frame.w >= 620 && Frame.h < 500, wideScreen = () => Frame.w >= 900 || low();
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  // Lengths of time: '45 min', '1 h 30 min', '2 d 4 h'. Countdowns: '12:30', then the same.
  const span = m => { m = Math.max(1, Math.ceil(m - .01)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), k = m % 60; return [d && d + ' d', h && h + ' h', !d && k && k + ' min'].filter(Boolean).join(' '); };
  const clock = ms => { const s = Math.ceil(ms / 1000); return s >= 3600 ? span(s / 60) : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const svg = (d, k = 'fill') => `<svg class="${k}" viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`, PLAY = svg('M5.500 3v14L17.500 10z'), CLOCK = svg('M10 2.800a7.200 7.200 0 1 0 0 14.400 7.200 7.200 0 0 0 0-14.400M10 6v4.300l2.800 1.800', 'line'), RISE = svg('M5 12.500l5-5 5 5', 'line'), CLOSE = '<button class="x" data-act="shut" aria-label="Close">' + svg('M4 4l12 12M16 4L4 16', 'line') + '</button>';
  // Sample clubs, so there is somewhere to visit before a friend sends a code.
  const row = (itemID, gridX, gridY, rotation = 0, color = 0, more) => ({ itemID, gridX, gridY, rotation, color, ...more }), staffed = (...l) => l.map(([role, skillLevel]) => ({ role, skillLevel })), team = (...l) => l.map(([id, lv, job]) => ({ id, lv, job }));
  const SAMPLES = [
    { v: 4, name: 'Rosso', city: 2, room: 1, fame: 400, track: 3, lv: { bar_copper: 6, dj_vinyl: 4, dance_mirror: 10, vip_booth: 5, sofa_shell: 5, table_fire: 3 }, staff: staffed(['bartender', 4], ['bartender', 3]), team: team(['nadia', 6, 'bar'], ['lola', 4, 'stars']),
      style: { wall: ['velvet'], panel: ['oak'], line: ['crown'], floor: ['checker'], light: ['own', '#ff1f3d', '#ffb52e'], show: ['drift'], sign: ['script'], door: ['marquee'], path: ['stripe'], team: ['waist'], haze: 2, mood: 1, laser: 0 },
      items: [row('bar_copper', 0, 0), row('dj_vinyl', 5, 0), row('dance_mirror', 4, 4, 0, 1), row('dance_mirror', 7, 4, 0, 1), row('ball', 6, 5), row('vip_booth', 9, 0), row('d_candles', 3, 0), row('d_candles', 8, 0), row('sofa_shell', 0, 6, 3, 10, { metal: 1 }), row('sofa', 12, 8, 1, 10), row('sofa', 12, 10, 1, 10), row('table_fire', 8, 9), row('table_fire', 5, 9), row('d_roses', 12, 12), row('plant_monstera', 0, 4), row('w_neon', 0, 6, 3, 1, { design: 10 }), row('w_mirror', 0, 9, 3), row('r_persian', 7, 8)] },
    { v: 4, name: 'Bunker 88', city: 1, room: 1, fame: 300, track: 0, lv: { bar_cocktail: 5, dj_arch: 10, speaker_line: 6, dance_led: 5, sofa_low: 2, table_led: 4 }, staff: staffed(['bartender', 3], ['bouncer', 2]), team: team(['kofi', 8, 'music'], ['vera', 5, 'door']),
      style: LOOKS.find(l => l.name === 'Bunker').style,
      items: [row('bar_cocktail', 0, 4, 3), row('dj_arch', 5, 0, 0, 1), row('speaker_line', 4, 0, 0, 1), row('speaker_line', 8, 0, 0, 1), row('dance_led', 5, 3, 0, 1), row('dance_led', 5, 6, 0, 1), row('c_beams', 6, 5), row('wc', 11, 0), row('d_bubble', 0, 0, 0, 1), row('d_letters', 11, 12, 0, 1, { text: 'LOUD' }), row('w_screen', 1, 0, 0, 1, { design: 3 }), row('w_portal', 0, 9, 3, 1), row('table_led', 9, 10, 0, 1), row('table_led', 11, 9, 0, 1), row('table_barrel', 3, 9), row('sofa_low', 6, 11, 2, 25), row('g_arcade', 0, 9, 3, 1)] },
    { v: 4, name: 'Casa Verde', city: 0, room: 2, fame: 620, track: 3, lv: { bar_cocktail: 8, dj_vinyl: 6, dance_disco: 5, sofa: 5, plant_monstera: 10, table: 5 }, staff: staffed(['bartender', 5], ['bartender', 3], ['cleaner', 3]), team: team(['otis', 7, 'bar'], ['suki', 6, 'tips'], ['ines', 5, 'music']),
      style: LOOKS.find(l => l.name === 'Jungle').style,
      items: [row('bar_cocktail', 1, 0, 0, 4), row('dj_vinyl', 9, 0), row('d_piano', 6, 0), row('dance_disco', 6, 5, 0, 4), row('dance_disco', 9, 5, 0, 4), row('c_garden', 8, 5), row('d_fountain', 12, 1), row('d_palm', 5, 0, 0, 4), row('d_palm', 12, 6, 0, 4), row('sofa', 0, 5, 3, 15), row('sofa', 0, 8, 3, 15), row('table', 2, 6), row('table', 2, 9), row('plant_monstera', 0, 4), row('plant_monstera', 0, 11), row('plant_monstera', 15, 15), row('plant_blossom', 15, 0), row('r_pond', 11, 10), row('c_lantern', 3, 7), row('c_lantern', 12, 12), row('w_neon', 0, 6, 3, 4, { design: 2 }), row('g_pool', 4, 11), row('d_wings', 9, 14, 2)] },
  ];

  let home, visit = null, view, menu = '', cat = 'Bars', only = 'all', ghost = null, sel = 0, target = 0, bodyNow = '', codeShown = '', saveOk = true, thumbs = {}, lastT = 0, uiT = 0, saveT = 0, started = 0, shownCash = 0, alarm = { k: '', n: 0 }, sure = 0, gift = 0, done = [], tab = 'c', lamp = 'a', dyed = 'c', teamTab = 'boss', job = 'bar', mixing = null, mixT = 0, behind = null, owed = 0, wall = 0, visitAt = 0, book = 'today', swapping = false, asked = 0, wins = [], where = 'cities', tourDue = false;
  const cur = () => visit ? visit.sim : home;
  let setTab = 'picture', backupCode = '', spare = null, lock = null; const canBuzz = !!window.Native || matchMedia('(pointer:coarse)').matches && !!navigator.vibrate;
  const copyText = (t, yes, no) => { const p = navigator.clipboard && navigator.clipboard.writeText(t); p ? p.then(() => toast(yes), () => toast(no)) : toast(no); };
  const buzz = ms => { if (!Settings.buzz) return; if (window.Native) Native.buzz(ms); else if (canBuzz) navigator.vibrate(ms); };
  // Keep the screen on. The browser lets go of it whenever the page is hidden, so it is asked for again.
  const awake = () => { if (lock) { lock.release().catch(() => {}); lock = null; } if (Settings.awake && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { lock = l; }, () => {}); };
  // A backup is the whole save game as text. NCD1 marks it, the number at the end finds a code that was cut off.
  const sum = t => { let h = 7; for (let i = 0; i < t.length; i++) h = h * 31 + t.charCodeAt(i) >>> 0; return h.toString(36); };
  const pack = () => { const b = new TextEncoder().encode(JSON.stringify(home.toJSON())); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); t = btoa(t); return `NCD1.${t}.${sum(t)}`; };
  const unpack = c => { const [k, t, n] = c.replace(/\s/g, '').split('.'); if (k !== 'NCD1' || !t || sum(t) !== n || t.length > 4e6) throw 0; const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), x => x.charCodeAt(0)))); if (!o || typeof o !== 'object' || !Array.isArray(o.items)) throw 0; return o; };

  const PHOTO = ['lisbon', 'berlin', 'miami', 'tokyo', 'newyork'], clampRoom = r => Math.max(0, Math.min(SIZES.length - 1, r | 0));

  // ---------- club codes ----------
  const encode = s => { const { archive, owned, xp, cash, tips, stats, goal, ups, looks, flow, daily, life, feats, store, won, had, ...o } = s.toJSON(); const b = new TextEncoder().encode(JSON.stringify(o)); return btoa(Array.from(b, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const decode = t => { t = t.replace(/\s/g, ''); if (!t || t.length > 60000) throw 0; const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!o || typeof o !== 'object' || !Array.isArray(o.items)) throw 0; return o; };
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };

  // ---------- pictures ----------
  // The 3D engine draws every picture the first time somebody looks at it, one per frame, and fills in each <img data-art> that waits for it.
  // 'sofa' = a piece, 'sofa~{"c":3}' = one with choices, '~["wall","brick",…]' = a design of the club.
  const pic = k => `<img data-art="${esc(k)}" alt="">`, artOf = (id, o) => { const q = {}; for (const k of 'cgfmvt') if (o && o[k] && !(k === 't' && o.t === ITEMS[id].text)) q[k] = o[k]; return Object.keys(q).length ? id + '~' + JSON.stringify(q) : id; };
  const styleArt = (k, id) => '~' + JSON.stringify([k, id, ...home.lightColors, k === 'sign' || k === 'door' || id === 'graffiti' ? home.name : '']);
  let waiting = false; const have = {};
  function arts(el) { for (const i of el.querySelectorAll('img[data-art]:not([src])')) { const u = have[i.dataset.art]; if (u) i.src = u; else waiting = true; } }
  function drawNext() {
    if (!waiting) return; const l = [...document.querySelectorAll('img[data-art]:not([src])')]; waiting = l.length > 0;
    const near = l.find(i => { const r = Frame.rect(i); return r.width && r.right > -40 && r.left < Frame.w + 160 && r.bottom > -40 && r.top < Frame.h + 200; }); if (!near) return; const k = near.dataset.art, u = thumbs[k]; for (const i of l) if (i.dataset.art === k) i.src = u;
  }

  // ---------- messages ----------
  function toast(text, art) { const box = $('toasts'); if ([...box.children].some(p => p.textContent === text)) return; const p = document.createElement('p'); p.textContent = text; if (art) { const i = new Image(); i.src = thumbs[art] || art; i.alt = ''; p.prepend(i); } box.append(p); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => p.remove(), art ? 4500 : 3000); }
  function float(text, x, y) { if ($('float').children.length > 10) return; const [px, py] = view.project(x, y, 1.6), s = document.createElement('span'); s.textContent = text; s.style.left = px + 'px'; s.style.top = py + 'px'; $('float').append(s); setTimeout(() => s.remove(), 1100); }
  // Bank notes fly from where they lay to the cash counter.
  function fly(points) {
    if (Settings.still) return; const to = Frame.rect($('cash'));
    points.slice(0, 8).forEach(([x, y], i) => { const m = new Image(); m.src = thumbs.cash; $('float').append(m); const a = `translate(${x - 22}px,${y - 22}px)`, b = `translate(${to.left}px,${to.top}px) scale(.6)`; m.animate([{ transform: a, opacity: 1 }, { transform: b, opacity: .9 }], { duration: 480 + i * 60, delay: i * 40, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' }).finished.then(() => m.remove(), () => m.remove()); });
  }
  function dialog(html) { const d = $('dlg'); d.innerHTML = html; arts(d); if (!d.open) d.showModal(); d.scrollTop = 0; d.focus({ preventScroll: true }); }
  // Bring the page in line with new contents, touching only what is different: pictures do not flash, lists do not jump
  // and a field somebody is using stays open. A button that now does something else is always a new button.
  function morph(a, b) {
    const A = [...a.childNodes], B = [...b.childNodes]; B.forEach((n, i) => {
      const o = A[i]; if (!o) return void a.append(n); if (o.nodeName !== n.nodeName || n.dataset && (o.dataset.act !== n.dataset.act || o.dataset.v !== n.dataset.v)) return void o.replaceWith(n); if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
      const live = o.dataset.left !== undefined || o.dataset.done !== undefined; for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) { o.setAttribute(name, value); if (name === 'data-art') o.removeAttribute('src'); if (name === 'value' && o !== document.activeElement) o.value = value; }
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && !(name === 'src' && o.dataset.art) && !(live && name === 'style')) o.removeAttribute(name); if (!live) morph(o, n);
    }); A.slice(B.length).forEach(n => n.remove());
  }
  function fill(el, html) {
    if (el.now === html) return false; const a = document.activeElement, d = a && a.dataset, f = d && d.act && el.contains(a) ? `[data-act="${d.act}"]${d.v === undefined ? '' : `[data-v="${CSS.escape(d.v)}"]`}` : ''; const t = document.createElement('template'); t.innerHTML = el.now = html; morph(el, t.content); arts(el); if (f && !el.contains(document.activeElement)) { const e = el.querySelector(f); e && e.focus({ preventScroll: true }); } return true;
  }
  const party = id => home.items.filter(o => o.id === id).slice(0, 4).forEach(o => view.celebrate(o.uid));

  // ---------- ads: only when the player taps a button that says what it gives ----------
  const STAGE = [['dj_halo', 'Be the show.'], ['bar_ice', 'Served well below zero.'], ['dance_gold', 'Every step shines.'], ['vip_royal', 'For guests who never queue.'], ['sofa_shell', 'Sit like you own the place.'], ['plant_blossom', 'It never stops flowering.']];
  function scene() { const [id, line] = STAGE[Math.floor(Math.random() * STAGE.length)]; return { img: view.itemThumb(id, null, 640), title: ITEMS[id].name, line }; }
  async function watch(name, reward, give) {
    const r = await Ads.watch({ name, reward, scene }); if (r === 'viewed') give(); else if (r === 'none' && window.Native && Native.why) dialog(`<h2>No ad came</h2><p>Only this test app shows the reason:</p><p>${esc(Native.why)}</p><div class="btns"><button data-act="close">OK</button></div>`); else toast(r === 'dismissed' ? 'You closed the ad early, so there is no reward' : 'There is no ad right now. Try again in a few minutes'); drain(home); save(); render(true);
  }
  function drain(sim) {
    for (const e of sim.events.splice(0)) {
      if (visit) continue;
      if (e.type === 'cash') { float('+' + money(e.n), e.x, e.y); Sound.fx('cash'); }
      else if (e.type === 'toast') toast(e.text);
      else if (e.type === 'level') { Sound.fx('win'); buzz(40); const n = Object.values(ITEMS).filter(i => i.lvl === e.level).length, st = STARS.filter(s => s.lvl === e.level).map(s => s.name); toast(`Level ${e.level}${n || st.length ? '. New: ' + [n && `${n} pieces in the shop`, ...st].filter(Boolean).join(', ') : ''}`); }
      else if (e.type === 'upstart') { Sound.fx('cash'); toast(`Builders are on it. Level ${home.lvOf(e.id) + 1} in ${span(home.upTime(e.id))}`); }
      else if (e.type === 'assign') { Sound.fx('win'); toast(`${D.person(e.id).name} is your ${JOBS[e.job].title.toLowerCase()} now`, 'b_' + e.id); }
      else if (e.type === 'course') { Sound.fx('cash'); toast(`${D.person(e.id).name} is on a course. Level ${home.bossOf(e.id).lv + 1} in ${span(D.bossTime(home.bossOf(e.id).lv))}`, 'b_' + e.id); }
      else if (e.type === 'trained') { Sound.fx('win'); home.fresh = []; toast(`${D.person(e.id).name} is now level ${e.level}`, 'b_' + e.id); }
      else if (e.type === 'upgraded') { Sound.fx('win'); home.fresh = []; party(e.id); const r = RANKS.find(k => k[0] === e.level), [t, v] = D.says(e.id, e.level)[0]; toast(r ? `${ITEMS[e.id].name} is now ${r[1].toLowerCase()}, level ${e.level}` : `${ITEMS[e.id].name} is now level ${e.level}. ${t}: ${v}`, e.id); }
      else if (e.type === 'expand') { Sound.fx('win'); toast(`Welcome to your ${e.name.toLowerCase()}`); }
      else if (e.type === 'star') { Sound.fx('win'); toast(`${e.name} is walking in`); }
      else if (e.type === 'hype') { Sound.fx('win'); toast(`The crowd is ${HYPE[e.tier][0].toLowerCase()}. Tips x${HYPE[e.tier][2]}`); }
      else if (e.type === 'promo') { Sound.fx('win'); toast('Word is out. A crowd is on its way'); }
      else if (e.type === 'asked') { Sound.fx(e.fresh ? 'win' : 'cash'); toast(e.fresh ? `${GENRES[e.genre]} it is. The crowd loves it` : `Now playing ${GENRES[e.genre]}`, 'vinyl'); }
      else if (e.type === 'rise') { Sound.rise(2); if (Frame.w < 620) menu = ''; }
      else if (e.type === 'drop') { Sound.boom(); buzz(90); fly(Array.from({ length: 7 }, (_, i) => [Frame.w / 2 + (i - 3) * 26, Frame.h * .5 + (i % 3) * 16])); toast(`The whole club is jumping: +${money(e.n)}, +${e.fame} popularity`, 'bass'); }
      else if (e.type === 'goal') { Sound.fx('win'); toast(`Done! You earned ${money(e.n)}`); }
      else if (e.type === 'target') { Sound.fx('win'); toast(`Target done: ${TASKS[e.k].t(e.n)}`, 'today'); }
      else if (e.type === 'medal') { Sound.fx('win'); toast(`${STEPS[e.step - 1]} medal: ${FEATS.find(f => f.id === e.id).name}`, 'medal'); }
      else if (e.type === 'prize') wins.push(e.id);
      else if (e.type === 'day') { swapping = false; if (e.late) toast(`Yesterday’s rewards: +${money(e.late)}`, 'cash'); }
      else if (e.type === 'kick') { if (!home.boss('door')) toast('Out they go'); }
      else if (e.type === 'viral') { Sound.fx('win'); const go = home.canOpen; dialog(`<img src="${thumbs.goal}" alt=""><h2>${esc(home.name)} went viral</h2><p>${go ? `The whole world wants you now. Pick your next city and start again from an empty room, with everything you learned. ${esc(home.name)} stays yours and keeps earning.` : 'All of your clubs have to go viral before the next city opens. One of them still needs you.'}</p><div class="btns"><button data-act="map">${go ? 'Choose your next city' : 'See your clubs'}</button><button class="alt" data-act="close">Stay for now</button></div>`); }
    }
  }

  // ---------- menus ----------
  const PARTS = Object.fromEntries(Object.entries(STYLE).map(([k, v]) => [v.name, k]));
  const CATS = { build: ['New', 'Prizes', 'Bars', 'DJ booths', 'Dance floors', 'VIP lounges', 'Sofas', 'Tables', 'Plants', 'Games', 'Decor', 'Wall decor', 'Ceiling', 'Rugs', 'Restrooms'], style: ['Looks', ...Object.keys(PARTS)], dress: [] }, SHORT = { 'DJ booths': 'DJ', 'Dance floors': 'Dance', 'VIP lounges': 'VIP', 'Wall decor': 'Walls' }, SETS = ['bar', 'dj', 'dance', 'vip'], SWAPS = [...SETS, 'sofa', 'table', 'plant', 'speaker'], strip = () => menu in CATS;
  const DOCK = [['build', 'Shop', 'sofaIcon'], ['style', 'Style', 'style'], ['up', 'Upgrade', 'up'], ['staff', 'Team', 'staffIcon'], ['stars', 'Stars', 'star'], ['world', 'World', 'world']];
  const TITLES = { up: 'Upgrades', rating: 'What guests think', staff: 'Your team', stars: 'Book a look-alike', world: 'Your world', music: 'The DJ', rewards: 'Goals and rewards', me: 'You and your club', settings: 'Settings' };
  const buy = (act, v, cost, label) => `<button data-act="${act}" data-v="${v}" data-cost="${cost}">${label ? label + ' ' : ''}${money(cost)}</button>`;
  const pips = l => `<div class="pips" role="img" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<u class="${i <= l ? 'f' : ''}"></u>`).join('')}</div>`;
  // ---------- upgrade levels ----------
  // Countdowns and progress bars are filled in by tick(), so the buttons beside them are never redrawn under a finger.
  const badge = L => `<b class="lv r${D.rankOf(L)}"><span class="sr">Level </span>${L}</b>`, left = id => `<span data-left="${id}"></span>`, meter = id => `<i><b data-done="${id}"></b></i>`;
  const shot = (id, L, o) => pic(artOf(id, o)) + (L ? badge(L) : ''), tierStars = t => `<span class="stars" role="img" aria-label="Class ${t} of 5" style="--p:${t * 20}"><u></u></span>`;
  const adCuts = id => { const u = home.upOf(id), cut = D.adCut(u.total / 6e4); return home.upLeft(u) / 6e4 <= cut ? 0 : cut; }; // 0 = finishes it
  const adBtn = id => `<button class="ad" data-act="rush" data-v="${id}">${PLAY}<span><small>Watch ad</small>${adCuts(id) ? '−' + span(adCuts(id)) : 'Finish now'}</span></button>`;
  const tick = () => {
    for (const e of document.querySelectorAll('[data-left]')) { const u = home.upOf(e.dataset.left), t = u ? clock(home.upLeft(u)) : ''; if (e.textContent !== t) e.textContent = t; }
    for (const e of document.querySelectorAll('[data-done]')) { const u = home.upOf(e.dataset.done), k = u ? 100 - home.upLeft(u) / u.total * 100 : 0; if (e.tagName === 'B') e.style.width = k + '%'; else e.style.setProperty('--p', k); }
  };
  const JOBART = { bar: 'drink', music: 'vinyl', tips: 'cash', door: 'r_bouncer', promo: 'promo', stars: 'star', build: 'builder' };
  // Colours to pick from. now = the one in use ('' = the design's own), own = what the design's own looks like
  const mix = (c, k = '') => `<label class="mix ${c ? 'on' : ''}" style="--c:${c || '#ffffff'}"><input type="color" value="${c || '#ff2f8a'}" data-k="${k}" aria-label="Mix your own colour"></label>`;
  const dots = (now, own) => TINTS.map(([n, c]) => c || own ? `<button class="c ${now === c ? 'on' : ''}" data-act="tone" data-v="${c}" aria-label="${n}" style="background:${c || own}"></button>` : '').join('') + mix(now && !TINTS.some(t => t[1] === now) ? now : '');
  const pane = {
    up() {
      const s = home, idle = s.crew - s.works.length, nx = SIZES[s.room + 1], own = Object.keys(ITEMS).filter(id => !s.upOf(id) && s.items.some(o => o.id === id));
      const jobs = s.works.map(({ id }) => `<div class="row pic job"><button class="pc t${ITEMS[id].tier}" data-act="piece" data-v="${id}" aria-label="${ITEMS[id].name}">${shot(id, s.lvOf(id))}</button><div><h3>${ITEMS[id].name}</h3><small>Level ${s.lvOf(id) + 1} in ${left(id)}</small>${meter(id)}</div>${adBtn(id)}</div>`).join('');
      const crew = idle > 0 ? `<div class="row pic">${pic('builder')}<div><h3>${idle === 1 ? 'One builder is' : idle + ' builders are'} free</h3><small>Pick a piece below to upgrade</small></div></div>` : `<p class="dim">All your builders are busy.${s.crew < 5 ? ' Every new city brings one more.' : ''}</p>`;
      const room = `<div class="rooms">${SIZES.map((z, i) => `<div class="${i < s.room ? 'was' : i === s.room ? 'on' : ''}"><span class="sq"><u style="--n:${z.n}"></u></span><strong>${z.name}</strong><small>${z.cap} guests</small></div>`).join('')}</div>${nx ? `<button class="go" data-act="expand" data-cost="${s.price(nx.cost)}"><span>Expand to ${nx.name.toLowerCase()}<small>Ready straight away</small></span><em>${money(s.price(nx.cost))}</em></button>` : ''}`;
      const list = own.map(id => { const L = s.lvOf(id), n = s.items.filter(o => o.id === id).length, now = D.says(id, L), then = D.says(id, L + 1), k = Math.max(0, now.findIndex(([, v], i) => v !== then[i][1])); return `<div class="row pic"><button class="pc t${ITEMS[id].tier}" data-act="piece" data-v="${id}" aria-label="${ITEMS[id].name}">${shot(id, L)}</button><div><h3>${ITEMS[id].name}${n > 1 ? ` <small>x${n}</small>` : ''}</h3><small>${now[k][0]}</small><p class="gain">${now[k][1]}<b><span class="sr"> then </span>${then[k][1]}</b></p></div><button class="buy" data-act="up" data-v="${id}" data-cost="${s.upCost(id)}" ${idle > 0 ? '' : 'disabled'} aria-label="Upgrade ${ITEMS[id].name} to level ${L + 1}">${money(s.upCost(id))}<small>${CLOCK}${span(s.upTime(id))}</small></button></div>`; }).join('');
      return `<h3>Builders</h3>${jobs}${crew}<h3>Your room</h3>${room}<h3>Your pieces</h3>${list}`;
    },
    rating() {
      const p = home.parts, bar = (n, v, m, tip) => `<div class="row"><div><h3>${n}</h3><small>${tip}</small><i><b style="width:${Math.round(v / m * 100)}%"></b></i></div></div>`;
      return `<p class="dim">A better rating brings more guests, bigger tips and more popularity.</p>${bar('Decor', p.decor, 40, 'Buy nicer pieces in Shop')}${bar('Music', p.music, 30, 'Play what the crowd wants')}${bar('Clean floor', p.clean, 30, 'Tap litter, or hire a cleaner')}${bar('Fast service', Math.max(0, 40 - p.wait), 40, 'Better bars mix faster. Hire and train bartenders')}<h3>At the door</h3><div class="row"><div><h3>Every guest pays ${money(Math.round(home.entry * home.bonus))}</h3><small>Popularity and luxury let you ask for more</small></div></div>`;
    },
    staff() {
      const s = home, on = s.team.filter(m => m.job), tabs = `<div class="seg wide">${[['boss', `Managers<small>${on.length} of ${Object.keys(JOBS).length}</small>`], ['crew', `Staff<small>${s.staff.length} of ${Object.values(ROLES).reduce((n, r) => n + r.max, 0)}</small>`]].map(([k, t]) => `<button data-act="teamtab" data-v="${k}" aria-pressed="${teamTab === k}">${t}</button>`).join('')}</div>`;
      if (teamTab === 'crew') return tabs + Object.entries(ROLES).map(([k, r]) => { const l = s.staff.filter(m => m.role === k); return `<div class="row pic">${pic('r_' + k)}<div><h3>${r.name}${l.length ? ` <small>${l.length} of ${r.max}</small>` : ''}</h3><small>${r.text}</small></div>${l.length < r.max ? buy('hire', k, s.price(r.cost * (l.length + 1)), 'Hire') : '<strong>Full</strong>'}</div>${l.map((m, i) => `<div class="row"><div><small>${r.name} ${i + 1}</small>${pips(m.skill)}</div>${m.skill < 5 ? buy('train', m.id, s.trainCost(m), 'Train') : '<strong>Expert</strong>'}</div>`).join('')}`; }).join('');
      const far = Math.max(D.OPEN, ...on.map(m => D.shiftOf(m.lv)));
      return `${tabs}<p class="dim">${on.length ? `When you leave, the club stays open for ${far} h. Higher levels work longer.` : `Managers work while you play and while you are away. Without one, the club closes ${D.OPEN} h after you leave.`}</p>${Object.keys(JOBS).map(j => {
        const J = JOBS[j], m = s.boss(j); if (!m) return `<div class="row pic empty">${pic(JOBART[j])}<div><h3>${J.title}</h3><small>${J.text}</small></div><button data-act="who" data-v="${j}">Assign</button></div>`;
        const P = D.person(m.id), now = D.saysBoss(m.id, j, m.lv), then = m.lv < TOP ? D.saysBoss(m.id, j, m.lv + 1) : now, u = 'm:' + m.id;
        return `<div class="row pic boss"><button class="pc" data-act="who" data-v="${j}" aria-label="Change your ${J.title.toLowerCase()}">${pic('b_' + m.id)}${badge(m.lv)}</button><div><h3>${P.name}</h3><small>${J.title}${P.best === j ? ', a natural' : ''}</small></div><button class="alt" data-act="who" data-v="${j}">Change</button>
          <div class="says">${now.map(([t, v], i) => `<p><small>${t}</small><span class="gain">${v}${then[i][1] === v ? '' : `<b><span class="sr"> then </span>${then[i][1]}</b>`}</span></p>`).join('')}</div>
          ${s.upOf(u) ? `<div class="job"><div><strong>Level ${m.lv + 1} in ${left(u)}</strong>${meter(u)}</div>${adBtn(u)}</div>` : m.lv >= TOP ? '<strong class="full">Knows it all</strong>' : `<button class="go" data-act="course" data-v="${m.id}" data-cost="${s.courseCost(m)}"><span>Train to level ${m.lv + 1}<small>${CLOCK}${span(D.bossTime(m.lv))}</small></span><em>${money(s.courseCost(m))}</em></button>`}</div>`;
      }).join('')}`;
    },
    // Who should do this job: naturals first, then the managers you already have
    who() {
      const s = home, J = JOBS[job], here = s.boss(job), rank = p => (here && here.id === p.id ? 0 : p.best === job ? 1 : s.bossOf(p.id) ? 2 : 3);
      return `<p class="dim">${J.text}, while you play and while you are away.</p>${[...PEOPLE].sort((a, b) => rank(a) - rank(b)).map(p => {
        const m = s.bossOf(p.id), lv = m ? m.lv : 1, is = here && here === m, g = J.says(D.gainOf(job, D.skillOf(p.id, job, lv)))[0];
        return `<div class="row pic ${is ? 'on' : ''}"><span class="pc">${pic('b_' + p.id)}${m ? badge(lv) : ''}</span><div><h3>${p.name}</h3><small>${p.line}</small><small class="${p.best === job ? 'ok' : ''}">${p.best === job ? `A natural: +${D.BEST} levels` : `Best at ${JOBS[p.best].name.toLowerCase()}`}</small><small>${g[0]} <b>${g[1]}</b>${m && m.job && !is ? `. Now your ${JOBS[m.job].title.toLowerCase()}` : ''}</small></div>${is ? '<strong>On the job</strong>' : m ? `<button data-act="assign" data-v="${p.id}">Assign</button>` : `<button class="buy" data-act="hireboss" data-v="${p.id}" data-cost="${s.bossCost}">Hire<small>${money(s.bossCost)}</small></button>`}</div>`;
      }).join('')}${here ? `<div class="btns"><button class="alt" data-act="assign" data-v="">Nobody. ${J.none}</button></div>` : ''}`;
    },
    music() {
      const s = home, n = s.asks, top = Math.max(1, ...n), m = s.boss('music'), who = m && D.person(m.id).name, why = s.whyNotDrop;
      const drop = `<div class="row pic ${why ? '' : 'on'}">${pic('bass')}<div><h3>Drop the bass</h3><small>${why || `Pays about ${money(s.dropPay * s.bonus)} right now`}</small><i><b style="width:${s.dropT > 0 ? 100 : Math.floor(s.charge)}%"></b></i></div><button data-act="bass" ${why ? 'disabled' : ''}>Drop it</button></div><p class="dim">More guests, a hotter crowd, a better DJ booth and more popularity make every drop pay more.${m ? ` ${who} drops it for you if you wait, for half the money.` : ''}</p>`;
      const takes = m ? `<div class="row pic">${pic('b_' + m.id)}<div><h3>${who} plays requests</h3><small>Your music manager listens to the crowd</small></div></div>` : `<div class="row pic">${pic('dj_club')}<div><h3>DJ plays requests</h3><small>Slower than you, and no extra hype</small></div><button class="tog" role="switch" aria-checked="${s.takes}" aria-label="DJ plays requests" data-act="takes"><u></u></button></div>`;
      return `${drop}<h3>Music</h3><p class="dim">Play what most guests want. The hotter the crowd, the bigger the tips.</p>${takes}${TRACKS.map((t, i) => { const w = n[GENRES.indexOf(t.genre)]; return `<div class="row pic ${s.track === i ? 'on' : ''}">${pic('vinyl')}<div><h3>${t.genre}</h3><small>${t.name}, ${t.bpm} BPM</small><small class="${w === top && w ? 'ok' : ''}">${w} ${w === 1 ? 'guest wants' : 'guests want'} this</small><i><b style="width:${w / top * 100}%"></b></i></div>${s.track === i ? '<strong>Playing</strong>' : `<button data-act="track" data-v="${i}">Play</button>`}</div>`; }).join('')}`;
    },
    stars() {
      const s = home, busy = s.guests.find(g => g.star); return `<p class="dim">Popularity climbs while they are in your club. Play their music and own their favourite item to get the full amount.</p>${STARS.map(x => { const cd = Math.ceil((s.cool[x.id] || 0) / 10) * 10, lock = s.level < x.lvl, c = s.starCost(x), m = TRACKS[s.track].genre === x.genre, h = s.has(x.item); return `<div class="row pic ${lock ? 'lock' : ''}">${pic(x.id)}<div><h3>${x.name}</h3><small>Up to +${x.fame} popularity</small><small class="${m ? 'ok' : ''}">${x.genre} music${m ? ', playing' : ''}</small><small class="${h ? 'ok' : ''}">${{ plant: 'Any plant', sofa: 'Any sofa', speaker: 'Any speaker' }[x.item] || ITEMS[x.item].name}${h ? ', you have it' : ''}</small></div>${lock ? `<strong>Level ${x.lvl}</strong>` : busy && busy.star === x ? '<strong>Here now</strong>' : busy || cd ? `<strong>${busy ? 'One at a time' : `${cd}s`}</strong>` : buy('star', x.id, c, 'Book')}</div>`; }).join('')}`;
    },
    world() {
      const s = home, tabs = `<div class="seg wide">${[['cities', 'Cities'], ['friends', 'Friends']].map(([k, t]) => `<button data-act="where" data-v="${k}" aria-pressed="${where === k}">${t}</button>`).join('')}</div>`; if (where === 'friends') return tabs + pane.friends();
      const mine = s.mine, L = CITIES.length, open = s.canOpen ? s.openCities : [], todo = mine.find(c => !c.viral), place = i => ({ i, own: mine.filter(c => c.city % L === i), new: open.find(c => c % L === i) }), P = CITIES.map((_, i) => place(i));
      const rank = p => p.own.some(c => c.here) ? 0 : p.own.length ? 1 : 2, state = p => p.own.some(c => c.here) ? 'here' : p.own.length ? 'own' : p.new !== undefined ? 'new' : 'shut', say = { here: 'You are here', own: 'Your club', new: 'Open to you', shut: 'Locked' };
      const map = `<div class="map"><svg viewBox="0 0 ${World.W} ${World.H}" aria-hidden="true">${World.svg()}${mine.slice(1).map((c, k) => { const [a, b] = World.at[mine[k].city % L], [x, y] = World.at[c.city % L]; return a === x ? '' : `<path class="way" d="M${a} ${b}Q${(a + x) / 2} ${Math.min(b, y) - Math.abs(a - x) * .16} ${x} ${y}"/>`; }).join('')}</svg>${P.map(p => `<button class="pin ${state(p)}" style="left:${World.at[p.i][0] / World.W * 100}%;top:${World.at[p.i][1] / World.H * 100}%" data-act="card" data-v="${p.i}" aria-label="${CITIES[p.i].name}. ${say[state(p)]}"><b></b><span>${CITIES[p.i].name}</span></button>`).join('')}</div>`;
      const club = c => { const goal = CITIES[c.city % L].goal * (1 + Math.floor(c.city / L)), R = c.here ? null : s.parked(c.c), big = c.here ? s.room === SIZES.length - 1 : c.c.room === SIZES.length - 1, fame = c.here ? s.fame : +c.c.fame || 0; return `<div class="mine"><div><h4>${esc(c.name)}</h4><small class="${c.viral ? 'ok' : ''}">${c.viral ? 'Went viral' : big ? `${num(Math.min(fame, goal))} of ${num(goal)} popularity` : `${SIZES[c.here ? s.room : clampRoom(c.c.room)].name}, goal ${num(goal)} popularity`}</small>${R && R.cash ? `<small class="gold">${money(R.cash)} earned since you left</small>` : ''}</div>${c.here ? '<strong>Here</strong>' : `<button data-act="travel" data-v="${c.i}">Travel</button>`}</div>`; };
      const card = p => { const c = CITIES[p.i], st = state(p); return `<section class="town ${st}" id="town${p.i}" style="--l:${c.light[0]};--r:${c.light[1]}"><header style="background-image:url(img/${PHOTO[p.i]}.jpg)"><h3>${c.name}</h3></header><p><strong>${c.perk.name}</strong><small>${c.perk.t}</small></p>${p.own.map(club).join('')}${p.new !== undefined ? `<div class="mine"><div><h4>${p.own.length ? 'Second club' : 'Open a club here'}</h4><small>Goal ${num(c.goal * (1 + Math.floor(p.new / L)))} popularity, prices x${+(c.price * (1 + Math.floor(p.new / L) * .5)).toFixed(2)}</small></div><button data-act="askcity" data-v="${p.new}">Open</button></div>` : p.own.length ? '' : `<div class="mine"><small>${todo ? `Go viral in ${CITIES[todo.city % L].name} to unlock` : 'Locked'}</small></div>`}</section>`; };
      return `${tabs}${map}<p class="dim">${s.canOpen ? 'You are famous. Pick your next city.' : `Go viral in ${CITIES[todo.city % L].name} and any city you like opens for you. ${mine.length > 1 ? 'Upgrades and managers work in all your clubs.' : ''}`}</p>${P.sort((a, b) => rank(a) - rank(b) || (s.canOpen ? 0 : a.i - b.i)).map(card).join('')}`;
    },
    friends() {
      const s = home, hype = store.get(VISITS) || {}; return `<div class="row pic">${pic('friends')}<div><h3>Invite friends</h3><small>Send them your club code</small></div><button data-act="mycode">Copy code</button></div>${codeShown ? `<label for="mine">Your club code</label><textarea id="mine" rows="3" readonly>${codeShown}</textarea>` : ''}
      <label for="code">Visit a friend: paste their code</label><textarea id="code" rows="2" autocomplete="off"></textarea><div class="btns"><button data-act="visitcode">Visit</button></div>
      <h3>Sample clubs</h3>${SAMPLES.map((c, i) => `<div class="row"><div><h3>${c.name}</h3><small>${CITIES[c.city].name}${hype[c.name] === today() ? ', cheered today' : ', cheer for $100'}</small></div><button data-act="sample" data-v="${i}">Visit</button></div>`).join('')}`;
    },
    rewards() {
      const s = home, d = s.daily, tabs = `<div class="seg wide tall">${[['today', 'Today', `${d.tasks.filter(t => t.v >= t.n).length} of 3 done`, waits()], ['medals', 'Medals', `${s.medals} of ${FEATS.length * 4}`, s.ready], ['goals', 'Goals', `${Math.min(s.goal, GOALS.length)} of ${GOALS.length}`, s.goalDone ? 1 : 0]].map(([k, t, n, u]) => `<button data-act="book" data-v="${k}" aria-pressed="${book === k}">${t}<small>${n}</small>${u ? `<u class="dot"><span class="sr">Something to collect</span></u>` : ''}</button>`).join('')}</div>`;
      return tabs + books[book]();
    },
    // ---- settings: every choice works at once, so the club behind the panel shows what it does ----
    settings() {
      const S = Settings, tabs = `<div class="seg wide sets">${[['picture', 'Picture'], ['sound', 'Sound'], ['comfort', 'Comfort'], ['game', 'Game']].map(([k, t]) => `<button data-act="setab" data-v="${k}" aria-pressed="${setTab === k}">${t}</button>`).join('')}</div>`;
      const row = (t, text, end) => `<div class="row"><div><h3>${t}</h3><small>${text}</small></div>${end}</div>`, tog = (t, text, on, act, v = '') => row(t, text, `<button class="tog" role="switch" aria-checked="${!!on}" aria-label="${t}" data-act="${act}" data-v="${v}"><u></u></button>`);
      const pick = (t, text, act, list, now) => `<div class="row pick"><div><h3>${t}</h3><small>${text}</small></div><div class="seg wide">${list.map(([v, n]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${now === v}">${n}</button>`).join('')}</div></div>`;
      const slide = (k, t, text) => `<div class="row pick"><label for="v_${k}">${t}</label><strong id="n_${k}">${S[k]}%</strong><input type="range" id="v_${k}" data-set="${k}" min="0" max="100" step="5" value="${S[k]}" style="--v:${S[k]}%"><small>${text}</small></div>`;
      if (setTab === 'sound') return `${tabs}${tog('Sound', Sound.on ? 'Music and effects are on' : 'The club is silent', Sound.on, 'sound')}${slide('music', 'Music', 'What the DJ plays, and the bass drop')}${slide('effects', 'Effects', 'Cash, new levels and prizes')}${canBuzz ? tog('Vibration', 'A short buzz on a bass drop and when you win something', S.buzz, 'setog', 'buzz') : ''}`;
      if (setTab === 'comfort') return `${tabs}${pick('Screen', 'Hold your phone any way you like', 'screen', [['auto', 'Automatic'], ['tall', 'Upright'], ['wide', 'Sideways']], Frame.mode)}${tog('Bigger text', 'Larger words in all menus', S.big, 'setog', 'big')}${tog('Flashing lights', 'Off: the lights stay steady, also on a drop', S.flash, 'setog', 'flash')}${tog('Calm picture', 'Dancing, lights and traffic stand still', S.calm, 'setog', 'calm')}${'wakeLock' in navigator ? tog('Keep the screen on', 'The screen does not go dark while the club is open', S.awake, 'setog', 'awake') : ''}`;
      if (setTab === 'game') return `${tabs}${row('How to play', 'Bar, tips, music, bass drops and more, in a minute', '<button data-act="tour">Show me</button>')}
        <h3>Backup</h3><p class="dim">Your club is saved on this device. With a backup code you can take it to another phone, or from the browser into the app.</p>${row('Save a backup', 'Copies the code. Keep it in a note or a message to yourself', '<button data-act="backup">Copy</button>')}${backupCode ? `<label for="bcode">Your backup code</label><textarea id="bcode" rows="3" readonly>${backupCode}</textarea>` : ''}
        <div class="row pick"><label for="back">Load a backup</label><textarea id="back" rows="2" autocomplete="off" placeholder="Paste the code here"></textarea><button data-act="askback">Load</button></div>
        ${window.Native && (Native.privacy || Native.policy) ? `<h3>Privacy</h3>${Native.privacy ? row('Ad choices', 'Change what you allowed the ads to use', '<button class="alt" data-act="adchoice">Change</button>') : ''}${Native.policy ? row('Privacy policy', 'What this game keeps and what it does not', `<a href="${esc(Native.policy)}" target="_blank" rel="noopener">Read</a>`) : ''}` : ''}
        <h3>Start again</h3>${row('Reset the settings', 'Your club stays as it is', '<button class="alt" data-act="setreset">Reset</button>')}${row('Start over', 'Erases your cash and all your clubs', '<button class="alt" data-act="askreset">Erase</button>')}`;
      const L = S.LEVELS, auto = S.level === 'auto', own = S.level === 'own', o = S.picture(view.q), fps = Math.min(S.fps, Math.round(1 / view.pace)), good = fps >= S.fps * .85 ? 'Runs smoothly' : fps >= 22 ? 'Runs well enough' : o.sharp || o.glow ? 'Heavy for this device. Try a lower level' : 'Heavy for this device. Save battery makes it even';
      return `${tabs}<div class="levels">${[['auto', 'Automatic'], ...L.map((l, i) => [i, l.name])].map(([v, n]) => `<button data-act="gfx" data-v="${v}" aria-pressed="${S.level === v}">${n}</button>`).join('')}</div><p class="dim">${own ? 'Your own mix.' : auto ? `The game picks what your device can handle. Right now: ${L[view.q].name}.` : L[S.level].text}</p>
        <div class="meter ${fps < 22 ? 'slow' : ''}"><strong>${Math.round(fps / 5) * 5}</strong><div><h3>${good}</h3><small>pictures a second</small></div></div>${pick('Movement', 'Save battery draws fewer pictures', 'fps', [[30, 'Save battery'], [60, 'Smooth'], [120, 'Fastest']], S.fps)}
        <h3>Fine tuning</h3>${pick('Sharpness', 'Finer edges cost the most power', 'fine', [['sharp0', 'Soft'], ['sharp1', 'Normal'], ['sharp2', 'Sharp'], ['sharp3', 'Ultra']], 'sharp' + o.sharp)}${view.post ? tog('Neon glow', 'Light that spills around signs and lamps', o.glow, 'fine', 'glow' + (o.glow ? 0 : 1)) + pick('Mirror floor', 'The dance floor reflects the club', 'fine', [['mirror0', 'Off'], ['mirror1', 'Soft'], ['mirror2', 'Clear']], 'mirror' + o.mirror) : ''}${pick('Shadows', 'Under people and furniture', 'fine', [['shadow0', 'Off'], ['shadow1', 'Soft'], ['shadow2', 'Fine']], 'shadow' + o.shadow)}${tog('City life', 'Cars and people on the streets', o.life, 'fine', 'life' + (o.life ? 0 : 1))}`;
    },
    me() {
      const s = home, a = s.avatar, sw = (list, f, k) => `<div class="sw">${list.map((v, i) => f(v, i)).join('')}${k ? mix(list.includes(a[k]) ? '' : a[k], k) : ''}</div>`, dot = (k, v, c, n) => `<button class="c ${a[k] === v ? 'on' : ''}" style="background:${c}" data-act="look" data-k="${k}" data-v="${v}" aria-label="${n}"></button>`, word = (k, v) => `<button class="${a[k] === v ? 'on' : ''}" data-act="look" data-k="${k}" data-v="${v}">${{ '': 'None', phones: 'Headphones', stache: 'Moustache', crop: 'Crop top', pony: 'Ponytail', leather: 'Leather jacket', vest: 'Waistcoat' }[v] || v[0].toUpperCase() + v.slice(1)}</button>`;
      return `<div class="me"><img src="${thumbs.me}" alt="Your avatar"><div><label for="cname">Club name</label><input id="cname" maxlength="24" value="${esc(s.name)}" autocomplete="off"></div></div>
      <label>Skin</label>${sw(SKINS, (c, i) => dot('skin', i, c, 'Skin ' + (i + 1)))}<label>Hair</label>${sw(HAIRS, v => word('hs', v))}${sw(HAIRC, (c, i) => dot('hair', c, c, 'Hair colour ' + (i + 1)), 'hair')}<label>Outfit</label>${sw(FITS, v => word('fit', v))}${sw(COLORS, (c, i) => dot('top', c, c, 'Outfit colour ' + (i + 1)), 'top')}<label>Trousers</label>${sw(COLORS, (c, i) => dot('bot', c, c, 'Trouser colour ' + (i + 1)), 'bot')}<label>Accessory</label>${sw(ACCS, v => word('acc', v))}
      <h3>World tour</h3><div class="row pic">${pic('goal')}<div><h3>${s.cityInfo.name}</h3><small>${s.viral ? 'You went viral here' : `Go viral with a mega club and ${num(s.cityInfo.goal)} popularity`}</small><i><b style="width:${Math.min(100, s.fame / s.cityInfo.goal * 100)}%"></b></i></div><button data-act="open" data-v="world">Map</button></div>
      <h3>Settings</h3><div class="row"><div><h3>Picture, sound and more</h3><small>Also the tour and a backup of your club</small></div><button data-act="open" data-v="settings">Open</button></div>`;
    },
  };
  // ---------- goals and rewards ----------
  const row3 = (art, t, sub, end, more = '', cls = '') => `<div class="row pic ${cls}">${art}<div><h3>${t}</h3><small>${sub}</small>${more}</div>${end}</div>`, barOf = p => `<i><b style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></b></i>`;
  const restOfDay = () => span(Daily.leftOf(Date.now()) / 6e4), stepIcon = w => w.prize ? home.daily.prize || 'cash' : w.skip ? 'builder' : 'cash';
  // How many things can be collected in Today
  const waits = () => home.daily.day ? +home.giftReady + home.daily.tasks.filter(t => t.v >= t.n && !t.paid).length + (home.all3 && !home.daily.bonus) + +home.stepReady() : 0;
  const giftSays = g => g.box ? 'Mystery piece' : g.star ? 'Free look-alike' : g.skip ? `${g.skip} h building` : 'Cash';
  // The seven gifts: which are taken, which is next
  function calendar() {
    const d = home.daily, open = home.giftReady, at = open ? d.gifts % 7 : (d.gifts - 1) % 7; return `<ol class="gifts">${GIFTS.map((g, i) => { const was = i < at || i === at && !open; return `<li class="${was ? 'was' : i === at ? 'on' : ''}"><small>${i + 1}</small>${pic(Daily.giftIcon(g))}<span>${giftSays(g)}</span>${was ? '<b><span class="sr">Opened</span></b>' : ''}</li>`; }).join('')}</ol>`;
  }
  const nightCard = () => { const n = Daily.nightOf(home.daily.day); return `<div class="night">${pic(n.icon)}<div><small>Tonight</small><h3>${n.name}</h3><p>${n.s}</p></div></div>`; };
  const books = {
    today() {
      const s = home, d = s.daily, w = Daily.weekday(d.day), left = d.tasks.some(t => t.v < t.n);
      const at7 = i => Daily.NIGHTS[(w + i) % 7], nights = `<h3>Coming up</h3><ol class="nights">${[0, 1, 2, 3, 4, 5, 6].map(i => `<li class="${i ? '' : 'on'}">${pic(at7(i).icon)}<small>${i ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(w + i) % 7] : 'Now'}</small></li>`).join('')}</ol><p class="dim">Tomorrow is ${at7(1).name.replace(/^[A-Z](?!IP)/, c => c.toLowerCase())}. ${at7(1).s}.</p>`;
      const list = d.tasks.map((t, i) => { const T = TASKS[t.k], full = t.v >= t.n, many = t.n > 1, fmt = t.k === 'hot' ? v => Math.floor(v / 60) + ' min' : ['tips', 'earn'].includes(t.k) ? money : num; return row3(pic(T.i), T.t(t.n), full ? 'Finished' : many ? `${fmt(t.v)} of ${fmt(t.n)}` : T.s, t.paid ? '<strong class="got1">Collected</strong>' : full ? `<button class="buy" data-act="task" data-v="${i}">Collect<small>+${money(s.taskPay(i))}</small></button>` : swapping ? `<button class="alt" data-act="swaptask" data-v="${i}">Change</button>` : `<button class="buy alt" data-act="taskgo" data-v="${i}">Go<small>+${money(s.taskPay(i))}</small></button>`, t.paid ? '' : barOf(t.v / t.n), full && !t.paid ? 'ready' : t.paid ? 'past' : ''); }).join('');
      const bonus = row3(pic('today'), 'Finish all three', d.bonus ? 'Well done' : `${d.tasks.filter(t => t.paid).length} of 3 collected`, d.bonus ? '<strong class="got1">Collected</strong>' : s.all3 ? `<button class="buy" data-act="all3">Collect<small>+${money(s.worth(Daily.ALL))}</small></button>` : `<strong>+${money(s.worth(Daily.ALL))}</strong>`, '', s.all3 && !d.bonus ? 'ready' : d.bonus ? 'past' : '');
      const change = !left ? '' : swapping ? '<button class="alt" data-act="swapmode">Keep them all</button>' : d.swap ? `<button class="ad" data-act="swapad">${PLAY}<span><small>Watch ad</small>Change another</span></button>` : '<button class="alt" data-act="swapmode">Change one for free</button>';
      const at = WEEK[WEEK.length - 1].at, week = `<div class="week"><div class="track">${barOf(d.done / at)}${WEEK.map((k, i) => { const was = i < d.step, now = i === d.step && s.stepReady(); return `<button data-act="step" data-v="${i}" ${now ? '' : 'disabled'} style="--x:${k.at / at * 100}%" class="${was ? 'was' : now ? 'on' : ''}" aria-label="${k.at} targets${was ? ', collected' : now ? ', collect' : ''}">${pic(stepIcon(k))}<small>${k.at}</small></button>`; }).join('')}</div><p>${s.stepReady() ? `<b>Your prize for ${WEEK[d.step].at} targets is ready</b>` : d.step >= WEEK.length ? 'You won everything this week' : `<b>${many(WEEK[d.step].at - d.done, 'more target', 'more targets')}</b> to the next prize`}${d.prize && d.step < WEEK.length ? `. The big one: ${ITEMS[d.prize].name}` : ''}</p>${s.stepReady() ? `<button data-act="step">Collect</button>` : ''}</div>`;
      const present = s.giftReady ? '<button class="go" data-act="gift"><span>Open today’s gift<small>One every day you play</small></span></button>' : '';
      return `${present}${nightCard()}<h3>Tonight’s targets</h3><p class="dim">They count while you play. New ones in ${restOfDay()}.</p>${list}${bonus}${change ? `<div class="btns">${change}</div>` : ''}<h3>This week <small>${many(d.done, 'target', 'targets')} done, ${many(s.weekLeft, 'day', 'days')} left</small></h3>${week}<h3>Daily gift</h3>${calendar()}<p class="dim">${s.giftReady ? 'Today’s gift is waiting for you.' : `Your next gift is ready in ${restOfDay()}.`} If you miss a day, it waits for you.</p>${nights}`;
    },
    medals() {
      const s = home, n = s.medals, nx = SHELF.find(k => n < k[0]), list = FEATS.map(f => { const has = s.feats[f.id] || 0, to = s.reached(f), v = f.v(s), at = f.at[Math.min(has, 3)]; return { f, has, to, v, at, p: has > 3 ? -1 : to > has ? 2 : v / at }; }).sort((a, b) => b.p - a.p);
      const shelf = `<ol class="shelf">${SHELF.map(([at, id]) => `<li class="${n >= at ? 'was' : nx && nx[1] === id ? 'on' : ''}">${pic(id)}<small>${at}</small></li>`).join('')}</ol>`;
      return `<p class="dim">Medals bring money and pieces that are not for sale. They stay yours in every city.</p><div class="prize">${shelf}<p>${nx ? `<b>${many(nx[0] - n, 'more medal', 'more medals')}</b> for the ${ITEMS[nx[1]].name.toLowerCase()}` : 'You have every prize piece on this shelf'}</p></div>${s.ready > 1 ? `<button class="go" data-act="feats"><span>Collect all<small>${many(s.ready, 'medal', 'medals')}</small></span><em>+${money(list.reduce((m, k) => { for (let i = k.has; i < k.to; i++) m += s.worth(STEPPAY[i]); return m; }, 0))}</em></button>` : ''}${list.map(({ f, has, to, v, at, p }) => { const say = f.say || (f.t(2).includes('$') ? money : num); return row3(`<span class="pc">${pic(f.i)}${has ? `<b class="lv r${has}"><span class="sr">${STEPS[has - 1]}</span>${svg('M10 1.500l2.500 5.700 6.100.600-4.600 4.100 1.300 6L10 14.800 4.700 17.900l1.300-6L1.400 7.800l6.100-.600z')}</b>` : ''}</span>`, f.name, has > 3 ? 'All four medals won' : f.t(p > 1 ? f.at[to - 1] : at), has > 3 ? '<strong>Diamond</strong>' : p > 1 ? `<button class="buy" data-act="feat" data-v="${f.id}">${STEPS[to - 1]}<small>Collect</small></button>` : `<strong class="step r${has + 1}">${STEPS[has]}</strong>`, has > 3 ? '' : p > 1 ? '' : `${barOf(p)}<small>${say(v)} of ${say(at)}</small>`, p > 1 ? 'ready' : ''); }).join('')}`;
    },
    goals() {
      const s = home, g = GOALS[s.goal], card = (q, i) => row3(pic(goalArt(q)), q.t, q.s, i === s.goal ? s.goalDone ? `<button class="buy" data-act="claim">Collect<small>+${money(s.price(q.r))}</small></button>` : `<button class="buy alt" data-act="goalgo">Go<small>+${money(s.price(q.r))}</small></button>` : `<strong>+${money(s.price(q.r))}</strong>`, i === s.goal && !s.goalDone ? barOf(q.p(s)) : '', i === s.goal ? s.goalDone ? 'ready' : 'on' : 'later');
      return `<p class="dim">${g ? 'One step after the other. The gold card on the main screen always shows the next one.' : 'You finished every goal. Go viral and take your club to the next city.'}</p>${barOf(s.goal / GOALS.length)}<h3>${g ? 'Now' : ''}</h3>${GOALS.slice(s.goal, s.goal + 8).map((q, i) => (i === 1 ? '<h3 class="sub">After that</h3>' : '') + card(q, s.goal + i)).join('')}${GOALS.length > s.goal + 8 ? `<p class="dim">And ${GOALS.length - s.goal - 8} more.</p>` : ''}`;
    },
  };
  // The daily gift, first closed and then open
  function giftBox(R) {
    const d = home.daily, k = (d.gifts + (R ? -1 : 0)) % 7;
    if (!R) return dialog(`${pic('gift')}<h2>Gift ${k + 1} of 7</h2>${calendar()}<div class="btns stick"><button data-act="opengift">Open it</button></div>`);
    const what = [R.cash && `+${money(R.cash)}`, R.hours && `${R.hours} h of building done`, R.star && `${STARS.find(x => x.id === R.star).name} is coming`, R.piece && ITEMS[R.piece].name].filter(Boolean), sub = R.piece ? 'It waits for you in the shop, under Prizes.' : R.star ? 'They come for free tonight.' : R.hours ? 'All your running upgrades are ahead of time.' : 'It is in your pocket.';
    dialog(`${pic(R.piece || R.star || (R.hours ? 'builder' : 'cash'))}<h2>${what[0]}</h2><p class="mid">${what.length > 1 ? what.slice(1).join(' and ') + '. ' : ''}${sub}</p>${nightCard()}<h3>Your targets for tonight</h3><ul class="plan">${d.tasks.map(t => `<li>${pic(TASKS[t.k].i)}${TASKS[t.k].t(t.n)}</li>`).join('')}</ul><div class="btns stick"><button data-act="close">Let’s go</button></div>`);
  }
  // Shown by itself once a day, when nothing else is going on. New players first get to know the club.
  // The tour of the game: by itself for a new player, and again whenever somebody asks for it
  function tour(first) {
    tourDue = false; cancel(); target = 0; menu = ''; view.zoom = 1; view.pan = [0, 0]; render(true); Tour.start({ sim: home, pic, arts, end() { store.set(TOUR, 1); save(); render(true); } }, first);
  }
  function offer() {
    if ($('dlg').open || visit || behind || owed > 2000 || Ads.busy || Tour.active || !$('trip').hidden) return; if (tourDue) return tour(true);
    if (wins.length) { const l = wins.splice(0); Sound.fx('win'); return dialog(`${l.length > 1 ? `<div class="won">${l.map(pic).join('')}</div>` : pic(l[0])}<h2>You won ${l.length > 1 ? l.length + ' prizes' : `the ${ITEMS[l[0]].name.toLowerCase()}`}</h2><p class="mid">${l.length > 1 ? l.map(id => ITEMS[id].name).join(', ') + '. They are' : 'It is'} yours for good, in every city.</p><div class="btns stick"><button class="alt" data-act="close">Later</button><button data-act="prize" data-v="${l[0]}">Place ${l.length > 1 ? 'the first' : 'it'} now</button></div>`); }
    if (home.giftReady && asked !== home.daily.day && !menu && !ghost && (home.goal > 3 || home.daily.days > 1)) { asked = home.daily.day; giftBox(); }
  }

  // What can be changed about a piece, and how each choice is called
  const tabsOf = o => { const it = ITEMS[o.id], k = Models.options(o.id); return [it.designs && ['v', 'Design'], it.words && ['t', 'Words'], it.tint && ['c', 'Colour'], it.tint && k.glow && ['g', 'Glow'], k.cloth && ['f', 'Fabric'], k.metal && ['m', 'Metal']].filter(Boolean); };
  // The panel of one piece: its level, what the next one gives, and what else you can do with it
  function panel() {
    const s = home, o = s.byUid(sel), id = o.id, it = ITEMS[id], L = s.lvOf(id), k = D.rankOf(L), nx = RANKS[k + 1], n = s.items.filter(x => x.id === id).length, now = D.says(id, L), then = D.says(id, L + 1);
    const go = s.upOf(id) ? `<div class="job"><div><strong>Level ${L + 1} in ${left(id)}</strong>${meter(id)}</div>${adBtn(id)}</div>`
      : s.works.length >= s.crew ? '<button class="go alt" data-act="open" data-v="up"><span>Your builders are busy<small>See what they are working on</small></span></button>'
      : `<button class="go" data-act="up" data-v="${id}" data-cost="${s.upCost(id)}"><span>Upgrade to level ${L + 1}<small>${CLOCK}${span(s.upTime(id))}</small></span><em>${money(s.upCost(id))}</em></button>`;
    return `<header><span class="pc t${it.tier}">${shot(id, L, o)}</span><div><h2>${it.name}</h2>${tierStars(it.tier)}<p class="rank r${k}"><b>${RANKS[k][1]}</b>${nx ? `<small>${nx[1]} at level ${nx[0]}</small>` : ''}</p>${nx ? `<i><b style="width:${(L - RANKS[k][0]) / (nx[0] - RANKS[k][0]) * 100}%"></b></i>` : ''}</div>${CLOSE}</header>
      <div class="stats">${now.map(([t, v], i) => `<div><small>${t}</small><p class="gain">${v}${then[i][1] === v ? '' : `<b><span class="sr"> then </span>${then[i][1]}</b>`}</p></div>`).join('')}</div>
      <div class="main">${go}${n > 1 ? `<p class="dim">All ${n} of these get better together.</p>` : ''}</div>
      <div class="acts">${SWAPS.includes(it.kind) ? '<button class="alt" data-act="change">Change</button>' : ''}${it.kind === 'dj' ? '<button class="alt" data-act="open" data-v="music">Music</button>' : ''}${tabsOf(o).length ? '<button class="alt" data-act="dress">Style</button>' : ''}<button class="alt" data-act="moveitem">Move</button>${it.prize ? '<button class="alt" data-act="sell">Put away</button>' : `<button class="alt ${sure === sel ? 'sure' : ''}" data-act="sell">${sure === sel ? 'Sure?' : 'Sell'}</button>`}</div>`;
  }
  // What a piece does for the club, in a few words
  const isNew = i => i.lvl > 1 && i.lvl === home.level;
  function perk(i) {
    const n = i.guest ? i.guest.length : 0;
    switch (i.kind) {
      case 'bar': return ['Beer', 'Cocktails', 'Old fashioneds', 'Champagne', 'Bottle service'][i.menu] + `, ${i.store} a refill`;
      case 'dance': return `Holds ${i.w * i.d}, tips x${i.tip}`;
      case 'dj': return `Hype +${i.hype}${i.tip > 1 ? `, tips +${Math.round((i.tip - 1) * 100)}%` : ''}`;
      case 'speaker': return `Hype +${i.hype}, all tips +${Math.round((i.tip - 1) * 100)}%`;
      case 'vip': return `${Math.round(i.share * 100)}% VIPs, tips x${i.tip}`;
      case 'sofa': return `Seats ${i.seats.length}, tips x${i.tip}`;
      case 'table': return `Holds ${n}, tips x${i.tip}`;
      case 'plant': return `Calms guests +${i.calm}`;
      case 'game': return `${money(i.fee)} a go${n > 1 ? `, ${n} at once` : ''}`;
      case 'wc': return `${n} stalls, ${money(i.fee)} a visit`;
      case 'act': return `Hype +${i.hype}`;
      default: return `Luxury +${Math.round(i.decor * 10)}`;
    }
  }
  const canBuy = (id, i = ITEMS[id]) => home.store[id] > 0 || !i.prize && home.level >= i.lvl && !(i.max && home.items.some(o => o.id === id)) && home.cash >= (i.kind ? priceOf(id) : home.price(i.cost));
  // What the shop shows now: one kind of piece, or all that the last level brought. Cheapest first.
  const wares = () => Object.keys(ITEMS).filter(id => (cat === 'New' ? isNew(ITEMS[id]) : ITEMS[id].cat === cat || cat === 'Prizes' && home.store[id] > 0) && (only === 'all' || (only === 'can' ? canBuy(id) : home.items.some(o => o.id === id)))).sort((a, b) => cat === 'Prizes' && !!home.store[b] - !!home.store[a] || ITEMS[a].cost - ITEMS[b].cost);
  function shop() {
    const s = home, card = (attr, on, art, name, note, foot, t = 0) => `<button ${attr} class="${on ? 'on' : ''} t${t}">${art}<span>${name}${note ? `<small>${note}</small>` : ''}</span><em>${foot}</em></button>`;
    if (menu === 'style' && cat === 'Looks') {
      const at = (style, n, v) => { const c = s.lookCost(style), on = wearing(style); return card(`data-act="wear" data-v="${v}" ${c ? `data-cost="${c}"` : ''}`, on, pic('~' + JSON.stringify(['look', style])), esc(n), '', c ? on ? 'Trying' : money(c) : on ? 'In use' : 'Use'); };
      return s.looks.map((l, i) => at(l.style, l.name, 'm' + i)).join('') + LOOKS.map((l, i) => at(l.style, l.name, 'l' + i)).join('');
    }
    if (menu === 'style') {
      const k = PARTS[cat], now = s.design(k).id, art = id => { if (k !== 'light') return pic(styleArt(k, id)); const [a, b] = id === 'own' ? [s.style.light.a, s.style.light.b] : LIGHTS[id] || s.cityInfo.light; return `<u class="paint" style="background:radial-gradient(circle at 22% 0,${a},transparent 70%),radial-gradient(circle at 82% 100%,${b},transparent 70%),#0b0a0e"></u>`; };
      return Object.entries(STYLE[k].opts).map(([id, o]) => { const own = s.owns(k, id), on = now === id, p = s.price(o.cost); return card(`data-act="try" data-k="${k}" data-v="${id}" ${own ? '' : `data-cost="${p}"`}`, on, art(id), o.n, '', on ? own ? 'In use' : 'Trying' : own ? 'Use' : money(p)); }).join('');
    }
    if (menu === 'dress') {
      const o = s.byUid(sel), pickOne = (list, k) => list.map((n, i) => card(`data-act="part" data-v="${i}"`, (o[k] || 0) === i, pic(artOf(o.id, { ...o, [k]: i })), n, '', (o[k] || 0) === i ? 'In use' : 'Use')).join('');
      if (tab === 't') return `<div class="say"><label for="says">Words on it</label><input id="says" maxlength="${ITEMS[o.id].words}" value="${esc(o.t)}" placeholder="${esc(s.name)}" autocomplete="off"></div>`;
      if (tab === 'v') return pickOne(ITEMS[o.id].designs, 'v'); if (tab === 'f') return pickOne(CLOTHS.map(c => c[0]), 'f'); if (tab === 'm') return pickOne(METALS.map(c => c[0]), 'm');
      const own = Models.dressed({ id: o.id, c: tab === 'g' ? o.c : 0 }, view.light); return `<div class="pal">${dots(D.hexOf(o[tab] || 0), `linear-gradient(135deg,${own.A} 50%,${own.B} 50%)`)}</div>`;
    }
    const list = wares(); if (!list.length) return `<p class="none dim">${only === 'mine' ? 'You have none of these yet.' : 'Nothing here you can buy right now. Sell a few more drinks.'}</p>`;
    return list.map(id => { const i = ITEMS[id], free = s.store[id]; if (i.prize && !free) { const on = s.items.some(o => o.id === id); return card(on ? `data-act="piece" data-v="${id}"` : `data-act="rewards" data-v="${SHELF.some(k => k[1] === id) ? 'medals' : 'today'}"`, false, `${tierStars(i.tier)}${shot(id, 0)}`, i.name, perk(i), on ? 'In your club' : Daily.howTo(id), i.tier).replace('class="', on ? 'class="' : 'class="win '); } const lock = !free && s.level < i.lvl, have = s.items.filter(o => o.id === id).length, off = lock || i.max && have, c = s.tag(id), old = i.kind && oldFor(id), L = old ? s.headStart(old.id, id) : s.lvOf(id); return card(`data-act="pick" data-v="${id}" ${off ? 'disabled' : `data-cost="${i.kind && !lock ? priceOf(id) : c}"`}`, ghost ? ghost.id === id : have && i.kind, `${tierStars(i.tier)}${shot(id, L > 1 ? L : 0)}`, i.name, [i.good && `<b>${i.good}</b>`, perk(D.atLevel(id, L))].filter(Boolean).join(''), free ? free > 1 ? `Yours, ${free}x` : 'Yours, free' : lock ? 'Level ' + i.lvl : i.max && have ? 'In your club' : money(c), i.tier); }).join('');
  }
  const wearing = style => home.lookParts(style).every(k => { const d = home.design(k), [id, a = '', b = ''] = style[k]; return d.id === id && (k === 'light' ? id !== 'own' || d.a === a && d.b === b : d.c === a && (d.r || '') === b); });
  // The row under the designs: colours, settings, and the button that keeps what you are trying on
  function tones() {
    const s = home; if (menu === 'dress') { const o = s.byUid(sel), n = s.items.filter(k => k.id === o.id).length; return n > 1 ? `<div class="scroll"></div><button class="alt" data-act="alike">Same on all ${n}</button>` : ''; } const seg = (act, l) => `<div class="seg">${l.map(([v, t, on, a = '']) => `<button data-act="${act}" data-v="${v}" ${a} aria-pressed="${!!on}">${t}</button>`).join('')}</div>`; let row = '';
    if (menu === 'build') return ghost ? '' : `<div class="scroll">${seg('only', [['all', 'All', only === 'all'], ['can', 'Can buy', only === 'can'], ['mine', 'In your club', only === 'mine']])}</div>`; if (menu !== 'style') return '';
    const k = PARTS[cat], d = k && s.design(k);
    if (cat === 'Looks') { const i = s.looks.findIndex(l => wearing(l.style)); row = i >= 0 ? `<button class="alt" data-act="droplook" data-v="${i}">Delete ${esc(s.looks[i].name)}</button>` : s.trial ? '<p class="dim">You are trying this on. It is yours once you buy it</p>' : `<button class="alt" data-act="savelook" ${s.looks.length > 5 ? 'disabled' : ''}>Save this look<small>${s.looks.length} of 6</small></button>`; }
    else if (k === 'show') row = Object.entries(AIR).map(([a, [n, l]]) => `<span class="set"><b>${n}</b>${seg('air', l.map((t, i) => [i, t, s.air[a] === i, `data-k="${a}"`]))}</span>`).join('');
    else if (k === 'light') { const l = s.lightColors; row = seg('lamp', ['a', 'b'].map((v, i) => [v, `<u style="background:${l[i]}"></u>Light ${i + 1}`, lamp === v])) + dots(l[lamp === 'a' ? 0 : 1], ''); }
    else if (d.id !== 'none' && d.id !== 'house') { const [A, B] = s.lightColors, r = k === 'path' && dyed === 'r', own = r ? '#7d1022' : STYLE[k].opts[d.id].c || (k === 'wall' ? s.cityInfo.wall : `linear-gradient(135deg,${A} 50%,${B} 50%)`); row = (k === 'path' ? seg('dyed', [['c', 'Carpet', !r], ['r', 'Ropes', r]]) : '') + dots(r ? d.r : d.c, own); }
    return row && `<div class="scroll">${row}</div>`;
  }
  // The piece a new model would replace: your only DJ booth, or your simplest bar or floor below its class.
  // If you tapped a piece and chose Change, it is that piece.
  function oldFor(id) { const i = ITEMS[id], T = target && home.byUid(target); if (T && i.kind && ITEMS[T.id].kind === i.kind) return T.id === id ? null : T; if (!SETS.includes(i.kind)) return null; const l = home.kind(i.kind).filter(o => o.id !== id && (i.max || ITEMS[o.id].cost < i.cost)); return l.sort((a, b) => ITEMS[a.id].cost - ITEMS[b.id].cost)[0] || null; }
  const priceOf = id => { const o = !home.store[id] && oldFor(id); return o ? home.swapCost(o.uid, id) : home.tag(id); };

  const goalArt = g => g.go[0] === 'pick' ? g.go[1] : g.go[0] === 'shop' ? { Bars: 'bar_cocktail', 'DJ booths': 'dj_club', 'Dance floors': 'dance_led', 'VIP lounges': 'vip_booth', 'Wall decor': 'w_neon', Ceiling: 'c_ufo', Games: 'g_arcade', Prizes: 'p_cup' }[g.go[1]] || 'gem' : { tips: 'cash', restock: 'drink', promo: 'promo', music: 'vinyl', up: 'up', bar: 'up', staff: 'staffIcon', crew: 'staffIcon', style: 'style', expand: 'expand', build: 'sofaIcon', stars: 'star', today: 'today', medals: 'medal' }[g.go[1] || g.go[0]];
  // A builder is free and there is money for something to upgrade
  const idleUp = () => home.works.length < home.crew && home.items.some(o => !home.upOf(o.id) && home.cash >= home.upCost(o.id));
  // The one thing worth doing now: an urgent problem, or the next goal.
  function next() {
    const s = home, empty = Object.keys(JOBS).find(j => !s.boss(j)), nx = SIZES[s.room + 1], warn = (k, t, d, b, go, i) => ({ k, warn: 1, t, s: d, b, go, i, p: 0 });
    let a = null; const g = GOALS[s.goal];
    if (g && s.goalDone) return { k: 'g' + s.goal, t: g.t, s: 'Finished', b: '+' + money(s.price(g.r)), go: ['claim'], i: 'goal', p: 1, done: 1 };
    if (s.stock <= Math.max(4, s.maxStock * .15) && !(s.boss('bar') && s.cash >= 20)) a = warn('stock', 'The bar is almost dry', 'No drinks means angry guests', 'Refill', ['restock'], 'drink');
    else if (!s.has('bar')) a = warn('bar', 'You have no bar', 'Drinks are how you make money', 'Build', ['pick', 'bar'], 'bar');
    else if (!s.has('dance')) a = warn('dance', 'You have no dance floor', 'Dancers leave tips', 'Build', ['pick', 'dance'], 'dance');
    else if (!s.has('dj')) a = warn('dj', 'You have no DJ', 'It is very quiet in here', 'Build', ['pick', 'dj'], 'dj');
    else if (s.goal > 7 && s.tickets.length > 5) a = warn('line', 'Guests are waiting for drinks', 'Hire or train a bartender', 'Staff', ['open', 'crew'], 'r_bartender');
    else if (s.goal > 7 && s.guests.filter(q => q.bladder > 75).length > 5) a = warn('wc', 'Long line for the restroom', 'Add another one', 'Build', ['pick', 'wc'], 'wc');
    if (a && (a.k === 'stock' || alarm.k === a.k && ++alarm.n > 8)) return a; if (!a) alarm = { k: '', n: 0 }; else if (alarm.k !== a.k) alarm = { k: a.k, n: 0 };
    const won = s.daily.tasks.findIndex(t => t.v >= t.n && !t.paid); if (won >= 0) return { k: 't' + won, t: TASKS[s.daily.tasks[won].k].t(s.daily.tasks[won].n), s: 'Target finished', b: '+' + money(s.taskPay(won)), go: ['task', won], i: 'today', p: 1, done: 1 };
    if (s.all3 && !s.daily.bonus) return { k: 't3', t: 'All three targets done', s: 'Here is something extra', b: '+' + money(s.worth(Daily.ALL)), go: ['all3'], i: 'today', p: 1, done: 1 };
    if (s.canOpen) return { k: 'viral', t: 'You went viral', s: 'Pick your next city', b: 'Choose', go: ['open', 'world'], i: 'world', p: 1, done: 1 };
    if (!s.stats.ups && s.goal > 3) return { k: 'levels', t: 'New: upgrade your bar', s: 'Every piece has levels now', b: 'Go', go: ['piece', 'bar'], i: 'up', p: 0 };
    if (!s.life.drops && s.goal > 3 && !s.whyNotDrop) return { k: 'bass', t: 'New: drop the bass', s: 'The whole club jumps, and it pays', b: 'Drop it', go: ['bass'], i: 'bass', p: 1 };
    if (g) return { k: 'g' + s.goal, t: g.t, s: g.s, b: 'Go', go: g.go, i: goalArt(g), p: g.p(s) };
    if (empty && s.cash >= s.bossCost) return { k: 'boss', t: `You have no ${JOBS[empty].title.toLowerCase()}`, s: JOBS[empty].text, b: 'Assign', go: ['who', empty], i: 'staffIcon', p: 0 };
    if (idleUp()) return { k: 'idle', t: 'A builder is free', s: 'Pick your next upgrade', b: 'Go', go: ['open', 'up'], i: 'builder', p: 0 };
    const due = s.daily.tasks.map((t, i) => [t, i]).filter(([t]) => t.v < t.n).sort(([a], [b]) => b.v / b.n - a.v / a.n)[0]; if (due) { const T = TASKS[due[0].k]; return { k: 'd' + due[1], t: T.t(due[0].n), s: 'Target for tonight', b: 'Go', go: ['taskgo', due[1]], i: T.i, p: due[0].v / due[0].n }; }
    return nx ? { k: 'nx', t: `Become a ${nx.name.toLowerCase()}`, s: `Room for ${nx.cap} guests`, b: 'Go', go: ['open', 'expand'], i: 'expand', p: s.cash / s.price(nx.cost) } : s.viral ? { k: 'away', t: `Your club in ${CITIES[s.mine.find(c => !c.viral).city % CITIES.length].name} needs you`, s: 'Make it go viral to open a new city', b: 'Travel', go: ['open', 'world'], i: 'world', p: 0 } : { k: 'fame', t: `Go viral in ${s.cityInfo.name}`, s: `${num(s.fame)} of ${num(s.cityInfo.goal)} popularity`, b: 'Stars', go: ['open', 'stars'], i: 'star', p: s.fame / s.cityInfo.goal };
  }
  let todo = { go: [] };

  const set = (id, t) => { t = String(t); if ($(id).textContent !== t) $(id).textContent = t; }, pct = p => Math.max(0, Math.min(100, p)) + '%', src = (el, k) => { if (el.dataset.k !== k) { el.dataset.k = k; el.src = thumbs[k]; } };
  function render(force) {
    if (menu === 'dress' && !home.byUid(sel)) menu = ''; if (menu !== 'style') home.trial = null; if (menu === 'build' && cat === 'New' && !Object.values(ITEMS).some(isNew)) cat = 'Bars';
    const s = cur(), h = home, st = $('stage').classList, one = menu === 'piece' && !!home.byUid(sel) && !ghost && !visit; st.toggle('menu', !!menu && !strip() && menu !== 'piece'); st.toggle('shop', strip() || !!ghost || one); st.toggle('place', !!ghost && !wideScreen()); st.toggle('visit', !!visit);
    set('name', s.name); set('where', `${s.cityInfo.name}, ${s.guests.filter(g => g.state !== 'queue').length} of ${s.cap} guests`); set('lvl', h.level); $('me').style.setProperty('--p', h.xp / h.xpNeed * 100);
    $('turn').setAttribute('aria-label', Frame.wide ? 'Turn to upright view' : 'Turn to sideways view'); set('pop', num(s.fame)); set('lux', num(s.luxury)); s.lightColors.forEach((c, i) => document.documentElement.style.setProperty(i ? '--b' : '--a', c)); $('rate').firstChild.style.setProperty('--p', s.rating); $('rate').setAttribute('aria-label', (s.rating / 20).toFixed(1) + ' of 5 stars');
    const tr = TRACKS[h.track], T = h.tier; set('trk', tr.name); set('gen', `${tr.genre}, crowd is ${HYPE[T][0].toLowerCase()}`); $('hypeb').style.width = pct(h.hype); set('mult', 'x' + h.mult); $('now').dataset.t = T; $('now').classList.toggle('on', h.has('dj'));
    const cd = h.cool.promo || 0, wait = cd > 0 && !(h.promoT > 0); set('promol', h.promoT > 0 ? 'Running' : 'Promote'); set('promot', h.promoT > 0 ? Math.ceil(h.promoT) + 's' : wait ? clock(cd * 1000) : money(h.promoCost)); $('promo').classList.toggle('run', h.promoT > 0); $('promo').classList.toggle('wait', wait); $('promo').setAttribute('aria-label', wait ? 'Promote your club. Watch an ad to do it right now' : `Promote your club for ${money(h.promoCost)}`);
    const ask = h.ask, askN = ask < 0 ? 0 : h.asks[ask]; $('ask').hidden = ask < 0; if (ask >= 0) { set('askt', `${askN} guests want ${GENRES[ask]}`); set('asks', h.boss('music') ? `${D.person(h.boss('music').id).name} will play it soon` : h.takes ? 'Your DJ will play it soon' : `Now playing ${tr.genre}`); }
    const ready = !h.whyNotDrop, on = h.dropT > 0; $('bass').style.setProperty('--p', on ? h.dropT / 16 * 100 : h.charge); $('bass').classList.toggle('ready', ready); $('bass').classList.toggle('on', on); $('bass').hidden = !h.has('dj'); set('bassl', on ? h.rising ? 'Wait…' : 'Boom!' : 'Drop'); set('bassn', on ? '' : ready ? money(h.dropPay * h.bonus) : h.charge < 100 ? Math.floor(h.charge) + '%' : 'Soon'); $('bass').setAttribute('aria-label', ready ? `Drop the bass. Pays about ${money(h.dropPay * h.bonus)}` : `Drop the bass. ${h.whyNotDrop}`);
    todo = next(); set('todot', todo.t); set('todos', todo.s); set('todog', todo.b); $('todob').style.width = pct(todo.p * 100); src($('todoi'), todo.i); $('todo').classList.toggle('warn', !!todo.warn); $('todo').classList.toggle('done', !!todo.done);
    const tip = h.tipTotal; set('tipn', money(tip)); $('tips').classList.toggle('none', tip < 1); $('tips').classList.toggle('full', h.tips >= h.jarMax);
    $('tankb').style.height = pct(h.stock / h.maxStock * 100); set('tankn', h.stock); set('tankc', h.stock < h.maxStock ? money(Math.min(h.restockCost, Math.max(2, h.cash))) : 'Full'); $('tank').classList.toggle('low', h.stock <= h.maxStock * .3); $('tank').setAttribute('aria-label', `Drinks ${h.stock} of ${h.maxStock}. Tap to refill for ${money(h.restockCost)}`);
    const D3 = h.daily.tasks, call = waits() + h.ready; $('day').hidden = !D3.length || h.goal < 3 && h.daily.days < 2; set('dayn', `${D3.filter(t => t.v >= t.n).length}/${D3.length}`); $('dayu').hidden = !call; set('dayu', call); $('day').setAttribute('aria-label', `Goals and rewards. ${D3.filter(t => t.v >= t.n).length} of ${D3.length} targets done${call ? `, ${call} to collect` : ''}`);
    // badges: something here is affordable right now
    const nx = SIZES[h.room + 1], better = SETS.filter(k => Object.keys(ITEMS).some(id => ITEMS[id].kind === k && ITEMS[id].tier > h.best(k) && h.level >= ITEMS[id].lvl && h.cash >= priceOf(id))).length;
    const can = { build: better, up: nx && h.cash >= h.price(nx.cost) || idleUp(), staff: h.goal > 7 && h.cash >= h.bossCost && Object.keys(JOBS).some(j => !h.boss(j)), stars: !h.guests.some(g => g.star) && STARS.filter(x => h.level >= x.lvl && !(h.cool[x.id] > 0) && h.cash >= h.starCost(x)).length, world: h.canOpen };
    for (const j of ['bar', 'tips', 'music', 'promo']) { const m = h.boss(j), i = $('m_' + j); i.hidden = !m; if (m) src(i, 'f_' + m.id); }
    const dock = DOCK.map(([k, n, i]) => `<button data-act="open" data-v="${k}" aria-current="${menu === k || k === 'staff' && menu === 'who'}">${pic(i)}${n}${can[k] ? `<u>${can[k] === true ? '!' : can[k]}</u>` : ''}</button>`).join(''); fill($('dock'), dock);
    $('strip').hidden = !strip() || !!visit || !!ghost && low(); if (strip()) {
      $('goods').className = menu;
      const l = menu === 'dress' ? tabsOf(h.byUid(sel)) : CATS[menu].filter(c => c !== 'New' || Object.values(ITEMS).some(isNew)).map(c => [c, SHORT[c] || c]), at = menu === 'dress' ? tab : cat, box = $('cats'), goods = $('goods'), x = goods.scrollLeft;
      if (fill(box, l.map(([v, n]) => `<button data-act="cat" data-v="${v}" aria-current="${v === at}">${n}</button>`).join('') + CLOSE) && box.at !== menu + at) { box.at = menu + at; const e = box.querySelector('[aria-current=true]'); if (e) box.scrollLeft = e.offsetLeft - (box.clientWidth - e.offsetWidth) / 2; }
      if (fill(goods, shop())) { const same = goods.at === menu + at + sel + only; goods.scrollLeft = same ? x : 0; if (!same) { goods.at = menu + at + sel + only; const e = menu !== 'build' && goods.querySelector('.on'); goods.scrollTop = 0; if (e) { goods.scrollLeft = e.offsetLeft - (goods.clientWidth - e.offsetWidth) / 2; goods.scrollTop = e.offsetTop - goods.offsetTop - (goods.clientHeight - e.offsetHeight) / 2; } } }
      fill($('keep'), h.trial ? `<button class="alt" data-act="untry">Undo</button><button data-act="keep" data-cost="${h.trialCost}">${h.trialCost ? 'Buy ' + money(h.trialCost) : 'Keep it'}</button>` : '');
      const t = tones(), sc = $('tones').querySelector('.scroll'), y = sc ? sc.scrollLeft : 0; $('tones').hidden = !t; if (fill($('tones'), t)) { const e = $('tones').querySelector('.scroll'); if (e) e.scrollLeft = $('tones').at === at ? y : 0; $('tones').at = at; }
    }
    const shut = $('sheet').hidden; $('sheet').hidden = !menu || menu === 'piece' || strip() || !!visit; if (!$('sheet').hidden) { if (shut) $('body').scrollTop = 0;
      set('sheett', menu === 'who' ? `Choose your ${JOBS[job].title.toLowerCase()}` : TITLES[menu]); const html = pane[menu](), act = document.activeElement, typing = act && $('body').contains(act) && /INPUT|TEXTAREA/.test(act.tagName) && act.type !== 'range', held = !force && (typing || menu === 'world' && $('code') && $('code').value);
      if (html !== bodyNow && !held) { const y = $('body').scrollTop, code = $('code') && $('code').value; fill($('body'), bodyNow = html); $('body').scrollTop = y; if (code && $('code')) $('code').value = code; }
    } else bodyNow = $('body').now = '';
    $('piece').hidden = !one; if (one) fill($('piece'), panel()); else $('piece').now = ''; view.setPick(one ? home.byUid(sel) : null);
    fill($('marks'), visit || ghost || menu === 'style' || menu === 'dress' ? '' : home.works.map(u => `<button data-act="piece" data-v="${u.id}" aria-label="${ITEMS[u.id].name} is being upgraded"><span><u data-done="${u.id}">${RISE}</u>${left(u.id)}</span></button>`).join('')); tick();
    $('visitbar').hidden = !visit; if (visit) { const v = `<h2>${esc(s.name)}</h2><p class="dim">Tap the floor to walk around.</p><div class="btns">${visit.key ? `<button data-act="cheer" ${(store.get(VISITS) || {})[visit.key] === today() ? 'disabled>Cheered today' : '>Cheer +$100'}</button>` : ''}<button class="alt" data-act="home">Go home</button></div>`; fill($('visitbar'), v); }
    document.querySelectorAll('[data-cost]').forEach(b => b.classList.toggle('poor', +b.dataset.cost > h.cash)); layout();
  }
  // Keep the club inside the free part of the screen, whatever is open.
  function layout() {
    const big = wideScreen(), top = $('top').offsetHeight - 14, side = !$('sheet').hidden ? 'sheet' : low() && !$('piece').hidden ? 'piece' : low() && !$('strip').hidden ? 'strip' : '', sheet = side === 'sheet', panel = side ? '' : ['strip', 'piece'].find(k => !$(k).hidden), base = panel ? $(panel).offsetHeight + (big ? 14 + Frame.safe.b : 0) : visit ? $('visitbar').offsetHeight + 14 + Frame.safe.b : sheet && !big ? $('sheet').offsetHeight : $('dock').offsetHeight + (big ? 14 + Frame.safe.b : 0);
    const cards = big ? $('cards').offsetHeight : $('todo').offsetHeight, ui = $('ui').style; ui.setProperty('--top', top + 'px'); ui.setProperty('--base', base + 'px'); ui.setProperty('--cards', (cards ? cards + 16 : 10) + 'px');
    Object.assign(view.want, { top: top + (cards && !big ? cards + 4 : 0), bottom: base + (big ? 6 : !menu && !visit ? Math.min(110, Math.max(14, Frame.h - base - top - cards - 270)) : 14), right: side && big ? $(side).offsetWidth : 0 });
  }

  // ---------- placing furniture ----------
  const onWall = id => ITEMS[id].layer === 'wall', size = g => { const it = ITEMS[g.id]; return g.r % 2 ? [it.d, it.w] : [it.w, it.d]; };
  function spot() {
    const c = $('spot'); c.hidden = !ghost || !!visit; if (c.hidden) { fill(c, ''); return; }
    const old = ghost.swap && home.byUid(ghost.swap), cost = old ? home.swapCost(ghost.swap, ghost.id) : home.tag(ghost.id), head = old ? home.headStart(old.id, ghost.id) : 1; fill(c, `<p class="${ghost.why ? 'no' : ''}">${ghost.why ? esc(ghost.why) : old ? `Replaces your ${ITEMS[old.id].name}${head > 1 ? `<small>Starts at level ${head}</small>` : ''}${ITEMS[ghost.id].max ? '' : '<small>Drag it away to keep both</small>'}` : onWall(ghost.id) ? 'Drag it along the walls' : 'Drag to move'}</p><div><button class="alt" data-act="cancel">Cancel</button><button class="alt" data-act="rotate">${onWall(ghost.id) ? 'Other wall' : 'Turn'}</button><button data-act="put" ${ghost.why ? 'disabled' : `data-cost="${ghost.uid ? 0 : cost}"`}>${ghost.uid || !cost ? 'Place' : cost < 0 ? 'Get ' + money(-cost) : (old ? 'Swap ' : '') + money(cost)}</button></div>`);
    const g = ghost, [w, d] = size(g), [px, py] = view.project(g.x + w / 2, g.y + d / 2), [, by] = view.project(g.x + w, g.y + d), W = c.offsetWidth, H = c.offsetHeight, want = view.want, lo = view.want.top + 4, hi = Frame.h - view.want.bottom - H + 6;
    c.style.transform = `translate(${Math.max(8, Math.min(Frame.w - W - 8, px - W / 2))}px,${Math.max(lo, Math.min(hi, by + 14 > hi ? py - 90 - H : by + 14))}px)`;
  }
  function aim(x, y, r) {
    if (r !== undefined) ghost.r = r;
    if (x !== undefined) { const [w, d] = size(ghost), n = home.grid.size, hung = onWall(ghost.id); ghost.x = hung && ghost.r ? 0 : Math.max(0, Math.min(n - w, x)); ghost.y = hung && !ghost.r ? 0 : Math.max(0, Math.min(n - d, y)); }
    if (!ghost.uid) { const k = ITEMS[ghost.id].kind, [w, d] = size(ghost), old = SWAPS.includes(k) && home.kind(k).find(o => { if (o.id === ghost.id) return false; if (ITEMS[k].max) return true; const [a, b] = size(o); return ghost.x < o.x + a && o.x < ghost.x + w && ghost.y < o.y + b && o.y < ghost.y + d; }); ghost.swap = old ? old.uid : 0; ghost.c = old ? old.c : 0; }
    ghost.why = home.whyNot(ghost.id, ghost.x, ghost.y, ghost.r, ghost.uid || ghost.swap); ghost.ok = !ghost.why; view.setGhost(ghost); spot();
  }
  const centre = (x, y) => { const [w, d] = size(ghost); aim(x - (w - 1 >> 1), y - (d - 1 >> 1)); };
  // The nearest stretch of wall to a point on the screen
  function toWall(px, py) { const t = view.wallAt(px, py), g = t || view.ground(px, py); if (!g) return; const r = t ? t[2] : g[0] < g[1] ? 3 : 0, at = g[r ? 1 : 0] - (ITEMS[ghost.id].w - 1 >> 1); aim(r ? 0 : at, r ? at : 0, r); }
  // Best free place: against a wall for tall things, near the middle for floors.
  // Avoids putting furniture on a dance floor or in a lounge, and lounges over furniture.
  function firstSpot(id) {
    const over = (id, x, y, r) => ITEMS[id].layer !== 'ceil' && G.footprint(id, x, y, r).some(([a, b]) => { const t = home.grid.at(a, b); return !t || (ITEMS[id].layer === 'obj' ? t.floor : t.obj); });
    const n = home.grid.size, it = ITEMS[id], all = [];
    if (onWall(id)) for (const r of [0, 3]) for (let i = 0; i <= n - it.w; i++) { const x = r ? 0 : i, y = r ? i : 0; all.push([x, y, r, G.footprint(id, x, y, r).filter(([a, b]) => home.grid.at(a, b).obj).length * 40 + Math.abs(i + it.w / 2 - n * .45) + (r ? .5 : 0)]); } // where no furniture hides it
    else for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const r of it.layer === 'obj' && it.guest && !it.open || it.kind === 'vip' ? [0, 3] : [0]) all.push([x, y, r, (over(id, x, y, r) ? 60 : 0) + (it.layer === 'floor' && it.kind !== 'vip' || it.layer === 'ceil' || it.open ? Math.hypot(x + it.w / 2 - n / 2, y + it.d / 2 - n / 2) : r ? x * 3 + Math.abs(y - n / 2) * .1 + .5 : y * 3 + Math.abs(x - n / 2) * .1)]);
    all.sort((a, b) => a[3] - b[3]); return all.find(([x, y, r]) => !home.whyNot(id, x, y, r)) || [n >> 1, n >> 1, 0];
  }
  // Where a new model goes: over the piece it replaces when it fits there, otherwise the best free place.
  function startSpot(id) {
    const o = oldFor(id); if (!o) return firstSpot(id); const n = home.grid.size, all = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const r of [o.r, 0, 3]) all.push([x, y, r, Math.hypot(x - o.x, y - o.y) + (r === o.r ? 0 : 2)]);
    all.sort((a, b) => a[3] - b[3]); return all.find(([x, y, r]) => !home.whyNot(id, x, y, r, o.uid)) || [o.x, o.y, o.r];
  }
  function cancel() { ghost = null; sel = sure = 0; if (menu === 'piece' || menu === 'dress') menu = ''; view.setGhost(null); spot(); }
  function show(uid) { cancel(); target = 0; sel = uid; menu = 'piece'; }
  function put() {
    if (!ghost) return; const g = ghost;
    if (g.uid) { if (home.move(g.uid, g.x, g.y, g.r)) { cancel(); Sound.fx('cash'); } }
    else if (g.swap) { if (home.swap(g.swap, g.id, g.x, g.y, g.r)) { Sound.fx('win'); toast(`${ITEMS[g.id].name} is in`); cancel(); if (!wideScreen() || target) menu = ''; target = 0; } }
    else if (home.place(g.id, g.x, g.y, g.r)) { Sound.fx('win'); toast(`${ITEMS[g.id].name} placed`); cancel(); target = 0; if (!wideScreen() && (SETS.includes(ITEMS[g.id].kind) || ITEMS[g.id].kind === 'wc')) menu = ''; }
    save(); render(true);
  }

  // ---------- saving ----------
  function save(now) { if (behind || owed > 2000 && !now) return; const ok = store.set(KEY, home); store.set(SEEN, Date.now()); if (!ok && saveOk) toast('This browser is not saving your progress'); saveOk = ok; }

  // ---------- the club goes on without you ----------
  // Time you were not here, whether the page was closed, in the background or on a sleeping phone, is played through quickly.
  function catchUp(ms) { behind = { run: home.away(ms) }; $('catch').hidden = false; }
  function catching() { const end = performance.now() + 24; let r; do r = behind.run.next(); while (!r.done && performance.now() < end); if (!r.done) return; behind = null; $('catch').hidden = true; home.events = home.events.filter(e => e.type === 'viral'); report(r.value); save(); render(true); }
  const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : num(n) + ' times', many = (n, one, more) => `${num(n)} ${n === 1 ? one : more}`;
  function report(R) {
    const s = home, L = R.log, q = n => Math.round(n || 0), T = s.team.filter(m => m.job); done = s.fresh.splice(0);
    if (R.hours < 1 / 6) { if (R.cash >= 1 && R.hours > 1 / 60) toast(`You made ${money(R.cash)} while you were away`, 'cash'); done.splice(0).forEach(u => { if (u.id[1] === ':') toast(`${D.person(u.id.slice(2)).name} is now level ${u.level}`, 'b_' + u.id.slice(2)); else { party(u.id); toast(`${ITEMS[u.id].name} is now level ${u.level}`, u.id); } }); return; }
    const did = { bar: q(L.refills) && `Refilled the bar ${times(q(L.refills))}`, music: q(L.tracks) && `Changed the music ${times(q(L.tracks))}`, tips: q(L.tips) && `Collected ${money(L.tips)} in tips`, door: q(L.cleaned) + q(L.kicked) && [q(L.cleaned) && `Cleaned up ${times(q(L.cleaned))}`, q(L.kicked) && `${q(L.cleaned) ? 'showed' : 'Showed'} ${many(q(L.kicked), 'guest', 'guests')} out`].filter(Boolean).join(', '), promo: q(L.promos) && `Ran ${many(q(L.promos), 'promotion', 'promotions')}`,
      stars: R.stars && `Booked ${STARS.find(x => x.id === R.stars.id).name} ${times(R.stars.n)}, +${num(R.stars.fame)} popularity`, build: R.built.length && `Started ${many(R.built.length, 'upgrade', 'upgrades')} for ${money(R.spent)}` };
    const line = (art, t, sub, more = '') => `<div class="row pic s">${art}<div><h3>${t}</h3><small>${sub}</small></div>${more}</div>`, fix = (j, t) => `<button class="alt" data-act="${j ? 'who' : 'team'}" data-v="${j}">${t}</button>`;
    const team = T.map(m => line(`<span class="pc">${pic('b_' + m.id)}${badge(m.lv)}</span>`, D.person(m.id).name, did[m.job] || 'Kept an eye on things')).join('');
    const miss = [!s.boss('bar') && R.dry && line(pic('drink'), `The bar ran dry after ${span(R.dry * 60)}`, 'A bar manager refills it', fix('bar', 'Assign')), !s.boss('tips') && R.lost >= 1 && line(pic('cash'), `${money(R.lost)} in tips got away`, 'The jar was full', fix('tips', 'Assign')), R.open < R.hours - .25 && line(pic('staffIcon'), `The club closed after ${span(R.open * 60)}`, T.length ? 'Better managers work longer' : 'Managers keep it open longer', fix('', T.length ? 'Train' : 'Assign'))].filter(Boolean).join('');
    // Everything that was finished, one picture each with its new level
    const last = new Map(done.map(u => [u.id, u.level])), news = last.size ? `<h3>${many(done.length, 'upgrade', 'upgrades')} finished</h3><div class="got">${[...last].map(([id, L]) => id[1] === ':' ? `<span class="pc" title="${D.person(id.slice(2)).name}">${pic('b_' + id.slice(2))}${badge(L)}</span>` : `<span class="pc t${ITEMS[id].tier}" title="${ITEMS[id].name}">${shot(id, L)}</span>`).join('')}</div>` : '';
    const extra = [R.fame > 0 && `+${num(R.fame)} popularity`, R.levels > 0 && `you reached level ${s.level}`].filter(Boolean).join(' and '), sums = many(q(L.drinks), 'drink', 'drinks') + ' sold'; gift = Math.max(0, R.cash);
    dialog(`<h2>While you were away</h2><p class="big">+${money(gift)}</p><p class="mid">${span(Math.floor(R.hours * 60 + .5))} away, ${sums}${extra ? `, ${extra}` : ''}.</p>${team}${news}${miss}${s.tips >= 1 ? line(pic('cash'), `${money(s.tips)} is in the tip jar`, 'Yours to collect') : ''}<div class="btns stick"><button data-act="welcome">Back to work</button>${gift ? `<button class="ad" data-act="double">${PLAY}<span><small>Watch ad</small>Double it: +${money(gift)}</span></button>` : ''}</div>`);
  }
  function go(data, key) { cancel(); menu = ''; visitAt = Date.now(); const sim = new Sim(data, { visiting: true }); sim.player.look = home.avatar; for (let i = 0; i < 900; i++) { sim.stock = sim.maxStock; sim.step(.05); } sim.events = []; visit = { sim, key }; home.visited(); view.zoom = 1; view.pan = [0, 0]; render(true); }
  function look() { have.me = view.personThumb(home.avatar); $('me').querySelector('img').src = thumbs.me; }

  // The way to another city: its picture fills the screen while the new street is built
  function trip(i, arrive) { cancel(); menu = ''; const t = $('trip'), t0 = performance.now(); t.style.backgroundImage = `url(img/${PHOTO[i]}.jpg)`; t.querySelector('strong').textContent = CITIES[i].name; t.hidden = false; t.classList.remove('off'); const go = () => { if (behind) return setTimeout(go, 100); arrive(); owed = 0; view.zoom = 1; view.pan = [0, 0]; codeShown = ''; look(); shownCash = home.cash; save(true); render(true); const end = () => performance.now() - t0 < 1700 ? setTimeout(end, 100) : (t.classList.add('off'), setTimeout(() => { t.hidden = true; }, 600)); requestAnimationFrame(() => requestAnimationFrame(end)); }; setTimeout(go, 520); }

  // Money from a reward: it flies from the middle of the list to the counter
  function paid(n) { Sound.fx('cash'); toast(`+${money(n)}`, 'cash'); const x = Frame.w / 2, y = Frame.h * .6; fly([[x - 30, y], [x + 10, y - 20], [x + 40, y + 10]]); save(); }

  const acts = {
    open(v) { if (v === 'friends' || v === 'world') { where = v === 'world' ? 'cities' : v; v = 'world'; } const room = v === 'expand'; if (room) v = 'up'; if (v === 'crew' || v === 'staff') teamTab = v === 'crew' ? v : 'boss'; if (v === 'crew') { v = 'staff'; menu = ''; } cancel(); target = 0; menu = menu === v || menu === 'who' && v === 'staff' ? '' : v; if (room) requestAnimationFrame(() => { const e = $('body').querySelector('.rooms'); e && e.scrollIntoView({ block: 'center' }); }); if (strip() && !CATS[menu].includes(cat)) cat = CATS[menu][0]; $('body').scrollTop = 0; }, shut() { if (menu === 'dress') { menu = 'piece'; return; } if (menu === 'who') { menu = 'staff'; return; } if (home.trial) toast('You kept your own look'); cancel(); target = 0; menu = ''; }, cat(v) { if (menu === 'dress') { tab = v; return; } cat = v; target = 0; if (ghost) cancel(); },
    piece(v) { const o = home.items.filter(k => k.id === v || ITEMS[k.id].kind === v).sort((a, b) => ITEMS[b.id].tier - ITEMS[a.id].tier)[0]; if (o) show(o.uid); },
    up(v) { if (home.startUp(v)) save(); }, rush(v) { const n = adCuts(v), p = v[1] === ':' && D.person(v.slice(2)), name = p ? p.name : ITEMS[v].name; watch('upgrade', n ? `Take ${span(n)} off` : 'Finish it now', () => { home.rush(v); if (home.upOf(v)) toast(`${name}: ${span(n)} off`, p ? 'b_' + p.id : v); }); },
    change() { const uid = sel, o = home.byUid(uid); acts.shop(ITEMS[o.id].cat); target = uid; }, shop(v) { cancel(); target = 0; menu = CATS.style.includes(v) ? 'style' : 'build'; cat = v; only = 'all'; }, only(v) { only = v; },
    dress() { const l = tabsOf(home.byUid(sel)); if (!l.length) return; menu = 'dress'; if (!l.some(t => t[0] === tab)) tab = l[0][0]; }, part(v) { home.restyle(sel, { [tab]: +v }); save(); },
    alike() { const o = home.byUid(sel), { c, g, f, m, v, t } = o, l = home.items.filter(k => k.id === o.id); for (const k of l) home.restyle(k.uid, { c, g, f, m, v, t }); toast(`All ${l.length} match now`, artOf(o.id, o)); save(); },
    // Colours: of a piece, a design or a light
    tone(v) { if (menu === 'dress') { const i = TINTS.findIndex(t => t[1] === v); home.restyle(sel, { [tab]: i < 0 ? v : i }); } else home.dye(PARTS[cat], v, cat === 'Lights' ? lamp : cat === 'Carpet' ? dyed : 'c'); }, lamp(v) { lamp = v; }, dyed(v) { dyed = v; },
    try(v, k) { home.tryOn(k, v); }, wear(v) { home.tryLook((v[0] === 'm' ? home.looks : LOOKS)[+v.slice(1)].style); }, untry() { home.trial = null; }, air(v, k) { home.setAir(k, +v); },
    keep() { if (home.keepTrial()) { Sound.fx('win'); toast('Your club has a new look'); save(); } },
    savelook() { dialog(`<h2>Save this look</h2><label for="lname">Give it a name</label><input id="lname" maxlength="18" value="My look ${home.looks.length + 1}" autocomplete="off"><div class="btns"><button class="alt" data-act="close">Cancel</button><button data-act="keeplook">Save</button></div>`); $('lname').select(); }, keeplook() { if (home.keepLook($('lname').value.trim())) toast('Saved. You find it first in Looks'); $('dlg').close(); save(); }, droplook(v) { const [l] = home.looks.splice(+v, 1); if (l) toast(`${l.name} is deleted`); save(); },
    who(v) { if ($('dlg').open) acts.welcome(); cancel(); target = 0; job = v in JOBS ? v : 'bar'; menu = 'who'; teamTab = 'boss'; $('body').scrollTop = 0; }, team() { acts.welcome(); menu = ''; acts.open('staff'); }, teamtab(v) { teamTab = v; $('body').scrollTop = 0; },
    hireboss(v) { if (home.hireBoss(v, job)) { menu = 'staff'; $('body').scrollTop = 0; save(); } }, assign(v) { const m = v || (home.boss(job) || {}).id; if (m) home.assign(m, v ? job : ''); menu = 'staff'; $('body').scrollTop = 0; save(); }, course(v) { if (home.startCourse(v)) save(); },
    pick(v) { const c = priceOf(v); if (home.cash < c) { menu = 'build'; cat = ITEMS[v].cat; return toast(`You need ${money(c - home.cash)} more for this`); } menu = 'build'; if (cat !== 'New' || !isNew(ITEMS[v])) cat = ITEMS[v].cat; if (!wares().includes(v)) only = 'all'; sel = 0; const [x, y, r] = startSpot(v); ghost = { id: v, x, y, r }; view.zoom = Math.min(view.zoom, 1.4); aim(); requestAnimationFrame(() => { const e = $('goods').querySelector('.on'); e && e.scrollIntoView({ block: 'nearest', inline: 'center' }); }); },
    put, cancel, rotate() { if (!ghost) return; if (onWall(ghost.id)) aim(ghost.y, ghost.x, ghost.r ? 0 : 3); else aim(ghost.x, ghost.y, (ghost.r + 1) % 4); },
    moveitem() { const o = home.byUid(sel); if (o) { ghost = { id: o.id, x: o.x, y: o.y, r: o.r, uid: o.uid, c: o.c, g: o.g, f: o.f, m: o.m, v: o.v, t: o.t }; sel = 0; aim(); } }, sell() { const o = home.byUid(sel); if (ITEMS[o.id].prize) { home.sell(sel); toast(`${ITEMS[o.id].name} waits in the shop, under Prizes`, o.id); cancel(); return save(); } if (sure !== sel) { sure = sel; return toast(`Tap again to sell for ${money(home.sellValue(home.byUid(sel)))}`); } home.sell(sel); Sound.fx('cash'); cancel(); save(); },
    // Goals and rewards
    rewards(v) { cancel(); target = 0; menu = 'rewards'; book = v in books ? v : 'today'; swapping = false; $('body').scrollTop = 0; }, book(v) { book = v; swapping = false; $('body').scrollTop = 0; },
    task(v) { const n = home.claimTask(+v); if (n) paid(n); }, all3() { const n = home.claimAll3(); if (n) paid(n); }, feat(v) { const n = home.claimFeat(v); if (n) paid(n); }, feats() { const n = home.claimFeats(); if (n) paid(n); },
    taskgo(v) { const T = TASKS[home.daily.tasks[+v].k], [a, x] = T.go; if (a === 'shut') { acts.shut(); toast(T.s); } else { if (a !== 'open') menu = ''; acts[a](x); } },
    goalgo() { const [a, v] = GOALS[home.goal].go; if (a === 'open') menu = ''; acts[a](v); },
    swapmode() { swapping = !swapping; }, swaptask(v) { if (home.swapTask(+v)) { swapping = false; save(); } }, swapad() { watch('target', 'Change a target', () => { home.daily.swap = false; swapping = true; }); },
    step() { const R = home.claimStep(); if (!R) return; if (R.cash) paid(R.cash); else if (R.hours) { Sound.fx('win'); toast(`Your builders are ${R.hours} h ahead`, 'builder'); } save(); }, gift() { giftBox(); }, opengift() { const R = home.openGift(); if (!R) return acts.close(); Sound.fx('win'); giftBox(R); save(); }, prize(v) { acts.close(); acts.shop('Prizes'); acts.pick(v); },
    todo() { const [a, v] = todo.go; if (a === 'open') { menu = ''; } acts[a](v); }, claim() { const r = Frame.rect($('todo')), x = r.width ? r.right - 40 : Frame.w / 2, y = r.width ? r.top + 30 : Frame.h * .6; if (home.claimGoal()) fly([[x, y], [x - 20, y - 10], [x + 10, y + 10]]); save(); },
    tips() { const b = Frame.rect($('tips')), pts = home.coins.map(c => view.project(c.x, c.y, .2)); if (home.tips) pts.unshift([b.left + 30, b.top + 26]); const n = home.collectAll(); if (n) { fly(pts); Sound.fx('cash'); } else toast('No tips yet. Happy guests leave cash'); },
    welcome() { $('dlg').close(); gift = 0; if (home.tips >= 1) acts.tips(); done.splice(0).forEach(u => party(u.id)); save(); }, double() { watch('welcome', `Double it: +${money(gift)}`, () => { home.cash += gift; Sound.fx('cash'); acts.welcome(); }); },
    promo() {
      if (home.promoT > 0) return toast('Your promotion is running'); const wait = home.cool.promo > 0; if (!wait && home.cash >= home.promoCost) return home.promote();
      dialog(`<img src="${thumbs.promo}" alt=""><h2>Promote right now?</h2><p>${wait ? `Your next promotion is ready in ${clock(home.cool.promo * 1000)}.` : `A promotion costs ${money(home.promoCost)}.`} Watch an ad and it starts straight away, for free.</p><div class="btns"><button class="alt" data-act="close">Not now</button><button class="ad" data-act="freepromo">${PLAY}<span><small>Watch ad</small>Promote free</span></button></div>`);
    },
    freepromo() { $('dlg').close(); watch('promote', 'Start the promotion', () => home.promote(true)); },
    expand() { if (home.expand()) { cancel(); menu = ''; view.zoom = 1; view.pan = [0, 0]; } }, hire(v) { home.hire(v) && Sound.fx('win'); }, train(v) { home.train(+v) && Sound.fx('cash'); }, restock() { if (home.restock()) Sound.fx('cash'); else toast(home.stock >= home.maxStock ? 'The bar is full' : 'You cannot afford more drinks. Collect your tips'); },
    tour() { tour(false); },
    bass() { if (home.drop()) { cancel(); if (!wideScreen()) menu = ''; } }, playasked() { home.playAsked(); if (!wideScreen()) menu = ''; save(); }, takes() { home.takes = !home.takes; toast(home.takes ? 'Your DJ now plays requests' : 'You pick the music again', 'vinyl'); save(); },
    track(v) { if (home.ask >= 0 && TRACKS[v].genre === GENRES[home.ask]) return acts.playasked(); home.play(+v); if (!wideScreen()) menu = ''; }, star(v) { if (!home.has('dance')) return toast('They want a dance floor first'); if (home.hireStar(v)) menu = ''; },
    look(v, k) { home.avatar = cleanLook({ ...home.avatar, [k]: v }); home.player.look = home.avatar; look(); },
    mycode() { codeShown = encode(home); copyText(codeShown, 'Club code copied. Send it to a friend', 'Select the code below and copy it'); },
    visitcode() { const t = $('code').value; try { const o = decode(t); if (t.replace(/\s/g, '') === encode(home)) return toast('That is your own club'); go(o, String(o.name || 'Club').slice(0, 24)); } catch { toast('That code does not work. Ask your friend to copy it again'); } },
    sample(v) { go(SAMPLES[v], SAMPLES[v].name); }, home() { visit = null; owed += Date.now() - visitAt; view.zoom = 1; view.pan = [0, 0]; },
    cheer() { const h = store.get(VISITS) || {}, d = today(); if (h[visit.key] === d) return; for (const k in h) if (h[k] !== d) delete h[k]; h[visit.key] = d; store.set(VISITS, h); home.cash += 100; Sound.fx('win'); toast('They felt the love. You earned $100'); save(); },
    map() { $('dlg').close(); cancel(); menu = 'world'; where = 'cities'; }, where(v) { where = v; $('body').scrollTop = 0; },
    card(v) { const e = $('town' + v), b = $('body'); b.scrollTo({ top: e.offsetTop - b.offsetTop - 8, behavior: Settings.still ? 'auto' : 'smooth' }); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); },
    askcity(v) { const c = CITIES[v % CITIES.length], more = home.crew < 5; dialog(`<div class="photo" style="background-image:url(img/${PHOTO[v % CITIES.length]}.jpg)"></div><h2>${c.name}</h2><p>${c.look}. You start with an empty room and $500.</p><ul class="keep"><li>${esc(home.name)} stays yours and keeps earning</li><li>Your managers, upgrades and designs come along</li><li>You earn 10% more on every sale, in all your clubs</li>${more ? '<li>You get one more builder</li>' : ''}</ul><div class="btns"><button data-act="nextcity" data-v="${v}">Open the club</button><button class="alt" data-act="close">Not yet</button></div>`); },
    nextcity(v) { $('dlg').close(); trip(v % CITIES.length, () => { if (home.nextCity(+v)) toast(`Welcome to ${home.cityInfo.name}`); }); },
    travel(v) { const c = home.archive[v]; if (c) trip((c.city | 0) % CITIES.length, () => { const R = home.travel(+v); if (R) toast(R.cash ? `${home.name} earned ${money(R.cash)} while you were away` : `Welcome back to ${home.cityInfo.name}`, R.cash ? 'cash' : undefined); }); }, close() { $('dlg').close(); },
    askreset() { dialog(`<h2>Start over?</h2><p>This erases ${esc(home.name)}, your cash, your medals, your prizes and all your clubs. It cannot be undone.</p><div class="btns"><button class="alt" data-act="reset">Erase everything</button><button data-act="close">Keep my club</button></div>`); },
    reset() { $('dlg').close(); home.load({}); cancel(); look(); codeShown = ''; menu = ''; save(); },
    setab(v) { setTab = v; backupCode = ''; $('body').scrollTop = 0; }, gfx(v) { Settings.set('level', v === 'auto' ? v : +v); }, fine(v) { Settings.tune(v.slice(0, -1), +v.slice(-1), view.q); }, fps(v) { Settings.set('fps', +v); },
    setog(k) { Settings.set(k, !Settings[k]); if (k === 'buzz') buzz(40); if (k === 'awake') awake(); }, setreset() { Settings.reset(); Frame.set('auto'); if (Sound.on) acts.sound(); awake(); toast('The settings are as they were at the start'); },
    backup() { backupCode = pack(); copyText(backupCode, 'The backup code is copied', 'Copy the code by hand from the box'); }, askback() { let d; try { d = unpack($('back').value); } catch { return toast('That is not a backup code. Copy all of it and try again'); } spare = d; dialog(`<h2>Load this backup?</h2><p>${esc(d.name || 'A club')} with ${money(d.cash || 0)} takes the place of ${esc(home.name)} and everything in it.</p><div class="btns"><button data-act="loadback">Load it</button><button class="alt" data-act="close">Keep my club</button></div>`); },
    loadback() { $('dlg').close(); cancel(); home.load(spare); home.goal || store.set(TOUR, 1); spare = null; codeShown = backupCode = ''; $('back') && ($('back').value = ''); owed = 0; shownCash = home.cash; menu = ''; look(); save(true); toast(`Welcome back to ${home.name}`); },
    turn() { const wide = Frame.turn(); toast(Frame.mode === 'auto' ? 'The screen follows your device' : wide ? 'Sideways view' : 'Upright view'); }, screen(v) { Frame.set(v); }, adchoice() { Native.choices(); }, sound() { const on = Sound.toggle(); $('snd').setAttribute('aria-pressed', on); Settings.set('sound', on); }, zoom(v) { view.zoomBy(+v); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; acts[b.dataset.act](b.dataset.v, b.dataset.k); drain(home); render(true); });
  document.addEventListener('input', e => { const t = e.target; if (t.type === 'color') mixing = { v: t.value, k: t.dataset.k }; else if (t.id === 'says') mixing = { v: t.value, k: 'says' }; else if (t.id === 'cname') { home.name = t.value.trim() || 'My club'; set('name', home.name); } });
  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.set; if (!k) return; Settings.set(k, +e.target.value); e.target.style.setProperty('--v', e.target.value + '%'); $('n_' + k).textContent = e.target.value + '%'; });
  document.addEventListener('change', e => { if (e.target.dataset.set === 'effects') Sound.fx('cash'); if (e.target.type === 'color' || e.target.id === 'says') { blend(); save(); render(true); } });
  // Colours being mixed and words being typed are shown a few times a second.
  function blend() { if (!mixing) return; const { v, k } = mixing; mixing = null; if (k === 'says') home.restyle(sel, { t: v }); else if (k) acts.look(v, k); else if (menu === 'dress' || menu === 'style') acts.tone(v); }
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'lname') return acts.keeplook(); if (/INPUT|TEXTAREA/.test(e.target.tagName) || $('dlg').open || Ads.busy || behind) return; if (e.key === 'Escape') { if (ghost) cancel(); else acts.shut(); return render(true); } if (!ghost) return;
    const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (e.key === 'r' || e.key === 'R') acts.rotate(); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') put(); else if (m) { e.preventDefault(); if (onWall(ghost.id)) { const k = m[0] + m[1]; aim(ghost.x + (ghost.r ? 0 : k), ghost.y + (ghost.r ? k : 0)); } else aim(ghost.x + m[0], ghost.y + m[1]); }
  });

  // ---------- pointer: tap, drag an item, drag to pan, pinch or wheel to zoom ----------
  function pointers() {
    const c = $('view'), P = new Map(); let moved = 0, gap = 0, hold = null; const at = e => Frame.pt(e);
    c.addEventListener('pointerdown', e => {
      c.setPointerCapture(e.pointerId); const p = at(e); P.set(e.pointerId, p); if (P.size === 1) moved = 0; gap = 0; hold = null;
      if (ghost && onWall(ghost.id) && P.size === 1) { const t = view.wallAt(...p), k = t && t[2] === ghost.r && (ghost.r ? t[1] - ghost.y : t[0] - ghost.x); hold = t && t[2] === ghost.r && k >= -1 && k <= ITEMS[ghost.id].w ? [0, 0] : null; }
      else if (ghost && P.size === 1) { const t = view.ground(...p), [w, d] = size(ghost); if (t && t[0] >= ghost.x - 1 && t[0] <= ghost.x + w && t[1] >= ghost.y - 1 && t[1] <= ghost.y + d) hold = [t[0] - ghost.x, t[1] - ghost.y]; }
    });
    c.addEventListener('pointermove', e => {
      const p = at(e), o = P.get(e.pointerId); if (!o) return;
      if (P.size === 1) { moved += Math.hypot(p[0] - o[0], p[1] - o[1]); if (hold && ghost && onWall(ghost.id)) toWall(...p); else if (hold && ghost) { const t = view.ground(...p); if (t && (t[0] - hold[0] !== ghost.x || t[1] - hold[1] !== ghost.y)) aim(t[0] - hold[0], t[1] - hold[1]); } else if (moved > 9) view.panBy(p[0] - o[0], p[1] - o[1]); }
      P.set(e.pointerId, p); if (P.size === 2) { hold = null; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.zoomBy(d / gap); gap = d; moved = 99; }
    });
    const end = e => { const was = P.delete(e.pointerId); gap = 0; if (was && e.type === 'pointerup' && moved <= 9 && !P.size) tap(...at(e), !!hold); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('wheel', e => { e.preventDefault(); view.zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  }
  function tap(px, py, held) {
    const s = cur(), t = view.ground(px, py); if (ghost) { if (onWall(ghost.id)) toWall(px, py); else if (t && !held) centre(...t); return; }
    if (!visit) {
      if (menu && menu !== 'piece' && !strip() && !wideScreen()) { menu = ''; return render(true); }
      const uid = view.item(px, py), e = view.entity(s, px, py, !!uid); if (e) { ({ coin: () => { const c = s.coins.find(k => k.id === e.id); fly([view.project(c.x, c.y, .2)]); s.collect(e.id); }, trash: () => s.clean(e.id), trouble: () => s.kick(e.id), serve: () => s.serveNow(e.id) })[e.type](); drain(s); return render(); }
      const o = uid && uid !== sel && s.byUid(uid); if (o && menu === 'dress' && tabsOf(o).length) { sel = uid; acts.dress(); return render(true); } if (menu === 'dress') { menu = 'piece'; return render(true); }
      if (o) { show(uid); if (t && ITEMS[o.id].layer === 'floor' && s.grid.walk(...t)) s.walkPlayer(...t); return render(true); }
      if (sel) { cancel(); return render(true); }
    }
    if (t && s.grid.walk(...t)) s.walkPlayer(...t);
  }

  // Timers float over the pieces that are being upgraded.
  const HIGH = { dance: .5, sofa: 1.15, table: 1.2, vip: 1.3, bar: 2, dj: 2.2 };
  function marks() { home.works.forEach((u, i) => { const el = $('marks').children[i], o = home.items.find(k => k.id === u.id); if (!el) return; el.hidden = !o; if (!o) return; const [w, d] = size(o), [x, y] = view.project(o.x + w / 2, o.y + d / 2, HIGH[ITEMS[o.id].kind] || 1.8); el.style.transform = `translate(${Math.max(48, Math.min(Frame.w - 48, x))}px,${y}px) translate(-50%,-100%)`; }); }

  // ---------- loop ----------
  function loop(now) {
    requestAnimationFrame(loop); if (Settings.fps < 120 && now - lastT < 1000 / Settings.fps - 6 && now > lastT) return; const dt = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now;
    const clock = Date.now(), gap = wall ? clock - wall : 0; wall = clock; if (gap > 3000 && !visit && !behind && $('trip').hidden) owed += gap; // the page was asleep
    if (Ads.busy) return; // everything stands still during an ad
    if (owed > 2000 && !behind && !visit && !$('dlg').open && $('trip').hidden) { const ms = owed; owed = 0; catchUp(ms); } if (behind) { catching(); if (behind) { view.draw(home, 0); return; } }
    const s = cur(); if (visit) s.stock = s.maxStock;
    if (!$('dlg').open || s.time > 1) for (let left = dt; left > 0; left -= .05) s.step(Math.min(.05, left));
    drain(s); if (sel && !home.byUid(sel)) cancel(); view.draw(s, dt); if (ghost) spot(); if (Tour.active) Tour.tick(); drawNext(); if (mixing && now - mixT > 140) { mixT = now; blend(); } if ($('marks').children.length) marks(); Sound.pump(TRACKS[s.track], s.has('dj'), s.rising ? 'rise' : s.bass ? 'bass' : '');
    shownCash += (home.cash - shownCash) * Math.min(1, dt * 9); if (Math.abs(home.cash - shownCash) < 1) shownCash = home.cash; set('cashn', money(shownCash));
    if (now - uiT > 400) { uiT = now; if (!visit && owed <= 2000) home.today(); offer(); render(); } if (now - saveT > 5000) { saveT = now; save(); }
  }
  function start(d) {
    if (started++) return; const saved = store.get(KEY); home = new Sim((d && d.home) || saved || {}); shownCash = home.cash;
    try { view = new View($('view')); } catch (e) { $('stage').innerHTML = '<p style="padding:24px">This game needs 3D graphics (WebGL), which this browser has turned off.</p>'; return; }
    // Pictures of furniture, people and icons are drawn the first time they are shown.
    const make = {}, extra = []; thumbs = new Proxy(have, { get: (o, k) => {
      if (o[k] || typeof k !== 'string') return o[k]; if (make[k]) return o[k] = make[k](); const i = k.indexOf('~'); if (i < 0 || k.startsWith('data:')) return undefined; extra.push(k); if (extra.length > 180) for (const old of extra.splice(0, 60)) delete o[old];
      const q = JSON.parse(k.slice(i + 1)); return o[k] = i ? view.itemThumb(k.slice(0, i), q) : view.styleThumb(...q);
    } });
    for (const id in ITEMS) make[id] = () => view.itemThumb(id); for (const s of STARS) make[s.id] = () => view.personThumb(s.look); for (const n of Models.ICONS) make[n] = () => view.iconThumb(n);
    const uni = { bartender: { skin: 1, hair: '#24160f', hs: 'bun', fit: 'vest', top: '#121116', bot: '#121116' }, bouncer: { skin: 3, hair: '#0c0a0c', hs: 'bald', fit: 'jacket', big: true, top: '#0c0b0e', acc: 'shades' }, cleaner: { skin: 2, hair: '#0c0a0c', hs: 'short', fit: 'shirt', top: '#34343b' } }; for (const p of PEOPLE) { make['b_' + p.id] = () => view.personThumb(p.look); make['f_' + p.id] = () => view.personThumb(p.look, 1); } for (const r in uni) make['r_' + r] = () => view.personThumb({ bot: '#121116', acc: '', ...uni[r] });
    make.staffIcon = () => view.personThumb({ skin: 1, hair: '#0c0a0c', hs: 'quiff', fit: 'jacket', top: '#1b1a20', bot: '#121116', acc: '' }); make.sofaIcon = () => view.itemThumb('sofa'); look();
    document.querySelectorAll('[data-i]').forEach(i => { i.src = thumbs[i.dataset.i]; }); $('cash').querySelector('img').src = thumbs.cash;
    home.step(.001); pointers(); render(true); Object.assign(view.inset, view.want); view.stale = true; requestAnimationFrame(loop);
    requestAnimationFrame(() => requestAnimationFrame(() => { $('boot').classList.add('off'); setTimeout(() => $('boot').remove(), 700); }));
    document.fonts && document.fonts.load('40px "Tilt Neon"').then(() => { view.key = ''; }, () => {}); window.game = { get sim() { return home; }, get shown() { return cur(); }, view };
    // A new club has been open for half a minute when the player walks in, so there is something to see
    if (!saved && !(d && d.home)) { for (let k = 0; k < 600; k++) home.step(.05); home.events = []; shownCash = home.cash; }
    if (!(d && d.home) && !home.goal && !store.get(TOUR)) tourDue = true;
    if (saved && !(d && d.home) && store.get(SEEN)) owed = Math.max(0, Math.min(30 * 864e5, Date.now() - store.get(SEEN)));
  }
  Frame.onchange = () => { if (home && view) { view.resize(); render(true); } }; addEventListener('resize', () => home && view && render()); addEventListener('pagehide', () => home && view && save()); document.addEventListener('visibilitychange', () => { if (home && view && document.hidden) save(); awake(); });
  // Whoever had the sound on hears it again after the first tap. In the app it is on from the start.
  addEventListener('pointerup', () => setTimeout(() => { if (view && !Sound.on && (Settings.sound ?? !!window.Native)) { acts.sound(); render(true); } }, 250), { once: true }); awake();
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ home: home.toJSON() })); window.Native ? Native.ready(start) : hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
