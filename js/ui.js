// Bloom UI kit (App design). Shared helpers for every view:
// escaping, icons, toasts, bottom sheets, formatting, lazy animation figures,
// audio + voice cues, confetti, navigation.
// Contract (ARCHITECTURE.md): esc(str); toast(msg); icon(name) → SVG string; sheet({ title, html, onMount }) → close fn
import { getExercise } from './data/exercises.js';
import { AREAS } from './data/muscles.js';
import { getSettings } from './store.js';

/* ------------------------------------------------------------------ basics */

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const reduceMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const plural = (n, word, words = word + 's') => `${n} ${n === 1 ? word : words}`;

/* ------------------------------------------------------------------- icons */
// 24×24, stroke = currentColor. Hand-drawn to stay crisp at 20–28px.

const gear = (() => {
  const n = 8, ro = 10, ri = 7.3, rad = d => d * Math.PI / 180;
  const pt = (r, a) => `${(12 + r * Math.cos(rad(a))).toFixed(2)} ${(12 + r * Math.sin(rad(a))).toFixed(2)}`;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = i * 360 / n;
    d += `${i ? 'L' : 'M'}${pt(ri, a - 14)}L${pt(ro, a - 8)}L${pt(ro, a + 8)}L${pt(ri, a + 14)}A${ri} ${ri} 0 0 1 ${pt(ri, a + 45 - 14)}`;
  }
  return `<path d="${d}Z"/><circle cx="12" cy="12" r="3"/>`;
})();

const heartD = 'M12 20.3s-7.6-4.6-9.3-9.4C1.5 7.5 3.8 4.2 7.2 4.2c2 0 3.6 1.1 4.8 2.9 1.2-1.8 2.8-2.9 4.8-2.9 3.4 0 5.7 3.3 4.5 6.7-1.7 4.8-9.3 9.4-9.3 9.4z';
const pinD = 'M18 20.5l-6-4.3-6 4.3V5.2A2.2 2.2 0 0 1 8.2 3h7.6A2.2 2.2 0 0 1 18 5.2z';

const ICONS = {
  today: '<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6C10 7.8 10.2 4.6 12 2.8c1.8 1.8 2 5 0 6.8zM14.4 12c1.8-2 5-1.8 6.8 0-1.8 1.8-5 2-6.8 0zM12 14.4c2 1.8 1.8 5 0 6.8-1.8-1.8-2-5 0-6.8zM9.6 12c-1.8 2-5 1.8-6.8 0 1.8-1.8 5-2 6.8 0z"/>',
  explore: '<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
  progress: '<path d="M3.5 20.5h17"/><path d="M7 16.5v-4M12 16.5V7M17 16.5v-6.5"/>',
  settings: gear,
  back: '<path d="M15 18.5L8.5 12 15 5.5"/>',
  chevron: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  down: '<path d="M6 9.5l6 6 6-6"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  play: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.4-6.8a1 1 0 0 0 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
  next: '<path d="M5.5 6.2v11.6a.8.8 0 0 0 1.2.7l8.6-5.8a.8.8 0 0 0 0-1.4L6.7 5.5a.8.8 0 0 0-1.2.7z" fill="currentColor" stroke="none"/><path d="M18.5 5.5v13"/>',
  prev: '<path d="M18.5 6.2v11.6a.8.8 0 0 1-1.2.7l-8.6-5.8a.8.8 0 0 1 0-1.4l8.6-5.8a.8.8 0 0 1 1.2.7z" fill="currentColor" stroke="none"/><path d="M5.5 5.5v13"/>',
  swap: '<path d="M16 3.5h4.5V8M4 20L20.5 3.5M20.5 16v4.5H16M15 15l5.5 5.5M4 4l5 5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
  heart: `<path d="${heartD}"/>`,
  heartFill: `<path d="${heartD}" fill="currentColor"/>`,
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.2 14.2c.9 1.4 2.2 2.1 3.8 2.1s2.9-.7 3.8-2.1"/><path d="M9 9.6h.01M15 9.6h.01" stroke-width="2.8"/>',
  nope: '<circle cx="12" cy="12" r="9"/><path d="M8.5 15.5c.9-.9 2.1-1.4 3.5-1.4s2.6.5 3.5 1.4"/><path d="M9 9.6h.01M15 9.6h.01" stroke-width="2.8"/>',
  pin: `<path d="${pinD}"/>`,
  pinFill: `<path d="${pinD}" fill="currentColor"/>`,
  check: '<path d="M20 6.5L9.5 17 4 11.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.8"/><path d="M20.5 20.5l-4.6-4.6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2"/>',
  flame: '<path d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-4.6-3.4-6.9-4.6-11.5-2.2 1.6-3.4 4-3.1 6.9-1.2-.6-2-1.8-2.2-3.3C6.9 8.9 5.5 11.7 5.5 15a6.5 6.5 0 0 0 6.5 6.5z"/>',
  bolt: '<path d="M13.2 2.5L4.8 13.6h6.4l-1 7.9 8.4-11.1h-6.4z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2.5 21.5c0-3 1.9-5.5 5.4-6.4"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  kettlebell: '<path d="M8.6 10.3V8.2a3.4 3.4 0 0 1 6.8 0v2.1"/><circle cx="12" cy="15" r="6"/>',
  barbell: '<path d="M2 12h20M5.5 7v10M8.5 8.5v7M15.5 8.5v7M18.5 7v10"/>',
  bench: '<rect x="3" y="8" width="18" height="3.6" rx="1.4"/><path d="M6.5 11.6V19M17.5 11.6V19M5 19h3M16 19h3"/>',
  'pullup-bar': '<path d="M3 5h18M6 5v15M18 5v15"/><path d="M9.5 5v2.5a2.5 2.5 0 0 0 5 0V5"/>',
  band: '<path d="M3 12c2.2-4.6 4.2-4.6 6 0s3.8 4.6 6 0 3.8-4.6 6 0"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  'jump-rope': '<path d="M6 3v5.5M18 3v5.5"/><path d="M6 8.5c0 7 2.7 11.5 6 11.5s6-4.5 6-11.5"/>',
  body: '<circle cx="12" cy="4.6" r="2.1"/><path d="M12 7.5v6.5M6.5 9.5l5.5-1 5.5 1M8.8 21l3.2-7 3.2 7"/>',
  sparkle: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9z"/><path d="M19 3v3.5M17.25 4.75h3.5"/>',
  volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>',
  voice: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5.5 4v-4h0a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" stroke-width="2.6"/>',
  download: '<path d="M12 3.5v11.5M7 10l5 5 5-5M5 20.5h14"/>',
  upload: '<path d="M12 15.5V4M7 9l5-5 5 5M5 20.5h14"/>',
  trash: '<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01" stroke-width="2.4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V10M9.5 2.5h5M18.5 6.5L20 5"/>',
  repeat: '<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M3.5 11v-1.5A3.5 3.5 0 0 1 7 6h13.5M7 21.5L3.5 18 7 14.5"/><path d="M20.5 13v1.5A3.5 3.5 0 0 1 17 18H3.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  note: '<path d="M4 20h4L19.2 8.8a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  gauge: '<path d="M4.6 18.5a9 9 0 1 1 14.8 0"/><path d="M12 14l3.8-4.6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  wind: '<path d="M3 8.5h10a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 16.5h7"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 14v4M8.5 20.5h7"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  shuffle: '<path d="M16 3.5h4.5V8M4 20L20.5 3.5M20.5 16v4.5H16M15 15l5.5 5.5M4 4l5 5"/>',
  dot: '<circle cx="12" cy="12" r="3" fill="currentColor"/>',
};

export function icon(name, cls = '') {
  return `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.dot}</svg>`;
}

/* ------------------------------------------------------------------- toast */

let toastEl = null, toastTimer = 0;
export function toast(msg, opts = {}) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.innerHTML = `${opts.icon ? icon(opts.icon) : ''}<span></span>`;
  toastEl.querySelector('span').textContent = String(msg ?? '');
  toastEl.classList.remove('show');
  void toastEl.offsetWidth;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), opts.ms || 2600);
}

/* ------------------------------------------------------------ bottom sheet */

const openSheets = new Set();

/** Bottom sheet. `html` is trusted markup (escape user text yourself). onMount(bodyEl, close). Returns close(). */
export function sheet({ title = '', html = '', onMount, onClose, className = '' } = {}) {
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  const el = document.createElement('section');
  el.className = `sheet ${className}`.trim();
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', title || 'Details');
  el.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div>
    <header class="sheet-head">${title ? `<h2 class="sheet-title">${esc(title)}</h2>` : '<span></span>'}
      <button class="btn-icon sheet-close" type="button" aria-label="Close">${icon('close')}</button></header>
    <div class="sheet-body">${html}</div>`;
  document.body.append(backdrop, el);
  document.body.classList.add('sheet-open');

  let closed = false;
  const onKey = e => { if (e.key === 'Escape') close(); };
  function close() {
    if (closed) return;
    closed = true;
    openSheets.delete(close);
    backdrop.classList.remove('open');
    el.classList.remove('open');
    el.style.transform = '';
    document.removeEventListener('keydown', onKey);
    if (!openSheets.size) document.body.classList.remove('sheet-open');
    setTimeout(() => { backdrop.remove(); el.remove(); }, reduceMotion() ? 0 : 320);
    try { onClose?.(); } catch (e) { console.error(e); }
  }
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', close);
  el.querySelector('.sheet-close').addEventListener('click', close);

  // Swipe down to dismiss (only when the sheet is scrolled to the top).
  let y0 = null, dy = 0;
  el.addEventListener('touchstart', e => {
    if (el.scrollTop > 2 || e.target.closest('input,textarea,select,.no-drag')) return;
    y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy > 4) { el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; }
  }, { passive: true });
  const end = () => {
    if (y0 == null) return;
    el.style.transition = '';
    if (dy > 90) close(); else el.style.transform = '';
    y0 = null;
  };
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);

  openSheets.add(close);
  requestAnimationFrame(() => requestAnimationFrame(() => { backdrop.classList.add('open'); el.classList.add('open'); }));
  try { onMount?.(el.querySelector('.sheet-body'), close); } catch (e) { console.error(e); }
  return close;
}

export function closeSheets() { [...openSheets].forEach(c => c()); }

/** Confirm dialog as a sheet. `body` is trusted HTML. Resolves true/false. */
export function confirmSheet({ title, body = '', confirm = 'OK', cancel = 'Cancel', danger = false } = {}) {
  return new Promise(resolve => {
    let ok = false;
    sheet({
      title,
      className: 'sheet-confirm',
      html: `${body ? `<p class="sheet-text">${body}</p>` : ''}
        <div class="sheet-actions">
          <button class="btn btn-lg btn-block ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-ok>${esc(confirm)}</button>
          <button class="btn btn-lg btn-block btn-secondary" type="button" data-cancel>${esc(cancel)}</button>
        </div>`,
      onMount(b, close) {
        b.querySelector('[data-ok]').onclick = () => { ok = true; close(); };
        b.querySelector('[data-cancel]').onclick = close;
      },
      onClose: () => resolve(ok),
    });
  });
}

/* -------------------------------------------------------------- navigation */

const navStack = [];
export function trackNav(hash) {
  if (navStack.length > 1 && navStack[navStack.length - 2] === hash) navStack.pop();
  else if (navStack[navStack.length - 1] !== hash) navStack.push(hash);
  if (navStack.length > 60) navStack.splice(0, navStack.length - 60);
}
/** In-app back (standalone iOS has no browser chrome). */
export function goBack(fallback = '#/today') {
  if (navStack.length > 1) history.back();
  else location.hash = fallback;
}

/* --------------------------------------------------------- domain helpers */

export const AREA_IDS = ['push', 'pull', 'legs', 'core'];
export const areaName = a => AREAS?.[a]?.name || (a ? a[0].toUpperCase() + a.slice(1) : '');
export const areaBlurb = a => AREAS?.[a]?.blurb || '';

export const KIND = {
  warmup: { name: 'Warm-up', icon: 'sun' },
  strength: { name: 'Strength', icon: 'dumbbell' },
  hiit: { name: 'Conditioning', icon: 'bolt' },
  cooldown: { name: 'Cool-down', icon: 'leaf' },
};
export const ROLE_NAMES = { warmup: 'Warm-up', strength: 'Strength', hiit: 'HIIT', cooldown: 'Cool-down' };

export const HIIT_FORMATS = [
  { id: 'auto', name: 'Auto', blurb: 'Bloom picks the format — a little surprise every time.' },
  { id: 'amrap', name: 'AMRAP', blurb: 'As many rounds as possible before the clock runs out.' },
  { id: 'emom', name: 'EMOM', blurb: 'Every minute on the minute: do the reps, rest whatever’s left.' },
  { id: 'tabata', name: 'Tabata', blurb: '20 seconds all-out, 10 seconds rest, eight times. Short and spicy.' },
  { id: 'intervals', name: 'Intervals', blurb: 'Steady work and rest intervals — about 40 on, 20 off.' },
];
export const formatName = f => HIIT_FORMATS.find(x => x.id === f)?.name || 'Conditioning';

export const EQUIPMENT = [
  { id: 'dumbbell', name: 'Dumbbells' },
  { id: 'kettlebell', name: 'Kettlebell' },
  { id: 'barbell', name: 'Barbell' },
  { id: 'bench', name: 'Bench' },
  { id: 'pullup-bar', name: 'Pull-up bar' },
  { id: 'band', name: 'Bands' },
  { id: 'box', name: 'Box or step' },
  { id: 'jump-rope', name: 'Jump rope' },
];
export const equipName = id => EQUIPMENT.find(e => e.id === id)?.name || id;
export const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };

/** Can she do this with the equipment she owns? ('a|b' = any one of). */
export function canDo(ex, owned = []) {
  return (ex?.equipment || []).every(req => req.split('|').some(e => owned.includes(e)));
}
/** Does this exercise take an external load worth logging? */
export function isLoaded(ex) {
  return (ex?.equipment || []).some(req => /dumbbell|kettlebell|barbell/.test(req));
}

/* -------------------------------------------------------------- formatting */

/** Countdown clock m:ss (ceil so "0:01" shows until the very end). */
export function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
/** Elapsed clock m:ss or h:mm:ss (floor). */
export function fmtElapsed(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
/** Human duration: 40s · 1 min · 1:30 */
export function fmtDur(secs) {
  secs = Math.round(secs || 0);
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60), s = secs % 60;
  return s ? `${m}:${String(s).padStart(2, '0')}` : `${m} min`;
}
export function relDay(iso) {
  if (!iso) return '';
  const d = new Date(iso), now = new Date();
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff} days ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
}
export function fmtNum(n) { return Math.round(n).toLocaleString(); }
export function fmtWeight(w) { return w == null ? '' : (Math.round(w * 10) / 10).toString(); }

const perSideOf = item => item.perSide ?? !!getExercise(item.exId)?.unilateral;

/** Dose line for a plan item: "3 × 10 · 75s rest", "40s", "12 reps each side". */
export function doseText(item, block = {}) {
  const ex = getExercise(item.exId);
  const each = perSideOf(item) ? ' each side' : '';
  switch (block.kind) {
    case 'warmup':
    case 'cooldown':
      return `${fmtDur(item.secs ?? 40)}${(item.perSide ?? ex?.unilateral) ? ' · both sides' : ''}`;
    case 'strength': {
      const work = item.secs && !item.reps ? fmtDur(item.secs) : `${item.reps ?? 10}`;
      const rest = item.rest ? ` · ${item.rest < 60 ? item.rest + 's' : fmtDur(item.rest)} rest` : '';
      return `${item.sets ?? 3} × ${work}${each}${rest}`;
    }
    case 'hiit':
      if (block.format === 'tabata' || block.format === 'intervals') return `${block.work ?? (block.format === 'tabata' ? 20 : 40)}s work`;
      if (item.secs && !item.reps) return fmtDur(item.secs) + each;
      return `${item.reps ?? 10} reps${each}`;
    default:
      return item.secs ? fmtDur(item.secs) : item.reps ? `${item.reps} reps` : '';
  }
}

/** One-line explainer for a block. */
export function blockInfo(block) {
  switch (block.kind) {
    case 'warmup': return 'Raise your heart rate, then wake up the joints.';
    case 'strength': return 'Unhurried sets, real rest, and log your weights.';
    case 'cooldown': return 'Slow down, breathe deep and stretch it out.';
    case 'hiit': {
      const pre = block.restBefore ? ` Starts after a ${fmtDur(block.restBefore)} breather.` : '';
      switch (block.format) {
        case 'amrap': return `As many rounds as you can in ${block.minutes} min.${pre}`;
        case 'emom': return `Every minute on the minute for ${block.minutes} min — do the reps, rest the remainder.${pre}`;
        case 'tabata': return `${block.rounds ?? 8} rounds of ${block.work ?? 20}s all-out, ${block.rest ?? 10}s rest${(block.sets || 1) > 1 ? ` · ${block.sets} sets` : ''}.${pre}`;
        case 'intervals': return `${block.rounds ?? 3} rounds · ${block.work ?? 40}s work, ${block.rest ?? 20}s rest.${pre}`;
        default: return `Get that heart rate up.${pre}`;
      }
    }
    default: return '';
  }
}

/** Rough seconds for a block (for per-block labels and progress weighting). */
export function blockSeconds(block) {
  const items = block.items || [];
  const n = items.length || 1;
  switch (block.kind) {
    case 'warmup':
    case 'cooldown':
      return items.reduce((s, it) => s + (it.secs || 40), 0);
    case 'strength':
      return items.reduce((s, it) => {
        const ex = getExercise(it.exId);
        const per = it.secs && !it.reps ? it.secs : (it.reps || 10) * (ex?.tempo || 3) * (perSideOf(it) ? 2 : 1);
        return s + (it.sets || 3) * (per + (it.rest || 60));
      }, 0);
    case 'hiit': {
      const pre = block.restBefore || 0;
      switch (block.format) {
        case 'amrap':
        case 'emom': return pre + (block.minutes || 8) * 60;
        case 'tabata': {
          const sets = block.sets || 1;
          return pre + sets * (block.rounds || 8) * ((block.work || 20) + (block.rest || 10)) + (sets - 1) * (block.setRest || 60);
        }
        default: {
          const r = block.rounds || 3;
          return pre + r * n * ((block.work || 40) + (block.rest || 20)) + (r - 1) * (block.roundRest || 60);
        }
      }
    }
    default: return 0;
  }
}

/* ------------------------------------------------------- animation figures */

let figMod = null;
const loadFig = () => (figMod ||= import('./anim/figure.js'));
let hybMod = null;
const loadHybrid = () => (hybMod ||= import('./anim3d/hybrid.js'));
/** True when the user wants the realistic 3D coach (Settings → 3D coach). */
export const want3D = () => { try { return getSettings().figure3d !== false; } catch { return true; } };
let io = null;
function getIO() {
  if (io || !('IntersectionObserver' in window)) return io;
  io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const mk = e.target.__bloomMake;
      delete e.target.__bloomMake;
      mk?.();
    }
  }, { rootMargin: '240px 0px' });
  return io;
}

function placeholder(box, ex) {
  const letters = (ex?.name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2);
  box.innerHTML = `<div class="fig-ph"><span>${esc(letters)}</span></div>`;
}

/**
 * Mount an exercise animation into `box` (which must have an explicit size).
 * Lazy by default: the figure is only created once the box nears the viewport.
 * `threeD: true` (big figures only) shows the realistic 3D athlete once loaded, 2D until then.
 * Returns a handle { fig, destroy(), ready: Promise }.
 */
export function mountFigure(box, exId, opts = {}, { lazy = true, threeD = false } = {}) {
  const ex = getExercise(exId);
  let resolveReady;
  const h = { fig: null, dead: false, ready: new Promise(r => (resolveReady = r)) };
  h.destroy = () => {
    h.dead = true;
    io?.unobserve(box);
    delete box.__bloomMake;
    try { h.fig?.destroy(); } catch {}
    h.fig = null;
  };
  const use3D = threeD && want3D();
  const make = () => (use3D ? loadHybrid() : loadFig()).then(m => {
    if (h.dead) return;
    try {
      const o = { primary: ex?.primary || [], secondary: ex?.secondary || [], ...opts };
      h.fig = use3D ? m.createHybridFigure(box, exId, o) : m.createFigure(box, exId, o);
      box.classList.add('has-fig');
    } catch (e) {
      console.warn('[bloom] figure failed for', exId, e);
      placeholder(box, ex);
    }
    resolveReady(h.fig);
  }).catch(e => { console.warn('[bloom] figure module failed', e); if (!h.dead) placeholder(box, ex); resolveReady(null); });
  const obs = lazy ? getIO() : null;
  if (obs) { box.__bloomMake = make; obs.observe(box); } else make();
  return h;
}

/* ------------------------------------------------------------ audio, voice */

let actx = null;
let unlockedAt = 0;
/** Call inside a user gesture (e.g. the Start tap) so iOS lets us make sound later. */
export function unlockAudio() {
  unlockedAt = Date.now();
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      const buf = actx.createBuffer(1, 1, 22050);
      const src = actx.createBufferSource();
      src.buffer = buf; src.connect(actx.destination); src.start(0);
    }
  } catch {}
  try {
    if ('speechSynthesis' in window && !unlockAudio.spoke) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
      unlockAudio.spoke = true;
    }
  } catch {}
}
// iOS can report 'suspended' for a moment after a gesture-time resume(); trust a recent unlock.
export const audioReady = () => !!actx && (actx.state === 'running' || Date.now() - unlockedAt < 5000);

const TONES = {
  tick: [[740, 0, 0.11]],
  go: [[880, 0, 0.12], [1318, 0.12, 0.24]],
  rest: [[660, 0, 0.14], [494, 0.14, 0.22]],
  done: [[784, 0, 0.16], [988, 0.15, 0.16], [1318, 0.3, 0.42]],
  soft: [[587, 0, 0.12]],
};
export function beep(kind = 'tick') {
  if (!actx) return;
  try {
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    const t0 = actx.currentTime + 0.02;
    for (const [f, at, dur] of TONES[kind] || TONES.tick) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(0.32, t0 + at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g).connect(actx.destination);
      o.start(t0 + at);
      o.stop(t0 + at + dur + 0.05);
    }
  } catch {}
}

let voice = null;
function pickVoice() {
  if (voice !== null) return voice;
  try {
    const vs = speechSynthesis.getVoices();
    if (!vs.length) return null;
    const pref = ['Samantha', 'Ava', 'Allison', 'Karen', 'Moira', 'Serena', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira'];
    voice = pref.map(n => vs.find(v => v.name.includes(n))).find(Boolean)
      || vs.find(v => /^en[-_]US/i.test(v.lang) && v.localService) || vs.find(v => /^en/i.test(v.lang)) || false;
  } catch { voice = false; }
  return voice;
}
export function speak(text) {
  try {
    if (!text || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.03; u.pitch = 1.05; u.lang = 'en-US';
    const v = pickVoice();
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
export function hush() { try { speechSynthesis.cancel(); } catch {} }

/* ---------------------------------------------------------------- confetti */

export function confetti({ count = 150, duration = 2800, x = null, y = null } = {}) {
  if (reduceMotion()) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const cs = getComputedStyle(document.documentElement);
  const colors = ['--accent', '--accent-2', '--accent-3', '--good', '--warn', '--area-pull', '--kind-cooldown']
    .map(v => cs.getPropertyValue(v).trim()).filter(Boolean);
  const parts = Array.from({ length: count }, (_, i) => ({
    x: (x ?? W / 2) + (Math.random() - 0.5) * 40, y: y ?? H * 0.18,
    vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 9 - 3,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
    w: 6 + Math.random() * 5, h: 9 + Math.random() * 8, c: colors[i % colors.length], round: i % 4 === 0,
  }));
  const t0 = performance.now();
  (function frame(t) {
    const el = t - t0;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.34; p.vx *= 0.99; p.vy *= 0.99;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, el - duration * 0.65) / (duration * 0.35));
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7)) + 2);
      ctx.restore();
    }
    if (el < duration) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

/* ---------------------------------------------------------- small widgets */

export function badgesHTML({ isNew = false, loved = false } = {}) {
  return `${isNew ? `<span class="badge badge-new">New</span>` : ''}${loved ? `<span class="love" aria-label="Loved">${icon('heartFill')}</span>` : ''}`;
}

export function switchHTML(on, attrs = '') {
  return `<button type="button" class="switch" role="switch" aria-checked="${on ? 'true' : 'false'}" ${attrs}></button>`;
}

/** Fill a range input's track up to its value (CSS var --pct). */
export function paintRange(input) {
  const min = +input.min || 0, max = +input.max || 100;
  input.style.setProperty('--pct', `${((+input.value - min) / (max - min)) * 100}%`);
}
