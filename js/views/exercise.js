// Exercise detail (App design): big animation, muscle map, how-to, rating, pin, stats.
import * as store from '../store.js';
import * as taste from '../engine/taste.js';
import { EXERCISES, getExercise } from '../data/exercises.js';
import { MUSCLES } from '../data/muscles.js';
import { bodyMapSVG } from '../anim/bodymap.js';
import {
  esc, icon, toast, sheet, mountFigure, areaName, ROLE_NAMES, LEVELS, equipName, canDo,
  relDay, fmtWeight, goBack, badgesHTML, plural,
} from '../ui.js';

const safe = (fn, d) => { try { return fn(); } catch { return d; } };

function sparkline(points) {
  if (points.length < 2) return '';
  const W = 280, H = 64, pad = 6;
  const ys = points.map(p => p.weight);
  const min = Math.min(...ys), max = Math.max(...ys), span = max - min || 1;
  const xy = points.map((p, i) => [pad + (i / (points.length - 1)) * (W - pad * 2), H - pad - ((p.weight - min) / span) * (H - pad * 2)]);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const [lx, ly] = xy[xy.length - 1];
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <path class="spark-area" d="${d}L${lx.toFixed(1)} ${H}L${pad} ${H}Z"/>
    <path class="spark-line" d="${d}"/>
    <circle class="spark-dot" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4"/></svg>`;
}

function splitMistake(m) {
  const [a, b] = String(m).split(/\s*(?:→|->)\s*/);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  return b ? `<span class="mis-x">${esc(cap(a))}</span><span class="mis-fix">${icon('arrow')}${esc(cap(b))}</span>` : `<span class="mis-x">${esc(cap(a))}</span>`;
}

export function render(root, { id } = {}) {
  const ex = getExercise(id);
  if (!ex) {
    root.innerHTML = `
      <div class="topbar"><button type="button" class="btn-icon" data-back aria-label="Back">${icon('back')}</button><span></span></div>
      <div class="empty">
        <div class="empty-art">${icon('search')}</div>
        <h1 class="h2">We couldn’t find that move</h1>
        <p class="muted">It may have been renamed. Have a browse instead?</p>
        <a class="btn btn-secondary" href="#/library">Explore moves</a>
      </div>`;
    root.querySelector('[data-back]').addEventListener('click', () => goBack('#/library'));
    return;
  }

  const settings = store.getSettings();
  const units = settings.units || 'lb';
  let showMuscles = true, speed = 1;
  const figs = [];

  const stats = safe(() => store.exerciseStats(ex.id), { count: 0, last: null }) || { count: 0, last: null };
  const lw = safe(() => store.lastWeight(ex.id), null);
  const wh = (safe(() => store.weightHistory(ex.id), []) || []).filter(p => p && p.weight > 0);
  const isNew = safe(() => taste.isNew(ex.id), stats.count === 0);
  const muscles = [...(ex.primary || []).map(m => [m, 'primary']), ...(ex.secondary || []).map(m => [m, 'secondary'])];
  const easier = ex.easier && getExercise(ex.easier);
  const harder = ex.harder && getExercise(ex.harder);
  const owned = settings.equipment || [];
  const equipList = (ex.equipment || []).map(req => req.split('|').map(equipName).join(' or '));

  root.innerHTML = `
    <div class="ex-hero">
      <div class="ex-hero-top">
        <button type="button" class="btn-icon glass" data-back aria-label="Back">${icon('back')}</button>
        <button type="button" class="btn-icon glass" data-pin aria-label="Pin to try next workout"></button>
      </div>
      <div class="fig ex-fig" data-fig="${esc(ex.id)}"></div>
      <div class="ex-hero-ctrl">
        <button type="button" class="pill-toggle" data-muscles aria-pressed="true">${icon('eye')} Muscles</button>
        <div class="seg seg-sm" role="group" aria-label="Animation speed">
          <button type="button" data-speed="0.5" aria-pressed="false">0.5×</button>
          <button type="button" data-speed="1" aria-pressed="true">1×</button>
        </div>
      </div>
    </div>

    <header class="ex-head">
      <div class="ex-badges"></div>
      <h1 class="lt">${esc(ex.name)}</h1>
      ${ex.summary ? `<p class="lede">${esc(ex.summary)}</p>` : ''}
      <div class="tag-row">
        ${(ex.areas || []).map(a => `<span class="tag" style="--c: var(--area-${esc(a)})"><i class="adot"></i>${esc(areaName(a))}</span>`).join('')}
        ${(ex.roles || []).map(r => `<span class="tag" style="--c: var(--kind-${esc(r)})">${esc(ROLE_NAMES[r] || r)}</span>`).join('')}
        ${ex.level ? `<span class="tag">${esc(LEVELS[ex.level] || '')}</span>` : ''}
        ${ex.impact === 'high' ? `<span class="tag">Jumping</span>` : ex.impact ? `<span class="tag">Low impact</span>` : ''}
        ${ex.unilateral ? `<span class="tag">One side at a time</span>` : ''}
      </div>
      <p class="equip-line ${canDo(ex, owned) ? '' : 'missing'}">
        ${icon(equipList.length ? 'dumbbell' : 'body')}
        ${equipList.length ? esc(equipList.join(' + ')) : 'No equipment needed'}
        ${equipList.length && !canDo(ex, owned) ? '<span class="faint">· not in your kit</span>' : ''}
      </p>
    </header>

    <section class="card rate-card">
      <h2 class="card-title">How do you feel about it?</h2>
      <div class="rate-big" role="group" aria-label="Rate this move">
        <button type="button" class="rate-pill nope" data-v="-1">${icon('nope')}<span>Not for me</span></button>
        <button type="button" class="rate-pill like" data-v="1">${icon('smile')}<span>Like</span></button>
        <button type="button" class="rate-pill love" data-v="2">${icon('heart')}<span>Love</span></button>
      </div>
      <button type="button" class="btn btn-secondary btn-block pin-btn" data-pin2></button>
    </section>

    <section class="ex-sec">
      <h2 class="sec-title">Muscles worked</h2>
      <div class="bodymap card" role="img" aria-label="Muscle map">${safe(() => bodyMapSVG({ primary: ex.primary || [], secondary: ex.secondary || [], view: 'both' }), '')}</div>
      <div class="legend"><span><i class="lg-p"></i>Main movers</span><span><i class="lg-s"></i>Helpers</span><span class="faint">Tap a muscle to learn more</span></div>
      <div class="muscle-chips">
        ${muscles.map(([m, kind]) => `<button type="button" class="chip mchip ${kind}" data-muscle="${esc(m)}">${esc(MUSCLES[m]?.name || m)}</button>`).join('')}
      </div>
    </section>

    ${ex.cues?.length ? `
    <section class="ex-sec">
      <h2 class="sec-title">How to do it</h2>
      <ol class="cues">${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
    </section>` : ''}

    ${ex.mistakes?.length ? `
    <section class="ex-sec">
      <h2 class="sec-title">Watch out for</h2>
      <ul class="mistakes">${ex.mistakes.map(m => `<li>${splitMistake(m)}</li>`).join('')}</ul>
    </section>` : ''}

    ${ex.benefits ? `
    <section class="ex-sec">
      <div class="benefit card">${icon('sparkle')}<p>${esc(ex.benefits)}</p></div>
    </section>` : ''}

    ${easier || harder ? `
    <section class="ex-sec">
      <h2 class="sec-title">Make it yours</h2>
      <div class="variants">
        ${easier ? `<a class="variant tap" href="#/library/${encodeURIComponent(easier.id)}"><span class="fig fig-thumb" data-fig="${esc(easier.id)}"></span><span><span class="v-k">Easier</span><span class="v-n">${esc(easier.name)}</span></span>${icon('chevron')}</a>` : ''}
        ${harder ? `<a class="variant tap" href="#/library/${encodeURIComponent(harder.id)}"><span class="fig fig-thumb" data-fig="${esc(harder.id)}"></span><span><span class="v-k">Harder</span><span class="v-n">${esc(harder.name)}</span></span>${icon('chevron')}</a>` : ''}
      </div>
    </section>` : ''}

    <section class="ex-sec">
      <h2 class="sec-title">Your history</h2>
      ${stats.count ? `
        <div class="stat-grid">
          <div class="stat"><b>${stats.count}</b><span>${stats.count === 1 ? 'workout' : 'workouts'}</span></div>
          <div class="stat"><b>${esc(relDay(stats.last))}</b><span>last done</span></div>
          ${lw ? `<div class="stat"><b>${fmtWeight(lw)}</b><span>${esc(units)} last time</span></div>` : ''}
        </div>
        ${wh.length > 1 ? `<div class="card spark-card"><div class="spark-head"><span>Weight over time</span><span class="faint">${fmtWeight(wh[Math.max(0, wh.length - 24)].weight)} → ${fmtWeight(wh[wh.length - 1].weight)} ${esc(units)}</span></div>${sparkline(wh.slice(-24))}</div>` : ''}
      ` : `<div class="card soft-empty">${icon('sparkle')}<p>You haven’t tried this one yet. ${canDo(ex, owned) ? 'Pin it and Bloom will slot it into a workout soon.' : 'It needs gear you haven’t added — you can update your kit in Settings.'}</p></div>`}
    </section>`;

  /* ---- figures ---- */
  const heroBox = root.querySelector('.ex-fig');
  const hero = mountFigure(heroBox, ex.id, { showMuscles, speed }, { lazy: false, threeD: true });
  figs.push(hero);
  root.querySelectorAll('.variant [data-fig]').forEach(b => figs.push(mountFigure(b, b.dataset.fig)));

  root.querySelector('[data-muscles]').addEventListener('click', e => {
    showMuscles = !showMuscles;
    e.currentTarget.setAttribute('aria-pressed', String(showMuscles));
    hero.fig?.setShowMuscles?.(showMuscles);
  });
  root.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    speed = +b.dataset.speed;
    root.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    hero.fig?.setSpeed?.(speed);
  }));

  /* ---- back ---- */
  root.querySelector('[data-back]').addEventListener('click', () => goBack('#/library'));

  /* ---- rating ---- */
  const syncRating = () => {
    const r = store.getRating(ex.id);
    root.querySelectorAll('.rate-pill').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === r)));
    root.querySelector('.rate-pill.love').firstElementChild.outerHTML = icon(r === 2 ? 'heartFill' : 'heart');
    root.querySelector('.ex-badges').innerHTML = `${isNew ? '<span class="badge badge-new">New to you</span>' : ''}${r === 2 ? `<span class="badge badge-loved">${icon('heartFill')} Loved</span>` : ''}`;
  };
  root.querySelectorAll('.rate-pill').forEach(b => b.addEventListener('click', () => {
    const v = +b.dataset.v;
    const nv = store.getRating(ex.id) === v ? null : v;
    store.setRating(ex.id, nv);
    syncRating();
    if (nv === 2) toast('Loved! Bloom will bring it back often', { icon: 'heartFill' });
    else if (nv === 1) toast('Nice — noted', { icon: 'smile' });
    else if (nv === -1) toast('Got it. It won’t be auto-picked');
  }));
  syncRating();

  /* ---- pin ---- */
  const syncPin = () => {
    const on = store.getPinned().includes(ex.id);
    const top = root.querySelector('[data-pin]');
    top.innerHTML = icon(on ? 'pinFill' : 'pin');
    top.classList.toggle('on', on);
    top.setAttribute('aria-pressed', String(on));
    const big = root.querySelector('[data-pin2]');
    big.innerHTML = on ? `${icon('pinFill')} Pinned for your next workout` : `${icon('pin')} Try it next workout`;
    big.classList.toggle('on', on);
  };
  const pin = () => {
    store.togglePin(ex.id);
    syncPin();
    toast(store.getPinned().includes(ex.id) ? 'Pinned — Bloom will slot it in when it fits' : 'Unpinned', { icon: 'pin' });
  };
  root.querySelector('[data-pin]').addEventListener('click', pin);
  root.querySelector('[data-pin2]').addEventListener('click', pin);
  syncPin();

  /* ---- muscles ---- */
  function openMuscle(mid) {
    const m = MUSCLES[mid];
    if (!m) return;
    const moves = EXERCISES.filter(e => e.id !== ex.id && e.primary?.includes(mid)).slice(0, 6);
    sheet({
      title: m.name,
      className: 'muscle-sheet',
      html: `
        ${m.sci ? `<p class="sci">${esc(m.sci)}</p>` : ''}
        <div class="muscle-map-mini">${safe(() => bodyMapSVG({ primary: [mid], view: 'both', selected: mid }), '')}</div>
        ${m.desc ? `<h3 class="mh">Where it is</h3><p>${esc(m.desc)}</p>` : ''}
        ${m.does ? `<h3 class="mh">What it does for you</h3><p>${esc(m.does)}</p>` : ''}
        ${m.fact ? `<div class="fact">${icon('sparkle')}<p>${esc(m.fact)}</p></div>` : ''}
        ${!m.desc && !m.does && !m.fact ? `<p class="muted">More about this muscle is coming soon.</p>` : ''}
        ${moves.length ? `<h3 class="mh">Moves that train it</h3>
          <div class="mini-list">${moves.map(e => `<a class="mini-item tap" href="#/library/${encodeURIComponent(e.id)}"><span>${esc(e.name)}</span>${icon('chevron')}</a>`).join('')}</div>` : ''}`,
    });
  }
  root.querySelector('.bodymap').addEventListener('click', e => {
    const t = e.target.closest('[data-muscle]');
    if (t) openMuscle(t.getAttribute('data-muscle'));
  });
  root.querySelectorAll('.mchip').forEach(c => c.addEventListener('click', () => openMuscle(c.dataset.muscle)));

  return () => figs.forEach(f => f.destroy());
}
