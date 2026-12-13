// Plan (App design): review the generated workout, swap moves, start.
import * as store from '../store.js';
import { generateWorkout, rerollItem, estimateMinutes } from '../engine/generator.js';
import * as taste from '../engine/taste.js';
import { getExercise } from '../data/exercises.js';
import {
  esc, icon, toast, confirmSheet, mountFigure, doseText, blockInfo, blockSeconds, KIND,
  areaName, badgesHTML, unlockAudio, plural, goBack, fmtWeight,
} from '../ui.js';

function est(plan) {
  try { return Math.round(estimateMinutes(plan)); } catch { return plan.estMinutes ?? plan.params?.minutes ?? 0; }
}

function itemHTML(plan, bi, ii) {
  const block = plan.blocks[bi];
  const item = block.items[ii];
  const ex = getExercise(item.exId);
  const name = ex?.name || item.exId;
  const isNew = safe(() => taste.isNew(item.exId), false);
  const loved = store.getRating(item.exId) === 2;
  let dose = doseText(item, block);
  if (block.kind === 'strength') {
    const units = store.getSettings().units || 'lb';
    const w = item.weight ?? store.lastWeight(item.exId);
    if (w) dose += ` · ${fmtWeight(w)} ${units}`;
  }
  const live = !!plan.live;
  return `
    <li class="item" data-bi="${bi}" data-ii="${ii}">
      <a class="item-main tap" href="#/library/${encodeURIComponent(item.exId)}">
        <span class="fig fig-thumb" data-fig="${esc(item.exId)}"></span>
        <span class="item-text">
          <span class="item-name">${esc(name)} ${badgesHTML({ isNew, loved })}</span>
          <span class="item-dose">${esc(dose)}</span>
        </span>
      </a>
      ${live ? '' : `<button type="button" class="btn-icon ghost swap" aria-label="Swap ${esc(name)} for something else">${icon('swap')}</button>`}
    </li>`;
}

function blockHTML(plan, bi) {
  const b = plan.blocks[bi];
  const k = KIND[b.kind] || KIND.strength;
  const mins = Math.max(1, Math.round(blockSeconds(b) / 60));
  return `
    <section class="pblock" style="--k: var(--kind-${esc(b.kind)})">
      <header class="pblock-head">
        <span class="pblock-ico">${icon(k.icon)}</span>
        <span class="pblock-titles">
          ${(b.title || k.name).toLowerCase() === k.name.toLowerCase() ? '' : `<span class="pblock-kind">${esc(k.name)}</span>`}
          <h2 class="pblock-title">${esc(b.title || k.name)}</h2>
        </span>
        <span class="pblock-min">${mins} min</span>
      </header>
      <p class="pblock-info">${esc(blockInfo(b))}</p>
      <ul class="items">${b.items.map((_, ii) => itemHTML(plan, bi, ii)).join('')}</ul>
    </section>`;
}

function safe(fn, fallback) { try { return fn(); } catch { return fallback; } }

export function render(root) {
  let plan = store.getDraftPlan();
  const figs = new Map();

  if (!plan?.blocks?.length) {
    root.innerHTML = `
      <div class="empty">
        <div class="empty-art">${icon('layers')}</div>
        <h1 class="h2">No workout planned yet</h1>
        <p class="muted">Pick your time and focus, and Bloom will put one together for you.</p>
        <a class="btn btn-primary btn-lg" href="#/today">${icon('sparkle')} Build a workout</a>
      </div>`;
    return;
  }

  const mountFigs = scope => {
    scope.querySelectorAll('[data-fig]').forEach(box => {
      const li = box.closest('.item');
      const key = `${li.dataset.bi}-${li.dataset.ii}`;
      figs.get(key)?.destroy();
      figs.set(key, mountFigure(box, box.dataset.fig, { speed: 1 }));
    });
  };

  function headerMeta() {
    const p = plan.params || {};
    const moves = plan.blocks.reduce((n, b) => n + (b.items?.length || 0), 0);
    const sa = (p.strengthAreas || []).map(areaName).join(' + ');
    const ha = (p.hiitAreas || []).map(areaName).join(' + ');
    return `
      <span class="meta-pill">${icon('clock')} ≈ ${est(plan)} min</span>
      <span class="meta-pill">${icon('layers')} ${plural(moves, 'move')}</span>
      ${sa ? `<span class="meta-pill">${icon('dumbbell')} ${esc(sa)}</span>` : ''}
      ${ha && ha !== sa ? `<span class="meta-pill">${icon('bolt')} ${esc(ha)}</span>` : ''}`;
  }

  function draw() {
    figs.forEach(f => f.destroy());
    figs.clear();
    const live = plan.live && plan.live.planId === plan.id ? plan.live : null;
    root.innerHTML = `
      <div class="topbar">
        <button type="button" class="btn-icon" data-back aria-label="Back">${icon('back')}</button>
        ${live ? '<span></span>' : `<button type="button" class="btn btn-secondary btn-sm" data-regen>${icon('refresh')} New mix</button>`}
      </div>
      <header class="page-head">
        <h1 class="lt">Your workout</h1>
        <div class="meta-row">${headerMeta()}</div>
      </header>
      ${live ? `
        <div class="banner">
          ${icon('play')}
          <span>${live.stage === 'summary' ? 'Finished! Your summary is waiting to be saved.' : 'You’re mid-workout. Jump back in whenever you’re ready.'}</span>
        </div>` : ''}
      ${Array.isArray(plan.notes) && plan.notes.length ? `
        <div class="plan-notes">${icon('info')}<div>${plan.notes.map(n => `<p>${esc(n)}</p>`).join('')}</div></div>` : ''}
      <div class="pblocks">${plan.blocks.map((_, bi) => (plan.blocks[bi].items?.length ? blockHTML(plan, bi) : '')).join('')}</div>
      <p class="plan-foot muted">${live ? '' : 'Tap a move to learn it, or swap anything that doesn’t spark joy today.'}</p>
      <div class="sticky-cta">
        ${live ? `
          <div class="cta-pair">
            <button type="button" class="btn btn-secondary btn-lg" data-restart>Start over</button>
            <button type="button" class="btn btn-primary btn-lg" data-start>${icon('play')} ${live.stage === 'summary' ? 'See summary' : 'Resume'}</button>
          </div>` : `
          <button type="button" class="btn btn-primary btn-lg btn-block" data-start>${icon('play')} Start workout</button>`}
      </div>`;
    mountFigs(root);
    wire();
  }

  function wire() {
    root.querySelector('[data-back]').addEventListener('click', () => goBack('#/today'));

    root.querySelector('[data-regen]')?.addEventListener('click', () => {
      try {
        plan = generateWorkout(plan.params || {});
        store.setDraftPlan(plan);
        draw();
        toast('Fresh mix, coming right up', { icon: 'sparkle' });
      } catch (e) { console.error(e); toast('Couldn’t remix right now'); }
    });

    root.querySelector('[data-start]').addEventListener('click', () => {
      unlockAudio();
      location.hash = '#/play';
    });

    root.querySelector('[data-restart]')?.addEventListener('click', async () => {
      const ok = await confirmSheet({
        title: 'Start over?',
        body: 'Your progress in this workout will be cleared and you’ll begin again from the warm-up.',
        confirm: 'Start over', cancel: 'Never mind', danger: true,
      });
      if (!ok) return;
      const { live, ...rest } = plan;
      plan = rest;
      store.setDraftPlan(plan);
      draw();
    });
  }

  // One delegated listener survives re-draws and row replacement.
  function onSwap(e) {
    const btn = e.target.closest('.swap');
    if (!btn || !root.contains(btn)) return;
    e.preventDefault();
    const li = btn.closest('.item');
    const bi = +li.dataset.bi, ii = +li.dataset.ii;
    const before = plan.blocks[bi].items[ii].exId;
    let next;
    try { next = rerollItem(plan, bi, ii); } catch (err) { console.error(err); }
    if (!next?.blocks?.[bi]?.items?.[ii]) { toast('No other fits right now'); return; }
    plan = next;
    store.setDraftPlan(plan);
    const tmp = document.createElement('ul');
    tmp.innerHTML = itemHTML(plan, bi, ii);
    const fresh = tmp.firstElementChild;
    li.replaceWith(fresh);
    mountFigs(fresh);
    fresh.classList.add('swapped');
    root.querySelector('.meta-row').innerHTML = headerMeta();
    if (plan.blocks[bi].items[ii].exId === before) toast('That’s the best fit for now');
  }
  root.addEventListener('click', onSwap);

  draw();
  return () => { root.removeEventListener('click', onSwap); figs.forEach(f => f.destroy()); figs.clear(); };
}
