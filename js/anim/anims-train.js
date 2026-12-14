// Owned by Animator B — keyframes for strength + HIIT exercises. See js/anim/figure.js header for format.
import { POSES, P, swap } from './poses.js';

// ---------------------------------------------------------------------------------------------------
// Helpers (local copies — see figure.js header for the angle / placement conventions)
// ---------------------------------------------------------------------------------------------------
const RAD = Math.PI / 180;
const dv = a => [Math.sin(a * RAD), Math.cos(a * RAD)];
const L = { tor: 52, th: 44, sh: 42, ua: 29, fa: 26 };
const r1 = n => Math.round(n * 10) / 10;

// Arms expressed relative to the torso: same hand position on the body whatever the lean.
// (ua/fa are absolute, so when the torso tilts by d the arms must rotate by d too.)
const relArms = (tor, ua, fa, side = '') => ({ ['ua' + side]: ua + tor - 180, ['fa' + side]: fa + tor - 180 });

// Neck-attached hand IK target that reproduces an FK arm (absolute ua/fa at torso angle tor) but lets
// the 3D figure move the hand sideways: d = distance from the body midline (0 = hands together).
// k < 1 keeps the target a little inside full reach so the elbow keeps a stable bend.
const armAt = (tor, ua, fa, d, k = 0.97) => {
  const t = dv(tor), u = dv(ua), f = dv(fa);
  return {
    at: 'neck', d, bend: fa >= ua ? -1 : 1,
    x: r1(-0.1 * L.tor * t[0] + k * (L.ua * u[0] + L.fa * f[0])),
    y: r1(-0.1 * L.tor * t[1] + k * (L.ua * u[1] + L.fa * f[1])),
  };
};
// both hands on one handle / one dumbbell, arm pose given relative to the torso (like relArms)
const bothAt = (tor, ua, fa, d) => { const a = relArms(tor, ua, fa); const t = armAt(tor, a.ua, a.fa, d); return { hand1: t, hand2: { ...t } }; };

// FK hint (th/sh) for an IK leg: hip → ankle with the knee forward (bend +1), as the 2D IK solves it.
function legAng(hip, ank, side, bend = 1) {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1];
  const d = Math.min(L.th + L.sh - 0.3, Math.max(3, Math.hypot(dx, dy)));
  const a = (L.th * L.th - L.sh * L.sh + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.th * L.th - a * a));
  const base = Math.atan2(dx, dy) / RAD, th = base + bend * Math.atan2(h, a) / RAD;
  const k = [hip[0] + L.th * dv(th)[0], hip[1] + L.th * dv(th)[1]];
  const sh = Math.atan2(ank[0] - k[0], ank[1] - k[1]) / RAD;
  return { ['th' + side]: r1(th), ['sh' + side]: r1(sh) };
}

// ---------------------------------------------------------------------------------------------------
// STRENGTH · LEGS
// ---------------------------------------------------------------------------------------------------
// Goblet: one dumbbell cupped under the top plate, hands together in front of the sternum, elbows down.
const gobletArms = tor => ({ ...relArms(tor, 20, 155), ik: bothAt(tor, 20, 155, 4) });
const goblet = (t, ease, hold, p) => { const { ik, ...arms } = gobletArms(p.tor ?? 180); return { t, ease, hold, ik, p: { ...p, ...arms } }; };

const backSquatArms = tor => relArms(tor, -35, 166);

// Jump lunge (near leg forward): bottom, take-off, scissor in the air, touchdown in the other lunge.
const jlA = { tor: 176, th1: 84, sh1: -5, th2: -28, sh2: -99, ft2: 40, ua1: -25, fa1: 0, ua2: 35, fa2: 60, hd: -2 };
const jlTake = { tor: 179, th1: 30, sh1: -4, ft1: 70, th2: -16, sh2: -40, ft2: 40, ua1: -12, fa1: 10, ua2: 45, fa2: 70 };
const jlAir = { tor: 179, th1: 30, sh1: -20, ft1: 60, th2: -5, sh2: -45, ft2: 50, ua1: 8, fa1: 30, ua2: 12, fa2: 35 };
const jlTouch = { tor: 177, th2: 52, sh2: -8, ft2: 80, th1: -22, sh1: -62, ft1: 40, ua2: -15, fa2: 5, ua1: 25, fa1: 45, hd: -2 };

const bssBench = { type: 'bench', x: -146, w: 60 };

// Plank reference (push-ups top): pelvis, ankles; used to pin planks that need foot IK (feet wide).
const PLANK_PEL = [77, -41.7];
const plankFeet = { foot1: [-4.5, -15.2, 1, 13], foot2: [-4.5, -15.2, 1, 13] };

export const TRAIN = {
  'goblet-squat': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both', one: true }], poster: 2,
    frames: [
      goblet(550, 'out', 350, { tor: 180, th: 2, sh: -2, hd: 0 }),             // top (breath)
      goblet(750, 'in', 0, { tor: 170, th: 45, sh: -16, hd: -4 }),             // descent pass
      goblet(750, 'out', 120, { tor: 155, th: 100, sh: -33, hd: -10 }),        // bottom, elbows inside knees
      goblet(450, 'in', 0, { tor: 166, th: 50, sh: -18, hd: -6 }),             // ascent pass
    ],
  },

  // Bar on the upper traps (hands grip it automatically in 3D); camera turned toward her front so the
  // near plate does not hide her.
  'back-squat': {
    view: 'side', props: [{ type: 'barbell', at: 'back' }], poster: 2, cam: { yaw: -42 },
    frames: [
      { t: 600, ease: 'out', hold: 600, p: { th: 2, sh: -2, hd: 0, ...backSquatArms(180) } },
      { t: 800, ease: 'in', p: { tor: 166, th: 45, sh: -15, hd: -4, ...backSquatArms(166) } },
      { t: 800, ease: 'out', hold: 100, p: { tor: 142, th: 95, sh: -32, hd: -8, ...backSquatArms(142) } },
      { t: 500, ease: 'in', p: { tor: 160, th: 50, sh: -17, hd: -6, ...backSquatArms(160) } },
    ],
  },

  // Soft knees, hips travel back, dumbbells slide down the front of the thighs.
  'db-rdl': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 2,
    base: { L_ua: -0.99, L_fa: -0.99 },
    frames: [
      { t: 500, ease: 'out', hold: 400, p: { tor: 181, th: 2, sh: -2, ua: 4, fa: 4, hd: 0 } },
      { t: 400, ease: 'in', p: { tor: 166, th: 14, sh: 2, ua: -2, fa: -2, hd: 1 } },
      { t: 1500, ease: 'out', hold: 150, p: { tor: 122, th: 28, sh: 2, ua: -10, fa: -10, hd: 2 } },
      { t: 600, ease: 'in', p: { tor: 150, th: 20, sh: 2, ua: -6, fa: -6, hd: 1 } },
    ],
  },

  // Bar path held vertical over mid-foot with hand IK; plates rest on the floor at the bottom.
  // Lowering: hips back first with near-straight knees until the bar passes them.
  'bb-deadlift': {
    view: 'side', props: [{ type: 'barbell', at: 'hands' }], poster: 0,
    frames: [
      { t: 650, ease: 'out', hold: 550, ik: { hand1: [7, -20.3, -1, 21], hand2: [7, -20.3, -1, 21] }, p: { tor: 113, th: 74, sh: -14, ua: -4, fa: -4, hd: -8, bend: 0.1 } },
      { t: 750, ease: 'in', ik: { hand1: [7, -48, -1, 21], hand2: [7, -48, -1, 21] }, p: { tor: 118, th: 36, sh: 0, ua: -8, fa: -8, hd: -6 } },
      { t: 550, ease: 'out', hold: 450, ik: { hand1: [7, -82.2, -1, 21], hand2: [7, -82.2, -1, 21] }, p: { tor: 180, th: 0, sh: 0, ua: 6, fa: 6, hd: 0 } },
      { t: 900, ease: 'in', ik: { hand1: [7, -50, -1, 21], hand2: [7, -50, -1, 21] }, p: { tor: 111, th: 20, sh: 3, ua: -8, fa: -8, hd: -5 } },
    ],
  },

  // Rear foot laces on the bench (IK) and rolling on it, front foot planted; one side.
  'bulgarian-split-squat': {
    view: 'side', props: [bssBench, { type: 'dumbbell', hand: 'both' }], ik: { foot2: [-90, -50] }, poster: 2,
    frames: [
      { t: 500, ease: 'out', hold: 450, p: { tor: 176, th1: 18, sh1: 6, ft2: -76, ua: 2, fa: 2, hd: 0 } },
      { t: 600, ease: 'in', p: { tor: 172, th1: 55, sh1: -8, ft2: -86, ua: 1, fa: 1, hd: -2 } },
      { t: 1000, ease: 'out', hold: 120, p: { tor: 166, th1: 94, sh1: -17, ft2: -98, ua: 0, fa: 0, hd: -4 } },
      { t: 450, ease: 'in', p: { tor: 170, th1: 55, sh1: -8, ft2: -86, ua: 1, fa: 1, hd: -2 } },
    ],
  },

  // Alternating: near leg steps back, then far leg. Planted foot = anchor, stepping foot = IK.
  'db-reverse-lunge': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 3,
    frames: lungeFrames(),
  },

  // Upper back on the bench edge (pinned), feet planted (IK), hands keep the bar on the hip crease.
  'hip-thrust': {
    view: 'side', props: [{ type: 'bench', x: -88, w: 90 }, { type: 'barbell', at: 'hands', layer: 'back' }], cam: { yaw: -35 },
    pin: ['shoulder1', 0, -57], ik: { foot1: [90, -4], foot2: [87, -4] }, poster: 1,
    frames: [
      { t: 1400, hold: 150, ik: { hand1: [32.5, -34.5, -1, 20], hand2: [32.5, -34.5, -1, 20] }, p: { tor: -140, hd: 18 } },
      { t: 800, ease: 'out', hold: 600, ik: { hand1: [46.8, -71, -1, 20], hand2: [46.8, -71, -1, 20] }, p: { tor: -90, hd: 30, bend: 0.3 } },
    ],
  },

  // Box step-up, near leg leads then far leg leads.
  'step-ups': {
    view: 'side', props: [{ type: 'box', x: 25, w: 62, h: 40 }, { type: 'dumbbell', hand: 'both' }], poster: 6,
    frames: [...stepUpFrames(false), ...stepUpFrames(true)],
  },

  // Stand on the far leg, near leg swings back in line with the torso, dumbbell in the opposite hand.
  'single-leg-rdl': {
    view: 'side', anchor: ['ankle2', 0], props: [{ type: 'dumbbell', hand: 1 }], poster: 1,
    frames: [
      { t: 1150, hold: 450, p: { th1: -8, sh1: -30, ft1: 40, ua: 4, fa: 4, L_ua2: 0.97, L_fa2: 0.97 } },
      { t: 1700, p: { tor: 96, th2: 12, sh2: -6, th1: -83, sh1: -84, ft1: 5, ua1: 0, fa1: 0, ...relArms(96, 20, 22, '2'), L_ua2: 0.9, L_fa2: 0.9, hd: 2 } },
      { t: 300, p: { tor: 95, th2: 15, sh2: -6, th1: -82, sh1: -84, ft1: 5, ua1: -2, fa1: -2, ...relArms(95, 22, 24, '2'), L_ua2: 0.9, L_fa2: 0.9, hd: 2 } },
    ],
  },

  // Wide stance, toes out, knees track out over the toes; feet IK-locked, pelvis pinned.
  // One dumbbell hangs vertically between the legs, both hands cupping the top plate.
  'sumo-squat': {
    view: 'front', props: [{ type: 'dumbbell', hand: 'both', one: true }], poster: 2,
    ik: {
      foot1: [-32.3, -5.5, -1], foot2: [32.3, -5.5, 1],
      hand1: { at: 'pelvis', x: -3.5, y: 3.3, d: 12, bend: -1 }, hand2: { at: 'pelvis', x: 3.5, y: 3.3, d: 12, bend: 1 },
    },
    frames: [
      { t: 550, ease: 'out', hold: 400, pin: ['pelvis', 0, -85.5], p: { th: 16, sh: 12, ko: 25, ua: -11, fa: -11 } },
      { t: 750, ease: 'in', pin: ['pelvis', 0, -68], p: { th: 50, L_th: 0.9, sh: 2, ko: 30, ua: -11, fa: -11 } },
      { t: 750, ease: 'out', hold: 120, pin: ['pelvis', 0, -49.5], p: { th: 87, L_th: 0.72, sh: -10, ko: 36, ua: -11, fa: -11, hd: 2 } },
      { t: 450, ease: 'in', pin: ['pelvis', 0, -68], p: { th: 50, L_th: 0.9, sh: 2, ko: 30, ua: -11, fa: -11 } },
    ],
  },

  // Hike → hip snap (bell still low) → float at chest height → arms meet the ribs, hinge, hike again.
  // Both hands side by side on the handle; the bell lines up with the forearms.
  'kb-swing': {
    view: 'side', props: [{ type: 'kettlebell', hand: 'both', hang: 'arm' }], poster: 2,
    frames: [
      swing(320, 'out', 0, { tor: 128, th: 22, sh: -2, hd: -3 }, -40, -45),   // hike
      swing(280, 'in', 0, { tor: 180, th: 1, sh: -1, hd: 0 }, 28, 24),          // hip lockout, arms lag
      swing(320, 'out', 120, { tor: 180, th: 1, sh: -1, hd: 0 }, 88, 86),       // float
      swing(300, 'in', 0, { tor: 178, th: 4, sh: -3, hd: -1 }, 25, 22),         // arms meet the ribs
    ],
  },

  // Isometric hold — the engine breathes; only a slow chest rise and head settle here.
  'wall-sit': {
    view: 'side', props: [{ type: 'wall', x: -57 }], poster: 0,
    frames: [
      { t: 1900, p: { th: 90, sh: 0, ua: 85, fa: 85, hd: 0 } },
      { t: 1300, p: { th: 90, sh: 0, ua: 85, fa: 85, bend: -0.35, hd: -2 } },
    ],
  },

  // -------------------------------------------------------------------------------------------------
  // STRENGTH · PUSH
  // -------------------------------------------------------------------------------------------------
  // Toes anchored, hands planted (IK), elbows tucked about 45°. Chest stops a fist above the floor.
  'push-ups': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [121.5, -5, -1, 17], hand2: [121.5, -5, -1, 17] }, poster: 0,
    frames: [
      { t: 850, ease: 'out', hold: 300, p: P(POSES.plank, { hd: 0, eo: -30 }) },
      { t: 1300, hold: 100, p: P(POSES.plank, { tor: 93, th: -87, sh: -87, ft: 18, hd: 0, eo: -30 }) },
    ],
  },

  // Knees anchored, feet lifted and crossed, straight line knees→head.
  'knee-push-ups': {
    view: 'side', anchor: ['knee1', 0], ik: { hand1: [79, -5, -1, 17], hand2: [79, -5, -1, 17] }, poster: 0,
    frames: [
      { t: 850, ease: 'out', hold: 300, p: { tor: 125, th: -55, sh1: -110, sh2: -100, ft: -135, hd: 0, eo: -30 } },
      { t: 1300, hold: 100, p: { tor: 100.5, th: -79.5, sh1: -110, sh2: -100, ft: -135, hd: 0, eo: -30 } },
    ],
  },

  // Hands on the bench edge, chest lowers to the bench.
  'incline-push-ups': {
    view: 'side', anchor: ['toe1', 0], props: [{ type: 'bench', x: 88, w: 72 }],
    ik: { hand1: [95, -50.5, -1, 16], hand2: [95, -50.5, -1, 16] }, poster: 0,
    frames: [
      { t: 850, ease: 'out', hold: 300, p: { tor: 132, th: -48, sh: -48, ft: 50, hd: 0, eo: -30 } },
      { t: 1300, hold: 100, p: { tor: 113, th: -67, sh: -67, ft: 41, hd: -2, eo: -30 } },
    ],
  },

  // Pelvis pinned on the bench, feet planted; dumbbells from chest level to stacked over the shoulders.
  'db-bench-press': {
    view: 'side', props: [{ type: 'bench', x: -45, w: 95, h: 38 }, { type: 'dumbbell', hand: 'both' }],
    pin: ['pelvis', 40, -58], ik: { foot1: [95, -4], foot2: [91, -4] }, poster: 1,
    frames: [
      { t: 1000, hold: 300, ease: 'out', p: P(POSES.supine, { ft: 90, ua: 180, fa: 181, hd: 6, bend: -0.3 }) },
      { t: 1700, hold: 100, p: P(POSES.supine, { ft: 90, ua: 60, L_ua: 0.85, fa: 178, hd: 6, bend: -0.3 }) },
    ],
  },

  // Bar path authored with hand IK: J-curve from over the shoulders to the lower sternum, grip ≈1.5×
  // shoulder width; camera toward her front so the plate does not cover her face.
  'bb-bench-press': {
    view: 'side', props: [{ type: 'bench', x: -45, w: 95, h: 38 }, { type: 'barbell', at: 'hands' }], cam: { yaw: -38 },
    pin: ['pelvis', 40, -58], ik: { foot1: [95, -4], foot2: [91, -4] }, poster: 2,
    frames: [
      { t: 550, ease: 'out', hold: 300, ik: { hand1: [-5.8, -110.5, -1, 27], hand2: [-5.8, -110.5, -1, 27] }, p: P(POSES.supine, { ft: 90, ua: 180, fa: 181, hd: 6, bend: -0.3 }) },
      { t: 900, ease: 'in', ik: { hand1: [1.2, -90, -1, 27], hand2: [1.2, -90, -1, 27] }, p: P(POSES.supine, { ft: 90, ua: 110, fa: 178, hd: 6, bend: -0.3 }) },
      { t: 800, ease: 'out', hold: 150, ik: { hand1: [7.2, -72, -1, 27], hand2: [7.2, -72, -1, 27] }, p: P(POSES.supine, { ft: 90, ua: 55, L_ua: 0.85, fa: 178, hd: 6, bend: -0.3 }) },
      { t: 450, ease: 'in', ik: { hand1: [1.2, -90, -1, 27], hand2: [1.2, -90, -1, 27] }, p: P(POSES.supine, { ft: 90, ua: 110, fa: 178, hd: 6, bend: -0.3 }) },
    ],
  },

  // Scapular plane (elbows slightly forward), slight convergence at lockout.
  'db-shoulder-press': {
    view: 'front', props: [{ type: 'dumbbell', hand: 'both', orient: 'bar' }], poster: 0,
    frames: [
      { t: 1600, hold: 150, p: { ua: 80, fa: 178, L_ua: 0.93 } },
      { t: 900, hold: 250, ease: 'out', p: { ua: 172, fa: 178, L_ua: 0.98, bend: -0.2 } },
    ],
  },

  // Front rack → bar straight up past the face (torso back a touch, chin back) → "through the window".
  'bb-overhead-press': {
    view: 'side', props: [{ type: 'barbell', at: 'hands', layer: 'back' }], poster: 2, cam: { yaw: -40 },
    frames: [
      { t: 600, ease: 'out', hold: 450, ik: { hand1: [12, -140, -1, 22], hand2: [12, -140, -1, 22] }, p: { tor: 180, hd: 0, ua: 30, fa: 175 } },
      { t: 350, ease: 'in', ik: { hand1: [15, -166, -1, 22], hand2: [15, -166, -1, 22] }, p: { tor: 182, hd: 6, ua: 120, fa: 172 } },
      { t: 400, ease: 'out', hold: 350, ik: { hand1: [3, -191, -1, 22], hand2: [3, -191, -1, 22] }, p: { tor: 179, hd: 0, ua: 178, fa: 180 } },
      { t: 700, ease: 'in', ik: { hand1: [15, -166, -1, 22], hand2: [15, -166, -1, 22] }, p: { tor: 182, hd: 6, ua: 120, fa: 172 } },
    ],
  },

  // Scapular plane, slight forward lean, lead with the elbows; slow lowering.
  'lateral-raises': {
    view: 'front', props: [{ type: 'dumbbell', hand: 'both', orient: 'end' }], poster: 1,
    base: { L_tor: 0.985, L_ua: 0.95, L_fa: 0.95 },
    frames: [
      { t: 1600, hold: 200, p: { ua: 12, fa: 10 } },
      { t: 1000, hold: 200, p: { ua: 86, fa: 80, hd: 2 } },
    ],
  },

  'front-raises': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1600, hold: 150, p: { ua: 7, fa: 4 } },
      { t: 1000, hold: 200, p: { ua: 90, fa: 87, tor: 180 } },
    ],
  },

  // Hands on the bench edge behind, feet planted; hips just in front of the edge, straight down,
  // elbows bend straight back to about 90°.
  'bench-dips': {
    view: 'side', props: [{ type: 'bench', x: -90, w: 94 }],
    ik: { hand1: [-1, -50.5, -1, 17], hand2: [-1, -50.5, -1, 17], foot1: [54, -4], foot2: [51, -4] }, poster: 1,
    frames: [
      { t: 900, hold: 250, ease: 'out', pin: ['pelvis', 16.5, -56], p: { tor: 185, ft: 90, ua: -15, fa: -10, eo: -25, ...legAng([16.5, -56], [54, -4], '') } },
      { t: 1300, hold: 100, pin: ['pelvis', 16, -37], p: { tor: 178, ft: 90, hd: 4, ua: -95, fa: -5, eo: -25, ...legAng([16, -37], [54, -4], '') } },
    ],
  },

  // One dumbbell, both hands under the top plate; upper arms stay by the ears (elbows forward and
  // narrow), the forearms fold back BEHIND the head (fa 306 = −54 reached through the back).
  'overhead-tricep-ext': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both', one: true }], poster: 2,
    frames: [
      ote(250, 'out', 250, { ua: 172, fa: 178, hd: 3 }),
      ote(800, 'in', 0, { ua: 169, fa: 242, hd: 4, bend: 0.15 }),
      ote(800, 'out', 150, { ua: 166, fa: 306, hd: 4, bend: 0.3 }),
      ote(500, 'in', 0, { ua: 169, fa: 242, hd: 4, bend: 0.15 }),
    ],
  },

  // Hips high, head travels just in front of the hands, press back up.
  'pike-push-ups': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [60, -5.5, -1, 16], hand2: [60, -5.5, -1, 16] }, poster: 0,
    frames: [
      { t: 900, ease: 'out', hold: 400, p: { tor: 45, th: -25, sh: -25, ft: 58, hd: 4, eo: -30 } },
      { t: 1500, hold: 100, p: { tor: 20, th: -40, sh: -40, ft: 48, hd: 6, eo: -30 } },
    ],
  },

  // -------------------------------------------------------------------------------------------------
  // STRENGTH · PULL
  // -------------------------------------------------------------------------------------------------
  // Real dead hang (arms straight, feet well off the floor, knees softly bent behind), shoulder blades
  // pull down first, then elbows drive to the ribs; chest to the bar with a slight lean back.
  'pull-ups': {
    view: 'front', props: [{ type: 'bar', x1: -70, x2: 70, y: -219.8 }],
    ik: { hand1: [-25.1, -217.8, 1, -1.65], hand2: [25.1, -217.8, -1, -1.65] }, poster: 2,
    base: { th: -2, sh: -2, L_sh: 0.97, L_th: 0.97, ft: 8, L_ft: 0.55 },
    frames: [
      { t: 200, pin: ['pelvis', 0, -117.7], p: { ua: 164, fa: 166, hd: 0, L_tor: 0.997 } },
      { t: 250, pin: ['pelvis', 0, -123.3], p: { ua: 158, fa: 168, hd: 0, L_tor: 0.998 } },
      { t: 950, hold: 250, pin: ['pelvis', 0, -165], p: { ua: 70, fa: 170, hd: -4, L_tor: -0.996 } },
      { t: 1550, pin: ['pelvis', 0, -123.3], p: { ua: 158, fa: 168, hd: 0, L_tor: 0.998 } },
    ],
  },

  // Tall kneel, band from a high anchor; scapulae depress first, then elbows to the back pockets.
  'band-lat-pulldown': {
    view: 'front', props: [{ type: 'anchor', x: 0, y: -172 }, { type: 'band', from: [0, -172], to: ['hand1', 'hand2'] }], poster: 2,
    base: { th: 1, sh: 1, L_sh: -0.08, ft: 0, L_ft: -0.25 },
    frames: [
      { t: 1300, hold: 250, pin: ['pelvis', 0, -49], p: { ua: 160, fa: 165, L_tor: -0.9999 } },
      { t: 220, ease: 'in', pin: ['pelvis', 0, -49], p: { ua: 152, fa: 162, L_tor: -0.999 } },
      { t: 750, ease: 'out', hold: 300, pin: ['pelvis', 0, -49], p: { ua: 25, fa: 175, bend: -0.4, hd: -3, L_tor: -0.996 } },
    ],
  },

  // Band anchored at chest height in front; reach (shoulders forward), elbows drive back to the ribs.
  'band-row': {
    view: 'side', props: [{ type: 'bar', x1: 102, x2: 128, y: -122 }, { type: 'band', from: [102, -122], to: ['hand1', 'hand2'] }], poster: 1,
    frames: [
      { t: 1400, hold: 150, p: { th: 5, sh: -5, ua: 78, fa: 78, tor: 178, hd: 2 } },
      { t: 800, hold: 350, ease: 'out', p: { th: 5, sh: -5, ua: -45, fa: 80, bend: -0.3, tor: 180 } },
    ],
  },

  // Flat back hinge, forearms stay vertical, dumbbells to the hip pockets, elbows ~30° from the body.
  'db-bent-over-row': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1400, hold: 150, p: { tor: 110, th: 28, sh: -4, ua: -2, fa: -2, hd: 2, bend: -0.2, eo: -20 } },
      { t: 800, hold: 300, ease: 'out', p: { tor: 110, th: 28, sh: -4, ua: -85, fa: 2, hd: 2, bend: -0.4, eo: -20 } },
    ],
  },

  // Bar hangs just in front of the kneecaps, rows to the navel; grip just wider than the shoulders.
  'bb-bent-over-row': {
    view: 'side', props: [{ type: 'barbell', at: 'hands' }], poster: 1, cam: { yaw: -48 },
    frames: [
      { t: 1400, hold: 150, p: { tor: 110, th: 28, sh: -4, ua: 2, fa: 2, L_ua: 0.97, L_fa: 0.97, hd: 2, bend: -0.2 } },
      { t: 800, hold: 300, ease: 'out', p: { tor: 110, th: 28, sh: -4, ua: -82, fa: 10, L_ua: 0.97, L_fa: 0.97, hd: 2, bend: -0.4 } },
    ],
  },

  // Far knee + far hand on the bench, near foot on the floor; near arm hangs beside the bench (out to
  // its own side) and rows to the hip pocket.
  'single-arm-row': {
    view: 'side', props: [{ type: 'bench', x: -45, w: 110, h: 32 }, { type: 'dumbbell', hand: 1, orient: 'bar' }],
    pin: ['pelvis', 0, -88], ik: { foot1: [6, -4, 1, 16], hand2: [50, -44.5] }, poster: 1,
    frames: [
      { t: 1500, hold: 150, p: { tor: 102, th2: 21.3, sh2: -86, ft2: -90, ua1: 4, fa1: 4, L_ua1: 0.95, L_fa1: 0.95, hd: 0 } },
      { t: 800, hold: 300, ease: 'out', p: { tor: 102, th2: 21.3, sh2: -86, ft2: -90, ua1: -88, fa1: 2, L_ua1: 0.97, L_fa1: 0.95, hd: 0 } },
    ],
  },

  // High plank on dumbbells, feet wide; brace, hover the bell, row to the hip, lower, re-plant.
  'renegade-row': {
    view: 'side', pin: ['pelvis', 76.5, -43.2], props: [{ type: 'dumbbell', hand: 'both' }],
    ik: { hand1: [121, -7, -1, 17], hand2: [121, -7, -1, 17], foot1: [-4.5, -15.2, 1, 16], foot2: [-4.5, -15.2, 1, 16] }, poster: 2,
    frames: [...renegadeSide(1), ...renegadeSide(2)],
  },

  // Elbows pinned at the sides, slow lowering.
  'bicep-curls': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1700, hold: 200, p: { ua: 2, fa: 3 } },
      { t: 900, hold: 250, ease: 'out', p: { ua: 12, fa: 152 } },
    ],
  },

  // Neutral grip: dumbbell seen along its handle.
  'hammer-curls': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both', orient: 'bar' }], poster: 1,
    frames: [
      { t: 1700, hold: 200, p: { ua: 2, fa: 3 } },
      { t: 900, hold: 250, ease: 'out', p: { ua: 9, fa: 145 } },
    ],
  },

  // Band at face height; pull toward the forehead with elbows high, hands by the temples.
  'face-pulls': {
    view: 'side', props: [{ type: 'bar', x1: 114, x2: 140, y: -150 }, { type: 'band', from: [114, -150], to: ['hand1', 'hand2'] }], poster: 1,
    frames: [
      { t: 1300, hold: 150, p: { th: 4, sh: -4, ua: 97, fa: 97 } },
      { t: 850, hold: 400, ease: 'out', p: { th: 4, sh: -4, ua: -80, L_ua: 0.6, fa: 140, bend: -0.3 } },
    ],
  },

  // -------------------------------------------------------------------------------------------------
  // HIIT
  // -------------------------------------------------------------------------------------------------
  // Squat, hands down, low kick back to a braced plank, hop in, jump and reach, soft landing, breathe.
  'burpees': {
    view: 'side', poster: 5,
    frames: burpeeFrames(),
  },

  // Countermovement dip, take-off, ballistic flight (air 25 ≈ 225 ms up / down), toes-first landing that
  // absorbs, then stand and breathe.
  'squat-jumps': {
    view: 'side', anchor: ['toe1', 14], poster: 3,
    frames: [
      { t: 220, ease: 'out', p: { tor: 160, th: 45, sh: -25, ft: 90, ua: 40, fa: 50, hd: -3 } },         // absorb
      { t: 350, hold: 400, p: { tor: 180, th: 3, sh: -3, ft: 90, ua: 4, fa: 10, hd: 0 } },               // stand, breathe
      { t: 380, hold: 60, p: { tor: 145, th: 86, sh: -28, ft: 90, ua: -40, fa: -30, hd: -6 } },          // dip
      { t: 240, ease: 'in', p: { tor: 178, th: 4, sh: -4, ft: 45, ua: 150, fa: 160 } },                  // take-off
      { t: 225, ease: 'out', air: 25, p: { tor: 180, ft: 50, ua: 168, fa: 172 } },                       // apex
      { t: 225, ease: 'in', p: { tor: 176, th: 14, sh: -10, ft: 60, ua: 70, fa: 75 } },                  // touchdown
    ],
  },

  // Lunge, drive, scissor the legs mid-air, touch down and absorb into the opposite lunge.
  'jump-lunges': {
    view: 'side', anchor: ['pelvis', 0], poster: 0,
    frames: [
      { t: 220, ease: 'out', hold: 120, p: jlA },
      { t: 200, ease: 'in', p: jlTake },
      { t: 190, ease: 'out', air: 18, p: jlAir },
      { t: 190, ease: 'in', p: jlTouch },
      { t: 220, ease: 'out', hold: 120, p: swap(jlA) },
      { t: 200, ease: 'in', p: swap(jlTake) },
      { t: 190, ease: 'out', air: 18, p: swap(jlAir) },
      { t: 190, ease: 'in', p: swap(jlTouch) },
    ],
  },

  // Dip, explode, knees up to the hands at the apex, extend to land, absorb, reset.
  'tuck-jumps': {
    view: 'side', poster: 3,
    frames: [
      { t: 350, hold: 300, anchor: ['toe1', 14], p: { th: 4, sh: -4, ft: 90, ua: 8, fa: 20 } },
      { t: 260, anchor: ['toe1', 14], p: { tor: 155, th: 50, sh: -26, ft: 90, ua: -40, fa: -30, hd: -6 } },
      { t: 180, ease: 'in', anchor: ['toe1', 14], p: { tor: 178, th: 2, sh: -2, ft: 40, ua: 120, fa: 130 } },
      { t: 250, ease: 'out', pin: ['pelvis', 0, -126], p: { tor: 167, th: 100, sh: -18, ft: 60, ua: 40, fa: 95, hd: 4 } },
      { t: 250, ease: 'in', pin: ['pelvis', 0, -100], p: { tor: 176, th: 8, sh: -4, ft: 55, ua: 40, fa: 50 } },
      { t: 220, ease: 'out', hold: 80, anchor: ['toe1', 14], p: { tor: 160, th: 45, sh: -25, ft: 90, ua: 30, fa: 40, hd: -3 } },
    ],
  },

  // High plank, feet wide; hand lifts straight up, crosses to tap the OPPOSITE shoulder, pauses,
  // returns above its spot and re-plants. Hips stay level (only the chest turns a few degrees).
  'plank-shoulder-taps': {
    view: 'side', pin: ['pelvis', ...PLANK_PEL],
    ik: { hand1: [121.5, -5, -1, 17], hand2: [121.5, -5, -1, 17], ...plankFeet }, poster: 2,
    frames: [...tapSide(1), ...tapSide(2)],
  },

  // Front squat with dumbbells racked on the shoulders (neutral grip), press starts as the legs finish.
  'db-thrusters': {
    view: 'side', anchor: ['toe1', 14], props: [{ type: 'dumbbell', hand: 'both', orient: 'bar' }], poster: 4,
    frames: [
      { t: 450, p: { tor: 176, th: 8, sh: -8, hd: 0, ...relArms(176, 50, 195) } },                         // rack, knees soften
      { t: 700, hold: 80, p: { tor: 150, th: 95, sh: -30, hd: -6, ...relArms(150, 50, 195) } },            // bottom
      { t: 350, ease: 'in', p: { tor: 176, th: 20, sh: -10, hd: -2, ...relArms(176, 52, 192) } },          // drive
      { t: 200, p: { tor: 180, th: 0, sh: 0, ft: 80, ua: 120, fa: 178, hd: 2 } },                          // press through
      { t: 220, ease: 'out', hold: 200, p: { tor: 180, th: 1, sh: -1, ft: 90, ua: 176, fa: 180, hd: 0 } }, // lockout
    ],
  },

  // One arm: floor → controlled pull to the knee → hip snap → high pull (elbow up and out) → punch under
  // into a quarter squat → stand → lower in two stages (shoulder, hip) → hinge to the floor.
  'db-snatch': {
    view: 'side', anchor: ['toe1', 14], props: [{ type: 'dumbbell', hand: 1 }], poster: 5,
    frames: [
      { t: 480, ease: 'out', hold: 120, ik: { hand1: [9, -13, -1, 3] }, p: { tor: 112, th: 92, sh: -26, ua1: 0, fa1: 0, ua2: 10, fa2: 40, hd: -8 } },
      { t: 260, ease: 'in', ik: { hand1: [9, -52, -1, 6] }, p: { tor: 122, th: 40, sh: -4, ua1: -5, fa1: -5, ua2: 6, fa2: 25, hd: -6 } },
      { t: 190, ease: 'out', p: { tor: 182, th: 0, sh: 0, ft: 45, ua1: 4, fa1: 4, ua2: -8, fa2: 0, hd: 0 } },
      { t: 170, ease: 'in', p: { tor: 180, th: 2, sh: -2, ft: 60, ua1: 60, L_ua1: 0.65, fa1: 170, eo1: 30, ua2: -4, fa2: 6 } },
      { t: 190, ease: 'out', p: { tor: 176, th: 28, sh: -22, ft: 90, ua1: 178, fa1: 180, ua2: 20, L_ua2: 0.9, fa2: 30 } },
      { t: 280, hold: 200, p: { tor: 180, th: 1, sh: -1, ua1: 178, fa1: 180, ua2: 4, fa2: 8 } },
      { t: 380, p: { tor: 180, th: 3, sh: -3, ua1: 40, fa1: 175, ua2: 4, fa2: 8 } },
      { t: 320, p: { tor: 178, th: 6, sh: -6, ua1: 4, fa1: 4, ua2: 4, fa2: 8 } },
    ],
  },

  // Knees hover; opposite hand and foot step together — two steps forward, two back. Slow and steady.
  'bear-crawl': {
    view: 'side', poster: 1,
    frames: bearFrames(),
  },

  // Quick quarter dip, drive with the legs, arms finish the press, lock out; lower with a soft knee.
  'push-press': {
    view: 'side', anchor: ['toe1', 14], props: [{ type: 'dumbbell', hand: 'both', orient: 'bar' }], poster: 3,
    frames: [
      { t: 450, ease: 'out', hold: 300, p: { ...relArms(180, 50, 195) } },
      { t: 260, p: { tor: 180, th: 18, sh: -16, ...relArms(180, 50, 195) } },
      { t: 160, ease: 'out', p: { ft: 55, ua: 110, fa: 176 } },
      { t: 220, ease: 'out', hold: 250, p: { ft: 90, ua: 178, fa: 180 } },
      { t: 650, p: { th: 8, sh: -8, ua: 60, fa: 192 } },
    ],
  },

};

// Kettlebell swing frame: arms relative to the torso are given as absolute ua/fa; both hands on the handle.
function swing(t, ease, hold, p, ua, fa) {
  const hands = armAt(p.tor, ua, fa, 4);
  return { t, ease, hold, ik: { hand1: hands, hand2: { ...hands } }, p: { ...p, ua, fa } };
}

// Overhead triceps: hands together on one dumbbell (neck-attached IK), elbows tucked toward the ears.
function ote(t, ease, hold, p) {
  const h = armAt(180, p.ua, p.fa, 3.5, 0.98);
  return { t, ease, hold, ik: { hand1: h, hand2: { ...h } }, p: { ...p, eo: -15 } };
}

// Reverse lunge, one side: skim back low, toe touches down, drop (rear knee hovers), drive back.
function lungeFrames() {
  const hip = (th, sh) => { const k = [-42 * dv(sh)[0], -4 - 42 * dv(sh)[1]]; return [k[0] - 44 * dv(th)[0], k[1] - 44 * dv(th)[1]]; };
  const rear = (th1, sh1, ank, extra) => ({ ...legAng(hip(th1, sh1), ank, '2'), ...extra });
  const A = { ua: 0, fa: 0 };
  const stand = { ...A, ft: 90 };
  const half = [
    { t: 1, anchor: ['ankle1', 0], ik: {}, p: stand },
    { t: 300, ease: 'in', anchor: ['ankle1', 0], ik: { foot2: [-26, -12] }, p: { ...A, th1: 22, sh1: -4, tor: 177, ft2: 60, ...rear(22, -4, [-26, -12]) } },
    { t: 450, ease: 'out', anchor: ['ankle1', 0], ik: { foot2: [-78, -15.5] }, p: { ...A, th1: 42, sh1: -4, tor: 175, ft2: 35, ...rear(42, -4, [-78, -15.5]) } },
    { t: 650, ease: 'out', hold: 150, anchor: ['ankle1', 0], ik: { foot2: [-75.9, -16.7] }, p: { ua: 4, fa: 6, th1: 78, sh1: -6, tor: 173, ft2: 25, hd: -3, ...rear(78, -6, [-75.9, -16.7]) } },
    { t: 450, ease: 'in', anchor: ['ankle1', 0], ik: { foot2: [-36, -12] }, p: { ...A, th1: 30, sh1: -3, tor: 177, ft2: 60, ...rear(30, -3, [-36, -12]) } },
    { t: 350, ease: 'out', hold: 300, anchor: ['ankle1', 0], ik: {}, p: stand },
  ];
  // Same frames for the other leg. The standing frames are identical whichever foot is the anchor,
  // so the 1 ms switch between them is invisible.
  const other = half.map(f => ({ ...f, anchor: ['ankle2', 0], ik: swap(f.ik), p: swap(f.p) }));
  return [...half, ...other];
}

// Step-up, one side. Box spans x 25…87, top y -40 (planted ankle on it ≈ -44). Pelvis pinned on an
// arc; every frame carries th/sh hints that match the IK feet. Feet clear the box edge going up and down.
function stepUpFrames(mirror) {
  const lead = mirror ? 'foot2' : 'foot1', trail = mirror ? 'foot1' : 'foot2';
  const Ls = mirror ? '2' : '1', Ts = mirror ? '1' : '2';
  const arms = (a = 0) => ({ ua: 2 + a, fa: 3 + a });
  const fr = (t, pel, fl, ftr, p, extra = {}) => ({
    t, pin: ['pelvis', ...pel], ik: { [lead]: fl, [trail]: ftr },
    p: { ...arms(), ...legAng(pel, fl, Ls), ...legAng(pel, ftr, Ts), ...p }, ...extra,
  });
  const ftL = v => ({ ['ft' + Ls]: v }), ftT = v => ({ ['ft' + Ts]: v });
  return [
    fr(260, [0, -88.6], [0, -4], [0, -4], { tor: 180, hd: 0, ...ftL(90), ...ftT(90) }, { hold: 150, ease: 'out' }),
    fr(360, [1, -88], [10, -50], [0, -4], { tor: 178, ...ftL(100), ...ftT(90) }),                                    // lift
    fr(240, [4, -87.5], [50, -44], [0, -4], { tor: 176, ...ftL(90), ...ftT(90) }, { ease: 'out' }),                  // place
    fr(220, [16, -86], [50, -44], [-1, -9], { tor: 164, hd: -6, ...ftL(90), ...ftT(60), ...arms(4) }),               // lean
    fr(260, [28, -100], [50, -44], [2, -24], { tor: 166, hd: -5, ...ftL(90), ...ftT(45), ...arms(6) }, { ease: 'in' }), // drive
    fr(240, [42, -120], [50, -44], [14, -66], { tor: 174, hd: -2, ...ftL(90), ...ftT(70), ...arms(3) }, { ease: 'out' }),
    fr(240, [48, -128.5], [50, -44], [46, -44], { tor: 180, hd: 0, ...ftL(90), ...ftT(90) }, { hold: 200 }),        // tall
    fr(340, [38, -116], [50, -44], [12, -56], { tor: 174, ...ftL(90), ...ftT(70) }, { ease: 'in' }),                 // trail back
    fr(420, [14, -92], [50, -44], [-2, -12], { tor: 170, hd: -3, ...ftL(90), ...ftT(40) }, { ease: 'out' }),         // slow down
    fr(260, [5, -89], [50, -44], [0, -4], { tor: 176, ...ftL(90), ...ftT(90) }),
    fr(300, [2, -88.5], [14, -52], [0, -4], { tor: 178, ...ftL(90), ...ftT(90) }, { ease: 'in' }),                   // lead steps down
  ];
}

// Renegade row, one side: brace, hover the bell, row to the hip, lower, hover, re-plant.
function renegadeSide(s) {
  const h = 'hand' + s, plank = P(POSES.plank, { tor: 109, th: -71, sh: -71, hd: 0 });
  return [
    { t: 250, ease: 'out', hold: 200, p: plank },
    { t: 250, ease: 'in', ik: { [h]: [121, -13, -1, 17] }, p: { ...plank, tw: s === 1 ? 2 : -2, ['ua' + s]: -8, ['fa' + s]: -4 } },
    { t: 600, ease: 'out', hold: 250, ik: { [h]: null }, p: { ...plank, tw: s === 1 ? 3 : -3, ['ua' + s]: -85, ['fa' + s]: 0, ['eo' + s]: -15 } },
    { t: 550, ease: 'in', ik: { [h]: [121, -13, -1, 17] }, p: { ...plank, tw: s === 1 ? 2 : -2, ['ua' + s]: -8, ['fa' + s]: -4 } },
  ];
}

// Shoulder tap, one side (s = tapping hand).
function tapSide(s) {
  const h = 'hand' + s, o = s === 1 ? '2' : '1';
  const plank = P(POSES.plank, { hd: 0 });
  const lift = { [h]: [121.5, -14, -1, 17] };
  const tw = s === 1 ? 4 : -4;
  const reach = { ...plank, ['ua' + s]: 60, ['fa' + s]: -120, ['eo' + s]: 35 };
  return [
    { t: 200, ease: 'out', hold: 150, p: plank },
    { t: 220, ease: 'out', ik: lift, p: { ...plank, tw: tw / 2, ['ua' + s]: 6, ['fa' + s]: 8 } },
    { t: 420, ease: 'inout', hold: 220, ik: { [h]: { at: 'shoulder' + o, x: 4, y: -4, d: 4, bend: -1 } }, p: { ...reach, tw } },
    { t: 400, ease: 'inout', ik: lift, p: { ...plank, tw: tw / 2, ['ua' + s]: 6, ['fa' + s]: 8 } },
  ];
}

function bearFrames() {
  const S = 22, LIFT_H = 6, LIFT_F = 7;
  const pose = { tor: 94, hd: 2, ft: 10 };
  const st = { p: 0, h1: 47, h2: 47, f1: -40, f2: -40 };
  const frame = (t, s, lifted = {}, bob = 0, rock = 0) => ({
    t, pin: ['pelvis', s.p, -56 - bob], p: { ...pose, tor: pose.tor + rock },
    ik: {
      hand1: [s.h1, -4.5 - (lifted.h1 ? LIFT_H : 0), -1], hand2: [s.h2, -4.5 - (lifted.h2 ? LIFT_H : 0), -1],
      foot1: [s.f1, -17.5 - (lifted.f1 ? LIFT_F : 0), 1], foot2: [s.f2, -17.5 - (lifted.f2 ? LIFT_F : 0), 1],
    },
  });
  const out = [frame(250, st)];
  let cur = { ...st }, n = 0;
  const step = (h, f, dir) => {
    const mid = { ...cur, p: cur.p + dir * S / 4, [h]: cur[h] + dir * S / 2, [f]: cur[f] + dir * S / 2 };
    const rock = n % 2 ? -2 : 2;
    out.push({ ...frame(250, mid, { [h]: 1, [f]: 1 }, rock > 0 ? -1.5 : 1.5, rock), ease: 'in' });
    cur = { ...cur, p: cur.p + dir * S / 2, [h]: cur[h] + dir * S, [f]: cur[f] + dir * S };
    out.push({ ...frame(250, cur), ease: 'out' });
    n++;
  };
  step('h1', 'f2', 1); step('h2', 'f1', 1); step('h1', 'f2', -1); step('h2', 'f1', -1);
  out.pop(); // last step lands on the start frame (loop wrap)
  out[0] = { ...out[0], ease: 'out' };
  return out;
}

// Burpee: pelvis path pinned, feet + hands IK so nothing slides. Hands hover before they plant; the
// kick back and hop in stay low (feet ~12 units up) with the feet arriving over their spot in the air.
function burpeeFrames() {
  const H = y => ({ hand1: [32, y, -1, 16], hand2: [32, y, -1, 16] });
  const feet = (x, y) => ({ foot1: [x, y, 1, 9], foot2: [x, y, 1, 9] });
  const PL = [-8.5, -43.5];
  return [
    // stand, breathe
    { t: 300, hold: 450, pin: ['pelvis', 0, -89.6], ik: feet(0, -4), p: { th: 2, sh: -2, ft: 90, ua: 4, fa: 8, hd: 0 } },
    // squat down, hands reach for the floor
    { t: 420, ease: 'in', pin: ['pelvis', -12, -44], ik: { ...feet(0, -4), ...H(-14) }, p: { tor: 118, th: 100, sh: -30, ft: 90, ua: 40, fa: 20, hd: -6 } },
    // hands plant
    { t: 160, ease: 'out', pin: ['pelvis', -10, -36], ik: { ...feet(0, -4), ...H(-4.5) }, p: { tor: 104, th: 110, sh: -35, ft: 90, ua: 10, fa: 5, hd: -4 } },
    // load the hands: shoulders over the wrists, heels rise
    { t: 130, pin: ['pelvis', -2, -40], ik: { ...feet(0, -8), ...H(-4.5) }, p: { tor: 100, th: 100, sh: -40, ft: 60, ua: 0, fa: 0, hd: -2 } },
    // kick back, feet low in the air
    { t: 170, ease: 'in', pin: ['pelvis', -6, -51], ik: { ...feet(-60, -22), ...H(-4.5) }, p: { tor: 97, ...legAng([-6, -51], [-60, -22], ''), ft: 30, ua: 0, fa: 0, hd: 0 } },
    // land in a braced plank
    { t: 170, ease: 'out', hold: 220, pin: ['pelvis', ...PL], ik: { ...feet(-89.6, -17.3), ...H(-4.5) }, p: P(POSES.plank, { hd: 0 }) },
    // hop in
    { t: 180, ease: 'in', pin: ['pelvis', -6, -51], ik: { ...feet(-60, -22), ...H(-4.5) }, p: { tor: 97, ...legAng([-6, -51], [-60, -22], ''), ft: 30, ua: 0, fa: 0, hd: 0 } },
    // feet land flat behind the hands
    { t: 170, ease: 'out', pin: ['pelvis', -12, -38], ik: { ...feet(0, -4), ...H(-4.5) }, p: { tor: 102, th: 108, sh: -34, ft: 90, ua: 0, fa: 0, hd: -4 } },
    // chest up, hands leave the floor, arms swing back
    { t: 220, pin: ['pelvis', -10, -46], ik: { ...feet(0, -4), hand1: null, hand2: null }, p: { tor: 130, th: 100, sh: -30, ft: 90, ua: -40, fa: -30, hd: -6 } },
    // drive to take-off, arms swing up
    { t: 260, ease: 'in', pin: ['pelvis', 0, -96.5], ik: feet(0, -12), p: { tor: 180, th: 2, sh: -2, ft: 50, ua: 150, fa: 160, hd: 0 } },
    // apex (≈25 units of air)
    { t: 225, ease: 'out', pin: ['pelvis', 0, -121], ik: feet(0, -36), p: { tor: 182, th: 2, sh: -2, ft: 45, ua: 170, fa: 176, hd: -2 } },
    // touchdown on the balls of the feet, knees already bent
    { t: 225, ease: 'in', pin: ['pelvis', 0, -92], ik: feet(0, -10), p: { tor: 176, th: 20, sh: -12, ft: 60, ua: 90, fa: 100, hd: 0 } },
    // absorb
    { t: 220, ease: 'out', pin: ['pelvis', -4, -76], ik: feet(0, -4), p: { tor: 165, th: 50, sh: -20, ft: 90, ua: 30, fa: 40, hd: -2 } },
  ];
}
