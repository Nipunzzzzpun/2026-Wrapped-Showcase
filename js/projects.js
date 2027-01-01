/* The projects: Punvestor inside the clouds, and the clouds that open into FlyBridge below it. */
const HANG = { back: [.04, .08], right: [.08, .16], left: [.06, .22], front: [.08, .36], dark: [.04, .25] }; // [how much lower it hangs, how much faster it scrolls than the page], in screen heights
const PUN = { drift: .11, rise: 1.7, soft: 2.6 }; // Punvestor: how far it drifts up for each screen you scroll, like the title at the top. Before that it rises from below: over how many screens of scrolling, and how softly it slows down

const $ = (id) => document.getElementById(id), fly = $('flybridge'), pun = $('punvestor'), phone = $('phone'), tint = $('tint');
const pinned = pun.querySelector('.frame'), clouds = [];
{
  const [dark, , bank] = fly.children, box = (into) => { const b = document.createElement('div'); b.className = 'box'; into.append(b); return b; };
  const behind = box(fly.children[1]), front = box(bank.firstElementChild);
  for (const c of CLOUDS) {
    const light = c.name === 'front', el = drawCloud(c); el.removeAttribute('id'); (light ? front : behind).append(el); el.firstChild.style.fill = `var(--sky${light ? '-light' : c.name === 'back' ? '-dark' : ''})`;
    clouds.push({ el: light ? bank : el, way: light ? 1 : -1, hang: HANG[c.name] }); // the hanging clouds are upside down, so minus is down for them
  }
  clouds.push({ el: dark, way: 1, hang: HANG.dark });
  // the tops of the bank, made of the same puffs as the clouds in the design: [center x, height, radius x, radius y]
  const skyline = (into, puffs, color, deep) => into.insertAdjacentHTML('afterbegin', `<svg class="skyline" viewBox="0 0 1132 200" style="fill:var(${color})">${puffs.map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/><path d="${sides(x, y, a, b, 204 + deep)}"/>`).join('')}<rect x="-400" y="196" width="1932" height="${8 + deep}"/></svg>`);
  skyline(bank, [[-60, 150, 130, 105], [118, 132, 113, 110], [318, 100, 175, 145], [524, 140, 113, 110], [668, 168, 90, 76], [842, 124, 150, 124], [1030, 158, 113, 104], [1180, 170, 110, 90]], '--sky-light', 0);
  skyline(dark, [[560, 96, 113, 110], [742, 60, 175, 145], [948, 104, 113, 110], [40, 110, 130, 100], [196, 186, 96, 84], [430, 184, 96, 84], [1086, 176, 100, 88]], '--sky-far', 330);
}

/* the end of the page: the clouds from the title, rising into place as you reach the bottom */
const END = { back: .1, right: .22, left: .36, front: .62 }, end = $('end'), ending = []; // how far below their place they start, in heights of the last part
{
  const land = end.querySelector('.land'), plate = land.firstElementChild;
  for (const c of CLOUDS) { const el = drawCloud(c); el.removeAttribute('id'); c.name === 'front' ? land.append(el) : plate.before(el); el.firstChild.style.fill = `var(--sky${c.name === 'front' ? '-light' : c.name === 'back' ? '-dark' : ''})`; ending.push([el, END[c.name]]); }
  ending.push([plate, END.left]); // the title sits on the left cloud, behind the light one
}

/* HandKeys and the Typer share their clouds: the puffs on top belong to HandKeys, the ones hanging down to the Typer.
   [center x, center y, radius x, radius y], in the units of their designs (885 x 491) */
const hk = $('handkeys'), moving = [], bodies = []; // moving: [what, how much faster than the page it moves, in screen heights]
{
  const cloud = (into, color, by, see, top, under, lobe) => {
    const more = (puffs, steps) => { let x = Math.max(...puffs.map((p) => p[0])), y = puffs.reduce((m, p) => p[0] > m[0] ? p : m)[1]; return [...puffs, ...Array.from({ length: 8 }, (_, i) => [x += 150, y + steps[i % 3], [120, 150, 128][i % 3], [104, 132, 112][i % 3]])]; }; // goes on past the right edge
    const el = document.createElement('div'); el.style.opacity = see; into.append(el); moving.push([el, by]);
    const draw = (puffs, name, down) => {
      el.insertAdjacentHTML('beforeend', `<svg class="${name}" viewBox="0 0 885 491" style="fill:var(${color})">${puffs.map(([x, y, a, b, bare]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>` + (bare ? '' : `<path data-p="${x},${y},${a},${b}"/><ellipse class="cap" cx="${x}" cy="${y}" rx="${a * .84}" ry="42"/>`)).join('')}</svg>`);
      const svg = el.lastChild; if (!down) { svg.style.marginTop = `${by * 100}vh`; svg.style.marginTop = `${by * 100}lvh`; } const core = document.createElementNS('http://www.w3.org/2000/svg', 'path'), full = puffs.filter((p) => !p[4]); bodies.push([core, svg, full, by, down ? 'core' : 'core up']); svg.prepend(core);
      for (const r of svg.querySelectorAll('path[data-p]')) bodies.push([r, svg, r.dataset.p.split(',').map(Number), by, down]);
    };
    draw(more(top, [30, -8, 44]), 'over', true); draw(more(under, [-60, 20, -90]), 'under', false);
    if (lobe) { el.firstChild.insertAdjacentHTML('beforeend', `<ellipse cx="${lobe[0]}" cy="0" rx="${lobe[1]}" ry="95"/>`); bodies.push([el.firstChild.lastChild, el.firstChild, 0, by, 'lobe']);
      el.lastChild.insertAdjacentHTML('beforeend', `<ellipse cx="${lobe[0] + 3}" cy="0" rx="102" ry="1"/>`); bodies.push([el.lastChild.lastChild, el.lastChild, 23, by, 'bridge']); } // the rounded left side, where the two halves meet
    return el;
  };
  cloud($('hkBack'), '--sky-dark', .1, 1, [[518, 435, 137, 130, true], [667, 370, 88, 100], [757, 350, 62, 56]], [[581, 25, 149, 151], [703, 158, 90, 81], [863, 216, 153, 125]]);
  cloud($('hkFront'), '--sky', .24, .85, [[450, 530, 150, 154, true], [590, 425, 80, 78], [680, 450, 75, 78]], [[450, 23, 90, 90, true], [610, 83, 153, 133], [668, 195, 95, 88], [821, 257, 153, 127]], [452, 138]);
  cloud($('hkFront'), '--sky', .3, .85, [[750, 420, 60, 60], [875, 320, 156, 141]], [[610, 123, 72, 70, true], [720, 130, 90, 80, true]]).classList.add('side');
  cloud($('hkFront'), '--sky-light', .4, 1, [[745, 462, 62, 57], [835, 410, 101, 100]], [[639, 17, 62, 64, true], [737, 83, 97, 85], [836, 124, 46, 37]]);
  moving.push([hk.querySelector('.shot'), -.05], [hk.querySelector('.say'), .24]); // the words float with the blue cloud, faster than the picture behind them
}
const typerTitle = document.querySelector('#typer h2'); moving.push([typerTitle, .24, 1]); // [.., .., its own part of the page]
function joinClouds() { // makes the two halves of every cloud meet, whatever the shape of the window
  const edge = hk.getBoundingClientRect().bottom + scrollY; // where HandKeys ends and the Typer begins
  for (const [el, svg, y, by, down] of bodies) {
    const unit = svg.clientWidth / 885, shift = new DOMMatrix(getComputedStyle(svg.parentNode).transform).f, zero = svg.getBoundingClientRect().top + scrollY - shift, join = (edge - zero) / unit; // the edge, in units of this half
    if (down === 'lobe') el.setAttribute('cy', join - 5);
    else if (down === 'bridge') { el.setAttribute('cy', (join + y) / 2); el.setAttribute('ry', Math.max(1, (y - join) / 2 + 40)); }
    else if (down === 'core' || down === 'core up') { const end = down === 'core' ? join + 30 : join - (by === .4 ? 12 : 60); el.setAttribute('d', inside(y.filter((p) => down === 'core' ? p[1] < end : p[1] > end), () => end)); }
    else { // the sides go on a little past the edge, where the other half takes over
      const [px, py, pa, pb] = y, to = down ? Math.max(py + 1, join + 30) : Math.min(py - 1, join - (by === .4 ? 12 : 60));
      el.setAttribute('d', sides(px, py, pa, pb, to)); el.nextSibling.setAttribute('cy', to);
    }
  }
}

const far = [[...fly.querySelectorAll(':scope > .hang, :scope > .bank')], [end.querySelector('.land')], moving.map((m) => m[0])], shown = [null, null, null];
function show(i, yes) { if (shown[i] === yes) return; shown[i] = yes; for (const el of far[i]) el.style.visibility = yes ? '' : 'hidden'; }
let maxed = false, punTop = 0, flyTop = 0, hkTop = 0, lastK = null, endSize = 1, waiting = false, ended = 0, endTime = 0, lastAway = null, lastN = null, sky = false;
function sizeProjects() { punTop = pun.offsetTop + pun.parentNode.offsetTop + size.h; scene.hideAt = punTop + size.h * .05; flyTop = fly.offsetTop + fly.parentNode.offsetTop; hkTop = hk.offsetTop + hk.parentNode.offsetTop; lastK = null; joinClouds(); endSize = end.offsetHeight; waiting = false; lastAway = lastN = null; drawProjects(); if (maxed) { fitPhone(); scrollTo(0, punTop + size.h / 2); } }
function fitPhone() { // maximised: the app as big as the window allows, with the words next to it (or only the buttons below it, on upright screens)
  const W = root.clientWidth, H = innerHeight, w = phone.offsetWidth, h = phone.offsetHeight, words = pun.querySelector('.words'), u = pinned.offsetWidth / 800;
  const set = (k, v) => pun.style.setProperty(k, v), ox = pinned.offsetLeft, oy = pinned.offsetTop;
  let grow, x = W / 2, y = H / 2; // x and y: the middle of the phone
  if (W <= H) { grow = Math.min((W - 24) / w, (H - 104) / h); y = 14 + (H - 104) / 2; for (const k of ['--t', '--tools-x', '--tools-y']) pun.style.removeProperty(k); }
  else {
    const edge = Math.max(20, W * .02), least = Math.min(W * .32, Math.max(214 * u, 190)), space = (k) => k * h * .058; // space: between the phone and the words
    grow = H * .92 / h; grow = Math.min(grow, (W - 2 * edge - least) / (w + h * .058));
    const half = grow * w / 2, text = Math.min(grow * h * .524, Math.max(least, W / 2 - half - space(grow) - edge)), scale = text / words.offsetWidth, t = text * .0925;
    x = Math.min(x, W - edge - text - space(grow) - half); // moves over when the words need the room
    const left = x + half + space(grow), top = y + grow * h / 2 * .943 - words.offsetHeight * scale;
    set('--words', `translate(${left - ox - words.offsetLeft}px, ${top - oy - words.offsetTop}px) scale(${scale})`);
    set('--t', `${t}px`); set('--tools-x', `${left - ox}px`); set('--tools-y', `${top - oy - t * 1.6}px`);
  }
  set('--phone', `translate(${x - ox - phone.offsetLeft - w / 2}px, ${y - oy - phone.offsetTop - h / 2}px) scale(${grow})`);
}
function drawProjects() { // js/main.js calls this on every frame, right after scrolling, so everything moves together
  const h = size.h, y = started ? soft : scrollY, q = (y - punTop) / h, n = Math.max(-2.4, (y - flyTop) / h); // 0 = Punvestor, or FlyBridge, sits exactly like its design
  show(0, n > -2.1); show(1, size.page - y < endSize + h); // clouds that are far away aren't kept ready, so phones have less to draw
  const k = Math.min(2.7, Math.max(-1.7, (y - hkTop) / h)); show(2, k > -1.65); // 0 = HandKeys sits exactly like its design
  if (k !== lastK) { lastK = k; for (const [el, by, at = 0] of moving) el.style.transform = `translate3d(0, ${(at - k) * by * h}px, 0)`; }
  if (q < -1.3 && waiting) return; waiting = q < -1.3; // near the top nothing here is in view: put everything in its waiting place once, then rest
  const now = performance.now(), goal = clamp(1 - (size.page - scrollY) / endSize); // 1 = the very bottom
  ended += (goal - ended) * (calm.matches ? 1 : 1 - Math.exp(-Math.min(50, now - endTime) / 260)); endTime = now; // the clouds follow softly, so they keep floating up for a moment after the page has stopped
  const away = (1 - ended) ** 1.6; end.classList.toggle('seen', ended > .8); // the words wait for the clouds behind them
  if (away !== lastAway) { lastAway = away; for (const [el, by] of ending) el.style.transform = `translate3d(0, ${by * away * endSize}px, 0)`; } // only when they move
  const m = clamp((q + .78) / .68); tint.style.opacity = m * m * (3 - 2 * m); // the light cloud melts into the sky color
  if (sky !== (m === 1 && q < 2.2)) root.classList.toggle('sky', sky = !sky); // the page behind everything gets the same color, so fast scrolling never shows white at the edge
  const left = 1 - clamp((q + 1) / PUN.rise), rest = (at) => (.5 - at) * PUN.drift; // fast at first, then slower and slower until only the drifting is left
  pinned.style.transform = `translate3d(0, ${((1.05 - rest(-1)) * left ** PUN.soft + rest(Math.max(-1, q))) * h}px, 0)`;
  if (n !== lastN && (n > -2.1 || lastN > -2.1 || lastN === null)) for (const c of clouds) c.el.style.transform = `translate3d(0, ${c.way * (c.hang[0] - n * c.hang[1]) * h}px, 0)`;
  lastN = n;
}
{
  addEventListener('resize', sizeProjects); addEventListener('load', () => { measure(); sizeProjects(); }); sizeProjects();
  const look = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) e.target.classList.add('seen'); }, { threshold: .35 }); look.observe(fly);

  /* ---------- the phone: the real Punvestor. It starts once everything else has loaded, so it never slows the intro down ---------- */
  const openApp = () => { phone.src = phone.dataset.src; }; if (document.readyState === "complete") openApp(); else addEventListener("load", openApp);

  /* Favorite Color in the app colors the whole sky */
  addEventListener('message', (e) => {
    if (e.source === phone.contentWindow && e.data?.punvestor === 'swipe') { // a finger on the app, when the app has nothing to scroll itself
      const k = window.visualViewport?.scale || 1, { start, dx, dy } = e.data; if (start) swipeStart(); else if (Number.isFinite(dx) && Number.isFinite(dy)) swipeMove(dx / k, dy / k); return;
    }
    if (e.source === phone.contentWindow && e.data?.punvestor === 'wheel' && Number.isFinite(e.data.by) && free) return glideBy(Math.max(-900, Math.min(900, e.data.by))); // the wheel over the phone, once the app has nothing left to scroll
    if (e.source === phone.contentWindow && e.data?.punvestor === 'color' && /^#[0-9a-f]{6}$/i.test(e.data.color)) paint(e.data.color);
  });
  function paint(c) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), same = c.toLowerCase() === '#5170ff', set = (k, v) => same ? root.style.removeProperty(k) : root.style.setProperty(k, v);
    set('--sky', c); set('--sky-light', `color-mix(in srgb, ${c}, #fff 22%)`); set('--sky-far', `color-mix(in srgb, ${c}, #fff 11%)`); set('--sky-dark', `color-mix(in srgb, ${c}, #000 32%)`); set('--night', `color-mix(in srgb, ${c}, #000 66%)`); // the clouds below follow along
    for (const el of [pun, hk, $('typer'), end]) el.classList.toggle('pale', r * .299 + g * .587 + b * .114 > 170); // dark words on light colors
  }

  /* ---------- maximise, close and reset ---------- */
  function maximise(yes) {
    if (maxed === yes || (yes && !free)) return;
    maxed = yes; free = !yes; hold.dir = hold.v = 0; // the page stays still while the app is big
    if (yes) { fitPhone(); glideTo(punTop + size.h / 2); } // the spot where nothing else is in view
    pun.classList.toggle('max', yes); root.classList.toggle('locked', yes); root.classList.toggle('night', yes); bar.classList.toggle('away', yes);
    $(yes ? 'close' : 'maximise').focus({ preventScroll: true, focusVisible: false });
  }
  let turns = 0;
  $('maximise').addEventListener('click', () => maximise(true)); $('close').addEventListener('click', () => maximise(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') maximise(false); });
  $('reset').addEventListener('click', () => { // the app starts again, with everything as it was
    $('reset').firstChild.style.rotate = `${--turns * 360}deg`; paint('#5170ff'); phone.contentWindow.postMessage({ punvestor: 'reset' }, '*');
  });
}
