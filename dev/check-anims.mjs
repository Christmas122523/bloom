// node dev/check-anims.mjs [ids…]   — quick sanity check of animation specs without a browser.
// Reports per exercise: loop length vs the exercise's `tempo` (seconds per rep, when > 1),
// NaN joints, IK targets the 2D limb cannot reach (> 1.5 units off), linear easing, and big
// single-step joint jumps in 2D (> 12 units per 1/96 loop, excluding frames with `air`).
import { ANIMS } from '../js/anim/anims.js';
import { compileSpec, sampleSpec } from '../js/anim/figure.js';
import { EXERCISES } from '../js/data/exercises.js';

const only = process.argv.slice(2);
const ex = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
const N = 96;
let problems = 0;
for (const id of Object.keys(ANIMS)) {
  if (only.length && !only.includes(id)) continue;
  const spec = ANIMS[id], C = compileSpec(spec), out = [];
  const tempo = ex[id]?.tempo;
  if (tempo > 1 && Math.abs(C.cycle / 1000 - tempo) / tempo > 0.35) out.push(`loop ${(C.cycle / 1000).toFixed(2)} s vs tempo ${tempo} s`);
  const lin = spec.frames.filter(f => f.ease === 'linear').length;
  if (lin) out.push(`${lin} linear-ease frames`);
  let prev = null, nan = 0, reach = new Set(), jumps = new Set();
  const air = spec.frames.some(f => f.air);
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * C.cycle, S = sampleSpec(spec, t), J = S.J;
    for (const k in J) if (Array.isArray(J[k]) && J[k].some(v => !isFinite(v))) nan++;
    for (const limb of J._limbs || []) {
      const tg = S.u < 0.5 ? S.A.ik[limb] : S.B.ik[limb];
      if (!Array.isArray(tg) || (S.u > 0 && S.u < 1)) continue;
      const end = J[limb.startsWith('hand') ? 'hand' + limb.slice(-1) : 'ankle' + limb.slice(-1)];
      const d = Math.hypot(end[0] - tg[0], end[1] - tg[1]);
      if (d > 1.5) reach.add(`${limb}@${Math.round(t)}ms off by ${d.toFixed(1)}`);
    }
    if (prev && !air) for (const k of ['hand1', 'hand2', 'ankle1', 'ankle2', 'knee1', 'knee2', 'elbow1', 'elbow2', 'pelvis', 'head']) {
      const d = Math.hypot(J[k][0] - prev[k][0], J[k][1] - prev[k][1]);
      if (d > 12) jumps.add(`${k}@${Math.round(t)}ms ${d.toFixed(0)}u`);
    }
    prev = J;
  }
  if (nan) out.push(`${nan} NaN joint values`);
  if (reach.size) out.push('unreachable IK: ' + [...reach].slice(0, 4).join(', '));
  if (jumps.size) out.push('fast 2D jumps: ' + [...jumps].slice(0, 4).join(', '));
  if (out.length) { problems++; console.log(`${id} (${(C.cycle / 1000).toFixed(2)} s, ${spec.frames.length} frames): ${out.join(' · ')}`); }
}
console.log(problems ? `\n${problems} exercise(s) with notes` : 'all clean');
