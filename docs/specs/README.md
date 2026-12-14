# Exercise specs

Each exercise has one file here, written by the logic lane (Claude Code) from exercise science. A spec is the
single source of truth for **how the exercise is done and what it must look like**. Astra turns it into
animation and movement-audit checks; the app's text (`js/data/exercises.js`: cues, mistakes, muscles) must
agree with it.

## What a spec contains

1. **At a glance**: the exercise in two sentences, its type (strength rep, isometric hold, stretch, cardio)
   and the variant shown.
2. **Setup**: start position, body part by body part.
3. **Movement**: phases in order, with timing.
3b. **Key poses**: a timeline table of joint angles and heights at each key moment of one loop, so the
   motion can be built from scratch on any model without an existing clip. Values between rows are smooth
   (ease in and out) unless the spec says otherwise.
4. **Muscles**: which work and *how*.
   - **shorten**: concentric, lifting.
   - **lengthen**: eccentric (lowering) or a passive stretch.
   - **hold**: isometric, stabilising.

   Each muscle also names the joint actions that drive it. This lets the audit estimate muscle length from
   joint angles ("does it actually work the target muscle?").
5. **Measurable targets**: a table the audit can check, where every row states:
   - a metric
   - a phase (`start`, `bottom`, `top`, `fold`, `all`, `range`)
   - a target range
   - a severity:
     - **must**: the exercise is wrong without it (audit sev 3)
     - **should**: good form (sev 2)
     - **nice**: polish (sev 1)
6. **Symmetry**: what mirrors left/right, and the tolerance.
7. **Common mistakes**: each with what it looks like as a number, so the audit can detect it.
8. **Highlighting**: primary and secondary muscle groups, using the 16 names in `MUSCLES`.
9. **Notes for the app text**: anything in `exercises.js` that should change.

## Metric conventions

These are the movement audit's metrics, from `dev/movement-cards.js`:

- **Angles:**
  - `hip`: torso–thigh angle; 180 = straight line, below = flexed.
  - `knee`: thigh–shin angle; 180 = straight.
  - `trunk`: pelvis→neck from vertical; 0 = upright, 90 = horizontal.
  - `spine`: rounding; the angle between the lower and upper back.
  - `neck`, `gaze`: head vs torso.
- **Heights:** in metres above the floor (`pelvisH`, `palmH`, `heelH`, …).
- **Distances:**
  - `stance`: distance between the ankles.
  - `pelvisOverFeet`: horizontal distance from the pelvis to the midpoint of the ankles.
- **Sides:** suffix `1` = her right, `2` = her left. `*` = check each side.

Metrics marked **NEW** don't exist in the audit yet; each spec says how to measure them. The figure is
165 cm tall, so body measurements are scaled to that height.

Numbers describe an **average, reasonably fit woman** doing the demo version, not an elite athlete.

## Body proportions (165 cm figure)

Use these to turn angles into positions. If the model's own segment lengths differ, keep the angles and
scale the heights and distances to the model; ratios matter more than absolute values.

| Segment | Length | Segment | Length |
|---|---|---|---|
| thigh (hip joint → knee) | 0.40 m | upper arm (shoulder → elbow) | 0.31 m |
| shin (knee → ankle) | 0.41 m | forearm (elbow → wrist) | 0.24 m |
| ankle joint height | 0.07 m | shoulder joint → palm centre | about 0.60 m |
| standing hip joint height | about 0.88 m | standing shoulder joint height | about 1.35 m |
| hip joint distance (left–right) | 0.17 m | shoulder joint distance (left–right) | 0.33 m |

**Sagittal geometry** (side view, everything measured from vertical, forward = positive):
- `hip` = 180 − thigh angle − trunk angle
- `knee` = 180 − thigh angle − shin angle (shin tilting forward = knee ahead of ankle)
- `pelvisH` ≈ ankle height + shin × cos(shin angle) + thigh × cos(thigh angle)

Key-pose tables are built to satisfy these, so a pose that breaks them has a typo.
