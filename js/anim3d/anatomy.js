// Sculpted "anatomy" figure: a stylised athletic woman whose body is built from separate muscle shapes, so each
// muscle can be highlighted. It rides on the same skeleton (Rig) as the realistic model, so every animation works.
//
// How it works: every muscle (and each bit of body "fill") is a spindle between two points, each fixed to a bone.
// Every frame the spindles are rebuilt from the posed skeleton; a muscle that shortens gets thicker (volume kept),
// so biceps peak and lats bunch. All spindles are blended into one smooth surface (signed distance field, ray
// marched in a shader), leaving soft grooves between muscles. Clothes are painted regions with their own colour.

import * as THREE from '../../vendor/three/three.module.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MUSCLES = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'lats', 'upper-back', 'lower-back',
  'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'adductors', 'calves', 'hip-flexors']; // same order as figure3d
const GI = Object.fromEntries(MUSCLES.map((m, i) => [m, i]));
const MAT = { skin: 0, cloth: 1, hair: 2, tie: 3 };
const ZONE = { none: 0, lower: 1, upper: 2 };

// ---------------------------------------------------------------------------------------------------------------
// Body plan, authored for her LEFT side (+X) in the bind pose, centimetres (she faces +Z, 165 cm). Mirrored.
// A point is either [boneToken, x, y, z] (fixed to that bone) or { seg, f, fr, out } = a fraction f along a limb
// segment, offset fr cm to the front and out cm away from the body's midline (fixed to the segment's bone).
// ---------------------------------------------------------------------------------------------------------------
const BONE = { P: 'Bip01_Pelvis', S: 'Bip01_Spine', S1: 'Bip01_Spine1', S2: 'Bip01_Spine2', N: 'Bip01_Neck', H: 'Bip01_Head',
  C: 'Clavicle', U: 'UpperArm', F: 'Forearm', Hd: 'Hand', T: 'Thigh', K: 'Calf', Ft: 'Foot', Toe: 'Toe0' };
const SEG = { uarm: ['UpperArm', 'Forearm', 'U'], farm: ['Forearm', 'Hand', 'F'], thigh: ['Thigh', 'Calf', 'T'], shin: ['Calf', 'Foot', 'K'] };
const s = (seg, f, fr = 0, out = 0, bone) => ({ seg, f, fr, out, bone });

// m(group, a, b, ra, rb, bulge, extra) — extra: { pk: where along the belly peaks (0..1), n: thin axis, q: thin
// ratio, k: blend softness (cm), mat, zone, mid: also on the midline (no mirror) }
const m = (g, a, b, ra, rb, bu, x = {}) => ({ g, a, b, ra, rb, bu, ...x });
const UP = ZONE.upper, LO = ZONE.lower;

const MID = [ // midline (not mirrored)
  m(null, ['P', 0, 95.5, -1.5], ['P', 0, 87, -1.5], 13.2, 12.4, 1.2, { n: [0, 0, 1], q: 0.74, k: 3, zone: LO }),     // pelvis
  m(null, ['S', 0, 103, -0.5], ['S1', 0, 113, -1], 11.2, 11.6, 0.4, { n: [0, 0, 1], q: 0.74, k: 3, zone: UP }),      // waist
  m(null, ['S1', 0, 116, -1.2], ['S2', 0, 132, -3], 11.6, 12.2, 1.0, { n: [0, 0, 1], q: 0.8, k: 3, zone: UP }),      // rib cage
  m(null, ['S2', 0, 135, -4.5], ['S2', 0, 140, -6], 10.8, 9.5, 0, { n: [0, 0, 1], q: 0.58, k: 2.5, zone: UP }),     // upper chest / yoke
  m(null, ['S2', 0, 124.8, 8.6], ['S2', 0, 124.4, 8.6], 3.6, 3.6, 0, { n: [0, 0, 1], q: 0.6, k: 2.4, zone: UP, mat: MAT.cloth }), // bra centre panel
  m(null, ['N', 0, 141, -5.5], ['H', 0, 153.5, -4], 5.3, 4.8, 0.2, { k: 1.8 }),                                      // neck
  m(null, ['H', 0, 158, -3.4], ['H', 0, 165, -3.2], 8.0, 8.2, 0.6, { n: [1, 0, 0], q: 0.86, k: 2 }),                 // skull
  m(null, ['H', 0, 152.6, 1.2], ['H', 0, 159, 3.6], 4.1, 5.4, 0.2, { n: [1, 0, 0], q: 0.95, k: 2.2 }),               // jaw / face
  m(null, ['H', 0, 158.6, 6.1], ['H', 0, 160.6, 6.0], 0.9, 0.7, 0, { k: 0.9 }),                                       // nose (blank face)
  // hair: cap (hairline cut in the shader) + high ponytail
  m(null, ['H', 0, 161.6, -3.8], ['H', 0, 165.2, -4.1], 8.75, 8.9, 0.5, { n: [1, 0, 0], q: 0.88, k: 0.6, mat: MAT.hair, cap: 1 }),
  m(null, ['H', 0, 167.5, -9.8], ['H', 0, 167.2, -12.4], 1.6, 1.7, 0, { k: 0.4, mat: MAT.tie }),
  m(null, ['H', 0, 166.8, -12.8], ['H', 0, 158, -16.2], 2.3, 2.6, 0.6, { k: 0.6, mat: MAT.hair }),
  m(null, ['H', 0, 158, -16.2], ['H', 0, 143.5, -15.4], 2.6, 0.9, 0.4, { k: 0.8, mat: MAT.hair, pk: 0.2 }),
];

const SIDE = [
  // ---- shoulder girdle & neck
  m(null, ['S2', 2.5, 140.8, 3.2], ['C', 14.5, 141.2, -3.2], 0.7, 0.8, 0, { k: 1.6 }),                                // collarbone
  m(null, ['H', 4.8, 154.2, -3], ['N', 1.8, 141.6, 3.4], 0.9, 1.0, 0.4, { n: [1, 0, 0], q: 0.7, k: 1.8 }),           // neck strap (SCM)
  m(null, ['U', 17.2, 138, -6.1], ['U', 17.6, 137.4, -6.1], 3.7, 3.7, 0, { k: 2.5 }),                                // shoulder joint fill
  m('upper-back', ['N', 2, 149.5, -8], ['C', 16, 141.3, -7.5], 1.7, 1.1, 1.5, { n: [0, 0.6, -0.8], q: 0.6, k: 1.2, zone: UP }),   // trap upper
  m('upper-back', ['S2', 0.5, 134, -11.6], ['C', 13.5, 139.6, -10.5], 1.6, 1.1, 1.1, { n: [0, 0, -1], q: 0.5, k: 1, zone: UP }),  // trap mid
  m('upper-back', ['S1', 0.5, 121, -11.2], ['C', 8.5, 135.5, -12.2], 1.6, 1.1, 0.9, { n: [0, 0, -1], q: 0.45, k: 1, zone: UP }), // trap lower
  m('lats', ['C', 10.5, 128, -11.6], s('uarm', 0.15, -1.0, -1.4), 1.3, 1.1, 1.4, { k: 1, zone: UP }),                // teres major
  m('lats', ['S2', 3, 127, -12.2], s('uarm', 0.12, -0.8, -1.6), 2.0, 1.1, 1.5, { n: [0.35, 0, -1], q: 0.45, k: 2.2, zone: UP }),  // lats
  m('lats', ['S1', 2, 115, -11.4], s('uarm', 0.13, -0.4, -1.7), 2.2, 1.1, 2.0, { n: [0.5, 0, -1], q: 0.42, k: 2.2, zone: UP }),
  m('lats', ['S', 2, 105, -10.2], s('uarm', 0.14, 0.0, -1.7), 2.2, 1.1, 1.8, { n: [0.6, 0, -1], q: 0.42, k: 2.2, zone: UP }),
  m('lats', ['P', 10.5, 97.5, -6.5], s('uarm', 0.15, 0.3, -1.6), 2.0, 1.0, 1.6, { n: [0.8, 0, -0.6], q: 0.42, k: 2.2, zone: UP }),
  m('chest', ['S2', 3, 136.5, 7.4], s('uarm', 0.17, 1.6, -0.6), 1.8, 1.0, 1.9, { n: [0, 0.3, 1], q: 0.5, k: 0.8, zone: UP }),   // pec (clavicular)
  m('chest', ['S2', 2.5, 127.5, 9.4], s('uarm', 0.2, 1.0, -0.9), 2.0, 1.0, 2.1, { n: [0, 0, 1], q: 0.5, k: 0.8, zone: UP }),    // pec (sternal)
  m(null, ['S2', 3.5, 124.6, 8.4], ['S2', 8.8, 124.2, 8.0], 4.4, 4.0, 0.6, { n: [0, 0, 1], q: 0.62, k: 2.4, zone: UP, mat: MAT.cloth }), // bust (in the bra)
  m(null, ['S2', 11.6, 125.5, 2.5], ['S2', 12.6, 121.5, 4.5], 0.8, 0.8, 0.8, { n: [1, 0, 0], q: 0.5, k: 0.6, zone: UP }),   // serratus
  m(null, ['S1', 12.0, 121.5, 1.5], ['S1', 12.8, 117.8, 4], 0.8, 0.8, 0.8, { n: [1, 0, 0], q: 0.5, k: 0.6, zone: UP }),
  m(null, ['S1', 12.0, 117.5, 0.5], ['S1', 12.6, 114, 3.6], 0.8, 0.8, 0.7, { n: [1, 0, 0], q: 0.5, k: 0.6, zone: UP }),
  m('obliques', ['S1', 11.4, 114.5, 2.5], ['P', 12.4, 97.5, 3.5], 2.0, 1.8, 1.2, { n: [1, 0, 0.3], q: 0.5, k: 1.2, zone: UP }),
  // rectus abdominis: four stacked blocks per side (the "six-pack")
  m('abs', ['P', 3.4, 90.5, 7.6], ['S', 3.5, 97.4, 6.9], 1.6, 1.7, 0.45, { n: [0, 0, 1], q: 0.5, k: 0.7, zone: LO }),
  m('abs', ['S', 3.5, 98.6, 6.9], ['S', 3.5, 104.6, 6.8], 1.7, 1.7, 0.55, { n: [0, 0, 1], q: 0.5, k: 0.6, zone: UP }),
  m('abs', ['S1', 3.5, 105.8, 6.8], ['S1', 3.6, 111.2, 7.0], 1.7, 1.7, 0.55, { n: [0, 0, 1], q: 0.5, k: 0.6, zone: UP }),
  m('abs', ['S1', 3.6, 112.4, 7.2], ['S2', 3.8, 118.6, 8.0], 1.7, 1.7, 0.55, { n: [0, 0, 1], q: 0.5, k: 0.6, zone: UP }),
  m('lower-back', ['P', 2.8, 95, -10.2], ['S1', 2.8, 114, -10.8], 1.9, 1.9, 0.6, { n: [1, 0, 0], q: 0.8, k: 1, zone: UP }),   // erectors
  m('lower-back', ['S1', 2.8, 114, -10.8], ['S2', 2.8, 129, -12], 1.9, 1.6, 0.4, { n: [1, 0, 0], q: 0.8, k: 1, zone: UP }),

  // ---- upper arm
  m(null, s('uarm', 0.04), s('uarm', 0.96), 2.9, 2.5, 0, { k: 1.5 }),                                                 // humerus fill
  m('shoulders', ['C', 13.5, 140.5, -2.6], s('uarm', 0.42, 0.6, 1.0), 1.8, 1.1, 2.4, { k: 0.7 }),                     // front delt
  m('shoulders', ['C', 18.4, 141.5, -6.2], s('uarm', 0.42, 0, 1.4), 2.0, 1.1, 2.8, { k: 0.7 }),                       // side delt
  m('shoulders', ['C', 14, 140, -11], s('uarm', 0.42, -0.8, 1.0), 1.8, 1.1, 2.4, { k: 0.7 }),                         // rear delt
  m('biceps', s('uarm', 0.1, 2.5), s('farm', 0.1, 1.0, 0, 'F'), 1.2, 0.8, 2.4, { k: 0.6, pk: 0.55 }),
  m('biceps', s('uarm', 0.45, 1.1, 1.3), s('farm', 0.12, 0.5, 0, 'F'), 0.8, 0.8, 1.3, { k: 0.6 }),                    // brachialis
  m('triceps', s('uarm', 0.06, -2.3), s('farm', 0.0, -2.5, 0, 'F'), 1.3, 1.2, 2.3, { k: 0.6, pk: 0.4 }),
  m('triceps', s('uarm', 0.25, -1.5, 1.6), s('farm', 0.0, -2.4, 0.3, 'F'), 1.0, 1.0, 1.7, { k: 0.6 }),
  // ---- forearm & hand
  m(null, s('farm', 0.05), s('farm', 0.95), 2.4, 1.6, 0, { n: 'front', q: 0.78, k: 1.2 }),
  m('forearms', s('uarm', 0.75, 0, 1.9, 'U'), s('farm', 0.85, 0.4, 0.8), 0.8, 0.6, 1.5, { k: 0.6, pk: 0.35 }),        // brachioradialis
  m('forearms', s('farm', 0.02, 0.6, -2.0), s('farm', 0.85, 0.6, -0.4), 1.0, 0.7, 1.3, { k: 0.6, pk: 0.35 }),          // flexors
  m('forearms', s('farm', 0.02, -0.8, 1.6), s('farm', 0.85, -0.6, 0.3), 1.0, 0.7, 1.2, { k: 0.6, pk: 0.35 }),          // extensors

  // ---- hips & thigh
  m(null, s('thigh', 0.08), s('thigh', 0.93), 5.0, 3.7, 0, { k: 2.2, zone: LO }),                                     // femur fill
  m('glutes', ['P', 4.8, 95.5, -11.6], s('thigh', 0.2, -2.2, 2.2), 3.4, 2.4, 4.0, { n: [0.3, 0, -1], q: 0.85, k: 2.6, zone: LO, pk: 0.42 }),
  m('glutes', ['P', 12.2, 99.5, -4.5], s('thigh', 0.05, -0.4, 4.0), 2.2, 1.6, 1.8, { k: 2.2, zone: LO }),             // glute med
  m('hip-flexors', ['P', 12.6, 96, 3], s('thigh', 0.3, 0.6, 3.7), 1.5, 1.0, 1.2, { k: 1, zone: LO }),                 // TFL
  m('hip-flexors', ['P', 12, 95, 4.5], s('shin', 0.06, -0.4, -2.6, 'K'), 1.0, 0.8, 0.5, { n: 'front', q: 0.55, k: 0.8, zone: LO }), // sartorius
  m('quads', ['P', 9, 91, 5.5], s('shin', 0.03, 2.8, 0, 'K'), 1.8, 1.3, 2.4, { k: 0.8, zone: LO, pk: 0.45 }),        // rectus femoris
  m('quads', s('thigh', 0.08, 0.6, 3.3), s('shin', 0.02, 2.2, 1.0, 'K'), 2.0, 1.4, 2.7, { k: 0.8, zone: LO }),        // vastus lateralis
  m('quads', s('thigh', 0.45, 1.2, -2.2), s('shin', 0.02, 2.0, -1.2, 'K'), 1.4, 1.3, 2.3, { k: 0.8, zone: LO, pk: 0.72 }), // vastus medialis
  m('adductors', ['P', 3, 88.5, 2], s('thigh', 0.55, 0, -2.6), 2.2, 1.2, 2.4, { k: 1, zone: LO }),
  m('hamstrings', ['P', 6, 87, -9], s('shin', 0.05, -1.6, 2.3, 'K'), 1.8, 1.1, 2.4, { k: 0.8, zone: LO }),            // biceps femoris
  m('hamstrings', ['P', 5, 87, -9], s('shin', 0.06, -1.2, -2.2, 'K'), 1.8, 1.0, 2.2, { k: 0.8, zone: LO }),           // semis
  m(null, ['K', 10.4, 50.4, 1.6], ['K', 10.4, 49.2, 1.8], 2.1, 2.0, 0, { k: 1.4 }),                                   // kneecap
  // ---- lower leg & foot
  m(null, s('shin', 0.04), s('shin', 0.95), 3.2, 2.0, 0, { k: 1.6 }),
  m('calves', s('thigh', 0.97, -2.4, -1.5, 'T'), s('shin', 0.62, -2.3, -0.4), 1.5, 1.0, 2.8, { k: 0.8, pk: 0.3 }),   // gastroc (inner)
  m('calves', s('thigh', 0.97, -2.4, 1.5, 'T'), s('shin', 0.55, -2.1, 0.5), 1.5, 1.0, 2.3, { k: 0.8, pk: 0.3 }),     // gastroc (outer)
  m('calves', s('shin', 0.25, -1.8), s('shin', 0.8, -2.0), 1.3, 1.0, 1.6, { k: 0.8 }),                                // soleus
  m(null, s('shin', 0.68, -2.4), ['Ft', 11.8, 6, -9.4], 0.9, 0.8, 0, { k: 0.8 }),                                    // Achilles
  m(null, s('shin', 0.08, 1.8, 1.2), s('shin', 0.8, 1.3, 0.3), 1.0, 0.7, 1.1, { k: 0.7 }),                            // shin muscle
  m(null, ['Ft', 11.8, 4.4, -8.2], ['Ft', 11.8, 4.0, -7.4], 2.9, 2.9, 0, { k: 1.2 }),                                 // heel
  m(null, ['Ft', 12, 4.2, -6], ['Ft', 14.4, 2.4, 3.8], 2.8, 2.6, 0.3, { n: [0, 1, 0], q: 0.62, k: 1.2 }),           // foot
  m(null, ['Toe', 14.4, 2.2, 3.8], ['Toe', 15.4, 1.5, 8.6], 2.4, 1.9, 0, { n: [0, 1, 0], q: 0.55, k: 0.8 }),         // toes
];

// ---------------------------------------------------------------------------------------------------------------
// Pull-up study. Broad, flattened bellies follow the rib cage. Keep the outer
// sweep clear of the spinal groove as the upper arms rotate overhead.
const study = [
  m(null, s('shin', 0.97), ['Ft', 12.5, 4, -3.4], 2.15, 2.6, 0, { k: 1.9 }),
  m(null, ['S2', 5.3, 124.7, 7.9], ['S2', 6.2, 129, 7.2], 6, 5, 0.24, { n: [0, 0, 1], q: 0.79, egg: true, k: 3.6, zone: UP }),
  m('lats', ['C', 8, 130, -11.8], s('uarm', 0.13, -1.4, -1), 2, 1.5, 1.2, { n: [0.4, 0, -1], q: 0.63, k: 1.8, zone: UP }),
  m('lats', ['S1', 4, 120, -11.9], s('uarm', 0.1, -1.5, -1.6), 1.3, 1.3, 2.9, { n: [0.5, 0, -1], q: 0.52, k: 1.3, zone: UP }),
  m('lats', ['S', 4, 108, -10], s('uarm', 0.12, -1, -2), 1, 1.3, 3.5, { n: [0.75, 0, -1], q: 0.55, k: 1.4, zone: UP }),
  m('lats', ['S', 8, 102, -7.3], s('uarm', 0.13, -0.3, -1.7), 1.2, 1.4, 3.7, { n: [1, 0, -0.5], q: 0.58, k: 1.6, zone: UP, pk: 0.64 }),
  m('upper-back', ['S2', 4, 134, -11.8], ['C', 13, 135, -10.4], 2, 2, 1.5, { n: [0, 0, -1], q: 0.62, k: 2, zone: UP }),
  m('shoulders', ['C', 12.6, 139, -3], s('uarm', 0.43, 1, 1.2), 2.7, 1, 2, { k: 2.3, pk: 0.38 }),
  m('shoulders', ['C', 16.8, 140, -6], s('uarm', 0.46, 0, 1.5), 3.5, 1.1, 2, { k: 2.1, pk: 0.35 }),
  m('shoulders', ['C', 12, 138, -10], s('uarm', 0.41, -1.1, 1.2), 2.5, 1, 2.1, { k: 2.1, pk: 0.4 }),
  // Flattened paired pads, with the lowest pair partly under the waistband.
  ...[95, 102, 109, 116].map((y, i) => {
    const bone = ['P', 'S', 'S1', 'S1'][i], z = [7.4, 7.3, 7.6, 7.9][i];
    return m('abs', [bone, 3.1, y - 1.1, z], [bone, 3.3, y + 1.1, z], 2.9, 3, 0.16,
      { n: [0, 0, 1], q: 0.61, egg: true, k: 0.82, zone: UP });
  }),
];

function refine(d) {
  if (d.a[0] === 'S1' && !d.g && d.b[0] === 'S1') return { ...d, k: 1.25, bu: 0.36 };
  if (d.g === 'upper-back' && d.a[0] === 'N') return { ...d, ra: 1.35, k: 2.4 };
  // Bridge the ankle to the instep when the feet point down in the hang.
  if (d.a.seg === 'shin' && d.b.seg === 'shin' && !d.g && d.a.f === 0.04)
    return { ...d, b: s('shin', 1.02), rb: 2.35, k: 2.1 };
  if (d.a[0] === 'K') return { ...d, ra: 1.8, rb: 1.7, k: 2.4 };
  if (d.cap) return { ...d, egg: true, k: 0.42 };
  if (d.g === 'glutes') return { ...d, k: 4, bu: d.bu * 0.88 };
  if (d.a.seg === 'thigh' && !d.g) return { ...d, ra: 6.3, k: 3 };
  if (d.a[0] === 'P' && !d.g) return { ...d, ra: 14.6, rb: 14, q: 0.71, k: 4 };
  if (d.a[0] === 'S2' && d.b[0] === 'C') return { ...d, zone: UP, k: 2.5 };
  if (d.mat === MAT.cloth) return null;
  if (d.a[0] === 'H' && !d.mat && d.b[0] === 'H') return null;
  if (['lats', 'shoulders', 'abs'].includes(d.g)) return null;
  if (d.g === 'chest') return { ...d, ra: 2.6, bu: 1.1, k: 2.3 };
  if (d.g === 'biceps' || d.g === 'triceps') return { ...d, k: 1.8, bu: d.bu * 0.86 };
  if (d.g === 'forearms') return { ...d, k: 1.5 };
  if (d.g === 'lower-back') return { ...d, k: 2, bu: 0.2 };
  if (d.g === 'obliques') return { ...d, k: 2.6, bu: 0.4 };
  if (d.a.seg === 'uarm' && !d.g) return { ...d, ra: 3.6, rb: 2.9 };
  if (!d.g && d.a[0] === 'S1' && d.b[0] === 'S2') return { ...d, ra: 11.9, rb: 13, k: 3.5 };
  if (d.a[0] === 'S' && !d.g) return { ...d, ra: 10.6, rb: 11.1, q: 0.78 };
  return d;
}

const headAndTop = [
  m(null, ['H', 0, 158, -2], ['H', 0, 164, -2.6], 8.2, 8.5, 0, { n: [1, 0, 0], q: 0.81, k: 3, egg: true }),
  m(null, ['H', 0, 153.6, 1], ['H', 0, 161, 1.3], 4.5, 6.6, 0.25, { n: [1, 0, 0], q: 0.86, k: 3, egg: true }),
  m(null, ['S2', 0, 124, 6], ['S2', 0, 128, 6.4], 10.6, 10.9, 0, { n: [0, 0, 1], q: 0.45, zone: UP, k: 2.5, egg: true }),
];

const VERT = /* glsl */`
out vec3 vWorld;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const FRAG = /* glsl */`
precision highp float; precision highp sampler2D;
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
in vec3 vWorld;
uniform sampler2D uPrims; uniform int uCount;
uniform vec3 uBMin, uBMax; uniform mat4 uViewProj;
uniform vec4 uP[4]; uniform vec4 uS[4]; uniform vec3 uPC, uSC; uniform float uPulse, uShow;
uniform mat4 uMP, uMS2, uMT1, uMT2, uMH;           // world -> bind-pose cm, per region bone
uniform vec3 uKey, uRim, uFill;

const int MAXC = 72;
int cand[MAXC]; int nc = 0;

float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
vec4 T(int c, int i) { return texelFetch(uPrims, ivec2(c, i), 0); }

float sdPrim(vec3 p, int i) {
  vec4 t0 = T(0, i), t1 = T(1, i), t2 = T(2, i), t3 = T(3, i);
  vec3 a = t0.xyz, ab = t1.xyz - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  vec3 q = p - (a + ab * t);
  float pk = t3.y, tw = t < pk ? 0.5 * t / pk : 0.5 + 0.5 * (t - pk) / (1.0 - pk);
#ifdef SCULPT
  float r = mix(t0.w, t1.w, t) + t3.x * pow(max(0.0, sin(3.14159265 * tw)), 1.42);
#else
  float r = mix(t0.w, t1.w, t) + t3.x * pow(sin(3.14159265 * tw), 0.85);
#endif
  float qn = dot(q, t2.xyz);
  float d = (length(vec2(qn / t2.w, length(q - t2.xyz * qn))) - r) * t2.w;
#ifdef SCULPT
  // Ellipsoids avoid a crease where the cylinder meets its end caps.
  if (T(4, i).w > 0.5) {
    vec3 delta = p - a - 0.5 * ab;
    float axis = dot(delta, normalize(ab));
    float rad = mix(t0.w, t1.w, 0.5);
    delta -= normalize(ab) * axis * (1.0 - rad / (0.5 * length(ab) + rad));
    delta += t2.xyz * dot(delta, t2.xyz) * (1.0 / t2.w - 1.0);
    d = (length(delta) - rad) * t2.w;
  }
#endif
  if (T(4, i).z > 0.5) { // hair cap: cut along the hairline
    vec3 b = (uMH * vec4(p, 1.0)).xyz;
    d = max(d, (dot(b - vec3(0.0, 163.6, 2.4), normalize(vec3(0.0, -0.62, 1.0)))) * 0.01);
  }
  return d;
}
float map(vec3 p) {
  float d = 1e3;
  for (int j = 0; j < nc; j++) { int i = cand[j]; d = smin(d, sdPrim(p, i), T(3, i).z); }
  return d;
}
int mapId(vec3 p) {
  float best = 1e3; int id = -1;
  for (int j = 0; j < nc; j++) { int i = cand[j]; float di = sdPrim(p, i); if (di < best) { best = di; id = i; } }
  return id;
}
void gather(vec3 ro, vec3 rd, float t0) {
  nc = 0;
  for (int i = 0; i < uCount; i++) {
    vec4 bs = T(5, i); vec3 oc = ro - bs.xyz; float b = dot(oc, rd), c = dot(oc, oc) - bs.w * bs.w, h = b * b - c;
    if (h > 0.0 && -b + sqrt(h) > t0 && nc < MAXC) cand[nc++] = i;
  }
}
vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.0006;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
#ifdef SCULPT
// Signed distances in bind centimetres. Blend the side panels into the
// racerback and follow each leg independently below the seat.
float garment(vec3 p) {
  vec3 b = (uMS2 * vec4(p, 1.0)).xyz;
  float x = abs(b.x);
  float front = 133.8 + 0.092 * min(x*x, 64.0);
  float rear = 121.8 + 8.0 * (1.0 - smoothstep(1.0, 7.5, x));
  float neckline = mix(rear, front, smoothstep(-8.0, 3.0, b.z));
  neckline -= smoothstep(-8.0, 3.0, b.z) * 0.095 * pow(max(0.0, x - 10.0), 2.0);
  float armhole = mix(20.0, 9.3, smoothstep(119.0, 134.0, b.y));
  float panel = min(neckline - b.y, max(122.0 - b.y, armhole - x));
  float strap = 1.8 - abs(x - mix(2.1, 7.6, smoothstep(127.0, 140.0, b.y)));
  float top = min(min(151.0 - b.y, b.y - 118.5), -smin(-panel, -min(strap, b.y - 127.0), 2.0));
  vec3 h = (uMP * vec4(p, 1.0)).xyz;
  vec3 t = ((h.x > 0.0 ? uMT1 : uMT2) * vec4(p, 1.0)).xyz;
  float hem = mix(h.y, t.y, smoothstep(2.0, 9.0, abs(h.x))) - 76.5 + 0.12 * abs(h.x);
  return max(top, min(101.0 - h.y - 0.13 * h.z, hem));
}
#else
float braCover(vec3 b) {
  if (b.y < 118.6 || b.y > 143.5) return 0.0;
  float ax = abs(b.x);
  if (b.z > 1.0) {                                   // front: scoop neck + straps
    if (ax > 5.6 && ax < 9.6) return 1.0;
    return b.y < 131.2 + 0.55 * min(ax, 6.0) ? 1.0 : 0.0;
  }
  if (b.y > 137.5 && ax > 5.6 && ax < 9.6 && b.z > -7.5) return 1.0;    // straps over the shoulders
  if (b.y < 123.0) return 1.0;                                          // band all the way round
  float hw = max(2.2, 9.0 - 0.75 * (b.y - 123.0));                     // racerback narrows upwards
  if (ax < hw && b.y < 131.0) return 1.0;
  if (b.y > 129.0 && b.y < 141.0 && abs(ax - (2.2 + (b.y - 129.0) * 0.6)) < 1.2) return 1.0;
  return 0.0;
}
float shortsCover(vec3 p) {
  vec3 b = (uMP * vec4(p, 1.0)).xyz;
  if (b.y > 97.0 - 1.2 * clamp(b.z / 9.0, -1.0, 1.0)) return 0.0;   // waistband, a little lower at the front
  vec3 t = ((b.x > 0.0 ? uMT1 : uMT2) * vec4(p, 1.0)).xyz;
  float inner = clamp(-(abs(t.x) - 9.5) / 5.0, 0.0, 1.0);
  return t.y > 80.0 + 3.0 * inner ? 1.0 : 0.0;     // leg opening, higher on the inside
}
#endif
float group(int i) { return T(3, i).w; }
float glowOf(float g) {
  if (g < 0.0 || uShow < 0.5) return 0.0;
  int k = int(g + 0.5); float pv = uP[k >> 2][k & 3], sv = uS[k >> 2][k & 3];
  return pv > 0.5 ? 1.0 : sv > 0.5 ? 0.55 : 0.0;
}
void main() {
  vec3 ro = cameraPosition, rd = normalize(vWorld - cameraPosition);
  vec3 inv = 1.0 / rd, t0s = (uBMin - ro) * inv, t1s = (uBMax - ro) * inv;
  vec3 tmn = min(t0s, t1s), tmx = max(t0s, t1s);
  float tn = max(max(max(tmn.x, tmn.y), tmn.z), 0.0), tf = min(min(tmx.x, tmx.y), tmx.z);
  if (tf <= tn) discard;
  gather(ro, rd, tn);
  if (nc == 0) discard;
  float t = tn; bool hit = false;
  for (int k = 0; k < 120; k++) {
    float d = map(ro + rd * t);
    if (d < 0.00035) { hit = true; break; }
    t += d * 0.9;
    if (t > tf) break;
  }
  if (!hit) discard;
  vec3 p = ro + rd * t, n = calcNormal(p);
  int id = mapId(p);
  vec4 t4 = T(4, id);
  float mat = t4.y, zone = t4.x;
#ifdef SCULPT
  vec3 hip = (uMP * vec4(p, 1.0)).xyz;
  bool torso = zone > 0.5 || (hip.y < 105.0 && abs(hip.x) < 21.0)
    || (hip.y < 151.0 && abs(hip.x) < 10.0);
  float edge = torso && mat < 2.0 ? garment(p) : -10.0;
  float cloth = smoothstep(-0.18, 0.18, edge);
  vec3 base = mix(vec3(0.26, 0.265, 0.285), vec3(0.023, 0.022, 0.036), cloth);
  float spec = mix(0.085, 0.032, cloth), shin = 23.0, wrap = 0.18;
  // Simulated piping with a narrow contact shadow, plus a satin waistband.
  float trim = smoothstep(0.0, 0.25, edge) * (1.0 - smoothstep(0.38, 0.64, edge));
  base *= 1.0 - 0.23 * (1.0 - smoothstep(0.0, 0.62, abs(edge)));
  base += vec3(0.048, 0.043, 0.062) * trim;
  if (hip.y > 90.0 && hip.y < 105.0) base += vec3(0.014) * cloth * (1.0 - smoothstep(3.9, 4.2, edge));
#else
  float cloth = mat == 1.0 ? 1.0 : 0.0;
  if (zone > 0.5 && mat == 0.0) cloth = max(braCover((uMS2 * vec4(p, 1.0)).xyz), shortsCover(p));
  vec3 base = vec3(0.60, 0.59, 0.63); float spec = 0.16, shin = 28.0, wrap = 0.35;
  if (cloth > 0.5) { base = vec3(0.075, 0.072, 0.09); spec = 0.18; shin = 18.0; wrap = 0.15; }
#endif
  if (mat == 2.0) { base = vec3(0.016, 0.015, 0.018); spec = 0.45; shin = 40.0; wrap = 0.1; }
  if (mat == 3.0) { base = vec3(0.85, 0.32, 0.46); spec = 0.3; shin = 30.0; wrap = 0.2; }
#ifdef SCULPT
  // Blend muscle membership near intersections before shadow gathering
  // replaces the camera ray's candidate list.
  vec2 weights = vec2(0.0);
  float sum = 0.0;
  if (cloth < 1.0 && mat < 2.0 && uShow > 0.5) {
    float nearest = sdPrim(p, id);
    for (int j = 0; j < nc; j++) {
      int i = cand[j];
      float w = 1.0 - smoothstep(0.0, 0.012, sdPrim(p, i) - nearest);
      float g = glowOf(group(i));
      weights += w * vec2(step(0.9, g), g > 0.0 && g < 0.9 ? 1.0 : 0.0);
      sum += w;
    }
    weights *= (1.0 - cloth) / max(sum, 0.001);
  }
#endif
  // ambient occlusion from the distance field: grooves between muscles darken
  float ao = 0.0, sc = 1.0;
  for (int j = 1; j <= 5; j++) { float h = 0.005 * float(j); ao += (h - map(p + n * h)) * sc; sc *= 0.72; }
  ao = clamp(1.0 - ao * 22.0, 0.0, 1.0);
  // soft shadow toward the key light
  vec3 sp = p + n * 0.0015; gather(sp, uKey, 0.0);
  float sh = 1.0, st = 0.004;
  for (int j = 0; j < 36; j++) { float h = map(sp + uKey * st); sh = min(sh, 9.0 * h / st); st += clamp(h, 0.004, 0.06); if (sh < 0.03 || st > 0.9) break; }
  sh = clamp(sh, 0.0, 1.0);
  vec3 v = -rd, hk = normalize(uKey + v);
  float dk = clamp((dot(n, uKey) + wrap) / (1.0 + wrap), 0.0, 1.0);
  vec3 col = base * (vec3(1.0, 0.95, 0.9) * 1.1 * dk * mix(0.3, 1.0, sh)
           + vec3(1.0, 0.85, 0.9) * 0.18 * clamp(dot(n, uFill) * 0.5 + 0.5, 0.0, 1.0)
           + mix(vec3(0.10, 0.08, 0.11), vec3(0.28, 0.29, 0.36), n.y * 0.5 + 0.5) * ao);
  col += vec3(1.0, 0.96, 0.92) * spec * pow(max(dot(n, hk), 0.0), shin) * sh;
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += vec3(0.6, 0.7, 1.0) * fr * 0.55 * clamp(dot(n, uRim) * 0.7 + 0.5, 0.0, 1.0);
  col *= mix(0.55, 1.0, ao);
  // muscle highlight (not through clothes)
#ifdef SCULPT
  float lit = (0.21 + dk * 0.82) * mix(0.45, 1.0, ao) * mix(0.55, 1.0, sh);
  col = mix(col, uSC * lit, weights.y * 0.34);
  col = mix(col, uPC * (lit + 0.08 + uPulse * 0.25), weights.x * 0.88);
#else
  float gl = cloth > 0.5 || mat >= 2.0 ? 0.0 : glowOf(group(id));
  if (gl > 0.0) {
    vec3 gc = gl > 0.9 ? uPC : uSC;
    col = mix(col, gc * (0.35 + 0.75 * dk) * mix(0.55, 1.0, ao), 0.78 * gl) + gc * (0.10 + 0.16 * uPulse) * gl;
  }
#endif
  gl_FragColor = vec4(col, 1.0);
  vec4 clip = uViewProj * vec4(p, 1.0);
  gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------------------------------------------------------
export function createAnatomy(rig, U, sculpt = false) {
  const b = rig.bones;
  rig.reset();
  rig.root.position.set(0, 0, 0); rig.root.quaternion.identity(); rig.root.updateMatrixWorld(true);
  const wp = o => o.getWorldPosition(V());
  const sideName = (tok, sd) => BONE[tok].startsWith('Bip01') ? BONE[tok] : `Bip01_${sd > 0 ? 'L' : 'R'}_${BONE[tok]}`;
  const segFrame = (seg, sd) => {
    const [a, c] = SEG[seg], A = wp(b[`Bip01_${sd > 0 ? 'L' : 'R'}_${a}`]), B = wp(b[`Bip01_${sd > 0 ? 'L' : 'R'}_${c}`]);
    const ax = V().subVectors(B, A).normalize(), front = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize();
    const out = V().crossVectors(ax, front); if (out.x * sd < 0) out.negate();
    return { A, B, ax, front, out, bone: SEG[seg][2] };
  };
  const resolve = (pt, sd) => {
    if (Array.isArray(pt)) return { bone: b[sideName(pt[0], sd)], w: V(pt[1] * sd, pt[2], pt[3]).multiplyScalar(0.01) };
    const F = segFrame(pt.seg, sd);
    const w = V().lerpVectors(F.A, F.B, pt.f).addScaledVector(F.front, pt.fr * 0.01).addScaledVector(F.out, pt.out * 0.01);
    return { bone: b[sideName(pt.bone || F.bone, sd)], w, F };
  };
  const prims = [];
  const add = (d, sd) => {
    const A = resolve(d.a, sd), B = resolve(d.b, sd);
    let n = d.n;
    if (n === 'front' || n === 'out') n = (A.F || B.F || segFrame('uarm', sd))[n].clone();
    else n = n ? V(n[0] * sd, n[1], n[2]).normalize() : V(1, 0, 0);
    const qA = A.bone.getWorldQuaternion(new THREE.Quaternion()).invert();
    prims.push({
      ba: A.bone, bb: B.bone, la: A.bone.worldToLocal(A.w.clone()), lb: B.bone.worldToLocal(B.w.clone()),
      ln: n.applyQuaternion(qA), q: d.q || 1, ra: d.ra * 0.01, rb: d.rb * 0.01, bu: d.bu * 0.01, pk: d.pk ?? 0.5,
      k: (d.k ?? 1) * 0.01, g: d.g ? GI[d.g] : -1, zone: d.zone || 0, mat: d.mat || 0, cap: d.cap || 0, egg: d.egg ? 1 : 0,
      L0: A.w.distanceTo(B.w),
    });
  };
  const middle = sculpt ? [...MID.map(refine).filter(Boolean), ...headAndTop] : MID;
  const side = sculpt ? [...SIDE.map(refine).filter(Boolean), ...study] : SIDE;
  for (const d of middle) add(d, 1);
  for (const sd of [1, -1]) {
    for (const d of side) add(d, sd);
    // hand: palm + three-part fingers following the finger bones, so grips curl naturally
    const L = sd > 0 ? 'L' : 'R', hand = b[`Bip01_${L}_Hand`];
    const kn = V(); for (const i of [1, 2, 3, 4]) kn.add(wp(b[`Bip01_${L}_Finger${i}`])); kn.multiplyScalar(0.25);
    const wr = wp(hand), across = V().subVectors(wp(b[`Bip01_${L}_Finger1`]), wp(b[`Bip01_${L}_Finger4`])).normalize();
    const pn = V().crossVectors(V().subVectors(kn, wr).normalize(), across).normalize();
    const pushRaw = (ba, wa, bb, wb, ra, rb, x = {}) => {
      const qA = ba.getWorldQuaternion(new THREE.Quaternion()).invert();
      prims.push({ ba, bb, la: ba.worldToLocal(wa.clone()), lb: bb.worldToLocal(wb.clone()), ln: (x.n || V(1, 0, 0)).clone().applyQuaternion(qA),
        q: x.q || 1, ra, rb, bu: 0, pk: 0.5, k: x.k ?? 0.004, g: -1, zone: 0, mat: 0, cap: 0, L0: wa.distanceTo(wb) });
    };
    pushRaw(hand, wr.clone().lerp(kn, 0.12), hand, kn.clone().lerp(wr, 0.06), 0.021, 0.024, { n: pn, q: 0.45, k: 0.006 });
    for (const i of [0, 1, 2, 3, 4]) {
      const f0 = b[`Bip01_${L}_Finger${i}`], f1 = b[`Bip01_${L}_Finger${i}1`], f2 = b[`Bip01_${L}_Finger${i}2`];
      const p0 = wp(f0), p1 = wp(f1), p2 = wp(f2), tip = p2.clone().addScaledVector(V().subVectors(p2, p1).normalize(), i === 0 ? 0.018 : 0.015);
      const r = i === 0 ? 0.0095 : i === 4 ? 0.007 : 0.0082;
      pushRaw(f0, i === 0 ? p0.clone().lerp(wr, 0.3) : p0, f0, p1, r, r * 0.95);
      pushRaw(f1, p1, f1, p2, r * 0.95, r * 0.88);
      pushRaw(f2, p2, f2, tip, r * 0.88, r * 0.78);
    }
  }
  // bind-world matrices of the region bones (to paint clothes and the hairline in bind-pose coordinates)
  const regionBones = { uMP: b.Bip01_Pelvis, uMS2: b.Bip01_Spine2, uMT1: b.Bip01_L_Thigh, uMT2: b.Bip01_R_Thigh, uMH: b.Bip01_Head };
  const bindW = Object.fromEntries(Object.entries(regionBones).map(([k, o]) => [k, o.matrixWorld.clone()]));

  const N = prims.length, data = new Float32Array(6 * N * 4);
  const tex = new THREE.DataTexture(data, 6, N, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const uniforms = {
    uPrims: { value: tex }, uCount: { value: N }, uBMin: { value: V() }, uBMax: { value: V() }, uViewProj: { value: new THREE.Matrix4() },
    uP: U.uP, uS: U.uS, uPC: U.uPC, uSC: U.uSC, uPulse: U.uPulse, uShow: U.uShow,
    uKey: { value: V(0.4, 0.8, 0.4).normalize() }, uRim: { value: V(-0.5, 0.5, -0.7).normalize() }, uFill: { value: V(-0.7, 0.2, 0.6).normalize() },
    ...Object.fromEntries(Object.keys(regionBones).map(k => [k, { value: new THREE.Matrix4() }])),
  };
  const material = new THREE.ShaderMaterial({ defines: sculpt ? { SCULPT: 1 } : {}, glslVersion: THREE.GLSL3, uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  mesh.frustumCulled = false; mesh.renderOrder = 1;

  const A = V(), B = V(), n = V(), ab = V(), q = new THREE.Quaternion(), bmin = V(), bmax = V(), c = V(), tmp = new THREE.Matrix4();
  function update(cam, lights) {
    rig.model.updateMatrixWorld(true);
    bmin.set(1e9, 1e9, 1e9); bmax.set(-1e9, -1e9, -1e9);
    for (let i = 0; i < N; i++) {
      const p = prims[i], o = i * 24;
      A.copy(p.la).applyMatrix4(p.ba.matrixWorld); B.copy(p.lb).applyMatrix4(p.bb.matrixWorld);
      ab.subVectors(B, A); const L = Math.max(ab.length(), 1e-5);
      n.copy(p.ln).applyQuaternion(p.ba.getWorldQuaternion(q)); n.addScaledVector(ab, -n.dot(ab) / (L * L));
      if (n.lengthSq() < 1e-8) n.set(1, 0, 0); n.normalize();
      const bu = p.bu * Math.min(1.55, Math.max(0.75, Math.sqrt(p.L0 / L)));   // shorter muscle -> fatter belly
      const R = Math.max(p.ra, p.rb) + bu + p.k + 0.004;
      c.addVectors(A, B).multiplyScalar(0.5);
      data.set([A.x, A.y, A.z, p.ra, B.x, B.y, B.z, p.rb, n.x, n.y, n.z, p.q, bu, p.pk, p.k, p.g, p.zone, p.mat, p.cap, p.egg || 0, c.x, c.y, c.z, L / 2 + R], o);
      bmin.min(V(c.x - L / 2 - R, c.y - L / 2 - R, c.z - L / 2 - R)); bmax.max(V(c.x + L / 2 + R, c.y + L / 2 + R, c.z + L / 2 + R));
    }
    tex.needsUpdate = true;
    uniforms.uBMin.value.copy(bmin); uniforms.uBMax.value.copy(bmax);
    mesh.position.addVectors(bmin, bmax).multiplyScalar(0.5); mesh.scale.subVectors(bmax, bmin).addScalar(0.01);
    for (const k in regionBones) uniforms[k].value.copy(bindW[k]).multiply(tmp.copy(regionBones[k].matrixWorld).invert()).premultiply(new THREE.Matrix4().makeScale(100, 100, 100));
    cam.updateMatrixWorld(); uniforms.uViewProj.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (lights) for (const [u, l] of [['uKey', lights.key], ['uRim', lights.rim], ['uFill', lights.fill]]) uniforms[u].value.subVectors(l.position, l.target.position).normalize();
  }
  return { mesh, update, count: N };
}
