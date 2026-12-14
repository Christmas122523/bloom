// Today (App design): pick duration + focus, build a workout.
import * as store from '../store.js';
import { generateWorkout } from '../engine/generator.js';
import { getExercise } from '../data/exercises.js';
import { weekBalance, gapSentence } from '../engine/balance.js';
import { backupDue, saveBackup, snoozeBackup } from '../backup.js';
import {
  esc, icon, toast, confirmSheet, AREA_IDS, areaName, areaBlurb, HIIT_FORMATS,
  switchHTML, paintRange, unlockAudio, plural,
} from '../ui.js';

const MIN = 15, MAX = 75, STEP = 5;
const clampMin = m => Math.min(MAX, Math.max(MIN, Math.round((+m || 30) / STEP) * STEP));
const validAreas = a => (Array.isArray(a) ? a.filter(x => AREA_IDS.includes(x)) : []);
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Hello, night owl';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function durationVibe(m) {
  if (m <= 20) return 'Quick and mighty — 2 lifts and a short burst.';
  if (m <= 35) return 'A balanced session: warm-up, 3 lifts, a sweaty finish.';
  if (m <= 55) return 'Room to really lift, plus a proper conditioning block.';
  return 'The full bloom. Long, strong and unhurried.';
}

/** Last choices: settings.lastChoice → draft params → newest history entry → defaults. */
function loadChoice(s) {
  const draft = store.getDraftPlan();
  const h = store.getHistory()[0];
  const lc = s.lastChoice && typeof s.lastChoice === 'object' ? s.lastChoice : null;
  const base = lc || draft?.params
    || (h ? { minutes: h.plannedMinutes, strengthAreas: h.strengthAreas, hiitAreas: h.hiitAreas, hiitFormat: h.hiitFormat } : {});
  const strength = validAreas(base.strengthAreas).length ? validAreas(base.strengthAreas) : ['legs'];
  const hiit = validAreas(base.hiitAreas).length ? validAreas(base.hiitAreas) : [...strength];
  return {
    minutes: clampMin(base.minutes ?? s.defaultMinutes ?? 30),
    strength,
    hiit,
    same: base.same ?? sameSet(strength, hiit),
    format: HIIT_FORMATS.some(f => f.id === base.hiitFormat) ? base.hiitFormat : 'auto',
    cooldown: base.cooldown ?? s.cooldown ?? true,
  };
}

function weekInfo(history, goal) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const done = history.filter(h => h.date && new Date(h.date) >= start).length;
  let msg;
  if (done === 0) msg = 'A fresh week. Let’s plant the first one.';
  else if (done < goal) msg = `${done} of ${goal} this week — keep blooming.`;
  else if (done === goal) msg = 'Weekly goal met. Everything else is a bonus.';
  else msg = `${done} workouts this week. Look at you go.`;
  return { done, goal, msg };
}

export function render(root) {
  const s = store.getSettings();
  const c = loadChoice(s);
  const name = (s.name || '').trim();
  const draft = store.getDraftPlan();
  const live = draft?.live && draft.live.planId === draft.id ? draft.live : null;
  const pinned = store.getPinned().map(getExercise).filter(Boolean);
  const history = store.getHistory();
  const week = weekInfo(history, Math.max(1, +s.weeklyGoal || 3));
  const bal = weekBalance(history);
  const showBackup = !live && backupDue({ settings: s, history });
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const areaTile = (a, sel, group) => `
    <button type="button" class="area-tile tap" style="--c: var(--area-${a})" data-group="${group}" data-area="${a}" aria-pressed="${sel.includes(a)}">
      <span class="tick">${icon('check')}</span>
      <span class="area-top"><i class="adot"></i><span class="area-name">${esc(areaName(a))}</span></span>
      <span class="area-blurb">${esc(areaBlurb(a).split(/\s+[—–-]\s+/)[0])}</span>
    </button>`;

  let resumeCard = '';
  if (live) {
    const summary = live.stage === 'summary';
    resumeCard = `
      <a class="resume-card tap" href="#/play">
        <span class="resume-ico">${icon(summary ? 'check' : 'play')}</span>
        <span class="resume-text">
          <span class="resume-title">${summary ? 'Your workout is waiting to be saved' : 'Workout in progress'}</span>
          <span class="resume-sub">${summary ? 'Rate your moves and save it to your journal.' : 'Pick up right where you left off.'}</span>
        </span>
        ${icon('chevron')}
      </a>`;
  } else if (draft?.blocks?.length) {
    resumeCard = `
      <a class="plan-card tap" href="#/plan">
        <span class="plan-card-ico">${icon('layers')}</span>
        <span class="resume-text">
          <span class="resume-title">Your planned workout</span>
          <span class="resume-sub">≈ ${esc(draft.estMinutes ?? draft.params?.minutes ?? '')} min · ready when you are</span>
        </span>
        ${icon('chevron')}
      </a>`;
  }

  root.innerHTML = `
    <header class="today-head">
      <div>
        <p class="eyebrow">${esc(dateStr)}</p>
        <h1 class="lt">${esc(greeting())}${name ? `,<br><span class="grad-text">${esc(name)}</span>` : ''}</h1>
      </div>
      <a class="btn-icon" href="#/settings" aria-label="Settings">${icon('settings')}</a>
    </header>

    ${resumeCard}

    <section class="week card">
      <div class="week-dots" aria-hidden="true">
        ${Array.from({ length: Math.max(week.goal, Math.min(week.done, 7)) }, (_, i) => `<span class="${i < week.done ? 'on' : ''}"></span>`).join('')}
      </div>
      <p class="week-msg">${esc(week.msg)}</p>
    </section>

    ${showBackup ? `
      <section class="card backup-nudge" aria-label="Backup reminder">
        <p><strong>Keep your progress safe.</strong> Your ${esc(plural(history.length, 'workout'))} live only on this phone. A backup file takes a few seconds.</p>
        <div class="chip-row">
          <button type="button" class="btn btn-primary btn-sm" data-backup>${icon('download')} Back up now</button>
          <button type="button" class="btn btn-ghost btn-sm" data-backup-later>Not now</button>
        </div>
      </section>` : ''}

    ${bal.gaps.length ? `
      <section class="pinned-hint week-gaps">
        ${icon('leaf')}
        <p>${esc(gapSentence(bal))}
        ${bal.area ? `<button type="button" class="btn-link" data-gap-area="${esc(bal.area)}">Focus on ${esc(areaName(bal.area).toLowerCase())}</button>` : ''}</p>
      </section>` : ''}

    <section class="block-q">
      <h2 class="q-title">How long have you got?</h2>
      <div class="card dur">
        <div class="dur-row">
          <button type="button" class="btn-icon big" data-dur="-${STEP}" aria-label="Five minutes less">${icon('minus')}</button>
          <div class="dur-val" aria-live="polite"><span class="dur-num">${c.minutes}</span><span class="dur-unit">min</span></div>
          <button type="button" class="btn-icon big" data-dur="${STEP}" aria-label="Five minutes more">${icon('plus')}</button>
        </div>
        <input class="range" type="range" min="${MIN}" max="${MAX}" step="${STEP}" value="${c.minutes}" aria-label="Workout length in minutes">
        <div class="range-ticks" aria-hidden="true"><span>15</span><span>30</span><span>45</span><span>60</span><span>75</span></div>
        <p class="dur-vibe">${esc(durationVibe(c.minutes))}</p>
      </div>
    </section>

    <section class="block-q">
      <h2 class="q-title">${icon('dumbbell')} Strength focus</h2>
      <div class="area-grid" role="group" aria-label="Strength focus">${AREA_IDS.map(a => areaTile(a, c.strength, 'strength')).join('')}</div>
    </section>

    <section class="block-q">
      <h2 class="q-title">${icon('bolt')} Conditioning focus</h2>
      <div class="group">
        <div class="row row-tap">
          <span class="row-text"><span class="row-title">Same as strength</span><span class="row-sub">Or mix it up — e.g. legs for lifting, push for the sweaty part.</span></span>
          ${switchHTML(c.same, 'data-k="same" aria-label="Conditioning uses the same areas as strength"')}
        </div>
      </div>
      <div class="area-grid hiit-areas" role="group" aria-label="Conditioning focus" ${c.same ? 'hidden' : ''}>${AREA_IDS.map(a => areaTile(a, c.hiit, 'hiit')).join('')}</div>
    </section>

    <section class="block-q">
      <h2 class="q-title">${icon('timer')} HIIT style</h2>
      <div class="chip-row wrap" role="radiogroup" aria-label="HIIT style">
        ${HIIT_FORMATS.map(f => `<button type="button" class="chip" role="radio" data-format="${f.id}" aria-pressed="${c.format === f.id}" aria-checked="${c.format === f.id}">${f.id === 'auto' ? icon('sparkle') : ''}${esc(f.name)}</button>`).join('')}
      </div>
      <p class="format-blurb">${esc(HIIT_FORMATS.find(f => f.id === c.format).blurb)}</p>
    </section>

    <section class="block-q">
      <div class="group">
        <div class="row row-tap">
          <span class="row-ico" style="--c: var(--kind-cooldown)">${icon('leaf')}</span>
          <span class="row-text"><span class="row-title">Cool-down stretch</span><span class="row-sub">A few slow minutes to finish feeling lovely.</span></span>
          ${switchHTML(c.cooldown, 'data-k="cooldown" aria-label="Include cool-down"')}
        </div>
      </div>
    </section>

    ${pinned.length ? `
      <section class="pinned-hint">
        ${icon('pinFill')}
        <p><strong>${plural(pinned.length, 'move')} pinned to try:</strong> ${pinned.slice(0, 4).map(e => esc(e.name)).join(', ')}${pinned.length > 4 ? '…' : ''}.
        Bloom will slot ${pinned.length === 1 ? 'it' : 'them'} in when ${pinned.length === 1 ? 'it fits' : 'they fit'}.</p>
      </section>` : ''}

    <div class="sticky-cta">
      <button type="button" class="btn btn-primary btn-lg btn-block" data-build>${icon('sparkle')} Build my workout</button>
    </div>`;

  /* ---- wiring ---- */
  const $ = sel => root.querySelector(sel);
  const range = $('.range');
  paintRange(range);

  let saveTimer = 0;
  const persist = () => {
    try {
      store.setSettings({ lastChoice: { minutes: c.minutes, strengthAreas: c.strength, hiitAreas: c.hiit, same: c.same, hiitFormat: c.format, cooldown: c.cooldown } });
    } catch (e) { console.warn(e); }
  };
  const remember = () => { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 300); };

  const setMinutes = m => {
    c.minutes = clampMin(m);
    $('.dur-num').textContent = c.minutes;
    range.value = c.minutes;
    paintRange(range);
    $('.dur-vibe').textContent = durationVibe(c.minutes);
    remember();
  };
  range.addEventListener('input', () => setMinutes(range.value));
  root.querySelectorAll('[data-dur]').forEach(b => b.addEventListener('click', () => setMinutes(c.minutes + +b.dataset.dur)));

  root.querySelectorAll('.area-tile').forEach(btn => btn.addEventListener('click', () => {
    const list = btn.dataset.group === 'strength' ? c.strength : c.hiit;
    const a = btn.dataset.area;
    const i = list.indexOf(a);
    if (i >= 0) {
      if (list.length === 1) { toast('Pick at least one area'); return; }
      list.splice(i, 1);
    } else list.push(a);
    list.sort((x, y) => AREA_IDS.indexOf(x) - AREA_IDS.indexOf(y));
    btn.setAttribute('aria-pressed', String(list.includes(a)));
    remember();
  }));

  root.querySelectorAll('.switch').forEach(sw => {
    const row = sw.closest('.row');
    const flip = e => {
      e.preventDefault();
      const k = sw.dataset.k;
      c[k] = !c[k];
      sw.setAttribute('aria-checked', String(c[k]));
      if (k === 'same') {
        const grid = $('.hiit-areas');
        grid.hidden = c.same;
        if (!c.same) {
          c.hiit = [...c.strength];
          grid.querySelectorAll('.area-tile').forEach(t => t.setAttribute('aria-pressed', String(c.hiit.includes(t.dataset.area))));
        }
      }
      remember();
    };
    row.addEventListener('click', flip);
  });

  root.querySelectorAll('[data-format]').forEach(chip => chip.addEventListener('click', () => {
    c.format = chip.dataset.format;
    root.querySelectorAll('[data-format]').forEach(x => {
      const on = x === chip;
      x.setAttribute('aria-pressed', String(on));
      x.setAttribute('aria-checked', String(on));
    });
    $('.format-blurb').textContent = HIIT_FORMATS.find(f => f.id === c.format).blurb;
    remember();
  }));

  $('[data-backup]')?.addEventListener('click', async () => {
    let ok;
    try { ok = await saveBackup(); } catch (e) { console.error(e); toast('Couldn’t create a backup'); return; }
    if (!ok) return;
    toast('Backup saved', { icon: 'check' });
    $('.backup-nudge')?.remove();
  });
  $('[data-backup-later]')?.addEventListener('click', () => {
    snoozeBackup(7);
    $('.backup-nudge')?.remove();
    toast('I’ll remind you next week');
  });

  $('[data-gap-area]')?.addEventListener('click', e => {
    const a = e.currentTarget.dataset.gapArea;
    c.strength = [a];
    if (c.same) c.hiit = [a];
    root.querySelectorAll('.area-tile').forEach(t => {
      const list = t.dataset.group === 'strength' ? c.strength : c.hiit;
      t.setAttribute('aria-pressed', String(list.includes(t.dataset.area)));
    });
    remember();
    toast(`${areaName(a)} selected — change it any time`);
  });

  $('[data-build]').addEventListener('click', async () => {
    unlockAudio();
    if (live && live.stage === 'run') {
      const ok = await confirmSheet({
        title: 'Start a new workout?',
        body: 'You have a workout in progress. Building a new one will replace it.',
        confirm: 'Build a new one', cancel: 'Keep my current one',
      });
      if (!ok) return;
    }
    clearTimeout(saveTimer);
    persist();
    try {
      const plan = generateWorkout({
        minutes: c.minutes,
        strengthAreas: [...c.strength],
        hiitAreas: c.same ? [...c.strength] : [...c.hiit],
        hiitFormat: c.format,
        cooldown: c.cooldown,
      });
      if (!plan?.blocks?.length) throw new Error('empty plan');
      store.setDraftPlan(plan);
      location.hash = '#/plan';
    } catch (e) {
      console.error(e);
      toast('Couldn’t build that one — try another mix?');
    }
  });

  return () => { if (saveTimer) { clearTimeout(saveTimer); persist(); } };
}

