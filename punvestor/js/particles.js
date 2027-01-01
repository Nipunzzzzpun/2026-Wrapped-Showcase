/* Punvestor: the bottom menu builds itself out of pixels, and dissolves back into the button.
   Written for this menu, after the idea of "Particle Select" by Canvas UI (canvasui.dev, MIT + Commons Clause).
   Every pixel's flight is worked out on the graphics chip (WebGL2). Where that is missing or too slow, the menu opens the normal way. */
const Particles = (() => {
  const TIME = 640, CELL = 4; // milliseconds at normal speed, and the pixel size on the drawing
  const VS = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform vec4 uSheet, uPill; uniform vec3 uInk, uBack; uniform float uCell, uP, uTime, uUnit; uniform int uCols;
out vec4 vCol; out vec2 vUv; out float vMix;
float rnd(uint n) { n = (n ^ 61u) ^ (n >> 16); n *= 9u; n ^= n >> 4; n *= 0x27d4eb2du; n ^= n >> 15; return float(n & 0xffffffu) / 16777216.0; }
void main() {
  vec2 cell = vec2(gl_InstanceID % uCols, gl_InstanceID / uCols), home = uSheet.xy + (cell + 0.5) * uCell, corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  uint n = uint(gl_InstanceID) * 4u; float a = rnd(n), b = rnd(n + 1u), c = rnd(n + 2u), d = rnd(n + 3u);
  float down = clamp((home.y - uSheet.y) / uSheet.w, 0.0, 1.0);
  float s = clamp((uP - 0.42 * (0.62 * (1.0 - down) + 0.38 * a)) / 0.58, 0.0, 1.0);    // rows close to the button land first
  vec2 from = vec2(uPill.x + uPill.z * (0.06 + 0.88 * b), uPill.y + uPill.w * 0.4);
  float arc = sin(3.14159 * s), side = (home.x - uSheet.x) / uSheet.z * 2.0 - 1.0;
  vec2 p = vec2(mix(from.x, home.x, 1.0 - pow(1.0 - s, 2.2)), mix(from.y, home.y, 1.0 - pow(1.0 - s, 3.0)));
  p += arc * uUnit * vec2(side * (12.0 + 26.0 * c), -18.0 * d);                          // the cloud billows out and up
  p += arc * uUnit * 9.0 * vec2(sin(uTime * 2.3 + home.y * 0.045 + c * 6.0), cos(uTime * 1.9 + home.x * 0.05 + d * 6.0));
  p = uSheet.xy + (floor((p - uSheet.xy) / uCell) + 0.5) * uCell;                       // stays on the pixel grid
  vCol = vec4(mix(uBack, uInk, 0.5 + 0.5 * d), smoothstep(0.0, 0.07, s)); vMix = smoothstep(0.62, 1.0, s); // a few shades, so the cloud has depth
  vUv = (cell + corner) * uCell / uSheet.zw;
  vec2 q = (p + (corner - 0.5) * (s > 0.0 ? uCell : 0.0)) / uRes * 2.0 - 1.0; gl_Position = vec4(q.x, -q.y, 0.0, 1.0);
}`;
  const FS = `#version 300 es
precision highp float; uniform sampler2D uMenu; in vec4 vCol; in vec2 vUv; in float vMix; out vec4 o;
void main() { vec4 t = vUv.x > 1.0 || vUv.y > 1.0 ? vec4(0.0) : texture(uMenu, vUv); o = mix(vec4(vCol.rgb * vCol.a, vCol.a), t, vMix); }`;

  let canvas, gl, U = {}, broken = false, slow = false, raf = 0, p = 0, dir = 0, last = 0, box, done, frames = [];
  const picture = document.createElement('canvas');
  function start() { // makes the graphics context once, the first time it is needed
    if (gl || broken) return !broken;
    canvas = document.createElement('canvas'); canvas.id = 'dust'; canvas.setAttribute('aria-hidden', 'true'); canvas.hidden = true;
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: false });
    if (!gl) { broken = true; return false; }
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Menu particles are off:', gl.getProgramInfoLog(prog)); broken = true; return false; }
    gl.useProgram(prog); for (const n of ['uRes', 'uSheet', 'uPill', 'uInk', 'uBack', 'uCell', 'uP', 'uTime', 'uUnit', 'uCols', 'uMenu']) U[n] = gl.getUniformLocation(prog, n);
    gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener('webglcontextlost', () => { broken = true; if (raf) finish(); });
    menu.before(canvas); return true;
  }
  /* Draws the open menu, exactly as it looks, into a picture. skip: a row that is flying to the button by itself. */
  function photograph(skip) {
    const dpr = Math.min(devicePixelRatio || 1, 2), m = menu.getBoundingClientRect(), b = pill.getBoundingClientRect(), r = parseFloat(getComputedStyle(menu).borderTopLeftRadius), unit = parseFloat(getComputedStyle(html).fontSize) / 10;
    const sheet = { x: m.left, y: m.top, w: m.width, h: b.top - m.top + r }, x = picture.getContext('2d');
    picture.width = Math.round(sheet.w * dpr); picture.height = Math.round(sheet.h * dpr); x.scale(picture.width / sheet.w, picture.height / sheet.h); x.translate(-sheet.x, -sheet.y);
    x.fillStyle = getComputedStyle(html).getPropertyValue('--menu'); x.beginPath(); x.moveTo(sheet.x, sheet.y + sheet.h); x.arcTo(sheet.x, sheet.y, sheet.x + r, sheet.y, r); x.arcTo(sheet.x + sheet.w, sheet.y, sheet.x + sheet.w, sheet.y + r, r); x.lineTo(sheet.x + sheet.w, sheet.y + sheet.h); x.fill();
    for (const li of menuList.children) if (li !== skip) for (const el of $$('svg, button > span', li)) {
      const q = el.getBoundingClientRect(), c = getComputedStyle(el); x.globalAlpha = +getComputedStyle(el.closest('button')).opacity; if (!x.globalAlpha) continue; x.fillStyle = c.color;
      if (el.tagName === 'svg') { x.save(); x.translate(q.left, q.top); x.scale(q.width / 960, q.height / 960); x.translate(0, 960); x.fill(new Path2D($('path', el).getAttribute('d'))); x.restore(); continue; }
      const range = document.createRange(); range.selectNodeContents(el); const t = range.getBoundingClientRect(); x.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = c.letterSpacing === 'normal' ? '0px' : c.letterSpacing;
      x.fillText(el.textContent, t.left, t.top + x.measureText(el.textContent).fontBoundingBoxAscent);
    }
    x.globalAlpha = 1; const h = $('hr', menu).getBoundingClientRect(); x.fillStyle = getComputedStyle($('hr', menu)).backgroundColor; x.fillRect(h.left, h.top, h.width, h.height);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    // the canvas is larger than the menu, so the cloud has room
    const pad = 64 * unit, L = Math.floor(m.left - pad), T = Math.floor(m.top - pad), W = Math.ceil(m.width + pad * 2), H = Math.ceil(b.bottom - T);
    Object.assign(canvas.style, { left: L + 'px', top: T + 'px', width: W + 'px', height: H + 'px' }); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
    let cell = CELL * unit; while (Math.ceil(sheet.w / cell) * Math.ceil(sheet.h / cell) > 14000) cell *= 1.1;
    box = { count: Math.ceil(sheet.w / cell) * Math.ceil(sheet.h / cell) };
    gl.uniform2f(U.uRes, W, H); gl.uniform4f(U.uSheet, sheet.x - L, sheet.y - T, sheet.w, sheet.h); gl.uniform4f(U.uPill, b.left - L, b.top - T, b.width, b.height);
    gl.uniform1f(U.uCell, cell); gl.uniform1i(U.uCols, Math.ceil(sheet.w / cell)); gl.uniform1f(U.uUnit, unit);
    const css = getComputedStyle(html); gl.uniform3f(U.uInk, ...rgbOf(css.getPropertyValue('--dust').trim())); gl.uniform3f(U.uBack, ...rgbOf(css.getPropertyValue('--bg').trim()));
  }
  const draw = (t) => { gl.uniform1f(U.uP, p); gl.uniform1f(U.uTime, t / 1000 % 1000); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, box.count); };
  function step(t) {
    const dt = t - last; last = t; if (dt > 0) frames.push(dt); p += dir * Math.min(dt, 50) / (TIME * 100 / S.speed);
    if (dir > 0 ? p >= 1 : p <= 0) return finish(); draw(t); raf = requestAnimationFrame(step);
  }
  function finish() {
    cancelAnimationFrame(raf); raf = 0; p = dir > 0 ? 1 : 0; const d = done; done = null; d?.();
    requestAnimationFrame(() => { if (!raf) canvas.hidden = true; });
    // a device that can't keep up goes back to the normal animation
    const f = frames.slice(2); if (f.length > 3 && f.reduce((a, b) => a + b, 0) / f.length > 45) slow = true; frames = [];
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && raf) finish(); });
  return {
    supported: () => start(),
    on: () => S.particles && !S.calm && S.motion && !still.matches && !slow && start(),
    /* open: true builds the menu, false dissolves it. picked: the row that was chosen, which flies to the button by itself. */
    play(open, picked, then) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; } else p = open ? 0 : 1;
      photograph(picked);
      dir = open ? 1 : -1; done = then; canvas.hidden = false; last = performance.now(); draw(last); raf = requestAnimationFrame(step);
    }
  };
})();