# Pull-Ups (`pull-ups`)

_Spec v2.1 (2026-12-13): key poses corrected to the fixed-hand arm geometry; shrug measured as a change from the hang. Machine-readable targets: `dev/spec-targets/pull-ups.mjs`._

## At a glance

She hangs from a bar with an overhand grip a little wider than her shoulders. She first sets her shoulder
blades down, then pulls her elbows down to her ribs until her chin clears the bar. She lowers all the way
back to a full hang with control.

- **Type:** strength rep, 3–8 reps (level 3, a hard exercise).
- **Variant:** strict bodyweight pull-up. No kipping, no band.

## Setup (dead hang)

- **Grip:** overhand (palms facing away), thumbs around the bar. Palm centres **1.35–1.65× the model's
  shoulder joint distance** (the left–right distance between the two shoulder joints): for a 0.33 m
  shoulder joint distance that is 45–55 cm. Measure the ratio on the model, not centimetres, so a broader
  or narrower model still gets the right grip.
- **Arms:** straight (elbows ≥ 165°). Not floppy: the shoulders are "active", pulled slightly down from the
  ears.
- **Body:** vertical, a long line from hands to feet. Glutes and abs lightly tight.
- **Legs:** straight and together, feet slightly in front of the hips (a gentle hollow: `hip` 165–172°).
  This is the style to animate. (Bent knees with crossed ankles is also correct in real life, but the
  straight-leg version is cleaner to read and to audit.)
- **Head:** neutral, eyes forward or slightly up.
- **Feet:** clear of the floor, at least 10 cm at the bottom.

## Movement (one rep about 3.2 s)

1. **Shoulder set (about 0.25 s):** the shoulder blades pull down and slightly together. The body rises
   3–6 cm **with the arms still straight**. This is the "pull your shoulder blades down first" cue.
2. **Pull (about 0.95 s, quick but smooth):** the elbows drive down and back toward the ribs and the chest
   rises toward the bar. A slight lean back is allowed, visible in profile. The chin clears the bar; the
   head tips back only a little to pass it.
3. **Top (about 0.25 s):** chin above the bar, elbows by the ribs, shoulders down (not shrugged).
4. **Lower (1.5–1.7 s, slow):** controlled all the way to straight arms. The shoulder blades release last.
5. **Release (about 0.2 s):** the shoulder blades let go into the dead hang, then the next rep's set begins.

The legs stay still throughout. No swinging, kicking or cycling.

## Bar and body geometry

- **Bar reference:** heights are measured to the **top surface** of the bar. Bar diameter about 3 cm.
- **Bar height:** 2.15 m above the floor, so her pointed toes clear the floor by 10 cm or more in a dead
  hang (shoulder joint about 0.60 m below the palms, shoulder-to-toe about 1.45 m).
- **Dead hang:** shoulder joints about 0.58 m below the bar top; head joint about 0.40 m below.
- **Top:** chin 0–8 cm above the bar top; shoulder joints about 0.12 m below it. So the shoulders (and the
  pelvis) travel about 0.43–0.50 m in total, 3–6 cm of it from the shoulder set alone.
- **Lean:** the body tips back as a unit (feet slightly forward), 0–5° at the hang and 8–15° at the top, so
  the chest, not the face, comes toward the bar.

## Key poses

`armElev` = angle between the upper arm and the torso's downward axis (0 = by the side, 180 = straight
overhead). `rise` = how far the shoulder joints are above their dead-hang height. `chin` = chin height
relative to the bar top (negative = below). `shrug` = how much further the shoulder joints sit below the
ear line than at the dead hang (the ear proxy differs between models, so the change is what counts).

| t (s) | Moment | `elbow` | `armElev` | rise | chin | `shrug` | `trunk` (lean back) | `hip` |
|---|---|---|---|---|---|---|---|---|
| 0.00 | dead hang | 172 | 170 | 0.00 | −0.42 | 0 (shoulders up by the ears) | 3 | 170 |
| 0.25 | shoulder set done | 168 | 157 | 0.04 | −0.38 | +3 cm | 4 | 170 |
| 0.70 | mid pull | 85 | 105 | 0.23 | −0.20 | +3 cm | 8 | 170 |
| 1.20 | top | 55 | 45 | 0.45 | +0.03 | +3 cm | 12 | 168 |
| 1.45 | top ends | 55 | 45 | 0.45 | +0.03 | +3 cm | 12 | 168 |
| 2.30 | mid lower | 85 | 105 | 0.23 | −0.20 | +3 cm | 8 | 170 |
| 3.00 | arms straight | 168 | 157 | 0.04 | −0.38 | +3 cm | 4 | 170 |
| 3.20 | shoulders released (dead hang) → loop | 172 | 170 | 0.00 | −0.42 | 0 | 3 | 170 |

- **Why the elbows bend early (v2.1 fix):** the hands are fixed, so the elbow angle sets the shoulder-to-palm
  distance. With this model's arm (about 0.54 m straight), shoulders 0.33 m under the bar need an elbow of
  about 85°, and the top (shoulders 0.11 m under and behind the bar) about 50–55°. The v2 values (115° and
  65°) could not reach those heights.
- **Shoulder set:** the arm elevation drops by about 10° as the shoulder blades pull down, with the elbows
  still straight.

- **The shoulder set (0.00 → 0.25) is the only part where the body rises with straight arms.** The elbows
  must not start bending until it is done.
- The elbows travel down and slightly forward (about 20° in front of the body) to end beside the ribs.
- Hands never move on the bar. Legs and feet never move relative to the pelvis.

## Muscles

| Group | How it works | Driven by |
|---|---|---|
| **lats** (primary) | **shorten** on the pull, **lengthen** (eccentric) on the lower | the upper arm sweeping from overhead down to the sides (shoulder adduction/extension, about 160–170° to 30–50°) |
| **biceps** (primary) | shorten / lengthen | elbow flexion from about 170° to 50–75° |
| **upper-back** (secondary) | shorten, then hold | shoulder blades down and together (scapular depression/retraction) |
| **shoulders** (secondary, rear delts) | shorten | shoulder extension |
| **forearms** (secondary) | **hold**: the grip | stays constant |
| **abs** (secondary) | **hold**: keep the legs still and the body hollow | stays constant |

**Muscle-length estimates for the audit (NEW):**

- **Lats:** `L ≈ 1 + 0.0035 × (armElevation − 90)`, where `armElevation` is the angle between the upper arm
  and the torso's downward axis (0 = arm by the side, 180 = straight overhead).
  - Hang (about 165°): L ≈ 1.26.
  - Top (about 40°): L ≈ 0.83.
  - **Check:** L falls by at least 0.25 from hang to top.
- **Biceps:** `L ≈ 1 − 0.0020 × (180 − elbow)`.
  - Hang ≈ 0.98; top (elbow 65°) ≈ 0.77.
  - **Check:** L falls by at least 0.15.

## Measurable targets

| Metric | Phase | Target | Severity | Why |
|---|---|---|---|---|
| **NEW** `chinOverBar` | top | chin (front of the jaw, about 3 cm below and in front of the head joint) 0–8 cm above the bar's top surface | must | defines a full rep |
| `pelvisH` | range | 0.42–0.55 m (must ≥ 0.38) | must | the full pull from a dead hang |
| **NEW** `elbow*` | bottom | ≥ 165° (must ≥ 155) | must | starts every rep from a full hang; the dead hang pose is 170–175° |
| **NEW** `elbow*` | top | 50–80° | should | elbows bent to the ribs |
| **NEW** `armElevation*` | bottom → top | about 165° → 30–50° | should | arms sweep down to the sides |
| **NEW** `scapSet` | start of each rep | shoulder joints rise 3–6 cm from the dead hang **while both elbows are still ≥ 165°** | should | shoulder blades first |
| **NEW** `shrug*` | set, top | shoulders 2–6 cm further from the ears than at the dead hang (by the end of the set and at the top) | should | shoulder blades pulled down, not hunched |
| **NEW** `gripWidth` | all | palm centres 1.35–1.65× the model's shoulder joint distance (must ≤ 1.9×). The shoulder joints move closer when the blades retract, so the ratio rises during the rep; every frame must stay in range | should | the right grip; > 1.9× is a wide-grip pull-up |
| `palm*` vs bar | all | palms stay on the bar (≤ 1 cm off, no sliding along it) | must | hands don't leave or slide |
| `trunk` | top | 8–15° lean back (should ≤ 20) | should | chest to the bar, not a swing |
| `hip*` | all | ≥ 160° (hollow); or stays within 10° of its start (bent-knee style) | should | legs still, no kick |
| `knee*` | all | constant within 10° for the chosen style | should | no cycling legs |
| **NEW** `sway` | all | pelvis travels ≤ 5 cm front-to-back | should | no swinging or kipping |
| `toeH*` | all | ≥ 0.10 m | must | feet off the floor |
| `neck` / `gaze` | top | head tilt up ≤ 15° | should | no chin-jutting to "reach" the bar |
| **NEW** lat length fall | hang → top | ≥ 0.25 | must | works the target muscle |
| **NEW** biceps length fall | hang → top | ≥ 0.15 | should | |
| timing | per rep | pull 0.8–1.2 s; lower ≥ 1.3 s, and lowering ≥ 1.3× pull | should | controlled lowering |

## Symmetry

Both sides mirror each other (no half-cycle shift).

| Measure | Tolerance |
|---|---|
| Palm positions on the bar | ≤ 3 cm |
| Elbow angles | within 8° |
| Shoulder heights | within 2 cm |
| Feet | ≤ 4 cm |
| Body twist about the vertical | ≤ 6° |
| Body roll | ≤ 4° |

## Common mistakes

| Mistake | Looks like (numbers) |
|---|---|
| Half reps at the bottom | bottom `elbow` < 155° |
| Half reps at the top | `chinOverBar` < 0 |
| Kicking or swinging | `sway` > 5 cm, `hip` or `knee` changing > 10° |
| Shrugging at the top | `shrug` change < 2 cm |
| Chin-jutting | head tilt up > 15° or head forward > 4 cm at the top |
| Dropping | lowering < 1.0 s |
| Uneven pull | elbow difference > 8°, shoulder height difference > 2 cm |
| No shoulder set | elbows bend before the body has risen 2 cm |

## Highlighting

- **Primary:** lats, biceps.
- **Secondary:** upper-back, forearms, shoulders, abs.
- **Suggestion:** lats and biceps brightest during the pull; upper-back lit from the shoulder set onward;
  forearms and abs steady throughout.

## Notes for the app text

Accurate as is ("just wider than shoulders" matches the grip ratio). Optional additions:
- a mistake: "Craning your chin to reach the bar → pull your chest up instead"
- a mistake: "Shrugging at the top → keep shoulders away from ears"
