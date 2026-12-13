/**
 * Bloom store — the ONLY module that touches persistence (owner: Data & visuals).
 *
 * Imports cleanly in Node (no DOM access at import time). Uses localStorage when it works,
 * otherwise an in-memory fallback (private mode, quota errors, Node tests).
 *
 * ── Saved shape (schema 2, key 'bloom.data') ─────────────────────────────────────────────
 * { schema: 2,
 *   settings: { name, units, weeklyGoal, equipment, level, lowImpact, voice, sounds, figure3d, discovery,
 *               defaultMinutes, cooldown },
 *   ratings:  { [exId]: -1 | 1 | 2 },
 *   ratedAt:  { [exId]: ISO },                    // when each rating was last set
 *   history:  [HistoryEntry],                     // see ARCHITECTURE.md
 *   weights:  { [exId]: [{ date, weight, reps, target?, unit }] },   // per-set log
 *   pinned:   [exId],
 *   draft:    Plan | null,
 *   createdAt: ISO }
 * Schema 1 (the early stub, key 'bloom.v1') is migrated automatically.
 *
 * ── Contract API (ARCHITECTURE.md) ───────────────────────────────────────────────────────
 * getSettings() setSettings(patch) getRatings() getRating(id) setRating(id, v)
 * getHistory() addWorkout(entry) exerciseStats(id) lastWeight(id) weightHistory(id)
 * getPinned() togglePin(id) getDraftPlan() setDraftPlan(plan) exportJSON() importJSON(text)
 * subscribe(fn) → unsubscribe
 *
 * ── Additions ────────────────────────────────────────────────────────────────────────────
 * logSet(exId, { weight, reps, target? })  Player calls this as each strength set is done.
 *        weight: number in the user's current units (null/0 for bodyweight); reps: done;
 *        target: prescribed reps (optional, enables progressive-overload suggestions).
 * lastSession(exId) → { date, sets: [{ weight, reps, target }] } | null   (weights in current units)
 * weightHistory(id) → [{ date, weight, reps }] one point per session (best set), OLDEST first.
 * addWorkout(entry) also: (a) copies entry.exercises[].sets into the weight log for any lift
 *        the player did not logSet() during this workout, (b) un-pins exercises she completed.
 * deleteWorkout(id) → bool
 * getRatedAt() → { [exId]: ISO }
 * resetAll()            wipe everything back to defaults.
 * storageInfo() → { backend: 'localStorage'|'memory', persisted: true|false|null }
 * requestPersistence() → Promise<bool>  (also called automatically on the first save)
 * importJSON(text) throws Error(friendly message) on invalid input; returns
 *        { workouts, ratings, lifts } counts on success.
 * subscribe(fn): fn({ type }) is called after any change (type: 'settings'|'ratings'|'history'|
 *        'weights'|'pinned'|'draft'|'import'|'reset'|'sync').
 * DEFAULT_SETTINGS, SCHEMA_VERSION
 */

export const SCHEMA_VERSION = 2;
const KEY = 'bloom.data';
const LEGACY_KEYS = ['bloom.v1'];

export const DEFAULT_SETTINGS = Object.freeze({
  name: '', units: 'lb', weeklyGoal: 3, equipment: ['dumbbell'], level: 2, lowImpact: false,
  voice: true, sounds: true, discovery: 0.5, defaultMinutes: 30, cooldown: true, figure3d: true,
});
const EQUIPMENT = ['dumbbell', 'kettlebell', 'barbell', 'bench', 'pullup-bar', 'band', 'box', 'jump-rope'];
const BLOCKS = ['warmup', 'strength', 'hiit', 'cooldown'];
const LB_PER_KG = 2.2046226218;

// ── helpers ──────────────────────────────────────────────────────────────────────────────
const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
const num = (v, d = null) => (typeof v === 'number' && Number.isFinite(v) ? v : (typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : d));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : null);
const validISO = v => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const nowISO = () => new Date().toISOString();
function uid() {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* fall through */ }
  return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function roundWeight(w) { return Math.round(w * 2) / 2; } // nearest 0.5 in either unit
function convert(weight, from, to) {
  if (weight == null || from === to || !from || !to) return weight;
  return roundWeight(from === 'kg' ? weight * LB_PER_KG : weight / LB_PER_KG);
}

// ── backend (localStorage with in-memory fallback) ──────────────────────────────────────
const memory = new Map();
let backend = 'memory';
let ls = null;
try {
  const cand = typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  if (cand) {
    const probe = '__bloom_probe__';
    cand.setItem(probe, '1'); cand.removeItem(probe);
    ls = cand; backend = 'localStorage';
  }
} catch { ls = null; backend = 'memory'; }

function rawGet(key) {
  if (ls) { try { return ls.getItem(key); } catch { /* fall back */ } }
  return memory.has(key) ? memory.get(key) : null;
}
function rawSet(key, value) {
  if (ls) {
    try { ls.setItem(key, value); return true; } catch { /* quota / private mode → memory */ }
  }
  memory.set(key, value);
  return false;
}

// ── sanitizers (defensive parsing; never throw) ─────────────────────────────────────────
export function sanitizeSettings(s) {
  const out = { ...DEFAULT_SETTINGS, equipment: [...DEFAULT_SETTINGS.equipment] };
  if (!isObj(s)) return out;
  if (typeof s.name === 'string') out.name = s.name.slice(0, 60);
  if (s.units === 'lb' || s.units === 'kg') out.units = s.units;
  const g = num(s.weeklyGoal); if (g != null) out.weeklyGoal = clamp(Math.round(g), 1, 7);
  if (Array.isArray(s.equipment)) out.equipment = [...new Set(s.equipment.filter(e => EQUIPMENT.includes(e)))];
  const lv = num(s.level); if (lv != null) out.level = clamp(Math.round(lv), 1, 3);
  for (const k of ['lowImpact', 'voice', 'sounds', 'cooldown', 'figure3d']) if (typeof s[k] === 'boolean') out[k] = s[k];
  const d = num(s.discovery); if (d != null) out.discovery = clamp(d, 0, 1);
  const m = num(s.defaultMinutes); if (m != null) out.defaultMinutes = clamp(Math.round(m), 15, 75);
  // keep unknown keys other screens add (e.g. today's `lastChoice`) as plain JSON copies
  for (const [k, v] of Object.entries(s)) {
    if (k in out || v === undefined || typeof v === 'function' || k === '__proto__') continue;
    if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) { out[k] = v; continue; }
    try { const j = JSON.stringify(v); if (j.length <= 20000) out[k] = JSON.parse(j); } catch { /* drop */ }
  }
  return out;
}

function sanitizeRatings(r) {
  const out = {};
  if (!isObj(r)) return out;
  for (const [id, v] of Object.entries(r)) { const n = num(v); if (n === -1 || n === 1 || n === 2) out[id] = n; }
  return out;
}

function sanitizeSet(s) {
  if (!isObj(s)) return null;
  const reps = num(s.reps); const weight = num(s.weight);
  if (reps == null && weight == null) return null;
  const out = { reps: reps == null ? null : Math.max(0, Math.round(reps)), weight: weight == null || weight <= 0 ? null : weight };
  const t = num(s.target); if (t != null) out.target = t;
  return out;
}

function sanitizeEntry(e) {
  if (!isObj(e)) return null;
  const date = validISO(e.date) ? new Date(e.date).toISOString() : null;
  if (!date) return null;
  const out = { ...e, id: str(e.id, 80) || uid(), date };
  out.startedAt = validISO(e.startedAt) ? new Date(e.startedAt).toISOString() : null;
  out.minutes = Math.max(0, num(e.minutes, 0));
  const pm = num(e.plannedMinutes); out.plannedMinutes = pm == null ? null : pm;
  out.planId = str(e.planId, 80);
  out.strengthAreas = Array.isArray(e.strengthAreas) ? e.strengthAreas.filter(a => typeof a === 'string') : [];
  out.hiitAreas = Array.isArray(e.hiitAreas) ? e.hiitAreas.filter(a => typeof a === 'string') : [];
  out.hiitFormat = str(e.hiitFormat, 20);
  out.exercises = (Array.isArray(e.exercises) ? e.exercises : []).map(x => {
    if (!isObj(x) || typeof x.exId !== 'string') return null;
    const o = { exId: x.exId, block: BLOCKS.includes(x.block) ? x.block : 'strength' };
    if (Array.isArray(x.sets)) o.sets = x.sets.map(sanitizeSet).filter(Boolean);
    const secs = num(x.secs); if (secs != null) o.secs = Math.max(0, secs);
    const reps = num(x.reps); if (reps != null) o.reps = reps;
    return o;
  }).filter(Boolean);
  const rounds = num(e.rounds); if (rounds != null) out.rounds = Math.max(0, rounds); else delete out.rounds;
  const rpe = num(e.rpe); if (rpe != null) out.rpe = clamp(Math.round(rpe), 1, 5); else delete out.rpe;
  if (typeof e.note === 'string') out.note = e.note.slice(0, 2000); else delete out.note;
  return out;
}

function sanitizeWeights(w, fallbackUnit) {
  const out = {};
  if (!isObj(w)) return out;
  for (const [id, list] of Object.entries(w)) {
    if (!Array.isArray(list)) continue;
    const clean = list.map(r => {
      if (!isObj(r) || !validISO(r.date)) return null;
      const weight = num(r.weight); const reps = num(r.reps);
      if (weight == null && reps == null) return null;
      const o = { date: new Date(r.date).toISOString(), weight: weight == null || weight <= 0 ? null : weight,
        reps: reps == null ? null : Math.max(0, Math.round(reps)), unit: r.unit === 'kg' || r.unit === 'lb' ? r.unit : fallbackUnit };
      const t = num(r.target); if (t != null) o.target = t;
      return o;
    }).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
    if (clean.length) out[id] = clean;
  }
  return out;
}

function emptyState() {
  return { schema: SCHEMA_VERSION, settings: sanitizeSettings(null), ratings: {}, ratedAt: {}, history: [], weights: {},
    pinned: [], draft: null, createdAt: nowISO() };
}

/** Migrate any older shape to the current schema, then sanitize every part. */
function migrate(raw) {
  if (!isObj(raw)) return emptyState();
  let s = { ...raw };
  const v = num(s.schema, 1);
  if (v < 2) {
    // v1 (stub): weights had no unit; settings partial; no ratedAt/createdAt.
    s.ratedAt = {};
    s.createdAt = nowISO();
  }
  const settings = sanitizeSettings(s.settings);
  const ratings = sanitizeRatings(s.ratings);
  const ratedAt = {};
  if (isObj(s.ratedAt)) for (const [id, d] of Object.entries(s.ratedAt)) if (id in ratings && validISO(d)) ratedAt[id] = d;
  const history = (Array.isArray(s.history) ? s.history : []).map(sanitizeEntry).filter(Boolean);
  const seen = new Set();
  const dedup = history.filter(h => (seen.has(h.id) ? false : (seen.add(h.id), true)));
  return {
    schema: SCHEMA_VERSION, settings, ratings, ratedAt, history: dedup,
    weights: sanitizeWeights(s.weights, settings.units),
    pinned: Array.isArray(s.pinned) ? [...new Set(s.pinned.filter(p => typeof p === 'string'))] : [],
    draft: isObj(s.draft) && Array.isArray(s.draft.blocks) ? s.draft : null,
    createdAt: validISO(s.createdAt) ? s.createdAt : nowISO(),
  };
}

function load() {
  let text = rawGet(KEY);
  if (text == null) for (const k of LEGACY_KEYS) { text = rawGet(k); if (text != null) break; }
  if (text == null) return emptyState();
  try { return migrate(JSON.parse(text)); } catch { return emptyState(); }
}

// ── state, caches & notifications ───────────────────────────────────────────────────────
let state = load();
let sortedCache = null;      // history newest-first
let statsCache = null;       // Map exId → { count, last }
const subs = new Set();
let persistAsked = false;
let persisted = null;

function invalidate() { sortedCache = null; statsCache = null; }

function save(type) {
  invalidate();
  rawSet(KEY, JSON.stringify(state));
  if (!persistAsked) { persistAsked = true; requestPersistence(); }
  notify(type);
}
function notify(type) {
  for (const fn of [...subs]) { try { fn({ type }); } catch (e) { console.error('[store] subscriber failed', e); } }
}

if (typeof globalThis.addEventListener === 'function' && typeof globalThis.document !== 'undefined') {
  // keep two open tabs in sync (desktop dev); harmless on iOS
  globalThis.addEventListener('storage', e => {
    if (e.key === KEY) { state = load(); invalidate(); notify('sync'); }
  });
}

export function requestPersistence() {
  try {
    const st = globalThis.navigator?.storage;
    if (!st?.persist) return Promise.resolve(false);
    return (st.persisted ? st.persisted() : Promise.resolve(false))
      .then(already => (already ? true : st.persist()))
      .then(ok => { persisted = !!ok; return persisted; })
      .catch(() => false);
  } catch { return Promise.resolve(false); }
}
export const storageInfo = () => ({ backend, persisted });

export function subscribe(fn) {
  if (typeof fn !== 'function') return () => {};
  subs.add(fn);
  return () => subs.delete(fn);
}

// ── settings ─────────────────────────────────────────────────────────────────────────────
export const getSettings = () => ({ ...state.settings, equipment: [...state.settings.equipment] });
export function setSettings(patch) {
  if (!isObj(patch)) return getSettings();
  state.settings = sanitizeSettings({ ...state.settings, ...patch });
  save('settings');
  return getSettings();
}

// ── ratings ──────────────────────────────────────────────────────────────────────────────
export const getRatings = () => ({ ...state.ratings });
export const getRating = id => state.ratings[id] ?? null;
export const getRatedAt = () => ({ ...state.ratedAt });
export function setRating(id, value) {
  if (typeof id !== 'string') return;
  if (value == null || value === 0) { delete state.ratings[id]; delete state.ratedAt[id]; }
  else if (value === -1 || value === 1 || value === 2) { state.ratings[id] = value; state.ratedAt[id] = nowISO(); }
  else return;
  save('ratings');
}

// ── history ──────────────────────────────────────────────────────────────────────────────
/** Newest first. Entries are shared objects — treat as read-only. */
export function getHistory() {
  if (!sortedCache) sortedCache = [...state.history].sort((a, b) => b.date.localeCompare(a.date));
  return sortedCache.slice();
}

export function addWorkout(entry) {
  const base = isObj(entry) ? entry : {};
  const clean = sanitizeEntry({ ...base, id: base.id || uid(), date: validISO(base.date) ? base.date : nowISO() });
  if (!clean) return null;
  state.history = state.history.filter(h => h.id !== clean.id);
  state.history.push(clean);

  // (a) weight log: add sets for lifts the player didn't logSet() during this session
  const end = Date.parse(clean.date);
  const start = clean.startedAt ? Date.parse(clean.startedAt) : end - (clean.minutes || 60) * 60000 - 30 * 60000;
  const unit = state.settings.units;
  for (const x of clean.exercises) {
    if (!x.sets?.length) continue;
    const log = state.weights[x.exId] || [];
    const already = log.some(r => { const t = Date.parse(r.date); return t >= start - 60000 && t <= end + 60000; });
    if (already) continue;
    const recs = x.sets.filter(s => s.weight != null || s.reps != null)
      .map(s => ({ date: clean.date, weight: s.weight ?? null, reps: s.reps ?? null, unit, ...(s.target != null ? { target: s.target } : {}) }));
    if (recs.length) state.weights[x.exId] = [...log, ...recs].sort((a, b) => a.date.localeCompare(b.date));
  }
  // (b) "try next time" is fulfilled once she's done it
  const done = new Set(clean.exercises.map(x => x.exId));
  state.pinned = state.pinned.filter(id => !done.has(id));

  save('history');
  return { ...clean };
}

export function deleteWorkout(id) {
  const before = state.history.length;
  state.history = state.history.filter(h => h.id !== id);
  if (state.history.length === before) return false;
  save('history');
  return true;
}

function statsIndex() {
  if (statsCache) return statsCache;
  statsCache = new Map();
  for (const h of getHistory()) { // newest first → first seen = last done
    const ids = new Set(h.exercises.map(x => x.exId));
    for (const id of ids) {
      const s = statsCache.get(id);
      if (s) s.count++; else statsCache.set(id, { count: 1, last: h.date });
    }
  }
  return statsCache;
}
export function exerciseStats(id) {
  const s = statsIndex().get(id);
  return s ? { ...s } : { count: 0, last: null };
}

// ── weights ──────────────────────────────────────────────────────────────────────────────
export function logSet(exId, rec = {}) {
  if (typeof exId !== 'string' || !isObj(rec)) return;
  const weight = num(rec.weight); const reps = num(rec.reps); const target = num(rec.target);
  if (weight == null && reps == null) return;
  const r = { date: validISO(rec.date) ? new Date(rec.date).toISOString() : nowISO(),
    weight: weight == null || weight <= 0 ? null : weight, reps: reps == null ? null : Math.max(0, Math.round(reps)),
    unit: state.settings.units };
  if (target != null) r.target = target;
  (state.weights[exId] ||= []).push(r);
  save('weights');
}

function sessions(id) {
  // group the per-set log into sessions (sets within 3 h of the previous one)
  const log = state.weights[id] || [];
  const out = [];
  let cur = null; let prevT = -Infinity;
  for (const r of log) {
    const t = Date.parse(r.date);
    if (!cur || t - prevT > 3 * 3600e3) { cur = { date: r.date, sets: [] }; out.push(cur); }
    cur.sets.push(r); cur.date = r.date; prevT = t;
  }
  return out;
}
const toUser = r => convert(r.weight, r.unit, state.settings.units);

export function lastWeight(id) {
  const log = state.weights[id] || [];
  for (let i = log.length - 1; i >= 0; i--) if (log[i].weight != null) return toUser(log[i]);
  return null;
}

export function lastSession(id) {
  const ss = sessions(id);
  if (!ss.length) return null;
  const s = ss[ss.length - 1];
  return { date: s.date, sets: s.sets.map(r => ({ weight: toUser(r), reps: r.reps, target: r.target ?? null })) };
}

/** One point per session (her best set: heaviest, then most reps), oldest first. */
export function weightHistory(id) {
  return sessions(id).map(s => {
    let best = null;
    for (const r of s.sets) {
      const w = toUser(r);
      if (w == null) continue;
      if (!best || w > best.weight || (w === best.weight && (r.reps ?? 0) > (best.reps ?? 0))) best = { date: s.date, weight: w, reps: r.reps };
    }
    return best;
  }).filter(Boolean);
}

/** Ids of every exercise with at least one logged weight. */
export function loggedLifts() {
  return Object.keys(state.weights).filter(id => state.weights[id].some(r => r.weight != null));
}

// ── pinned & draft ───────────────────────────────────────────────────────────────────────
export const getPinned = () => [...state.pinned];
export function togglePin(id) {
  if (typeof id !== 'string') return false;
  const on = !state.pinned.includes(id);
  state.pinned = on ? [...state.pinned, id] : state.pinned.filter(x => x !== id);
  save('pinned');
  return on;
}
export const getDraftPlan = () => state.draft;
export function setDraftPlan(plan) {
  state.draft = isObj(plan) ? plan : null;
  save('draft');
}

// ── backup / restore / reset ─────────────────────────────────────────────────────────────
export function exportJSON() {
  return JSON.stringify({ app: 'bloom', exportedAt: nowISO(), ...state }, null, 2);
}

export function importJSON(text) {
  let data;
  try { data = typeof text === 'string' ? JSON.parse(text) : text; } catch { throw new Error("That file isn't valid JSON — is it a Bloom backup?"); }
  if (!isObj(data)) throw new Error("That doesn't look like a Bloom backup.");
  const looksRight = data.app === 'bloom' || ['settings', 'history', 'ratings', 'weights'].some(k => k in data);
  if (!looksRight) throw new Error("That doesn't look like a Bloom backup.");
  if (num(data.schema, 1) > SCHEMA_VERSION) throw new Error('This backup is from a newer version of Bloom. Update the app and try again.');
  if ('history' in data && !Array.isArray(data.history)) throw new Error('The workout history in this backup is damaged.');
  const next = migrate(data);
  state = next;
  save('import');
  return { workouts: next.history.length, ratings: Object.keys(next.ratings).length, lifts: Object.keys(next.weights).length };
}

export function resetAll() {
  state = emptyState();
  save('reset');
}
