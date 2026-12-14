/**
 * Rolling 7-day muscle balance (owner: logic lane). Pure functions, no DOM: imports cleanly in Node.
 *
 * weekBalance(history, { now, days }) → {
 *   workouts,                 // workouts in the window
 *   work:   { muscleId: n },  // weighted work per muscle (see below), all 16 muscles present
 *   areas:  { areaId: n },    // work per area, counted like the Progress balance bars (the exercise's areas)
 *   gaps:   [muscleId],       // muscles worked least, most-neglected first (may be empty)
 *   area:   areaId | null,    // the area with the least work, to offer as a suggestion
 * }
 * gapSentence(bal) → the line the Today and Progress screens show
 *
 * Work: a strength exercise counts its logged sets (3 if none were logged), a HIIT move counts 1.
 * Primary muscles get the full amount, secondary muscles half. Warm-ups and cool-downs don't count:
 * they prepare or stretch rather than train.
 *
 * Gaps are muscles with less than 35% of the best-worked muscle's work, at most 3, ignoring forearms and
 * hip flexors (they get worked along the way by grip and core moves and aren't usually goals of their own).
 * Nothing is suggested until she has at least 2 workouts in the window, so one session doesn't make
 * everything else look neglected.
 */
import { getExercise } from '../data/exercises.js';
import { MUSCLES, AREAS } from '../data/muscles.js';

const DAY = 864e5;
const QUIET = new Set(['forearms', 'hip-flexors']);
const GAP_RATIO = 0.35;
const MAX_GAPS = 3;
const MIN_WORKOUTS = 2;

export function weekBalance(history, { now = Date.now(), days = 7 } = {}) {
  const cut = now - days * DAY;
  const work = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0]));
  const areaWork = Object.fromEntries(Object.keys(AREAS).map(a => [a, 0]));
  let workouts = 0;
  for (const h of Array.isArray(history) ? history : []) {
    const t = Date.parse(h?.date);
    if (!Number.isFinite(t) || t < cut || t > now + DAY) continue;
    workouts++;
    for (const x of h.exercises || []) {
      if (x.block !== 'strength' && x.block !== 'hiit') continue;
      const ex = getExercise(x.exId); if (!ex) continue;
      const n = x.block === 'strength' ? (Array.isArray(x.sets) && x.sets.length ? x.sets.length : 3) : 1;
      for (const a of ex.areas || []) if (a in areaWork) areaWork[a] += n;
      for (const m of ex.primary || []) if (m in work) work[m] += n;
      for (const m of ex.secondary || []) if (m in work) work[m] += n * 0.5;
    }
  }

  const areas = areaWork;

  let gaps = [];
  let area = null;
  const max = Math.max(0, ...Object.values(work));
  if (workouts >= MIN_WORKOUTS && max > 0) {
    gaps = Object.keys(work)
      .filter(m => !QUIET.has(m) && work[m] < max * GAP_RATIO)
      .sort((a, b) => work[a] - work[b] || Object.keys(MUSCLES).indexOf(a) - Object.keys(MUSCLES).indexOf(b))
      .slice(0, MAX_GAPS);
    const order = Object.keys(AREAS);
    const low = order.slice().sort((a, b) => areas[a] - areas[b] || order.indexOf(a) - order.indexOf(b))[0];
    const high = Math.max(...Object.values(areas));
    if (gaps.length && areas[low] < high * 0.6) area = low;
  }
  return { workouts, work, areas, gaps, area };
}

/**
 * One sentence for the UI, or '' when there's nothing to say. Whole areas with no work at all are named
 * as areas ("No push or pull work…"), because listing three of their muscles would hide the others.
 */
export function gapSentence(bal) {
  if (!bal?.gaps?.length) return '';
  const empty = Object.keys(AREAS).filter(a => bal.areas[a] === 0).map(a => AREAS[a].name.toLowerCase());
  if (empty.length) return `No ${joinWith(empty, ' or ')} work in the last 7 days.`;
  return `Least worked in the last 7 days: ${gapNames(bal.gaps)}.`;
}

function joinWith(list, last) {
  return list.length < 2 ? (list[0] || '') : `${list.slice(0, -1).join(', ')}${last}${list.at(-1)}`;
}

/** "chest", "chest and abs", "chest, abs and calves" using the muscles' display names. */
export function gapNames(gaps) {
  return joinWith(gaps.map(m => (MUSCLES[m]?.name || m).toLowerCase()), ' and ');
}
