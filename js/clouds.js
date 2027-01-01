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

/* Under every puff the cloud goes on, with sides made of more round puffs, so there is never a straight edge.
   sides: from the middle of a puff (x, y, radius a and b) down to a height, or up to it for clouds that hang */
function sides(x, y, a, b, to) {
  const dir = to < y ? -1 : 1, size = [1.3, .95, 1.5, 1.1, 1.25], lean = [0, -.07, .05, -.03, .06], turn = Math.abs(Math.round(x + y)) % 5, flag = dir > 0 ? 0 : 1;
  const edge = (side, shift) => { // the points between the puffs, from the top to the end
    const list = [[x + side * a * .8, y + dir * b * .5, 0]];
    for (let i = 0, h = b * .5; h < Math.abs(to - y); i++) { const k = (i + turn + shift) % 5, high = Math.min(b * size[k], Math.abs(to - y) - h + 1); h += high; list.push([x + side * a * (.8 + lean[k]), y + dir * h, high]); }
    return list;
  };
  const arc = (from, at, high) => ` A${(high * .58 + Math.abs(from[0] - at[0])).toFixed(1)} ${(high * .58).toFixed(1)} 0 0 ${flag} ${at[0].toFixed(1)} ${at[1].toFixed(1)}`;
  const l = edge(-1, 0), r = edge(1, 2); let d = `M${x} ${y} L${l[0][0].toFixed(1)} ${l[0][1].toFixed(1)}`;
  for (let i = 1; i < l.length; i++) d += arc(l[i - 1], l[i], l[i][2]);
  d += ` L${r.at(-1)[0].toFixed(1)} ${r.at(-1)[1].toFixed(1)}`; for (let i = r.length - 1; i > 0; i--) d += arc(r[i], r[i - 1], r[i][2]);
  return d + 'Z';
}
/* the inside, between the middles of two puffs next to each other, so no gaps stay open between their sides */
function inside(list, to) {
  const row = [...list].sort((p, q) => p[0] - q[0]); let d = '';
  for (let i = 1; i < row.length; i++) { const [x1, y1, a1] = row[i - 1], [x2, y2, a2] = row[i], top = to(y1) > y1 ? Math.max(y1, y2) : Math.min(y1, y2); if (x2 - x1 < a1 + a2) d += `M${x1} ${top}H${x2}V${to(top).toFixed(1)}H${x1}Z`; }
  return d;
}
/* Below the design each cloud keeps growing new puffs outward until it covers the full width.
   So there is always cloud under cloud, however far you scroll. */
const puff = (x, y, a, b) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/><path d="${sides(x, y, a, b, y + 2400)}"/>`;
function drawCloud(c) {
  const puffs = c.puffs.map(p => puff(...p)), all = [...c.puffs];
  for (const side of [-1, 1]) {
    const edge = c.puffs.reduce((m, p) => (p[0] + p[2] * side) * side > (m[0] + m[2] * side) * side ? p : m); // the outermost puff
    let x = edge[0] + edge[2] * side, y = Math.max(edge[1], 636);
    for (let i = 0; side < 0 ? x > -500 : x < 1632; i++) {
      const a = [150, 205, 170][i % 3], b = [84, 104, 90][i % 3];
      puffs.push(puff(x + a * .25 * side, y + 14 + b, a, b)); all.push([x + a * .25 * side, y + 14 + b, a, b]);
      x += a * 1.25 * side; y += 14 + b * .8;
    }
  }
  const el = document.createElement('div');
  el.className = 'cloud'; el.id = 'cloud-' + c.name;
  el.innerHTML = `<svg viewBox="0 0 1132 636" preserveAspectRatio="none" fill="${c.color}">${puffs.join('')}<path d="${inside(all, (y) => y + 2400)}"/></svg>`;
  return el;
}

const cloudBox = document.getElementById('clouds');
for (const c of CLOUDS) cloudBox.append(c.el = drawCloud(c));
