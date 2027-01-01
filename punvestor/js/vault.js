/* Punvestor: a list you can add to, remove from, edit and reorder. Used by Saved Themes in Appearance, and by the test in Help > Example Buttons.
   Three modes: add, remove (hold to confirm) and edit. In edit mode the small list on the right picks what to edit. */
const okColor = (c) => /^#[0-9a-f]{6}$/i.test(c), copy = (x) => JSON.parse(JSON.stringify(x));

/* ---------- saved themes. There is no limit on how many ---------- */
const LOOK = ['revolve', 'main', 'mode', 'adv', 'base', 'over', 'hollow']; // what a theme remembers
const lookNow = () => copy(Object.fromEntries(LOOK.map(k => [k, k === 'base' && !S.adv ? '' : S[k]])));
/* The themes everyone starts with. They can be edited and removed like any other. */
const PLAIN = { revolve: false, main: '', mode: 'dark', adv: false, base: '', over: {}, hollow: false };
// green, red and purple at full strength, for every kind of color in theme.js. Names of single colors after that are the exceptions, so text can still be read
const OUCH = { bg: '#ff0000', panel: '#00ff00', card: '#a000ff', soft: '#7a00d6', open: '#e60000', btn: '#e60000', select: '#e60000', ink: '#00ff00', dim: '#e7a8ff', hint: '#e7a8ff', line: '#ff0000', track: '#a000ff', accent: '#ff0000', white: '#00ff00', main: '#ff0000', onMain: '#00ff00', up: '#00ff00', down: '#ffa0a0', dust: '#00ff00', shape1: '#ff0000', shape2: '#a000ff', shape3: '#a000ff', shape4: '#ff0000' };
const OUCH_TOO = { title: '#5a00b8', label: '#5a00b8', heading: '#d00000', sliderText: '#5a00b8', searchIcon: '#00ff00', colorRow: '#e7a8ff', searchText: '#5a00b8', searchHint: '#5a00b8', chartTitle: '#1a0033', listBox: '#ff0000' };
const STARTERS = [
  { ...PLAIN, name: 'Default' },
  { ...PLAIN, name: 'Cozy Cream', revolve: true, main: '#dab878', mode: 'light' },
  { ...PLAIN, name: 'Dark Rose', revolve: true, main: '#da7a78' },
  { ...PLAIN, name: 'Cornflower!', revolve: true, main: '#9eb9ff', mode: 'light' },
  { ...PLAIN, name: 'MY EYES!!!', adv: true, over: { ...Object.fromEntries(EVERY.map(([key, , , role]) => [key, OUCH[role]])), ...OUCH_TOO } }
];
let themes = copy(STARTERS).map((t, i) => ({ id: 's' + i, ...t }));
try {
  const kept = JSON.parse(localStorage.getItem('showcase.punvestor.themes')), old = Array.isArray(kept), list = old ? kept : kept?.themes;
  if (list) {
    themes = list.filter(t => t && typeof t.name === 'string').map((t, i) => ({
      id: 't' + i, name: t.name.slice(0, 30), revolve: !!t.revolve, main: okColor(t.main) ? t.main : '', mode: t.mode === 'light' ? 'light' : 'dark', adv: !!t.adv, base: t.adv && (t.base === 'auto' || okColor(t.base)) ? t.base : '', hollow: !!t.hollow,
      over: Object.fromEntries(Object.entries(t.over || {}).filter(([, c]) => okColor(c))) }));
    // saved before there were starting themes: they are added once, except the ones already there by name
    if (old) { const have = new Set(themes.map(t => t.name.trim().toLowerCase())); themes.push(...copy(STARTERS).filter(t => !have.has(t.name.toLowerCase())).map((t, i) => ({ id: 's' + i, ...t }))); }
  }
} catch { /* storage is off, or what was in it can't be read */ }
let themeSaving; const keepThemes = () => { clearTimeout(themeSaving); themeSaving = setTimeout(writeThemes, 200); };
function writeThemes() {
  clearTimeout(themeSaving);
  try { S.save ? localStorage.setItem('showcase.punvestor.themes', JSON.stringify({ themes: themes.map(({ id, ...t }) => t) })) : localStorage.removeItem('showcase.punvestor.themes'); } catch { announce('This device has no room left to save themes'); }
}
addEventListener('pagehide', writeThemes);
function wear(t, smooth = true) { // puts a theme on the whole app
  Object.assign(S, copy(Object.fromEntries(LOOK.map(k => [k, t[k]])))); S.hadRevolve = false; if (S.adv) S.contrast = false;
  smooth ? store() : later(); applyAccess(); applyTheme(S, smooth); graySearch(); syncPieces(); swatches(smooth);
}

/* ---------- the two lists ---------- */
/* kinds: what edit mode can change, as [name in the item, name on screen, type]. Types: color, text, slider, switch.
   lines: what an item shows next to its name, as [type, value, words] */
const VAULT = {
  themes: { list: () => themes, set: (l) => { themes = l; keepThemes(); }, make: (n) => ({ name: `Theme ${n}`, ...lookNow() }), pick: (t) => wear(t, QUICK), empty: 'No saved themes yet',
    kinds: [['revolve', 'Revolve', 'switch'], ['dark', 'Dark Mode', 'switch'], ['color', 'Color', 'color'], ['name', 'Theme Name', 'text']],
    can: (t, kind) => !t.adv || kind === 'name' || kind === 'dark', // a theme with its own advanced colors has no main color
    get: (t, kind) => kind === 'color' ? (t.revolve && t.main) || themeColor(t) : kind === 'dark' ? t.mode === 'dark' : t.revolve,
    put(t, kind, v) { if (kind === 'color') { t.main = v; t.revolve = true; } else if (kind === 'dark') t.mode = v ? 'dark' : 'light'; else t.revolve = v; wear(t, kind === 'color' ? 0 : QUICK); },
    lines(t) { const c = this.get(t, 'color'); return [['color', t.adv ? paletteFor({ ...S, ...t, contrast: false }).bg : c, t.adv ? 'Advanced Colors' : c], ['switch', t.revolve, 'Revolve'], ['switch', t.mode === 'dark', 'Dark Mode']]; } },
  test: { list: () => TEST.list, set: (l) => { TEST.list = l; }, make: (n) => { const w = NUMBERS[n] || String(n); return { name: `Item ${w[0].toUpperCase()}${w.slice(1)}`, color: '#5170ff', slider: 50, switch: false }; }, pick: () => {}, empty: 'Nothing here yet',
    kinds: [['color', 'Colors', 'color'], ['name', 'Text', 'text'], ['slider', 'Slider', 'slider'], ['switch', 'Switch', 'switch']],
    can: () => true, get: (t, kind) => t[kind], put(t, kind, v) { t[kind] = v; }, lines: (t) => [['color', t.color, t.color], ['slider', t.slider, `Slider is ${t.slider}%`], ['switch', t.switch, 'Switch']] }
};
const at = {}; for (const k in VAULT) at[k] = { mode: 'add', sel: null, kind: 'name' }; // where each list was left
at.test.sel = TEST.list[0].id; let made = 0;
const words = ([type, v, w]) => type === 'switch' ? `${w} is ${v ? 'on' : 'off'}` : v === w ? w.toUpperCase() : w;
/* the little sign before the words: a color, a circle that is full or empty, or a circle that fills up like a pie */
const SIGN = { color: '<rect x=".4" y=".4" width="9.2" height="9.2" rx="2.4"/>', switch: '<circle class="ring" cx="5" cy="5" r="4.5"/><circle class="full" cx="5" cy="5" r="5"/>', slider: '<circle class="ring" cx="5" cy="5" r="4.5"/><circle class="pie" cx="5" cy="5" r="2.5" pathLength="100"/>' };
const mark = (i, [type, v]) => { if (type === 'color') i.firstChild.style.fill = v; if (type === 'switch') i.classList.toggle('yes', v); if (type === 'slider') i.lastChild.style.strokeDasharray = `${v} 100`; };
const lineHTML = (l) => { const x = document.createElement('span'); x.innerHTML = `<svg viewBox="0 0 10 10" aria-hidden="true">${SIGN[l[0]]}</svg><b>${words(l)}</b>`; mark(x.firstChild, l); return x.outerHTML; };

const vaultOf = (el) => { const box = el.closest('.vault'), k = box.dataset.v; return { box, k, v: VAULT[k], s: at[k], item: VAULT[k].list().find(x => x.id === at[k].sel) }; };
const itemRow = (k, t) => `<li data-id="${t.id}" class="${at[k].sel === t.id ? 'sel' : ''}"><button data-act="vaultPick" aria-pressed="${at[k].sel === t.id}"><span>${safe(t.name)}</span><span class="extra">${VAULT[k].lines(t).map(lineHTML).join('')}</span></button><button class="vgrip" aria-label="Move ${safe(t.name)}. Use the up and down arrow keys">${icon('drag_handle')}</button></li>`;
const kindOf = (k) => VAULT[k].kinds.find(x => x[0] === at[k].kind);
const tool = (k) => { // what the box next to the modes holds
  const v = VAULT[k], s = at[k], t = v.list().find(x => x.id === s.sel), none = '<span class="vnote">Select an Item</span>';
  if (s.mode === 'add') return `<button data-act="vaultAdd">Add</button>`;
  if (!t) return none;
  if (s.mode === 'remove') return `<button data-hold="removeItem" data-say="${safe(t.name)}" aria-label="Remove ${safe(t.name)}, hold to confirm"><span>Hold to Remove</span></button>`;
  const type = kindOf(k)[2]; if (type === 'text') return `<input data-vt value="${safe(t.name)}" maxlength="30" aria-label="Name" autocomplete="off" spellcheck="false">`;
  if (!v.can(t, s.kind)) return `<span class="vnote">Advanced Colors</span>`;
  const x = v.get(t, s.kind);
  if (type === 'color') return `<button class="vcolor" data-act="vaultColor"><span>${x}</span><i style="background:${x}"></i></button>`;
  if (type === 'slider') return `<div class="slider" style="--p:${x}"><div class="track"><i></i><b></b></div><input type="range" data-vr min="0" max="100" value="${x}" aria-label="Slider" aria-valuetext="${x}%"><output aria-hidden="true">${x}%</output></div>`;
  return `<span class="vswitch"><span>${x ? 'On' : 'Off'}</span><button class="switch" role="switch" data-act="vaultSwitch" aria-label="${kindOf(k)[1]}" aria-checked="${x}"><i></i></button></span>`;
};
const shapeOf = (k) => at[k].mode === 'edit' ? kindOf(k)[2] : at[k].mode;
function vaultHTML(k) {
  if (k === 'themes' && !at.themes.sel) { const n = JSON.stringify(lookNow()); at.themes.sel = themes.find(({ id, name, ...t }) => JSON.stringify(Object.fromEntries(LOOK.map(x => [x, t[x]]))) === n)?.id || null; } // the theme in use
  const s = at[k], mode = (m, i, n) => `<button role="radio" data-act="vaultMode" data-m="${m}" aria-label="${n}" title="${n}" aria-checked="${s.mode === m}">${icon(i)}</button>`;
  return `<div class="vault" data-v="${k}" data-mode="${s.mode}" data-tool="${shapeOf(k)}"><div class="vscroll scroll"><ul class="vlist" data-empty="${VAULT[k].empty}">${VAULT[k].list().map(t => itemRow(k, t)).join('')}</ul></div>
    <div class="vbar"><div class="vmodes" role="radiogroup" aria-label="Mode">${mode('add', 'add', 'Add')}${mode('remove', 'remove', 'Remove')}${mode('edit', 'edit', 'Edit')}</div><div class="vtool"><div>${tool(k)}</div></div>
    <div class="vkind"><button data-act="vaultKinds" aria-haspopup="listbox" aria-expanded="false"><span>${kindOf(k)[1]}</span>${icon('arrow_drop_down')}</button><div class="vkinds" role="listbox" aria-label="What to edit" inert>${VAULT[k].kinds.map(([id, n]) => `<button role="option" data-act="vaultKind" data-kind="${id}">${n}</button>`).join('')}</div></div></div></div>`;
}
const wireVaults = (page) => $$('.vault', page).forEach(b => dragList($('.vlist', b), '.vgrip', (ids) => reorder(b, ids)));
const reorder = (box, ids) => { const { v } = vaultOf(box), l = v.list(); v.set(ids.map(i => l.find(t => t.id === i))); };

/* The box changes size while what was in it fades into what comes next. */
function retool(box, part = 1) {
  const { k, s } = vaultOf(box), hold = $('.vtool', box), old = [...hold.children], fresh = document.createElement('div');
  box.dataset.mode = s.mode; box.dataset.tool = shapeOf(k); $$('[data-m]', box).forEach(b => b.setAttribute('aria-checked', b.dataset.m === s.mode)); $('.vkind', box).inert = s.mode !== 'edit';
  fresh.innerHTML = tool(k); hold.append(fresh); const o = { duration: fades() * part }, show = run(fresh, [{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], o); show.finished.then(() => show.cancel()).catch(() => {}); // only its own fade: by then it may already be fading out
  old.forEach(x => { if (x.leaving) return; x.leaving = x.inert = true; const seen = getComputedStyle(x).opacity; run(x, [{ opacity: seen }, { opacity: 0, offset: .5 }, { opacity: 0 }], o).finished.catch(() => {}).then(() => x.remove()); });
}
function select(box, id) {
  const { s } = vaultOf(box); s.sel = id; $$('.vlist li', box).forEach(li => { const on = li.dataset.id === id; li.classList.toggle('sel', on); $('button', li).setAttribute('aria-pressed', on); });
}
const refresh = (box) => { const { item, v } = vaultOf(box), li = $('.vlist .sel', box); if (li && item) { $('span', li).textContent = item.name; const l = v.lines(item); $$('.extra>span', li).forEach((x, n) => { mark(x.firstChild, l[n]); x.lastChild.textContent = words(l[n]); }); } };
const change = (el, x) => { const { box, v, s, item } = vaultOf(el); if (!item) return; v.put(item, s.kind, x); v.set(v.list()); refresh(box); };

/* the small list that picks what to edit grows out of its button */
let kindsOpen = null;
function showKinds(box) {
  const was = kindsOpen; if (was === box) box = null; kindsOpen = box;
  for (const b of [was, box]) if (b) {
    const open = b === box, pop = $('.vkinds', b), btn = $('[data-act=vaultKinds]', b), { s } = vaultOf(b); if (!b.isConnected) continue;
    $$('button', pop).forEach(o => { o.setAttribute('aria-selected', o.dataset.kind === s.kind); });
    const shut = `inset(${pop.offsetHeight - btn.offsetHeight}px 0 0 0 round .5rem)`, wide = 'inset(0 0 0 0 round .9rem)', from = pop.anim ? getComputedStyle(pop) : null, a = from ? { clipPath: from.clipPath, opacity: from.opacity } : { clipPath: open ? shut : wide, opacity: open ? 0 : 1 };
    const old = pop.anim; pop.anim = run(pop, [a, { opacity: 1, offset: open ? .15 : .85 }, { clipPath: open ? wide : shut, opacity: open ? 1 : 0 }]); old?.cancel();
    const mine = pop.anim; mine.finished.then(() => { if (pop.anim === mine) { pop.anim = null; mine.cancel(); } }, () => {});
    pop.classList.toggle('show', open); pop.inert = !open; btn.setAttribute('aria-expanded', open); if (open && btn.matches(':focus-visible')) $(`[data-kind=${s.kind}]`, pop).focus();
  }
}
document.addEventListener('pointerdown', (e) => { if (kindsOpen && !e.target.closest('.vkind')) showKinds(null); });
document.addEventListener('keydown', (e) => {
  if (kindsOpen) {
    const b = $('[data-act=vaultKinds]', kindsOpen), all = $$('.vkinds button:not(:disabled)', kindsOpen), i = all.indexOf(document.activeElement);
    if (e.key === 'Escape') { showKinds(null); b.focus(); } else if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); all[(i + (e.key === 'ArrowUp' ? all.length - 1 : 1)) % all.length].focus(); }
  }
  const g = document.activeElement.closest('.vgrip'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault();
  const li = g.parentElement, list = li.parentElement, to = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling; if (!to) return;
  glide(list, () => e.key === 'ArrowUp' ? to.before(li) : to.after(li)); g.focus(); const ids = [...list.children].map(x => x.dataset.id); reorder(list, ids);
  announce(`${$('span', li).textContent}, position ${ids.indexOf(li.dataset.id) + 1} of ${ids.length}`);
});
document.addEventListener('input', (e) => {
  const t = e.target; if ('vr' in t.dataset) { showSlider(t); change(t, +t.value); }
  else if ('vt' in t.dataset) { const { box, v, item } = vaultOf(t); if (item) { item.name = t.value; v.set(v.list()); refresh(box); } }
});
// a name can't stay empty: leaving the box empty brings the old name back
document.addEventListener('focusin', (e) => { if ('vt' in e.target.dataset) e.target.old = e.target.value; });
document.addEventListener('focusout', (e) => { const t = e.target; if ('vt' in t.dataset && !t.value.trim() && t.old && t.isConnected && !t.closest('[inert]')) { t.value = t.old; t.dispatchEvent(new Event('input', { bubbles: true })); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && 'vt' in e.target.dataset) e.target.blur(); });

const VAULT_ACT = {
  vaultMode(b) { const { box, s } = vaultOf(b); if (s.mode === b.dataset.m) return; s.mode = b.dataset.m; closePicker(); showKinds(null); retool(box); },
  vaultPick(b) { const { box, v, s } = vaultOf(b), id = b.parentElement.dataset.id, fresh = id !== s.sel; select(box, id); v.pick(v.list().find(t => t.id === id)); if (fresh && s.mode !== 'add') { closePicker(); retool(box, QUICK); } },
  vaultAdd(b) {
    const { box, k, v } = vaultOf(b), l = v.list(), names = new Set(l.map(t => t.name)); let n = 1; while (names.has(v.make(n).name)) n++;
    const t = { id: 'n' + ++made, ...v.make(n) }, list = $('.vlist', box), sc = list.parentElement; v.set([...l, t]);
    list.insertAdjacentHTML('beforeend', itemRow(k, t)); const li = list.lastElementChild; select(box, t.id); announce(`${t.name} added`);
    run(li, [{ opacity: 0, transform: 'translateY(1.6rem) scale(.94)' }, { opacity: 1, transform: 'none' }], { fill: 'none' }); sc.scrollTo({ top: sc.scrollHeight, behavior: time() < 20 ? 'auto' : 'smooth' });
  },
  vaultColor(b) { const { v, item } = vaultOf(b), i = $('i', b); openPicker(i, v.get(item, 'color'), (c) => { i.style.background = c; $('span', b).textContent = c; change(b, c); }); },
  vaultSwitch(b) { const x = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', x); b.previousElementSibling.textContent = x ? 'On' : 'Off'; change(b, x); },
  vaultKinds(b) { showKinds(b.closest('.vault')); },
  vaultKind(b) { const { box, k, s } = vaultOf(b), same = s.kind === b.dataset.kind; s.kind = b.dataset.kind; const n = $('[data-act=vaultKinds]', box); $('span', n).textContent = kindOf(k)[1]; showKinds(null); if (n.matches(':focus-visible') || b.matches(':focus-visible')) n.focus(); if (!same) { closePicker(); retool(box); } },
  goList(b) { go(b.dataset.go); }
};
function removeItem(b) {
  const { box, v, s, item } = vaultOf(b), li = $('.vlist .sel', box); if (!item) return;
  v.set(v.list().filter(t => t !== item)); s.sel = null; li.classList.add('going'); li.inert = true; announce(`${item.name} removed`);
  run(li, [{ height: li.offsetHeight + 'px', marginBottom: getComputedStyle(li).marginBottom, opacity: 1, transform: 'none' }, { height: 0, marginBottom: 0, opacity: 0, transform: 'scale(.94)' }]).finished.then(() => li.remove());
  retool(box);
}
