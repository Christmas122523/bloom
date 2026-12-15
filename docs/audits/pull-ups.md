# Number check: pull-ups

- **Verdict: PASS**  (audit's own verdict: pass, score 0)
- Spec: `docs/specs/pull-ups.md` v2.1 · targets: `dev/spec-targets/pull-ups.mjs`
- Audit run: `dev/audit/out/mv-pullv21.json` from 2026-12-14T08:19:54.479Z, 193 frames over 3.20 s
- Phases found from the motion: set ends 0.30 s · top 1.17–1.52 s · arms straight again 2.92 s

## 1. Data sanity

| Check | | Result |
|---|---|---|
| Frames exported | ✓ | 193 frames |
| Time runs forward evenly | ✓ | 0 → 3.20 s |
| Loop length matches the spec | ✓ | 3.20 s (spec 3–3.5 s) |
| Loop closes (last frame = first) | ✓ | closed |
| No frame-to-frame jumps | ✓ | smooth |

## 2. Spec targets

| Row | Measured | Target | | Severity if missed | Audit reads |
|---|---|---|---|---|---|
| Chin above the bar top surface at the top | 1.6 cm | 0.0–8.0 cm | ✓ | must | 1.7 cm ✓ |
| Pelvis travel, hang to top | 47.7 cm | 42.0–55.0 cm (limit ≥ 38.0 cm) | ✓ | should | 47.7 cm ✓ |
| Elbow at the dead hang (right) | 170.5° | 165.0–180.0° (limit 155.0–180.0°) | ✓ | should | 170.5° ✓ |
| Elbow at the dead hang (left) | 170.5° | 165.0–180.0° (limit 155.0–180.0°) | ✓ | should | 170.5° ✓ |
| Elbow at the top (right) | 52.4° | 50.0–80.0° | ✓ | should | 52.3° ✓ |
| Elbow at the top (left) | 52.3° | 50.0–80.0° | ✓ | should | 52.3° ✓ |
| Arm elevation at the dead hang (right) | 165.0° | 160.0–170.0° | ✓ | should | 165.0° ✓ |
| Arm elevation at the dead hang (left) | 165.0° | 160.0–170.0° | ✓ | should | 165.0° ✓ |
| Arm elevation at the top (right) | 48.0° | 30.0–50.0° | ✓ | should | 47.7° ✓ |
| Arm elevation at the top (left) | 47.9° | 30.0–50.0° | ✓ | should | 47.7° ✓ |
| Shoulder set: rise with straight arms | 3.3 cm | 3.0–6.0 cm | ✓ | should | 3.2 cm ✓ |
| Shoulder set: elbows stay straight | 166.2° | 165.0–180.0° | ✓ | should | 168.0° ✓ |
| Shoulder set: shoulders drop from the ears (vs hang) (right) | 2.8 cm | 2.0–6.0 cm | ✓ | should | — |
| Shoulder set: shoulders drop from the ears (vs hang) (left) | 2.8 cm | 2.0–6.0 cm | ✓ | should | — |
| Top: shoulders down from the ears (vs hang) (right) | 2.9 cm | 2.0–6.0 cm | ✓ | should | — |
| Top: shoulders down from the ears (vs hang) (left) | 2.9 cm | 2.0–6.0 cm | ✓ | should | — |
| Grip, palms vs shoulder joints | 1.64 x | 1.35–1.65 x (limit 0.00–1.90 x) | ✓ | should | 1.64 x ✓ |
| Grip, narrowest | 1.38 x | 1.35–1.65 x | ✓ | should | 1.38 x ✓ |
| Palm centre off the bar axis (right) | 0.6 cm | 0.0–1.0 cm | ✓ | must | 0.6 cm ✓ |
| Palm centre off the bar axis (left) | 0.6 cm | 0.0–1.0 cm | ✓ | must | 0.6 cm ✓ |
| Palm slide along the bar (right) | 0.0 cm | 0.0–1.0 cm | ✓ | must | 0.0 cm ✓ |
| Palm slide along the bar (left) | 0.0 cm | 0.0–1.0 cm | ✓ | must | 0.0 cm ✓ |
| Hand mesh inside the bar | 0.7 mm | 0.0–3.0 mm | ✓ | should | 0.7 mm ✓ |
| Lean back at the top | 13.0° | 8.0–15.0° (limit 0.0–20.0°) | ✓ | should | 13.0° ✓ |
| Lean at the dead hang | 3.2° | 0.0–5.0° | ✓ | should | 3.2° ✓ |
| Hip, lowest (hollow body) (right) | 168.4° | 165.0–172.0° (limit 160.0–180.0°) | ✓ | should | 168.4° ✓ |
| Hip, lowest (hollow body) (left) | 168.4° | 165.0–172.0° (limit 160.0–180.0°) | ✓ | should | 168.4° ✓ |
| Hip, highest (hollow body) (right) | 169.1° | 165.0–172.0° | ✓ | should | 169.1° ✓ |
| Hip, highest (hollow body) (left) | 169.1° | 165.0–172.0° | ✓ | should | 169.1° ✓ |
| Knee, most bent (straight legs) (right) | 177.0° | 170.0–180.0° | ✓ | should | 177.0° ✓ |
| Knee, most bent (straight legs) (left) | 177.0° | 170.0–180.0° | ✓ | should | 177.0° ✓ |
| Knee change over the rep (right) | 0.0° | 0.0–10.0° | ✓ | should | 0.0° ✓ |
| Knee change over the rep (left) | 0.0° | 0.0–10.0° | ✓ | should | 0.0° ✓ |
| Front-to-back pelvis travel | 4.8 cm | 0.0–5.0 cm | ✓ | should | 4.8 cm ✓ |
| Toes above the floor | 13.3 cm | ≥ 10.0 cm | ✓ | must | 13.3 cm ✓ |
| Toe joint above the floor (right) | 11.8 cm | ≥ 10.0 cm | ✓ | must | 11.8 cm ✓ |
| Toe joint above the floor (left) | 11.8 cm | ≥ 10.0 cm | ✓ | must | 11.8 cm ✓ |
| Head tilt up at the top | 0.8° | ≤ 15.0° | ✓ | should | 0.8° ✓ |
| Lat length fall, hang → top (right) | 0.41 | ≥ 0.25 | ✓ | must | 0.41 ✓ |
| Lat length fall, hang → top (left) | 0.41 | ≥ 0.25 | ✓ | must | 0.41 ✓ |
| Biceps length fall, hang → top (right) | 0.24 | ≥ 0.15 | ✓ | should | 0.24 ✓ |
| Biceps length fall, hang → top (left) | 0.24 | ≥ 0.15 | ✓ | should | 0.24 ✓ |
| Pull time (set end → top) | 0.87 s | 0.80–1.20 s | ✓ | should | 0.87 s ✓ |
| Lowering time (top → straight arms) | 1.40 s | 1.30–1.90 s (limit ≥ 1.00 s) | ✓ | should | 1.40 s ✓ |
| Lowering ÷ pull | 1.62 x | ≥ 1.30 x | ✓ | should | 1.61 x ✓ |
| Pause at the top | 0.35 s | 0.10–0.40 s | ✓ | nice | — |

## 3. Symmetry (worst frame)

| Measure | Worst | Limit | |
|---|---|---|---|
| Palm positions mirror | 0.0 cm | ≤ 3.0 cm | ✓ |
| Elbow angles match | 0.4° | ≤ 8.0° | ✓ |
| Shoulder heights match | 0.1 cm | ≤ 2.0 cm | ✓ |
| Feet mirror | 0.0 cm | ≤ 4.0 cm | ✓ |
| Body twist | 0.1° | ≤ 6.0° | ✓ |
| Body roll | 0.2° | ≤ 4.0° | ✓ |

## 4. Key-pose timeline (guide, not pass/fail)

Measured value, then the spec's value. ✗ = further off than elbow ±10, arm ±10, rise ±3, chinClear ±3, trunk ±3, hip ±5.

| t (s) | Moment | elbow | arm | rise | chinClear | trunk | hip |
|---|---|---|---|---|---|---|---|
| 0.00 | dead hang | 171 / 172 | 165 / 170 | 0 / 0 | -45 / -42 | 3 / 3 | 169 / 170 |
| 0.25 | shoulder set done | 168 / 168 | 152 / 157 | 3 / 4 | -39 / -38 | 5 / 4 | 169 / 170 |
| 0.70 | mid pull | 83 / 85 | 104 / 105 | 22 / 23 | -19 / -20 | 9 / 8 | 169 / 170 |
| 1.20 | top | 52 / 55 | 48 / 45 | 44 / 45 | 2 / 3 | 13 / 12 | 169 / 168 |
| 1.45 | top ends | 52 / 55 | 48 / 45 | 44 / 45 | 2 / 3 | 13 / 12 | 169 / 168 |
| 2.30 | mid lower | 86 / 85 | 108 / 105 | 21 / 23 | -21 / -20 | 8 / 8 | 168 / 170 |
| 3.00 | arms straight | 168 / 168 | 153 / 157 | 3 / 4 | -39 / -38 | 5 / 4 | 169 / 170 |
| 3.20 | dead hang → loop | 171 / 172 | 165 / 170 | 0 / 0 | -45 / -42 | 3 / 3 | 169 / 170 |

## 5. Agreement with the audit

Every row the audit also checks reads the same value and verdict (within 5%).

Audit checks with no spec row (fine if visual-only): Head pivot to shoulder at top (>= 4) (right); Head pivot to shoulder at top (>= 4) (left); Shoulder set: shoulders drop from the ears (vs hang) (2 to 6) (right); Shoulder set: shoulders drop from the ears (vs hang) (2 to 6) (left); Top: shoulders down from the ears (vs hang) (2 to 6) (right); Top: shoulders down from the ears (vs hang) (2 to 6) (left).

## 6. Not measurable yet (check on the phone)

- Elbows travel about 20° in front of the body (no elbow-forward metric)
- Head forward ≤ 4 cm at the top (no head-forward metric)
- Muscle highlighting timing (lats/biceps brightest in the pull) — visual check

## Misses

None.
