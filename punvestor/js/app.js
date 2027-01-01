/* Punvestor: draws the pages and moves between them. */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const panel = $('#panel'), shapes = $('#shapes'), menu = $('#menu'), menuList = $('#menuList'), pill = $('#pill'), flyLayer = $('#fly'), q = $('#q');
$('#searchIcon').innerHTML = icon('search');

/* ---------- saved order of cards and menu ---------- */
let order = {}; try { order = JSON.parse(localStorage.getItem('showcase.punvestor.order')) || {}; } catch { /* storage is off */ }
function keep(name, ids) { if (ids) order[name] = ids; else delete order[name]; try { S.save ? localStorage.setItem('showcase.punvestor.order', JSON.stringify(order)) : localStorage.removeItem('showcase.punvestor.order'); } catch { /* works for this visit */ } }
const sorted = (list, name) => { const o = Array.isArray(order[name]) ? order[name] : [], at = (x) => { const i = o.indexOf(x.id); return i < 0 ? 99 : i; }; return [...list].sort((a, b) => at(a) - at(b)); };
const off = (ready) => ready ? '' : ' disabled';

/* ---------- pages ---------- */
let openCard = S.openStart ? S.lastCard : null, guarded = false, latest = '';
navigator.storage?.persisted?.().then(x => { guarded = x; }).catch(() => {});
/* what a stock looks like on a card, on Overview and Insights */
const faceHTML = (c) => `<span class="tile" aria-hidden="true" style="background:${c.color}">${c.letters}</span><span class="info"><span class="value">${icon('finance_mode')}${S.baht ? '฿' : ''}${S.hide ? '••••' : c.value}${S.percent ? ` <em class="${c.change[0] === '+' ? 'up' : 'down'}">(${c.change})</em>` : ''}</span><span class="name">${c.name}</span></span>`;
const PAGE = {
  overview: () => `<div class="cards">${sorted(CARDS, 'cards').map((c, i) => `<div class="slot" data-id="${c.id}" data-find="${c.name.toLowerCase()}"><div><article class="card${openCard === c.id ? ' open' : ''}">
    <button class="face" data-act="card" aria-expanded="${openCard === c.id}">${faceHTML(c)}</button>
    <div class="fold"><div><div class="tray"><button class="btn move" data-act="moveHint">${icon('swap_vert')}Move Item</button>
      <div class="btn step"><input type="number" min="1" max="${CARDS.length}" value="${i + 1}" aria-label="Position of ${c.name}"><span><button data-act="up" aria-label="Move ${c.name} up">${icon('keyboard_arrow_up')}</button><button data-act="down" aria-label="Move ${c.name} down">${icon('keyboard_arrow_down')}</button></span></div>
      <button class="btn view"${off(CARD_VIEW_READY)}>${icon('visibility')}View</button></div></div></div></article></div></div>`).join('')}</div>`,
  settings: () => `<div class="rows">${SETTINGS.map(s => `<div class="slot${s.act ? ' last' : ''}" data-id="${s.id}" data-find="${s.name.toLowerCase()}"><div><button class="rowbtn" data-act="${s.act || 'open'}"${off(s.ready)}><span>${s.name}</span>${icon('arrow_forward')}</button></div></div>`).join('')}</div>`
};
PAGE.insights = insightsPage;
for (const x of [...SETTINGS.filter(s => !s.act), { id: 'examples', name: 'Example Buttons' }]) PAGE[x.id] = () => `<div class="general"><header><h1 tabindex="-1">${x.name}</h1><button data-act="back" aria-label="Back">${icon('arrow_back')}</button></header>${SECTION[x.id]()}</div>`;
const depth = (p) => p === 'settings' ? 0 : p === 'examples' ? 2 : 1; // how far inside Settings
const inSettings = (p) => p !== 'overview' && p !== 'insights'; // Settings and everything in it
const inside = (p) => p !== 'overview' && p !== 'settings'; // a page opened from a Settings row
const fillTest = (p) => $$('[data-t]', p).forEach(i => { i.value = TEST[i.dataset.t]; });
function build(name) {
  const p = document.createElement('div'); p.className = 'page'; p.dataset.page = name; p.innerHTML = PAGE[name]();
  fillTest(p); wireVaults(p);
  if (name === 'insights') queueMicrotask(() => { startScroll(p); startCharts(p); startDecrypt(p); });
  const cards = $('.cards', p); if (cards) dragList(cards, '.move', (ids) => { keep('cards', ids); number(); }, number);
  return p;
}
const number = () => $$('.cards .slot').forEach((s, i) => roll($('.step input', s), i + 1));
/* The position number rolls like a slot machine, through every number on the way. It can change its mind while still rolling. */
function roll(input, to) {
  const m = input.reel ||= { p: +input.defaultValue, v: 0, frame: 0, last: 0 }; input.value = m.to = to; if (m.frame) return;
  if (time() < 20 || !input.offsetParent || !input.closest('.open')) { m.p = to; m.v = 0; return; }
  if (Math.abs(m.p - to) < .01) return;
  const reel = document.createElement('i'); reel.className = 'reel'; reel.setAttribute('aria-hidden', 'true'); reel.innerHTML = '<b></b><b></b>'; input.after(reel); input.classList.add('rolling'); m.last = performance.now();
  const draw = () => { const low = Math.floor(m.p); [...reel.children].forEach((b, k) => { b.textContent = low + k; b.style.transform = `translateY(${((low + k - m.p) * 100).toFixed(1)}%)`; }); reel.style.setProperty('--fast', Math.min(1, Math.abs(m.v) * 60).toFixed(2)); };
  const step = (now) => {
    [m.p, m.v] = chase(m.p, m.v, m.to, Math.min(48, Math.max(1, now - m.last))); m.last = now;
    if (!input.isConnected || Math.abs(m.to - m.p) < .012 && Math.abs(m.v) < .0004) { m.p = m.to; m.v = m.frame = 0; reel.remove(); input.classList.remove('rolling'); return; }
    draw(); m.frame = requestAnimationFrame(step);
  };
  draw(); m.frame = requestAnimationFrame(step);
}

/* ---------- moving between pages ---------- */
let now = 'overview', busy = false, next = null, carry = false; // carry: the search text moves along to the Settings list
const route = () => { const h = location.hash.slice(1); return PAGE[h] ? h : 'overview'; };
const go = (p) => { if (p === 'overview') { if (route() !== 'overview') location.hash = 'overview'; } else location.hash = p; };
const bare = (p) => p === 'insights'; // pages without the search bar
const surfaces = (page) => inside(page.dataset.page) ? [panel] : $$(page.dataset.page === 'overview' ? '.slot:not(.gone) .card' : '.slot:not(.gone) > div > .rowbtn', page);

async function show(to) {
  if (busy) { next = to; return; }
  if (to === now) return;
  busy = true; closePicker(); const from = now, old = $('.page', panel), page = build(to), jobs = []; now = to;
  if (document.activeElement === q && bare(to)) q.blur();
  panel.append(page); old.inert = true;
  // the search bar leaves or comes back: the panel is tall for the whole move, and its top edge slides over the bar's place
  const bar = $('#search'), swap = bare(from) !== bare(to), edge = [];
  if (swap) {
    const room = bar.offsetHeight + parseFloat(getComputedStyle(document.documentElement).fontSize) * .8, round = getComputedStyle(panel).borderTopLeftRadius, cut = (y) => ({ clipPath: `inset(${y}px 0px 0px 0px round ${round})` }), leaves = bare(to);
    $('#app').classList.add('bare'); (leaves ? old : page).style.top = room + 'px';
    const on = { opacity: 1, visibility: 'visible' }, off = { opacity: 0, visibility: 'visible' };
    edge.push(run(panel, leaves ? [cut(room), cut(0)] : [cut(0), cut(room)]), run(bar, leaves ? [on, off] : [off, on])); jobs.push(...edge.map(x => x.finished));
  }
  const hadFocus = old.contains(document.activeElement) || document.activeElement === document.body || menu.contains(document.activeElement);
  if (S.calm) { page.style.opacity = 0; jobs.push(fadeOut(old), fadeIn(page)); }
  else if (inSettings(from) && inSettings(to)) {
    // inside Settings: opening a category swipes left, going back swipes right
    const way = depth(to) < depth(from) ? -1 : 1;
    jobs.push(run(old, [{ transform: 'none' }, { transform: `translateX(${-100 * way}%)` }]).finished, run(page, [{ transform: `translateX(${100 * way}%)` }, { transform: 'none' }]).finished);
  } else {
    // between the main pages: every shape turns into one of the next page's shapes; extra ones split off or join the last
    page.style.opacity = 0; const a = surfaces(old).map(boxOf), b = surfaces(page).map(boxOf); panel.classList.add('morphing'); // measured first, because morphing hides the real backgrounds
    if (a.length && b.length) for (let i = 0; i < Math.max(a.length, b.length); i++) jobs.push(shape(shapes, a[Math.min(i, a.length - 1)], b[Math.min(i, b.length - 1)]));
    jobs.push(fadeOut(old), fadeIn(page));
  }
  movePill(to); if (!carry) { q.value = ''; showClear(q); }
  await Promise.all(jobs);
  // put the real backgrounds back in the same frame the moving shapes leave, with no fade of their own
  panel.classList.add('settle'); panel.classList.remove('morphing'); old.remove(); shapes.replaceChildren();
  if (swap) { $('#app').classList.toggle('bare', bare(to)); page.style.top = ''; edge.forEach(x => x.cancel()); }
  page.getAnimations().forEach(x => x.cancel()); page.style.opacity = '';
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.remove('settle')));
  tellPage(); if (hadFocus) ($('h1', page) || panel).focus({ preventScroll: true });
  busy = false; if (carry) { carry = false; if (now === 'settings') searchSettings(page, q.value); }
  if (next && next !== now) { const n = next; next = null; show(n); } else next = null;
}
const pageName = () => now === 'overview' ? 'Overview' : $('h1', panel)?.textContent || 'Settings';
function tellPage() { document.title = now === 'overview' ? 'Punvestor' : `${pageName()}, Punvestor`; panel.setAttribute('aria-label', pageName()); announce(pageName()); }
addEventListener('hashchange', () => { setMenu(false); show(route()); });

/* ---------- bottom button and menu ---------- */
const menuId = (p) => p === 'overview' ? null : inSettings(p) ? 'settings' : p; // the menu item a page belongs to
const here = (p) => MENU.find(m => m.id === menuId(p)) || HOME;
const pillHTML = (m) => `${icon(m.icon)}<span>${m.name}</span>`;
/* The page you are on is in the bottom button, so its place in the menu holds Overview, so there is a way back. */
const itemHTML = (m) => { const s = m.id === menuId(now) ? HOME : m; return `<button data-act="menuItem" data-go="${s.id}"${off(s.ready)}>${icon(s.icon)}<span>${s.name}</span></button><button class="grip" aria-label="Move ${s.name}. Use the up and down arrow keys">${icon('drag_handle')}</button>`; };
function movePill(to) {
  const cur = $('.now', pill), target = here(to); if (cur.dataset.id === target.id) return;
  const item = $(`[data-id=${target === HOME ? cur.dataset.id : target.id}]`, menuList), open = $('.fold', menu).getBoundingClientRect().height > 40, fromIcon = $('svg', item), fromText = $('button span', item);
  const fresh = document.createElement('span'); fresh.className = 'now'; fresh.dataset.id = target.id; fresh.innerHTML = pillHTML(target);
  cur.classList.replace('now', 'was'); pill.prepend(fresh);
  if (open) { fly(flyLayer, fromIcon, $('svg', fresh)); fly(flyLayer, fromText, $('span', fresh)); } else fadeIn(fresh).then(() => fresh.getAnimations().forEach(x => x.cancel()));
  fadeOut(cur).then(() => { cur.remove(); for (const li of menuList.children) { const m = MENU.find(x => x.id === li.dataset.id), go = $('[data-go]', li).dataset.go; if (go !== (m.id === menuId(now) ? 'overview' : m.id)) li.innerHTML = itemHTML(m); $('button', li).getAnimations().forEach(x => x.cancel()); } });
  if (open) run($('button', item), [{ opacity: 1 }, { opacity: 0 }]);
}
function setMenu(open) {
  if (menu.classList.contains('open') === open) return;
  if (open) closePicker();
  const row = !open && picked; picked = null; const dust = Particles.on();
  // pt: the menu itself is invisible while its pixels fly. hold: it keeps its size until they are gone
  if (dust) menu.classList.add('pt'); else if (menu.classList.contains('pt')) settleMenu();
  if (dust && !open) menu.classList.add('hold');
  menu.classList.toggle('open', open); document.body.classList.toggle('menu-open', open); pill.setAttribute('aria-expanded', open); $('#app').inert = open;
  if (dust) Particles.play(open, row, settleMenu);
}
let picked = null; // the menu item that was just chosen
function settleMenu() { menu.classList.remove('hold'); menu.offsetWidth; menu.classList.remove('pt'); }

/* ---------- card position ---------- */
function moveCard(slot, to) {
  const list = slot.parentElement, all = [...list.children], at = all.indexOf(slot); to = Math.max(0, Math.min(all.length - 1, to));
  if (to !== at) { slot.classList.add('lift'); glide(list, () => to < at ? all[to].before(slot) : all[to].after(slot)); setTimeout(() => slot.classList.remove('lift'), time()); keep('cards', [...list.children].map(s => s.dataset.id)); }
  number(); announce(`${CARDS.find(c => c.id === slot.dataset.id).name}, position ${[...list.children].indexOf(slot) + 1} of ${all.length}`);
}

/* ---------- helpers for the settings pages ---------- */
/* The little squares on Appearance always show the colors in use. */
function swatches(smooth) {
  const p = { ...paletteFor(S), main: mainShown(S) }; $$('.favor').filter(b => b.dataset.k in p).forEach(b => { const i = $('i', b), c = p[b.dataset.k], was = getComputedStyle(i).backgroundColor; i.style.background = c; $('.sr', b).textContent = c; if (smooth) run(i, [{ backgroundColor: was }, { backgroundColor: c }], { fill: 'none', duration: time() * smooth }); });
}
let saving; const later = () => { clearTimeout(saving); saving = setTimeout(store, 250); };
async function guard(set) {
  if (guarded) return; // browsers have no way to give this back
  try { guarded = await navigator.storage.persist(); } catch { guarded = false; }
  set(guarded);
}
async function checkUpdate() {
  const say = (t) => { latest = t; const e = $('#latest'); if (e) { e.textContent = t; fadeIn(e); } };
  try { const r = await fetch('version.json', { cache: 'no-store' }); if (!r.ok) throw 0; const v = String((await r.json()).version).slice(0, 12); say(v); return v; } catch { say('No internet'); }
}
/* Resets happen only when the button is held until the border around it is full. Letting go early runs it back. */
const HOLD = 1200; // milliseconds to fill, at an even speed
const LET_GO = .75; // letting go runs back in 25% less time than it took to fill. Both are linear, with no easing
const RESET = {
  resetColors() { Object.assign(S, { revolve: false, hadRevolve: false, main: '', mode: 'dark', adv: false, base: '', over: {} }); store(); applyTheme(S, true); },
  removePresets() { themes = []; at.themes.sel = null; writeThemes(); },
  resetCards() { keep('cards'); }, resetMenu() { keep('menu'); glideMenu(); },
  resetAll() { S = { ...DEFAULTS, over: {} }; store(); applyAccess(); openCard = S.lastCard; keep('cards'); keep('menu'); glideMenu(); applyTheme(S, true); }
};
let held = null;
function holdStart(b) {
  if (held || b.done) return;
  let s = $('.border', b);
  if (!s) { b.insertAdjacentHTML('beforeend', '<svg class="border"><path pathLength="1"/></svg>'); s = $('.border', b); }
  const w = s.clientWidth, h = s.clientHeight, e = parseFloat(getComputedStyle(s).strokeWidth) / 2, r = Math.min(h / 2, parseFloat(getComputedStyle(b).borderTopLeftRadius)) - e, p = $('path', s);
  p.setAttribute('d', `M${e + r} ${e}H${w - e - r}A${r} ${r} 0 0 1 ${w - e} ${e + r}V${h - e - r}A${r} ${r} 0 0 1 ${w - e - r} ${h - e}H${e + r}A${r} ${r} 0 0 1 ${e} ${h - e - r}V${e + r}A${r} ${r} 0 0 1 ${e + r} ${e}Z`); // starts at the top left, goes clockwise
  const from = p.fill ? getComputedStyle(p).strokeDashoffset : 1; p.fill?.cancel(); s.getAnimations().forEach(x => x.cancel());
  p.style.opacity = 1; p.fill = p.animate([{ strokeDashoffset: from }, { strokeDashoffset: 0 }], { duration: HOLD * parseFloat(from), easing: 'linear', fill: 'both' });
  held = { b, p }; p.fill.onfinish = () => holdDone(b, s, p);
}
function holdStop() {
  if (!held) return; const { p } = held, at = getComputedStyle(p).strokeDashoffset; held = null; p.fill.cancel();
  p.fill = run(p, [{ strokeDashoffset: at }, { strokeDashoffset: 1 }], { duration: Math.max(1, HOLD * LET_GO * (1 - parseFloat(at))), easing: 'linear' }); p.fill.onfinish = () => { p.style.opacity = ''; p.fill.cancel(); p.fill = null; };
}
function holdDone(b, s, p) {
  held = null; b.done = true; if (b.dataset.hold === 'removeItem') return removeItem(b); const t = $('span', b), name = t.textContent, say = (x) => { t.textContent = x; fadeIn(t); };
  RESET[b.dataset.hold](); syncSearch(); say('Done'); announce(`${name}, reset done`);
  run(s, [{ opacity: 1 }, { opacity: 0 }], { easing: 'linear' }).finished.then(() => { p.style.opacity = ''; p.fill.cancel(); p.fill = null; }).catch(() => {});
  setTimeout(() => { say(name); b.done = false; }, 1500);
}
document.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-hold]'); if (b && !e.button && !S.noHold) { holdStart(b); b.addEventListener('pointerleave', holdStop, { once: true }); } });
/* Reset Without Holding: one press fills the border by itself, another press stops it. */
const letGo = () => { if (!S.noHold) holdStop(); };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-hold]'); if (!b || !S.noHold) return; if (held) holdStop(); else { holdStart(b); announce(`${b.dataset.say ? 'Removing ' + b.dataset.say : 'Resetting ' + $('span', b).textContent}. Press again to stop.`); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, letGo);
for (const n of ['blur', 'hashchange']) addEventListener(n, holdStop);
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-hold]')) e.preventDefault(); }); // a long press on phones
document.addEventListener('keydown', (e) => { const b = document.activeElement.closest('[data-hold]'); if (b && !S.noHold && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) holdStart(b); } });
document.addEventListener('keyup', letGo);
const sliding = new WeakMap(); // sliders glide to their value
function showSlider(t) {
  const box = t.closest('.slider'), out = $('output', box), at = (v) => (v - t.min) / (t.max - t.min) * 100; t.setAttribute('aria-valuetext', t.value + '%');
  let m = sliding.get(t); if (!m) sliding.set(t, m = { p: parseFloat(box.style.getPropertyValue('--p')), v: 0, frame: 0, last: 0 });
  const draw = () => { box.style.setProperty('--p', m.p.toFixed(3)); out.textContent = Math.round(+t.min + m.p / 100 * (t.max - t.min)) + '%'; };
  if (time() < 20 || !t.isConnected) { cancelAnimationFrame(m.frame); Object.assign(m, { p: at(+t.value), v: 0, frame: 0 }); return draw(); }
  const step = (now) => {
    const to = at(+t.value); [m.p, m.v] = chase(m.p, m.v, to, Math.min(48, Math.max(1, now - m.last))); m.last = now;
    const there = Math.abs(to - m.p) < .05 && Math.abs(m.v) < .002; if (there) { m.p = to; m.v = 0; }
    draw(); m.frame = there || !t.isConnected ? 0 : requestAnimationFrame(step);
  };
  if (!m.frame) { m.last = performance.now(); m.frame = requestAnimationFrame(step); }
}
const glideMenu = () => glide(menuList, () => sorted(MENU, 'menu').forEach(m => menuList.append($(`[data-id=${m.id}]`, menuList))));

/* A small X in the text box being typed in, which empties it. In the search bar it stays for as long as there is text. */
const CLEARS = '#q, .line > input, .vtool input[data-vt]';
function showClear(i, on = i === q || i === document.activeElement) {
  on &&= i.value !== ''; let x = i.clearer;
  if (!x) { if (!on) return; x = i.clearer = document.createElement('button'); x.className = 'clear'; x.type = 'button'; x.tabIndex = -1; x.dataset.act = 'clear'; x.setAttribute('aria-label', 'Clear text'); x.innerHTML = icon('close'); x.box = i; i.before(x); }
  if (on) { const s = i.offsetHeight; Object.assign(x.style, { left: i.offsetLeft + i.offsetWidth - s * 1.1 + 'px', top: i.offsetTop + 'px', width: s + 'px', height: s + 'px' }); x.offsetWidth; }
  x.classList.toggle('show', on); i.classList.toggle('clears', on);
}
document.addEventListener('pointerdown', (e) => { if (e.target.closest('.clear')) e.preventDefault(); }); // the box keeps its cursor, and phones keep the keyboard open
document.addEventListener('mousedown', (e) => { if (e.target.closest('.clear')) e.preventDefault(); });
for (const n of ['focusin', 'input']) document.addEventListener(n, (e) => { if (e.target.matches(CLEARS)) showClear(e.target); });
document.addEventListener('focusout', (e) => { if (e.target.matches(CLEARS)) showClear(e.target, e.target === q); });

/* ---------- clicks and typing ---------- */
const ACT = {
  card(b) { const c = b.closest('.card'), id = b.closest('.slot').dataset.id; openCard = openCard === id ? null : id; S.lastCard = openCard || ''; store(); $$('.card').forEach(x => { const o = x === c && openCard === id; x.classList.toggle('open', o); $('.face', x).setAttribute('aria-expanded', o); }); },
  up(b) { const s = b.closest('.slot'); moveCard(s, [...s.parentElement.children].indexOf(s) - 1); },
  down(b) { const s = b.closest('.slot'); moveCard(s, [...s.parentElement.children].indexOf(s) + 1); },
  open(b) { go(b.closest('.slot').dataset.id); }, back() { go(now === 'examples' ? 'help' : 'settings'); }, credits(b) { Credits.open(b); }, examples() { go('examples'); }, menuItem(b) { picked = b.parentElement; if (route() === b.dataset.go) setMenu(false); go(b.dataset.go); },
  color(b) {
    const i = $('i', b), k = b.dataset.k, now = k === 'test' ? TEST.color : k === 'main' ? mainShown(S) : paletteFor(S)[k];
    openPicker(i, now, (c) => { i.style.background = c; if (k === 'test') { TEST.color = c; return; } if (k === 'main') { S.main = c; if (!S.revolve) { S.revolve = true; $$('[data-k=revolve]').forEach(x => x.setAttribute('aria-checked', true)); } } else S.over[k] = c; applyTheme(S); swatches(); later(); });
  },
  switch(b) {
    const k = b.dataset.k, set = (v) => b.setAttribute('aria-checked', v);
    if (k.startsWith('test-')) return set(TEST[k.slice(5)] = !TEST[k.slice(5)]);
    if (k === 'guard') return guard(set);
    S[k] = !S[k];
    // Advanced colors, the main color and high contrast: turning one on turns off what it replaces
    const wasAdv = k !== 'adv' && S.adv;
    if (k === 'adv' && S.adv) { const base = S.revolve ? S.main || 'auto' : ''; if (base !== S.base) S.over = {}; S.base = base; S.hadRevolve = S.revolve; S.revolve = S.contrast = false; }
    if (k === 'contrast' && S.contrast) S.adv = false;
    if (!S.adv && (k === 'adv' || wasAdv) && S.hadRevolve) { S.revolve = true; S.hadRevolve = false; }
    store();
    if (['adv', 'revolve', 'contrast', 'blind'].includes(k)) { applyTheme(S, true); graySearch(); swatches(true); }
    if (['boldText', 'spacing', 'contrast', 'big', 'handles', 'noHold', 'hollow', 'calm', 'motion'].includes(k)) applyAccess();
    syncPieces(); if (k === 'save') { keep(''); writeThemes(); } if (k === 'speak' && !S.speak) speechSynthesis?.cancel();
  },
  theme(b) {
    const t = b.parentElement, v = b.dataset.v; t.dataset.v = v; $$('button', t).forEach(x => x.setAttribute('aria-checked', x === b));
    if (t.dataset.k === 'test') TEST.theme = v; else if (S.mode !== v) { S.mode = v; store(); applyTheme(S, true); swatches(true); }
  },
  clear(b) { const i = b.box; i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); },
  ask(b) { const x = b.parentElement, o = x.classList.toggle('open'); b.setAttribute('aria-expanded', o); },
  moveHint(b) { $('input', b.parentElement).focus(); }, update: () => syncApp(), ...VAULT_ACT
};
document.addEventListener('click', (e) => {
  if (e.target.closest('#pill')) return setMenu(!menu.classList.contains('open'));
  if (menu.classList.contains('open') && !menu.contains(e.target)) return setMenu(false);
  const b = e.target.closest('[data-act]'); if (b && !busy) ACT[b.dataset.act](b);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t === q) {
    const s = q.value.trim().toLowerCase(), page = $('.page:last-child', panel);
    if (now === 'overview') $$('.slot', page).forEach(x => x.classList.toggle('gone', !x.dataset.find.includes(s)));
    else if (now === 'settings' && !busy) searchSettings(page, s);
    else if (s && inSettings(now)) { carry = true; go('settings'); } // searching from inside a category searches all of them
  }
  else if (t.dataset.s) { S[t.dataset.s] = t.value; later(); }
  else if (t.dataset.t) TEST[t.dataset.t] = t.value;
  else if (t.dataset.r) {
    showSlider(t); if (t.dataset.r === 'test') TEST.slider = +t.value; else { S[t.dataset.r] = +t.value; applyAccess(); later(); }
  }
});
document.addEventListener('change', (e) => { if (e.target.closest('.step')) moveCard(e.target.closest('.slot'), (parseInt(e.target.value) || 1) - 1); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); pill.focus(); } });
document.addEventListener('keydown', (e) => { // move menu items with the arrow keys
  const g = document.activeElement.closest('.grip'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault();
  const li = g.parentElement, to = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling; if (!to) return;
  glide(menuList, () => e.key === 'ArrowUp' ? to.before(li) : to.after(li)); g.focus(); const ids = [...menuList.children].map(x => x.dataset.id); keep('menu', ids);
  announce(`${$('button span', li).textContent}, position ${ids.indexOf(li.dataset.id) + 1} of ${ids.length}`);
});
dragList(menuList, '.grip', (ids) => keep('menu', ids));

/* ---------- start ---------- */
now = route(); $('#app').classList.toggle('bare', bare(now));
menuList.innerHTML = sorted(MENU, 'menu').map(m => `<li data-id="${m.id}">${itemHTML(m)}</li>`).join('');
pill.innerHTML = `<span class="now" data-id="${here(now).id}">${pillHTML(here(now))}</span>${icon('arrow_upward')}`;
applyAccess(); panel.append(build(now)); applyTheme(S); document.title = now === 'overview' ? 'Punvestor' : `${pageName()}, Punvestor`; panel.setAttribute('aria-label', pageName());
panel.addEventListener('scroll', closePicker, true);
if (S.autoCheck) checkUpdate();
(window.requestIdleCallback || setTimeout)(() => Particles.on()); // gets the graphics ready before the first tap
// iPhones zoom in on small text boxes; this stops that jump
if (/iP(hone|ad|od)/.test(navigator.userAgent)) $('meta[name=viewport]').content += ', maximum-scale=1';
