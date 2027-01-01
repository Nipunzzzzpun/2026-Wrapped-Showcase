/* Punvestor: the hidden card on Insights. The effect itself is in decrypt-gl.js. Below is a simple version for devices without WebGL2.
   A click sends out a ripple that decodes the card, and it stays that way. */
const LETTERS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i));
const CIPHER = { cell: 9, wide: .66, edge: .5, ring: .2, scramble: .1, rate: 6, pace: 5 }; // sizes in the drawing's units, rate: changes per second, pace: how much slower than other animations

/* Draws an element as it looks: its background, icons and text. Used to know which places have something to hide. */
function photo(box, scale, whole) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), o = box.getBoundingClientRect(); c.width = Math.max(1, Math.round(o.width * scale)); c.height = Math.max(1, Math.round(o.height * scale)); x.scale(scale, scale); x.translate(-o.left, -o.top);
  x.fillStyle = getComputedStyle(box).backgroundColor; x.beginPath(); x.roundRect && whole ? x.roundRect(o.left, o.top, o.width, o.height, parseFloat(getComputedStyle(box).borderTopLeftRadius)) : x.rect(o.left, o.top, o.width, o.height); x.fill();
  for (const el of $$('*', box)) {
    const s = getComputedStyle(el), q = el.getBoundingClientRect(); if (el.closest('.code') || !q.width) continue;
    if (el.tagName === 'path') { const v = el.ownerSVGElement.getBoundingClientRect(); x.save(); x.translate(v.left, v.top + v.height); x.scale(v.width / 960, v.height / 960); x.fillStyle = s.fill; x.fill(new Path2D(el.getAttribute('d'))); x.restore(); continue; }
    if (el.closest('svg')) continue;
    if (!/^rgba\(.*, 0\)$|^transparent$/.test(s.backgroundColor)) { x.fillStyle = s.backgroundColor; x.beginPath(); x.roundRect ? x.roundRect(q.left, q.top, q.width, q.height, parseFloat(s.borderTopLeftRadius) || 0) : x.rect(q.left, q.top, q.width, q.height); x.fill(); }
    for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); x.fillStyle = s.color; x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; for (const t of [r.getBoundingClientRect()]) x.fillText(n.data, t.left, t.top + x.measureText(n.data).fontBoundingBoxAscent); }
  }
  return whole ? c : x.getImageData(0, 0, c.width, c.height);
}
/* how much ink is in each of the 2 by 3 parts of an area */
function parts(at, w, h) {
  const v = [0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = Math.min(2, Math.floor(y / h * 3)) * 2 + (x < w / 2 ? 0 : 1); v[i] += at(x, y); n[i]++; }
  return v.map((s, i) => n[i] ? s / n[i] : 0);
}

const said = (box, open, quiet) => { box.setAttribute('aria-expanded', open); box.setAttribute('aria-label', open ? box.dataset.decrypt : 'Hidden. Tap to decode'); box.classList.toggle('decoded', open); if (!quiet) announce(open ? box.dataset.decrypt : 'Hidden'); };
/* tells when the box comes on screen, and wakes it when the app is opened again or the colors change */
function watch(page, box, seen, wake) {
  new IntersectionObserver((all) => seen(all[all.length - 1].isIntersecting), { root: page }).observe(box);
  const again = () => { if (!box.isConnected) return document.removeEventListener('visibilitychange', again); wake(); }; document.addEventListener('visibilitychange', again);
  new MutationObserver((_, o) => { if (!box.isConnected) return o.disconnect(); wake(); }).observe(html, { attributes: true, attributeFilter: ['class', 'style'] });
}
function startDecrypt(page) { const box = $('[data-decrypt]', page); if (box && !DecryptReveal.attach(page, box)) startSimple(page); }
function startSimple(page) {
  const box = $('[data-decrypt]', page); if (!box) return; if (DecryptReveal.decoded) return said(box, true, true);
  const canvas = document.createElement('canvas'), x = canvas.getContext('2d'); canvas.className = 'code'; canvas.setAttribute('aria-hidden', 'true'); box.append(canvas);
  let grid = null, shapes = null, key = '', seen = false, frame = 0, nap = 0, last = 0, tick = 0, open = false, unit = 1, dpr = 1, W = 0, H = 0, ink, back, corner;
  const px = { r: 0, v: 0 }, at = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  const far = () => Math.hypot(Math.max(at.tx, W - at.tx), Math.max(at.ty, H - at.ty)) / (1 - CIPHER.edge) + 4;
  function read() { // looks at the box again when its size or colors have changed
    const s = getComputedStyle(box), k = [box.offsetWidth, box.offsetHeight, s.backgroundColor, s.color, html.className, devicePixelRatio, S.hide].join(); if (k === key) return; key = k;
    unit = parseFloat(getComputedStyle(html).fontSize) / 10; dpr = Math.min(devicePixelRatio || 1, 2); W = box.offsetWidth; H = box.offsetHeight; ink = s.color; back = s.backgroundColor; corner = parseFloat(s.borderTopLeftRadius);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const rows = Math.max(1, Math.round(H / (CIPHER.cell * unit))), cols = Math.max(1, Math.round(W / (CIPHER.cell * CIPHER.wide * unit))), cw = W / cols, ch = H / rows, font = `600 ${ch * .98}px 'Roboto Mono',monospace`;
    if (!shapes) { // the shape of every character, to pick the one that looks most like what it hides
      const c = document.createElement('canvas'); c.width = 12; c.height = 18; const g = c.getContext('2d', { willReadFrequently: true }); g.font = "600 17px 'Roboto Mono',monospace"; g.textAlign = 'center'; g.textBaseline = 'middle';
      shapes = LETTERS.map(l => { g.clearRect(0, 0, 12, 18); g.fillText(l, 6, 9.5); const d = g.getImageData(0, 0, 12, 18).data; return parts((a, b) => d[(b * 12 + a) * 4 + 3] / 255, 12, 18); });
      const top = [0, 1, 2, 3, 4, 5].map(i => Math.max(...shapes.map(v => v[i])) || 1); shapes = shapes.map(v => v.map((n, i) => n / top[i]));
    }
    const img = photo(box, 2 / unit > 1 ? 2 : 1), k2 = img.width / W, lum = (i) => .299 * img.data[i] + .587 * img.data[i + 1] + .114 * img.data[i + 2], mid = lum((Math.floor(img.height / 2) * img.width + Math.floor(img.width * .4)) * 4), cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * cw * k2), y0 = Math.floor(r * ch * k2), w = Math.max(2, Math.floor(cw * k2)), h = Math.max(3, Math.floor(ch * k2)), v = parts((a, b) => { const X = x0 + a, Y = y0 + b; return X < img.width && Y < img.height ? Math.min(1, Math.abs(lum((Y * img.width + X) * 4) - mid) / 110) : 0; }, w, h), most = Math.max(...v);
      if (most < .05) continue; const u = v.map(n => n / most); let best = 0, d = 1e9; shapes.forEach((q, i) => { let e = 0; for (let j = 0; j < 6; j++) e += (q[j] - u[j]) ** 2; if (e < d) { d = e; best = i; } });
      cells.push({ x: (c + .5) * cw, y: (r + .5) * ch, l: LETTERS[best], now: LETTERS[best], a: .5 + .5 * Math.min(1, most * 1.3) });
    }
    grid = { cells, font };
  }
  function draw(churn) {
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, W, H); const R = px.r, inner = R * (1 - CIPHER.edge), mid = (inner + R) / 2, band = Math.max(R * CIPHER.ring * .5, 6 * unit);
    if (inner > Math.hypot(W, H)) return;
    x.fillStyle = back; x.beginPath(); x.roundRect ? x.roundRect(0, 0, W, H, corner) : x.rect(0, 0, W, H); x.fill();
    if (R > 1) { x.globalCompositeOperation = 'destination-out'; const g = x.createRadialGradient(at.x, at.y, Math.max(0, inner), at.x, at.y, R); g.addColorStop(0, '#000'); g.addColorStop(.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
    x.fillStyle = ink; x.font = grid.font; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const c of grid.cells) {
      const d = Math.hypot(c.x - at.x, c.y - at.y), ring = R > 1 ? Math.exp(-((d - mid) ** 2) / (2 * band * band)) : 0, hide = R > 1 ? Math.min(1, Math.max(0, (d - inner) / Math.max(1, R - inner))) : 1;
      if (hide < .03) continue; if (churn) c.now = Math.random() < CIPHER.scramble * .35 + ring ? LETTERS[Math.random() * LETTERS.length | 0] : Math.random() < .5 ? c.l : c.now; // characters on the edge change the fastest
      x.globalAlpha = hide * Math.min(1, c.a + ring * .5); x.fillText(c.now, c.x, c.y);
    }
  }
  function step(t) {
    frame = 0; if (!box.isConnected || !seen || document.hidden) return; const dt = Math.min(48, Math.max(1, t - last)) / CIPHER.pace; last = t; read();
    const to = open ? far() : 0, quiet = time() < 20;
    if (quiet) { px.r = to; px.v = 0; at.x = at.tx; at.y = at.ty; } else { [px.r, px.v] = chase(px.r, px.v, to, dt); [at.x, at.vx] = chase(at.x, at.vx, at.tx, dt * CIPHER.pace); [at.y, at.vy] = chase(at.y, at.vy, at.ty, dt * CIPHER.pace); }
    const moving = !quiet && (Math.abs(px.r - to) > .5 || Math.abs(at.x - at.tx) + Math.abs(at.y - at.ty) > .3), beat = t - tick > 1000 / (CIPHER.rate * (moving ? 3 : 1));
    if (moving || beat || quiet) { draw(beat && !quiet); if (beat) tick = t; }
    if (quiet || open && !moving) return; // nothing left to draw: it rests until touched again
    if (moving) frame = requestAnimationFrame(step); else { clearTimeout(nap); nap = setTimeout(wake, 1000 / CIPHER.rate); } // while hidden it only wakes a few times a second, to save battery
  }
  const wake = () => { if (!frame && seen) { if (performance.now() - last > 60) last = performance.now() - 16; frame = requestAnimationFrame(step); } };
  const aim = (e) => { const r = box.getBoundingClientRect(), k = e.clientX || e.clientY ? [e.clientX - r.left, e.clientY - r.top] : [W / 2, H / 2]; [at.tx, at.ty] = k; if (px.r < 2) { [at.x, at.y] = k; at.vx = at.vy = 0; } };
  box.addEventListener('click', (e) => { if (open) return; read(); aim(e); open = DecryptReveal.decoded = true; said(box, true); wake(); });
  watch(page, box, (v) => { seen = v; wake(); }, wake);
  const ready = () => { read(); draw(false); }; ready(); document.fonts?.load("600 12px 'Roboto Mono'").then(() => { shapes = null; key = ''; if (box.isConnected) { ready(); wake(); } }).catch(() => {});
}
