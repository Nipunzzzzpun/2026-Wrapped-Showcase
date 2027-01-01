/* Color picker from Cueboard (nipun-s-audio-cueing), same look and same behavior.
   openPicker(swatch, color, onChange) brings it from the swatch to the middle of the screen, out of a blur. */
const picker = document.getElementById('picker');
const { openPicker, closePicker } = (() => {
  const $ = (s) => document.querySelector(s), wheel = $('#wheel'), hueH = $('#hueH'), svH = $('#svH'), hexIn = $('#hex'), cr = $('#cr'), cg = $('#cg'), cb = $('#cb');
  let H = 0, S = 0, V = 0, pk = null, pickCb = null, anchor = null;
  const hsv2rgb = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(x => Math.round(x * 255)); };
  const rgb2hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
    if (d) { if (mx === r) h = ((g - b) / d + 6) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; } return [h, mx ? d / mx : 0, mx]; };
  const toHex = (r, g, b) => '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
  const fromHex = h => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const pc = (n) => n / 220 * 100 + '%';
  function render(skip) {
    const [r, g, b] = hsv2rgb(H, S, V), h = toHex(r, g, b), a = H * Math.PI / 180;
    picker.style.setProperty('--hue', 'hsl(' + H + ' 100% 50%)'); picker.style.setProperty('--c', h);
    hueH.style.left = pc(110 + 100 * Math.sin(a)); hueH.style.top = pc(110 - 100 * Math.cos(a));
    svH.style.left = pc(50 + S * 120); svH.style.top = pc(50 + (1 - V) * 120);
    if (skip !== 'hex') hexIn.value = h;
    if (skip !== 'rgb') { cr.value = r; cg.value = g; cb.value = b; }
    return h;
  }
  const commit = (skip) => { const h = render(skip); pickCb?.(h); };
  // the wheel glides to the finger, and to a picked swatch
  let tH = 0, tS = 0, tV = 0, vH = 0, vS = 0, vV = 0, gl = 0, glT = 0;
  const syncT = () => { tH = H; tS = S; tV = V; vH = vS = vV = 0; };
  function follow(t) {
    const dt = Math.min(48, Math.max(1, t - glT)), aim = H + ((tH - H + 540) % 360) - 180; glT = t; let h;
    [h, vH] = chase(H, vH, aim, dt); [S, vS] = chase(S, vS, tS, dt); [V, vV] = chase(V, vV, tV, dt);
    const done = time() < 20 || Math.abs(aim - h) < .1 && Math.abs(tS - S) < .0008 && Math.abs(tV - V) < .0008 && Math.abs(vH) < .01 && Math.abs(vS) + Math.abs(vV) < .0001;
    H = (h + 360) % 360; if (done) { H = tH; S = tS; V = tV; vH = vS = vV = 0; } commit(); gl = done ? 0 : requestAnimationFrame(follow);
  }
  function startFollow() { if (!gl) { glT = performance.now(); gl = requestAnimationFrame(follow); } }
  function setRGB(rgb, skip) {
    const [h, s, v] = rgb2hsv(...rgb);
    if (skip) { cancelAnimationFrame(gl); gl = 0; H = h; S = s; V = v; syncT(); commit(skip); return; }
    tH = (s === 0 || v === 0) ? H : h; tS = s; tV = v; startFollow();
  }
  const wp = e => { const r = wheel.getBoundingClientRect(), k = 220 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  function wheelMove(e) {
    const [x, y] = wp(e);
    if (pk === 'hue' && (tS < .03 || tV < .03)) { tS = .7; tV = 1; } // from black, white or gray, turning the ring brings out a color
    if (pk === 'hue') tH = (Math.atan2(x - 110, -(y - 110)) * 180 / Math.PI + 360) % 360;
    else { tS = Math.max(0, Math.min(1, (x - 50) / 120)); tV = 1 - Math.max(0, Math.min(1, (y - 50) / 120)); }
    startFollow();
  }
  wheel.addEventListener('pointerdown', e => { const [x, y] = wp(e); pk = Math.hypot(x - 110, y - 110) >= 90 ? 'hue' : 'sv'; wheel.setPointerCapture(e.pointerId); wheelMove(e); });
  wheel.addEventListener('pointermove', e => { if (pk) wheelMove(e); });
  for (const n of ['pointerup', 'pointercancel']) wheel.addEventListener(n, () => { pk = null; });
  hexIn.addEventListener('input', () => { const rgb = fromHex(hexIn.value); if (rgb) setRGB(rgb, 'hex'); });
  [cr, cg, cb].forEach(inp => inp.addEventListener('input', () => setRGB([cr, cg, cb].map(x => Math.max(0, Math.min(255, Math.round(+x.value || 0)))), 'rgb')));
  ['#111111', '#ffffff', '#e5484d', '#f76b15', '#f5d90a', '#30a46c', '#0091ff', '#8e4ec6', '#e93d82'].forEach(col => {
    const b = document.createElement('button'); b.style.background = col; b.title = col; b.setAttribute('aria-label', col); b.addEventListener('click', () => setRGB(fromHex(col))); $('#swatches').append(b);
  });
  if (window.EyeDropper) $('#eye').addEventListener('click', () => new EyeDropper().open().then(r => { const rgb = fromHex(r.sRGBHex); if (rgb) setRGB(rgb); }).catch(() => {}));
  else $('#eye').style.display = 'none';

  function place() {
    const r = anchor.getBoundingClientRect(), w = picker.offsetWidth, h = picker.offsetHeight;
    const left = (innerWidth - w) / 2, top = Math.max(8, (innerHeight - h) / 2); // always the middle of the screen
    Object.assign(picker.style, { left: left + 'px', top: top + 'px' });
    // closed, it is exactly the size and place of the swatch
    return `translate(${r.left + r.width / 2 - left - w / 2}px,${r.top + r.height / 2 - top - h / 2}px) scale(${r.width / w},${r.height / h})`;
  }
  /* Grows out of the swatch and shrinks back into it, easing in and out. It is solid while small, so the slow start can be seen.
     Interrupted, it carries on from where it is. */
  let anim = null;
  function move(open) {
    const small = { transform: place(), opacity: 0, filter: 'blur(2.4rem)' }, big = { transform: 'none', opacity: 1, filter: 'blur(0)' }, c = getComputedStyle(picker);
    const from = anim ? { transform: c.transform, opacity: c.opacity, filter: c.filter } : open ? small : big; anim?.cancel();
    picker.classList.toggle('show', open); picker.inert = !open;
    document.documentElement.classList.toggle('picking', open); if (open) getSelection()?.removeAllRanges(); // dragging in the picker never selects the page behind it
    const a = anim = run(picker, [from, { opacity: 1, offset: open ? .12 : .88 }, open ? big : small]);
    a.finished.then(() => { if (anim === a) { a.cancel(); anim = null; } }, () => {});
  }
  const close = () => { if (!pickCb) return; pickCb = null; move(false); };
  addEventListener('pointerdown', e => { if (pickCb && !picker.contains(e.target) && !anchor.contains(e.target)) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && pickCb) { const a = anchor; close(); a.focus(); } });
  addEventListener('resize', () => { if (pickCb) place(); });
  return {
    openPicker(el, color, cb) {
      if (pickCb) return close();
      anchor = el; pickCb = null; [H, S, V] = rgb2hsv(...fromHex(color)); syncT(); render(); pickCb = cb;
      move(true);
    }, closePicker: close
  };
})();
