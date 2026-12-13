# Kinesiology / movement-quality review — strength + HIIT (`js/anim/anims-train.js`, 43 ids)

Reviewer role: coach's eye. Other reports catalogue glitches (pops, clipping, skating). This one asks
"does she move like a competent woman doing this lift?" Every section covers technique and range of
motion (ROM), timing, missing secondary motion, and suggested keys. All angles use the spec
convention (`0` = down, `90` = forward, `180` = up; flexion of a joint = distal − proximal, e.g. knee
flexion = `th − sh`, elbow flexion = `fa − ua`, hip flexion = `180 − tor + th`).

Tags: severity `high` / `med` / `low`, cause `keyframes` / `engine`. Verdicts: `fine` / `polish` /
`fix` / `rework`.

---

## General principles (apply to every strength / HIIT spec)

1. **Tempo for strength lifts: slow lowering, faster lift.** Lowering (eccentric) about 1.5–2.0 s,
   lift (concentric) about 0.8–1.1 s. Most specs are close to symmetric (e.g. 1300 down / 900 up), which
   reads as "mechanical". Rule: lowering `t` ≈ 1.6–1.8 × lifting `t`.
2. **Loop length should match the programmed tempo.** `exercises.js` has `tempo` (seconds per rep), and
   the player uses it to time sets. The demo loop should be within ±10 % of it so the demo rep matches
   the user's count. Mismatches found: back-squat 2.90 s vs 3.5 · db-rdl 3.0 vs 3.5 · bb-deadlift 3.35 vs
   4 · single-leg-rdl 3.15 vs 4 · burpees 1.96 vs 4 · squat-jumps 1.03 vs 2 · tuck-jumps 1.2 vs 2 ·
   jump-lunges 0.56/rep vs 2 · db-thrusters 1.82 vs 2.5. For explosive HIIT moves, keep the explosive
   phase fast and spend the extra time in a reset or breath at the top. Do not slow the jump itself.
3. **No dead holds, and no full stop at every key.** With `ease: 'inout'` every key is a full stop.
   Real lifts stop only at the ends of the rep (and even there a brief pause, not a freeze). For a mid-path
   key (e.g. the bar passing the knee), use the **pass-through pairing**: the segment INTO the key
   uses `ease: 'in'` and the segment OUT of it uses `ease: 'out'`, with no hold. The velocity is then
   continuous if each segment's `t` is proportional to the distance it covers. (`'in'` ends with slope
   π/2 and `'out'` starts with slope π/2.)
4. **Joints must not all move in lockstep.** Every channel shares one ease curve per segment, so hip,
   knee and torso start and stop together, which is the main cause of the "robot" look (speedVariation
   about 0.6–0.8 on most strength moves). Until the engine supports per-channel lag (see Engine
   requests), fake it with one or two pass-through keys per direction where the torso angle lags or
   leads the legs (examples are in the squat and hinge sections).
5. **Breathe and brace at the top.** A competent lifter takes a visible breath and braces between reps
   at the top (or at the floor for deadlifts): ribcage rises a little, shoulders lift 1–2 units, head
   settles. Use `hold` 300–500 ms at that key plus a tiny pose delta (`bend: -0.2`, `hd: -2`). Better:
   an engine breathing layer.
6. **Head follows the gaze, not the torso.** Standing lifts: gaze forward and slightly down. When the
   torso leans by `L` degrees, set `hd` ≈ `-(0.3…0.5)·L` so the neck stays nearly neutral and the eyes
   look about 2 m ahead. Do not crank the chin up. Plank and push-up family: `hd` 0 (neck in line), with
   the gaze 20–30 cm ahead of the hands.
7. **Explosive moves follow ballistic timing.** For a jump of `air` = h units (≈ cm), rise time and
   fall time ≈ √(2h/981) s each, e.g. h 25 → 225 ms up + 225 ms down. Use `ease: 'out'` going up and
   `'in'` coming down. Landing: touch down on the balls of the feet with knees already bent about
   20–30°, then absorb into 45–90° of knee flexion over 150–250 ms with `ease: 'out'`. Never use `'in'`
   into the deepest landing pose: that is a crash, not an absorption.
8. **Arms counter the legs.** In jumps, arms swing back during the dip and drive up at take-off. In
   lunging and crawling patterns, the arm opposite the forward leg moves forward. Loaded arms (DBs at
   the sides) still sway 2–4° and lag the body by about 80 ms.
9. **Hold the load where physics puts it.** Hanging DBs/KBs/bars hang vertically under the shoulder
   (absolute `ua ≈ fa ≈ 0` give or take a few degrees), whatever the torso lean. The bar path in
   squats, deadlifts and presses stays over mid-foot (about ankle x + 5). Check by reading `hand` / `shoulder` x
   at the bottom key.
10. **Pose the stance to the lift.** Stance width, toe-out and grip width are invisible in a pure
    side view, so every one of them depends on engine support (see Engine requests). Use the second
    filmstrip angle to check them.

---

## STRENGTH · LEGS

## goblet-squat — polish
- Now: depth is good (thigh just past parallel), but the torso is fairly inclined (tor 146 → 34° lean)
  for a goblet squat, the descent and ascent are symmetric 1.0/1.3 s single segments, and the 300 ms
  bottom hold looks parked. `med|keyframes`
- Target: chest tall (lean 20–26°), knees forward over toes (shin 32–35°), hips just below knees,
  elbows inside the knees at the bottom. Stance about shoulder width, toes out 15–30° (needs engine
  stance width for the second angle).
- Timing: down about 1.5 s with one pass key, 120 ms pause, up about 1.0 s, 350 ms breath at the top.
  Loop about 3.0 s (tempo 3).
- Secondary: breathe at the top, small head pitch (gaze stays level), the bell moves with the
  chest and never drifts out.
```js
frames: [
  { t: 550, ease: 'out', hold: 350, p: { th: 2, sh: -2, ua: 15, fa: 160, hd: 0 } },                 // top (arrives from F3)
  { t: 750, ease: 'in',  p: { tor: 170, th: 45, sh: -16, ua: 12, fa: 155, hd: -4 } },              // descent pass
  { t: 750, ease: 'out', hold: 120, p: { tor: 155, th: 100, sh: -33, ua: 2, fa: 138, hd: -10 } },  // bottom
  { t: 450, ease: 'in',  p: { tor: 166, th: 50, sh: -18, ua: 8, fa: 150, hd: -6 } },               // ascent pass
]
```

## back-squat — fix
- Hands are not on the bar. The filmstrip shows open palms beside the ears in a "surrender" pose, and in
  the second angle the hands sit at shoulder width with the bar floating behind the neck.
  `high|engine` (the `barbell at:'back'` prop sets no grip and gives no lateral hand spread). Arms should
  be `relArms(tor, -35, 166)`: elbows down and slightly back under the bar, hands about 1.5–1.7×
  shoulder width, fists closed. `med|keyframes`
- Bar over mid-foot: at the current bottom (tor 136) the shoulder is about 12 units ahead of the ankle,
  so the bar is forward of mid-foot. Use tor 142, th 95, sh -32. That puts the bar about 6 ahead of the
  ankle, over mid-foot. `med|keyframes`
- Timing: brace (big breath) at the top, 450–650 ms. Down 1.6 s, up 1.1 s. The hips must not shoot up
  first: on the way up, keep the torso angle at th 50 within about 6° of the descent pass. Loop about
  3.4 s (tempo 3.5; current 2.9).
```js
const A = tor => relArms(tor, -35, 166);
frames: [
  { t: 600, ease: 'out', hold: 600, p: { th: 2, sh: -2, ...A(180) } },
  { t: 800, ease: 'in',  p: { tor: 166, th: 45, sh: -15, hd: -4, ...A(166) } },
  { t: 800, ease: 'out', hold: 100, p: { tor: 142, th: 95, sh: -32, hd: -8, ...A(142) } },
  { t: 500, ease: 'in',  p: { tor: 160, th: 50, sh: -17, hd: -6, ...A(160) } },
]
```

## db-rdl — fix
- The knees bend too much for an RDL (th 40 / sh -4 → 44° of knee flexion) and the shins tilt forward.
  It reads as a squat-hinge hybrid. RDL: soft knees, about 20–28°, shins vertical or slightly
  back, hips travel back, torso to about 30–40° above horizontal for an average woman's hamstring
  length (tor 120–130). tor 100 is an elite-flexibility depth. `high|keyframes`
- Sequencing: the knees unlock in the first 20 % of the descent, then it is pure hip hinge. On the
  way up, the hips drive forward and the knees lock last. Dumbbells stay in contact with the thighs:
  absolute `ua`/`fa` -10 (arms slightly back, "lats on").
- Timing: down 1.9 s, 150 ms stretch at the bottom, up 1.2 s, 400 ms at the top with glutes squeezed
  and no lean back. Loop about 3.5 s.
```js
frames: [
  { t: 500,  ease: 'out', hold: 400, p: { th: 2, sh: -2, ua: 4, fa: 4, hd: 0 } },
  { t: 400,  ease: 'in',  p: { tor: 166, th: 14, sh: 2, ua: -2, fa: -2, hd: 1 } },        // unlock + hips back
  { t: 1500, ease: 'out', hold: 150, p: { tor: 122, th: 28, sh: 2, ua: -10, fa: -10, hd: 2 } },
  { t: 600,  ease: 'in',  p: { tor: 150, th: 20, sh: 2, ua: -6, fa: -6, hd: 1 } },
]
```
- Engine: a CoM helper would stop the hips from floating (see Engine requests, item 9).

## bb-deadlift — polish
- Good structure: the knees extend first off the floor with the torso angle held, and the bar path
  is vertical. Improvements:
  - The lowering uses the same knee-pass pose as the lift. Real lowering is hips back first with the
    knees nearly straight until the bar passes them, then the knees bend. Down-pass key: th 20,
    sh 3, tor ≈ 111 (set the torso so the arms stay vertical; IK keeps the hands on the bar).
    `med|keyframes`
  - Brace at the floor: hold 300 → 500–600 (breath in, lats tight, slack pulled out of the bar). Add
    `bend: 0.1 → 0` and `hd: -8 → -6` across the hold so the set-up is visible. `low|keyframes`
  - Lockout: tor 180 exactly (no lean back), with a short exhale at the top.
- Timing: floor → knee 750 `'in'`, knee → lockout 550 `'out'`, top 450, lockout → knee 900 `'in'`, knee
  → floor 650 `'out'`, floor 550. Loop about 3.85 s (tempo 4).
```js
{ t: 650, ease:'out', hold: 550, ik: bar(-20.3), p: { tor: 115, th: 72, sh: -14, ua: -4, fa: -4, hd: -8 } },
{ t: 750, ease:'in',  ik: bar(-48),   p: { tor: 116, th: 36, sh: 0, ua: -8, fa: -8, hd: -6 } },
{ t: 550, ease:'out', hold: 450, ik: bar(-82.2), p: { tor: 180, th: 0, sh: 0, ua: 6, fa: 6, hd: 0 } },
{ t: 900, ease:'in',  ik: bar(-50),   p: { tor: 111, th: 20, sh: 3, ua: -8, fa: -8, hd: -5 } },
```

## bulgarian-split-squat — polish
- Technique is good: torso 14° lean at the bottom (glute bias), rear knee drops almost vertically,
  front shin about 17°. The "extreme ankle" metric on the rear foot (ft2 -80, laces on the bench) is a false alarm.
- Missing: the rear foot rolls slightly on the bench as the knee drops (ft2 -80 → -72 at the bottom).
  The DBs stay vertical and should not swing forward with the lean. There is no breath at the top. `low|keyframes`
- Timing: down 1.5 s (pass key at th1 55, tor 172), 120 ms at the bottom, up 1.0 s, top hold 450.
  Loop about 3.3 s.
```js
{ t: 500,  ease:'out', hold: 450, p: { tor: 176, th1: 18, sh1: 6, ft2: -80, ua: 2, fa: 2 } },
{ t: 600,  ease:'in',  p: { tor: 172, th1: 55, sh1: -8, ft2: -76, ua: 1, fa: 1 } },
{ t: 1000, ease:'out', hold: 120, p: { tor: 166, th1: 94, sh1: -17, ft2: -72, ua: 0, fa: 0, hd: -4 } },
{ t: 450,  ease:'in',  p: { tor: 170, th1: 55, sh1: -8, ft2: -76, ua: 1, fa: 1 } },
```

## db-reverse-lunge — fix
- The stepping foot is lifted about 20 units at mid-step (`foot2: [-42,-24]`), which looks like a march.
  A real reverse lunge skims the floor (5–8 units) and reaches back to land on the ball of the foot.
  `high|keyframes`
- The descent is one segment. Split it into a touchdown (rear toe lands, knees about 40°) and a drop
  (both knees bend, rear heel rises, rear knee 3–5 cm off the floor). Toe-skate (7.9 cm) happens
  because the rear contact is the ankle, not the ball of the foot. `med|engine` (toe-pivot IK).
- Return: drive through the front heel. The rear foot swings forward low and lands under the hip.
  Torso lean 4–8° (tor 172–176). Weight shifts onto the front foot before the rear foot lifts: pelvis
  x moves +3 at lift-off.
- Timing per side: lift 300, reach and touchdown 450, drop 650 + 150 hold, drive back 450, settle 350 +
  300 hold → about 2.65 s per side (tempo 3).
```js
{ t: 300, ease:'in',  ik:{foot2:[-28,-10]}, p:{ th1: 22, sh1: -4, tor: 177, ft2: 60 } },
{ t: 450, ease:'out', ik:{foot2:[-82,-10]}, p:{ th1: 42, sh1: -4, tor: 175, ft2: 35 } },              // toe touch
{ t: 650, ease:'out', hold:150, ik:{foot2:[-84,-16]}, p:{ th1: 84, sh1: -6, ft2: 30, tor: 173, hd:-3 } },
{ t: 450, ease:'in',  ik:{foot2:[-38,-10]}, p:{ th1: 30, sh1: -3, tor: 177, ft2: 60 } },
{ t: 350, ease:'out', hold:300, ik:{foot2:[0,-4]}, p:{} },
```

## hip-thrust — fix
- Head: the filmstrip shows the head dropping back at lockout (audit "neck 59°"). Cue: "chin tucked,
  eyes forward". The head moves with the ribcage and the gaze runs down the body toward the knees.
  Torso-relative flexion should be about 15–20° at the bottom and 30–35° at the top. Current hd 45/38
  is wrong in magnitude, and the sign likely reads inverted when the torso is supine (verify `hd` sign
  for tor < 0 in figure3d). `high|keyframes+engine`
- Top: posterior pelvic tilt with ribs down, not a lumbar arch. Add `bend: 0.3` (slight rounding) at
  lockout, with shins vertical and knees at 90°.
- Timing: up 800 `'out'`, 600 ms squeeze, down 1.4 s, 150 ms at the bottom (hips hover, not resting).
  Loop about 2.95 s.
```js
{ t: 1400, hold: 150, ik: bar(44.2,-36.1), p: { tor: -130, hd: 18 } },
{ t: 800, ease:'out', hold: 600, ik: bar(46.8,-71), p: { tor: -90, hd: 32, bend: 0.3 } },
```

## step-ups — rework
- The current loop reads as a body sliding along a path, not a step-up. The trail knee pops, the
  body clips the box, and the stepping sequence is unclear. Coach model, per side (about 3.4 s):
  1. Stand facing the box, toes 10–15 cm from the edge. Hold 300.
  2. Lift the lead foot (hip about 70°, knee about 90°), toe clearing the box edge by ≥ 6 units, and place the whole foot.
  3. **Lean**: chest comes over the lead knee (tor 164) while the pelvis shifts toward the box.
     The trail heel rises, but **the trail leg does not push** (mistake listed in exercises.js).
  4. Drive through the lead heel. The pelvis rises along a slight forward arc. The trail foot leaves
     the floor only in the last 40 % and arcs up past the box edge.
  5. Stand tall on the box, both feet down, full hip extension. Hold 350.
  6. Step down with the **trail** leg first, slowly (800 ms eccentric on the lead leg; the lead knee
     bends 60–70°), landing toe first behind the box.
  7. Shift weight back, then the lead foot steps down.
  `high|keyframes`
- Suggested pin/IK (box spans x 25–87, top y -40):
```js
// pelvis pin,         lead ankle,   trail ankle,  pose
[350,  [0,-89.5],   [0,-4],     [0,-4],     { tor: 180 }, hold 300]
[350,  [2,-88],     [24,-56],   [0,-4],     { tor: 177, ftL: 100 }]           // lift
[250,  [5,-87],     [50,-44],   [0,-4],     { tor: 175 }]                     // place
[300,  [16,-92],    [50,-44],   [0,-7],     { tor: 164, ftT: 60 }]            // lean
[300,  [28,-104],   [50,-44],   [2,-12],    { tor: 166, ftT: 45 }, 'in']      // drive (trail still loaded on toes)
[350,  [44,-124],   [50,-44],   [28,-58],   { tor: 174 }, 'out']              // trail knee arcs over edge
[200,  [48,-129.5], [50,-44],   [46,-44],   { tor: 180 }, hold 350]
[800,  [24,-102],   [50,-44],   [2,-8],     { tor: 170, ftT: 40 }]            // eccentric: trail toe reaches floor
[300,  [6,-90],     [50,-44],   [0,-4],     { tor: 176 }]
[400,  [1,-89],     [22,-54],   [0,-4],     { tor: 178, ftL: 100 }]           // lead steps down
```
- Secondary: DBs hang vertical throughout (no arm swing). The head stays level (gaze ahead, not at the box).

## single-leg-rdl — polish
- Good lever: the free leg stays in line with the torso (tor 95 ↔ th1 -82), the stance knee is 18°, and the
  free foot is dorsiflexed (ft1 5). The dumbbell is in the hand opposite the stance leg (correct).
- Missing: (1) Balance micro-corrections at the bottom: stance knee 18 → 21 → 18 and arm sway ±2°
  across the hold. (2) The free arm (no DB) should hang or reach slightly out for balance (needs
  out-of-plane support). (3) Hips square: the commonest real fault is the free hip opening, so the model
  should stay square. `low|keyframes`
- Timing: down 1.7 s, 300 ms bottom (split into two 150 ms micro-keys), up 1.1 s, top 400. Loop about
  4.0 s (tempo 4; current 3.15).
```js
{ t: 1100, hold: 400, p: { th1: 0, sh1: -60, ft1: 10, ua: 4, fa: 4 } },
{ t: 1700, p: { tor: 96, th2: 12, sh2: -6, th1: -83, sh1: -84, ft1: 5, ua: 0, fa: 0, hd: 2 } },
{ t: 300,  p: { tor: 95, th2: 15, sh2: -6, th1: -82, sh1: -84, ft1: 5, ua: -2, fa: -2, hd: 2 } },  // wobble
```

## sumo-squat — fix
- Arms: `ua -14` in front view sweeps the forearms through the thighs and torso (audit clip). Real:
  a single DB held vertically by one end in both hands, hanging straight down between the legs, in
  FRONT of the body. In front view that needs depth (out-of-plane) for the hands. `high|engine`.
  Stop-gap: `ua ±6, fa ±4` so the hands meet close to the midline.
- Standing knees hyperextend (audit 35°). Use `sh: 13` with th 16 (a soft knee). `med|keyframes`
- Technique: toes out 30–45°, knees track over the toes (front view shows this well), torso nearly
  upright with a lean of no more than 10° (side angle OK), hips sit straight down. ROM: thighs to
  parallel (th 87 with L_th .72 is right).
- Timing: down 1.5 s, 120 ms at the bottom, up 1.0 s `'out'`, top 400 with glutes and adductors squeezed. Loop about 3.0 s.

## kb-swing — fix
- The drop phase parks her fully upright with arms at her sides (75 % frame), then the hinge happens
  as a separate move. That looks like two movements. Real: the torso stays vertical only until the
  upper arms meet the ribs (ua ≈ 25), and she hinges as the bell passes the hips. Change F3 to
  `{ tor: 179, ua: 25, fa: 22 }`. `high|keyframes`
- Hike: knees too bent (th 26 / sh -10 → 36°; the exercise's own mistake text says "shins stay
  vertical"). Use th 22, sh -2. Torso about 40° above horizontal (tor 128). Forearms in the groin: `ua -40,
  fa -45`. Head neutral (hd 0), not chin-up (-8). `med|keyframes`
- Float: tor 184 is the classic "lean back" fault. Use tor 180, glutes locked, arms horizontal.
- The hip snap happens while the arms are still low (bell lags the hips): at hip lockout ua ≈ 25–35.
- Timing about 1.3–1.5 s: hike 300 `'out'`, snap 260 `'inout'`, float 300 `'out'` + 150 hold, drop
  280 `'in'`.
```js
{ t: 300, ease:'out', p:{ tor:128, th:22, sh:-2, ua:-40, fa:-45, hd:0 } },
{ t: 260,            p:{ tor:180, th:0, sh:0, ua:28, fa:24 } },
{ t: 300, ease:'out', hold:150, p:{ tor:180, ua:88, fa:86 } },
{ t: 280, ease:'in', p:{ tor:179, ua:25, fa:22 } },
```
- Secondary: sharp exhale at the snap (breathing layer), and the bell pendulum lags the arms (prop dynamics).

## wall-sit — polish
- Correct position: thighs parallel, shins vertical, back flat on the wall. The only motion is a
  1.7 s "breath" that changes the arms 3°. Real breathing under effort is about 3.2 s (inhale 1.3 s, exhale
  1.9 s): ribcage up, shoulders rise about 1 unit, head settles. Add a small quad-shake (knee ±0.5° at
  8 Hz) in the last third of the loop only if the engine supports noise. `low|keyframes+engine`
```js
{ t: 1900, p: { th: 90, sh: 0, ua: 84, fa: 84, hd: 0 } },                  // exhale
{ t: 1300, p: { th: 90, sh: 0, ua: 86, fa: 86, bend: -0.35, hd: -2 } },    // inhale
```

---

## STRENGTH · PUSH

## push-ups — polish
- Body line and depth are good (chest a fist from the floor, straight line from the heels).
- Tempo: lower 1.3 s, 100 ms at the bottom, press 850 ms `'out'`, 300 ms at the top. Loop 2.55 s.
- Head: hd -4 tips the chin up. Use hd 0, gaze 20–30 cm ahead of the hands.
- Missing: scapular protraction ("push the floor away") at the top and retraction at the bottom, and
  elbows at about 45° to the torso (second angle). `med|engine` (scapula, elbow flare).

## knee-push-ups — polish
- Straight line from knee to head is correct (tor 125 ↔ th -55). Same tempo and head notes as push-ups.
  Crossing the ankles (sh1 -110 / sh2 -100, slight offset) reads more natural than identical lifted legs. `low|keyframes`

## incline-push-ups — polish
- Good. Chest should come within about 3–5 cm of the bench edge: the bottom at tor 116 stops a little high, so try
  tor 113 / th -67 / sh -67. Same tempo and head notes as push-ups. `low|keyframes`

## db-bench-press — polish
- Bottom: DBs beside the chest with forearms vertical (ua 60 / fa 178 is right). Top: DBs over the
  shoulders, not touching. Set-up: shoulder blades pinched with a slight thoracic arch. Add `bend: -0.3`
  to both frames, and keep the head on the bench (hd 6 OK). `low|keyframes`
- Tempo: lower 1.7 s `'inout'`, 100 ms touch, press 1.0 s `'out'`, top 300. Loop about 3.1 s (tempo 3).
- Engine: elbow flare about 45–60° from the torso (second angle), and scapular retraction held throughout.

## bb-bench-press — fix
- The bar comes down to the upper chest and neck (filmstrip at 50 %). Real: the bar touches the lower
  chest (sternum, nipple line) and travels in a slight J: from over the shoulder joint at lockout to
  about 14 units toward the feet at the bottom. Switch to hand IK so the bar path is authored, not
  derived. `high|keyframes`
```js
// sx, sy = shoulder1 at the poster frame; chestTop = top of ribcage under the bar
{ t: 1000, ease:'out', hold: 300, ik: bar(sx + 1,  sy - 54) },
{ t: 900,  ease:'in',             ik: bar(sx + 8,  sy - 30) },      // mid-path (J curve)
{ t: 800,  ease:'out', hold: 150, ik: bar(sx + 14, chestTop - 3) }, // touch, no bounce
```
- Grip about 1.5× shoulder width, so the forearms are vertical in the second angle at the bottom. `engine` (hand width).
- Tempo: lower 1.7 s, press 1.0 s. Add a slight arch (`bend: -0.3`). Feet stay planted.

## db-shoulder-press — polish
- ROM is right (DBs from ear height to lockout). Real pressing happens in the scapular plane: elbows
  20–30° forward of the frontal plane, DBs slightly in front of the face at the bottom. Pure frontal
  plane looks stiff. `med|engine` (out-of-plane elbows).
- Top: DBs over the ear line, slightly converging (ua 172, fa 178). Shoulders shrug up slightly at lockout
  (upward rotation; the engine's clavicle raise does this, so make sure it fires).
- Tempo: press 900 `'out'`, top 250, lower 1.6 s, bottom 150. Loop about 2.9 s. Ribs down (no lean back,
  tor 180), soft knees.

## bb-overhead-press — fix
- Head motion is wrong: `hd: -18` tilts the head back (chin up, looking at the ceiling) as the bar
  passes the face. Real: the head **retracts** (chin back, "double chin") with a slight chin-down, and the
  whole torso leans back about 2–3°. Then she pushes "through the window" at lockout: torso moves forward
  under the bar, ears in line with the arms. Use `hd: +6, tor: 182` at both face passes and
  `hd: 0, tor: 179` at lockout. `high|keyframes` (`engine`: head translation key, see Engine requests)
- Use pass-through easing at the face keys (`'in'` into them, `'out'` out of them) so the bar does not
  stall at the nose. Elbow pops come from the IK solution near full reach. Keep reach < 97 % until the
  lockout key.
- Grip: just outside the shoulders. Start position: elbows slightly in front of the bar (forearms
  vertical in profile).
- Tempo: press about 1.0 s total (350 + 400), top 350, lower 1.3 s (700 + 600), rack 500 (breath). Loop about 2.9 s.

## lateral-raises — polish
- ROM is good (to shoulder height, elbows slightly bent). The raise uses `'out'` (fastest at the start),
  which reads as swinging. Use `'inout'` 1000. Lower 1.6 s, top hold 200, bottom 200 with DBs just in front of
  the thighs (ua 12, not touching). `med|keyframes`
- Real form: about 10° forward torso lean, arms in the scapular plane (about 20° forward), lead with the
  elbows, hands no higher than the elbows (fa ≤ ua − 5: use ua 86 / fa 80), no shrug. `engine` for plane/lean in front view.

## front-raises — polish
- Good. Drop `tor: 179` (any lean back is a fault). Use tor 180, keep a 3–5° elbow bend (fa = ua − 3), raise
  1000 `'inout'`, lower 1.6 s. Optional realism: alternating arms (each arm 1.5 s) reads more natural
  than both together. `low|keyframes`

## bench-dips — fix
- Elbows flare sideways (second angle at 50–63 %). The cue and mistake text both say "elbows straight
  back". `high|engine` (arm hinge plane for planted hands behind the body; needs an elbow-flare control).
- Bottom: upper arms about parallel to the floor (elbow 90°) with the torso upright (tor 176) and shoulders not
  shrugged or rolled forward. Hips travel straight down, close to the bench (pelvis x 9 → 12, not further
  forward). Current pin y -32 gives about 90°. Keep it.
- Tempo: lower 1.3 s, 100 ms at the bottom, press 900 `'out'`, top 250. Loop 2.55 s.

## overhead-tricep-ext — rework
- The forearm path is wrong. `fa: 174 → -28` interpolates through 90 (forearm pointing **forward**),
  so the hands sweep down in front of the face. That is the elbow-hyperextension direction, and the
  engine hinge masks it. Elbow flexion is `fa − ua`: going from 2° to −198° is backwards. Write the
  bottom forearm as `fa: 306` (= −54), so the interpolation 176 → 306 goes up, over and behind
  the head. Flexion 140° leaves an elbow interior angle of about 40°, which is realistic. The current −28
  also over-flexes (18° interior). `high|keyframes`
- Upper arms stay by the ears, elbows pointing up and slightly forward, about shoulder width apart. The
  second angle shows elbows flared wide. `med|engine` (elbow flare)
- Classic version: ONE dumbbell held vertically with both hands cupping the top plate. `engine` (two-hand single DB prop).
```js
{ t: 1000, ease:'out', hold: 250, p: { ua: 172, fa: 178, hd: 3 } },
{ t: 1600, hold: 150, p: { ua: 166, fa: 306, hd: 4 } },
```
- Ribs down: no lumbar arch as the arms go overhead (tor 180, bend 0). Lowering 1.6 s, extension 1.0 s.

## pike-push-ups — polish
- Shape is right (inverted V, heels up). At the bottom the head should travel to a point about 10–15 cm
  in front of the hands (a tripod with the hands). Elbows bend back at about 45°, not straight out. Head
  neutral to slightly tucked (hd +6), looking back toward the feet.
- Tempo: lower 1.5 s, press 900 `'out'`, top 400. Loop about 2.9 s (tempo 3). `low|keyframes`

---

## STRENGTH · PULL

## pull-ups — fix
- Shins angle inward at the top (sh -9 with th 7 in front view → knock-knee, audit "knee backward
  16°"). Use th 2, sh 0. Real legs hang straight, feet together, slightly in front (hollow). `med|keyframes`
- Missing the defining first phase: **scapular depression** from the dead hang. Arms stay straight while
  the body rises about 5–6 units. That is the "shoulder blades down first" cue. Add a key, and a
  scapula channel later. `high|keyframes`
- Top: chin over the bar, elbows driven to the ribs, chest toward the bar (a slight lean back that only
  shows in profile), head tilts up a little (hd -6) to clear the bar.
- Tempo: pull 950 `'out'`, top 250, **lower 1.5–1.7 s** to a full hang (cue "lower all the way
  with control"), hang 300. Loop about 3.2 s.
```js
{ t: 1600, hold: 300, pin: ['pelvis', 0, -127], p: { th: 2, sh: 0, hd: 0 } },  // dead hang
{ t: 250,  pin: ['pelvis', 0, -133], p: { th: 2, sh: 0 } },                     // scap pull-down
{ t: 950, ease:'out', hold: 250, pin: ['pelvis', 0, -179], p: { th: 3, sh: 0, hd: -6 } },
```

## band-lat-pulldown — polish
- ROM is good (V overhead → elbows to the ribs, hands at shoulder height). Add a scapular-depression
  pass key (ua 158 → 150 with the elbows barely bending, 200 ms) before the pull, chest up, and a slight lean
  back (5°; front view: L_tor 0.99). Tempo: pull 750 `'out'`, squeeze 300, return 1.3 s. `low|keyframes`

## band-row — polish
- Good finish (elbows back by the ribs, hands at the lower ribs). Start: the arms should reach with the
  shoulders protracted (scapula), and the end should be retraction. Use `bend: -1` + tor 181 to show
  "chest proud", which is an over-arch. Use bend -0.3, tor 180.
- Tempo: row 800 `'out'`, squeeze 350, return 1.4 s. Optional staggered stance for realism. `low|keyframes`

## db-bent-over-row — polish
- Hinge angle good (tor 115). Knees a bit bent (42°). Use th 28, sh -4. At the top the elbow goes too far
  past the torso (ua -95, about 30° beyond the torso line). Use -85 so the DBs finish at the hip pocket with the
  elbows just past the back. `med|keyframes`
- Second angle: elbows flare to about 70°. For a DB row they should be 20–45°. `engine`
- Tempo: pull 800 `'out'`, squeeze 300, lower 1.4 s. Shoulder blades protract slightly at the bottom
  (stretch) and retract at the top. Torso still, head neutral (hd 0).

## bb-bent-over-row — polish
- Same as the DB row: th 28 / sh -4. Bar to the navel and lower ribs (ua -82, fa 10). Pronated grip just
  outside the thighs. Tempo 800 / 300 / 1400. `med|keyframes`

## single-arm-row — polish
- Setup matches the cues (far knee and hand on the bench, near foot on the floor, near arm rows).
  Row to the hip pocket: ua1 -88 (not -98). Bottom: a full stretch with the shoulder blade protracted.
  `ua1: 4` plus engine scapula. No torso twist; the head stays neutral.
- Tempo: pull 800 `'out'`, squeeze 300, lower 1.5 s ("lower slowly into a full stretch"). `low|keyframes`

## renegade-row — fix
- Weight shift is missing. Before each row she must shift weight over the support hand and brace (hips
  square; that is the point of the exercise). Feet wider than hips (cue: "feet wide"). In side view that needs
  pelvis lateral shift and foot width. `med|engine`
- Row: ua -85 (to the hip, not past it). The DB rises straight up and stays close to the body. Elbow pops at the
  IK release (glitch).
- Tempo per side: shift and brace 200, row 700 `'out'`, top 250, lower 650, plant 250. About 2.05 s per side,
  4.1 s loop. "Slow is harder, and better". `med|keyframes`

## bicep-curls — polish
- Good ROM (elbow flexion about 145° at the top, upper arm drifts about 9° forward, which is natural).
  The lowering is too quick (1.3 s). Use 1.7 s. Curl 900 `'out'`, squeeze 250, bottom 200. Loop about 3.05 s.
- Real grip: palms in at the bottom, supinating to palms up during the curl. `med|engine` (per-frame grip).
- Body still: no swing, no lean back (tor 180).

## hammer-curls — polish
- Same timing as bicep-curls. Neutral grip throughout. Top fa 140–145.

## face-pulls — polish
- Finish position is correct (hands by the temples, elbows high and wide, external rotation). End
  `bend -0.8` is an over-arch. Use -0.3. Tempo: pull 850 `'out'`, hold 400 (squeeze the rear delts), return
  1.3 s. A small staggered stance helps the "realistic" read. Scapular retraction is the key secondary. `low|keyframes`

---

## HIIT

## burpees — rework (timing + hops)
- Too fast for the programmed tempo (1.96 s vs 4 s). The hops throw the feet about 30 units into the air
  (`feet(-78,-34)`). Real legs kick back low with the feet lifting about 8–12 units and land on the
  balls of the feet with hips level. The knee/ankle pops and toe skate follow from the oversized hop. `high|keyframes`
- Sequence and timing (about 2.6 s of work + 0.4 s reset = 3.0 s; leave the push-up optional):
  1. Stand → squat, hands to the floor just in front of the feet: 450 `'inout'`.
  2. Load the hands (shoulders over the wrists): 100 `'in'`.
  3. Kick back: mid 130 (feet apex y -14), land 140 `'out'` into a plank, hips level, hd 0, hold 200 (brace).
  4. Hop in: mid 140 (y -14), land 130 `'out'` with the feet flat just behind the hands.
  5. Chest up, hands leave the floor: 150.
  6. Jump: 260 `'out'` to take-off (arms swing up hard), air 25 → about 225 ms up and 225 ms down.
  7. Land on the balls of the feet with knees bent about 25°, absorb 220 `'out'`, arms come down. Reset/breath 350.

## squat-jumps — fix
- Flight timing does not match the height: air 30 needs about 250 ms up and 250 ms down, but the spec has
  200 / 220, so it looks floaty and then drops. Use air 25 with 230 / 230. `med|keyframes`
- Landing goes `'in'` into the bottom squat (a crash). Add a touchdown key (toes first, knees about 20°)
  and absorb `'out'` into the countermovement squat. `high|keyframes`
- Take-off: heels rise (ft 40) only in the last 30 % of the extension. Arms swing back in the dip and up at take-off
  (already good).
```js
{ t: 300, ease:'out', hold: 100, p: { tor: 145, th: 86, sh: -28, ua: -40, fa: -30, hd: -6 } },   // absorb/dip
{ t: 240, ease:'in',  p: { tor: 178, th: 4, sh: -4, ft: 45, ua: 150, fa: 160 } },              // take-off
{ t: 230, ease:'out', air: 25, p: { tor: 180, ft: 35, ua: 168, fa: 172 } },
{ t: 230, ease:'in',  p: { tor: 176, th: 12, sh: -10, ft: 60, ua: 70, fa: 75 } },              // touchdown
```
Loop about 1.1 s. If the loop should match tempo 2, add a 400–600 ms stand-and-breathe between reps,
not a slower jump.

## jump-lunges — fix
- Air 28 is high for repeated jump lunges (realistic is 15–20). Use air 18 with about 190 ms up and down.
- Landing: `'in'` into the bottom lunge with a 90 ms hold is a hard stop. Add a touchdown key (front
  foot flat, rear on the toes, knees about 35°) and then absorb `'out'` 220 into the bottom. The back knee
  hovers 3–5 cm off the floor. `high|keyframes`
- Arms: contralateral arms are correct. They should switch in the air in sync with the legs (jlAir arms
  at ua 5 is the midpoint. OK).
- Per side: drive 200 `'in'`, rise 190 `'out'`, fall 190 `'in'`, absorb 220 `'out'` + 80. About 0.88 s per
  side (1.76 s loop).

## tuck-jumps — fix
- Air 66 with only 500 ms of flight is physically inconsistent (66 cm of height needs about 730 ms). Use air 40:
  280 up `'out'`, 280 down `'in'`. The tuck (th 105, knees to the hands) happens at the apex, and the legs
  extend for landing by 70 % of the descent. `high|keyframes`
- Cue: "bring knees up to you, don't hunch down". Keep tor ≥ 165 at the tuck (165–170 OK).
- Landing: absorb 200 `'out'` into a quarter squat (th 45, sh -25), then stand with a reset hold of 300 ("reset
  briefly between reps"). Arms: back in the dip, up at take-off, hands forward toward the knees at the tuck.

## plank-shoulder-taps — fix
- The tapping hand sweeps out sideways to the floor between keys (second angle at 38 %). The hand
  should lift straight up about 8–10 units first, then travel to the opposite shoulder. Add a lift key.
  `high|keyframes`
- Before each lift, shift weight toward the support hand (pelvis and torso about 2 units laterally) and keep
  the hips level. Feet wider than hips (cue). `med|engine` (lateral pelvis shift in side view)
- Tap: pause 250 ms ("pause briefly on each tap"). Per side: shift 150, lift 150 `'in'`, reach 200
  `'out'`, tap 250, return 300, plant 150. About 1.2 s per side, 2.4 s loop.

## db-thrusters — polish
- Good overall. The legs and press should blend: the press starts as the hips reach about 80 %
  extension (momentum carries the DBs off the shoulders). The cue "legs drive, then arms" is for push
  press. For a thruster the arms start just before the legs lock.
```js
{ t: 450, hold: 0,  p: { tor: 176, th: 8, sh: -8, ua: 40, fa: 175 } },                        // rack + knee soften
{ t: 700, hold: 80, p: { tor: 150, th: 95, sh: -30, hd: -6, ...relArms(150, 40, 175) } },    // bottom front squat
{ t: 350, ease:'in', p: { tor: 176, th: 20, sh: -10, ...relArms(176, 42, 175) } },           // drive
{ t: 200, p: { tor: 180, th: 0, sh: 0, ft: 80, ua: 120, fa: 178 } },                          // press through
{ t: 220, ease:'out', hold: 200, p: { tor: 180, ua: 176, fa: 180, ft: 90 } },                 // lockout + exhale
```
Loop about 2.2 s (tempo 2.5). Elbows high and forward in the rack (they must not drop below the DBs). Exhale at lockout.

## db-snatch — rework
- Missing the cued two-stage lowering ("lower in two stages"): overhead → shoulder → hip → hinge to the
  floor. The spec goes overhead → shoulder → floor, so the DB drops from shoulder to floor in one
  segment (hand and head pops). `high|keyframes`
- The first pull off the floor should be a controlled deadlift to the knee (300 ms) before the explosive hip snap.
  Currently floor → full extension is one 260 ms segment (pelvis pop 9.8 cm).
- Catch: punch under into a quarter squat with the arm locked and the biceps by the ear, then stand. The free arm
  hangs or reaches out for balance. The DB stays close to the body on the way up (elbow high and out).
- Timing about 3.0 s: floor hold 250, first pull 300 `'in'`, extension 180 `'out'` (heels up), high pull
  140, punch/catch 160 `'out'`, stand 300 + hold 300, to shoulder 500, to hip 450, hinge to floor 650
  `'out'`.
```js
{ t: 650, ease:'out', hold: 250, ik:{hand1:[8,-7]}, p:{ tor:118, th:70, sh:-15, ua2:10, fa2:40, hd:-8 } },
{ t: 300, ease:'in',  ik:{hand1:[8,-46]}, p:{ tor:125, th:35, sh:-2, hd:-6 } },               // first pull to knee
{ t: 180, ease:'out', p:{ tor:182, th:0, sh:0, ft:45, ua1:4, fa1:4 } },                        // triple extension
{ t: 140, p:{ tor:180, ft:60, ua1:70, L_ua1:0.6, fa1:168 } },                                  // high pull
{ t: 160, ease:'out', p:{ tor:176, th:28, sh:-22, ft:90, ua1:178, fa1:180 } },                 // catch
{ t: 300, hold: 300, p:{ tor:180, th:0, sh:0, ua1:178, fa1:180 } },
{ t: 500, p:{ ua1:40, fa1:175 } },                                                             // to shoulder
{ t: 450, p:{ th:6, sh:-6, ua1:4, fa1:4 } },                                                   // to hip
```

## bear-crawl — fix (tempo)
- Too fast and too twitchy. The cues say "small steps, slow and steady", but the half-steps are 170 ms. Use 300 ms
  per half-step (about 2.4 s loop). Lift height 9 → hands 5, feet 6 (hands barely leave the floor). `med|keyframes`
- Head: hd -10 lifts the chin. Use hd 0 to +4 (gaze about 30 cm ahead of the hands). Knees 2–3 cm off the floor, hips
  level with the shoulders (tor 94 OK).
- Secondary: when a hand lifts, the torso rolls about 3° toward the support side and the pelvis rolls the
  opposite way. `engine` (pelvis/torso roll in side view).

## push-press — fix
- Dip too deep: th 30 / sh -29 is 59° of knee flexion. The cue says "a quick quarter-bend". Use th 18 /
  sh -16 (about 34°), with the torso vertical through the dip (no forward lean). `high|keyframes`
- The reversal must be instantaneous (no hold at the bottom of the dip). Drive 160 `'out'` with the heels rising (ft 55),
  and the DBs leave the shoulders only as the legs finish. Lockout 220 `'out'` with the heels down (ft 90).
- Lowering: bring the DBs back to the shoulders with a soft knee absorb (th 8 / sh -8 for 650 ms), then stand.
  Loop about 1.85 s (tempo 2).
```js
{ t: 450, ease:'out', hold: 300, p: { ua: 40, fa: 175 } },
{ t: 260, p: { tor: 180, th: 18, sh: -16, ...relArms(180, 40, 175) } },
{ t: 160, ease:'out', p: { ft: 55, ua: 110, fa: 175 } },
{ t: 220, ease:'out', hold: 250, p: { ft: 90, ua: 178, fa: 180 } },
{ t: 650, p: { th: 8, sh: -8, ua: 40, fa: 175 } },
```

---

## Engine requests (features the keyframes cannot express)

| # | Feature | What it should do | Exercises that need it |
|---|---|---|---|
| 1 | **Per-channel lag / overlap** (e.g. `lag: { tor: 0.12, ua: 0.08 }`, fraction of the segment) or Catmull-Rom interpolation through non-hold keys | Breaks the lockstep where every joint starts and stops together. This is the single biggest "robot" fix. | all 43, especially squats, hinges, rows, presses |
| 2 | **Breathing layer** (`breath: {rate, depth}` + optional per-frame `inhale`/`exhale`) | Ribcage/spine2 expansion, 1–2 unit shoulder rise, slight head settle. Auto during holds ≥ 250 ms. | wall-sit (main motion), every strength top/brace hold (squats, deadlift floor, RDL, hip-thrust, bench, OHP), sharp exhale in kb-swing / push-press / thrusters |
| 3 | **Scapula channels** (`sp1/2` protraction ±, `se1/2` elevation ±, upward rotation automatic with arm elevation) | Push-up plus, row retraction, pull-up depression, bench set-up | push-ups, knee/incline push-ups, db/bb-bench-press, pull-ups, band-lat-pulldown, band-row, db/bb-bent-over-row, single-arm-row, renegade-row, face-pulls, bench-dips (anti-shrug), db-shoulder-press, bb-overhead-press, plank-shoulder-taps |
| 4 | **Hand/elbow out-of-plane control**: grip width for barbells, depth offset for hands in front view, elbow-flare angle | Barbell hands at 1.5× shoulder width. Front-view arms in front of the body. Elbows back (dips) or at 45° (push-ups, rows) | back-squat, bb-bench-press, bb-overhead-press, bb-deadlift, bb-bent-over-row, sumo-squat (clip), db-shoulder-press and lateral-raises (scapular plane), overhead-tricep-ext and bench-dips (flare), push-ups, rows |
| 5 | **Per-frame grip / forearm rotation + grip on back-racked bar** | `grip: {1:'sup'}` keyed per frame. `barbell at:'back'` must close the hands. | bicep-curls (neutral→supinated), back-squat (open hands today), db-snatch (pronated → neutral overhead), kb-swing (hook on the handle) |
| 6 | **Two-hand single-dumbbell prop** (vertical DB cupped in both hands) | Classic hold for these moves | overhead-tricep-ext, sumo-squat, goblet-squat (DB variant) |
| 7 | **Head translation key** (`hx`: retract/protract) separate from `hd` pitch | "Chin back" without looking up | bb-overhead-press, push-press, db-thrusters, pull-ups (chin over bar), hip-thrust (chin tuck) |
| 8 | **Ball-of-foot pivot / toe IK + automatic heel raise** | Rear foot pivots on the toes, take-off heel rise, toe-first landings | db-reverse-lunge (toe skate), bulgarian-split-squat, step-ups, jump-lunges, squat-jumps, tuck-jumps, burpees, push-press, db-snatch, bear-crawl |
| 9 | **CoM / balance-aware placement** (optional helper that shifts the anchor so CoM + load sits over mid-foot) | Stops "floating" hinges and over-forward bars | db-rdl, bb-deadlift, back-squat, goblet-squat, kb-swing, single-leg-rdl, db-snatch |
| 10 | **Ballistic air helper** (`air` + automatic parabola timing from height) | Correct hang time without hand-tuned eases | squat-jumps, tuck-jumps, jump-lunges, burpees |
| 11 | **Lateral pelvis shift / roll in side view** (`px`, `roll`) | Weight shift over the support limb, hip hike | renegade-row, plank-shoulder-taps, bear-crawl, step-ups, db-reverse-lunge, single-leg-rdl |
| 12 | **Ponytail spring (secondary physics)** | Swing and settle after jumps and direction changes. Hang toward the floor when inverted (in pike push-up it currently sticks out). | squat-jumps, tuck-jumps, jump-lunges, burpees, kb-swing, db-snatch, push-press, pike-push-ups, bear-crawl |
| 13 | **Prop pendulum lag** (KB/DB/band) | Bell lags the hands in swings. Hanging DBs sway 2–4° on stance changes. Band visually tensions. | kb-swing, db-reverse-lunge, step-ups, single-leg-rdl, band-row, face-pulls, band-lat-pulldown |
| 14 | **Split spine bend** (lumbar vs thoracic) | Ribs-down / posterior tilt vs thoracic arch | hip-thrust (PPT at the top), db/bb-bench (thoracic arch), bb-overhead-press (no lumbar arch), push-ups |
| 15 | **`hd` sign check when the torso is supine/inverted** | The head appears to drop back when hd is positive with tor < 0 | hip-thrust, db/bb-bench-press, pike-push-ups |
