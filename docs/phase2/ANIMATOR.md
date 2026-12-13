# Phase 2 — animator brief (keyframe rework)

Goal: every exercise looks like a real, competent woman doing it — correct technique, human timing,
no glitches — on the realistic 3D figure (`js/anim3d/figure3d.js`), which is driven by the specs you edit.

## Read first
1. `js/anim/figure.js` lines 1–100: the spec format. It now has NEW 3D controls — use them:
   signed `L_` depth (incl. `L_tor` for front-view hinges / lean-back), `tw` torso twist, `hy` head turn,
   `ko` knee turn-out, `eo` elbow flare/tuck, `gr` hand closure (fists), IK depth `[x, y, bend, d]`,
   body-attached IK targets `{ at, x, y, d }`, dumbbell `one: true`, kettlebell `hang: 'arm'`,
   barbell-on-back auto grip, per-exercise `cam: { yaw, el }`, `lag`.
2. Your QA catalogs and kinesiology design notes (listed in your task). QA = what is broken;
   kinesiology = how it should move. Where they disagree, technique safety wins, then realism.
3. `docs/phase2/BRIEF.md` for evidence files (filmstrips `dev/audit/out/before-<id>.jpg`, audit JSON).

## Already fixed in the engine (do NOT work around these in keyframes)
- Feet sinking ~2 cm (ankle height), knees snapping / bending backwards on planted legs (knees now
  always flex anatomically), pinned lying poses sinking into the floor (floor clamp), torso `L_tor`
  being ignored, foreshortening that could only point toward the camera, barbell-on-back open hands,
  kettlebell hang, two-hand single dumbbell, bench pad width, breathing, follow-through lag.
- NOT available (don't fake with hacks; note it in your report instead): ponytail/prop swing,
  scapula channel, pelvic tilt separate from `bend`, toe pivot, changing grip type mid-rep.

## Rules
- Edit ONLY your one anims file. Don't touch `poses.js`, `figure.js`, `figure3d.js` or the other
  anims file — copy any helper you need into your file. Keep every exercise id and the export name.
- Keep the 2D figure sane too (it's the fallback): 2D ignores 3D-only keys, so that's free.
- Tempo: loop ≈ `tempo` seconds per rep from `js/data/exercises.js` (alternating moves loop 2 reps).
  Lowering ≈ 1.5–2× the lifting time for strength moves; explosive moves fast with soft landings and
  ballistic hang time (air time ≈ 2·√(2h/g), h in metres, 1 unit ≈ 1 cm).
- Avoid lockstep: use pass-through keys (`ease: 'in'` into a mid-path key, `'out'` after it, no
  hold) and offset joints (arms lead/lag legs). Holds/stretches breathe automatically; keep them still.
- Planted hands/feet: use IK and keep targets 2–4 units inside full reach, with matching FK hints
  (`th/sh`, `ua/fa`) so the bend side is right. Foot on floor: ankle y ≈ −4; hand on floor ≈ −4.5.
- Run `node dev/check-anims.mjs <ids…>` after your edits and fix what it reports (NaN, unreachable IK,
  big 2D jumps). Also `node --check` your file. You cannot render 3D; the lead will re-scan with
  filmstrips after you finish and may send a second round.
- Work through every exercise whose verdict was polish / fix / rework; leave `fine` ones alone unless
  kinesiology has a clear improvement.

## Report (reply, ≤ 15 lines)
Per verdict group: what you changed. List any exercise you could not fix and why, and any engine
feature you still need.
