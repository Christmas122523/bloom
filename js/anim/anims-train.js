// Owned by Animator B — keyframes for strength + HIIT exercises. See js/anim/figure.js header for format.
import { POSES, P, swap } from './poses.js';

// Arms expressed relative to the torso: same hand position on the body whatever the lean.
// (ua/fa are absolute, so when the torso tilts by d the arms must rotate by d too.)
const relArms = (tor, ua, fa, side = '') => ({ ['ua' + side]: ua + tor - 180, ['fa' + side]: fa + tor - 180 });

// ---------------------------------------------------------------------------------------------------
// STRENGTH · LEGS
// ---------------------------------------------------------------------------------------------------
const gobletStand = { th: 2, sh: -2, ua: 15, fa: 160 };
const gobletBottom = { tor: 146, th: 96, sh: -30, ua: 2, fa: 140, hd: -6 };

const backSquatArms = tor => relArms(tor, -30, 178);

// Jump lunge: near leg forward, far knee hovering, back foot on its toes.
const jlA = { tor: 176, th1: 84, sh1: -5, th2: -28, sh2: -99, ft2: 40, ua1: -25, fa1: 0, ua2: 35, fa2: 60 };
const jlAir = { tor: 178, th1: 22, sh1: -4, th2: 4, sh2: -24, ft: 55, ua1: 5, fa1: 30, ua2: 5, fa2: 30 };

const bssBench = { type: 'bench', x: -151, w: 60 };

export const TRAIN = {
  'goblet-squat': {
    view: 'side', props: [{ type: 'kettlebell', hand: 'both', hang: 'down' }], poster: 1,
    frames: [
      { t: 1000, hold: 250, p: gobletStand },
      { t: 1300, hold: 300, p: gobletBottom },
    ],
  },

  'back-squat': {
    view: 'side', props: [{ type: 'barbell', at: 'back' }], poster: 1,
    frames: [
      { t: 1000, hold: 250, p: { th: 2, sh: -2, ...backSquatArms(180) } },
      { t: 1400, hold: 250, p: { tor: 136, th: 92, sh: -28, hd: -10, ...backSquatArms(136) } },
    ],
  },

  'db-rdl': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1000, hold: 250, p: { th: 3, sh: -3, ua: 6, fa: 6 } },
      { t: 1500, hold: 250, p: { tor: 100, th: 40, sh: -4, ua: -8, fa: -8, hd: 4 } },
    ],
  },

  // Bar path held vertical over mid-foot with hand IK; plates rest on the floor at the bottom.
  'bb-deadlift': {
    view: 'side', props: [{ type: 'barbell', at: 'hands' }], poster: 0,
    frames: [
      { t: 650, hold: 300, ik: { hand1: [7, -20.3], hand2: [7, -20.3] }, p: { tor: 113, th: 74, sh: -14, ua: -4, fa: -4, hd: -6 } },
      { t: 650, ik: { hand1: [7, -48], hand2: [7, -48] }, p: { tor: 116, th: 36, sh: 0, ua: -10, fa: -10, hd: -4 } },
      { t: 600, hold: 350, ease: 'out', ik: { hand1: [7, -82.2], hand2: [7, -82.2] }, p: { tor: 180, th: 0, sh: 0, ua: 7, fa: 7 } },
      { t: 800, ik: { hand1: [7, -48], hand2: [7, -48] }, p: { tor: 116, th: 36, sh: 0, ua: -10, fa: -10, hd: -4 } },
    ],
  },

  // Rear foot laces on the bench (IK), front foot planted; one side.
  'bulgarian-split-squat': {
    view: 'side', props: [bssBench, { type: 'dumbbell', hand: 'both' }], ik: { foot2: [-88, -51] }, poster: 1,
    frames: [
      { t: 1100, hold: 250, p: { tor: 176, th1: 18, sh1: 6, ft2: -80, ua: 2, fa: 2 } },
      { t: 1400, hold: 250, p: { tor: 166, th1: 94, sh1: -17, ft2: -80, ua: 0, fa: 0 } },
    ],
  },

  // Alternating: near leg steps back, then far leg. Planted foot = anchor, stepping foot = IK.
  'db-reverse-lunge': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 2,
    frames: lungeFrames(),
  },

  // Upper back on the bench edge (pinned), feet planted (IK), hands keep the bar on the hip crease.
  'hip-thrust': {
    view: 'side', props: [{ type: 'bench', x: -88, w: 90 }, { type: 'barbell', at: 'hands' }],
    pin: ['shoulder1', 0, -57], ik: { foot1: [90, -4], foot2: [87, -4] }, poster: 1,
    frames: [
      { t: 1100, hold: 200, ik: { hand1: [44.2, -36.1], hand2: [44.2, -36.1] }, p: { tor: -132, hd: 45 } },
      { t: 900, hold: 450, ease: 'out', ik: { hand1: [46.8, -71], hand2: [46.8, -71] }, p: { tor: -90, hd: 38 } },
    ],
  },

  // Box step-up, near leg leads then far leg leads.
  'step-ups': {
    view: 'side', props: [{ type: 'box', x: 25, w: 62, h: 40 }, { type: 'dumbbell', hand: 'both' }], poster: 4,
    frames: [...stepUpFrames(false), ...stepUpFrames(true)],
  },

  // Stand on the far leg, near leg swings back in line with the torso, dumbbell in the opposite hand.
  'single-leg-rdl': {
    view: 'side', anchor: ['ankle2', 0], props: [{ type: 'dumbbell', hand: 1 }], poster: 1,
    frames: [
      { t: 1100, hold: 250, p: { th1: 0, sh1: -60, ft1: 10, ua: 4, fa: 4 } },
      { t: 1500, hold: 300, p: { tor: 95, th2: 12, sh2: -6, th1: -82, sh1: -84, ft1: 5, ua: 0, fa: 0, hd: 2 } },
    ],
  },

  // Wide stance, toes out, knees track out over the toes; feet IK-locked, pelvis pinned.
  'sumo-squat': {
    view: 'front', props: [{ type: 'dumbbell', hand: 1, orient: 'bar' }], poster: 1,
    ik: { foot1: [-32.3, -6.4, -1], foot2: [32.3, -6.4, 1] },
    frames: [
      { t: 1000, hold: 250, pin: ['pelvis', 0, -89.4], p: { th: 16, sh: 16, ua: -14, fa: -14 } },
      { t: 1400, hold: 300, pin: ['pelvis', 0, -49.5], p: { th: 87, L_th: 0.72, sh: -10, ua: -14, fa: -14, L_tor: 0.96 } },
    ],
  },

  // Hike → hip snap → float at chest height → drop back between the legs.
  'kb-swing': {
    view: 'side', props: [{ type: 'kettlebell', hand: 'both', hang: 'arm' }], poster: 2,
    frames: [
      { t: 360, ease: 'in', p: { tor: 116, th: 26, sh: -10, ua: -30, fa: -34, hd: -8 } },
      { t: 260, ease: 'out', p: { tor: 182, th: 1, sh: -1, ua: 30, fa: 26 } },
      { t: 280, ease: 'out', hold: 90, p: { tor: 184, ua: 90, fa: 88 } },
      { t: 300, ease: 'in', p: { tor: 180, ua: 6, fa: 4 } },
    ],
  },

  // Isometric hold — slow breathing.
  'wall-sit': {
    view: 'side', props: [{ type: 'wall', x: -57 }], poster: 0,
    frames: [
      { t: 1700, p: { th: 90, sh: 0, ua: 84, fa: 84, hd: -2 } },
      { t: 1700, p: { th: 90, sh: 0, ua: 87, fa: 87, bend: -0.6, hd: -4 } },
    ],
  },

  // -------------------------------------------------------------------------------------------------
  // STRENGTH · PUSH
  // -------------------------------------------------------------------------------------------------
  // Toes anchored, hands planted (IK). Chest stops a fist above the floor.
  'push-ups': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [121.5, -4.5], hand2: [121.5, -4.5] }, poster: 0,
    frames: [
      { t: 900, hold: 200, p: P(POSES.plank, { hd: -4 }) },
      { t: 1100, hold: 150, p: P(POSES.plank, { tor: 93, th: -87, sh: -87, ft: 18, hd: -6 }) },
    ],
  },

  // Knees anchored, feet lifted, straight line knees→head.
  'knee-push-ups': {
    view: 'side', anchor: ['knee1', 0], ik: { hand1: [79, -4.5], hand2: [79, -4.5] }, poster: 0,
    frames: [
      { t: 900, hold: 200, p: { tor: 125, th: -55, sh: -110, ft: -135, hd: -4 } },
      { t: 1100, hold: 150, p: { tor: 100.5, th: -79.5, sh: -110, ft: -135, hd: -6 } },
    ],
  },

  // Hands on the bench edge, chest lowers to the bench.
  'incline-push-ups': {
    view: 'side', anchor: ['toe1', 0], props: [{ type: 'bench', x: 88, w: 72 }],
    ik: { hand1: [95, -50.5], hand2: [95, -50.5] }, poster: 0,
    frames: [
      { t: 900, hold: 200, p: { tor: 132, th: -48, sh: -48, ft: 50, hd: -4 } },
      { t: 1100, hold: 150, p: { tor: 116, th: -64, sh: -64, ft: 42, hd: -8 } },
    ],
  },

  // Pelvis pinned on the bench, feet planted; dumbbells from chest level to stacked over the shoulders.
  'db-bench-press': {
    view: 'side', props: [{ type: 'bench', x: -45, w: 95, h: 38 }, { type: 'dumbbell', hand: 'both' }],
    pin: ['pelvis', 40, -58], ik: { foot1: [95, -4], foot2: [91, -4] }, poster: 1,
    frames: [
      { t: 1000, hold: 200, ease: 'out', p: P(POSES.supine, { ft: 90, ua: 178, fa: 180, hd: 6 }) },
      { t: 1300, hold: 200, p: P(POSES.supine, { ft: 90, ua: 60, L_ua: 0.85, fa: 178, hd: 6 }) },
    ],
  },

  'bb-bench-press': {
    view: 'side', props: [{ type: 'bench', x: -45, w: 95, h: 38 }, { type: 'barbell', at: 'hands' }],
    pin: ['pelvis', 40, -58], ik: { foot1: [95, -4], foot2: [91, -4] }, poster: 1,
    frames: [
      { t: 1000, hold: 200, ease: 'out', p: P(POSES.supine, { ft: 90, ua: 178, fa: 180, hd: 6 }) },
      { t: 1300, hold: 150, p: P(POSES.supine, { ft: 90, ua: 50, L_ua: 0.85, fa: 181, hd: 6 }) },
    ],
  },

  'db-shoulder-press': {
    view: 'front', props: [{ type: 'dumbbell', hand: 'both', orient: 'bar' }], poster: 0,
    frames: [
      { t: 1200, hold: 200, p: { ua: 80, fa: 178 } },
      { t: 1000, hold: 200, ease: 'out', p: { ua: 170, fa: 176 } },
    ],
  },

  // Front rack → bar straight up, head moves back out of the way, then "through the window" at lockout.
  'bb-overhead-press': {
    view: 'side', props: [{ type: 'barbell', at: 'hands', layer: 'back' }], poster: 2,
    frames: [
      { t: 1000, hold: 250, ik: { hand1: [12, -140], hand2: [12, -140] }, p: { tor: 181, hd: 0 } },
      { t: 450, ik: { hand1: [10, -168], hand2: [10, -168] }, p: { tor: 184, hd: -18 } },
      { t: 500, hold: 300, ease: 'out', ik: { hand1: [3, -191.5], hand2: [3, -191.5] }, p: { tor: 179, hd: 4 } },
      { t: 550, ik: { hand1: [10, -168], hand2: [10, -168] }, p: { tor: 184, hd: -18 } },
    ],
  },

  'lateral-raises': {
    view: 'front', props: [{ type: 'dumbbell', hand: 'both', orient: 'end' }], poster: 1,
    frames: [
      { t: 1200, hold: 150, p: { ua: 9, fa: 7 } },
      { t: 950, hold: 220, ease: 'out', p: { ua: 88, fa: 83 } },
    ],
  },

  'front-raises': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1200, hold: 150, p: { ua: 7, fa: 7 } },
      { t: 950, hold: 220, ease: 'out', p: { ua: 90, fa: 88, tor: 179 } },
    ],
  },

  // Hands on the bench edge behind, feet planted; hips stay close to the bench, elbows point back.
  'bench-dips': {
    view: 'side', props: [{ type: 'bench', x: -90, w: 94 }],
    ik: { hand1: [-1, -50.5], hand2: [-1, -50.5], foot1: [54, -4], foot2: [51, -4] }, poster: 1,
    frames: [
      { t: 1000, hold: 200, ease: 'out', pin: ['pelvis', 9, -57], p: { tor: 180, ft: 90 } },
      { t: 1200, hold: 150, pin: ['pelvis', 14, -32], p: { tor: 178, ft: 90, hd: 4 } },
    ],
  },

  // Upper arms stay by the ears; only the elbows move.
  'overhead-tricep-ext': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 0,
    frames: [
      { t: 1000, hold: 200, ease: 'out', p: { ua: 172, fa: 174 } },
      { t: 1300, hold: 150, p: { ua: 170, fa: -28 } },
    ],
  },

  // Hips high, head lowers just in front of the hands, press back up.
  'pike-push-ups': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [62, -4.5], hand2: [62, -4.5] }, poster: 0,
    frames: [
      { t: 900, hold: 200, p: { tor: 45, th: -25, sh: -25, ft: 58 } },
      { t: 1100, hold: 150, p: { tor: 25, th: -38, sh: -38, ft: 52 } },
    ],
  },

  // -------------------------------------------------------------------------------------------------
  // STRENGTH · PULL
  // -------------------------------------------------------------------------------------------------
  // Hands locked on the bar (IK), pelvis path pinned; elbows drive down and out, chin clears the bar.
  'pull-ups': {
    view: 'front', props: [{ type: 'bar', x1: -70, x2: 70, y: -230 }],
    ik: { hand1: [-27, -228, 1], hand2: [27, -228, -1] }, poster: 1,
    frames: [
      { t: 1300, hold: 250, pin: ['pelvis', 0, -129], p: { th: 3, sh: -2 } },
      { t: 1100, hold: 250, ease: 'out', pin: ['pelvis', 0, -179], p: { th: 7, sh: -9, hd: -4 } },
    ],
  },

  'band-lat-pulldown': {
    view: 'front', props: [{ type: 'anchor', x: 0, y: -258 }, { type: 'band', from: [0, -258], to: ['hand1', 'hand2'] }], poster: 1,
    frames: [
      { t: 1200, hold: 200, p: { ua: 160, fa: 165 } },
      { t: 1000, hold: 250, ease: 'out', p: { ua: 35, fa: 178, hd: -3 } },
    ],
  },

  // Band anchored to a wall in front; elbows drive back to the ribs, chest proud.
  'band-row': {
    view: 'side', props: [{ type: 'bar', x1: 102, x2: 128, y: -112 }, { type: 'band', from: [102, -112], to: ['hand1', 'hand2'] }], poster: 1,
    frames: [
      { t: 1200, hold: 150, p: { th: 5, sh: -5, ua: 76, fa: 76 } },
      { t: 900, hold: 300, ease: 'out', p: { th: 5, sh: -5, ua: -45, fa: 80, bend: -1, tor: 181 } },
    ],
  },

  // Flat back hinge, forearms stay vertical, dumbbells to the hips.
  'db-bent-over-row': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1200, hold: 150, p: { tor: 115, th: 36, sh: -6, ua: -2, fa: -2, hd: -4 } },
      { t: 850, hold: 250, ease: 'out', p: { tor: 115, th: 36, sh: -6, ua: -95, fa: 2, hd: -4 } },
    ],
  },

  'bb-bent-over-row': {
    view: 'side', props: [{ type: 'barbell', at: 'hands' }], poster: 1,
    frames: [
      { t: 1200, hold: 150, p: { tor: 112, th: 38, sh: -6, ua: -8, fa: -8, hd: -4 } },
      { t: 850, hold: 250, ease: 'out', p: { tor: 112, th: 38, sh: -6, ua: -92, fa: 8, hd: -4 } },
    ],
  },

  // Far knee + far hand on the bench, near foot on the floor; near arm rows.
  'single-arm-row': {
    view: 'side', props: [{ type: 'bench', x: -45, w: 110, h: 32 }, { type: 'dumbbell', hand: 1 }],
    pin: ['pelvis', 0, -88], ik: { foot1: [6, -4], hand2: [50, -44.5] }, poster: 1,
    frames: [
      { t: 1200, hold: 150, p: { tor: 102, th2: 21.3, sh2: -86, ft2: -90, ua1: 0, fa1: 0, hd: -4 } },
      { t: 850, hold: 250, ease: 'out', p: { tor: 102, th2: 21.3, sh2: -86, ft2: -90, ua1: -98, fa1: 2, hd: -4 } },
    ],
  },

  // High plank on dumbbells, row one side then the other; hips stay square.
  'renegade-row': {
    view: 'side', anchor: ['toe1', 0], props: [{ type: 'dumbbell', hand: 'both' }],
    ik: { hand1: [121, -7], hand2: [121, -7] }, poster: 1,
    frames: [
      { t: 650, hold: 150, p: P(POSES.plank, { tor: 109, th: -71, sh: -71 }) },
      { t: 650, hold: 200, ease: 'out', ik: { hand1: null }, p: P(POSES.plank, { tor: 109, th: -71, sh: -71, ua1: -100, fa1: 0 }) },
      { t: 650, hold: 150, p: P(POSES.plank, { tor: 109, th: -71, sh: -71 }) },
      { t: 650, hold: 200, ease: 'out', ik: { hand2: null }, p: P(POSES.plank, { tor: 109, th: -71, sh: -71, ua2: -100, fa2: 0 }) },
    ],
  },

  // Elbows pinned at the sides, slow lowering.
  'bicep-curls': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both' }], poster: 1,
    frames: [
      { t: 1300, hold: 120, p: { ua: 2, fa: 3 } },
      { t: 900, hold: 220, ease: 'out', p: { ua: 9, fa: 152 } },
    ],
  },

  // Neutral grip: dumbbell seen along its handle.
  'hammer-curls': {
    view: 'side', props: [{ type: 'dumbbell', hand: 'both', orient: 'bar' }], poster: 1,
    frames: [
      { t: 1300, hold: 120, p: { ua: 2, fa: 3 } },
      { t: 900, hold: 220, ease: 'out', p: { ua: 9, fa: 150 } },
    ],
  },

  // Band at face height; pull to the face with elbows high and hands by the ears.
  'face-pulls': {
    view: 'side', props: [{ type: 'bar', x1: 114, x2: 140, y: -150 }, { type: 'band', from: [114, -150], to: ['hand1', 'hand2'] }], poster: 1,
    frames: [
      { t: 1100, hold: 150, p: { th: 4, sh: -4, ua: 97, fa: 97 } },
      { t: 900, hold: 300, ease: 'out', p: { th: 4, sh: -4, ua: -80, L_ua: 0.6, fa: 165, bend: -0.8 } },
    ],
  },

  // -------------------------------------------------------------------------------------------------
  // HIIT
  // -------------------------------------------------------------------------------------------------
  // Squat, hands down, hop back to plank, hop in, jump up reaching overhead.
  'burpees': {
    view: 'side', poster: 4,
    frames: burpeeFrames(),
  },

  'squat-jumps': {
    view: 'side', anchor: ['toe1', 14], poster: 2,
    frames: [
      { t: 300, hold: 90, p: { tor: 140, th: 88, sh: -27, ua: -30, fa: -20, hd: -6 } },
      { t: 220, ease: 'out', p: { tor: 178, ft: 40, ua: 150, fa: 160 } },
      { t: 200, ease: 'out', air: 30, p: { tor: 180, ft: 35, ua: 165, fa: 172 } },
      { t: 220, ease: 'in', p: { tor: 176, ft: 60, th: 8, sh: -6, ua: 70, fa: 75 } },
    ],
  },

  // Lunge, jump, scissor the legs mid-air, land in the opposite lunge.
  'jump-lunges': {
    view: 'side', anchor: ['pelvis', 0], poster: 0,
    frames: [
      { t: 230, ease: 'in', hold: 90, p: jlA },
      { t: 240, ease: 'out', air: 28, p: jlAir },
      { t: 230, ease: 'in', hold: 90, p: swap(jlA) },
      { t: 240, ease: 'out', air: 28, p: swap(jlAir) },
    ],
  },

  // Dip, explode, knees to chest, extend to land softly.
  'tuck-jumps': {
    view: 'side', poster: 3,
    frames: [
      { t: 260, hold: 100, anchor: ['toe1', 14], p: { th: 4, sh: -4, ua: 10, fa: 25 } },
      { t: 220, anchor: ['toe1', 14], p: { tor: 155, th: 50, sh: -26, ua: -40, fa: -30, hd: -6 } },
      { t: 140, ease: 'out', air: 10, anchor: ['pelvis', 0], p: { tor: 178, ft: 40, ua: 120, fa: 130 } },
      { t: 180, ease: 'out', air: 66, anchor: ['pelvis', 0], p: { tor: 170, th: 108, sh: 6, ft: 60, ua: 62, fa: 75, hd: 6 } },
      { t: 180, ease: 'in', air: 12, anchor: ['pelvis', 0], p: { tor: 178, th: 6, sh: 0, ft: 45, ua: 40, fa: 50 } },
      { t: 120, ease: 'out', anchor: ['toe1', 14], p: { tor: 162, th: 36, sh: -20, ua: 30, fa: 40 } },
    ],
  },

  // High plank; each hand taps the opposite shoulder, hips stay still.
  'plank-shoulder-taps': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [121.5, -4.5], hand2: [121.5, -4.5] }, poster: 1,
    frames: [
      { t: 380, hold: 120, p: P(POSES.plank, { hd: -4 }) },
      { t: 380, hold: 160, ease: 'out', ik: { hand1: null }, p: P(POSES.plank, { hd: -4, ua1: -12, fa1: 168 }) },
      { t: 380, hold: 120, p: P(POSES.plank, { hd: -4 }) },
      { t: 380, hold: 160, ease: 'out', ik: { hand2: null }, p: P(POSES.plank, { hd: -4, ua2: -12, fa2: 168 }) },
    ],
  },

  // Front squat with dumbbells at the shoulders, drive straight into an overhead press.
  'db-thrusters': {
    view: 'side', anchor: ['toe1', 14], props: [{ type: 'dumbbell', hand: 'both' }], poster: 2,
    frames: [
      { t: 500, hold: 100, p: { tor: 146, th: 92, sh: -28, hd: -6, ...relArms(146, 40, 175) } },
      { t: 360, ease: 'out', p: { tor: 180, th: 2, sh: -2, ft: 75, ua: 75, fa: 182 } },
      { t: 280, ease: 'out', hold: 160, p: { tor: 179, ua: 178, fa: 180 } },
      { t: 420, p: { tor: 180, th: 3, sh: -3, ua: 40, fa: 175 } },
    ],
  },

  // One arm: floor → hip extension → high pull → punch under to lockout → stand → lower.
  'db-snatch': {
    view: 'side', anchor: ['toe1', 14], props: [{ type: 'dumbbell', hand: 1 }], poster: 4,
    frames: [
      { t: 650, hold: 150, ik: { hand1: [8, -7] }, p: { tor: 112, th: 74, sh: -16, ua2: 10, fa2: 40, hd: -8 } },
      { t: 260, ease: 'out', p: { tor: 182, ft: 45, ua1: 6, fa1: 6, ua2: 0, fa2: 10 } },
      { t: 140, p: { tor: 180, ft: 60, ua1: 70, L_ua1: 0.6, fa1: 168, ua2: 0, fa2: 10 } },
      { t: 170, ease: 'out', p: { tor: 176, th: 28, sh: -22, ua1: 178, fa1: 180, ua2: 20, fa2: 30 } },
      { t: 300, hold: 260, p: { tor: 180, ua1: 178, fa1: 180, ua2: 4, fa2: 8 } },
      { t: 450, p: { tor: 180, ua1: 40, fa1: 175, ua2: 4, fa2: 8 } },
    ],
  },

  // Knees hover; opposite hand and foot step together — two steps forward, two back.
  'bear-crawl': {
    view: 'side', poster: 1,
    frames: bearFrames(),
  },

  // Dip the knees, drive the dumbbells overhead with the legs, lock out.
  'push-press': {
    view: 'side', anchor: ['toe1', 14], props: [{ type: 'dumbbell', hand: 'both' }], poster: 3,
    frames: [
      { t: 700, hold: 200, p: { ua: 40, fa: 175 } },
      { t: 300, p: { tor: 178, th: 30, sh: -29, ...relArms(178, 40, 175) } },
      { t: 170, ease: 'out', p: { ft: 50, ua: 125, fa: 172 } },
      { t: 220, ease: 'out', hold: 250, p: { ua: 178, fa: 180 } },
    ],
  },

};

function lungeFrames() {
  const arms = { ua: 0, fa: 0 };
  const half = [
    { t: 1, anchor: ['ankle1', 0], ik: { foot2: [0, -4] }, p: { ...arms } },
    { t: 380, anchor: ['ankle1', 0], ik: { foot2: [-42, -24] }, p: { th1: 28, sh1: -2, tor: 178, ...arms } },
    { t: 600, hold: 250, anchor: ['ankle1', 0], ik: { foot2: [-84, -16] }, p: { th1: 82, sh1: -6, ft2: 30, tor: 176, ...arms } },
    { t: 650, anchor: ['ankle1', 0], ik: { foot2: [-42, -24] }, p: { th1: 28, sh1: -2, tor: 178, ...arms } },
    { t: 700, hold: 250, anchor: ['ankle1', 0], ik: { foot2: [0, -4] }, p: { ...arms } },
  ];
  // Same frames for the other leg. The standing frames are identical whichever foot is the anchor,
  // so the 1 ms switch between them is invisible.
  const other = half.map(f => ({ ...f, anchor: ['ankle2', 0], ik: swap(f.ik), p: swap(f.p) }));
  return [...half, ...other];
}

function stepUpFrames(mirror) {
  const lead = mirror ? 'foot2' : 'foot1', trail = mirror ? 'foot1' : 'foot2';
  const L = mirror ? '2' : '1', T = mirror ? '1' : '2';
  const arms = { ua: 0, fa: 0 };
  const fr = (t, pel, fl, ft, p, extra = {}) => ({ t, pin: ['pelvis', ...pel], ik: { [lead]: fl, [trail]: ft }, p: { ...arms, ...p }, ...extra });
  return [
    fr(350, [0, -89.5], [0, -4], [0, -4], { tor: 180 }, { hold: 200 }),
    fr(320, [2, -88], [30, -57], [0, -4], { tor: 177, ['ft' + L]: 100 }),
    fr(300, [7, -86], [52, -44], [0, -4], { tor: 168 }),
    fr(420, [34, -111], [52, -44], [18, -52], { tor: 166, ['ft' + T]: 60 }, { ease: 'out' }),
    fr(380, [49, -129.5], [52, -44], [47, -44], { tor: 180 }, { hold: 300 }),
    fr(420, [40, -119], [52, -44], [20, -54], { tor: 176, ['ft' + T]: 75 }),
    fr(400, [12, -88], [52, -44], [0, -4], { tor: 174 }),
    fr(360, [3, -89], [30, -57], [0, -4], { tor: 178, ['ft' + L]: 100 }),
  ];
}

function bearFrames() {
  const S = 22, LIFT = 9;
  const pose = { tor: 94, hd: -10, ft: 10 };
  const st = { p: 0, h1: 47, h2: 47, f1: -40, f2: -40 };
  const frame = (t, s, lifted = {}) => ({
    t, pin: ['pelvis', s.p, -56], p: pose,
    ik: {
      hand1: [s.h1, -4.5 - (lifted.h1 ? LIFT : 0), -1], hand2: [s.h2, -4.5 - (lifted.h2 ? LIFT : 0), -1],
      foot1: [s.f1, -17.5 - (lifted.f1 ? LIFT : 0), 1], foot2: [s.f2, -17.5 - (lifted.f2 ? LIFT : 0), 1],
    },
  });
  const out = [frame(300, st)];
  let cur = { ...st };
  const step = (h, f, dir) => {
    const mid = { ...cur, p: cur.p + dir * S / 4, [h]: cur[h] + dir * S / 2, [f]: cur[f] + dir * S / 2 };
    out.push(frame(170, mid, { [h]: 1, [f]: 1 }));
    cur = { ...cur, p: cur.p + dir * S / 2, [h]: cur[h] + dir * S, [f]: cur[f] + dir * S };
    out.push({ ...frame(170, cur), ease: 'out' });
  };
  step('h1', 'f2', 1); step('h2', 'f1', 1); step('h1', 'f2', -1); step('h2', 'f1', -1);
  out.pop(); // last step lands on the start frame (loop wrap)
  return out;
}

// Burpee: pelvis path pinned, feet + hands IK so nothing slides; the hops lift the feet off the floor.
function burpeeFrames() {
  const H = { hand1: [36, -4.5], hand2: [36, -4.5] };
  const feet = (x, y) => ({ foot1: [x, y, 1], foot2: [x, y, 1] });
  const squat = { tor: 104, hd: -10, th: 108, sh: -32, ft: 90 };
  const pop = { tor: 98, hd: -8, ft: 84 };
  const hop = { tor: 94, hd: -6, ft: 30 };
  return [
    { t: 220, hold: 80, pin: ['pelvis', 0, -89.5], ik: feet(0, -4), p: { ua: 6, fa: 10 } },
    { t: 360, pin: ['pelvis', -17, -26], ik: { ...feet(0, -4), ...H }, p: squat },
    { t: 90, ease: 'out', pin: ['pelvis', -14, -40], ik: { ...feet(0, -6), ...H }, p: pop },
    { t: 110, pin: ['pelvis', -12, -56], ik: { ...feet(-78, -34), ...H }, p: hop },
    { t: 130, ease: 'in', hold: 120, pin: ['pelvis', -8, -44], ik: { ...feet(-88.5, -17), ...H }, p: P(POSES.plank, { hd: -4 }) },
    { t: 140, ease: 'out', pin: ['pelvis', -12, -56], ik: { ...feet(-78, -34), ...H }, p: hop },
    { t: 110, pin: ['pelvis', -14, -40], ik: { ...feet(0, -6), ...H }, p: pop },
    { t: 90, ease: 'in', pin: ['pelvis', -17, -26], ik: { ...feet(0, -4), ...H }, p: squat },
    { t: 280, ease: 'out', pin: ['pelvis', 0, -116], ik: feet(0, -31), p: { tor: 182, ft: 35, ua: 170, fa: 176 } },
    { t: 230, ease: 'in', pin: ['pelvis', -4, -84], ik: feet(0, -4), p: { tor: 172, ft: 90, ua: 40, fa: 50 } },
  ];
}
