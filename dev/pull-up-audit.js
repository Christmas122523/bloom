// Geometry and targets for docs/specs/pull-ups.md. Distances in metres.
// The bar is horizontal along world X. Read the actual prop, not a hand target.
import { Vector3 } from '../vendor/three/three.module.js';
const pos = bone => bone.getWorldPosition(new Vector3());
const delta = (a, b) => a.clone().sub(b);
const degrees = 180 / Math.PI;
const angle = (a, b) => degrees * a.angleTo(b);
const max = xs => Math.max(...xs), min = xs => Math.min(...xs);
const span = xs => max(xs) - min(xs);

export function pullSetup(f) {
  let prop, body, hands;
  f.scene.traverseVisible(o => {
    if (o.geometry?.type === 'CylinderGeometry' && Math.abs(Math.sin(o.rotation.z)) > .99) prop = o;
    // The fitted rig attaches its articulated hands as a non-indexed triangle list.
    if (o.isSkinnedMesh && !o.geometry.index && o !== f.rig.mesh && !o.geometry.attributes.muscle0) hands = o;
    if (o.isSkinnedMesh && o.geometry.attributes.muscle0 && o !== f.rig.mesh) body = o;
  });
  if (!prop) throw Error('Pull-up check needs a horizontal bar');
  const jaw = [], feet = [];
  if (body) {
    // Fitted athlete in bind space. Use the underside of the forward jaw.
    const p = body.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i)) < .015 && p.getZ(i) > .025 && p.getY(i) > 1.49 && p.getY(i) < 1.52) jaw.push(i);
      if (p.getY(i) < .1) feet.push(i);
    }
    if (!jaw.length || !feet.length) throw Error('Check fitted athlete landmarks');
  }
  return { bar: pos(prop), radius: prop.geometry.parameters.radiusTop, body, hands, jaw, feet };
}

export function pullFrame({ P, M }, rig, bind, setup) {
  const { bar, radius, body, hands, jaw, feet } = setup;
  const q = rig.bones.Bip01_Head.getWorldQuaternion(rig.bones.Bip01_Head.quaternion.clone());
  const face = bind.headFwd.clone().applyQuaternion(q);
  const up = bind.headUp.clone().applyQuaternion(q);
  const chin = P.head.clone().addScaledVector(face, .03).addScaledVector(up, -.03);
  const v = new Vector3();
  const height = i => body.localToWorld(body.getVertexPosition(i, v)).y;
  M.chinProxy = chin.y - bar.y;
  M.chin = (body ? min(jaw.map(height)) : chin.y) - bar.y;
  M.chinClear = M.chin - radius;
  M.floor = body ? min(feet.map(height)) : Math.min(M.toeH1, M.toeH2);
  if (hands && body) {
    M.intrusion = 0;
    for (let i = 0; i < hands.geometry.attributes.position.count; i++) {
      hands.localToWorld(hands.getVertexPosition(i, v));
      M.intrusion = Math.max(M.intrusion, radius - Math.hypot(v.y - bar.y, v.z - bar.z));
    }
  }
  M.pitch = Math.asin(face.y) * degrees;
  M.depth = P.pelvis.z;
  M.width = Math.abs(P.palm1.x - P.palm2.x);
  const axis = delta(P.shoulder2, P.shoulder1);
  M.grip = M.width / axis.length();
  M.twist = Math.abs(Math.atan2(axis.z, axis.x) * degrees);
  M.roll = Math.abs(Math.asin(axis.y / axis.length()) * degrees);
  M.shoulderDiff = Math.abs(axis.y);
  for (const s of [1, 2]) {
    const bone = n => pos(rig.bones['Bip01_' + (s === 1 ? 'R_' : 'L_') + n]);
    const elbow = bone('Forearm'), shoulder = P['shoulder' + s], palm = P['palm' + s];
    M['elbow' + s] = angle(delta(shoulder, elbow), delta(bone('Hand'), elbow));
    M['arm' + s] = angle(delta(elbow, shoulder), delta(P.pelvis, P.neck));
    M['shrug' + s] = P.head.y - shoulder.y; // head pivot as ear proxy
    M['offset' + s] = Math.hypot(palm.y - bar.y, palm.z - bar.z);
    M['slide' + s] = palm.x;
  }
  M.elbowDiff = Math.abs(M.elbow1 - M.elbow2);
  for (const k of ['palm', 'ankle']) {
    const a = P[k + 1], b = P[k + 2];
    M[k + 'Diff'] = Math.hypot(a.x + b.x - 2 * P.pelvis.x, a.y - b.y, a.z - b.z);
  }
}

export function pullChecks(S, compiled) {
  const frames = S.map(x => x.M), values = k => frames.map(m => m[k]);
  const lo = k => min(values(k)), hi = k => max(values(k));
  const bottom = frames.find(m => m.pelvisH === lo('pelvisH'));
  const top = frames.find(m => m.pelvisH === hi('pelvisH'));
  const results = [];
  function check(why, value, unit, lower, upper, sev = 1, side = 0) {
    if (!Number.isFinite(value)) throw Error('Missing measurement for ' + why);
    results.push({ rule: { why, unit, sev }, value, side, ok: value >= lower && value <= upper });
  }
  const cm = (why, v, l, h = Infinity, sev, s) => check(why, 100 * v, ' cm', l, h, sev, s);
  const deg = (why, v, l, h, sev, s) => check(why, v, '?', l, h, sev, s);
  cm('Chin above bar centre at top (>= 0)', top.chin, 0, Infinity, 3);
  if (bottom.intrusion != null) {
    // Visual tolerance for skin compression, separate from the pose spec.
    check('Hand inside bar (visual limit 3)', hi('intrusion') * 1000, ' mm', 0, 3, 2);
  }
  cm('Pelvis rise (>= 38)', span(values('pelvisH')), 38, Infinity, 3);
  cm('Lowest foot clearance (>= 10)', lo('floor'), 10, Infinity, 3);
  cm('Front to back sway (<= 5)', span(values('depth')), 0, 5);
  deg('Maximum torso lean (<= 20)', hi('trunk'), 0, 20);
  deg('Upward head pitch at top (<= 15)', top.pitch, -Infinity, 15);
  cm('Shoulder height difference (<= 2)', hi('shoulderDiff'), 0, 2);
  deg('Elbow asymmetry (<= 8)', hi('elbowDiff'), 0, 8);
  deg('Shoulder line twist (<= 6)', hi('twist'), 0, 6);
  deg('Shoulder line roll (<= 4)', hi('roll'), 0, 4);
  cm('Mirrored palms (<= 3)', hi('palmDiff'), 0, 3);
  cm('Mirrored ankles (<= 4)', hi('ankleDiff'), 0, 4);
  check('Minimum grip ratio (>= 1.2)', lo('grip'), 'x', 1.2, Infinity);
  check('Maximum grip ratio (<= 1.5)', hi('grip'), 'x', 0, 1.5);
  for (const s of [1, 2]) {
    deg('Hang elbow (minimum 155)', bottom['elbow'+s], 155, 180, 3, s);
    deg('Top elbow (50 to 80)', top['elbow'+s], 50, 80, 1, s);
    deg('Hang arm elevation (160 to 170)', bottom['arm'+s], 160, 170, 1, s);
    deg('Top arm elevation (30 to 50)', top['arm'+s], 30, 50, 1, s);
    cm('Head pivot to shoulder at top (>= 4)', top['shrug'+s], 4, Infinity, 1, s);
    cm('Palm centre to bar axis (<= 1, proxy)', hi('offset'+s), 0, 1, 3, s);
    cm('Lateral palm slide (<= 1)', span(values('slide'+s)), 0, 1, 3, s);
    for (const joint of ['hip','knee']) {
      const k = joint+s;
      deg(joint + ' deviation from bent-leg start (<= 10)', max(values(k).map(v => Math.abs(v-bottom[k]))), 0, 10, 1, s);
    }
    // Dimensionless estimates from the project spec, not physiological readings.
    check('Lat shortening estimate (>= 0.25)', .0035*(bottom['arm'+s]-top['arm'+s]), '', .25, Infinity, 3, s);
    check('Biceps shortening estimate (>= 0.15)', .002*(bottom['elbow'+s]-top['elbow'+s]), '', .15, Infinity, 1, s);
  }
  // Current loop starts in the hang. Ignore the first millimetre of motion.
  const start = frames.findIndex(m => m.pelvisH > bottom.pelvisH+.001);
  const peak = frames.findIndex(m => m.pelvisH >= top.pelvisH-.001);
  let rise = 0;
  for (const m of frames.slice(Math.max(0,start-1), peak)) {
    if (Math.min(m.elbow1,m.elbow2) < 160) break;
    rise = Math.max(rise, m.pelvisH-bottom.pelvisH);
  }
  cm('Rise before elbows bend below 160 degrees (3 to 6)', rise, 3, 6, 2);
  // The authored three poses are hang, shoulder set, top. Holds are separate.
  const moves = compiled.segs.filter(s => s.a !== s.b);
  if (moves.length === 3 && moves.map(s => s.b).join() === '1,2,0') {
    const [, pull, lower] = moves.map(s => s.dur / 1000);
    check('Pull after shoulder set (0.8 to 1.2)', pull, ' s', .8, 1.2);
    check('Descent (>= 1.3)', lower, ' s', 1.3, Infinity);
    check('Descent / pull (>= 1.3)', lower / pull, 'x', 1.3, Infinity);
  } else {
    check('Review timing after phase layout change', moves.length, ' transitions', Infinity, Infinity);
  }
  return results;
}
