/* Punvestor: search inside Settings. Shows each category that has a match, and under it the settings that were
   found, with their real buttons. Small typing mistakes still match. */
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const wordsOf = (t) => t.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9%]+/).filter(Boolean);
function typos(a, b) { // how many letters differ
  let r = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = n; }
  return r[b.length];
}
function similar(word, typed) {
  if (word.startsWith(typed) || typed.length > 2 && word.includes(typed)) return true;
  const ok = !S.typos ? 0 : typed.length > 6 ? 2 : typed.length > 3 ? 1 : 0;
  return ok > 0 && (typos(word, typed) <= ok || typos(word.slice(0, typed.length), typed) <= ok);
}

/* Puts every setting of every category under its row, folded away. Typing only folds them in and out. */
function prepareSearch(page) {
  if (page.dataset.ready) return; page.dataset.ready = 1;
  for (const slot of $$('.slot', page)) {
    const id = slot.dataset.id, t = document.createElement('div'); t.innerHTML = (SECTION[id]?.() || '') + (id === 'help' ? SECTION.examples() : ''); // Example Buttons lives inside Help
    const found = document.createElement('div'); found.className = 'fold'; found.innerHTML = '<div><div class="found"><small></small></div></div>';
    // a list is too wide for a result, so its result opens the page it is on
    for (const s of $$('section', t)) { const e = $('.vault', s); if (e) { const b = document.createElement('div'); b.innerHTML = `<button class="rowbtn" data-act="goList" data-go="${e.dataset.v === 'test' ? 'examples' : 'appearance'}"><span>${$('h2', s).textContent}</span>${icon('arrow_forward')}</button>`; e.replaceWith(b.firstChild); } }
    for (const s of $$('section', t)) for (const e of [...s.children].flatMap(x => x.id === 'accent' ? [...x.children] : [x])) {
      if (!e.matches('.line, .favor, .rowbtn, .ask')) continue;
      const label = e.matches('.ask') ? $('.rowbtn span', e) : e.matches('label') ? e : $('label, span', e), hit = document.createElement('div');
      hit.className = 'hit'; hit.innerHTML = '<div></div>'; hit.words = wordsOf(label.textContent); hit.group = wordsOf($('h2', s).textContent); hit.heading = $('h2', s).textContent;
      if (e.closest('#advanced section:not(.free)')) { hit.classList.add('advanced'); label.insertAdjacentHTML('beforeend', `<em>${hit.heading}</em>`); }
      const next = e.nextElementSibling; hit.firstChild.append(e); if (next?.matches('.slider')) hit.firstChild.append(next);
      $('.found', found).append(hit);
    }
    slot.firstElementChild.append(found);
  }
  fillTest(page); graySearch(); page.offsetWidth; // so the very first search unfolds smoothly too
}
/* Advanced colors and the main color are never on together: the one that is off is grayed out. */
const setGray = (el, on, box = el) => { if (el) { el.classList.toggle('gray', on); box.inert = on; } };
function graySearch() {
  $('#advanced')?.classList.toggle('gray', !S.adv); $$('#advanced section:not(.free)').forEach(x => { x.inert = !S.adv; }); setGray($('#accent'), S.adv);
  $$('.hit').forEach(h => { if (h.classList.contains('advanced')) setGray(h, !S.adv, h.firstChild); else if ($('[data-k=main], [data-k=revolve]', h)) setGray(h, S.adv, h.firstChild); });
}

let telling;
function searchSettings(page, text) {
  const results = [], typed = wordsOf(text); if (typed.length) prepareSearch(page);
  for (const slot of $$('.slot', page)) {
    const name = wordsOf(slot.dataset.find), byName = typed.every(q => name.some(w => similar(w, q))); let count = 0; const groups = new Set();
    for (const h of $$('.hit', slot)) {
      const own = h.words.filter(w => typed.some(q => similar(w, q))), group = h.group.filter(w => typed.some(q => similar(w, q)));
      const on = typed.length > 0 && own.length + group.length > 0 && typed.every(q => [...h.words, ...h.group, ...name].some(w => similar(w, q)));
      h.classList.toggle('on', on); if (on) { count += own.length; if (group.length && !groups.has(h.heading)) { groups.add(h.heading); count += group.length; } }
    }
    slot.classList.toggle('gone', typed.length > 0 && !byName && !count); slot.classList.toggle('open', count > 0);
    if (typed.length && (byName || count)) results.push(slot.dataset.id);
    if (count) $('.found small', slot).textContent = `Found ${NUMBERS[count] || count} similar keyword${count > 1 ? 's' : ''}`;
  }
  clearTimeout(telling); if (typed.length) telling = setTimeout(() => announce(results.length ? `Found in ${results.map(i => SETTINGS.find(x => x.id === i).name).join(', ')}` : 'Nothing found'), 700);
}
/* After a reset, results that are still on screen show the new values. */
function syncSearch() { syncPieces(); graySearch(); swatches(true); }
/* Every switch, slider and theme button on screen shows the setting it stands for. */
function syncPieces() {
  $$('.switch').forEach(b => { if (typeof S[b.dataset.k] === 'boolean') b.setAttribute('aria-checked', S[b.dataset.k]); });
  $$('.theme[data-k=mode]').forEach(t => { t.dataset.v = S.mode; $$('button', t).forEach(b => b.setAttribute('aria-checked', b.dataset.v === S.mode)); });
  $$('[data-r]').forEach(r => { if (r.dataset.r in S) { r.value = S[r.dataset.r]; showSlider(r); } });
}
