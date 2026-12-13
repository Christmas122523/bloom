/**
 * Bloom taste engine (owner: Data & visuals).
 *
 * Learns what she enjoys from ratings: every rated exercise votes for its features
 * (tags, movement pattern, equipment, primary muscles). Unrated exercises then get a
 * predicted affinity from those learned feature scores.
 *
 * Contract API:
 *   preferenceWeight(ex, { discovery }) → number ≥ 0  (0 = never auto-pick: "not for me")
 *   tasteProfile() → { loves, likes, dislikes, tags: [{ tag, label, score }], summary: [string] }
 *   recommendations(n = 6) → [{ exId, reason }]
 *   isNew(id) → bool
 * Additions:
 *   affinity(ex) → number (≈ -1.5 … 2) predicted from learned features
 *   featureLabel(key) → friendly phrase for a feature key
 *   setExercisePool(list)  test hook: use a synthetic exercise list instead of the real DB
 */
import { EXERCISES } from '../data/exercises.js';
import { getRatings, getSettings, exerciseStats, getHistory, getPinned, subscribe } from '../store.js';

let POOL = EXERCISES;
let byId = null;
export function setExercisePool(list) { POOL = Array.isArray(list) ? list : EXERCISES; byId = null; cache = null; }
const pool = () => POOL;
const find = id => { if (!byId) byId = new Map(pool().map(e => [e.id, e])); return byId.get(id) || null; };

const RATING_VOTE = { 2: 2, 1: 1, [-1]: -1.5 };
const SHRINK = 1.5; // Bayesian-ish shrinkage: one love ≠ certainty

const PATTERN_LABEL = {
  squat: 'squats', hinge: 'hip hinges', lunge: 'lunges', 'push-h': 'pressing moves', 'push-v': 'overhead pressing',
  'pull-h': 'rows', 'pull-v': 'pull-downs and pull-ups', core: 'core work', cardio: 'cardio bursts', plyo: 'jumping moves',
  mobility: 'mobility work', stretch: 'stretching', arms: 'arm work', full: 'full-body moves',
};
const EQUIP_LABEL = {
  dumbbell: 'dumbbell work', kettlebell: 'kettlebell work', barbell: 'barbell lifts', bench: 'bench moves',
  'pullup-bar': 'pull-up bar work', band: 'band work', box: 'box work', 'jump-rope': 'jump rope', bodyweight: 'bodyweight moves',
};
const MUSCLE_WORD = {
  chest: 'chest', shoulders: 'shoulder', triceps: 'triceps', biceps: 'biceps', forearms: 'grip', lats: 'lat',
  'upper-back': 'upper-back', 'lower-back': 'lower-back', abs: 'ab', obliques: 'oblique', glutes: 'glute',
  quads: 'quad', hamstrings: 'hamstring', adductors: 'inner-thigh', calves: 'calf', 'hip-flexors': 'hip',
};

/** Feature keys for an exercise: 'p:<pattern>', 'e:<equipment>', 'm:<muscle>', 't:<tag>' (deduped by meaning). */
export function features(ex) {
  if (!ex) return [];
  const f = new Set();
  if (ex.pattern) f.add('p:' + ex.pattern);
  const eq = (ex.equipment || []).flatMap(e => String(e).split('|'));
  if (!eq.length) f.add('e:bodyweight');
  for (const e of eq) f.add('e:' + e);
  for (const m of ex.primary || []) f.add('m:' + m);
  for (const t of ex.tags || []) {
    const tag = String(t).toLowerCase();
    // a tag that names equipment or a muscle is the same feature
    if (EQUIP_LABEL[tag]) f.add('e:' + tag);
    else if (MUSCLE_WORD[tag]) f.add('m:' + tag);
    else if (PATTERN_LABEL[tag]) f.add('p:' + tag);
    else f.add('t:' + tag);
  }
  return [...f];
}

export function featureLabel(key) {
  const [k, v] = [key.slice(0, 1), key.slice(2)];
  if (k === 'p') return PATTERN_LABEL[v] || `${v} moves`;
  if (k === 'e') return EQUIP_LABEL[v] || `${v} work`;
  if (k === 'm') return `${MUSCLE_WORD[v] || v}-focused moves`;
  return `${v} moves`;
}
const shortLabel = key => key.slice(2).replace(/-/g, ' ');

// ── learned feature scores (cached; invalidated on any store change) ─────────────────────
let cache = null;
subscribe(() => { cache = null; });

function model() {
  if (cache) return cache;
  const ratings = getRatings();
  const sum = new Map(); const cnt = new Map();
  for (const [id, r] of Object.entries(ratings)) {
    const ex = find(id); if (!ex) continue;
    const vote = RATING_VOTE[r] ?? 0;
    for (const f of features(ex)) { sum.set(f, (sum.get(f) || 0) + vote); cnt.set(f, (cnt.get(f) || 0) + 1); }
  }
  const score = new Map();
  for (const [f, s] of sum) score.set(f, s / (cnt.get(f) + SHRINK));
  cache = { ratings, score, cnt };
  return cache;
}

export function affinity(ex) {
  const { score } = model();
  const fs = features(ex);
  if (!fs.length || !score.size) return 0;
  let s = 0; for (const f of fs) s += score.get(f) || 0;
  return s / Math.sqrt(fs.length * 2); // gentle: ~0.3–0.8 for a strong match
}

export function isNew(id) { return exerciseStats(id).count === 0; }

function daysSince(iso, now = Date.now()) { return iso ? (now - Date.parse(iso)) / 864e5 : Infinity; }

/**
 * Selection weight used by the generator.
 * love ≫ like > unrated; "not for me" → 0. Novelty boost scales with discovery (0..1),
 * recently-done penalty for variety, and learned tag affinity.
 */
export function preferenceWeight(ex, { discovery, now } = {}) {
  if (!ex) return 0;
  const { ratings } = model();
  const r = ratings[ex.id];
  if (r === -1) return 0;
  const disc = Number.isFinite(discovery) ? Math.min(1, Math.max(0, discovery)) : getSettings().discovery;
  let w = r === 2 ? 4 : r === 1 ? 2 : 1;

  const st = exerciseStats(ex.id);
  if (st.count === 0) w *= 0.6 + 2 * disc;            // 0.6× (familiar please) … 2.6× (surprise me)
  else if (disc < 0.5) w *= 1 + (0.5 - disc);          // low discovery: a nudge toward what she knows

  const d = daysSince(st.last, now);
  if (d < 2) w *= 0.3; else if (d < 5) w *= 0.55; else if (d < 9) w *= 0.8;

  const a = affinity(ex);
  w *= Math.min(2.2, Math.max(0.45, Math.exp(0.9 * a)));
  return w;
}

// ── profile ──────────────────────────────────────────────────────────────────────────────
const nameOf = id => find(id)?.name || id;
function joinNice(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

export function tasteProfile() {
  const { ratings, score, cnt } = model();
  const ids = Object.keys(ratings).filter(id => find(id));
  const byName = (a, b) => nameOf(a).localeCompare(nameOf(b));
  const use = id => exerciseStats(id).count * ((find(id)?.roles || []).some(r => r === 'strength' || r === 'hiit') ? 2 : 1);
  const byUse = (a, b) => use(b) - use(a) || byName(a, b);
  const loves = ids.filter(id => ratings[id] === 2).sort(byUse); // most-done favorites first
  const likes = ids.filter(id => ratings[id] === 1).sort(byName);
  const dislikes = ids.filter(id => ratings[id] === -1).sort(byName);

  const tags = [...score.entries()]
    .filter(([f, s]) => Math.abs(s) >= 0.25 && (cnt.get(f) || 0) >= 1)
    .sort((a, b) => b[1] - a[1] || (cnt.get(b[0]) - cnt.get(a[0])) || a[0].localeCompare(b[0]))
    .map(([f, s]) => ({ tag: shortLabel(f), key: f, label: featureLabel(f), score: Math.round(s * 100) / 100 }));

  const summary = [];
  const pos = tags.filter(t => t.score > 0.3);
  const neg = tags.filter(t => t.score < -0.3).reverse();
  if (!ids.length) {
    summary.push('Rate moves after your workouts and Bloom will start learning what you love.');
    summary.push('A heart means "more of this" — "not for me" means you’ll never see it again.');
  } else {
    if (pos.length >= 2) {
      // prefer two different kinds of feature for a richer sentence
      const a = pos[0]; const b = pos.find(t => t.key[0] !== a.key[0]) || pos[1];
      summary.push(`You light up for ${a.label} and ${b.label}.`);
    } else if (pos.length === 1) summary.push(`You light up for ${pos[0].label}.`);
    if (loves.length) {
      const fav = loves.slice(0, 2).map(nameOf);
      summary.push(loves.length === 1 ? `${fav[0]} is your favorite so far.`
        : `You’ve loved ${loves.length} moves — ${joinNice(fav)} ${loves.length > 2 ? 'are among' : 'are'} your favorites.`);
    } else if (likes.length) summary.push(`You’ve liked ${likes.length} move${likes.length > 1 ? 's' : ''} so far — tap the heart on the ones you truly love.`);
    if (neg.length) summary.push(`${cap(neg[0].label)} ${/s$/.test(neg[0].label) ? 'aren’t' : 'isn’t'} really your thing, so Bloom keeps ${/s$/.test(neg[0].label) ? 'them' : 'it'} light.`);
  }
  const tried = pool().filter(e => !isNew(e.id)).length;
  if (getHistory().length && summary.length < 4) {
    const left = pool().length - tried;
    summary.push(left > 0 ? `You’ve tried ${tried} of ${pool().length} moves — ${left} still waiting to be discovered.`
      : `You’ve tried every move in Bloom. Legend.`);
  }
  return { loves, likes, dislikes, tags, summary: summary.slice(0, 4) };
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ── recommendations ──────────────────────────────────────────────────────────────────────
function canDo(ex, settings) {
  const owned = new Set(settings.equipment || []);
  const known = new Set(['dumbbell', 'kettlebell', 'barbell', 'bench', 'pullup-bar', 'band', 'box', 'jump-rope']);
  const eqOk = (ex.equipment || []).every(req => String(req).split('|').some(e => owned.has(e) || !known.has(e)));
  return eqOk && !(settings.lowImpact && ex.impact === 'high') && (ex.level || 1) <= (settings.level || 2);
}
function jaccard(a, b) {
  const A = new Set(a); let inter = 0; for (const x of b) if (A.has(x)) inter++;
  return inter / (A.size + b.length - inter || 1);
}

export function recommendations(n = 6) {
  const settings = getSettings();
  const { ratings } = model();
  const pinned = new Set(getPinned());
  const favs = Object.entries(ratings).filter(([, r]) => r > 0).map(([id, r]) => ({ ex: find(id), r })).filter(x => x.ex);

  // area counts from the last 30 days (to suggest balance when there are no ratings yet)
  const areaCount = { push: 0, pull: 0, legs: 0, core: 0 };
  const cutoff = Date.now() - 30 * 864e5;
  for (const h of getHistory()) {
    if (Date.parse(h.date) < cutoff) break;
    for (const x of h.exercises) if (x.block === 'strength' || x.block === 'hiit') for (const a of find(x.exId)?.areas || []) if (a in areaCount) areaCount[a]++;
  }
  const leastArea = Object.entries(areaCount).sort((a, b) => a[1] - b[1])[0][0];
  const hasHistory = getHistory().length > 0;

  const cands = pool().filter(e => isNew(e.id) && !(e.id in ratings) && !pinned.has(e.id) && canDo(e, settings)
    && (e.roles || []).some(r => r === 'strength' || r === 'hiit' || r === 'warmup'));

  const scored = cands.map(ex => {
    const fx = features(ex);
    let best = null;
    for (const f of favs) {
      const sim = jaccard(fx, features(f.ex)) * (f.r === 2 ? 1.25 : 1);
      if (!best || sim > best.sim) best = { sim, f };
    }
    const a = affinity(ex);
    let score = a + (best ? best.sim * 1.5 : 0);
    if (hasHistory && (ex.areas || []).includes(leastArea)) score += 0.25;
    if ((ex.roles || []).includes('strength')) score += 0.1;          // the meatiest discoveries
    score -= Math.abs((ex.level || 1) - (settings.level || 2)) * 0.08;  // near her level
    let reason;
    if (best && best.sim >= 0.28) reason = `Because you ${best.f.r === 2 ? 'love' : 'like'} ${best.f.ex.name}`;
    else {
      const { score: fs } = model();
      const top = fx.map(f => [f, fs.get(f) || 0]).sort((x, y) => y[1] - x[1])[0];
      if (top && top[1] > 0.3) reason = `Matches your taste for ${featureLabel(top[0])}`;
      else if (hasHistory && (ex.areas || []).includes(leastArea)) reason = `Balances your week with more ${leastArea} work`;
      else if ((ex.level || 1) === 1) reason = 'A friendly first try';
      else reason = `A fresh take on ${PATTERN_LABEL[ex.pattern] || 'your training'}`;
    }
    return { ex, score, reason };
  }).sort((x, y) => y.score - x.score || x.ex.id.localeCompare(y.ex.id));

  // diversify: avoid two picks with the same pattern until we run out
  const out = []; const usedPatterns = new Set();
  for (const pass of [0, 1]) {
    for (const s of scored) {
      if (out.length >= n) break;
      if (out.some(o => o.exId === s.ex.id)) continue;
      if (pass === 0 && usedPatterns.has(s.ex.pattern)) continue;
      usedPatterns.add(s.ex.pattern);
      out.push({ exId: s.ex.id, reason: s.reason });
    }
  }
  return out;
}
