/**
 * Backups (owner: logic lane). Saving a backup file, remembering when, and deciding when to remind her.
 *
 * Everything in Bloom lives only on her phone, and iOS can clear a Home Screen app's storage, so a backup
 * file is the only safety net. Settings keep two extra keys (store.js preserves unknown keys):
 *   lastBackupAt       ISO time of the last backup she saved
 *   backupSnoozeUntil  ISO time before which the Today reminder stays hidden ("Not now")
 *
 * backupDue({ settings, history, now }) → bool   (pure; Node-testable)
 * saveBackup() → Promise<bool>   share sheet on phones, download elsewhere; records lastBackupAt on success
 * snoozeBackup(days = 7)
 * backupAgeText(settings, now) → "Last backup: today" | "… 3 days ago" | "Not backed up yet"
 */
import * as store from './store.js';

const DAY = 864e5;
export const REMIND_AFTER_DAYS = 14;
export const MIN_WORKOUTS = 2;

export function backupDue({ settings = {}, history = [], now = Date.now() } = {}) {
  if (!Array.isArray(history) || history.length < MIN_WORKOUTS) return false;
  const snooze = Date.parse(settings.backupSnoozeUntil);
  if (Number.isFinite(snooze) && snooze > now) return false;
  const last = Date.parse(settings.lastBackupAt);
  if (!Number.isFinite(last)) return true;
  const newest = Math.max(...history.map(h => Date.parse(h?.date)).filter(Number.isFinite));
  return now - last > REMIND_AFTER_DAYS * DAY && newest > last;
}

export function backupAgeText(settings = {}, now = Date.now()) {
  const last = Date.parse(settings.lastBackupAt);
  if (!Number.isFinite(last)) return 'Not backed up yet';
  const days = Math.floor((startOfDay(now) - startOfDay(last)) / DAY);
  return `Last backup: ${days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`}`;
}

function startOfDay(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }

export function snoozeBackup(days = 7) {
  store.setSettings({ backupSnoozeUntil: new Date(Date.now() + days * DAY).toISOString() });
}

/** Must be called from a tap (the share sheet needs a user gesture). Resolves true if a file was handed off. */
export async function saveBackup() {
  const text = store.exportJSON();
  const fname = `bloom-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = typeof File === 'function' ? new File([text], fname, { type: 'application/json' }) : null;
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse && file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Bloom backup' }); mark(); return true; }
    catch (e) { if (e?.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = fname;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  mark();
  return true;
}

function mark() { store.setSettings({ lastBackupAt: new Date().toISOString(), backupSnoozeUntil: null }); }
