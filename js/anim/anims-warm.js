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
// Front-view mirror: swap screen-left/right limbs AND negate their angles (tor tilts mirror around 180).
const fmirror = p => {
  const o = {};
  for (const k in p) {
    const m = /^(L_)?(th|sh|ft|ua|fa)([12])$/.exec(k);
    if (m) o[(m[1] || '') + m[2] + (m[3] === '1' ? '2' : '1')] = m[1] ? p[k] : -p[k];
    else if (k === 'tor') o[k] = 360 - p[k];
    else o[k] = p[k];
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
// Side-view shoulder position (world) for a straight-spine pose whose toe1 is planted at (toeX, floor).
// Used to place IK hand targets where the arms can actually reach (inchworm, downward dog…).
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
// Front-view leg that reaches `foot` from `hip`. thDir = null → straight leg (knee toward camera if short);
// otherwise the thigh points along thDir (projected length × thL) and the shin closes the gap.
const ang = (x, y) => Math.atan2(x, y) / RAD;
const fleg = (s, hip, foot, thDir = null, thL = 1) => {
  if (thDir == null) {
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], L = Math.min(1, Math.hypot(dx, dy) / (LEN.th + LEN.sh));
    return { ['th' + s]: r(ang(dx, dy)), ['sh' + s]: r(ang(dx, dy)), ['L_th' + s]: r(L * 1000) / 1000, ['L_sh' + s]: r(L * 1000) / 1000 };
  }
  const k = [hip[0] + LEN.th * thL * dv(thDir)[0], hip[1] + LEN.th * thL * dv(thDir)[1]];
  const dx = foot[0] - k[0], dy = foot[1] - k[1];
  return { ['th' + s]: thDir, ['L_th' + s]: thL, ['sh' + s]: r(ang(dx, dy)), ['L_sh' + s]: Math.min(1, r(Math.hypot(dx, dy) / LEN.sh * 1000) / 1000) };
};
const FRONT_FOOT_Y = -6.4; // front view: ankle height with the default turned-out foot resting on the floor

// ---- warm-up · cardio ---------------------------------------------------------------------------------
// In-place cardio: pelvis is pinned (so the body can bob/hop exactly), feet are IK targets (no sliding).
// Running-style arms (elbows ~90°): near arm forward / far arm back.
const RUN_ARMS = { ua1: 32, fa1: 118, ua2: -38, fa2: 48 };
const BALL = ballY(78); // stance foot on the ball of the foot (ft 78)

const MARCH_UP = { ua1: -30, fa1: 30, ua2: 36, fa2: 112, ft1: 72, ft2: 90 };
const MARCH_DN = { ...mix(MARCH_UP, swap(MARCH_UP)), ft1: 90, ft2: 90 };
const MARCH_KNEE = pt(...ankle([0, -89.6], 82, -6));

const JOG_A = { tor: 176, ft1: 80, ft2: 38, ...RUN_ARMS };
const JOG_M = { ...mix(JOG_A, swap(JOG_A)), ft1: 50, ft2: 64 };
const JOG_LIFT = pt(...ankle([0, -89.4], 30, -72));

const HK_A = { tor: 178, ft1: 66, ft2: 78, ua1: -44, fa1: 44, ua2: 52, fa2: 146 };
const HK_B = { tor: 178, ft1: 80, ft2: 58, ...mix({ ua1: -44, fa1: 44, ua2: 52, fa2: 146 }, { ua2: -44, fa2: 44, ua1: 52, fa1: 146 }) };
const HK_UP = pt(...ankle([0, -91.5], 86, -12)), HK_LIFT = pt(...ankle([0, -90.5], 34, -30));

// butt kicks: each foot: ground → arc up behind → heel to glute → arc down → ground (thigh stays vertical)
const BK_ARMS = [0, 1, 2, 3, 4, 5].map(i => mix(RUN_ARMS, swap(RUN_ARMS), [0, 1 / 3, 2 / 3, 1, 2 / 3, 1 / 3][i]));
const BK_T = [-10, -84], BK_MU = [-22, -40], BK_MD = [-24, -33], BK_G = [0, BALL];

const SJ_IN = {};
const SJ_MID = { th1: -9, sh1: -4, L_th1: 0.86, th2: 6.5, sh2: 6.5, ua: 95, fa: 105 };
const SJ_OUT = { th1: -10, sh1: -10, th2: 9.5, sh2: 9.5, ua: 165, fa: 174 };

const SK_A = {
  tor: 185, L_tor: 0.8, hd: 10,
  th1: -6, sh1: 4, L_th1: 0.62, L_sh1: 0.94,
  th2: -24, sh2: -44, L_th2: 0.92, L_sh2: 0.66, ft2: -100, L_ft2: 0.45,
  ua1: -44, fa1: -30, L_ua1: 0.7, L_fa1: 0.8, ua2: -52, fa2: -76,
};
const SK_M = { tor: 180, L_tor: 0.88, hd: 4, th1: -7, sh1: -2, th2: 7, sh2: 2, L_th1: 0.82, L_th2: 0.82, ua1: -12, fa1: -20, ua2: 12, fa2: 20 };

const GUARD = { th1: -9, sh1: -5, th2: 9, sh2: 5, L_th1: 0.95, L_th2: 0.95, ua1: 12, fa1: 176, L_ua1: 0.8, ua2: -12, fa2: -176, L_ua2: 0.8 };
// punches travel toward the camera and across the midline (foreshortened so the fist lands in front of the face)
const JAB = { ...GUARD, ua2: -96, fa2: -92, L_ua2: 0.62, L_fa2: 0.66, tor: 182, L_th1: 0.93 };     // her left (screen-right)
const CROSS = { ...GUARD, ua1: 94, fa1: 90, L_ua1: 0.7, L_fa1: 0.74, tor: 177, L_th2: 0.93 };       // her right (screen-left)

// mountain climbers: shoulders pinned over planted hands, feet IK; hips lift a little during each switch
const MC_A = { tor: 107, ft1: 34, ft2: 20, ua: 0, fa: 0 };
const MC_M = { tor: 94, ft1: 26, ft2: 30, ua: 0, fa: 0 };
const MC_BACK = [-5.6, -17], MC_KNEE = [84, -16.5], MC_M1 = [16, -24], MC_M2 = [58, -30];

// ---- warm-up · mobility --------------------------------------------------------------------------------
// arm circles: hands trace ~20° circles; the depth component shows as slight foreshortening
const ARM_CIRCLE = [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
  const a = i * 45 * RAD, e = 90 + 18 * Math.sin(a), L = r(Math.cos(18 * Math.cos(a) * RAD) * 100) / 100;
  return { t: 150, ease: 'linear', p: { ua: r(e), fa: r(e + 2), L_ua: L, L_fa: L } };
});

// inchworm: fold → hands walk out (alternating, each hand lifts) → plank → walk back → roll up
const INCH_TOE = 14;
const INCH_FOLD = { tor: 22, bend: 5, hd: 24, th: 8, sh: 2, ft: 90 };
const INCH_PLANK = { tor: 107, bend: 0, hd: 2, th: -72, sh: -72, ft: 20 };
const inchBody = u => mix(INCH_FOLD, INCH_PLANK, u);
const inchHand = u => handFloor(shoulderOnToe(inchBody(u), INCH_TOE), 53.5 - 3 * (1 - u));
const INCH = (() => {
  const fr = [];
  const stand = { ua1: 4, fa1: 10, ua2: 2, fa2: 8 };
  fr.push({ t: 1300, hold: 250, p: stand });                                        // roll up to stand (wrap)
  const h0 = inchHand(0);
  fr.push({ t: 1300, hold: 200, p: inchBody(0), ik: { hand1: h0, hand2: h0 } });    // fold, palms down
  const steps = [0.25, 0.5, 0.75, 1];
  let hands = { hand1: h0, hand2: h0 }, u0 = 0;
  const walk = (list, dir) => {
    list.forEach((u, i) => {
      const mv = i % 2 ? 'hand2' : 'hand1', goal = inchHand(u), from = hands[mv];
      const lift = { ...hands, [mv]: pt((from[0] + goal[0]) / 2, -15) };
      fr.push({ t: 230, ease: 'out', p: inchBody((u0 + u) / 2), ik: lift });
      hands = { ...hands, [mv]: goal };
      fr.push({ t: 230, ease: 'in', hold: 60, p: inchBody(u), ik: { ...hands } });
      u0 = u;
    });
  };
  walk(steps, 1);
  fr[fr.length - 1].hold = 600;                                                     // brief plank
  walk([0.75, 0.5, 0.25, 0], -1);
  fr[fr.length - 1].hold = 200;
  return fr;
})();

const SCAP_PUSH = { ...POSES.plank, tor: 108.7, bend: 4, hd: 3 };
const SCAP_SINK = { ...POSES.plank, tor: 106.6, bend: -3, hd: -2, L_ua: 0.9 };

const YTW_HINGE = { tor: 180, L_tor: 0.84, hd: 10, th: 4, sh: 2, L_th: 0.94 };
const YTW_DOWN = { ...YTW_HINGE, ua: 6, fa: 4 };
const YTW_Y = { ...YTW_HINGE, ua: 148, fa: 152 };
const YTW_T = { ...YTW_HINGE, ua: 90, fa: 92 };
const YTW_W = { ...YTW_HINGE, ua: 52, fa: 150, L_ua: 0.9 };

const LS_HANDS = { ua1: -28, fa1: 78, ua2: -24, fa2: 74 };   // hands on hips
const LS_FWD = { ...LS_HANDS, tor: 183, th1: 66, sh1: 60, ft1: 78 };
const LS_MID = { ...LS_HANDS, tor: 180, th1: 12, sh1: -14, ft1: 96 };
const LS_BACK = { ...LS_HANDS, tor: 175, th1: -32, sh1: -38, ft1: 58 };

// air squat: hips back + down to just below parallel, arms reach forward for balance
const SQUAT_DOWN = { tor: 133, th: 88, sh: -31, ua: 88, fa: 90, hd: -8 };

// reverse lunge: pelvis pinned on a path, both feet IK (front foot never moves; back foot lifts, lands on its ball)
const pelvisOver = (foot, th, sh) => { const a = ankle([0, 0], th, sh); return pt(foot[0] - a[0], foot[1] - a[1]); };
const RL_HANDS = { ua1: -28, fa1: 78, ua2: -24, fa2: 74 };
const RL_STAND = pelvisOver([0, -4], 0, 0.1), RL_MID = pelvisOver([0, -4], 30, -2), RL_LOW = pelvisOver([0, -4], 82, -6);
const reverseLunge = (front, back) => {
  const f = { [front]: [0, -4] }, b = k => ({ [back]: k });
  const ftB = 'ft' + back.slice(-1);
  return [
    { t: 650, hold: 150, pin: ['pelvis', ...RL_STAND], p: { ...RL_HANDS }, ik: { ...f, ...b([0, -4]) } },
    { t: 380, ease: 'out', pin: ['pelvis', ...RL_MID], p: { ...RL_HANDS, tor: 179, [ftB]: 40 }, ik: { ...f, ...b([-48, -24]) } },
    { t: 520, ease: 'in', hold: 220, pin: ['pelvis', ...RL_LOW], p: { ...RL_HANDS, tor: 177, [ftB]: 30 }, ik: { ...f, ...b([-92, ballY(30)]) } },
    { t: 560, ease: 'out', pin: ['pelvis', ...RL_MID], p: { ...RL_HANDS, tor: 179, [ftB]: 40 }, ik: { ...f, ...b([-48, -24]) } },
  ];
};

// hip circles: pelvis traces a circle (side-to-side visible from the front), feet planted, torso counter-tilts
const HC_FEET = [-19, 19];
const HIP_CIRCLE = [...Array(12).keys()].map(i => {
  const a = i * 30 * RAD, d = 9 * Math.sin(a), fwd = Math.cos(a);
  const py = -6.4 - Math.sqrt(85.6 ** 2 - (Math.abs(d) + 19 - 8.5) ** 2);
  return {
    t: 210, ease: 'linear', anchor: ['pelvis', r(d)],
    p: { tor: r(180 + 7 * Math.sin(a)), L_tor: r((0.985 + 0.015 * fwd) * 1000) / 1000, ua: 46, fa: -58, hd: r(-2 * fwd),
      ...fleg(1, [d - 8.5, py], [HC_FEET[0], -6.4]), ...fleg(2, [d + 8.5, py], [HC_FEET[1], -6.4]) },
  };
});

// glute bridge: shoulders pinned on the mat, feet IK flat on the floor
const BRIDGE_ARMS = { ua: 84, fa: 86, ft: 90 };

// world's greatest stretch: deep lunge, hands down beside the front foot, far arm rotates to the sky
const WGS_BASE = { tor: 104, bend: 2, th1: 88, sh1: -12, ft1: 90, ft2: 30 };
const WGS_IK = { foot2: [-116, ballY(30)], hand1: [16, -4.5] };

// good morning: hands behind head (elbows out → foreshortened), hinge with a flat back, soft knees
const gmArms = tilt => ({ ua: 160 - tilt, fa: -100 - tilt, L_ua: 0.45, L_fa: 0.55 });
const GM_UP = { ...gmArms(0) }, GM_DOWN = { tor: 98, bend: -1.5, hd: -4, th: 21, sh: 1, ...gmArms(82) };

// lateral lunge (front view): step out wide, sit into that hip with the other leg straight; prayer hands
const LL_ARMS = { ua: 20, fa: -96 };
const LL_STEP = { ...fleg(1, [-28.5, -88.5], [-50, -20], -24, 0.86), ...fleg(2, [-11.5, -88.5], [12.3, FRONT_FOOT_Y]), ...LL_ARMS, L_tor: 0.96 };
const LL_SIT = { ...fleg(1, [-70, -62], [-82, FRONT_FOOT_Y], -34, 0.5), ...fleg(2, [-53, -62], [12.3, FRONT_FOOT_Y]), ...LL_ARMS, L_tor: 0.86, hd: 6, tor: 182 };

// dead bug: shoulders pinned on the mat, arms up + knees at 90°; opposite arm/leg lower to hover, alternate
const DB_TOP = { ...POSES.supine, ua: 180, fa: 180, th: 180, sh: 90, ft: 165 };
const DB_EXT = { ...DB_TOP, ua1: 264, fa1: 264, th2: 96, sh2: 96, ft2: 170 };

// bird dog: pelvis pinned over the knees, support hand IK; reach arm forward + opposite leg back
const BD_T = { ...POSES.allFours };
const BD_A = { ...BD_T, ua1: 90, fa1: 90, th2: -90, sh2: -90, ft2: -12 };
const BD_HANDS = { hand1: [46, -4.5], hand2: [46, -4.5] };

// superman: belly on the floor (pelvis pinned), lift chest, arms and legs together
const SUP_DOWN = { tor: 90, th: -85, sh: -88, ft: -80, ua: 82, fa: 84, hd: 0 };
const SUP_UP = { tor: 99, bend: -3, th: -99, sh: -101, ft: -100, ua: 102, fa: 104, hd: -6 };

// supine core work: pelvis pinned on the mat, head LEFT
const SUPINE_PIN = ['pelvis', 40, -12];
const SUP_ARMS = { ua: 82, fa: 83 };               // arms long by the sides, palms on the floor
const BC_HANDS = { ua: -172, fa: -98, L_ua: 0.5, L_fa: 0.6 };
const BC_A = { tor: -118, bend: 4, hd: 18, ...BC_HANDS, th1: -138, sh1: -268, ft1: -185, th2: -253, sh2: -253, ft2: -165 };
const HOLLOW = { tor: -106, bend: 3.5, hd: 16, ua: -112, fa: -110, th: 109, sh: 109, ft: 196 };
const LR_DOWN = { ...SUP_ARMS, tor: -90, hd: 4, th: 93, sh: 93, ft: 180 };
const LR_UP = { ...SUP_ARMS, tor: -90, hd: 4, th: 180, sh: 180, ft: 268 };
const FK_BASE = { ...SUP_ARMS, tor: -96, bend: 2, hd: 14 };

// russian twist (front): seated V, knees toward camera, clasped hands sweep hip to hip
const RT_BASE = { L_tor: 0.82, hd: 8, th1: 172, L_th1: 0.5, sh1: -8, L_sh1: 0.56, th2: -172, L_th2: 0.5, sh2: 8, L_sh2: 0.56 };
const RT_L = { ...RT_BASE, tor: 186, th1: 168, th2: -176 };
const RT_IK_L = { hand1: [-34, -24, -1], hand2: [-30, -27, 1] };

// side plank (front): bottom forearm on the floor (foreshortened toward camera), top arm to the sky
const SP = { tor: -105, th: 75, sh: 75, ft1: 90, ft2: 90, L_ft1: 0.3, L_ft2: 0.3, ua1: 0, L_fa1: 0.16, fa1: 0, ua2: 180, fa2: 180, hd: -4 };

// ---- cool-down -----------------------------------------------------------------------------------------
// Stretches hold still with a slow 3–4 s "breathing" micro-motion.
const CHILD = { tor: 85, bend: 4, hd: -12, th: 75.5, sh: -87, ft: -95, ua: 80, fa: 82 };

const COBRA_LEGS = { th: -85, sh: -88, ft: -80 };
const COBRA_DOWN = { ...COBRA_LEGS, tor: 92, hd: 4 };
const COBRA_UP = { ...COBRA_LEGS, tor: 124, bend: -8, hd: -10 };

const QUAD = { th1: -9, sh1: -160, ft1: -140, ua2: 82, fa2: 86 };
const QUAD_HAND = pt(...ankle([0, -90], -9, -160));

const HAM_LEGS = { th: 84, sh: 88, ft: 155 };
const HAM_FOLD = { ...HAM_LEGS, tor: 113, bend: 7, hd: 12, ua: 80, fa: 74 };

// figure four: far thigh pulled toward the chest, near ankle crossed over the far knee, hands behind the far thigh
const f4 = (th2, tor) => {
  const pel = [40, -12], k2 = [pel[0] + LEN.th * dv(th2)[0], pel[1] + LEN.th * dv(th2)[1]];
  const grab = pt(pel[0] + 0.62 * (k2[0] - pel[0]), pel[1] + 0.62 * (k2[1] - pel[1]) - 3);
  return {
    p: { tor, hd: 12, th2, sh2: 92, ft2: 150, ft1: 120 },
    ik: { foot1: [r(k2[0] + 4), r(k2[1] - 5), -1], hand1: grab, hand2: grab },
  };
};

const CHEST_A = { ua: -38, fa: -36 }, CHEST_B = { ua: -50, fa: -48, tor: 182, bend: -3, hd: -9 };

const TRI = { ua1: 172, fa1: -14, hd: 8 };
const TRI_ELBOW = pt(LEN.ua * dv(172)[0], -136.8 + LEN.ua * dv(172)[1]);

// downward dog: pelvis pinned at the top of the V, toes fixed, heels pedal (feet IK)
const DD_PEL = [40.8, -76];
const DD_SH = [DD_PEL[0] + 0.9 * LEN.tor * dv(42)[0], DD_PEL[1] + 0.9 * LEN.tor * dv(42)[1]];
const DD_HAND = handFloor(DD_SH, 54);
const ddFoot = ft => pt(-LEN.ft * dv(ft)[0], -3.8 - LEN.ft * dv(ft)[1]);
const DD = { tor: 42, hd: -8, ua: 42, fa: 42 };

// low lunge: back knee fixed on the floor at (-22,-7); hips sink forward
const HF_KNEE = [-22, -7];
const hfPel = dx => { const kx = HF_KNEE[0] - dx; const dy = Math.sqrt(LEN.th ** 2 - kx * kx); return { pel: pt(dx, HF_KNEE[1] - dy), th2: r(ang(kx, dy)) }; };
const HF_A = hfPel(0), HF_B = hfPel(8);
const HF = { sh2: -87, ft2: -95, ua: 30, fa: 70 };

const XB = { ua1: 95, fa1: 96, L_ua1: 0.85, L_fa1: 0.8, hd: -4 };

export const WARM = {
  'march-in-place': {
    view: 'side', pin: ['pelvis', 0, -89.6], poster: 1,
    frames: [
      { t: 300, ease: 'in', p: MARCH_DN, ik: { foot1: [0, -4], foot2: [0, -4] } },
      { t: 330, ease: 'out', p: MARCH_UP, ik: { foot1: MARCH_KNEE, foot2: [0, -4] } },
      { t: 300, ease: 'in', p: swap(MARCH_DN), ik: { foot1: [0, -4], foot2: [0, -4] } },
      { t: 330, ease: 'out', p: swap(MARCH_UP), ik: { foot1: [0, -4], foot2: MARCH_KNEE } },
    ],
  },

  'jog-in-place': {
    view: 'side', poster: 0,
    frames: [
      { t: 170, ease: 'out', pin: ['pelvis', 0, -89.4], p: JOG_A, ik: { foot1: [0, ballY(80)], foot2: JOG_LIFT } },
      { t: 160, ease: 'in', pin: ['pelvis', 0, -92.5], p: JOG_M, ik: { foot1: [-8, -17], foot2: [1, -14] } },
      { t: 170, ease: 'out', pin: ['pelvis', 0, -89.4], p: swap(JOG_A), ik: { foot1: JOG_LIFT, foot2: [0, ballY(80)] } },
      { t: 160, ease: 'in', pin: ['pelvis', 0, -92.5], p: swap(JOG_M), ik: { foot1: [1, -14], foot2: [-8, -17] } },
    ],
  },

  'jumping-jacks': {
    view: 'front', poster: 2,
    frames: [
      { t: 200, ease: 'in', p: { L_th: 0.97 } },
      { t: 190, ease: 'out', air: 13, p: { th: 9, sh: 5, ua: 95, fa: 105 } },
      { t: 190, ease: 'in', p: { th: 16, sh: 10, L_th: 0.96, ua: 164, fa: 174 } },
      { t: 190, ease: 'out', air: 13, p: { th: 9, sh: 5, ua: 95, fa: 105 } },
    ],
  },

  'step-jacks': {
    view: 'front', poster: 2,
    frames: [
      { t: 240, p: SJ_IN },
      { t: 230, ease: 'out', anchor: ['pelvis', -6], p: SJ_MID },
      { t: 210, ease: 'in', hold: 90, anchor: ['pelvis', -10.5], p: SJ_OUT },
      { t: 230, ease: 'out', anchor: ['pelvis', -6], p: SJ_MID },
      { t: 240, p: SJ_IN },
      { t: 230, ease: 'out', anchor: ['pelvis', 6], p: fmirror(SJ_MID) },
      { t: 210, ease: 'in', hold: 90, anchor: ['pelvis', 10.5], p: fmirror(SJ_OUT) },
      { t: 230, ease: 'out', anchor: ['pelvis', 6], p: fmirror(SJ_MID) },
    ],
  },

  'high-knees': {
    view: 'side', poster: 0,
    frames: [
      { t: 150, ease: 'out', pin: ['pelvis', 0, -91.5], p: HK_A, ik: { foot1: HK_UP, foot2: [0, BALL] } },
      { t: 130, ease: 'in', pin: ['pelvis', 0, -90.5], p: HK_B, ik: { foot1: [0, BALL], foot2: HK_LIFT } },
      { t: 150, ease: 'out', pin: ['pelvis', 0, -91.5], p: swap(HK_A), ik: { foot1: [0, BALL], foot2: HK_UP } },
      { t: 130, ease: 'in', pin: ['pelvis', 0, -90.5], p: swap(HK_B), ik: { foot1: HK_LIFT, foot2: [0, BALL] } },
    ],
  },

  'butt-kicks': {
    view: 'side', poster: 0,
    frames: [
      { t: 110, ease: 'out', pin: ['pelvis', 0, -90.5], p: { tor: 176, ft1: -128, ft2: 78, ...BK_ARMS[0] }, ik: { foot1: BK_T, foot2: BK_G } },
      { t: 100, ease: 'in', pin: ['pelvis', 0, -91.2], p: { tor: 176, ft1: -10, ft2: 78, ...BK_ARMS[1] }, ik: { foot1: BK_MD, foot2: BK_G } },
      { t: 100, ease: 'linear', pin: ['pelvis', 0, -92.4], p: { tor: 176, ft1: 78, ft2: 22, ...BK_ARMS[2] }, ik: { foot1: BK_G, foot2: BK_MU } },
      { t: 110, ease: 'out', pin: ['pelvis', 0, -90.5], p: { tor: 176, ft1: 78, ft2: -128, ...BK_ARMS[3] }, ik: { foot1: BK_G, foot2: BK_T } },
      { t: 100, ease: 'in', pin: ['pelvis', 0, -91.2], p: { tor: 176, ft1: 78, ft2: -10, ...BK_ARMS[4] }, ik: { foot1: BK_G, foot2: BK_MD } },
      { t: 100, ease: 'linear', pin: ['pelvis', 0, -92.4], p: { tor: 176, ft1: 22, ft2: 78, ...BK_ARMS[5] }, ik: { foot1: BK_MU, foot2: BK_G } },
    ],
  },

  'jump-rope': {
    view: 'side', anchor: ['pelvis', 0], poster: 1, props: [{ type: 'rope', phase: 0.5 }],
    frames: [
      { t: 230, ease: 'in', p: { tor: 178, th: 7, sh: -7, ft: 80, ua1: 12, fa1: 64, ua2: 8, fa2: 60 } },
      { t: 230, ease: 'out', air: 10, p: { tor: 179, th: 2, sh: -2, ft: 52, ua1: 12, fa1: 64, ua2: 8, fa2: 60 } },
    ],
  },

  'skaters': {
    view: 'front', poster: 0,
    frames: [
      { t: 240, ease: 'in', hold: 110, anchor: ['pelvis', -38], p: SK_A },
      { t: 230, ease: 'out', air: 16, anchor: ['pelvis', 0], p: SK_M },
      { t: 240, ease: 'in', hold: 110, anchor: ['pelvis', 38], p: fmirror(SK_A) },
      { t: 230, ease: 'out', air: 16, anchor: ['pelvis', 0], p: fmirror(SK_M) },
    ],
  },

  'shadow-boxing': {
    view: 'front', poster: 1,
    frames: [
      { t: 220, hold: 90, p: GUARD },
      { t: 150, ease: 'out', hold: 40, p: JAB },
      { t: 190, p: GUARD },
      { t: 160, ease: 'out', hold: 40, p: CROSS },
      { t: 210, hold: 60, p: { ...GUARD, L_th1: 0.92, L_th2: 0.92 } },
    ],
  },

  'mountain-climbers': {
    view: 'side', pin: ['shoulder1', 120, -58.5], poster: 0, ik: { hand1: [120, -4.5], hand2: [120, -4.5] },
    frames: [
      { t: 150, ease: 'out', p: MC_A, ik: { foot1: MC_KNEE, foot2: MC_BACK } },
      { t: 130, ease: 'in', p: MC_M, ik: { foot1: MC_M1, foot2: MC_M2 } },
      { t: 150, ease: 'out', p: swap(MC_A), ik: { foot1: MC_BACK, foot2: MC_KNEE } },
      { t: 130, ease: 'in', p: swap(MC_M), ik: { foot1: MC_M2, foot2: MC_M1 } },
    ],
  },

  // ---- mobility ----
  'arm-circles': { view: 'front', poster: 0, frames: ARM_CIRCLE },

  'arm-swings': {
    view: 'front', poster: 0,
    frames: [
      { t: 620, hold: 60, p: { ua: 98, fa: 104, L_ua: 0.97, L_fa: 0.95, hd: -3 } },
      { t: 620, hold: 60, p: { ua: -72, fa: -84, L_ua: 0.72, L_fa: 0.78, hd: 4 } },
    ],
  },

  'band-pull-aparts': {
    view: 'front', poster: 1, props: [{ type: 'band', from: 'hand2', to: 'hand1' }],
    frames: [
      { t: 1100, hold: 200, p: { ua: 82, fa: 84, L_ua: 0.12, L_fa: 0.14 } },
      { t: 900, hold: 350, ease: 'out', p: { ua: 89, fa: 90, L_ua: 1, L_fa: 1, hd: -2 } },
    ],
  },

  'cat-cow': {
    view: 'side', anchor: ['knee1', 0], ik: { hand1: [46, -4.5], hand2: [46, -4.5] }, props: [MAT], poster: 0,
    frames: [
      { t: 1500, hold: 400, p: P(POSES.allFours, { tor: 94, bend: 13, hd: 22 }) },
      { t: 1500, hold: 400, p: P(POSES.allFours, { tor: 103.5, bend: -11, hd: -16 }) },
    ],
  },

  'inchworm': { view: 'side', anchor: ['toe1', INCH_TOE], props: [{ type: 'mat', x: -20, w: 190 }], poster: 9, frames: INCH },

  'scap-push-ups': {
    view: 'side', anchor: ['toe1', 0], ik: { hand1: [121.5, -4.5], hand2: [121.5, -4.5] }, props: [{ type: 'mat', x: -20, w: 160 }], poster: 1,
    frames: [
      { t: 850, hold: 250, p: SCAP_PUSH },
      { t: 850, hold: 250, p: SCAP_SINK },
    ],
  },

  'ytw-raises': {
    view: 'front', poster: 1,
    frames: [
      { t: 700, hold: 150, p: YTW_DOWN },
      { t: 900, hold: 350, p: YTW_Y },
      { t: 750, hold: 120, p: YTW_DOWN },
      { t: 850, hold: 350, p: YTW_T },
      { t: 750, hold: 120, p: YTW_DOWN },
      { t: 850, hold: 400, p: YTW_W },
    ],
  },

  'leg-swings': {
    view: 'side', anchor: ['ankle2', 0], poster: 0,
    frames: [
      { t: 380, ease: 'out', p: LS_FWD },
      { t: 360, ease: 'in', p: LS_MID },
      { t: 380, ease: 'out', p: LS_BACK },
      { t: 360, ease: 'in', p: LS_MID },
    ],
  },

  'air-squats': {
    view: 'side', poster: 1,
    frames: [
      { t: 900, hold: 250, p: { ua: 8, fa: 14 } },
      { t: 1100, hold: 150, p: SQUAT_DOWN },
    ],
  },

  'alt-reverse-lunges': {
    view: 'side', poster: 2,
    frames: [...reverseLunge('foot1', 'foot2'), ...reverseLunge('foot2', 'foot1')],
  },

  'hip-circles': { view: 'front', poster: 3, frames: HIP_CIRCLE },

  'glute-bridges': {
    view: 'side', pin: ['shoulder1', 0, -12.5], ik: { foot1: [95, -4], foot2: [92, -4] }, props: [{ type: 'mat', x: -40, w: 160 }], poster: 1,
    frames: [
      { t: 1100, hold: 300, p: P(POSES.supine, BRIDGE_ARMS) },
      { t: 1000, hold: 600, ease: 'out', p: P(POSES.supine, BRIDGE_ARMS, { tor: -62, hd: 38 }) },
    ],
  },

  'worlds-greatest-stretch': {
    view: 'side', anchor: ['ankle1', 0], poster: 1, props: [{ type: 'mat', x: -130, w: 175 }],
    frames: [
      { t: 1100, hold: 500, p: { ...WGS_BASE, ua2: 10, fa2: 10, hd: 6 }, ik: { ...WGS_IK, hand2: [14, -4.5] } },
      { t: 1300, hold: 900, p: { ...WGS_BASE, tor: 106, ua2: 178, fa2: 180, hd: -34 }, ik: { ...WGS_IK, hand2: null } },
    ],
  },

  'good-mornings': {
    view: 'side', poster: 1,
    frames: [
      { t: 1200, hold: 300, p: GM_UP },
      { t: 1400, hold: 200, p: GM_DOWN },
    ],
  },

  'lateral-lunges': {
    view: 'front', poster: 2,
    frames: [
      { t: 500, hold: 150, anchor: ['pelvis', 0], p: { ...LL_ARMS } },
      { t: 400, ease: 'out', anchor: ['pelvis', -20], p: LL_STEP },
      { t: 600, ease: 'in', hold: 300, anchor: ['pelvis', -61.5], p: LL_SIT },
      { t: 700, ease: 'out', anchor: ['pelvis', -20], p: LL_STEP },
      { t: 500, hold: 150, anchor: ['pelvis', 0], p: { ...LL_ARMS } },
      { t: 400, ease: 'out', anchor: ['pelvis', 20], p: fmirror(LL_STEP) },
      { t: 600, ease: 'in', hold: 300, anchor: ['pelvis', 61.5], p: fmirror(LL_SIT) },
      { t: 700, ease: 'out', anchor: ['pelvis', 20], p: fmirror(LL_STEP) },
    ],
  },

  'calf-raises': {
    view: 'side', anchor: ['toe1', 14], poster: 1,
    frames: [
      { t: 1500, hold: 250, ease: 'inout', p: { ft: 90, ua: 5, fa: 10 } },
      { t: 700, hold: 400, ease: 'out', p: { ft: 42, tor: 181, ua: 5, fa: 10 } },
    ],
  },

  'dead-bug': {
    view: 'side', pin: ['shoulder1', 0, -12.5], props: [{ type: 'mat', x: -70, w: 190 }], poster: 1,
    frames: [
      { t: 900, hold: 150, p: DB_TOP },
      { t: 1000, hold: 250, p: DB_EXT },
      { t: 900, hold: 150, p: DB_TOP },
      { t: 1000, hold: 250, p: swap(DB_EXT) },
    ],
  },

  'bird-dog': {
    view: 'side', pin: ['pelvis', 0, -51], props: [{ type: 'mat', x: -95, w: 200 }], poster: 1,
    frames: [
      { t: 900, hold: 150, p: BD_T, ik: BD_HANDS },
      { t: 1000, hold: 600, p: BD_A, ik: { ...BD_HANDS, hand1: null } },
      { t: 900, hold: 150, p: BD_T, ik: BD_HANDS },
      { t: 1000, hold: 600, p: swap(BD_A), ik: { ...BD_HANDS, hand2: null } },
    ],
  },

  'plank': {
    view: 'side', anchor: ['toe1', 0], props: [{ type: 'mat', x: -20, w: 150 }], poster: 0,
    frames: [
      { t: 1800, p: POSES.forearmPlank },
      { t: 1800, p: P(POSES.forearmPlank, { tor: 97.5, bend: 0.8, hd: 2 }) },
    ],
  },

  'superman': {
    view: 'side', pin: ['pelvis', 0, -12.5], props: [{ type: 'mat', x: -100, w: 210 }], poster: 1,
    frames: [
      { t: 900, hold: 500, p: SUP_DOWN },
      { t: 900, hold: 1000, p: SUP_UP },
    ],
  },

  // ---- core ----
  'russian-twist': {
    view: 'front', pin: ['pelvis', 0, -12], props: [{ type: 'mat', x: -70, w: 140 }], poster: 0,
    frames: [
      { t: 620, hold: 120, p: RT_L, ik: RT_IK_L },
      { t: 620, hold: 120, p: fmirror(RT_L), ik: { hand1: [30, -27, -1], hand2: [34, -24, 1] } },
    ],
  },

  'bicycle-crunch': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 0,
    frames: [
      { t: 650, hold: 120, p: BC_A },
      { t: 650, hold: 120, p: { ...swap(BC_A), tor: -116 } },
    ],
  },

  'hollow-hold': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 0,
    frames: [
      { t: 1800, p: HOLLOW },
      { t: 1800, p: { ...HOLLOW, bend: 4.3, th: 107.5, sh: 107.5, tor: -105, ua: -111, fa: -109 } },
    ],
  },

  'leg-raises': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 1,
    frames: [
      { t: 1400, hold: 200, p: LR_DOWN },
      { t: 1100, hold: 250, p: LR_UP },
    ],
  },

  'side-plank': {
    view: 'front', pin: ['pelvis', 0, -37], ik: { hand1: [-48.5, -4.5] }, props: [{ type: 'mat', x: -70, w: 170 }], poster: 0,
    frames: [
      { t: 1800, p: SP },
      { t: 1800, pin: ['pelvis', 0, -38.2], p: { ...SP, tor: -104.6, th: 74.2, sh: 74.2, hd: -2, ua2: 177, fa2: 178 } },
    ],
  },

  'flutter-kicks': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 200 }], poster: 0,
    frames: [
      { t: 260, p: { ...FK_BASE, th1: 104, sh1: 104, ft1: 192, th2: 94, sh2: 94, ft2: 182 } },
      { t: 260, p: { ...FK_BASE, th2: 104, sh2: 104, ft2: 192, th1: 94, sh1: 94, ft1: 182 } },
    ],
  },

  // ---- cool-down ----
  'childs-pose': {
    view: 'side', pin: ['pelvis', 0, -18], props: [{ type: 'mat', x: -60, w: 190 }], poster: 0,
    frames: [
      { t: 1900, p: CHILD },
      { t: 1900, p: { ...CHILD, bend: 6, tor: 86.5, hd: -13 } },
    ],
  },

  'cobra-stretch': {
    view: 'side', pin: ['pelvis', 0, -12.5], ik: { hand1: [34, -4.5], hand2: [34, -4.5] }, props: [{ type: 'mat', x: -100, w: 200 }], poster: 1,
    frames: [
      { t: 1300, hold: 500, p: COBRA_DOWN },
      { t: 1500, hold: 300, p: COBRA_UP },
      { t: 1600, hold: 300, p: { ...COBRA_UP, tor: 121, bend: -7, hd: -7 } },
    ],
  },

  'quad-stretch': {
    view: 'side', anchor: ['ankle2', 0], ik: { hand1: QUAD_HAND }, poster: 0,
    frames: [
      { t: 1800, p: QUAD },
      { t: 1800, p: { ...QUAD, tor: 181, ua2: 86, fa2: 90, hd: -2 } },
    ],
  },

  'hamstring-stretch': {
    view: 'side', pin: ['pelvis', 0, -12], props: [{ type: 'mat', x: -30, w: 160 }], poster: 1,
    frames: [
      { t: 1400, hold: 300, p: { ...HAM_LEGS, tor: 168, ua: 160, fa: 166 } },
      { t: 1700, hold: 400, p: HAM_FOLD },
      { t: 1800, p: { ...HAM_FOLD, tor: 109, bend: 8, ua: 78, fa: 70 } },
      { t: 1800, hold: 200, p: HAM_FOLD },
    ],
  },

  'figure-four': {
    view: 'side', pin: SUPINE_PIN, props: [{ type: 'mat', x: -60, w: 190 }], poster: 0,
    frames: [
      { t: 1900, ...f4(-158, -96) },
      { t: 1900, ...f4(-166, -98) },
    ],
  },

  'chest-opener': {
    view: 'side', poster: 1,
    frames: [
      { t: 1300, hold: 300, p: CHEST_A },
      { t: 1500, hold: 900, p: CHEST_B },
      { t: 1700, hold: 300, p: { ...CHEST_B, ua: -46, fa: -44, bend: -2, hd: -6 } },
    ],
  },

  'tricep-stretch': {
    view: 'side', ik: { hand2: [TRI_ELBOW[0] + 3, TRI_ELBOW[1] + 2] }, poster: 0,
    frames: [
      { t: 1800, p: TRI },
      { t: 1800, p: { ...TRI, ua1: 176, fa1: -10, hd: 10, tor: 179 } },
    ],
  },

  'downward-dog': {
    view: 'side', pin: ['pelvis', ...DD_PEL], ik: { hand1: DD_HAND, hand2: DD_HAND }, props: [{ type: 'mat', x: -30, w: 160 }], poster: 0,
    frames: [
      { t: 900, hold: 500, p: { ...DD, ft1: 66, ft2: 66 }, ik: { foot1: ddFoot(66), foot2: ddFoot(66) } },
      { t: 800, hold: 250, p: { ...DD, ft1: 70, ft2: 38 }, ik: { foot1: ddFoot(70), foot2: ddFoot(38) } },
      { t: 800, hold: 250, p: { ...DD, ft1: 38, ft2: 70 }, ik: { foot1: ddFoot(38), foot2: ddFoot(70) } },
    ],
  },

  'hip-flexor-stretch': {
    view: 'side', ik: { foot1: [60, -4] }, props: [{ type: 'mat', x: -80, w: 170 }], poster: 1,
    frames: [
      { t: 1700, hold: 300, pin: ['pelvis', ...HF_A.pel], p: { ...HF, th2: HF_A.th2, tor: 180 } },
      { t: 1800, hold: 700, pin: ['pelvis', ...HF_B.pel], p: { ...HF, th2: HF_B.th2, tor: 183, bend: -2, hd: -3 } },
    ],
  },

  'cross-body-stretch': {
    view: 'front', ik: { hand2: [8, -134, 1] }, poster: 0,
    frames: [
      { t: 1800, p: XB },
      { t: 1800, p: { ...XB, ua1: 92, fa1: 93, hd: -6 }, ik: { hand2: [6, -135, 1] } },
    ],
  },
};
