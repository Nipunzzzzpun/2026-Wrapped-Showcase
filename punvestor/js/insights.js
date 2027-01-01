/* Punvestor: the Insights page. For now only its background shapes, drawn for Punvestor, which move at different
   depths while scrolling. depth: 0 moves with the page, higher is farther away and slower, below 0 is closer and faster. */
const DOTS = { far: '<circle cx="132" cy="38" r="17.8"/><circle cx="166" cy="24.5" r="10.3"/>', moon: '<ellipse cx="154" cy="388" rx="37" ry="41" transform="rotate(-8 154 388)"/>',
  // the striped circles, each peeking out from behind a blob
  high: '<circle cx="24" cy="85" r="58"/>', low: '<circle cx="37" cy="180" r="57"/>', side: '<circle cx="256" cy="412" r="56"/>' };
const BLOB = {
  // each path is on the drawing's own scale: 292 wide, 461 tall
  main: 'M-60 82C-20 92 22 80 47 58C72 36 97 43 119 58C143 74 173 62 203 78C233 95 247 126 240 158C230 203 178 220 128 212C74 203 36 222-8 209C-30 203-60 214-60 214Z',
  hill: 'M57 393C62 366 90 353 114 371C130 383 136 398 156 397C178 396 186 380 210 386C232 392 236 410 258 409C284 407 340 380 340 380L340 636C296 670 240 638 190 654C142 668 96 640 92 590C88 545 84 500 68 455C58 428 52 412 57 393Z'
};
const stripes = (id) => `<defs><pattern id="${id}" width="8" height="6.8" patternUnits="userSpaceOnUse" patternTransform="rotate(41)"><rect width="8" height="4.3" fill="currentColor"/></pattern></defs>`;
/* [color, depth, striped?, shape] from back to front */
const TOP = [['shape2', .5, 0, DOTS.far], ['shape1', .27, 1, DOTS.high], ['shape2', .24, 1, DOTS.low], ['shape1', .18, 0, BLOB.main]];
const BOTTOM = [['shape4', .5, 0, DOTS.moon], ['shape3', .25, 1, DOTS.side], ['shape3', .18, 0, BLOB.hill]];
/* Insights is a row of full screens, one item on each. Every screen has the same shapes in its own colors, and every other one is mirrored. */
const SCREENS = [{ shape1: 'shape1', shape2: 'shape2', shape3: 'shape3', shape4: 'shape4' }, { shape1: 'shape2', shape2: 'shape4', shape3: 'shape1', shape4: 'shape2' }, { shape1: 'shape3', shape2: 'shape1', shape3: 'shape2', shape4: 'shape1' }];
const insightsPage = () => `<h1 class="sr" tabindex="-1">Insights</h1><div class="scene" style="height:${SCREENS.length * 100}cqh" aria-hidden="true">${SCREENS.map((colors, i) => [[TOP, `${i * 100}cqh`], [BOTTOM, `calc(${(i + 1) * 100}cqh - 46.1rem)`]].map(([set, top], g) => set.map(([color, depth, striped, art], j) => {
  const id = `st${i}${g}${j}`, fill = striped ? `url(#${id})` : 'currentColor';
  return `<div class="layer" data-depth="${depth}" data-screen="${i}" style="--drift:${22 + (i * 5 + g * 4 + j * 7) % 15}s;--way:${(i + g + j) % 2 ? -1 : 1};--far:${.7 + (j * 3 + i + g) % 4 * .17};top:${top};color:var(--${colors[color]})"><svg viewBox="0 0 292 461"${i % 2 ? ' style="scale:-1 1"' : ''}>${striped ? stripes(id) : ''}<g fill="${fill}">${art[0] === 'M' ? `<path d="${art}"/>` : art}</g></svg></div>`;
}).join('')).join('')).join('')}</div>${chartsHTML()}`;

/* Scrolling goes one item at a time: it eases in and out, lands exactly on the next item, and rests a moment before it can move again. */
const GLIDE = 3.45, REST = 350; // how many times longer than other animations it takes, and the rest in milliseconds
function startScroll(page) {
  const layers = $$('.layer', page).map(el => ({ el, depth: +el.dataset.depth, screen: +el.dataset.screen })), last = SCREENS.length - 1;
  let at = 0, frame = 0, free = 0, H = page.clientHeight, finger = null, wheel = { t: 0, d: 0 }, settling;
  // shapes at different depths drift apart on the way, and each screen's shapes fade in as it arrives
  const draw = () => { const y = page.scrollTop, flat = time() < 20; for (const l of layers) { const off = y - l.screen * H, see = Math.max(0, 1 - Math.abs(off) / H * 1.5), s = l.el.style; s.visibility = see ? '' : 'hidden'; s.opacity = see < 1 ? see.toFixed(3) : ''; s.transform = flat || !off ? '' : `translate3d(0,${(off * l.depth).toFixed(1)}px,0)`; } };
  const put = (y) => { page.scrollTop = y; draw(); };
  function to(i) {
    i = Math.min(last, Math.max(0, i)); const from = page.scrollTop, end = i * H, moved = i !== at; at = i; cancelAnimationFrame(frame); frame = 0;
    if (Math.abs(end - from) < .5) return; const long = moved ? time() * GLIDE : time(), t0 = performance.now(); free = t0 + long + (moved ? REST * Math.min(1, time() / SPEED) : 0);
    if (time() < 20) return put(end);
    const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / long)); put(from + (end - from) * easeAt(p)); frame = p < 1 && page.isConnected ? requestAnimationFrame(step) : 0; }; frame = requestAnimationFrame(step);
    if (moved) announce($$('.charts h2', page)[i]?.textContent || '');
  }
  const go1 = (way) => { if (performance.now() < free || at + way < 0 || at + way > last) return false; to(at + way); return true; };
  page.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return; e.preventDefault(); const now = performance.now(), d = Math.abs(e.deltaY), again = now - wheel.t > 140 || d > wheel.d * 1.3 || d >= wheel.d && d >= 50; wheel = { t: now, d }; // a touchpad keeps sending weaker and weaker scrolls after the fingers lift: those don't count
    if (again && d > 3) go1(Math.sign(e.deltaY));
  }, { passive: false });
  page.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !finger) finger = { id: e.pointerId, y: e.clientY, x: e.clientX, from: page.scrollTop, used: performance.now() < free }; });
  const move = (e) => {
    if (!page.isConnected) return stop(); if (!finger || e.pointerId !== finger.id || finger.used) return; const d = finger.y - e.clientY; if (Math.abs(d) < 8 || Math.abs(d) < Math.abs(finger.x - e.clientX)) return;
    if (Math.abs(d) > 46 && go1(Math.sign(d))) finger.used = true; else if (time() > 20) { const edge = at + Math.sign(d) < 0 || at + Math.sign(d) > last; put(finger.from + d * (edge ? .15 : .35)); } // it follows the finger a little before it lets go
  };
  const up = (e) => { if (!page.isConnected) return stop(); if (!finger || e.pointerId !== finger.id) return; const f = finger; finger = null; if (!f.used) to(at); };
  const keys = (e) => {
    if (!page.isConnected) return stop(); if (e.target.matches('input') || $('#app').inert || page.inert) return; const k = e.key, way = k === 'ArrowDown' || k === 'PageDown' || k === ' ' && !e.shiftKey && !e.target.closest('button') ? 1 : k === 'ArrowUp' || k === 'PageUp' || k === ' ' && e.shiftKey ? -1 : 0;
    if (way) { e.preventDefault(); go1(way); } else if (k === 'Home' || k === 'End') { e.preventDefault(); to(k === 'Home' ? 0 : last); }
  };
  const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.removeEventListener('keydown', keys); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('keydown', keys);
  // Tab and screen readers can land on another item: go all the way to it
  page.addEventListener('scroll', () => { if (frame || finger) return; draw(); clearTimeout(settling); settling = setTimeout(() => { if (!frame && !finger) to(Math.round(page.scrollTop / H)); }, 120); }, { passive: true });
  new ResizeObserver(() => { H = page.clientHeight; if (!frame) put(at * H); }).observe(page); draw();
}
