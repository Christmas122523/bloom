// dev/make-icons.mjs — renders Bloom's app icons procedurally (no image libraries needed).
//
//   node dev/make-icons.mjs                 → writes icons/*.png + icons/favicon.svg
//   node dev/make-icons.mjs --preview DIR   → also writes small previews (60/120 px) into DIR
//
// The mark is a lotus of five rounded petals, drawn with signed-distance functions (analytic
// anti-aliasing) over the app's warm diagonal gradient, and encoded as PNG with node:zlib.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'icons');

// ── Design ──────────────────────────────────────────────────────────────────────────────
const STOPS = [[0, hex('#ff9e6d')], [0.5, hex('#ff5c8a')], [1, hex('#b86bff')]]; // = --accent-grad
const SHADOW = hex('#5a1650');

// Mark space: y up, origin = centre of the mark. Petals are lenses (vesicas) growing from BASE.
// a = angle from vertical (rad), len = base→tip length, w = half-width, op = opacity.
const BASE = [0, -0.5];
const PETALS = [ // back → front
  { a: -1.22, len: 0.70, w: 0.17, op: 0.72 },
  { a: 1.22, len: 0.70, w: 0.17, op: 0.72 },
  { a: -0.64, len: 1.00, w: 0.225, op: 0.9 },
  { a: 0.64, len: 1.00, w: 0.225, op: 0.9 },
  { a: 0, len: 1.22, w: 0.26, op: 1 },
];
const ROUND = 0.045; // tip rounding radius
const GAP = 0.05;    // cut-out between overlapping petals (reads as layering)

// Pre-compute petal frames, then centre the whole mark on its bounding box.
const petals = PETALS.map((p) => {
  const dir = [Math.sin(p.a), Math.cos(p.a)];
  const b = p.len / 2 - ROUND, h = p.w - ROUND;  // inner lens; ROUND is added back by the SDF
  const r = (h + (b * b) / h) / 2, d = ((b * b) / h - h) / 2;
  return { ...p, dir, b, r, d, c: [BASE[0] + dir[0] * p.len / 2, BASE[1] + dir[1] * p.len / 2] };
});
const bbox = markBBox();
for (const p of petals) { p.c[0] -= (bbox.x0 + bbox.x1) / 2; p.c[1] -= (bbox.y0 + bbox.y1) / 2; }
const MARK_RADIUS = Math.max(bbox.x1 - bbox.x0, bbox.y1 - bbox.y0) / 2;

// Icon variants: size in px, mark size (fraction of the icon's half-width), corner radius (0 = square).
const VARIANTS = [
  { file: 'apple-touch-icon.png', size: 180, mark: 0.60, corner: 0 },     // iOS rounds corners itself
  { file: 'icon-192.png', size: 192, mark: 0.60, corner: 0.45 },
  { file: 'icon-512.png', size: 512, mark: 0.60, corner: 0.45 },
  { file: 'icon-maskable-512.png', size: 512, mark: 0.50, corner: 0 },    // mark inside the 80% safe zone
];

// ── Main ────────────────────────────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true });
for (const v of VARIANTS) {
  writeFileSync(join(OUT, v.file), png(v.size, v.size, render(v.size, v)));
  console.log(`icons/${v.file}  ${v.size}×${v.size}`);
}
writeFileSync(join(OUT, 'favicon.svg'), faviconSVG());
console.log('icons/favicon.svg');

const pi = process.argv.indexOf('--preview');
if (pi > 0 && process.argv[pi + 1]) {
  const dir = resolve(process.argv[pi + 1]);
  mkdirSync(dir, { recursive: true });
  for (const s of [60, 120]) writeFileSync(join(dir, `preview-${s}.png`), png(s, s, render(s, { mark: 0.6, corner: 0.45 })));
  console.log(`previews → ${dir}`);
}

// ── Rendering ───────────────────────────────────────────────────────────────────────────
function render(S, { mark, corner }) {
  const out = Buffer.alloc(S * S * 4);
  const px = 2 / S;                       // icon units per pixel (icon spans -1..1)
  const scale = mark / MARK_RADIUS;       // mark units → icon units
  const cov = (sd) => clamp(0.5 - sd / px, 0, 1);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = ((x + 0.5) / S) * 2 - 1, v = 1 - ((y + 0.5) / S) * 2;
      // Background: diagonal gradient (top-left → bottom-right), soft top-left glow.
      let col = gradient(((u - v) / 2 + 1) / 2);
      const glow = Math.max(0, 1 - Math.hypot(u + 0.85, v - 0.9) / 1.5);
      col = mix(col, [255, 255, 255], 0.16 * glow * glow);
      const bg = col;
      // Mark coordinates
      const mx = u / scale, my = v / scale;
      // Soft drop shadow under the whole mark
      const sh = union(mx, my + 0.05) * scale;
      col = mix(col, SHADOW, 0.22 * smooth(0.09, -0.05, sh));
      // Petals back → front: cut a gap around each, then paint it.
      for (const p of petals) {
        const sd = petalSD(p, mx, my) * scale;
        col = mix(col, bg, cov(sd - GAP * scale) * 0.92);
        col = mix(col, [255, 255, 255], cov(sd) * p.op);
      }
      // Shape mask (rounded square for "any" icons, full bleed otherwise)
      const a = corner ? cov(roundBox(u, v, corner)) : 1;
      const i = (y * S + x) * 4;
      out[i] = clamp(Math.round(col[0]), 0, 255);
      out[i + 1] = clamp(Math.round(col[1]), 0, 255);
      out[i + 2] = clamp(Math.round(col[2]), 0, 255);
      out[i + 3] = Math.round(a * 255);
    }
  }
  return out;
}

function petalSD(p, x, y) {
  const qx = x - p.c[0], qy = y - p.c[1];
  const ly = qx * p.dir[0] + qy * p.dir[1];   // along the petal
  const lx = qx * p.dir[1] - qy * p.dir[0];   // across the petal
  return vesica(lx, ly, p.r, p.d) - ROUND;
}
// Inigo Quilez' exact vesica SDF: lens of two circles (radius r, centres ±d), tips on the y axis.
function vesica(x, y, r, d) {
  x = Math.abs(x); y = Math.abs(y);
  const b = Math.sqrt(r * r - d * d);
  return (y - b) * d > x * b ? Math.hypot(x, y - b) : Math.hypot(x + d, y) - r;
}
function union(x, y) { let m = Infinity; for (const p of petals) m = Math.min(m, petalSD(p, x, y)); return m; }
function roundBox(x, y, r) {
  const qx = Math.abs(x) - (1 - r), qy = Math.abs(y) - (1 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
function markBBox() {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (let y = -1.5; y <= 1.5; y += 0.004) for (let x = -1.5; x <= 1.5; x += 0.004) {
    if (union(x, y) <= 0) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }
  }
  return b;
}
function gradient(t) {
  t = clamp(t, 0, 1);
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    if (t <= t1) { const [t0, c0] = STOPS[i - 1]; return mix(c0, c1, (t - t0) / (t1 - t0)); }
  }
  return STOPS[STOPS.length - 1][1];
}
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function smooth(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function hex(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }

// ── PNG encoder (RGBA8, adaptive per-row filter, zlib) ──────────────────────────────────
function png(w, h, rgba) {
  const stride = w * 4, raw = Buffer.alloc((stride + 1) * h), row = Buffer.alloc(stride);
  const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
  for (let y = 0; y < h; y++) {
    const o = y * stride; let best = null;
    for (const f of [0, 1, 2, 4]) {             // None, Sub, Up, Paeth — keep the smallest residual
      let sum = 0;
      for (let i = 0; i < stride; i++) {
        const x = rgba[o + i], a = i >= 4 ? rgba[o + i - 4] : 0, b = y ? rgba[o + i - stride] : 0;
        const c = i >= 4 && y ? rgba[o + i - stride - 4] : 0;
        const v = (x - (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : paeth(a, b, c))) & 0xff;
        row[i] = v; sum += v < 128 ? v : 256 - v;
      }
      if (!best || sum < best.sum) best = { f, sum, data: Buffer.from(row) };
    }
    raw[y * (stride + 1)] = best.f; best.data.copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function crc32(buf) {
  const T = (crc32.T ??= Array.from({ length: 256 }, (_, n) => {
    let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0;
  }));
  let c = 0xffffffff;
  for (const byte of buf) c = T[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ── SVG favicon (same geometry; gaps are strokes painted with the background gradient) ──
function faviconSVG() {
  const S = 64, scale = 0.66 / MARK_RADIUS;
  const P = (x, y) => [(((x * scale) + 1) / 2) * S, ((1 - y * scale) / 2) * S].map((n) => +n.toFixed(2));
  const k = (n) => +(n * scale * S / 2).toFixed(2);
  const stops = STOPS.map(([t, c]) => `<stop offset="${t}" stop-color="rgb(${c.join(',')})"/>`).join('');
  const parts = petals.map((p) => {
    const t = P(p.c[0] + p.dir[0] * p.b, p.c[1] + p.dir[1] * p.b);
    const btm = P(p.c[0] - p.dir[0] * p.b, p.c[1] - p.dir[1] * p.b);
    const d = `M${t} A${k(p.r)} ${k(p.r)} 0 0 1 ${btm} A${k(p.r)} ${k(p.r)} 0 0 1 ${t}Z`;
    return `<path d="${d}" fill="url(#g)" stroke="url(#g)" stroke-width="${k(2 * (ROUND + GAP))}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${k(2 * ROUND)}" stroke-linejoin="round"${p.op < 1 ? ` opacity="${p.op}"` : ''}/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="${S}" y2="${S}" gradientUnits="userSpaceOnUse">${stops}</linearGradient></defs>` +
    `<rect width="${S}" height="${S}" rx="14" fill="url(#g)"/>${parts.join('')}</svg>\n`;
}
