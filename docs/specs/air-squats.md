# Air Squats (`air-squats`)

## At a glance

She stands with feet about shoulder-width, sits her hips back and down until her thighs are about level
with the floor, reaching her arms forward for balance, then stands back up tall. Heels stay down the whole
time.

- **Type:** strength rep, bilateral, knee- and hip-dominant (the "squat" pattern).
- **Variant:** bodyweight, arms reach forward on the way down and return to the sides at the top.

## Setup (standing)

- **Feet:** ankle centres 30–38 cm apart (about 1.0–1.15× shoulder joint distance). Toes turned out 15–30°.
  Weight spread over the whole foot.
- **Legs:** straight but not locked (knees 175–180°).
- **Trunk:** tall, 0–5° from vertical. Ribs down, slight natural arch in the low back.
- **Arms:** relaxed by her sides.
- **Head:** neutral, eyes forward.

## Movement (one rep about 2.4 s)

1. **Down (about 1.2 s, smooth):** hips and knees bend together. The hips move back as the knees move
   forward over the toes. The trunk leans forward as the hips go back, keeping her balance over the middle
   of the foot. The arms rise forward to shoulder height by the bottom.
2. **Bottom (about 0.15 s):** thighs about level with the floor (slightly above is fine), heels down, knees
   pointing the same way as the toes, back flat.
3. **Up (about 0.9 s, a bit quicker):** push the floor away. Hips and knees straighten together, so the
   trunk angle and hips rise at the same rate (the hips don't shoot up first). Arms lower back to the sides.
4. **Top (about 0.15 s):** standing tall, glutes squeezed, then the next rep.

## Key poses

Side-view angles (see the geometry in the README). Shin and thigh angles are from vertical, forward
positive. `armFlex` is shoulder flexion: 0 = arm by the side, 90 = straight forward at shoulder height.

| t (s) | Moment | `hip` | `knee` | `trunk` | thigh | shin | `armFlex` | `pelvisH` |
|---|---|---|---|---|---|---|---|---|
| 0.00 | top | 177 | 177 | 3 | 0 | 3 | 5 | 0.88 |
| 0.40 | hips start back | 150 | 153 | 15 | 15 | 12 | 40 | 0.86 |
| 0.80 | halfway down | 105 | 108 | 30 | 45 | 27 | 75 | 0.72 |
| 1.20 | bottom | 60 | 68 | 40 | 80 | 32 | 90 | 0.49 |
| 1.35 | bottom ends | 60 | 68 | 40 | 80 | 32 | 90 | 0.49 |
| 1.80 | halfway up | 105 | 108 | 30 | 45 | 27 | 60 | 0.72 |
| 2.25 | top | 177 | 177 | 3 | 0 | 3 | 5 | 0.88 |
| 2.40 | loop | = 0.00 | | | | | | |

- The feet and heels don't move at all.
- From the front, the knees travel out over the 2nd–3rd toes; they never move inward.
- The pelvis moves straight down and back, with no side shift.

## Muscles

| Group | How it works | Driven by |
|---|---|---|
| **quads** (primary) | **lengthen** on the way down, **shorten** on the way up | knee bending from about 177° to 68° |
| **glutes** (primary) | lengthen down, shorten up | hip bending (`hip` 177° → 60°) |
| **adductors** (secondary) | lengthen down, shorten up (the big one also extends the hip) | hip bending, especially with toes out |
| **hamstrings** (secondary) | **hold**: their length barely changes because both hip and knee bend | hip and knee together |
| **calves** (secondary) | hold: keep the heels down and the shins steady | ankle bending (shin 3° → 32°) |
| **abs** (secondary) | hold: brace the trunk | constant |

**Muscle-length estimates for the audit (NEW):**

- **Quads:** `L ≈ 1 + 0.0025 × (180 − knee)`. Top ≈ 1.01; bottom (68°) ≈ 1.28. **Check:** rises by at
  least 0.20 from top to bottom.
- **Glutes:** `L ≈ 1 + 0.0028 × (180 − hip)`. Bottom (60°) ≈ 1.34. **Check:** rises by at least 0.25.
- **Hamstrings:** with the existing formula, change stays within ±0.08 (they're not the target).

## Measurable targets

| Metric | Phase | Target | Severity | Why |
|---|---|---|---|---|
| `knee*` | bottom | 60–80° (must ≤ 100) | must | a real squat, not a quarter squat |
| `hip*` | bottom | 50–75° (must ≤ 95) | must | hips sit back and down |
| `pelvisH` | range | 0.33–0.45 m (must ≥ 0.28) | must | depth |
| `knee*`, `hip*` | top | ≥ 172° | should | stands all the way up |
| `trunk` | bottom | 25–45° (must ≤ 55) | should | balanced lean, not folding over |
| `trunk` | top | ≤ 8° | should | stands tall |
| `spine` | all | ≤ 15° (must ≤ 25) | must | flat back |
| `heelH*` | all | stays within 1 cm of its standing value | must | heels down |
| `stance` | all | 0.30–0.38 m, changes ≤ 1 cm | should | feet still, shoulder-width |
| **NEW** `toeOut*` | all | 15–30° | nice | natural foot angle |
| **NEW** `kneeTrack*` | bottom | knee joint over or slightly outside the line from hip to 2nd toe; inward by ≤ 2 cm (must ≤ 4) | must | knees don't cave in |
| **NEW** `comOverFeet` | all | balance point (0.5 × pelvis + 0.3 × chest + 0.2 × head, horizontally) stays between heel and toe joints | must | she'd fall over otherwise |
| **NEW** shin vs trunk | bottom | shin angle within 15° of trunk angle | should | the "parallel shin and back" sign of a balanced squat |
| **NEW** `armFlex*` | bottom | 75–100° | nice | arms forward as a counterweight |
| `neck` / `gaze` | all | ≤ 20° | should | neutral head |
| **NEW** quads length rise | top → bottom | ≥ 0.20 | must | works the target muscle |
| **NEW** glute length rise | top → bottom | ≥ 0.25 | should | |
| timing | per rep | down 1.0–1.4 s; up 0.7–1.1 s; down ≥ up | should | controlled |

## Symmetry

Both sides mirror each other (no half-cycle shift).

| Measure | Tolerance |
|---|---|
| Knee angles | within 6° |
| Hip angles | within 6° |
| Pelvis side shift | ≤ 2 cm from the midpoint of the feet |
| Pelvis tilt (one hip lower) | ≤ 3° |
| Foot positions and turn-out | ≤ 2 cm, ≤ 5° |
| Arms | within 8° |

## Common mistakes

| Mistake | Looks like (numbers) |
|---|---|
| Heels lifting | `heelH` rises > 1 cm |
| Knees caving in | `kneeTrack` inward > 2 cm |
| Too shallow | bottom `knee` > 100° |
| Folding over | `trunk` > 55° or `spine` > 25° |
| Hips shoot up first | on the way up, `trunk` increases by > 8° before `knee` passes 110° |
| Shifting to one side | pelvis side shift > 2 cm |
| Dropping fast | down < 0.7 s |

## Highlighting

- **Primary:** quads, glutes.
- **Secondary:** adductors, hamstrings, calves, abs.
- **Suggestion:** quads and glutes brightest at the bottom and through the way up; abs steady.

## Notes for the app text

Accurate as is. "Reach arms forward as hips sit back" matches the key poses.
