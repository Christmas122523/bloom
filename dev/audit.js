// Bloom animation audit (dev only). For every exercise: samples the 3D rig over one loop, measures
// common animation glitches, renders filmstrips, and saves everything to dev/audit/out/ via serve.py.
//
// Metrics (all in metres / degrees, model is a ~1.65 m woman):
//   floor      body sinks below the floor (lowest skinned vertex < -1.5 cm)
//   float      nothing within 3 cm of the floor and the animation never pins/jumps (hovering)
//   footSlide  a foot touching the floor moves > 1.5 cm per 1/96 of the loop horizontally (skating)
//   handSlide  same for a hand on the floor (planks, push-ups, crawls)
//   pop        a joint jumps > 3.5x its usual per-step travel, > 4 cm, and > 1.8x both neighbouring steps (snap)
//   knee       knee bends backwards (> 8°) — hyperextension
//   elbow      elbow bends backwards (> 12°)
//   ankle      foot-shin angle outside 55°..165° (broken ankle look)
//   neck       head bent > 55° relative to the upper spine
//   clip       body parts pass through each other (capsule overlap deeper than half their radii)
//   prop       body vertices > 2.5 cm inside a bench / box / wall
//   robotic    'linear' easing or very even joint speeds (no acceleration / deceleration)
import { createFigure3D } from '../js/anim3d/figure3d.js';
import { ANIMS } from '../js/anim/anims.js';
import { EXERCISES } from '../js/data/exercises.js';
import * as THREE from '../vendor/three/three.module.js';

const q = new URLSearchParams(location.search);
const only = q.get('ids') ? q.get('ids').split(',') : null;
const TAG = q.get('tag') || 'current';
const FILM = q.get('nofilm') !== '1';
const MOCAP = q.get('mocap') ? Object.fromEntries(q.get('mocap').split(',').map(p => p.split(':'))) : {}; // id:clip → dev/mocap/video/<clip>.json
const N = 96;
const stage = document.getElementById('stage');
const status = document.getElementById('status');
const tbody = document.querySelector('#tbl tbody');
const V = () => new THREE.Vector3();
const wp = (o) => o.getWorldPosition(V());

const names = Object.fromEntries(EXERCISES.map(e => [e.id, e.name]));
const ids = (only || Object.keys(ANIMS)).filter(id => ANIMS[id]);

async function save(name, body, type) {
  await fetch('/__save/' + name, { method: 'POST', headers: { 'Content-Type': type }, body });
}

function segDist(p1, q1, p2, q2) {
  // closest distance between segments p1q1 and p2q2
  const d1 = V().subVectors(q1, p1), d2 = V().subVectors(q2, p2), r = V().subVectors(p1, p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s, t;
  if (a < 1e-9 && e < 1e-9) return p1.distanceTo(p2);
  if (a < 1e-9) { s = 0; t = THREE.MathUtils.clamp(f / e, 0, 1); }
  else {
    const c = d1.dot(r);
    if (e < 1e-9) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); }
    else {
      const b = d1.dot(d2), den = a * e - b * b;
      s = den > 1e-9 ? THREE.MathUtils.clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((b - c) / a, 0, 1); }
    }
  }
  const c1 = V().copy(p1).addScaledVector(d1, s), c2 = V().copy(p2).addScaledVector(d2, t);
  return c1.distanceTo(c2);
}

function angle(a, b) { return Math.acos(THREE.MathUtils.clamp(a.dot(b) / (a.length() * b.length() || 1), -1, 1)) * 180 / Math.PI; }

function makeSnap(rig) {
  const b = rig.bones;
  const side = s => (s === 1 ? 'R' : 'L');
  const B = (n, s) => b[`Bip01_${side(s)}_${n}`];
  return () => {
    rig.root.updateMatrixWorld(true);
    const P = {
      pelvis: wp(b.Bip01_Pelvis), spine2: wp(b.Bip01_Spine2), neck: wp(b.Bip01_Neck), head: wp(b.Bip01_Head),
    };
    for (const s of [1, 2]) {
      P['hip' + s] = wp(B('Thigh', s)); P['knee' + s] = wp(B('Calf', s)); P['ankle' + s] = wp(B('Foot', s));
      P['toe' + s] = rig.point('toe' + s); P['heel' + s] = rig.point('heel' + s);
      P['shoulder' + s] = wp(B('UpperArm', s)); P['elbow' + s] = wp(B('Forearm', s)); P['hand' + s] = wp(B('Hand', s));
      P['palm' + s] = rig.palm(s);
      P['uaQ' + s] = B('UpperArm', s).getWorldQuaternion(new THREE.Quaternion());
    }
    const head = P.head.clone().add(rig.headUpLocal.clone().multiplyScalar(0.08).applyQuaternion(b.Bip01_Head.getWorldQuaternion(new THREE.Quaternion())));
    P.headTop = head;
    let low = Infinity; const v = V();
    for (const [i] of rig.samples) { rig.mesh.getVertexPosition(i, v); rig.mesh.localToWorld(v); if (v.y < low) low = v.y; }
    P.low = low;
    return P;
  };
}

// biceps direction of each upper arm in bone-local space, captured in bind pose (T-pose, facing +Z)
function bicepsLocal(rig) {
  const out = {};
  for (const s of [1, 2]) {
    const ua = rig.bones[`Bip01_${s === 1 ? 'R' : 'L'}_UpperArm`];
    const qw = rig.bindUA?.[s];
    out[s] = new THREE.Vector3(0, 0, 1).applyQuaternion(qw.clone().invert());
  }
  return out;
}

function staticBoxes(scene, rig) {
  const boxes = [];
  scene.traverse(o => {
    if (!o.isMesh || o === rig.mesh) return;
    let p = o; while (p) { if (p === rig.root) return; p = p.parent; }
    const g = o.geometry?.type || '';
    if (/Circle|Plane/.test(g)) return;
    const bb = new THREE.Box3().setFromObject(o);
    const s = bb.getSize(V());
    if (Math.min(s.x, s.y, s.z) < 0.04) return; // bars, pegs, mats
    if (s.y < 0.15) return;                     // weights on the floor etc.
    boxes.push({ bb, o, key: bb.min.toArray().concat(bb.max.toArray()).map(n => n.toFixed(3)).join() });
  });
  return boxes;
}

async function auditOne(id) {
  stage.innerHTML = '';
  const spec = ANIMS[id];
  const mo = MOCAP[id] ? { mocap: `./mocap/video/${MOCAP[id]}.json` } : {};
  const fig = createFigure3D(stage, id, { autoplay: false, interactive: false, ...mo });
  await fig.ready;
  const f = fig._f, rig = f.rig, cycle = fig.duration;
  const snap = makeSnap(rig);
  rig.bindUA = null;
  // bind-pose upper-arm orientation for elbow direction checks
  if (!rig.bindUA) {
    rig.bindUA = {};
    rig.reset?.();
    rig.root.updateMatrixWorld(true);
    for (const s of [1, 2]) rig.bindUA[s] = rig.bones[`Bip01_${s === 1 ? 'R' : 'L'}_UpperArm`].getWorldQuaternion(new THREE.Quaternion());
    rig.headUpLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(rig.bones.Bip01_Head.getWorldQuaternion(new THREE.Quaternion()).invert());
  }
  const bic = bicepsLocal(rig);
  const usesPin = !mo.mocap && (!!spec.pin || spec.frames.some(fr => fr.pin || fr.air));
  const usesAir = !mo.mocap && spec.frames.some(fr => fr.air);
  const linear = mo.mocap ? 0 : spec.frames.filter(fr => fr.ease === 'linear').length;

  fig.seek(0);
  const boxes0 = staticBoxes(f.scene, rig);
  fig.seek(cycle * 0.5);
  const keys = new Set(staticBoxes(f.scene, rig).map(b => b.key));
  const boxes = boxes0.filter(b => keys.has(b.key));

  const S = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * cycle;
    fig.seek(t);
    const P = snap();
    // prop penetration (sampled vertices)
    let pen = 0;
    if (boxes.length) {
      const v = V();
      for (const [vi] of rig.samples) {
        rig.mesh.getVertexPosition(vi, v); rig.mesh.localToWorld(v);
        for (const { bb } of boxes) {
          if (!bb.containsPoint(v)) continue;
          const d = Math.min(v.x - bb.min.x, bb.max.x - v.x, v.y - bb.min.y, bb.max.y - v.y, v.z - bb.min.z, bb.max.z - v.z);
          if (d > pen) pen = d;
        }
      }
    }
    P.propPen = pen;
    P.t = t;
    S.push(P);
  }

  const issues = [];
  const add = (kind, sev, i, detail) => issues.push({ kind, sev, at: +(i / N).toFixed(3), ms: Math.round(S[i].t), detail });
  // group consecutive samples of the same kind into one issue (keep the worst)
  const runs = (kind, test, sevOf, detailOf) => {
    let cur = null;
    for (let i = 0; i < S.length; i++) {
      const v = test(i);
      if (v != null && v !== false) {
        if (!cur || v > cur.v) cur = { ...(cur || { start: i }), i, v };
        cur.end = i;
      } else if (cur) { add(kind, sevOf(cur.v), cur.i, detailOf(cur.v, cur)); cur = null; }
    }
    if (cur) add(kind, sevOf(cur.v), cur.i, detailOf(cur.v, cur));
  };
  const span = c => `${Math.round(S[c.start].t)}–${Math.round(S[c.end].t)} ms`;

  // floor / float
  runs('floor', i => (S[i].low < -0.015 ? -S[i].low : null), v => (v > 0.04 ? 3 : 2), (v, c) => `sinks ${(v * 100).toFixed(1)} cm into the floor (${span(c)})`);
  if (!usesPin) runs('float', i => (S[i].low > 0.03 ? S[i].low : null), v => (v > 0.06 ? 3 : 2), (v, c) => `hovers ${(v * 100).toFixed(1)} cm above the floor (${span(c)})`);

  // sliding contacts
  for (const s of [1, 2]) {
    for (const pt of ['heel', 'toe']) {
      runs('footSlide', i => {
        if (i === 0) return null;
        const a = S[i - 1][pt + s], b = S[i][pt + s];
        if (a.y > 0.02 || b.y > 0.02) return null;
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        return d > 0.015 ? d : null;
      }, v => (v > 0.03 ? 3 : 2), (v, c) => `${s === 1 ? 'right' : 'left'} ${pt} skates ${(v * 100).toFixed(1)} cm/step while on the floor (${span(c)})`);
    }
    runs('handSlide', i => {
      if (i === 0) return null;
      const a = S[i - 1]['palm' + s], b = S[i]['palm' + s];
      if (a.y > 0.05 || b.y > 0.05) return null;
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      return d > 0.012 ? d : null;
    }, v => (v > 0.03 ? 3 : 2), (v, c) => `${s === 1 ? 'right' : 'left'} hand slides ${(v * 100).toFixed(1)} cm/step while planted (${span(c)})`);
  }

  // pops
  const joints = ['pelvis', 'head', 'hand1', 'hand2', 'elbow1', 'elbow2', 'knee1', 'knee2', 'ankle1', 'ankle2'];
  for (const j of joints) {
    const steps = [];
    for (let i = 1; i < S.length; i++) steps.push(S[i][j].distanceTo(S[i - 1][j]));
    const sorted = [...steps].sort((a, b) => a - b);
    const p80 = sorted[Math.floor(sorted.length * 0.8)] || 0;
    steps.forEach((d, k) => {
      // a snap is a step much bigger than BOTH neighbours (smooth fast motion has similar neighbouring steps)
      const nb = Math.max(steps[(k - 1 + steps.length) % steps.length], steps[(k + 1) % steps.length]);
      if (d > 0.04 && d > 3.5 * Math.max(p80, 0.004) && d > 1.8 * nb && !usesAir) add('pop', d > 0.08 ? 3 : 2, k + 1, `${j} jumps ${(d * 100).toFixed(1)} cm in one step (usual ${(p80 * 100).toFixed(1)} cm)`);
    });
  }

  // joints
  for (const s of [1, 2]) {
    runs('knee', i => {
      const P = S[i], lat = V().subVectors(P.hip2, P.hip1).normalize();
      const th = V().subVectors(P['knee' + s], P['hip' + s]), sh = V().subVectors(P['ankle' + s], P['knee' + s]);
      const a = angle(th, sh), sign = V().crossVectors(th, sh).dot(lat);
      return a > 8 && sign < 0 ? a : null;
    }, v => (v > 15 ? 3 : 2), (v, c) => `${s === 1 ? 'right' : 'left'} knee bends backwards ${v.toFixed(0)}° (${span(c)})`);
    runs('elbow', i => {
      const P = S[i];
      const ua = V().subVectors(P['elbow' + s], P['shoulder' + s]), fa = V().subVectors(P['hand' + s], P['elbow' + s]);
      const a = angle(ua, fa);
      const bw = bic[s].clone().applyQuaternion(P['uaQ' + s]);
      const flex = fa.clone().normalize().dot(bw);
      return a > 12 && flex < -0.2 ? a : null;
    }, v => (v > 25 ? 3 : 2), (v, c) => `${s === 1 ? 'right' : 'left'} elbow bends backwards ${v.toFixed(0)}° (${span(c)})`);
    runs('ankle', i => {
      const P = S[i];
      const sh = V().subVectors(P['knee' + s], P['ankle' + s]), ft = V().subVectors(P['toe' + s], P['ankle' + s]);
      const a = angle(sh, ft);
      return a < 55 || a > 165 ? Math.abs(a - 110) : null;
    }, v => (v > 70 ? 3 : 2), (v, c) => `${s === 1 ? 'right' : 'left'} ankle at an extreme angle (${span(c)})`);
  }
  runs('neck', i => {
    const P = S[i];
    const a = angle(V().subVectors(P.neck, P.spine2), V().subVectors(P.headTop, P.neck));
    return a > 55 ? a : null;
  }, v => (v > 75 ? 3 : 2), (v, c) => `head bent ${v.toFixed(0)}° from the spine (${span(c)})`);

  // self-intersection (capsules)
  const caps = P => {
    const c = { torso: [P.pelvis, P.neck, 0.11], head: [P.neck, P.headTop, 0.1] };
    for (const s of [1, 2]) {
      c['thigh' + s] = [P['hip' + s], P['knee' + s], 0.07]; c['shin' + s] = [P['knee' + s], P['ankle' + s], 0.05];
      c['upperArm' + s] = [P['shoulder' + s], P['elbow' + s], 0.045]; c['forearm' + s] = [P['elbow' + s], P['palm' + s], 0.038];
    }
    return c;
  };
  const pairs = [];
  for (const s of [1, 2]) {
    for (const o of ['torso', 'head', 'thigh1', 'thigh2']) pairs.push(['forearm' + s, o]);
    pairs.push(['upperArm' + s, 'thigh' + s]);
    pairs.push(['shin' + s, 'torso'], ['thigh' + s, 'head'], ['shin' + s, 'head']);
  }
  pairs.push(['shin1', 'shin2'], ['thigh1', 'thigh2'], ['forearm1', 'forearm2'], ['shin1', 'thigh2'], ['shin2', 'thigh1']);
  for (const [a, b] of pairs) {
    runs('clip', i => {
      const c = caps(S[i]), A = c[a], B = c[b];
      const d = segDist(A[0], A[1], B[0], B[1]), r = A[2] + B[2];
      const depth = r - d;
      return depth > 0.5 * r ? depth : null;
    }, v => (v > 0.07 ? 3 : 2), (v, c) => `${a} passes through ${b} (${(v * 100).toFixed(1)} cm overlap, ${span(c)})`);
  }

  // props
  runs('prop', i => (S[i].propPen > 0.025 ? S[i].propPen : null), v => (v > 0.06 ? 3 : 2), (v, c) => `body ${(v * 100).toFixed(1)} cm inside the bench/box/wall (${span(c)})`);

  // robotic timing
  if (linear) add('robotic', 1, 0, `${linear} of ${spec.frames.length} keyframes use linear easing`);

  // speed profile: how much joints accelerate/decelerate (low = mechanical)
  const sp = [];
  for (let i = 1; i < S.length; i++) sp.push(joints.reduce((m, j) => m + S[i][j].distanceTo(S[i - 1][j]), 0));
  const mean = sp.reduce((a, b) => a + b, 0) / sp.length;
  const cv = Math.sqrt(sp.reduce((a, b) => a + (b - mean) ** 2, 0) / sp.length) / (mean || 1);

  // filmstrips
  let film = null;
  if (FILM) {
    const tiles = 8, W = 200, H = 250;
    const cv2 = document.createElement('canvas'); cv2.width = W * tiles; cv2.height = H * 2;
    const g = cv2.getContext('2d');
    g.fillStyle = '#17151c'; g.fillRect(0, 0, cv2.width, cv2.height);
    g.font = '12px system-ui'; g.fillStyle = '#ddd';
    const shoot = (fg, row) => {
      const canvas = fg._f.renderer.domElement;
      for (let k = 0; k < tiles; k++) {
        fg.seek((k / tiles) * cycle);
        g.drawImage(canvas, k * W, row * H, W, H);
        g.fillText(`${Math.round((k / tiles) * 100)}%`, k * W + 6, row * H + 16);
      }
    };
    shoot(fig, 0);
    fig.destroy();
    stage.innerHTML = '';
    const side = spec.view !== 'front';
    const alt = createFigure3D(stage, id, { autoplay: false, interactive: false, yaw: side ? 28 : 100, ...mo });
    await alt.ready;
    shoot(alt, 1);
    alt.destroy();
    g.fillStyle = '#fff'; g.font = 'bold 13px system-ui';
    g.fillText(`${names[id] || id} — top: default camera · bottom: second angle`, 8, H * 2 - 8);
    const blob = await new Promise(r => cv2.toBlob(r, 'image/jpeg', 0.82));
    film = `${TAG}-${id}.jpg`;
    await save(film, blob, 'image/jpeg');
  } else fig.destroy();

  const score = issues.reduce((a, i) => a + i.sev, 0);
  return { id, name: names[id] || id, view: spec.view, cycleMs: Math.round(cycle), frames: spec.frames.length,
    speedVariation: +cv.toFixed(2), score, issues, film };
}

const results = [];
for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  status.textContent = `${k + 1}/${ids.length} ${id}…`;
  try {
    const r = await auditOne(id);
    results.push(r);
    const tr = document.createElement('tr');
    const cls = r.score >= 6 ? 'bad' : r.score ? 'warn' : 'ok';
    tr.innerHTML = `<td>${r.name}<br><code>${id}</code></td><td class="${cls}">${r.score}</td><td>${r.issues.map(i => `<div>[${i.kind}] ${i.detail}</div>`).join('')}</td>`;
    tbody.appendChild(tr);
  } catch (e) {
    console.error(id, e);
    results.push({ id, error: String(e) });
  }
  await new Promise(r => setTimeout(r, 0));
}
await save(`${TAG}-audit.json`, JSON.stringify({ when: new Date().toISOString(), N, results }, null, 1), 'application/json');
status.textContent = `done: ${results.length} exercises, total score ${results.reduce((a, r) => a + (r.score || 0), 0)}`;
window.__auditDone = results;
