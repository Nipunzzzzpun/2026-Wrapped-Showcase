/* Rolling credits, opened from the bottom of Settings.
   The fold at the top and bottom is Bend by Canvas UI (canvasui.dev), Copyright (c) 2026 David Haz. MIT + Commons Clause, the full text is in
   lib/canvas-ui-license.txt. Its shader, settings and movement are used unchanged. The original only works with an experimental Chrome setting,
   so here the credits are drawn into a picture first, which works on phones. */

/* What rolls by. h: title (15px), p: the text below it (25px), s: small detail (12px), logo: the wireframe dollar sign, app: an app's own logo. Sizes are for a 360 wide phone. */
const ROLL = () => [
  ['logo'], ['p', 'Punvestor'], ['s', 'All your investments in one place'],
  ['h', 'Graphics Design'], ['p', 'Pun'],
  ['h', 'Idea and Direction'], ['p', 'Pun'],
  ['h', 'Coding'], ['p', 'Claude by Anthropic'],
  ['h', 'Animations'], ['p', 'Claude'], ['s', 'Then 45% faster. Then 15% slower.'],
  ['h', 'Quality Control'], ['p', 'Pun'], ['s', 'Found every arrow that was not centered'],
  ['h', 'Bugs'], ['p', 'Claude'], ['s', 'Also the one who fixed them'],
  ['h', 'Starring'], ...CARDS.map(c => ['p', c.name]), ['s', 'All values are made up for testing'],
  ['h', 'Themes'], ...STARTERS.map(t => ['p', t.name]), ['s', 'The last one is by Claude. Sorry.'],
  ['h', 'Visual Effects'], ['p', 'Decrypt Reveal'], ['p', 'Bend'], ['s', 'Canvas UI by David Haz'], ['s', 'Menu particles after its Particle Select'],
  ['h', 'Color Picker'], ['p', 'Cueboard'],
  ['h', 'Fonts'], ['p', 'Montserrat'], ['p', 'Roboto Mono'], ['p', 'Major Mono Display'], ['s', 'SIL Open Font License'],
  ['h', 'Icons'], ['p', 'Material Symbols by Google'], ['s', 'Apache License 2.0'],
  ['h', 'Apps I Used'], ['app', 'claude'], ['app', 'canva'],
  ['h', 'Built With'], ['p', 'HTML, CSS and JavaScript'], ['s', 'No server, no account, nothing to pay'],
  ['h', 'Special Thanks'], ['p', 'You'], ['s', 'For watching the whole thing'],
  ['logo'], ['p', 'Made for Thailand'], ['s', '2026']
];
// every logo sits on the same black plate, so it stays right in every theme. wide: made to look equally big, because the logos have different shapes
const APPS = { claude: { name: 'Claude', file: 'assets/claude.png', wide: 16.4 }, canva: { name: 'Canva', file: 'assets/canva.png', wide: 13 } }, PLATE = [21, 6.6], LOGO = 17;
const ROLL_SPEED = 4.6, ROLL_LEAST = 36; // tenths of the drawing's units a second, and the fewest seconds it may take

const Credits = (() => {
const BEND = { direction: 'in', angle: 80, zone: 240, rounding: 150, fade: .2, blur: .3, momentum: .35, top: true, bottom: true, tilt: .5, tumble: .5, perspective: 700, ease: 240, smoothing: .1 };
const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main () {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uContent;
uniform float uZone;
uniform float uAngle;
uniform float uPersp;
uniform float uDir;
uniform float uTopAmt;
uniform float uBotAmt;
uniform float uMaxX;
uniform float uPxY;
uniform float uPxX;
uniform float uCover;
uniform vec3 uBg;
uniform float uTiltX;
uniform float uTiltY;
uniform float uPhi;
uniform float uRound;
uniform float uFade;
uniform float uBlur;
uniform vec2 uContentSize;

// the credits are one long picture, and this is the part of it on screen
uniform vec2 uSheet;
vec4 sheet (vec2 p, float lod) {
  float y = uSheet.x + p.y * uSheet.y;
  return y < 0.0 || y > 1.0 ? vec4(uBg, 1.0) : textureLod(uContent, vec2(p.x, y), lod);
}

vec4 depthBlur (vec2 uv, float lod, float radius) {
  float sampleLod = lod + max(log2(max(radius, 1.0)) - 1.5, 0.0);
  vec2 spread = radius * exp2(lod) / uContentSize;
  vec2 hi = vec2(uMaxX, 1.0);
  vec4 acc = vec4(0.0);
  float total = 0.0;
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + 0.5) / 12.0;
    float a = float(i) * 2.39996;
    vec2 offset = vec2(cos(a), sin(a)) * sqrt(t) * spread;
    float w = exp(-2.0 * t);
    acc += sheet( clamp(uv + offset, vec2(0.0), hi), sampleLod) * w;
    total += w;
  }
  return acc / total;
}

vec4 foldEdge (float sy, float amt) {
  float yf = 1.0 - uZone;
  if (amt < 1e-4) return vec4(sy, 0.0, 1.0, 0.0);
  float theta = min(uAngle * amt, 2.9);
  if (uRound < 1e-4) {
    float s = sin(theta) * uDir;
    float c = cos(theta);
    float denom = max(c * uPersp + s * (0.5 - sy), 1e-5);
    float tRaw = uPersp * (sy - yf) / denom;
    float t = clamp(tRaw, 0.0, uZone);
    float z = max(t * s, -0.85 * uPersp);
    float alpha = 1.0 - smoothstep(uZone, uZone + 2.0 * uPxY, tRaw);
    return vec4(yf + t, z, alpha, step(1e-6, t) * theta);
  }
  if (sy <= yf) return vec4(sy, 0.0, 1.0, 0.0);
  float R = min(uRound, uZone);
  float r = R / theta;
  float ca = cos(theta);
  float sa = sin(theta);
  float yA = r * sa;
  float zA = r * (1.0 - ca);
  float prevSy = yf;
  float prevZ = 0.0;
  float prevU = 0.0;
  float bestU = -1.0;
  float bestZ = 0.0;
  float maxSy = yf;
  float du = uZone / 40.0;
  for (int i = 1; i <= 40; i++) {
    float u = du * float(i);
    float Y;
    float Zm;
    if (u <= R) {
      float a = u / r;
      Y = r * sin(a);
      Zm = r * (1.0 - cos(a));
    } else {
      Y = yA + (u - R) * ca;
      Zm = zA + (u - R) * sa;
    }
    Y += yf;
    float Z = max(Zm * uDir, -0.85 * uPersp);
    float scr = 0.5 + (Y - 0.5) * uPersp / (uPersp + Z);
    if ((prevSy - sy) * (scr - sy) <= 0.0 && abs(scr - prevSy) > 1e-7) {
      float f = clamp((sy - prevSy) / (scr - prevSy), 0.0, 1.0);
      bestU = mix(prevU, u, f);
      bestZ = mix(prevZ, Z, f);
      if (uDir > 0.0) break;
    }
    maxSy = max(maxSy, scr);
    prevSy = scr;
    prevZ = Z;
    prevU = u;
  }
  if (bestU < 0.0) {
    float alpha = 1.0 - smoothstep(maxSy - uPxY, maxSy + uPxY, sy);
    return vec4(1.0, prevZ, alpha, theta);
  }
  return vec4(yf + bestU, bestZ, 1.0, bestU <= R ? bestU / r : theta);
}

vec2 tipPlane (float sy, float phi) {
  float s = sin(phi);
  float c = cos(phi);
  float denom = max(c * uPersp + s * (sy - 0.5), 1e-4);
  float t = uPersp * (1.0 - sy) / denom;
  return vec2(1.0 - t, t * s);
}

void main () {
  vec2 uv = vUv;
  float cx = uMaxX * 0.5;
  float zSum = 0.0;

  if (abs(uPhi) > 1e-4) {
    if (uPhi > 0.0) {
      vec2 r = tipPlane(uv.y, uPhi);
      uv.y = r.x;
      zSum += r.y;
    } else {
      vec2 r = tipPlane(1.0 - uv.y, -uPhi);
      uv.y = 1.0 - r.x;
      zSum += r.y;
    }
  }

  float zG = uTiltX * (uv.x - cx) + uTiltY * (uv.y - 0.5);
  zSum += zG;
  uv.y = 0.5 + (uv.y - 0.5) * (uPersp + zG) / uPersp;

  float inTop = step(1.0 - uZone, uv.y);
  float inBot = step(uv.y, uZone);

  vec4 top = foldEdge(uv.y, uTopAmt);
  vec4 bot = foldEdge(1.0 - uv.y, uBotAmt);
  float bend = inTop * top.w + inBot * bot.w;

  float srcY = uv.y;
  srcY = mix(srcY, top.x, inTop);
  srcY = mix(srcY, 1.0 - bot.x, inBot);

  zSum += inTop * top.y + inBot * bot.y;
  float alpha = mix(1.0, top.z, inTop) * mix(1.0, bot.z, inBot);

  float srcX = cx + (uv.x - cx) * (uPersp + zSum) / uPersp;

  alpha *= smoothstep(-2.0 * uPxX, 0.0, srcX);
  alpha *= 1.0 - smoothstep(uMaxX, uMaxX + 2.0 * uPxX, srcX);
  alpha *= smoothstep(-2.0 * uPxY, 0.0, srcY);
  alpha *= 1.0 - smoothstep(1.0, 1.0 + 2.0 * uPxY, srcY);

  vec2 p = vec2(
    clamp(srcX, 0.0005, uMaxX - 0.0005),
    clamp(srcY, 0.0005, 0.9995)
  );
  vec2 suv = vec2(p.x, 1.0 - p.y);
  vec2 gx = dFdx(suv) * uContentSize;
  vec2 gy = dFdy(suv) * uContentSize;
  float lod = max(0.0, log2(max(length(gx), length(gy))));
  float blurDepth = clamp(bend / max(uAngle, 0.01), 0.0, 1.0);
  float blurRadius = uBlur * 24.0 * pow(smoothstep(0.0, 1.0, blurDepth), 1.5);
  vec4 base = blurRadius > 0.01 ? depthBlur(suv, lod, blurRadius) : sheet( suv, lod);

  vec3 color = base.rgb;
  if (bend > 1e-4) {
    float depth = clamp(bend / max(uAngle, 0.01), 0.0, 1.0);
    color = mix(color, uBg, uFade * 0.9 * depth * depth);
  }
  outColor = vec4(mix(uBg, clamp(color, 0.0, 1.0), alpha * base.a), uCover);
}`;

  for (const a of Object.values(APPS)) a.img = new Image(); const lines3d = new Image(); let box = null, stop = null, row = null;
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const color = (hex) => /^#/.test(hex) ? rgbOf(hex) : [0, 0, 0];

  /* Draws everything into one long picture. Gives the picture, its height on screen, and how many pixels it has for each one on screen. */
  function paint(W, H, most) {
    const u = parseFloat(getComputedStyle(document.documentElement).fontSize), fs = S.textSize / 100, x = document.createElement('canvas').getContext('2d'), kinds = { h: [1.5, 400, .92, 5.6], p: [2.5, 600, 1, .5], s: [1.2, 500, .72, .9] }, lines = []; let y = H * .72;
    const font = (k) => `${kinds[k][1]} ${kinds[k][0] * u * fs}px Montserrat, sans-serif`, wide = Math.min(W - 4 * u, 31 * u);
    ROLL().forEach(([k, text], i) => {
      if (k === 'logo') { y += i ? 9 * u : 0; lines.push({ k, y, w: LOGO * u, h: LOGO * u }); y += LOGO * u; return; }
      if (k === 'app') { y += 1.2 * u; lines.push({ k, y, w: PLATE[0] * u, h: PLATE[1] * u, app: APPS[text] }); y += PLATE[1] * u; return; }
      const size = kinds[k][0] * u * fs; y += kinds[k][3] * u; x.font = font(k); let line = '';
      const add = () => { y += size * 1.22; lines.push({ k, y: y - size * .3, text: line }); };
      for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (line && x.measureText(t).width > wide) { add(); line = w; } else line = t; } add();
    });
    const last = lines.findLast ? lines.findLast(l => l.k === 'logo') : [...lines].reverse().find(l => l.k === 'logo'), T = Math.ceil((last.y + y) / 2 + H / 2); // it ends with the last lines in the middle of the screen
    const k = Math.min(devicePixelRatio || 1, 2, most / T, most / W, Math.sqrt(16e6 / (W * T))), c = x.canvas; c.width = Math.floor(W * k); c.height = Math.floor(T * k); x.scale(c.width / W, c.height / T); x.fillStyle = css('--panel'); x.fillRect(0, 0, W, T); x.textAlign = 'center';
    for (const l of lines) {
      if (l.k === 'logo') { const t = document.createElement('canvas'), z = t.getContext('2d'); const n = t.width = t.height = Math.round(l.w * k); if (lines3d.naturalWidth) { z.imageSmoothingQuality = 'high'; z.drawImage(lines3d, 0, 0, n, n); z.globalCompositeOperation = 'source-in'; z.fillStyle = css('--title'); z.fillRect(0, 0, n, n); x.drawImage(t, W / 2 - l.w / 2, l.y, l.w, l.h); } continue; }
      if (l.k === 'app') {
        x.fillStyle = '#000'; x.beginPath(); x.roundRect ? x.roundRect(W / 2 - l.w / 2, l.y, l.w, l.h, 1.6 * u) : x.rect(W / 2 - l.w / 2, l.y, l.w, l.h); x.fill();
        const i = l.app.img, w = l.app.wide * u, h = w * i.naturalHeight / i.naturalWidth; if (i.naturalWidth) x.drawImage(i, W / 2 - w / 2, l.y + l.h / 2 - h / 2, w, h); continue; }
      x.font = font(l.k); x.fillStyle = css(l.k === 'h' ? '--title' : '--label'); x.globalAlpha = S.contrast ? 1 : kinds[l.k][2]; x.fillText(l.text, W / 2, l.y); x.globalAlpha = 1;
    }
    return { c, T, k, u };
  }

  function machine(canvas) { // the graphics side of Bend. Nothing comes back when the device can't do it
    const gl = canvas.getContext('webgl2', { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: false }); if (!gl) return null;
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('Bend is off:', gl.getProgramInfoLog(p)); return null; }
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { gl, u, most: Math.min(8192, gl.getParameter(gl.MAX_TEXTURE_SIZE)) };
  }

  function start() {
    const quiet = time() < 20, view = document.createElement('canvas'), m = quiet ? null : machine(view); let W = 0, H = 0, pic, pos = 0, max = 0, frame = 0, last = 0, sharp = 2, late = 0, held = null, dead = false;
    view.setAttribute('aria-hidden', 'true'); let plain = null; if (m) box.prepend(view); else { plain = document.createElement('div'); plain.className = 'plain'; plain.tabIndex = 0; plain.setAttribute('aria-label', 'Credits'); box.prepend(plain); }
    const s = { top: 0, topV: 0, bottom: 0, bottomV: 0, speed: 0, over: 0, phi: 0, tx: 0, ty: 0, txTo: 0, tyTo: 0 };
    function size() {
      const was = max ? pos / max : 0; W = box.clientWidth; H = box.clientHeight; pic = paint(W, H, m ? m.most : 8192); max = Math.max(1, pic.T - H); pos = was * max;
      if (!m) { pic.c.style.cssText = `display:block;width:${W}px;height:${pic.T}px`; plain.replaceChildren(pic.c); plain.scrollTop = pos; return; }
      const k = Math.min(devicePixelRatio || 1, sharp); view.width = Math.round(W * k); view.height = Math.round(H * k); m.gl.texImage2D(m.gl.TEXTURE_2D, 0, m.gl.RGBA, m.gl.RGBA, m.gl.UNSIGNED_BYTE, pic.c); m.gl.generateMipmap(m.gl.TEXTURE_2D);
    }
    function render() {
      const { gl, u } = m, f = (n, ...v) => gl[`uniform${v.length}f`](u[n], ...v), zone = Math.min(BEND.zone / H, .49);
      f('uZone', zone); f('uAngle', BEND.angle * Math.PI / 180); f('uPersp', BEND.perspective / H); f('uDir', BEND.direction === 'in' ? -1 : 1); f('uTopAmt', s.top); f('uBotAmt', s.bottom); f('uMaxX', 1); f('uPxY', 1.5 / H); f('uPxX', 1.5 / W); f('uCover', 1); f('uBg', ...color(css('--panel')));
      f('uTiltX', s.tx); f('uTiltY', s.ty); f('uPhi', s.phi); f('uRound', Math.min(BEND.rounding / H, zone)); f('uFade', BEND.fade); f('uBlur', BEND.blur); f('uContentSize', pic.c.width, H * pic.k); f('uSheet', pos / pic.T, H / pic.T); gl.viewport(0, 0, view.width, view.height); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const ramp = (v) => { const x = clamp(v / BEND.ease, 0, 1); return x * x * (3 - 2 * x); };
    function step(now) {
      frame = 0; if (dead || document.hidden) return; const real = Math.max(.001, (now - last) / 1000), d = Math.min(real, 1 / 20), was = pos; last = now;
      const pace = Math.min(ROLL_SPEED * pic.u, max / ROLL_LEAST); if (!held && !quiet && pos < max) pos = Math.min(max, pos + pace * Math.min(real, .5)); // rolls by itself, and waits while a finger is on it
      if (!m) { if (pos !== was) plain.scrollTop = pos; if (!quiet && pos < max) frame = requestAnimationFrame(step); return; }
      if (real > .03 && ++late === 12 && sharp > 1) { sharp = 1; size(); } // a phone that can't keep up gets a less sharp picture
      // the movement of Bend: how far each edge is folded, the push from fast scrolling, tipping past the ends, and leaning to the finger
      s.speed *= Math.exp(-d / .12); if (Math.abs(s.speed) < 5) s.speed = 0; const push = 1 + BEND.momentum * Math.min(Math.abs(s.speed) / 2500, 1) * .6, topTo = ramp(pos) * push, bottomTo = ramp(max - pos) * push, w = 1.8 / BEND.smoothing, n = Math.max(1, Math.ceil(d * 240)), dt = d / n;
      for (let i = 0; i < n; i++) { s.topV += (w * w * (topTo - s.top) - 2 * w * s.topV) * dt; s.top += s.topV * dt; s.bottomV += (w * w * (bottomTo - s.bottom) - 2 * w * s.bottomV) * dt; s.bottom += s.bottomV * dt; }
      s.over *= Math.exp(-d / .22); if (Math.abs(s.over) < .5) s.over = 0; s.phi += (Math.tanh(s.over / 500) * .4 * BEND.tumble - s.phi) * Math.min(d / .09, 1); const lean = Math.min(d / .15, 1); s.tx += (s.txTo - s.tx) * lean; s.ty += (s.tyTo - s.ty) * lean;
      render();
      const calm = pos >= max && !held && !s.over && !s.speed && Math.abs(s.phi) < 1e-4 && Math.abs(topTo - s.top) + Math.abs(bottomTo - s.bottom) < .001 && Math.abs(s.txTo - s.tx) + Math.abs(s.tyTo - s.ty) < 1e-4; if (!calm) frame = requestAnimationFrame(step);
    }
    const wake = () => { if (!frame && !dead) { last = performance.now() - 16; frame = requestAnimationFrame(step); } };
    const by = (d, dt) => { const to = pos + d; if (to < 0 || to > max) s.over = clamp(s.over + d, -900, 900); pos = clamp(to, 0, max); if (dt) s.speed += (d / Math.max(dt / 1000, 1 / 240) - s.speed) * .5; wake(); };
    const on = [[box, 'pointerdown', (e) => { if (e.target.closest('button')) return; held = { id: e.pointerId, y: e.clientY, t: e.timeStamp }; wake(); }],
      [window, 'pointermove', (e) => { if (m) { s.txTo = -(e.clientX / W - .5) * BEND.tilt * .14; s.tyTo = -(.5 - e.clientY / H) * BEND.tilt * .14; } if (held?.id === e.pointerId && m) { by(held.y - e.clientY, e.timeStamp - held.t); held.y = e.clientY; held.t = e.timeStamp; } else if (m) wake(); }],
      ...['pointerup', 'pointercancel'].map(n => [window, n, (e) => { if (held?.id === e.pointerId) { held = null; if (e.pointerType !== 'mouse') s.txTo = s.tyTo = 0; wake(); } }]),
      [box, 'wheel', (e) => { if (m) by(e.deltaY * (e.deltaMode ? 16 : 1), 16); }], [window, 'resize', () => { size(); wake(); }], [document, 'visibilitychange', wake],
      [document, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (m && /^(Arrow(Up|Down)|Page(Up|Down))$/.test(e.key)) { e.preventDefault(); by((/Up$/.test(e.key) ? -1 : 1) * (e.key[0] === 'P' ? H * .6 : 60), 60); } }]];
    if (plain) on.push([plain, 'scroll', () => { if (Math.abs(plain.scrollTop - pos) > 2) pos = plain.scrollTop; }]);
    for (const [el, n, f] of on) el.addEventListener(n, f, n === 'wheel' ? { passive: true } : undefined);
    size(); if (m) render(); wake(); const again = () => { if (!dead) { size(); wake(); } }; for (const i of [...Object.values(APPS).map(a => a.img), lines3d]) if (!i.complete || !i.naturalWidth) i.addEventListener('load', again, { once: true }); document.fonts && Promise.all([400, 500, 600].map(w => document.fonts.load(`${w} 20px Montserrat`))).then(again);
    return { state: () => ({ pos, max, seconds: max / Math.min(ROLL_SPEED * pic.u, max / ROLL_LEAST), bend: !!m, ...s }), jump(p) { pos = p; wake(); }, end() { dead = true; cancelAnimationFrame(frame); for (const [el, n, f] of on) el.removeEventListener(n, f); m?.gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
  }

  /* It opens out of its row and closes back into it. */
  const from = () => { const r = row?.isConnected ? row.getBoundingClientRect() : { top: innerHeight / 2, bottom: innerHeight / 2, left: innerWidth / 2, right: innerWidth / 2, height: 0 }; return `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round ${r.height / 2}px)`; };
  const others = (off) => { for (const id of ['app', 'menu']) document.getElementById(id).inert = off; };
  function open(button) {
    if (box) return; row = button; for (const a of Object.values(APPS)) if (!a.img.src) a.img.src = a.file; lines3d.src ||= 'assets/logo-lines.png'; closePicker(); box = document.createElement('div'); box.id = 'credits'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Credits');
    const names = ROLL().map(([k, t]) => k === 'h' ? `<h2>${safe(t)}</h2>` : k === 'app' ? `<p>${APPS[t].name}</p>` : t ? `<p>${safe(t)}</p>` : '').join(''); box.innerHTML = `<button class="leave" aria-label="Close credits">${icon('close')}</button><div class="sr">${names}</div>`;
    document.body.append(box); others(true); stop = start(); $('.leave', box).onclick = close; $('.leave', box).focus({ preventScroll: true }); announce('Credits');
    const b = box; run(b, [{ clipPath: from(), opacity: 0 }, { opacity: 1, offset: .15 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }], { duration: time() * 1.6 }).finished.then(() => b.getAnimations().forEach(a => a.effect.target === b && a.cancel())).catch(() => {});
  }
  function close(now) {
    if (!box) return; const b = box, s = stop; box = stop = null; others(false); b.inert = true; row?.isConnected && row.focus({ preventScroll: true }); const gone = () => { s.end(); b.remove(); }; if (now === true) return gone();
    run(b, [{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }, { opacity: 1, offset: .85 }, { clipPath: from(), opacity: 0 }], { duration: time() * 1.6 }).finished.catch(() => {}).then(gone);
  }
  addEventListener('hashchange', () => close(true));
  return { open, close, state: () => stop?.state(), jump: (p) => stop?.jump(p) };
})();
