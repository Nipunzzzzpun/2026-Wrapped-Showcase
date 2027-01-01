/* Only in this copy, for the 2026 Wrapped page. Everything else here is Punvestor as it is in its own repository. */
const Showcase = {
  /* tells the page around the phone when Favorite Color changes */
  watch(test) { let c = test.color; Object.defineProperty(test, 'color', { get: () => c, set: (v) => { c = v; parent.postMessage({ punvestor: 'color', color: v }, '*'); } }); }
};
for (const k of ['settings', 'order', 'themes']) try { localStorage.removeItem('showcase.punvestor.' + k); } catch { /* storage is off */ } // every visit starts fresh
/* the wheel scrolls the app first. When there is nothing left to scroll in that direction, the page around the phone glides on */
addEventListener('wheel', (e) => {
  if (e.ctrlKey || !e.deltaY || e.target.closest('.credits, #credits')) return; // the rolling credits use the wheel themselves
  for (let el = e.target; el && el !== document.body; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1 && (e.deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 1)) return;
  e.preventDefault(); parent.postMessage({ punvestor: 'wheel', by: e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode ? 600 : 1) }, '*');
}, { passive: false });

addEventListener('message', (e) => { if (e.source === parent && e.data?.punvestor === 'reset') { history.replaceState(null, '', '#overview'); location.reload(); } }); // the reset button next to the phone

/* phones: a swipe scrolls the app first. When there is nothing to scroll in that direction, it goes to the page around the phone */
{
  const say = (m) => parent.postMessage({ punvestor: 'swipe', ...m }, '*'); let x = 0, y = 0, who = '';
  addEventListener('touchstart', (e) => {
    x = e.touches[0].screenX; y = e.touches[0].screenY; who = e.touches.length > 1 || e.target.closest('input[type=range]') ? 'app' : '';
    for (let el = e.target; el && !who; el = el.parentElement) if (getComputedStyle(el).touchAction === 'none') who = 'app'; // things you drag
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    const dx = e.touches[0].screenX - x, dy = e.touches[0].screenY - y; if (who === 'app' || e.touches.length > 1) return;
    if (!who) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) { if (e.cancelable) e.preventDefault(); return; }
      if (Math.abs(dy) >= Math.abs(dx)) for (let el = e.target; el && el !== document.body && !who; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1 && (dy < 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 1)) who = 'app';
      if (who) return; who = 'page'; say({ start: true });
    }
    if (e.cancelable) e.preventDefault(); say({ dx, dy });
  }, { passive: false });
}
addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }, true); // no middle-click scrolling, like on the page around it
