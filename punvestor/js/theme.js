/* Punvestor: every color in the app.
   One main color goes in, a full matching set comes out. Hue comes from the main color; lightness is fixed per
   element, so text stays readable whatever color is picked. Works in OKLCH, where equal lightness looks equal. */

/* [setting, name on the Appearance page, color in the original design, role when it follows the main color] */
const ELEMENTS = [
  ['Background', [['bg', 'Page', '#000000', 'bg'], ['panel', 'Main Panel', '#0f0f0f', 'panel']]],
  ['App Icon', [['iconBg', 'Icon Background', '#000000', 'main'], ['iconSign', 'Dollar Sign', '#ffffff', 'onMain']]],
  ['Text and Lines', [['title', 'Page Title', '#ffffff', 'ink'], ['label', 'Setting Names', '#ffffff', 'ink'], ['heading', 'Small Headings', '#ffffff', 'ink'], ['line', 'Divider Lines', '#1d1d1d', 'line']]],
  ['Search Bar', [['searchBar', 'Bar', '#1f1f1f', 'card'], ['searchBox', 'Box', '#0f0f0f', 'panel'], ['searchIcon', 'Icon', '#ffffff', 'ink'], ['searchText', 'Text', '#ffffff', 'ink'], ['searchHint', 'Hint', '#313131', 'hint']]],
  ['Cards', [['card', 'Card', '#1f1f1f', 'card'], ['cardOpen', 'Open Card', '#2c2c2c', 'open'], ['cardTray', 'Button Tray', '#1f1f1f', 'card'], ['cardName', 'Name', '#ffffff', 'ink'], ['cardValue', 'Value', '#ffffff', 'ink'], ['up', 'Going Up', '#c1ff72', 'up'], ['down', 'Going Down', '#ff3131', 'down']]],
  ['Insights', [['shape1', 'Top Shape', '#39243f', 'shape1'], ['shape2', 'Circles', '#2b1e44', 'shape2'], ['shape3', 'Bottom Shape', '#1e2544', 'shape3'], ['shape4', 'Far Circle', '#0c1c32', 'shape4'], ['chartTitle', 'Titles and Names', '#ffffff', 'ink'], ['chartCard', 'Graph Background', '#252525', 'card'], ['chartAxis', 'Graph Numbers', '#868686', 'dim'], ['chartGrid', 'Graph Lines', '#313131', 'open']]],
  ['Buttons', [['btn', 'Button', '#313131', 'btn'], ['btnText', 'Text and Icons', '#ffffff', 'ink'], ['btnBox', 'Number Box', '#1f1f1f', 'card']]],
  ['Textboxes', [['box', 'Box', '#1f1f1f', 'card'], ['boxText', 'Text', '#ffffff', 'ink'], ['boxHint', 'Hint', '#575757', 'dim'], ['colorRow', 'Color Rows', '#1f1f1f', 'card']]],
  ['Switches', [['switchOn', 'On', '#00bf63', 'accent'], ['switchOff', 'Off', '#1f1f1f', 'card'], ['switchKnob', 'Circle', '#ffffff', 'white']]],
  ['Theme Button', [['themeBase', 'Background', '#1f1f1f', 'card'], ['themeOn', 'Selected Side', '#545454', 'select'], ['themeIcon', 'Selected Icon', '#ffffff', 'ink'], ['themeIconOff', 'Other Icon', '#575757', 'dim']]],
  ['Sliders', [['sliderFill', 'Filled Part', '#5170ff', 'accent'], ['sliderTrack', 'Empty Part', '#272727', 'track'], ['sliderKnob', 'Circle', '#ffffff', 'white'], ['sliderText', 'Number', '#ffffff', 'ink']]],
  ['Lists', [['row', 'Row', '#1f1f1f', 'card'], ['rowText', 'Text', '#ffffff', 'ink'], ['arrow', 'Arrows', '#575757', 'dim']]],
  ['Item Lists', [['listFrame', 'Frame', '#1f1f1f', 'card'], ['listBox', 'Inside', '#0f0f0f', 'panel'], ['listItem', 'Item', '#181818', 'soft'], ['listPick', 'Selected Item', '#313131', 'btn'], ['listBtn', 'Buttons', '#2c2c2c', 'open'], ['listText', 'Text', '#ffffff', 'ink']]],
  ['Menu', [['menu', 'Background', '#1f1f1f', 'card'], ['menuText', 'Text and Icons', '#ffffff', 'ink'], ['menuHover', 'Highlighted Row', '#2a2a2a', 'open'], ['menuArrow', 'Arrow', '#575757', 'dim'], ['menuHandle', 'Drag Handle', '#4a4a4a', 'hint'], ['menuLine', 'Line', '#2a2a2a', 'open'], ['dust', 'Particles', '#ffffff', 'dust']]]
];
const EVERY = ELEMENTS.flatMap(g => g[1]);

/* ---------- color math ---------- */
const lin = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, unlin = (v) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const hexOf = (c) => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
function toLch(hex) {
  const [r, g, b] = rgbOf(hex).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
function lch(L, C, H) { // lowers the strength until the screen can show it
  for (let c = C; ; c -= .004) {
    const a = Math.max(0, c) * Math.cos(H), b = Math.max(0, c) * Math.sin(H), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const o = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (c <= 0 || o.every(v => v >= -.0005 && v <= 1.0005)) return hexOf(o.map(v => unlin(Math.max(0, v))));
  }
}
const bright = (h) => { const [r, g, b] = rgbOf(h).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [bright(a), bright(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const between = (a, b, p) => { const x = rgbOf(a), y = rgbOf(b); return hexOf(x.map((v, i) => v + (y[i] - v) * p)); };
const isHex = (h) => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h);

/* ---------- main color in, all roles out ---------- */
function rolesFor(main, light, strong) {
  const [L, C, H] = toLch(main || '#808080'), t = main ? Math.min(1, C / .13) : 0, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), o = (l, c) => lch(l, c * t, H);
  const r = light
    ? { bg: o(.985, .014), panel: o(.95, .026), card: o(.895, .045), open: o(.85, .062), btn: o(.8, .085), select: o(.74, .1), ink: o(.23, .06), dim: o(.53, .07), hint: o(.66, .05), line: o(.885, .035), track: o(.82, .05), up: '#22700a', down: '#c8102e' }
    : { bg: o(.125, .04), panel: o(.18, .045), card: o(.25, .058), open: o(.31, .07), btn: o(.36, .09), select: o(.46, .1), ink: o(.985, .012), dim: o(.52, .07), hint: o(.4, .055), line: o(.245, .045), track: o(.3, .055), up: '#c1ff72', down: '#ff5c5c' };
  if (strong) Object.assign(r, light
    ? { bg: '#ffffff', panel: '#ffffff', card: o(.93, .03), open: o(.88, .05), btn: o(.86, .06), select: o(.78, .08), ink: '#000000', dim: o(.4, .06), hint: o(.42, .05), line: o(.5, .05), track: o(.93, .03), up: '#14520a', down: '#a00020' }
    : { bg: '#000000', panel: '#000000', card: o(.2, .045), open: o(.27, .06), btn: o(.34, .08), select: o(.46, .1), ink: '#ffffff', dim: o(.84, .04), hint: o(.8, .04), line: o(.6, .05), track: o(.2, .04), up: '#c1ff72', down: '#ff9a9a' });
  r.soft = strong ? r.card : between(r.panel, r.card, .5); // an item on a panel, told apart from the frame around it
  const base = main || '#5170ff', [bl, bc, bh] = toLch(base); r.white = '#ffffff'; r.main = main || (light ? '#ffffff' : '#000000');
  r.accent = lch(strong ? light ? clamp(bl, .38, .48) : clamp(bl, .58, .64) : light ? clamp(bl, .45, .62) : clamp(bl, .55, .74), bc < .02 ? 0 : bc, bh);
  // the menu's pixels: white in dark mode, black in light mode, or the main color, kept clear of the background
  r.dust = !main || C < .02 ? (light ? '#000000' : '#ffffff') : lch(light ? Math.min(L, strong ? .45 : .62) : Math.max(L, strong ? .75 : .62), C, H);
  const paper = lch(.985, .012 * t, H), dark = lch(.2, .06 * t, H); r.onMain = contrast(r.main, paper) >= contrast(r.main, dark) ? paper : dark;
  // the shapes on Insights: the main color itself, in four strengths
  [[.29, .07], [.36, .095], [.255, .055], [.325, .085]].forEach(([l, c], i) => { r['shape' + (i + 1)] = lch(light ? 1.13 - l : l, c * t, H); });
  return r;
}
/* The main color in use. Until one is picked it is black or white, following the theme. Empty while revolving is off. */
const themeColor = (s) => s.mode === 'light' ? '#ffffff' : '#000000', // In Advance Coloring Mode the look it was turned on with stays underneath: base is that color, or 'auto' for black or white
  mainOf = (s) => s.adv ? (s.base === 'auto' ? themeColor(s) : s.base || '') : s.revolve ? s.main || themeColor(s) : '', mainShown = (s) => mainOf(s) || themeColor(s);
/* The original design is used as it was drawn while revolving is off. */
function paletteFor(s) {
  const main = mainOf(s), light = s.mode === 'light', original = !main && !light && !s.contrast, r = rolesFor(main, light, s.contrast), p = {};
  const own = (hex) => { if (!s.contrast) return hex; const [l, c, h] = toLch(hex); return lch(Math.min(l, light ? .48 : .6), c, h); }; // the design's own color, deep enough for white marks
  for (const [key, , design, role] of EVERY) {
    p[key] = original ? design : !main && /^(switchOn|sliderFill)/.test(key) ? own(design) : r[role];
    if (!main && !original && role.startsWith('shape')) { const [l, c, h] = toLch(design); p[key] = lch(light ? 1.13 - l : l, c, h); }
    if (s.blind && key === 'up') p[key] = light ? '#0050a8' : '#7cc0ff'; if (s.blind && key === 'down') p[key] = light ? '#8f3d00' : '#ffb35c';
    if (s.adv && isHex(s.over[key])) p[key] = s.over[key];
  }
  return p;
}

/* ---------- putting it on the page ---------- */
let shown = null, tween = 0;
const root = document.documentElement;
function put(p) { for (const k in p) if (!shown || shown[k] !== p[k]) root.style.setProperty('--' + k, p[k]); shown = p; }
/* smooth: glides every color to its new one, in the normal time, or a part of it such as .45. Without it colors follow at once, as while dragging in the picker. */
function applyTheme(s, smooth) {
  const to = paletteFor(s), from = shown; cancelAnimationFrame(tween); root.classList.add('coloring');
  root.style.colorScheme = s.mode;
  const end = () => { tween = requestAnimationFrame(() => { root.classList.remove('coloring'); drawIcon(to); }); };
  if (!smooth || !from || time() < 20) { put(to); return end(); }
  const t0 = performance.now(), lasts = time() * smooth, step = (t) => {
    const x = Math.min(1, Math.max(0, (t - t0) / lasts)), e = easeAt(x), p = {}; for (const k in to) p[k] = from[k] === to[k] ? to[k] : between(from[k], to[k], e);
    put(x < 1 ? p : to); if (x < 1) tween = requestAnimationFrame(step); else end();
  }; tween = requestAnimationFrame(step);
}
/* The browser tab icon and the bar around the page follow too. */
const sign = new Image(); sign.src = 'assets/logo-solid.png'; let iconDrawn = '';
function drawIcon(p) {
  document.querySelector('meta[name=theme-color]').content = p.bg;
  const key = p.iconBg + p.iconSign; if (key === iconDrawn) return;
  const draw = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64;
    x.drawImage(sign, 0, 0, 64, 64); x.globalCompositeOperation = 'source-in'; x.fillStyle = p.iconSign; x.fillRect(0, 0, 64, 64);
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = p.iconBg; x.beginPath(); x.roundRect(0, 0, 64, 64, 14); x.fill();
    const l = document.querySelector('link[rel=icon]'); l.removeAttribute('sizes'); l.type = 'image/png'; l.href = c.toDataURL(); iconDrawn = key;
  };
  sign.complete && sign.naturalWidth ? draw() : sign.addEventListener('load', draw, { once: true });
}
