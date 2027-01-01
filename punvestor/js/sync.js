/* Punvestor: the ring on Settings > Updates. It shows real progress: every file of the app that has been checked against the newest one online.
   Only changed files are downloaded. If there is a new version, the app opens again with it. */
const sync = { on: false, p: 0, v: 0, to: 0, text: 'No Updates Ongoing...', frame: 0, last: 0 };
const ringHTML = () => `<div id="ring" class="${sync.on ? 'on' : ''}" role="progressbar" aria-label="Update" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(sync.p * 100)}" aria-valuetext="${sync.text}"><svg viewBox="0 0 172.5 172.5" aria-hidden="true"><circle class="base" cx="86.25" cy="86.25" r="81.1"/><circle class="done" cx="86.25" cy="86.25" r="81.1" pathLength="100" style="stroke-dasharray:${sync.p * 100} 200;opacity:${sync.p > .002 ? 1 : 0}"/></svg><span>${sync.text}</span></div>`;
function ringDraw() {
  const r = $('#ring'); if (!r) return; const d = $('.done', r); d.style.strokeDasharray = `${(sync.p * 100).toFixed(2)} 200`; d.style.opacity = sync.p > .002 ? 1 : 0; r.setAttribute('aria-valuenow', Math.round(sync.p * 100));
}
function ringSay(text, on = sync.on) {
  sync.on = on; const r = $('#ring'), changed = text !== sync.text; sync.text = text; if (!r) return; r.classList.toggle('on', on); r.setAttribute('aria-valuetext', text); if (!changed) return;
  const fresh = document.createElement('span'); fresh.textContent = text; r.append(fresh); const o = { duration: fades() };
  $$('span', r).forEach(x => { if (x !== fresh && !x.leaving) { x.leaving = true; const now = getComputedStyle(x).opacity; run(x, [{ opacity: now }, { opacity: 0, offset: .45 }, { opacity: 0 }], o).finished.catch(() => {}).then(() => x.remove()); } });
  const show = run(fresh, [{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], o); show.finished.then(() => show.cancel()).catch(() => {});
}
/* the ring glides to where the progress is; the promise is kept once it gets there */
function ringTo(to) {
  sync.to = to; if (time() < 20) { sync.p = to; sync.v = 0; ringDraw(); return Promise.resolve(); }
  return new Promise((ok) => {
    (sync.waiting ||= []).push(ok); if (sync.frame) return; sync.last = performance.now();
    const step = (t) => { [sync.p, sync.v] = chase(sync.p, sync.v, sync.to, Math.min(48, Math.max(1, t - sync.last)) / 3); sync.last = t; const there = Math.abs(sync.to - sync.p) < .002; if (there) { sync.p = sync.to; sync.v = 0; } ringDraw(); if (there) { sync.frame = 0; const w = sync.waiting; sync.waiting = []; w.forEach(f => f()); } else sync.frame = requestAnimationFrame(step); };
    sync.frame = requestAnimationFrame(step);
  });
}
const pause = (ms) => new Promise(ok => setTimeout(ok, ms));
async function syncApp() {
  if (sync.on) return; ringSay('Syncing...', true); announce('Syncing');
  let end = 'Up to Date', renew = false;
  try {
    const found = await checkUpdate(); if (!found) throw 0; renew = found !== VERSION;
    // everything the app is made of, as far as it has been loaded
    const files = [...new Set([location.pathname, ...performance.getEntriesByType('resource').map(e => new URL(e.name)).filter(u => u.origin === location.origin && !/version\.json$/.test(u.pathname) && /\.(js|css|woff2|png|svg|ico|wasm)$/.test(u.pathname)).map(u => u.pathname + u.search)])]; let done = 0;
    const get = async (f) => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw 0; await r.arrayBuffer(); ringTo(++done / files.length).catch(() => {}); };
    const line = [...files]; await Promise.all([1, 2, 3, 4].map(async () => { while (line.length) await get(line.shift()); }));
    await ringTo(1); if (renew) end = S.save ? 'Opening New Version...' : 'Open the App Again';
  } catch { end = 'No Internet'; }
  ringSay(end); announce(end); await pause(1400);
  if (renew && end !== 'No Internet' && S.save) { store(); writeThemes(); return location.reload(); }
  ringSay('No Updates Ongoing...', false); await ringTo(0);
}
