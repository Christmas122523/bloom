// Movement audit (dev only): "is this the right exercise, done well, and does it move like a person?"
//   ?items=glute-bridges,glute-bridges:glute-bridge,hamstring-stretch:forward-fold@standing-forward-fold
//   item = <exercise id>[:<video clip in dev/mocap/video>][@<card key>]      &tag=name  &nofilm=1
// For each item: samples one loop (N frames), computes body metrics, scores them against the movement card
// (dev/movement-cards.js) plus generic naturalness checks, films 3 angles × 8 moments, and saves
// dev/audit/out/mv-<tag>-<item>.jpg and mv-<tag>.json.
import { createFigure3D, MUSCLES } from '../js/anim3d/figure3d.js';
import { EXERCISES } from '../js/data/exercises.js';
import * as THREE from '../vendor/three/three.module.js';
import { CARDS, MOCAP_FIX } from './movement-cards.js';
import './before-specs.js';
import { pullSetup, pullFrame, pullChecks } from './pull-up-audit.js';

const q = new URLSearchParams(location.search);
const TAG = q.get('tag') || 'test';
const style = q.get('style') || undefined;
const FILM = q.get('nofilm') !== '1';
// At 60 samples/s the 3.2 s pull-up includes every v2 key pose.
// &frames=1 includes t in seconds, &masks=1 tests isolated muscle visibility.
const stage = document.getElementById('stage'), status = document.getElementById('status'), out = document.getElementById('out');
const V = (...a) => new THREE.Vector3(...a);
const wp = o => o.getWorldPosition(V());
const wq = o => o.getWorldQuaternion(new THREE.Quaternion());
const DEG = 180 / Math.PI;
const ang = (a, b) => Math.acos(THREE.MathUtils.clamp(a.dot(b) / (a.length() * b.length() || 1), -1, 1)) * DEG;
const highlight = id => {
  const ex = EXERCISES.find(e => e.id === id);
  return { primary: ex?.primary, secondary: ex?.secondary };
};
const names = Object.fromEntries(EXERCISES.map(e => [e.id, e.name]));
const items = (q.get('items') || '').split(',').filter(Boolean).map(s => {
  const [a, card] = s.split('@'); const [id, c] = a.split(':');
  const fixed = !!c && c.endsWith('+'), clip = c && c.replace(/\+$/, '');
  return { key: id + (clip ? '.v-' + clip : '') + (fixed ? '.fx' : ''), id, clip, fixed, card: card || id };
});
const src = it => (it.clip ? { mocap: `./mocap/video/${(MOCAP_FIX[it.clip] || {}).clip || it.clip}.json`, mocapFix: it.fixed ? MOCAP_FIX[it.clip] || {} : {} } : {});
const save = (name, body, type) => fetch('/__save/' + name, { method: 'POST', headers: { 'Content-Type': type }, body });

function measure(rig, bind) {
  const b = rig.bones, B = (n, s) => b[`Bip01_${s === 1 ? 'R' : 'L'}_${n}`];
  rig.root.updateMatrixWorld(true);
  const P = { pelvis: wp(b.Bip01_Pelvis), spine2: wp(b.Bip01_Spine2), neck: wp(b.Bip01_Neck), head: wp(b.Bip01_Head) };
  const hq = wq(b.Bip01_Head), cq = wq(b.Bip01_Spine2);
  P.headTop = P.head.clone().add(bind.headUp.clone().applyQuaternion(hq).multiplyScalar(0.09));
  for (const s of [1, 2]) {
    P['hip' + s] = wp(B('Thigh', s)); P['knee' + s] = wp(B('Calf', s)); P['ankle' + s] = wp(B('Foot', s));
    P['toe' + s] = rig.point('toe' + s); P['heel' + s] = rig.point('heel' + s); P['palm' + s] = rig.palm(s);
    P['shoulder' + s] = wp(B('UpperArm', s));
  }
  let low = Infinity; const v = V();
  for (const [i] of rig.samples) { rig.mesh.getVertexPosition(i, v); rig.mesh.localToWorld(v); low = Math.min(low, v.y); }
  const up = V(0, 1, 0), torso = V().subVectors(P.neck, P.pelvis), lat = V().subVectors(P.hip2, P.hip1).normalize();
  const M = { low, pelvisH: P.pelvis.y, headH: P.headTop.y, headBelowPelvis: P.pelvis.y - P.headTop.y, trunk: ang(torso, up),
    spine: ang(V().subVectors(P.spine2, P.pelvis), V().subVectors(P.neck, P.spine2)) };
  const headUp = bind.headUp.clone().applyQuaternion(hq), headFwd = bind.headFwd.clone().applyQuaternion(hq);
  const chestFwd = bind.chestFwd.clone().applyQuaternion(cq), chestUp = bind.chestUp.clone().applyQuaternion(cq);
  M.neck = ang(headUp, chestUp);
  // gaze: how far the face points "up the spine" beyond the chest's forward direction (craning / looking ahead)
  M.gaze = Math.asin(THREE.MathUtils.clamp(headFwd.dot(chestUp), -1, 1)) * DEG - Math.asin(THREE.MathUtils.clamp(chestFwd.dot(chestUp), -1, 1)) * DEG;
  for (const s of [1, 2]) {
    const th = V().subVectors(P['knee' + s], P['hip' + s]), sh = V().subVectors(P['ankle' + s], P['knee' + s]);
    // hip: 180 = straight line; below = flexed (thigh toward the chest side); above = extended past straight (arching)
    const front = chestFwd.clone().addScaledVector(torso.clone().normalize(), -chestFwd.dot(torso.clone().normalize()));
    const ha = ang(torso, th);
    M['hip' + s] = th.dot(front) >= 0 ? ha : 360 - ha;
    const kb = ang(th, sh);                        // 0 = straight
    const back = V().crossVectors(th, sh).dot(lat) < 0;
    M['knee' + s] = 180 - (back ? 0 : kb); M['kneeHyper' + s] = back ? kb : 0;
    M['shin' + s] = ang(V().subVectors(P['knee' + s], P['ankle' + s]), up);
    for (const k of ['palm', 'heel', 'toe', 'shoulder', 'knee']) M[k + 'H' + s] = P[k + s].y;
    // foot roll: sole turned sideways (twisted ankle), measured about the heel→toe line; 0 = sole flat
    const f = V().subVectors(P['toe' + s], P['heel' + s]).normalize(), n = bind.sole[s].clone().applyQuaternion(wq(B('Foot', s)));
    const down = V(0, -1, 0);
    n.addScaledVector(f, -n.dot(f)); down.addScaledVector(f, -down.dot(f));
    M['footRoll' + s] = n.lengthSq() > 1e-6 && down.lengthSq() > 1e-6 ? ang(n, down) : 0;
  }
  M.stance = Math.hypot(P.ankle1.x - P.ankle2.x, P.ankle1.z - P.ankle2.z);
  const mid = V().addVectors(P.ankle1, P.ankle2).multiplyScalar(0.5);
  M.pelvisOverFeet = Math.hypot(P.pelvis.x - mid.x, P.pelvis.z - mid.z);
  return { P, M };
}

const fmt = v => (Math.abs(v) < 3 ? (v * 100).toFixed(0) + ' cm' : v.toFixed(0) + '°');
function evalRule(r, S) {
  const sides = r.m.endsWith('*') ? [[1], [2]] : r.m.endsWith('|') ? [[1, 2]] : [[0]];
  const base = r.m.replace(/[*|]$/, '');
  const results = [];
  for (const group of sides) {
    const cands = group.map(s => {
      const vals = S.map(x => x.M[s ? base + s : base]);
      let v;
      if (r.at === 'max') v = Math.max(...vals); else if (r.at === 'min') v = Math.min(...vals);
      else if (r.at === 'range') v = Math.max(...vals) - Math.min(...vals);
      else if (r.at === 'value') v = vals[0];
      const okv = x => (r.gte == null || x >= r.gte) && (r.lte == null || x <= r.lte) && (!r.between || (x >= r.between[0] && x <= r.between[1]));
      if (r.at === 'all') { const bad = vals.filter(x => !okv(x)); v = bad.length ? bad.reduce((a, x) => (Math.abs(x - (r.gte ?? r.lte ?? r.between[0])) > Math.abs(a - (r.gte ?? r.lte ?? r.between[0])) ? x : a)) : vals[0]; return { s, v, ok: !bad.length, frac: bad.length / vals.length }; }
      return { s, v, ok: okv(v) };
    });
    const pick = cands.find(c => c.ok) || cands[0];
    results.push(pick);
  }
  return results.map(c => ({ rule: r, side: c.s, value: c.v, ok: c.ok, frac: c.frac }));
}

function generic(S, cycle, card) {
  const N = S.length - 1;
  const issues = [];
  const add = (sev, what) => issues.push({ sev, what });
  const sink = Math.min(...S.map(x => x.M.low)); if (sink < -0.015) add(sink < -0.04 ? 3 : 2, `body sinks ${fmt(-sink)} into the floor`);
  // a foot whose heel is on the floor should not have its toes pointing up (flat foot: toe ≈ heel + 0.5 cm)
  if (!card?.toesUpOk) for (const s of [1, 2]) {
    const lifts = S.filter(x => x.M['heelH' + s] < 0.02).map(x => x.M['toeH' + s] - x.M['heelH' + s]);
    const l = lifts.length ? Math.max(...lifts) : 0;
    if (l > 0.04) add(l > 0.09 ? 3 : 2, `${s === 1 ? 'right' : 'left'} foot rocked back on its heel, toes ${fmt(l)} up`);
  }
  // a foot on the floor must rest on its sole, not on its side
  for (const s of [1, 2]) {
    const rolls = S.filter(x => Math.min(x.M['heelH' + s], x.M['toeH' + s]) < 0.03).map(x => x.M['footRoll' + s]);
    const r = rolls.length ? Math.max(...rolls) : 0;
    if (r > 35) add(r > 60 ? 3 : 2, `${s === 1 ? 'right' : 'left'} foot rolled ${r.toFixed(0)}° onto its side while on the floor`);
  }
  // planted feet skating: total horizontal travel of a heel/toe point during one continuous floor contact
  let slide = 0, slideWhere = '';
  for (const s of [1, 2]) for (const k of ['heel', 'toe']) {
    let path = 0;
    for (let i = 1; i <= N; i++) {
      const a = S[i - 1].P[k + s], b = S[i].P[k + s];
      if (Math.max(a.y, b.y) < 0.015) { path += Math.hypot(b.x - a.x, b.z - a.z); if (path > slide) { slide = path; slideWhere = `${s === 1 ? 'right' : 'left'} ${k}`; } }
      else path = 0;
    }
  }
  if (slide > 0.02) add(slide > 0.05 ? 3 : 2, `${slideWhere} moves ${fmt(slide)} while touching the floor (skating or dragging)`);
  // on a fixed 40 ms grid so loops of any length compare
  const step = Math.max(1, Math.round(40 / (cycle / N))), dt = step * cycle / N / 1000;
  const shake = {}, kink = {};
  for (const j of ['headTop', 'palm1', 'palm2', 'pelvis', 'knee1', 'knee2']) {
    const pts = []; for (let i = 0; i < N; i += step) pts.push(S[i].P[j]);
    const acc = []; for (let i = 0; i < pts.length; i++) { const a = pts[(i - 1 + pts.length) % pts.length], c = pts[(i + 1) % pts.length]; acc.push(V().addVectors(a, c).sub(pts[i]).sub(pts[i])); }
    // jitter: accelerations that reverse direction step after step (noise), typical size in mm
    const flips = []; for (let i = 0; i < acc.length; i++) flips.push(Math.max(0, -acc[i].dot(acc[(i + 1) % acc.length])));
    flips.sort((a, b) => a - b); shake[j] = Math.sqrt(flips[Math.floor(flips.length * 0.6)]) * 1000;
    // kink: the single biggest acceleration (m/s²) — a sudden change of speed
    kink[j] = Math.max(...acc.map(a => a.length())) / (dt * dt);
  }
  const worst = Object.entries(shake).sort((a, b) => b[1] - a[1])[0];
  if (worst[1] > 1.2) add(worst[1] > 2.5 ? 3 : 2, `jittery: ${worst[0]} wobbles ~${worst[1].toFixed(1)} mm back and forth`);
  const body = Math.max(kink.pelvis, kink.headTop), lim = card?.kinkLimit || 15;
  if (body > lim) add(body > 2 * lim ? 3 : 2, `abrupt change of speed (body jolts at ${body.toFixed(0)} m/s², natural ≤ ${lim})`);
  // loop seam
  const steps = []; for (let i = 1; i <= N; i++) steps.push(S[i % (N + 1)].P.headTop.distanceTo(S[i - 1].P.headTop));
  const seam = S[N].P.headTop.distanceTo(S[0].P.headTop), med = [...steps].sort((a, b) => a - b)[N >> 1];
  if (seam > 0.03 && seam > 4 * med) add(2, `visible jump where the loop restarts (${fmt(seam)})`);
  // too still
  const move = Math.max(...['pelvis', 'headTop', 'palm1', 'palm2', 'knee1', 'knee2'].map(j => {
    const ys = S.map(x => x.P[j]); const bb = new THREE.Box3().setFromPoints(ys); return bb.getSize(V()).length();
  }));
  return { issues, shake, kink, move };
}

async function film(item, cycle) {
  const tiles = 8, W = 170, H = 210, yaws = [[0, 'front'], [-90, 'side'], [-40, '3/4']];
  const cv = document.createElement('canvas'); cv.width = W * tiles; cv.height = H * yaws.length + 22;
  const g = cv.getContext('2d'); g.fillStyle = '#17151c'; g.fillRect(0, 0, cv.width, cv.height);
  for (let r = 0; r < yaws.length; r++) {
    stage.innerHTML = '';
    const fig = createFigure3D(stage, item.id, { style, autoplay: false, interactive: false, yaw: yaws[r][0], ...highlight(item.id), ...src(item) });
    await fig.ready;
    if (item.clip) { fig._f.setYaw(yaws[r][0]); }
    const c = fig._f.renderer.domElement;
    for (let k = 0; k < tiles; k++) {
      fig.seek((k / tiles) * cycle);
      g.drawImage(c, k * W, r * H, W, H);
      g.fillStyle = '#ccc'; g.font = '11px system-ui'; g.fillText(`${yaws[r][1]} ${Math.round(k / tiles * 100)}%`, k * W + 5, r * H + 14);
    }
    fig.destroy();
  }
  g.fillStyle = '#fff'; g.font = 'bold 13px system-ui';
  g.fillText(`${names[item.id] || item.id}${item.clip ? ' — from video: ' + item.clip + (item.fixed ? ' (cleaned)' : '') : ' — current keyframes'}`, 6, H * yaws.length + 16);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.82));
  const name = `mv-${TAG}-${item.key}.jpg`; await save(name, blob, 'image/jpeg'); return name;
}

// Peak changed pixels in four views, compared with the same unlit pose.
// A visibility smoke test, not a measure of anatomical accuracy.
function visibleMasks(fig, id) {
  const f = fig._f, gl = f.renderer.getContext();
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const read = (pixels, primary = [], secondary = []) => {
    fig.setMuscles({ primary, secondary });
    f.render();
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  };
  const reference = new Uint8Array(w*h*4), trial = reference.slice(), counts = {};
  const secondary = highlight(id).secondary || [];
  for (const yaw of [0, 55, 125, 180]) {
    f.setYaw(yaw);
    fig.seek(f.C.posterT);
    read(reference);
    for (const group of [...MUSCLES, ...secondary.map(m => 'secondary/' + m)]) {
      if (group.includes('/')) read(trial, [], [group.split('/')[1]]);
      else read(trial, [group]);
      let count = 0;
      for (let i = 0; i < trial.length; i += 4) {
        if (trial[i]-trial[i+1] - (reference[i]-reference[i+1]) > 20) count++;
      }
      counts[group] = Math.max(count, counts[group] || 0);
    }
  }
  return counts;
}

async function auditOne(item) {
  const card = CARDS[item.card];
  stage.innerHTML = '';
  const fig = createFigure3D(stage, item.id, { style, autoplay: false, interactive: false, ...highlight(item.id), ...src(item) });
  await fig.ready;
  const rig = fig._f.rig, compiled = fig._f.C, cycle = fig.duration, N = item.card === 'pull-ups' ? 192 : 96;
  let masks;
  // bind-pose axes (model faces +Z, up +Y) expressed in each bone's local frame
  const saved = rig.bones.Bip01_Pelvis.quaternion.clone();
  rig.reset(); rig.root.updateMatrixWorld(true);
  const inv = o => wq(o).invert();
  const bind = { headUp: V(0, 1, 0).applyQuaternion(inv(rig.bones.Bip01_Head)), headFwd: V(0, 0, 1).applyQuaternion(inv(rig.bones.Bip01_Head)),
    chestUp: V(0, 1, 0).applyQuaternion(inv(rig.bones.Bip01_Spine2)), chestFwd: V(0, 0, 1).applyQuaternion(inv(rig.bones.Bip01_Spine2)),
    sole: { 1: V(0, -1, 0).applyQuaternion(inv(rig.bones.Bip01_R_Foot)), 2: V(0, -1, 0).applyQuaternion(inv(rig.bones.Bip01_L_Foot)) } };
  void saved;
  const S = [];
  try {
    const pull = item.card === 'pull-ups' ? pullSetup(fig._f) : null;
    for (let i = 0; i <= N; i++) {
      fig.seek((i / N) * cycle);
      const frame = measure(rig, bind);
      if (pull) {
        pullFrame(frame, rig, bind, pull);
        frame.M.rise = frame.M.shoulderH - (S[0]?.M.shoulderH ?? frame.M.shoulderH);
      }
      S.push(frame);
    }
    if (q.get('masks') === '1') masks = visibleMasks(fig, item.id);
  } finally { fig.destroy(); }
  // alternation: which leg is in front (further along the facing direction) at each dip of the pelvis
  const dips = []; for (let i = 0; i < N; i++) { const a = S[(i - 1 + N) % N].M.pelvisH, b = S[i].M.pelvisH, c = S[(i + 1) % N].M.pelvisH; if (b <= a && b < c && Math.max(...S.map(x => x.M.pelvisH)) - b > 0.15) dips.push(i); }
  const fronts = new Set(dips.map(i => (S[i].M.knee1 < S[i].M.knee2 ? 1 : 2)));
  S.forEach(x => { x.M.alternates = fronts.size > 1 ? 1 : 0; });
  const checks = item.card === 'pull-ups' ? pullChecks(S, compiled) : card ? card.rules.flatMap(r => evalRule(r, S)) : [];
  const gen = generic(S, cycle, card);
  const fails = checks.filter(c => !c.ok);
  const score = fails.reduce((a, c) => a + c.rule.sev, 0) + gen.issues.reduce((a, i) => a + i.sev, 0);
  const filmName = FILM ? await film(item, cycle) : null;
  const ranges = {};
  for (const k of ['pelvisH', 'trunk', 'hip1', 'hip2', 'knee1', 'knee2', 'neck', 'gaze', 'headBelowPelvis', 'palmH1', 'palmH2', 'shoulderH1', 'kneeHyper1', 'kneeHyper2', 'footRoll1', 'footRoll2', 'heelH1', 'heelH2', 'toeH1', 'toeH2']) {
    const vs = S.map(x => x.M[k]); ranges[k] = [Math.min(...vs), Math.max(...vs)].map(v => +v.toFixed(Math.abs(v) < 3 ? 3 : 0));
  }
  if (item.card === 'pull-ups') {
    for (const k of ['chin','chinProxy','chinClear','width','grip','elbow1','elbow2','pitch','depth','arm1','arm2']) {
      const vs = S.map(x => x.M[k]);
      ranges[k] = [Math.min(...vs), Math.max(...vs)].map(v => +v.toFixed(4));
    }
  }
  // Seconds from the start of this loop. M uses metres and degrees.
  const frames = q.get('frames') === '1'
    ? S.map(({ M }, i) => ({ t: +(i * cycle / N / 1000).toFixed(6), ...M }))
    : undefined;
  return { frames, masks, item: item.key, id: item.id, clip: item.clip || null, fixed: !!item.fixed, card: item.card, cycleMs: Math.round(cycle), score,
    verdict: fails.some(c => c.rule.sev >= 3) ? 'fail' : score >= 3 ? 'fix' : 'pass', looks: card?.looks,
    checks: checks.map(c => ({ ok: c.ok, unit: c.rule.unit, sev: c.rule.sev, why: c.rule.why, side: c.side || null, value: +c.value.toFixed(3), frac: c.frac })),
    generic: gen.issues, shake: gen.shake, kink: gen.kink, ranges, film: filmName };
}

const results = [];
for (const it of items) {
  status.textContent = `auditing ${it.key}…`;
  try {
    const r = await auditOne(it); results.push(r);
    out.insertAdjacentHTML('beforeend', `<section><h2>${names[r.id] || r.id} <small>${r.clip ? 'video: ' + r.clip + (r.fixed ? ' (cleaned)' : '') : 'current keyframes'}</small> — <span class="${r.verdict}">${r.verdict} (${r.score})</span></h2>
      <p class="looks">${r.looks || 'no movement card'}</p><ul>${r.checks.map(c => `<li class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '✓' : '✗'} ${c.why}${c.side ? ` (${c.side === 1 ? 'right' : 'left'})` : ''} — measured ${c.unit == null ? fmt(c.value) : c.value + c.unit}${c.frac ? `, off in ${Math.round(c.frac * 100)}% of frames` : ''}</li>`).join('')}
      ${r.generic.map(g => `<li class="bad">✗ ${g.what}</li>`).join('')}</ul>${r.film ? `<img src="audit/out/${r.film}?${Date.now()}">` : ''}</section>`);
  } catch (e) { console.error(e); results.push({ item: it.key, error: String(e) }); out.insertAdjacentHTML('beforeend', `<p class="bad">${it.key}: ${e}</p>`); }
}
await save(`mv-${TAG}.json`, JSON.stringify({ when: new Date().toISOString(), results }, null, 1), 'application/json');
status.textContent = 'done'; window.__mv = results;
