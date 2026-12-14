// Owned by Animator A — keyframes for warm-up + cool-down exercises. See js/anim/figure.js header for format.
import { POSES, P, swap, LEN } from './poses.js';

// ---- local helpers ---------------------------------------------------------------------------------
// Blend two poses (numeric keys present in either; missing keys count as the other pose's value).
const mix = (a, b, u = 0.5) => {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? b[k], y = b[k] ?? a[k];
    o[k] = x + (y - x) * u;
  }
  return o;
};
const SIDED3 = /^(ko|eo|gr)([12])$/;
const other = d => (d === '1' ? '2' : '1');
// Side-view mirror (near ↔ far): swap limb keys incl. 3D-only ones, negate twist / head turn.
const swap2 = p => {
  const o = {};
  for (const [k, v] of Object.entries(swap(p))) {
    if (SIDED3.test(k)) continue;
    o[k] = k === 'tw' || k === 'hy' ? -v : v;
  }
  for (const k in p) { const e = SIDED3.exec(k); if (e) o[e[1] + other(e[2])] = p[k]; }
  return o;
};
// Front-view mirror: swap screen-left/right limbs AND negate their angles (tor tilts mirror around 180).
const fmirror = p => {
  const o = {};
  for (const k in p) {
    const m = /^(L_)?(th|sh|ft|ua|fa)([12])$/.exec(k), e = SIDED3.exec(k);
    if (m) o[(m[1] || '') + m[2] + other(m[3])] = m[1] ? p[k] : -p[k];
    else if (e) o[e[1] + other(e[2])] = p[k];
    else if (k === 'tor') o[k] = 360 - p[k];
    else if (k === 'tw' || k === 'hy') o[k] = -p[k];
    else o[k] = p[k];
  }
  return o;
};
// Front-view mirror of an IK map (targets swap sides, x negated, body points swap 1 ↔ 2).
const fmirrorIK = ik => {
  const o = {};
  for (const k in ik) {
    const t = ik[k], nk = k.slice(0, -1) + other(k.slice(-1));
    if (Array.isArray(t)) o[nk] = [-t[0], ...t.slice(1)];
    else if (t) o[nk] = { ...t, x: -(t.x || 0), at: t.at && /[12]$/.test(t.at) ? t.at.slice(0, -1) + other(t.at.slice(-1)) : t.at };
    else o[nk] = t;
  }
  return o;
};
const MAT = { type: 'mat', x: -70, w: 200 };
const RAD = Math.PI / 180;
// Side-view FK helper: ankle position for a leg hanging from `hip` with thigh/shin angles (→ IK foot targets).
const ankle = (hip, th, sh) => [hip[0] + LEN.th * Math.sin(th * RAD) + LEN.sh * Math.sin(sh * RAD), hip[1] + LEN.th * Math.cos(th * RAD) + LEN.sh * Math.cos(sh * RAD)];
// Ankle height that puts the toe on the floor for a given foot angle (ft 90 = flat → -4; ft 70 = on the ball).
const ballY = ft => Math.min(-4, -3.8 - LEN.ft * Math.cos(ft * RAD));
const r = n => Math.round(n * 10) / 10;
const pt = (x, y) => [r(x), r(y)];
const dv = a => [Math.sin(a * RAD), Math.cos(a * RAD)];
const ang = (x, y) => Math.atan2(x, y) / RAD;
// Side-view shoulder position (world) for a straight-spine pose whose toe1 is planted at (toeX, floor).
const shoulderOnToe = (p, toeX) => {
  const th = p.th1 ?? p.th ?? 0, sh = p.sh1 ?? p.sh ?? 0, ft = p.ft1 ?? p.ft ?? 90;
  const ank = ankle([0, 0], th, sh), toe = [ank[0] + LEN.ft * dv(ft)[0], ank[1] + LEN.ft * dv(ft)[1]];
  const heelY = ank[1] - 3 * dv(ft)[1];
  const low = Math.max(toe[1], heelY);
  const pel = [toeX - toe[0], -3.8 - low];
  const s = dv(p.tor ?? 180);
  return [pel[0] + s[0] * LEN.tor * 0.9, pel[1] + s[1] * LEN.tor * 0.9];
};
// Floor point an arm of length `reach` can touch from shoulder `sh` (in front of it).
const handFloor = (sh, reach = 53.5, dx = 0) => pt(sh[0] + dx + Math.sqrt(Math.max(0, reach * reach - (sh[1] + 4.5) ** 2)), -4.5);
// Front-view leg that reaches `foot` from `hip` (straight leg, foreshortened toward camera if short).
const fleg = (s, hip, foot) => {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1], L = Math.min(1, Math.hypot(dx, dy) / (LEN.th + LEN.sh));
  return { ['th' + s]: r(ang(dx, dy)), ['sh' + s]: r(ang(dx, dy)), ['L_th' + s]: r(L * 1000) / 1000, ['L_sh' + s]: r(L * 1000) / 1000 };
};
const FRONT_FOOT_Y = -6.4; // front view: ankle height with the default turned-out foot resting on the floor
// Side view: offset from the head centre to the back of the skull for a pose (hands behind the head).
const headBack = (p, back = 9, up = 2) => {
  const td = dv(p.tor ?? 180), N = [td[0] * LEN.tor, td[1] * LEN.tor], bn = [td[1], -td[0]], b2 = (p.bend ?? 0) * 2;
  const tan = [N[0] * 0.5 - bn[0] * b2, N[1] * 0.5 - bn[1] * b2];
  const h = dv(ang(tan[0], tan[1]) - (p.hd ?? 0)), bk = [h[1], -h[0]];
  return { x: r(bk[0] * back + h[0] * up), y: r(bk[1] * back + h[1] * up) };
};
const behindHead = (p, d = 4) => { const o = headBack(p); return { hand1: { at: 'head', ...o, d }, hand2: { at: 'head', ...o, d } }; };
// Side view: hands on the iliac crests (body-attached, elbows flared).
const HIPS_IK = { hand1: { at: 'pelvis', x: 2, y: -9, d: 15 }, hand2: { at: 'pelvis', x: 2, y: -9, d: 15 } };
const HIPS_FK = { ua1: -28, fa1: 78, ua2: -24, fa2: 74, eo: 40, gr: 0.2 };

// ---- warm-up · cardio ---------------------------------------------------------------------------------
// In-place cardio: pelvis is pinned (so the body can bob/hop exactly), feet are IK targets (no sliding).
const RUN_ARMS = { ua1: 32, fa1: 118, ua2: -38, fa2: 48, gr: 0.55 };
const BALL = ballY(78); // stance foot on the ball of the foot (ft 78)

// march: heel peels first, knee drives up, foot comes down under the hip (no scuffing), 1 cm pelvis bob
const MARCH_UP = { ua1: -30, fa1: 30, ua2: 36, fa2: 112, ft1: 72, ft2: 90, tw: -4, gr: 0.45 };
const MARCH_DN = { ...mix(MARCH_UP, swap2(MARCH_UP)), ft1: 90, ft2: 90, sh1: -2, sh2: -2 };
const MARCH_KNEE = pt(...ankle([0, -89.6], 82, -6));
const MARCH_LIFT = { ...mix(MARCH_DN, MARCH_UP, 0.25), ft1: 70 }, MARCH_PRE = { ...mix(MARCH_UP, MARCH_DN, 0.75), ft1: 82 };
const marchSide = (A, B) => [
  { t: 90, ease: 'in', pin: ['pelvis', 0, -89.1], p: A(MARCH_LIFT), ik: B({ foot1: [4, -12], foot2: [0, -4] }) },
  { t: 190, ease: 'out', hold: 40, pin: ['pelvis', 0, -89.6], p: A(MARCH_UP), ik: B({ foot1: MARCH_KNEE, foot2: [0, -4] }) },
  { t: 170, ease: 'in', pin: ['pelvis', 0, -89.2], p: A(MARCH_PRE), ik: B({ foot1: [3, -12], foot2: [0, -4] }) },
  { t: 90, ease: 'out', pin: ['pelvis', 0, -88.7], p: A(MARCH_DN), ik: { foot1: [0, -4], foot2: [0, -4] } },
];

const JOG_A = { tor: 176, ft1: 80, ft2: 38, ...RUN_ARMS, tw: -5 };
const JOG_M = { ...mix(JOG_A, swap2(JOG_A)), ft1: 50, ft2: 64 };
const JOG_LIFT = pt(...ankle([0, -90.2], 30, -72));

const HK_A = { tor: 179, ft1: 66, ft2: 70, sh2: -2, ua1: -44, fa1: 44, ua2: 52, fa2: 146, gr: 0.6, tw: -5 };
const HK_B = { tor: 179, ft1: 80, ft2: 58, gr: 0.6, ...mix({ ua1: -44, fa1: 44, ua2: 52, fa2: 146 }, { ua2: -44, fa2: 44, ua1: 52, fa1: 146 }) };
const HK_UP = pt(...ankle([0, -91.8], 86, -12)), HK_LIFT = pt(...ankle([0, -89.8], 30, -40));

// butt kicks: thigh stays near vertical, heel flicks up to the glute fast, drops a little slower
const BK_ARMS = [0, 1, 2, 3, 4, 5].map(i => mix(RUN_ARMS, swap(RUN_ARMS), [0, 1 / 3, 2 / 3, 1, 2 / 3, 1 / 3][i]));
const BK_T = pt(...ankle([0, -90.8], 10, -152)), BK_MD = pt(...ankle([0, -91.3], 6, -80)), BK_G = [0, BALL];

// skaters (front view): bound sideways, land in a single-leg squat with the chest hinged forward, the
// trailing leg sweeps BEHIND the stance leg (negative depth), opposite arm swings across in front.
const SK_LAND = {
  tor: 183, L_tor: 0.86, tw: -12,
  th1: -4, L_th1: 0.8, sh1: 5, L_sh1: -0.97,
  th2: -18, L_th2: -0.85, sh2: -36, L_sh2: -0.78, ft2: 10, L_ft2: 0.6,
  ua1: -15, L_ua1: -0.8, fa1: -10, L_fa1: -0.8, ua2: -25, L_ua2: 0.75, fa2: -50, L_fa2: 0.8, gr: 0.5,
};
const SK_ABS = { ...SK_LAND, tor: 184, L_tor: 0.78, tw: -15, L_th1: 0.72, L_sh1: -0.95, ua2: -30, fa2: -58 };
const SK_PUSH = { ...SK_LAND, tor: 182, L_tor: 0.88, tw: -6, L_th1: 0.9, L_sh1: -0.99, th2: -5, L_th2: -0.95, sh2: -12, L_sh2: -0.9, ua2: -10, fa2: -20, L_ua2: 0.9, L_fa2: 0.9, ua1: -10, fa1: -8 };
const SK_M = { tor: 180, L_tor: 0.92, tw: 0, th1: -6, L_th1: 0.86, sh1: 0, L_sh1: -0.95, th2: 6, L_th2: 0.86, sh2: 0, L_sh2: -0.95, ft2: 70, L_ft2: 0.55, ua1: -8, fa1: -10, ua2: 8, fa2: 10, gr: 0.5 };

// shadow boxing (front view): staggered stance (her left foot forward), tight fists at the cheekbones,
// jab straight out toward the camera from its own shoulder, cross rotates the chest (tw) into the punch.
const STANCE = { th1: -9, sh1: -5, L_th1: 0.99, L_sh1: -0.95, th2: 9, sh2: 5, L_th2: 0.93, L_sh2: 0.995 };
const GUARD = { ...STANCE, tw: -15, gr: 1, ua1: 12, fa1: 176, L_ua1: 0.8, ua2: -12, fa2: -176, L_ua2: 0.8 };
const GUARD_DN = { ...GUARD, L_th1: 0.975, L_th2: 0.91 };
const JAB = { ...GUARD, tw: -24, ua2: -142, fa2: -142, L_ua2: 0.3, L_fa2: 0.3 };            // her left (screen-right)
const CROSS = { ...GUARD, tw: 25, tor: 178, ko1: -15, ua1: 142, fa1: 142, L_ua1: 0.3, L_fa1: 0.3, L_th2: 0.9 }; // her right

// mountain climbers: shoulders pinned over planted hands, feet IK; knee drives under the chest, hips stay level
const MC_A = { tor: 106, ft1: 40, ft2: 25, ua: 0, fa: 0 };
const MC_M = { tor: 103.5, ft1: 50, ft2: 50, ua: 0, fa: 0 };
const MC_BACK = [-3, -15], MC_KNEE = [60, -10], MC_M1 = [14, -24], MC_M2 = [38, -26];

// ---- warm-up · mobility --------------------------------------------------------------------------------
// arm circles: 3 forward circles growing 10° → 24°, then 3 backward circles shrinking again. Depth only
// toward the front (a signed depth can't cross the body plane smoothly), so the back half stays in plane.
const ARM_CIRCLES = (() => {
  const fr = [];
  const key = (a, rad) => {
    const e = 90 + rad * Math.sin(a * RAD), L = r(Math.cos(rad * Math.max(0, Math.cos(a * RAD)) * RAD) * 1000) / 1000;
    return { t: Math.round(125 + 25 * (rad - 10) / 14), ease: 'linear', p: { ua: r(e), fa: r(e + 2), L_ua: L, L_fa: L, gr: 0.15 } };
  };
  for (let k = 0; k <= 24; k++) fr.push(key(90 - k * 45, 10 + 14 * k / 24));
  for (let k = 1; k <= 23; k++) fr.push(key(90 + k * 45, 24 - 14 * k / 24));
  fr[0].hold = 150; fr[24].hold = 150;
  return fr;
})();

// arm swings (front view): open wide ↔ hug at chest height, sweeping round the FRONT (arms point at the
// camera mid-swing), alternating which arm is on top so the forearms never pass through each other.
const AS_OPEN = { ua: 95, fa: 100, gr: 0.3 };
const AS_PA = { ua1: -92, ua2: 92, fa1: -95, fa2: 95, L_ua: 0.12, L_fa: 0.15, gr: 0.3 };
const AS_PB = { ua1: 92, ua2: -92, fa1: 95, fa2: -95, L_ua: 0.12, L_fa: 0.15, gr: 0.3 };
const AS_HUG = { ua1: 97, fa1: 100, L_ua1: 0.5, L_fa1: 0.85, ua2: -85, fa2: -82, L_ua2: 0.58, L_fa2: 0.9, L_tor: 0.985, gr: 0.3 };
const armSwing = hug => [
  { t: 300, ease: 'in', p: AS_PA },
  { t: 40, ease: 'linear', p: AS_PB },
  { t: 260, ease: 'out', hold: 60, p: hug },
  { t: 260, ease: 'in', p: AS_PB },
  { t: 40, ease: 'linear', p: AS_PA },
  { t: 200, ease: 'out', hold: 60, p: AS_OPEN },
];

// inchworm: hinge (flat back) → fold → hands walk out → plank → walk back → roll up vertebra by vertebra
const INCH_TOE = 14;
const INCH_FOLD = { tor: 22, bend: 5, hd: 24, th: 12, sh: 2, ft: 90 };
const INCH_PLANK = { tor: 107, bend: 0, hd: 2, th: -72, sh: -72, ft: 20 };
const inchBody = u => {
  const b = { ...mix(INCH_FOLD, INCH_PLANK, u), hd: u ? r(2 + 8 * (1 - u)) : INCH_FOLD.hd };
  // a straight blend makes the mid-walk body too tall for the arms: tip the chest down until the
  // shoulders sit low enough for the hands to reach the floor
  if (u > 0 && u < 1) while (b.tor > 30 && shoulderOnToe(b, INCH_TOE)[1] < -47) b.tor -= 1;
  return b;
};
const inchHand = u => { const s = shoulderOnToe(inchBody(u), INCH_TOE); return u ? pt(s[0] + 2 + 14 * (1 - u), -4.5) : handFloor(s, 50.5); };
const INCH = (() => {
  const fr = [];
  const stand = { ua1: 4, fa1: 10, ua2: 2, fa2: 8 };
  fr.push({ t: 600, ease: 'out', hold: 300, p: stand });                            // head arrives last
  fr.push({ t: 900, ease: 'in', p: { tor: 128, bend: 0, hd: 6, th: 6, sh: 1, ua: 22, fa: 26 } }); // flat-back hinge
  const h0 = inchHand(0);
  fr.push({ t: 1100, ease: 'out', hold: 200, p: inchBody(0), ik: { hand1: h0, hand2: h0 } }); // fold, palms down
  let hands = { hand1: h0, hand2: h0 }, u0 = 0;
  // each level: one hand steps (body moves half way), then the other hand joins it (body arrives)
  const step = (mv, goal, body) => {
    const from = hands[mv];
    fr.push({ t: 220, ease: 'out', p: inchBody((u0 + body) / 2), ik: { ...hands, [mv]: pt((from[0] + goal[0]) / 2, -15) } });
    hands = { ...hands, [mv]: goal };
    fr.push({ t: 220, ease: 'in', hold: 60, p: inchBody(body), ik: { ...hands } });
    u0 = body;
  };
  const walk = list => {
    let prev = u0;
    list.forEach(u => { const goal = inchHand(u); step('hand1', goal, (prev + u) / 2); step('hand2', goal, u); prev = u; });
  };
  walk([1 / 3, 2 / 3, 1]);
  fr[fr.length - 1].hold = 600;                                                     // brief plank
  walk([2 / 3, 1 / 3, 0]);
  fr[fr.length - 1].hold = 200;
  fr.push({ t: 700, ease: 'in', p: { tor: 70, bend: 6, hd: 22, th: 6, sh: 2, ua: 30, fa: 34 } }); // roll up: low back first
  fr.push({ t: 600, p: { tor: 140, bend: 4, hd: 16, ua: 10, fa: 14 } });                          // then upper back, head last
  return fr;
})();

const SCAP_PUSH = { ...POSES.plank, tor: 108.7, bend: 5.5, hd: 3 };
const SCAP_SINK = { ...POSES.plank, tor: 106.6, bend: -3, hd: -2, L_ua: 0.9 };

// Y-T-W (front view): real ~44° hip hinge toward the camera (L_tor), soft knees, thumbs-up fists.
// Arm angles are chosen so the letters sit relative to the hinged torso (Y overhead along the spine line).
const YTW_HINGE = { L_tor: 0.72, L_th: 0.95, L_sh: -0.98, gr: 0.65 };
const YTW_DOWN = { ...YTW_HINGE, ua: 6, fa: 4 };
const YTW_Y = { ...YTW_HINGE, ua: 141, fa: 143, L_ua: 0.79, L_fa: 0.79 };
const YTW_T = { ...YTW_HINGE, ua: 90, fa: 92 };
const YTW_W = { ...YTW_HINGE, ua: 50, fa: 150, L_fa: 0.75, eo: 10 };

// leg swings: pelvis pinned over a planted stance foot, hands on hips, relaxed ankle, soft knee on the back swing
const LS_FWD = { ...HIPS_FK, tor: 183, th1: 72, sh1: 64, ft1: 145 };
const LS_MID = { ...HIPS_FK, tor: 180, th1: 12, sh1: -30, ft1: 110 };
const LS_BACK = { ...HIPS_FK, tor: 175, th1: -32, sh1: -48, ft1: 58 };
const LS_IK = { ...HIPS_IK, foot2: [0, -4] };

// air squat: arms lead the descent, hips + knees break together, slight glute squeeze at the top
const SQUAT_DOWN = { tor: 136, th: 88, sh: -31, ua: 88, fa: 90, hd: -8 };

// reverse lunge: pelvis pinned on a path, both feet IK. The back foot peels off (heel first), travels
// back in the air, touches down from above on its ball, THEN the hips drop; reversed on the way up.
const pelvisOver = (foot, th, sh) => { const a = ankle([0, 0], th, sh); return pt(foot[0] - a[0], foot[1] - a[1]); };
const RL_STAND = pelvisOver([0, -4], 0, 0.1), RL_MID = pelvisOver([0, -4], 30, -2), RL_T = pelvisOver([0, -4], 55, -4), RL_LOW = pelvisOver([0, -4], 82, -6);
const RL_BACK = [-78, ballY(30)];
const reverseLunge = (front, back) => {
  const ik = k => ({ [front]: [0, -4], [back]: k, ...HIPS_IK });
  const ftB = 'ft' + back.slice(-1);
  return [
    { t: 220, ease: 'out', hold: 150, pin: ['pelvis', ...RL_STAND], p: { ...HIPS_FK }, ik: ik([0, -4]) },
    { t: 200, ease: 'in', pin: ['pelvis', ...RL_STAND], p: { ...HIPS_FK, tor: 179.5, [ftB]: 50 }, ik: ik([-16, -17]) },
    { t: 420, ease: 'out', pin: ['pelvis', ...RL_MID], p: { ...HIPS_FK, tor: 179, [ftB]: 40 }, ik: ik([-72, -26]) },
    { t: 180, pin: ['pelvis', ...RL_T], p: { ...HIPS_FK, tor: 177, [ftB]: 30 }, ik: ik(RL_BACK) },
    { t: 550, ease: 'out', hold: 180, pin: ['pelvis', ...RL_LOW], p: { ...HIPS_FK, tor: 174, [ftB]: 30 }, ik: ik(RL_BACK) },
    { t: 500, pin: ['pelvis', ...RL_T], p: { ...HIPS_FK, tor: 177, [ftB]: 30 }, ik: ik(RL_BACK) },
    { t: 200, ease: 'out', pin: ['pelvis', ...RL_MID], p: { ...HIPS_FK, tor: 179, [ftB]: 40 }, ik: ik([-66, -26]) },
    { t: 400, ease: 'in', pin: ['pelvis', ...RL_STAND], p: { ...HIPS_FK, tor: 179.5, [ftB]: 70 }, ik: ik([-6, -13]) },
  ];
};

// hip circles (front view): pelvis pinned on a 12-unit circle, feet planted with IK, hands on the hips
// (body-attached), torso counter-tilts and hinges a little when the hips go back. 1 circle each way.
const HC_FEET = [-19, 19];
const HC_IK = { hand1: { at: 'pelvis', x: -15, y: -9, d: 1 }, hand2: { at: 'pelvis', x: 15, y: -9, d: 1 } };
const hipKey = a => {
  const d = 12 * Math.sin(a * RAD), fwd = Math.cos(a * RAD);
  return {
    t: 300, ease: 'linear', pin: ['pelvis', r(d), r(-85.8 + 0.6 * (1 - fwd))],
    p: { tor: r(180 + 7 * Math.sin(a * RAD)), L_tor: r((0.98 + 0.02 * fwd) * 1000) / 1000, ua: 40, fa: -60, eo: 30, gr: 0.2 },
    ik: { ...HC_IK, foot1: [HC_FEET[0], FRONT_FOOT_Y], foot2: [HC_FEET[1], FRONT_FOOT_Y] },
  };
};
const HIP_CIRCLE = [...[...Array(12).keys()].map(i => hipKey(i * 30)), ...[...Array(12).keys()].map(i => hipKey(360 - i * 30))];
HIP_CIRCLE[0].hold = 150; HIP_CIRCLE[12].hold = 150;

// glute bridge: shoulders pinned on the mat, feet IK flat on the floor
const BRIDGE_ARMS = { ua: 84, fa: 86, ft: 90 };

// world's greatest stretch: deep lunge (near leg forward), far hand planted INSIDE the front foot,
// near elbow sinks to the instep, then the chest rotates open toward the camera (tw) and the near arm
// reaches to the sky with the eyes following.
const WGS_BASE = { tor: 104, bend: 2, th1: 95, sh1: -8, ft1: 90, ft2: 30 };
const WGS_IK = { foot2: [-116, ballY(30)], hand2: [14, -4.5, -1, 3] };
const WGS_H1 = [16, -4.5, -1, 22];

// good morning: fingers laced behind the head (IK to the back of the skull), elbows wide, flat-back hinge
const GM_UP = { tor: 181, hd: 0, ua: 150, fa: -120, eo: 70, gr: 0.5 };
const GM_DOWN = { tor: 105, bend: -1.5, hd: 4, th: 21, sh: 1, ua: 70, fa: -60, eo: 70, gr: 0.5 };

// lateral lunge (front view): pelvis pinned on a path, both feet IK. The step foot lifts, reaches out and
// touches down from above; then the hips sit back with a forward hinge, prayer hands at the sternum.
const LL_PRAY = { hand1: { at: 'neck', x: -2, y: 22, d: 16 }, hand2: { at: 'neck', x: 2, y: 22, d: 16 } };
const LL_ARMS = { ua: 25, fa: -100, eo: 20, gr: 0.1 };
const LL_STAND_P = [0, -89.3];
const llSide = () => {
  const k = (t, ease, hold, pel, f1, p) => ({ t, ease, hold, pin: ['pelvis', ...pel], p: { ...LL_ARMS, ...p }, ik: { ...LL_PRAY, foot1: [...f1, 1, 2], foot2: [12.3, FRONT_FOOT_Y, 1, 2] } });
  return [
    k(240, 'out', 200, LL_STAND_P, [-12.3, FRONT_FOOT_Y], { L_tor: 1 }),
    k(220, 'out', 0, [3, -89], [-30, -14], { L_tor: 0.98, tor: 179.5 }),
    k(300, 'inout', 0, [-22, -83], [-74, -14], { L_tor: 0.95, tor: 181 }),
    k(180, 'out', 0, [-32, -79], [-80, FRONT_FOOT_Y], { L_tor: 0.92, tor: 181 }),
    k(800, 'inout', 400, [-57.8, -62], [-80, FRONT_FOOT_Y], { L_tor: 0.78, tor: 182, ko1: 12 }),
    k(600, 'inout', 0, [-32, -79], [-80, FRONT_FOOT_Y], { L_tor: 0.9, tor: 181 }),
    k(220, 'out', 0, [-10, -87], [-50, -16], { L_tor: 0.96, tor: 180 }),
    k(200, 'in', 0, [-2, -89], [-20, -13], { L_tor: 1, tor: 179.5 }),
  ];
};
const LL_A = llSide();
const LL_B = LL_A.map(f => ({ ...f, pin: ['pelvis', -f.pin[1], f.pin[2]], p: fmirror(f.p), ik: fmirrorIK(f.ik) }));

// dead bug: shoulders pinned on the mat, arms up + knees at 90°; opposite arm/leg lower to hover together
const DB_TOP = { ...POSES.supine, ua: 180, fa: 180, th: 180, sh: 90, ft: 165, hd: 3 };
const DB_MID = { ...DB_TOP, ua1: 222, fa1: 222, th2: 135, sh2: 120, ft2: 168 };
const DB_EXT = { ...DB_TOP, ua1: 264, fa1: 264, th2: 96, sh2: 96, ft2: 170 };

// bird dog: pelvis pinned over the knees, support hands IK; brace, then reach arm forward + opposite leg back
const BD_T = { ...POSES.allFours };
const BD_BRACE = { ...BD_T, bend: 0, hd: 2 };
const BD_MID = { ...mix(BD_T, { ...BD_T, ua1: 90, fa1: 90, th2: -90, sh2: -90 }, 0.45), ft2: -60, hd: 2 };
const BD_A = { ...BD_T, ua1: 90, fa1: 90, th2: -90, sh2: -90, ft2: -30, hd: 3, tor: 99 };
const BD_HANDS = { hand1: [46, -4.5], hand2: [46, -4.5] };

// superman: belly on the floor (pelvis pinned), lift chest, arms and legs together, neck long
const SUP_DOWN = { tor: 90, th: -85, sh: -88, ft: -80, ua: 82, fa: 84, hd: 0 };
const SUP_UP = { tor: 105, bend: -4, th: -100, sh: -102, ft: -100, ua: 112, fa: 114, hd: -3 };

// supine core work: pelvis pinned on the mat, head LEFT
const SUPINE_PIN = ['pelvis', 40, -12];
const SUP_ARMS = { ua: 82, fa: 83 };               // arms long by the sides, palms on the floor
// bicycle: hands cupped behind the head (body-attached IK), elbows wide; the twist brings the opposite
// shoulder toward the tucked knee
const BC_A = { tor: -118, bend: 4, hd: 14, tw: -28, ua: -150, fa: -60, eo: 60, gr: 0.5, th1: -138, sh1: -268, ft1: -185, th2: -253, sh2: -253, ft2: -165 };
const BC_B = { ...swap2(BC_A), tor: -116 };
const HOLLOW = { tor: -106, bend: 3.5, hd: 16, ua: -112, fa: -112, th: 109, sh: 109, ft: 122 };
const LR_DOWN = { ...SUP_ARMS, tor: -90, hd: 4, th: 96, sh: 96, ft: 180 };
const LR_UP = { ...SUP_ARMS, tor: -90, bend: 1.5, hd: 4, th: 180, sh: 180, ft: 268 };
const FK_BASE = { ...SUP_ARMS, tor: -96, bend: 2, hd: 14 };

// russian twist (front): seated V leaning ~40° BACK (negative L_tor), clasped hands (one shared IK
// target in front of the body) sweep to each hip while the rib cage rotates (tw) and the head follows.
const RT_BASE = { tor: 180, L_tor: -0.77, th1: 172, L_th1: 0.5, sh1: -8, L_sh1: 0.56, th2: -172, L_th2: 0.5, sh2: 8, L_sh2: 0.56, ua: 30, fa: -40, L_ua: 0.6, L_fa: 0.7, gr: 0.6, eo: 10 };
const RT_L = { ...RT_BASE, tw: 35, hy: 10, th1: 169, th2: -175 };
const RT_C = { ...RT_BASE, tw: 0 };
const rtHands = (x, y, d) => ({ hand1: { at: 'pelvis', x, y, d }, hand2: { at: 'pelvis', x, y, d } });

// side plank (front): bottom forearm on the floor (foreshortened toward camera), top arm to the sky.
// Legs written per side: the front-view shortcuts would mirror them into a split.
const SP = { tor: -105, th1: 75, sh1: 75, th2: 76, sh2: 76, L_th2: 0.99, ft1: 90, ft2: 90, L_ft1: 0.3, L_ft2: 0.3, ua1: 0, L_fa1: 0.16, fa1: 0, ua2: 180, fa2: 180, hd: -1, gr2: 0.15 };

// ---- cool-down -----------------------------------------------------------------------------------------
// Stretches hold still (the 3D figure breathes on its own) with a slow "deepen" micro-motion.
const CHILD = { tor: 85, bend: 4, hd: -12, th: 75.5, sh: -87, ft: -95, ua: 80, fa: 82 };

const COBRA_LEGS = { th: -85, sh: -88, ft: -80 };
const COBRA_DOWN = { ...COBRA_LEGS, tor: 92, hd: 4, eo: -30 };
const COBRA_UP = { ...COBRA_LEGS, tor: 124, bend: -8, hd: -4, eo: -30 };

const QUAD = { th1: -9, sh1: -160, ft1: -145, ua2: 60, fa2: 70, bend: 0.5 };
const QUAD_HAND = pt(...ankle([0, -90], -9, -160));

const HAM_LEGS = { th: 84, sh: 88, ft: 155 };
const HAM_FOLD = { ...HAM_LEGS, tor: 118, bend: 3.5, hd: 7, ua: 60, fa: 70 };

// figure four: far thigh pulled toward the chest, near ankle resting on the far thigh just below the knee
// with the near knee turned OUT toward the camera (ko), hands laced behind the far thigh.
const f4 = (th2, tor) => {
  const pel = [40, -12], k2 = [pel[0] + LEN.th * dv(th2)[0], pel[1] + LEN.th * dv(th2)[1]];
  const g = pt(pel[0] + 0.4 * (k2[0] - pel[0]) + 4, pel[1] + 0.4 * (k2[1] - pel[1]));
  return {
    p: { tor, hd: 3, th2, sh2: 92, ft2: 150, ft1: 120, th1: -150, L_th1: 0.55, L_sh1: -0.6, ko1: 70, gr: 0.6 },
    ik: { foot1: [r(k2[0] - 5), r(k2[1] + 7), -1, -5], hand1: [...g, -1, -3], hand2: [...g, -1, 13] },
  };
};

// chest opener: fingers laced behind the sacrum (both hands on one target at the midline), arms lift
const CHEST_IK = (x, y) => ({ hand1: { at: 'pelvis', x, y, d: 0 }, hand2: { at: 'pelvis', x, y, d: 0 } });
const CHEST_A = { ua: -30, fa: -20, gr: 0.7 }, CHEST_B = { ua: -42, fa: -32, gr: 0.7, tor: 181, bend: -2.5, hd: -4 };

// tricep stretch: elbow up beside the ear, hand down between the shoulder blades (forearm across the
// back), the other hand rests on top of that elbow (attached to it).
const TRI = { ua1: 176, fa1: -14, L_fa1: -0.93, hd: 3 };
const TRI_IK = { hand2: { at: 'elbow1', x: -2, y: -4, d: 2 } };

// downward dog: pelvis pinned at the top of the V, toes fixed, heels pedal (feet IK)
const DD_PEL = [40.8, -76];
const DD_SH = [DD_PEL[0] + 0.9 * LEN.tor * dv(42)[0], DD_PEL[1] + 0.9 * LEN.tor * dv(42)[1]];
const DD_HAND = handFloor(DD_SH, 54);
const ddFoot = ft => pt(-LEN.ft * dv(ft)[0], -3.8 - LEN.ft * dv(ft)[1]);
const DD = { tor: 42, hd: -8, ua: 42, fa: 42 };

// low lunge: back knee fixed on the floor at (-22,-7); hips sink forward with the tailbone tucked
const HF_KNEE = [-22, -7];
const hfPel = dx => { const kx = HF_KNEE[0] - dx; const dy = Math.sqrt(LEN.th ** 2 - kx * kx); return { pel: pt(dx, HF_KNEE[1] - dy), th2: r(ang(kx, dy)) }; };
const HF_A = hfPel(0), HF_B = hfPel(5), HF_C = hfPel(6.5);
const HF = { sh2: -87, ft2: -95, ua1: 40, fa1: 70 };
const HF_IK = { foot1: [60, -4], hand1: [42, -49] };
const HF_REACH = { ua2: 172, fa2: 176, bend: 1, tor: 180.5, hd: -2 };

// cross-body stretch (front): stretching arm across the chest IN FRONT of it, the other forearm hooks the
// upper arm just above the elbow (attached to it).
const XB = { ua1: 92, fa1: 92, L_ua1: 0.8, L_fa1: 0.9, hd: -2, hy: -8, ua2: -40, fa2: 60 };
const XB_IK = { hand2: { at: 'elbow1', x: -4, y: -1, d: 5 } };

export const WARM = {
  'march-in-place': {
    view: 'side', poster: 2,
    frames: [...marchSide(p => p, k => k), ...marchSide(swap2, swap)],
  },

  'jog-in-place': {
    view: 'side', poster: 0,
    frames: [
      { t: 170, ease: 'out', hold: 30, pin: ['pelvis', 0, -90.2], p: JOG_A, ik: { foot1: [0, ballY(80)], foot2: JOG_LIFT } },
      { t: 140, ease: 'in', pin: ['pelvis', 0, -92.5], p: JOG_M, ik: { foot1: [-8, -17], foot2: [1, -14] } },
      { t: 170, ease: 'out', hold: 30, pin: ['pelvis', 0, -90.2], p: swap2(JOG_A), ik: { foot1: JOG_LIFT, foot2: [0, ballY(80)] } },
      { t: 140, ease: 'in', pin: ['pelvis', 0, -92.5], p: swap2(JOG_M), ik: { foot1: [1, -14], foot2: [-8, -17] } },
    ],
  },

  // soft landings (knee forward, shin back = real flexion), 8 cm of air, push-off keys
  'jumping-jacks': {
    view: 'front', poster: 3,
    frames: [
      { t: 170, ease: 'in', hold: 40, p: { L_th: 0.94, L_sh: -0.98, ua: 10, fa: 14, gr: 0.4 } },
      { t: 90, ease: 'out', p: { ua: 40, fa: 46, gr: 0.4 } },
      { t: 150, ease: 'out', air: 8, p: { th: 9, sh: 5, ua: 100, fa: 110, gr: 0.4 } },
      { t: 170, ease: 'in', hold: 40, p: { th: 16, sh: 10, L_th: 0.94, L_sh: -0.98, ua: 170, fa: 178, gr: 0.4 } },
      { t: 90, ease: 'out', p: { th: 16, sh: 10, ua: 150, fa: 160, gr: 0.4 } },
      { t: 150, ease: 'out', air: 8, p: { th: 9, sh: 5, ua: 95, fa: 105, gr: 0.4 } },
    ],
  },

  // pelvis pinned, both feet IK: the stepping foot lifts, lands from above, weight stays over the stance leg
  'step-jacks': {
    view: 'front', poster: 2,
    frames: (() => {
      const A = [
        { t: 220, hold: 60, pin: ['pelvis', 0, -89.3], p: { ua: 8, fa: 12 }, ik: { foot1: [-12.3, FRONT_FOOT_Y], foot2: [12.3, FRONT_FOOT_Y] } },
        { t: 200, ease: 'out', pin: ['pelvis', 3, -89], p: { ua: 95, fa: 105 }, ik: { foot1: [-30, -15], foot2: [12.3, FRONT_FOOT_Y] } },
        { t: 180, hold: 80, pin: ['pelvis', -10, -87.3], p: { ua: 165, fa: 174, tor: 181 }, ik: { foot1: [-36, FRONT_FOOT_Y], foot2: [12.3, FRONT_FOOT_Y] } },
        { t: 180, ease: 'out', pin: ['pelvis', 3, -89], p: { ua: 95, fa: 105 }, ik: { foot1: [-28, -15], foot2: [12.3, FRONT_FOOT_Y] } },
      ];
      return [...A, ...A.map(f => ({ ...f, pin: ['pelvis', -f.pin[1], f.pin[2]], p: fmirror(f.p), ik: fmirrorIK(f.ik) }))];
    })(),
  },

  'high-knees': {
    view: 'side', poster: 0,
    frames: [
      { t: 150, ease: 'out', pin: ['pelvis', 0, -91.8], p: HK_A, ik: { foot1: HK_UP, foot2: [0, BALL] } },
      { t: 140, pin: ['pelvis', 0, -89.8], p: HK_B, ik: { foot1: [0, BALL], foot2: HK_LIFT } },
      { t: 150, ease: 'out', pin: ['pelvis', 0, -91.8], p: swap2(HK_A), ik: { foot1: [0, BALL], foot2: HK_UP } },
      { t: 140, pin: ['pelvis', 0, -89.8], p: swap2(HK_B), ik: { foot1: HK_LIFT, foot2: [0, BALL] } },
    ],
  },

  // heel flicks up fast (90 ms + 30 hold), drops slower, lands under the hip with zero horizontal speed
  'butt-kicks': {
    view: 'side', poster: 0,
    frames: [
      { t: 90, ease: 'out', hold: 30, pin: ['pelvis', 0, -90.8], p: { tor: 176, ft1: -40, ft2: 78, ...BK_ARMS[0] }, ik: { foot1: BK_T, foot2: BK_G } },
      { t: 100, ease: 'in', pin: ['pelvis', 0, -91.3], p: { tor: 176, ft1: 30, ft2: 78, ...BK_ARMS[1] }, ik: { foot1: BK_MD, foot2: BK_G } },
      { t: 90, pin: ['pelvis', 0, -92.2], p: { tor: 176, ft1: 78, ft2: 30, ...BK_ARMS[2] }, ik: { foot1: BK_G, foot2: BK_MD } },
      { t: 90, ease: 'out', hold: 30, pin: ['pelvis', 0, -90.8], p: { tor: 176, ft1: 78, ft2: -40, ...BK_ARMS[3] }, ik: { foot1: BK_G, foot2: BK_T } },
      { t: 100, ease: 'in', pin: ['pelvis', 0, -91.3], p: { tor: 176, ft1: 78, ft2: 30, ...BK_ARMS[4] }, ik: { foot1: BK_G, foot2: BK_MD } },
      { t: 90, pin: ['pelvis', 0, -92.2], p: { tor: 176, ft1: 30, ft2: 78, ...BK_ARMS[5] }, ik: { foot1: BK_MD, foot2: BK_G } },
    ],
  },

  // small 4 cm bounces on the balls of the feet, elbows tucked, hands by the hips tracing small wrist circles
  'jump-rope': {
    view: 'side', anchor: ['pelvis', 0], poster: 2, props: [{ type: 'rope', phase: 0.5 }],
    frames: [
      { t: 115, ease: 'out', p: { tor: 179, th: 10, sh: -10, ft: 76, ua1: 6, fa1: 38, ua2: 4, fa2: 34, eo: -10, gr: 0.8 } },
      { t: 110, ease: 'in', p: { tor: 179, th: 4, sh: -4, ft: 55, ua1: 8, fa1: 46, ua2: 6, fa2: 42, eo: -10, gr: 0.8 } },
      { t: 120, ease: 'out', air: 4, p: { tor: 179, th: 3, sh: -3, ft: 55, ua1: 6, fa1: 38, ua2: 4, fa2: 34, eo: -10, gr: 0.8 } },
      { t: 115, ease: 'in', air: 1.5, p: { tor: 179, th: 5, sh: -5, ft: 68, ua1: 4, fa1: 30, ua2: 2, fa2: 26, eo: -10, gr: 0.8 } },
    ],
  },

  'skaters': {
    view: 'front', poster: 1, cam: { yaw: 28, el: 0.15 },
    frames: [
      { t: 170, ease: 'in', anchor: ['pelvis', -38], p: SK_LAND },
      { t: 120, ease: 'out', hold: 130, anchor: ['pelvis', -38], p: SK_ABS },
      { t: 110, ease: 'out', anchor: ['pelvis', -30], p: SK_PUSH },
      { t: 170, air: 12, anchor: ['pelvis', 0], p: fmirror(SK_M) },
      { t: 170, ease: 'in', anchor: ['pelvis', 38], p: fmirror(SK_LAND) },
      { t: 120, ease: 'out', hold: 130, anchor: ['pelvis', 38], p: fmirror(SK_ABS) },
      { t: 110, ease: 'out', anchor: ['pelvis', 30], p: fmirror(SK_PUSH) },
      { t: 170, air: 12, anchor: ['pelvis', 0], p: SK_M },
    ],
  },

  'shadow-boxing': {
    view: 'front', poster: 2,
    frames: [
      { t: 200, p: GUARD_DN },
      { t: 180, p: GUARD },
      { t: 130, ease: 'out', p: JAB },
      { t: 140, p: GUARD },
      { t: 160, p: GUARD_DN },
      { t: 170, ease: 'out', p: CROSS },
      { t: 180, p: GUARD },
    ],
  },

  'mountain-climbers': {
    view: 'side', pin: ['shoulder1', 120, -58.5], poster: 0, ik: { hand1: [120, -4.5], hand2: [120, -4.5] },
    frames: [
      { t: 150, ease: 'out', p: MC_A, ik: { foot1: MC_KNEE, foot2: MC_BACK } },
      { t: 130, ease: 'in', p: MC_M, ik: { foot1: MC_M1, foot2: MC_M2 } },
      { t: 150, ease: 'out', p: swap2(MC_A), ik: { foot1: MC_BACK, foot2: MC_KNEE } },
      { t: 130, ease: 'in', p: swap2(MC_M), ik: { foot1: MC_M2, foot2: MC_M1 } },
    ],
  },

  // ---- mobility ----
  'arm-circles': { view: 'front', poster: 2, frames: ARM_CIRCLES },

  'arm-swings': {
    view: 'front', poster: 3, lag: false,
    frames: [...armSwing(AS_HUG), ...armSwing(fmirror(AS_HUG))],
  },

  // pull out over 0.8 s, squeeze, return slowly
  'band-pull-aparts': {
    view: 'front', poster: 1, props: [{ type: 'band', from: 'hand2', to: 'hand1' }],
    frames: [
      { t: 1500, hold: 250, p: { ua: 82, fa: 84, L_ua: 0.12, L_fa: 0.14, gr: 0.8 } },
      { t: 800, hold: 450, p: { ua: 89, fa: 90, L_ua: 1, L_fa: 1, gr: 0.8, L_tor: 0.998 } },
    ],
  },

  // pelvis leads, head arrives last; slow breathing tempo
  'cat-cow': {
    view: 'side', anchor: ['knee1', 0], ik: { hand1: [46, -4.5], hand2: [46, -4.5] }, props: [MAT], poster: 1,
    frames: [
      { t: 1050, ease: 'out', hold: 500, p: P(POSES.allFours, { tor: 94, bend: 13, hd: 14 }) },
      { t: 1050, ease: 'in', p: P(POSES.allFours, { tor: 101, bend: -6, hd: 12 }) },
      { t: 1050, ease: 'out', hold: 500, p: P(POSES.allFours, { tor: 103.5, bend: -11, hd: -12 }) },
      { t: 1050, ease: 'in', p: P(POSES.allFours, { tor: 97, bend: 6, hd: -8 }) },
    ],
  },

  'inchworm': { view: 'side', anchor: ['toe1', INCH_TOE], props: [{ type: 'mat', x: -20, w: 190 }], poster: 14, frames: INCH },

  'scap-push-ups': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [121.5, -4.5], hand2: [121.5, -4.5] }, props: [{ type: 'mat', x: -20, w: 160 }], poster: 1,
    frames: [
      { t: 700, hold: 250, p: SCAP_PUSH },
      { t: 1000, hold: 250, p: SCAP_SINK },
    ],
  },

  'ytw-raises': {
    view: 'front', poster: 1, cam: { yaw: 35, el: 0.18 },
    frames: [
      { t: 800, hold: 100, p: YTW_DOWN },
      { t: 950, hold: 300, p: YTW_Y },
      { t: 800, hold: 100, p: YTW_DOWN },
      { t: 950, hold: 300, p: YTW_T },
      { t: 800, hold: 100, p: YTW_DOWN },
      { t: 950, hold: 300, p: YTW_W },
    ],
  },

  'leg-swings': {
    view: 'side', pin: ['pelvis', 0, -88.2], ik: LS_IK, poster: 0,
    frames: [
      { t: 380, ease: 'out', p: LS_FWD },
      { t: 360, ease: 'in', p: LS_MID },
      { t: 380, ease: 'out', p: LS_BACK },
      { t: 360, ease: 'in', p: LS_MID },
    ],
  },

  'air-squats': {
    view: 'side', poster: 2,
    frames: [
      { t: 450, ease: 'out', hold: 300, p: { tor: 181, ua: 8, fa: 14 } },
      { t: 550, ease: 'in', p: { tor: 160, th: 45, sh: -17, ua: 78, fa: 84, hd: -4 } },
      { t: 650, ease: 'out', hold: 180, p: SQUAT_DOWN },
      { t: 450, ease: 'in', p: { tor: 150, th: 52, sh: -20, ua: 70, fa: 76, hd: -4 } },
    ],
  },

  'alt-reverse-lunges': {
    view: 'side', poster: 4,
    frames: [...reverseLunge('foot1', 'foot2'), ...reverseLunge('foot2', 'foot1')],
  },

  'hip-circles': { view: 'front', poster: 3, frames: HIP_CIRCLE },

  // posterior tilt first, hips up + squeeze, lower upper back first and pelvis last
  'glute-bridges': {
    // movement audit 2026-12-13: hips now rest on the floor between reps (were 7.5 cm up) and the top stops at a
    // straight shoulder-hip-knee line (was arched 12 cm past it); feet a little further out so knees stay ~75–90°
    view: 'side', pin: ['shoulder1', 0, -14], ik: { foot1: [99, -4], foot2: [96, -4] }, props: [{ type: 'mat', x: -40, w: 160 }], poster: 2,
    frames: [
      { t: 700, ease: 'out', hold: 300, p: P(POSES.supine, BRIDGE_ARMS, { tor: -100 }) },
      { t: 250, p: P(POSES.supine, BRIDGE_ARMS, { tor: -96, bend: 1.5 }) },
      { t: 900, ease: 'out', hold: 700, p: P(POSES.supine, BRIDGE_ARMS, { tor: -78, bend: 0.3, hd: 20 }) },
      { t: 900, p: P(POSES.supine, BRIDGE_ARMS, { tor: -89, bend: 3, hd: 10 }) },
    ],
  },

  'worlds-greatest-stretch': {
    view: 'side', anchor: ['ankle1', 0], poster: 3, props: [{ type: 'mat', x: -130, w: 175 }],
    frames: [
      { t: 900, hold: 300, p: { ...WGS_BASE, ua1: 10, fa1: 10, ua2: 10, fa2: 10, hd: 6 }, ik: { ...WGS_IK, hand1: WGS_H1 } },
      { t: 1300, ease: 'out', hold: 1200, p: { ...WGS_BASE, tor: 100, bend: 3, ua1: 5, fa1: 70, hd: 8 }, ik: { ...WGS_IK, hand1: null } },
      { t: 600, p: { ...WGS_BASE, ua1: 10, fa1: 10, hd: 6 }, ik: { ...WGS_IK, hand1: WGS_H1 } },
      { t: 1900, ease: 'inout', hold: 1700, p: { ...WGS_BASE, tor: 106, tw: -70, hy: -15, hd: -10, ua1: 165, fa1: 165, L_ua1: 0.35, L_fa1: 0.35, gr1: 0.1 }, ik: { ...WGS_IK, hand1: null } },
      { t: 1300, hold: 200, p: { ...WGS_BASE, ua1: 10, fa1: 10, hd: 6 }, ik: { ...WGS_IK, hand1: WGS_H1 } },
    ],
  },

  'good-mornings': {
    view: 'side', poster: 1,
    frames: [
      { t: 1100, hold: 450, p: GM_UP, ik: behindHead(GM_UP) },
      { t: 1600, hold: 200, p: GM_DOWN, ik: behindHead(GM_DOWN) },
    ],
  },

  'lateral-lunges': {
    view: 'front', poster: 4, cam: { yaw: 30, el: 0.15 },
    frames: [...LL_A, ...LL_B],
  },

  // rise 0.7 s, pause, lower over ~2.6 s; hands on a wall for balance
  'calf-raises': {
    view: 'side', anchor: ['toe1', 14], poster: 1, props: [{ type: 'wall', x: 50 }],
    ik: { hand1: [46, -122, -1, 14], hand2: [46, -122, -1, 14] },
    frames: [
      { t: 2600, hold: 300, ease: 'inout', p: { ft: 90, ua: 70, fa: 80 } },
      { t: 700, hold: 450, ease: 'out', p: { ft: 42, tor: 179, ua: 70, fa: 80 } },
    ],
  },

  'dead-bug': {
    view: 'side', pin: ['shoulder1', 0, -14], props: [{ type: 'mat', x: -70, w: 190 }], poster: 2,
    frames: [
      { t: 1100, hold: 200, p: DB_TOP },
      { t: 700, ease: 'in', p: DB_MID },
      { t: 700, ease: 'out', hold: 400, p: DB_EXT },
      { t: 1100, hold: 200, p: DB_TOP },
      { t: 700, ease: 'in', p: swap2(DB_MID) },
      { t: 700, ease: 'out', hold: 400, p: swap2(DB_EXT) },
    ],
  },

  'bird-dog': {
    view: 'side', pin: ['pelvis', 0, -51], props: [{ type: 'mat', x: -95, w: 200 }], poster: 3,
    frames: [
      { t: 1000, hold: 300, p: BD_T, ik: BD_HANDS },
      { t: 250, p: BD_BRACE, ik: BD_HANDS },
      { t: 800, p: BD_MID, ik: { ...BD_HANDS, hand1: [56, -7] } },
      { t: 700, ease: 'out', hold: 1100, p: BD_A, ik: { ...BD_HANDS, hand1: null } },
      { t: 1000, hold: 300, p: BD_T, ik: BD_HANDS },
      { t: 250, p: BD_BRACE, ik: BD_HANDS },
      { t: 800, p: swap2(BD_MID), ik: { ...BD_HANDS, hand2: [56, -7] } },
      { t: 700, ease: 'out', hold: 1100, p: swap2(BD_A), ik: { ...BD_HANDS, hand2: null } },
    ],
  },

  'plank': {
    view: 'side', anchor: ['toe1', 0], props: [{ type: 'mat', x: -20, w: 150 }], poster: 0,
    frames: [
      { t: 2700, p: POSES.forearmPlank },
      { t: 1800, p: P(POSES.forearmPlank, { tor: 97.5, bend: 0.8, hd: 2 }) },
    ],
  },

  'superman': {
    view: 'side', pin: ['pelvis', 0, -12.5], props: [{ type: 'mat', x: -100, w: 210 }], poster: 1,
    frames: [
      { t: 1300, hold: 600, p: SUP_DOWN },
      { t: 1200, hold: 1800, p: SUP_UP },
    ],
  },

  // ---- core ----
  'russian-twist': {
    view: 'front', pin: ['pelvis', 0, -12], props: [{ type: 'mat', x: -70, w: 140 }], poster: 0, cam: { yaw: 30, el: 0.2 },
    frames: [
      { t: 330, ease: 'out', hold: 150, p: RT_L, ik: rtHands(20, -16, 0) },
      { t: 330, ease: 'in', p: RT_C, ik: rtHands(0, -24, 8) },
      { t: 330, ease: 'out', hold: 150, p: fmirror(RT_L), ik: rtHands(-20, -16, 0) },
      { t: 330, ease: 'in', p: RT_C, ik: rtHands(0, -24, 8) },
    ],
  },

  'bicycle-crunch': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 0,
    frames: [
      { t: 800, hold: 250, p: BC_A, ik: behindHead(BC_A, 6) },
      { t: 800, hold: 250, p: BC_B, ik: behindHead(BC_B, 6) },
    ],
  },

  'hollow-hold': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 0,
    frames: [
      { t: 1800, p: HOLLOW },
      { t: 1200, p: { ...HOLLOW, bend: 4.3, th: 108, sh: 108, ft: 121, tor: -105, ua: -111, fa: -111 } },
    ],
  },

  // up 1.2 s, top hold, lower slowly over 2.3 s, heels hover above the mat
  'leg-raises': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 1,
    frames: [
      { t: 2300, hold: 300, p: LR_DOWN },
      { t: 1200, hold: 250, p: LR_UP },
    ],
  },

  'side-plank': {
    view: 'front', pin: ['pelvis', 0, -37], ik: { hand1: [-48.5, -4.5] }, props: [{ type: 'mat', x: -70, w: 170 }], poster: 0,
    frames: [
      { t: 1800, p: SP },
      { t: 1800, pin: ['pelvis', 0, -38.2], p: { ...SP, tor: -104.6, th1: 74.2, sh1: 74.2, th2: 75.2, sh2: 75.2, hd: 0, ua2: 177, fa2: 178 } },
    ],
  },

  // pointed toes, a soft knee on the upward kick; sinusoidal scissor at ~150 kicks/min
  'flutter-kicks': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 0,
    frames: [
      { t: 380, p: { ...FK_BASE, th1: 120, sh1: 117, ft1: 135, th2: 102, sh2: 102, ft2: 117 } },
      { t: 380, p: { ...FK_BASE, th2: 120, sh2: 117, ft2: 135, th1: 102, sh1: 102, ft1: 117 } },
    ],
  },

  // ---- cool-down ----
  'childs-pose': {
    view: 'side', pin: ['pelvis', 0, -18], props: [{ type: 'mat', x: -60, w: 190 }], poster: 0,
    frames: [
      { t: 3300, p: CHILD },
      { t: 2200, p: { ...CHILD, bend: 5.5, tor: 86, hd: -12.5 } },
    ],
  },

  'cobra-stretch': {
    view: 'side', pin: ['pelvis', 0, -12.5], ik: { hand1: [34, -4.5], hand2: [34, -4.5] }, props: [{ type: 'mat', x: -100, w: 200 }], poster: 1,
    frames: [
      { t: 1800, hold: 1200, p: COBRA_DOWN },
      { t: 2000, hold: 400, p: COBRA_UP },
      { t: 2200, p: { ...COBRA_UP, tor: 121, bend: -7, hd: -3 } },
      { t: 2200, p: COBRA_UP },
    ],
  },

  'quad-stretch': {
    view: 'side', anchor: ['ankle2', 0], props: [{ type: 'wall', x: 52 }], ik: { hand1: QUAD_HAND, hand2: [50, -122, -1, 16] }, poster: 0,
    frames: [
      { t: 2400, p: QUAD },
      { t: 2400, p: { ...QUAD, tor: 180.6, bend: 0.8, hd: -1 } },
    ],
  },

  // arms up → hinge from the hips with hands sliding to the shins → deepen on the exhale → roll back up
  'hamstring-stretch': {
    view: 'side', pin: ['pelvis', 0, -12], props: [{ type: 'mat', x: -30, w: 160 }], poster: 2,
    frames: [
      { t: 1800, hold: 300, p: { ...HAM_LEGS, tor: 178, ua: 172, fa: 175 } },
      { t: 2600, p: HAM_FOLD, ik: { hand1: [70, -13, -1, 8], hand2: [70, -13, -1, 8] } },
      { t: 2300, hold: 200, p: { ...HAM_FOLD, tor: 114, bend: 4.5, hd: 9 }, ik: { hand1: [76, -13, -1, 8], hand2: [76, -13, -1, 8] } },
      { t: 2500, p: { ...HAM_FOLD, tor: 117 }, ik: { hand1: [72, -13, -1, 8], hand2: [72, -13, -1, 8] } },
      { t: 1800, p: { ...HAM_LEGS, tor: 176, hd: 2, ua: 30, fa: 60 }, ik: { hand1: [30, -17, -1, 9], hand2: [30, -17, -1, 9] } },
    ],
  },

  'figure-four': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 190 }], poster: 1,
    frames: [
      { t: 2000, ...f4(-158, -91) },
      { t: 3000, ...f4(-166, -92) },
    ],
  },

  'chest-opener': {
    view: 'side', poster: 1,
    frames: [
      { t: 1300, hold: 300, p: CHEST_A, ik: CHEST_IK(-16, 2) },
      { t: 1500, hold: 900, p: CHEST_B, ik: CHEST_IK(-26, -6) },
      { t: 1700, hold: 300, p: { ...CHEST_B, bend: -2, hd: -3 }, ik: CHEST_IK(-24, -4) },
    ],
  },

  'tricep-stretch': {
    view: 'side', ik: TRI_IK, poster: 0,
    frames: [
      { t: 2500, p: TRI },
      { t: 2500, p: { ...TRI, ua1: 178, fa1: -10, hd: 1, tor: 179.5 } },
    ],
  },

  'downward-dog': {
    view: 'side', pin: ['pelvis', ...DD_PEL], ik: { hand1: DD_HAND, hand2: DD_HAND }, props: [{ type: 'mat', x: -30, w: 160 }], poster: 0,
    frames: [
      { t: 1000, hold: 1500, p: { ...DD, ft1: 66, ft2: 66 }, ik: { foot1: ddFoot(66), foot2: ddFoot(66) } },
      { t: 1000, hold: 300, p: { ...DD, ft1: 70, ft2: 30 }, ik: { foot1: ddFoot(70), foot2: ddFoot(30) } },
      { t: 1000, hold: 300, p: { ...DD, ft1: 30, ft2: 70 }, ik: { foot1: ddFoot(30), foot2: ddFoot(70) } },
    ],
  },

  // tailbone tucked (no lumbar arch), near hand on the front thigh, far (back-leg side) arm reaches up
  'hip-flexor-stretch': {
    view: 'side', ik: HF_IK, props: [{ type: 'mat', x: -80, w: 170 }], poster: 2,
    frames: [
      { t: 2200, hold: 300, pin: ['pelvis', ...HF_A.pel], p: { ...HF, th2: HF_A.th2, tor: 180, ua2: 4, fa2: 10 }, ik: { ...HF_IK, hand1: [34, -54] } },
      { t: 2000, pin: ['pelvis', ...HF_B.pel], p: { ...HF, ...HF_REACH, th2: HF_B.th2 }, ik: { ...HF_IK, hand1: [39, -51] } },
      { t: 2500, pin: ['pelvis', ...HF_C.pel], p: { ...HF, ...HF_REACH, th2: HF_C.th2, ua2: 174, fa2: 178 }, ik: { ...HF_IK, hand1: [40, -50] } },
      { t: 2300, pin: ['pelvis', ...HF_B.pel], p: { ...HF, ...HF_REACH, th2: HF_B.th2 }, ik: { ...HF_IK, hand1: [39, -51] } },
    ],
  },

  'cross-body-stretch': {
    view: 'front', ik: XB_IK, poster: 0,
    frames: [
      { t: 2500, p: XB },
      { t: 2500, p: { ...XB, ua1: 90, fa1: 90, L_ua1: 0.78, hy: -10 } },
    ],
  },
};
