// Bloom animation engine — a keyframed 2D "pictogram" athlete with glowing working muscles.
//
// ===================================================================================================
// ANIMATION FORMAT  (author in js/anim/anims-warm.js / anims-train.js; helpers in js/anim/poses.js)
// ===================================================================================================
// ANIMS[exId] = {
//   view:   'side' | 'front',       // side = profile facing RIGHT; front = facing the viewer
//   base:   { ...pose },            // optional pose merged under every frame
//   anchor: ['ankle1', 0],          // optional default placement for all frames (see PLACEMENT)
//   pin:    ['shoulder1', x, y],    // optional default placement (wins over anchor)
//   ik:     { hand1: [x, y, bend] },// optional default IK targets for all frames (see IK)
//   props:  [ ... ],                // see PROPS
//   poster: 1,                      // frame index used for still thumbnails (default 1, or 0 if one frame)
//   frames: [                       // the loop: frame0 → frame1 → … → back to frame0
//     { t: 800,            // ms to transition INTO this frame (frame 0's t = the wrap-around transition)
//       hold: 150,         // ms to rest on this frame after arriving (optional)
//       ease: 'inout',     // 'inout' (default) | 'in' | 'out' | 'linear'
//       p: { ...pose },    // pose keys (merged over defaults + base)
//       anchor | pin | ik | air   // per-frame overrides (air = lift off the ground in units)
//     }, … ],
// }
//
// POSE KEYS — absolute segment directions in degrees: 0 = straight down, 90 = forward/screen-right,
// 180 = up, -90 = backward/screen-left. Values interpolate linearly (no wrap), so 350 ≠ -10.
//   tor   torso pelvis→neck (180 upright; 135 = leaning 45° forward; 90 = horizontal head-right)
//   bend  spine curve in units: + rounds the back (cat, crunch), − arches it (cow, cobra). Default 0
//   hd    head nod relative to torso: + = chin down/forward
//   th1 sh1 ft1   near leg: thigh hip→knee, shin knee→ankle, foot ankle→toe (ft 90 = flat, pointing forward)
//   th2 sh2 ft2   far leg            (side view: 1 = near/bright, 2 = far/dim)
//   ua1 fa1 ua2 fa2  upper arm shoulder→elbow, forearm elbow→hand (hand is the end of the forearm)
//   L_<seg>  length multiplier for foreshortening, e.g. L_ua1: 0.3 when the arm points at the camera.
//         The 3D figure turns the missing length into depth. SIGN picks the depth direction:
//         + (default) side view: out to that limb's own side (side 1 = toward the camera);
//                     front view: toward the camera (= her front: a forward lean / reach).
//         − (e.g. L_tor: -0.8, L_th2: -0.7) side view: across / behind the body; front view: backwards.
//         2D uses the absolute value. L_tor works too (front-view hip hinge = L_tor 0.6–0.8).
//   3D-ONLY KEYS (ignored by the 2D figure, all interpolate like the others):
//   tw    torso twist in degrees, + turns the chest toward HER LEFT (spread up the spine, arms follow)
//   hy    head turn in degrees, + toward her left (on top of tw)
//   ko1 ko2  knee turn-out in degrees, + moves the knee outward (works for FK and IK legs). `ko` = both.
//   eo1 eo2  elbow flare in degrees, + elbow out, − tucked (push-ups ≈ -30). `eo` = both.
//   gr1 gr2  hand closure 0 open … 1 fist (default 0.32 relaxed; props force 1). `gr` = both.
//   Automatic in 3D: breathing, follow-through (forearms/hands lag 70 ms, head 55 ms, feet 40 ms;
//   anim-level `lag: false` or `lag: 0.5` to change), floor clamp for pinned poses, knees always
//   flex the anatomical way, limbs stop at 99.7% reach.
//   Shortcuts without 1/2 (th, sh, ft, ua, fa, L_ua…) set BOTH sides. In FRONT view shortcuts are
//   mirrored: { ua: 90 } → ua1 = -90 (screen-left arm out), ua2 = +90 (screen-right arm out).
//   Front view: side 1 = screen-left limbs (her right), side 2 = screen-right limbs.
//
// PLACEMENT — world units, ground at y = 0, up is NEGATIVE y. Standing figure ≈ 172 units tall.
//   anchor: [point, x]  → that point's x is fixed at x; the lowest body point rests on the ground.
//   pin:    [point, x, y] → that point is fixed at (x, y) (hanging, lying on a bench, foot on a box…).
//   air: n  → lift the whole figure n units (jumps). Defaults: side anchor ['ankle1', 0]; front ['pelvis', 0].
//   Points: pelvis neck head torMid shoulder1/2 hip1/2 knee1/2 ankle1/2 toe1/2 heel1/2 elbow1/2 hand1/2
//   When consecutive frames use different placements the engine blends between them smoothly.
//
// IK — two-bone inverse kinematics for closed chains (hands planted in a push-up, feet on the floor in
//   a bridge, rear foot on a bench…). { hand1: [x, y, bend], foot2: [x, y, bend] } — world target for the
//   hand / ankle. bend ±1 chooses the elbow/knee side: +1 = joint pushed toward (target direction + 90°),
//   i.e. knees forward for a standing leg; arms default −1 (elbows back), legs default +1.
//   IK limbs are ignored when finding the ground; set the target y yourself (hand on floor ≈ -4.5,
//   ankle on floor ≈ -4). Use `ik: { hand1: null }` in a frame to release an anim-level target.
//   3D depth: a 4th value d → [x, y, bend, d]: side view = sideways distance of that hand/foot from the
//   body midline in units (0 = hands together on one handle, 18 ≈ shoulder width, 30 = wide bar grip);
//   front view = forward depth (+ toward the camera, e.g. hands in front of the chest ≈ 14).
//   Without d the 3D figure keeps the 2D pose's own sideways position.
//   Body-attached target: { at: 'head'|'neck'|'torMid'|'pelvis'|'shoulder1'|'hip2'|…, x, y, d, bend }
//   follows that body point (hands behind the head, goblet hold at the chest, hands on hips).
//   x/y are offsets in units in the 2D frame; d as above (3D only).
//   Release/attach is blended over the frame transition (no pops) — still give the hand a sensible
//   FK pose (ua/fa) in the frames where it is not planted.
//
// PROPS — world props (drawn behind): {type:'bench', x, w=90, h=38} {type:'box', x, w=50, h=36}
//   {type:'wall', x} {type:'bar', x1, x2, y} {type:'mat', x, w} {type:'anchor', x, y}
//   hand props: {type:'dumbbell', hand: 1|2|'both', orient:'end'|'bar'} (side default 'end' = plate
//   circle, front default 'bar'), {type:'kettlebell', hand:1|2|'both', hang:'down'|'arm'},
//   {type:'barbell', at:'hands'|'back', layer:'front'|'back'}, {type:'band', from:[x,y]|'hand2', to:'hand1'|['hand1','hand2']},
//   {type:'rope', phase: 0..1}  (jump rope; reaches the floor at `phase` of the cycle)
//   3D extras: dumbbell `one: true` with hand:'both' = ONE dumbbell cupped in both hands (goblet,
//   overhead triceps); kettlebell `hang: 'arm'` = bell lines up with the forearms (swings);
//   barbell at:'back' now grips the bar automatically (`grip` = half-width in metres, default 0.36).
//   CAMERA (3D): anim-level `cam: { yaw, el }` — yaw degrees around her (0 = straight at her front,
//   side-view default -62, front-view default 18), el = height 0..0.6 (default 0.13).
// ===================================================================================================

import { ANIMS } from './anims.js';
import { LEN } from './poses.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const DEG = Math.PI / 180;
const dirv = a => [Math.sin(a * DEG), Math.cos(a * DEG)];
const angOf = (x, y) => Math.atan2(x, y) / DEG;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const lerp = (a, b, u) => a + (b - a) * u;
const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const norm = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const clamp01 = x => Math.max(0, Math.min(1, x));
const r1 = n => Math.round(n * 10) / 10;
const pp = p => r1(p[0]) + ',' + r1(p[1]);
const bez = (a, c, b, s) => [(1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * c[0] + s * s * b[0], (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * c[1] + s * s * b[1]];
const bezD = (a, c, b, s) => [2 * (1 - s) * (c[0] - a[0]) + 2 * s * (b[0] - c[0]), 2 * (1 - s) * (c[1] - a[1]) + 2 * s * (b[1] - c[1])];

const NECK = 5, HEAD_R = 9.6, SHOULDER_AT = 0.9, FRONT_SHOULDER = 13, FRONT_HIP = 8.5, HAND_R = 3;
// Representative full widths (used for muscle-strip sizing on limbs).
const WID = { th: 11, sh: 7, ft: 5, ua: 7, fa: 5.2 };
// Body shape: half-widths along each part, [s, front, back] (s = 0 at the proximal end).
// Side view: front = toward the face (screen-right). Front view uses the average on both sides.
const TORSO_PROFILE = {
  side: [[0, 8.4, 10.2], [0.12, 8, 11.2], [0.3, 6.8, 8.2], [0.47, 6.3, 6.6], [0.64, 8.6, 7], [0.76, 9.2, 7.4], [0.9, 6.6, 7.2], [1, 3.8, 4.2]],
  front: [[0, 14.6, 14.6], [0.1, 15, 15], [0.42, 11.2, 11.2], [0.64, 12, 12], [0.86, 13, 13], [0.95, 11.4, 11.4], [1, 5, 5]],
};
const LIMB_PROFILE = {
  th: [[0, 6.4, 8.2], [0.3, 6.4, 6], [0.85, 4.3, 4], [1, 4, 4]],
  sh: [[0, 3.9, 3.9], [0.28, 3.6, 5], [0.65, 2.9, 3], [1, 2.4, 2.4]],
  ft: [[0, 3.2, 3.2], [0.35, 2.6, 2.8], [1, 1.6, 1.6]],
  ua: [[0, 4.1, 4.1], [0.4, 3.8, 3.9], [1, 2.8, 2.8]],
  fa: [[0, 2.9, 2.9], [0.25, 3, 3.1], [1, 1.9, 1.9]],
};
const halfAt = (prof, s, view) => {
  let f = prof[prof.length - 1][1], b = prof[prof.length - 1][2];
  for (let i = 1; i < prof.length; i++) if (s <= prof[i][0]) {
    const [s0, f0, b0] = prof[i - 1], [s1, f1, b1] = prof[i], u = (s - s0) / (s1 - s0 || 1);
    f = lerp(f0, f1, u); b = lerp(b0, b1, u); break;
  }
  if (s < 0) { f = prof[0][1]; b = prof[0][2]; }
  if (view === 'front') { const m = (f + b) / 2; return [m, m]; }
  return [f, b];
};
const widthAt = (prof, s, view) => { const [f, b] = halfAt(prof, s, view); return f + b; };

const SIDES = [1, 2];
const SEG_KEYS = ['tor', 'th1', 'sh1', 'ft1', 'th2', 'sh2', 'ft2', 'ua1', 'fa1', 'ua2', 'fa2'];
const PAIRS = { th: 1, sh: 1, ft: 1, ua: 1, fa: 1 };
const SEG_ENDS = { th: ['hip', 'knee'], sh: ['knee', 'ankle'], ft: ['ankle', 'toe'], ua: ['shoulder', 'elbow'], fa: ['elbow', 'hand'] };
const DEFAULT_POSE = {
  side: { tor: 180, bend: 0, hd: 0, th1: 0, sh1: 0, ft1: 90, th2: 0, sh2: 0, ft2: 90, ua1: 6, fa1: 14, ua2: 2, fa2: 10 },
  front: { tor: 180, bend: 0, hd: 0, th1: -4, sh1: -1, ft1: -70, th2: 4, sh2: 1, ft2: 70, ua1: -9, fa1: -6, ua2: 9, fa2: 6, L_ft1: 0.55, L_ft2: 0.55 },
};
const CONTACTS = [['pelvis', 10.5], ['torMid', 8], ['neck', 6], ['head', HEAD_R], ['shoulder1', 5], ['shoulder2', 5]];
for (const s of SIDES) CONTACTS.push([`toe${s}`, 2], [`heel${s}`, 3.3], [`ankle${s}`, 3.6], [`knee${s}`, 4.6], [`hand${s}`, HAND_R + 0.4], [`elbow${s}`, 3.6]);
const EASE = {
  inout: u => (1 - Math.cos(Math.PI * u)) / 2,
  in: u => 1 - Math.cos(u * Math.PI / 2),
  out: u => Math.sin(u * Math.PI / 2),
  linear: u => u,
};

// Muscle overlay strips: [segment, t0, t1, mode, offset, width]
// mode: f = front side, b = back side, m = middle, l = lateral pair (front view torso), o/i = outer/inner (front view limbs)
const STRIPS = {
  side: {
    chest: [['tor', 0.58, 0.86, 'f', 0.42, 0.42]],
    abs: [['tor', 0.16, 0.56, 'f', 0.5, 0.3]],
    obliques: [['tor', 0.2, 0.55, 'm', 0, 0.34]],
    lats: [['tor', 0.46, 0.82, 'b', 0.34, 0.42]],
    'upper-back': [['tor', 0.76, 0.98, 'b', 0.42, 0.4]],
    'lower-back': [['tor', 0.06, 0.42, 'b', 0.5, 0.3]],
    'hip-flexors': [['tor', 0, 0.12, 'f', 0.55, 0.26], ['th', 0, 0.22, 'f', 0.4, 0.4]],
    shoulders: [['ua', -0.06, 0.3, 'm', 0, 1.2]],
    biceps: [['ua', 0.32, 0.82, 'f', 0.32, 0.62]],
    triceps: [['ua', 0.24, 0.82, 'b', 0.32, 0.62]],
    forearms: [['fa', 0.1, 0.6, 'm', 0, 0.78]],
    glutes: [['th', -0.14, 0.22, 'b', 0.55, 0.9]],
    quads: [['th', 0.12, 0.86, 'f', 0.3, 0.62]],
    hamstrings: [['th', 0.2, 0.88, 'b', 0.32, 0.56]],
    adductors: [['th', 0.06, 0.6, 'm', 0, 0.42]],
    calves: [['sh', 0.08, 0.55, 'b', 0.3, 0.64]],
  },
  front: {
    chest: [['tor', 0.62, 0.84, 'l', 0.4, 0.3]],
    abs: [['tor', 0.18, 0.6, 'm', 0, 0.22]],
    obliques: [['tor', 0.16, 0.5, 'l', 0.66, 0.14]],
    lats: [['tor', 0.48, 0.8, 'l', 0.8, 0.12]],
    'upper-back': [['tor', 0.92, 1.02, 'l', 0.42, 0.16]],
    'lower-back': [['tor', 0.08, 0.3, 'l', 0.2, 0.1]],
    'hip-flexors': [['tor', 0, 0.12, 'l', 0.45, 0.16]],
    shoulders: [['ua', -0.06, 0.3, 'm', 0, 1.2]],
    biceps: [['ua', 0.32, 0.82, 'm', 0, 0.55]],
    triceps: [['ua', 0.26, 0.82, 'o', 0.5, 0.42]],
    forearms: [['fa', 0.1, 0.6, 'm', 0, 0.72]],
    glutes: [['th', -0.1, 0.14, 'o', 0.55, 0.55]],
    quads: [['th', 0.12, 0.86, 'm', 0, 0.62]],
    hamstrings: [['th', 0.35, 0.85, 'o', 0.62, 0.28]],
    adductors: [['th', 0.04, 0.55, 'i', 0.5, 0.42]],
    calves: [['sh', 0.08, 0.5, 'o', 0.4, 0.5]],
  },
};

// Gentle idle loop for exercises without an animation yet.
const IDLE = { view: 'side', poster: 0, frames: [{ t: 1600, p: {} }, { t: 1600, p: { ua1: 9, ua2: 5, hd: -3, tor: 179 } }] };

// ---------------------------------------------------------------------------------------------------
// Pose maths
// ---------------------------------------------------------------------------------------------------
function expand(p, view) {
  const o = {};
  if (!p) return o;
  for (const k in p) {
    const pre = k.startsWith('L_') ? 'L_' : '';
    const base = pre ? k.slice(2) : k;
    if (PAIRS[base]) {
      const mirror = view === 'front' && !pre;
      o[pre + base + '1'] = mirror ? -p[k] : p[k];
      o[pre + base + '2'] = p[k];
    }
  }
  for (const k in p) {
    const base = k.startsWith('L_') ? k.slice(2) : k;
    if (k === 'ko' || k === 'eo' || k === 'gr') { o[k + '1'] = o[k + '2'] = p[k]; continue; }
    if (!PAIRS[base]) o[k] = p[k];
  }
  return o;
}

// 3D-only keys (the 2D figure ignores them): tw torso twist, ko knee turn-out, eo elbow flare (degrees).
// Shortcuts ko / eo set both sides with the SAME sign (outward), even in front view.
// hy head turn (+ toward her left), gr1/gr2 hand closure 0 open … 1 fist (default relaxed 0.32).
const EXTRA_DEFAULTS = { tw: 0, ko1: 0, ko2: 0, eo1: 0, eo2: 0, hy: 0, gr1: 0.32, gr2: 0.32 };
function fullPose(view, base, p) {
  const out = { ...DEFAULT_POSE[view], ...EXTRA_DEFAULTS };
  for (const k of SEG_KEYS) if (out['L_' + k] == null) out['L_' + k] = 1;
  return Object.assign(out, expand(base, view), expand(p, view));
}

function feet(J, p, s) {
  const fd = dirv(p['ft' + s]);
  J['toe' + s] = add(J['ankle' + s], mul(fd, LEN.ft * p['L_ft' + s]));
  J['heel' + s] = add(J['ankle' + s], mul(fd, -3));
}

function fk(p, view) {
  const J = {};
  const td = dirv(p.tor);
  const N = mul(td, LEN.tor * p.L_tor);
  const bn = [td[1], -td[0]];                         // torso back normal
  const Cc = add(mul(N, 0.5), mul(bn, p.bend * 2));   // bezier control → apex offset = bend
  J.pelvis = [0, 0]; J.neck = N; J.torC = Cc;
  J.torMid = bez(J.pelvis, Cc, N, 0.5);
  const top = bez(J.pelvis, Cc, N, SHOULDER_AT);
  const tan = sub(N, Cc);
  J.headA = angOf(tan[0], tan[1]) - p.hd;
  J.head = add(N, mul(dirv(J.headA), NECK + HEAD_R));
  if (view === 'front') {
    const pr = dirv(p.tor - 90);
    J.shoulder1 = sub(top, mul(pr, FRONT_SHOULDER)); J.shoulder2 = add(top, mul(pr, FRONT_SHOULDER));
    J.hip1 = mul(pr, -FRONT_HIP); J.hip2 = mul(pr, FRONT_HIP);
  } else {
    J.shoulder1 = top; J.shoulder2 = top.slice(); J.hip1 = [0, 0]; J.hip2 = [0, 0];
  }
  for (const s of SIDES) {
    J['knee' + s] = add(J['hip' + s], mul(dirv(p['th' + s]), LEN.th * p['L_th' + s]));
    J['ankle' + s] = add(J['knee' + s], mul(dirv(p['sh' + s]), LEN.sh * p['L_sh' + s]));
    feet(J, p, s);
    J['elbow' + s] = add(J['shoulder' + s], mul(dirv(p['ua' + s]), LEN.ua * p['L_ua' + s]));
    J['hand' + s] = add(J['elbow' + s], mul(dirv(p['fa' + s]), LEN.fa * p['L_fa' + s]));
  }
  return J;
}

function ik2(root, target, l1, l2, bend) {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.hypot(dx, dy);
  const dc = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, d || 0.01));
  const u = d ? [dx / d, dy / d] : [0, 1];
  const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pd = dirv(angOf(u[0], u[1]) + 90 * (bend < 0 ? -1 : 1));
  return [add(add(root, mul(u, a)), mul(pd, h)), add(root, mul(u, dc))];
}

function solveIK(J, pose, limb, tg) {
  const s = limb.slice(-1), arm = limb.startsWith('hand');
  const root = J[(arm ? 'shoulder' : 'hip') + s];
  const l1 = arm ? LEN.ua * pose['L_ua' + s] : LEN.th * pose['L_th' + s];
  const l2 = arm ? LEN.fa * pose['L_fa' + s] : LEN.sh * pose['L_sh' + s];
  const [mid, end] = ik2(root, tg, l1, l2, tg[2] ?? (arm ? -1 : 1));
  return arm ? { ['elbow' + s]: mid, ['hand' + s]: end } : { ['knee' + s]: mid, ['ankle' + s]: end };
}

function ikSkips(limbs) {
  const skip = new Set();
  for (const l of limbs) {
    const s = l.slice(-1);
    if (l.startsWith('hand')) skip.add('elbow' + s).add('hand' + s);
    else skip.add('knee' + s).add('ankle' + s).add('toe' + s).add('heel' + s);
  }
  return skip;
}

function place(J, pl, skip) {
  if (pl.pin) {
    const [n, x, y] = pl.pin, p = J[n] || J.pelvis;
    return [x - p[0], y - p[1]];
  }
  const [n, x] = typeof pl.anchor === 'string' ? [pl.anchor, 0] : pl.anchor;
  const p = J[n] || J.pelvis;
  let low = -Infinity;
  for (const [name, r] of CONTACTS) {
    if (skip.has(name)) continue;
    const q = J[name];
    if (q && q[1] + r > low) low = q[1] + r;
  }
  return [(x ?? 0) - p[0], -low];
}

// Signed length factors blend as an out-of-plane ANGLE (|L| = cos φ, sign = side of φ), so a limb moving
// from behind the body plane to in front of it (L -0.98 → 1) passes smoothly instead of swinging through
// L = 0 (fully sideways / backwards) halfway.
function lerpL(a, b, u) {
  const ang = L => Math.sign(L || 1) * Math.acos(Math.min(1, Math.abs(L)));
  if (Math.sign(a || 1) === Math.sign(b || 1)) return lerp(a, b, u);
  const f = lerp(ang(a), ang(b), u);
  const c = Math.max(Math.cos(f), 1e-3);
  return f < 0 ? -c : c;
}
function solve(view, A, B, u, over) {
  const signed = {};
  for (const k in A.pose) signed[k] = u === 0 ? A.pose[k] : (k[1] === '_' && k[0] === 'L')
    ? lerpL(A.pose[k], B.pose[k] ?? A.pose[k], u) : lerp(A.pose[k], B.pose[k] ?? A.pose[k], u);
  if (over) Object.assign(signed, over);
  // negative L_ values only flip the 3D depth direction; 2D uses the length
  const pose = { ...signed };
  for (const k in pose) if (k.startsWith('L_')) pose[k] = Math.abs(pose[k]);
  const J = fk(pose, view);
  const limbs = new Set(Object.keys(A.ik));
  if (u > 0) for (const k of Object.keys(B.ik)) limbs.add(k);
  const skip = ikSkips(limbs);
  const oA = place(J, A.place, skip);
  const oB = u > 0 && B.place !== A.place ? place(J, B.place, skip) : oA;
  const air = lerp(A.air, B.air, u);
  const off = [lerp(oA[0], oB[0], u), lerp(oA[1], oB[1], u) - air];
  for (const k in J) if (Array.isArray(J[k])) J[k] = add(J[k], off);
  // { at: 'head', x, y, d, bend } targets follow a body point (d = 3D-only sideways/forward depth)
  const resT = t => (t && !Array.isArray(t) ? [(J[t.at] || J.torMid)[0] + (t.x || 0), (J[t.at] || J.torMid)[1] + (t.y || 0), t.bend] : t);
  for (const limb of limbs) {
    const tA = resT(A.ik[limb]), tB = u > 0 ? resT(B.ik[limb]) : tA;
    let res;
    if (tA && tB) {
      res = solveIK(J, pose, limb, [lerp(tA[0], tB[0], u), lerp(tA[1], tB[1], u), (u < 0.5 ? tA : tB)[2]]);
    } else {
      const r = solveIK(J, pose, limb, tA || tB), w = tA ? 1 - u : u;
      res = {};
      for (const k in r) res[k] = lerp2(J[k], r[k], w);
    }
    Object.assign(J, res);
    if (limb.startsWith('foot')) feet(J, pose, limb.slice(-1));
  }
  J.air = air;
  J._pose = signed; J._limbs = limbs;
  return J;
}

// ---------------------------------------------------------------------------------------------------
// Compile a spec into a timeline (cached per spec object)
// ---------------------------------------------------------------------------------------------------
const compiled = new WeakMap();
function compile(spec) {
  if (compiled.has(spec)) return compiled.get(spec);
  const view = spec.view === 'front' ? 'front' : 'side';
  const defPlace = spec.pin ? { pin: spec.pin } : { anchor: spec.anchor || (view === 'front' ? ['pelvis', 0] : ['ankle1', 0]) };
  const raw = spec.frames?.length ? spec.frames : [{ p: {} }];
  const frames = raw.map(f => {
    const ik = { ...(spec.ik || {}), ...(f.ik || {}) };
    for (const k of Object.keys(ik)) if (!ik[k]) delete ik[k];
    return {
      pose: fullPose(view, spec.base, f.p || f.pose),
      t: Math.max(1, f.t ?? 700), hold: Math.max(0, f.hold ?? 0), ease: EASE[f.ease] ? f.ease : 'inout',
      place: f.pin ? { pin: f.pin } : f.anchor ? { anchor: f.anchor } : defPlace,
      ik, air: f.air ?? 0,
    };
  });
  const segs = [];
  let total = 0;
  frames.forEach((fr, i) => {
    if (fr.hold > 0 || frames.length === 1) { const d = fr.hold || 1000; segs.push({ a: i, b: i, start: total, dur: d }); total += d; }
    if (frames.length > 1) {
      const j = (i + 1) % frames.length;
      segs.push({ a: i, b: j, start: total, dur: frames[j].t, ease: frames[j].ease });
      total += frames[j].t;
    }
  });
  const posterIdx = Math.min(frames.length - 1, spec.poster ?? (frames.length > 1 ? 1 : 0));
  let posterT = 0;
  for (const sg of segs) if (sg.a === posterIdx && sg.b === posterIdx) { posterT = sg.start; break; }
  if (!posterT && posterIdx > 0) { const sg = segs.find(x => x.b === posterIdx && x.a !== x.b); posterT = sg ? sg.start + sg.dur - 1 : 0; }
  const C = { spec, view, frames, segs, cycle: total, props: spec.props || [], posterT };
  C.box = computeBox(C);
  compiled.set(spec, C);
  return C;
}

function segAt(C, t) {
  t = ((t % C.cycle) + C.cycle) % C.cycle;
  let sg = C.segs[C.segs.length - 1];
  for (const s of C.segs) if (t < s.start + s.dur) { sg = s; break; }
  const A = C.frames[sg.a], B = C.frames[sg.b];
  const u = sg.a === sg.b ? 0 : EASE[sg.ease || 'inout'](clamp01((t - sg.start) / sg.dur));
  return { A, B, u };
}
// Follow-through: distal joints trail the body by a few ms so the whole figure doesn't start and stop
// in lockstep (forearms, head, feet). Opt out per animation with `lag: false`, scale with `lag: 0.5`.
const LAG = [[70, ['fa1', 'fa2', 'gr1', 'gr2']], [55, ['hd', 'hy']], [40, ['ft1', 'ft2']]];
function lagged(C, t) {
  const k = C.spec.lag === false ? 0 : (typeof C.spec.lag === 'number' ? C.spec.lag : 1);
  if (!k || C.frames.length < 2) return null;
  const out = {};
  for (const [ms, keys] of LAG) {
    const { A, B, u } = segAt(C, t - ms * k);
    for (const key of keys) if (key in A.pose) out[key] = u === 0 ? A.pose[key] : lerp(A.pose[key], B.pose[key] ?? A.pose[key], u);
  }
  return out;
}
function evaluate(C, t) {
  const { A, B, u } = segAt(C, t);
  return solve(C.view, A, B, u, lagged(C, t));
}

const PROP_EXT = {
  dumbbell: (J, pr) => handsOf(pr).map(s => [...J['hand' + s], 10]),
  kettlebell: (J, pr) => handsOf(pr).map(s => [...J['hand' + s], 26]),
  barbell: (J, pr, view) => view === 'front'
    ? [[J.hand1[0] - 72, J.hand1[1], 20], [J.hand2[0] + 72, J.hand2[1], 20]]
    : [[...barbellCenter(J, pr), 22]],
  rope: J => [[J.hand1[0], J.hand1[1], 100]],
};
function computeBox(C) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = 4;
  const inc = (x, y, r = 0) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  const N = Math.max(24, Math.min(60, Math.round(C.cycle / 60)));
  for (let i = 0; i < N; i++) {
    const J = evaluate(C, (i / N) * C.cycle);
    for (const k in J) if (Array.isArray(J[k]) && k !== 'torC') inc(J[k][0], J[k][1], k === 'head' ? HEAD_R + (C.view === 'side' ? 9 : 2) : 9);
    for (const pr of C.props) { const f = PROP_EXT[pr.type]; if (f) for (const [x, y, r] of f(J, pr, C.view)) inc(x, Math.min(y, 0), pr.type === 'rope' ? 0 : r); }
  }
  for (const pr of C.props) {
    const x = pr.x ?? 0;
    if (pr.type === 'bench') { inc(x, -(pr.h ?? 38) - 8); inc(x + (pr.w ?? 90), 0); }
    if (pr.type === 'box') { inc(x, -(pr.h ?? 36)); inc(x + (pr.w ?? 50), 0); }
    if (pr.type === 'bar') { inc(pr.x1, pr.y - 4); inc(pr.x2, pr.y + 4); }
    if (pr.type === 'anchor') inc(pr.x, pr.y, 6);
    if (pr.type === 'band' && Array.isArray(pr.from)) inc(pr.from[0], pr.from[1], 6);
    if (pr.type === 'mat') { inc(x, 0); inc(x + (pr.w ?? 120), 0); }
    if (pr.type === 'wall') inc(x - 10, y0);
  }
  const pad = 8;
  x0 -= pad; x1 += pad; y0 -= pad; y1 += 6;
  let w = Math.max(170, x1 - x0), h = Math.max(150, y1 - y0);
  const cx = (x0 + x1) / 2;
  if (w / h > 1.7) h = w / 1.7;
  if (h / w > 1.25) w = h / 1.25;
  return [cx - w / 2, y1 - h, w, h];
}

// ---------------------------------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------------------------------
let cssDone = false;
function injectCSS() {
  if (cssDone || typeof document === 'undefined') return;
  cssDone = true;
  const s = document.createElement('style');
  s.textContent = `
.bf-svg{width:100%;height:100%;display:block;overflow:visible;-webkit-user-select:none;user-select:none}
.bf-svg .bf-l{stroke:var(--figure,#e9e4f2);stroke-linecap:round;fill:none}
.bf-svg .bf-far .bf-l{stroke:var(--figure-far,#8f8a9e)}
.bf-svg .bf-fill{fill:var(--figure,#e9e4f2)}
.bf-svg .bf-far .bf-fill{fill:var(--figure-far,#8f8a9e)}
.bf-svg .bf-hair{fill:var(--figure-hair,#a98bd6)}
.bf-svg .bf-torso{fill:var(--figure,#e9e4f2);stroke:var(--figure,#e9e4f2);stroke-width:1;stroke-linejoin:round}
.bf-svg .bf-prop{fill:var(--figure-prop,#6b6878)}
.bf-svg .bf-prop-l{stroke:var(--figure-prop,#6b6878);fill:none;stroke-linecap:round}
.bf-svg .bf-plate{fill:var(--surface-3,#2a2a35);stroke:var(--figure-prop,#6b6878);stroke-width:2.2}
.bf-svg .bf-kb{fill:var(--figure-prop,#6b6878);stroke:var(--surface-3,#2a2a35);stroke-width:1.5}
.bf-svg .bf-mat{fill:var(--surface-3,#2a2a35)}
.bf-svg .bf-band{stroke:var(--kind-cooldown,#5fc9d3);fill:none;stroke-width:2.6;stroke-linecap:round}
.bf-svg .bf-rope{stroke:var(--accent-2,#ff9e6d);fill:none;stroke-width:1.8;stroke-linecap:round;opacity:.9}
.bf-svg .bf-m{fill:none;stroke-linecap:round}
.bf-svg .bf-m1{stroke:var(--muscle-primary,#ff4f7e)}
.bf-svg .bf-m2{stroke:var(--muscle-secondary,#ffa3bd);opacity:.75}
.bf-svg .bf-glow{opacity:.28}
.bf-svg .bf-m2.bf-glow{opacity:.16}
.bf-svg .bf-ovp{animation:bf-pulse 1.8s ease-in-out infinite}
.bf-svg.bf-hide-m .bf-ov{display:none}
.bf-svg .bf-far .bf-ov{opacity:.55}
.bf-svg .bf-ground{stroke:var(--line,rgba(255,255,255,.08));stroke-width:1.5}
.bf-svg .bf-shadow{fill:#000;opacity:.3}
.bf-svg .bf-dbg{fill:#5ab0ff}
.bf-svg .bf-none{display:none}
.bf-svg .bf-m3{stroke:var(--muscle-secondary,#ffa3bd);opacity:.16}
.bf-svg.bf-athlete{--figure:#e4b593;--figure-far:#a9795c;--figure-hair:#3a2720}
.bf-svg.bf-athlete .bf-fill,.bf-svg.bf-athlete .bf-torso{stroke:rgba(20,10,10,.32);stroke-width:.6;stroke-linejoin:round}
.bf-svg.bf-athlete .bf-legwear,.bf-svg.bf-athlete .bf-legs{fill:#2c2e3d}
.bf-svg.bf-athlete .bf-far .bf-legwear{fill:#1d1e28}
.bf-svg.bf-athlete .bf-top{fill:#3fb8b0;stroke:rgba(0,0,0,.25);stroke-width:.6}
.bf-svg.bf-athlete .bf-shoe{fill:#f3f3f6}
.bf-svg.bf-athlete .bf-far .bf-shoe{fill:#a9a9b4}
.bf-svg.bf-athlete .bf-hair{stroke:none}
.bf-svg.bf-athlete .bf-l{stroke:var(--figure)}
.bf-svg.bf-anatomy{--figure:#454a63;--figure-far:#2f3346;--figure-hair:#5d6382}
.bf-svg.bf-anatomy .bf-fill,.bf-svg.bf-anatomy .bf-torso{stroke:#7a80a3;stroke-width:.7;stroke-linejoin:round}
.bf-svg.bf-anatomy .bf-far .bf-fill{stroke:#4c5170}
.bf-svg.bf-anatomy .bf-m3{opacity:.32;stroke:#c99aac}
@keyframes bf-pulse{0%,100%{opacity:.72}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.bf-svg .bf-ovp{animation:none}}`;
  document.head.appendChild(s);
}

function el(tag, attrs, parent) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const setLine = (e, a, b) => { e.setAttribute('x1', r1(a[0])); e.setAttribute('y1', r1(a[1])); e.setAttribute('x2', r1(b[0])); e.setAttribute('y2', r1(b[1])); };
const setC = (e, p) => { e.setAttribute('cx', r1(p[0])); e.setAttribute('cy', r1(p[1])); };
const handsOf = pr => (pr.hand === 1 || pr.hand === 2 ? [pr.hand] : [1, 2]);

function barbellCenter(J, pr) {
  if (pr.at === 'back') {
    const tg = norm(bezD(J.pelvis, J.torC, J.neck, 0.93));
    const back = [tg[1], -tg[0]];
    return add(bez(J.pelvis, J.torC, J.neck, 0.93), mul(back, 9.5));
  }
  return pr.hand === 2 ? J.hand2 : J.hand1;
}

let clipSeq = 0;
function build(C, svg) {
  const front = C.view === 'front';
  const L = {};
  const defs = el('defs', null, svg), clip = {};
  const clipFor = (key, g) => {
    const id = 'bfc' + (++clipSeq);
    const cp = el('clipPath', { id }, defs);
    clip[key] = el('path', null, cp);
    g.setAttribute('clip-path', `url(#${id})`);
  };
  L.ground = el('g', null, svg);
  const groundLine = el('line', { class: 'bf-ground' }, L.ground);
  const [bx, , bw] = C.box;
  setLine(groundLine, [bx - 20, 0], [bx + bw + 20, 0]);
  const shadow = el('ellipse', { class: 'bf-shadow', rx: 36, ry: 3, cy: 1 }, L.ground);
  L.back = el('g', null, svg);
  const seg = {}, ov = {};
  const limb = (key, parent) => {
    const base = key.slice(0, 2);
    seg[key] = el('path', { class: 'bf-fill' + (C.style === 'athlete' && (base === 'th' || base === 'sh') ? ' bf-legwear' : '') }, parent);
    if (base === 'fa') seg['hd' + key.slice(2)] = el('circle', { class: 'bf-fill', r: HAND_R }, parent);
    ov[key] = el('g', { class: 'bf-ov' }, parent);
    clipFor(key, ov[key]);
  };
  let torso, neck, head, hair, pony = null, legs = null, top = null;
  const body = () => {
    const g = el('g', null, svg);
    torso = el('path', { class: 'bf-torso' }, g);
    if (C.style === 'athlete') { legs = el('path', { class: 'bf-legs' }, g); top = el('path', { class: 'bf-top' }, g); }
    ov.tor = el('g', { class: 'bf-ov' }, g);
    clipFor('tor', ov.tor);
    neck = el('line', { class: 'bf-l', 'stroke-width': 5.6 }, g);
    if (!front && C.spec.hair !== false) pony = el('path', { class: 'bf-hair' }, g);
    head = el('circle', { class: 'bf-fill', r: HEAD_R }, g);
    if (C.spec.hair !== false) hair = el('path', { class: 'bf-hair' }, g);
  };
  const leg = (s, parent) => { limb('th' + s, parent); limb('sh' + s, parent); seg['ft' + s] = el('path', { class: 'bf-fill' + (C.style === 'athlete' ? ' bf-shoe' : '') }, parent); };
  const arm = (s, parent) => { limb('ua' + s, parent); limb('fa' + s, parent); };
  if (front) {
    const legs = el('g', null, svg); leg(1, legs); leg(2, legs);
    body();
    L.mid = el('g', null, svg);
    const arms = el('g', null, svg); arm(1, arms); arm(2, arms);
  } else {
    const far = el('g', { class: 'bf-far' }, svg); arm(2, far); leg(2, far);
    L.mid = el('g', null, svg);
    body();
    const near = el('g', null, svg); leg(1, near); arm(1, near);
  }
  L.front = el('g', null, svg);
  const ups = buildProps(C, L);
  return { seg, ov, clip, torso, legs, top, neck, head, hair, pony, shadow, ups, strips: [], dbg: null, L };
}

function buildProps(C, L) {
  const ups = [];
  const front = C.view === 'front';
  for (const pr of C.props) {
    const x = pr.x ?? 0;
    switch (pr.type) {
      case 'bench': {
        const h = pr.h ?? 38, w = pr.w ?? 90, g = el('g', { class: 'bf-prop' }, L.back);
        el('rect', { x, y: -h - 8, width: w, height: 9, rx: 4 }, g);
        el('rect', { x: x + 8, y: -h, width: 5, height: h }, g);
        el('rect', { x: x + w - 13, y: -h, width: 5, height: h }, g);
        break;
      }
      case 'box': {
        const h = pr.h ?? 36, w = pr.w ?? 50;
        el('rect', { x, y: -h, width: w, height: h, rx: 4, class: 'bf-plate' }, L.back);
        break;
      }
      case 'wall': { const top = Math.max(-260, C.box[1]); el('rect', { x: x - 10, y: top, width: 10, height: -top, class: 'bf-prop', opacity: 0.55 }, L.back); break; }
      case 'mat': el('rect', { x, y: -2.5, width: pr.w ?? 120, height: 3, rx: 1.5, class: 'bf-mat' }, L.back); break;
      case 'bar': {
        const g = el('g', null, L.back);
        el('line', { x1: pr.x1, y1: pr.y, x2: pr.x1, y2: 0, class: 'bf-prop-l', 'stroke-width': 3, opacity: 0.45 }, g);
        el('line', { x1: pr.x2, y1: pr.y, x2: pr.x2, y2: 0, class: 'bf-prop-l', 'stroke-width': 3, opacity: 0.45 }, g);
        el('line', { x1: pr.x1, y1: pr.y, x2: pr.x2, y2: pr.y, class: 'bf-prop-l', 'stroke-width': 4.5 }, g);
        break;
      }
      case 'anchor': el('circle', { cx: pr.x, cy: pr.y, r: 3.5, class: 'bf-prop' }, L.back); break;
      case 'dumbbell': {
        const orient = pr.orient || (front ? 'bar' : 'end');
        for (const s of handsOf(pr)) {
          const g = el('g', null, !front && s === 2 ? L.mid : L.front);
          if (orient === 'end') {
            const a = el('circle', { r: 7, class: 'bf-plate' }, g), b = el('circle', { r: 2.4, class: 'bf-prop' }, g);
            ups.push(J => { setC(a, J['hand' + s]); setC(b, J['hand' + s]); });
          } else {
            const h = el('line', { class: 'bf-prop-l', 'stroke-width': 3.2 }, g);
            const p1 = el('rect', { width: 5, height: 13, rx: 1.6, class: 'bf-plate' }, g);
            const p2 = el('rect', { width: 5, height: 13, rx: 1.6, class: 'bf-plate' }, g);
            ups.push(J => {
              const c = J['hand' + s];
              setLine(h, [c[0] - 9, c[1]], [c[0] + 9, c[1]]);
              p1.setAttribute('x', r1(c[0] - 13)); p1.setAttribute('y', r1(c[1] - 6.5));
              p2.setAttribute('x', r1(c[0] + 8)); p2.setAttribute('y', r1(c[1] - 6.5));
            });
          }
        }
        break;
      }
      case 'kettlebell': {
        const hs = handsOf(pr), both = pr.hand === 'both' || pr.hand == null;
        const list = both ? [0] : hs;
        for (const s of list) {
          const g = el('g', null, L.front);
          const ring = el('circle', { r: 5, class: 'bf-prop-l', 'stroke-width': 2.6 }, g);
          const bell = el('circle', { r: 10, class: 'bf-kb' }, g);
          ups.push(J => {
            const hand = s ? J['hand' + s] : (front ? lerp2(J.hand1, J.hand2, 0.5) : J.hand1);
            const el2 = s ? J['elbow' + s] : (front ? lerp2(J.elbow1, J.elbow2, 0.5) : J.elbow1);
            const d = pr.hang === 'arm' ? norm(sub(hand, el2)) : [0, 1];
            setC(ring, add(hand, mul(d, 2))); setC(bell, add(hand, mul(d, 13)));
          });
        }
        break;
      }
      case 'barbell': {
        if (front) {
          const g = el('g', null, pr.at === 'back' ? L.back : L.front);
          const bar = el('line', { class: 'bf-prop-l', 'stroke-width': 3.5 }, g);
          const pl = [0, 1, 2, 3].map(() => el('rect', { width: 7, height: 38, rx: 2, class: 'bf-plate' }, g));
          ups.push(J => {
            const c = pr.at === 'back' ? [J.neck[0], J.shoulder1[1] - 2] : lerp2(J.hand1, J.hand2, 0.5);
            setLine(bar, [c[0] - 76, c[1]], [c[0] + 76, c[1]]);
            [-66, -58, 51, 59].forEach((dx, i) => { pl[i].setAttribute('x', r1(c[0] + dx)); pl[i].setAttribute('y', r1(c[1] - (i % 3 ? 15 : 19))); pl[i].setAttribute('height', i % 3 ? 30 : 38); });
          });
        } else {
          const layer = (pr.layer || (pr.at === 'back' ? 'back' : 'front')) === 'back' ? L.mid : L.front;
          const g = el('g', null, layer);
          const plate = el('circle', { r: 20, class: 'bf-plate' }, g), hub = el('circle', { r: 3.5, class: 'bf-prop' }, g);
          ups.push(J => { const c = barbellCenter(J, pr); setC(plate, c); setC(hub, c); });
        }
        break;
      }
      case 'band': {
        const tos = Array.isArray(pr.to) ? pr.to : [pr.to || 'hand1'];
        if (Array.isArray(pr.from)) el('circle', { cx: pr.from[0], cy: pr.from[1], r: 3.5, class: 'bf-prop' }, L.back);
        for (const to of tos) {
          const ln = el('line', { class: 'bf-band' }, L.front);
          ups.push(J => setLine(ln, Array.isArray(pr.from) ? pr.from : J[pr.from], J[to]));
        }
        break;
      }
      case 'rope': {
        const path = el('path', { class: 'bf-rope' }, L.front);
        ups.push((J, t) => {
          const h = lerp2(J.hand1, J.hand2, 0.5);
          const ang = -360 * ((t / C.cycle) - (pr.phase ?? 0));
          let q = add(h, mul(dirv(ang), pr.r ?? 98));
          if (q[1] > 0.5) q = [q[0], 0.5];
          const d = norm(sub(q, h)), n = [-d[1], d[0]];
          const c1 = add(q, mul(n, 7)), c2 = sub(q, mul(n, 7));
          path.setAttribute('d', `M${pp(h)}C${pp(add(h, mul(sub(c1, h), 1.25)))} ${pp(add(h, mul(sub(c2, h), 1.25)))} ${pp(h)}`);
        });
        break;
      }
    }
  }
  return ups;
}

// Smooth closed outline through points (midpoint quadratic smoothing).
function smoothClosed(pts) {
  const n = pts.length, mid = i => lerp2(pts[i % n], pts[(i + 1) % n], 0.5);
  let d = 'M' + pp(mid(0));
  for (let i = 1; i <= n; i++) d += 'Q' + pp(pts[i % n]) + ' ' + pp(mid(i));
  return d + 'Z';
}

function torsoPath(J, view) {
  const prof = TORSO_PROFILE[view];
  const Lp = [], Rp = [];
  for (let i = 0; i <= 14; i++) {
    const s = i / 14;
    const pt = bez(J.pelvis, J.torC, J.neck, s), tg = norm(bezD(J.pelvis, J.torC, J.neck, s));
    const n = [-tg[1], tg[0]], [f, b] = halfAt(prof, s, view);
    Lp.push(add(pt, mul(n, f))); Rp.push(sub(pt, mul(n, b)));
  }
  // round the hip/seat end a little below the pelvis point
  const t0 = norm(bezD(J.pelvis, J.torC, J.neck, 0)), [f0, b0] = halfAt(prof, 0, view);
  const seat = sub(J.pelvis, mul(t0, view === 'front' ? 2.5 : Math.min(f0, b0) * 0.55));
  return smoothClosed([...Lp, ...Rp.reverse(), add(seat, mul([-t0[1], t0[0]], (f0 - b0) / 2))]);
}

// Part of the torso between s0..s1 (clothing). seat = include the rounded seat below the pelvis.
function torsoSlice(J, view, s0, s1, seat) {
  const prof = TORSO_PROFILE[view], Lp = [], Rp = [], N = 8;
  for (let i = 0; i <= N; i++) {
    const s = s0 + (s1 - s0) * i / N;
    const pt = bez(J.pelvis, J.torC, J.neck, s), tg = norm(bezD(J.pelvis, J.torC, J.neck, s));
    const n = [-tg[1], tg[0]], [f, b] = halfAt(prof, s, view);
    Lp.push(add(pt, mul(n, f + 0.15))); Rp.push(sub(pt, mul(n, b + 0.15)));
  }
  const pts = [...Lp, ...Rp.reverse()];
  if (seat) {
    const t0 = norm(bezD(J.pelvis, J.torC, J.neck, 0)), [f0, b0] = halfAt(prof, 0, view);
    pts.push(add(sub(J.pelvis, mul(t0, view === 'front' ? 2.5 : Math.min(f0, b0) * 0.55)), mul([-t0[1], t0[0]], (f0 - b0) / 2)));
  }
  let d = 'M' + pp(pts[0]);
  for (let i = 1; i < pts.length; i++) d += 'L' + pp(pts[i]);
  return d + 'Z';
}

// Tapered limb outline from A to B with rounded ends. +n = anatomical front in side view.
function limbPath(A, B, prof, view) {
  const v = sub(B, A), len = Math.hypot(v[0], v[1]) || 0.001, d = [v[0] / len, v[1] / len], n = [d[1], -d[0]];
  const F = [], K = [], N = 6;
  for (let i = 0; i <= N; i++) {
    const s = i / N, c = add(A, mul(v, s)), [f, b] = halfAt(prof, s, view);
    F.push(add(c, mul(n, f))); K.push(sub(c, mul(n, b)));
  }
  const [fa, ba] = halfAt(prof, 0, view), [fb, bb] = halfAt(prof, 1, view);
  const capB = add(add(B, mul(d, (fb + bb) / 2)), mul(n, (fb - bb) / 2));
  const capA = add(sub(A, mul(d, (fa + ba) / 2)), mul(n, (fa - ba) / 2));
  return smoothClosed([...F, capB, ...K.reverse(), capA]);
}

// Hair cap (crescent over the top/back of the head).
function hairPath(J, view) {
  const H = J.head, a = J.headA, R = HEAD_R + 0.9, P = [];
  if (view === 'front') {
    for (let k = -112; k <= 112; k += 16) P.push(add(H, mul(dirv(a + k), R)));
    const c = sub(H, mul(dirv(a), 1.6));
    for (let k = 96; k >= -96; k -= 16) P.push(add(c, mul(dirv(a + k), HEAD_R - 1.5)));
  } else {
    for (let k = -58; k <= 168; k += 14) P.push(add(H, mul(dirv(a + k), R)));
    const c = sub(add(H, mul(dirv(a - 90), 3)), mul(dirv(a), 0.8));
    for (let k = 150; k >= -48; k -= 18) P.push(add(c, mul(dirv(a + k), HEAD_R - 2.4)));
  }
  return smoothClosed(P);
}

function segEnds(J, key) {
  const [a, b] = SEG_ENDS[key.slice(0, 2)];
  const s = key.slice(2);
  return [J[a + s], J[b + s]];
}

function stripGeom(J, view, st) {
  if (st.seg === 'tor') {
    const prof = TORSO_PROFILE[view];
    const pts = [st.t0, (st.t0 + st.t1) / 2, st.t1].map(s => {
      const pt = bez(J.pelvis, J.torC, J.neck, s), tg = norm(bezD(J.pelvis, J.torC, J.neck, s));
      const [f, b] = halfAt(prof, clamp01(s), view);
      const o = st.mode === 'f' ? st.off * f : st.mode === 'b' ? -st.off * b : st.mode === 'l' ? st.off * st.sign * f : (f - b) / 2;
      return add(pt, mul([-tg[1], tg[0]], o));
    });
    const c = sub(mul(pts[1], 2), mul(add(pts[0], pts[2]), 0.5));
    return [`M${pp(pts[0])}Q${pp(c)} ${pp(pts[2])}`, st.w * widthAt(prof, clamp01((st.t0 + st.t1) / 2), view)];
  }
  const [A, B] = segEnds(J, st.key);
  const d = norm(sub(B, A));
  let n = [d[1], -d[0]], k = 0;
  if (st.mode === 'f') k = st.off;
  else if (st.mode === 'b') k = -st.off;
  else if (st.mode === 'o' || st.mode === 'i') {
    const mid = lerp2(A, B, 0.5);
    if ((mid[0] - J.pelvis[0]) * n[0] < 0) n = mul(n, -1);
    k = st.mode === 'o' ? st.off : -st.off;
  }
  const sm = clamp01((st.t0 + st.t1) / 2), [hf, hb] = halfAt(LIMB_PROFILE[st.seg], sm, view);
  const W = hf + hb;
  const o = mul(n, k === 0 ? (view === 'side' && st.mode === 'm' ? (hf - hb) / 2 : 0) : k > 0 ? k * hf : k * hb);
  return [`M${pp(add(lerp2(A, B, st.t0), o))}L${pp(add(lerp2(A, B, st.t1), o))}`, st.w * W];
}

function buildStrips(fig, primary, secondary) {
  const { parts, C } = fig;
  for (const g of Object.values(parts.ov)) g.textContent = '';
  parts.strips = [];
  const table = STRIPS[C.view];
  const add1 = (muscles, lvl) => {
    for (const m of muscles || []) for (const [seg, t0, t1, mode, off, w] of table[m] || []) {
      const insts = seg === 'tor'
        ? (mode === 'l' ? [{ key: 'tor', sign: -1 }, { key: 'tor', sign: 1 }] : [{ key: 'tor', sign: 1 }])
        : [{ key: seg + '1' }, { key: seg + '2' }];
      for (const inst of insts) {
        const g = parts.ov[inst.key];
        if (!g) continue;
        const glow = el('path', { class: `bf-m bf-m${lvl} bf-glow` + (lvl === 3 ? ' bf-none' : '') }, g);
        const core = el('path', { class: `bf-m bf-m${lvl}${lvl === 1 ? ' bf-ovp' : ''}` }, g);
        parts.strips.push({ seg, t0, t1, mode, off, w, ...inst, glow, core });
      }
    }
  };
  const prim = new Set(primary || []);
  if (C.style === 'anatomy') {
    const sec = new Set(secondary || []);
    add1(Object.keys(table).filter(m => !prim.has(m) && !sec.has(m)), 3);
  }
  add1([...(secondary || [])].filter(m => !prim.has(m)), 2);
  add1([...prim], 1);
}

function draw(fig, t) {
  const { C, parts: P } = fig;
  const J = evaluate(C, t);
  fig.lastJ = J;
  for (const k in P.seg) {
    if (k.startsWith('hd')) { setC(P.seg[k], J['hand' + k.slice(2)]); continue; }
    const base = k.slice(0, 2), sd = k.slice(2);
    const [a, b] = base === 'ft' ? [J['heel' + sd], J['toe' + sd]] : segEnds(J, k);
    const d = limbPath(a, b, LIMB_PROFILE[base], C.view);
    P.seg[k].setAttribute('d', d);
    if (P.clip[k]) P.clip[k].setAttribute('d', d);
  }
  const td = torsoPath(J, C.view);
  P.torso.setAttribute('d', td); P.clip.tor.setAttribute('d', td);
  if (P.legs) { P.legs.setAttribute('d', torsoSlice(J, C.view, 0, 0.27, true)); P.top.setAttribute('d', torsoSlice(J, C.view, 0.55, 0.87)); }
  setLine(P.neck, sub(J.neck, mul(dirv(J.headA), 2)), add(J.neck, mul(dirv(J.headA), NECK + 3)));
  setC(P.head, J.head);
  if (P.hair) P.hair.setAttribute('d', hairPath(J, C.view));
  if (P.pony) {
    const a = J.headA, att = add(J.head, mul(dirv(a + 58), HEAD_R * 0.85));
    const sway = Math.sin(t / 260) * 7;
    // hang from the back of the head, pulled down by gravity (never flips up when the head tucks)
    let td = norm(add(mul(dirv(a + 90 + sway), 0.65), [0, 1]));
    let tip = add(att, mul(td, 21));
    if (tip[1] > -1.5) { tip = [tip[0], -1.5]; td = norm(sub(tip, att)); }
    const n = [td[1], -td[0]], mid = add(att, mul(td, 8));
    P.pony.setAttribute('d', `M${pp(add(att, mul(n, 3.2)))}Q${pp(add(mid, mul(n, 4.6)))} ${pp(tip)}Q${pp(sub(mid, mul(n, 4.6)))} ${pp(sub(att, mul(n, 3.2)))}Z`);
  }
  for (const st of P.strips) {
    const [d, w] = stripGeom(J, C.view, st);
    st.glow.setAttribute('d', d); st.glow.setAttribute('stroke-width', r1(w * 1.7));
    st.core.setAttribute('d', d); st.core.setAttribute('stroke-width', r1(w));
  }
  for (const u of P.ups) u(J, t);
  const sx = C.view === 'front' ? J.pelvis[0] : (J.ankle1[0] + J.ankle2[0] + J.pelvis[0]) / 3;
  P.shadow.setAttribute('cx', r1(sx));
  P.shadow.setAttribute('rx', r1(Math.max(14, 38 - J.air * 0.35)));
  if (P.dbg) for (const [k, c] of P.dbg) setC(c, J[k]);
}

// ---------------------------------------------------------------------------------------------------
// Shared clock + visibility
// ---------------------------------------------------------------------------------------------------
const active = new Set();
let raf = 0, last = 0;
function tick(now) {
  const dt = last ? Math.min(64, now - last) : 16;
  last = now;
  for (const f of active) { f.t += dt * f.speed; draw(f, f.t); }
  if (active.size) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
}
function sync(f) {
  if (f.playing && f.visible && !f.dead) { active.add(f); if (!raf && typeof requestAnimationFrame !== 'undefined') raf = requestAnimationFrame(tick); }
  else active.delete(f);
}
const figs = new WeakMap();
const io = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(entries => { for (const e of entries) { const f = figs.get(e.target); if (f) { f.visible = e.isIntersecting; sync(f); } } }, { rootMargin: '80px' })
  : null;

// ---------------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------------
// Raw sampling for other renderers (3D): solved 2D joints + the frame data being blended.
export function compileSpec(spec) { return compile(spec); }
export function sampleSpec(spec, t) {
  const C = compile(spec);
  const { A, B, u } = segAt(C, t);
  return { C, J: solve(C.view, A, B, u, lagged(C, t)), A, B, u, t };
}
export { LEN as SEG_LEN };

let defaultStyle = 'silhouette';
export const FIGURE_STYLES = ['silhouette', 'athlete', 'anatomy'];
export function setFigureStyle(s) { if (FIGURE_STYLES.includes(s)) defaultStyle = s; }
export function hasAnimation(exId) { return !!ANIMS[exId]; }
export function getAnimationSpec(exId) { return ANIMS[exId] || null; }

export function createFigure(container, exId, opts = {}) {
  return createFigureFromSpec(container, ANIMS[exId] || IDLE, opts);
}

export function createFigureFromSpec(container, spec, opts = {}) {
  injectCSS();
  const C = compile(spec);
  C.style = opts.style || defaultStyle;
  const svg = el('svg', { class: 'bf-svg bf-' + C.style, viewBox: C.box.map(r1).join(' '), preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' });
  const parts = build(C, svg);
  const autoplay = opts.autoplay !== false;
  const fig = { C, svg, parts, t: autoplay ? 0 : C.posterT, speed: opts.speed ?? 1, playing: autoplay, visible: !io, dead: false };
  if (opts.debug) {
    const g = el('g', null, svg);
    parts.dbg = Object.keys(evaluate(C, 0)).filter(k => Array.isArray(evaluate(C, 0)[k]) && k !== 'torC').map(k => [k, el('circle', { r: 1.8, class: 'bf-dbg' }, g)]);
  }
  buildStrips(fig, opts.primary, opts.secondary);
  if (opts.showMuscles === false) svg.classList.add('bf-hide-m');
  container.appendChild(svg);
  draw(fig, fig.t);
  figs.set(svg, fig);
  if (io) io.observe(svg);
  sync(fig);
  const redraw = () => { if (!active.has(fig)) draw(fig, fig.t); };
  return {
    el: svg,
    play() { fig.playing = true; sync(fig); },
    pause() { fig.playing = false; sync(fig); },
    get playing() { return fig.playing; },
    setMuscles({ primary, secondary } = {}) { buildStrips(fig, primary, secondary); redraw(); },
    setShowMuscles(on) { svg.classList.toggle('bf-hide-m', !on); },
    setSpeed(n) { fig.speed = n; },
    seek(ms) { fig.t = ms; draw(fig, fig.t); },
    get time() { return fig.t; },
    get duration() { return C.cycle; },
    destroy() { fig.dead = true; sync(fig); if (io) io.unobserve(svg); svg.remove(); },
  };
}
