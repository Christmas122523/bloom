// Player (App design): full-screen follow-along workout, then the summary.
// Timers are computed from Date.now() deltas so backgrounding/locking can't drift them.
// In-progress state is persisted on the draft plan as `plan.live` so a reload can resume.
import * as store from '../store.js';
import { getExercise } from '../data/exercises.js';
import { AFFIRMATIONS } from '../data/content.js';
import { createFigure } from '../anim/figure.js';
import { createHybridFigure } from '../anim3d/hybrid.js';
import {
  esc, icon, toast, sheet, confirmSheet, beep, speak, hush, unlockAudio, audioReady, confetti,
  fmtClock, fmtElapsed, fmtDur, fmtNum, fmtWeight, blockInfo, doseText, KIND, formatName,
  isLoaded, plural, mountFigure, reduceMotion, want3D,
} from '../ui.js';

const exName = id => getExercise(id)?.name || id || '';
const TIMED = new Set(['intro', 'timed', 'rest', 'amrap']);
const WORK = new Set(['timed', 'reps', 'amrap']);

/* ---------------------------------------------------------------- steps */

/** Plan → linear list of steps the player walks through. */
export function buildSteps(plan) {
  const steps = [];
  (plan.blocks || []).forEach((b, bi) => {
    const items = (b.items || []).filter(it => it && it.exId);
    if (!items.length) return;
    const kind = b.kind;
    const label = kind === 'hiit' ? formatName(b.format) : (KIND[kind]?.name || 'Workout');
    const base = { kind, bi, label, block: b };
    const introSecs = steps.length === 0 ? 10
      : Math.max(b.restBefore || 0, kind === 'strength' ? 20 : kind === 'hiit' ? 30 : 12);
    steps.push({ ...base, type: 'intro', secs: introSecs, exId: items[0].exId, block: b, pos: steps.length ? 'Up next' : 'Get ready' });

    if (kind === 'warmup' || kind === 'cooldown') {
      items.forEach((it, ii) => {
        if (ii > 0) steps.push({ ...base, type: 'rest', secs: 5, short: true, exId: it.exId });
        steps.push({ ...base, type: 'timed', exId: it.exId, secs: it.secs || 40, item: it,
          sides: !!(it.perSide ?? getExercise(it.exId)?.unilateral), pos: `${ii + 1} of ${items.length}` });
      });
    } else if (kind === 'strength') {
      items.forEach((it, ii) => {
        const sets = Math.max(1, it.sets || 3);
        const perSide = it.perSide ?? !!getExercise(it.exId)?.unilateral;
        for (let s = 1; s <= sets; s++) {
          const st = { ...base, exId: it.exId, item: it, set: s, sets, reps: it.reps, perSide, pos: `Lift ${ii + 1} of ${items.length}` };
          if (it.secs && !it.reps) steps.push({ ...st, type: 'timed', secs: it.secs, hold: true });
          else steps.push({ ...st, type: 'reps' });
          const last = ii === items.length - 1 && s === sets;
          if (!last) steps.push({ ...base, type: 'rest', secs: it.rest || 60, exId: s < sets ? it.exId : items[ii + 1].exId });
        }
      });
    } else if (b.format === 'amrap') {
      const minutes = b.minutes || 8;
      steps.push({ ...base, type: 'amrap', secs: minutes * 60, items, block: b, exId: items[0].exId, pos: `${minutes} min` });
    } else if (b.format === 'emom') {
      const minutes = b.minutes || 10;
      for (let m = 0; m < minutes; m++) {
        const it = items[m % items.length];
        steps.push({ ...base, type: 'timed', exId: it.exId, item: it, secs: 60, reps: it.reps, workSecs: it.reps == null ? it.secs : null,
          emom: true, minute: m + 1, perSide: !!(it.perSide ?? getExercise(it.exId)?.unilateral), pos: `Minute ${m + 1} of ${minutes}` });
      }
    } else if (b.format === 'tabata') {
      const sets = Math.max(1, b.sets || 1), rounds = b.rounds || 8, work = b.work || 20, rest = b.rest || 10;
      let k = 0;
      for (let s = 0; s < sets; s++) {
        for (let r = 0; r < rounds; r++) {
          const it = items[k++ % items.length];
          steps.push({ ...base, type: 'timed', exId: it.exId, item: it, secs: work, work: true,
            pos: `Round ${r + 1} of ${rounds}${sets > 1 ? ` · set ${s + 1}/${sets}` : ''}` });
          if (r < rounds - 1) steps.push({ ...base, type: 'rest', secs: rest, quick: true, exId: items[k % items.length].exId });
          else if (s < sets - 1) steps.push({ ...base, type: 'rest', secs: b.setRest || 60, exId: items[k % items.length].exId });
        }
      }
    } else { // 'intervals' (and anything unknown)
      const rounds = b.rounds || 3, work = b.work || 40, rest = b.rest || 20;
      for (let r = 0; r < rounds; r++) {
        items.forEach((it, ii) => {
          steps.push({ ...base, type: 'timed', exId: it.exId, item: it, secs: work, work: true, pos: `Round ${r + 1} of ${rounds}` });
          const endRound = ii === items.length - 1;
          if (endRound && r === rounds - 1) return;
          steps.push({ ...base, type: 'rest', secs: endRound ? (b.roundRest || 60) : rest, quick: !endRound,
            exId: items[(ii + 1) % items.length].exId });
        });
      }
    }
  });
  steps.forEach((s, i) => {
    s.i = i;
    if (s.type === 'reps') {
      const ex = getExercise(s.exId);
      s.est = Math.round((s.reps || 10) * (ex?.tempo || 3) * (s.perSide ? 2 : 1) + 8);
    } else s.est = s.secs;
  });
  return steps;
}

/* ---------------------------------------------------------------- view */

export function render(root) {
  const plan = store.getDraftPlan();
  if (!plan?.blocks?.length) return emptyState(root);
  const steps = buildSteps(plan);
  if (!steps.length) return emptyState(root);

  const settings = store.getSettings();
  const units = settings.units === 'kg' ? 'kg' : 'lb';
  const herName = (settings.name || '').trim();
  const say = text => { if (settings.voice !== false && text) speak(text); };
  const sound = kind => { if (settings.sounds !== false) beep(kind); };

  const cum = [];
  let totalEst = 0;
  steps.forEach((s, i) => { cum[i] = totalEst; totalEst += s.est; });

  const prior = plan.live && plan.live.planId === plan.id ? plan.live : null;
  const live = prior ? JSON.parse(JSON.stringify(prior)) : {
    v: 1, planId: plan.id, startedAt: new Date().toISOString(), stage: 'run',
    idx: 0, stepMs: 0, activeMs: 0, extra: {}, log: {}, amrap: {}, weights: {}, reps: {},
    aff: Math.floor(Math.random() * 997),
  };
  for (const k of ['extra', 'log', 'amrap', 'weights', 'reps']) live[k] ||= {};
  live.idx = Math.max(0, Math.min(live.idx || 0, steps.length - 1));

  // --- clock ---
  let running = false, runStart = 0;
  let baseStepMs = live.stepMs || 0, baseActiveMs = live.activeMs || 0;
  const stepMs = () => baseStepMs + (running ? Date.now() - runStart : 0);
  const activeMs = () => baseActiveMs + (running ? Date.now() - runStart : 0);
  const dur = i => (steps[i].secs || 0) + (live.extra[i] || 0);

  let saved = false, disposed = false;
  let timer = 0, wake = null, lastPersist = 0;
  let cue = { beep: -1, half: false, min: false };
  let fig = null, figEx = null;
  let P = null; // player element refs

  function persist() {
    if (saved) return;
    live.stepMs = stepMs();
    live.activeMs = live.stage === 'summary' ? live.activeMs : activeMs();
    live.savedAt = Date.now();
    try { store.setDraftPlan({ ...plan, live: JSON.parse(JSON.stringify(live)) }); } catch (e) { console.warn('[bloom] persist failed', e); }
    lastPersist = Date.now();
  }

  /* ---------- wake lock ---------- */
  async function lockScreen() {
    try {
      if (!wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        wake = await navigator.wakeLock.request('screen');
        wake.addEventListener?.('release', () => { wake = null; });
      }
    } catch {}
  }
  function unlockScreen() { try { wake?.release(); } catch {} wake = null; }

  /* ---------- transport ---------- */
  function play() {
    if (running || live.stage !== 'run') return;
    runStart = Date.now();
    running = true;
    lockScreen();
    try { fig?.play(); } catch {}
    syncPlayBtn();
    hideOverlay();
  }
  function pause(show = true) {
    if (!running) { if (show) showOverlay('paused'); return; }
    baseStepMs = stepMs(); baseActiveMs = activeMs();
    running = false;
    try { fig?.pause(); } catch {}
    hush();
    syncPlayBtn();
    persist();
    if (show) showOverlay('paused');
  }

  function goTo(i, carry = 0) {
    baseActiveMs = activeMs(); baseStepMs = carry;
    if (running) runStart = Date.now();
    cue = { beep: -1, half: false, min: false };
    if (i >= steps.length) return finish();
    live.idx = Math.max(0, i);
    renderStep();
    onEnterStep();
    persist();
  }

  /** Record what she did in step i (elapsed ms el; natural = timer ran out). */
  function record(i, el, natural) {
    const st = steps[i];
    if (st.type === 'timed') {
      const secs = Math.round(Math.min(el, dur(i) * 1000) / 1000);
      if (natural || secs >= Math.min(5, st.secs / 2)) live.log[i] = { secs, full: natural || secs >= dur(i) * 0.5 };
    } else if (st.type === 'amrap') {
      const a = live.amrap[i];
      if (a && (a.rounds || a.counts?.some(Boolean))) live.log[i] = { rounds: a.rounds, counts: [...a.counts] };
    }
  }

  function next() {
    if (live.stage !== 'run') return;
    record(live.idx, stepMs(), false);
    goTo(live.idx + 1);
  }
  function prev() {
    const i = live.idx, st = steps[i];
    if (TIMED.has(st.type) && st.type !== 'rest' && stepMs() > 3000) { // restart this step
      baseActiveMs = activeMs(); baseStepMs = 0;
      if (running) runStart = Date.now();
      cue = { beep: -1, half: false, min: false };
      updateTick();
      return;
    }
    let j = i - 1;
    while (j > 0 && steps[j].type === 'rest') j--;
    goTo(Math.max(0, j));
  }

  function finish() {
    baseActiveMs = activeMs();
    running = false;
    clearInterval(timer);
    unlockScreen();
    live.stage = 'summary';
    live.activeMs = baseActiveMs;
    live.endedAt = new Date().toISOString();
    sound('done');
    say(herName ? `Workout complete. Amazing work, ${herName}!` : 'Workout complete. Amazing work!');
    persist();
    renderSummary();
  }

  /* ---------- tick ---------- */
  function tick() {
    if (disposed || live.stage !== 'run' || !P) return;
    if (running && TIMED.has(steps[live.idx].type) && stepMs() >= dur(live.idx) * 1000) {
      // Advance through every step that expired (handles long backgrounding).
      let guard = 0;
      while (live.idx < steps.length && TIMED.has(steps[live.idx].type) && stepMs() >= dur(live.idx) * 1000 && guard++ < 1000) {
        const i = live.idx, over = stepMs() - dur(i) * 1000;
        record(i, dur(i) * 1000, true);
        baseActiveMs = activeMs(); baseStepMs = over; runStart = Date.now();
        live.idx = i + 1;
      }
      cue = { beep: -1, half: false, min: false };
      if (live.idx >= steps.length) return finish();
      renderStep();
      onEnterStep();
      persist();
    }
    cues();
    updateTick();
    if (running && Date.now() - lastPersist > 10000) persist();
  }

  function cues() {
    if (!running) return;
    const i = live.idx, st = steps[i];
    if (!TIMED.has(st.type)) return;
    const el = stepMs() / 1000, remain = dur(i) - el, sec = Math.ceil(remain);
    if (sec >= 1 && sec <= 3 && sec !== cue.beep && el > 0.6) { cue.beep = sec; sound('tick'); }
    if (st.sides && !cue.half && el >= dur(i) / 2) { cue.half = true; sound('soft'); say('Switch sides'); }
    if (st.type === 'amrap') {
      if (!cue.half && el >= dur(i) / 2 && dur(i) >= 240) { cue.half = true; say('Halfway there. Keep it steady.'); }
      if (!cue.min && remain <= 60 && dur(i) > 90) { cue.min = true; say('One minute left. Finish strong!'); }
    }
  }

  /** Sounds + voice when a step begins. */
  function onEnterStep() {
    const i = live.idx, st = steps[i];
    const nextWork = steps.slice(i + 1).find(s => WORK.has(s.type));
    if (st.type === 'rest') sound(st.short ? 'soft' : 'rest');
    else if (st.type === 'intro') sound('soft');
    else sound('go');
    let text = '';
    switch (st.type) {
      case 'intro': {
        const hiitLead = st.block.minutes ? `${st.label}, ${st.block.minutes} minutes` : st.label;
        const lead = { warmup: 'Let’s warm up', strength: 'Strength time', cooldown: 'Cool-down. Lovely work', hiit: i > 0 ? `Catch your breath. Then ${hiitLead}` : hiitLead }[st.kind] || st.label;
        text = `${lead}. First up: ${exName(st.exId)}.`;
        break;
      }
      case 'rest':
        if (st.short) text = `Next: ${exName(st.exId)}`;
        else if (st.quick) text = st.secs >= 10 && nextWork && nextWork.exId !== steps[i - 1]?.exId ? `Rest. Next, ${exName(nextWork.exId)}` : 'Rest';
        else if (nextWork?.type === 'reps' && nextWork.exId === steps[i - 1]?.exId) text = `Nice set. Rest up — set ${nextWork.set} of ${nextWork.sets} is next.`;
        else text = nextWork ? `Rest. Next up: ${exName(nextWork.exId)}` : 'Rest';
        break;
      case 'reps':
        text = st.set === 1 ? `${exName(st.exId)}. ${st.sets} sets of ${st.reps}${st.perSide ? ' each side' : ''}.` : `Set ${st.set} of ${st.sets}.`;
        break;
      case 'timed':
        if (st.emom) text = st.workSecs ? `Minute ${st.minute}. ${exName(st.exId)}, ${st.workSecs} seconds.` : `Minute ${st.minute}. ${st.reps || ''} ${exName(st.exId)}.`;
        else if (st.work) text = steps[i - 1]?.type === 'rest' ? 'Go!' : `${exName(st.exId)}. Go!`;
        else if (st.hold) text = `${exName(st.exId)}. Hold for ${st.secs} seconds.`;
        else text = steps[i - 1]?.short || steps[i - 1]?.type === 'intro' ? 'Go!' : `${exName(st.exId)}. ${fmtSpoken(st.secs)}.`;
        break;
      case 'amrap':
        text = `As many rounds as you can in ${Math.round(st.secs / 60)} minutes. Go!`;
        break;
    }
    say(text);
  }

  /* ---------- rendering ---------- */
  function mountShell() {
    const segs = [];
    steps.forEach(s => {
      const last = segs[segs.length - 1];
      if (last && last.bi === s.bi) last.est += s.est; else segs.push({ bi: s.bi, kind: s.kind, start: cum[s.i], est: s.est });
    });
    root.innerHTML = `
      <div class="player" data-type="">
        <div class="p-glow" aria-hidden="true"></div>
        <header class="p-top">
          <button type="button" class="p-iconbtn" data-act="exit" aria-label="End or pause workout">${icon('close')}</button>
          <div class="p-where"><span class="p-block"></span><span class="p-pos"></span></div>
          <div class="p-clock" aria-label="Time elapsed">0:00</div>
        </header>
        <div class="p-bar" aria-hidden="true">
          ${segs.map(s => `<span class="p-seg" style="flex:${Math.max(1, s.est)};--sc:var(--kind-${esc(s.kind)})" data-start="${s.start}" data-est="${s.est}"><i></i></span>`).join('')}
        </div>
        <div class="p-stage">
          <div class="p-fig fig"></div>
          <div class="p-tag"></div>
        </div>
        <div class="p-body"></div>
        <div class="p-next"></div>
        <footer class="p-ctrl">
          <button type="button" class="p-iconbtn" data-act="prev" aria-label="Back">${icon('prev')}</button>
          <button type="button" class="p-play" data-act="toggle" aria-label="Pause">${icon('pause')}</button>
          <button type="button" class="p-iconbtn" data-act="next" aria-label="Skip">${icon('next')}</button>
        </footer>
        <div class="p-overlay" hidden></div>
      </div>`;
    const el = root.querySelector('.player');
    P = {
      el, block: el.querySelector('.p-block'), pos: el.querySelector('.p-pos'), clock: el.querySelector('.p-clock'),
      segs: [...el.querySelectorAll('.p-seg')], fig: el.querySelector('.p-fig'), tag: el.querySelector('.p-tag'),
      body: el.querySelector('.p-body'), next: el.querySelector('.p-next'), play: el.querySelector('.p-play'),
      overlay: el.querySelector('.p-overlay'),
    };
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
  }

  function showFigure(exId) {
    if (!P) return;
    if (figEx === exId && fig) return;
    try { fig?.destroy(); } catch {}
    fig = null; figEx = exId;
    P.fig.innerHTML = '';
    if (!exId) return;
    const ex = getExercise(exId);
    try {
      fig = (want3D() ? createHybridFigure : createFigure)(P.fig, exId, { primary: ex?.primary || [], secondary: ex?.secondary || [], showMuscles: true, autoplay: running });
      if (!running) fig.pause?.();
    } catch (e) {
      console.warn('[bloom] figure failed', e);
      P.fig.innerHTML = `<div class="fig-ph"><span>${esc((ex?.name || '?').slice(0, 1))}</span></div>`;
    }
  }

  function nextWorkAfter(i) { return steps.slice(i + 1).find(s => WORK.has(s.type)); }
  function stepLabel(s) {
    if (!s) return '';
    const name = `<b>${esc(exName(s.exId))}</b>`;
    if (s.type === 'reps') return `${name}<span>set ${s.set} of ${s.sets}</span>`;
    if (s.type === 'amrap') return `<b>${esc(s.label)}</b><span>${Math.round(s.secs / 60)} min</span>`;
    if (s.emom) return `${name}<span>${s.workSecs ? fmtDur(s.workSecs) : `${s.reps ?? ''} reps`}</span>`;
    return `${name}<span>${fmtDur(s.secs)}</span>`;
  }

  function currentWeight(st) {
    const v = live.weights[st.exId];
    if (v != null) return v;
    const lw = store.lastWeight(st.exId);
    return lw ?? st.item?.weight ?? null;
  }

  function renderStep() {
    if (!P) return;
    const i = live.idx, st = steps[i];
    const ex = getExercise(st.exId);
    P.el.dataset.type = st.type;
    P.el.dataset.kind = st.kind;
    P.el.style.setProperty('--k', st.type === 'rest' ? 'var(--rest)' : `var(--kind-${st.kind})`);
    P.block.textContent = st.label;
    P.pos.textContent = st.type === 'rest' ? (st.short ? 'Get ready' : 'Rest') : (st.pos || '');
    P.tag.innerHTML = '';
    P.next.innerHTML = '';

    const nw = nextWorkAfter(i);
    let body = '';
    switch (st.type) {
      case 'intro': {
        const b = st.block;
        body = `
          <p class="p-kicker">${icon(KIND[st.kind]?.icon || 'sparkle')} ${i === 0 ? 'Here we go' : 'Up next'}</p>
          <h1 class="p-title">${esc(b.title || st.label)}</h1>
          <p class="p-sub">${esc(blockInfo(b))}</p>
          <ol class="p-list">${b.items.map(it => `<li><span>${esc(exName(it.exId))}</span><em>${esc(doseText(it, b))}</em></li>`).join('')}</ol>
          <div class="p-introbar">
            <span class="p-timer mid" data-timer>${fmtClock(dur(i))}</span>
            <button type="button" class="btn btn-primary" data-act="next">Start now ${icon('arrow')}</button>
          </div>`;
        showFigure(st.exId);
        break;
      }
      case 'timed': {
        let dose = fmtDur(st.secs);
        if (st.emom) dose = `${st.workSecs ? fmtDur(st.workSecs) + ' work' : `${st.reps ?? ''} reps`}${st.perSide ? ' each side' : ''} · rest the remainder`;
        else if (st.hold) dose = `Set ${st.set} of ${st.sets} · hold${st.perSide ? ' each side' : ''}`;
        else if (st.sides) dose = `${fmtDur(st.secs)} · switch sides halfway`;
        else if (st.work) dose = st.block?.format === 'tabata' ? `${fmtDur(st.secs)} · all-out effort` : `${fmtDur(st.secs)} · strong, steady work`;
        body = `
          <h1 class="p-title">${esc(exName(st.exId))}</h1>
          <p class="p-dose">${esc(dose)}</p>
          <div class="p-timer big" data-timer>${fmtClock(dur(i))}</div>
          <div class="p-stepbar"><i data-stepbar></i></div>`;
        showFigure(st.exId);
        break;
      }
      case 'reps': {
        const reps = live.reps[i] ?? st.reps ?? 10;
        const loaded = isLoaded(ex);
        const w = currentWeight(st);
        const sugg = st.item?.weight;
        body = `
          <h1 class="p-title">${esc(exName(st.exId))}</h1>
          <p class="p-dose">Set ${st.set} of ${st.sets}${st.perSide ? ' · each side' : ''}</p>
          <div class="p-steppers">
            <div class="pstep">
              <button type="button" class="pstep-btn" data-act="reps-" aria-label="One rep fewer">${icon('minus')}</button>
              <div class="pstep-val"><b data-reps>${reps}</b><span>reps</span></div>
              <button type="button" class="pstep-btn" data-act="reps+" aria-label="One rep more">${icon('plus')}</button>
            </div>
            ${loaded ? `
            <div class="pstep">
              <button type="button" class="pstep-btn" data-act="w-" aria-label="Lighter">${icon('minus')}</button>
              <label class="pstep-val"><input class="pstep-input" data-weight inputmode="decimal" enterkeyhint="done" value="${w == null ? '' : fmtWeight(w)}" placeholder="–" aria-label="Weight in ${units}"><span>${units}</span></label>
              <button type="button" class="pstep-btn" data-act="w+" aria-label="Heavier">${icon('plus')}</button>
            </div>` : `<div class="pstep pstep-bw">${icon('body')}<span>Bodyweight</span></div>`}
          </div>
          ${loaded && sugg && sugg !== w ? `<button type="button" class="p-suggest" data-act="sugg">Suggested today: ${fmtWeight(sugg)} ${units}</button>` : ''}
          <button type="button" class="btn btn-primary btn-lg btn-block p-done" data-act="done">${icon('check')} Set done</button>`;
        showFigure(st.exId);
        break;
      }
      case 'rest': {
        body = `
          <p class="p-kicker">${st.short ? 'Get ready' : 'Breathe'}</p>
          <div class="p-timer big" data-timer>${fmtClock(dur(i))}</div>
          <div class="p-stepbar"><i data-stepbar></i></div>
          ${st.short || st.quick ? '' : `
          <div class="p-restbtns">
            <button type="button" class="btn btn-secondary" data-act="add15">${icon('plus')} 15s</button>
            <button type="button" class="btn btn-secondary" data-act="next">Skip rest ${icon('next')}</button>
          </div>`}`;
        showFigure(nw?.exId || st.exId);
        P.tag.innerHTML = nw ? `<span class="p-tag-pill">Up next</span><span class="p-tag-name">${stepLabel(nw)}</span>` : '';
        break;
      }
      case 'amrap': {
        const a = (live.amrap[i] ||= { rounds: 0, pos: 0, counts: st.items.map(() => 0) });
        const cur = st.items[a.pos] || st.items[0];
        body = `
          <div class="p-amrap">
            <div class="p-timer mid" data-timer>${fmtClock(dur(i))}</div>
            <div class="pstep rounds">
              <button type="button" class="pstep-btn" data-act="r-" aria-label="One round fewer">${icon('minus')}</button>
              <div class="pstep-val"><b data-rounds>${a.rounds}</b><span>rounds</span></div>
              <button type="button" class="pstep-btn" data-act="r+" aria-label="One round more">${icon('plus')}</button>
            </div>
          </div>
          <h1 class="p-title">${esc(exName(cur.exId))}</h1>
          <p class="p-dose">${esc(doseText(cur, st.block || { kind: 'hiit', format: 'amrap' }))}</p>
          <ol class="p-circuit">${st.items.map((it, k) => `<li class="${k === a.pos ? 'on' : ''}"><span>${esc(exName(it.exId))}</span><em>${esc(it.reps ?? '')}</em></li>`).join('')}</ol>
          <button type="button" class="btn btn-primary btn-lg btn-block" data-act="move">Next move ${icon('arrow')}</button>`;
        showFigure(cur.exId);
        break;
      }
    }
    P.body.innerHTML = body;
    if (st.type !== 'rest' && st.type !== 'intro') {
      P.next.innerHTML = nw ? `<span class="p-next-k">Next</span><span class="p-next-n">${stepLabel(nw)}</span>` : `<span class="p-next-k">Last one</span><span class="p-next-n">Finish strong — you’ve got this.</span>`;
    }
    syncPlayBtn();
    updateTick();
  }

  function updateTick() {
    if (!P || live.stage !== 'run') return;
    const i = live.idx, st = steps[i];
    const el = stepMs() / 1000;
    P.clock.textContent = fmtElapsed(activeMs());
    const t = P.body.querySelector('[data-timer]');
    if (t && TIMED.has(st.type)) {
      const remain = dur(i) - el;
      t.textContent = fmtClock(remain);
      t.classList.toggle('last3', remain <= 3.05 && remain > 0);
    }
    const bar = P.body.querySelector('[data-stepbar]');
    if (bar) bar.style.transform = `scaleX(${Math.min(1, el / Math.max(1, dur(i)))})`;
    const done = cum[i] + Math.min(el, st.est);
    for (const s of P.segs) {
      const start = +s.dataset.start, est = +s.dataset.est;
      s.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (done - start) / est))})`;
    }
  }

  function syncPlayBtn() {
    if (!P) return;
    P.play.innerHTML = icon(running ? 'pause' : 'play');
    P.play.setAttribute('aria-label', running ? 'Pause' : 'Resume');
    P.el.classList.toggle('is-paused', !running);
  }

  /* ---------- overlay (ready / resume / paused) ---------- */
  function showOverlay(mode) {
    if (!P) return;
    const doneCount = Object.keys(live.log).length;
    const copy = {
      ready: { t: 'Ready when you are', s: `${plural(new Set(steps.filter(s => WORK.has(s.type)).flatMap(s => s.items ? s.items.map(it => it.exId) : [s.exId])).size, 'move')} · about ${Math.round(totalEst / 60)} min. Turn your sound up for cues.`, b: 'Let’s go' },
      resume: { t: 'Welcome back', s: 'Your workout is right where you left it.', b: 'Resume' },
      paused: { t: 'Paused', s: doneCount ? `${fmtElapsed(activeMs())} in — take your time.` : 'Take a breath. Ready when you are.', b: 'Resume' },
    }[mode];
    P.overlay.innerHTML = `
      <div class="p-ov-card">
        <div class="p-ov-ico">${icon(mode === 'paused' ? 'pause' : 'today')}</div>
        <h2 class="p-ov-title">${copy.t}</h2>
        <p class="p-ov-sub">${esc(copy.s)}</p>
        <button type="button" class="btn btn-primary btn-lg btn-block" data-act="resume">${icon('play')} ${copy.b}</button>
        ${mode === 'ready' ? '' : '<button type="button" class="btn btn-ghost btn-block" data-act="exit">End workout</button>'}
      </div>`;
    P.overlay.hidden = false;
    requestAnimationFrame(() => P?.overlay.classList.add('open'));
  }
  function hideOverlay() {
    if (!P) return;
    P.overlay.classList.remove('open');
    P.overlay.hidden = true;
  }

  async function exitFlow() {
    const wasRunning = running;
    pause(false);
    record(live.idx, stepMs(), false); // count the step she's in the middle of
    const did = Object.keys(live.log).length > 0;
    let choice = null;
    await new Promise(resolve => sheet({
      title: 'Done for now?',
      html: `
        <p class="sheet-text">${did ? 'Every bit counts. Save what you did, or come back to it later.' : 'No pressure — you can come back to this one any time.'}</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-primary btn-lg btn-block" data-c="keep">${icon('play')} Keep going</button>
          ${did ? `<button type="button" class="btn btn-secondary btn-lg btn-block" data-c="finish">${icon('check')} Finish &amp; save</button>` : ''}
          <button type="button" class="btn btn-secondary btn-lg btn-block" data-c="later">${icon('clock')} Save for later</button>
          <button type="button" class="btn btn-ghost btn-block danger-text" data-c="discard">Discard this workout</button>
        </div>`,
      onMount(b, close) { b.querySelectorAll('[data-c]').forEach(x => x.addEventListener('click', () => { choice = x.dataset.c; close(); })); },
      onClose: resolve,
    }));
    if (disposed) return;
    if (choice === 'keep' || (choice === null && wasRunning)) { unlockAudio(); play(); return; }
    if (choice === 'finish') return finish();
    if (choice === 'later') { persist(); location.hash = '#/today'; return; }
    if (choice === 'discard') {
      const ok = await confirmSheet({ title: 'Discard this workout?', body: 'Nothing from this session will be saved.', confirm: 'Discard', cancel: 'Keep it', danger: true });
      if (ok) {
        saved = true; // stop persisting
        const { live: _drop, ...rest } = store.getDraftPlan() || plan;
        try { store.setDraftPlan(rest); } catch {}
        location.hash = '#/plan';
        return;
      }
    }
    showOverlay('paused');
  }

  /* ---------- input ---------- */
  function stepWeight(st, dir) {
    let w = currentWeight(st);
    if (w == null) w = dir > 0 ? (units === 'kg' ? 4 : 10) : 0;
    else {
      const inc = units === 'kg' ? (w < 8 ? 1 : 2.5) : (w < 15 ? 2.5 : 5);
      w = Math.max(0, Math.round((w + dir * inc) * 10) / 10);
    }
    live.weights[st.exId] = w || null;
    const input = P.body.querySelector('[data-weight]');
    if (input) input.value = w ? fmtWeight(w) : '';
  }

  function onClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    const i = live.idx, st = steps[i];
    switch (act) {
      case 'toggle': unlockAudio(); running ? pause() : play(); break;
      case 'resume': unlockAudio(); play(); if (!prior && !live.started) { live.started = true; onEnterStep(); } break;
      case 'exit': hideOverlay(); exitFlow(); break;
      case 'next': unlockAudio(); next(); if (!running) play(); break;
      case 'prev': prev(); break;
      case 'add15': live.extra[i] = (live.extra[i] || 0) + 15; cue.beep = -1; updateTick(); persist(); break;
      case 'reps-':
      case 'reps+': {
        const v = Math.max(0, (live.reps[i] ?? st.reps ?? 10) + (act === 'reps+' ? 1 : -1));
        live.reps[i] = v;
        P.body.querySelector('[data-reps]').textContent = v;
        break;
      }
      case 'w-': stepWeight(st, -1); break;
      case 'w+': stepWeight(st, 1); break;
      case 'sugg': live.weights[st.exId] = st.item.weight; P.body.querySelector('[data-weight]').value = fmtWeight(st.item.weight); btn.remove(); break;
      case 'done': {
        const reps = live.reps[i] ?? st.reps ?? 10;
        const loaded = isLoaded(getExercise(st.exId));
        const w = loaded ? currentWeight(st) : null;
        if (loaded && w != null) live.weights[st.exId] = w;
        live.log[i] = { reps, weight: w ?? null, target: st.reps ?? null, at: new Date().toISOString() };
        if (!running) play();
        goTo(i + 1);
        break;
      }
      case 'move': {
        const a = live.amrap[i];
        a.counts[a.pos] = (a.counts[a.pos] || 0) + 1;
        a.pos += 1;
        if (a.pos >= st.items.length) {
          a.pos = 0; a.rounds += 1;
          sound('soft');
          say(`${a.rounds} ${a.rounds === 1 ? 'round' : 'rounds'} done!`);
        } else say(exName(st.items[a.pos].exId));
        renderStep();
        persist();
        break;
      }
      case 'r-':
      case 'r+': {
        const a = live.amrap[i];
        a.rounds = Math.max(0, a.rounds + (act === 'r+' ? 1 : -1));
        P.body.querySelector('[data-rounds]').textContent = a.rounds;
        break;
      }
    }
  }
  function onChange(e) {
    if (!e.target.matches('[data-weight]')) return;
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    live.weights[steps[live.idx].exId] = Number.isFinite(v) && v > 0 ? v : null;
  }
  function onKey(e) {
    if (live.stage !== 'run' || e.target.closest?.('input,textarea')) return;
    if (e.key === ' ') { e.preventDefault(); running ? pause() : play(); }
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
  }
  function onVis() {
    if (document.visibilityState === 'hidden') persist();
    else { if (running) lockScreen(); tick(); }
  }
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);
  addEventListener('pagehide', persist);

  /* ---------------------------------------------------------- summary */

  function collect() {
    const map = new Map(), order = [];
    const get = (exId, block) => {
      const k = `${exId}|${block}`;
      if (!map.has(k)) { const e = { exId, block }; map.set(k, e); order.push(e); }
      return map.get(k);
    };
    let rounds = 0;
    steps.forEach((st, i) => {
      const rec = live.log[i];
      if (!rec) return;
      if (st.type === 'reps') {
        const set = { reps: rec.reps, weight: rec.weight ?? null };
        if (rec.target != null) set.target = rec.target;
        (get(st.exId, st.kind).sets ||= []).push(set);
      }
      else if (st.type === 'timed') {
        const e = get(st.exId, st.kind);
        if (st.emom) { if (rec.full) (e.sets ||= []).push({ reps: st.reps ?? null, weight: null }); e.secs = (e.secs || 0) + rec.secs; }
        else e.secs = (e.secs || 0) + rec.secs;
      } else if (st.type === 'amrap') {
        rounds += rec.rounds || 0;
        st.items.forEach((it, k) => {
          const n = rec.counts?.[k] || 0;
          if (n) { const e = get(it.exId, 'hiit'); (e.sets ||= []).push(...Array.from({ length: n }, () => ({ reps: it.reps ?? null, weight: null }))); }
        });
      }
    });
    return { exercises: order, rounds };
  }

  function renderSummary() {
    if (fig) { try { fig.destroy(); } catch {} fig = null; figEx = null; }
    P = null;
    const { exercises, rounds } = collect();
    const minutes = Math.max(1, Math.round((live.activeMs || 0) / 60000));
    const sets = exercises.filter(e => e.block === 'strength').reduce((n, e) => n + (e.sets?.length || 0), 0);
    const volume = exercises.reduce((v, e) => v + (e.sets || []).reduce((a, s) => a + (s.weight > 0 ? s.weight * (s.reps || 0) : 0), 0), 0);
    const uniq = [...new Set(exercises.map(e => e.exId))];
    const main = uniq.filter(id => exercises.some(e => e.exId === id && (e.block === 'strength' || e.block === 'hiit')));
    const extra = uniq.filter(id => !main.includes(id));
    const affs = AFFIRMATIONS?.length ? AFFIRMATIONS : ['Strong looks good on you.'];
    const aff = affs[(live.aff || 0) % affs.length];
    const RPE = ['Easy', 'Comfortable', 'Solid', 'Tough', 'All out'];

    const rateRow = id => {
      const r = store.getRating(id);
      return `
        <li class="rate-row" data-id="${esc(id)}">
          <span class="fig fig-mini" data-fig="${esc(id)}"></span>
          <span class="rate-name">${esc(exName(id))}</span>
          <span class="rate-btns" role="group" aria-label="Rate ${esc(exName(id))}">
            <button type="button" class="rate-btn nope" data-v="-1" aria-pressed="${r === -1}" aria-label="Not for me">${icon('nope')}</button>
            <button type="button" class="rate-btn like" data-v="1" aria-pressed="${r === 1}" aria-label="Like">${icon('smile')}</button>
            <button type="button" class="rate-btn love" data-v="2" aria-pressed="${r === 2}" aria-label="Love">${icon(r === 2 ? 'heartFill' : 'heart')}</button>
          </span>
        </li>`;
    };

    root.innerHTML = `
      <div class="summary">
        <header class="sum-hero">
          <div class="sum-badge">${icon('trophy')}</div>
          <p class="eyebrow">Workout complete</p>
          <h1 class="lt">${herName ? `You did it, <span class="grad-text">${esc(herName)}</span>!` : 'You did it!'}</h1>
          <p class="sum-aff">“${esc(aff)}”</p>
        </header>
        <div class="stat-grid">
          <div class="stat"><b>${minutes}</b><span>${minutes === 1 ? 'minute' : 'minutes'}</span></div>
          <div class="stat"><b>${uniq.length}</b><span>${uniq.length === 1 ? 'move' : 'moves'}</span></div>
          ${sets ? `<div class="stat"><b>${sets}</b><span>strength sets</span></div>` : ''}
          ${volume ? `<div class="stat"><b>${fmtNum(volume)}</b><span>${units} lifted</span></div>` : ''}
          ${rounds ? `<div class="stat"><b>${rounds}</b><span>${rounds === 1 ? 'round' : 'rounds'}</span></div>` : ''}
        </div>

        ${uniq.length ? `
        <section class="sum-sec">
          <h2 class="sec-title">How did the moves feel?</h2>
          <p class="muted small">Your ratings teach Bloom what to bring back — and what to quietly retire.</p>
          <ul class="rate-list">${(main.length ? main : extra).map(rateRow).join('')}</ul>
          ${main.length && extra.length ? `
            <details class="more-rate">
              <summary>${icon('down')} Warm-up &amp; cool-down moves (${extra.length})</summary>
              <ul class="rate-list">${extra.map(rateRow).join('')}</ul>
            </details>` : ''}
        </section>` : ''}

        <section class="sum-sec">
          <h2 class="sec-title">How hard was it overall?</h2>
          <div class="rpe" role="radiogroup" aria-label="How hard it felt">
            ${RPE.map((l, k) => `<button type="button" class="rpe-btn" role="radio" data-rpe="${k + 1}" aria-checked="${live.rpe === k + 1}"><b>${k + 1}</b><span>${l}</span></button>`).join('')}
          </div>
        </section>

        <section class="sum-sec">
          <h2 class="sec-title">Anything to remember?</h2>
          <textarea class="note" rows="3" maxlength="500" placeholder="New PR on squats, knee felt great, loved the playlist…">${esc(live.note || '')}</textarea>
        </section>

        <div class="sum-actions">
          <button type="button" class="btn btn-primary btn-lg btn-block" data-save>${icon('check')} Save workout</button>
          <button type="button" class="btn btn-ghost btn-block" data-discard>Don’t save</button>
        </div>
      </div>`;

    const figs = [...root.querySelectorAll('[data-fig]')].map(box => mountFigure(box, box.dataset.fig, { speed: 1 }));
    summaryFigs = figs;

    root.querySelectorAll('.rate-row').forEach(row => {
      row.addEventListener('click', e => {
        const b = e.target.closest('.rate-btn');
        if (!b) return;
        const id = row.dataset.id, v = +b.dataset.v;
        const cur = store.getRating(id);
        const nv = cur === v ? null : v;
        try { store.setRating(id, nv); } catch (err) { console.warn(err); }
        row.querySelectorAll('.rate-btn').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v === nv)));
        row.querySelector('.love').innerHTML = icon(nv === 2 ? 'heartFill' : 'heart');
        if (nv === 2) toast('Noted — more of this one', { icon: 'heartFill' });
        else if (nv === -1) toast('Got it. Bloom won’t pick it for you');
      });
    });
    root.querySelectorAll('.rpe-btn').forEach(b => b.addEventListener('click', () => {
      live.rpe = +b.dataset.rpe;
      root.querySelectorAll('.rpe-btn').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      persist();
    }));
    const note = root.querySelector('.note');
    note.addEventListener('input', () => { live.note = note.value; });
    note.addEventListener('blur', persist);

    root.querySelector('[data-save]').addEventListener('click', () => {
      live.note = note.value.trim();
      const hiitFormats = [...new Set((plan.blocks || []).filter(b => b.kind === 'hiit').map(b => b.format).filter(Boolean))];
      const entry = {
        date: live.endedAt || new Date().toISOString(),
        startedAt: live.startedAt,
        minutes,
        plannedMinutes: plan.estMinutes ?? plan.params?.minutes ?? null,
        planId: plan.id,
        strengthAreas: plan.params?.strengthAreas || [],
        hiitAreas: plan.params?.hiitAreas || [],
        hiitFormat: hiitFormats.join('+') || plan.params?.hiitFormat || null,
        exercises,
      };
      if (rounds) entry.rounds = rounds;
      if (live.rpe) entry.rpe = live.rpe;
      if (live.note) entry.note = live.note;
      // Log every completed strength set (with the time it was done) *before* addWorkout,
      // so the store doesn't copy the same sets into the weight log twice.
      steps.forEach((st, i) => {
        const rec = live.log[i];
        if (st.type !== 'reps' || !rec) return;
        try { store.logSet?.(st.exId, { weight: rec.weight ?? null, reps: rec.reps, target: rec.target ?? undefined, date: rec.at || entry.date }); }
        catch (err) { console.warn(err); }
      });
      let savedEntry = null;
      try { savedEntry = store.addWorkout(entry); } catch (err) { console.error(err); }
      if (!savedEntry) { toast('Couldn’t save — please try again'); return; }
      saved = true;
      try { store.setDraftPlan(null); } catch {}
      root.querySelector('.sum-actions').innerHTML = `
        <div class="saved-note">${icon('check')}<span>Saved to your journal</span></div>
        <a class="btn btn-primary btn-lg btn-block" href="#/progress">${icon('progress')} See your progress</a>
        <a class="btn btn-secondary btn-block" href="#/today">Back to Today</a>`;
      root.querySelectorAll('.rate-btn, .rpe-btn, .note').forEach(x => { if (x.matches('.note')) x.readOnly = true; });
      toast('Workout saved. Proud of you!', { icon: 'heartFill' });
    });

    root.querySelector('[data-discard]').addEventListener('click', async () => {
      const ok = await confirmSheet({ title: 'Skip saving?', body: 'This workout won’t appear in your progress.', confirm: 'Don’t save', cancel: 'Go back', danger: true });
      if (!ok) return;
      saved = true;
      const { live: _drop, ...rest } = plan;
      try { store.setDraftPlan(rest); } catch {}
      location.hash = '#/today';
    });

    window.scrollTo(0, 0);
    if (!live.celebrated) {
      live.celebrated = true;
      persist();
      setTimeout(() => {
        const r = root.querySelector('.sum-badge')?.getBoundingClientRect();
        confetti(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {});
      }, reduceMotion() ? 0 : 250);
    }
  }
  let summaryFigs = [];

  /* ---------------------------------------------------------- boot */

  if (live.stage === 'summary') {
    renderSummary();
  } else {
    mountShell();
    renderStep();
    timer = setInterval(tick, 200);
    if (prior) showOverlay('resume');
    else if (audioReady()) { live.started = true; play(); onEnterStep(); persist(); }
    else showOverlay('ready');
  }

  return () => {
    disposed = true;
    if (!saved && live.stage === 'run') { pause(false); persist(); }
    clearInterval(timer);
    unlockScreen();
    hush();
    try { fig?.destroy(); } catch {}
    summaryFigs.forEach(f => f.destroy());
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    removeEventListener('pagehide', persist);
  };
}

function fmtSpoken(secs) {
  if (secs < 60) return `${secs} seconds`;
  const m = Math.floor(secs / 60), s = secs % 60;
  return s ? `${m} minute${m > 1 ? 's' : ''} ${s}` : `${m} minute${m > 1 ? 's' : ''}`;
}

function emptyState(root) {
  root.innerHTML = `
    <div class="empty empty-full">
      <div class="empty-art">${icon('play')}</div>
      <h1 class="h2">Nothing to play yet</h1>
      <p class="muted">Build a workout first — it only takes a tap.</p>
      <a class="btn btn-primary btn-lg" href="#/today">${icon('sparkle')} Build a workout</a>
    </div>`;
}
