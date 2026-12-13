// Shared pose helpers for animators. Import from anims-*.js (NOT from figure.js — avoids a circular import).
//
// Angles are ABSOLUTE segment directions in degrees: 0 = pointing straight down, 90 = forward
// (screen right), 180 = up, -90 = backward (screen left). Side view: the figure faces right.
// See the header of js/anim/figure.js for the full format.

export const LEN = { tor: 52, th: 44, sh: 42, ft: 14, ua: 29, fa: 26 }; // torso, thigh, shin, foot, upper arm, forearm
// Standing (side view): ankle centre y≈-4, knee -46, hip/pelvis -90, shoulder -137, neck -142, head centre -158, top -169.

export const POSES = {
  // ---- side view (facing right) ----
  stand: {},
  squat: { tor: 140, th: 80, sh: -25, ua: 90, fa: 90 },          // parallel squat, arms forward
  hinge: { tor: 110, th: 25, sh: -5, ua: -20, fa: -20 },         // RDL bottom, hands by knees
  plank: { tor: 108, th: -72, sh: -72, ft: 20, ua: 0, fa: 0 },   // high plank, head right, hands under shoulders
  forearmPlank: { tor: 97, th: -83, sh: -83, ft: 20, ua: 0, fa: 90 },
  allFours: { tor: 100, th: 0, sh: -90, ft: -95, ua: 0, fa: 0 }, // tabletop, head right
  supine: { tor: -90, th: 90, sh: 90, ft: 175, ua: 90, fa: 90 }, // on back, head LEFT, feet right
  prone: { tor: 90, th: -90, sh: -90, ft: -30, ua: -90, fa: -90 }, // face down, head RIGHT, arms by sides
  // ---- front view ----
  frontStand: {},
  frontWide: { th: 14, sh: 8 },                                   // feet wide (mirrored automatically)
  frontArmsUp: { ua: 165, fa: 172 },
  frontArmsOut: { ua: 90, fa: 90 },
};

// Swap near/far (side view) or left/right (front view) limb keys: th1<->th2 etc. Handy for alternating moves.
export function swap(p) {
  const o = {};
  for (const k in p) {
    const m = /^(L_)?(th|sh|ft|ua|fa)([12])$/.exec(k);
    if (m) o[(m[1] || '') + m[2] + (m[3] === '1' ? '2' : '1')] = p[k];
    else if (/^(hand|foot)[12]$/.test(k)) o[k.slice(0, -1) + (k.endsWith('1') ? '2' : '1')] = p[k];
    else o[k] = p[k];
  }
  return o;
}

// Merge helper: P(POSES.squat, { ua: 0 })
export const P = (...parts) => Object.assign({}, ...parts);
