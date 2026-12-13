// Bloom shell (App design): hash router, bottom tab bar, view transitions.
// Views: export function render(root, params) → optional cleanup fn.
import { icon, esc, closeSheets, trackNav } from './ui.js';

const loaders = {
  today: () => import('./views/today.js'),
  plan: () => import('./views/plan.js'),
  play: () => import('./views/player.js'),
  library: () => import('./views/library.js'),
  exercise: () => import('./views/exercise.js'),
  progress: () => import('./views/progress.js'),
  settings: () => import('./views/settings.js'),
};

const TABS = [
  { id: 'today', label: 'Today', icon: 'today', href: '#/today', match: ['today', 'plan', 'settings'] },
  { id: 'library', label: 'Explore', icon: 'explore', href: '#/library', match: ['library', 'exercise'] },
  { id: 'progress', label: 'Progress', icon: 'progress', href: '#/progress', match: ['progress'] },
];

const app = document.getElementById('app');
app.innerHTML = `
  <div id="view-host"></div>
  <nav class="tabbar" aria-label="Main">
    ${TABS.map(t => `<a class="tab" href="${t.href}" data-tab="${t.id}"><span class="tab-ico">${icon(t.icon)}</span><span class="tab-label">${t.label}</span></a>`).join('')}
  </nav>`;
const host = document.getElementById('view-host');
const tabs = [...app.querySelectorAll('.tab')];

let cleanup = null;
let seq = 0;
let currentKey = null;

function parse() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const [name, ...rest] = raw.split('/');
  const arg = rest.join('/') || undefined;
  let key = name || 'today';
  if (key === 'library' && arg) key = 'exercise';
  if (!loaders[key]) key = 'today';
  return { key, arg: arg ? decodeURIComponent(arg) : undefined };
}

function errorView(view, e) {
  console.error(e);
  view.innerHTML = `
    <div class="empty">
      <div class="empty-art">${icon('leaf')}</div>
      <h2 class="h2">Oops — this page tripped</h2>
      <p class="muted">Something didn’t load quite right. Your data is safe.</p>
      <a class="btn btn-secondary" href="#/today">Back to Today</a>
      <pre class="err">${esc(e?.stack || e)}</pre>
    </div>`;
}

async function route() {
  const token = ++seq;
  const { key, arg } = parse();
  trackNav(location.hash || '#/today');
  closeSheets();

  let mod;
  try { mod = await loaders[key](); } catch (e) { mod = { render: v => errorView(v, e) }; }
  if (token !== seq) return; // a newer navigation won

  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }

  document.body.dataset.route = key;
  document.body.classList.toggle('immersive', key === 'play');
  for (const t of tabs) {
    const on = TABS.find(x => x.id === t.dataset.tab).match.includes(key);
    t.classList.toggle('active', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  }

  const view = document.createElement('main');
  view.className = `view view-${key}`;
  host.replaceChildren(view);
  window.scrollTo(0, 0);
  currentKey = key;
  try {
    let out = mod.render(view, { id: arg });
    if (out && typeof out.then === 'function') out = await out;
    if (token === seq) cleanup = typeof out === 'function' ? out : null;
    else if (typeof out === 'function') out();
  } catch (e) {
    errorView(view, e);
  }
  view.classList.add('view-enter');
}

// Re-tapping the active tab scrolls to top (iOS convention).
for (const t of tabs) {
  t.addEventListener('click', e => {
    const tab = TABS.find(x => x.id === t.dataset.tab);
    if (tab.match[0] === currentKey) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
}

// iOS only applies :active styles when a touch listener exists.
document.addEventListener('touchstart', () => {}, { passive: true });

addEventListener('hashchange', route);
if (!location.hash) history.replaceState(null, '', '#/today');
route();
