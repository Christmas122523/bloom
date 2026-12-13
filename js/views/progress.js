// Progress dashboard (#/progress) — owner: Data & visuals.
// Hand-written SVG/HTML charts, scoped .pg-* styles in css/progress.css (tokens only).
// Charts follow one system: sequential single-hue (accent) for magnitude, hairline recessive chrome,
// values as text tokens, one shared tooltip (hover / tap / focus) and a table view for each chart.
import * as store from '../store.js';
import { EXERCISES, getExercise } from '../data/exercises.js';
import { MUSCLES, AREAS } from '../data/muscles.js';
import { AFFIRMATIONS, TIPS } from '../data/content.js';
import { bodyMapSVG } from '../anim/bodymap.js';
import { tasteProfile, recommendations } from '../engine/taste.js';
import { esc, icon, toast } from '../ui.js';

const AREA_IDS = ['push', 'pull', 'legs', 'core'];
const FORMAT_NAMES = { amrap: 'AMRAP', emom: 'EMOM', tabata: 'Tabata', intervals: 'Intervals' };
const DAY = 864e5;
const isDev = () => /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost|.*\.test)$/.test(location.hostname);

// ── date helpers ─────────────────────────────────────────────────────────────────────────
const dayStart = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const weekStart = d => { const s = dayStart(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s; }; // Monday
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmtDay = (d, o = { weekday: 'short', month: 'short', day: 'numeric' }) => d.toLocaleDateString(undefined, o);
const monthName = d => d.toLocaleDateString(undefined, { month: 'short' });
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const ofTheDay = (list, salt = '') => (list?.length ? list[hashStr(dayKey(new Date()) + salt) % list.length] : null);
const exName = id => getExercise(id)?.name || id.replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase());
const units = () => store.getSettings().units || 'lb';
const fmtW = w => (w == null ? '—' : String(Math.round(w * 10) / 10));
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const relDay = iso => {
  const diff = Math.round((dayStart(new Date()) - dayStart(new Date(iso))) / DAY);
  return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff < 7 ? `${diff} days ago` : fmtDay(new Date(iso), { month: 'short', day: 'numeric' });
};
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Hello, night owl' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
const areaName = a => AREAS?.[a]?.name || a;
const muscleName = m => MUSCLES?.[m]?.name || m;

// ── metrics ──────────────────────────────────────────────────────────────────────────────
function weekly(history, goal) {
  const now = new Date();
  const thisWeek = weekStart(now).getTime();
  const counts = new Map();
  for (const h of history) { const k = weekStart(new Date(h.date)).getTime(); counts.set(k, (counts.get(k) || 0) + 1); }
  const done = counts.get(thisWeek) || 0;
  let streak = 0;
  let w = done >= goal ? thisWeek : weekStart(addDays(new Date(thisWeek), -7)).getTime();
  while ((counts.get(w) || 0) >= goal) { streak++; w = weekStart(addDays(new Date(w), -7)).getTime(); }
  return { done, streak };
}

function monthMinutes(history) {
  const now = new Date();
  const m0 = new Date(now.getFullYear(), now.getMonth(), 1);
  const p0 = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const pCut = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate()), 23, 59);
  let cur = 0; let prev = 0;
  for (const h of history) {
    const d = new Date(h.date);
    if (d >= m0) cur += h.minutes || 0;
    else if (d >= p0 && d <= pCut) prev += h.minutes || 0;
  }
  return { cur: Math.round(cur), prev: Math.round(prev), prevName: monthName(p0) };
}

function dailyMinutes(history) {
  const map = new Map();
  for (const h of history) {
    const k = dayKey(new Date(h.date));
    const e = map.get(k) || { minutes: 0, n: 0, areas: new Set() };
    e.minutes += h.minutes || 0; e.n++;
    for (const a of [...(h.strengthAreas || []), ...(h.hiitAreas || [])]) e.areas.add(a);
    map.set(k, e);
  }
  return map;
}

/** Muscle heat from the last 72 h, fading with time: { muscleId: 0..1 } plus last-worked times. */
function recentHeat(history) {
  const now = Date.now();
  const heat = {}; const last = {};
  for (const h of history) {
    const age = (now - Date.parse(h.date)) / 36e5;
    if (age > 72) break;
    const fade = Math.max(0, 1 - age / 72);
    const mark = m => { last[m] ??= h.date; };
    for (const x of h.exercises || []) {
      if (x.block !== 'strength' && x.block !== 'hiit') continue;
      const ex = getExercise(x.exId); if (!ex) continue;
      const vol = x.block === 'strength' ? Math.max(1, x.sets?.length || 3) / 3 : 0.6;
      for (const m of ex.primary || []) { heat[m] = (heat[m] || 0) + fade * vol; mark(m); }
      for (const m of ex.secondary || []) { heat[m] = (heat[m] || 0) + fade * vol * 0.4; mark(m); }
    }
  }
  const max = Math.max(0, ...Object.values(heat));
  if (max > 0) for (const m in heat) heat[m] = Math.round(Math.min(1, heat[m] / Math.max(max, 1.2)) * 100) / 100;
  return { heat, last };
}

function areaSets(history, days = 30) {
  const cut = Date.now() - days * DAY;
  const out = { push: 0, pull: 0, legs: 0, core: 0 };
  for (const h of history) {
    if (Date.parse(h.date) < cut) break;
    for (const x of h.exercises || []) {
      if (x.block !== 'strength' && x.block !== 'hiit') continue;
      const ex = getExercise(x.exId); if (!ex) continue;
      const n = x.block === 'strength' ? (x.sets?.length || 3) : 1;
      for (const a of ex.areas || []) if (a in out) out[a] += n;
    }
  }
  return out;
}

// ── tooltip (one per view; values lead, labels follow; textContent only) ─────────────────
function setupTooltip(root) {
  const tip = root.querySelector('.pg-tooltip');
  let timer = 0; let current = null;
  const show = el => {
    current = el;
    tip.replaceChildren();
    const v = document.createElement('strong'); v.textContent = el.dataset.tipV || '';
    const l = document.createElement('span'); l.textContent = el.dataset.tipL || '';
    tip.append(v, l);
    tip.hidden = false;
    const r = el.getBoundingClientRect(); const rr = root.getBoundingClientRect();
    const tw = tip.offsetWidth; const th = tip.offsetHeight;
    let x = r.left + r.width / 2 - rr.left - tw / 2;
    x = Math.max(4, Math.min(rr.width - tw - 4, x));
    let y = r.top - rr.top - th - 8;
    if (r.top - th - 8 < 8) y = r.bottom - rr.top + 8;
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    const xh = el.dataset.xh && root.querySelector(`#${el.dataset.xh}`);
    if (xh) { xh.setAttribute('x1', el.dataset.x); xh.setAttribute('x2', el.dataset.x); xh.style.opacity = 1; }
    el.classList.add('pg-hot');
  };
  const hide = () => {
    tip.hidden = true;
    if (current) {
      current.classList.remove('pg-hot');
      const xh = current.dataset.xh && root.querySelector(`#${current.dataset.xh}`);
      if (xh) xh.style.opacity = 0;
    }
    current = null;
  };
  const target = e => e.target.closest?.('[data-tip-v]');
  root.addEventListener('pointerover', e => { const t = target(e); if (t && e.pointerType === 'mouse') { clearTimeout(timer); show(t); } });
  root.addEventListener('pointerout', e => { const t = target(e); if (t && e.pointerType === 'mouse') hide(); });
  root.addEventListener('pointerdown', e => {
    const t = target(e);
    if (t && e.pointerType !== 'mouse') { clearTimeout(timer); show(t); timer = setTimeout(hide, 2600); }
    else if (!t) hide();
  });
  root.addEventListener('focusin', e => { const t = target(e); if (t) show(t); });
  root.addEventListener('focusout', e => { if (target(e)) hide(); });
  return () => clearTimeout(timer);
}
const tipAttrs = (v, l, extra = '') => `data-tip-v="${esc(v)}" data-tip-l="${esc(l)}" ${extra}`;

// ── sections ─────────────────────────────────────────────────────────────────────────────
function headerHTML(s) {
  const name = (s.name || '').trim();
  return `
  <header class="pg-head">
    <div>
      <p class="pg-eyebrow">${esc(fmtDay(new Date(), { weekday: 'long', month: 'long', day: 'numeric' }))}</p>
      <h1 class="pg-title">${esc(greeting())}${name ? `, <span class="pg-name">${esc(name)}</span>` : ''}</h1>
    </div>
    <a class="btn-icon pg-gear" href="#/settings" aria-label="Settings">${icon('settings')}</a>
  </header>
  <section class="pg-affirm" aria-label="Affirmation of the day">
    <span class="pg-affirm-icon">${icon('sparkle')}</span>
    <p>${esc(ofTheDay(AFFIRMATIONS, 'a') || 'Strong looks good on you.')}</p>
  </section>`;
}

function kpiHTML(history, s) {
  const goal = s.weeklyGoal || 3;
  const { done, streak } = weekly(history, goal);
  const mm = monthMinutes(history);
  const pct = Math.min(1, done / goal);
  const delta = mm.cur - mm.prev;
  const first = history.length ? new Date(history[history.length - 1].date) : null;
  const weekMsg = done === 0 ? 'A fresh week to fill' : done < goal ? `${goal - done} more to hit your goal` : done === goal ? 'Goal met — beautiful' : `${done - goal} bonus — look at you`;
  const weekTile = `
    <div class="pg-tile pg-tile-wide">
      <p class="pg-tile-label">This week</p>
      <p class="pg-tile-value">${done}<span class="pg-tile-of"> of ${goal}</span></p>
      <div class="pg-meter" role="meter" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(done, goal)}" aria-label="Workouts this week">
        ${Array.from({ length: goal }, (_, i) => `<span class="${i < done ? 'on' : ''}"></span>`).join('')}
      </div>
      <p class="pg-tile-sub">${esc(weekMsg)}</p>
    </div>`;
  if (!history.length) return `<section class="pg-kpis" aria-label="Your numbers">${weekTile}</section>`;
  return `
  <section class="pg-kpis" aria-label="Your numbers">
    ${weekTile}
    <div class="pg-tile">
      <p class="pg-tile-label">Week streak</p>
      <p class="pg-tile-value">${streak}${streak ? `<span class="pg-flame">${icon('flame')}</span>` : ''}</p>
      <p class="pg-tile-sub">${streak ? `${plural(streak, 'week')} hitting ${goal}+` : 'Hit your goal to start one'}</p>
    </div>
    <div class="pg-tile">
      <p class="pg-tile-label">Minutes this month</p>
      <p class="pg-tile-value">${mm.cur.toLocaleString()}</p>
      <p class="pg-tile-sub">${history.length && mm.prev + mm.cur > 0
        ? (delta >= 0 ? `<span class="pg-up">${icon('arrow')}+${delta}</span> vs ${esc(mm.prevName)} so far` : `${delta} vs ${esc(mm.prevName)} so far`)
        : 'Every minute counts'}</p>
    </div>
    <div class="pg-tile">
      <p class="pg-tile-label">Workouts</p>
      <p class="pg-tile-value">${history.length.toLocaleString()}</p>
      <p class="pg-tile-sub">${first ? `since ${esc(fmtDay(first, { month: 'short', year: 'numeric' }))}` : 'Your first is waiting'}</p>
    </div>
    <div class="pg-tile">
      <p class="pg-tile-label">Moves tried</p>
      <p class="pg-tile-value">${EXERCISES.filter(e => store.exerciseStats(e.id).count > 0).length}<span class="pg-tile-of"> of ${EXERCISES.length}</span></p>
      <p class="pg-tile-sub">${EXERCISES.length ? 'So much left to discover' : ''}</p>
    </div>
  </section>`;
}

function heatmapHTML(history) {
  const daily = dailyMinutes(history);
  const today = dayStart(new Date());
  const start = addDays(weekStart(today), -7 * 11);
  const C = 20; const G = 3; const L = 26; const T = 16;
  const W = L + 12 * (C + G) - G; const H = T + 7 * (C + G) - G;
  const level = m => (m <= 0 ? 0 : m < 20 ? 1 : m < 35 ? 2 : m < 50 ? 3 : 4);
  let cells = ''; let total = 0; let mins = 0;
  // month labels: at the first column, and wherever a new month begins (skip if too close to the last label)
  const marks = [];
  for (let w = 0; w < 12; w++) {
    const ws = addDays(start, w * 7);
    const first = w === 0 ? ws : [...Array(7)].map((_, d) => addDays(ws, d)).find(d => d.getDate() === 1);
    if (!first) continue;
    if (marks.length && w - marks.at(-1).w < 3) { if (marks.at(-1).w === 0) marks.pop(); else continue; }
    marks.push({ w, label: monthName(first) });
  }
  const months = marks.map(m => `<text class="pg-ax" x="${L + m.w * (C + G)}" y="10">${esc(m.label)}</text>`).join('');
  const rows = [];
  for (let w = 0; w < 12; w++) {
    const ws = addDays(start, w * 7);
    let wn = 0; let wm = 0;
    for (let d = 0; d < 7; d++) {
      const day = addDays(ws, d);
      const x = L + w * (C + G); const y = T + d * (C + G);
      if (day > today) { cells += `<rect class="pg-cell pg-cell-future" x="${x + 0.5}" y="${y + 0.5}" width="${C - 1}" height="${C - 1}" rx="4"/>`; continue; }
      const e = daily.get(dayKey(day));
      const m = Math.round(e?.minutes || 0);
      if (e) { total += e.n; mins += m; wn += e.n; wm += m; }
      const isToday = day.getTime() === today.getTime();
      const label = e ? `${AREA_IDS.filter(a => e.areas.has(a)).map(areaName).join(' + ') || 'Workout'}${e.n > 1 ? ` · ${e.n} sessions` : ''}` : 'Rest day';
      cells += `<rect class="pg-cell pg-l${level(m)}${isToday ? ' pg-today' : ''}" x="${x}" y="${y}" width="${C}" height="${C}" rx="4"
        ${tipAttrs(e ? `${m} min` : 'Rest', `${fmtDay(day)} · ${label}`, e ? 'tabindex="0" role="img" aria-label="' + esc(`${fmtDay(day)}: ${m} minutes`) + '"' : '')}/>`;
    }
    rows.push({ ws, wn, wm });
  }
  const dayLabels = ['Mon', '', 'Wed', '', 'Fri', '', ''].map((t, d) => (t ? `<text class="pg-ax" x="0" y="${T + d * (C + G) + C - 6}">${t}</text>` : '')).join('');
  return `
  <section class="pg-card" aria-labelledby="pg-h-act">
    <div class="pg-card-head">
      <h2 id="pg-h-act">Activity · last 12 weeks</h2>
      <p class="pg-card-sub">${total ? `${plural(total, 'workout')} · ${mins.toLocaleString()} min` : 'Each workout lights up a day'}</p>
    </div>
    <svg class="pg-heat" viewBox="0 0 ${W} ${H}" role="group" aria-label="Minutes trained per day, last 12 weeks">${months}${dayLabels}${cells}</svg>
    <div class="pg-heat-legend" aria-hidden="true">
      <span>Less</span>${[0, 1, 2, 3, 4].map(l => `<i class="pg-l${l}"></i>`).join('')}<span>More</span>
      <span class="pg-legend-note">minutes per day</span>
    </div>
    ${total ? `<details class="pg-table"><summary>View as table</summary>
      <table><thead><tr><th scope="col">Week of</th><th scope="col">Workouts</th><th scope="col">Minutes</th></tr></thead><tbody>
      ${rows.slice().reverse().map(r => `<tr><td>${esc(fmtDay(r.ws, { month: 'short', day: 'numeric' }))}</td><td>${r.wn}</td><td>${r.wm}</td></tr>`).join('')}
      </tbody></table></details>` : ''}
  </section>`;
}

function bodyHTML(history) {
  const { heat, last } = recentHeat(history);
  const trained = Object.entries(heat).filter(([, v]) => v >= 0.15).sort((a, b) => b[1] - a[1]);
  const areaLoad = AREA_IDS.map(a => {
    const ms = AREAS?.[a]?.muscles || [];
    return { a, load: ms.length ? ms.reduce((s, m) => s + (heat[m] || 0), 0) / ms.length : 0 };
  });
  const fresh = areaLoad.filter(x => x.load < 0.12).map(x => x.a);
  const sets30 = areaSets(history);
  let suggestion; let cta = null;
  if (!trained.length) {
    suggestion = history.length ? 'Fully rested — every area is ready. Pick whatever sounds fun.' : 'Your muscles light up here after each workout, then fade as they recover.';
  } else if (!fresh.length) {
    suggestion = 'Everything’s had some love in the last few days — a lighter session or a long stretch would feel amazing.';
  } else {
    const pickA = fresh.slice().sort((x, y) => sets30[x] - sets30[y])[0];
    const names = fresh.map(areaName);
    suggestion = fresh.length === 1 ? `${names[0]} ${names[0].endsWith('s') ? 'are' : 'is'} fresh — great day for ${names[0].endsWith('s') ? 'them' : 'it'}.`
      : `${names.slice(0, -1).join(', ')} and ${names.at(-1)} are fresh — ${areaName(pickA)} would be a great pick today.`;
    cta = pickA;
  }
  let map = '';
  try { map = bodyMapSVG({ heat, view: 'both' }); } catch (e) { console.error(e); }
  return `
  <section class="pg-card" aria-labelledby="pg-h-body">
    <div class="pg-card-head">
      <h2 id="pg-h-body">Recently trained</h2>
      <p class="pg-card-sub">Last 72 hours · fades as you recover</p>
    </div>
    <div class="pg-body">${map}</div>
    ${groupByDay(trained.slice(0, 10), last).map(g => `<p class="pg-chips-when">${esc(g.label)}</p>
      <ul class="pg-chips pg-chips-tight" aria-label="Muscles worked ${esc(g.label.toLowerCase())}">${g.items.map(([m, v]) =>
      `<li class="pg-chip" ${tipAttrs(`${Math.round(v * 100)}% load`, `${muscleName(m)} · fading over 72 h`, 'tabindex="0"')}><i class="pg-heat-dot" style="--h:${Math.round(v * 100)}%"></i>${esc(muscleName(m))}</li>`).join('')}</ul>`).join('')}
    <p class="pg-suggest">${icon('leaf')}<span>${esc(suggestion)}</span></p>
    ${cta ? `<button type="button" class="pg-btn" data-plan-area="${esc(cta)}">Plan a ${esc(areaName(cta).toLowerCase())} day ${icon('arrow')}</button>` : ''}
  </section>`;
}

function groupByDay(list, last) {
  const groups = [];
  for (const it of list) {
    const label = last[it[0]] ? relDay(last[it[0]]) : 'Recently';
    let g = groups.find(x => x.label === label);
    if (!g) { g = { label, t: Date.parse(last[it[0]] || 0), items: [] }; groups.push(g); }
    g.items.push(it);
  }
  return groups.sort((a, b) => b.t - a.t);
}

function balanceHTML(history) {
  const sets = areaSets(history);
  const max = Math.max(1, ...Object.values(sets));
  const total = Object.values(sets).reduce((a, b) => a + b, 0);
  if (!total) {
    return `
    <section class="pg-card" aria-labelledby="pg-h-bal">
      <div class="pg-card-head"><h2 id="pg-h-bal">Area balance</h2><p class="pg-card-sub">Sets per area · last 30 days</p></div>
      <p class="pg-empty">Once you’ve trained a little, you’ll see how push, pull, legs and core stack up.</p>
    </section>`;
  }
  const sorted = AREA_IDS.slice().sort((a, b) => sets[a] - sets[b]);
  const low = sorted[0]; const high = sorted[3];
  const balanced = sets[low] >= sets[high] * 0.6;
  const insight = balanced ? 'Beautifully balanced. Your whole body is getting attention.'
    : sets[low] === 0 ? `No ${areaName(low).toLowerCase()} work lately — even one session would round things out.`
      : `${areaName(low)} is getting the least love — a ${areaName(low).toLowerCase()} day would balance you out.`;
  return `
  <section class="pg-card" aria-labelledby="pg-h-bal">
    <div class="pg-card-head"><h2 id="pg-h-bal">Area balance</h2><p class="pg-card-sub">Strength sets + HIIT moves · last 30 days</p></div>
    <div class="pg-bars" role="list">
      ${AREA_IDS.map(a => `
        <div class="pg-bar-row" role="listitem" ${tipAttrs(`${sets[a]} sets`, `${areaName(a)} · ${Math.round(sets[a] / total * 100)}% of your work`, 'tabindex="0"')}>
          <span class="pg-bar-label">${esc(areaName(a))}</span>
          <span class="pg-bar-track"><span class="pg-bar" style="--w:${sets[a] ? Math.max(0.02, sets[a] / max).toFixed(3) : 0}"></span><span class="pg-bar-val">${sets[a]}</span></span>
        </div>`).join('')}
    </div>
    <p class="pg-suggest">${icon(balanced ? 'check' : 'target')}<span>${esc(insight)}</span></p>
  </section>`;
}

function sparkline(points, id) {
  const W = 112; const H = 40; const P = 6;
  const ws = points.map(p => p.weight);
  const lo = Math.min(...ws); const hi = Math.max(...ws);
  const span = hi - lo || 1;
  const xs = points.map((_, i) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1)));
  const ys = points.map(p => (hi === lo ? H / 2 : H - P - ((p.weight - lo) / span) * (H - 2 * P)));
  const d = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('');
  const step = points.length > 1 ? (W - 2 * P) / (points.length - 1) : W;
  const hits = points.map((p, i) => `<rect class="pg-hit" x="${Math.max(0, xs[i] - step / 2).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}"
    ${tipAttrs(`${fmtW(p.weight)} ${units()} × ${p.reps ?? '—'}`, fmtDay(new Date(p.date), { month: 'short', day: 'numeric' }), `data-xh="${id}" data-x="${xs[i].toFixed(1)}"`)}/>`).join('');
  const li = points.length - 1;
  return `<svg class="pg-spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <line id="${id}" class="pg-xh" x1="0" x2="0" y1="2" y2="${H - 2}"/>
    ${points.length > 1 ? `<path class="pg-spark-line" d="${d}"/>` : ''}
    <circle class="pg-spark-end" cx="${xs[li].toFixed(1)}" cy="${ys[li].toFixed(1)}" r="4"/>
    ${hits}
  </svg>`;
}

function strengthHTML() {
  const lifts = store.loggedLifts().map(id => ({ id, pts: store.weightHistory(id) })).filter(x => x.pts.length)
    .sort((a, b) => b.pts.at(-1).date.localeCompare(a.pts.at(-1).date));
  const u = units();
  if (!lifts.length) {
    return `
    <section class="pg-card" aria-labelledby="pg-h-str">
      <div class="pg-card-head"><h2 id="pg-h-str">Strength progress</h2></div>
      <p class="pg-empty">Log the weight you lift during strength sets and your progress lines will grow here. Bloom suggests a small bump whenever you hit all your reps.</p>
    </section>`;
  }
  const show = lifts.slice(0, 6);
  return `
  <section class="pg-card" aria-labelledby="pg-h-str">
    <div class="pg-card-head"><h2 id="pg-h-str">Strength progress</h2><p class="pg-card-sub">Best set each session · ${esc(u)}</p></div>
    <ul class="pg-lifts">
      ${show.map((l, i) => {
        const last = l.pts.at(-1); const best = l.pts.reduce((m, p) => (p.weight > m.weight ? p : m), l.pts[0]);
        const gain = last.weight - l.pts[0].weight;
        const pr = best === last && l.pts.length > 1 && gain > 0;
        return `<li class="pg-lift">
          <a class="pg-lift-name" href="#/library/${esc(l.id)}">${esc(exName(l.id))}</a>
          <div class="pg-lift-row">
            <div class="pg-lift-nums">
              <p><span class="pg-lift-v">${fmtW(last.weight)}</span> <span class="pg-lift-u">${esc(u)} × ${last.reps ?? '—'}</span></p>
              <p class="pg-lift-meta">${pr ? `<span class="pg-pr">${icon('trophy')}New best</span>` : `Best ${fmtW(best.weight)} ${esc(u)}`}${gain > 0 ? ` · <span class="pg-nw"><span class="pg-up">+${fmtW(gain)}</span> since ${esc(fmtDay(new Date(l.pts[0].date), { month: 'short', day: 'numeric' }))}</span>` : ''}</p>
            </div>
            ${sparkline(l.pts.slice(-12), `pg-xh-${i}`)}
          </div>
        </li>`;
      }).join('')}
    </ul>
    <details class="pg-table"><summary>View as table</summary>
      <table><thead><tr><th scope="col">Lift</th><th scope="col">Date</th><th scope="col">Best set</th></tr></thead><tbody>
      ${show.flatMap(l => l.pts.slice().reverse().map(p => `<tr><td>${esc(exName(l.id))}</td><td>${esc(fmtDay(new Date(p.date), { month: 'short', day: 'numeric' }))}</td><td>${fmtW(p.weight)} ${esc(u)} × ${p.reps ?? '—'}</td></tr>`)).join('')}
      </tbody></table></details>
  </section>`;
}

function tasteHTML() {
  let tp; let recs = [];
  try { tp = tasteProfile(); recs = recommendations(4); } catch (e) { console.error(e); tp = { loves: [], likes: [], dislikes: [], tags: [], summary: [] }; }
  const pinned = new Set(store.getPinned());
  const topTags = tp.tags.filter(t => t.score > 0).slice(0, 6);
  return `
  <section class="pg-card" aria-labelledby="pg-h-taste">
    <div class="pg-card-head"><h2 id="pg-h-taste">Your taste</h2><p class="pg-card-sub">Learned from your ratings</p></div>
    <div class="pg-taste-summary">${tp.summary.map(s => `<p>${esc(s)}</p>`).join('')}</div>
    ${topTags.length ? `<h3 class="pg-h3">What you’re into</h3>
      <ul class="pg-chips">${topTags.map(t => `<li class="pg-chip pg-chip-tag" ${tipAttrs(`Affinity ${t.score > 0 ? '+' : ''}${t.score}`, t.label, 'tabindex="0"')}><i class="pg-heat-dot" style="--h:${Math.round(Math.min(1, t.score / 1.5) * 100)}%"></i>${esc(t.label)}</li>`).join('')}</ul>` : ''}
    ${tp.loves.length ? `<h3 class="pg-h3">Loves</h3>
      <ul class="pg-chips">${tp.loves.slice(0, 8).map(id => `<li><a class="pg-chip pg-chip-love" href="#/library/${esc(id)}">${icon('heartFill')}${esc(exName(id))}</a></li>`).join('')}${tp.loves.length > 8 ? `<li class="pg-chip pg-chip-more">+${tp.loves.length - 8} more</li>` : ''}</ul>` : ''}
    ${recs.length ? `<h3 class="pg-h3">Try something new</h3>
      <ul class="pg-recs">${recs.map(r => `<li class="pg-rec">
        <a href="#/library/${esc(r.exId)}"><strong>${esc(exName(r.exId))}</strong><span>${esc(r.reason)}</span></a>
        <button type="button" class="pg-icon-btn" data-pin="${esc(r.exId)}" aria-pressed="${pinned.has(r.exId)}" aria-label="${pinned.has(r.exId) ? 'Unpin' : 'Try next time'}: ${esc(exName(r.exId))}">${icon(pinned.has(r.exId) ? 'pinFill' : 'pin')}</button>
      </li>`).join('')}</ul>` : ''}
    ${tp.dislikes.length ? `<details class="pg-nope"><summary>Not for me <span>(${tp.dislikes.length})</span></summary>
      <ul>${tp.dislikes.map(id => `<li><span>${esc(exName(id))}</span><button type="button" class="pg-link" data-undo="${esc(id)}">Undo</button></li>`).join('')}</ul>
      <p class="pg-fine">These never appear in generated workouts.</p></details>` : ''}
  </section>`;
}

function recentHTML(history) {
  if (!history.length) return '';
  return `
  <section class="pg-card" aria-labelledby="pg-h-recent">
    <div class="pg-card-head"><h2 id="pg-h-recent">Recent workouts</h2></div>
    <ul class="pg-recent">
      ${history.slice(0, 5).map(h => {
        const order = a => AREA_IDS.indexOf(a);
        const sA = (h.strengthAreas || []).slice().sort((a, b) => order(a) - order(b));
        const hA = (h.hiitAreas || []).slice().sort((a, b) => order(a) - order(b));
        const same = sA.join() === hA.join();
        const title = sA.length ? `${sA.map(areaName).join(' + ')}${hA.length && !same ? ` · HIIT ${hA.map(areaName).join(' + ')}` : ''}` : hA.map(areaName).join(' + ');
        const fmt = String(h.hiitFormat || '').split('+').filter(f => FORMAT_NAMES[f]).map(f => FORMAT_NAMES[f]).join(' + ');
        const lifts = (h.exercises || []).filter(x => x.block === 'strength').map(x => exName(x.exId));
        const rpe = h.rpe ? ['Easy', 'Comfortable', 'Solid', 'Tough', 'All-out'][h.rpe - 1] : null;
        return `<li class="pg-recent-item"><button type="button" class="pg-recent-btn" data-workout="${esc(h.id)}">
          <span class="pg-recent-day">${esc(relDay(h.date))}</span>
          <span class="pg-recent-main"><strong>${esc(title || 'Workout')}</strong>
            <span>${Math.round(h.minutes || 0)} min${fmt ? ` · ${esc(fmt)}` : ''}${rpe ? ` · ${esc(rpe)}` : ''}</span>
            ${lifts.length ? `<span class="pg-recent-lifts">${esc(lifts.join(' · '))}</span>` : ''}</span>
          ${icon('chevron')}</button></li>`;
      }).join('')}
    </ul>
  </section>`;
}

function tipHTML(history) {
  const recentEx = new Set(); const recentM = new Set();
  for (const h of history.slice(0, 3)) for (const x of h.exercises || []) {
    recentEx.add(x.exId);
    for (const m of getExercise(x.exId)?.primary || []) recentM.add(m);
  }
  const related = (TIPS || []).filter(t => (t.exercises || []).some(e => recentEx.has(e)) || (t.muscles || []).some(m => recentM.has(m)));
  const tip = ofTheDay(related.length ? related : TIPS, 't');
  if (!tip) return '';
  return `
  <section class="pg-card pg-tipcard" aria-labelledby="pg-h-tip">
    <p class="pg-eyebrow">${icon('info')} Tip of the day</p>
    <h2 id="pg-h-tip">${esc(tip.title)}</h2>
    <p>${esc(tip.body)}</p>
  </section>`;
}

function welcomeHTML() {
  return `
  <section class="pg-card pg-welcome">
    <div class="pg-welcome-art" aria-hidden="true">${icon('leaf')}</div>
    <h2>Your progress garden</h2>
    <p>Finish your first workout and this page starts to bloom: streaks, the muscles you’ve worked, strength lines and what you love.</p>
    <a class="pg-btn pg-btn-primary" href="#/today">Plan my first workout ${icon('arrow')}</a>
  </section>`;
}

function devHTML() {
  if (!isDev()) return '';
  return `
  <section class="pg-dev" aria-label="Developer tools">
    <p>Dev tools (localhost only)</p>
    <div><button type="button" class="pg-link" data-demo>Load 8 weeks of demo data</button>
    <button type="button" class="pg-link" data-reset>Reset all data</button></div>
  </section>`;
}

// ── demo data (localhost only) ───────────────────────────────────────────────────────────
export async function seedDemoData() {
  const { generateWorkout } = await import('../engine/generator.js');
  const settings = { ...store.getSettings() };
  if (!settings.name) settings.name = 'Maya';
  if ((settings.equipment || []).length < 3) settings.equipment = ['dumbbell', 'kettlebell', 'bench', 'band'];
  const u = settings.units || 'lb';
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const splits = [[['legs'], ['push']], [['push', 'pull'], ['legs']], [['legs'], ['core']], [['pull'], ['legs', 'core']], [['push'], ['pull']], [['legs', 'pull'], ['push', 'core']]];
  const formats = ['amrap', 'emom', 'tabata', 'intervals'];
  const today = dayStart(new Date());
  const history = []; const weights = {};
  const startW = {};
  let n = 0;
  for (let back = 56; back >= 0; back--) {
    const day = addDays(today, -back);
    const dow = (day.getDay() + 6) % 7;
    const week = Math.floor(back / 7);
    const plan = [0, 2, 4, 5];
    let go = plan.includes(dow) && rnd() < (week === 4 ? 0.35 : 0.82);
    if (back === 0) go = false;
    if (back === 1 || back === 3) go = true;
    if (!go) continue;
    const [sA, hA] = splits[n % splits.length]; n++;
    const minutes = [30, 30, 45, 25, 40, 35][n % 6];
    const p = generateWorkout({ minutes, strengthAreas: sA, hiitAreas: hA, hiitFormat: formats[n % 4], cooldown: rnd() < 0.7, seed: 100 + n, settings });
    const end = new Date(day); end.setHours(dow >= 5 ? 9 : 18, Math.floor(rnd() * 50), 0, 0);
    const start = new Date(end.getTime() - (minutes + Math.round((rnd() - 0.4) * 6)) * 60000);
    const exercises = [];
    for (const b of p.blocks) for (const it of b.items) {
      const ex = getExercise(it.exId);
      const rec = { exId: it.exId, block: b.kind };
      if (b.kind === 'strength') {
        const loaded = (ex?.equipment || []).some(q => /dumbbell|kettlebell|barbell/.test(q));
        startW[it.exId] ??= loaded ? ((ex?.tier || 2) === 1 ? (u === 'kg' ? 10 : 25) : (ex?.tier || 2) === 2 ? (u === 'kg' ? 8 : 15) : (u === 'kg' ? 4 : 10)) : null;
        const times = history.filter(h => h.exercises.some(x => x.exId === it.exId)).length;
        const w = startW[it.exId] == null ? null : startW[it.exId] + Math.floor(times / 2) * (u === 'kg' ? 2 : 5);
        const reps = it.reps ?? 10;
        rec.sets = Array.from({ length: it.sets }, (_, k) => ({ reps: k === it.sets - 1 && rnd() < 0.3 ? reps - 1 : reps, weight: w }));
        if (w != null) {
          weights[it.exId] ||= [];
          rec.sets.forEach((s, k) => weights[it.exId].push({ date: new Date(start.getTime() + (8 + k * 2) * 60000).toISOString(), weight: s.weight, reps: s.reps, target: reps, unit: u }));
        }
      } else if (b.kind !== 'hiit') rec.secs = it.secs;
      exercises.push(rec);
    }
    history.push({ id: `demo-${n}`, date: end.toISOString(), startedAt: start.toISOString(), minutes: Math.round((end - start) / 60000),
      plannedMinutes: minutes, planId: p.id, strengthAreas: sA, hiitAreas: hA, hiitFormat: p.blocks.filter(b => b.kind === 'hiit').map(b => b.format).join('+'),
      exercises, rounds: 3 + Math.floor(rnd() * 4), rpe: 2 + Math.floor(rnd() * 3) });
  }
  // ratings: love a few she did a lot, like some, "not for me" a couple
  const doneIds = [...new Set(history.flatMap(h => h.exercises.map(x => x.exId)))];
  const ratings = {}; const ratedAt = {};
  doneIds.forEach((id, i) => {
    const r = rnd();
    const v = /swing|goblet|hip-thrust|glute-bridge/.test(id) ? 2 : r < 0.06 ? 2 : r < 0.26 ? 1 : r < 0.32 ? -1 : 0;
    if (v) { ratings[id] = v; ratedAt[id] = new Date(Date.now() - i * 36e5).toISOString(); }
  });
  return store.importJSON(JSON.stringify({ app: 'bloom', schema: 2, settings, ratings, ratedAt, history, weights, pinned: [], draft: null }));
}

// ── render ───────────────────────────────────────────────────────────────────────────────
export function render(root) {
  root.classList.add('pg-root');
  let raf = 0;
  let cleanupTip = null;

  const paint = () => {
    raf = 0;
    const s = store.getSettings();
    const history = store.getHistory();
    const scrollY = window.scrollY;
    const open = [...root.querySelectorAll('details[open]')].map(d => d.dataset.k);
    root.innerHTML = `<div class="pg">
      ${headerHTML(s)}
      ${history.length ? '' : welcomeHTML()}
      ${kpiHTML(history, s)}
      ${heatmapHTML(history)}
      ${bodyHTML(history)}
      ${balanceHTML(history)}
      ${strengthHTML()}
      ${tasteHTML()}
      ${recentHTML(history)}
      ${tipHTML(history)}
      ${devHTML()}
      <div class="pg-tooltip" role="tooltip" hidden></div>
    </div>`;
    root.querySelectorAll('details').forEach((d, i) => { d.dataset.k = String(i); if (open.includes(String(i))) d.open = true; });
    // body map regions: tap / hover for the muscle name and how recently it worked
    const { heat, last } = recentHeat(history);
    root.querySelectorAll('.pg-body [data-muscle]').forEach(el => {
      const m = el.dataset.muscle;
      el.dataset.tipV = muscleName(m);
      el.dataset.tipL = heat[m] >= 0.05 ? `Worked ${relDay(last[m] || new Date().toISOString()).toLowerCase()} · recovering` : 'Fresh and ready';
    });
    cleanupTip?.();
    cleanupTip = setupTooltip(root.querySelector('.pg'));
    window.scrollTo(0, scrollY);
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };

  root.addEventListener('click', onClick);
  async function onClick(e) {
    const t = e.target.closest('button, a');
    if (!t || !root.contains(t)) return;
    if (t.dataset.undo) {
      const id = t.dataset.undo;
      store.setRating(id, null);
      toast(`${exName(id)} is back in the mix`);
    } else if (t.dataset.pin) {
      const on = store.togglePin(t.dataset.pin);
      toast(on ? `${exName(t.dataset.pin)} pinned for your next workout` : 'Unpinned');
    } else if (t.dataset.planArea) {
      const a = t.dataset.planArea;
      const lc = store.getSettings().lastChoice;
      store.setSettings({ lastChoice: { ...(lc && typeof lc === 'object' ? lc : {}), strengthAreas: [a], hiitAreas: [a], same: true } });
      location.hash = '#/today';
    } else if (t.dataset.workout) {
      openWorkout(t.dataset.workout);
    } else if ('demo' in t.dataset) {
      if (!confirm('Replace your data with 8 weeks of demo workouts? (dev only)')) return;
      const res = await seedDemoData();
      toast(`Demo data loaded: ${res.workouts} workouts`);
    } else if ('reset' in t.dataset) {
      if (!confirm('Erase ALL Bloom data on this device? (dev only)')) return;
      store.resetAll();
      toast('All data cleared');
    }
  }

  const unsub = store.subscribe(schedule);
  paint();
  if (isDev() && /[?&]demo=1/.test(location.search + location.hash) && !store.getHistory().length) {
    seedDemoData().then(r => toast(`Demo data loaded: ${r.workouts} workouts`));
  }
  return () => {
    unsub();
    if (raf) cancelAnimationFrame(raf);
    cleanupTip?.();
    root.removeEventListener('click', onClick);
    root.classList.remove('pg-root');
  };
}

function setsText(sets, u) {
  const same = sets.every(s => s.reps === sets[0].reps && s.weight === sets[0].weight);
  const w = s => (s.weight != null ? ` @ ${fmtW(s.weight)} ${u}` : '');
  if (same) return `${sets.length} × ${sets[0].reps ?? '—'}${w(sets[0])}`;
  return sets.map(s => `${s.reps ?? '—'}${s.weight != null ? `@${fmtW(s.weight)}` : ''}`).join(', ') + (sets.some(s => s.weight != null) ? ` ${u}` : '');
}

async function openWorkout(id) {
  const h = store.getHistory().find(x => x.id === id);
  if (!h) return;
  const { sheet } = await import('../ui.js');
  const u = units();
  const groups = ['warmup', 'strength', 'hiit', 'cooldown'].map(k => ({ k, xs: (h.exercises || []).filter(x => x.block === k) })).filter(g => g.xs.length);
  const names = { warmup: 'Warm-up', strength: 'Strength', hiit: 'Conditioning', cooldown: 'Cool-down' };
  const html = `<div class="pg-sheet">
    <p class="pg-sheet-meta">${esc(fmtDay(new Date(h.date), { weekday: 'long', month: 'long', day: 'numeric' }))} · ${Math.round(h.minutes || 0)} min${h.rounds ? ` · ${h.rounds} rounds` : ''}</p>
    ${groups.map(g => `<h3 class="pg-h3">${names[g.k]}</h3><ul class="pg-sheet-list">${g.xs.map(x => `<li><span>${esc(exName(x.exId))}</span><span>${
      x.sets?.length ? esc(setsText(x.sets, u)) : x.secs ? `${x.secs}s` : ''
    }</span></li>`).join('')}</ul>`).join('')}
    ${h.note ? `<h3 class="pg-h3">Note</h3><p>${esc(h.note)}</p>` : ''}
  </div>`;
  sheet({ title: 'Workout', html });
}
