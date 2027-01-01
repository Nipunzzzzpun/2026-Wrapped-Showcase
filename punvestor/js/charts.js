/* Punvestor: the charts on Insights. Drawn here with no chart library. They use the stocks on Overview and their own colors. */
const amount = (c) => parseFloat(c.value.replace(/,/g, '')) || 0, moved = (c) => parseFloat(c.change) || 0;
const trending = () => [...CARDS].sort((a, b) => moved(b) - moved(a))[0]; // the stock that went up the most
function shares() { // biggest first, clockwise from the top
  const all = CARDS.map(c => ({ ...c, part: amount(c) })).sort((a, b) => b.part - a.part), sum = all.reduce((n, c) => n + c.part, 0) || 1; let from = 0;
  return all.map(c => { const s = { ...c, part: c.part / sum, from }; from += s.part; return s; });
}
const percent = (x) => `${+(x * 100).toFixed(1)}%`;

function pieHTML() {
  const R = 98.9, all = shares(), on = (t, r = R) => [100 + r * Math.sin(t * 2 * Math.PI), 100 - r * Math.cos(t * 2 * Math.PI)].map(n => n.toFixed(2)).join(' ');
  const slice = (s) => s.part > .9999 ? `<circle cx="100" cy="100" r="${R}"` : `<path d="M100 100L${on(s.from)}A${R} ${R} 0 ${s.part > .5 ? 1 : 0} 1 ${on(s.from + s.part)}Z"`;
  return `<section class="pie"><div class="pietop"><h2>Percent of Investment</h2><div class="legend">${all.map(s => `<button data-slice="${s.id}"><i style="background:${s.color}"></i>${safe(s.name)}<span class="sr">, ${percent(s.part)}</span></button>`).join('')}</div></div>
    <div class="round"><svg viewBox="0 0 200 200" aria-hidden="true"><mask id="sweep"><circle cx="100" cy="100" r="50" fill="none" stroke="#fff" stroke-width="101" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 100 100)"/></mask><g>${all.map(s => `${slice(s)} data-slice="${s.id}" fill="${s.color}"/>`).join('')}</g></svg><span class="tip" aria-hidden="true"></span></div></section>`;
}

/* a smooth line through every point that never goes higher or lower than the points themselves */
function curve(p) {
  const n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return `M${p[0].join(' ')}` + p.slice(1).map((q, i) => { const h = (q[0] - p[i][0]) / 3; return `C${[p[i][0] + h, p[i][1] + m[i] * h, q[0] - h, q[1] - m[i + 1] * h, ...q].map(v => v.toFixed(2)).join(' ')}`; }).join('');
}
const LINE = { w: 248, h: 139, left: 36, right: 224, top: 21.5, bottom: 107, first: 43.5, last: 215.5 }; // the drawing's own units, 10 to a rem
function linePoints(data) {
  const most = Math.max(...data.map(d => d[1]), 1), raw = most / 4, ten = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(k => k * ten >= raw) * ten, top = step * 4;
  return { step, top, pts: data.map(([, v], i) => [LINE.first + (LINE.last - LINE.first) * i / Math.max(1, data.length - 1), LINE.bottom - (LINE.bottom - LINE.top) * v / top]) };
}
function trendHTML(c) {
  const { step, pts } = linePoints(TREND), L = LINE, show = (v) => S.hide ? '••' : +v.toFixed(2);
  return `<section class="trend"><h2>Your Trending Stock</h2><div class="plot" style="--mark:${c.color}" role="img" aria-label="${safe(c.name)}. ${S.hide ? 'Amounts are hidden' : TREND.map(([y, v]) => `${y}: ${v}`).join(', ')}">
    <svg viewBox="0 0 ${L.w} ${L.h}"><clipPath id="drawn"><rect x="0" y="0" width="${L.w}" height="${L.h}"/></clipPath>
      ${[0, 1, 2, 3, 4].map(i => { const y = L.bottom - (L.bottom - L.top) * i / 4; return `<path class="grid" d="M${L.left} ${y}H${L.right}"/><text x="28" y="${y}" text-anchor="end" dominant-baseline="central">${show(step * i)}</text>`; }).join('')}
      ${TREND.map(([y], i) => `<text x="${pts[i][0]}" y="123" text-anchor="middle" dominant-baseline="central">${y}</text>`).join('')}
      <path class="stroke" clip-path="url(#drawn)" d="${curve(pts)}"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.1"/>`).join('')}</svg><span class="tip" aria-hidden="true"></span></div></section>`;
}
/* the stock that earned the most: what it is worth now, minus what it was worth before its last change */
const earned = (c) => amount(c) - amount(c) / (1 + moved(c) / 100), best = () => [...CARDS].sort((a, b) => earned(b) - earned(a))[0];
const guessHTML = (c) => `<section class="guess"><h2>Guess who got you the most money!</h2><button class="card face" data-decrypt="${safe(c.name)}, ${c.change}" aria-expanded="false" aria-label="Hidden. Tap to decode">${faceHTML(c)}</button></section>`;
const chartsHTML = () => `<div class="charts">${pieHTML()}${trendHTML(trending())}${guessHTML(best())}</div>`;

/* ---------- drawing them in, and showing values ---------- */
const whenEased = (e) => { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; easeAt(m) < e ? a = m : b = m; } return a; };
function startCharts(page) {
  const round = $('.round', page), plot = $('.plot', page), slow = () => time() * 3.2, wipe = $('#sweep circle', page), group = $('.round g', page), rect = $('#drawn rect', page), dots = $$('.plot circle', page);
  const draw = {
    pie() { group.setAttribute('mask', 'url(#sweep)'); run(wipe, [{ strokeDasharray: '0 100' }, { strokeDasharray: '100 100' }], { duration: slow() }).finished.then(() => group.removeAttribute('mask')).catch(() => {}); round.style.opacity = ''; },
    line() { run(rect, [{ width: 0 }, { width: LINE.w + 'px' }], { duration: slow() }); dots.forEach(d => run(d, [{ scale: 0 }, { scale: 1 }], { delay: slow() * whenEased(d.cx.baseVal.value / LINE.w) - time() * .3, duration: time() })); plot.classList.remove('wait'); }
  };
  if (time() > 20) { // each draws itself the first time it is on screen
    round.style.opacity = 0; plot.classList.add('wait');
    const see = new IntersectionObserver((all) => all.forEach(x => { if (!x.isIntersecting) return; see.unobserve(x.target); setTimeout(() => draw[x.target === round ? 'pie' : 'line'](), x.target === round ? time() * .5 : 0); }), { root: page, threshold: .3 });
    see.observe(round); see.observe(plot);
  }
  // point at or tap a slice or its name, and the others step back
  const pie = $('.pie', page), all = shares(); let pinned = null;
  const slice = (id) => {
    const s = all.find(x => x.id === id), tip = $('.tip', round); pie.classList.toggle('picking', !!s); $$('[data-slice]', pie).forEach(x => x.classList.toggle('on', x.dataset.slice === id)); tip.classList.toggle('show', !!s); if (!s) return;
    const t = (s.from + s.part / 2) * 2 * Math.PI, r = s.part > .9999 ? 0 : 31; tip.textContent = `${s.name} ${percent(s.part)}`; tip.style.left = 50 + r * Math.sin(t) + '%'; tip.style.top = 50 - r * Math.cos(t) + '%';
  };
  const idOf = (e) => e.target.closest?.('[data-slice]')?.dataset.slice || null;
  pie.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') slice(idOf(e) || pinned); }); pie.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') slice(pinned); });
  page.addEventListener('click', (e) => { const id = pie.contains(e.target) ? idOf(e) : null; pinned = id === pinned ? null : id; slice(pinned); });
  // the closest point of the line
  const { pts } = linePoints(TREND), tip = $('.tip', plot);
  const near = (e) => { const r = plot.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LINE.w, i = pts.reduce((b, p, k) => Math.abs(p[0] - x) < Math.abs(pts[b][0] - x) ? k : b, 0); dots.forEach((d, k) => d.classList.toggle('on', k === i)); tip.textContent = `${TREND[i][0]}: ${S.hide ? '••' : TREND[i][1]}`; tip.style.left = pts[i][0] / LINE.w * 100 + '%'; tip.style.top = `calc(${pts[i][1] / LINE.h * 100}% - 1.7rem)`; tip.classList.add('show'); };
  const leave = () => { dots.forEach(d => d.classList.remove('on')); tip.classList.remove('show'); };
  plot.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') near(e); }); plot.addEventListener('click', near); plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave(); });
  page.addEventListener('pointerdown', (e) => { if (!plot.contains(e.target)) leave(); });
}
