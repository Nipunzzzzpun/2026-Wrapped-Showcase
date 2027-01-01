/* Pobble: the real game runs in the frame. Small, it is a scaled picture of the same page. Big, it takes as much of the window as it can, with everything still next to it */
(() => {
  const box = $('pobble'), q = (s) => box.querySelector(s), game = q('.game'), spot = q('.spot'), story = q('.story'), notes = q('.notes'), set = (k, v) => box.style.setProperty(k, v);
  let big = false, seen = null;
  function place() {
    const W = root.clientWidth, H = innerHeight, upright = W <= box.offsetHeight, px = (n) => `${n.toFixed(2)}px`, at = (x, y, k) => `translate(${px(x)}, ${px(y)})` + (k === undefined ? '' : ` scale(${k.toFixed(5)})`);
    const gw = upright ? W - 24 : 1280, gh = upright ? H - 104 : 712; set('--gw', px(gw)); set('--gh', px(gh)); // the size the game thinks it has
    const s = Math.min(spot.offsetWidth / gw, spot.offsetHeight / gh), w = gw * s, x = spot.offsetLeft + (spot.offsetWidth - w) / 2, y = spot.offsetTop + (spot.offsetHeight - gh * s) / 2;
    set('--small', at(x, y, s)); set('--round', px(15 / s)); set('--line', px(1.5 / s)); set('--mark', at(x + w + 9, y - 6));
    if (upright) { set('--large', at(12, 14, 1)); set('--roundbig', '15px'); set('--low', px(box.offsetHeight - H + 22)); for (const k of ['--t', '--pillx', '--pilly']) box.style.removeProperty(k); return; }
    const edge = Math.max(18, W * .018), gap = Math.max(30, W * .026), words = Math.min(360, Math.max(190, W * .2)), low = notes.offsetHeight + 14;
    const k = Math.min((W - 2 * edge - gap - words) / gw, (H - 2 * edge - low) / gh), bw = gw * k, bh = gh * k, left = (W - bw - gap - words) / 2, top = (H - bh - low) / 2;
    const scale = words / story.offsetWidth, sx = left + bw + gap, sy = top + bh - story.offsetHeight * scale, t = Math.max(30, words * .13);
    set('--large', at(left, top, k)); set('--roundbig', px(15 / k)); set('--markbig', at(left + bw + 8, top - 2));
    set('--story', at(sx - story.offsetLeft, sy - story.offsetTop, scale)); set('--notes', at(left - notes.offsetLeft, top + bh + 14 - notes.offsetTop));
    set('--t', px(t)); set('--pillx', px(sx)); set('--pilly', px(sy - t * 1.35));
  }
  const spotOnPage = () => box.getBoundingClientRect().top + scrollY;
  function maximise(yes) {
    if (big === yes || (yes && !free)) return;
    big = yes; free = !yes; hold.dir = hold.v = 0; // the page stays still while the game is big
    if (yes) { place(); glideTo(spotOnPage()); }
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
