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

document.head.insertAdjacentHTML('beforeend', '<style>html, body { overscroll-behavior: auto !important; }</style>'); // on phones, a swipe on the app scrolls the page around it
