// Number check (pipeline step 4): compares a movement audit run against the exercise's spec targets.
// Independent of the audit's own pass/fail: it recomputes every spec row from the exported frames.
//
//   node dev/check-audit.mjs <exercise-id> [audit json] [--write]
//
// audit json defaults to the newest dev/audit/out/mv-*.json that has frames for that exercise
// (run the audit with &frames=1). --write saves the report to docs/audits/<id>.md.
// Exit code: 0 PASS, 1 FIX (should-level misses), 2 FAIL (a must-level miss) or bad input.
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), write = args.includes('--write');
const [id, file] = args.filter(a => !a.startsWith('--'));
if (!id) { console.error('usage: node dev/check-audit.mjs <exercise-id> [audit json] [--write]'); process.exit(2); }

const targetsFile = join(root, 'dev/spec-targets', id + '.mjs');
if (!existsSync(targetsFile)) { console.error(`No targets for ${id}: write dev/spec-targets/${id}.mjs from its spec first.`); process.exit(2); }
const T = await import(pathToFileURL(targetsFile));

// ---- load the audit run -------------------------------------------------------------------------
const outDir = join(root, 'dev/audit/out');
const runOf = path => JSON.parse(readFileSync(path, 'utf8'));
const pick = run => run.results?.find(r => r.id === id && !r.clip && r.frames?.length);
let path = file && resolve(file);
if (!path) {
  const cands = readdirSync(outDir).filter(n => /^mv-.*\.json$/.test(n)).map(n => join(outDir, n))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  path = cands.find(p => { try { return pick(runOf(p)); } catch { return false; } });
}
if (!path) { console.error(`No audit with frames for ${id}. Ask for a run with &frames=1.`); process.exit(2); }
const run = runOf(path), R = pick(run);
if (!R) { console.error(`${relative(root, path)} has no frames for ${id}. Re-run the audit with &frames=1.`); process.exit(2); }
const F = R.frames;

// ---- helpers ----------------------------------------------------------------------------------------
const SEV = { must: 3, should: 2, nice: 1 };
const inRange = (v, [lo, hi]) => v >= lo && v <= hi;
const num = (v, unit) => {
  if (!Number.isFinite(v)) return String(v);
  const d = unit === 'x' || unit === 's' || unit === '' ? 2 : 1;
  return v.toFixed(d) + (unit === 'deg' ? '°' : unit ? ' ' + unit : '');
};
const rng = ([lo, hi], unit) => lo === -Infinity ? `≤ ${num(hi, unit)}` : hi === Infinity ? `≥ ${num(lo, unit)}` : `${num(lo, unit).replace(/ \S+$|°$/, '')}–${num(hi, unit)}`;
// A row may name several audit checks (e.g. its target and its hard limit). The first is compared.
const auditChecks = (text, side) => [text || []].flat().map(x => R.checks.find(c => c.why.startsWith(x) && (c.side ?? 0) === (side ?? 0))).filter(Boolean);
const covered = new Set();
const auditCheck = (text, side) => { const found = auditChecks(text, side); found.forEach(c => covered.add(c)); return found[0]; };
// How close two readings must be to count as the same: 5%, but never tighter than these.
const SAME = { deg: 0.5, cm: 0.3, mm: 0.2, s: 0.03, x: 0.02, '': 0.01 };

// ---- 1. data sanity ---------------------------------------------------------------------------------
const sanity = [];
const cycle = F.at(-1).t;
sanity.push(['Frames exported', F.length >= 60, `${F.length} frames`]);
sanity.push(['Time runs forward evenly', F.every((m, i) => !i || m.t > F[i - 1].t), `0 → ${cycle.toFixed(2)} s`]);
sanity.push(['Loop length matches the spec', inRange(cycle, T.spec.cycle), `${cycle.toFixed(2)} s (spec ${T.spec.cycle.join('–')} s)`]);
// The loop must close: the last frame should equal the first, or the rep visibly jumps when it repeats.
const seamKeys = ['pelvisH', 'elbow1', 'elbow2', 'trunk', 'hip1', 'hip2'];
const seam = Math.max(...seamKeys.map(k => Math.abs(F.at(-1)[k] - F[0][k]) / (k === 'pelvisH' ? 0.01 : 1)));
sanity.push(['Loop closes (last frame = first)', seam < 1, seam < 1 ? 'closed' : `jump of ${seam.toFixed(1)} (cm or °)`]);
// No sudden jumps between neighbouring frames: a step more than 4× the typical biggest step is a glitch.
const steps = seamKeys.map(k => {
  const d = F.slice(1).map((m, i) => Math.abs(m[k] - F[i][k]));
  const sorted = [...d].sort((a, b) => a - b), p90 = sorted[Math.floor(d.length * 0.9)] || 1e-9;
  return { k, worst: Math.max(...d), p90, at: F[d.indexOf(Math.max(...d)) + 1].t };
});
const glitch = steps.find(s => s.worst > Math.max(4 * s.p90, s.k === 'pelvisH' ? 0.01 : 2));
sanity.push(['No frame-to-frame jumps', !glitch, glitch ? `${glitch.k} jumps at ${glitch.at.toFixed(2)} s` : 'smooth']);

// ---- 2. phases and spec targets ---------------------------------------------------------------------
const P = T.phases(F), D = T.derive(F, P);
for (const m of P.missing || []) sanity.push(['Phase found: ' + m.split(':')[0], false, m]);
const rows = [];
for (const t of T.targets) {
  for (const side of t.side === 'each' ? [1, 2] : [0]) {
    const key = t.metric + (side || '');
    let v;
    if (t.at === 'derived') v = D[key];
    else if (t.at === 'hang') v = F[P.hang][key];
    else if (t.at === 'top') v = F[P.topStart][key];
    else {
      const vs = F.map(m => m[key]).filter(Number.isFinite);
      v = !vs.length ? NaN : t.stat === 'min' ? Math.min(...vs) : t.stat === 'max' ? Math.max(...vs) : Math.max(...vs) - Math.min(...vs);
    }
    v *= t.scale || 1;
    const measured = Number.isFinite(v);
    const ok = measured && inRange(v, t.range);
    const limitOk = !t.limit || (measured && inRange(v, t.limit));
    // Outside the target but inside the hard limit = the row's own severity. Outside the limit = must.
    const sev = !measured ? 'missing' : ok ? null : !limitOk ? 'must' : t.sev;
    const a = auditCheck(t.audit, side);
    rows.push({ t, side, v, ok, sev, audit: a });
  }
}

// ---- 3. symmetry ------------------------------------------------------------------------------------
const sym = T.symmetry.map(s => {
  const v = Math.max(...F.map(m => m[s.metric])) * (s.scale || 1);
  return { s, v, ok: v <= s.max, audit: auditCheck(s.audit, 0) };
});

// ---- 4. key-pose timeline ---------------------------------------------------------------------------
const at = t => F.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
const avg = (m, k) => (m[k + '1'] != null ? (m[k + '1'] + m[k + '2']) / 2 : m[k]);
const poseCols = Object.keys(T.keyPoses.tol);
const poses = T.keyPoses.rows.map(r => {
  const m = at(r.t);
  const cells = poseCols.map(k => {
    const v = avg(m, k) * (T.keyPoses.scale[k] || 1);
    return { k, want: r[k], v, ok: Math.abs(v - r[k]) <= T.keyPoses.tol[k] };
  });
  return { r, cells, ok: cells.every(c => c.ok) };
});

// ---- 5. agreement with the audit's own reading ------------------------------------------------------
// Same row, two readings. A different verdict means one of us measures something different.
const disagree = [];
for (const x of [...rows, ...sym]) {
  if (!x.audit || !Number.isFinite(x.v)) continue;
  const close = Math.abs(x.audit.value - x.v) <= Math.max(SAME[(x.t || x.s).unit] ?? 0.5, Math.abs(x.v) * 0.05);
  if (x.audit.ok !== x.ok || !close) disagree.push({ label: (x.t || x.s).label, side: x.side, mine: x.v, theirs: x.audit.value, auditOk: x.audit.ok, myOk: x.ok, unit: (x.t || x.s).unit, note: x.t?.note });
}
const auditOnly = R.checks.filter(c => !covered.has(c));

// ---- verdict ----------------------------------------------------------------------------------------
const misses = rows.filter(r => !r.ok);
const worst = Math.max(0, ...misses.map(r => SEV[r.sev] || 3), ...sym.filter(s => !s.ok).map(() => 2), ...sanity.filter(s => !s[1]).map(() => 2));
const verdict = P.missing?.length || misses.some(r => r.sev === 'must' || r.sev === 'missing') ? 'FAIL' : worst >= 2 ? 'FIX' : 'PASS';

// ---- report -----------------------------------------------------------------------------------------
const sideName = s => (s === 1 ? ' (right)' : s === 2 ? ' (left)' : '');
const mark = ok => (ok ? '✓' : '✗');
const L = [];
L.push(`# Number check: ${id}`, '');
L.push(`- **Verdict: ${verdict}**  (audit's own verdict: ${R.verdict}, score ${R.score})`);
L.push(`- Spec: \`${T.spec.file}\` ${T.spec.version} · targets: \`dev/spec-targets/${id}.mjs\``);
L.push(`- Audit run: \`${relative(root, path).replace(/\\/g, '/')}\` from ${run.when}, ${F.length} frames over ${cycle.toFixed(2)} s`);
L.push(`- Phases found from the motion: set ends ${F[P.setEnd].t.toFixed(2)} s · top ${F[P.topStart].t.toFixed(2)}–${F[P.topEnd].t.toFixed(2)} s · arms straight again ${F[P.lowerEnd].t.toFixed(2)} s`);
L.push('', '## 1. Data sanity', '', '| Check | | Result |', '|---|---|---|');
for (const [what, ok, res] of sanity) L.push(`| ${what} | ${mark(ok)} | ${res} |`);
L.push('', '## 2. Spec targets', '', '| Row | Measured | Target | | Severity if missed | Audit reads |', '|---|---|---|---|---|---|');
for (const r of rows) {
  const tgt = rng(r.t.range, r.t.unit) + (r.t.limit ? ` (limit ${rng(r.t.limit, r.t.unit)})` : '');
  const aud = r.audit ? `${num(r.audit.value, r.t.unit)} ${mark(r.audit.ok)}` : '—';
  L.push(`| ${r.t.label}${sideName(r.side)} | ${num(r.v, r.t.unit)} | ${tgt} | ${r.ok ? '✓' : '✗ ' + r.sev} | ${r.t.sev} | ${aud} |`);
}
L.push('', '## 3. Symmetry (worst frame)', '', '| Measure | Worst | Limit | |', '|---|---|---|---|');
for (const s of sym) L.push(`| ${s.s.label} | ${num(s.v, s.s.unit)} | ≤ ${num(s.s.max, s.s.unit)} | ${mark(s.ok)} |`);
L.push('', '## 4. Key-pose timeline (guide, not pass/fail)', '', `Measured value, then the spec's value. ✗ = further off than ${poseCols.map(k => `${k} ±${T.keyPoses.tol[k]}`).join(', ')}.`, '');
L.push(`| t (s) | Moment | ${poseCols.join(' | ')} |`, `|---|---|${poseCols.map(() => '---').join('|')}|`);
for (const p of poses) L.push(`| ${p.r.t.toFixed(2)} | ${p.r.moment} | ${p.cells.map(c => `${c.ok ? '' : '✗ '}${c.v.toFixed(0)} / ${c.want}`).join(' | ')} |`);
L.push('', '## 5. Agreement with the audit', '');
if (!disagree.length) L.push('Every row the audit also checks reads the same value and verdict (within 5%).');
else { L.push('| Row | Mine | Audit | Note |', '|---|---|---|---|'); for (const d of disagree) L.push(`| ${d.label}${sideName(d.side)} | ${num(d.mine, d.unit)} ${mark(d.myOk)} | ${num(d.theirs, d.unit)} ${mark(d.auditOk)} | ${d.myOk !== d.auditOk ? '**different verdict**' : d.note || 'different value: check both definitions'} |`); }
if (auditOnly.length) L.push('', `Audit checks with no spec row (fine if visual-only): ${auditOnly.map(c => c.why + sideName(c.side ?? 0)).join('; ')}.`);
if (R.generic?.length) L.push('', `Audit naturalness issues: ${R.generic.map(g => g.what).join('; ')}.`);
L.push('', '## 6. Not measurable yet (check on the phone)', '', ...T.notMeasured.map(n => '- ' + n));
L.push('', '## Misses', '');
if (!misses.length && sym.every(s => s.ok) && !P.missing?.length) L.push('None.');
for (const m of P.missing || []) L.push(`- **must** · ${m}`);
for (const r of misses) L.push(`- **${r.sev}** · ${r.t.label}${sideName(r.side)}: ${num(r.v, r.t.unit)}, target ${rng(r.t.range, r.t.unit)}`);
for (const s of sym.filter(s => !s.ok)) L.push(`- **should** · ${s.s.label}: ${num(s.v, s.s.unit)}, limit ${num(s.s.max, s.s.unit)}`);
const report = L.join('\n') + '\n';

console.log(report);
if (write) {
  mkdirSync(join(root, 'docs/audits'), { recursive: true });
  writeFileSync(join(root, 'docs/audits', id + '.md'), report);
  console.log(`saved docs/audits/${id}.md`);
}
process.exit(verdict === 'PASS' ? 0 : verdict === 'FIX' ? 1 : 2);
