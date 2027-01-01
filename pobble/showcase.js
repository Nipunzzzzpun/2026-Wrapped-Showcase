/* Only in this copy, for the 2026 Wrapped page. Everything else here is Pobble as it is in its own folder. */
/* nothing is saved: Pobble gets a notebook that is thrown away when the page closes */
for (const name of ['localStorage', 'sessionStorage']) {
  const book = new Map(), store = { getItem: (k) => book.has(String(k)) ? book.get(String(k)) : null, setItem: (k, v) => { book.set(String(k), String(v)); }, removeItem: (k) => { book.delete(String(k)); }, clear: () => book.clear(), key: (i) => [...book.keys()][i] ?? null, get length() { return book.size; } };
  try { Object.defineProperty(window, name, { value: store, configurable: true }); } catch { /* stays as it is */ }
}
/* sound: stops when Pobble is scrolled away, and goes on when it is back */
{
  const songs = new Set(), rooms = new Set(), paused = new Set(); let away = true;
  const Old = window.Audio; window.Audio = function (src) { const a = new Old(src); songs.add(a); return a; }; window.Audio.prototype = Old.prototype;
  for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) { const Room = window[k]; window[k] = class extends Room { constructor(...a) { super(...a); rooms.add(this); } }; }
  addEventListener('message', (e) => {
    if (e.source !== parent || e.data?.pobble !== 'seen' || away === !e.data.yes) return; away = !e.data.yes;
    if (away) { for (const a of songs) if (!a.paused && a.loop) { a.pause(); paused.add(a); } for (const r of rooms) r.suspend().catch(() => {}); }
    else { for (const a of paused) a.play().catch(() => {}); paused.clear(); for (const r of rooms) r.resume().catch(() => {}); }
  });
}
addEventListener('message', (e) => { if (e.source === parent && e.data?.pobble === 'reset') location.reload(); });
addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }, true);
const tell = (m) => parent.postMessage(m, '*');
const inner = (target, down) => { for (let el = target; el && el !== document.body; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1 && (down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 1)) return true; return false; };
addEventListener('wheel', (e) => { if (e.ctrlKey || !e.deltaY || inner(e.target, e.deltaY > 0)) return; e.preventDefault(); tell({ pobble: 'wheel', by: e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode ? 600 : 1) }); }, { passive: false });
{ // phones: a swipe that Pobble doesn't need itself moves the page around it
  let x = 0, y = 0, who = '';
  addEventListener('touchstart', (e) => { x = e.touches[0].screenX; y = e.touches[0].screenY; who = e.touches.length > 1 || e.target.closest('input') ? 'app' : ''; for (let el = e.target; el && !who; el = el.parentElement) if (getComputedStyle(el).touchAction === 'none') who = 'app'; }, { passive: true });
  addEventListener('touchmove', (e) => {
    const dx = e.touches[0].screenX - x, dy = e.touches[0].screenY - y; if (who === 'app' || e.touches.length > 1) return;
    if (!who) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) { if (e.cancelable) e.preventDefault(); return; } if (Math.abs(dy) >= Math.abs(dx) && inner(e.target, dy < 0)) { who = 'app'; return; } who = 'page'; tell({ pobble: 'swipe', start: true }); }
    if (e.cancelable) e.preventDefault(); tell({ pobble: 'swipe', dx, dy });
  }, { passive: false });
}
