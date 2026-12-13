/**
 * Bloom workout generator (owner: Data & visuals).
 *
 * Contract API:
 *   generateWorkout({ minutes, strengthAreas, hiitAreas, hiitFormat, cooldown }) → Plan
 *   rerollItem(plan, blockIndex, itemIndex) → Plan (new object)
 *   estimateMinutes(plan) → number
 * Extra options / additions (all optional):
 *   generateWorkout({ ..., seed, rng, exclude: [exId], settings: {…overrides} })
 *   rerollItem(plan, bi, ii, { rng })
 *   estimateSeconds(plan) → number;  blockSeconds(block) → number
 *   suggestWeight(exOrId, reps) → number|null   progressive-overload suggestion in her units
 *   setExercisePool(list)  test hook (synthetic exercise list)
 *
 * Plan additions beyond ARCHITECTURE.md (all safe to ignore):
 *   plan.seed, plan.notes: [string] (friendly notes when the pool was thin and Bloom improvised),
 *   plan.skipped: [exId] (ids rerolled away, so rerolls don't bounce back),
 *   block.estSecs (estimated seconds incl. restBefore),
 *   warm-up/cool-down items: perSide: true → `secs` is the TOTAL; cue "switch sides" halfway,
 *   strength items: `secs` (instead of reps, reps: null) for timed holds (wall sit, plank…),
 *   hiit items: perSide (reps each side), or `secs` instead of reps for timed moves.
 *
 * Time model (used for estimates and fitting): warm-up/cool-down item = secs + 5 s transition;
 * strength item = sets × work + (sets − 1) × rest + 40 s setup, work = reps × tempo (×2 + 5 s per side);
 * HIIT block = restBefore + duration (amrap/emom: minutes; tabata: sets × rounds × (work+rest) +
 * (sets−1) × setRest; intervals: rounds × items × (work+rest) + (rounds−1) × roundRest — one
 * "round" = once through every item).
 */
import { EXERCISES } from '../data/exercises.js';
import { getSettings, getHistory, getPinned, getRatings, lastSession } from '../store.js';
import { preferenceWeight, setExercisePool as setTastePool } from './taste.js';

const AREAS = ['push', 'pull', 'legs', 'core'];
const FORMATS = ['amrap', 'emom', 'tabata', 'intervals'];
const KNOWN_EQ = new Set(['dumbbell', 'kettlebell', 'barbell', 'bench', 'pullup-bar', 'band', 'box', 'jump-rope']);
const LOAD_EQ = new Set(['dumbbell', 'kettlebell', 'barbell']);
const TRANS = 5;          // seconds between warm-up / cool-down moves
const SETUP = 40;         // seconds to set up each strength exercise
const HIIT_CAP = 20 * 60; // max HIIT work (excl. rest before)
const FORMAT_NAME = { amrap: 'AMRAP', emom: 'EMOM', tabata: 'Tabata', intervals: 'Intervals' };

let POOL = EXERCISES;
let byId = null;
export function setExercisePool(list) {
  POOL = Array.isArray(list) ? list : EXERCISES; byId = null;
  setTastePool(list);
}
const find = id => { if (!byId) byId = new Map(POOL.map(e => [e.id, e])); return byId.get(id) || null; };

// ── small utils ──────────────────────────────────────────────────────────────────────────
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round5 = v => Math.round(v / 5) * 5;
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const range = (v, d) => (Array.isArray(v) ? [v[0], v[v.length - 1]] : typeof v === 'number' ? [v, v] : d);
const inter = (a = [], b = []) => a.some(x => b.includes(x));

function hashSeed(s) {
  let h = 2166136261 >>> 0;
  for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(seed) {
  let a = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hasEquipment(ex, owned) {
  const set = new Set(owned || []);
  return (ex.equipment || []).every(req => String(req).split('|').some(e => set.has(e) || !KNOWN_EQ.has(e)));
}
const isLoaded = ex => (ex.equipment || []).some(req => String(req).split('|').some(e => LOAD_EQ.has(e)));
const usesBarbell = ex => (ex.equipment || []).some(req => String(req).split('|').every(e => e === 'barbell'));

// ── context & selection ─────────────────────────────────────────────────────────────────
function makeCtx(opts = {}) {
  const settings = { ...getSettings(), ...(opts.settings || {}) };
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  return {
    settings, seed,
    rng: typeof opts.rng === 'function' ? opts.rng : mulberry32(seed),
    ratings: getRatings(),
    pinned: getPinned(),
    history: getHistory(),
    used: new Set(),
    skip: new Set(opts.exclude || []),
    notes: [],
    now: Date.now(),
  };
}

/** Hard filters that are never relaxed: dislikes, equipment, low-impact, duplicates. */
function allowed(ex, ctx) {
  return ex && ctx.ratings[ex.id] !== -1 && !ctx.used.has(ex.id) && !ctx.skip.has(ex.id)
    && hasEquipment(ex, ctx.settings.equipment) && !(ctx.settings.lowImpact && ex.impact === 'high');
}
const levelOk = (ex, ctx, slack = 0) => (ex.level || 1) <= ctx.settings.level + slack;
function levelFit(ex, ctx) {
  const d = ctx.settings.level - (ex.level || 1);
  return d === 0 ? 1 : d === 1 ? 0.75 : d >= 2 ? 0.45 : 0.5;
}

function pickWeighted(cands, ctx, extra = () => 1) {
  if (!cands.length) return null;
  const ws = cands.map(e => Math.max(0, preferenceWeight(e, { discovery: ctx.settings.discovery, now: ctx.now })) * Math.max(0, extra(e)) * levelFit(e, ctx));
  const total = ws.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return cands[Math.floor(ctx.rng() * cands.length)];
  let r = ctx.rng() * total;
  for (let i = 0; i < cands.length; i++) { r -= ws[i]; if (r <= 0) return cands[i]; }
  return cands[cands.length - 1];
}

/** Try successive candidate filters (most → least strict); first non-empty wins. */
function pickTiered(ctx, tiers, extra) {
  for (let i = 0; i < tiers.length; i++) {
    const cands = POOL.filter(e => allowed(e, ctx) && tiers[i](e));
    const ex = pickWeighted(cands, ctx, extra);
    if (ex) return { ex, level: i };
  }
  return { ex: null, level: tiers.length };
}
const pinnedFor = (ctx, test) => ctx.pinned.map(find).filter(e => e && allowed(e, ctx) && levelOk(e, ctx, 1) && test(e));
function note(ctx, msg) { if (!ctx.notes.includes(msg)) ctx.notes.push(msg); }

// ── history helpers ─────────────────────────────────────────────────────────────────────
function daysSinceArea(ctx, area) {
  for (const h of ctx.history) {
    if ((h.exercises || []).some(x => (x.block === 'strength' || x.block === 'hiit') && (find(x.exId)?.areas || []).includes(area))) {
      return (ctx.now - Date.parse(h.date)) / 864e5;
    }
  }
  return 999;
}

// ── strength ────────────────────────────────────────────────────────────────────────────
function strengthSlots(ctx, areas, n) {
  const order = areas.map((a, i) => ({ a, i, d: daysSinceArea(ctx, a) }))
    .sort((x, y) => (y.d - x.d) || (x.i - y.i)).map(x => x.a);
  const t1 = a => (a === 'core' ? 2 : 1);
  const [A, B, C] = order;
  if (order.length === 1) return n === 3 ? [[A, t1(A)], [A, 2], [A, 3]] : [[A, t1(A)], [A, 2]];
  if (order.length === 2) return n === 3 ? [[A, t1(A)], [B, t1(B)], [A, 2]] : [[A, t1(A)], [B, t1(B)]];
  return n === 3 ? [[A, t1(A)], [B, t1(B)], [C, 2]] : [[A, t1(A)], [B, t1(B)]];
}

function chooseStrength(ctx, areas, n) {
  const slots = strengthSlots(ctx, areas, n).map(([area, tier]) => ({ area, tier, ex: null }));
  // pinned first
  for (const ex of pinnedFor(ctx, e => (e.roles || []).includes('strength') && inter(e.areas, areas))) {
    const slot = slots.find(s => !s.ex && (ex.areas || []).includes(s.area));
    if (slot) { slot.ex = ex; ctx.used.add(ex.id); }
  }
  const patterns = () => new Set(slots.filter(s => s.ex).map(s => s.ex.pattern));
  for (const slot of slots) {
    if (slot.ex) continue;
    const isS = e => (e.roles || []).includes('strength');
    const inArea = e => (e.areas || []).includes(slot.area);
    const tierD = e => Math.abs((e.tier || 2) - slot.tier);
    const pats = patterns();
    const { ex, level } = pickTiered(ctx, [
      e => isS(e) && inArea(e) && levelOk(e, ctx) && tierD(e) === 0 && !pats.has(e.pattern),
      e => isS(e) && inArea(e) && levelOk(e, ctx) && tierD(e) <= 1 && !pats.has(e.pattern),
      e => isS(e) && inArea(e) && levelOk(e, ctx),
      e => isS(e) && inArea(e) && levelOk(e, ctx, 1),
      e => isS(e) && inter(e.areas, areas) && levelOk(e, ctx, 1),
      e => isS(e),
    ], e => (pats.has(e.pattern) ? 0.3 : 1));
    if (!ex) continue;
    if (level >= 5) note(ctx, `Your equipment limits ${slot.area} strength options, so Bloom borrowed another lift.`);
    slot.ex = ex; ctx.used.add(ex.id);
  }
  return slots.filter(s => s.ex).map(s => s.ex).sort((a, b) => (a.tier || 2) - (b.tier || 2));
}

function strengthDose(ex, level) {
  const d = ex.dose?.strength || {};
  const [sLo, sHi] = range(d.sets, [3, 4]);
  const timed = d.reps == null && d.secs != null;
  const [rLo, rHi] = range(timed ? d.secs : d.reps, timed ? [30, 45] : [8, 12]);
  const loaded = isLoaded(ex);
  const mid = Math.round((rLo + rHi) / 2);
  // loaded lifts: beginners go lighter for more reps; bodyweight: beginners do fewer reps
  let reps = level === 1 ? (loaded ? rHi : rLo) : level === 3 ? (loaded ? rLo : rHi) : mid;
  if (timed) reps = round5(reps);
  const tierN = ex.tier || 2;
  const sets = level === 1 ? sLo : level === 3 ? sHi : (tierN === 1 ? Math.ceil : Math.floor)((sLo + sHi) / 2);
  const tier = ex.tier || 2;
  const baseRest = num(d.rest, 60);
  const rest = baseRest + (level === 3 && loaded && tier === 1 ? 15 : 0);
  return {
    sets, reps, rest, timed,
    bounds: { // how far the time-fitter may stretch this lift (main lifts stretch most)
      sets: [2, Math.min(tier === 1 ? 6 : 5, sHi + (tier === 3 ? 1 : 2))],
      reps: timed ? [Math.max(15, rLo - 10), rHi + 15] : [Math.max(4, rLo - 2), Math.min(rHi + 3, Math.max(rHi, 25))],
      rest: [Math.max(30, baseRest - 30), Math.min(180, baseRest + (tier === 1 ? 75 : tier === 2 ? 45 : 30))],
    },
  };
}

function strengthItemSecs(it) {
  const ex = find(it.exId);
  const work = it.secs != null && it.reps == null ? it.secs : (it.reps || 0) * num(ex?.tempo, 3);
  const per = work * (it.perSide ? 2 : 1) + (it.perSide ? 5 : 0);
  return it.sets * per + Math.max(0, it.sets - 1) * (it.rest || 0) + SETUP;
}

function makeStrengthItem(ex, ctx, doseOverride) {
  const d = doseOverride || strengthDose(ex, ctx.settings.level);
  const it = { exId: ex.id, sets: d.sets, reps: d.timed ? null : d.reps, rest: d.rest, perSide: !!ex.unilateral, weight: null };
  if (d.timed) it.secs = d.reps;
  it.weight = d.timed ? null : suggestWeight(ex, d.reps);
  Object.defineProperty(it, '_b', { value: d.bounds, enumerable: false, writable: true });
  return it;
}

/** Greedy best-improvement fit of sets / rest / reps to a seconds budget. */
function fitStrength(items, budget) {
  const total = () => items.reduce((s, it) => s + strengthItemSecs(it), 0);
  for (let iter = 0; iter < 80; iter++) {
    const cur = total(); const diff = budget - cur;
    if (Math.abs(diff) <= 15) break;
    const moves = [];
    const setsArr = items.map(x => x.sets); const mn = Math.min(...setsArr); const mx = Math.max(...setsArr);
    items.forEach((it, i) => {
      const b = it._b || { sets: [2, 6], reps: [4, 20], rest: [30, 180] };
      const timed = it.reps == null;
      const dir = diff > 0 ? 1 : -1;
      // sets stay balanced across lifts; the main lift gains first and loses last
      const setPen = dir > 0 ? 6 * (it.sets - mn) + i * 2 - (i === 0 ? 3 : 0) : 6 * (mx - it.sets) + (items.length - 1 - i) * 2;
      if (b.sets[0] <= it.sets + dir && it.sets + dir <= b.sets[1]) moves.push({ i, k: 'sets', v: it.sets + dir, pen: setPen });
      const r = it.rest + dir * 15;
      if (b.rest[0] <= r && r <= b.rest[1]) moves.push({ i, k: 'rest', v: r, pen: dir < 0 ? (i === 0 ? 20 : 10) : (i === 0 ? 8 : 14) });
      if (timed) { const s = it.secs + dir * 5; if (b.reps[0] <= s && s <= b.reps[1]) moves.push({ i, k: 'secs', v: s, pen: 18 }); }
      else { const rp = it.reps + dir; if (b.reps[0] <= rp && rp <= b.reps[1]) moves.push({ i, k: 'reps', v: rp, pen: 18 }); }
    });
    let best = null;
    for (const m of moves) {
      const it = items[m.i]; const old = it[m.k]; it[m.k] = m.v;
      const score = Math.abs(budget - total()) + m.pen;
      it[m.k] = old;
      if (!best || score < best.score) best = { ...m, score };
    }
    if (!best || best.score - best.pen >= Math.abs(diff) - 2) break; // no improvement possible
    items[best.i][best.k] = best.v;
  }
  return items;
}

/** Simple progressive overload, in her current units. */
export function suggestWeight(exOrId, reps) {
  const ex = typeof exOrId === 'string' ? find(exOrId) : exOrId;
  if (!ex || !isLoaded(ex)) return null;
  const last = lastSession(ex.id);
  const sets = (last?.sets || []).filter(s => s.weight != null);
  if (!sets.length) return null;
  const top = Math.max(...sets.map(s => s.weight));
  const atTop = sets.filter(s => s.weight === top);
  const units = getSettings().units;
  const step = units === 'kg' ? (usesBarbell(ex) ? 2.5 : top < 8 ? 1 : 2) : (usesBarbell(ex) ? 5 : top < 15 ? 2.5 : 5);
  const days = (Date.now() - Date.parse(last.date)) / 864e5;
  const snap = w => Math.max(step, Math.round(w / step) * step);
  if (days > 42) return snap(top * 0.9);                        // long break: ease back in
  const goal = num(reps, null);
  const hitAll = atTop.every(s => (s.reps ?? 0) >= (s.target ?? goal ?? Infinity));
  return hitAll ? top + step : top;
}

// ── HIIT ────────────────────────────────────────────────────────────────────────────────
function formatAffinity(ctx, f) {
  let sum = 0; let n = 0;
  for (const h of ctx.history.slice(0, 30)) {
    if (!String(h.hiitFormat || '').split('+').includes(f)) continue;
    for (const x of h.exercises || []) if (x.block === 'hiit' && ctx.ratings[x.exId] != null) { sum += ctx.ratings[x.exId]; n++; }
  }
  return n ? sum / n : 0;
}
function chooseFormat(ctx, minutes, already) {
  const recent = ctx.history.slice(0, 3).map(h => String(h.hiitFormat || '').split('+'));
  const suit = {
    amrap: minutes < 5 ? 0.6 : 1.1,
    emom: minutes < 5 ? 0.6 : minutes <= 14 ? 1.1 : 0.9,
    tabata: minutes <= 6 ? 1.4 : minutes <= 10 ? 1 : 0.6,
    intervals: minutes < 6 ? 0.7 : 1,
  };
  const ws = FORMATS.map(f => {
    let w = suit[f];
    if (recent[0]?.includes(f)) w *= 0.3; else if (recent[1]?.includes(f)) w *= 0.6; else if (recent[2]?.includes(f)) w *= 0.85;
    w *= 1 + 0.2 * formatAffinity(ctx, f);
    if (already.includes(f)) w *= 0.25;
    return Math.max(0.01, w);
  });
  let r = ctx.rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < FORMATS.length; i++) { r -= ws[i]; if (r <= 0) return FORMATS[i]; }
  return FORMATS[0];
}

function chooseHiitExercises(ctx, areas, n) {
  const out = [];
  for (const ex of pinnedFor(ctx, e => (e.roles || []).includes('hiit') && inter(e.areas, areas))) {
    if (out.length >= n) break;
    out.push(ex); ctx.used.add(ex.id);
  }
  for (let i = out.length; i < n; i++) {
    const area = areas[i % areas.length];
    const pats = new Set(out.map(e => e.pattern));
    const isH = e => (e.roles || []).includes('hiit');
    const isBW = e => (e.roles || []).includes('strength') && !isLoaded(e) && (e.dose?.hiit || e.dose?.strength);
    const { ex, level } = pickTiered(ctx, [
      e => isH(e) && (e.areas || []).includes(area) && levelOk(e, ctx),
      e => isH(e) && inter(e.areas, areas) && levelOk(e, ctx),
      e => isH(e) && inter(e.areas, areas) && levelOk(e, ctx, 1),
      e => isBW(e) && inter(e.areas, areas) && levelOk(e, ctx, 1),
      e => isH(e) && (e.pattern === 'full' || e.pattern === 'cardio') && levelOk(e, ctx, 1),
      e => isH(e),
      e => isBW(e),
      e => (e.roles || []).includes('warmup') && e.warmupType === 'cardio',
    ], e => (pats.has(e.pattern) ? 0.35 : 1));
    if (!ex) break;
    if (level >= 4) note(ctx, `Not many ${areas.join(' + ')} HIIT moves fit your equipment, so Bloom added a full-body move.`);
    out.push(ex); ctx.used.add(ex.id);
  }
  return out;
}

const hiitLevelScale = lvl => (lvl === 1 ? 0.75 : lvl === 3 ? 1.25 : 1);
function niceReps(r) { return r <= 10 ? Math.max(3, Math.round(r)) : r <= 20 ? Math.round(r / 2) * 2 : Math.round(r / 5) * 5; }

function hiitItem(ex, format, ctx) {
  const d = ex.dose?.hiit || {};
  const fromStrength = ex.dose?.strength ? range(ex.dose.strength.reps, null) : null;
  const baseReps = num(d.reps, fromStrength ? Math.round((fromStrength[0] + fromStrength[1]) / 2) : null);
  const baseSecs = num(d.secs, 40);
  const it = { exId: ex.id };
  if (ex.unilateral) it.perSide = true;
  if (format === 'tabata' || format === 'intervals') return it;
  if (baseReps == null) { it.secs = format === 'emom' ? Math.min(40, round5(baseSecs)) : round5(baseSecs); return it; }
  let reps = niceReps(baseReps * hiitLevelScale(ctx.settings.level));
  if (format === 'emom') {
    const per = num(ex.tempo, 2.5) * (ex.unilateral ? 2 : 1);
    reps = Math.max(3, Math.min(niceReps(reps * 0.8), Math.floor(40 / per)));
  }
  it.reps = reps;
  return it;
}

function buildHiitBlock(ctx, format, areas, budget, restBefore, idx, totalBlocks) {
  const lvl = ctx.settings.level;
  const b = { kind: 'hiit', title: '', format, restBefore };
  const avail = Math.max(120, budget - restBefore);
  if (format === 'amrap' || format === 'emom') {
    let minutes = clamp(Math.round(avail / 60), 3, 20);
    let n;
    if (format === 'amrap') n = minutes >= 10 ? 4 : 3;
    else {
      n = [3, 4, 2].find(k => minutes % k === 0) || 3;
      if (minutes % n) minutes = Math.max(3, Math.round(minutes / n) * n);
    }
    const exs = chooseHiitExercises(ctx, areas, n);
    b.minutes = minutes;
    b.items = exs.map(e => hiitItem(e, format, ctx));
  } else if (format === 'tabata') {
    const sets = clamp(Math.round((avail + 60) / 300), 1, 4);
    const exs = chooseHiitExercises(ctx, areas, sets >= 2 ? 4 : 2);
    Object.assign(b, { rounds: 8, work: 20, rest: 10, sets, setRest: 60, items: exs.map(e => hiitItem(e, format, ctx)) });
  } else {
    const [work, rest] = lvl === 1 ? [30, 30] : lvl === 3 ? [45, 15] : [40, 20];
    const roundRest = 60;
    let best = null;
    for (let n = 3; n <= 5; n++) {
      for (let rounds = 1; rounds <= 6; rounds++) {
        const dur = rounds * n * (work + rest) + (rounds - 1) * roundRest;
        const score = Math.abs(dur - avail) + (rounds === 1 ? 45 : 0) + (n === 5 ? 10 : 0);
        if (!best || score < best.score) best = { n, rounds, score };
      }
    }
    const exs = chooseHiitExercises(ctx, areas, best.n);
    Object.assign(b, { rounds: best.rounds, work, rest, roundRest, items: exs.map(e => hiitItem(e, format, ctx)) });
  }
  retitle(b, totalBlocks, idx);
  return b;
}

function retitle(b, totalBlocks, idx) {
  const name = FORMAT_NAME[b.format] + (totalBlocks > 1 ? ` ${idx + 1}` : '');
  if (b.format === 'amrap' || b.format === 'emom') b.title = `${name} · ${b.minutes} min`;
  else if (b.format === 'tabata') b.title = b.sets > 1 ? `${name} · ${b.sets} × 4 min` : `${name} · 4 min`;
  else b.title = `${name} · ${b.rounds} round${b.rounds > 1 ? 's' : ''}`;
}

// ── warm-up & cool-down ─────────────────────────────────────────────────────────────────
const intensity = e => ({ none: 0, low: 1, high: 2 }[e.impact] ?? 1) * 2 + (e.level || 1) + (e.pattern === 'plyo' ? 1 : 0);

function timedItem(ex, role, secs) {
  const it = { exId: ex.id, secs };
  if (ex.unilateral) it.perSide = true;
  return it;
}
function baseSecs(ex, role) {
  const s = num(ex.dose?.[role]?.secs, 40);
  return ex.unilateral ? Math.min(90, s * 1.5) : s;
}
/** Scale item secs (5 s steps, 20–90 s) so the list fills `budget` including transitions. */
function fitTimed(items, budget) {
  const n = items.length; if (!n) return items;
  const sum = items.reduce((s, it) => s + it.secs, 0);
  const avail = budget - n * TRANS;
  const k = avail / (sum || 1);
  items.forEach(it => { it.secs = clamp(round5(it.secs * k), it.perSide ? 30 : 20, 90); });
  // nudge to close the remaining gap
  for (let guard = 0; guard < 40; guard++) {
    const diff = avail - items.reduce((s, it) => s + it.secs, 0);
    if (Math.abs(diff) < 5) break;
    const dir = diff > 0 ? 5 : -5;
    const cand = items.filter(it => (dir > 0 ? it.secs < 90 : it.secs > (it.perSide ? 30 : 20)))
      .sort((a, b) => (dir > 0 ? a.secs - b.secs : b.secs - a.secs))[0];
    if (!cand) break;
    cand.secs += dir;
  }
  return items;
}

function buildWarmup(ctx, areas, budget) {
  const cardioBudget = budget * 0.4;
  const k = clamp(Math.round(cardioBudget / 50), 1, 3);
  const cardio = [];
  for (const ex of pinnedFor(ctx, e => (e.roles || []).includes('warmup') && e.warmupType === 'cardio')) {
    if (cardio.length < k) { cardio.push(ex); ctx.used.add(ex.id); }
  }
  while (cardio.length < k) {
    const isC = e => (e.roles || []).includes('warmup') && e.warmupType === 'cardio';
    const { ex } = pickTiered(ctx, [
      e => isC(e) && levelOk(e, ctx) && (cardio.length > 0 || e.impact !== 'high'),
      e => isC(e) && levelOk(e, ctx, 1),
      e => isC(e),
      e => (e.roles || []).includes('warmup') && e.pattern === 'cardio',
    ], e => (cardio.length === 0 ? 1 / (1 + intensity(e) * 0.3) : 1));
    if (!ex) break;
    cardio.push(ex); ctx.used.add(ex.id);
  }
  cardio.sort((a, b) => intensity(a) - intensity(b)); // gentle → brisk

  const cItems = fitTimed(cardio.map(e => timedItem(e, 'warmup', 45)), cardioBudget);
  // whatever cardio couldn't use (thin pool) flows to mobility
  const mobBudget = budget - cItems.reduce((t, it) => t + it.secs + TRANS, 0);
  const m = clamp(Math.round(mobBudget / 45), Math.max(2, Math.min(areas.length, 4)), 8);
  const mob = [];
  const covered = new Set();
  for (const ex of pinnedFor(ctx, e => (e.roles || []).includes('warmup') && e.warmupType === 'mobility' && inter(e.areas, areas))) {
    if (mob.length < m) { mob.push(ex); ctx.used.add(ex.id); (ex.areas || []).forEach(a => covered.add(a)); }
  }
  for (let i = 0; mob.length < m && i < m * 3; i++) {
    const need = areas.find(a => !covered.has(a)) || areas[mob.length % areas.length];
    const isM = e => (e.roles || []).includes('warmup') && e.warmupType === 'mobility';
    const { ex } = pickTiered(ctx, [
      e => isM(e) && (e.areas || []).includes(need) && levelOk(e, ctx),
      e => isM(e) && inter(e.areas, areas) && levelOk(e, ctx),
      e => isM(e) && levelOk(e, ctx, 1),
      e => isM(e),
    ], e => 1 + 0.4 * (e.areas || []).filter(a => areas.includes(a) && !covered.has(a)).length);
    if (!ex) break;
    mob.push(ex); ctx.used.add(ex.id); (ex.areas || []).forEach(a => covered.add(a));
  }
  const mItems = fitTimed(mob.map(e => timedItem(e, 'warmup', baseSecs(e, 'warmup'))), mobBudget);
  return { kind: 'warmup', title: 'Warm-up', items: [...cItems, ...mItems] };
}

function buildCooldown(ctx, trained, budget) {
  const k = clamp(Math.round(budget / 50), 2, 5);
  const picks = [];
  for (const ex of pinnedFor(ctx, e => (e.roles || []).includes('cooldown'))) {
    if (picks.length < k) { picks.push(ex); ctx.used.add(ex.id); }
  }
  const hit = new Map(trained);
  while (picks.length < k) {
    const isCd = e => (e.roles || []).includes('cooldown');
    const { ex } = pickTiered(ctx, [e => isCd(e) && levelOk(e, ctx, 1), isCd],
      e => 0.3 + (e.primary || []).reduce((t, m) => t + (hit.get(m) || 0), 0) + 0.5 * (e.secondary || []).reduce((t, m) => t + (hit.get(m) || 0), 0));
    if (!ex) break;
    picks.push(ex); ctx.used.add(ex.id);
    for (const m of ex.primary || []) if (hit.has(m)) hit.set(m, hit.get(m) * 0.35); // spread stretches over muscles
  }
  const items = fitTimed(picks.map(e => timedItem(e, 'cooldown', baseSecs(e, 'cooldown'))), budget);
  return { kind: 'cooldown', title: 'Cool-down', items };
}

// ── estimates ───────────────────────────────────────────────────────────────────────────
export function blockSeconds(b) {
  if (!b) return 0;
  if (b.kind === 'warmup' || b.kind === 'cooldown') return (b.items || []).reduce((s, it) => s + num(it.secs, 40) + TRANS, 0);
  if (b.kind === 'strength') return (b.items || []).reduce((s, it) => s + strengthItemSecs(it), 0);
  if (b.kind === 'hiit') {
    const rb = num(b.restBefore, 0); const n = (b.items || []).length || 1;
    if (b.format === 'amrap' || b.format === 'emom') return rb + num(b.minutes, 0) * 60;
    if (b.format === 'tabata') { const sets = num(b.sets, 1); return rb + sets * num(b.rounds, 8) * (num(b.work, 20) + num(b.rest, 10)) + (sets - 1) * num(b.setRest, 60); }
    if (b.format === 'intervals') { const r = num(b.rounds, 1); return rb + r * n * (num(b.work, 40) + num(b.rest, 20)) + (r - 1) * num(b.roundRest, 60); }
  }
  return 0;
}
export const estimateSeconds = plan => (plan?.blocks || []).reduce((s, b) => s + blockSeconds(b), 0);
export const estimateMinutes = plan => Math.round(estimateSeconds(plan) / 60);

// ── main ────────────────────────────────────────────────────────────────────────────────
function cleanAreas(a) { return Array.isArray(a) ? [...new Set(a.filter(x => AREAS.includes(x)))] : []; }

export function generateWorkout(opts = {}) {
  const ctx = makeCtx(opts);
  const s = ctx.settings;
  const minutes = clamp(Math.round(num(opts.minutes, s.defaultMinutes || 30)), 10, 90);
  let strengthAreas = cleanAreas(opts.strengthAreas);
  let hiitAreas = cleanAreas(opts.hiitAreas);
  if (!strengthAreas.length && !hiitAreas.length) strengthAreas = hiitAreas = ['push', 'pull', 'legs'];
  else if (!strengthAreas.length) strengthAreas = hiitAreas;
  else if (!hiitAreas.length) hiitAreas = strengthAreas;
  const hiitFormat = FORMATS.includes(opts.hiitFormat) ? opts.hiitFormat : 'auto';
  const cooldown = typeof opts.cooldown === 'boolean' ? opts.cooldown : s.cooldown !== false;
  const union = AREAS.filter(a => strengthAreas.includes(a) || hiitAreas.includes(a));

  // budget (seconds)
  const T = minutes * 60;
  const W = clamp(T * 0.18, minutes <= 20 ? 180 : 240, 540);
  const C = cooldown ? clamp(T * 0.07, 120, 240) : 0;
  const R = T - W - C;
  const restBefore = minutes <= 20 ? 45 : 60;
  let H = Math.min(R * 0.45, HIIT_CAP + restBefore);
  const S = R - H;

  // 1. strength exercises
  const nLifts = S < 720 && !(strengthAreas.length >= 3 && S >= 540) ? 2 : 3;
  const lifts = chooseStrength(ctx, strengthAreas, nLifts);

  // 2. HIIT (one block, or two when long)
  const split = H - restBefore > 14 * 60;
  const nBlocks = split ? 2 : 1;
  const hiitBlocks = [];
  const formats = [];
  for (let i = 0; i < nBlocks; i++) {
    const rb = i === 0 ? restBefore : 90;
    const per = split ? (H - restBefore - 90) / 2 + rb : H; // block budget incl. its restBefore
    const blockMin = (per - rb) / 60;
    const f = hiitFormat === 'auto' ? chooseFormat(ctx, blockMin, formats) : hiitFormat;
    formats.push(f);
    hiitBlocks.push(buildHiitBlock(ctx, f, hiitAreas, per, rb, i, nBlocks));
  }
  if (hiitBlocks.length === 2 && hiitBlocks[1].items.length < 2) {
    // pool too thin for a second block: fold it back (time flows to strength / the first block)
    for (const it of hiitBlocks.pop().items) ctx.used.delete(it.exId);
    retitle(hiitBlocks[0], 1, 0);
  }

  // 3. warm-up for the union of areas, 4. cool-down for what was trained
  const warm = buildWarmup(ctx, union, W);
  const trained = new Map();
  for (const ex of [...lifts, ...hiitBlocks.flatMap(b => b.items.map(it => find(it.exId)))]) {
    for (const m of ex?.primary || []) trained.set(m, (trained.get(m) || 0) + 1);
    for (const m of ex?.secondary || []) trained.set(m, (trained.get(m) || 0) + 0.4);
  }
  const cool = cooldown ? buildCooldown(ctx, trained, C) : null;

  // 5. fit strength to whatever time is left
  const strengthBudget = T - blockSeconds(warm) - hiitBlocks.reduce((a, b) => a + blockSeconds(b), 0) - (cool ? blockSeconds(cool) : 0);
  const items = fitStrength(lifts.map(ex => makeStrengthItem(ex, ctx)), strengthBudget);
  for (const it of items) {
    const ex = find(it.exId);
    if (it.reps != null) it.weight = suggestWeight(ex, it.reps);
  }
  const strength = { kind: 'strength', title: 'Strength', items: [] };
  const syncStrength = () => { strength.items = items.map(stripPrivate); };
  syncStrength();

  // 6. final correction: if strength couldn't absorb the gap, flex AMRAP/EMOM minutes
  const blocks = [warm, strength, ...hiitBlocks, ...(cool ? [cool] : [])];
  for (let guard = 0; guard < 12; guard++) {
    const diff = T - blocks.reduce((a, b) => a + blockSeconds(b), 0);
    if (Math.abs(diff) < 60) break;
    let best = null;
    for (const b of hiitBlocks) {
      const dir = diff > 0 ? 1 : -1;
      const two = hiitBlocks.length > 1;
      const [key, step, lo, hi] = b.format === 'tabata' ? ['sets', 1, 1, two ? 3 : 5] : b.format === 'intervals' ? ['rounds', 1, 1, two ? 5 : 8]
        : ['minutes', b.format === 'emom' ? (b.items.length || 1) : 1, 3, two ? 15 : 20];
      const v = b[key] + dir * step;
      if (v < lo || v > hi) continue;
      const before = blockSeconds(b); const old = b[key]; b[key] = v;
      const after = blockSeconds(b); b[key] = old;
      const gain = Math.abs(diff) - Math.abs(diff - (after - before));
      if (gain > 0 && (!best || gain > best.gain)) best = { b, key, v, gain };
    }
    if (!best) break;
    best.b[best.key] = best.v;
    retitle(best.b, hiitBlocks.length, hiitBlocks.indexOf(best.b));
  }
  // last resort (thin pool, long session): let the lifts stretch a little further
  const gap = T - blocks.reduce((a, b) => a + blockSeconds(b), 0);
  if (gap > T * 0.05) {
    for (const it of items) it._b = { ...it._b, sets: [it._b.sets[0], 6], rest: [it._b.rest[0], Math.max(it._b.rest[1], 120)] };
    fitStrength(items, blockSeconds(strength) + gap);
    syncStrength();
  }
  for (const b of blocks) b.estSecs = blockSeconds(b);

  const plan = {
    id: 'p-' + Date.now().toString(36) + '-' + Math.floor(ctx.rng() * 1e6).toString(36),
    createdAt: new Date().toISOString(),
    params: { minutes, strengthAreas, hiitAreas, hiitFormat, cooldown },
    estMinutes: 0,
    blocks,
    seed: ctx.seed,
    notes: ctx.notes,
  };
  plan.estMinutes = estimateMinutes(plan);
  return plan;
}

function stripPrivate(it) { const o = { ...it }; return o; }

// ── reroll ──────────────────────────────────────────────────────────────────────────────
export function rerollItem(plan, blockIndex, itemIndex, opts = {}) {
  const next = JSON.parse(JSON.stringify(plan || {}));
  const block = next.blocks?.[blockIndex];
  const item = block?.items?.[itemIndex];
  if (!item) return next;
  const old = find(item.exId);
  const ctx = makeCtx({ rng: opts.rng || Math.random, exclude: [...(next.skipped || []), item.exId] });
  for (const b of next.blocks) for (const it of b.items || []) ctx.used.add(it.exId);
  const p = next.params || {};
  const sA = cleanAreas(p.strengthAreas); const hA = cleanAreas(p.hiitAreas);
  const union = [...new Set([...sA, ...hA])];
  const oldAreas = old?.areas || [];
  let ex = null;

  if (block.kind === 'warmup') {
    const type = old?.warmupType || 'mobility';
    const areas = type === 'mobility' ? (oldAreas.filter(a => union.includes(a)).length ? oldAreas.filter(a => union.includes(a)) : union) : union;
    const isW = e => (e.roles || []).includes('warmup') && e.warmupType === type;
    ex = pickTiered(ctx, [
      e => isW(e) && (type === 'cardio' || inter(e.areas, areas)) && levelOk(e, ctx),
      e => isW(e) && levelOk(e, ctx, 1),
      isW,
    ]).ex;
    if (ex) Object.assign(block.items[itemIndex], { exId: ex.id, perSide: ex.unilateral ? true : undefined });
  } else if (block.kind === 'strength') {
    const areas = oldAreas.filter(a => sA.includes(a)).length ? oldAreas.filter(a => sA.includes(a)) : sA.length ? sA : oldAreas;
    const tier = old?.tier || 2;
    const isS = e => (e.roles || []).includes('strength');
    ex = pickTiered(ctx, [
      e => isS(e) && inter(e.areas, areas) && levelOk(e, ctx) && Math.abs((e.tier || 2) - tier) === 0,
      e => isS(e) && inter(e.areas, areas) && levelOk(e, ctx) && Math.abs((e.tier || 2) - tier) <= 1,
      e => isS(e) && inter(e.areas, areas) && levelOk(e, ctx, 1),
      e => isS(e) && inter(e.areas, sA.length ? sA : areas),
    ], e => (e.pattern === old?.pattern ? 1.3 : 1)).ex;
    if (ex) {
      const d = strengthDose(ex, ctx.settings.level);
      const it = makeStrengthItem(ex, ctx, d);
      // keep the time footprint: same sets & rest, reps from the new dose
      it.sets = item.sets; it.rest = item.rest;
      const fitted = fitStrength([it], strengthItemSecs({ ...item }));
      block.items[itemIndex] = stripPrivate(fitted[0]);
      if (fitted[0].reps != null) block.items[itemIndex].weight = suggestWeight(ex, fitted[0].reps);
    }
  } else if (block.kind === 'hiit') {
    const areas = hA.length ? hA : oldAreas;
    const isH = e => (e.roles || []).includes('hiit');
    ex = pickTiered(ctx, [
      e => isH(e) && inter(e.areas, oldAreas.filter(a => areas.includes(a)).length ? oldAreas.filter(a => areas.includes(a)) : areas) && levelOk(e, ctx),
      e => isH(e) && inter(e.areas, areas) && levelOk(e, ctx, 1),
      isH,
    ], e => (e.pattern === old?.pattern ? 1.2 : 1)).ex;
    if (ex) block.items[itemIndex] = hiitItem(ex, block.format, ctx);
  } else if (block.kind === 'cooldown') {
    const target = new Set([...(old?.primary || []), ...(old?.secondary || [])]);
    const isCd = e => (e.roles || []).includes('cooldown');
    ex = pickTiered(ctx, [isCd], e => 0.3 + (e.primary || []).filter(m => target.has(m)).length).ex;
    if (ex) Object.assign(block.items[itemIndex], { exId: ex.id, perSide: ex.unilateral ? true : undefined });
  }
  if (ex) {
    for (const it of block.items) if (it.perSide === undefined) delete it.perSide;
    next.skipped = [...(next.skipped || []), item.exId].slice(-30);
  }
  for (const b of next.blocks) b.estSecs = blockSeconds(b);
  next.estMinutes = estimateMinutes(next);
  return next;
}
