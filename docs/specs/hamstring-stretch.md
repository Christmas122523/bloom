# Seated Hamstring Stretch (`hamstring-stretch`)

## At a glance

She sits on the floor with long legs. She hinges forward from the hips with a long spine and slides her
hands down her legs toward her feet. She holds while breathing, deepening a little on each breath out, then
rolls back up.

- **Type:** static stretch (cooldown), held 45 s in the app. The demo loop shows the fold in and out.
- **Variant:** seated, both legs together, on a mat.

> **Mismatch to fix:** the audit card in use (`standing-forward-fold`) and the video pilot show a
> **standing** fold. The app's exercise is **seated**. Either animate the seated version to this spec, or
> add a separate standing-fold exercise; a standing clip should not stand in for this one. The standing fold
> is described at the end for reference.

## Setup

- **Seat:** on the sitting bones, pelvis upright (not tucked under), on a mat.
- **Legs:** straight out in front, together or up to hip-width. Kneecaps point at the ceiling. Knees are
  straight or softly bent, never pushed back past straight.
- **Feet:** upright, toes toward the ceiling, heels on the floor. Pulling the toes back adds a calf stretch.
- **Torso:** tall, chest lifted, shoulders relaxed down.
- **Arms:** start by the sides or reaching up overhead on the in-breath.
- **Head:** in line with the spine, eyes forward.

## Movement (demo loop about 10 s)

1. **Sit tall (1.5 s):** breathe in, arms reach up, spine lengthens.
2. **Hinge (2.5 s):** breathe out. The pelvis tips forward and leads; the chest travels toward the thighs.
   The hands come down and slide along the legs: knees, then shins, then ankles or feet. The spine stays
   long. Only at the very end does the upper back round slightly and the head relax down.
3. **Hold and deepen (about 3 s in the loop):** small breathing motion. Each breath out sinks the trunk
   3–8° further and the hands slide 3–6 cm. No bouncing.
4. **Roll up (2.5 s):** the hands walk back along the shins, she rolls up to sit tall, the head comes up
   last.

All movement is slow and smooth. A stretch has no fast parts.

## Muscles

| Group | How it works | Driven by |
|---|---|---|
| **hamstrings** (primary) | **lengthen**, passive stretch | hip flexion (torso folding over the thigh) with the knee straight. Bending the knee shortens them again, so knees bent below about 150° takes the stretch away. |
| **calves** (secondary) | **lengthen**, only if the toes are pulled back | ankle dorsiflexion with the knee straight (gastrocnemius) |
| **lower-back** (secondary) | **lengthen**, mild | lumbar flexion at the end of the fold |

**Muscle-length estimate for the audit (NEW).** Hamstring length relative to standing:

`L ≈ 1 + 0.0024 × (180 − hip) − 0.0013 × (180 − knee)`

Angles are in degrees. The factors come from typical moment arms, about 5.5 cm at the hip and 3 cm at the
knee, over a 40 cm muscle.

- Sitting tall with straight legs (hip ≈ 90°, knee ≈ 175°): L ≈ 1.21.
- A good fold (hip ≈ 35°, knee ≈ 170°): L ≈ 1.33.

**The check:** L rises by at least 0.08 from sit-tall to fold. It's a *rise*, not an absolute value,
because sitting alone already stretches the hamstrings.

## Measurable targets

| Metric | Phase | Target | Severity | Why |
|---|---|---|---|---|
| `pelvisH` | all | 0.06–0.16 m | must | sitting on the floor the whole time |
| `heelH*` | all | ≤ 0.04 | should | heels on the floor |
| `trunk` | start | ≤ 12° | should | sits tall before folding |
| `trunk` | fold (max) | 45–70° | must ≥ 40 | clearly folds forward. Past 75° is unusually flexible for this demo |
| `hip*` | fold (min) | 25–50° | must ≤ 60 | the fold happens at the hips |
| **NEW** `pelvisTilt` | fold | ≥ 15° forward of sit-tall, and ≥ 40% of the trunk change | should | hinge from the hips, not just rounding the back |
| `spine` | fold | ≤ 25° | should | long spine; slight upper-back rounding only |
| `knee*` | all | ≥ 155° (soft is fine) | must ≥ 145 | below that the hamstrings go slack |
| `kneeHyper*` | all | ≤ 5° | should | knees not forced back |
| `stance` | all | 0.05–0.30 m | should | legs together to hip-width; not a straddle |
| **NEW** `footTurnOut*` | all | ≤ 30° | nice | toes point up, not flopped outward |
| `palmH*` | fold | ≤ 0.20 m, resting on or within 3 cm of the legs | should | hands on the legs, not floating |
| **NEW** `reach*` | fold | palm at or past mid-shin (≥ 50% of the way from knee to ankle) | should | a real reach |
| **NEW** `elbow*` | fold | ≥ 150° | should | arms long and relaxed |
| **NEW** `shrug*` | all | shoulder ≤ 2 cm above its sit-tall height relative to the neck | nice | shoulders down, away from the ears |
| `neck` | all | ≤ 25° | should | head in line with the spine |
| `gaze` | fold | ≤ 20° | should | not craning to look forward |
| `trunk` | range over loop | ≥ 35° | should | the loop shows the fold in and out |
| **NEW** hamstring length rise | sit-tall → fold | ≥ +0.08 | must | it actually stretches the target muscle |
| jitter / jolt | all | jolt limit ≈ 6 m/s² | should | slow and smooth; no bounce |

## Symmetry

Both sides mirror each other (no half-cycle shift).

| Measure | Tolerance |
|---|---|
| Palms (mirror distance in the pelvis frame) | ≤ 4 cm |
| Elbow angles | within 10° |
| Knee angles | within 8° |
| Ankle positions | ≤ 4 cm |
| Shoulder heights | within 2 cm |
| Torso twist | ≤ 8° |

## Common mistakes

| Mistake | Looks like (numbers) |
|---|---|
| Rounding the upper back instead of hinging | `spine` > 30° while the pelvis tilts forward < 10° |
| Bent knees to reach the toes | `knee` < 145° |
| Locked knees | `kneeHyper` > 5° |
| Bouncing | trunk oscillates ≥ 5° faster than 1 per second, or jolt > 6 m/s² |
| Craning the neck | `gaze` > 20° |
| Shrugging | `shrug` > 2 cm |
| Reaching unevenly or twisting | palm mirror error > 4 cm, or twist > 8° |

## Highlighting

- **Primary:** hamstrings.
- **Secondary:** calves, lower-back.
- **Suggestion:** the highlight could grow with the stretch (hamstring length rise), brightest in the
  fold.

## Notes for the app text

The current text is accurate. Two optional improvements:
- Add to the cues: "Pull your toes toward you to stretch your calves too". This makes the calves
  secondary honest.
- Add to the mistakes: "Locking your knees back → keep them soft".

---

## Reference: the standing forward fold (not in the app today)

Only needed if a standing fold is added as its own exercise.

**Setup and movement.** Feet hip-width (`stance` 0.15–0.30 m), knees soft (≥ 155°), hinge at the hips. The
torso hangs past horizontal (`trunk` 100–130°, head 25+ cm below the pelvis). The neck is loose, and the
arms hang straight down from the shoulders under gravity:
- shoulder→palm within 20° of vertical
- elbows ≥ 150°
- no outward bow: elbow ≤ 4 cm sideways off the shoulder–wrist line
- hands mirrored within 4 cm, or holding opposite elbows

Weight over mid-foot (`pelvisOverFeet` ≤ 0.12 m). Heels down.

**Motion.** Roll up slowly with the head last. A fold that only holds still for the whole loop isn't a
demo of the movement: require a `trunk` range ≥ 40° over the loop, or a visible breathing deepen of 5° or
more.
