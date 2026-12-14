// Movement cards: what each exercise must LOOK like, written as measurable checks (kinesiology first,
// numbers second). The movement audit (dev/movement-audit.html) measures every frame of an animation and
// scores it against its card. A card answers "is this the right exercise, done well?" — the glitch checks
// (floor, sliding, pops, clipping) answer "is it rendered cleanly?".
//
// Metric names (per frame; angles in degrees, heights in metres above the floor):
//   pelvisH, headH, headBelowPelvis (pelvis − head height)
//   hip1/hip2      torso–thigh angle at the hip: 180 = straight line, 90 = thigh at right angle to torso
//   knee1/knee2    thigh–shin angle: 180 = straight, 90 = right angle      (1 = her right, 2 = her left)
//   kneeHyper1/2   degrees the knee bends BACKWARDS (0 if it doesn't)
//   trunk          torso (pelvis→neck) from vertical: 0 upright, 90 horizontal, 180 upside down
//   spine          rounding: angle between lower (pelvis→chest) and upper (chest→neck) back
//   neck           head–torso angle: 0 = in line with the spine
//   gaze           head-forward direction vs torso-forward: >0 = looking further up/ahead than the spine points
//   palmH1/2, heelH1/2, toeH1/2, shoulderH1/2, kneeH1/2
//   shin1/2        shin from vertical
//   stance         feet distance apart (ankles), side-to-side width
//   pelvisOverFeet horizontal distance from pelvis to the midpoint of the ankles
//
// Verdict: FAIL if any severity-3 rule (the exercise's core shape) fails; FIX if the total severity ≥ 3; else PASS.
//
// Rule forms — `at` says which frames: 'max' / 'min' over the loop, 'all' frames, 'any' frame, 'range' (max−min):
//   { m: 'hip1', at: 'max', gte: 165, sev: 3, why: '...' }
// A metric name ending in '*' checks both sides (1 and 2) separately; '|' picks the side that best satisfies
// it (e.g. the front leg of a lunge, whichever it is).
// `phase` cards: { at: 'min', of: 'pelvisH', ... } evaluates the rule at the frame where `of` is lowest/highest.

export const CARDS = {
  'pull-ups': {
    looks: 'Strict overhand pull-up. Set the shoulders from a full hang, pull the chin above the bar and lower slowly with steady legs.',
    rules: [], // phase and symmetry checks in pull-up-audit.js
  },
  'glute-bridges': {
    looks: 'Lying on the back, knees bent ~90°, feet flat. Drive the hips up until shoulders–hips–knees make one straight line, squeeze, lower with control until the hips nearly touch the floor.',
    rules: [
      { m: 'pelvisH', at: 'range', gte: 0.15, sev: 3, why: 'hips must clearly rise and fall (≥ 15 cm)' },
      { m: 'hip*', at: 'max', gte: 165, sev: 3, why: 'top: shoulders–hips–knees nearly straight (hip ≥ 165°)' },
      { m: 'hip*', at: 'min', lte: 140, sev: 2, why: 'bottom: hips flexed, nearly on the floor (hip ≤ 140°)' },
      { m: 'hip*', at: 'all', lte: 195, sev: 2, why: 'top stops at a straight line, no arching past it (hip ≤ 195°)' },
      { m: 'knee*', at: 'all', between: [65, 125], sev: 2, why: 'knees stay bent around 90° the whole time' },
      { m: 'shoulderH*', at: 'all', lte: 0.2, sev: 3, why: 'shoulders stay on the floor (joint ≤ 20 cm up)' },
      { m: 'heelH*', at: 'all', lte: 0.04, sev: 2, why: 'feet stay flat on the floor' },
      { m: 'neck', at: 'all', lte: 35, sev: 1, why: 'head rests in line with the spine' },
    ],
  },
  'standing-forward-fold': {
    looks: 'Stand with feet hip-width, legs long (soft or straight knees, never locked back). Hinge at the hips and let the upper body hang: head heavy and below the hips, neck relaxed, hands reaching the shins or floor.',
    rules: [
      { m: 'trunk', at: 'max', gte: 110, sev: 3, why: 'upper body hangs past horizontal (trunk ≥ 110° from vertical)' },
      { m: 'headBelowPelvis', at: 'max', gte: 0.25, sev: 3, why: 'head hangs well below the hips' },
      { m: 'hip*', at: 'min', lte: 75, sev: 2, why: 'deep fold at the hips (hip ≤ 75°)' },
      { m: 'knee*', at: 'all', gte: 150, sev: 2, why: 'legs long (knee ≥ 150°)' },
      { m: 'kneeHyper*', at: 'all', lte: 5, sev: 2, why: 'knees not locked backwards' },
      { m: 'gaze', at: 'all', lte: 25, sev: 2, why: 'head relaxed with the spine, not craned to look forward' },
      { m: 'palmH|', at: 'min', lte: 0.25, sev: 2, why: 'hands reach toward the shins/floor' },
      { m: 'heelH*', at: 'all', lte: 0.04, sev: 2, why: 'both feet planted' },
      { m: 'pelvisOverFeet', at: 'all', lte: 0.2, sev: 1, why: 'weight stays over the feet' },
    ],
  },
  'alt-reverse-lunges': {
    looks: 'Stand tall, step one foot back and lower until both knees are ~90°, back knee hovering just above the floor, torso upright, front shin roughly vertical; drive back up through the front heel. Alternate legs.',
    rules: [
      { m: 'pelvisH', at: 'range', gte: 0.25, sev: 3, why: 'clear lowering (≥ 25 cm hip drop)' },
      { m: 'knee|', at: 'min', between: [70, 115], sev: 2, why: 'bottom: front knee ~90°' },
      { m: 'kneeH|', at: 'min', between: [0.02, 0.22], sev: 2, why: 'bottom: back knee just above the floor' },
      { m: 'trunk', at: 'all', lte: 30, sev: 2, why: 'torso stays upright (≤ 30° lean)' },
      { m: 'kneeHyper*', at: 'all', lte: 5, sev: 1, why: 'knees not locked backwards' },
      { m: 'alternates', at: 'value', gte: 1, sev: 2, why: 'alternates legs (both sides step back)' },
    ],
  },
};
// the app's seated hamstring stretch is compared against the standing fold video in the pilot
CARDS['hamstring-stretch@fold'] = CARDS['standing-forward-fold'];

// Cleanup applied to video-derived clips (see makeRetarget in js/anim3d/figure3d.js), chosen from audit findings.
export const MOCAP_FIX = {
  'forward-fold-badfeet': { ground: 'feet', lockFeet: true, unlockKnees: true, relaxHead: 0.85, hinge: 8, _flattenTest: true, clip: 'forward-fold' },
  // audit: feet floated 10–20 cm (hands held the floor), head craned 40°, knees locked back 10–13°, fold too shallow
  'forward-fold': { ground: 'feet', lockFeet: true, unlockKnees: true, relaxHead: 0.85, hinge: 8 },
};
