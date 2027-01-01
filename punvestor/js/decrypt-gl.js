/* The scrambling on Insights: Decrypt Reveal by Canvas UI (canvasui.dev), Copyright (c) 2026 David Haz.
   MIT + Commons Clause, the full text is in lib/canvas-ui-license.txt. Its shaders and character matching are used unchanged.
   What is different: the original only works with an experimental Chrome setting, so here it gets a picture of the card (photo() in
   decrypt.js) instead, which works on phones. While nobody touches it, it draws only when a character changes, to save battery. */
const DecryptReveal = (() => {
// The demo's card is 560 pixels wide. Sizes are scaled to this card's width, so the circle and the characters look the same next to it
const DEMO = 560;
const RIPPLE = 14; // how slowly the ripple spreads. A bigger number is slower
let decoded = false; // once found, it stays that way until the app is opened again
const CONFIG = { softness: .5, passthrough: .15, color: '#ffffff', cell: 10, colored: 1, scramble: .1, edgeGlow: 2, edgeWidth: .2, edgeTint: .75, edgeFlicker: 1, aberration: 10, scrambleSpeed: 6, aspect: .75, legibility: 1, brightness: 1, contrast: 1, exposure: 1, threshold: .005, background: 'lab(2.75381 0 0)' };
const ATLAS_CELL = 64, ATLAS_PAD = 8;
const INNER_CIRCLES = [
  [0.28, 0.26],
  [0.72, 0.14],
  [0.28, 0.56],
  [0.72, 0.44],
  [0.28, 0.86],
  [0.72, 0.74],
];

const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main () {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const CELL_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uContent;
uniform sampler2D uShapes;
uniform vec2 uContentRes;
uniform vec2 uCellPx;
uniform int uGlyphCount;
uniform float uContrast;
uniform float uExposure;
uniform float uThreshold;
uniform vec3 uBg;

const vec2 INNER[6] = vec2[6](
  vec2(0.28, 0.26), vec2(0.72, 0.14),
  vec2(0.28, 0.56), vec2(0.72, 0.44),
  vec2(0.28, 0.86), vec2(0.72, 0.74)
);
const vec2 OUTER[10] = vec2[10](
  vec2(0.28, -0.2), vec2(0.72, -0.2),
  vec2(-0.22, 0.25), vec2(1.22, 0.25),
  vec2(-0.22, 0.5), vec2(1.22, 0.5),
  vec2(-0.22, 0.75), vec2(1.22, 0.75),
  vec2(0.28, 1.2), vec2(0.72, 1.2)
);
const vec2 RING[6] = vec2[6](
  vec2(1.0, 0.0), vec2(0.5, 0.8660254), vec2(-0.5, 0.8660254),
  vec2(-1.0, 0.0), vec2(-0.5, -0.8660254), vec2(0.5, -0.8660254)
);

vec2 cellBase;

vec4 fetchTap (vec2 p) {
  vec2 uv = p / uContentRes;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture(uContent, uv);
}

vec4 sampleCircle (vec2 c) {
  vec2 middle = cellBase + c * uCellPx;
  float r = uCellPx.y * 0.161;
  vec4 acc = fetchTap(middle);
  for (int k = 0; k < 6; k++) acc += fetchTap(middle + RING[k] * r);
  return acc / 7.0;
}

float tapLevel (vec4 t) {
  vec3 straight = t.rgb / max(t.a, 1e-4);
  return dot(abs(straight - uBg), vec3(0.299, 0.587, 0.114)) * t.a;
}

float circleSig (vec4 acc) {
  return clamp(tapLevel(acc) * uExposure, 0.0, 1.0);
}

float dirContrast (float value, float ext) {
  float peak = max(value, ext);
  if (peak < 1e-4) return value;
  return pow(value / peak, uContrast) * peak;
}

void main () {
  cellBase = floor(gl_FragCoord.xy) * uCellPx;
  float v[6];
  vec3 colAcc = vec3(0.0);
  float alphaAcc = 0.0;
  for (int i = 0; i < 6; i++) {
    vec4 acc = sampleCircle(INNER[i]);
    v[i] = circleSig(acc);
    colAcc += acc.rgb;
    alphaAcc += acc.a;
  }
  float e[10];
  for (int i = 0; i < 10; i++) e[i] = circleSig(sampleCircle(OUTER[i]));
  v[0] = dirContrast(v[0], max(max(e[0], e[1]), max(e[2], e[4])));
  v[1] = dirContrast(v[1], max(max(e[0], e[1]), max(e[3], e[5])));
  v[2] = dirContrast(v[2], max(e[2], max(e[4], e[6])));
  v[3] = dirContrast(v[3], max(e[3], max(e[5], e[7])));
  v[4] = dirContrast(v[4], max(max(e[4], e[6]), max(e[8], e[9])));
  v[5] = dirContrast(v[5], max(max(e[5], e[7]), max(e[8], e[9])));
  float gm[6];
  for (int i = 0; i < 6; i++) gm[i] = 0.0;
  float levSum = 0.0;
  float inkLev = 0.0;
  vec3 inkCol = vec3(0.0);
  int nx = int(clamp(uCellPx.x, 6.0, 20.0));
  int ny = int(clamp(uCellPx.y, 8.0, 32.0));
  float fx = float(nx - 1);
  float fy = float(ny - 1);
  for (int gy = 0; gy < ny; gy++) {
    for (int gx = 0; gx < nx; gx++) {
      vec2 p = vec2(float(gx) / fx, float(gy) / fy);
      vec4 t = fetchTap(cellBase + p * uCellPx);
      float lev = tapLevel(t);
      int idx = (p.y < 0.41 ? 0 : (p.y < 0.71 ? 2 : 4)) + (p.x < 0.5 ? 0 : 1);
      gm[idx] = max(gm[idx], lev);
      levSum += lev;
      if (lev > inkLev) {
        inkLev = lev;
        inkCol = t.rgb / max(t.a, 1e-4);
      }
    }
  }
  inkLev *= uExposure;
  for (int i = 0; i < 6; i++)
    v[i] = max(v[i], clamp(gm[i] * uExposure, 0.0, 1.0));
  float peak = max(max(max(v[0], v[1]), max(v[2], v[3])), max(v[4], v[5]));
  vec3 avgCol = colAcc / max(alphaAcc, 1e-4);
  if (peak < uThreshold) {
    outColor = vec4(avgCol, 0.0);
    return;
  }
  float mean = levSum * uExposure / float(nx * ny);
  float sharp = inkLev / max(mean, 1e-4);
  float solid = smoothstep(uThreshold, uThreshold * 1.6, inkLev);
  float lift = smoothstep(1.5, 3.0, sharp) * solid;
  float lifted = mix(peak, 1.0, lift);
  for (int i = 0; i < 6; i++)
    v[i] = pow(min(v[i] / max(peak, 1e-4), 1.0), uContrast) * lifted;
  vec3 cellCol = mix(avgCol, inkCol, lift);
  int best = 0;
  float bestD = 1e9;
  for (int g = 0; g < uGlyphCount; g++) {
    float d = 0.0;
    for (int i = 0; i < 6; i++) {
      float diff = v[i] - texelFetch(uShapes, ivec2(i, g), 0).r;
      d += diff * diff;
    }
    if (d < bestD) {
      bestD = d;
      best = g;
    }
  }
  outColor = vec4(cellCol, float(best) / 255.0);
}`;

const MAIN_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uContent;
uniform sampler2D uCells;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uCellPx;
uniform vec2 uGrid;
uniform vec2 uAtlasGrid;
uniform vec2 uAtlasPad;
uniform vec2 uAtlasInner;
uniform int uGlyphCount;
uniform vec2 uPointer;
uniform float uActive;
uniform float uRadius;
uniform float uSoftness;
uniform float uColored;
uniform vec3 uColor;
uniform float uBrightness;
uniform float uLegibility;
uniform float uScramble;
uniform float uScrambleSpeed;
uniform float uEdgeWidth;
uniform float uEdgeFlicker;
uniform float uEdgeGlow;
uniform float uEdgeTint;
uniform float uAberration;
uniform float uPassthrough;
uniform vec3 uBg;
uniform float uTime;
uniform float uMaxX;
uniform float uCrisp;

float hash (vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec4 samp (vec2 p) {
  vec2 uv = p / uRes;
  uv = clamp(uv, vec2(0.001), vec2(uMaxX - 0.001, 0.999));
  return texture(uContent, uv);
}

void main () {
  vec2 pc = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  if (pc.x > uMaxX * uRes.x) {
    outColor = vec4(0.0);
    return;
  }
  if (uCrisp > 0.5) {
    outColor = samp(pc);
    return;
  }

  float dist = length(pc - uPointer);
  float radius = max(uRadius, 1.0);
  float inner = radius * (1.0 - clamp(uSoftness, 0.02, 1.0));
  float e = (1.0 - smoothstep(inner, radius, dist)) * uActive;

  float bandW = max(radius * clamp(uEdgeWidth, 0.0, 1.0) * 0.5, 6.0);
  float bandD = dist - mix(inner, radius, 0.5);
  float ring = exp(-bandD * bandD / (2.0 * bandW * bandW)) * uActive;

  vec2 dir = (pc - uPointer) / max(dist, 1e-3);
  float ca = uAberration * ring;
  vec4 rC = samp(pc);
  vec3 real = vec3(samp(pc + dir * ca).r, rC.g, samp(pc - dir * ca).b);

  vec2 cellPos = pc * uDpr / uCellPx;
  vec2 cell = clamp(floor(cellPos), vec2(0.0), uGrid - 1.0);
  vec4 info = texelFetch(uCells, ivec2(cell), 0);
  float glyph = floor(info.a * 255.0 + 0.5);

  float rerollP = clamp(uScramble * 0.35 + ring * uEdgeFlicker, 0.0, 1.0);
  float speed = max(uScrambleSpeed, 0.001) * (1.0 + ring * 2.5);
  float ft = floor(uTime * speed);
  float swap = step(1.0 - rerollP, hash(cell * 3.3 + vec2(ft * 0.717, ft * 0.523)))
    * step(0.5, glyph);
  float pick = hash(cell + vec2(ft * 0.613, ft * 0.831));
  glyph = mix(glyph, floor(pick * float(uGlyphCount - 1)) + 1.0, swap);

  vec2 local = clamp(cellPos - cell, 0.0, 1.0);
  float gx = mod(glyph, uAtlasGrid.x);
  float gy = floor(glyph / uAtlasGrid.x);
  vec2 atlasUv = vec2(
    (gx + uAtlasPad.x + local.x * uAtlasInner.x) / uAtlasGrid.x,
    (gy + uAtlasPad.y + local.y * uAtlasInner.y) / uAtlasGrid.y
  );
  vec2 atlasStep = uAtlasInner / uAtlasGrid;
  float mask = textureGrad(
    uAtlas,
    atlasUv,
    dFdx(cellPos) * atlasStep,
    dFdy(cellPos) * atlasStep
  ).a * step(0.5, glyph);

  vec3 cellCol = info.rgb;
  vec3 lw = vec3(0.299, 0.587, 0.114);
  vec3 dev = cellCol - uBg;
  float mag = dot(abs(dev), lw);
  float target = clamp(uLegibility, 0.0, 1.0) * 0.75;
  float boost = clamp(target / max(mag, 0.01), 1.0, 32.0);
  vec3 vivid = clamp(uBg + dev * boost, 0.0, 1.0);
  float vividMag = dot(abs(vivid - uBg), lw);
  vec3 ink = mix(vec3(1.0), vec3(0.06), step(0.5, dot(uBg, lw)));
  vivid = mix(vivid, ink, clamp((target - vividMag) / max(target, 1e-3), 0.0, 1.0));
  float cellSig = clamp(mag * 1.6, 0.0, 1.0);
  vec3 mono = uColor * mix(0.35, 1.2, cellSig);
  vec3 glyphColor = mix(mono, vivid, clamp(uColored, 0.0, 1.0));
  glyphColor = clamp(uBg + (glyphColor - uBg) * uBrightness, 0.0, 1.0);
  float cellLum = dot(vivid, lw);
  glyphColor = mix(
    glyphColor,
    uColor * max(uBrightness, 1.0) * (0.6 + cellLum),
    ring * clamp(uEdgeTint, 0.0, 1.0)
  );
  glyphColor = clamp(
    uBg + (glyphColor - uBg) * (1.0 + ring * uEdgeGlow * 1.6),
    0.0,
    1.0
  );

  vec3 base = mix(uBg, real, clamp(uPassthrough, 0.0, 1.0));
  vec3 encrypted = mix(base, glyphColor, mask);
  vec3 col = mix(encrypted, real, e);
  float alpha = mix(max(rC.a, mask), rC.a, e);
  outColor = vec4(col, alpha);
}`;

function glyphShapes(
  image,
  cols,
  cellW,
  cellH,
  count,
) {
  const vectors = new Float32Array(count * 6);
  const radius = cellH * 0.26;
  const padW = cellW + ATLAS_PAD * 2;
  const padH = cellH + ATLAS_PAD * 2;
  for (let g = 0; g < count; g++) {
    const originX = (g % cols) * padW + ATLAS_PAD;
    const originY = Math.floor(g / cols) * padH + ATLAS_PAD;
    for (let c = 0; c < 6; c++) {
      const cx = INNER_CIRCLES[c][0] * cellW;
      const cy = INNER_CIRCLES[c][1] * cellH;
      let sum = 0;
      let total = 0;
      for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
        for (
          let x = Math.floor(cx - radius);
          x <= Math.ceil(cx + radius);
          x++
        ) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          if (dx * dx + dy * dy > radius * radius) continue;
          total += 1;
          if (
            x < -ATLAS_PAD ||
            y < -ATLAS_PAD ||
            x >= cellW + ATLAS_PAD ||
            y >= cellH + ATLAS_PAD
          )
            continue;
          sum +=
            image.data[((originY + y) * image.width + originX + x) * 4 + 3];
        }
      }
      vectors[g * 6 + c] = total ? sum / (total * 255) : 0;
    }
  }
  for (let c = 0; c < 6; c++) {
    let peak = 0;
    for (let g = 0; g < count; g++) {
      peak = Math.max(peak, vectors[g * 6 + c]);
    }
    if (peak > 0) {
      for (let g = 0; g < count; g++) vectors[g * 6 + c] /= peak;
    }
  }
  return vectors;
}

  let canvas, gl, broken = false, cellPass, mainPass, shapeTexture, atlasTexture, atlas, sets;
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (color) => { probe.fillStyle = '#000'; probe.fillStyle = color; probe.clearRect(0, 0, 1, 1); probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
  function start() { // one drawing surface for the whole app, used again each time Insights opens
    if (gl || broken) return !broken; canvas = document.createElement('canvas'); canvas.className = 'code'; canvas.setAttribute('aria-hidden', 'true');
    try {
      gl = canvas.getContext('webgl2', { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: false }); if (!gl) throw 0;
      const link = (frag) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
      cellPass = link(CELL_FRAG); mainPass = link(MAIN_FRAG);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const texture = (small, big = small) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, big], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
      shapeTexture = texture(gl.NEAREST); atlasTexture = texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); sets = [0, 1].map(() => ({ content: texture(gl.LINEAR), cells: texture(gl.NEAREST), fbo: gl.createFramebuffer() })); buildAtlas();
      canvas.addEventListener('webglcontextlost', () => { broken = true; });
    } catch (e) { broken = true; gl = null; if (e) console.warn('Decrypt Reveal is off:', e); }
    return !broken;
  }
  function buildAtlas() { // every character, drawn once, and its shape
    const glyphs = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), cellH = ATLAS_CELL, cellW = Math.round(cellH * CONFIG.aspect), padW = cellW + ATLAS_PAD * 2, padH = cellH + ATLAS_PAD * 2, n = Math.ceil(Math.sqrt(glyphs.length)), m = Math.ceil(glyphs.length / n), c = document.createElement('canvas'); c.width = n * padW; c.height = m * padH;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${Math.floor(Math.min(cellH * .92, cellW / .58))}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    glyphs.forEach((g, i) => x.fillText(g, (i % n) * padW + padW / 2, Math.floor(i / n) * padH + padH / 2)); const vectors = glyphShapes(x.getImageData(0, 0, c.width, c.height), n, cellW, cellH, glyphs.length);
    gl.bindTexture(gl.TEXTURE_2D, atlasTexture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, shapeTexture); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 6, glyphs.length, 0, gl.RED, gl.FLOAT, vectors); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    atlas = { count: glyphs.length, grid: [n, m], pad: [ATLAS_PAD / padW, ATLAS_PAD / padH], inner: [cellW / padW, cellH / padH] };
  }
  const bind = (unit, t, at) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at, unit); };

  /* The background shapes of one Insights screen, drawn where they rest. */
  function shapesPicture(screen, W, H, scale, page, behind) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(W * scale); c.height = Math.round(H * scale); const top = screen * page.clientHeight; if (html.classList.contains('contrast')) c.fade = .45; x.fillStyle = behind; x.fillRect(0, 0, c.width, c.height);
    for (const el of $$(`.layer[data-screen="${screen}"]`, page)) {
      const svg = $('svg', el), g = $('svg > g', el), k = el.offsetWidth / 292 * scale, path = new Path2D(); x.setTransform(k, 0, 0, k, 0, (el.offsetTop - top) * scale); if (svg.style.scale) { x.translate(292, 0); x.scale(-1, 1); }
      for (const p of g.children) { const n = (a) => +p.getAttribute(a); if (p.tagName === 'path') path.addPath(new Path2D(p.getAttribute('d'))); else { const e = new Path2D(), t = /rotate\(([-\d.]+)/.exec(p.getAttribute('transform') || ''); e.ellipse(n('cx'), n('cy'), n('r') || n('rx'), n('r') || n('ry'), t ? t[1] * Math.PI / 180 : 0, 0, 7); path.addPath(e); } }
      x.fillStyle = getComputedStyle(el).color; x.globalAlpha = c.fade || 1; if (!$('pattern', svg)) { x.fill(path); continue; }
      x.save(); x.clip(path); x.rotate(41 * Math.PI / 180); for (let y = -80; y < 110; y++) x.fillRect(-700, y * 6.8, 1600, 4.3); x.restore(); // the same stripes as stripes() in insights.js
    }
    return c;
  }

  /* box: the card to scramble. The background shapes of its screen are scrambled with it. A click anywhere on that screen sends a ripple from
     that spot that decodes all of it, and it stays that way. */
  function attach(page, box) {
    if (!start()) return false; if (decoded) { said(box, true, true); return true; } const area = box.closest('section'), screen = $$('.charts > section', page).indexOf(area); area.append(canvas); page.classList.add('coded');
    let key = '', bg = [0, 0, 0], W = 0, H = 0, dpr = 1, clock = 0, last = performance.now(), frame = 0, nap = 0, seen = false, open = false, fg = [1, 1, 1], size = 1, sharp = 2, late = 0; const pt = { x: 0, y: 0, r: 0, vr: 0, active: 0 };
    // the two things to scramble. The shapes are faint, so they need more exposure to get characters, and those stay dim so the title can be read over them
    const back = { legibility: .3, exposure: 5, passthrough: .3 }, front = { legibility: CONFIG.legibility, exposure: CONFIG.exposure, passthrough: CONFIG.passthrough };
    const cell = () => { const h = Math.max(4.5, CONFIG.cell * size * 1.1) * dpr; return [h * CONFIG.aspect, h]; };
    const all = () => 2.1 * Math.hypot(Math.max(pt.x, W - pt.x), Math.max(pt.y, H - pt.y)); // a circle whose clear middle covers the whole screen
    function read() { // takes new pictures when the size or the colors change
      const s = getComputedStyle(box), v = getComputedStyle(html), k = [area.offsetWidth, area.offsetHeight, box.offsetWidth, box.offsetTop, s.backgroundColor, s.color, html.className, devicePixelRatio, ...['--panel', '--up', '--shape1', '--shape2', '--shape3', '--shape4'].map(n => v.getPropertyValue(n))].join(); if (k === key) return; key = k;
      W = area.offsetWidth; H = area.offsetHeight; dpr = Math.min(devicePixelRatio || 1, sharp); size = box.offsetWidth / DEMO; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      bg = rgb(v.getPropertyValue('--panel').trim()); fg = bg[1] > .5 ? rgb(s.color) : rgb(CONFIG.color);
      const a = area.getBoundingClientRect(), b = box.getBoundingClientRect(); Object.assign(back, sets[0], { x: 0, y: 0, w: W, h: H }); Object.assign(front, sets[1], { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height });
      for (const o of [back, front]) {
        const picture = o === back ? shapesPicture(screen, W, H, dpr, page, v.getPropertyValue('--panel').trim()) : photo(box, dpr, true), [cw, ch] = cell(); o.pw = picture.width; o.ph = picture.height; o.cols = Math.ceil(o.pw / cw); o.rows = Math.ceil(o.ph / ch);
        gl.bindTexture(gl.TEXTURE_2D, o.content); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.bindTexture(gl.TEXTURE_2D, o.cells); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.cols, o.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, o.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.cells, 0);
        const { p, u } = cellPass; gl.useProgram(p); bind(0, o.content, u.uContent); bind(1, shapeTexture, u.uShapes); gl.uniform2f(u.uContentRes, o.pw, o.ph); gl.uniform2f(u.uCellPx, cw, ch); gl.uniform1i(u.uGlyphCount, atlas.count); gl.uniform1f(u.uContrast, CONFIG.contrast); gl.uniform1f(u.uExposure, o.exposure); gl.uniform1f(u.uThreshold, CONFIG.threshold); gl.uniform3f(u.uBg, ...bg);
        gl.viewport(0, 0, o.cols, o.rows); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    }
    function render() {
      const { p, u } = mainPass, f = (n, v) => gl.uniform1f(u[n], v), f2 = (n, v) => gl.uniform2f(u[n], ...v); gl.useProgram(p); bind(2, atlasTexture, u.uAtlas); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(...bg, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      f('uDpr', dpr); f2('uCellPx', cell()); f2('uAtlasGrid', atlas.grid); f2('uAtlasPad', atlas.pad); f2('uAtlasInner', atlas.inner); gl.uniform1i(u.uGlyphCount, atlas.count); f('uActive', pt.active);
      f('uRadius', Math.max(1, pt.r)); f('uSoftness', CONFIG.softness); f('uColored', CONFIG.colored); gl.uniform3f(u.uColor, ...fg); f('uBrightness', CONFIG.brightness); f('uScramble', CONFIG.scramble); f('uScrambleSpeed', CONFIG.scrambleSpeed); f('uEdgeWidth', CONFIG.edgeWidth); f('uEdgeFlicker', CONFIG.edgeFlicker); f('uEdgeGlow', CONFIG.edgeGlow); f('uEdgeTint', CONFIG.edgeTint); f('uAberration', CONFIG.aberration * Math.max(.75, size));
      gl.uniform3f(u.uBg, ...bg); f('uTime', clock); f('uMaxX', 1); f('uCrisp', 0);
      for (const o of [back, front]) { bind(0, o.content, u.uContent); bind(1, o.cells, u.uCells); f2('uRes', [o.w, o.h]); f2('uGrid', [o.cols, o.rows]); f2('uPointer', [pt.x - o.x, pt.y - o.y]); f('uLegibility', o.legibility); f('uPassthrough', o.passthrough); gl.viewport(Math.round(o.x * dpr), canvas.height - Math.round(o.y * dpr) - o.ph, o.pw, o.ph); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    const finish = () => { page.classList.remove('coded'); canvas.remove(); }; // the real card and shapes are left, and the shapes start to float
    function step(now) {
      frame = 0; if (!area.contains(canvas) || !seen || document.hidden) return; if (broken) { finish(); return open ? undefined : startSimple(page); }
      const quiet = time() < 20, real = (now - last) / 1000, delta = Math.min(real, 1 / 12); last = now; if (!quiet) clock = (clock + Math.min(real, .25)) % 3600; if (open && real > .03 && ++late === 4 && sharp > 1) { sharp = 1; key = ''; } // a phone that can't keep up gets a less sharp ripple
      read();
      // the ripple
      const goal = open ? all() : 0; if (quiet) { pt.r = goal; pt.vr = 0; } else [pt.r, pt.vr] = chase(pt.r, pt.vr, goal, Math.max(1, delta * 1000) / RIPPLE);
      if (open && (quiet || pt.r > goal * .985)) return finish();
      render();
      if (quiet) return; clearTimeout(nap); if (open) frame = requestAnimationFrame(step); else nap = setTimeout(wake, 1000 * (1 / CONFIG.scrambleSpeed - clock % (1 / CONFIG.scrambleSpeed)) + 2);
    }
    const wake = () => { if (!frame && seen) frame = requestAnimationFrame(step); };
    area.addEventListener('click', (e) => {
      if (open || !area.contains(canvas)) return; read(); const b = area.getBoundingClientRect(), key = !e.detail && !e.clientX; // from the keyboard it starts in the middle of the card
      pt.x = key ? front.x + front.w / 2 : e.clientX - b.left; pt.y = key ? front.y + front.h / 2 : e.clientY - b.top; pt.r = pt.vr = 0; pt.active = 1; open = decoded = true; said(box, true); last = performance.now() - 17; wake();
    });
    watch(page, area, (v) => { seen = v; last = performance.now() - 17; wake(); }, wake); return true;
  }
  return { attach, CONFIG, get decoded() { return decoded; }, set decoded(v) { decoded = v; } };
})();
