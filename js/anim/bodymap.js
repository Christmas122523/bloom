/**
 * Bloom front/back anatomical muscle map (owner: Kinesiology).
 *
 *   bodyMapSVG({ primary = [], secondary = [], heat = null, view = 'both', selected = null }) → SVG string
 *
 * - view: 'front' | 'back' | 'both' (side by side, front left).
 * - Fill priority per muscle: primary → var(--muscle-primary), secondary → var(--muscle-secondary),
 *   otherwise var(--muscle-idle) with an optional heat overlay (var(--muscle-primary) at opacity = heat).
 * - selected: muscle id drawn with a bright outline (var(--text)).
 * - Every region element (and its heat / outline overlay) carries data-muscle="<id>" so callers can
 *   handle taps:  el.addEventListener('click', e => e.target.closest('[data-muscle]')?.dataset.muscle)
 *   Overlays use pointer-events="none", so taps always land on the base region.
 * - The SVG scales to its container (width/height 100%, preserveAspectRatio xMidYMid meet).
 *
 * Geometry: each figure lives in a 200 × 420 box with the body centred on x = 100. Only the
 * viewer's-left half is authored; the right half is the same markup mirrored about x = 100.
 * Arms are authored in local frames (upper arm: origin at the shoulder joint, forearm: origin
 * at the elbow, +y down the limb, −x = lateral) and rotated into a relaxed A-pose.
 */

import { MUSCLES } from '../data/muscles.js';

const FIG_W = 200;
const FIG_H = 420;
const GAP = 14;
const MIRROR = `matrix(-1 0 0 1 ${FIG_W} 0)`;
const UPPER_T = 'translate(61 86) rotate(10)';
const FORE_T = 'translate(0 80) rotate(7)';

// ── silhouette (viewer's-left half) ───────────────────────────────────────────────────────
const SIL = {
  body: 'M101,42 L92,42 C92,51 91,56 88,59 C82,63 73,64 66,67 C58,70 53,77 51,87 C50,96 52,104 56,110 '
    + 'L69,108 C72,122 74,138 74,152 C74,162 72,170 70,178 C67,188 62,197 61,207 C60,216 60,223 61,231 '
    + 'C62,251 66,271 70,290 C71,298 71,304 70,312 C68,328 70,346 77,364 C78,370 78,373 78,377 '
    + 'C76,383 76,388 80,391 C86,393 92,393 95,390 C96,385 95,379 94,375 C96,358 98,340 97,323 '
    + 'C96,313 94,306 94,299 C93,281 94,259 97,241 C98,235 99,231 101,229 Z',
  upper: 'M-11,-6 C-13,10 -13,32 -11,52 C-10,64 -9.4,72 -9.2,82 L8.8,82 C9.2,70 9.6,58 10,44 C11,28 11,10 9,-6 Z',
  fore: 'M-9.2,-3 C-10.2,10 -9.8,30 -7,48 C-6,55 -5,60 -5,64 L5,64 C5,58 6,52 7,45 C9,30 10,12 8.8,-3 Z',
  hand: 'M-6,62 C-9,68 -9,78 -6,86 C-4,90 3,90 5,86 C8,78 8,68 6,62 Z',
};

// ── muscle regions ────────────────────────────────────────────────────────────────────────
// Each entry: [muscleId, pathData]. `body` is in figure coordinates; `upper`/`fore` in arm frames.
const FRONT = {
  body: [
    ['upper-back', 'M91,55 C89,59 85,62 79,64 C74,65 70,66 67,68 C74,69 83,68 90,66 C93,64 94,60 93,55 Z'],
    ['shoulders', 'M66,69 C58,71 53,77 51,86 C49,96 48,108 49,121 C53,115 57,108 61,100 C64,92 70,84 77,77 C74,72 70,70 66,69 Z'],
    ['chest', 'M98.5,71 C92,70 84,71 79,75 C73,82 68,92 64,102 C70,110 78,117 88,119 C94,120 98,118 98.5,114 Z'],
    ['abs', 'M89,122 C92,121 96,121 98.5,122 L98.5,137 L88.5,138 C88.3,132 88.4,126 89,122 Z'],
    ['abs', 'M88.5,141 L98.5,140 L98.5,156 L88.5,157 Z'],
    ['abs', 'M88.5,160 L98.5,159 L98.5,175 L88.8,176 Z'],
    ['abs', 'M89,179 L98.5,178 L98.5,206 C95,205 92,200 90.5,193 C89.5,188 89,184 89,179 Z'],
    ['obliques', 'M70.5,110 C75,115 81,119 86,122 L86.5,176 C85.5,184 83.5,190 80.5,195 C77,190 73.5,184 71.5,178 C73,168 73.5,158 73.5,148 C73.5,134 72.5,120 70.5,110 Z'],
    ['hip-flexors', 'M66,201 C73,203 82,208 89,215 C93,219 95,223 96,229 C91,230 87,228 84,225 C77,218 70,211 66,201 Z'],
    ['quads', 'M62.2,209 C65.5,208.5 68.5,210 70.6,213.5 C73,234 75.8,261 78.8,289 C75,291 72,290 70,287 C66,272 63,254 62.4,236 C62.2,226 62,216 62.2,209 Z'],
    ['quads', 'M73.6,216.5 C80,222 86.5,234 88.6,249 C90,263 87.8,277 84.2,288 L80.4,288.8 C77.6,272 75.2,254 74.4,238 C73.9,230 73.6,223 73.6,216.5 Z'],
    ['quads', 'M89.8,256 C93.2,262 94.6,272 94.4,283 C93.8,290 90,294.5 85.6,293 C85.4,283 87.2,269 89.8,256 Z'],
    ['adductors', 'M87.6,231.5 C91,232 94.5,232.5 97.6,234 C97.6,247 95.6,259 92,269 C90,259 89,246 87.6,231.5 Z'],
    ['calves', 'M70.5,310 C68.5,320 68.5,334 72,348 C74,346 75,338 75,328 C75,320 73.5,314 70.5,310 Z'],
    ['calves', 'M94.5,306 C96.5,316 97.5,328 95.5,342 C93.5,338 92,328 92,318 C92,312 93,308 94.5,306 Z'],
  ],
  upper: [
    ['biceps', 'M-5,26 C-8.5,38 -8.5,56 -5.5,70 C-3,75.5 2.5,76.5 5,72 C8.5,60 9,43 7,29 C5,22 -2,21 -5,26 Z'],
  ],
  fore: [
    ['forearms', 'M-8.4,1 C-9.6,10 -9.4,24 -7.2,36 C-6.2,42 -5.4,47 -4.8,51 C-3.6,50 -2.6,46 -2.2,40 C-1.6,30 -1.4,16 -1.6,1.5 C-4,0 -6.4,0 -8.4,1 Z'],
    ['forearms', 'M0.4,1.5 C3,0 6,0 8.2,1 C9.4,10 9.2,24 7.2,36 C6.2,42 5.2,47 4.4,51 C3,50 1.8,46 1.2,40 C0.4,30 0.2,16 0.4,1.5 Z'],
  ],
};

const BACK = {
  body: [
    ['upper-back', 'M98.5,50 C96,51 94,53 93,56 C92,60 89,62 84,64 C78,66 72,67 68,69 C73,72 79,75 84,80 C89,96 94,121 98.5,150 Z'],
    ['upper-back', 'M82.5,84 C85.5,96 88.5,108 90.5,120 C85,122 79,120 74,116 C72,106 72,96 74,88 C77,85 80,84 82.5,84 Z'],
    ['shoulders', 'M67,70 C59,71 53,77 51,86 C49,96 48,108 49,121 C53,115 57,108 61.5,100 C65,93 68.5,86 72,79 C71.5,75 69.5,72 67,70 Z'],
    ['lats', 'M70.5,113 C76,120 84,124.5 91.5,126.5 C93.5,129.5 95,133 95.5,137 C93,150 90.8,163 89.6,177 C86,181 82,183 78,183 C76.5,169 75,153 74,141 C73,131 72,121 70.5,113 Z'],
    ['lower-back', 'M93,150 C95.5,158 97.5,170 98.5,180 L98.5,202 C95.5,203 92.5,202 90.5,200 C90.5,189 90.5,170 93,150 Z'],
    ['glutes', 'M69.5,186 C77.5,185 86,188 91,192 C86,197 80,201 74,205 C70,205 66.5,204 65,202 C66,196 67.5,190 69.5,186 Z'],
    ['glutes', 'M66,209 C74,205 84,201 92,197 C95,199 97,201 98.5,205 L98.5,236 C90,242 78,242 69,236 C64,228 63.5,216 66,209 Z'],
    ['hamstrings', 'M66.5,243 C70,240 76,240 79.5,243 C80.5,256 80,272 78,286 C77,292 75,294 73.5,293 C70.5,284 67.5,272 66.5,258 C66,252 66,247 66.5,243 Z'],
    ['hamstrings', 'M82,243 C85.5,240 89.5,240 92.5,243 C93,256 92.5,272 90.5,286 C89.5,292 87,295 85,294 C83,284 81.8,270 81.6,256 C81.5,250 81.6,246 82,243 Z'],
    ['adductors', 'M94,240 C96,242 97,247 97,254 C96.5,262 95.5,268 93.5,272 C93.5,262 93.5,250 94,240 Z'],
    ['calves', 'M71,305 C68,315 68,330 73,344 C77,342 80,334 81,322 C81,312 77,306 71,305 Z'],
    ['calves', 'M83,302 C90,302 96,310 97,322 C97,336 93,348 86.5,352 C83.5,340 82.5,324 83,302 Z'],
    ['calves', 'M74.5,348 C79,352 85,356 91.5,353 C91.5,360 90,366 89,371 L82,371 C80,363 77.5,355 74.5,348 Z'],
  ],
  upper: [
    ['triceps', 'M-10,12 C-12,26 -11.5,42 -8,56 C-6.5,60 -4.5,60 -3.5,56 C-2.5,44 -3,28 -4.5,14 C-6,9 -8.5,9 -10,12 Z'],
    ['triceps', 'M-1.5,10 C2,6 7.5,7 9.5,14 C10.5,30 9,48 5,62 C3.5,66 0.5,66 -0.8,62 C-2,48 -2.3,28 -1.5,10 Z'],
  ],
  fore: [
    ['forearms', 'M-8.4,1 C-9.6,10 -9.4,24 -7.2,36 C-6.2,42 -5.4,47 -4.8,51 C-3.6,50 -2.6,46 -2.2,40 C-1.6,30 -1.4,16 -1.6,1.5 C-4,0 -6.4,0 -8.4,1 Z'],
    ['forearms', 'M0.4,1.5 C3,0 6,0 8.2,1 C9.4,10 9.2,24 7.2,36 C6.2,42 5.2,47 4.4,51 C3,50 1.8,46 1.2,40 C0.4,30 0.2,16 0.4,1.5 Z'],
  ],
};

// ── rendering ─────────────────────────────────────────────────────────────────────────────
const SILHOUETTE = 'var(--surface-3)';
const clamp01 = v => Math.max(0, Math.min(1, Number(v) || 0));
const escAttr = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function regionMarkup(list, st) {
  let out = '';
  for (const [m, d] of list) {
    const fill = st.primary.has(m) ? 'var(--muscle-primary)'
      : st.secondary.has(m) ? 'var(--muscle-secondary)' : 'var(--muscle-idle)';
    const role = st.primary.has(m) ? ' bm-primary' : st.secondary.has(m) ? ' bm-secondary' : '';
    out += `<path class="bm-region${role}" data-muscle="${m}" d="${d}" fill="${fill}"/>`;
    const h = st.heat[m];
    if (h > 0 && !st.primary.has(m) && !st.secondary.has(m)) {
      out += `<path class="bm-heat" data-muscle="${m}" d="${d}" fill="var(--muscle-primary)" fill-opacity="${h.toFixed(2)}" stroke="none" pointer-events="none"/>`;
    }
  }
  return out;
}

function outlineMarkup(list, st) {
  let out = '';
  for (const [m, d] of list) {
    if (m === st.selected) out += `<path class="bm-selected" data-muscle="${m}" d="${d}"/>`;
  }
  return out;
}

/** One half (viewer's left) built from a per-layer renderer, mirrored to make the full body. */
function bothHalves(R, layer) {
  const half = `${layer(R.body)}<g transform="${UPPER_T}">${layer(R.upper)}<g transform="${FORE_T}">${layer(R.fore)}</g></g>`;
  return `<g>${half}</g><g transform="${MIRROR}">${half}</g>`;
}

function silhouette() {
  const half = `<path d="${SIL.body}"/><g transform="${UPPER_T}"><path d="${SIL.upper}"/>`
    + `<circle cx="0" cy="80" r="8.6"/><g transform="${FORE_T}"><path d="${SIL.fore}"/><path d="${SIL.hand}"/></g></g>`;
  return `<g class="bm-body" fill="${SILHOUETTE}">`
    + `<ellipse cx="100" cy="25" rx="15" ry="19"/><path d="M92,38 L108,38 L108,58 L92,58 Z"/>`
    + `<g>${half}</g><g transform="${MIRROR}">${half}</g></g>`;
}

function figure(view, st, dx) {
  const R = view === 'front' ? FRONT : BACK;
  const label = view === 'front' ? 'Front' : 'Back';
  return `<g class="bm-${view}" transform="translate(${dx} 0)">`
    + silhouette()
    + `<g class="bm-muscles" stroke="${SILHOUETTE}" stroke-width="1.2" stroke-linejoin="round">${bothHalves(R, l => regionMarkup(l, st))}</g>`
    + (st.selected ? `<g class="bm-outline" fill="none" stroke="var(--text)" stroke-width="1.6" stroke-linejoin="round" pointer-events="none">${bothHalves(R, l => outlineMarkup(l, st))}</g>` : '')
    + `<text x="100" y="${FIG_H - 6}" text-anchor="middle" fill="var(--text-3)" font-size="13" font-family="var(--font, system-ui, sans-serif)" letter-spacing="0.5">${label}</text>`
    + `</g>`;
}

export function bodyMapSVG({ primary = [], secondary = [], heat = null, view = 'both', selected = null } = {}) {
  const st = {
    primary: new Set(primary || []),
    secondary: new Set((secondary || []).filter(m => !(primary || []).includes(m))),
    heat: {},
    selected: selected || null,
  };
  if (heat && typeof heat === 'object') for (const [m, v] of Object.entries(heat)) st.heat[m] = clamp01(v);

  const views = view === 'front' ? ['front'] : view === 'back' ? ['back'] : ['front', 'back'];
  const w = views.length * FIG_W + (views.length - 1) * GAP;
  const names = list => [...list].map(m => MUSCLES[m]?.name || m).join(', ') || 'none';
  const aria = `Muscle map. Primary: ${names(st.primary)}. Secondary: ${names(st.secondary)}.`;
  return `<svg class="bodymap" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${FIG_H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escAttr(aria)}">`
    + views.map((v, i) => figure(v, st, i * (FIG_W + GAP))).join('')
    + `</svg>`;
}
