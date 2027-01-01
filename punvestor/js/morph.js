/* Punvestor: motion. One speed and one curve for everything. */
const SPEED = 275, CURVE = 'cubic-bezier(.65,0,.35,1)'; // milliseconds, and a smooth ease-in-and-out. Change them here only
const easeAt = (p) => p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; // the same curve for colors
const still = matchMedia('(prefers-reduced-motion: reduce)');
const fades = () => still.matches || !S.motion ? 1 : SPEED * 100 / S.speed;
const time = () => S.calm ? 1 : fades(); // Reduce Motion: nothing moves, pages only fade
const QUICK = .45; // selecting something in a list takes this much of the normal time
const setSpeed = () => { const s = document.documentElement.style; s.setProperty('--t', `${time()}ms ${CURVE}`); s.setProperty('--quick', `${time() * QUICK}ms ${CURVE}`); document.documentElement.classList.toggle('stay', time() < 20); };
setSpeed();
const run = (el, frames, o = {}) => el.animate(frames, { duration: time(), easing: CURVE, fill: 'both', ...o });

/* One frame of following a target that can move at any time, such as a finger. It starts and stops softly and keeps its
   speed when the target moves, so it never jerks. x: where it is, v: its speed, dt: milliseconds. Gives the new [x, v]. */
const chase = (x, v, to, dt) => { const w = 8 / time(), d = x - to, q = (v + w * d) * dt, e = Math.exp(-w * dt); return [to + (d + q) * e, (v - w * q) * e]; };

/* A plain shape that changes from box a to box b: position, size, corners and color. */
function shape(layer, a, b) {
  const s = document.createElement('div'), o = layer.getBoundingClientRect();
  const f = (x) => ({ left: x.r.left - o.left + 'px', top: x.r.top - o.top + 'px', width: x.r.width + 'px', height: x.r.height + 'px', borderRadius: x.radius, backgroundColor: x.color });
  layer.append(s); return run(s, [f(a), f(b)]).finished.then(() => s);
}
const boxOf = (el) => { const c = getComputedStyle(el), r = el.getBoundingClientRect(); return { r, radius: Math.min(parseFloat(c.borderTopLeftRadius) || 0, r.height / 2) + 'px', color: c.backgroundColor }; };

/* Text or an icon that travels from element a to element b, changing size, weight and color on the way. */
function fly(layer, a, b, turn = 0) {
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), ca = getComputedStyle(a), cb = getComputedStyle(b), o = layer.getBoundingClientRect(), g = b.cloneNode(true);
  g.removeAttribute('id');
  Object.assign(g.style, { position: 'absolute', margin: 0, left: rb.left - o.left + 'px', top: rb.top - o.top + 'px', width: rb.width + 'px', height: rb.height + 'px', font: cb.font, lineHeight: cb.lineHeight, whiteSpace: 'nowrap', visibility: 'visible', transformOrigin: '50% 50%', flex: 'none' });
  const svg = b.tagName === 'svg', k = svg ? ra.width / rb.width : parseFloat(ca.fontSize) / parseFloat(cb.fontSize);
  // text lines up on its left edge, icons on their center
  if (!svg) g.style.transformOrigin = '0 50%';
  const dx = svg ? ra.left + ra.width / 2 - rb.left - rb.width / 2 : ra.left - rb.left, dy = ra.top + ra.height / 2 - rb.top - rb.height / 2;
  layer.append(g); a.style.visibility = b.style.visibility = 'hidden';
  return run(g, [
    { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(${turn}deg)`, opacity: ca.opacity, color: ca.color, ...(svg ? {} : { fontWeight: ca.fontWeight }) },
    { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: cb.opacity, color: cb.color, ...(svg ? {} : { fontWeight: cb.fontWeight }) }
  ]).finished.then(() => { b.style.visibility = ''; g.remove(); });
}
const fadeOut = (el) => run(el, [{ opacity: 1, easing: CURVE }, { opacity: 0, offset: .6 }, { opacity: 0 }], { easing: 'linear', duration: fades() }).finished;
const fadeIn = (el) => run(el, [{ opacity: 0 }, { opacity: 0, offset: .3, easing: CURVE }, { opacity: 1 }], { easing: 'linear', duration: fades() }).finished;

/* Runs a change to a list, then glides every item from where it was to where it is now. */
function glide(list, change, skip) {
  const items = [...list.children], was = new Map(items.map(i => [i, i.getBoundingClientRect().top]));
  change();
  for (const i of items) {
    if (i === skip) continue;
    i.moving?.cancel(); const d = was.get(i) - i.getBoundingClientRect().top;
    if (Math.abs(d) > .5) i.moving = run(i, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], { fill: 'none' });
  }
}

/* Drag a list item by its handle. done() gets the new order. live() runs each time the order changes while dragging. */
function dragList(list, handle, done, live) {
  let held = false;
  list.addEventListener('pointerdown', (e) => {
    const h = e.target.closest(handle); if (!h || e.button || held) return;
    const item = h.closest('[data-id]'), y0 = e.clientY, top0 = item.offsetTop, id = e.pointerId, sc = list.closest('.scroll'), s0 = sc?.scrollTop || 0; let on = false, dy = 0, last = e, roll = 0;
    // near the top or bottom of a list that scrolls, it scrolls along
    const edge = () => { const r = sc.getBoundingClientRect(), z = r.height / 6, y = last.clientY, d = y < r.top + z ? y - r.top - z : y > r.bottom - z ? y - r.bottom + z : 0, was = sc.scrollTop; if (d) { sc.scrollTop += Math.max(-1, Math.min(1, d / z)) * z / 4; if (sc.scrollTop !== was) move(last); } roll = requestAnimationFrame(edge); };
    const put = () => { item.style.transform = `translateY(${dy + top0 - item.offsetTop}px)`; };
    const move = (v) => {
      if (v.pointerId !== id) return; last = v; dy = v.clientY - y0 + (sc ? sc.scrollTop - s0 : 0);
      if (!on) { if (Math.abs(dy) < 5) return; on = held = true; item.moving?.cancel(); item.classList.add('lift'); document.body.classList.add('dragging'); if (sc) roll = requestAnimationFrame(edge); }
      const y = v.clientY - list.getBoundingClientRect().top, all = [...list.children], at = all.indexOf(item), mid = (c) => c.offsetTop + c.offsetHeight / 2;
      const up = all.slice(0, at).find(c => y < mid(c)), down = all.slice(at + 1).reverse().find(c => y > mid(c));
      if (up) glide(list, () => up.before(item), item); else if (down) glide(list, () => down.after(item), item);
      if (up || down) live?.();
      put();
    };
    const end = (v) => {
      if (v.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); cancelAnimationFrame(roll);
      if (!on) return; const from = item.style.transform; item.style.transform = ''; document.body.classList.remove('dragging');
      item.moving = run(item, [{ transform: from }, { transform: 'none' }], { fill: 'none' }); item.moving.finished.catch(() => {}).then(() => item.classList.remove('lift'));
      addEventListener('click', stop, true); setTimeout(() => { held = false; removeEventListener('click', stop, true); }, 0); done([...list.children].map(c => c.dataset.id));
    };
    const stop = (c) => { c.stopPropagation(); c.preventDefault(); };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
}
