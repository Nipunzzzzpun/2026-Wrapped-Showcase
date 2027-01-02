/* Plays the intro, freezes it on its last frame, lets the clouds drift in, and moves everything while scrolling. */
const TITLE_RISE = .22;  // how far the title moves up over the whole scroll, in screen heights
const GLIDE = .21;       // how softly the whole page scrolls, in seconds. Higher = softer and longer
const SWIPE = { far: 1.5, ahead: 1.2 }; // phones: how far the page goes for each bit of finger movement, and how many screens it can be behind the finger at most, so it never races
const DRIFT_SPEED = 1;   // 2 = clouds arrive twice as fast
const LOCKED = 2;        // how many seconds scrolling stays off after the title is there
const SKIP_HOLD = 1.2;   // how many seconds Skip has to be held until its border is full
const TITLE_AT = 12.6;   // the moment in the intro, in seconds, when the title is there and the clouds start coming in
const BAR = { speed: 7, bounce: .62 }; // progress bar. Lower speed = slower. bounce: 1 = no overshoot, lower = more
const HOLD = {           // the arrow buttons
  start: .1,             // speed when you press, .1 = 10%
  least: .05, most: 1,   // slowest and fastest you can set with the mouse wheel
  step: .05,             // change for each notch of the wheel
  full: 1.5,             // how fast 100% is, in screen heights a second
  push: .45, glide: .7   // seconds to get up to speed, and to drift to a stop after letting go
};

const root = document.documentElement, scene = document.getElementById('scene'), stage = document.getElementById('stage');
const intro = document.getElementById('intro'), video = document.getElementById('video'), still = document.getElementById('still');
const bar = document.getElementById('bar'), track = document.getElementById('track'), fill = document.getElementById('fill');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/* Is it a phone or a tablet? Any one of these signs is enough, because some phones say they have a mouse. On a phone it stays that way */
const phoneLike = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile|SamsungBrowser/i.test(navigator.userAgent) // what the browser calls itself
  || matchMedia('(hover: none), (pointer: coarse)').matches                                // how it is controlled
  || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 900);       // a small screen with touch, also in "desktop site" mode
const touch = { matches: false, set(yes) { this.matches = yes; root.classList.toggle('touch', yes); } };
touch.set(phoneLike);
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) root.classList.add('ios'); // iPads call themselves Macs, but Macs have no touch screen
addEventListener('pointerdown', (e) => { if (!phoneLike && (e.pointerType !== 'mouse') !== touch.matches) touch.set(e.pointerType !== 'mouse'); }, true); // a laptop with a touch screen: whatever you used last

/* Fullscreen: on the very first tap or click, the earliest moment browsers allow it. Some iPhones don't allow it at all */
const askFull = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
let fullTried = !askFull;
function goFull() {
  if (!askFull || isFull() || navigator.userActivation?.isActive === false) return;
  try { Promise.resolve(askFull.call(root, { navigationUI: 'hide' })).then(() => { fullTried = true; }, () => {}); } catch { /* not allowed here */ }
}
for (const n of ['pointerup', 'click']) addEventListener(n, (e) => { if (!fullTried && !(n === 'pointerup' && e.pointerType === 'mouse')) goFull(); }, true); // only once by itself. After that it is up to the button
const fullButton = document.getElementById('full');
fullButton.addEventListener('click', () => { fullTried = true; if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else goFull(); });
function fullChanged() { root.classList.toggle('full', isFull()); fullButton.setAttribute('aria-label', isFull() ? 'Leave fullscreen' : 'Go fullscreen'); }
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, fullChanged);
const showFullButton = () => { if (askFull) fullButton.classList.add('in'); }; // after the video has ended

history.scrollRestoration = 'manual';
scrollTo(0, 0);
root.classList.add('locked');

let soft = 0, free = false, started = false, time = 0, last = 0, at = 0, size;
const spring = { x: 0, v: 0 }; // the bar: where its end is (0 to 1) and how fast it moves
const ease = (p) => 1 - (1 - p) ** 3; // arrives fast enough to notice, then settles slowly
const clamp = (x) => Math.min(1, Math.max(0, x));

function measure() { // only when the window changes, so scrolling stays smooth
  const h = stage.clientHeight, w = cloudBox.clientWidth;
  size = { h, unit: w / 1132, far: Math.max(stage.clientWidth, w), scene: scene.offsetHeight - 1.65 * h, page: Math.max(1, document.getElementById('projects').getBoundingClientRect().bottom + scrollY - innerHeight), track: track.clientHeight - track.clientWidth };
}

let hidden = false;
function draw() {
  intro.style.transform = `translate3d(0, calc(-50% - ${at * TITLE_RISE * size.h}px), 0)`;
  const covered = started && at >= 1 && scrollY > scene.hideAt; if (covered !== hidden) { hidden = covered; stage.style.visibility = covered ? 'hidden' : ''; } // behind Punvestor there is nothing to draw
  if (!covered) CLOUDS.forEach((c, i) => {
    const p = calm.matches ? +started : ease(clamp((time - c.wait) / c.time));
    const sway = calm.matches ? 0 : Math.sin(time * .35 + i * 1.7) * c.sway * size.unit * p;
    c.el.style.transform = `translate3d(${c.from * size.far * (1 - p) + sway}px, ${-at * c.rise * size.h}px, 0)`;
  });
  // the bar fills by sliding. When it swings past the top or bottom, the whole bar keeps going with it, as far as it wants
  const x = clamp(spring.x);
  fill.style.transform = `translate3d(0, ${(x - 1) * size.track}px, 0)`;
  bar.style.translate = `0 ${(spring.x - x) * size.track}px`;
}

function frame(now) {
  if (now < morphing) size.track = track.clientHeight - track.clientWidth; // while the bar opens or closes
  const dt = Math.min(50, Math.max(0, now - last)) / 1000; last = now;
  time += dt * DRIFT_SPEED;
  stickStep(dt); drift(dt); glideStep(dt);
  const goal = clamp(scrollY / size.scene), page = clamp(scrollY / (size.page || 1)); // the bar measures the whole page, not only the clouds
  if (calm.matches) { at = goal; spring.x = page; } else {
    at = goal; // the page itself already glides, so everything shares one movement
    if (Math.abs(goal - at) < .0002) at = goal;
    for (let i = 0; i < 8; i++) { spring.v += (BAR.speed ** 2 * (page - spring.x) - 2 * BAR.bounce * BAR.speed * spring.v) * dt / 8; spring.x += spring.v * dt / 8; }
    if (Math.abs(page - spring.x) < .0003 && Math.abs(spring.v) < .003) { spring.x = page; spring.v = 0; }
  }
  soft = scrollY;
  draw(); drawProjects();
  requestAnimationFrame(frame);
}

/* The clouds wait off screen from the very start, already drawn, so nothing pops up when they begin to move */
measure(); draw();
let tall = scene.offsetHeight;
addEventListener('resize', () => { // going fullscreen or turning the phone keeps your place on the page
  const was = tall; tall = scene.offsetHeight; if (started && was !== tall) { const y = scrollY * tall / was; glide.on = false; hold.y = y; scrollTo(0, y); }
  measure(); draw();
});

/* ---------- the bar opens while you point at it ---------- */
let morphing = 0, closing = 0;
function open(yes, wait = 0) {
  clearTimeout(closing);
  if (!yes) { closing = setTimeout(() => { if (!hold.dir && !stick.held && !bar.querySelector(':focus-visible')) toggle(false); }, wait); return; }
  toggle(true);
}
function toggle(yes) { if (bar.classList.contains('open') !== yes) { bar.classList.toggle('open', yes); morphing = performance.now() + 1200; } }
addEventListener('pointerdown', (e) => { // tapping the bar, or just next to it, opens it. Tapping anywhere else closes it
  const box = bar.getBoundingClientRect(), near = e.clientX > box.left - 24 && e.clientY > box.top && e.clientY < box.bottom;
  if (bar.contains(e.target) || (near && touch.matches && free)) { if (touch.matches && free) open(true); }
  else if (!touch.matches) shut();
}, true);
addEventListener('click', (e) => { if (touch.matches && !bar.contains(e.target) && e.clientX <= bar.getBoundingClientRect().left - 24) shut(); });
function shut() { if (bar.contains(document.activeElement)) document.activeElement.blur(); clearTimeout(closing); if (!hold.dir && !stick.held) toggle(false); }
addEventListener('blur', () => { if (document.activeElement?.id === 'phone') shut(); }); // a tap inside the Punvestor app counts as outside too
bar.addEventListener('pointerenter', (e) => { if (!touch.matches) open(true); });
bar.addEventListener('pointerleave', () => { if (!touch.matches) open(false, 350); });
bar.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) open(true); });
bar.addEventListener('focusout', () => { if (!touch.matches && !bar.matches(':hover')) open(false, 350); });
bar.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- hold an arrow to scroll ---------- */
const hold = { dir: 0, speed: 0, shown: 0, v: 0, y: 0, button: null, touchY: 0 }; // v: pixels a second right now
function press(button, dir) {
  if (hold.button) hold.button.classList.remove('held');
  glide.on = false; if (!hold.v) hold.y = scrollY;
  Object.assign(hold, { dir, speed: HOLD.start, shown: 0, button });
  button.classList.add('held'); open(true);
}
function release() {
  if (!hold.dir) return;
  hold.dir = 0; hold.button.classList.remove('held');
  if (!touch.matches && !bar.matches(':hover')) open(false, 600);
}
const faster = (by) => { hold.speed = Math.min(HOLD.most, Math.max(HOLD.least, hold.speed + by)); };
function drift(dt) {
  if (hold.button) { // the ring follows the speed softly
    hold.shown += (hold.speed - hold.shown) * (1 - Math.exp(-dt / .14));
    hold.button.querySelector('.arc').style.strokeDasharray = `${hold.shown * 100} 100`;
  }
  if (!hold.dir && !hold.v) return;
  const goal = hold.dir * hold.speed * HOLD.full * size.h;
  hold.v += (goal * !!hold.dir - hold.v) * (calm.matches ? 1 : 1 - Math.exp(-dt / (hold.dir ? HOLD.push : HOLD.glide)));
  if (!hold.dir && Math.abs(hold.v) < 4) { hold.v = 0; return; }
  hold.y = Math.min(size.page, Math.max(0, hold.y + hold.v * dt));
  if ((hold.y === 0 && hold.v < 0) || (hold.y === size.page && hold.v > 0)) hold.v = 0;
  scrollTo(0, hold.y);
}
for (const [id, dir] of [['goUp', -1], ['goDown', 1]]) {
  const b = document.getElementById(id), letGo = () => { if (hold.button === b) release(); }; // one arrow never lets go of the other
  b.addEventListener('pointerdown', (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); hold.touchY = e.clientY; press(b, dir); });
  b.addEventListener('pointermove', (e) => { // no wheel on a phone: slide the finger up to go faster instead
    if (!hold.dir || e.pointerType === 'mouse' || !b.hasPointerCapture(e.pointerId)) return;
    faster((hold.touchY - e.clientY) / 160); hold.touchY = e.clientY;
  });
  b.addEventListener('lostpointercapture', letGo);
  b.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) press(b, dir); });
  b.addEventListener('keyup', letGo);
  b.addEventListener('blur', letGo);
}
addEventListener('blur', release);

/* ---------- touch screens: drag the stick up or down. The further from the middle, the faster ---------- */
const stickBox = document.getElementById('stick'), knob = stickBox.firstElementChild, [stickArc, stickDisc, stickIcon] = knob.children;
const stick = { held: false, live: false, off: 0, x: 0, v: 0, morph: 0, angle: 0, grab: 0, drawn: '' }; // off: where the finger wants it, -1 (top) to 1 (bottom). x: where it is drawn
const reach = () => (stickBox.offsetHeight - stickBox.offsetWidth) / 2;
function stickTo(e) {
  stick.off = Math.min(1, Math.max(-1, (e.clientY - stick.grab) / reach()));
  const far = Math.abs(stick.off);
  if (!stick.live && far > .05) { stick.live = true; if (stick.morph < .05) stick.angle = stick.off > 0 ? 0 : 180; } // the double arrow looks the same upside down, so it turns the short way
  hold.speed = clamp((far - .05) / .95) ** 1.4; hold.dir = stick.live && hold.speed ? Math.sign(stick.off) : 0;
}
stickBox.addEventListener('pointerdown', (e) => {
  if (e.button || !free) return;
  stickBox.setPointerCapture(e.pointerId); glide.on = false; if (!hold.v) hold.y = scrollY;
  const box = knob.getBoundingClientRect(), middle = box.top + box.height / 2;
  stick.grab = Math.abs(e.clientY - middle) < box.height * .6 ? e.clientY - stick.x * reach() : stickBox.getBoundingClientRect().top + stickBox.offsetHeight / 2; // on the knob: it moves along. Anywhere else: it comes to the finger
  hold.button = null; stick.held = true; stickTo(e); open(true);
});
stickBox.addEventListener('pointermove', (e) => { if (stick.held) stickTo(e); });
function dropStick() { if (!stick.held) return; stick.held = stick.live = false; stick.off = 0; hold.dir = 0; }
stickBox.addEventListener('lostpointercapture', dropStick); addEventListener('blur', dropStick);
function drawStick() {
  const m = stick.morph, mix = (a, b) => (a + (b - a) * m).toFixed(2), far = Math.abs(stick.x);
  // the lower chevron grows into the head of the arrow, and the upper one folds together into its stem
  const d = `M${mix(8.95, 5)} ${mix(16.5, 11.6)}L12 ${mix(19.55, 18.6)}L${mix(15.05, 19)} ${mix(16.5, 11.6)}M${mix(8.95, 12)} ${mix(7.5, 18.2)}L12 ${mix(4.45, 4.8)}L${mix(15.05, 12)} ${mix(7.5, 18.2)}`;
  const now = d + stick.angle.toFixed(1) + stick.x.toFixed(3); if (now === stick.drawn) return; stick.drawn = now;
  stickIcon.setAttribute('d', d); stickIcon.setAttribute('transform', `translate(24 24) rotate(${stick.angle.toFixed(1)}) scale(1.62) translate(-12 -12)`);
  knob.style.transform = `translate3d(0, ${stick.x * reach()}px, 0)`; stickDisc.style.transform = `scale(${1 - .144 * m})`;
  const speed = clamp((far - .05) / .95) ** 1.4; stickArc.style.strokeDasharray = `${speed * 100} 100`; stickArc.style.opacity = speed > .004 ? clamp(m * 2) : 0;
}
function stickStep(dt) {
  if (!touch.matches) return;
  if (stick.held) { stick.x += (stick.off - stick.x) * (1 - Math.exp(-dt / .03)); stick.v = 0; }
  else for (let i = 0; i < 8; i++) { stick.v += (-(16 ** 2) * stick.x - 2 * .6 * 16 * stick.v) * dt / 8; stick.x += stick.v * dt / 8; } // swings back to the middle
  stick.morph += (stick.live - stick.morph) * (1 - Math.exp(-dt / .09)); if (Math.abs(stick.live - stick.morph) < .002) stick.morph = +stick.live;
  const far = Math.abs(stick.off), turn = (1 - Math.exp(-4.33 * far)) / (1 - Math.exp(-4.33)); // straight down or up at the ends, leaning to the side near the middle, so changing direction rolls it over
  const goal = stick.live ? 90 - Math.sign(stick.off) * 90 * turn : Math.round(stick.angle / 180) * 180;
  stick.angle += (goal - stick.angle) * (1 - Math.exp(-dt / .08)); if (Math.abs(goal - stick.angle) < .1) stick.angle = goal;
  drawStick();
}
addEventListener('wheel', (e) => {
  if (e.ctrlKey) return; // zooming still works
  if (!hold.dir) {
    if (bar.contains(e.target)) e.preventDefault(); // over the bar the wheel does nothing: it is only for changing the speed
    else if (free && !calm.matches && !e.shiftKey && e.deltaY) { e.preventDefault(); glideBy(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode ? size.h : 1)); }
    return;
  }
  e.preventDefault();
  const turn = e.deltaY * (e.deltaMode ? 33 : 1) / 100; // about 1 for each notch
  faster(-Math.max(-2, Math.min(2, turn)) * HOLD.step); // wheel up = faster, wheel down = slower, for both arrows
}, { passive: false });

/* ---------- smooth scrolling for the whole page. Touch screens already have their own ---------- */
const glide = { on: false, y: 0, v: 0, to: 0 };
function glideTo(y) {
  hold.v = 0; if (calm.matches) return scrollTo(0, y); // this also stops the drifting of the arrows
  if (!glide.on) { glide.on = true; glide.y = scrollY; glide.v = 0; }
  glide.to = Math.min(size.page, Math.max(0, y));
}
const glideBy = (d) => glideTo((glide.on ? glide.to : scrollY) + d);
function glideStep(dt) {
  if (!glide.on) return;
  for (let i = 0; i < 6; i++) { glide.v += ((glide.to - glide.y) / GLIDE ** 2 - 2 * glide.v / GLIDE) * dt / 6; glide.y += glide.v * dt / 6; } // eases in as well as out
  if (Math.abs(glide.to - glide.y) < .4 && Math.abs(glide.v) < 12) { glide.y = glide.to; glide.on = false; }
  scrollTo(0, glide.y);
}

/* ---------- phones: no scrolling of their own. A swipe is turned into the same movement as the mouse wheel, so both scroll exactly alike ----------
   Up and down moves the page. Right to left opens the progress bar, left to right closes it */
const swipe = { on: false, side: '', dx: 0, dy: 0, onBar: false };
function swipeStart(onBar = false) { Object.assign(swipe, { on: free, side: '', dx: 0, dy: 0, onBar }); if (free && glide.on) glideTo(glide.y + glide.v * .05); } // a finger on the screen calms the page down
function swipeMove(dx, dy) { // how far the finger is from where it started
  if (!swipe.on || !free) return;
  if (!swipe.side) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return; swipe.side = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y'; swipe.dx = dx; swipe.dy = dy; }
  if (swipe.side === 'x') { if (Math.abs(dx) > 36) { swipe.on = false; dx < 0 ? open(true) : shut(); } return; }
  const by = swipe.dy - dy; swipe.dy = dy; if (swipe.onBar || !by) return;
  glideBy(by * SWIPE.far); const most = SWIPE.ahead * size.h; glide.to = Math.min(glide.y + most, Math.max(glide.y - most, glide.to));
}
{
  let x = 0, y = 0, mine = false;
  addEventListener('touchstart', (e) => { const t = e.touches[0]; mine = e.touches.length === 1 && !e.target.closest('#stick, #start, input, [data-own]'); x = t.clientX; y = t.clientY; if (mine) swipeStart(bar.contains(e.target)); else swipe.on = false; }, { passive: true });
  addEventListener('touchmove', (e) => { if (e.touches.length > 1) { mine = swipe.on = false; return; } if (e.target.closest?.('[data-own]')) return; if (e.cancelable) e.preventDefault(); if (mine) swipeMove(e.touches[0].clientX - x, e.touches[0].clientY - y); }, { passive: false }); // zooming with two fingers still works
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { swipe.on = mine = false; });
}
addEventListener('keydown', (e) => {
  if (!free || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, button, a')) return;
  const by = { ArrowDown: 90, ArrowUp: -90, PageDown: size.h * .9, PageUp: -size.h * .9, ' ': size.h * (e.shiftKey ? -.9 : .9), Home: -1e7, End: 1e7 }[e.key];
  if (by) { e.preventDefault(); glideBy(by); }
});

function finish() { // runs once, when the title is there: lets the clouds in, and unlocks scrolling a little later. The video holds its last frame by itself
  if (started) return;
  started = true;
  setTimeout(() => { free = true; root.classList.remove('locked'); bar.classList.add('in'); if (way !== 'video' || video.ended) showFullButton(); }, LOCKED * 1000);
  measure();
  requestAnimationFrame((now) => { last = now; frame(now); });
}

/* The intro has three ways to show, so the page can never get stuck on white:
   1. the video   2. the same intro as a moving picture, for browsers that won't play videos   3. just the title */
let way = 'video', since = 0, seen = 0, before = 0;

function usePicture(why) {
  if (started || way !== 'video') return;
  console.warn('Intro: playing the picture version, because the video did not play:', why);
  way = 'loading'; since = 0; stopSound();
  still.onload = () => { // plays once and stops on its last frame
    if (way !== 'loading') return;
    way = 'picture'; since = 0; video.pause(); video.hidden = true; still.hidden = false; startSound();
  };
  still.onerror = () => justTitle('the picture version did not load');
  still.src = 'assets/intro-frames.webp';
}
function justTitle(why) {
  if (started) return;
  if (why !== 'skipped') console.warn('Intro: showing only the title:', why);
  way = 'title'; still.onload = still.onerror = null; still.src = 'assets/intro-last.webp';
  video.pause(); video.hidden = true; stopSound(); still.hidden = false; finish();
}

/* Counts only time in which the page is really being drawn, so a tab opened in the background waits for you */
function watch(now) {
  if (started) return;
  since += Math.min(100, now - (seen || now)) / 1000; seen = now;
  if (way === 'video') {
    if (video.currentTime !== before) { before = video.currentTime; since = 0; }
    if (before >= TITLE_AT) return finish();
    const patience = location.protocol === 'file:' || video.readyState > 2 ? 2 : 8; // seconds. Longer while it is still downloading
    if (since > patience && !video.ended) usePicture('no progress for ' + patience + ' seconds');
  } else if (way === 'loading' && since > 12) justTitle('the picture version took too long');
  else if (way === 'picture' && since > TITLE_AT + .2) {
    const sharp = new Image(); sharp.src = 'assets/intro-last.webp'; // hold the title in full sharpness
    sharp.decode().then(() => { still.onload = still.onerror = null; still.src = sharp.src; }).catch(() => {});
    finish();
  }
  const clock = way === 'video' ? before : since; // keeps the sound together with the picture
  if (way !== 'loading' && playing && Math.abs(soundAt() - clock) > .25) startSound(clock);
  requestAnimationFrame(watch);
}

video.addEventListener('ended', () => { if (way === 'video' && !free && video.currentTime < TITLE_AT - 1) return usePicture('ended too early'); if (free) showFullButton(); if (way === 'video') finish(); }); // a finished video keeps showing its last frame

/* Sound: played directly by the page (Web Audio) instead of by a video or audio player, because some browsers, like the one
   in VS Code, can't play those. Browsers only allow sound after a click, and Play is one */
let ctx = null, tune = null, playing = null, soundStart = 0, wanted = null;
(async () => {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  for (const text of INTRO_SOUND) try { // unpacked while you look at the start, so it is ready when you press Play
    tune = await new Offline(2, 1, 48000).decodeAudioData(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer); break;
  } catch (e) { console.warn('Intro: this sound format does not work here:', e?.message); }
  if (tune && wanted !== null) startSound(wanted + (performance.now() - asked) / 1000);
})();
let asked = 0;
const soundAt = () => ctx.currentTime - soundStart;
function stopSound() { wanted = null; if (!playing) return; playing.onended = null; playing.stop(); playing.disconnect(); playing = null; }
function startSound(from = 0) {
  stopSound(); wanted = from; asked = performance.now();
  if (!ctx || !tune || from >= tune.duration) return;
  playing = ctx.createBufferSource(); playing.buffer = tune; playing.connect(ctx.destination); playing.onended = () => { playing = null; };
  playing.start(0, from); soundStart = ctx.currentTime - from;
}
function allowSound() { // has to happen inside the click
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); } // 'playback': iPhones play it even when the switch on the side is on silent
  catch (e) { console.warn('Intro: no sound:', e.message); }
}
/* ---------- the start: Play or Skip ---------- */
const start = document.getElementById('start');
function begin(skip) {
  if (start.classList.contains('gone')) return;
  goFull(); start.classList.add('gone'); document.activeElement?.blur();
  if (skip) return justTitle('skipped');
  allowSound(); startSound(); video.play().catch((e) => usePicture(e.message));
  requestAnimationFrame(watch);
}
document.getElementById('play').addEventListener('click', () => begin(false));
{ // Skip has to be held until it is full
  const skip = document.getElementById('skip'), svg = skip.querySelector('svg'), line = svg.firstElementChild; let held = false, fill = null;
  const run = (from, to, time, done) => { fill?.cancel(); fill = line.animate([{ strokeDashoffset: from }, { strokeDashoffset: to }], { duration: Math.max(1, time * 1000), fill: 'both' }); fill.onfinish = done; };
  const now = () => fill ? parseFloat(getComputedStyle(line).strokeDashoffset) : 1; // 1 = empty, 0 = full
  const down = () => {
    if (held) return; held = true;
    const w = svg.clientWidth, h = svg.clientHeight, e = parseFloat(getComputedStyle(svg).strokeWidth) / 2, r = h / 2 - e;
    line.setAttribute('d', `M${e + r} ${e}H${w - e - r}A${r} ${r} 0 0 1 ${w - e - r} ${h - e}H${e + r}A${r} ${r} 0 0 1 ${e + r} ${e}Z`); // starts at the top left and goes clockwise
    const at = now(); line.style.opacity = 1; run(at, 0, SKIP_HOLD * at, () => begin(true));
  };
  const up = () => { // letting go runs it back, a little faster than it filled
    if (!held) return; held = false; if (start.classList.contains('gone')) return;
    const at = now(); run(at, 1, SKIP_HOLD * .75 * (1 - at), () => { line.style.opacity = 0; fill.cancel(); fill = null; });
  };
  skip.addEventListener('pointerdown', (e) => { if (!e.button) { skip.setPointerCapture(e.pointerId); down(); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) skip.addEventListener(n, up);
  skip.addEventListener('contextmenu', (e) => e.preventDefault()); // holding doesn't open a menu on phones
  skip.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down(); } });
  skip.addEventListener('keyup', up); addEventListener('blur', up);
}
addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }, true); // no middle-click scrolling: it skips the smooth movement and breaks the page
