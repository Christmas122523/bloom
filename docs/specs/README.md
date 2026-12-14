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
