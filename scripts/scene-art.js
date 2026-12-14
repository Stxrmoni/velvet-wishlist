// Source drawings for the scene themes. The app does NOT load this file: drawing these live
// froze iPhones (some have 1,000+ shapes and blur effects). They are turned into the WebP
// pictures in public/scenes/<kind>-l.webp (1500x930) and <kind>-p.webp (900x1500) by drawing
// each SVG onto a canvas in a browser and saving canvas.toDataURL('image/webp', 0.8).
// After editing a scene here, re-make its two pictures.
// Background scenes for the themed worlds.
//
// Each scene is a function (W, H) -> SVG string, so the same artwork can be
// laid out for a tall phone screen (portrait) or a wide desktop (landscape)
// instead of being cropped. Everything is original, generic artwork that
// evokes a subject through shapes and colour; there are no logos, names or
// copied characters.

const lerp = (a, b, t) => a + (b - a) * t;
const f = (n) => Math.round(n * 10) / 10;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const pts = (arr) => arr.map((p) => `${f(p[0])},${f(p[1])}`).join(' ');

const GLOW = (id, blur) =>
  `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter>`;

// ---------------------------------------------------------------- soccer
function soccer(W, H) {
  const r = rng(11);
  const y0 = H * 0.36;
  const xl = (t) => lerp(W * 0.2, -W * 0.4, t);
  const xr = (t) => lerp(W * 0.8, W * 1.4, t);
  const yAt = (t) => lerp(y0, H, t);
  const P = (u, t) => [lerp(xl(t), xr(t), u), yAt(t)];

  let s = '';
  // night sky
  s += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  // stands behind the far goal, with a crowd of coloured dots
  const standTop = H * 0.17;
  s += `<rect y="${f(standTop)}" width="${W}" height="${f(y0 - standTop)}" fill="url(#stand)"/>`;
  const crowd = ['#ef4444', '#f8fafc', '#facc15', '#3b82f6', '#f97316', '#e2e8f0', '#22c55e'];
  const rows = 7;
  for (let row = 0; row < rows; row++) {
    const y = lerp(standTop + 10, y0 - 22, row / (rows - 1));
    for (let x = (row % 2) * 5; x < W; x += 10) {
      s += `<circle cx="${x}" cy="${f(y + r() * 3)}" r="${f(2 + r() * 1.2)}" fill="${pick(r, crowd)}" opacity="${f(0.45 + r() * 0.4)}"/>`;
    }
  }
  // advertising boards
  const boards = ['#1d4ed8', '#dc2626', '#facc15', '#0ea5e9', '#f8fafc'];
  for (let x = 0, i = 0; x < W; x += W / 9, i++) {
    s += `<rect x="${f(x)}" y="${f(y0 - 18)}" width="${f(W / 9 - 3)}" height="14" fill="${boards[i % boards.length]}" opacity="0.85"/>`;
  }
  // floodlights
  for (const fx of [W * 0.1, W * 0.9]) {
    s += `<circle cx="${f(fx)}" cy="${f(H * 0.07)}" r="${f(W * 0.28)}" fill="url(#flood)"/>`;
    for (let i = 0; i < 6; i++) {
      s += `<circle cx="${f(fx - 14 + (i % 3) * 14)}" cy="${f(H * 0.07 - 6 + Math.floor(i / 3) * 12)}" r="4.5" fill="#fffbeb"/>`;
    }
    s += `<polygon points="${pts([[fx - 24, H * 0.09], [fx + 24, H * 0.09], [lerp(fx, W / 2, 0.55) + W * 0.38, H], [lerp(fx, W / 2, 0.55) - W * 0.38, H]])}" fill="url(#beam)"/>`;
  }
  // pitch surround and mown stripes (spacing grows toward the camera)
  s += `<rect y="${f(y0)}" width="${W}" height="${f(H - y0)}" fill="#14532d"/>`;
  const n = 14;
  for (let k = 0; k < n; k++) {
    const ta = Math.pow(k / n, 1.55);
    const tb = Math.pow((k + 1) / n, 1.55);
    s += `<polygon points="${pts([[xl(ta), yAt(ta)], [xr(ta), yAt(ta)], [xr(tb), yAt(tb)], [xl(tb), yAt(tb)]])}" fill="${k % 2 ? '#15803d' : '#166534'}"/>`;
  }
  // markings
  const line = (a, b) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`;
  const box = (u0, u1, t0, t1) =>
    `<polygon points="${pts([P(u0, t0), P(u1, t0), P(u1, t1), P(u0, t1)])}"/>`;
  s += `<g stroke="#f8fafc" stroke-width="3" fill="none" stroke-linejoin="round" opacity="0.85">`;
  s += line(P(0, 0), P(1, 0)) + line(P(0, 0), P(0, 1)) + line(P(1, 0), P(1, 1));
  s += line(P(0, 0.6), P(1, 0.6));
  s += box(0.2, 0.8, 0, 0.19) + box(0.36, 0.64, 0, 0.075);
  const cc = P(0.5, 0.6);
  const crx = (xr(0.6) - xl(0.6)) * 0.17;
  s += `<ellipse cx="${f(cc[0])}" cy="${f(cc[1])}" rx="${f(crx)}" ry="${f(crx * 0.3)}"/>`;
  s += `</g><ellipse cx="${f(cc[0])}" cy="${f(cc[1])}" rx="4" ry="2" fill="#f8fafc" opacity="0.9"/>`;
  // goal with net
  const g0 = P(0.44, 0), g1 = P(0.56, 0), gh = H * 0.06;
  s += `<g stroke="#f8fafc" stroke-width="1" opacity="0.4">`;
  for (let i = 0; i <= 8; i++) s += line([lerp(g0[0], g1[0], i / 8), g0[1] - gh], [lerp(g0[0], g1[0], i / 8), g0[1]]);
  for (let i = 0; i <= 4; i++) s += line([g0[0], g0[1] - (gh * i) / 4], [g1[0], g0[1] - (gh * i) / 4]);
  s += `</g><polyline points="${pts([g0, [g0[0], g0[1] - gh], [g1[0], g1[1] - gh], g1])}" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linejoin="round"/>`;
  // ball
  const bx = W * 0.7, by = H * 0.9, br = Math.min(W, H) * 0.075;
  s += `<ellipse cx="${f(bx + br * 0.2)}" cy="${f(by + br * 0.95)}" rx="${f(br * 1.1)}" ry="${f(br * 0.28)}" fill="#000" opacity="0.35"/>`;
  s += `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(br)}" fill="url(#ball)"/>`;
  const pent = (cx, cy, rad, rot) =>
    pts(Array.from({ length: 5 }, (_, i) => [cx + rad * Math.cos(rot + (i * 2 * Math.PI) / 5), cy + rad * Math.sin(rot + (i * 2 * Math.PI) / 5)]));
  s += `<g fill="#1f2937" stroke="#1f2937" stroke-width="1.5" stroke-linejoin="round">`;
  s += `<polygon points="${pent(bx, by, br * 0.38, -Math.PI / 2)}"/>`;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5 + Math.PI / 5;
    s += `<polygon points="${pent(bx + br * 0.98 * Math.cos(a), by + br * 0.98 * Math.sin(a), br * 0.36, a + Math.PI)}" clip-path="url(#bc)"/>`;
    const a2 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    s += `<line x1="${f(bx + br * 0.38 * Math.cos(a2))}" y1="${f(by + br * 0.38 * Math.sin(a2))}" x2="${f(bx + br * 0.66 * Math.cos(a2))}" y2="${f(by + br * 0.66 * Math.sin(a2))}"/>`;
  }
  s += `</g>`;
  s += `<rect width="${W}" height="${H}" fill="url(#vig)"/>`;

  const defs = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b1f"/><stop offset="1" stop-color="#16264d"/></linearGradient>
    <linearGradient id="stand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#27324a"/></linearGradient>
    <radialGradient id="flood"><stop offset="0" stop-color="#fef9c3" stop-opacity="0.75"/><stop offset="1" stop-color="#fef9c3" stop-opacity="0"/></radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef9c3" stop-opacity="0.16"/><stop offset="1" stop-color="#fef9c3" stop-opacity="0"/></linearGradient>
    <radialGradient id="ball" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cbd5e1"/></radialGradient>
    <clipPath id="bc"><circle cx="${f(bx)}" cy="${f(by)}" r="${f(br)}"/></clipPath>
    <radialGradient id="vig" cx="0.5" cy="0.55" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>`;
  return wrap(W, H, s, defs);
}

// -------------------------------------------------------------- star wars
function starwars(W, H) {
  const r = rng(5);
  let s = `<rect width="${W}" height="${H}" fill="#02030a"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#neb1)"/><rect width="${W}" height="${H}" fill="url(#neb2)"/>`;
  // starfield
  for (let i = 0; i < 230; i++) {
    const big = r() > 0.94;
    const col = pick(r, ['#ffffff', '#ffffff', '#bfdbfe', '#fde68a', '#fecaca']);
    s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(big ? 1.8 + r() : 0.5 + r() * 0.9)}" fill="${col}" opacity="${f(0.35 + r() * 0.65)}"/>`;
  }
  // hyperspace streaks
  const cx = W / 2, cy = H * 0.34, maxR = Math.hypot(W, H);
  s += `<g stroke-linecap="round">`;
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const r1 = maxR * (0.28 + r() * 0.3);
    const r2 = r1 + maxR * (0.04 + r() * 0.1);
    s += `<line x1="${f(cx + r1 * Math.cos(a))}" y1="${f(cy + r1 * Math.sin(a))}" x2="${f(cx + r2 * Math.cos(a))}" y2="${f(cy + r2 * Math.sin(a))}" stroke="${r() > 0.5 ? '#bfdbfe' : '#ffffff'}" stroke-width="${f(0.8 + r() * 1.4)}" opacity="${f(0.12 + r() * 0.35)}"/>`;
  }
  s += `</g>`;
  // planet along the bottom
  const rad = W * 1.05, vis = H * 0.27, pcy = H - vis + rad;
  s += `<circle cx="${f(W / 2)}" cy="${f(pcy)}" r="${f(rad + 6)}" fill="none" stroke="#7dd3fc" stroke-width="10" opacity="0.55" filter="url(#blur6)"/>`;
  s += `<circle cx="${f(W / 2)}" cy="${f(pcy)}" r="${f(rad)}" fill="url(#planet)"/>`;
  // soft cloud bands on the planet
  for (let i = 0; i < 6; i++) {
    const y = H - vis + 24 + i * (vis / 7);
    s += `<ellipse cx="${f(W * (0.2 + r() * 0.6))}" cy="${f(y)}" rx="${f(W * (0.2 + r() * 0.3))}" ry="${f(3 + r() * 5)}" fill="#bfdbfe" opacity="${f(0.05 + r() * 0.08)}"/>`;
  }
  // wedge-shaped capital ships
  const ship = (x, y, L, rot, op) => {
    const body = pts([[L, 0], [-L * 0.55, -L * 0.3], [-L * 0.7, -L * 0.12], [-L * 0.7, L * 0.12], [-L * 0.55, L * 0.3]]);
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})" opacity="${op}">
      <polygon points="${body}" fill="#0a1020" stroke="#93c5fd" stroke-opacity="0.45" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="${pts([[L * 0.1, 0], [-L * 0.45, -L * 0.1], [-L * 0.45, L * 0.1]])}" fill="#1e293b"/>
      <rect x="${f(-L * 0.62)}" y="${f(-L * 0.08)}" width="${f(L * 0.12)}" height="${f(L * 0.16)}" fill="#0a1020"/>
      <circle cx="${f(-L * 0.74)}" cy="${f(-L * 0.07)}" r="${f(L * 0.06)}" fill="#7dd3fc" filter="url(#blur3)"/>
      <circle cx="${f(-L * 0.74)}" cy="${f(L * 0.07)}" r="${f(L * 0.06)}" fill="#7dd3fc" filter="url(#blur3)"/>
    </g>`;
  };
  s += ship(W * 0.66, H * 0.56, Math.min(W, H) * 0.22, -14, 1);
  s += ship(W * 0.27, H * 0.64, Math.min(W, H) * 0.13, 8, 0.95);
  s += ship(W * 0.86, H * 0.7, Math.min(W, H) * 0.07, -22, 0.9);
  // small fighters with trails
  for (let i = 0; i < 6; i++) {
    const x = W * (0.1 + r() * 0.8), y = H * (0.42 + r() * 0.25);
    s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 26 - r() * 30)}" y2="${f(y + 8 + r() * 8)}" stroke="#7dd3fc" stroke-width="1.6" opacity="0.5" stroke-linecap="round"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="#fff"/>`;
  }
  // two crossed energy blades
  const blade = (x1, y1, x2, y2, col, glow) => `
    <line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${glow}" stroke-width="16" stroke-linecap="round" opacity="0.65" filter="url(#blur6)"/>
    <line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${col}" stroke-width="7" stroke-linecap="round"/>
    <line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  const hilt = (x, y, ang) =>
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${ang})"><rect x="-4" y="0" width="8" height="${f(Math.min(W, H) * 0.07)}" rx="2" fill="#94a3b8"/><rect x="-5" y="${f(Math.min(W, H) * 0.02)}" width="10" height="4" fill="#475569"/></g>`;
  const bl = Math.min(W, H) * 0.34;
  const bx = W / 2, by = H * 0.14;
  s += blade(bx - bl * 0.8, by + bl * 0.5, bx + bl * 0.8, by - bl * 0.5, '#38bdf8', '#0ea5e9');
  s += blade(bx + bl * 0.8, by + bl * 0.5, bx - bl * 0.8, by - bl * 0.5, '#f87171', '#ef4444');
  const hl = Math.min(W, H) * 0.07;
  s += hilt(bx - bl * 0.8, by + bl * 0.5 + 2, 32);
  s += hilt(bx + bl * 0.8, by + bl * 0.5 + 2, -32);

  const defs = `
    <radialGradient id="neb1" cx="0.8" cy="0.25" r="0.7"><stop offset="0" stop-color="#312e81" stop-opacity="0.55"/><stop offset="1" stop-color="#312e81" stop-opacity="0"/></radialGradient>
    <radialGradient id="neb2" cx="0.15" cy="0.55" r="0.6"><stop offset="0" stop-color="#7f1d1d" stop-opacity="0.32"/><stop offset="1" stop-color="#7f1d1d" stop-opacity="0"/></radialGradient>
    <radialGradient id="planet" cx="0.5" cy="0" r="0.7"><stop offset="0" stop-color="#3b82f6"/><stop offset="0.25" stop-color="#1d4ed8"/><stop offset="0.6" stop-color="#172554"/><stop offset="1" stop-color="#050816"/></radialGradient>
    ${GLOW('blur6', 6)}${GLOW('blur3', 2.5)}`;
  return wrap(W, H, s, defs);
}

// --------------------------------------------------------------- fortnite
function fortnite(W, H) {
  const r = rng(23);
  let s = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  // storm eye, top right
  const sx = W * 0.8, sy = H * 0.1, sr = Math.min(W, H) * 0.55;
  s += `<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}" fill="url(#storm)"/>`;
  for (let i = 0; i < 7; i++) {
    const rr = sr * (0.25 + i * 0.12);
    s += `<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(rr)}" fill="none" stroke="#e9d5ff" stroke-width="${f(1.5 + r() * 2)}" stroke-dasharray="${f(30 + r() * 80)} ${f(20 + r() * 60)}" opacity="${f(0.14 + r() * 0.16)}" transform="rotate(${f(i * 47)} ${f(sx)} ${f(sy)})"/>`;
  }
  // lightning
  const bolt = (x, y, len) => {
    let d = `M${f(x)} ${f(y)}`;
    let cx = x, cy = y;
    for (let i = 0; i < 6; i++) {
      cx += (r() - 0.5) * 36;
      cy += len / 6;
      d += ` L${f(cx)} ${f(cy)}`;
    }
    return `<path d="${d}" fill="none" stroke="#f5d0fe" stroke-width="7" opacity="0.7" filter="url(#blur4)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>`;
  };
  s += bolt(sx - sr * 0.3, sy + sr * 0.1, H * 0.2) + bolt(sx + sr * 0.15, sy + sr * 0.2, H * 0.16);
  // distant low-poly mountains
  const hy = H * 0.62;
  let m = `M0 ${f(hy)}`;
  for (let x = 0; x <= W + 60; x += 60) m += ` L${x} ${f(hy - 20 - r() * H * 0.1)} L${x + 30} ${f(hy - 6)}`;
  s += `<path d="${m} L${W} ${H} L0 ${H} Z" fill="#6d28d9" opacity="0.55"/>`;
  // clouds
  const cloud = (x, y, k) =>
    `<g fill="#fff" opacity="0.85">${[[0, 0, 60], [50, -14, 48], [95, 2, 56], [40, 12, 50]].map(([dx, dy, rx]) => `<ellipse cx="${f(x + dx * k)}" cy="${f(y + dy * k)}" rx="${f(rx * k)}" ry="${f(rx * 0.42 * k)}"/>`).join('')}</g>`;
  s += cloud(W * 0.05, H * 0.8, W / 700) + cloud(W * 0.62, H * 0.87, W / 640) + cloud(W * 0.32, H * 0.95, W / 760);

  // floating island (low-poly)
  const island = (cx, cy, w, k) => {
    const hw = w / 2;
    const top = [[-hw, 0], [-hw * 0.7, -hw * 0.16], [-hw * 0.2, -hw * 0.22], [hw * 0.3, -hw * 0.18], [hw * 0.85, -hw * 0.08], [hw, 0], [hw * 0.6, hw * 0.12], [0, hw * 0.16], [-hw * 0.6, hw * 0.1]];
    const T = (p) => [cx + p[0], cy + p[1]];
    let g = '';
    const tipY = cy + hw * 1.15;
    const under = [T([-hw, 0]), T([-hw * 0.6, hw * 0.1]), T([0, hw * 0.16]), T([hw * 0.6, hw * 0.12]), T([hw, 0])];
    const tip = [cx + hw * 0.05, tipY];
    under.slice(0, -1).forEach((p, i) => {
      g += `<polygon points="${pts([p, under[i + 1], tip])}" fill="${['#78350f', '#92400e', '#7c2d12', '#a16207'][i % 4]}" stroke="#451a03" stroke-width="1" stroke-opacity="0.5" stroke-linejoin="round"/>`;
    });
    const c = T([0, -hw * 0.02]);
    top.forEach((p, i) => {
      const q = top[(i + 1) % top.length];
      g += `<polygon points="${pts([T(p), T(q), c])}" fill="${['#4ade80', '#22c55e', '#16a34a', '#86efac', '#22c55e'][i % 5]}" stroke="#14532d" stroke-width="1" stroke-opacity="0.35" stroke-linejoin="round"/>`;
    });
    const tree = (tx, ty, th) => `<rect x="${f(tx - 2)}" y="${f(ty - 2)}" width="4" height="${f(th * 0.25)}" fill="#78350f"/>` +
      [0, 1, 2].map((j) => `<polygon points="${pts([[tx, ty - th + j * th * 0.26], [tx - th * (0.2 + j * 0.1), ty - th * 0.2 + j * th * 0.06 - th * 0.12 * (2 - j)], [tx + th * (0.2 + j * 0.1), ty - th * 0.2 + j * th * 0.06 - th * 0.12 * (2 - j)]])}" fill="${['#15803d', '#166534', '#14532d'][j]}"/>`).join('');
    g += tree(cx - hw * 0.4, cy - hw * 0.04, hw * 0.4) + tree(cx - hw * 0.22, cy + hw * 0.02, hw * 0.3) + tree(cx + hw * 0.42, cy - hw * 0.05, hw * 0.34);
    g += `<polygon points="${pts([[cx + hw * 0.05, cy - hw * 0.05], [cx + hw * 0.16, cy - hw * 0.14], [cx + hw * 0.26, cy - hw * 0.05], [cx + hw * 0.2, cy + hw * 0.02]])}" fill="#94a3b8" stroke="#475569" stroke-width="1"/>`;
    return g;
  };
  s += island(W * 0.5, H * 0.66, W * 0.7, 1);
  s += island(W * 0.12, H * 0.42, W * 0.24, 1);

  // supply crate under balloons
  const kx = W * 0.8, ky = H * 0.46;
  s += `<g stroke="#334155" stroke-width="1.2">`;
  [[-26, -78, '#f43f5e'], [0, -92, '#38bdf8'], [26, -78, '#facc15']].forEach(([dx, dy, col]) => {
    s += `<line x1="${f(kx + dx)}" y1="${f(ky + dy + 22)}" x2="${f(kx)}" y2="${f(ky - 4)}"/>`;
  });
  s += `</g>`;
  [[-26, -78, '#f43f5e'], [0, -92, '#38bdf8'], [26, -78, '#facc15']].forEach(([dx, dy, col]) => {
    s += `<ellipse cx="${f(kx + dx)}" cy="${f(ky + dy)}" rx="19" ry="23" fill="${col}"/><ellipse cx="${f(kx + dx - 6)}" cy="${f(ky + dy - 8)}" rx="5" ry="8" fill="#fff" opacity="0.4"/>`;
  });
  s += `<rect x="${f(kx - 20)}" y="${f(ky - 4)}" width="40" height="34" fill="#fbbf24" stroke="#78350f" stroke-width="2.5"/><path d="M${f(kx - 20)} ${f(ky - 4)} L${f(kx + 20)} ${f(ky + 30)} M${f(kx + 20)} ${f(ky - 4)} L${f(kx - 20)} ${f(ky + 30)}" stroke="#78350f" stroke-width="2"/>`;

  // glider
  const gx = W * 0.3, gy = H * 0.24, gw = Math.min(W, H) * 0.2;
  s += `<g stroke="#e2e8f0" stroke-width="1.3" opacity="0.9">`;
  for (let i = 0; i <= 4; i++) s += `<line x1="${f(gx - gw + (i * gw) / 2)}" y1="${f(gy)}" x2="${f(gx)}" y2="${f(gy + gw * 0.95)}"/>`;
  s += `</g>`;
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const a0 = Math.PI + (i * Math.PI) / segs, a1 = Math.PI + ((i + 1) * Math.PI) / segs;
    s += `<path d="M${f(gx + gw * Math.cos(a0))} ${f(gy + gw * 0.55 * Math.sin(a0))} A${f(gw)} ${f(gw * 0.55)} 0 0 1 ${f(gx + gw * Math.cos(a1))} ${f(gy + gw * 0.55 * Math.sin(a1))} L${f(gx)} ${f(gy)} Z" fill="${['#f43f5e', '#fde047', '#38bdf8', '#a78bfa', '#f43f5e'][i]}"/>`;
  }
  s += `<circle cx="${f(gx)}" cy="${f(gy + gw * 0.98)}" r="5" fill="#1e293b"/><rect x="${f(gx - 3.5)}" y="${f(gy + gw * 0.98 + 4)}" width="7" height="11" rx="2" fill="#334155"/>`;

  const defs = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1065"/><stop offset="0.3" stop-color="#6d28d9"/><stop offset="0.6" stop-color="#38bdf8"/><stop offset="1" stop-color="#bae6fd"/></linearGradient>
    <radialGradient id="storm"><stop offset="0" stop-color="#1e0a3c" stop-opacity="0.9"/><stop offset="0.55" stop-color="#581c87" stop-opacity="0.65"/><stop offset="1" stop-color="#7e22ce" stop-opacity="0"/></radialGradient>
    ${GLOW('blur4', 4)}`;
  return wrap(W, H, s, defs);
}

// ----------------------------------------------------------------- roblox
function roblox(W, H) {
  const r = rng(31);
  const yh = H * 0.46;
  let s = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  s += `<circle cx="${f(W * 0.18)}" cy="${f(H * 0.12)}" r="${f(Math.min(W, H) * 0.07)}" fill="#fde047"/>`;
  // blocky clouds
  const cloud = (x, y, k) =>
    `<g fill="#fff" opacity="0.95"><rect x="${f(x)}" y="${f(y)}" width="${f(120 * k)}" height="${f(26 * k)}" rx="${f(13 * k)}"/><rect x="${f(x + 24 * k)}" y="${f(y - 18 * k)}" width="${f(70 * k)}" height="${f(30 * k)}" rx="${f(14 * k)}"/></g>`;
  s += cloud(W * 0.55, H * 0.1, W / 600) + cloud(W * 0.08, H * 0.28, W / 750) + cloud(W * 0.7, H * 0.34, W / 900);
  // baseplate
  s += `<rect y="${f(yh)}" width="${W}" height="${f(H - yh)}" fill="#4caf3d"/>`;
  s += `<rect y="${f(yh)}" width="${W}" height="${f((H - yh) * 0.18)}" fill="url(#haze)"/>`;
  const rowsN = 15;
  for (let k = 0; k < rowsN; k++) {
    const t = Math.pow((k + 0.5) / rowsN, 1.7);
    const y = lerp(yh + 6, H + 20, t);
    const w = lerp(7, 70, t);
    const step = w * 2.5;
    for (let x = (k % 2) * (step / 2) - step; x < W + step; x += step) {
      s += `<ellipse cx="${f(x)}" cy="${f(y + w * 0.22)}" rx="${f(w)}" ry="${f(w * 0.38)}" fill="#2f7a2a"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w * 0.38)}" fill="#6fd25a"/><ellipse cx="${f(x - w * 0.18)}" cy="${f(y - w * 0.06)}" rx="${f(w * 0.45)}" ry="${f(w * 0.14)}" fill="#a3e68f" opacity="0.7"/>`;
    }
  }
  // bricks
  const brick = (x, y, w, h, col, dark, light) => {
    const d = h * 0.38;
    let b = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${col}"/>`;
    b += `<polygon points="${pts([[x, y], [x + d * 0.7, y - d], [x + w + d * 0.7, y - d], [x + w, y]])}" fill="${light}"/>`;
    b += `<polygon points="${pts([[x + w, y], [x + w + d * 0.7, y - d], [x + w + d * 0.7, y + h - d], [x + w, y + h]])}" fill="${dark}"/>`;
    const n = Math.max(2, Math.round(w / 44));
    for (let i = 0; i < n; i++) {
      const sx = x + d * 0.35 + ((i + 0.5) * w) / n, sy = y - d * 0.5;
      b += `<ellipse cx="${f(sx)}" cy="${f(sy + 4)}" rx="${f(w / n / 3.2)}" ry="${f(w / n / 7)}" fill="${dark}"/><ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(w / n / 3.2)}" ry="${f(w / n / 7)}" fill="${light}"/>`;
    }
    return b;
  };
  const bw = Math.min(W, H) * 0.19, bh = bw * 0.5;
  const tower = (x, y, cols) => cols.map((c, i) => brick(x + (i % 2) * bw * 0.08, y - (i + 1) * bh, bw, bh, c[0], c[1], c[2])).join('');
  const yb = H * 0.74;
  s += tower(W * 0.04, yb, [['#e53935', '#a62a27', '#ff6f69'], ['#fdd835', '#c0a22a', '#ffee77'], ['#1e88e5', '#1565a8', '#5eb0ff']]);
  s += tower(W * 0.74, yb + bh * 0.8, [['#43a047', '#2f7a33', '#7ad17f'], ['#e53935', '#a62a27', '#ff6f69'], ['#fb8c00', '#b86800', '#ffb74d'], ['#fdd835', '#c0a22a', '#ffee77']]);
  // blocky tree
  const tx = W * 0.62, ty = H * 0.55, tk = Math.min(W, H) * 0.035;
  s += `<rect x="${f(tx - tk * 0.5)}" y="${f(ty)}" width="${f(tk)}" height="${f(tk * 2.2)}" fill="#8d5a2b"/><rect x="${f(tx - tk * 1.6)}" y="${f(ty - tk * 1.8)}" width="${f(tk * 3.2)}" height="${f(tk * 2)}" fill="#2e9e44"/><rect x="${f(tx - tk)}" y="${f(ty - tk * 3.2)}" width="${f(tk * 2)}" height="${f(tk * 1.6)}" fill="#3dbb55"/>`;
  // two blocky avatars
  const avatar = (x, y, k, shirt, pants) => {
    const u = k * 10;
    return `<g>
      <rect x="${f(x - u * 1.1)}" y="${f(y + u * 1.9)}" width="${f(u * 1.05)}" height="${f(u * 2.2)}" fill="${pants}"/><rect x="${f(x + u * 0.05)}" y="${f(y + u * 1.9)}" width="${f(u * 1.05)}" height="${f(u * 2.2)}" fill="${pants}"/>
      <rect x="${f(x - u * 2.2)}" y="${f(y - u * 0.1)}" width="${f(u * 1)}" height="${f(u * 2)}" fill="#fcd34d"/><rect x="${f(x + u * 1.2)}" y="${f(y - u * 0.1)}" width="${f(u * 1)}" height="${f(u * 2)}" fill="#fcd34d"/>
      <rect x="${f(x - u * 1.2)}" y="${f(y - u * 0.1)}" width="${f(u * 2.4)}" height="${f(u * 2)}" fill="${shirt}"/>
      <rect x="${f(x - u * 1)}" y="${f(y - u * 2.2)}" width="${f(u * 2)}" height="${f(u * 2)}" rx="${f(u * 0.2)}" fill="#fcd34d"/>
      <circle cx="${f(x - u * 0.38)}" cy="${f(y - u * 1.4)}" r="${f(u * 0.14)}" fill="#1f2937"/><circle cx="${f(x + u * 0.38)}" cy="${f(y - u * 1.4)}" r="${f(u * 0.14)}" fill="#1f2937"/>
      <path d="M${f(x - u * 0.5)} ${f(y - u * 0.85)} Q${f(x)} ${f(y - u * 0.4)} ${f(x + u * 0.5)} ${f(y - u * 0.85)}" stroke="#1f2937" stroke-width="${f(u * 0.12)}" fill="none" stroke-linecap="round"/>
    </g>`;
  };
  const ak = Math.min(W, H) / 260;
  s += avatar(W * 0.42, H * 0.6, ak, '#7c3aed', '#16a34a') + avatar(W * 0.54, H * 0.63, ak * 1.15, '#f97316', '#1d4ed8');
  const defs = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#dff4ff"/></linearGradient>
    <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity="0.7"/><stop offset="1" stop-color="#e0f2fe" stop-opacity="0"/></linearGradient>`;
  return wrap(W, H, s, defs);
}

// -------------------------------------------------------------- minecraft
function minecraft(W, H) {
  const r = rng(43);
  const cols = W < H ? 20 : 34;
  const u = W / cols;
  const rowsN = Math.ceil(H / u);
  const top = Math.round(rowsN * 0.4);
  const R = (c, row, w, h, fill, op) => `<rect x="${f(c * u)}" y="${f(row * u)}" width="${f(w * u)}" height="${f(h * u)}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
  let s = '';
  // sky bands
  const sky = ['#4aa8ec', '#5bb4ef', '#6cbff2', '#7ecaf4', '#90d4f6', '#a3def8'];
  const skyRows = top + 2;
  sky.forEach((c, i) => (s += R(0, (i * skyRows) / sky.length, cols, skyRows / sky.length + 0.05, c)));
  // square clouds
  [[2, 5, 5], [9, 7, 6], [cols - 7, 4, 5]].forEach(([c, row, w]) => {
    s += R(c, row, w, 1, '#fff', 0.92) + R(c + 1, row - 1, w - 2, 1, '#fff', 0.92) + R(c - 1 < 0 ? 0 : c - 1, row + 1, w, 1, '#e6f3fb', 0.9);
  });
  const sunC = Math.round(cols * 0.55);
  s += R(sunC, 1, 3, 3, '#fff7b0') + R(sunC + 0.5, 1.5, 2, 2, '#fde047');
  // terrain heights
  const surf = [];
  let h = top;
  for (let c = 0; c < cols; c++) {
    h += pick(r, [-1, 0, 0, 0, 1]);
    h = Math.max(top - 2, Math.min(top + 2, h));
    surf.push(h);
  }
  // trees
  let last = -9;
  for (let c = 2; c < cols - 2; c++) {
    if (c - last > 4 && r() < 0.28) {
      last = c;
      const g = surf[c];
      s += R(c, g - 4, 1, 4, '#6b4a2b');
      s += R(c - 2, g - 6, 5, 2, '#2f8f2f') + R(c - 1, g - 8, 3, 2, '#3fa43c');
      s += R(c - 2, g - 6, 5, 0.25, '#58c254', 0.8);
    }
  }
  // ground
  const stone = ['#7f7f7f', '#8a8a8a', '#757575'];
  for (let c = 0; c < cols; c++) {
    const g = surf[c];
    s += R(c, g, 1, rowsN - g + 1, '#8b5e3c');
    s += R(c, g, 1, 1, '#5fa83a') + R(c, g, 1, 0.28, '#7fd05a');
    for (let row = g + 4; row <= rowsN; row++) {
      s += R(c, row, 1, 1, pick(r, stone));
    }
    for (let row = g + 1; row <= rowsN; row++) {
      if (r() < 0.4) s += R(c + r() * 0.7, row + r() * 0.7, 0.25 + r() * 0.15, 0.25 + r() * 0.15, row < g + 4 ? '#6e4a2e' : '#666', 0.8);
    }
  }
  // ores
  const ores = [['#1c1c1c', 3], ['#d8af93', 2], ['#fcee4b', 1], ['#5decf5', 1], ['#e63232', 2]];
  for (let c = 0; c < cols; c++) {
    for (let row = surf[c] + 5; row <= rowsN; row++) {
      if (r() < 0.07) {
        const [col] = pick(r, ores);
        for (let i = 0; i < 4; i++) s += R(c + 0.1 + (i % 2) * 0.45, row + 0.1 + Math.floor(i / 2) * 0.45, 0.32, 0.32, col);
      }
    }
  }
  // lava pocket
  const lc = Math.floor(cols * 0.55), lr = Math.min(rowsN - 1, surf[lc] + 11);
  s += R(lc, lr, 3, 2, '#f97316') + R(lc + 1, lr, 1, 1, '#fde047') + R(lc, lr + 1, 2, 1, '#ea580c');
  // cave
  const cc = Math.floor(cols * 0.2), cr = surf[cc] + 7;
  s += R(cc, cr, 3, 2, '#262626') + R(cc + 3, cr + 1, 1, 1, '#262626');
  // block grid on the ground
  for (let c = 0; c < cols; c++) {
    s += `<rect x="${f(c * u)}" y="${f(surf[c] * u)}" width="${f(u)}" height="${f(H - surf[c] * u)}" fill="url(#grid)"/>`;
  }
  const defs = `<pattern id="grid" width="${f(u)}" height="${f(u)}" patternUnits="userSpaceOnUse"><path d="M${f(u)} 0H0V${f(u)}" fill="none" stroke="#000" stroke-opacity="0.14" stroke-width="1.2"/></pattern>`;
  return wrap(W, H, s, defs, 'crispEdges');
}

// ----------------------------------------------------------------- rookie
function rookie(W, H) {
  const r = rng(61);
  let s = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  // police-light glow
  s += `<circle cx="${f(W * 0.08)}" cy="${f(H * 0.05)}" r="${f(W * 0.6)}" fill="url(#red)"/><circle cx="${f(W * 0.92)}" cy="${f(H * 0.05)}" r="${f(W * 0.6)}" fill="url(#blue)"/>`;
  // helicopter searchlight
  s += `<polygon points="${pts([[W * 0.78, 0], [W * 0.84, 0], [W * 0.3, H * 0.78], [W * 0.05, H * 0.78]])}" fill="url(#search)"/>`;
  // stars
  for (let i = 0; i < 40; i++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H * 0.3)}" r="${f(0.5 + r())}" fill="#fff" opacity="${f(0.2 + r() * 0.5)}"/>`;
  // skyline layers
  const hz = H * 0.7;
  const layer = (base, minH, maxH, col, win, seed) => {
    const q = rng(seed);
    let g = '';
    for (let x = -10; x < W; ) {
      const w = 28 + q() * 56, h = minH + q() * (maxH - minH);
      g += `<rect x="${f(x)}" y="${f(base - h)}" width="${f(w)}" height="${f(h)}" fill="${col}"/>`;
      if (q() > 0.82) g += `<rect x="${f(x + w / 2 - 1)}" y="${f(base - h - 26)}" width="2" height="26" fill="${col}"/><circle cx="${f(x + w / 2)}" cy="${f(base - h - 26)}" r="2.4" fill="#ef4444" filter="url(#b2)"/>`;
      if (win) {
        for (let wy = base - h + 8; wy < base - 6; wy += 11) {
          for (let wx = x + 5; wx < x + w - 6; wx += 9) {
            if (q() > 0.62) g += `<rect x="${f(wx)}" y="${f(wy)}" width="3.5" height="5" fill="${q() > 0.15 ? '#fcd34d' : '#bae6fd'}" opacity="${f(0.5 + q() * 0.5)}"/>`;
          }
        }
      }
      x += w + q() * 4;
    }
    return g;
  };
  s += layer(hz + 8, H * 0.1, H * 0.26, '#18204a', false, 3);
  s += layer(hz + 18, H * 0.08, H * 0.2, '#0c1233', true, 9);
  // palm trees
  const palm = (x, base, h, lean) => {
    const tx = x + lean, ty = base - h;
    let g = `<path d="M${f(x)} ${f(base)} Q${f(x + lean * 0.2)} ${f(base - h * 0.55)} ${f(tx)} ${f(ty)}" stroke="#05081a" stroke-width="${f(h * 0.05)}" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * (0.05 + (i * 0.9) / 7);
      const L = h * 0.42;
      const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + L * 0.35;
      g += `<path d="M${f(tx)} ${f(ty)} Q${f(tx + Math.cos(a) * L * 0.55)} ${f(ty + Math.sin(a) * L * 0.8)} ${f(ex)} ${f(ey)}" stroke="#05081a" stroke-width="${f(h * 0.028)}" fill="none" stroke-linecap="round"/>`;
    }
    return g;
  };
  s += palm(W * 0.07, H * 0.9, H * 0.34, 28) + palm(W * 0.93, H * 0.9, H * 0.3, -24);
 // ground under the skyline
  s += `<rect y="${f(hz + 6)}" width="${W}" height="${f(H - hz)}" fill="#0a1030"/>`;
  // street
  s += `<rect y="${f(H * 0.78)}" width="${W}" height="${f(H * 0.22)}" fill="url(#road)"/>`;
  s += `<line x1="0" y1="${f(H * 0.78)}" x2="${W}" y2="${f(H * 0.78)}" stroke="#f59e0b" stroke-opacity="0.35" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) {
    const t = i / 6, y = lerp(H * 0.84, H * 0.98, t * t + 0.02);
    s += `<rect x="${f(W / 2 - lerp(4, 16, t))}" y="${f(y)}" width="${f(lerp(8, 32, t))}" height="${f(lerp(3, 9, t))}" fill="#fbbf24" opacity="0.75"/>`;
  }
  // street lights reflected on road
  [0.18, 0.5, 0.82].forEach((p) => (s += `<ellipse cx="${f(W * p)}" cy="${f(H * 0.88)}" rx="${f(W * 0.1)}" ry="${f(H * 0.012)}" fill="#fbbf24" opacity="0.07"/>`));
  // patrol car silhouette with light bar
  const car = (cx, cy, k) => {
    const w = 200 * k, h = 44 * k;
    return `<g transform="translate(${f(cx)} ${f(cy)})">
      <ellipse cx="0" cy="${f(h * 0.62)}" rx="${f(w * 0.6)}" ry="${f(h * 0.16)}" fill="#000" opacity="0.5"/>
      <path d="M${f(-w / 2)} ${f(h * 0.4)} L${f(-w / 2)} ${f(0)} Q${f(-w / 2)} ${f(-h * 0.2)} ${f(-w * 0.34)} ${f(-h * 0.2)} L${f(-w * 0.2)} ${f(-h * 0.2)} L${f(-w * 0.12)} ${f(-h * 0.7)} L${f(w * 0.2)} ${f(-h * 0.7)} L${f(w * 0.3)} ${f(-h * 0.2)} L${f(w * 0.42)} ${f(-h * 0.2)} Q${f(w / 2)} ${f(-h * 0.2)} ${f(w / 2)} ${f(0)} L${f(w / 2)} ${f(h * 0.4)} Z" fill="#0b1120"/>
      <path d="M${f(-w * 0.1)} ${f(-h * 0.62)} L${f(w * 0.18)} ${f(-h * 0.62)} L${f(w * 0.26)} ${f(-h * 0.22)} L${f(-w * 0.17)} ${f(-h * 0.22)} Z" fill="#334155"/>
      <rect x="${f(-w * 0.2)}" y="${f(h * 0.02)}" width="${f(w * 0.4)}" height="${f(h * 0.3)}" fill="#e2e8f0" opacity="0.9"/>
      <circle cx="${f(-w * 0.3)}" cy="${f(h * 0.42)}" r="${f(h * 0.26)}" fill="#020617" stroke="#475569" stroke-width="2"/><circle cx="${f(w * 0.3)}" cy="${f(h * 0.42)}" r="${f(h * 0.26)}" fill="#020617" stroke="#475569" stroke-width="2"/>
      <rect x="${f(-w * 0.1)}" y="${f(-h * 0.8)}" width="${f(w * 0.1)}" height="${f(h * 0.1)}" fill="#ef4444"/><rect x="${f(0)}" y="${f(-h * 0.8)}" width="${f(w * 0.1)}" height="${f(h * 0.1)}" fill="#3b82f6"/>
      <circle cx="${f(-w * 0.05)}" cy="${f(-h * 0.75)}" r="${f(h * 0.9)}" fill="#ef4444" opacity="0.28" filter="url(#b8)"/><circle cx="${f(w * 0.05)}" cy="${f(-h * 0.75)}" r="${f(h * 0.9)}" fill="#3b82f6" opacity="0.32" filter="url(#b8)"/>
    </g>`;
  };
  s += car(W * 0.5, H * 0.9, Math.min(W, H) / 560 * 1.1);
  s += `<rect width="${W}" height="${H}" fill="url(#vig)"/>`;
  const defs = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050816"/><stop offset="0.55" stop-color="#1a2150"/><stop offset="0.8" stop-color="#5b2a56"/><stop offset="1" stop-color="#b45309"/></linearGradient>
    <radialGradient id="red"><stop offset="0" stop-color="#ef4444" stop-opacity="0.5"/><stop offset="1" stop-color="#ef4444" stop-opacity="0"/></radialGradient>
    <radialGradient id="blue"><stop offset="0" stop-color="#3b82f6" stop-opacity="0.5"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/></radialGradient>
    <linearGradient id="search" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.2"/><stop offset="1" stop-color="#fff" stop-opacity="0.03"/></linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2937"/><stop offset="1" stop-color="#05070f"/></linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.8"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>
    ${GLOW('b2', 2)}${GLOW('b8', 10)}`;
  return wrap(W, H, s, defs);
}

// -------------------------------------------------------------- christmas
function christmas(W, H) {
  const r = rng(77);
  let s = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
  // soft bokeh
  for (let i = 0; i < 16; i++) {
    s += `<circle cx="${f(r() * W)}" cy="${f(r() * H * 0.7)}" r="${f(12 + r() * 38)}" fill="${pick(r, ['#fbbf24', '#f87171', '#fde68a', '#fff'])}" opacity="${f(0.04 + r() * 0.07)}"/>`;
  }
  // hanging ornaments
  const orn = (x, len, col) =>
    `<line x1="${f(x)}" y1="0" x2="${f(x)}" y2="${f(len)}" stroke="#fde68a" stroke-opacity="0.6" stroke-width="1.4"/><rect x="${f(x - 4)}" y="${f(len)}" width="8" height="6" fill="#fbbf24"/><circle cx="${f(x)}" cy="${f(len + 24)}" r="19" fill="${col}"/><circle cx="${f(x - 6)}" cy="${f(len + 17)}" r="5.5" fill="#fff" opacity="0.45"/><path d="M${f(x - 18)} ${f(len + 24)} Q${f(x)} ${f(len + 34)} ${f(x + 18)} ${f(len + 24)}" stroke="#fde68a" stroke-width="2" fill="none" opacity="0.7"/>`;
  [[0.1, H * 0.06, '#dc2626'], [0.27, H * 0.13, '#fbbf24'], [0.62, H * 0.05, '#b91c1c'], [0.8, H * 0.11, '#fbbf24'], [0.93, H * 0.04, '#dc2626']].forEach(([p, l, c]) => (s += orn(W * p, l, c)));
  // snow
  for (let i = 0; i < 130; i++) {
    s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(0.8 + r() * 2.6)}" fill="#fff" opacity="${f(0.35 + r() * 0.55)}"/>`;
  }
  // pine layers
  const pines = (base, hMin, hMax, col, lights, seed) => {
    const q = rng(seed);
    let g = '';
    for (let x = -20; x < W + 20; x += 36 + q() * 40) {
      const h = hMin + q() * (hMax - hMin), w = h * 0.52;
      for (let t = 0; t < 4; t++) {
        const ty = base - h + t * h * 0.22, tw = w * (0.45 + t * 0.2);
        g += `<polygon points="${pts([[x, ty], [x - tw, ty + h * 0.3], [x + tw, ty + h * 0.3]])}" fill="${col}"/>`;
        if (lights && t > 0) {
          for (let j = 0; j < 4; j++) {
            const lx = x - tw * 0.7 + (j * 1.4 * tw) / 3;
            g += `<circle cx="${f(lx)}" cy="${f(ty + h * 0.26 - Math.abs(j - 1.5) * 2)}" r="3" fill="${pick(q, ['#fbbf24', '#f87171', '#7dd3fc', '#fde68a'])}" opacity="0.95"/>`;
          }
        }
      }
      g += `<rect x="${f(x - 3)}" y="${f(base - 4)}" width="6" height="14" fill="#2a1a0f"/>`;
    }
    return g;
  };
  s += pines(H * 0.9, H * 0.16, H * 0.28, '#0a3d2a', false, 2);
  s += pines(H * 0.97, H * 0.14, H * 0.24, '#06281c', true, 5);
  s += `<path d="M0 ${f(H * 0.96)} Q${f(W * 0.25)} ${f(H * 0.92)} ${f(W * 0.5)} ${f(H * 0.96)} T${W} ${f(H * 0.95)} L${W} ${H} L0 ${H} Z" fill="#f1f5f9"/>`;
  const defs = `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04241a"/><stop offset="0.6" stop-color="#0b4a33"/><stop offset="1" stop-color="#0f5c40"/></linearGradient>`;
  return wrap(W, H, s, defs);
}

// ---------------------------------------------------------------- confetti
function confetti(W, H) {
  const r = rng(91);
  let s = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
  // balloons
  const balloon = (x, y, k, col) =>
    `<path d="M${f(x)} ${f(y + 62 * k)} Q${f(x + 14 * k)} ${f(y + 130 * k)} ${f(x - 6 * k)} ${f(y + 200 * k)}" stroke="#94a3b8" stroke-width="1.5" fill="none" opacity="0.6"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(46 * k)}" ry="${f(58 * k)}" fill="${col}" opacity="0.85"/><polygon points="${pts([[x - 5 * k, y + 56 * k], [x + 5 * k, y + 56 * k], [x, y + 66 * k]])}" fill="${col}"/><ellipse cx="${f(x - 16 * k)}" cy="${f(y - 20 * k)}" rx="${f(9 * k)}" ry="${f(15 * k)}" fill="#fff" opacity="0.4"/>`;
  s += balloon(W * 0.1, H * 0.2, W / 520, '#f472b6') + balloon(W * 0.9, H * 0.14, W / 480, '#38bdf8') + balloon(W * 0.82, H * 0.5, W / 700, '#facc15') + balloon(W * 0.16, H * 0.62, W / 760, '#a78bfa');
  // streamers
  s += `<path d="M0 ${f(H * 0.05)} Q${f(W * 0.25)} ${f(H * 0.14)} ${f(W * 0.5)} ${f(H * 0.05)} T${W} ${f(H * 0.06)}" stroke="#f472b6" stroke-width="5" fill="none" opacity="0.5"/><path d="M0 ${f(H * 0.1)} Q${f(W * 0.3)} ${f(H * 0.18)} ${f(W * 0.55)} ${f(H * 0.09)} T${W} ${f(H * 0.12)}" stroke="#38bdf8" stroke-width="5" fill="none" opacity="0.45"/>`;
  // confetti
  const cols = ['#f472b6', '#38bdf8', '#facc15', '#a78bfa', '#34d399', '#fb923c', '#f87171'];
  for (let i = 0; i < 150; i++) {
    const x = r() * W, y = r() * H, c = pick(r, cols);
    if (r() > 0.5) s += `<rect x="${f(x)}" y="${f(y)}" width="${f(6 + r() * 7)}" height="${f(3 + r() * 4)}" fill="${c}" opacity="${f(0.5 + r() * 0.4)}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`;
    else s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + r() * 3)}" fill="${c}" opacity="${f(0.5 + r() * 0.4)}"/>`;
  }
  const defs = `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1f2"/><stop offset="0.5" stop-color="#fdf4ff"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient>`;
  return wrap(W, H, s, defs);
}

// ------------------------------------------------------- artistic (existing)
function watercolor(W, H) {
  const m = Math.min(W, H);
  const s = `<rect width="${W}" height="${H}" fill="#fdf8f5"/>
    <circle cx="${f(W * 0.18)}" cy="${f(H * 0.16)}" r="${f(m * 0.42)}" fill="#fbcfe8" opacity="0.45"/>
    <circle cx="${f(W * 0.82)}" cy="${f(H * 0.28)}" r="${f(m * 0.46)}" fill="#bae6fd" opacity="0.45"/>
    <circle cx="${f(W * 0.5)}" cy="${f(H * 0.8)}" r="${f(m * 0.5)}" fill="#fde68a" opacity="0.42"/>
    <circle cx="${f(W * 0.2)}" cy="${f(H * 0.74)}" r="${f(m * 0.36)}" fill="#ddd6fe" opacity="0.38"/>`;
  return wrap(W, H, s, '');
}
function sketchbook(W, H) {
  const s = `<rect width="${W}" height="${H}" fill="url(#grid)"/><line x1="${f(Math.min(W, H) * 0.12)}" y1="0" x2="${f(Math.min(W, H) * 0.12)}" y2="${H}" stroke="#fca5a5" stroke-width="2"/>`;
  const defs = `<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#fffdf7"/><path d="M32 0H0V32" fill="none" stroke="#cbd5e1" stroke-width="1"/></pattern>`;
  return wrap(W, H, s, defs);
}

function wrap(W, H, body, defs, rendering) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"${rendering ? ` shape-rendering="${rendering}"` : ''}><defs>${defs}</defs>${body}</svg>`;
}

const SCENES = { soccer, starwars, fortnite, roblox, minecraft, rookie, christmas, confetti, watercolor, sketchbook };

const cache = new Map();

/** SVG data URL for a scene. Only used to make the pictures in public/scenes. */
export function sceneSvgUrl(kind, portrait) {
  const make = SCENES[kind];
  if (!make) return 'none';
  const key = `${kind}:${portrait ? 'p' : 'l'}`;
  if (!cache.has(key)) {
    const [W, H] = portrait ? [600, 1000] : [1000, 620];
    cache.set(key, `url("data:image/svg+xml,${encodeURIComponent(make(W, H))}")`);
  }
  return cache.get(key);
}

export const SCENE_KINDS = Object.keys(SCENES);
