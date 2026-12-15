// Source for the "Pastel Watercolor" and "Hand-Drawn" backgrounds (public/scenes/watercolor-*.webp
// and sketchbook-*.webp). Not loaded by the app: run `python3 scripts/render-paper.py` to turn
// these into pictures with headless Firefox (SVG filters draw the paper grain and wet edges).

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;

// A closed, lumpy blob (smooth curve through jittered points on a circle).
function blob(r, cx, cy, rad, lumps = 11, jitter = 0.28) {
  const pts = [];
  for (let i = 0; i < lumps; i++) {
    const a = (i / lumps) * Math.PI * 2 + (r() - 0.5) * 0.35;
    const k = 1 + (r() - 0.5) * 2 * jitter;
    pts.push([cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k * (0.8 + r() * 0.3)]);
  }
  return smooth(pts, true);
}
function smooth(p, closed) {
  const n = p.length;
  const at = (i) => p[(i + n) % n];
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = closed ? at(i - 1) : p[Math.max(i - 1, 0)];
    const p1 = at(i);
    const p2 = closed ? at(i + 1) : p[i + 1];
    const p3 = closed ? at(i + 2) : p[Math.min(i + 2, n - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

const grain = (id, op = 0.16) => `
  <filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="4" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.34  0 0 0 0 0.26  1.6 0 0 0 -0.62"/>
  </filter>
  <filter id="${id}fib" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="9" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0.9 0 0 0 -0.3"/>
  </filter>`;

// ---------------------------------------------------------------- watercolour
export function watercolor(W, H) {
  const r = rng(11);
  const m = Math.min(W, H);
  const portrait = H > W;
  // [x, y, radius, colour, opacity] as fractions of the picture.
  const washes = portrait
    ? [
        [0.1, 0.08, 0.5, '#f7a8c8', 0.7],
        [0.92, 0.22, 0.5, '#93cdee', 0.7],
        [0.45, 0.46, 0.34, '#cdbcf0', 0.5],
        [0.06, 0.66, 0.42, '#a3dcc0', 0.6],
        [0.88, 0.76, 0.52, '#f8d787', 0.72],
        [0.4, 0.97, 0.52, '#f7b59f', 0.66],
      ]
    : [
        [0.08, 0.18, 0.52, '#f7a8c8', 0.7],
        [0.42, 0.05, 0.4, '#93cdee', 0.66],
        [0.82, 0.25, 0.5, '#cdbcf0', 0.55],
        [0.28, 0.9, 0.5, '#f8d787', 0.7],
        [0.6, 0.78, 0.4, '#a3dcc0', 0.58],
        [0.95, 0.9, 0.5, '#f7b59f', 0.68],
      ];
  let defs = grain('pg') + `<filter id="soft"><feGaussianBlur stdDeviation="${f(m * 0.03)}"/></filter>
    <filter id="dot" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.7"/></filter>`;
  let body = `<rect width="${W}" height="${H}" fill="#fbf6ee"/>`;
  washes.forEach(([fx, fy, fr, col, op], i) => {
    const cx = fx * W, cy = fy * H, rad = fr * m;
    defs += `<filter id="w${i}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves="2" seed="${20 + i * 5}" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="${f(m * 0.12)}" xChannelSelector="R" yChannelSelector="G" result="s1"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${40 + i}" result="trem"/>
      <feDisplacementMap in="s1" in2="trem" scale="7" xChannelSelector="G" yChannelSelector="R" result="shape"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.0045 0.006" numOctaves="3" seed="${70 + i * 3}" result="dn"/>
      <feColorMatrix in="dn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 -0.02" result="dens"/>
      <feComposite in="shape" in2="dens" operator="in" result="body"/>
      <feMorphology in="shape" operator="erode" radius="${f(m * 0.007)}" result="inner"/>
      <feGaussianBlur in="inner" stdDeviation="${f(m * 0.008)}" result="innerb"/>
      <feComposite in="shape" in2="innerb" operator="out" result="rim"/>
      <feColorMatrix in="rim" type="matrix" values="0.86 0 0 0 0  0 0.8 0 0 0  0 0 0.86 0 0  0 0 0 0.6 0" result="rimd"/>
      <feMerge><feMergeNode in="body"/><feMergeNode in="rimd"/></feMerge>
      <feGaussianBlur stdDeviation="1.1"/>
    </filter>`;
    body += `<path d="${blob(r, cx, cy, rad)}" fill="${col}" opacity="${op}" filter="url(#w${i})" style="mix-blend-mode:multiply"/>`;
    // a second, softer wash of the same colour that spills past the first (wet-on-wet)
    body += `<path d="${blob(r, cx + rad * 0.25, cy - rad * 0.1, rad * 0.62, 9, 0.35)}" fill="${col}" opacity="${f(op * 0.45)}" filter="url(#soft)" style="mix-blend-mode:multiply"/>`;
  });
  // flicked drops of paint
  const cols = ['#f29cc0', '#86c5ea', '#f7cf75', '#c7b3ee', '#8fd5b5', '#f5a78f'];
  for (let i = 0; i < 46; i++) {
    const x = r() * W, y = r() * H, rr = 1.5 + r() * r() * 9;
    body += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${cols[i % cols.length]}" opacity="${f(0.45 + r() * 0.4)}" filter="url(#dot)" style="mix-blend-mode:multiply"/>`;
  }
  // paper: soft fibres + grain on top
  body += `<rect width="${W}" height="${H}" filter="url(#pgfib)" opacity="0.1"/><rect width="${W}" height="${H}" filter="url(#pg)" opacity="0.4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`;
}

// ---------------------------------------------------------------- hand-drawn notebook
function star(cx, cy, R, rot, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? R * 0.45 : R;
    pts.push(`${f(cx + Math.cos(a) * k * (0.94 + r() * 0.12))} ${f(cy + Math.sin(a) * k * (0.94 + r() * 0.12))}`);
  }
  return `M${pts.join('L')}Z`;
}
function heart(cx, cy, s) {
  return `M${f(cx)} ${f(cy + s * 0.9)}C${f(cx - s * 1.5)} ${f(cy - s * 0.1)} ${f(cx - s * 0.7)} ${f(cy - s * 1.2)} ${f(cx)} ${f(cy - s * 0.4)}C${f(cx + s * 0.7)} ${f(cy - s * 1.2)} ${f(cx + s * 1.5)} ${f(cy - s * 0.1)} ${f(cx)} ${f(cy + s * 0.9)}Z`;
}
function spiral(cx, cy, R, turns = 2.6) {
  const p = [];
  for (let t = 0; t <= turns * 2 * Math.PI; t += 0.35) {
    const k = (t / (turns * 2 * Math.PI)) * R;
    p.push([cx + Math.cos(t) * k, cy + Math.sin(t) * k]);
  }
  return smooth(p, false);
}
function sparkle(cx, cy, s) {
  return `M${f(cx)} ${f(cy - s)}Q${f(cx + s * 0.12)} ${f(cy - s * 0.12)} ${f(cx + s)} ${f(cy)}Q${f(cx + s * 0.12)} ${f(cy + s * 0.12)} ${f(cx)} ${f(cy + s)}Q${f(cx - s * 0.12)} ${f(cy + s * 0.12)} ${f(cx - s)} ${f(cy)}Q${f(cx - s * 0.12)} ${f(cy - s * 0.12)} ${f(cx)} ${f(cy - s)}Z`;
}
function squiggle(x, y, len, amp, r) {
  const p = [];
  for (let t = 0; t <= len; t += len / 9) p.push([x + t, y + Math.sin(t / (len / 9) * 1.6) * amp * (0.8 + r() * 0.4)]);
  return smooth(p, false);
}
function giftBox(x, y, s) {
  const w = s, h = s * 0.8;
  return {
    outline: `M${x} ${y}h${w}v${h}h${-w}Z M${x - s * 0.08} ${y - s * 0.22}h${w + s * 0.16}v${s * 0.22}h${-(w + s * 0.16)}Z M${x + w / 2} ${y - s * 0.22}v${h + s * 0.22}` +
      `M${x + w / 2} ${y - s * 0.22}c${-s * 0.35} ${-s * 0.4} ${-s * 0.6} ${-s * 0.05} ${-s * 0.28} ${s * 0.02}M${x + w / 2} ${y - s * 0.22}c${s * 0.35} ${-s * 0.4} ${s * 0.6} ${-s * 0.05} ${s * 0.28} ${s * 0.02}`,
    fill: `M${x} ${y}h${w}v${h}h${-w}Z`,
  };
}
function flower(cx, cy, R, r) {
  let d = '';
  const n = 5, pr = R * 0.5;
  const off = r() * 1.2;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    const px = cx + Math.cos(a) * R * 0.72, py = cy + Math.sin(a) * R * 0.72;
    d += `M${f(px + pr)} ${f(py)}a${f(pr)} ${f(pr * 0.9)} 0 1 0 ${f(-pr * 2)} 0a${f(pr)} ${f(pr * 0.9)} 0 1 0 ${f(pr * 2)} 0Z`;
  }
  return d;
}
function sun(cx, cy, R, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    d += `M${f(cx + Math.cos(a) * R * 1.3)} ${f(cy + Math.sin(a) * R * 1.3)}L${f(cx + Math.cos(a) * R * (1.75 + r() * 0.3))} ${f(cy + Math.sin(a) * R * (1.75 + r() * 0.3))}`;
  }
  return d;
}
function loopArrow(x, y, s) {
  return `M${x} ${y}C${x + s * 0.6} ${y - s * 0.9} ${x + s * 1.4} ${y + s * 0.5} ${x + s * 0.9} ${y + s * 0.5}C${x + s * 0.5} ${y + s * 0.5} ${x + s * 0.6} ${y - s * 0.3} ${x + s * 1.5} ${y - s * 0.1}M${x + s * 1.25} ${y - s * 0.3}L${x + s * 1.55} ${y - s * 0.08}L${x + s * 1.2} ${y + s * 0.12}`;
}

export function sketchbook(W, H) {
  const r = rng(5);
  const portrait = H > W;
  const gap = 40;
  let defs = grain('sg') + `
    <filter id="pencil" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="3" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="8" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.9 0 0 0 -0.4" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>
    <filter id="pen" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="12" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 0 0 0.05" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>
    <filter id="marker" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="21" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.05 0.3" numOctaves="2" seed="5" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 0" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>
    <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="0.55" stop-color="#8a6f3a" stop-opacity="0"/><stop offset="1" stop-color="#8a6f3a" stop-opacity="0.12"/></radialGradient>`;
  let body = `<rect width="${W}" height="${H}" fill="#fcf9ef"/>`;
  // ruled grid, drawn a little crooked
  let grid = '';
  for (let x = gap * 0.6; x < W; x += gap) grid += `M${f(x)} -10V${H + 10}`;
  for (let y = gap * 0.7; y < H; y += gap) grid += `M-10 ${f(y)}H${W + 10}`;
  body += `<path d="${grid}" stroke="#6f93b8" stroke-opacity="0.5" stroke-width="1.5" fill="none" filter="url(#pencil)"/>`;
  // margin lines
  const mx = portrait ? W * 0.12 : W * 0.07;
  body += `<path d="M${f(mx)} -10V${H + 10}M${f(mx + 9)} -10V${H + 10}" stroke="#e5484d" stroke-opacity="0.6" stroke-width="2" fill="none" filter="url(#pencil)"/>`;

  // doodles: pen outlines with a marker fill that doesn't quite line up
  const items = [];
  const add = (d, fill, col = '#1e293b', w = 2.8) => items.push({ d, fill, col, w });
  const cols = ['#fb7185', '#fbbf24', '#38bdf8', '#a78bfa', '#4ade80', '#fb923c'];
  const placeP = [
    ['star', 0.82, 0.05, 34], ['heart', 0.32, 0.035, 22], ['spiral', 0.62, 0.075, 30], ['sparkle', 0.12, 0.1, 20],
    ['flower', 0.88, 0.2, 30], ['squiggle', 0.55, 0.285, 120], ['gift', 0.1, 0.31, 70], ['sparkle', 0.9, 0.38, 24],
    ['star', 0.15, 0.5, 26], ['sun', 0.86, 0.56, 28], ['heart', 0.22, 0.68, 26], ['loop', 0.64, 0.7, 60],
    ['flower', 0.12, 0.82, 32], ['star', 0.78, 0.84, 30], ['gift', 0.6, 0.92, 74], ['sparkle', 0.3, 0.93, 22],
    ['spiral', 0.9, 0.95, 28], ['heart', 0.45, 0.6, 18], ['sparkle', 0.5, 0.44, 18], ['squiggle', 0.2, 0.96, 110],
  ];
  const placeL = [
    ['star', 0.06, 0.1, 30], ['gift', 0.2, 0.08, 60], ['heart', 0.4, 0.06, 22], ['spiral', 0.62, 0.1, 30], ['flower', 0.9, 0.12, 30],
    ['sparkle', 0.05, 0.45, 22], ['sun', 0.93, 0.45, 26], ['squiggle', 0.45, 0.4, 130],
    ['heart', 0.1, 0.85, 24], ['star', 0.3, 0.9, 28], ['loop', 0.5, 0.88, 60], ['gift', 0.72, 0.84, 62], ['sparkle', 0.95, 0.9, 24], ['flower', 0.18, 0.62, 28],
  ];
  (portrait ? placeP : placeL).forEach(([kind, fx, fy, s0], i) => {
    let s = s0;
    const x = fx * W, y = fy * H, c = cols[i % cols.length];
    s = s * 1.55;
    if (kind === 'star') { const d = star(x, y, s, r() * 0.6, r); add(d, c); }
    else if (kind === 'heart') { const d = heart(x, y, s); add(d, c); }
    else if (kind === 'spiral') add(spiral(x, y, s), null);
    else if (kind === 'sparkle') { const d = sparkle(x, y, s); add(d, c); }
    else if (kind === 'flower') { add(flower(x, y, s, r), c); add(`M${f(x - 3)} ${f(y)}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`, null); add(`M${f(x)} ${f(y + s * 1.1)}c${s * 0.2} ${s * 0.6} ${-s * 0.1} ${s * 1} ${s * 0.1} ${s * 1.6}`, null); }
    else if (kind === 'squiggle') add(squiggle(x, y, s, 7, r), null);
    else if (kind === 'sun') { add(`M${f(x - s)} ${f(y)}a${s} ${s} 0 1 0 ${s * 2} 0a${s} ${s} 0 1 0 ${-s * 2} 0Z`, c); add(sun(x, y, s, r), null); }
    else if (kind === 'loop') add(loopArrow(x, y, s), null, '#e5484d', 3);
    else if (kind === 'gift') { const g = giftBox(x, y, s); add(g.fill, c, 'none'); add(g.outline, null); }
  });
  let fills = '', lines = '';
  for (const it of items) {
    if (it.fill) fills += `<path d="${it.d}" fill="${it.fill}" fill-opacity="0.55" stroke="none" transform="translate(${f(2 + r() * 3)} ${f(2 + r() * 3)})"/>`;
    if (it.col !== 'none') lines += `<path d="${it.d}" fill="none" stroke="${it.col}" stroke-width="${it.w}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.82"/>`;
  }
  // a yellow highlighter stroke or two
  const hl = portrait
    ? `<path d="M${f(W * 0.22)} ${f(H * 0.145)}Q${f(W * 0.5)} ${f(H * 0.135)} ${f(W * 0.76)} ${f(H * 0.15)}" stroke="#fde047" stroke-opacity="0.5" stroke-width="22" fill="none" stroke-linecap="round" filter="url(#marker)"/>
       <path d="M${f(W * 0.3)} ${f(H * 0.875)}Q${f(W * 0.55)} ${f(H * 0.865)} ${f(W * 0.8)} ${f(H * 0.88)}" stroke="#86efac" stroke-opacity="0.5" stroke-width="20" fill="none" stroke-linecap="round" filter="url(#marker)"/>`
    : `<path d="M${f(W * 0.25)} ${f(H * 0.24)}Q${f(W * 0.5)} ${f(H * 0.22)} ${f(W * 0.78)} ${f(H * 0.25)}" stroke="#fde047" stroke-opacity="0.5" stroke-width="22" fill="none" stroke-linecap="round" filter="url(#marker)"/>`;
  body += hl + `<g filter="url(#marker)">${fills}</g><g filter="url(#pen)">${lines}</g>`;
  body += `<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" filter="url(#sgfib)" opacity="0.1"/><rect width="${W}" height="${H}" filter="url(#sg)" opacity="0.3"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`;
}
