/* Pobble: the real game runs in the frame. Small, it is a scaled picture of the same page. Big, it takes as much of the window as it can, with everything still next to it */
(() => {
  const box = $('pobble'), q = (s) => box.querySelector(s), game = q('.game'), spot = q('.spot'), story = q('.story'), notes = q('.notes'), set = (k, v) => box.style.setProperty(k, v);
  let big = false, seen = null, shade = 0;
  function place() {
    const W = root.clientWidth, H = innerHeight, upright = W <= box.offsetHeight, px = (n) => `${n.toFixed(2)}px`, at = (x, y, k) => `translate(${px(x)}, ${px(y)})` + (k === undefined ? '' : ` scale(${k.toFixed(5)})`);
    const gw = upright ? W - 24 : 1280, gh = upright ? H - 104 : 712; set('--gw', px(gw)); set('--gh', px(gh)); // the size the game thinks it has
    const s = Math.min(spot.offsetWidth / gw, spot.offsetHeight / gh), w = gw * s, x = spot.offsetLeft + (spot.offsetWidth - w) / 2, y = spot.offsetTop + (spot.offsetHeight - gh * s) / 2;
    set('--small', at(x, y, s)); set('--round', px(15 / s)); set('--line', px(1.5 / s)); set('--mark', at(x + w + 9, y - 6));
    if (upright) { set('--large', at(12, 14, 1)); set('--roundbig', '15px'); set('--low', px(box.offsetHeight - H + 22)); for (const k of ['--t', '--pillx', '--pilly']) box.style.removeProperty(k); return; }
    // the game fills the top, everything else goes below it: the words on the left, the buttons and the notes on the right
    const edge = Math.max(26, Math.min(W, H) * .03), gap = edge * .8, sh = story.offsetHeight, sw = story.offsetWidth, t = Math.max(34, Math.min(46, H * .045));
    const low = Math.max(sh * Math.min(1, 300 / sw * 1.15), t + 14 + notes.offsetHeight), k = Math.min((W - 2 * edge) / gw, (H - 2 * edge - gap - low) / gh), bw = gw * k, bh = gh * k, left = (W - bw) / 2;
    const free2 = H - 2 * edge - bh - gap, scale = Math.min(1.3, free2 / sh, bw * .46 / sw), y0 = edge + bh + gap + Math.max(0, free2 - sh * scale) / 2, nx = Math.max(left + bw * .54, left + bw - notes.offsetWidth - 4);
    set('--large', at(left, edge, k)); set('--roundbig', px(15 / k)); set('--markbig', at(left + bw + 6, edge - 2));
    set('--story', at(left - story.offsetLeft, y0 - story.offsetTop, scale)); set('--t', px(t)); set('--pillx', px(nx)); set('--pilly', px(y0 + 4 * scale));
    set('--notes', at(nx - notes.offsetLeft, y0 + 4 * scale + t + 14 - notes.offsetTop));
  }
  const spotOnPage = () => box.getBoundingClientRect().top + scrollY;
  function maximise(yes) {
    if (big === yes || (yes && !free)) return;
    big = yes; free = !yes; hold.dir = hold.v = 0; // the page stays still while the game is big
    if (yes) { place(); glideTo(spotOnPage()); }
    clearTimeout(shade); if (yes) { root.classList.add('shade'); box.classList.add('front'); } else shade = setTimeout(() => { root.classList.remove('shade'); box.classList.remove('front'); }, 900); // the scrollbar darkens the same way
    box.classList.toggle('max', yes); root.classList.toggle('locked', yes); root.classList.toggle('night', yes); bar.classList.toggle('away', yes);
    q(yes ? '.shutit' : '.big').focus({ preventScroll: true, focusVisible: false });
  }
  q('.big').addEventListener('click', () => maximise(true)); q('.shutit').addEventListener('click', () => maximise(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape') maximise(false); });
  let turns = 0; q('.again').addEventListener('click', () => { q('.again svg').style.rotate = `${--turns * 360}deg`; game.contentWindow.postMessage({ pobble: 'reset' }, '*'); });
  addEventListener('resize', () => { place(); if (big) scrollTo(0, spotOnPage()); }); place(); document.fonts?.ready.then(place); addEventListener('load', place);

  /* it loads a little before you get there, and its music only plays while you can see it */
  const near = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { near.disconnect(); game.src = game.dataset.src; } }, { rootMargin: '150% 0px' }); near.observe(box);
  const tell = () => game.contentWindow?.postMessage({ pobble: 'seen', yes: !!seen }, '*');
  new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; tell(); }, { threshold: .15 }).observe(box); game.addEventListener('load', tell);
  addEventListener('message', (e) => {
    if (e.source !== game.contentWindow || !e.data) return; const { pobble, by, start: first, dx, dy } = e.data, z = window.visualViewport?.scale || 1;
    if (pobble === 'wheel' && Number.isFinite(by) && free) glideBy(Math.max(-900, Math.min(900, by)));
    if (pobble === 'swipe') { if (first) swipeStart(); else if (Number.isFinite(dx) && Number.isFinite(dy)) swipeMove(dx / z, dy / z); }
  });
})();
