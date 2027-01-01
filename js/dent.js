/* The dent: a piece of the page, in the shape of an arrow, that moves away from you. With a mouse it is invisible until you come closer,
   and the closer you are, the deeper it goes. On touch screens it opens like a ripple from your finger and stays open until you let go */
(() => {
  const SHAPE = 'M11.48,14.48L7.85,10.85q-0.08-0.08-0.11-0.16T7.7,10.5q0-0.2 0.14-0.35T8.2,10h7.6q0.23,0 0.36,0.15T16.3,10.5q0,0.05-0.15,0.35l-3.63,3.63q-0.13,0.13-0.25,0.18T12,14.7t-0.27-0.05t-0.25-0.18Z';
  const LAYERS = 18, FAR = .34, REACH = 2.1; // FAR: how much smaller the bottom gets, so how deep it looks. REACH: from how far the mouse is felt, in widths of the shape
  const svg = $('dent'), cx = 12, cy = 12.1, mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ');
  svg.innerHTML = `<defs><clipPath id="dentEdge"><path d="${SHAPE}"/></clipPath><clipPath id="dentDrop"><circle cx="12" cy="12" r="20"/></clipPath><filter id="dentSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".22"/></filter></defs>
    <g clip-path="url(#dentDrop)"><g clip-path="url(#dentEdge)">${`<path d="${SHAPE}"/>`.repeat(LAYERS)}<path class="shade" fill-rule="evenodd" d="M-8-8H32V32H-8Z${SHAPE}" filter="url(#dentSoft)"/></g></g><circle class="wave" r="1"/><circle class="wave" r="1"/>`;
  const layers = [...svg.querySelectorAll('g g path:not(.shade)')], shade = svg.querySelector('.shade'), drop = svg.querySelector('#dentDrop circle'), body = svg.querySelector('g'), waves = [...svg.querySelectorAll('.wave')];
  let depth = 0, want = 0, mx = 0, my = 0, sx = 0, sy = 0, mouse = null, held = false, open2 = 1, from = [12, 12], seen = false, last = 0, drawn = '', pressed = -9;
  const smooth = (t) => t * t * (3 - 2 * t);
  function draw(now) {
    if (!seen) { last = 0; return; }
    requestAnimationFrame(draw); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (touch.matches) { want = held ? 1 : .1; sx += (0 - sx) * .1; sy += (0 - sy) * .1; }
    else if (mouse) { // the nearer, the deeper. The bottom slides the other way, like looking into a real hole
      const r = svg.getBoundingClientRect(), x = (mouse[0] - r.left - r.width / 2) / r.width, y = (mouse[1] - r.top - r.height / 2) / r.width; want = smooth(clamp(1 - Math.hypot(x, y) / REACH)); mx = Math.max(-1, Math.min(1, x)); my = Math.max(-1, Math.min(1, y));
      sx += (mx - sx) * (1 - Math.exp(-dt / .14)); sy += (my - sy) * (1 - Math.exp(-dt / .14));
    } else want = 0;
    depth += (want - depth) * (1 - Math.exp(-dt / (touch.matches ? .11 : .16))); if (Math.abs(want - depth) < .0005) depth = want;
    if (touch.matches) { open2 += (held || depth > .12 ? 1 - open2 : 0) * (1 - Math.exp(-dt / .17)); } else open2 = 1;
    const age = now / 1000 - pressed, key = [depth, sx, sy, open2].map((v) => v.toFixed(3)).join() + (age < 1.6 ? age : ''); if (key === drawn) return; drawn = key;
    body.style.opacity = clamp(depth * 9); // at 0 there is nothing at all to see
    layers.forEach((el, i) => {
      const t = i / (LAYERS - 1), k = 1 - FAR * depth * t, dx = -sx * depth * t * .62, dy = (-sy * .5 + .1) * depth * t; el.setAttribute('transform', `translate(${(cx * (1 - k) + dx).toFixed(3)} ${(cy * (1 - k) + dy).toFixed(3)}) scale(${k.toFixed(4)})`);
      el.style.fill = i === LAYERS - 1 ? `rgb(${mix([255, 255, 255], [226, 232, 246], depth)})` : `rgb(${mix([236, 240, 250], [146, 160, 196], Math.pow(t, .7) * (.35 + .65 * depth))})`; // walls get darker on the way down
    });
    shade.setAttribute('transform', `translate(${(.1 * depth - sx * .1 * depth).toFixed(3)} ${(.32 * depth).toFixed(3)})`); shade.style.fill = `rgb(28 38 84 / ${(.42 * depth).toFixed(3)})`;
    drop.setAttribute('cx', from[0]); drop.setAttribute('cy', from[1]); drop.setAttribute('r', touch.matches && held ? .4 + 11 * open2 : 20);
    waves.forEach((w, i) => { const t = (age - i * .16) / .95; w.style.opacity = t > 0 && t < 1 ? (1 - t) * .9 : 0; if (t > 0 && t < 1) { w.setAttribute('cx', from[0]); w.setAttribute('cy', from[1]); w.setAttribute('r', .5 + 6.2 * (1 - (1 - t) ** 3)); } });
  }
  new IntersectionObserver((l) => { const now = l.at(-1).isIntersecting; if (now && !seen) requestAnimationFrame(draw); seen = now; }, { rootMargin: '120px' }).observe(svg);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; }, { passive: true }); document.addEventListener('mouseleave', () => { mouse = null; });
  svg.addEventListener('pointerdown', (e) => {
    if (!touch.matches) return; const r = svg.getBoundingClientRect(); from = [(7 + (e.clientX - r.left) / r.width * 10).toFixed(2), (9.3 + (e.clientY - r.top) / r.height * 6.1).toFixed(2)];
    held = true; open2 = 0; pressed = performance.now() / 1000;
  });
  const letGo = () => { if (held) { held = false; pressed = performance.now() / 1000; } }; for (const n of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur']) addEventListener(n, letGo);
})();
