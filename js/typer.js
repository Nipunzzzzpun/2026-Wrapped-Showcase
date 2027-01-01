/* Nipun's Minimal Typer: type anything. Like in the real one, the text is as big as the right handle allows and gets smaller
   when it doesn't fit, but never smaller than the left handle. Color picker: the one from Cueboard. */
(() => { // sealed off, so its names don't clash with the other files
  const NAME = "Nipun's Minimal Typer", LIMIT = 255, ROOM = 129; // ROOM: how tall the text may get, in units of the design
  const PX = 2.15; // one px on the slider, in units of the design: at 15px the text has the size from the design
  const typer = $('typer'), box = $('typed'), ruler = $('ruler'), count = $('count'), least = $('least'), most = $('most'), between = $('between'), bubble = $('bubble'), ink = $('ink'), picker = $('picker');
  let good = box.value, caret = good.length, unit = 1, room = ROOM;

  /* ---------- fitting ---------- */
  const px = (n) => Math.max(.5, n) * PX * unit;
  const fits = (text, n) => { ruler.style.fontSize = px(n) + 'px'; ruler.textContent = text + (text.endsWith('\n') || !text ? ' ' : ''); return ruler.offsetHeight <= room + 1; };
  function biggest(text) { // the size between the two handles at which everything fits
    let a = +least.value, b = +most.value; if (fits(text, b)) return b;
    for (let i = 0; i < 9; i++) { const c = (a + b) / 2; if (fits(text, c)) a = c; else b = c; } return a;
  }
  const WORDS = 'the quick letters go over here and then some more of them '.repeat(6); let limit = LIMIT;
  function measure2() { // how many letters fit at the smallest size. Only needed when a handle or the window moves, so the counter itself is instant
    if (fits(WORDS.slice(0, LIMIT), +least.value)) { limit = LIMIT; return; }
    let a = 0, b = LIMIT; while (b - a > 1) { const c = (a + b) >> 1; if (fits(WORDS.slice(0, c), +least.value)) a = c; else b = c; }
    limit = Math.max(1, Math.round(a * .95)); // a little spare, because long words leave gaps at the end of a line
  }
  function show() {
    const text = box.value, n = text.length, more = Math.max(0, limit - n), same = text.replace(/[\u2018\u2019]/g, "'") === NAME;
    count.textContent = limit < LIMIT ? `${more && fits(text + 'n', +least.value) ? more : 0} ${more === 1 ? 'letter' : 'letters'} left` : `${n}/${LIMIT}`; // not enough room for all 255: shows what is left instead
    box.style.fontSize = px(biggest(text)) + 'px'; box.style.height = 0; box.style.height = Math.max(box.scrollHeight, 1) + 'px';
    typer.classList.toggle('itself', same);
  }
  const shake = () => { count.classList.remove('full'); void count.offsetWidth; count.classList.add('full'); };
  box.addEventListener('beforeinput', () => { good = box.value; caret = box.selectionStart; });
  box.addEventListener('input', (e) => {
    const ok = (t) => t.length <= limit && fits(t, +least.value), now = box.value;
    if (!ok(now) && now.length > good.length) { // full
      const end = box.selectionStart, added = now.slice(caret, end); let a = 0, b = added.length, before = now.slice(0, caret), after = now.slice(end);
      while (a < b) { const c = (a + b + 1) >> 1; if (ok(before + added.slice(0, c) + after)) a = c; else b = c - 1; } // a long paste goes in as far as it fits
      if (!e.isComposing) { box.value = a ? before + added.slice(0, a) + after : good; box.selectionStart = box.selectionEnd = caret + a; } shake();
    }
    show();
  });
  box.addEventListener('compositionend', () => { if (box.value.length > limit || !fits(box.value, +least.value)) { box.value = good; shake(); } show(); });
  for (const n of ['keydown', 'keyup']) box.addEventListener(n, (e) => { if (e.key === 'Escape') return box.blur(); e.stopPropagation(); if (/^Page/.test(e.key)) e.preventDefault(); }); // space and the arrows belong to the text here, not to the page

  /* ---------- font size: two handles, always at least 1px apart ---------- */
  let hide = 0;
  function slide(which) {
    let a = +least.value, b = +most.value;
    if (which === least) { a = Math.min(a, b - 1); least.value = a; measure2(); while (a > 0 && (!fits(box.value, a) || box.value.length > limit)) { least.value = --a; measure2(); } } // stops where the text still fits
    if (which === most) { b = Math.max(b, a + 1); most.value = b; }
    const at = (n) => `calc(${n / 25} * (100% - 22 * var(--c)) + 11 * var(--c))`; between.style.left = at(a); between.style.right = `calc(100% - ${at(b)})`;
    if (which) { bubble.textContent = which.value + 'px'; bubble.style.left = at(+which.value); bubble.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => bubble.classList.remove('on'), 900); }
    show();
  }
  for (const r of [least, most]) { r.addEventListener('input', () => slide(r)); r.addEventListener('keydown', (e) => e.stopPropagation()); r.addEventListener('pointerdown', () => { least.style.zIndex = r === least ? 2 : 1; most.style.zIndex = r === most ? 2 : 1; }); }
  function size2() { const c = parseFloat(getComputedStyle(count).fontSize), portrait = innerWidth <= innerHeight; unit = portrait ? innerWidth / 400 : c / 8.4; room = ROOM * unit * (portrait ? 1.15 : 1); measure2(); slide(); }
  addEventListener('resize', size2); document.fonts?.ready.then(size2); size2();

  /* ---------- the color picker ---------- */
  const q = (s) => picker.querySelector(s), wheel = q('.wheel'), hueH = q('.hueH'), svH = q('.svH'), hexIn = q('.hex'), rgbIn = [...picker.querySelectorAll('.rgb input')], eye = q('.eye');
  let H = 0, S = 0, V = 0, tH = 0, tS = 0, tV = 0, hold2 = null, run = 0, last2 = 0, openedAt = 0;
  const hsv2rgb = (h, s, v) => { const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map((x) => Math.round(x * 255)); };
  const rgb2hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); let h = 0; if (d) h = 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4); return [h, mx ? d / mx : 0, mx]; };
  const toHex = (c) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join(''), fromHex = (t) => { const m = /^#?([0-9a-f]{6})$/i.exec(t.trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  function color(skip) {
    const c = hsv2rgb(H, S, V), h = toHex(c), a = H * Math.PI / 180; picker.style.setProperty('--hue', `hsl(${H} 100% 50%)`); picker.style.setProperty('--c', h);
    hueH.style.left = 110 + 100 * Math.sin(a) + 'px'; hueH.style.top = 110 - 100 * Math.cos(a) + 'px'; svH.style.left = 50 + S * 120 + 'px'; svH.style.top = 50 + (1 - V) * 120 + 'px';
    if (skip !== 'hex') hexIn.value = h; if (skip !== 'rgb') rgbIn.forEach((el, i) => { el.value = c[i]; }); box.style.setProperty('--ink', h); ink.style.background = h;
  }
  function flow(t) { // the handles and the color glide to where you point
    const k = 1 - Math.exp(-Math.min(48, t - last2 || 16) / 60), d = ((tH - H + 540) % 360) - 180; last2 = t; H = (H + d * k + 360) % 360; S += (tS - S) * k; V += (tV - V) * k;
    const done = Math.abs(d) < .06 && Math.abs(tS - S) < .0004 && Math.abs(tV - V) < .0004; if (done) { H = tH; S = tS; V = tV; } color(); run = done ? 0 : requestAnimationFrame(flow);
  }
  const go = () => { if (!run) { last2 = performance.now(); run = requestAnimationFrame(flow); } };
  function setRGB(c, skip) { const [h, s, v] = rgb2hsv(...c); if (skip) { H = tH = h; S = tS = s; V = tV = v; color(skip); } else { tH = s && v ? h : H; tS = s; tV = v; go(); } }
  function point(e) { const r = wheel.getBoundingClientRect(), x = (e.clientX - r.left) * 220 / r.width, y = (e.clientY - r.top) * 220 / r.height; hold2 ||= Math.hypot(x - 110, y - 110) >= 90 ? 'hue' : 'sv'; if (hold2 === 'hue') tH = (Math.atan2(x - 110, 110 - y) * 180 / Math.PI + 360) % 360; else { tS = clamp((x - 50) / 120); tV = 1 - clamp((y - 50) / 120); } go(); }
  wheel.addEventListener('pointerdown', (e) => { hold2 = null; wheel.setPointerCapture(e.pointerId); point(e); }); wheel.addEventListener('pointermove', (e) => { if (hold2) point(e); }); for (const n of ['pointerup', 'pointercancel']) wheel.addEventListener(n, () => { hold2 = null; });
  hexIn.addEventListener('input', () => { const c = fromHex(hexIn.value); if (c) setRGB(c, 'hex'); });
  for (const el of rgbIn) el.addEventListener('input', () => setRGB(rgbIn.map((x) => Math.max(0, Math.min(255, Math.round(+x.value || 0)))), 'rgb'));
  picker.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  for (const c of ['#282828', '#ffffff', '#ff3131', '#f76b15', '#f5d90a', '#30a46c', '#5170ff', '#8e4ec6', '#e93d82']) { const b = document.createElement('button'); b.type = 'button'; b.style.background = b.title = c; b.addEventListener('click', () => setRGB(fromHex(c))); q('.swatches').append(b); }
  if (window.EyeDropper) eye.addEventListener('click', () => new EyeDropper().open().then((r) => { const c = fromHex(r.sRGBHex); if (c) setRGB(c); }).catch(() => {})); else eye.hidden = true; // phones and some browsers have no eyedropper
  const shut2 = () => picker.classList.remove('show');
  ink.addEventListener('click', () => {
    if (picker.classList.contains('show')) return shut2();
    const r = ink.getBoundingClientRect(), w = picker.offsetWidth, h = picker.offsetHeight; picker.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; picker.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top - h - 10)) + 'px'; openedAt = scrollY; picker.classList.add('show');
  });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('#picker, #ink')) shut2(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') shut2(); }); addEventListener('scroll', () => { if (Math.abs(scrollY - openedAt) > 60) shut2(); }, { passive: true });
  setRGB([40, 40, 40], 'start'); // the Typer's own color
})();
