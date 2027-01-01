/* The clouds, traced from the design. Units are the design's own: 1132 wide, 636 tall.
   puffs: [center x, center y, radius x, radius y]. Anything below 636 is off screen until you scroll.
   from: where it drifts in from, in screen widths. wait and time: seconds. rise: how far it moves up over the whole scroll, in screen heights.
   Bigger rise = closer to you. sway: how far it keeps floating sideways, in design units. */
const CLOUDS = [
  { name: 'back', color: '#004aad', from: -1.05, wait: .35, time: 7.5, rise: .5, sway: 5,
    puffs: [[345, 508, 175, 145], [549, 528, 113, 110], [172, 569, 70, 70], [649, 570, 70, 70]] },
  { name: 'right', color: '#5170ff', from: .85, wait: .15, time: 7, rise: .78, sway: 7,
    puffs: [[793, 575, 175, 145], [997, 596, 113, 110], [620, 636, 70, 70], [1097, 637, 70, 70]] },
  { name: 'left', color: '#5170ff', from: -.8, wait: 0, time: 6.5, rise: 1, sway: 8,
    puffs: [[206, 546, 175, 145], [412, 566, 113, 110], [33, 607, 70, 70], [513, 607, 70, 70]] },
  { name: 'front', color: '#688eff', from: 1, wait: .5, time: 7.5, rise: 1.75, sway: 11,
    puffs: [[688, 570, 115, 95], [554, 599, 70, 68], [825, 615, 81, 75], [485, 684, 78, 70], [908, 676, 66, 62]] }
];

/* Every puff is filled straight down, and below the design each cloud keeps growing new puffs outward until it
   covers the full width. So there is always cloud under cloud, however far you scroll. */
const puff = (x, y, a, b) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/><rect x="${x - a}" y="${y}" width="${2 * a}" height="2400"/>`;
function drawCloud(c) {
  const puffs = c.puffs.map(p => puff(...p));
  for (const side of [-1, 1]) {
    const edge = c.puffs.reduce((m, p) => (p[0] + p[2] * side) * side > (m[0] + m[2] * side) * side ? p : m); // the outermost puff
    let x = edge[0] + edge[2] * side, y = Math.max(edge[1], 636);
    for (let i = 0; side < 0 ? x > -500 : x < 1632; i++) {
      const a = [150, 205, 170][i % 3], b = [84, 104, 90][i % 3];
      puffs.push(puff(x + a * .25 * side, y + 14 + b, a, b));
      x += a * 1.25 * side; y += 14 + b * .8;
    }
  }
  const el = document.createElement('div');
  el.className = 'cloud'; el.id = 'cloud-' + c.name;
  el.innerHTML = `<svg viewBox="0 0 1132 636" preserveAspectRatio="none" fill="${c.color}">${puffs.join('')}</svg>`;
  return el;
}

const cloudBox = document.getElementById('clouds');
for (const c of CLOUDS) cloudBox.append(c.el = drawCloud(c));
