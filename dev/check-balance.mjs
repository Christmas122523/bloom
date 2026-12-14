// Checks for js/engine/balance.js (7-day muscle gaps) and js/backup.js (reminder timing).
// Run: node dev/check-balance.mjs
import assert from 'node:assert/strict';
import { weekBalance, gapNames, gapSentence } from '../js/engine/balance.js';
import { backupDue, backupAgeText } from '../js/backup.js';

const DAY = 864e5;
const now = Date.parse('2026-12-13T18:00:00Z');
const ago = d => new Date(now - d * DAY).toISOString();
const w = (d, ...ex) => ({ date: ago(d), exercises: ex.map(([exId, block = 'strength', sets]) => ({ exId, block, sets })) });
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('✓', name); };

ok('empty history: no gaps, no suggestion', () => {
  const b = weekBalance([], { now });
  assert.equal(b.workouts, 0); assert.deepEqual(b.gaps, []); assert.equal(b.area, null);
});

ok('one workout: too early to call gaps', () => {
  const b = weekBalance([w(1, ['air-squats'])], { now });
  assert.equal(b.workouts, 1); assert.deepEqual(b.gaps, []);
});

ok('legs only for a week: upper body shows as gaps, push or pull suggested', () => {
  const b = weekBalance([w(1, ['air-squats'], ['alt-reverse-lunges']), w(3, ['air-squats'], ['glute-bridges'])], { now });
  assert.equal(b.gaps.length, 3);
  for (const g of b.gaps) assert.ok(!['quads', 'glutes', 'forearms', 'hip-flexors'].includes(g), g);
  assert.ok(['push', 'pull'].includes(b.area), b.area);
});

ok('workouts older than 7 days are ignored', () => {
  const b = weekBalance([w(1, ['push-ups']), w(2, ['push-ups']), w(9, ['air-squats'])], { now });
  assert.equal(b.workouts, 2); assert.equal(b.work.quads, 0);
});

ok('warm-ups and cool-downs do not count', () => {
  const b = weekBalance([w(1, ['air-squats', 'warmup']), w(2, ['air-squats', 'cooldown'])], { now });
  assert.equal(b.work.quads, 0);
});

ok('logged sets count; secondary muscles get half', () => {
  const b = weekBalance([w(1, ['push-ups', 'strength', [{}, {}]]), w(2, ['push-ups', 'hiit'])], { now });
  assert.equal(b.work.chest, 3); assert.equal(b.work.abs, 1.5);
});

ok('gap names read naturally', () => {
  assert.equal(gapNames(['chest']), 'chest');
  assert.equal(gapNames(['chest', 'abs', 'calves']), 'chest, abs and calves');
});

ok('gap sentence names whole empty areas', () => {
  const legs = weekBalance([w(1, ['air-squats']), w(3, ['air-squats'])], { now });
  assert.match(gapSentence(legs), /^No push, pull or core work|^No push or pull work/);
  const mixed = weekBalance([w(1, ['push-ups'], ['pull-ups'], ['air-squats'], ['plank']), w(2, ['push-ups'], ['pull-ups'], ['air-squats'])], { now });
  assert.equal(gapSentence({ ...mixed, gaps: [] }), '');
});

ok('backup: not due with fewer than 2 workouts', () => {
  assert.equal(backupDue({ settings: {}, history: [w(1)], now }), false);
});
ok('backup: due when never backed up', () => {
  assert.equal(backupDue({ settings: {}, history: [w(1), w(2)], now }), true);
});
ok('backup: not due within 14 days of the last one', () => {
  assert.equal(backupDue({ settings: { lastBackupAt: ago(10) }, history: [w(1), w(2)], now }), false);
});
ok('backup: due after 14 days if she trained since', () => {
  assert.equal(backupDue({ settings: { lastBackupAt: ago(20) }, history: [w(1), w(30)], now }), true);
});
ok('backup: not due after 14 days if nothing new since', () => {
  assert.equal(backupDue({ settings: { lastBackupAt: ago(20) }, history: [w(25), w(30)], now }), false);
});
ok('backup: "Not now" hides it until the snooze ends', () => {
  const settings = { backupSnoozeUntil: new Date(now + 3 * DAY).toISOString() };
  assert.equal(backupDue({ settings, history: [w(1), w(2)], now }), false);
});
ok('backup age text', () => {
  assert.equal(backupAgeText({}, now), 'Not backed up yet');
  assert.equal(backupAgeText({ lastBackupAt: ago(0) }, now), 'Last backup: today');
  assert.equal(backupAgeText({ lastBackupAt: ago(3) }, now), 'Last backup: 3 days ago');
});

console.log(`\n✓ all ${n} balance & backup checks passed`);
