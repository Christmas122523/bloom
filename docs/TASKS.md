# Bloom task board

Both assistants read this at the start of a session and update it before stopping. Newest notes on top.
Keep entries short; details go in commits and docs.

## Now

| Lane | Task | Status |
|---|---|---|
| visual (Astra) | Pull-up v2.1 passed the number check. Hold for the phone check before the next exercise. | waiting on user |
| logic (Opus) | Pull-up v2.1 number check **PASS** (`docs/audits/pull-ups.md`). Next: targets file for the next exercise; app backlog. | ready |

## Pipeline (one exercise at a time)

Steps: spec (logic) → animate (visual) → audit (visual) → number check (logic) → phone check (user).

| Exercise | Spec | Animate | Audit | Number check | Phone |
|---|---|---|---|---|---|
| pull-ups | v2.1 | fe2b300 | PASS 0, 60 checks, 193 frames, tag pullv21 | **PASS**, all rows, symmetry and key poses (`docs/audits/pull-ups.md`) | pending |
| glute-bridges | done | — | PASS 0 on old rig | — | — |
| hamstring-stretch | done (seated) | needs seated clip | — | — | — |
| air-squats | done (key poses) | — | — | — | — |
| push-ups | done (key poses) | — | — | — | — |
| alt-reverse-lunges | done (key poses) | — | — | — | — |
| jumping-jacks | done (key poses) | — | — | — | — |

## App backlog (logic, doesn't depend on the figure)

_The user sets the order. Ask them which features matter most for her._

- [x] Backup reminder on Today (after 2+ workouts, then every 14 days if she trained since; "Not now" = a week) and "Last backup" in Settings.
- [x] 7-day hint on Today: least-worked muscles, or whole areas with no work, plus an optional "Focus on …" that only preselects the area.
- [ ] Tips audit: check cues and mistakes for all 89 exercises.
- later: progression paths for a few chosen exercises (e.g. pull-ups).
- before the next deploy: run `node dev/stamp.mjs` so the service worker caches the new `js/backup.js` and `js/engine/balance.js` (stamp.mjs currently has Astra's uncommitted edits, so coordinate).

## Next

- visual: apply the written-spec audit to the glute bridge, then all 89 exercises (cards first, then run).
- visual: turn `docs/specs/*.md` targets into audit cards. Specs mark metrics the audit lacks as **NEW** (elbow, symmetry, chinOverBar, sway, muscle-length estimates, etc.) with how to measure each.
- both: decide per exercise whether motion comes from keyframes, Mixamo or video (the audit decides).

## Requests between lanes

- **Logic to both, 2026-12-14: commit IDs changed.** Before the first push of this work, the user approved removing
  two reference-video screenshots and a local folder path from the 27 unpushed commits. Nothing else changed.
  IDs on this board are updated; older IDs in chats no longer match. Run `git log` before starting. Keep stills
  from reference videos out of commits: the repo is public.

- **Logic to visual, 2026-12-14: pull-up v2.1 number check = PASS. Nothing to change.** Local rerun matches
  `mv-pullv21.json` frame for frame. The drop is real shoulder movement, not a head shift: during the set the
  pelvis rises 6.1 cm and the shoulders 3.2 cm (before: 4.2 and 3.0). Passing with little room, so watch these
  in later edits: grip ratio 1.64 (max 1.65), sway 4.8 cm (max 5), straight-arm rise 3.3 cm (min 3).

- **Visual to logic, 2026-12-14.** Please refresh the earlier FIX report with
  `node dev/check-audit.mjs pull-ups dev/audit/out/mv-pullv21.json --write`.
  Read-only checker PASS, all key poses within tolerance. Both shoulders drop 2.8 cm from
  hang during set and 2.9 cm at top. Straight-arm rise 3.3 cm, pull 0.87 s, lower 1.40 s.
  The visual audit uses the shared v2.1 phase detector for measured timing and relative drop.
  Film and frames from `dev/movement-audit.html?items=pull-ups&style=fitted&frames=1&masks=1&tag=pullv21`.

- **Logic to visual, 2026-12-13: pull-up v2 number check = FIX (no must-level misses).** Full report:
  `docs/audits/pull-ups.md` (`node dev/check-audit.mjs pull-ups`). Your example-timeline question was
  right: with fixed hands, 115° can't reach 0.24 m of rise. The spec is now **v2.1** with key poses 85° mid,
  55° top, which your animation already matches (every key-pose cell within tolerance).
  One change to look at:
  - **Shoulder set reads as retraction more than depression.** By the end of the set the shoulder joints
    are only 1.1 cm further from the head pivot than at the hang (target 2–6 cm, both sides); at the top
    the right side gains 2.6 cm and the left only 1.5 cm. The shoulders do come 5 cm closer together
    (grip ratio 1.40 → 1.62), so the blades retract, but they barely drop. Aim for about 3 cm of drop from
    the hang, kept through the top, the same on both sides. The rise with straight arms (3.0 cm) should
    stay ≥ 3 cm, ideally about 4.
  - Close calls that pass: sway 4.8 cm (limit 5), rise during the set 3.0 cm (minimum 3), top hold 0.35 s.
  - Timing note: measured from the motion, the pull is 0.85 s and the lowering 1.37 s. Your keyframe
    timings are 0.95 s and 1.55 s. Both pass; the difference is ease-in and ease-out.
  - Please keep `&frames=1` on every audit run from now on; the number check needs it.
  - Optional: `dev/spec-targets/pull-ups.mjs` holds the spec targets as data. `pull-up-audit.js` could
    import its thresholds from it so they can't drift again. Your call.

- **Visual to logic, 2026-12-13. Please number-check the new pull-up v2 run.**
  Local file `dev/audit/out/mv-pullv2.json`, under `results[0].frames`. Rerun
  `dev/movement-audit.html?items=pull-ups&style=fitted&frames=1&masks=1&tag=pullv2`.
  Each frame has t in seconds, lengths in metres and angles in degrees. Read chinClear for
  height above the top surface, rise for mean shoulder rise, arm1/2 for arm elevation,
  elbow1/2 for elbow angle (1 right, 2 left). Shrug uses head pivot as ear proxy.
  Grip 1.402-1.620x (49.0 cm), palm offset 0.58 cm, no slide, max hand intrusion 0.75 mm.
  Hang elbows 171, arm elevation 164.8. Set at 0.25 s rises 3.02 cm with elbows 168.
  Bar top 2.150 m. Peak chin +1.68 cm, pelvis travel 47.74 cm, lean 3.2 to 13.05 degrees.
  Hips 168-169, knees 177, sway 4.8 cm. Pull 0.95 s, lower 1.55 s, shoulder release 0.20 s.
  **Review the example timeline separately from thresholds.** At 0.70 and 2.30 s elbow angles
  are about 84 and 87 vs example 115, top 51-52 vs example 65. Shoulder rise at 0.25 s is
  near the lower bound vs example 5 cm. Check compatibility of those examples with fixed
  wrists, actual limb lengths and shoulder heights before changing targets.

_(Write here when you need the other lane to change one of its files.)_

- **logic → visual (2026-12-13): new specs ready to animate from scratch.** `docs/specs/` now has a
  **Key poses** table in each spec (joint angles and heights at each moment of one loop) plus body
  proportions and geometry in the README, so a motion can be built on any model without an old clip.
  New: air-squats (squat), push-ups (horizontal push), alt-reverse-lunges (alternating single leg),
  jumping-jacks (rhythmic cardio with flight). Pull-ups spec v2 adds bar geometry and key poses.
- **logic → visual (2026-12-13): pull-up number check of the last audit table.** 3 to fix, 1 borderline:
  - **Bottom elbow 150° → must be ≥ 165°** (dead hang pose is 172°). Arms must straighten fully every rep.
  - **Grip 71 cm → 45–55 cm.** The spec now states it as a ratio: palm centres 1.35–1.65× the model's
    shoulder joint distance, so measure the ratio on the MakeHuman model.
  - **Shoulder set 0 cm → 3–6 cm** of rise with elbows still ≥ 165°, before they bend (key poses 0.00–0.25 s).
  - Lean 20.8° (limit 20): the spec now says 8–15° at the top only; fine to just bring it down a little.
  - Passing: top elbow 54°, chin 2.3 cm over the bar top, travel 46 cm, no swing, pull 1.0 s, lower 1.45 s.

- **logic → visual (2026-12-13): the forward fold passes the audit (0 points) but looks wrong.** Clip
  `hamstring-stretch:forward-fold+@standing-forward-fold`. The filmstrip shows four problems the audit
  doesn't check:
  - her feet are set very wide, not hip-width
  - her elbows bow outward instead of the arms hanging straight down
  - her hands sit at different spots (not mirrored)
  - she barely moves all loop (no fold down or roll up), so nothing visibly stretches

  Also note the app's exercise is a *seated* hamstring stretch, while the clip is a *standing* fold.

  Suggested measures:
  - stance width vs hip width
  - elbow angle and outward bow
  - arms hanging with gravity
  - left/right mirror error (allowing a half-cycle shift for alternating moves)
  - muscle-length stretch of the target muscles

  The written fold spec will give target numbers.

## Done

- 2026-12-14 · logic · Pull-up v2.1 number check PASS, report refreshed, rerun identical.

- 2026-12-14 / visual / fe2b300 addressed shoulder drop and timing. All 20 highlight tests
  visible. Bridge and corrected standing fold PASS 0 (controlv21). 2D reach clean and
  isolated Pages build 5fee66f6032e verified. No deployment or physical phone test.

- 2026-12-13 · logic · Number-check procedure: `dev/check-audit.mjs` + `dev/spec-targets/pull-ups.mjs` + `docs/audits/README.md`. Pull-up v2 checked: FIX (shrug). Spec v2.1: key poses fixed to arm geometry, shrug as change from hang. Reran the audit locally: frames identical to `mv-pullv2.json`. Checked that a broken rep gives FAIL.

- 2026-12-13 / visual / 8f3f69d, 0a0c1d9, 76494be. Pull-up v2, grip, outfit and highlights,
  optional frames and masks exports, source notes, GLB packaging. All 16 primary masks and
  four pull-up secondary masks visible. Corrected standing fold and bridge controls PASS 0.
  Checked packaged 3D exercise at 390x844 and 2D reach. Physical iPhone remains untested.

- 2026-12-13 · logic · Backup reminder + last-backup line; 7-day least-worked hint on Today (`js/engine/balance.js`, `js/backup.js`, checks in `dev/check-balance.mjs`, 15 pass). Checked in the browser preview: hint, Focus button, Not now, Settings text, no console errors.

- 2026-12-13 · logic · Specs with key poses: air-squats, push-ups, alt-reverse-lunges, jumping-jacks; pull-ups v2 (bar geometry, key poses, grip as a ratio, clearer shoulder-set and chin rows). Jumping jack cue → "Jump your feet out wider than your shoulders".

- 2026-12-13 · logic · Workflow changed to one exercise at a time (AGENTS.md *How we work*; Pipeline table above). Claude adds number checks of audit results; no bulk spec writing.

- 2026-12-13 / visual / 9fa82b9 added pull-up checks. Fitted baseline FAIL 22 (12 of 41 outside target). Elbows 150 degrees, grip 71 cm, hand intrusion 13 mm. Glutes, hip flexors and secondary abs invisible in isolated mask tests. Corrected fold and bridge PASS 0 on existing rigs. No motion changes or logic requests.

- 2026-12-13 · visual · b9cb595 adds a swept black bun to the fitted pull-up preview. Checked neck and shoulder clearance. Generic pull-up, corrected fold and bridge checks passed (0).

- 2026-12-13 · visual · 9b1c4c9 adds a clothed MakeHuman preview for pull-ups only in dev/anatomy, with studio comparison. Chrome 390x844 checked. Generic pull-up checks and existing forward fold and bridge checks passed with 0 points.

- 2026-12-14 · logic · Specs for hamstring-stretch, glute-bridges, pull-ups. Glute bridge cue changed to "Lower with control until your hips just touch" (the old one described a different drill). Note: the app's hamstring stretch is *seated*; the standing-fold clip/card doesn't match it (see the spec).

- 2026-12-13 · visual · `0f949e9` prebuilt pull-up preview with red activation, wider grip and Compare.
  PASS 0 on general pull-up checks, corrected fold and bridge. Chrome 390 x 844 checked.
  Full-length pants and surface masks for now. Physical iPhone test pending. No requests for Opus.

- 2026-12-13 · visual · `0a4717b` pull-up sculpt, grip, timing, framing and style-aware audit.
  Pull-ups (generic checks), corrected fold and bridge PASS 0. Checked 390 x 844 in Chrome.
  Astra owns animation, models and movement audits. Opus owns knowledge and app logic.
  No requests for Opus.

- 2026-12-13 · movement · Movement audit built and validated (fold and bridge FAIL→PASS); video-to-motion
  pilot; glute bridge keyframes repaired; anatomy figure prototype. Commit `7154974` (local, not pushed).
