# Glute Bridges (`glute-bridges`)

## At a glance

She lies on her back with knees bent and feet flat. She presses through her heels to lift her hips until
shoulders, hips and knees form one straight line, squeezes her glutes for a beat, then lowers with control.

- **Type:** strength rep. 12–20 reps in strength; 40 s in warm-up or HIIT.
- **Variant:** bodyweight, both feet down, arms on the floor.

## Setup

- **Back:** flat on the mat. Head resting, neck long, chin slightly tucked.
- **Knees:** bent about 80–90°, pointing at the ceiling. Kept the same width as the feet.
- **Feet:** flat, hip-width (ankles 15–30 cm apart), toes forward or slightly out (≤ 15°). The heels sit
  25–35 cm from the glutes, about where the fingertips reach with the arms by the sides.
- **Arms:** long by the sides, palms down on the floor, about 15–25° out from the body.
- **Core:** ribs down (no gap under the lower back), a light brace.

## Movement (one rep about 3.5 s)

1. **Lift (about 1.0 s):** press through the heels and the whole foot. The pelvis tips slightly under
   (tail tucks). The hips rise until knees, hips and shoulders line up. The shins end close to vertical.
2. **Squeeze (about 0.5 s):** hold at the top, glutes tight. Ribs stay down: no arching past straight.
3. **Lower (about 1.5 s):** controlled; the hips travel straight back down.
4. **Touch (about 0.3 s):** the hips lightly touch or hover just above the floor, then the next rep.

The hips move as one unit with the ribs down; it isn't a vertebra-by-vertebra roll. That is the "spinal
bridge" mobility drill, a different exercise.

## Muscles

| Group | How it works | Driven by |
|---|---|---|
| **glutes** (primary) | **shorten** on the lift, **hold** at the top, **lengthen** (eccentric) on the way down | hip extension from about 130° to 175–185° |
| **hamstrings** (secondary) | shorten / hold, assisting hip extension | hip extension. They work more the further the feet are from the hips. |
| **abs** (secondary) | **hold**: stop the lower back arching | stays roughly constant |
| **lower-back** (secondary) | **hold**: stabilise | should NOT do the lifting (see mistakes) |

**Muscle-length estimate for the audit (NEW).** Glute max length relative to standing:

`L ≈ 1 + 0.0028 × (180 − hip)`

The factor comes from a hip moment arm of about 6 cm over a 35 cm muscle. Bottom (hip ≈ 130°): L ≈ 1.14;
top (hip ≈ 178°): L ≈ 1.01.

**The check:** L falls by at least 0.08 from bottom to top. The glutes must visibly *shorten* through
each rep.

## Measurable targets

| Metric | Phase | Target | Severity | Why |
|---|---|---|---|---|
| `pelvisH` | range | 0.18–0.30 m (must ≥ 0.15) | must | the hips clearly rise and fall |
| `pelvisH` | bottom | ≤ 0.13 m | should | the hips come back down to nearly touching |
| `hip*` | top (max) | 170–188° | must ≥ 165 | the straight line at the top |
| `hip*` | all | ≤ 192° | should | no arching past the line |
| `hip*` | bottom (min) | 120–140° | should | the hips flex at the bottom |
| `knee*` | top | 80–100° | should | shins near vertical (feet in the right place) |
| `knee*` | all | 65–110° | should | knees stay bent |
| **NEW** `shin*` | top | ≤ 15° from vertical | nice | correct foot distance |
| `shoulderH*` | all | ≤ 0.12 m | must ≤ 0.20 | the shoulder blades stay on the floor. She bridges from the shoulders, not the neck. |
| `heelH*`, `toeH*` | all | ≤ 0.03 m | should | whole foot flat; no rising onto the toes |
| `stance` | all | 0.15–0.30 m | should | feet hip-width |
| **NEW** `kneeWidth` | top | knee distance ÷ ankle distance = 0.9–1.3 | should | knees don't cave in or fall open |
| `palmH*` | all | ≤ 0.04 m | should | arms resting on the floor |
| `neck` | all | ≤ 25° | should | head resting, not lifting |
| **NEW** `ribFlare` | top | chest (Spine2) ≤ 6 cm above the shoulder–knee line | should | ribs down; no lumbar arch |
| **NEW** glute length fall | bottom → top | ≥ 0.08 | must | the target muscle shortens |
| timing | per rep | lift 0.8–1.2 s, top hold ≥ 0.3 s, lower ≥ 1.2 s | should | controlled lowering and a visible squeeze |

## Symmetry

Both sides mirror each other (no half-cycle shift).

| Measure | Tolerance |
|---|---|
| Hip angles | within 5° |
| Knee angles | within 6° |
| Pelvis roll (hips level side to side) | ≤ 3 cm height difference between the hip joints |
| Feet | mirror distance ≤ 4 cm |
| Palms | mirror distance ≤ 5 cm |

## Common mistakes

| Mistake | Looks like (numbers) |
|---|---|
| Arching the lower back at the top | `hip` > 192°, or `ribFlare` > 6 cm |
| Feeling it in the hamstrings: feet too far away | `knee` > 110° at the top, `shin` > 20° |
| Feet too close, so the quads take over and the heels lift | `knee` < 70°, `heelH` > 3 cm |
| Half reps | `pelvisH` range < 15 cm or top `hip` < 165° |
| Knees caving in or falling out | `kneeWidth` outside 0.9–1.3 |
| Shoulders or neck lifting | `shoulderH` > 12 cm, `neck` > 25° |
| Dropping fast | lower phase < 0.8 s |
| Uneven hips | hip joints differ in height by > 3 cm |

## Highlighting

- **Primary:** glutes.
- **Secondary:** hamstrings, lower-back, abs.
- **Suggestion:** glutes brightest during the lift and squeeze, softer on the way down.

## Notes for the app text

- **Change the cue** "Lower slowly, one vertebra at a time" to **"Lower with control until your hips just
  touch"**. Segmental rolling belongs to the spinal-bridge drill and fights the ribs-down cue.
  (Changed in `exercises.js`.)
- The rest is accurate. `pattern: 'hinge'` is fine for the workout builder: it is a hip-extension pattern.
