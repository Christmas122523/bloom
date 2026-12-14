# Number check: pull-ups

- **Verdict: FIX**  (audit's own verdict: pass, score 0)
- Spec: `docs/specs/pull-ups.md` v2.1 · targets: `dev/spec-targets/pull-ups.mjs`
- Audit run: `dev/audit/out/mv-logiccheck.json` from 2026-12-14T07:53:45.838Z, 193 frames over 3.20 s
- Phases found from the motion: set ends 0.32 s · top 1.17–1.52 s · arms straight again 2.88 s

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
| Elbow at the dead hang (right) | 171.0° | 165.0–180.0° (limit 155.0–180.0°) | ✓ | should | 171.0° ✓ |
| Elbow at the dead hang (left) | 171.0° | 165.0–180.0° (limit 155.0–180.0°) | ✓ | should | 171.0° ✓ |
| Elbow at the top (right) | 52.4° | 50.0–80.0° | ✓ | should | 52.4° ✓ |
| Elbow at the top (left) | 51.5° | 50.0–80.0° | ✓ | should | 51.5° ✓ |
| Arm elevation at the dead hang (right) | 164.8° | 160.0–170.0° | ✓ | should | 164.8° ✓ |
| Arm elevation at the dead hang (left) | 164.8° | 160.0–170.0° | ✓ | should | 164.8° ✓ |
| Arm elevation at the top (right) | 47.4° | 30.0–50.0° | ✓ | should | 47.2° ✓ |
| Arm elevation at the top (left) | 45.3° | 30.0–50.0° | ✓ | should | 45.0° ✓ |
| Shoulder set: rise with straight arms | 3.1 cm | 3.0–6.0 cm | ✓ | should | 3.0 cm ✓ |
| Shoulder set: elbows stay straight | 166.2° | 165.0–180.0° | ✓ | should | 168.0° ✓ |
| Shoulder set: shoulders drop from the ears (vs hang) (right) | 1.1 cm | 2.0–6.0 cm | ✗ should | should | — |
| Shoulder set: shoulders drop from the ears (vs hang) (left) | 1.1 cm | 2.0–6.0 cm | ✗ should | should | — |
| Top: shoulders down from the ears (vs hang) (right) | 2.7 cm | 2.0–6.0 cm | ✓ | should | — |
| Top: shoulders down from the ears (vs hang) (left) | 1.5 cm | 2.0–6.0 cm | ✗ should | should | — |
| Grip, palms vs shoulder joints | 1.62 x | 1.35–1.65 x (limit 0.00–1.90 x) | ✓ | should | 1.62 x ✓ |
| Grip, narrowest | 1.40 x | 1.35–1.65 x | ✓ | should | 1.40 x ✓ |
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
| Toes above the floor | 13.2 cm | ≥ 10.0 cm | ✓ | must | 13.2 cm ✓ |
| Toe joint above the floor (right) | 11.8 cm | ≥ 10.0 cm | ✓ | must | 11.8 cm ✓ |
| Toe joint above the floor (left) | 11.8 cm | ≥ 10.0 cm | ✓ | must | 11.8 cm ✓ |
| Head tilt up at the top | 0.8° | ≤ 15.0° | ✓ | should | 0.8° ✓ |
| Lat length fall, hang → top (right) | 0.41 | ≥ 0.25 | ✓ | must | 0.41 ✓ |
| Lat length fall, hang → top (left) | 0.42 | ≥ 0.25 | ✓ | must | 0.42 ✓ |
| Biceps length fall, hang → top (right) | 0.24 | ≥ 0.15 | ✓ | should | 0.24 ✓ |
| Biceps length fall, hang → top (left) | 0.24 | ≥ 0.15 | ✓ | should | 0.24 ✓ |
| Pull time (set end → top) | 0.85 s | 0.80–1.20 s | ✓ | should | 0.95 s ✓ |
| Lowering time (top → straight arms) | 1.37 s | 1.30–1.90 s (limit ≥ 1.00 s) | ✓ | should | 1.55 s ✓ |
| Lowering ÷ pull | 1.61 x | ≥ 1.30 x | ✓ | should | 1.63 x ✓ |
| Pause at the top | 0.35 s | 0.10–0.40 s | ✓ | nice | — |

## 3. Symmetry (worst frame)

| Measure | Worst | Limit | |
|---|---|---|---|
| Palm positions mirror | 0.0 cm | ≤ 3.0 cm | ✓ |
| Elbow angles match | 1.8° | ≤ 8.0° | ✓ |
| Shoulder heights match | 1.2 cm | ≤ 2.0 cm | ✓ |
| Feet mirror | 0.0 cm | ≤ 4.0 cm | ✓ |
| Body twist | 0.1° | ≤ 6.0° | ✓ |
| Body roll | 2.0° | ≤ 4.0° | ✓ |

## 4. Key-pose timeline (guide, not pass/fail)

Measured value, then the spec's value. ✗ = further off than elbow ±10, arm ±10, rise ±3, chinClear ±3, trunk ±3, hip ±5.

| t (s) | Moment | elbow | arm | rise | chinClear | trunk | hip |
|---|---|---|---|---|---|---|---|
| 0.00 | dead hang | 171 / 172 | 165 / 170 | 0 / 0 | -45 / -42 | 3 / 3 | 169 / 170 |
| 0.25 | shoulder set done | 168 / 168 | 154 / 157 | 3 / 4 | -41 / -38 | 4 / 4 | 169 / 170 |
| 0.70 | mid pull | 83 / 85 | 105 / 105 | 22 / 23 | -21 / -20 | 8 / 8 | 169 / 170 |
| 1.20 | top | 52 / 55 | 46 / 45 | 44 / 45 | 2 / 3 | 13 / 12 | 169 / 168 |
| 1.45 | top ends | 52 / 55 | 46 / 45 | 44 / 45 | 2 / 3 | 13 / 12 | 169 / 168 |
| 2.30 | mid lower | 87 / 85 | 109 / 105 | 21 / 23 | -23 / -20 | 8 / 8 | 168 / 170 |
| 3.00 | arms straight | 168 / 168 | 154 / 157 | 3 / 4 | -41 / -38 | 4 / 4 | 169 / 170 |
| 3.20 | dead hang → loop | 171 / 172 | 165 / 170 | 0 / 0 | -45 / -42 | 3 / 3 | 169 / 170 |

## 5. Agreement with the audit

| Row | Mine | Audit | Note |
|---|---|---|---|
| Pull time (set end → top) | 0.85 s ✓ | 0.95 s ✓ | timed from the visible motion; the audit times the keyframes, so expect a small gap |
| Lowering time (top → straight arms) | 1.37 s ✓ | 1.55 s ✓ | timed from the visible motion; the audit times the keyframes, so expect a small gap |

Audit checks with no spec row (fine if visual-only): Head pivot to shoulder at top (>= 4) (right); Head pivot to shoulder at top (>= 4) (left).

## 6. Not measurable yet (check on the phone)

- Elbows travel about 20° in front of the body (no elbow-forward metric)
- Head forward ≤ 4 cm at the top (no head-forward metric)
- Muscle highlighting timing (lats/biceps brightest in the pull) — visual check

## Misses

- **should** · Shoulder set: shoulders drop from the ears (vs hang) (right): 1.1 cm, target 2.0–6.0 cm
- **should** · Shoulder set: shoulders drop from the ears (vs hang) (left): 1.1 cm, target 2.0–6.0 cm
- **should** · Top: shoulders down from the ears (vs hang) (left): 1.5 cm, target 2.0–6.0 cm
