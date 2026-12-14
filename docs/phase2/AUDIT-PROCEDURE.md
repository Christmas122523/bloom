# Movement audit procedure

The phase-2 glitch audit (`dev/audit.html`) only asks *"is it rendered cleanly?"*: floor sinking, sliding,
pops, clipping. It never asks *"is this the right exercise, done well?"*. Tested on the video pilot it gave the
glute bridge that "looks like nothing" a **perfect 0**, and ranked the best clip (lunge) the **worst**.
This procedure adds the missing question.

## The four layers

| # | Layer | Asks | How |
|---|---|---|---|
| 1 | **Movement card** | Is it the right exercise, with the right shape? | Per-exercise checklist written from kinesiology, every item measurable: joint angles at key moments, range of motion, which body parts must stay on the floor, posture limits (`dev/movement-cards.js`) |
| 2 | **Naturalness** | Does it move like a person? | Generic checks for every clip: feet skating or dragging while on the floor (cm), steady jitter (mm), sudden jolts (m/s²), loop-seam jump, sinking into the floor |
| 3 | **Filmstrip** | Does it *look* right? | 3 angles (front, side, ¾) × 8 moments, saved next to the numbers so a person (or reviewer agent) can confirm each finding |
| 4 | **Verdict** | What to do with it | **FAIL** = a core-shape rule (severity 3) fails → re-source the motion. **FIX** = shape right, visible flaws (total severity ≥ 3) → repair. **PASS** otherwise |

Run: `dev/movement-audit.html?tag=<name>&items=<id>[:<video clip>][@<card>],…` → results on the page,
`dev/audit/out/mv-<tag>.json`, filmstrips `mv-<tag>-<item>.jpg`.

## Validation (2026-12-13) — does it catch what a person sees?

Test set: the two clips the user flagged by eye (bridge "looks like nothing", fold "all messed up"), plus the
lunge as a control (looked best), each from video and from the current keyframes.

| Clip | User's eye | Old glitch audit | New audit | Main findings (all confirmed in filmstrips) |
|---|---|---|---|---|
| Bridge — video | looks like nothing | **0 (perfect)** | **FAIL** | hips rise only 3 cm (need ≥ 15); top hip angle 151° (need ≥ 165°); shoulders lift; feet float 13 cm; arms flared |
| Fold — video | all messed up | 4 (mild) | **FAIL** | head craned 40° to look forward; fold too shallow (head only 18 cm below hips); knees locked back 10–13°; **feet float 10–20 cm while fingertips hold the floor** |
| Lunge — video | a bit better | 20 (worst!) | FIX | good shape (43 cm drop, front knee 82°, torso 7°); back foot skates 24 cm; same leg every rep; slight jitter |
| Bridge — current | — | — | FIX | top is right (180°) but the bottom never really lowers (147°); one knee closes to 64° |
| Lunge — current | — | — | FIX | robotic two-part move (body jolts 17 m/s² when the back foot lands); returning foot drags 9 cm on the floor; front knee 69° |

Result: the new audit flags both user-identified failures as FAIL with specific, visible reasons, and ranks the
control correctly. While calibrating it also surfaced three things nobody had noticed:

1. **Retarget bug — feet on tiptoe** in every video clip (foot direction not corrected). Fixed in
   `figure3d.js` (foot aimed at the toe for video skeletons); lunge's planted foot now flat.
2. **Retarget limitation — contacts.** Her arms are longer relative to her legs than the video performer's, so
   in the fold the hands reach the floor first and the feet float. Solved for the fold by the cleanup pass (feet
   locked and planted, hands lifted clear); see the before/after test below.
3. **Loader bug — reusing a clip.** A second figure of the same clip read a stale pose. Fixed (each figure
   clones its own skeleton).

Metric bugs found and fixed during calibration (so the numbers can be trusted): hip angle was inverted;
"jitter" punished smooth fast motion (now counts only direction reversals; jolts are a separate check); foot
slide reported speed spikes instead of distance actually slid; filmstrip names the save server rejected.

## Before / after test (2026-12-13) — does fixing what it flags actually work?

`dev/before-after.html` (audit run `ba`). Each "after" fixes exactly what the audit flagged, then re-audits.

| Exercise | Before | Fix applied | After |
|---|---|---|---|
| Forward fold (video) | **FAIL 16**: fold too shallow, head craned 40°, knees locked back, feet 14–18 cm off the floor | cleanup pass in the retarget (`MOCAP_FIX` in `dev/movement-cards.js`): stand on the feet, lock planted feet flat, ease the head back to the spine, re-solve knees (soft, never backwards), +8° hip hinge, small fixed drop so both feet reach | **PASS 0**, and the filmstrip agrees |
| Glute bridge (video) | **FAIL 21**: hips rise 3 cm | none possible: the motion isn't in the source → re-source | rejected |
| Glute bridge (keyframes) | **FIX 10**: never lies down (hips 7.5 cm up), arches 34° past straight at the top, knee closes to 64° | keyframes: lower bottom torso angle, smaller top angle, feet 4 cm further out (`js/anim/anims-warm.js`) | **PASS 0**, and the filmstrip agrees |

**The audit itself improved during the test.** Each gap was found because the filmstrip disagreed with the numbers:

- An early fold "fix" scored PASS but showed the feet twisted, soles to the camera. The cause: the "feet planted" check
  only looked at heels. Added a generic check, *foot rocked back on its heel* (toes > 4 cm above a planted heel;
  `card.toesUpOk` for seated toes-up stretches), plus a *foot rolled onto its side* check. The bad version is kept as
  a test case (`forward-fold-badfeet`) and is now caught at severity 3.
- The bridge's hip angle could not tell "short of straight" from "past straight", so an over-arched top read as a
  good top. The hip angle is now signed (above 180° = extended past the line), and the bridge card has a
  no-arching rule.
- A retarget change silently broke the video lunge (hips stopped dropping), and only re-running the lunge as a
  control caught it. **Always re-run the controls after any retarget change.**

## Applying it to all exercises

1. **Cards** — one per exercise (89). Written by the kinesiology expert from the coaching cues: 4–8 rules,
   severity 3 only for the defining shape. Each card is checked once against a known-good reference before use.
2. **Run** on every current animation and every candidate source (Mixamo, video, Rokoko).
3. **Triage** by verdict: FAIL → re-source; FIX → repair (keyframe tweak or retarget fix); PASS → keep.
4. **Re-run after every fix**; a fix only counts when the audit and the filmstrip agree.

Limits: cards check shape, not style (grace, rhythm) — the filmstrip/eye review still has the last word;
thresholds are first estimates and get tuned when a card disagrees with a clear visual verdict.
