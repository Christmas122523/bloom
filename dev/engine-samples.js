// Reference animations that exercise every engine feature. Animators: copy these patterns.
import { POSES, P } from '../js/anim/poses.js';

export const SAMPLES = {
  // anchor + hand prop (kettlebell hanging down), arms rotate with the torso
  's-goblet': {
    testPrimary: ['quads','glutes'], testSecondary: ['adductors','abs','upper-back'],
    view: 'side', props: [{ type: 'kettlebell', hand: 'both', hang: 'down' }],
    frames: [
      { t: 1000, hold: 200, p: { ua: 15, fa: 160 } },
      { t: 1100, hold: 250, p: P(POSES.squat, { ua: 32, fa: 140 }) },
    ],
  },
  // barbell on the back, drawn behind the body
  's-backsquat': {
    testPrimary: ['quads','glutes'], testSecondary: ['hamstrings','lower-back','abs'],
    view: 'side', props: [{ type: 'barbell', at: 'back' }],
    frames: [
      { t: 1100, hold: 200, p: { ua: -30, fa: 178 } },
      { t: 1200, hold: 200, p: P(POSES.squat, { ua: -70, fa: 138 }) },
    ],
  },
  // closed chain: toes anchored, hands planted with IK
  's-pushup': {
    testPrimary: ['chest','triceps'], testSecondary: ['shoulders','abs'],
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [121.5, -4.5], hand2: [121.5, -4.5] },
    frames: [
      { t: 900, hold: 120, p: POSES.plank },
      { t: 1000, hold: 120, p: P(POSES.plank, { tor: 94, th: -86, sh: -86 }) },
    ],
  },
  // pin pelvis on a bench, feet IK to the floor, barbell at the hands
  's-bench': {
    testPrimary: ['chest','triceps'], testSecondary: ['shoulders'],
    view: 'side', props: [{ type: 'bench', x: -45, w: 95, h: 38 }, { type: 'barbell', at: 'hands' }],
    pin: ['pelvis', 40, -58], ik: { foot1: [95, -4], foot2: [92, -4] },
    frames: [
      { t: 1000, hold: 150, p: P(POSES.supine, { ua: 175, fa: 180 }) },
      { t: 1100, hold: 150, p: P(POSES.supine, { ua: 70, fa: 180 }) },
    ],
  },
  // front view, hanging from a bar via pin
  's-pullup': {
    testPrimary: ['lats','biceps'], testSecondary: ['upper-back','forearms'],
    view: 'front', props: [{ type: 'bar', x1: -70, x2: 70, y: -230 }],
    pin: ['hand2', 27, -228],
    frames: [
      { t: 1100, hold: 200, p: { ua: 165, fa: 170, th: 3, sh: -2 } },
      { t: 1100, hold: 250, p: { ua: 63, fa: 202, th: 6, sh: -6, hd: 0 } },
    ],
  },
  // front view jumping with `air`
  's-jacks': {
    testPrimary: ['calves','shoulders'], testSecondary: ['glutes','adductors'],
    view: 'front',
    frames: [
      { t: 180, p: {} },
      { t: 170, air: 12, ease: 'out', p: { th: 9, sh: 5, ua: 90, fa: 100 } },
      { t: 170, ease: 'in', p: { th: 16, sh: 10, ua: 162, fa: 172 } },
      { t: 170, air: 12, ease: 'out', p: { th: 9, sh: 5, ua: 90, fa: 100 } },
    ],
  },
  // supine, shoulders pinned to the floor, feet IK, head stays flat via hd
  's-bridge': {
    testPrimary: ['glutes','hamstrings'], testSecondary: ['lower-back','abs'],
    view: 'side', pin: ['shoulder1', 0, -11], ik: { foot1: [95, -4], foot2: [92, -4] }, props: [{ type: 'mat', x: -40, w: 160 }],
    frames: [
      { t: 900, hold: 150, p: P(POSES.supine, { ua: 95, fa: 92 }) },
      { t: 900, hold: 350, p: P(POSES.supine, { tor: -65, hd: 25, ua: 99, fa: 96 }) },
    ],
  },
  // kettlebell following the arm line, hinge to stand
  's-swing': {
    testPrimary: ['glutes','hamstrings'], testSecondary: ['lower-back','shoulders','forearms'],
    view: 'side', props: [{ type: 'kettlebell', hand: 'both', hang: 'arm' }],
    frames: [
      { t: 650, ease: 'in', p: { tor: 118, th: 26, sh: -10, ua: -28, fa: -32 } },
      { t: 550, ease: 'out', hold: 80, p: { tor: 183, ua: 88, fa: 86 } },
    ],
  },
  // jump rope with phase-locked rope
  's-rope': {
    testPrimary: ['calves'], testSecondary: ['shoulders','forearms'],
    view: 'side', props: [{ type: 'rope', phase: 0.5 }],
    frames: [
      { t: 230, p: { th: 6, sh: -6, ua: 10, fa: 62 } },
      { t: 230, air: 10, p: { ft: 55, ua: 10, fa: 62 } },
    ],
  },
  // lunge: front leg FK, back foot IK, extra frame lifts the back foot so it steps instead of sliding
  's-lunge': {
    testPrimary: ['quads','glutes'], testSecondary: ['hamstrings','adductors','calves'],
    view: 'side',
    frames: [
      { t: 700, hold: 150, ik: { foot2: [0, -4] }, p: { ua: 4, fa: 8 } },
      { t: 380, ik: { foot2: [-45, -22] }, p: { th1: 30, sh1: -2, ua: 4, fa: 8 } },
      { t: 600, hold: 200, ik: { foot2: [-85, -12] }, p: { th1: 85, sh1: -5, ft2: 30, tor: 178, ua: 4, fa: 8 } },
      { t: 600, ik: { foot2: [-45, -22] }, p: { th1: 30, sh1: -2, ua: 4, fa: 8 } },
    ],
  },
  // spine bend + head nod, hands IK-planted
  's-catcow': {
    testPrimary: ['lower-back','abs'], testSecondary: ['upper-back'],
    view: 'side', anchor: ['knee1', 0], ik: { hand1: [46, -4.5], hand2: [46, -4.5] },
    frames: [
      { t: 1400, hold: 300, p: P(POSES.allFours, { bend: 12, hd: 28 }) },
      { t: 1400, hold: 300, p: P(POSES.allFours, { bend: -10, hd: -22 }) },
    ],
  },
};
