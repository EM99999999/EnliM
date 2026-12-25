// Menus, saved progress, input and the in-battle display.
import { Game } from './game.js';
import { loadModels, loadPaint, loadPics, MODELS, PAINT, PICS } from './actors.js';
import { needs, canWear, fetchLook } from './hero.js';
import { WEAR, SLOTS, weekly, wearOf } from './wardrobe.js';
import { sfx, wake, sleep, setSound, setVolume } from './audio.js';
import { BASE, TABS, OPTS, row, choose, sayOf } from './options.js';
import * as D from './data.js';
import { GOALS } from './quests.js';
import { Lesson } from './lesson.js';
import { Demo } from './demo.js';
import { pane, hold, at as spotAt } from './screen.js';
import * as store from './store.js';
import { POLICY, DATE } from './privacy.js';
import { loadSign, signs } from './ground.js';
// how fast this screen turns by itself, measured while the game loads and nothing is drawn yet
const beats = []; { let a = 0; const turn = t => { if (a && t - a < 60) beats.push((t - a) / 1000); a = t; if (!window.__g) requestAnimationFrame(turn); }; requestAnimationFrame(turn); }
const $ = id => document.getElementById(id), { icon, SWORDS, STAGES, DIFFS, CHARMS, TOOLS, POWERS, TINT, HEROES, CHESTS, BOOSTS, RANKS, ABILITIES } = D, ITEMS = { ...CHARMS, ...TOOLS };
const coin = n => `<span class="coin">${icon('coin')}${Math.round(n).toLocaleString()}</span>`;

/* ---------- saved progress ---------- */
const KEY = 'last-blade-v1'; // the first name of the game. Changing it would lose everybody's progress
let S = { coins: 0, lv: 1, xp: 0, kills: 0, own: ['rusty'], up: {}, mods: {}, sword: 'rusty', hero: 'ren', used: {}, charm: 'paper', tool: 'sandals', stage: 0, diff: 0, clear: {}, hunts: 0, told: [], sound: true, shake: true, slashes: 0, runs: 0, fresh: [], heroes: ['ren'], maps: null, seen: {}, daily: '', boxes: 0, items: [], boosts: {}, wear: {}, closet: [], set: null, auto: {}, knows: {}, mine: { hp: 1, dmg: 1, spd: 1, count: 1 } };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
S.set = { ...BASE, ...(S.set || (S.shake ? {} : { shake: 0 })) }; // choices from before there was a settings page are kept
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const xpNeed = () => 60 + S.lv * 45, upOf = id => S.up[id] || 1, sword = id => SWORDS.find(s => s.id === id);
const now = s => D.formOf(s, upOf(s.id)), nameOf = s => now(s).name, powerOf = s => Math.round(D.powOf(s, upOf(s.id)) * 100);
// a rank in its colour, and what a blade can do
const rankTag = r => `<em class="rank" style="--r:${RANKS[r].col}">${RANKS[r].name}</em>`, chips = (abs, one) => `<div class="abs${one ? ' one' : ''}">${abs.map(k => `<button data-ab="${k}" style="--c:${ABILITIES[k].col}" aria-label="${ABILITIES[k].name}: ${ABILITIES[k].text}">${icon(k)}${ABILITIES[k].name}</button>`).join('')}</div>`;
const cleared = (s, d) => !!S.clear[s + '-' + d], anyClear = s => DIFFS.some((_, d) => cleared(s, d)), beaten = (s, d) => cleared(s, d) || (d < 3 && beaten(s, d + 1)); // whoever wins on a harder level has shown enough for the easier ones
const level = i => i === D.OWN ? D.mixOf(S.mine) : DIFFS[i];
// maps opened by the older rule (clear the one before) stay open
if (!S.maps) S.maps = STAGES.filter((s, i) => i && (anyClear(i - 1) || anyClear(i))).map(s => s.id); if (!S.heroes.includes(S.hero)) S.hero = 'ren';
const stageOpen = s => s === 0 || S.maps.includes(STAGES[s].id), has = h => S.heroes.includes(h.id), adsOf = id => S.seen[id] || 0, hasItem = k => S.lv >= ITEMS[k].lv || S.items.includes(k);
// clothes: every piece fits every samurai, and each samurai remembers what they wear
const CLOTHES = Object.entries(WEAR).flatMap(([slot, L]) => L.filter(x => !x.free).map(x => [x.id, slot])), slotOf = id => CLOTHES.find(x => x[0] === id)?.[1], piece = id => { const k = slotOf(id); return k && wearOf(k, id); };
const mine = x => !!x.free || S.closet.includes(x.id) || S.heroes.includes(x.of), lookOf = h => { const L = { ...h.wear }; for (const k in SLOTS) { const w = S.wear[h.id]?.[k], x = w && WEAR[k].find(q => q.id === w); if (x && mine(x)) L[k] = w; } return L; };
let bestKills = 0, secret = false;
const need = s => { const g = s.get; return { start: '', level: `Reach level ${g.n}`, clear: `Clear ${STAGES[g.s]?.name} on ${DIFFS[g.d]?.name}${g.d < 3 ? ' or harder' : ''}`, coins: 'Sold in the shop', kills: `Cut down ${g.n} enemies in one run`, total: `Cut down ${(g.n || 0).toLocaleString()} enemies in total (${S.kills.toLocaleString()} so far)`, hunt: `Win ${g.n} hunts (${S.hunts} so far)`, secret: 'Take the rusty blade and a mirror to the end of any road' }[g.t]; };
function unlocks() { const out = []; for (const s of SWORDS) { if (S.own.includes(s.id)) continue; const g = s.get; if ((g.t === 'level' && S.lv >= g.n) || (g.t === 'clear' && beaten(g.s, g.d)) || (g.t === 'kills' && bestKills >= g.n) || (g.t === 'total' && S.kills >= g.n) || (g.t === 'hunt' && S.hunts >= g.n) || (g.t === 'secret' && secret)) { S.own.push(s.id); S.fresh.push(s.id); out.push(s); } } return out; }

/* ---------- the bridge the game calls ---------- */
let modal = false, comboT = 0, sayT, tipT = 0; const last = {};
const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).innerHTML = v; } };
const cd = (b, left, all, key) => { const pc = left > 0 ? left / all * 100 : 0, el = $(b); el.style.setProperty('--cd', pc + '%'); el.classList.toggle('full', pc <= 0); const t = left > 0 ? Math.ceil(left) : ''; if (last[b] !== t) { last[b] = t; el.querySelector('span').textContent = t; } };
const ui = {
  hud(g, force) {
    const p = g.p; if (force) { for (const k in last) delete last[k]; this.powers(g); $('skill').innerHTML = icon(g.who.skill.k) + '<span></span><kbd>Q</kbd>'; $('skill').ariaLabel = g.who.skill.name; $('tool').innerHTML = icon(g.tool) + '<span></span><kbd>Shift</kbd>'; $('slash').innerHTML = icon('slash') + '<span></span><kbd>Space</kbd>'; $('ult').hidden = true; $('boss').hidden = true; $('say').className = ''; tipT = 0; $('hud').classList.toggle('byhand', !!g.fight); if (g.fight) { $('guard').innerHTML = icon('guard') + '<kbd>F</kbd>'; $('dodge').innerHTML = icon('dodge') + '<kbd>Shift</kbd>'; $('tool').querySelector('kbd').textContent = 'E'; } }
    $('xp').firstChild.style.width = p.xp / p.need * 100 + '%'; put('kills', icon('skull') + g.kills); put('gold', icon('coin') + g.coins); const x = $('xp').lastChild; if (x.textContent !== 'Level ' + p.lv) x.textContent = 'Level ' + p.lv;
    const t = g.hunt ? g.time : Math.max(0, D.RUN_SECONDS - g.time); put('clock', (g.boss && !g.hunt) || g.duel || g.lesson ? '' : `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`);
    cd('tool', p.toolT, D.TOOLS[g.tool].cd); cd('skill', g.shade && !g.shade.used ? 0 : p.skT, g.who.skill.cd); if (p.ult) { if ($('ult').hidden) { $('ult').hidden = false; $('ult').innerHTML = icon(p.ult.k) + '<span></span><kbd>R</kbd>'; $('ult').ariaLabel = p.ult.name; } cd('ult', p.rush ? 0 : p.ultT, p.ult.cd); } const f = p.focus / D.HERO.focus; $('slash').style.setProperty('--cd', (1 - f) * 100 + '%'); $('slash').classList.toggle('full', f >= 1); if (g.fight) { $('dodge').style.setProperty('--cd', Math.max(0, g.fight.cool / .95 * 100) + '%'); $('guard').classList.toggle('on', g.fight.up); } $('hud').classList.toggle('cine', !!g.fight?.cine);
    this.teach(g); const L = !g.lesson && S.set.goals && g.state === 'play' && g.quests?.line; $('goal').hidden = !L; if (L) { put('goal', `<b>${L[0]}</b>${L[2] > 1 ? `<span>${L[1]}/${L[2]}</span>` : ''}`); $('goal').classList.toggle('beat', g.quests.beat > 0); } const b = g.boss || g.duel; if (b && b.hp > 0 && !(b.greet > 0) && g.state === 'play') { $('boss').hidden = false; $('boss').querySelector('u').style.width = b.hp / b.max * 100 + '%'; if ($('boss').firstChild.textContent !== b.d.name) $('boss').firstElementChild.textContent = b.d.name; } else $('boss').hidden = true;
    if (g.combo >= 12) { put('combo', g.combo + '<small>in a row</small>'); $('combo').style.opacity = 1; } else $('combo').style.opacity = 0; $('hud').style.opacity = g.state === 'intro' || g.state === 'win' || g.state === 'dead' ? 0 : 1;
    const fresh = (S.used[g.who.id] || 0) < 2; const tip = g.lesson ? ['', g.state === 'play' && g.lesson.on && !g.lesson.off ? g.lesson.step1?.about : ''] : g.state !== 'play' || !S.set.tips ? '' : g.quests?.tip(touch, S.knows) || g.fight?.tip(touch, S.knows) || (fresh && g.time > (g.fight ? 14 : 5) && !g.aiming && !g.duel && g.foes.length > 3 && !(p.skT > 0) ? [`${!touch ? 'Press Q' : g.fight ? `Tap ${$('skill').querySelector('svg')?.outerHTML || 'the gold button'}` : 'Tap the gold button'}: ${g.who.skill.name}`, 'skill'] : S.slashes > 2 || g.fight ? '' : g.aiming ? 'Let go when the ring turns white' : g.time < 4.5 ? (touch ? 'Drag anywhere to move. Your sword strikes by itself' : 'Move with WASD or by dragging. Your sword strikes by itself') : p.focus >= D.HERO.focus && g.foes.length > 5 ? (touch ? 'Hold the red button and slide to aim' : 'Hold Space, aim with the mouse, then let go') : ''); const [say, about] = Array.isArray(tip) ? tip : [tip]; put('tip', say); if (about !== this.about) { this.about = about; for (const b of ['slash', 'dodge', 'guard', 'skill']) $(b).classList.toggle('shine', b === about); }
  },
  // the lesson: what to do now, how far you are, and only the buttons you know already
  teach(g) {
    const L = g.lesson, on = !!L && L.on; if (this.taught !== !!L) { this.taught = !!L; $('hud').classList.toggle('learn', !!L); for (const k of ['slash', 'dodge', 'guard', 'skill', 'tool']) $(k).hidden = false; } $('lesson').hidden = !on; if (!L) return;
    for (const k of ['slash', 'dodge', 'guard', 'skill', 'tool']) $(k).hidden = !(G.demo || L).has.has(k); if (!on) return; const s = L.step1, [i, n] = L.line, c = L.count; $('lesson').classList.toggle('good', !!L.off);
    put('lessont', `<small>Lesson ${i} of ${n}</small><b>${L.off ? 'Well done' : s.name}</b><p>${L.text(touch)}</p>${s.of > 1 ? `<span>${Array.from({ length: s.of }, (_, j) => `<u class="${j < c ? 'on' : ''}"></u>`).join('')}</span>` : ''}`); $('lessonx').hidden = L.off || L.t < 20;
  },
  powers(g) { $('pows').innerHTML = g.boosts.map(k => `<span style="color:${BOOSTS[k].col}">${icon(k)}</span>`).join('') + Object.entries(g.p.L).map(([k, l]) => { const e = Object.entries(D.EVOS).find(([id, e]) => e.base === k && g.p.evo[id]); return `<span class="${e ? 'evo' : ''}" style="color:${TINT[e ? e[0] : k]}">${icon(k)}<u style="width:${l * 4.5}px"></u></span>`; }).join(''); },
  say(t, k) { const e = $('say'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on' + (k === 1 ? ' red' : ''); },
  // the name of what the boss does, under its health
  act(t) { const e = $('boss').lastElementChild; e.textContent = t || ''; e.animate([{ opacity: 0, transform: 'scale(1.35)' }, { opacity: 1, transform: 'none', offset: .1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 2300); },
  // brush strokes of ink close over the screen and open again
  wipe() { const e = $('ink'); e.hidden = false; [...e.children].forEach((c, i) => c.animate([{ transform: 'scaleX(0)', transformOrigin: '0 50%' }, { transform: 'scaleX(1)', transformOrigin: '0 50%', offset: .36, easing: 'step-end' }, { transform: 'scaleX(1)', transformOrigin: '100% 50%', offset: .55 }, { transform: 'scaleX(0)', transformOrigin: '100% 50%' }], { duration: 1050, delay: i * 26, fill: 'both', easing: 'cubic-bezier(.5,.05,.4,1)' })); clearTimeout(this.inkT); this.inkT = setTimeout(() => e.hidden = true, 1500); },
  buzz(p) { buzz(p); },
  hurt() { buzz(35); $('red').animate([{ opacity: G.fight ? .3 : .7 }, { opacity: 0 }], 380); },
  // the name of the one you meet in a duel, for as long as he takes to bow
  duel(name, title) { this.bossIntro({ name, title }, true); clearTimeout(this.duelT); this.duelT = setTimeout(() => { if (G.state !== 'intro') $('cine').hidden = true; }, 1700); },
  bossIntro(d, on) { $('cine').hidden = !on; $('cine').querySelector('b').textContent = d.name; $('cine').querySelector('span').textContent = d.title; },
  levelUp(g) {
    sfx('level'); if (S.set.cards === 'auto') { const c = g.choices()[0]; g.take(c); return toast(c.name + (c.lv > 1 ? `, level ${c.lv}` : '')); } let list = g.choices(); const draw = () => {
      open(`<h2>Level ${g.p.lv}</h2><div class="cards">${list.map((c, i) => `<button class="card ${c.t}" style="--i:${i};--c:${TINT[c.k] || '#9ed07a'}" data-i="${i}"><span class="ic">${icon(c.k)}</span><em>${c.tag}</em><b>${c.name}</b><span>${c.text}</span>${c.lv ? `<span class="pip">${[1, 2, 3, 4, 5].map(n => `<u class="${n < c.lv ? 'on' : n === c.lv ? 'up' : ''}"></u>`).join('')}</span>` : ''}${c.mate ? `<small style="color:${c.mate.own ? 'var(--gold)' : ''}"><i style="color:${TINT[c.mate.k]}">${icon(c.mate.k)}</i>${c.mate.own ? 'Leads to' : `With ${POWERS[c.mate.k].name}:`} ${c.mate.name}</small>` : ''}</button>`).join('')}</div>${list[0].t === 'pow' || list[0].t === 'evo' ? `<button id="roll" ${g.p.rerolls ? '' : 'disabled'}>Draw again (${g.p.rerolls} left)</button>` : ''}`);
      const t0 = performance.now(); $('modal').onclick = e => { if (performance.now() - t0 < 260) return; const c = e.target.closest('[data-i]'); if (c) { sfx('ui'); g.take(list[c.dataset.i]); shut(); } else if (e.target.id === 'roll' && g.p.rerolls) { g.p.rerolls--; sfx('ui'); list = g.choices(); draw(); } };
    }; draw();
  },
  chest(got, gold) {
    sfx('evolve'); if (S.set.cards === 'auto') return toast(got.map(c => c.name).join(', ')); open(`<h2>${got.length > 3 ? 'A lord\'s treasure' : got.length > 1 ? 'A rich chest' : 'Chest'}</h2><div class="cards" style="${got.length === 1 ? 'max-width:320px;grid-template-columns:1fr' : ''}">${got.map((c, i) => `<div class="card ${c.t}" style="--i:${i * 3};--c:${TINT[c.k] || '#9ed07a'}"><span class="ic">${icon(c.k)}</span><em>${c.tag}${c.lv ? ', level ' + c.lv : ''}</em><b>${c.name}</b><span>${c.text}</span></div>`).join('')}</div><p>${coin(gold)}</p><button class="go box" id="ok">Take it</button>`);
    const t0 = performance.now(); $('modal').onclick = e => { if (e.target.id === 'ok' && performance.now() - t0 > 400) { sfx('buy'); shut(); } };
  },
  result(g) {
    if (g.lesson) return home();
    const win = g.won, st = STAGES[g.si], df = g.df, t = g.time, far = win ? 1 : g.hunt ? (g.boss ? 1 - g.boss.hp / g.boss.max : 0) : Math.min(1, t / D.RUN_SECONDS), pays = D.earns(df, far), new1 = win && !g.hunt && !anyClear(g.si), base = g.coins * .5 + g.kills * .07 + t * .5 + (win ? 130 : 0), first = win && !g.hunt && !cleared(g.si, g.di), deeds = g.quests?.done.size || 0, goals = g.quests && !g.hunt ? Object.keys(GOALS).length : 0, got = Math.round(base * pays * st.pay * (g.hunt ? 1.3 : 1) * (1 + deeds * .1)), bonus = first ? Math.round(250 * df.coins * st.pay) : 0; let doubled = false;
    const score = (win ? 2 : 0) + (g.taken < g.p.max * .6 ? 1 : 0) + (g.perfects > 4 ? 1 : 0), rank = win ? ['', '', 'B', 'A', 'S'][score] : t > 200 ? 'C' : 'D';
    S.coins += got + bonus; S.kills += g.kills; bestKills = g.kills; S.runs++; if (win) { if (g.hunt) S.hunts++; else S.clear[g.si + '-' + g.di] = 1; if (g.sword.id === 'rusty' && g.charm === 'mirror') secret = true; }
    if (g.fight) for (const [k, n] of Object.entries({ ...g.fight.did, ...g.quests?.did })) S.knows[k] = Math.min(99, (S.knows[k] || 0) + n); S.knows.slash = Math.min(99, (S.knows.slash || 0) + g.perfects);
    let xp = Math.round((g.kills * .05 + t * .35 + (win ? 90 : 0)) * D.learns({ coins: Math.max(.25, pays) })), was = S.lv; S.xp += xp; while (S.xp >= xpNeed()) { S.xp -= xpNeed(); S.lv++; } const news = unlocks(); if (new1 && g.si < STAGES.length - 1) { S.stage = g.si + 1; pack(S.stage).catch(() => {}); } save();
    const items = [...Object.entries(CHARMS), ...Object.entries(TOOLS)].filter(([k, c]) => c.lv > was && c.lv <= S.lv && !S.items.includes(k)), left = g.boss && !win ? Math.ceil(g.boss.hp / g.boss.max * 100) : 0;
    // one step easier after a fall, one step harder after a win
    const step = D.LEVELS[D.LEVELS.indexOf(g.di) + (win ? 1 : -1)], next = g.hunt || g.di === D.OWN || step === undefined || step === D.OWN ? null : DIFFS[step], pay = d => `x${+(d.coins * st.pay).toFixed(1)} coins`;
    if (win) sfx('win'); const show = () => { open(`<div class="box"><h2 style="text-align:center;font-size:44px">${win ? (g.hunt ? 'The hunt is over' : g.si > 3 ? 'The way is clear' : 'Seal recovered') : 'You have fallen'}</h2><div class="rank">${rank}</div><p style="text-align:center">${win ? `${g.boss.d.name} is defeated. ${st.name}, ${df.name}.` : left ? `${g.boss.d.name} had only ${left}% health left.` : `You lasted ${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}. The boss arrives at ${D.RUN_SECONDS / 60 | 0}:${String(D.RUN_SECONDS % 60).padStart(2, '0')}.`}</p>
      <div class="nums"><div><b>${g.kills}</b><span>cut down</span></div><div><b>${g.best}</b><span>best streak</span></div><div><b>${g.perfects || 0}</b><span>perfect slashes</span></div></div>
      <div class="row">${icon('coin')}<span><b>${((got + bonus) * (doubled ? 2 : 1)).toLocaleString()} coins${doubled ? ', doubled' : ''}</b><small>${df.name} pays x${+(pays * st.pay).toFixed(1)}${bonus ? `, with ${bonus.toLocaleString()} for a first clear` : !win && pays < df.coins ? `, x${+(df.coins * st.pay).toFixed(1)} if you win` : ''}</small></span></div>${goals ? `<div class="row">${icon('goal')}<span><b>${deeds} of ${goals} goals reached</b><small>${deeds ? `${deeds * 10}% more coins, and a weaker boss` : 'Each one pays 10% more coins and weakens the boss'}</small></span></div>` : ''}<div class="row">${icon('skull')}<span><b>Level ${S.lv}${S.lv > was ? ', up from ' + was : ''}</b><span class="bar" style="margin-top:6px"><u style="width:${S.xp / xpNeed() * 100}%"></u></span></span></div>
      ${news.map(s => `<div class="row" style="box-shadow:inset 0 0 0 3px var(--gold)">${blade(s, 1)}<span><b>New sword: ${s.name}</b><small>${RANKS[s.rank].name}. ${s.abs.map(k => ABILITIES[k].name).join(', ')}</small></span></div>`).join('')}${items.map(([k, c]) => `<div class="row">${icon(k)}<span><b>New item: ${c.name}</b><small>${c.text}</small></span></div>`).join('')}
      ${doubled || got + bonus < 1 ? '' : `<button class="adb" id="dbl">${icon('ad')}<span>Watch an ad for x2 rewards</span>${coin(got + bonus)}</button>`}
      <button class="go" id="again">${win ? 'Go on' : 'Try again'}</button>${next ? `<button id="step">${win ? 'Harder' : 'Easier'}: ${next.name}, ${pay(next)}</button>` : ''}<button id="back">${win ? 'Fight it again' : 'Back to camp'}</button></div>`);
      $('modal').scrollTop = 0; $('modal').onclick = async e => { const id = e.target.closest('button')?.id; if (id === 'dbl' && !doubled && await watch('double')) { doubled = true; S.coins += got + bonus; save(); sfx('win'); show(); } if (id === 'again') { sfx('ui'); shut(); win ? home() : pick(g.hunt); } if (id === 'step') { sfx('ui'); shut(); S.stage = g.si; S.diff = step; save(); pick(); } if (id === 'back') { sfx('ui'); shut(); if (win) { S.stage = g.si; S.diff = g.di; pick(g.hunt); } else home(); } }; };
    if (new1) tale([st.after, ...(g.si === 3 ? ['Then you hear knocking from the other side.'] : [])], show); else show();
  },
};
let eye = S.hero; // the samurai on show, which may still be locked
const who = () => HEROES.find(h => h.id === (view === 'pick' || (view === 'shop' && aisle === 'hero') ? eye : S.hero)) || HEROES[0]; let view = 'main', aisle = 'hero', from = 'main'; const FIRST = needs(lookOf(who()), who()), CAST = [...new Set(FIRST[0])].concat('bamboo dead torii lamp temple chest'.split(' '), STAGES[0].models, STAGES[S.stage]?.models || []); let got = 0;
await Promise.all([loadPaint(['floor', 'moss', 'slab', 'spray', 'shrub', 'bloom', 'cloud', 'yard', 'plants', 'leaves']), loadSign('fox'), loadSign(STAGES[S.stage]?.look.sign || 'fox'), loadPics([...new Set([...FIRST[1], 'slash', ...(STAGES[0].pics || []), ...(STAGES[S.stage]?.pics || [])])]), loadModels(CAST, () => { $('loadt').textContent = `Sharpening the blade, ${Math.round(++got / CAST.length * 100)}%`; })]);
const phone = matchMedia('(pointer:coarse)').matches; hold(S.set.hold, phone);
const G = new Game($('gl'), $('ov'), ui, S.set, S.auto); G.auto.pace(beats.slice(-60));
// the other samurai arrive while you are in the menu
const rest = Promise.all(HEROES.map(h => fetchLook(lookOf(h), undefined, h)));
function open(html) { modal = true; $('modal').hidden = false; $('modal').innerHTML = html; $('modal').scrollTop = 0; endStick(); }
// how much of the picture the open page leaves free
function aside() { const e = $('modal').querySelector('.page'), on = e && $('modal').classList.contains('sheet') && G.mode === 'run', side = on && $('modal').classList.contains('side'); G.cover = !on ? [0, 0] : side ? [(S.set.hand === 'left' ? 1 : -1) * e.offsetWidth / 2, 0] : [0, e.offsetHeight * .46]; G.peek = 1.4; return on ? [e.offsetWidth, e.offsetHeight] : [0, 0]; }
function shut() { modal = false; G.cover = [0, 0]; $('modal').classList.remove('ink', 'sheet', 'side', 'flip'); pause.again = null; $('modal').hidden = true; $('modal').onclick = null; $('modal').innerHTML = ''; }
let toastT; const toast = t => { $('toast').textContent = t; $('toast').className = G.mode === 'run' && G.fight ? 'on run' : 'on'; clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2200); };
function tale(lines, then) { $('modal').classList.add('ink'); open(`<div class="tale">${lines.map((l, i) => `<p style="--i:${i}">${l}</p>`).join('')}</div><button id="skip">Continue</button>`); $('modal').onclick = e => { if (e.target.id === 'skip') { sfx('ui'); shut(); then(); } }; }

/* ---------- camp ---------- */
let tab = 'skill', hunting = false, sel = S.sword; const use = new Set(); // power-ups picked for the next fight
const blade = (s, lv = 1) => `<img class="bl" src="models/sword-${s.id === 'rusty' && lv >= D.SWORD_MAX ? 'awake' : s.id}.webp" alt="">`;
// a map is loaded the first time you look at it
const packs = i => STAGES[i].models || [], ready = i => signs[STAGES[i].look.sign] && PAINT[STAGES[i].look.floor] && packs(i).every(n => MODELS[n]) && (STAGES[i].pics || []).every(n => PICS[n]), pack = i => Promise.all([loadModels(packs(i)), loadPics(STAGES[i].pics || []), loadSign(STAGES[i].look.sign), PAINT[STAGES[i].look.floor] || loadPaint([STAGES[i].look.floor])]);
function visit(i) { if (ready(i)) return G.look(i); toast(`On the road to ${STAGES[i].name}`); pack(i).then(() => { if (S.stage === i && G.mode === 'home') G.look(i); }).catch(() => toast('Could not load this map. Check your connection')); }
function home() { const at = ready(S.stage) ? S.stage : Math.max(0, STAGES.indexOf(G.stage)); G.home(at); if (at !== S.stage) visit(S.stage); $('hud').hidden = true; $('cine').hidden = true; $('home').hidden = false; view = 'main'; eye = S.hero; sel = S.sword; render(); }
const pick = h => { hunting = !!h; home(); view = 'pick'; render(); };
let slot = 'suit', trying = {}, aimed = ''; // the dressing room: which piece of clothing, and what is tried on but not bought
const inRoom = () => view === 'shop' && aisle === 'wear', worn = () => ({ ...lookOf(who()), ...(inRoom() ? trying : {}) });
let busy = ''; // clothes on their way from the server
function dress(id) {
  const L = worn(), key = Object.values(L).join(); if (inRoom() && !canWear(L, who()) && busy !== key) { busy = key; fetchLook(L, undefined, who()).then(() => { if (busy === key) busy = ''; if (inRoom()) render(); }, () => { busy = ''; toast('Could not load this. Check your connection'); }); }
  G.dress(sword(id), upOf(id), who(), L); const at = inRoom() ? slot : '', V = G.view; if (at !== aimed) { aimed = at; V.to = at === 'cape' ? 3.5 : at === 'helm' || at === 'mask' ? -.12 : .35; } G.hero.pop(at ? .55 : 0); V.zoom = at === 'helm' || at === 'mask' ? 1 : 0;
}
const fit = () => { const P = $('panel'); G.free = P.offsetTop / pane.H; G.side = P.offsetLeft / pane.W; }; // where the panel leaves room for the samurai
function render() { draft(); fit(); }
function draft() {
  const st = STAGES[S.stage], P = $('panel'), daily = S.daily !== today(); if (!inRoom()) trying = {}; $('home').className = (view === 'pick' || view === 'shop' ? 'choosing' : '') + (inRoom() ? ' room' : ''); G.raise = !!$('home').className; G.room = inRoom(); $('lv').textContent = 'Level ' + S.lv; $('lvbar').style.width = S.xp / xpNeed() * 100 + '%'; $('coins').innerHTML = coin(S.coins); for (const k of use) if (!S.boosts[k]) use.delete(k); $('set').innerHTML = icon('gear'); dress(view === 'swords' || (view === 'shop' && aisle === 'sword') ? sel : S.sword);
  if (view === 'main') {
    const lesson = S.taught ? '' : `<button class="row slim learnrow" data-go="learn">${icon('goal')}<span><b>Learn to play</b></span><small>${prize}</small></button>`, op = stageOpen(S.stage), can = op && (!hunting || anyClear(S.stage)), d = level(S.diff);
    P.innerHTML = `${lesson}<div class="stage"><button data-go="prev" aria-label="Previous stage" ${S.stage ? '' : 'disabled'}>&lt;</button><div><h2>${st.name}</h2><p>${D.BOSSES[st.boss].name}, ${D.BOSSES[st.boss].title}</p></div><button data-go="next" aria-label="Next stage" ${S.stage < STAGES.length - 1 ? '' : 'disabled'}>&gt;</button></div>
      <div class="tags"><b>x${st.pay} rewards</b><span>${st.big}</span><span>${st.bad}</span></div>
      ${op ? `<div class="seg" role="group" aria-label="Mode"><button data-mode="0" aria-pressed="${!hunting}">Story</button><button data-mode="1" aria-pressed="${hunting}">Boss hunt</button></div>
      <div class="seg lv" role="group" aria-label="Difficulty">${D.LEVELS.map(i => `<button data-diff="${i}" aria-pressed="${i === S.diff}">${DIFFS[i].name}<small>x${level(i).coins}</small></button>`).join('')}</div>
      <div class="note"><span>${hunting ? (can ? 'Two samurai fight beside you' : 'Clear this stage once to open its hunt') : d.note}</span><b>x${+(d.coins * st.pay).toFixed(1)} coins${!hunting && !cleared(S.stage, S.diff) ? ' and a first clear prize' : ''}</b></div>${S.diff === D.OWN ? `<button class="row slim" data-view="mine">${icon('gear')}<span><b>Change your own level</b></span></button>` : ''}` : `<p class="say" style="min-height:0">${st.story[0]} ${st.story[1]}</p>`}
      <div class="load"><button data-view="swords" class="${S.fresh.length ? 'new' : ''}">${blade(sword(S.sword), upOf(S.sword))}${nameOf(sword(S.sword))}, ${upOf(S.sword)}</button><button data-view="charm">${icon(S.charm)}${CHARMS[S.charm].name}</button><button data-view="tool">${icon(S.tool)}${TOOLS[S.tool].name}</button><button data-shop="" class="shop ${daily ? 'free' : ''}">${icon('shop')}Shop</button></div>
      ${op ? `<button class="go" data-go="pick" ${can ? '' : 'disabled'}>${hunting ? 'Start the hunt' : 'Fight'}</button>` : unlock('map', st)}`;
  } else if (view === 'pick') { // the samurai and the katana, before every fight
    const h = who(), s = sword(S.sword), x = P.querySelector('.strip')?.scrollLeft || 0, K = { pas: 'Passive', skill: touch ? 'Skill' : 'Skill, Q', ult: touch ? `Level ${D.ULT_LEVEL}` : `Level ${D.ULT_LEVEL}, R` };
    P.innerHTML = `<div class="top"><div class="who"><h2>${h.name}</h2><span style="color:var(--dim)">${h.title}</span></div><div class="acts2">${has(h) ? `<button data-shop="wear" class="cream">${icon('suit')}Clothes</button>` : ''}<button data-view="main">Back</button></div></div>
      <div class="faces" role="group" aria-label="Samurai">${HEROES.map(q => `<button data-hero="${q.id}" aria-pressed="${q === h}" aria-label="${q.name}, ${q.role}${has(q) ? '' : ', locked'}" class="${has(q) ? '' : 'lock'}" style="--c:${q.col}"><img src="models/face-${q.id}.webp" alt="">${has(q) ? '' : icon('lock')}</button>`).join('')}</div>
      <div class="pick"><b style="color:${h.col}">${h.role}</b><span>${h.ease}</span><b>Strength ${Math.round(h.str * 100)}</b></div>
      <div class="kit" style="--c:${h.col}">${Object.keys(K).map(k => `<button data-tab="${k}" aria-pressed="${tab === k}">${icon(h[k].k)}${h[k].name}<small>${K[k]}</small></button>`).join('')}</div>
      <p class="say">${h[tab].text}.${h[tab].cd ? ` <span style="color:var(--dim)">Ready every ${h[tab].cd} seconds.</span>` : ''}</p>
      ${has(h) ? '' : unlock('hero', h)}<div class="pick" ${has(h) ? '' : 'hidden'}><span><b>${nameOf(s)}</b> ${rankTag(now(s).rank)}</span><span>Level ${upOf(s.id)}</span></div>${has(h) && now(s).abs.length ? chips(now(s).abs, true) : ''}
      <div class="strip" role="group" aria-label="Katana" ${has(h) ? '' : 'hidden'}>${SWORDS.filter(q => S.own.includes(q.id)).sort((a, b) => powerOf(b) - powerOf(a)).map(q => `<button class="sw" style="--r:${RANKS[now(q).rank].col}" data-take="${q.id}" aria-pressed="${q === s}" aria-label="${nameOf(q)}">${blade(q, upOf(q.id))}<em>${upOf(q.id)}</em></button>`).join('')}<button class="sw more" data-shop="sword" aria-label="More katanas in the shop">+</button></div>
      ${has(h) ? `<div class="uses" role="group" aria-label="Power-ups for this fight">${Object.entries(BOOSTS).map(([k, b]) => { const n = S.boosts[k] || 0; return `<button ${n ? `data-use="${k}" aria-pressed="${use.has(k)}"` : 'data-shop="item" class="none"'} style="--c:${b.col}" aria-label="${b.name}, ${n ? n + ' left' : 'get it in the shop'}">${icon(k)}<span>${b.name}</span><em>${n || '+'}</em></button>`; }).join('')}</div>` : ''}
      ${has(h) ? `<button class="go" data-go="fight">Enter battle<small>${STAGES[S.stage].name}, ${hunting ? 'boss hunt, ' : ''}${DIFFS[S.diff].name}</small></button>` : ''}`; P.querySelector('.strip').scrollLeft = x;
  } else if (view === 'shop') {
    const y = P.scrollTop, x2 = P.querySelector('.who2')?.scrollLeft || 0, tabs = { hero: ['helm', 'Samurai'], wear: ['suit', 'Clothes'], sword: ['sword', 'Katanas'], item: ['head', 'Power-ups'], map: ['map', 'Maps'], box: ['box', 'Chests'] };
    P.innerHTML = `<div class="aisles"><div class="top">${(aisle === 'wear' && dolls()) || '<h2>Shop</h2>'}<button data-view="${from}">Back</button></div><div class="seg" role="group" aria-label="Shop">${Object.entries(tabs).map(([k, [i, n]]) => `<button data-shop="${k}" aria-pressed="${aisle === k}" class="${k === 'box' && daily ? 'free' : ''}">${icon(i)}${n}</button>`).join('')}</div>${aisle === 'wear' ? racks() : ''}</div>${aisle === 'box' ? chests(daily) : aisles[aisle]()}`; P.scrollTop = y; if (x2) P.querySelector('.who2')?.scrollTo(x2, 0);
  } else if (view === 'swords') {
    const s = sword(sel), own = S.own.includes(sel), lv = upOf(sel), t = D.STYLES[s.style], f = now(s), pow = D.powOf(s, lv), R = RANKS[s.rank], ab = k => f.abs.includes(k), m = S.mods[sel] || {}; S.fresh = S.fresh.filter(x => x !== sel); const y = P.scrollTop, bar = (n, v) => `<span>${n}</span><span class="bar"><u style="width:${Math.min(100, v)}%"></u></span>`;
    P.innerHTML = `<div class="top"><h2>${f.name}</h2><button data-view="main">Back</button></div><p>${rankTag(f.rank)} ${f.text} <span style="color:var(--dim)">${t.name}. ${t.text}.</span></p>
      <div class="stat">${bar('Damage', 100 * (1 - Math.exp(-pow * t.dmg / 4)))}${bar('Speed', .31 / t.every * 100 * (ab('swift') ? 1.15 : 1))}${bar('Reach', t.range * 13 * (ab('reach') ? 1.2 : 1))}</div>
      ${f.abs.length ? `<h3>${f.abs.length > 1 ? f.abs.length + ' abilities' : 'Ability'}</h3>${f.abs.map(k => `<div class="row abil" style="--c:${ABILITIES[k].col}">${icon(k)}<span><b>${ABILITIES[k].name}</b><small>${ABILITIES[k].text}</small></span></div>`).join('')}` : ''}
      ${own ? `<div class="two">${sel === S.sword ? '<button disabled>Carried</button>' : '<button data-go="carry" style="background:linear-gradient(#fbf2dc,#dcc9a0);color:#1c1410">Carry this</button>'}${lv < D.SWORD_MAX ? `<button data-go="up" style="background:linear-gradient(#e0403a,#a81522)">Level ${lv + 1} &nbsp;${coin(D.upCost(lv, s))}</button>` : '<button disabled>Fully forged</button>'}</div>
        ${sel === 'rusty' && lv < D.SWORD_MAX ? '<p class="note">The gate hums louder with every level. Something wakes at 10.</p>' : ''}
        ${[['edge', 'Edge', D.EDGES], ['grip', 'Handle', D.GRIPS]].map(([k, n, T]) => `<h3>${n}</h3>${Object.entries(T).map(([id, e]) => `<button class="row" data-mod="${k}:${id}" aria-pressed="${m[k] === id}"><span><b>${e.name}</b><small>${e.text}</small></span>${m[k] === id ? 'Fitted' : (m.has || []).includes(id) ? 'Fit' : coin(e.cost * R.mod)}</button>`).join('')}`).join('')}
        ${lv > 1 ? `<button data-go="melt">Reset to level 1, get ${Math.round(spent(lv, s) * .8).toLocaleString()} coins back</button>` : ''}` : `${s.cost ? unlock('sword', s) : ''}${s.get.t === 'coins' ? '' : `<div class="row">${icon('lock')}<span><b>${s.cost ? 'Or earn it free' : 'Secret'}</b><small>${need(s)}</small></span></div>`}`}
      <h3>All swords, ${S.own.length} of ${SWORDS.length}</h3><div class="grid">${SWORDS.map(x => `<button style="--r:${RANKS[now(x).rank].col}" class="sw ${S.own.includes(x.id) ? '' : 'lock'}" data-sw="${x.id}" aria-pressed="${x.id === sel}" aria-label="${x.name}">${blade(x, upOf(x.id))}<em>${S.own.includes(x.id) ? (S.fresh.includes(x.id) ? 'New' : upOf(x.id)) : ''}</em></button>`).join('')}</div>`; P.scrollTop = y;
  } else if (view === 'set') { const y = P.scrollTop; P.innerHTML = `${settings('<button data-view="main">Back</button>')}<button class="row" data-go="learn">${icon('goal')}<span><b>${S.taught ? 'Play the lesson again' : 'Play the lesson'}</b><small>${S.taught ? 'You have had its reward' : prize}</small></span></button><button class="row" data-go="tale"><span><b>Watch the opening again</b></span></button><p class="note">${S.runs} runs, ${S.kills.toLocaleString()} enemies cut down. Progress is saved on this device.</p>`; P.scrollTop = y;
  } else if (view === 'mine') { const y = P.scrollTop; P.innerHTML = `<div class="top"><h2>Your own level</h2><button data-view="main">Back</button></div>${mixer()}`; P.scrollTop = y;
  } else { const T = view === 'charm' ? CHARMS : TOOLS; P.innerHTML = `<div class="top"><h2>${view === 'charm' ? 'Charm' : 'Tool'}</h2><button data-view="main">Back</button></div><p class="note">${view === 'charm' ? 'Works by itself during a fight' : 'Tap its button during a fight to use it'}</p>${Object.entries(T).map(([k, c]) => `<button class="row" ${hasItem(k) ? `data-item="${k}" aria-pressed="${S[view] === k}"` : 'data-shop="item"'}>${icon(k)}<span><b>${c.name}</b><small>${c.text}${c.cd ? `. Ready every ${c.cd} seconds` : ''}</small></span>${hasItem(k) ? '' : icon('lock') + 'Shop'}</button>`).join('')}`; }
}
/* ---------- settings, in the menu and in a pause ---------- */
let page = 'pic'; // which page of the settings is open
// what the picture is made of right now, so that every slider starts from what is on the screen
const shown = () => { const { res, aa, sun, grass, glow } = G.pic; return { res, aa, sun, grass, glow, fps: S.set.fps }; };
const settings = keys => { const at = { ...S.set, ...shown() }; return `<div class="aisles pages"><div class="top"><h2>Settings</h2>${keys}</div><div class="seg" role="group" aria-label="Settings">${Object.entries(TABS).map(([k, [i, n]]) => `<button data-page="${k}" aria-pressed="${page === k}">${icon(i)}${n}</button>`).join('')}</div></div>${OPTS[page].filter(o => !o.touch || phone).map(o => row(o, at[o.k])).join('')}${page === 'snd' ? `<button class="row" data-go="sound"><span><b>All sound</b></span>${S.sound ? 'On' : 'Off'}</button>` : ''}${window.RoninsGateStore?.privacy?.() ? '<button class="row slim" data-go="privacy"><span>Privacy choices for ads</span></button>' : ''}<button class="row slim" data-go="policy"><span>Privacy policy</span></button><button class="row slim" data-go="reset"><span>Put this page back to how it was</span></button>`; };
// a level of your own: what it pays changes while you slide
const mixer = () => `<div class="pays"><span>Rewards</span><b id="pays">x${level(D.OWN).coins}</b><small>Harder pays more, easier pays less. You get all of it when you win</small></div>
  <div class="opt wide"><b>Start from</b><div class="seg">${D.LEVELS.filter(i => i !== D.OWN).map(i => `<button data-like="${i}">${DIFFS[i].name}</button>`).join('')}</div></div>${Object.entries(D.MIX).map(([k, o]) => row({ ...o, k: 'mine.' + k, say: v => Math.round(v * 100) + '%' }, S.mine[k])).join('')}`;
function took(k) { // puts a choice to use at once
  if (k === 'hold') turned();   G.tune(); if (G.pic !== G.drawn || (S.set.gfx !== 'auto' && OPTS.pic.some(o => o.k === k && (o.pic || k === 'gfx')))) G.resize(); if (k === 'music' || k === 'fx') setVolume(S.set.music, S.set.fx); layout(); if (modal && G.mode === 'run') G.draw(0, 0); save();
}
// sliders and buttons work the same wherever they stand. Returns true when the page has to be drawn again
function pressed(d) {
  if (d.page) { page = d.page; return true; } if (d.opt) { const i = d.opt.indexOf(':'), k = d.opt.slice(0, i); choose(S.set, k, d.opt.slice(i + 1), shown()); took(k); if (k === 'buzz') buzz(30); return true; }
  if (d.like) { const { hp, dmg, spd, count } = DIFFS[d.like]; S.mine = { hp, dmg, spd, count }; save(); return true; }
  if (d.go === 'sound') { S.sound = !S.sound; setSound(S.sound); save(); return true; }
  if (d.go === 'reset') { for (const o of OPTS[page]) S.set[o.k] = BASE[o.k]; took(OPTS[page][0].k); return true; } return false;
}
function slid(e) {
  const i = e.target, k = i.dataset?.slide; if (!k) return; const v = +i.value, out = i.previousElementSibling; i.style.setProperty('--v', (v - i.min) / (i.max - i.min) * 100 + '%');
  if (k.startsWith('mine.')) { S.mine[k.slice(5)] = v; out.textContent = Math.round(v * 100) + '%'; $('pays').textContent = 'x' + level(D.OWN).coins; if (e.type === 'change') save(); return; }
  out.textContent = sayOf(k, v); if (k === 'res' && e.type !== 'change') return; const was = S.set.gfx; choose(S.set, k, v, shown()); took(k); if (k === 'fx' && e.type === 'change') sfx('gem', 6); if (was !== S.set.gfx) (modal ? pause.again : render)?.();
}
for (const id of ['panel', 'modal']) for (const t of ['input', 'change']) $(id).addEventListener(t, slid);
const buzz = p => { try { if (S.set.buzz) navigator.vibrate?.(p); } catch {} };
// the picture has a new shape: the phone was turned, or the player wants it another way
function turned(sure) { if (hold(S.set.hold, phone) || sure) { G.fov = 0; G.resize(); fit(); layout(); if (modal && G.demo) pages?.(); } }
// where the thumbs find their buttons
function layout() { const a = $('acts'), o = S.set; a.className = (o.hand === 'left' ? 'left ' : '') + (G.fight ? 'hand' : ''); a.style.setProperty('--k', o.size); if (o.stick === 'fixed' && G.mode === 'run') restStick(); else if (!stick) $('stick').hidden = true; }
/* ---------- unlocking: coins, real money or ads ---------- */
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const nextDay = () => { const d = new Date(), m = Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 6e4); return m > 59 ? `${m / 60 | 0} h ${m % 60} min` : `${m} min`; };
// real prices come from Google Play, for every price the shop knows
const TIERS = new Set(); for (const L of [HEROES, STAGES, SWORDS, CHESTS, Object.values(BOOSTS), Object.values(ITEMS), Object.values(WEAR).flat(), Array.from({ length: 40 }, (_, i) => weekly(Date.now() + i * 6048e5).item)]) for (const x of L) if (x?.cost?.usd) TIERS.add(x.cost.usd);
const askPrices = () => store.prices([...TIERS])?.then(() => { if (G.mode !== 'run' && !modal) render(); });
function policy() { open(`<div class="page"><div class="box" style="text-align:left"><h2>Privacy policy</h2><small>${DATE}</small>${POLICY.map(([h, t]) => `<h3>${h}</h3><p>${t}</p>`).join('')}<button class="go" id="back">Back</button></div></div>`); $('modal').onclick = e => { if (e.target.closest('#back')) { sfx('ui'); shut(); } }; }
async function sale(...a) { const ok = await store.buy(...a); if (!ok && store.why) toast(store.why); return ok; }
async function watch(place) { sleep(); const ok = await store.ad(place); wake(); if (!ok && store.why) toast(store.why); return ok; }
function unlock(kind, it) {
  const c = it.cost, n = adsOf(it.id); return `<div class="unlock"><div class="pick"><b>Unlock ${it.name}</b><span>${n} of ${c.ads} ads watched</span></div><span class="bar"><u style="width:${n / c.ads * 100}%"></u></span>
    <div class="ways3"><button data-pay="${kind}:${it.id}:coins">${coin(c.coins)}</button>${store.usd(c.usd) ? `<button class="yes" data-pay="${kind}:${it.id}:usd">${store.usd(c.usd)}</button>` : ''}<button class="adb" data-pay="${kind}:${it.id}:ad">${icon('ad')}Watch ad</button></div></div>`;
}
const adKey = (kind, id) => kind === 'wear' ? 'w.' + id : id; // clothes count their ads apart, some share a name with a sword
const GOODS = { wear: [piece, () => S.closet], hero: [id => HEROES.find(q => q.id === id), () => S.heroes], map: [id => STAGES.find(q => q.id === id), () => S.maps], sword: [sword, () => S.own], item: [id => ({ id, ...ITEMS[id] }), () => S.items] };
function gain(kind, it) { // it is yours, and you put it to use at once
  GOODS[kind][1]().push(it.id); S.fresh = S.fresh.filter(x => x !== it.id);
  if (kind === 'wear') putOn(it.id); if (kind === 'hero') { S.hero = eye = it.id; G.hero.attack(1); } if (kind === 'sword') { S.sword = sel = it.id; G.hero.attack(-1); } if (kind === 'item') S[CHARMS[it.id] ? 'charm' : 'tool'] = it.id;
  if (kind === 'map' && STAGES[S.stage] !== it) see('map', it.id); save(); sfx('evolve'); toast(`${it.name} is yours`);
}
function putOn(id, k = slotOf(id)) { (S.wear[S.hero] ||= {})[k] = id; delete trying[k]; G.hero.attack(1); }
function see(kind, id) { // look at something before buying it
  if (kind === 'wear') { slot = slotOf(id); if (!mine(piece(id))) trying[slot] = id; }
  if (kind === 'hero' && id !== eye) { eye = id; G.hero.attack(1); sfx('draw'); } if (kind === 'sword' && id !== sel) { sel = id; G.hero.attack(-1); sfx('swing'); }
  if (kind === 'map') { const i = STAGES.findIndex(q => q.id === id); if (i !== S.stage) { S.stage = i; visit(i); } }
}
async function boost(id, way) {
  const b = BOOSTS[id], n = way === 'usd' ? D.PACK : 1; if (way === 'coins' && !pay(b.cost.coins)) return; if (way === 'usd' && !await sale('boost.' + id, `${n} x ${b.name}`, b.cost.usd)) return; if (way === 'ad' && !await watch('boost.' + id)) return;
  S.boosts[id] = (S.boosts[id] || 0) + n; use.add(id); save(); if (way !== 'coins') sfx('buy'); toast(`${b.name}: you have ${S.boosts[id]}`); render();
}
/* ---------- the shop: samurai, katanas, power-ups, maps and chests in one place ---------- */
const price = (kind, id, c, ad, usd = c.usd && store.usd(c.usd), seen = adsOf(adKey(kind, id))) => `<div class="ways">${c.coins ? `<button data-pay="${kind}:${id}:coins">${coin(c.coins)}</button>` : ''}${c.usd && usd ? `<button class="yes" data-pay="${kind}:${id}:usd">${usd}</button>` : ''}${c.ads ? `<button class="adb" data-pay="${kind}:${id}:ad">${icon('ad')}${ad || (c.coins || c.usd ? `Ad ${seen + 1} of ${c.ads}` : `Watch ad ${seen + 1} of ${c.ads}`)}</button>` : ''}</div>`;
const good = ({ kind, id, col, pic, name, tag = '', text, mine, on, act, ways, more = '', look = true }) => `<div class="chest good ${mine ? 'mine' : ''}" style="--c:${col}"><${look ? `button class="see" data-see="${kind}:${id}" aria-label="Look at ${name}"` : 'div class="see"'}>${pic}<span><b>${name}</b>${tag ? `<em>${tag}</em>` : ''}<small>${text}</small></span></${look ? 'button' : 'div'}>${more}${mine ? `<div class="ways">${on ? `<button disabled>${icon('tick')}In use</button>` : `<button class="cream" data-equip="${kind}:${id}">${act}</button>`}${ways || ''}</div>` : ways}</div>`;
let rankOn = -1; // which rank of katana the shop shows, -1 for all
const ware = s => {
  const own = S.own.includes(s.id), lv = upOf(s.id), f = now(s); return good({ kind: 'sword', id: s.id, col: RANKS[f.rank].col, pic: blade(s, lv), name: f.name, tag: `Power ${powerOf(s)}`, text: `${own ? `Level ${lv}. ` : ''}${D.STYLES[s.style].name}${f.abs.length ? '' : '. ' + s.text}${own || !s.cost || s.get.t === 'coins' ? '' : `. <i>Free: ${need(s).replace(/^./, c => c.toLowerCase())}</i>`}`, more: f.abs.length ? chips(f.abs) : '', mine: own, on: S.sword === s.id, act: 'Carry',
    ways: own ? (lv < D.SWORD_MAX ? `<button data-pay="up:${s.id}:coins">Level ${lv + 1} ${coin(D.upCost(lv, s))}</button>` : '') : s.cost ? price('sword', s.id, s.cost) : `<div class="ways"><button disabled>${need(s)}</button></div>` });
};
const short = n => n < 1e4 ? n.toLocaleString() : `${+(n / 1e3).toFixed(1)}k`, left = ms => { const h = Math.max(1, Math.ceil(ms / 36e5)); return h > 47 ? `${Math.floor(h / 24)} days` : h > 24 ? '1 day' : h > 1 ? `${h} hours` : '1 hour'; };
// above the clothes: who gets dressed, and which kind of clothes
const dolls = () => { const L = HEROES.filter(has); return L.length > 1 ? `<div class="who2" role="group" aria-label="Samurai">${L.map(q => `<button data-hero="${q.id}" aria-pressed="${q.id === S.hero}" aria-label="${q.name}" style="--c:${q.col}"><img src="models/face-${q.id}.webp" alt=""></button>`).join('')}</div>` : ''; };
const racks = () => `<div class="ranks racks" role="group" aria-label="Clothes">${Object.entries(SLOTS).map(([k, n]) => `<button data-rack="${k}" aria-pressed="${slot === k}">${icon(k)}${n}</button>`).join('')}</div>`;
const aisles = {
  wear: () => {
    const W = weekly(), now = worn(), at = wearOf(slot, now[slot]), own = mine(at), all = CLOTHES.length, got = CLOTHES.filter(([id]) => mine(piece(id))).length, h = at.of && HEROES.find(q => q.id === at.of);
    const L = WEAR[slot].filter(x => !x.week || x === W.item || mine(x)), rank = x => mine(x) ? 0 : x.week ? 1 : 2; L.sort((a, b) => rank(a) - rank(b));
    return `${mine(W.item) ? '' : `<button class="weekly" data-try="${W.item.id}"><img src="models/wear-${W.item.id}.webp" alt=""><span><b>${W.item.name}</b><small>Only this week. Gone in ${left(W.left)}</small></span></button>`}
      <div class="tiles" role="group" aria-label="${SLOTS[slot]}">${L.map(x => { const o = mine(x), on = x === at, c = x.cost || {}, n = adsOf('w.' + x.id); return `<button class="tile ${on && busy ? 'busy' : ''} ${o ? 'own' : ''} ${x.only && !o ? 'only' : ''}" data-try="${x.id === 'none' ? slot + '.none' : x.id}" aria-pressed="${on}" aria-label="${x.name}">${x.free ? icon('none') : `<img src="models/wear-${x.id}.webp" alt="">`}<span>${o ? (on ? `${icon('tick')}On` : x.free ? 'None' : 'Yours') : x.of ? `${icon('lock')}${HEROES.find(q => q.id === x.of).name}` : x.only ? `${icon('ad')}${n} of ${c.ads}` : c.coins ? `${icon('coin')}${short(c.coins)}` : store.usd(c.usd)}</span>${x.only && !o ? '<em>Ads only</em>' : x.week && !o ? '<em class="wk">This week</em>' : ''}</button>`; }).join('')}</div>
      <p class="note"><span>Clothes only change how you look</span><span>You own ${got} of ${all}</span></p>
      <div class="tag"><div><b>${at.name}</b><small>${at.text}</small></div>${own ? `<div class="ways"><button disabled>${icon('tick')}Wearing</button></div>` : h ? `<div class="ways"><button class="cream" data-meet="${h.id}">Comes with ${h.name}. Meet them</button></div>` : price('wear', at.id, at.cost)}</div>`;
  },
  hero: () => HEROES.map(h => good({ kind: 'hero', id: h.id, col: h.col, pic: `<img src="models/face-${h.id}.webp" alt="">`, name: h.name, tag: `Strength ${Math.round(h.str * 100)}`, text: `${h.role}. ${h.skill.name}, ${h.ult.name}`, mine: has(h), on: S.hero === h.id, act: 'Choose', ways: has(h) ? '' : price('hero', h.id, h.cost) })).join(''),
  sword: () => `<div class="ranks" role="group" aria-label="Rank"><button data-rank="-1" aria-pressed="${rankOn < 0}">All</button>${RANKS.map((r, i) => `<button data-rank="${i}" aria-pressed="${rankOn === i}" style="--r:${r.col}">${r.name}</button>`).join('')}</div>${RANKS.map((r, i) => { if (rankOn >= 0 && rankOn !== i) return ''; const L = SWORDS.filter(s => s.rank === i).sort((a, b) => (a.cost?.coins || (i ? 1e9 : 0)) - (b.cost?.coins || (i ? 1e9 : 0))); return `<h3 class="rankh" style="--r:${r.col}">${r.name}<span>${L.filter(s => S.own.includes(s.id)).length} of ${L.length}</span></h3>${L.map(ware).join('')}`; }).join('')}`,
  item: () => `<p class="note">For one fight. Switch them on before you enter battle.</p>${Object.entries(BOOSTS).map(([id, b]) => good({ kind: 'boost', id, col: b.col, pic: `<i class="pic">${icon(id)}</i>`, name: b.name, tag: S.boosts[id] ? `You have ${S.boosts[id]}` : '', text: b.text, look: false, ways: price('boost', id, b.cost, 'Watch ad', store.usd(b.cost.usd) && `${D.PACK} for ${store.usd(b.cost.usd)}`) })).join('')}<p class="note">Yours forever. You carry one charm and one tool.</p>${Object.entries(ITEMS).map(([id, c]) => good({ kind: 'item', id, col: '#e9b95a', pic: `<i class="pic">${icon(id)}</i>`, name: c.name, tag: CHARMS[id] ? 'Charm' : 'Tool', text: `${c.text}${c.cd ? `. Ready every ${c.cd} seconds` : ''}${hasItem(id) ? '' : `. <i>Free at level ${c.lv}</i>`}`, look: false, mine: hasItem(id), on: S.charm === id || S.tool === id, act: 'Carry', ways: hasItem(id) ? '' : price('item', id, c.cost) })).join('')}`,
  map: () => STAGES.map((m, i) => { const own = stageOpen(i); return `${i === 4 ? '<h3>Behind the gate</h3>' : ''}<div class="chest good mapc" style="--c:${m.col}"><button class="see" data-see="map:${m.id}" aria-label="Look at ${m.name}"><img src="models/map-${m.id}.webp" alt=""><span><b>${m.name}</b><em>x${m.pay} rewards</em></span></button><small>${m.big}, ${m.bad.toLowerCase()}</small><small class="foe"><b>${D.BOSSES[m.boss].name}, ${D.BOSSES[m.boss].title}</b>${Object.values(D.BOSSES[m.boss].acts).join(', ')}</small>${own ? `<div class="ways"><button class="cream" data-equip="map:${m.id}">Go here</button></div>` : price('map', m.id, m.cost)}</div>`; }).join(''),
};
const chests = daily => CHESTS.filter(c => c.daily || c.cost.ads || c.cost.coins || store.usd(c.cost.usd)).map(c => { const free = c.daily && daily, n = adsOf(c.id); return `<div class="chest" style="--c:${c.col}"><img src="models/box-${c.id}.webp" alt=""><div><b>${c.name}</b><small>${c.coins.map(v => v.toLocaleString()).join(' to ')} coins, plus ${c.rolls} ${c.rolls > 1 ? 'prizes' : 'prize'}${c.sure ? '. A new sword every time, Epic or better' : ''}</small>${c.cost.ads ? `<small>${n} of ${c.cost.ads} ads watched</small>` : c.daily && !free ? `<small>Free again in ${nextDay()}</small>` : ''}</div>
      <div class="ways">${free ? `<button class="yes" data-box="${c.id}:free">Open free</button>` : `${c.cost.ads ? `<button class="adb" data-box="${c.id}:ad">${icon('ad')}Watch ad ${Math.min(n + 1, c.cost.ads)} of ${c.cost.ads}</button>` : ''}${c.cost.coins ? `<button data-box="${c.id}:coins">${coin(c.cost.coins)}</button>` : ''}${c.cost.usd && store.usd(c.cost.usd) ? `<button class="yes" data-box="${c.id}:usd">${store.usd(c.cost.usd)}</button>` : ''}`}</div>
      <details ${odds === c.id ? 'open' : ''} data-odds="${c.id}"><summary>Chances</summary>${Object.entries(c.odds).map(([k, v]) => `<span>${D.DROPS[k]}${k === 'scroll' ? ` (${c.scroll})` : k === 'gold' ? ` (${D.goldOf(c).toLocaleString()})` : ''}<b>${v}%</b></span>`).join('')}<small>For each prize. When it is a sword:</small>${rankOdds(c).map(([r, v]) => `<span style="color:${RANKS[r].col}">${RANKS[r].name}<b>${+v.toFixed(1)}%</b></span>`).join('') || '<span>You own every sword in here<b>Coins</b></span>'}<small>A scroll counts as one ad towards your next samurai. A sword level goes to a katana of rank ${RANKS[c.up].name} or below. If there is nothing left to win, you get coins instead.</small></details></div>`; }).join('');
async function payFor(kind, id, way) {
  if (kind === 'boost') return boost(id, way); if (kind === 'up') { forge(id); save(); return render(); }
  const it = GOODS[kind][0](id), key = adKey(kind, id); if (!it?.cost?.[way === 'ad' ? 'ads' : way] || (it.week && weekly().item !== it) || GOODS[kind][1]().includes(id) || (kind === 'item' && hasItem(id))) return; see(kind, id); render();
  if (way === 'coins' && !pay(it.cost.coins)) return; if (way === 'usd' && !await sale(`${kind}.${id}`, it.name, it.cost.usd)) return;
  if (way === 'ad') { if (!await watch(`${kind}.${id}`)) return; S.seen[key] = adsOf(key) + 1; if (S.seen[key] < it.cost.ads) { save(); toast(`${it.cost.ads - S.seen[key]} more for ${it.name}`); return render(); } }
  gain(kind, it); render();
}
/* ---------- chests ---------- */
let odds = '';
// swords you already own are out, so these change as your collection grows. The shop shows these same numbers
const poolOf = r => SWORDS.filter(s => s.rank === r && !S.own.includes(s.id) && s.get.t !== 'secret'), rankOdds = c => { const L = Object.entries(c.ranks).filter(([r]) => poolOf(+r).length), n = L.reduce((a, [, w]) => a + w, 0); return L.map(([r, w]) => [+r, w / n * 100]); };
function rollBox(c) { // decides what is inside and gives it to the player
  const R = Math.random, out = [], gold = Math.round((c.coins[0] + R() * (c.coins[1] - c.coins[0])) / 10) * 10; S.coins += gold; S.boxes++;
  const kinds = Object.entries(c.odds), draw = () => { let q = R() * 100; return (kinds.find(([, v]) => (q -= v) < 0) || kinds[0])[0]; }, list = Array.from({ length: c.rolls }, draw); if (c.sure && !list.includes('sword')) list[0] = 'sword';
  const coins = (n, why = 'Extra coins') => { S.coins += n; out.push({ k: 'gold', c: '#f0bd4e', tag: 'Coins', name: n.toLocaleString(), text: why }); };
  for (const k of list) {
    if (k === 'sword') { const L = rankOdds(c); if (!L.length) { coins(D.goldOf(c) * 2, 'You own every sword in here'); continue; } let w = R() * 100; const pool = poolOf((L.find(([, v]) => (w -= v) < 0) || L[0])[0]), s = pool[R() * pool.length | 0]; S.own.push(s.id); S.fresh.push(s.id); out.push({ sword: s, c: RANKS[s.rank].col, tag: `New ${RANKS[s.rank].name} sword`, name: s.name, text: s.abs.map(k => ABILITIES[k].name).join(', ') || s.text }); }
    else if (k === 'up') { const pool = S.own.filter(id => upOf(id) < D.SWORD_MAX && sword(id).rank <= c.up); if (!pool.length) { coins(D.goldOf(c), 'No sword left to forge'); continue; } const id = pool.includes(S.sword) && R() < .5 ? S.sword : pool[R() * pool.length | 0]; S.up[id] = upOf(id) + 1; out.push({ sword: sword(id), lv: S.up[id], c: '#ff8a5a', tag: 'Sword level', name: nameOf(sword(id)), text: `Now level ${S.up[id]}` }); }
    else if (k === 'scroll') { const h = HEROES.find(h => !has(h)); if (!h) { coins(D.goldOf(c), 'You own every samurai'); continue; } S.seen[h.id] = Math.min(h.cost.ads, adsOf(h.id) + c.scroll); if (S.seen[h.id] >= h.cost.ads) { S.heroes.push(h.id); out.push({ face: h, c: h.col, tag: 'New samurai', name: h.name, text: h.title }); } else out.push({ face: h, c: h.col, tag: c.scroll > 1 ? c.scroll + ' scrolls' : '1 scroll', name: h.name, text: `${S.seen[h.id]} of ${h.cost.ads} to unlock` }); }
    else coins(D.goldOf(c));
  } save(); return { gold, out };
}
async function openBox(id, way) { // way 'gift': it was given to you
  const c = CHESTS.find(q => q.id === id);
  if (way === 'free') { if (S.daily === today()) return; S.daily = today(); } if (way === 'coins' && !pay(c.cost.coins)) return; if (way === 'usd' && !await sale('chest.' + id, c.name, c.cost.usd)) return;
  if (way === 'ad') { if (!await watch('chest.' + id)) return; S.seen[id] = adsOf(id) + 1; if (S.seen[id] < c.cost.ads) { save(); return render(); } S.seen[id] = 0; }
  const { gold, out } = rollBox(c); sfx('draw'); open(`<div class="unbox" style="--c:${c.col}"><i></i><img src="models/box-${c.id}.webp" alt="${c.name}"></div>`);
  setTimeout(() => { sfx('evolve'); const t0 = performance.now(); open(`<h2>${c.name}</h2><p class="big">${coin(gold)}</p><div class="cards loot n${out.length}">${out.map((p, i) => `<div class="card" style="--i:${i * 2};--c:${p.c}"><span class="ic">${p.sword ? blade(p.sword, p.lv || 1) : p.face ? `<img src="models/face-${p.face.id}.webp" alt="">` : icon(p.k)}</span><em>${p.tag}</em><b>${p.name}</b><span>${p.text}</span></div>`).join('')}</div><button class="go box" id="ok">Take it</button>`); $('modal').onclick = e => { if (e.target.id === 'ok' && performance.now() - t0 > 300) { sfx('buy'); shut(); render(); } }; }, 1150);
}
const forge = id => { if (upOf(id) < D.SWORD_MAX && pay(D.upCost(upOf(id), sword(id)))) { S.up[id] = upOf(id) + 1; if (id === 'rusty' && S.up.rusty === D.SWORD_MAX) { sfx('evolve'); toast('The rust falls away. The Gatekeeper is awake'); } } };
const spent = (lv, s) => { let n = 0; for (let i = 1; i < lv; i++) n += D.upCost(i, s); return n; };
const pay = n => { if (S.coins < n) { toast(`You need ${(n - S.coins).toLocaleString()} more coins`); return false; } S.coins -= n; sfx('buy'); return true; };
$('panel').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; sfx('ui'); if (pressed(d)) return render();
  if (d.ab) return toast(`${ABILITIES[d.ab].name}: ${ABILITIES[d.ab].text}`); if (d.pay) return payFor(...d.pay.split(':')); if (d.box) return openBox(...d.box.split(':'));
  if (d.shop !== undefined) { if (!store.usd(1.99)) askPrices(); if (view !== 'shop') from = view; view = 'shop'; aisle = d.shop || aisle; eye = S.hero; sel = S.sword; $('panel').scrollTop = 0; }
  if (d.rack) { slot = d.rack; $('panel').scrollTop = 0; } if (d.try) { const none = d.try.endsWith('.none'), id = none ? 'none' : d.try, k = none ? d.try.slice(0, -5) : slotOf(id); slot = k; if (mine(wearOf(k, id))) putOn(id, k); else { trying[k] = id; G.hero.attack(-1); } sfx('draw'); if (b.classList.contains('weekly')) $('panel').scrollTop = 0; } if (d.meet) { aisle = 'hero'; $('panel').scrollTop = 0; see('hero', d.meet); }
  if (d.rank) rankOn = +d.rank; if (d.see) see(...d.see.split(':')); if (d.use) use.has(d.use) ? use.delete(d.use) : use.add(d.use);
  if (d.equip) { const [k, id] = d.equip.split(':'); see(k, id); if (k === 'hero') S.hero = id; if (k === 'sword') S.sword = id; if (k === 'item') S[CHARMS[id] ? 'charm' : 'tool'] = id; if (k === 'map') { hunting = false; view = 'main'; $('panel').scrollTop = 0; } }
  if (d.view) { view = d.view; eye = S.hero; if (view === 'swords') sel = S.sword; $('panel').scrollTop = 0; } if (d.diff) S.diff = +d.diff; if (d.mode) hunting = d.mode === '1'; if (d.item) S[view] = d.item; if (d.hero && d.hero !== eye) { eye = d.hero; trying = {}; if (S.heroes.includes(eye)) S.hero = eye; G.hero.attack(1); sfx('draw'); } if (d.tab) tab = d.tab; if (d.take) { S.sword = d.take; G.hero.attack(-1); sfx('swing'); } if (d.sw) { sel = d.sw; $('panel').scrollTop = 0; }
  if (d.mod) { const [k, id] = d.mod.split(':'), m = S.mods[sel] ||= {}; m.has ||= []; if (m[k] !== id) { if (!m.has.includes(id)) { if (pay((k === 'edge' ? D.EDGES : D.GRIPS)[id].cost * RANKS[sword(sel).rank].mod)) { m.has.push(id); m[k] = id; } } else m[k] = id; } }
  switch (d.go) {
    case 'prev': case 'next': S.stage += d.go === 'next' ? 1 : -1; visit(S.stage); break;
    case 'carry': S.sword = sel; break; case 'up': forge(sel); break;
    case 'melt': S.coins += Math.round(spent(upOf(sel), sword(sel)) * .8); S.up[sel] = 1; sfx('buy'); break;
    case 'policy': return policy(); case 'privacy': return window.RoninsGateStore?.privacy?.()?.(); case 'learn': return learn(); case 'tale': return tale(D.PROLOGUE, () => {}); case 'pick': view = 'pick'; $('panel').scrollTop = 0; break; case 'fight': if (!has(who())) return; save(); return begin();
  } save(); render();
};
$('panel').addEventListener('toggle', e => { if (e.target.dataset?.odds) odds = e.target.open ? e.target.dataset.odds : odds === e.target.dataset.odds ? '' : odds; }, true);
$('set').onclick = () => { sfx('ui'); view = view === 'set' ? 'main' : 'set'; $('panel').scrollTop = 0; render(); };
async function begin() { if (!canWear(lookOf(who()), who())) { toast('Getting dressed'); try { await fetchLook(lookOf(who()), undefined, who()); } catch { return toast('Could not load these clothes. Check your connection'); } if (view !== 'pick') return; } if (!ready(S.stage)) { toast('Loading the map'); try { await pack(S.stage); } catch { return toast('Could not load this map. Check your connection'); } if (view !== 'pick') return; } const st = STAGES[S.stage], go = () => fight(hunting), id = st.id; if (hunting || S.told.includes(id)) return go(); const lines = S.told.length ? st.story : [...D.PROLOGUE.slice(0, 3), st.story[1]]; tale(lines, () => { S.told.push(id); save(); go(); }); }
function fight(h) { $('home').hidden = true; $('hud').hidden = false; const m = S.mods[S.sword] || {}, boosts = [...use].filter(k => S.boosts[k] > 0); for (const k of boosts) S.boosts[k]--; use.clear(); save(); G.start({ boosts, stage: S.stage, diff: S.diff, hero: who(), look: lookOf(who()), sword: sword(S.sword), lv: upOf(S.sword), edge: m.edge, grip: m.grip, charm: S.charm, tool: S.tool, level: S.lv, hunt: h, own: S.mine }); layout(); }
/* ---------- the lesson for new players ---------- */
const GIFT = { coins: 1500, box: 'silver', boosts: ['fury', 'life'] }, prize = '1,500 coins, a silver chest and more';
const WAYS = { hand: ['By hand', 'You strike and use every ability yourself. More to do, more force', 'hand', 'me', 'me'], mix: ['A bit of both', 'Your sword strikes by itself. You choose when to use abilities', 'sword', 'auto', 'me'], auto: ['By itself', 'You walk and dodge. Your samurai does the rest', 'swift', 'auto', 'auto'] };
const ASK = {
  hold: ['How do you want to hold your phone?', () => [['tall', 'Upright', 'With one or two hands', 'tall'], ['wide', 'Sideways', 'Like a console', 'wide'], ['auto', 'Follow the phone', 'Turn it whenever you like', 'turn']]],
  hand: ['Where do you want the buttons?', () => [['right', 'On the right', 'You walk with your left thumb', 'hand'], ['left', 'On the left', 'You walk with your right thumb', 'hand']]],
  view: ['How do you want to see the fight?', () => [['high', 'High', 'You see everything around you', 'high'], ['close', 'Close', 'Right behind your samurai, like a film', 'close'], ['top', 'From the top', 'Straight down, like a map', 'top']]],
  style: ['How do you want to fight?', () => Object.entries(WAYS).map(([k, w]) => [k, w[0], w[1], w[2]])],
};
const PICT = { tall: 'M7 1h10a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zm0 3v15h10V4z', wide: 'M1 7v10a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H3a2 2 0 0 0-2 2zm3 0h15v10H4z', turn: 'M12 3a9 9 0 0 1 8.900 7.700L23 10l-3 5-4-4 2.300-.200A6.500 6.500 0 0 0 6.500 8.500L4.600 6.700A9 9 0 0 1 12 3zM1 14l3-5 4 4-2.300.200a6.500 6.500 0 0 0 11.800 2.300l1.900 1.800A9 9 0 0 1 3.100 13.300z', high: 'M12 1l5 5h-3.500v6h-3V6H7zM2 15l10-3 10 3-10 7z', close: 'M12 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6 23c0-7 2-11 6-11s6 4 6 11zM1 1h5v2H3v3H1zM18 1h5v5h-2V3h-3z', top: 'M2 2h20v20H2zm2 2v16h16V4zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z' };
const drawing = k => PICT[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PICT[k]}"/></svg>` : icon(k);
// one page for each question. A choice is put to use at once, so you see it before you go on
let pages = null; // puts the open page in its place again after the phone was turned
function ask(list, then) {
  const L = list.filter(k => phone || !['hold', 'hand'].includes(k)); let i = 0, own = () => Object.keys(WAYS).find(k => WAYS[k][3] === S.set.strike && WAYS[k][4] === S.set.skills) || '';
  const live = G.mode === 'run'; let demo = null;
  // the buttons and the stick stand in the part of the picture that stays free
  const stage = () => { const m = $('modal').classList, wide = pane.W > pane.H, left = S.set.hand === 'left'; m.toggle('sheet', live); m.toggle('side', live && wide); m.toggle('flip', live && wide && left); if (!live) return; const [, h] = aside(), a = $('acts').style, up = wide ? 0 : h, room = pane.H - up; $('hud').classList.add('show'); a.setProperty('--k', Math.min(S.set.size, room / 300, 1.1)); a.setProperty('--up', up + 'px'); const s = $('stick'); s.hidden = !phone || !['hold', 'hand', 'style'].includes(L[i]); s.className = ''; const w = wide ? $('modal').firstElementChild.offsetWidth : 0; put2(left ? pane.W - w - 76 : w + 76, room - 84); };
  const page1 = () => {
    if (i >= L.length) { demo?.stop(); $('hud').classList.remove('show'); $('acts').style.removeProperty('--up'); shut(); layout(); return then(); } const k = L[i], [q, of] = ASK[k], now = k === 'style' ? own() : S.set[k]; open(`<div class="page ask"><h2>${q}</h2>${of().map(([v, n, t, p]) => `<button class="row" data-v="${v}" aria-pressed="${v === now}">${drawing(p)}<span><b>${n}</b><small>${t}</small></span></button>`).join('')}<button class="go" id="on" ${now ? '' : 'disabled'}>Go on</button><p>You can change this at any time in the settings</p></div>`);
    if (live) { if (demo?.kind !== k) { demo?.stop(); demo = new Demo(G, k, phone); } else demo.fresh(); ui.teach(G); } stage(); pages = stage;
    $('modal').onclick = e => { const b = e.target.closest('button'); if (!b) return; sfx('ui'); if (b.id === 'on') { i++; return page1(); } if (!b.dataset.v) return; if (k === 'style') { [, , , S.set.strike, S.set.skills] = WAYS[b.dataset.v]; took('strike'); } else { S.set[k] = b.dataset.v; took(k); } page1(); };
  }; page1();
}
function welcome() {
  open(`<div class="box ask"><h2>Welcome, samurai</h2><p>Learn to fight in three minutes and choose how you want to play.</p><div class="row">${icon('box')}<span><b>Reward for finishing</b><small>1,500 coins, a silver chest, Dragon Tea and a Second Life</small></span></div><button class="go" id="on">Start the lesson</button><button id="no">I know how to play</button></div>`);
  $('modal').onclick = e => { const id = e.target.closest('button')?.id; if (!id) return; sfx('ui'); S.asked = 1; save(); shut(); if (id === 'on') learn(); else learn([{ ask: ['hold', 'hand', 'view', 'style'] }]); };
}
// steps: only these pages, for whoever knows how to fight already
async function learn(steps) {
  S.asked = 1; save(); if (!ready(0)) { toast('Loading the lesson'); try { await pack(0); } catch { return toast('Could not load the lesson. Check your connection'); } } if (!canWear(lookOf(HEROES.find(h => h.id === S.hero)), HEROES.find(h => h.id === S.hero))) { try { await rest; } catch {} }
  const h = HEROES.find(h => h.id === S.hero), m = S.mods[S.sword] || {}; $('home').hidden = true; $('hud').hidden = false; G.start({ lesson: 1, stage: 0, diff: 0, hero: h, look: lookOf(h), sword: sword(S.sword), lv: upOf(S.sword), edge: m.edge, grip: m.grip, charm: S.charm, tool: S.tool, level: S.lv, own: S.mine }); layout();
  new Lesson(G, { ask, over: steps ? () => { save(); home(); } : learned }, steps);
}
function learned() {
  const F = G.fight, first = !S.taught; for (const [k, n] of Object.entries({ ...F.did, light: 1 })) S.knows[k] = Math.min(99, (S.knows[k] || 0) + n); S.knows.slash = Math.max(1, S.knows.slash || 0); S.used[S.hero] = (S.used[S.hero] || 0) + 1;
  if (first) { S.taught = 1; S.coins += GIFT.coins; for (const k of GIFT.boosts) S.boosts[k] = (S.boosts[k] || 0) + 1; } save(); sfx('win');
  const draw = () => { open(`<div class="box ask"><h2>You are ready</h2>${first ? `<div class="row">${icon('coin')}<span><b>1,500 coins</b><small>More than halfway to Hayate, the second samurai</small></span></div><div class="row"><img class="gift" src="models/box-silver.webp" alt=""><span><b>Silver chest</b><small>Open it in a moment</small></span></div><div class="row">${icon('fury')}<span><b>${BOOSTS.fury.name} and ${BOOSTS.life.name}</b><small>Two power-ups for your next fight</small></span></div>` : ''}<h3>How hard should your fights be?</h3><div class="seg lv" role="group" aria-label="Difficulty">${[D.DIFFS.findIndex(d => d.id === 'novice'), 0, 1].map(i => `<button data-d="${i}" aria-pressed="${S.diff === i}">${DIFFS[i].name}<small>x${DIFFS[i].coins} coins</small></button>`).join('')}</div><p>${DIFFS[S.diff].note}</p><button class="go" id="on">${first ? 'Open the chest' : 'Back to camp'}</button></div>`);
    $('modal').onclick = e => { const b = e.target.closest('button'); if (!b) return; sfx('ui'); if (b.dataset.d) { S.diff = +b.dataset.d; save(); return draw(); } if (b.id === 'on') { shut(); home(); if (first) openBox(GIFT.box, 'gift'); } }; }; draw();
}
$('lessonx').onclick = () => { if (!modal) G.lesson?.skip(); };
function pause() {
  if (modal || G.mode !== 'run' || G.state !== 'play') return; if (G.aiming) G.aiming = null; const p = G.p;
  const main = () => { $('modal').classList.remove('sheet'); pause.again = null; open(`<div class="box"><h2 style="font-size:48px;text-align:center">Paused</h2><button class="go" id="res">Continue</button><div class="two"><button id="opts">${icon('gear')}Settings</button><button id="snd">Sound ${S.sound ? 'on' : 'off'}</button></div>${Object.entries(p.L).map(([k, l]) => `<div class="row"><i style="color:${TINT[k]}">${icon(k)}</i><span><b>${POWERS[k].name}, level ${l}</b><small>${POWERS[k].text(l)}</small></span></div>`).join('')}<button id="quit">${G.lesson ? 'Leave the lesson' : 'Give up this run'}</button></div>`); $('modal').onclick = e => { const i = e.target.closest('button')?.id; if (i === 'res') shut(); if (i === 'opts') { sfx('ui'); $('modal').scrollTop = 0; opts(); } if (i === 'snd') { S.sound = !S.sound; setSound(S.sound); save(); $('snd').textContent = 'Sound ' + (S.sound ? 'on' : 'off'); } if (i === 'quit') { shut(); if (G.lesson) return home(); G.state = 'dead'; G.deadT = 1.4; } }; };
  // the fight stays in sight above the settings, so you see at once what a choice does
  const opts = () => { const y = $('modal').firstElementChild?.scrollTop || 0; $('modal').classList.add('sheet'); pause.again = opts; open(`<div class="page">${settings('<div class="acts2"><button id="back">Back</button><button class="cream" id="res">Continue</button></div>')}</div>`); $('modal').firstElementChild.scrollTop = y; aside(); $('modal').onclick = e => { const b = e.target.closest('button'); if (!b) return; sfx('ui'); if (pressed(b.dataset)) return opts(); if (b.id === 'back') main(); if (b.id === 'res') shut(); }; }; main();
}
$('pause').innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 3h5v18H5zM14 3h5v18h-5z" fill="currentColor"/></svg>'; $('pause').onclick = pause;

/* ---------- input ---------- */
let touch = matchMedia('(pointer:coarse)').matches, stick = null, keys = {}, mouse = null, spaceAim = false;
const I = G.input;
const seat = () => [S.set.hand === 'left' ? pane.W - 96 : 96, pane.H - 128], put2 = (x, y) => { const s = $('stick').style; s.left = x + 'px'; s.top = y + 'px'; };
function restStick() { const [x, y] = seat(); put2(x, y); $('stick').hidden = false; $('stick').className = 'rest'; $('stick').firstChild.style.transform = ''; }
function endStick() { stick = null; $('stick').hidden = true; if (S.set.stick === 'fixed' && touch && G.mode === 'run') restStick(); readKeys(); }
let spin = null; // in the camp a finger turns the samurai around
// where you fight by hand a second finger strikes with a tap and dodges with a flick, wherever it is
let flick = null, wasd = false;
const flicked = (f, e) => { const F = G.fight, q = spotAt(e), x = q.x - f.x, y = q.y - f.y, d = Math.hypot(x, y), t = performance.now() - f.t; if (!F || modal || t > 280) return; if (d > 34 && S.set.flick) F.dodge(Math.atan2(x, y) + G.yaw); else if (d < 14 && t < 230 && (!f.first || (f.x > pane.W * .45) === (S.set.hand !== 'left'))) F.tap(); };
$('gl').onpointerdown = e => { const at = spotAt(e);
  if (G.mode === 'home' && !modal) { spin = { id: e.pointerId, x: at.x }; G.view.held = true; try { $('gl').setPointerCapture(e.pointerId); } catch {} return; } if (G.mode !== 'run' || modal) return; const F = G.fight, f = { id: e.pointerId, x: at.x, y: at.y, t: performance.now(), first: !stick };
  if (F && e.pointerType === 'mouse' && (wasd || e.button === 2)) { if (e.button === 2) F.guard(true); else { F.press(); spaceAim = true; } return; } // with one hand on the keys the mouse is the sword
  if (stick) { if ((F || G.eye.name === 'close') && !flick) { flick = f; try { $('gl').setPointerCapture(e.pointerId); } catch {} } return; } touch = e.pointerType !== 'mouse'; const own = S.set.stick === 'fixed' && touch, [x, y] = own ? seat() : [at.x, at.y]; stick = { id: e.pointerId, x, y, own, f }; try { $('gl').setPointerCapture(e.pointerId); } catch {} const s = $('stick'); s.hidden = false; s.className = ''; put2(x, y); s.firstChild.style.transform = ''; if (own) $('gl').onpointermove(e);
};
$('gl').onpointermove = e => { const at = spotAt(e); if (spin && e.pointerId === spin.id) { const V = G.view; V.to += (at.x - spin.x) * .011; V.a = V.to; spin.x = at.x; return; } if (e.pointerType === 'mouse') mouse = { x: at.x, y: at.y, t: performance.now() }; if (flick && e.pointerId === flick.id) { if (performance.now() - flick.t > 170) { if (flick.at !== undefined && !modal) G.eye.drag((flick.at - at.x) * .0065); flick.at = at.x; } return; } if (!stick || e.pointerId !== stick.id) return; let dx = at.x - stick.x, dy = at.y - stick.y; const d = Math.hypot(dx, dy), m = 46; if (d > m * 1.5 && !stick.own) { stick.x += dx * (1 - m * 1.5 / d); stick.y += dy * (1 - m * 1.5 / d); $('stick').style.left = stick.x + 'px'; $('stick').style.top = stick.y + 'px'; dx = at.x - stick.x; dy = at.y - stick.y; } const k = Math.min(1, m / (d || 1)); $('stick').firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; const q = Math.hypot(dx, dy), on = q > 7 ? Math.min(1, q / 30) / q : 0; I.x = dx * on; I.z = dy * on; };
$('gl').onpointerup = $('gl').onpointercancel = e => { if (spin && e.pointerId === spin.id) { spin = null; G.view.held = false; } if (G.fight && e.pointerType === 'mouse') { if (e.button === 2) G.fight.guard(false); else if (spaceAim) letGo(); } if (flick && e.pointerId === flick.id) { if (e.type === 'pointerup') flicked(flick, e); flick = null; } if (stick && e.pointerId === stick.id) { if (e.type === 'pointerup' && touch) flicked(stick.f, e); endStick(); } };
const sb = $('slash'); let sp = null;
sb.onpointerdown = e => { const at = spotAt(e); e.preventDefault(); if (modal) return; if (G.fight) G.fight.press(); else if (!G.aim()) return; sp = { id: e.pointerId, x: at.x, y: at.y }; sb.setPointerCapture(e.pointerId); };
sb.onpointermove = e => { if (sp && G.aiming) { const at = spotAt(e); const dx = at.x - sp.x, dy = at.y - sp.y; if (Math.hypot(dx, dy) > 16) G.aiming.dir = Math.atan2(dx, dy) + G.yaw; } };
sb.onpointerup = sb.onpointercancel = () => { if (sp) { sp = null; G.fight?.release(); cut(); } };
const letGo = () => { spaceAim = false; G.fight?.release(); cut(); }, gb = $('guard'); gb.onpointerdown = e => { e.preventDefault(); if (!modal) { gb.setPointerCapture(e.pointerId); G.fight?.guard(true); } }; gb.onpointerup = gb.onpointercancel = () => G.fight?.guard(false); $('dodge').onpointerdown = e => { e.preventDefault(); if (!modal) G.fight?.dodge(); };
function cut() { if (G.aiming) { S.slashes++; G.slash(); buzz([10, 40, 60]); } }
$('tool').onpointerdown = e => { e.preventDefault(); if (!modal) G.useTool(); }; $('skill').onpointerdown = e => { e.preventDefault(); skill(); };
function skill() { if (!modal && G.useSkill()) S.used[S.hero] = (S.used[S.hero] || 0) + 1; } $('ult').onpointerdown = e => { e.preventDefault(); if (!modal) G.useUlt(); };
function readKeys() { const k = c => keys[c] ? 1 : 0; I.x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'); I.z = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp'); }
addEventListener('keydown', e => {
  wake(); if (e.repeat) { if (G.mode === 'run' && !modal) e.preventDefault(); return; } keys[e.code] = 1;
  if (modal) { const c = $('modal').querySelectorAll('[data-i]')[+e.key - 1]; if (c) c.click(); if (e.code === 'Escape') $('res')?.click(); if (e.code === 'Enter' && document.activeElement === document.body) $('modal').querySelector('.go,#skip')?.click(); return; } if (G.mode !== 'run') return;
  if (!stick) readKeys(); if (/^(Key[WASD]|Arrow)/.test(e.code)) { wasd = true; touch = false; } const F = G.fight; if (e.code === 'Space') { e.preventDefault(); touch = false; if (F) { F.press(); spaceAim = true; } else spaceAim = G.aim(); } if (F && e.key === 'Shift') F.dodge(); if (F && e.code === 'KeyF') F.guard(true); if ((!F && e.key === 'Shift') || e.code === 'KeyE') G.useTool(); if (e.code === 'KeyQ') skill(); if (e.code === 'KeyR') G.useUlt(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = 0; if (!stick) readKeys(); if (e.code === 'Space' && spaceAim) letGo(); if (e.code === 'KeyF') G.fight?.guard(false); });
addEventListener('blur', () => { keys = {}; flick = null; G.fight?.release(); G.fight?.guard(false); endStick(); });
addEventListener('pointerdown', wake, true); addEventListener('pointerup', wake, true); addEventListener('contextmenu', e => e.preventDefault());
// the back button of an Android phone. If nobody takes it, the app closes
addEventListener('back', e => {
  if (modal) { e.preventDefault(); $('modal').querySelector('#back,#res')?.click(); } else if (G.mode === 'run') { e.preventDefault(); pause(); } else if (view !== 'main') { e.preventDefault(); sfx('ui'); view = view === 'shop' ? from : 'main'; eye = S.hero; sel = S.sword; $('panel').scrollTop = 0; render(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); sleep(); pause(); } else wake(); }); addEventListener('resize', () => turned(true));

/* ---------- go ---------- */
setSound(S.sound); setVolume(S.set.music, S.set.fx); G.tune();
let t0 = 0;
function loop(t) {
  requestAnimationFrame(loop); if (window.__stop) { t0 = t; return; } const beat = G.auto.beat, want = S.set.fps ? 1 / S.set.fps : 0, n = Math.max(1, Math.floor(want / beat + .25)), gap = (t - t0) / 1000; if (n > 1 && gap < (n - .4) * beat) return; // on a faster screen, waits for its turn
  t0 = t; if (spaceAim && G.aiming) { if (mouse && performance.now() - mouse.t < 4000) { const [x, y] = G.px(G.p.x, 1, G.p.z); G.aiming.dir = Math.atan2(mouse.x - x, mouse.y - y) + G.yaw; } else if (I.x || I.z) G.aiming.dir = Math.atan2(I.x, I.z) + G.yaw; } G.frame(Math.min(gap, .1), modal && G.mode === 'run' && !G.demo, gap);
}
window.__g = { G, S, ui, D, home, fight, pick, pause, rest, travel: i => pack(i) };
document.fonts.load('800 30px Mincho').catch(() => {}).then(() => requestAnimationFrame(() => { home(); askPrices(); if (!S.runs && !S.asked) welcome(); requestAnimationFrame(t => { t0 = t; loop(t); $('load').className = 'off'; }); }));
