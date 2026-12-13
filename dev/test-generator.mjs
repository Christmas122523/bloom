#!/usr/bin/env node
// Bloom generator / store / taste tests (owner: Data & visuals).
// Usage:  node dev/test-generator.mjs            → synthetic fixture + real DB (if it has ≥ 30 exercises)
//         node dev/test-generator.mjs --fixture  → fixture only
//         node dev/test-generator.mjs --real     → real DB only
import { EXERCISES } from '../js/data/exercises.js';
import * as store from '../js/store.js';
import { generateWorkout, rerollItem, estimateSeconds, estimateMinutes, setExercisePool, hasEquipment, suggestWeight } from '../js/engine/generator.js';
import { tasteProfile, recommendations, preferenceWeight, isNew } from '../js/engine/taste.js';
import { FIXTURE } from './fixture-exercises.mjs';

const args = new Set(process.argv.slice(2));
const AREAS = ['push', 'pull', 'legs', 'core'];
const FORMATS = ['auto', 'amrap', 'emom', 'tabata', 'intervals'];
const DURATIONS = [15, 20, 25, 30, 40, 45, 60, 75];
const EQUIP_SETS = [[], ['dumbbell'], ['dumbbell', 'bench', 'band'], ['dumbbell', 'kettlebell', 'barbell', 'bench', 'pullup-bar', 'band', 'box', 'jump-rope']];
const COMBOS = [];
for (let m = 1; m < 16; m++) COMBOS.push(AREAS.filter((_, i) => m & (1 << i)));

let failures = 0; let checks = 0; const failMsgs = new Map();
function check(cond, msg, ctx) {
  checks++;
  if (cond) return;
  failures++;
  const n = (failMsgs.get(msg) || 0) + 1; failMsgs.set(msg, n);
  if (n <= 3) console.log(`  ✗ ${msg}${ctx ? '  ' + JSON.stringify(ctx) : ''}`);
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, list) => list[Math.floor(r() * list.length)];

function runSuite(label, pool) {
  console.log(`\n▶ ${label} (${pool.length} exercises)`);
  setExercisePool(pool);
  const byId = new Map(pool.map(e => [e.id, e]));
  const r = rng(42);
  const stats = { plans: 0, maxErr: 0, sumErr: 0, fallbacks: 0, formats: {}, newPerPlan: 0 };

  function validate(plan, cfg) {
    const ctx = { ...cfg, id: undefined };
    stats.plans++;
    const T = cfg.minutes * 60;
    const est = estimateSeconds(plan);
    const err = Math.abs(est - T) / T;
    stats.maxErr = Math.max(stats.maxErr, err); stats.sumErr += err;
    check(err <= 0.15, 'estimate within ±15% of requested minutes', { ...ctx, est: Math.round(est / 60 * 10) / 10 });
    check(plan.estMinutes === estimateMinutes(plan), 'plan.estMinutes matches estimateMinutes', ctx);

    const items = plan.blocks.flatMap(b => b.items.map(it => ({ b, it, ex: byId.get(it.exId) })));
    check(items.every(x => x.ex), 'every exId exists', ctx);
    const ids = items.map(x => x.it.exId);
    check(new Set(ids).size === ids.length, 'no duplicate exercises', { ...ctx, ids });
    for (const { b, ex } of items) {
      if (!ex) continue;
      check(hasEquipment(ex, cfg.equipment), 'equipment respected', { ...ctx, ex: ex.id });
      if (cfg.lowImpact) check(ex.impact !== 'high', 'low-impact respected', { ...ctx, ex: ex.id });
      check(store.getRating(ex.id) !== -1, '"not for me" excluded', { ...ctx, ex: ex.id });
      const role = b.kind;
      check(ex.roles.includes(role) || (role === 'hiit' && ex.roles.includes('strength')), 'exercise has the block role', { ...ctx, ex: ex.id, role });
    }
    const kinds = plan.blocks.map(b => b.kind);
    check(kinds[0] === 'warmup' && kinds[1] === 'strength' && kinds[2] === 'hiit', 'block order warmup → strength → hiit', { ...ctx, kinds });
    check(kinds.includes('cooldown') === cfg.cooldown, 'cool-down present iff requested', ctx);
    const warm = plan.blocks[0];
    check(warm.items.length >= 3, 'warm-up has ≥ 3 moves', ctx);
    check(byId.get(warm.items[0]?.exId)?.warmupType === 'cardio', 'warm-up starts with cardio', { ...ctx, first: warm.items[0]?.exId });
    const firstMob = warm.items.findIndex(it => byId.get(it.exId)?.warmupType !== 'cardio');
    check(firstMob === -1 || warm.items.slice(firstMob).every(it => byId.get(it.exId)?.warmupType !== 'cardio'), 'warm-up = cardio then mobility', ctx);
    const union = new Set([...plan.params.strengthAreas, ...plan.params.hiitAreas]);
    const mobAreas = new Set(warm.items.flatMap(it => byId.get(it.exId)?.warmupType === 'mobility' ? byId.get(it.exId).areas : []));
    const missing = [...union].filter(a => !mobAreas.has(a));
    check(missing.length === 0 || missing.length < union.size, 'warm-up mobility covers trained areas', { ...ctx, missing });

    const str = plan.blocks[1];
    check(str.items.length >= 2 && str.items.length <= 3, '2–3 strength items', { ...ctx, n: str.items.length });
    const tiers = str.items.map(it => byId.get(it.exId)?.tier || 2);
    check(tiers.every((t, i) => i === 0 || t >= tiers[i - 1]), 'strength ordered by tier', { ...ctx, tiers });
    for (const it of str.items) {
      check(it.sets >= 2 && it.sets <= 6, 'strength sets 2–6', { ...ctx, it });
      const hiR = Math.max(30, ([].concat(byId.get(it.exId)?.dose?.strength?.reps ?? 12)).at(-1) + 3);
      check((it.reps != null && it.reps >= 3 && it.reps <= hiR) || (it.reps == null && it.secs >= 10), 'strength reps sane (3 … dose max+3) or timed', { ...ctx, it });
      check(it.rest >= 30 && it.rest <= 180, 'strength rest 30–180 s', { ...ctx, it });
      check(it.perSide === !!byId.get(it.exId)?.unilateral, 'unilateral → perSide', { ...ctx, it });
      const okArea = byId.get(it.exId)?.areas.some(a => plan.params.strengthAreas.includes(a));
      if (!okArea) stats.fallbacks++;
      check(okArea || plan.notes.length > 0, 'strength areas respected (or a fallback note)', { ...ctx, ex: it.exId });
    }
    const hiit = plan.blocks.filter(b => b.kind === 'hiit');
    check(hiit.length >= 1 && hiit.length <= 2, '1–2 HIIT blocks', ctx);
    for (const b of hiit) {
      stats.formats[b.format] = (stats.formats[b.format] || 0) + 1;
      if (cfg.hiitFormat !== 'auto') check(b.format === cfg.hiitFormat, 'requested HIIT format used', { ...ctx, got: b.format });
      check(b.items.length >= 2, 'HIIT block has ≥ 2 moves', { ...ctx, n: b.items.length, format: b.format });
      check(Number.isFinite(b.restBefore), 'HIIT restBefore set', ctx);
      if (b.format === 'amrap' || b.format === 'emom') {
        check(b.minutes >= 3 && b.minutes <= 20, 'AMRAP/EMOM minutes 3–20', { ...ctx, m: b.minutes });
        check(b.items.every(it => it.reps > 0 || it.secs > 0), 'AMRAP/EMOM items have reps or secs', ctx);
      }
      if (b.format === 'emom') check(b.items.every(it => it.secs == null || it.secs <= 45), 'EMOM work fits in the minute', ctx);
      if (b.format === 'tabata') check(b.rounds === 8 && b.work === 20 && b.rest === 10 && b.sets >= 1, 'tabata shape', ctx);
      if (b.format === 'intervals') check(b.rounds >= 1 && b.work > 0 && b.rest > 0 && b.roundRest >= 0, 'intervals shape', ctx);
      for (const it of b.items) {
        const okArea = byId.get(it.exId)?.areas.some(a => plan.params.hiitAreas.includes(a));
        if (!okArea) stats.fallbacks++;
        check(okArea || plan.notes.length > 0, 'HIIT areas respected (or a fallback note)', { ...ctx, ex: it.exId });
      }
    }
    if (cfg.cooldown) check(plan.blocks.at(-1).items.length >= 2, 'cool-down has ≥ 2 stretches', ctx);
    stats.newPerPlan += items.filter(x => isNew(x.it.exId)).length;
  }

  function gen(cfg) {
    store.setSettings({ equipment: cfg.equipment, lowImpact: cfg.lowImpact, level: cfg.level, discovery: cfg.discovery ?? 0.5 });
    const plan = generateWorkout({ minutes: cfg.minutes, strengthAreas: cfg.strengthAreas, hiitAreas: cfg.hiitAreas, hiitFormat: cfg.hiitFormat, cooldown: cfg.cooldown, seed: cfg.seed });
    validate(plan, cfg);
    return plan;
  }

  function seedRatings(withRatings) {
    for (const id of Object.keys(store.getRatings())) store.setRating(id, null);
    if (!withRatings) return;
    const ids = pool.map(e => e.id);
    const rr = rng(7);
    for (const id of ids) { const x = rr(); if (x < 0.08) store.setRating(id, -1); else if (x < 0.2) store.setRating(id, 1); else if (x < 0.28) store.setRating(id, 2); }
    // never dislike every gentle cardio move (keeps the warm-up assertion meaningful)
    for (const id of ['march-in-place', 'step-jacks']) if (store.getRating(id) === -1) store.setRating(id, null);
  }

  store.resetAll();
  // 1. every strength × HIIT area combo, random other params
  let seed = 1;
  for (const withRatings of [false, true]) {
    seedRatings(withRatings);
    for (const sA of COMBOS) for (const hA of COMBOS) {
      const cfg = { minutes: pick(r, DURATIONS), strengthAreas: sA, hiitAreas: hA, hiitFormat: pick(r, FORMATS), cooldown: r() < 0.7,
        equipment: pick(r, EQUIP_SETS), lowImpact: r() < 0.3, level: 1 + Math.floor(r() * 3), seed: seed++, withRatings };
      gen(cfg);
    }
  }
  // 2. full grid over the other dimensions
  for (const withRatings of [false, true]) {
    seedRatings(withRatings);
    for (const minutes of DURATIONS) for (const hiitFormat of FORMATS) for (const equipment of EQUIP_SETS)
      for (const lowImpact of [false, true]) for (const level of [1, 2, 3]) {
        gen({ minutes, strengthAreas: pick(r, COMBOS), hiitAreas: pick(r, COMBOS), hiitFormat, cooldown: r() < 0.6, equipment, lowImpact, level, seed: seed++, withRatings });
      }
  }
  console.log(`  ${stats.plans} plans · mean |est−target| ${(stats.sumErr / stats.plans * 100).toFixed(1)}% · max ${(stats.maxErr * 100).toFixed(1)}% · area fallbacks ${stats.fallbacks} · formats ${JSON.stringify(stats.formats)}`);

  // 3. determinism
  store.setSettings({ equipment: EQUIP_SETS[3], lowImpact: false, level: 2 });
  const a = generateWorkout({ minutes: 40, strengthAreas: ['legs', 'pull'], hiitAreas: ['core'], seed: 99 });
  const b = generateWorkout({ minutes: 40, strengthAreas: ['legs', 'pull'], hiitAreas: ['core'], seed: 99 });
  const strip = p => JSON.stringify(p.blocks);
  check(strip(a) === strip(b), 'same seed → same plan');

  // 4. reroll
  for (let bi = 0; bi < a.blocks.length; bi++) {
    for (let ii = 0; ii < a.blocks[bi].items.length; ii++) {
      const before = JSON.stringify(a);
      const n = rerollItem(a, bi, ii, { rng: rng(bi * 10 + ii) });
      check(JSON.stringify(a) === before, 'reroll does not mutate the original');
      check(n !== a, 'reroll returns a new object');
      const ids = n.blocks.flatMap(x => x.items.map(it => it.exId));
      check(new Set(ids).size === ids.length, 'reroll keeps no duplicates', { bi, ii });
      check(n.blocks[bi].items[ii].exId !== a.blocks[bi].items[ii].exId, 'reroll swaps the exercise', { bi, ii, ex: a.blocks[bi].items[ii].exId });
      const ex = byId.get(n.blocks[bi].items[ii].exId);
      check(ex.roles.includes(a.blocks[bi].kind) || a.blocks[bi].kind === 'hiit', 'reroll keeps the role', { bi, ii });
      check(Math.abs(estimateSeconds(n) - estimateSeconds(a)) / estimateSeconds(a) < 0.1, 'reroll keeps the duration (±10%)', { bi, ii });
    }
  }
  // repeated rerolls don't bounce back
  let p = a; const seen = new Set([p.blocks[1].items[0].exId]);
  for (let i = 0; i < 3; i++) { p = rerollItem(p, 1, 0, { rng: rng(500 + i) }); const id = p.blocks[1].items[0].exId; check(!seen.has(id) || i > 4, 'reroll does not repeat skipped exercises', { id }); seen.add(id); }

  // 5. pinned exercises are included when they fit
  store.resetAll();
  store.setSettings({ equipment: EQUIP_SETS[3], level: 3 });
  const pinTargets = ['hip-thrust', 'burpees', 'worlds-greatest-stretch'].filter(id => byId.has(id));
  for (const id of pinTargets) store.togglePin(id);
  const pp = generateWorkout({ minutes: 45, strengthAreas: ['legs'], hiitAreas: ['legs', 'push'], seed: 3 });
  const ppIds = pp.blocks.flatMap(x => x.items.map(it => it.exId));
  for (const id of pinTargets) check(ppIds.includes(id), 'pinned exercise included', { id });
  store.addWorkout({ minutes: 45, exercises: ppIds.map(exId => ({ exId, block: 'strength' })) });
  check(store.getPinned().length === 0, 'completing a pinned move un-pins it');

  // 6. loves win more often than unrated; dislikes never appear
  store.resetAll();
  store.setSettings({ equipment: EQUIP_SETS[3], level: 2, discovery: 0.5 });
  // compare like with like: same tier, same level, both doable with full equipment
  const legLifts = pool.filter(e => e.roles.includes('strength') && e.areas.includes('legs') && e.level <= 2);
  const groups = new Map();
  for (const e of legLifts) { const k = `${e.tier}-${e.level}`; groups.set(k, [...(groups.get(k) || []), e]); }
  const trio = [...groups.values()].find(g => g.length >= 3);
  if (trio) {
    const loved = trio[0].id; const hated = trio[1].id; const plain = trio[2].id;
    store.setRating(loved, 2); store.setRating(hated, -1);
    let lovedN = 0; let plainN = 0; let hatedN = 0;
    for (let i = 0; i < 300; i++) {
      const ids = generateWorkout({ minutes: 30, strengthAreas: ['legs'], hiitAreas: ['core'], seed: 1000 + i }).blocks[1].items.map(x => x.exId);
      if (ids.includes(loved)) lovedN++; if (ids.includes(plain)) plainN++; if (ids.includes(hated)) hatedN++;
    }
    check(lovedN > plainN, 'loved lift chosen more often than an unrated one', { lovedN, plainN });
    check(hatedN === 0, '"not for me" lift never chosen', { hatedN });
    check(preferenceWeight(byId.get(loved), { discovery: 0.5 }) > preferenceWeight(byId.get(plain), { discovery: 0.5 }), 'love ≫ unrated weight');
    check(preferenceWeight(byId.get(hated), {}) === 0, '"not for me" weight is 0');
  }

  // 7. progressive overload suggestion
  store.resetAll();
  store.setSettings({ units: 'lb', equipment: EQUIP_SETS[3] });
  const lift = pool.find(e => e.id === 'goblet-squat') || pool.find(e => e.roles.includes('strength') && e.equipment.length);
  if (lift) {
    for (let i = 0; i < 3; i++) store.logSet(lift.id, { weight: 25, reps: 10, target: 10 });
    check(suggestWeight(lift.id, 10) === 30, 'hit all reps → +5 lb', { got: suggestWeight(lift.id, 10) });
    store.resetAll(); store.setSettings({ units: 'lb', equipment: EQUIP_SETS[3] });
    store.logSet(lift.id, { weight: 25, reps: 10, target: 10 }); store.logSet(lift.id, { weight: 25, reps: 7, target: 10 });
    check(suggestWeight(lift.id, 10) === 25, 'missed reps → same weight', { got: suggestWeight(lift.id, 10) });
    store.setSettings({ units: 'kg' });
    check(Math.abs(store.lastWeight(lift.id) - 11.5) < 0.6, 'lastWeight converts lb → kg', { got: store.lastWeight(lift.id) });
    store.setSettings({ units: 'lb' });
    const plan = generateWorkout({ minutes: 30, strengthAreas: ['legs'], hiitAreas: ['legs'], seed: 5 });
    const it = plan.blocks[1].items.find(x => x.exId === lift.id);
    if (it) check(it.weight === 25, 'plan item carries suggested weight', { it });
  }

  // 8. taste profile & recommendations
  store.resetAll();
  store.setSettings({ equipment: EQUIP_SETS[3], level: 3 });
  const empty = tasteProfile();
  check(empty.summary.length >= 1 && empty.loves.length === 0, 'empty taste profile has a friendly summary');
  const kbs = pool.filter(e => (e.tags || []).includes('kettlebell') || (e.equipment || []).some(q => q.includes('kettlebell')));
  for (const e of kbs.slice(0, 2)) store.setRating(e.id, 2);
  const glute = pool.filter(e => (e.primary || []).includes('glutes')).slice(0, 3);
  for (const e of glute) if (store.getRating(e.id) == null) store.setRating(e.id, 1);
  const jumpy = pool.filter(e => e.pattern === 'plyo').slice(0, 2);
  for (const e of jumpy) store.setRating(e.id, -1);
  store.addWorkout({ minutes: 30, exercises: [{ exId: glute[0]?.id || pool[0].id, block: 'strength' }] });
  const tp = tasteProfile();
  check(tp.loves.length >= 1 && tp.dislikes.length >= 1, 'taste profile lists loves & dislikes');
  check(tp.tags.length > 0 && tp.tags[0].score > 0, 'taste profile has positive top tags', tp.tags.slice(0, 3));
  check(tp.summary.length >= 2 && tp.summary.length <= 4, 'taste summary has 2–4 sentences', tp.summary);
  const recs = recommendations(6);
  check(recs.length > 0 && recs.every(x => isNew(x.exId) && store.getRating(x.exId) == null && typeof x.reason === 'string'), 'recommendations are untried, unrated, with reasons', recs);
  if (label.includes('fixture')) { console.log('  taste:', tp.summary.join(' ')); console.log('  recs:', recs.map(x => `${x.exId} (${x.reason})`).join('; ')); }

  setExercisePool(null);
}

function storeSuite() {
  console.log('\n▶ store');
  store.resetAll();
  store.setSettings({ name: 'Test', weeklyGoal: 4, units: 'kg' });
  store.setRating('push-ups', 2);
  const w = store.addWorkout({ minutes: 31, plannedMinutes: 30, strengthAreas: ['push'], hiitAreas: ['legs'], hiitFormat: 'amrap',
    exercises: [{ exId: 'push-ups', block: 'strength', sets: [{ reps: 10, weight: null }] }, { exId: 'goblet-squat', block: 'strength', sets: [{ reps: 10, weight: 12 }, { reps: 10, weight: 12 }] }], rpe: 4 });
  check(w.id && w.date, 'addWorkout fills id & date');
  check(store.exerciseStats('push-ups').count === 1 && store.exerciseStats('nope').count === 0, 'exerciseStats');
  check(store.lastWeight('goblet-squat') === 12, 'addWorkout sets populate weight log', { got: store.lastWeight('goblet-squat') });
  check(store.weightHistory('goblet-squat').length === 1, 'weightHistory groups a session into one point');
  const backup = store.exportJSON();
  store.resetAll();
  check(store.getHistory().length === 0, 'resetAll clears history');
  const res = store.importJSON(backup);
  check(res.workouts === 1 && store.getSettings().name === 'Test' && store.getRating('push-ups') === 2, 'export → import round-trip', res);
  let threw = false; try { store.importJSON('{not json'); } catch { threw = true; }
  check(threw, 'importJSON rejects invalid JSON');
  threw = false; try { store.importJSON('{"hello":1}'); } catch { threw = true; }
  check(threw, 'importJSON rejects non-Bloom JSON');
  check(store.getHistory().length === 1, 'failed import leaves data untouched');
  // v1 → v2 migration + defensive parsing
  store.importJSON(JSON.stringify({ settings: { units: 'stone', weeklyGoal: 99, equipment: ['dumbbell', 'laser'] }, ratings: { a: 2, b: 7 },
    history: [{ date: 'garbage' }, { date: '2026-01-02T10:00:00Z', exercises: [{ exId: 'x', block: 'hiit' }, 'junk'] }], weights: { x: [{ date: '2026-01-02T10:00:00Z', weight: 20, reps: 8 }] } }));
  const s = store.getSettings();
  check(s.units === 'lb' && s.weeklyGoal === 7 && s.equipment.join() === 'dumbbell', 'settings sanitized', s);
  check(store.getRating('a') === 2 && store.getRating('b') == null, 'ratings sanitized');
  check(store.getHistory().length === 1 && store.getHistory()[0].exercises.length === 1, 'history sanitized');
  check(store.weightHistory('x')[0]?.weight === 20, 'v1 weights migrated');
  let calls = 0; const un = store.subscribe(() => calls++);
  store.setSettings({ level: 1 }); un(); store.setSettings({ level: 2 });
  check(calls === 1, 'subscribe / unsubscribe');
  check(store.storageInfo().backend === 'memory', 'Node uses the in-memory backend');
  store.resetAll();
}

storeSuite();
if (!args.has('--real')) runSuite('synthetic fixture', FIXTURE);
if (!args.has('--fixture')) {
  if (EXERCISES.length >= 30) {
    const ids = new Set(EXERCISES.map(e => e.id));
    const missing = FIXTURE.map(e => e.id).filter(id => !ids.has(id));
    if (missing.length) console.log(`\n  note: real DB is missing ${missing.length} master-list ids: ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? '…' : ''}`);
    runSuite('real database', EXERCISES);
  } else console.log(`\n(real database has only ${EXERCISES.length} exercises — skipped; re-run when it lands)`);
}

console.log(`\n${failures ? '✗' : '✓'} ${checks - failures}/${checks} checks passed${failures ? `, ${failures} failed` : ''}`);
if (failMsgs.size) for (const [m, n] of failMsgs) console.log(`   ${n}× ${m}`);
process.exit(failures ? 1 : 0);
