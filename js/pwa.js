// js/pwa.js — Bloom's PWA glue (Release): service worker, "Update ready" banner, iOS install hint.
// The SW is skipped on localhost so edits always show; add ?sw=1 to test it locally.
const SW = navigator.serviceWorker;
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const FORCE = new URLSearchParams(location.search).get('sw') === '1';
const HINT_KEY = 'bloom.pwa.installHintDismissed'; // UI-only flag, not app data
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let reg = null, wantReload = false;

if (SW && LOCAL && !FORCE) dropLocalWorkers();
else if (SW) register();
setTimeout(installHint, 1200);

/** Ask the server for a newer version now (e.g. from a Settings button). */
export function checkForUpdates() { return reg ? reg.update().catch(() => {}) : Promise.resolve(); }
/** The running service worker's content-hash version, or null (no SW / localhost). */
export function appVersion() {
  const ctl = SW && SW.controller;
  if (!ctl) return Promise.resolve(null);
  return new Promise((done) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = (e) => done(e.data);
    ctl.postMessage({ type: 'GET_VERSION' }, [ch.port2]);
    setTimeout(() => done(null), 1500);
  });
}

async function register() {
  try {
    reg = await SW.register('sw.js', { scope: './', updateViaCache: 'none' });
  } catch (err) { console.warn('[pwa] service worker not registered:', err); return; }
  if (reg.waiting && SW.controller) offerUpdate();
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    next?.addEventListener('statechange', () => { if (next.state === 'installed' && SW.controller) offerUpdate(); });
  });
  // iOS resumes home-screen apps instead of relaunching them: look for updates when she comes back.
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - last > 15 * 60e3) { last = Date.now(); checkForUpdates(); }
  });
  SW.addEventListener('controllerchange', () => { if (wantReload) { wantReload = false; location.reload(); } });
  if (standalone()) navigator.storage?.persist?.().catch(() => {});
}

async function dropLocalWorkers() {
  try {
    const regs = await SW.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
    for (const k of await caches.keys()) if (k.startsWith('bloom-')) await caches.delete(k);
    if (regs.length && SW.controller) location.reload(); // page came from a stale worker: load it fresh once
  } catch { /* ignore */ }
}

function offerUpdate() {
  if (document.getElementById('pwa-update')) return;
  const bar = addBar('pwa-update', 'status',
    '<span class="pwa-dot" aria-hidden="true"></span><button class="pwa-txt" type="button"><b>Update ready</b> — tap to refresh</button>');
  bar.addEventListener('click', () => {
    const waiting = reg && reg.waiting;
    if (!waiting) return location.reload();
    wantReload = true;
    bar.querySelector('.pwa-txt').textContent = 'Updating…';
    waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => location.reload(), 4000); // fallback if controllerchange never fires
  });
}

function installHint() {
  const ua = navigator.userAgent;
  const iOS = /iP(hone|od|ad)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|DuckDuckGo|YaBrowser/.test(ua);
  if (!iOS || !safari || standalone() || remembered()) return;
  const share = '<svg class="pwa-ico" viewBox="0 0 24 24" aria-label="Share"><path d="M12 3v12M8 7l4-4 4 4M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>';
  const v26 = +(ua.match(/Version\/(\d+)/) || [])[1] >= 26; // iOS 26 tucks Share under the ⋯ button
  const bar = addBar('pwa-hint', 'note',
    `<img class="pwa-app" src="icons/icon-192.png" alt="">` +
    `<span class="pwa-txt"><b>Install Bloom:</b> tap ${v26 ? '<b>⋯</b> then ' : ''}Share ${share} then <b>Add to Home Screen</b></span>` +
    '<button class="pwa-x" type="button" aria-label="Dismiss">✕</button>');
  bar.querySelector('.pwa-x').addEventListener('click', () => {
    try { localStorage.setItem(HINT_KEY, '1'); } catch { /* private mode */ }
    bar.remove();
  });
}
function remembered() { try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; } }

function addBar(id, role, html) {
  let box = document.getElementById('pwa-ui');
  if (!box) {
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.append(css);
    box = Object.assign(document.createElement('div'), { id: 'pwa-ui' });
    document.body.append(box);
  }
  const bar = Object.assign(document.createElement('div'), { id, className: 'pwa-bar', innerHTML: html });
  bar.setAttribute('role', role);
  box.append(bar);
  return bar;
}

const CSS = `
#pwa-ui{position:fixed;left:12px;right:12px;bottom:calc(var(--tabbar-h,64px) + var(--safe-bottom,0px) + 12px);z-index:900;
  display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
.pwa-bar{pointer-events:auto;box-sizing:border-box;width:100%;max-width:440px;min-height:52px;display:flex;align-items:center;gap:10px;
  padding:6px 6px 6px 14px;background:var(--surface-2);color:var(--text);border:1px solid var(--line);border-radius:var(--radius,16px);
  box-shadow:0 12px 32px rgba(0,0,0,.5);font:400 15px/1.35 var(--font);-webkit-tap-highlight-color:transparent;animation:pwa-in .35s ease-out}
#pwa-update{cursor:pointer}
.pwa-txt{flex:1;min-height:40px;display:flex;align-items:center;flex-wrap:wrap;column-gap:.3em;padding:0;margin:0;border:0;
  background:none;color:inherit;font:inherit;text-align:left;cursor:inherit}
.pwa-txt b{font-weight:600}
.pwa-dot{width:10px;height:10px;border-radius:50%;background:var(--accent-grad);box-shadow:0 0 0 4px var(--surface-3)}
.pwa-app{width:32px;height:32px;border-radius:8px}
.pwa-ico{width:18px;height:18px;fill:none;stroke:var(--accent-2);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-3px}
.pwa-x{flex:none;width:44px;height:44px;border:0;border-radius:12px;background:none;color:var(--text-2);font:inherit;font-size:16px;cursor:pointer}
.pwa-x:active{background:var(--surface-3)}
@keyframes pwa-in{from{opacity:0;transform:translateY(12px)}}
@media (prefers-reduced-motion:reduce){.pwa-bar{animation:none}}`;
