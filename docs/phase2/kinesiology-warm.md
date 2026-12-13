# Kinesiology & movement-quality review — warm-up / cool-down (46 ids, `js/anim/anims-warm.js`)

Reviewer role: a coach's eye on every movement. The goal is that each loop looks like a real, competent woman
doing the exercise: correct technique, believable timing and natural secondary motion. Other reviewers are
cataloguing render glitches (floor sink, toe skating, clipping). This doc covers them only where they change how
the movement *reads*.

Conventions used below (all from the `figure.js` header):
- Angles are absolute segment directions: 0 = down, 90 = forward (screen-right in side view), 180 = up.
- `tor` 180 is upright. Smaller values lean forward (135 = 45° forward); values above 180 lean back.
- `hd` + is chin-down. `bend` + rounds the spine and − arches it.
- 1 unit ≈ 1 cm (the figure is about 172 units tall).
- `t` is the ms to transition INTO a frame. `ease` describes that transition: `out` = fast start, slows into the
  pose; `in` = slow start, speeds into the pose.

Each section ends with a verdict: `fine` / `polish` / `fix` / `rework`. Each finding is tagged with severity
(`high`/`med`/`low`) and cause (`keyframes`/`engine`).

---

## General principles (apply to every exercise)

1. **No perfectly static body.** A living person is never frozen. Every hold, stretch and "rest" frame needs a
   breathing layer:
   - Inhale: chest rises (`tor` +1 to 1.5°, `bend` −0.5 to −1 for an upright torso, `bend` +0.5 to 1 in flexed
     positions such as child's pose), shoulders lift about 1 unit, `hd` −1.
   - Exhale reverses it.
   - Period: 4–5 s in warm-up holds (plank, side plank, hollow hold) and 5–6 s in cool-down stretches
     (~10–12 breaths/min, slower than at rest).
   - Inhale about 40% of the cycle, exhale 60%.
   - This should become an engine layer (E1). Until then, add a 2-frame `inout` breath to every static loop.
2. **Real loop lengths.** Each loop should last one real rep or one breath cycle:

   | Kind | Real rate | Loop |
   |---|---|---|
   | March | 100–120 steps/min | 1000–1200 ms per L+R |
   | Jog | 160–180 spm | 660–750 ms |
   | High knees / butt kicks | 180–210 spm | 570–660 ms |
   | Jacks | 60–80/min | 750–1000 ms |
   | Jump rope | 120–140/min | 430–500 ms |
   | Strength-tempo reps | per `tempo` in exercises.js | down 1.2–2 s, up 0.8–1.2 s, 150–400 ms pauses |
   | Stretches | 1–2 breath cycles per "deepen" | 8–14 s loops |
3. **Ease choices.**
   - Controlled lowering into a bottom position: `inout`, or `out` (slows into the end range).
   - **Never use `in` into a squat or lunge bottom.** That accelerates into the floor and looks like a crash.
   - Landings from a hop: `in` for the fall, then a short `out` absorb key (knees flex 10–25° over 80–120 ms).
   - Ballistic swings (leg swings, arm swings): `out` into the end of range, `in` back through the middle
     (pendulum).
   - Circles: `linear` only between equally spaced keys.
4. **Proximal leads, distal follows.** Hips move before knees, pelvis before spine, spine before head, upper arm
   before forearm/hand. A 60–150 ms offset (an extra key, or the engine lag in E8) removes the "puppet" look that
   the audit measures as low `speedVariation`. The worst cases are butt-kicks 0.25 and many holds at 0.48.
5. **Weight shift before lifting a limb.**
   - Standing on one leg: the pelvis moves 3–5 cm over the stance foot *before* the other foot leaves the floor.
   - On all fours: the trunk shifts slightly toward the support side before the bird-dog reach.
   - Front views can show this with `anchor` x. Side views mostly cannot (E6).
6. **Head and eyes.**
   - Hinges, planks and floor work: the neck stays in line with the spine. `hd` 0–8 relative to the torso, gaze
     to the floor about 1 m ahead.
   - Rotations (world's greatest stretch, Russian twist, shadow boxing cross): the eyes and head lead the chest by
     about 100 ms (E5).
   - Never crank the neck: keep |hd| ≤ 20 except in cat (chin tuck about 25 with spine flexion).
7. **Relaxed, purposeful hands.**
   - Standing cardio: loose fists.
   - Boxing: tight fists.
   - Floor support: flat palms, fingers spread.
   - Y-T-W: thumbs up.
   - Prayer, clasped-behind-back and fingers-laced-behind-head all need real hand poses (E9).
8. **Slight asymmetry.** Left and right reps should not be pixel-perfect mirrors. Vary the second side by
   2–4% in timing and 1–3° in peak angles (e.g. right knee 84°, left knee 81°). Keep the loop seamless.
9. **Holds inside rep loops.** End-range holds should be one beat (250–400 ms) for warm-up reps. For "squeeze /
   pause" cues (bridge, bird dog, superman, band pull-apart) use 0.6–2 s. Stretches should spend ≥ 60% of the loop
   near end range, with only breathing motion.
10. **Contact is sacred.** A planted foot or hand must not slide. Toe skating, flagged in step-jacks,
    lateral-lunges, alt-reverse-lunges and mountain-climbers, instantly reads as "fake". Stepping feet must
    *lift* (5–10 cm) and land, not slide along the floor.

---

## march-in-place
Verdict: **polish**
- Technique / range of motion: good. Thigh lifts to about 82° (hip height), torso tall, arms move against the legs
  with bent elbows (front arm `ua` 36 / `fa` 112, back arm `ua` −30 / `fa` 30).
- Tempo:
  - The loop is 1260 ms (≈95 steps/min). The cue says "pick up the pace", so use 1100 ms (≈110 steps/min):
    t 280 / 270 per quarter.
  - Add `hold: 40` at each knee-up key so the peak reads.
- `low` keyframes — the pelvis is pinned at a constant height. Real marching bobs: lowest at double support
  (pin y −89.0, knees soft `sh` −3), highest when the knee peaks (pin y −90.4, stance leg straight).
- `low` keyframes — the foot lands flat in one go. Add a forefoot-first contact: the DN key lands with the swing
  foot at `ft` 80, then the next 80 ms settles to `ft` 90.
- `low` engine — chest counter-rotation of ±4° against the knee (E4) and a 1-unit vertical head bob (it comes free
  with the pelvis bob).
- Suggested frames, per side (keep the existing IK targets):
  ```
  { t: 270, ease:'in',  pin:['pelvis',0,-89.0], p:{...MARCH_DN, sh1:-3, sh2:-3, ft1:80} }
  { t: 300, ease:'out', hold:40, pin:['pelvis',0,-90.4], p:MARCH_UP }
  ```

## jog-in-place
Verdict: **polish**
- Technique: good. Lands on the ball of the foot, heel kicks back (`sh` about −72 on the lifted leg), slight
  forward lean (`tor` 176), 90° elbows. The cadence of 660 ms (≈182 spm) is right.
- `low` keyframes — the stance knee looks too bent (crouched) in the filmstrip. Mid-stance knee flexion should be
  15–20°, not about 30°:
  - Raise the stance pelvis pin from −89.4 to −90.2 at the JOG_A keys.
  - Keep JOG_M (flight) at −92.5. Flight is about 20% of the cycle (2 × 60 ms).
- `low` keyframes — the arms swing ±35° about the shoulder, which is fine. Add a forearm lag (or E8): the hand
  should reach its front peak about 40 ms after the upper arm.
- `low` engine — ponytail bounce (E7), loose-fist hands (E9), ±5° shoulder counter-rotation (E4).

## jumping-jacks
Verdict: **polish**
- Technique: arms reach overhead and legs land about 1.5× shoulder width (`th` 16 → feet about 56 cm apart), both
  correct. Cadence 770 ms (≈78/min) is fine.
- `med` keyframes — the knees are straight on every landing. A real jack lands on the balls of the feet and
  absorbs: 15–20° of knee flexion for about 90 ms, then rebounds. Use 6 keys instead of 4:
  ```
  0 land-in   t:160 ease:'in'   p:{ L_th:0.94, L_sh:0.98, ft:80, ua:10, fa:14 }        // feet together, knees soft
  1 push-in   t:90  ease:'out'  p:{ ua:40, fa:46 }                                       // ankles extend, arms start
  2 air-out   t:150 ease:'out'  air:12  p:{ th:9, sh:5, ua:100, fa:110 }
  3 land-out  t:150 ease:'in'   p:{ th:16, sh:10, L_th:0.94, ua:170, fa:178 }            // hands nearly touch overhead
  4 push-out  t:90  ease:'out'  p:{ th:16, sh:10, ua:150, fa:160 }
  5 air-in    t:150 ease:'out'  air:12  p:{ th:9, sh:5, ua:95, fa:105 }
  ```
  Total ≈ 790 ms.
- `low` keyframes — overhead peak: `ua` 164 / `fa` 174 leaves a gap. Raise to 170 / 178 so the hands almost touch.
- `low` engine — in the side angle the arms sweep forward of the frontal plane. The front-view `extraLat` 0.14
  pushes every front-view arm about 8° forward. A little forward (scapular plane) is natural; reduce it to about
  0.06 for overhead/lateral arms (E3).

## step-jacks
Verdict: **fix**
- Technique: one foot taps out to the side while the arms sweep up to a Y; return; switch sides. Weight stays
  mostly on the stance leg. It is low impact, so there is no hop.
- `high` keyframes — the stepping foot slides along the floor (toe skate 6–9 cm, ankle pop 8.6 cm at 1% and 51%).
  The foot must lift: SJ_MID needs a real knee lift.
  - Use `th1` −14, `sh1` −2, `L_th1` 0.93 with the foot clear by about 6 units.
  - The OUT key lands on the ball first (`ft1` 75), then the heel settles.
- `med` keyframes — the weight shift is backwards:
  - The pelvis moves *toward the stepping side* during the lift (anchor −6), which is impossible on one leg. While
    the foot is in the air the pelvis must move toward the **stance** leg: anchor +3 at MID.
  - Only once both feet are down does it centre between them (−8 at OUT).
- `low` keyframes — the second angle shows the step going forward-diagonal. Reduce the toward-camera depth
  (`L_th1` 0.86 → 0.95) so the step is lateral.
- Timing: lift 200 `out` → land 180 `in` (arms reach the Y on touchdown) + hold 80 → push back 200 `out` → together
  220 `in`. About 1.8 s per L+R.

## high-knees
Verdict: **polish**
- Technique: good. Thigh reaches about 86° (hip height), stance on the ball, 90° pumping arms, upright chest.
  Cadence 560 ms ≈ 214 spm, appropriately fast.
- `low` keyframes — at the knee peak the stance leg should be in full triple extension (hip, knee and ankle
  straight; `ft` about 70). It currently stays slightly flexed, so the drill looks like a "march" rather than a
  drive:
  - Set the stance leg `sh` ≈ −2 at HK_A.
  - Add a 15 ms micro-flight at the switch (pin y −92 at HK_B).
- `low` keyframes — keep `tor` 179–180. Leaning back is the most common high-knee fault; 178 is fine but don't go
  further.
- `low` engine — ponytail (E7) and fists (E9) sell the intensity.

## butt-kicks
Verdict: **polish**
- Technique: correct intent. The thigh stays vertical and the heel flicks to the glute.
- `med` keyframes — speedVariation 0.25 is the most mechanical loop in the set. The two `linear` keys plus equal
  100–110 ms spacing make it a metronome. Fix:
  - Make the flick up fast and the drop slower: heel-up 90 ms `out` + `hold: 30` at BK_T; down 120 ms `in`.
  - Replace `linear` with `inout`.
- `med` keyframes — the ankle angle is extreme at the top (`ft` −128 with the shin almost pointing up), so the foot
  hyper-flexes. At the heel-to-glute key the foot should be relaxed and slightly pointed: foot-to-shin angle about
  120–130°, i.e. `ft1` ≈ sh + 125 at BK_T (about −35 to −45 for that shin).
- `low` keyframes — the knee pop (5.3 cm at 4%) comes from MD→T; add one key between MU and T.
- `low` keyframes — the stance knee looks soft-crouched; same fix as jog (pin y −90.8 at the BK_G stance keys).

## jump-rope
Verdict: **fix**
- Technique:
  - Small, quick bounces 2–5 cm off the floor on the balls of the feet; heels never touch.
  - Knees soft (about 10°), body tall.
  - Elbows close to the ribs, forearms angled down-out, hands at hip height about 15–20 cm from the hips.
  - The rope is turned by the wrists.
- `high` keyframes — the hands are held forward at waist height (`fa` 64), like holding a tray. Bring the forearms
  down: `ua1` 6, `fa1` 38, `ua2` 4, `fa2` 34 (hands just in front of the hip crease).
- `med` keyframes — bounce height:
  - `air: 10` reads as a jump; in the filmstrip the bounce is barely visible because the legs never compress.
  - Use `air: 4`, landing knee flex `th` 10 / `sh` −10 with `ft` 76 (on the balls).
  - Use take-off `ft` 50 (ankles drive).
  - Ground contact about 55% of the cycle, flight about 45%.
- `med` engine — wrist circles (E10). The hands should trace about 5 cm circles phased to the rope. Also check sync:
  the rope must pass under the feet at peak flight. With `rope.phase 0.5` and the air key at frame 1, the rope's
  floor contact should sit in the middle of the flight window.
- `low` — 460 ms (≈130 jumps/min) is right.

## skaters
Verdict: **rework**
- Technique:
  - A lateral bound of about 0.7–1.2 m, landing softly on the outside leg: knee flexed 45–60°, hip hinged with the
    torso about 40° forward.
  - The trailing leg sweeps *behind* the landing leg (curtsy line); its toe taps or hovers.
  - Arms swing across: the arm opposite the landing leg sweeps across the body toward the landing foot, the other
    arm goes back.
  - She sticks the landing about 150 ms, then pushes off.
- `high` engine — in 3D she leans **backward** and the trailing leg comes out *in front* (second angle, 0–13% and
  50–63%). Two causes:
  - `L_tor` 0.8 is ignored by the 3D torso (`dir(bez(s), 0, …)` passes len 0, so L = 1). The forward hinge never
    appears (E2).
  - Front-view foreshortening always goes toward the camera, so a foreshortened trailing leg points forward instead
    of behind (E3).
- `high` keyframes — the forearms pass through the torso (clip 14.7 cm, 0–22% and 47–80%) and the shins cross each
  other.
  - The cross-body arm should stay in front of the torso, with depth toward the camera: `ua2` −40, `fa2` −70,
    `L_ua2` 0.75.
  - The back arm needs depth away from the camera, which also needs E3.
- Keyframes once E2/E3 exist (per side, mirror for the other):
  ```
  land     t:200 ease:'in'           anchor:['pelvis',-38]  p:{ pitch:40, th1:-8, L_th1:0.75, sh1:4,  // knee ~50° flexed (toward camera)
                                                               th2 back-behind (depth −0.6), sh2 crossing midline,
                                                               ua1 back, ua2 across }
  absorb   t:120 ease:'out' hold:150                        (pelvis 4 units lower, pitch 45)
  push     t:110 ease:'out'          anchor:['pelvis',-28]  (stance leg extends, arms start the swap)
  flight   t:200 ease:'inout' air:14 anchor:['pelvis',0]   (legs scissor through, torso pitch 25)
  ```
  About 1.25 s per L+R.
- Interim, if E2/E3 slip: render this id with the 3D camera yaw about 30° (the engine has `opts.yaw`) and reduce the
  foreshortening so at least nothing points the wrong way.

## shadow-boxing
Verdict: **fix**
- Technique:
  - Staggered stance: lead foot (her left) about 30 cm forward, feet turned about 30°, knees soft 10–15°, weight on
    the balls.
  - Chin tucked, fists at the cheekbones, elbows in front of the ribs.
  - **Jab:** lead arm snaps straight out at chin height (120–150 ms), fist turns palm-down, lead shoulder rises to
    the chin, and the arm comes back at least as fast.
  - **Cross:** rear hip and shoulder rotate about 45°, the rear heel lifts and pivots out, weight shifts onto the
    lead leg, the arm extends (170–200 ms) and returns.
  - Between punches: a light rhythmic bounce of 1–2 cm at about 2 Hz.
- `high` keyframes — the stance is square with straight legs, which reads as "standing and waving".
  - Lead knee forward `L_th2` 0.93, rear `L_th1` 0.97, both `sh` with 4–6° flex.
  - Anchor the pelvis about 2 units toward the rear foot.
- `high` engine — the cross has no rotation (E4). It needs `twist` +40 on the cross key, rear foot `ft` on the ball
  (heel up), and head stays centred (E5).
- `med` keyframes — the hand pops (6–8 cm jumps at 8–10% and 42–44%) come from 150 ms `out` with a 40 ms hold.
  - Punches should be `out` 130 ms (fast start, decelerating to full reach) with no hold.
  - Retract over 140 ms `inout`.
  - Add a mid-retraction key so the fist comes back along the same line.
- Suggested loop (≈1.55 s):
  ```
  guard-dn t:200 p:{GUARD, L_th:0.94}           guard-up t:180 (bounce, L_th 0.97)
  jab      t:130 ease:'out' p:JAB               jab-back t:140 p:GUARD
  guard-dn t:160                                cross t:170 ease:'out' p:{CROSS, twist:40, ft1:60}
  cross-back t:180 p:GUARD                      guard-up t:200
  ```
- `low` engine — fists (E9).

## mountain-climbers
Verdict: **fix**
- Technique:
  - High plank with shoulders stacked over the wrists.
  - The driving knee comes forward under the chest (hip flexion about 100–110°), with the foot hovering or the toes
    tapping lightly under the hip.
  - The back leg stays long on the ball of the foot.
  - Hips level with the shoulders (no pike, no bounce over about 3 cm).
- `high` keyframes — the drive foot target MC_KNEE [84, −16.5] puts the ankle *in front of* the pelvis (about x 75),
  so the knee crushes down toward the floor. Filmstrip 0% and 50% show a crawling crouch.
  - Use ankle target ≈ [60, −9] with `ft` 40 (toes tapping under the hip).
  - That gives a knee about 22 units above the floor, under the navel.
- `med` keyframes — the switch key MC_M `tor` 94 lifts the hips about 10 units at every switch (hip bounce).
  - Use `tor` 103–104 at the switch (≤3 units of rise).
  - Keep `tor` 107 at the A keys.
- `low` keyframes — the feet skate 3–4 cm at plant. Land the back foot directly at its final x; pass through MC_M2
  higher (y −24) rather than dragging.
- Tempo: 560 ms per L+R is right for a HIIT pace. For the warm-up cue "slow it to a step", a separate slower
  variant would need about 1100 ms.

## arm-circles
Verdict: **polish**
- Technique: arms long at shoulder height, palms down, shoulders depressed. Circles start small (about 15 cm hand
  path) and grow (about 40 cm), at about 1 circle/s, and reverse direction halfway.
- `med` keyframes — a constant ±18° circle never grows or reverses, so the loop feels like a screensaver.
  - Make the loop 3 small (±10°, 1000 ms each) + 3 large (±24°, 1200 ms each) forward circles.
  - Then the same backward (reverse the index order).
  - Total ≈ 13 s, 48 keys at `linear` 125–150 ms.
- `low` engine — the depth half of the circle can only foreshorten toward the camera. The backward half of the circle
  (hands behind the frontal plane) needs signed depth (E3).
- `low` — add a slight shoulder-girdle elevation (+1 unit) when the hands pass the top of the circle; the head stays
  still.

## arm-swings
Verdict: **polish**
- Technique:
  - Open: arms swing wide past the frontal plane (horizontal abduction about 20° behind), chest proud, slight
    thoracic extension, inhale.
  - Hug: arms cross in front at chest height, upper back rounds slightly, exhale.
  - Alternate which arm is on top.
- `med` keyframes — the same arm is on top every time and the forearms intersect (clip 7 cm, 33–70%).
  - Use 4 keys: open → hug (right on top: `ua1` −68 / `fa1` −80, `ua2` +78 / `fa2` +88, i.e. top arm about 6°
    higher) → open → hug (left on top, mirrored).
- `low` keyframes — the chest should follow the arms: `bend` −1.5 and `hd` −3 at open, `bend` +1.5 and `hd` +4 at
  hug.
- `low` keyframes — add a small rhythmic knee dip (`L_th` 0.98) on each swing; people bounce through the legs.
- `low` engine — "open" needs the arms behind the frontal plane (E3). Use ease `out` into each end, 560 ms + 60 hold.

## band-pull-aparts
Verdict: **polish**
- Technique: correct shape. Arms straight at chest height pull out to a T with the band touching the chest, then
  return. Ribs down, no arching or chin poke.
- `med` keyframes — the tempo is backwards for the cue "squeeze, then return slowly" (`tempo` 2). Use:
  - Pull: t 800 `inout`, hold 450 (the squeeze).
  - Return: t 1500 `inout`, hold 250.
  - About 3 s per rep.
- `low` keyframes — scapular retraction should show as a slightly proud chest at the T (`tor` 181, `bend` −1) while
  the hips stay put. Add a 1-unit chest rise on the pull (exhale).
- `low` engine — the band should visibly stretch (thinner at full T). Hands should grip in a knuckles-forward fist (E9).

## cat-cow
Verdict: **fix**
- Technique:
  - Hands under shoulders, knees under hips.
  - **Cat** (exhale): tailbone tucks, mid-back highest, chin toward the chest, shoulder blades spread.
  - **Cow** (inhale): tailbone lifts, belly drops, chest moves forward, gaze forward/slightly up, shoulders away
    from the ears.
  - Slow: about 3 s each way.
- `high` keyframes — the cat neck is overdone. `hd` 22 on top of `bend` 13 gives about 57° of neck flexion
  (audit). Use `hd` 14; the spine curve already carries the head down.
- `med` keyframes — cow `hd` −16 is acceptable. Prefer −12 with `bend` −11, which gives gaze to the floor about
  1.5 m ahead.
- `med` keyframes — tempo: 3.8 s per cycle is too quick for a breathing mobility drill (`tempo` 4). Use about 6.4 s.
- `med` keyframes — sequencing: the wave should start at the pelvis and finish at the head. With only `tor`/`bend`/
  `hd`, add one intermediate key per direction where the pelvis and spine have arrived but the head lags:
  ```
  cat→cow  a: t:1300 ease:'in'          p:{ tor:101, bend:-6, hd:12 }      // spine moves, head still tucked
           b: t:1300 ease:'out' hold:500 p:{ tor:103.5, bend:-11, hd:-12 }  // head arrives last
  cow→cat  c: t:1300 ease:'in'          p:{ tor:97, bend:6, hd:-8 }
           d: t:1300 ease:'out' hold:500 p:{ tor:94, bend:13, hd:14 }
  ```
- `low` keyframes — in cow the shoulders move slightly forward over the wrists. In cat she pushes the floor away
  (shoulders back about 2 units). Nudge the knee anchor ±1.
- `low` engine — a pelvis-tilt key (E11) would let the tail tuck *before* the spine moves.

## inchworm
Verdict: **polish**
- Technique: good overall.
  - Hinge and fold with soft knees, palms down near the feet.
  - Hands walk out in 4 steps to a high plank with shoulders over the wrists.
  - Hands walk back.
  - Roll up. (Matches the cues.)
- `med` keyframes — the roll-up (wrap 1300 ms) is one straight interpolation from fold to stand, so she rises like a
  hinge with a rigid back. A roll-up is vertebra by vertebra with the head last:
  ```
  roll-1  t:700  ease:'in'          p:{ tor:70,  bend:6, hd:22, th:6, sh:2 }
  roll-2  t:600                     p:{ tor:140, bend:4, hd:16 }
  stand   t:600  ease:'out' hold:300 p:stand (hd 0, arrives last)
  ```
- `low` keyframes — the descent into the fold should be a hip hinge with a flat back for the first 2/3 (`bend` 0),
  rounding only at the end (`bend` 5). Add a key at `tor` 120, `bend` 0.
- `low` keyframes — each hand step: the moving hand unweights first (shoulders drift about 1 unit toward the support
  hand, front only). In side view, just keep the 60 ms hold on landing.
- `low` engine — the ponytail should hang toward the floor in the fold and plank (E7).

## scap-push-ups
Verdict: **fine** (polish only)
- Technique: correct. Arms locked; chest sinks between the shoulders (`bend` −3), then the upper back rounds as she
  pushes the floor away (`bend` +4). Range is small and smooth.
- `low` keyframes — make the protraction slightly faster than the sink (push 700 `inout` hold 250, sink 1000 hold
  250) and exhale on the push.
- `low` engine — the motion is almost invisible in 3D because only the spine bends. A clavicle/scapula
  protraction-retraction channel (about ±3 cm, E12) would make this drill readable.

## ytw-raises
Verdict: **rework**
- Technique:
  - Hip hinge about 45° (torso 45° from vertical), knees soft 15–20°, flat back, neck neutral (gaze to the floor
    about 1 m ahead).
  - Thumbs up throughout.
  - **Y:** arms sweep to about 30° either side of the torso line, overhead.
  - **T:** arms straight out perpendicular to the torso.
  - **W:** elbows bend about 90° and pull down/back toward the ribs while the shoulder blades squeeze.
  - Each letter: raise 1 s, hold 1 beat, lower about 1.2 s.
- `high` engine — she stands **upright** in 3D (second angle, every frame). `YTW_HINGE` relies on `L_tor` 0.84,
  which the 3D torso ignores (E2). The hinge is the whole point of the exercise (lower traps / rhomboids against
  gravity), so as rendered this is a standing arm-wave.
- Keyframes once E2 exists:
  - Torso pitch 45° toward the camera, `th` 18 / `sh` −4 forward (soft knees, hips back).
  - Arm angles are relative to the hinged torso, so in front view the Y hands end at about head height.
  - W: `ua` 40, `fa` 120 (hands at about ear level, elbows tight to the sides) rather than the current `fa` 150,
    which reads as hands up by the ears ("goalpost").
- Interim: render with camera yaw about 35° so a pitched torso would read, or temporarily author in side view
  (torso `tor` 135; Y = arms along the torso line `ua` ≈ 150; W reads; T is foreshortened).
- `low` engine — thumbs-up hand pose (E9).
- Tempo: current 6.3 s per Y-T-W is about right. Make each raise 900 `inout` with hold 450, each lower 1000.

## leg-swings
Verdict: **polish**
- Technique:
  - Front/back pendulum swing from the hip.
  - Forward to about 70–80° of hip flexion with the knee straight and the ankle relaxed.
  - Back to about 25–30° of extension with a slightly bent knee.
  - Pelvis tucks on the front swing and tips forward on the back swing (torso counter-leans a few degrees).
  - Torso otherwise tall; stance knee soft.
- Good: the torso counter-lean is already there (183 forward / 175 back), and the ease pattern (`out` to the ends,
  `in` through the middle) is a correct pendulum.
- `med` keyframes — the ankle at the front peak is fully pointed (`ft1` 78 with shin 60, i.e. 18° foot-to-shin). A
  relaxed ankle at the top of a swing is neutral to slightly dorsiflexed: `ft1` ≈ 145.
- `low` keyframes — the forward peak `th1` 66 can grow to 75; the back peak `th1` −32 is good. Add a 10–15° knee bend
  on the back swing (`sh1` −48).
- `low` keyframes — the stance toe skates 3.5 cm as the leg passes through. Keep stance `ft2` 90 and IK foot2 [0,−4]
  in every key.
- `low` keyframes — the cue says "hold a wall". Without a side wall, a free far arm reaching out to the side
  (`ua2` 70, `L_ua2` 0.5, depth away from the camera) reads as balance better than hands on hips.

## air-squats
Verdict: **polish**
- Technique: good.
  - Thighs just above parallel (`th` 88), shins about 31° forward, torso about 47° forward.
  - Arms reach forward for balance, heels down, neutral head.
  - 47° is at the upper end; 40–45° (`tor` 135–138) is more typical for a mobile woman.
- `med` keyframes — the arms and torso move in lock-step with the legs. In reality the hips and knees break
  together, and the arms lead the descent (they are already forward by mid-depth). On the way up the arms lag and
  lower in the last third. Add mid keys:
  ```
  down-mid t:550 ease:'in'           p:{ tor:160, th:45, sh:-17, ua:78, fa:84, hd:-4 }
  bottom   t:650 ease:'out' hold:180 p:SQUAT_DOWN (tor 136)
  up-mid   t:450 ease:'in'           p:{ tor:150, th:52, sh:-20, ua:70, fa:76 }
  top      t:450 ease:'out' hold:300 p:{ tor:181, ua:8, fa:14 }   // tor 181 = slight glute squeeze at lockout
  ```
  ≈ 2.6 s per rep, matching `tempo` 2.
- `low` — inhale on the way down, exhale on the way up (breath layer E1).

## alt-reverse-lunges
Verdict: **fix**
- Technique:
  - Step back about 65–75 cm onto the ball of the foot.
  - Drop straight down to two right angles: front thigh about parallel, front shin near vertical, back thigh near
    vertical, back knee hovering 3–5 cm above the floor.
  - Torso tall or leaning ≤10°.
  - Drive through the front heel to bring the back foot forward.
- `high` keyframes — the bottom key RL_LOW uses `ease: 'in'`, accelerating into the bottom (crash). Use `out` or
  `inout`, t 600, and keep the 220 hold.
- `med` keyframes — the back step of −92 units is long for a 172-unit woman. Use −78. That also reduces stretch on
  the back hip so the back thigh reaches vertical.
- `med` keyframes — the front (planted) foot skates 7–12 cm (audit, 4–54% and 54–98%). The front foot IK target must
  be identical in all four keys of a side *and* in the transition into the next side's keys. Currently side B
  starts with the previous back foot at [0,−4], which slides.
- `low` keyframes — add a slight forward torso lean at the bottom (`tor` 174) and the matching rise. Arms: hands on
  hips is fine. A version with relaxed natural arm swing (opposite arm forward) looks more athletic.
- Tempo: ≈2.5 s per rep is right (`tempo` 2.5).

## hip-circles
Verdict: **fix**
- Technique:
  - Hands on hips, feet hip-width, knees soft.
  - The pelvis draws big slow circles: about 10–12 cm side to side and about 8 cm forward/back.
  - Shoulders stay roughly over the feet (the torso counter-tilts).
  - About 3–4 s per circle; switch direction halfway.
- `high` engine — only the lateral component reaches 3D. The forward/back half lives in `L_tor`, which the 3D torso
  ignores (E2/E6). In the filmstrip she just sways a little sideways.
- `med` keyframes — amplitude ±9 is too small to read. Use ±12, and tor counter-tilt ±8.
- `med` keyframes — tempo 2.5 s per circle → 3.6 s (12 keys × 300 ms).
- `med` keyframes — no direction change. Make the loop two circles: 12 keys clockwise, then the same 12 in reverse
  order (7.2 s).
- `med` keyframes — the forearms clip the torso (7.8 cm). Hands on hips should rest on the iliac crest: thumbs back,
  fingers forward, elbows out (`ua` 40 / `fa` −70 per side, or an IK hand target at pelvis ±14, −6 units above the
  hip joint).
- `low` keyframes — knees: the knee on the side the pelvis moves toward straightens, the other softens. `fleg`
  already does this.

## glute-bridges
Verdict: **polish**
- Technique: good end positions. Feet flat about hip-width with heels near the fingertips; hips lift to a straight
  shoulder–hip–knee line; arms long with palms pressing; one-beat squeeze (600 ms hold).
- `med` keyframes — the cue "lower slowly, one vertebra at a time" is not shown. The torso goes down as a rigid
  plank.
  - Add a descent key where the upper back has landed but the pelvis is still up (`tor` −76, `bend` +3), then the
    pelvis lands last.
  - Lower: 1600 ms total (`inout` 900 + `out` 700).
- `low` keyframes — the lift should start with a posterior pelvic tilt (low back flattens, 200 ms) before the hips
  leave the mat. Add a key `tor` −86, `bend` +1.5, t 250 at the start of the rise.
- `low` keyframes — top: ribs down, no lumbar arch (`bend` 0 to +0.5, never negative). The knees stay hip-width.
- Tempo: up 900 `out`, hold 700, down 1600, rest 300 ≈ 3.5 s (`tempo` 2.5 with a squeeze).

## worlds-greatest-stretch
Verdict: **rework**
- Technique (front leg = near leg 1):
  1. Deep lunge: front foot flat, front shin about vertical, back leg long with the knee *off* the floor, back heel
     up.
  2. The front-leg-side elbow sinks toward the front instep (groin / hip-flexor stretch) for 1–2 breaths.
  3. That hand plants beside the foot. The *opposite* hand is already planted *inside* the front foot.
  4. Rotate the chest open toward the front-leg side and reach the front-leg-side arm to the sky. The eyes follow
     the hand. Hold 2 breaths.
  5. Return. Switch sides.
- `high` keyframes — wrong arm.
  - The far arm (2) reaches up, so she rotates *away* from the camera and opens her back to the viewer.
  - Swap: the far hand (2) stays planted inside the front foot (IK about [16,−4.5]), and the **near** arm (1)
    rotates to the sky. The chest then opens toward the camera, which reads far better.
- `high` engine — there is no thoracic rotation at all. The chest stays facing the floor while the arm goes up, so it
  reads as an arm raise. This needs `twist` about 70–80° (E4) and head-look at the top hand (E5).
- `med` keyframes — the elbow-to-instep phase is missing. Add a key with `ua1` 15 / `fa1` 95 (elbow dropping inside
  the front knee, near the ankle) and `tor` 100.
- `med` keyframes — tempo. 3.8 s is far too fast for a `tempo` 8 stretch. Suggested loop (≈10.5 s):
  ```
  set       t:1000 hold:300   lunge, both hands down
  elbow     t:1500 hold:1500  elbow toward instep (exhale)
  hand      t:700             near hand plants outside/beside the foot
  open      t:1800 ease:'inout' hold:2500  twist 75, ua1 178, hd looks up (eyes lead by ~150 ms)
  close     t:1500 hold:300
  ```
- `med` engine — the elbow pops 14 cm at 44% and 75% on IK release/re-acquire. IK weight should ease in/out over the
  transition rather than switching (see the other reviewers' engine notes).

## good-mornings
Verdict: **fix**
- Technique:
  - Fingers lightly laced behind the head, elbows wide in line with the ears.
  - Knees soft 15–20°.
  - Hips push straight back (pelvis travels about 10–15 cm behind the ankles).
  - Flat back, chest proud, neck neutral.
  - Hinge until the hamstrings stop you: about 60–75° for most women. Horizontal is the far end of the range.
  - Squeeze the glutes to stand.
- `high` engine — the hands are not behind the head. With `L_ua` 0.45 and `L_fa` 0.55 in side view, both segments
  foreshorten *outward* (lateral) and the hands end up about 40 cm out to the sides ("airplane wings", filmstrip
  bottom row). The forearm needs depth back toward the midline (signed depth, E3).
  - Best fix: IK hand targets at the occiput with a z component (both hands meet behind the head), plus a laced-
    fingers hand pose (E9).
- `low` keyframes — depth: `tor` 98 (≈ horizontal) is fine for a mobile athlete. For a warm-up demo `tor` 110–115
  looks more like a typical woman and keeps the flat-back cue believable (`bend` −1.5 ✓).
- Tempo: down 1600 `inout` (eccentric), hold 200, up 1100 `inout`, top hold 300 with `tor` 181 (glute squeeze).

## lateral-lunges
Verdict: **rework**
- Technique:
  - Step wide (about 1.5–2× shoulder width), toes forward.
  - Sit the hips *back* and down onto the stepping leg: knee about 90°, tracking over the toes.
  - The other leg is straight; both heels stay down.
  - Torso hinges forward 30–45° with the chest up.
  - Arms reach forward as a counterweight, or hands in prayer at the sternum.
  - Push off the bent leg back to centre.
- `high` engine — no hip hinge in 3D (E2), so she sits bolt-upright. The second angle (75%) shows the pelvis dropping
  straight down and backward like sitting on a stool, and the audit flags "knee bends backwards 12°". The lunging
  knee should come toward the camera (that part is right, `L_th1` 0.5), with the torso pitched forward over it.
- `high` keyframes — the stepping foot slides 8–12 cm and the ankle pops 15 cm (4% and 54%). The foot must lift about
  6–8 units during LL_STEP (knee forward `L_th1` 0.86 is there, but the foot target −20 is mid-air *and* travelling).
  - Add a touchdown key: foot at full width, on the ball.
  - Then the sink key.
- `med` keyframes — weight shift: during the step, weight stays over the stance leg (pelvis anchor +3 toward the
  stance side, not −20). After touchdown the pelvis travels to −61.5 as she sits.
- `med` keyframes — the sink key LL_SIT uses `ease: 'in'` (accelerates into the bottom). Use `out` or `inout`,
  t 800, hold 400.
- `med` keyframes — prayer hands clip the torso (11.7 cm on both forearms, all loop). Move the hands about 10 units
  forward (depth toward the camera) or, better, reach the arms forward at the bottom (`ua` ±75 with `L_ua` 0.5), as
  a real counterbalance.

## calf-raises
Verdict: **polish**
- Technique:
  - Feet hip-width, a hand on the wall for balance.
  - Rise straight up as high as possible: heel lift about 8–10 cm (≈45° plantarflexion), weight over the big/second
    toe, no outward ankle roll.
  - Knees straight but not locked.
  - Pause 1 beat, lower over 3 s.
- `med` keyframes — the lowering is 1.5 s; the cue says 3 s. Use rise 700 `out`, hold 450, lower 2600 `inout`,
  bottom hold 300 (≈4 s).
- `med` engine — the rise reads small in 3D (heel lift looks like 3–4 cm in the filmstrip) even though `ft` 42 should
  give about 10 units. Check the 3D foot/toe bone mapping for plantarflexion.
- `low` keyframes — add the balance hand. Wall prop in front at x 60, `ik: { hand1: [52, -118] }`, the far hand
  resting on the wall too or by the side.
- `low` keyframes — at the top, a tiny anteroposterior balance sway (`tor` 181 → 179.5 → 181 within the hold) shows
  she is balancing.

## dead-bug
Verdict: **polish**
- Technique: correct.
  - Supine with the low back flat; arms vertical over the shoulders; hips and knees at 90/90 (thighs vertical, shins
    horizontal).
  - The opposite arm reaches overhead to hover just above the floor while the opposite leg extends long, heel about
    5–10 cm off the floor.
  - Exhale on the extension. The contralateral pairing is right.
- `med` keyframes — arm and leg should arrive together, and the knee straightens progressively *with* the hip, not
  before.
  - Add a mid key where the thigh is at 135° and the shin at 120° while the arm is at 220°.
  - Tempo: extend 1400 `inout`, hold 400, return 1100, hold 200 (≈6.2 s per L+R).
- `low` keyframes — the head stays down (`hd` ≤ 5); ribs knit down. At full extension the foot is softly dorsiflexed
  (`ft` about 170), not pointed.
- `low` engine — breathing (E1): the belly draws in on the extension.

## bird-dog
Verdict: **polish**
- Technique: correct end pose.
  - Arm forward at shoulder height, opposite leg back at hip height, foot flexed (toes to the floor).
  - Hips square, neutral spine, head down.
- `med` engine — the reaching elbow pops 9 cm at 17%, 38%, 67% and 88% when the hand IK is released or re-acquired.
  In the filmstrip the arm goes out forward-*down-sideways*. The hand should slide along the floor briefly, then
  lift. Blend the IK weight over the first 30% of the transition (engine), or add a keyframe where the hand is still
  at floor height 10 units forward.
- `med` keyframes — sequencing: weight shifts onto the support hand and knee *before* anything lifts (front-view
  pelvis shift; in side view add a 200 ms "brace" key with `bend` 0 and `hd` 2). The leg slides back with the toes
  on the floor, then lifts.
- `low` keyframes — the leg must stop at hip height. `th2` −90 is correct; don't exceed it (no lumbar arch, `bend`
  ≥ 0).
- Tempo: out 1200, hold 1500 (the "balance a cup" pause), back 1000, reset hold 300 (≈4 s per side).

## plank
Verdict: **fine**
- Technique: correct.
  - Elbows under the shoulders, forearms parallel, straight line head to heels, on the toes.
  - Neutral neck (gaze to the floor just ahead of the hands).
  - A 3.6 s breathing micro-motion is already present.
- `low` keyframes — make the breath 4.5 s (inhale 1800 / exhale 2700). Add a tiny hip micro-adjustment (pelvis
  ±0.5 unit) every other breath so it isn't a perfect sine.

## superman
Verdict: **polish**
- Technique: correct.
  - Prone, arms long overhead.
  - Lift arms, chest and legs together about 10–15 cm.
  - Gaze at the floor (neck long), glutes squeezed. Hold, then lower slowly.
- `med` keyframes — the lift (900 ms) looks snappy for a back-extensor hold. Use up 1200 `inout`, hold 1800, down
  1300 `inout`, rest 600 (≈4.9 s).
- `low` keyframes — `hd` −6 is fine; don't go below −8.
- Optional cue variant (`low`): in the hold, pull the elbows down into a W (`ua` 35, `fa` 100, `L_ua` 0.8), then
  reach again. This adds life to the hold.

## russian-twist
Verdict: **rework**
- Technique:
  - Seated V: torso leaning back about 45° with a long spine and proud chest; knees bent about 90°; heels down or
    feet lifted.
  - Hands clasped at the sternum.
  - The **ribcage** rotates 30–45° each side and the hands tap the floor beside the hip. The head follows the hands.
- `high` engine — the torso is **vertical** in 3D (second angle, every frame) because the lean-back is not
  representable in front view (E2). There is no rotation (E4), only a sideways tilt (`tor` 186), so she is waving
  her hands rather than twisting.
- `high` keyframes — the forearms clip the torso (13.7 cm across the loop). The hands should travel in front of the
  belly (depth toward the camera) and clasp as one unit (E9). Give both hand IK targets the same point with z
  forward.
- Keyframes once E2/E4 exist:
  - `pitch` −45 (lean back), `twist` ±40, `hd` follows with `look` (E5).
  - Hands at [±30, −22] relative to the pelvis.
  - Knees slightly toward the opposite side of the twist (±3° counter).
- Tempo: 700 `inout` + hold 150 each side (≈1.7 s per L+R, "with control").

## bicycle-crunch
Verdict: **rework**
- Technique:
  - Hands lightly behind the head, elbows wide.
  - Shoulder blades off the floor.
  - Rotate one shoulder (elbow) toward the opposite knee as that knee comes in (hip flexion about 110–120°).
  - The other leg extends long and low (about 30–45° above the floor).
  - The twist is through the ribs, not by pulling the neck.
- `high` engine — the hands are **not behind the head**. In 3D both arms stretch out overhead (as in hollow hold), so
  it reads as a different exercise. This is the same foreshortening-sign problem as good-mornings: hands need depth
  back toward the midline, ideally IK targets at the occiput (E3/E9).
- `high` engine — no trunk rotation (E4); the move is defined by it. Needs `twist` ±35 synced to the knee.
- `low` keyframes — legs are good. Add a hold so the "slow and controlled" cue shows: 800 `inout` + hold 250 per
  side (≈2.1 s per L+R).

## hollow-hold
Verdict: **fine**
- Technique: correct.
  - Low back pressed down, shoulder blades lifted, arms by the ears overhead.
  - Legs straight about 20° up, toes pointed, chin slightly tucked. A breathing micro-motion is present.
- `low` keyframes — under effort people breathe shallower and faster. Use a 3.0 s breath, and add a very small leg
  height fluctuation (`th` 109 → 108) on the exhale.

## leg-raises
Verdict: **polish**
- Technique: correct.
  - Supine, hands by the sides, legs straight.
  - Raise to vertical, lower until just before the back arches; heels hover.
- `med` keyframes — "lower slowly" is not honoured: down 1400 versus up 1100. Use down 2300 `inout`, bottom hover
  hold 300, up 1200 `inout`, top hold 250 (≈4 s).
- `low` keyframes — at the top, a slight posterior pelvic tilt (the hips curl 1–2 cm). At the bottom the feet should
  be pointed in line (`ft` 180 ✓). Head stays down (`hd` 4 ✓).

## side-plank
Verdict: **fix**
- Technique:
  - Forearm on the floor with the elbow directly under the shoulder and the forearm pointing forward (toward the
    camera).
  - Body in a straight line head to heels with the hips lifted.
  - Feet stacked (or top foot in front).
  - Top arm to the sky or hand on the hip; head in line with the spine.
- `high` keyframes / verify — the legs look scissored in the second angle, with one leg apparently crossing under the
  torso near the support arm in the default view.
  - `SP` uses the shortcut `th: 75, sh: 75`. Per the format, front-view shortcuts are *mirrored* (`th1` = −75,
    `th2` = +75), which sends the two legs in opposite directions.
  - Set them explicitly: `th1: 75, sh1: 75, th2: 75, sh2: 75`, with `L_th2` 0.97 for a slight top-foot-forward
    stagger.
- `med` — the support arm reads as a straight arm in places. Keep `ua1` 0 (upper arm vertical under the shoulder) and
  check that `L_fa1` 0.16 projects the forearm *toward* the camera along the floor.
- `low` keyframes — breathing is present (3.6 s). Add a slight hip lift on the exhale (pin y −38.2 ✓) and keep the
  head neutral (`hd` −4 tilts it toward the floor; use −1).

## flutter-kicks
Verdict: **polish**
- Technique: correct.
  - Legs long, 10–30 cm off the floor.
  - Small alternating kicks from the hips (amplitude 10° ✓), toes pointed, low back down.
- `low` keyframes — 520 ms per L+R (≈230 kicks/min) is a buzz. Real flutters are about 140–160/min: use 380 per key
  (760 ms loop).
- `low` keyframes — add a 2–3° knee softness on the upward kick, and a tiny ankle lag, so the legs whip rather than
  pivot as rigid sticks.

## childs-pose
Verdict: **polish**
- Technique: correct.
  - Hips back toward the heels, chest melting toward the thighs, forehead on the mat.
  - Arms long forward, palms down.
- `med` keyframes — the breath is 3.8 s; use 5.5 s (inhale 2200: back ribs rise `bend` +1.5, `tor` +1; exhale 3300:
  hips sink 1 unit toward the heels).
- `med` keyframes — the hands are free, so they drift with each breath. Pin them: `ik: { hand1: [x, -4.5], hand2:
  [x, -4.5] }` at the current palm position.
- `low` — "knees wide" cannot be read in side view. Optionally add a slight foreshortening of the near thigh.

## cobra-stretch
Verdict: **polish**
- Technique: correct.
  - Hands under the shoulders, elbows bent and hugging the sides; chest rises while the hips stay down.
  - Shoulders away from the ears, neck long. Low/baby cobra is a sensible default.
- `med` keyframes — `hd` −10 at the top lifts the chin. Use `hd` −4 so the gaze is forward-down and the neck is long.
- `med` keyframes — tempo: rise on the inhale over 2 s, hold for 2 breaths, lower on the exhale. Suggested loop
  ≈11.5 s:
  ```
  down     t:1800 hold:1200
  up       t:2000 ease:'inout' hold:400
  breathe  t:2200 (tor 121, bend -7)   t:2200 (tor 124, bend -8)
  ```
- `low` engine — the shoulder depression ("away from ears") needs a clavicle channel (E12).

## quad-stretch
Verdict: **polish**
- Technique:
  - Stand tall on one leg with a soft knee.
  - The same-side hand holds the ankle, heel to glute, knees side by side.
  - Tailbone slightly tucked; the other hand on a wall or out for balance.
- `med` keyframes — the free arm points straight forward at shoulder height (`ua2` 82), which looks like a zombie
  reach. Use a hand on the hip or a relaxed balance arm out to the side (`ua2` 45, `fa2` 60, `L_ua2` 0.6, depth to
  the far side). Or add a wall prop with hand IK if the wall is wanted.
- `low` keyframes — balance life: a subtle sway (`tor` 180 → 181.2 → 179.6, 2.5 s period, offset from the breath) and
  a tiny free-hand correction (±3°).
- `low` keyframes — "tuck your tailbone": `bend` +0.5 and pelvis forward about 1 unit at the deepen key (E11 later).
  The ankle-extreme flag is acceptable here (the foot is held pointed); reduce `ft1` to −150.

## hamstring-stretch
Verdict: **fix**
- Technique:
  - Sit tall on the sitting bones with legs long.
  - Inhale, arms up, lengthen.
  - Exhale, hinge from the **hips** with a long spine; the hands slide along the legs to the shins/ankles.
  - Only the upper back rounds slightly at the end; the neck relaxes.
- `med` keyframes — the fold is mostly spinal rounding (`bend` 7–8, `hd` 12) and the hands float above the legs. Use:
  - HAM_FOLD `tor` 118, `bend` 3.5, `hd` 7, with hand IK on the shins: `ik: { hand1: [ankleX - 12, -14], hand2:
    same }`.
  - Deepen key: `tor` 114, `bend` 4.5, `hd` 9, with the hands sliding 6 units further.
- `low` keyframes — the return phase sweeps straight from the fold to arms overhead. Real: walk the hands back along
  the shins, roll up to sit tall (head last), *then* inhale the arms up. Add a sit-tall key (`tor` 172, arms down,
  hands on the thighs).
- Tempo: arms up 1400, hold 300; fold 2200 `inout`; 2 breaths deepening 2 × 2500; return 1800 (≈13 s).

## figure-four
Verdict: **rework**
- Technique:
  - Supine, head and shoulders relaxed on the mat.
  - The right ankle crosses over the left knee, so the right knee opens *out to the side* (hip external rotation)
    with the foot flexed.
  - The left foot lifts. The hands thread behind the left thigh (right hand through the gap, left hand around the
    outside) and pull the thigh toward the chest.
  - Sacrum stays down. Breathe; the pull deepens on the exhale.
- `high` keyframes / engine — in 3D the legs are knotted.
  - The near knee "bends backwards 106°" because foot1 IK has `bend` −1. It should be +1, or resolved by an explicit
    pose.
  - The near thigh must point **toward the camera** (knee open): `th1` ≈ −120 with `L_th1` 0.55.
  - The near shin crosses the far thigh horizontally (`sh1` ≈ −90 with `L_sh1` 0.6), with the ankle resting just
    above the far knee.
  - The open knee needs depth toward the camera, which current side-view depth gives for side 1, so this part should
    work.
- `high` keyframes — the hands sit on the chest instead of behind the far thigh. The grab target (62% along the
  thigh) appears unreachable in 3D. Move it closer: 45% along the thigh, 6 units below it (the hamstring side),
  elbows bent and wide.
- `med` keyframes — the head is lifted (`tor` −96, `hd` 12). For a relaxing stretch use `tor` −91, `hd` 3.
- Tempo: breathe 5 s (exhale pull `th2` −158 → −166 over 3000 ms; inhale release over 2000 ms).

## chest-opener
Verdict: **fix**
- Technique:
  - Interlace the fingers behind the back at the sacrum and straighten the arms.
  - Lift the hands gently away (shoulder extension 35–45°).
  - Roll the shoulders back and down; lift the chest (slight thoracic extension); chin neutral to slightly lifted.
  - Breathe into the front ribs.
- `high` engine — the hands are not together. In 3D the arms hang apart in an A shape (second angle, every frame).
  The side-view arm `extraLat` 0.13 abducts both arms outward, and there is no way to bring the hands to the
  midline behind the back. Needs signed depth / an IK target with z = 0 behind the sacrum (E3) plus an interlaced
  hand pose (E9).
- `low` keyframes — ROM `ua` −38 → −50 is good. Add `bend` −2.5 and shoulder depression at the peak. Breathe 5 s in
  the hold (CHEST_B ↔ the third key ✓).
- `low` keyframes — a slight forward weight shift onto the forefoot as the hands lift (`tor` 181 is fine; anchor +1)
  is natural.

## tricep-stretch
Verdict: **rework**
- Technique:
  - One arm raised, elbow fully bent, pointing to the ceiling beside the ear; the hand reaches down between the
    shoulder blades.
  - The other hand reaches over the head and presses the elbow gently back/in.
  - Head tall (not pushed forward by the arm). Breathe.
- `high` engine — the pressing hand ends **in front of the face** (filmstrip: hand at chin level), not on the elbow.
  The far arm's 2D IK target is above the head, but in 3D it cannot reach over the top of the head without depth,
  so it folds forward across the face (E3, 3D IK target with z).
- `med` keyframes — the side view hides the classic shape. This stretch reads best from the **front**: stretched arm
  on screen-left with the elbow up and the forearm behind the head (needs depth away from the camera); the other
  hand crosses over the head to the elbow. Recommend `view: 'front'` once E3 exists.
- `low` keyframes — deepen on the exhale (`ua1` 172 → 176 ✓), with the head nodding 2° *back* (not forward) as the
  elbow presses behind it. The breath period of 3.6 s → 5 s.

## downward-dog
Verdict: **polish**
- Technique:
  - Hands shoulder-width, arms in line with the torso, hips high.
  - Heels reaching down; knees may bend to keep the spine long.
  - Head between the upper arms, neck relaxed, gaze toward the knees.
  - Pedal: one knee bends (heel lifts) while the other heel presses down.
- Good: the V is right (`tor` 42 with arms on the same line). Hip-pinned with foot IK is correct.
- `low` keyframes — pedal tempo 800 + 250 per side is fine. Make it 1000 `inout` + 300, and lower the hips 1 unit
  toward the straight-leg side's heel. The bent knee should travel visibly forward (≈20°): push that heel higher
  (`ft` 30).
- `low` keyframes — add a breath (spine lengthens: pelvis pin +1 unit up/back on the inhale) during the 500 ms
  both-heels hold, which could also grow to 1500 ms.
- `low` engine — the ponytail should fall toward the floor (E7); the hair currently stays "up" relative to the head.

## hip-flexor-stretch
Verdict: **fix**
- Technique:
  - Half-kneeling: back knee down under or slightly behind the hip, front knee about 90° over the ankle.
  - Torso tall with the **tailbone tucked** (posterior tilt) and the back glute squeezed.
  - Shift the hips forward 3–6 cm until the stretch is felt at the front of the back hip.
  - Reach the back-leg-side arm overhead (with a slight lean away) to deepen. Breathe.
- `high` keyframes — the deepen key uses `bend` −2 / `tor` 183: an arched low back, the exact fault the cue warns
  against. A lumbar arch takes the stretch off the hip flexor. Use `bend` +1, `tor` 180.5, and the pelvis forward 6
  (HF_B dx 6 rather than 8).
- `med` keyframes — the overhead reach is missing. The back leg is leg 2 (far), so the far arm goes up: `ua2` 172,
  `fa2` 176 (side view, behind the head). The near hand rests on the front knee (IK about [56,−50]).
- `med` keyframes — tempo: hold time is short for a 40 s cool-down. Use sink 2000 `inout`, breathing hold 2 × 2500
  with ±1 unit pelvis drift forward on the exhale, back 1800 (≈9 s).

## cross-body-stretch
Verdict: **fix**
- Technique:
  - The arm crosses the chest straight at shoulder height, close to the body; the hand passes beyond the opposite
    shoulder.
  - The other forearm hooks just **above the elbow** and draws the arm in.
  - The stretched shoulder stays down. The head is neutral, or turns slightly away from the stretched arm.
- `high` engine — the second angle shows the stretched arm pointing **forward** (hand about 45 cm in front of the
  body), not across the chest. Front-view `L_ua1` 0.85 plus the engine's front-view arm `extraLat` 0.14 both push it
  forward.
  - Use `L_ua1` 0.95, `L_fa1` 0.93.
  - Reduce the front-view `extraLat` for adducted arms (E3).
  - Target: hand about 10 cm in front of the opposite shoulder.
- `med` keyframes — the hugging hand target [8,−134] sits near the stretched arm's wrist/forearm. It should be on the
  upper arm just above the elbow: about 12 units from the shoulder toward the elbow, then 3 units forward.
- `low` keyframes — the breath is 3.6 s → 5 s. On the exhale, pull 2–3° further across (`ua1` 92) and depress the
  shoulder (`hd` −2, E12).

---

## Engine requests (features the engine needs, with the ids that depend on them)

| # | Feature | Why | Ids |
|---|---|---|---|
| **E1** | **Idle breathing layer**: per-anim `breath: { period, amp }` adding Spine1/Spine2 pitch ±1–1.5°, clavicle lift, slight head counter-nod; exhale longer than inhale | Removes the frozen look in holds and gives stretches life without hand-keyed breath frames | plank, side-plank, hollow-hold, childs-pose, cobra-stretch, quad-stretch, hamstring-stretch, figure-four, chest-opener, tricep-stretch, downward-dog, hip-flexor-stretch, cross-body-stretch, worlds-greatest-stretch, cat-cow, dead-bug, glute-bridges (top), superman (hold) |
| **E2** | **Torso pitch toward/away from the camera in front view.** In 3D the torso ignores `L_tor` (`dir(bez(s), 0, …)` passes len 0, so L = 1). Honour `L_tor`, or add an explicit `pitch` key (+ = toward camera) | Hip hinges and lean-backs are invisible in front view | ytw-raises (no hinge at all), skaters, lateral-lunges, russian-twist (lean back), hip-circles (front/back pelvis), good-mornings if moved to front view |
| **E3** | **Signed depth / 3D IK targets.** Currently all foreshortening goes toward the camera (front) or laterally outward (side). Need `L_` with a sign (or `Z_<seg>`) and IK targets `[x, y, bend, z]`, so limbs can go *behind* the body or *toward the midline*. Also reduce the fixed front-view arm `extraLat` (0.14), which pushes every front-view arm about 8° forward | Hands behind the head, hands clasped behind the back, a leg crossing behind, an arm over the head, arms behind the frontal plane | good-mornings, bicycle-crunch, chest-opener, tricep-stretch, cross-body-stretch, skaters (trailing leg), arm-swings (open), arm-circles (back half), jumping-jacks, step-jacks, russian-twist (hands in front of belly) |
| **E4** | **Trunk twist (axial rotation)** key `twist` (deg) distributed over Spine/Spine1/Spine2 (about 20/35/45%), pelvis fixed | Rotation is the defining motion of several moves; also natural counter-rotation in gait | worlds-greatest-stretch (75°), russian-twist (±40), bicycle-crunch (±35), shadow-boxing cross (40), skaters (arm-swing coupling ±15), march/jog/high-knees (±4–6 counter-rotation) |
| **E5** | **Head yaw / look-at** (`look: 'hand1'` or `hy` deg) with about 100 ms lead or lag | Gaze follows the hand in rotations; the head turning away deepens neck/shoulder stretches | worlds-greatest-stretch, russian-twist, shadow-boxing (eyes stay on target while the torso rotates), cross-body-stretch, tricep-stretch |
| **E6** | **Pelvis lateral shift / roll** in side view and pelvis depth in front view | Weight shift onto the stance leg, hip hikes and level hips | hip-circles, step-jacks, lateral-lunges, bird-dog, leg-swings, march-in-place, quad-stretch |
| **E7** | **Ponytail / hair spring-damper** (2–3 bone chain, gravity-aware) | Biggest single realism gain in cardio; also sells inversions | jog-in-place, high-knees, butt-kicks, jumping-jacks, step-jacks, jump-rope, skaters, shadow-boxing, mountain-climbers, inchworm, downward-dog, childs-pose, cat-cow |
| **E8** | **Distal lag / follow-through** (per-segment phase delay, e.g. forearm 40 ms, hand 60 ms, foot 40 ms) | Kills the rigid-puppet look; raises speedVariation in fast cyclic moves | jog, high-knees, butt-kicks, march, jumping-jacks, arm-swings, leg-swings, flutter-kicks, arm-circles |
| **E9** | **Hand poses** per frame: `fist`, `looseFist`, `flat`, `thumbsUp`, `interlaced` (two hands locked), `prayer`, `clasp` (Russian twist) | Hands are a large part of how competent a demo looks | shadow-boxing (fist), jog/high-knees/butt-kicks/march (loose fist), ytw-raises (thumbs up), chest-opener / good-mornings / bicycle-crunch (interlaced), lateral-lunges (prayer), russian-twist (clasp), band-pull-aparts (grip) |
| **E10** | **Wrist circles** synced to the rope phase | The cue says "turn the rope with your wrists" | jump-rope |
| **E11** | **Pelvic tilt key** (`pt`, anterior/posterior) independent of `tor`/`bend` | Many cues are about the pelvis: "tuck tailbone", "press low back down", "tailbone lifts" | cat-cow, glute-bridges, hip-flexor-stretch, quad-stretch, dead-bug, hollow-hold, leg-raises |
| **E12** | **Scapula/clavicle channel**: protraction/retraction and elevation/depression | Shoulder-blade drills are invisible without it; "shoulders away from ears" cues | scap-push-ups, band-pull-aparts, ytw-raises, cobra-stretch, cross-body-stretch, chest-opener, arm-swings |
| **E13** | **IK weight blending on acquire/release** (ease the IK weight over the transition instead of switching) | Elbow pops when a hand leaves or lands on the floor | bird-dog, worlds-greatest-stretch, inchworm |
| **E14** | **Plantarflexion check** on the 3D foot (heel rise looks about half of what `ft` specifies) | Calf raise height; jump/rope push-offs | calf-raises, jump-rope, high-knees, jumping-jacks |

## Priority (coach's view, biggest perceived-quality gains first)
1. E2 + E3. Without them ytw-raises, skaters, lateral-lunges, russian-twist, good-mornings, bicycle-crunch,
   chest-opener, tricep-stretch and cross-body-stretch show the wrong exercise or broken technique.
2. Keyframe-only `high`s:
   - side-plank leg mirroring
   - worlds-greatest-stretch arm choice
   - mountain-climbers drive foot target
   - ease `in` into the alt-reverse-lunges and lateral-lunges bottoms
   - hip-flexor-stretch lumbar arch
   - jump-rope arms
   - step-jacks foot slide and weight shift
   - shadow-boxing stance
   - figure-four leg/hand setup
3. E4 + E5 (rotation and gaze).
4. E1 breathing + E7 ponytail. These are cheap and global, and make everything feel alive.
5. Tempo retunes to the `tempo` and cue values (cat-cow, calf-raises, leg-raises, band-pull-aparts, the stretches).
