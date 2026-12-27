// Parametric side-view aircraft drawings (SVG strings). Nose points right; dir = -1 mirrors the drawing.
const P = {
  narrow: { len: 600, h: 46 },
  narrowshort: { len: 530, h: 47 },
  narrowlong: { len: 680, h: 44 },
  wide2: { len: 640, h: 60, es: 1.35 },
  wide2long: { len: 720, h: 58, es: 1.4 },
  wide4: { len: 700, h: 56, n: 4, es: 1.0 },
  jumbo: { len: 700, h: 62, n: 4, es: 1.1, hump: true },
  a380: { len: 690, h: 80, n: 4, es: 1.15, double: true },
  tri: { len: 680, h: 60, es: 1.2, tailEngine: true },
  regional: { len: 520, h: 42, es: 0.9 },
  rear: { len: 540, h: 38, engines: 'rear', ttail: true },
  turboprop: { len: 500, h: 42, engines: 'prop', ttail: true },
  bizjet: { len: 450, h: 36, engines: 'rear', ttail: true, sparse: true },
  prop: { len: 400, h: 46, engines: 'nose', sparse: true },
  generic: { len: 600, h: 46 },
};

const BODY = '#f6f7f9';
const SHADE = '#dde2e8';
const WING = '#b7c0cb';
const GLASS = '#1f2c3a';
const LINE = 'stroke="#101828" stroke-opacity=".5" stroke-width="1.5" stroke-linejoin="round"';
let uid = 0;

const n = (v) => Math.round(v * 10) / 10;
const pts = (list) => list.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return 0.5;
  const v = parseInt(m[1], 16);
  return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
}

function nacelle(cx, cy, w, h, fill) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  return (
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(h * 0.42)}" fill="${fill}" ${LINE}/>` +
    `<ellipse cx="${n(x + w - 2)}" cy="${n(cy)}" rx="${n(Math.max(2.5, w * 0.07))}" ry="${n(h * 0.44)}" fill="${GLASS}" opacity=".8"/>`
  );
}

function helicopter(colour) {
  return (
    `<rect x="180" y="134" width="270" height="14" rx="7" fill="${colour}" ${LINE}/>` +
    `<polygon points="176,150 200,134 216,96 198,96 168,136" fill="${colour}" ${LINE}/>` +
    `<circle cx="196" cy="112" r="30" fill="none" stroke="#101828" stroke-opacity=".35" stroke-width="2"/>` +
    `<path d="M400,116 C430,96 520,96 560,118 C596,138 606,168 580,182 L430,182 C402,182 388,150 400,116 Z" fill="${colour}" ${LINE}/>` +
    `<path d="M512,112 C546,116 578,138 588,166 L520,166 Z" fill="${GLASS}" opacity=".85"/>` +
    `<rect x="476" y="84" width="14" height="22" fill="${WING}" ${LINE}/>` +
    `<rect x="250" y="78" width="470" height="7" rx="3.5" fill="#101828" opacity=".75"/>` +
    `<path d="M440,182 L432,204 M560,182 L568,204" stroke="#101828" stroke-opacity=".6" stroke-width="4" fill="none"/>` +
    `<rect x="410" y="202" width="190" height="6" rx="3" fill="#101828" opacity=".7"/>`
  );
}

function airliner(p, colour) {
  const id = `pl${(uid += 1)}`;
  const L = p.len;
  const h = p.h;
  const es = p.es || 1;
  const cy = 140;
  const x0 = 400 - L / 2;
  const x1 = 400 + L / 2;
  const top = cy - h / 2;
  const bot = cy + h / 2;
  const engineFill = luminance(colour) > 0.82 ? WING : colour;
  const out = [];

  const fuselage =
    `M${n(x0)},${n(top + h * 0.22)} Q${n(x0 + L * 0.015)},${n(top)} ${n(x0 + L * 0.07)},${n(top)} ` +
    `L${n(x1 - L * 0.13)},${n(top)} C${n(x1 - L * 0.06)},${n(top)} ${n(x1 - L * 0.012)},${n(cy - h * 0.08)} ${n(x1)},${n(cy + h * 0.1)} ` +
    `C${n(x1 - L * 0.012)},${n(cy + h * 0.36)} ${n(x1 - L * 0.06)},${n(bot)} ${n(x1 - L * 0.12)},${n(bot)} ` +
    `L${n(x0 + L * 0.34)},${n(bot)} Q${n(x0 + L * 0.14)},${n(bot - h * 0.02)} ${n(x0)},${n(top + h * 0.5)} Z`;

  // fin
  const finH = h * (p.ttail ? 1.35 : 1.6);
  out.push(
    `<polygon points="${pts([[x0 + L * 0.215, top + 2], [x0 + L * 0.075, top - finH], [x0 + L * 0.015, top - finH], [x0 + L * 0.045, top + h * 0.12]])}" fill="${colour}" ${LINE}/>`
  );
  if (p.tailEngine) out.push(nacelle(x0 + L * 0.125, top - h * 0.3, L * 0.13, h * 0.42, engineFill));
  if (p.ttail) {
    out.push(
      `<polygon points="${pts([[x0 + L * 0.11, top - finH + 3], [x0 + L * 0.0, top - finH - 5], [x0 - L * 0.035, top - finH - 5], [x0 - L * 0.02, top - finH + 3]])}" fill="${WING}" ${LINE}/>`
    );
  }

  // far-side wing hint
  const xw = x0 + L * 0.57;
  if (p.engines !== 'prop' && p.engines !== 'nose') {
    out.push(`<polygon points="${pts([[xw - L * 0.02, top + 3], [xw - L * 0.12, top + 3], [xw - L * 0.2, top - h * 0.22], [xw - L * 0.17, top - h * 0.22]])}" fill="${WING}" opacity=".75"/>`);
  }

  // fuselage, livery sweep at the tail, belly shade
  out.push(`<clipPath id="${id}"><path d="${fuselage}"/></clipPath>`);
  out.push(`<path d="${fuselage}" fill="${BODY}"/>`);
  out.push(`<g clip-path="url(#${id})">`);
  out.push(`<rect x="${n(x0)}" y="${n(bot - h * 0.26)}" width="${n(L)}" height="${n(h * 0.3)}" fill="${SHADE}"/>`);
  out.push(`<polygon points="${pts([[x0 - 5, top - 5], [x0 + L * 0.2, top - 5], [x0 + L * 0.08, bot + 5], [x0 - 5, bot + 5]])}" fill="${colour}"/>`);
  out.push('</g>');
  if (p.hump) {
    out.push(
      `<path d="M${n(x1 - L * 0.46)},${n(top + 1)} C${n(x1 - L * 0.42)},${n(top - h * 0.24)} ${n(x1 - L * 0.38)},${n(top - h * 0.27)} ${n(x1 - L * 0.32)},${n(top - h * 0.27)} ` +
        `L${n(x1 - L * 0.17)},${n(top - h * 0.27)} C${n(x1 - L * 0.12)},${n(top - h * 0.26)} ${n(x1 - L * 0.085)},${n(top - h * 0.06)} ${n(x1 - L * 0.07)},${n(top + h * 0.12)} Z" fill="${BODY}" ${LINE}/>`
    );
  }
  out.push(`<path d="${fuselage}" fill="none" ${LINE}/>`);

  // windows and cockpit
  const rows = p.double ? [cy - h * 0.27, cy - h * 0.02] : [cy - h * 0.14];
  const step = p.sparse ? 22 : 13;
  const ws = x0 + L * (p.sparse ? 0.34 : 0.22);
  const we = x1 - L * (p.sparse ? 0.26 : 0.17);
  for (const y of rows) {
    for (let x = ws; x < we; x += step) out.push(`<rect x="${n(x)}" y="${n(y - 4)}" width="${p.sparse ? 9 : 6}" height="8" rx="2.5" fill="${GLASS}" opacity=".8"/>`);
  }
  if (p.hump) {
    for (let x = x1 - L * 0.4; x < x1 - L * 0.22; x += 13) out.push(`<rect x="${n(x)}" y="${n(top - h * 0.16)}" width="6" height="7" rx="2.5" fill="${GLASS}" opacity=".8"/>`);
  }
  const cu = p.hump ? h * 0.27 : 0; // cockpit sits on the hump
  const cb = p.hump ? L * 0.085 : 0;
  out.push(
    `<polygon points="${pts([[x1 - L * 0.105 - cb, top + h * 0.15 - cu], [x1 - L * 0.07 - cb, top + h * 0.15 - cu], [x1 - L * 0.046 - cb, top + h * 0.36 - cu], [x1 - L * 0.1 - cb, top + h * 0.36 - cu]])}" fill="${GLASS}"/>`
  );

  // tailplane on the fuselage
  if (!p.ttail) {
    out.push(`<polygon points="${pts([[x0 + L * 0.17, cy - h * 0.14], [x0 + L * 0.035, cy - h * 0.32], [x0 - L * 0.005, cy - h * 0.32], [x0 + L * 0.07, cy - h * 0.04]])}" fill="${WING}" ${LINE}/>`);
  }

  if (p.engines === 'rear') {
    out.push(nacelle(x0 + L * 0.215, cy - h * 0.2, L * 0.14, h * 0.36, engineFill));
  }

  if (p.engines === 'prop') {
    // high wing with a turboprop nacelle below it
    out.push(nacelle(xw - L * 0.015, top + h * 0.16, L * 0.19, h * 0.3, engineFill));
    out.push(`<polygon points="${pts([[xw + L * 0.03, top - 3], [xw - L * 0.13, top - 3], [xw - L * 0.15, top + 5], [xw + L * 0.01, top + 6]])}" fill="${WING}" ${LINE}/>`);
    out.push(`<ellipse cx="${n(xw + L * 0.085)}" cy="${n(top + h * 0.16)}" rx="3.5" ry="${n(h * 0.72)}" fill="#101828" opacity=".45"/>`);
  } else {
    // low wing, engines hung below it
    if (p.engines !== 'rear' && p.engines !== 'nose') {
      if (p.n === 4) out.push(nacelle(xw - L * 0.15, cy + h * 0.82, L * 0.095 * es, h * 0.33 * es, engineFill));
      out.push(nacelle(xw - L * 0.035, cy + h * 0.64, L * 0.105 * es, h * 0.36 * es, engineFill));
    }
    const tipY = cy + h * (p.engines === 'nose' ? 0.5 : 0.78);
    out.push(`<polygon points="${pts([[xw, cy + h * 0.2], [xw - L * 0.15, cy + h * 0.27], [xw - L * 0.275, tipY], [xw - L * 0.235, tipY]])}" fill="${WING}" ${LINE}/>`);
    if (p.engines !== 'nose') {
      out.push(`<polygon points="${pts([[xw - L * 0.237, tipY], [xw - L * 0.275, tipY], [xw - L * 0.3, tipY - h * 0.36], [xw - L * 0.285, tipY - h * 0.36]])}" fill="${colour}" ${LINE}/>`);
    }
  }
  if (p.engines === 'nose') {
    out.push(`<ellipse cx="${n(x1 + 3)}" cy="${n(cy + h * 0.1)}" rx="3.5" ry="${n(h * 0.8)}" fill="#101828" opacity=".45"/>`);
  }
  return out.join('');
}

export function planeSVG({ family = 'generic', colour = '#3d5a80', dir = 1 } = {}) {
  const body = family === 'heli' ? helicopter(colour) : airliner(P[family] || P.generic, colour);
  const flip = dir < 0 ? ' transform="translate(800,0) scale(-1,1)"' : '';
  return `<svg class="plane" viewBox="0 0 800 280" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g${flip}>${body}</g></svg>`;
}
