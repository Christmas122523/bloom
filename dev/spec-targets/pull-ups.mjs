// Machine-readable targets for docs/specs/pull-ups.md (v2.1). Owned by the logic lane.
// When the spec changes, change this file in the same commit. dev/check-audit.mjs reads it.
//
// Units: ranges are in the display unit of each row (deg, cm, x, s). Frame values arrive in metres and
// degrees; `scale` converts (100 for metres → cm). Side 1 = her right, 2 = her left.

export const spec = { id: 'pull-ups', file: 'docs/specs/pull-ups.md', version: 'v2.1', cycle: [3.0, 3.5] };

const first = (frames, test, from = 0) => {
  for (let i = from; i < frames.length; i++) if (test(frames[i])) return i;
  return -1;
};
const minElbow = m => Math.min(m.elbow1, m.elbow2);

// Phases found from the motion itself, not from the animation's own segment list.
export function phases(frames) {
  const peak = Math.max(...frames.map(m => m.pelvisH));
  const isTop = m => m.pelvisH >= peak - 0.002;
  const topStart = first(frames, isTop);
  let topEnd = topStart;
  while (topEnd + 1 < frames.length && isTop(frames[topEnd + 1])) topEnd++;
  const bend = first(frames, m => minElbow(m) < 165);          // set ends when an elbow drops below 165
  const straight = first(frames, m => minElbow(m) >= 165, topEnd); // lowering ends at straight arms again
  // A phase that never happens is a failed rep, not a crash: the checker reports `missing` as must-level.
  const missing = [];
  if (bend <= 0) missing.push('shoulder set: the arms are never straight (≥ 165°) at the start');
  if (straight < 0) missing.push('lowering: the arms never return to straight (≥ 165°)');
  return { hang: 0, setEnd: Math.max(0, bend - 1), topStart, topEnd, lowerEnd: straight < 0 ? frames.length - 1 : straight, peak, missing };
}

// Values the spec defines that are not single frame metrics.
export function derive(frames, p) {
  const f = i => frames[i], t = i => frames[i].t, hang = f(p.hang), top = f(p.topStart);
  const d = {
    pullS: t(p.topStart) - t(p.setEnd),
    lowerS: t(p.lowerEnd) - t(p.topEnd),
    setS: t(p.setEnd),
    topHoldS: t(p.topEnd) - t(p.topStart),
    hangS: t(frames.length - 1) - t(p.lowerEnd),
    setRise: f(p.setEnd).rise,
    setElbowMin: Math.min(...frames.slice(0, p.setEnd + 1).map(minElbow)),
    sway: Math.max(...frames.map(m => m.depth)) - Math.min(...frames.map(m => m.depth)),
    pelvisTravel: Math.max(...frames.map(m => m.pelvisH)) - Math.min(...frames.map(m => m.pelvisH)),
    lowerRatio: 0,
  };
  d.lowerRatio = d.lowerS / d.pullS;
  for (const s of [1, 2]) {
    d['latFall' + s] = 0.0035 * (hang['arm' + s] - top['arm' + s]);
    d['bicepsFall' + s] = 0.002 * (hang['elbow' + s] - top['elbow' + s]);
    // Shoulders pulled down away from the ears, relative to the dead hang (the ear proxy differs by model).
    d['shrugSet' + s] = f(p.setEnd)['shrug' + s] - hang['shrug' + s];
    d['shrugTop' + s] = top['shrug' + s] - hang['shrug' + s];
  }
  return d;
}

// at: 'hang' (first frame), 'top' (first frame at peak height), 'all' (every frame), 'derived'
// stat for 'all': min | max | span
// audit: text that finds Astra's matching check in the audit JSON, to compare both readings.
export const targets = [
  { id: 'chinOverBar', label: 'Chin above the bar top surface at the top', metric: 'chinClear', at: 'top', scale: 100, unit: 'cm', range: [0, 8], sev: 'must', audit: 'Chin above bar surface' },
  { id: 'pelvisTravel', label: 'Pelvis travel, hang to top', metric: 'pelvisTravel', at: 'derived', scale: 100, unit: 'cm', range: [42, 55], sev: 'should', limit: [38, Infinity], audit: 'Pelvis rise' },
  { id: 'elbowHang', label: 'Elbow at the dead hang', metric: 'elbow', side: 'each', at: 'hang', unit: 'deg', range: [165, 180], sev: 'should', limit: [155, 180], audit: ['Hang elbow (target 165)', 'Hang elbow (minimum 155)'] },
  { id: 'elbowTop', label: 'Elbow at the top', metric: 'elbow', side: 'each', at: 'top', unit: 'deg', range: [50, 80], sev: 'should', audit: 'Top elbow' },
  { id: 'armHang', label: 'Arm elevation at the dead hang', metric: 'arm', side: 'each', at: 'hang', unit: 'deg', range: [160, 170], sev: 'should', audit: 'Hang arm elevation' },
  { id: 'armTop', label: 'Arm elevation at the top', metric: 'arm', side: 'each', at: 'top', unit: 'deg', range: [30, 50], sev: 'should', audit: 'Top arm elevation' },
  { id: 'scapSetRise', label: 'Shoulder set: rise with straight arms', metric: 'setRise', at: 'derived', scale: 100, unit: 'cm', range: [3, 6], sev: 'should', audit: ['Shoulder rise at end of set', 'Shoulder rise before elbows drop'] },
  { id: 'scapSetElbows', label: 'Shoulder set: elbows stay straight', metric: 'setElbowMin', at: 'derived', unit: 'deg', range: [165, 180], sev: 'should', audit: 'Both elbows straight through shoulder set' },
  { id: 'shrugSet', label: 'Shoulder set: shoulders drop from the ears (vs hang)', metric: 'shrugSet', side: 'each', at: 'derived', scale: 100, unit: 'cm', range: [2, 6], sev: 'should' },
  { id: 'shrugTop', label: 'Top: shoulders down from the ears (vs hang)', metric: 'shrugTop', side: 'each', at: 'derived', scale: 100, unit: 'cm', range: [2, 6], sev: 'should' },
  { id: 'gripWidth', label: 'Grip, palms vs shoulder joints', metric: 'grip', at: 'all', stat: 'max', unit: 'x', range: [1.35, 1.65], sev: 'should', limit: [0, 1.9], audit: ['Maximum grip ratio', 'Wide grip limit'] },
  { id: 'gripWidthMin', label: 'Grip, narrowest', metric: 'grip', at: 'all', stat: 'min', unit: 'x', range: [1.35, 1.65], sev: 'should', audit: 'Minimum grip ratio' },
  { id: 'palmOnBar', label: 'Palm centre off the bar axis', metric: 'offset', side: 'each', at: 'all', stat: 'max', scale: 100, unit: 'cm', range: [0, 1], sev: 'must', audit: 'Palm centre to bar axis' },
  { id: 'palmSlide', label: 'Palm slide along the bar', metric: 'slide', side: 'each', at: 'all', stat: 'span', scale: 100, unit: 'cm', range: [0, 1], sev: 'must', audit: 'Lateral palm slide' },
  { id: 'handInBar', label: 'Hand mesh inside the bar', metric: 'intrusion', at: 'all', stat: 'max', scale: 1000, unit: 'mm', range: [0, 3], sev: 'should', audit: 'Hand inside bar' },
  { id: 'leanTop', label: 'Lean back at the top', metric: 'trunk', at: 'top', unit: 'deg', range: [8, 15], sev: 'should', limit: [0, 20], audit: ['Top lean (8 to 15)', 'Top lean maximum'] },
  { id: 'leanHang', label: 'Lean at the dead hang', metric: 'trunk', at: 'hang', unit: 'deg', range: [0, 5], sev: 'should', audit: 'Hang lean' },
  { id: 'hipHollow', label: 'Hip, lowest (hollow body)', metric: 'hip', side: 'each', at: 'all', stat: 'min', unit: 'deg', range: [165, 172], sev: 'should', limit: [160, 180], audit: ['Hollow hip low', 'Hollow hip minimum'] },
  { id: 'hipHollowMax', label: 'Hip, highest (hollow body)', metric: 'hip', side: 'each', at: 'all', stat: 'max', unit: 'deg', range: [165, 172], sev: 'should', audit: 'Hollow hip high' },
  { id: 'kneeStraight', label: 'Knee, most bent (straight legs)', metric: 'knee', side: 'each', at: 'all', stat: 'min', unit: 'deg', range: [170, 180], sev: 'should', audit: 'Straight knee' },
  { id: 'kneeStill', label: 'Knee change over the rep', metric: 'knee', side: 'each', at: 'all', stat: 'span', unit: 'deg', range: [0, 10], sev: 'should', audit: 'Knee change' },
  { id: 'sway', label: 'Front-to-back pelvis travel', metric: 'sway', at: 'derived', scale: 100, unit: 'cm', range: [0, 5], sev: 'should', audit: 'Front to back sway' },
  { id: 'toeClear', label: 'Toes above the floor', metric: 'floor', at: 'all', stat: 'min', scale: 100, unit: 'cm', range: [10, Infinity], sev: 'must', audit: 'Lowest foot clearance' },
  { id: 'toeEach', label: 'Toe joint above the floor', metric: 'toeH', side: 'each', at: 'all', stat: 'min', scale: 100, unit: 'cm', range: [10, Infinity], sev: 'must', audit: 'Toe clearance' },
  { id: 'headTilt', label: 'Head tilt up at the top', metric: 'pitch', at: 'top', unit: 'deg', range: [-Infinity, 15], sev: 'should', audit: 'Upward head pitch' },
  { id: 'latFall', label: 'Lat length fall, hang → top', metric: 'latFall', side: 'each', at: 'derived', unit: '', range: [0.25, Infinity], sev: 'must', audit: 'Lat shortening' },
  { id: 'bicepsFall', label: 'Biceps length fall, hang → top', metric: 'bicepsFall', side: 'each', at: 'derived', unit: '', range: [0.15, Infinity], sev: 'should', audit: 'Biceps shortening' },
  { id: 'pullTime', label: 'Pull time (set end → top)', metric: 'pullS', at: 'derived', unit: 's', range: [0.8, 1.2], sev: 'should', audit: 'Pull after shoulder set', note: 'timed from the visible motion; the audit times the keyframes, so expect a small gap' },
  { id: 'lowerTime', label: 'Lowering time (top → straight arms)', metric: 'lowerS', at: 'derived', unit: 's', range: [1.3, 1.9], sev: 'should', limit: [1.0, Infinity], audit: 'Descent (>= 1.3)', note: 'timed from the visible motion; the audit times the keyframes, so expect a small gap' },
  { id: 'lowerRatio', label: 'Lowering ÷ pull', metric: 'lowerRatio', at: 'derived', unit: 'x', range: [1.3, Infinity], sev: 'should', audit: 'Descent / pull', note: 'timed from the visible motion; the audit times the keyframes, so expect a small gap' },
  { id: 'topHold', label: 'Pause at the top', metric: 'topHoldS', at: 'derived', unit: 's', range: [0.1, 0.4], sev: 'nice' },
];

export const symmetry = [
  { label: 'Palm positions mirror', metric: 'palmDiff', scale: 100, unit: 'cm', max: 3, audit: 'Mirrored palms' },
  { label: 'Elbow angles match', metric: 'elbowDiff', unit: 'deg', max: 8, audit: 'Elbow asymmetry' },
  { label: 'Shoulder heights match', metric: 'shoulderDiff', scale: 100, unit: 'cm', max: 2, audit: 'Shoulder height difference' },
  { label: 'Feet mirror', metric: 'ankleDiff', scale: 100, unit: 'cm', max: 4, audit: 'Mirrored ankles' },
  { label: 'Body twist', metric: 'twist', unit: 'deg', max: 6, audit: 'Shoulder line twist' },
  { label: 'Body roll', metric: 'roll', unit: 'deg', max: 4, audit: 'Shoulder line roll' },
];

// The spec's Key poses table. These are a guide to the shape and timing of the motion, so a miss is
// reported for review ("nice"), not as a failed rep. tol = how far off still counts as on the timeline.
export const keyPoses = {
  tol: { elbow: 10, arm: 10, rise: 3, chinClear: 3, trunk: 3, hip: 5 },
  scale: { rise: 100, chinClear: 100 },
  rows: [
    { t: 0.00, moment: 'dead hang', elbow: 172, arm: 170, rise: 0, chinClear: -42, trunk: 3, hip: 170 },
    { t: 0.25, moment: 'shoulder set done', elbow: 168, arm: 157, rise: 4, chinClear: -38, trunk: 4, hip: 170 },
    { t: 0.70, moment: 'mid pull', elbow: 85, arm: 105, rise: 23, chinClear: -20, trunk: 8, hip: 170 },
    { t: 1.20, moment: 'top', elbow: 55, arm: 45, rise: 45, chinClear: 3, trunk: 12, hip: 168 },
    { t: 1.45, moment: 'top ends', elbow: 55, arm: 45, rise: 45, chinClear: 3, trunk: 12, hip: 168 },
    { t: 2.30, moment: 'mid lower', elbow: 85, arm: 105, rise: 23, chinClear: -20, trunk: 8, hip: 170 },
    { t: 3.00, moment: 'arms straight', elbow: 168, arm: 157, rise: 4, chinClear: -38, trunk: 4, hip: 170 },
    { t: 3.20, moment: 'dead hang → loop', elbow: 172, arm: 170, rise: 0, chinClear: -42, trunk: 3, hip: 170 },
  ],
};

// Spec rows the audit cannot measure yet. Listed so they are reviewed on the phone instead.
export const notMeasured = [
  'Elbows travel about 20° in front of the body (no elbow-forward metric)',
  'Head forward ≤ 4 cm at the top (no head-forward metric)',
  'Muscle highlighting timing (lats/biceps brightest in the pull) — visual check',
];
