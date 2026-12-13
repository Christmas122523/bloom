// Settings (App design): profile, training defaults, equipment, player, backup.
import * as store from '../store.js';
import {
  esc, icon, toast, confirmSheet, EQUIPMENT, LEVELS, switchHTML, paintRange, goBack,
} from '../ui.js';

function discoveryCopy(v) {
  if (v < 0.2) return 'Mostly favourites — the moves you already know and love.';
  if (v < 0.45) return 'Comfort first, with the odd new idea sprinkled in.';
  if (v < 0.7) return 'A healthy mix of favourites and fresh ideas.';
  if (v < 0.9) return 'Plenty of new moves to explore each week.';
  return 'Surprise me! Lots of moves you’ve never tried.';
}

export function render(root) {
  let s = store.getSettings();
  const set = patch => { store.setSettings(patch); s = store.getSettings(); };

  const seg = (key, options, value) => `
    <div class="seg" role="radiogroup" data-seg="${key}">
      ${options.map(([v, l]) => `<button type="button" role="radio" data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}" aria-checked="${String(v) === String(value)}">${esc(l)}</button>`).join('')}
    </div>`;
  const stepper = (key, value, unit) => `
    <div class="stepper" data-stepper="${key}">
      <button type="button" class="btn-icon" data-d="-1" aria-label="Less">${icon('minus')}</button>
      <span class="stepper-val"><b>${value}</b>${unit ? `<span>${unit}</span>` : ''}</span>
      <button type="button" class="btn-icon" data-d="1" aria-label="More">${icon('plus')}</button>
    </div>`;

  root.innerHTML = `
    <div class="topbar"><button type="button" class="btn-icon" data-back aria-label="Back">${icon('back')}</button><span></span></div>
    <header class="page-head"><h1 class="lt">Settings</h1><p class="lede">Make Bloom feel like yours.</p></header>

    <h2 class="group-label">You</h2>
    <div class="group">
      <label class="row">
        <span class="row-ico" style="--c: var(--accent)">${icon('user')}</span>
        <span class="row-text"><span class="row-title">Your name</span></span>
        <input class="row-input" data-name type="text" maxlength="30" autocomplete="given-name" placeholder="Add your name" value="${esc(s.name || '')}">
      </label>
      <div class="row row-col">
        <span class="row-text"><span class="row-title">Experience</span><span class="row-sub">Sets the starting difficulty and volume.</span></span>
        ${seg('level', Object.entries(LEVELS), s.level)}
      </div>
    </div>

    <h2 class="group-label">Training</h2>
    <div class="group">
      <div class="row">
        <span class="row-ico" style="--c: var(--good)">${icon('calendar')}</span>
        <span class="row-text"><span class="row-title">Weekly goal</span><span class="row-sub">Workouts a week</span></span>
        ${stepper('weeklyGoal', s.weeklyGoal, '')}
      </div>
      <div class="row">
        <span class="row-ico" style="--c: var(--accent-2)">${icon('clock')}</span>
        <span class="row-text"><span class="row-title">Default length</span><span class="row-sub">Today’s starting point</span></span>
        ${stepper('defaultMinutes', s.defaultMinutes, 'min')}
      </div>
      <div class="row row-tap">
        <span class="row-ico" style="--c: var(--kind-cooldown)">${icon('leaf')}</span>
        <span class="row-text"><span class="row-title">Cool-down by default</span></span>
        ${switchHTML(s.cooldown, 'data-k="cooldown" aria-label="Cool-down by default"')}
      </div>
      <div class="row row-tap">
        <span class="row-ico" style="--c: var(--area-pull)">${icon('body')}</span>
        <span class="row-text"><span class="row-title">Low impact</span><span class="row-sub">No jumping — quieter on joints and neighbours.</span></span>
        ${switchHTML(s.lowImpact, 'data-k="lowImpact" aria-label="Low impact mode"')}
      </div>
    </div>

    <h2 class="group-label">Your equipment</h2>
    <div class="equip-grid" role="group" aria-label="Equipment you own">
      ${EQUIPMENT.map(e => `<button type="button" class="equip tap" data-eq="${e.id}" aria-pressed="${(s.equipment || []).includes(e.id)}">${icon(e.id)}<span>${esc(e.name)}</span><i class="equip-check">${icon('check')}</i></button>`).join('')}
    </div>
    <p class="group-foot">Bodyweight moves are always included.</p>

    <h2 class="group-label">Discovery</h2>
    <div class="group">
      <div class="row row-col">
        <div class="disc-ends"><span>${icon('heart')} Comfort</span><span>Adventure ${icon('sparkle')}</span></div>
        <input class="range" data-discovery type="range" min="0" max="1" step="0.05" value="${s.discovery ?? 0.5}" aria-label="Comfort to adventure">
        <p class="row-sub disc-copy">${esc(discoveryCopy(s.discovery ?? 0.5))}</p>
      </div>
    </div>

    <h2 class="group-label">During workouts</h2>
    <div class="group">
      <div class="row">
        <span class="row-ico" style="--c: var(--accent-3)">${icon('dumbbell')}</span>
        <span class="row-text"><span class="row-title">Weight units</span></span>
        ${seg('units', [['lb', 'lb'], ['kg', 'kg']], s.units)}
      </div>
      <div class="row row-tap">
        <span class="row-ico" style="--c: var(--warn)">${icon('voice')}</span>
        <span class="row-text"><span class="row-title">Voice cues</span><span class="row-sub">“Next up: goblet squats”</span></span>
        ${switchHTML(s.voice, 'data-k="voice" aria-label="Voice cues"')}
      </div>
      <div class="row row-tap">
        <span class="row-ico" style="--c: var(--area-legs)">${icon('volume')}</span>
        <span class="row-text"><span class="row-title">Sounds</span><span class="row-sub">Beeps for 3-2-1 and changes</span></span>
        ${switchHTML(s.sounds, 'data-k="sounds" aria-label="Sounds"')}
      </div>
      <div class="row row-tap">
        <span class="row-ico" style="--c: var(--accent)">${icon('body')}</span>
        <span class="row-text"><span class="row-title">3D coach</span><span class="row-sub">Realistic 3D demos. Turn off to save battery.</span></span>
        ${switchHTML(s.figure3d !== false, 'data-k="figure3d" aria-label="3D coach"')}
      </div>
    </div>

    <h2 class="group-label">Your data</h2>
    <div class="group">
      <button type="button" class="row row-btn" data-export>
        <span class="row-ico" style="--c: var(--good)">${icon('download')}</span>
        <span class="row-text"><span class="row-title">Back up my data</span><span class="row-sub">Saves a file with all your workouts &amp; ratings.</span></span>
        ${icon('chevron', 'row-chev')}
      </button>
      <button type="button" class="row row-btn" data-import>
        <span class="row-ico" style="--c: var(--area-pull)">${icon('upload')}</span>
        <span class="row-text"><span class="row-title">Restore from backup</span><span class="row-sub">Pick a Bloom backup file.</span></span>
        ${icon('chevron', 'row-chev')}
      </button>
      <button type="button" class="row row-btn danger" data-reset>
        <span class="row-ico" style="--c: var(--bad)">${icon('trash')}</span>
        <span class="row-text"><span class="row-title">Start fresh</span><span class="row-sub">Erase everything on this phone.</span></span>
      </button>
    </div>
    <input type="file" accept="application/json,.json" data-file hidden>
    <p class="group-foot">Everything stays on this phone — nothing is uploaded anywhere.</p>

    <footer class="made-with">
      <span class="made-mark">${icon('today')}</span>
      <p>Bloom — made with love, just for you.</p>
    </footer>`;

  const $ = q => root.querySelector(q);

  $('[data-back]').addEventListener('click', () => goBack('#/today'));

  const nameInput = $('[data-name]');
  let nameTimer = 0;
  const saveName = () => { clearTimeout(nameTimer); nameTimer = 0; if (nameInput.value.trim() !== (s.name || '')) set({ name: nameInput.value.trim() }); };
  nameInput.addEventListener('input', () => { clearTimeout(nameTimer); nameTimer = setTimeout(saveName, 400); });
  nameInput.addEventListener('change', saveName);
  nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') nameInput.blur(); });

  root.querySelectorAll('[data-seg]').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const key = g.dataset.seg;
    const v = key === 'level' ? +b.dataset.v : b.dataset.v;
    set({ [key]: v });
    g.querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', String(x === b)); x.setAttribute('aria-checked', String(x === b)); });
  }));

  const LIMITS = { weeklyGoal: [1, 7, 1], defaultMinutes: [15, 75, 5] };
  root.querySelectorAll('[data-stepper]').forEach(st => st.addEventListener('click', e => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    const key = st.dataset.stepper;
    const [lo, hi, step] = LIMITS[key];
    const v = Math.min(hi, Math.max(lo, (+s[key] || lo) + +b.dataset.d * step));
    const patch = { [key]: v };
    // A new default length should show up on Today straight away.
    if (key === 'defaultMinutes' && s.lastChoice) patch.lastChoice = { ...s.lastChoice, minutes: v };
    set(patch);
    st.querySelector('b').textContent = v;
  }));

  root.querySelectorAll('.switch').forEach(sw => {
    sw.closest('.row').addEventListener('click', e => {
      e.preventDefault();
      const k = sw.dataset.k;
      const v = !s[k];
      const patch = { [k]: v };
      if (k === 'cooldown' && s.lastChoice) patch.lastChoice = { ...s.lastChoice, cooldown: v };
      set(patch);
      sw.setAttribute('aria-checked', String(v));
    });
  });

  root.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.eq;
    const cur = new Set(s.equipment || []);
    cur.has(id) ? cur.delete(id) : cur.add(id);
    const order = EQUIPMENT.map(e => e.id);
    set({ equipment: [...cur].sort((a, c) => order.indexOf(a) - order.indexOf(c)) });
    b.setAttribute('aria-pressed', String(cur.has(id)));
  }));

  const disc = $('[data-discovery]');
  paintRange(disc);
  disc.addEventListener('input', () => { paintRange(disc); $('.disc-copy').textContent = discoveryCopy(+disc.value); });
  disc.addEventListener('change', () => set({ discovery: +disc.value }));

  $('[data-export]').addEventListener('click', async () => {
    let text;
    try { text = store.exportJSON(); } catch (e) { console.error(e); toast('Couldn’t create a backup'); return; }
    const fname = `bloom-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = typeof File === 'function' ? new File([text], fname, { type: 'application/json' }) : null;
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (coarse && file && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Bloom backup' }); toast('Backup ready', { icon: 'check' }); return; }
      catch (e) { if (e?.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = fname;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Backup saved', { icon: 'check' });
  });

  const fileInput = $('[data-file]');
  $('[data-import]').addEventListener('click', () => { fileInput.value = ''; fileInput.click(); });
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    let text;
    try { text = await f.text(); JSON.parse(text); } catch { toast('That file doesn’t look like a Bloom backup'); return; }
    const ok = await confirmSheet({
      title: 'Restore this backup?',
      body: `Your current data will be replaced with <b>${esc(f.name)}</b>.`,
      confirm: 'Restore', cancel: 'Cancel',
    });
    if (!ok) return;
    let res;
    try { res = store.importJSON(text); } catch (e) { console.error(e); toast(e?.message || 'Couldn’t restore that file'); return; }
    toast(res?.workouts != null ? `Restored ${res.workouts} workout${res.workouts === 1 ? '' : 's'}` : 'Backup restored', { icon: 'check' });
    render(root);
  });

  $('[data-reset]').addEventListener('click', async () => {
    const ok = await confirmSheet({
      title: 'Erase everything?',
      body: 'Your workouts, ratings, weights and settings will be deleted from this phone. This can’t be undone — maybe back up first?',
      confirm: 'Erase everything', cancel: 'Keep my data', danger: true,
    });
    if (!ok) return;
    resetAll();
    toast('All fresh. Welcome to Bloom!');
    location.hash = '#/today';
  });

  return () => { if (nameTimer) saveName(); };
}

/** Prefer a store-provided reset; otherwise blank every top-level key through importJSON. */
function resetAll() {
  try {
    if (typeof store.resetAll === 'function') { store.resetAll(); return; }
    const cur = JSON.parse(store.exportJSON());
    const blank = {};
    for (const [k, v] of Object.entries(cur)) {
      if (Array.isArray(v)) blank[k] = [];
      else if (v && typeof v === 'object') blank[k] = {};
      else if (typeof v === 'number' || typeof v === 'string') blank[k] = v; // keep version markers
      else blank[k] = null;
    }
    store.importJSON(JSON.stringify(blank));
  } catch (e) { console.error(e); toast('Couldn’t erase — please try again'); }
}
