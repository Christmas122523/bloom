// Geometry and targets for docs/specs/pull-ups.md. Distances in metres.
// The bar is horizontal along world X. Read the actual prop, not a hand target.
import { phases, derive, targets } from './spec-targets/pull-ups.mjs';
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
    if (o.isSkinnedMesh && o.name === 'BarGrip') hands = o;
    if (o.isSkinnedMesh && o.name === 'Athlete') body = o;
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
    if (!jaw.length || !feet.length || !hands) throw Error('Check fitted athlete landmarks');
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
  M.barTop = bar.y + radius;
  M.shoulderH = (P.shoulder1.y + P.shoulder2.y) / 2;
  M.shoulderBelowBar = M.barTop - M.shoulderH;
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
  const bottom = frames[0];
  const peak = hi('pelvisH');
  const top = frames.find(m => m.pelvisH === peak);
  const results = [];
  function check(why, value, unit, lower, upper, sev = 2, side = 0) {
    if (!Number.isFinite(value)) throw Error('Missing measurement for ' + why);
    results.push({ rule: { why, unit, sev }, value, side, ok: value >= lower && value <= upper });
  }
  const cm = (why, v, l, h = Infinity, sev, s) => check(why, 100 * v, ' cm', l, h, sev, s);
  const deg = (why, v, l, h, sev, s) => check(why, v, '\u00b0', l, h, sev, s);
  cm('Chin above bar surface (0 to 8)', top.chinClear, 0, 8, 3);
  if (bottom.intrusion != null) {
    // Visual tolerance for skin compression, separate from the pose spec.
    check('Hand inside bar (visual limit 3)', hi('intrusion') * 1000, ' mm', 0, 3, 2);
  }
  cm('Pelvis rise (>= 38)', span(values('pelvisH')), 38, Infinity, 3);
  cm('Lowest foot clearance (>= 10)', lo('floor'), 10, Infinity, 3);
  cm('Front to back sway (<= 5)', span(values('depth')), 0, 5);
  deg('Top lean (8 to 15)', top.trunk, 8, 15, 2);
  deg('Top lean maximum (20)', top.trunk, 0, 20, 2);
  deg('Hang lean (0 to 5)', bottom.trunk, 0, 5, 2);
  deg('Upward head pitch at top (<= 15)', top.pitch, -Infinity, 15);
  cm('Shoulder height difference (<= 2)', hi('shoulderDiff'), 0, 2);
  deg('Elbow asymmetry (<= 8)', hi('elbowDiff'), 0, 8);
  deg('Shoulder line twist (<= 6)', hi('twist'), 0, 6);
  deg('Shoulder line roll (<= 4)', hi('roll'), 0, 4);
  cm('Mirrored palms (<= 3)', hi('palmDiff'), 0, 3);
  cm('Mirrored ankles (<= 4)', hi('ankleDiff'), 0, 4);
  check('Minimum grip ratio (>= 1.35)', lo('grip'), 'x', 1.35, Infinity, 2);
  check('Maximum grip ratio (<= 1.65)', hi('grip'), 'x', 0, 1.65, 2);
  check('Wide grip limit (1.9)', hi('grip'), 'x', 0, 1.9, 3);
  for (const s of [1, 2]) {
    deg('Hang elbow (minimum 155)', bottom['elbow'+s], 155, 180, 3, s);
    deg('Hang elbow (target 165)', bottom['elbow'+s], 165, 180, 2, s);
    deg('Top elbow (50 to 80)', top['elbow'+s], 50, 80, 2, s);
    deg('Hang arm elevation (160 to 170)', bottom['arm'+s], 160, 170, 2, s);
    deg('Top arm elevation (30 to 50)', top['arm'+s], 30, 50, 2, s);
    cm('Head pivot to shoulder at top (>= 4)', top['shrug'+s], 4, Infinity, 2, s);
    cm('Palm centre to bar axis (<= 1, proxy)', hi('offset'+s), 0, 1, 3, s);
    cm('Lateral palm slide (<= 1)', span(values('slide'+s)), 0, 1, 3, s);
    deg('Hollow hip minimum (160)', lo('hip'+s), 160, 180, 2, s);
    deg('Hollow hip low (>= 165)', lo('hip'+s), 165, 180, 2, s);
    deg('Hollow hip high (<= 172)', hi('hip'+s), 0, 172, 2, s);
    deg('Straight knee (>= 170)', lo('knee'+s), 170, 180, 2, s);
    deg('Knee change (<= 10)', span(values('knee'+s)), 0, 10, 2, s);
    cm('Toe clearance (>= 10)', lo('toeH'+s), 10, Infinity, 3, s);
    // Dimensionless estimates from the project spec, not physiological readings.
    check('Lat shortening estimate (>= 0.25)', .0035*(bottom['arm'+s]-top['arm'+s]), '', .25, Infinity, 3, s);
    check('Biceps shortening estimate (>= 0.15)', .002*(bottom['elbow'+s]-top['elbow'+s]), '', .15, Infinity, 2, s);
  }
  // Compare each shoulder with its own hang position. Absolute head-to-arm
  // distance alone can pass even when the shoulder barely depresses.
  const timed = frames.map((m, i) => ({ ...m, t: i * compiled.cycle / (frames.length - 1) / 1000 }));
  const relative = derive(timed, phases(timed));
  for (const row of targets.filter(r => r.id === 'shrugSet' || r.id === 'shrugTop')) {
    for (const side of [1, 2]) {
      const [low, high] = row.range;
      check(row.label + ' (' + low + ' to ' + high + ')', relative[row.metric + side] * row.scale,
        ' ' + row.unit, low, high, row.sev === 'must' ? 3 : 2, side);
    }
  }
  const moves = compiled.segs.filter(s => s.a !== s.b);
  let rise = 0;
  const setEnd = moves[0]?.dur ?? 0;
  const setFrames = frames.slice(0, 1 + Math.round(setEnd / compiled.cycle * (frames.length - 1)));
  deg('Both elbows straight through shoulder set (>= 165)', min(setFrames.map(m => Math.min(m.elbow1, m.elbow2))), 165, 180, 2);
  cm('Shoulder rise at end of set (3 to 6)', setFrames.at(-1).shoulderH - bottom.shoulderH, 3, 6, 2);
  for (const m of frames) {
    if (Math.min(m.elbow1, m.elbow2) < 165 || m === top) break;
    rise = Math.max(rise, m.shoulderH - frames[0].shoulderH);
  }
  cm('Shoulder rise before elbows drop below 165 (3 to 6)', rise, 3, 6, 2);
  // Use observed movement boundaries, including easing at each end.
  for (const row of targets.filter(r => ['pullTime','lowerTime','lowerRatio'].includes(r.id))) {
    check(row.audit, relative[row.metric], row.unit === 's' ? ' s' : 'x', ...row.range, 2);
  }
  return results;
}
