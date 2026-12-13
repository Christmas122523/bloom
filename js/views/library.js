// Explore / Library (App design): search, filters, Discover row, animated grid.
import * as store from '../store.js';
import * as taste from '../engine/taste.js';
import { EXERCISES, getExercise } from '../data/exercises.js';
import { MUSCLES } from '../data/muscles.js';
import {
  esc, icon, mountFigure, AREA_IDS, areaName, ROLE_NAMES, canDo, badgesHTML, plural,
} from '../ui.js';

const ROLES = ['warmup', 'strength', 'hiit', 'cooldown'];

// Filter state lives for the whole app session so coming back from a detail page feels seamless.
const F = { q: '', areas: [], roles: [], mine: false, fresh: false, loved: false, scroll: 0 };
const anyFilter = () => !!(F.q.trim() || F.areas.length || F.roles.length || F.mine || F.fresh || F.loved);

const safe = (fn, d) => { try { return fn(); } catch { return d; } };

function matches(ex, ctx) {
  if (F.areas.length && !F.areas.some(a => ex.areas?.includes(a))) return false;
  if (F.roles.length && !F.roles.some(r => ex.roles?.includes(r))) return false;
  if (F.mine && !canDo(ex, ctx.owned)) return false;
  if (F.fresh && !ctx.isNew(ex.id)) return false;
  if (F.loved && ctx.ratings[ex.id] !== 2) return false;
  const q = F.q.trim().toLowerCase();
  if (q) {
    const hay = [ex.name, ex.pattern, ...(ex.tags || []), ...(ex.areas || []),
      ...[...(ex.primary || []), ...(ex.secondary || [])].map(m => MUSCLES[m]?.name || m),
      ...(ex.equipment || []).join('|').split('|')].join(' ').toLowerCase();
    if (!q.split(/\s+/).every(w => hay.includes(w))) return false;
  }
  return true;
}

function card(ex, ctx) {
  const role = F.roles.find(r => ex.roles?.includes(r)) || ex.roles?.[0];
  return `
    <a class="ex-card tap" href="#/library/${encodeURIComponent(ex.id)}">
      <span class="fig ex-card-fig" data-fig="${esc(ex.id)}"></span>
      <span class="ex-card-badges">${badgesHTML({ isNew: ctx.isNew(ex.id), loved: ctx.ratings[ex.id] === 2 })}</span>
      <span class="ex-card-body">
        <span class="ex-card-name">${esc(ex.name)}</span>
        <span class="ex-card-meta">
          ${(ex.areas || []).map(a => `<i class="adot" style="--c: var(--area-${esc(a)})" title="${esc(areaName(a))}"></i>`).join('')}
          <span class="ex-card-meta-t">${esc(ROLE_NAMES[role] || '')}${ex.areas?.length ? ` · ${esc(ex.areas.map(areaName).join(', '))}` : ''}</span>
        </span>
      </span>
    </a>`;
}

export function render(root) {
  const settings = store.getSettings();
  const ctx = {
    owned: settings.equipment || [],
    ratings: store.getRatings(),
    isNew: id => safe(() => taste.isNew(id), false),
  };
  let gridFigs = [], discFigs = [];

  const chip = (attr, val, label, on, extra = '') =>
    `<button type="button" class="chip" ${attr}="${val}" aria-pressed="${on}" ${extra}>${label}</button>`;

  root.innerHTML = `
    <header class="page-head">
      <h1 class="lt">Explore</h1>
      <p class="lede">${EXERCISES.length > 6 ? `${EXERCISES.length} moves to learn, love and try.` : 'Every move, with how-tos and the muscles it works.'}</p>
    </header>
    <label class="search">
      ${icon('search')}
      <input type="search" placeholder="Search moves, muscles or gear" value="${esc(F.q)}" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Search exercises">
      <button type="button" class="search-clear" aria-label="Clear search" ${F.q ? '' : 'hidden'}>${icon('close')}</button>
    </label>
    <div class="chip-scroll" role="toolbar" aria-label="Filters">
      ${AREA_IDS.map(a => chip('data-area', a, `<span class="dot"></span>${esc(areaName(a))}`, F.areas.includes(a), `style="--c: var(--area-${a})"`)).join('')}
      <span class="chip-sep" aria-hidden="true"></span>
      ${ROLES.map(r => chip('data-role', r, esc(ROLE_NAMES[r]), F.roles.includes(r), `style="--c: var(--kind-${r})"`)).join('')}
      <span class="chip-sep" aria-hidden="true"></span>
      ${chip('data-flag', 'mine', `${icon('dumbbell')}My equipment`, F.mine)}
      ${chip('data-flag', 'fresh', `${icon('sparkle')}New to you`, F.fresh)}
      ${chip('data-flag', 'loved', `${icon('heart')}Loved`, F.loved)}
    </div>
    <section class="discover" ${anyFilter() ? 'hidden' : ''}></section>
    <div class="results"></div>`;

  const $ = s => root.querySelector(s);
  const input = $('.search input');

  /* ---- Discover ---- */
  function drawDiscover() {
    discFigs.forEach(f => f.destroy());
    discFigs = [];
    const host = $('.discover');
    let recs = safe(() => taste.recommendations(8), []) || [];
    recs = recs.filter(r => getExercise(r.exId));
    if (!recs.length) {
      // Fallback while the taste engine is warming up: untried moves she can do.
      const pool = EXERCISES.filter(e => ctx.isNew(e.id) && ctx.ratings[e.id] !== -1 && canDo(e, ctx.owned));
      const day = Math.floor(Date.now() / 86400000);
      recs = pool.map((e, i) => ({ e, k: (i * 7919 + day * 104729) % 1009 })).sort((a, b) => a.k - b.k).slice(0, 6)
        .map(({ e }) => ({ exId: e.id, reason: 'New to you — give it a whirl' }));
    }
    if (!recs.length) { host.innerHTML = ''; return; }
    host.innerHTML = `
      <div class="sec-head"><h2 class="sec-title">${icon('sparkle')} Discover</h2><span class="muted small">Picked for you</span></div>
      <div class="disc-row">
        ${recs.map(r => {
          const ex = getExercise(r.exId);
          return `
            <a class="disc-card tap" href="#/library/${encodeURIComponent(ex.id)}">
              <span class="fig disc-fig" data-fig="${esc(ex.id)}"></span>
              <span class="disc-name">${esc(ex.name)}</span>
              <span class="disc-reason">${esc(r.reason || '')}</span>
            </a>`;
        }).join('')}
      </div>`;
    discFigs = [...host.querySelectorAll('[data-fig]')].map(b => mountFigure(b, b.dataset.fig));
  }

  /* ---- Grid ---- */
  function drawResults() {
    gridFigs.forEach(f => f.destroy());
    gridFigs = [];
    let list = EXERCISES.filter(ex => matches(ex, ctx));
    const q = F.q.trim().toLowerCase();
    if (q) {
      // Strongest matches first: name, then main muscles / areas, then everything else.
      const score = ex => (ex.name.toLowerCase().includes(q) ? 4 : 0)
        + ((ex.primary || []).some(m => (MUSCLES[m]?.name || m).toLowerCase().includes(q)) ? 2 : 0)
        + ((ex.areas || []).some(a => a.includes(q)) ? 1 : 0);
      list = list.map((ex, i) => ({ ex, i, s: score(ex) })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.ex);
    }
    const host = $('.results');
    $('.discover').hidden = anyFilter();
    if (!list.length) {
      host.innerHTML = `
        <div class="empty small-empty">
          <div class="empty-art">${icon('search')}</div>
          <h2 class="h3">No moves match that</h2>
          <p class="muted">Try a different word or loosen a filter.</p>
          <button type="button" class="btn btn-secondary" data-clear>Clear filters</button>
        </div>`;
      return;
    }
    // Group by role section (first matching role).
    const groups = new Map(ROLES.map(r => [r, []]));
    for (const ex of list) {
      const role = (F.roles.length ? F.roles.find(r => ex.roles?.includes(r)) : null) || ex.roles?.find(r => groups.has(r)) || 'strength';
      groups.get(role).push(ex);
    }
    const sections = [...groups].filter(([, xs]) => xs.length);
    host.innerHTML = `
      <div class="results-head">
        <span class="muted">${plural(list.length, 'move')}${anyFilter() ? ' found' : ''}</span>
        ${anyFilter() ? '<button type="button" class="btn-link" data-clear>Clear</button>' : ''}
      </div>
      ${sections.map(([role, xs]) => `
        <section class="lib-sec" style="--k: var(--kind-${role})">
          <h2 class="lib-sec-title"><i class="kdot"></i>${esc(ROLE_NAMES[role])} <span class="faint">${xs.length}</span></h2>
          <div class="ex-grid">${xs.map(ex => card(ex, ctx)).join('')}</div>
        </section>`).join('')}
      ${list.length < 6 && !anyFilter() ? `<p class="thin-note muted small">${icon('leaf')} More moves are on their way — this library keeps growing.</p>` : ''}`;
    gridFigs = [...host.querySelectorAll('[data-fig]')].map(b => mountFigure(b, b.dataset.fig));
  }

  function clearAll() {
    Object.assign(F, { q: '', areas: [], roles: [], mine: false, fresh: false, loved: false });
    input.value = '';
    $('.search-clear').hidden = true;
    root.querySelectorAll('.chip-scroll .chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
    drawResults();
  }

  /* ---- wiring ---- */
  let qTimer = 0;
  input.addEventListener('input', () => {
    $('.search-clear').hidden = !input.value;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { F.q = input.value; drawResults(); }, 140);
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  $('.search-clear').addEventListener('click', () => { input.value = ''; F.q = ''; $('.search-clear').hidden = true; drawResults(); input.focus(); });

  root.querySelector('.chip-scroll').addEventListener('click', e => {
    const c = e.target.closest('.chip');
    if (!c) return;
    const toggle = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); return i < 0; };
    let on;
    if (c.dataset.area) on = toggle(F.areas, c.dataset.area);
    else if (c.dataset.role) on = toggle(F.roles, c.dataset.role);
    else { F[c.dataset.flag] = !F[c.dataset.flag]; on = F[c.dataset.flag]; }
    c.setAttribute('aria-pressed', String(on));
    drawResults();
  });
  root.addEventListener('click', e => { if (e.target.closest('[data-clear]')) clearAll(); });

  drawDiscover();
  drawResults();
  if (F.scroll) requestAnimationFrame(() => window.scrollTo(0, F.scroll));

  return () => {
    F.scroll = window.scrollY;
    clearTimeout(qTimer);
    gridFigs.forEach(f => f.destroy());
    discFigs.forEach(f => f.destroy());
  };
}
