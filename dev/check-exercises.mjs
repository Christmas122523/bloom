// Validates Bloom's kinesiology data against ARCHITECTURE.md and prints a coverage table.
// Usage (from the project root):  node dev/check-exercises.mjs      → exit code 1 on any error
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { EXERCISES, getExercise, TAGS } from '../js/data/exercises.js';
import { MUSCLES, AREAS } from '../js/data/muscles.js';
import { AFFIRMATIONS, TIPS } from '../js/data/content.js';
import { bodyMapSVG } from '../js/anim/bodymap.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warns = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const warn = (id, msg) => warns.push(`${id}: ${msg}`);

// ── master list from ARCHITECTURE.md ──
const md = readFileSync(join(root, 'ARCHITECTURE.md'), 'utf8');
const section = md.slice(md.indexOf('## Exercise master list'), md.indexOf('## Generator rules'));
const master = new Map();
for (const line of section.split('\n')) {
  const m = line.match(/^\|\s*([a-z][a-z0-9-]*)\s*\|\s*([^|]+?)\s*\|/);
  if (m && m[1] !== 'id') master.set(m[1], m[2]);
}

const AREA_IDS = ['push', 'pull', 'legs', 'core'];
const MUSCLE_IDS = Object.keys(MUSCLES);
const EQUIP = ['dumbbell', 'kettlebell', 'barbell', 'bench', 'pullup-bar', 'band', 'box', 'jump-rope'];
const ROLES = ['warmup', 'strength', 'hiit', 'cooldown'];
const PATTERNS = ['squat', 'hinge', 'lunge', 'push-h', 'push-v', 'pull-h', 'pull-v', 'core', 'cardio', 'plyo', 'mobility', 'stretch', 'arms', 'full'];
const words = s => String(s).trim().split(/\s+/).filter(Boolean).length;
const isRange = v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isFinite(n) && n > 0) && v[0] <= v[1];

// ── exercises ──
const ids = EXERCISES.map(e => e.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dup.length) err('EXERCISES', `duplicate ids ${dup}`);
for (const id of master.keys()) if (!ids.includes(id)) err(id, 'missing (in master list)');
for (const id of ids) if (!master.has(id)) err(id, 'not in master list');
if (MUSCLE_IDS.length !== 16) err('MUSCLES', `expected 16 muscles, got ${MUSCLE_IDS.length}`);

for (const e of EXERCISES) {
  const id = e.id;
  if (getExercise(id) !== e) err(id, 'getExercise mismatch');
  if (master.has(id) && master.get(id) !== e.name) warn(id, `name "${e.name}" ≠ master "${master.get(id)}"`);
  if (!Array.isArray(e.roles) || !e.roles.length || e.roles.some(r => !ROLES.includes(r))) err(id, `bad roles ${e.roles}`);
  const hasWarm = e.roles.includes('warmup');
  if (hasWarm ? !['cardio', 'mobility'].includes(e.warmupType) : e.warmupType !== null) err(id, `warmupType ${e.warmupType}`);
  if (!e.areas?.length || e.areas.some(a => !AREA_IDS.includes(a))) err(id, `bad areas ${e.areas}`);
  if (!e.primary?.length) err(id, 'no primary muscles');
  for (const m of [...(e.primary || []), ...(e.secondary || [])]) if (!MUSCLE_IDS.includes(m)) err(id, `unknown muscle ${m}`);
  if (!Array.isArray(e.secondary)) err(id, 'secondary must be an array');
  const overlap = (e.primary || []).filter(m => (e.secondary || []).includes(m));
  if (overlap.length) err(id, `muscle in both primary & secondary: ${overlap}`);
  if (!Array.isArray(e.equipment)) err(id, 'equipment must be an array');
  for (const q of e.equipment || []) for (const alt of q.split('|')) if (!EQUIP.includes(alt)) err(id, `unknown equipment ${alt}`);
  if (!['none', 'low', 'high'].includes(e.impact)) err(id, `impact ${e.impact}`);
  if (![1, 2, 3].includes(e.level)) err(id, `level ${e.level}`);
  if (e.roles.includes('strength') ? ![1, 2, 3].includes(e.tier) : e.tier !== null) err(id, `tier ${e.tier}`);
  if (typeof e.unilateral !== 'boolean') err(id, 'unilateral must be boolean');
  if (!PATTERNS.includes(e.pattern)) err(id, `pattern ${e.pattern}`);
  if (!(e.tempo > 0)) err(id, `tempo ${e.tempo}`);
  // dose
  const dk = Object.keys(e.dose || {}).sort().join(), rk = [...e.roles].sort().join();
  if (dk !== rk) err(id, `dose keys [${dk}] ≠ roles [${rk}]`);
  const d = e.dose || {};
  if (d.strength) {
    if (!isRange(d.strength.sets)) err(id, 'strength.sets');
    const timed = d.strength.reps == null;
    if (timed ? !isRange(d.strength.secs) : !isRange(d.strength.reps)) err(id, 'strength reps/secs');
    if (timed && e.tempo !== 1) err(id, 'timed hold should have tempo 1');
    if (!(d.strength.rest >= 15)) err(id, 'strength.rest');
  }
  if (d.hiit) {
    if (!(d.hiit.secs > 0)) err(id, 'hiit.secs');
    if (d.hiit.reps != null && !(d.hiit.reps > 0)) err(id, 'hiit.reps');
    if (d.strength && (d.strength.reps == null) !== (d.hiit.reps == null)) err(id, 'hiit/strength timed mismatch');
  }
  for (const r of ['warmup', 'cooldown']) if (d[r] && !(d[r].secs > 0)) err(id, `${r}.secs`);
  // tags & text
  if (!e.tags?.length) err(id, 'no tags');
  for (const t of e.tags || []) if (!TAGS.includes(t)) err(id, `tag "${t}" not in TAGS`);
  const bw = !(e.equipment || []).length;
  if (bw !== (e.tags || []).includes('bodyweight')) err(id, `bodyweight tag mismatch (equipment ${JSON.stringify(e.equipment)})`);
  if (!e.summary || words(e.summary) > 18) err(id, 'summary missing or long');
  if (!Array.isArray(e.cues) || e.cues.length < 3 || e.cues.length > 4) err(id, `cues count ${e.cues?.length}`);
  for (const c of e.cues || []) if (words(c) > 12) err(id, `cue >12 words: "${c}"`);
  if (!Array.isArray(e.mistakes) || e.mistakes.length !== 2) err(id, 'mistakes must be 2');
  for (const m of e.mistakes || []) if (!m.includes(' → ')) err(id, `mistake lacks " → ": "${m}"`);
  if (!e.benefits) err(id, 'no benefits');
  else if ((e.benefits.match(/[.!?](\s|$)/g) || []).length > 2) err(id, 'benefits > 2 sentences');
  for (const k of ['easier', 'harder']) {
    if (e[k] == null) continue;
    if (!getExercise(e[k]) || e[k] === id) err(id, `${k} → bad id ${e[k]}`);
  }
}
const usedTags = new Set(EXERCISES.flatMap(e => e.tags));
for (const t of TAGS) if (!usedTags.has(t)) warn('TAGS', `unused tag ${t}`);

// ── muscles / areas ──
for (const [id, m] of Object.entries(MUSCLES)) {
  if (m.id !== id) err(`muscle ${id}`, 'id mismatch');
  for (const k of ['name', 'sci', 'area', 'desc', 'does', 'fact']) if (!m[k]) err(`muscle ${id}`, `missing ${k}`);
  if (!AREA_IDS.includes(m.area)) err(`muscle ${id}`, `area ${m.area}`);
}
for (const a of AREA_IDS) {
  const A = AREAS[a];
  if (!A || A.id !== a || !A.name || !A.blurb) err(`area ${a}`, 'incomplete');
  for (const m of A?.muscles || []) if (!MUSCLES[m]) err(`area ${a}`, `unknown muscle ${m}`);
}
for (const m of MUSCLE_IDS) {
  const used = EXERCISES.filter(e => e.primary.includes(m)).length;
  if (!used) err(`muscle ${m}`, 'never a primary muscle');
}

// ── content ──
if (AFFIRMATIONS.length < 50) err('AFFIRMATIONS', `only ${AFFIRMATIONS.length}`);
if (new Set(AFFIRMATIONS).size !== AFFIRMATIONS.length) err('AFFIRMATIONS', 'duplicates');
if (TIPS.length < 40) err('TIPS', `only ${TIPS.length}`);
const tipIds = TIPS.map(t => t.id);
if (new Set(tipIds).size !== tipIds.length) err('TIPS', 'duplicate ids');
for (const t of TIPS) {
  if (!t.id || !t.title || !t.body) err(`tip ${t.id}`, 'incomplete');
  if (words(t.body) > 45) err(`tip ${t.id}`, `body ${words(t.body)} words`);
  for (const m of t.muscles || []) if (!MUSCLES[m]) err(`tip ${t.id}`, `unknown muscle ${m}`);
  for (const x of t.exercises || []) if (!getExercise(x)) err(`tip ${t.id}`, `unknown exercise ${x}`);
}

// ── body map ──
const FRONT = ['chest', 'shoulders', 'biceps', 'forearms', 'abs', 'obliques', 'hip-flexors', 'quads', 'adductors', 'calves'];
const BACK = ['upper-back', 'shoulders', 'lats', 'lower-back', 'triceps', 'forearms', 'glutes', 'hamstrings', 'calves', 'adductors'];
const found = svg => new Set([...svg.matchAll(/data-muscle="([^"]+)"/g)].map(m => m[1]));
const both = found(bodyMapSVG({ primary: ['glutes'], secondary: ['quads'], heat: { lats: 0.5 }, selected: 'abs' }));
for (const m of MUSCLE_IDS) if (!both.has(m)) err('bodymap', `no region for ${m}`);
for (const m of both) if (!MUSCLES[m]) err('bodymap', `unknown data-muscle ${m}`);
const fr = found(bodyMapSVG({ view: 'front' })), bk = found(bodyMapSVG({ view: 'back' }));
for (const m of FRONT) if (!fr.has(m)) err('bodymap front', `missing ${m}`);
for (const m of BACK) if (!bk.has(m)) err('bodymap back', `missing ${m}`);

// ── coverage ──
const has = (e, role) => e.roles.includes(role);
const inA = (e, a) => e.areas.includes(a);
const isBW = e => !e.equipment.length;
const rows = AREA_IDS.map(a => {
  const mob = EXERCISES.filter(e => has(e, 'warmup') && e.warmupType === 'mobility' && inA(e, a));
  const cool = EXERCISES.filter(e => has(e, 'cooldown') && inA(e, a));
  const hiit = EXERCISES.filter(e => has(e, 'hiit') && inA(e, a));
  const str = EXERCISES.filter(e => has(e, 'strength') && inA(e, a));
  return { a, mob: mob.length, cool: cool.length, hiit: hiit.length, hiitBW: hiit.filter(isBW).length,
    hiitLow: hiit.filter(e => e.impact !== 'high').length, str: str.length, strBW: str.filter(isBW).length,
    strT1: str.filter(e => e.tier === 1).length };
});
const need = { mob: 4, cool: 2, hiit: 3, hiitBW: 2, str: 3, strBW: 1 };
console.log('\nCoverage by area (bw = bodyweight-only; target in brackets)');
console.log('area  | mobility[4] | cooldown[2] | hiit[3] (bw[2], no-jump) | strength[3] (bw[1], tier-1)');
for (const r of rows) {
  const flag = k => (r[k] < need[k] ? '!' : ' ');
  console.log(`${r.a.padEnd(5)} | ${String(r.mob).padStart(6)}${flag('mob')}     | ${String(r.cool).padStart(6)}${flag('cool')}     | ${String(r.hiit).padStart(4)}${flag('hiit')} (bw ${r.hiitBW}${flag('hiitBW')}, no-jump ${r.hiitLow}) | ${String(r.str).padStart(5)}${flag('str')} (bw ${r.strBW}${flag('strBW')}, t1 ${r.strT1})`);
  for (const k of Object.keys(need)) if (r[k] < need[k]) err(`coverage ${r.a}`, `${k} ${r[k]} < ${need[k]}`);
}
const cardio = EXERCISES.filter(e => has(e, 'warmup') && e.warmupType === 'cardio');
const cardioLow = cardio.filter(e => e.impact !== 'high');
console.log(`cardio warm-ups: ${cardio.length} [6] · low/no-impact: ${cardioLow.length} [3] (${cardioLow.map(e => e.id).join(', ')})`);
if (cardio.length < 6) err('coverage', 'cardio < 6');
if (cardioLow.length < 3) err('coverage', 'low-impact cardio < 3');
const byRole = Object.fromEntries(ROLES.map(r => [r, EXERCISES.filter(e => has(e, r)).length]));
console.log(`role counts: ${JSON.stringify(byRole)} · exercises: ${EXERCISES.length} (master list: ${master.size})`);
console.log(`tags in use: ${usedTags.size}/${TAGS.length} · tips: ${TIPS.length} · affirmations: ${AFFIRMATIONS.length}`);

if (warns.length) console.log('\nWarnings:\n  ' + warns.join('\n  '));
if (errors.length) {
  console.log(`\n✗ ${errors.length} error(s):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('\n✓ all checks passed');
