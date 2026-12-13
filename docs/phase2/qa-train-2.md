# QA catalog: anims-train.js, part 2 (21 exercises)

Sources: the spec in `js/anim/anims-train.js`, `dev/audit/out/before-audit.json` and every `before-<id>.jpg` filmstrip
(top row = app camera, bottom row = second angle), checked against the cues in `js/data/exercises.js`.
Tags: severity `high | med | low` and cause `keyframes | engine`. "Auto:" lines confirm or dismiss the automatic issues.
Engine causes are described once, under "Engine-level patterns" at the end (E1–E7), and referenced by number.

Verdict counts: **fine 2 · polish 7 · fix 9 · rework 3**

---

## overhead-tricep-ext: verdict **fix**
- Auto: no issues flagged. The filmstrip shows the two problems below.
- **high · keyframes**: the forearm sweeps through the face on the way down. Frame 1 has `fa: -28`, and the
  interpolation runs 174 → 90 → 0 → -28. That path points the forearm forward and then straight down through
  the head. At 25% and 75% the dumbbells are in front of her face. Use `fa: 332` (the same direction, reached
  through the back) so the forearm folds back over the head via 180 → 270 → 332 and the weight lowers behind
  the neck.
- **high · engine (E6)**: the wrong equipment is shown. The cue says "Hold one dumbbell overhead with both
  hands", but `hand: 'both'` draws two dumbbells, one in each hand. The spec needs a single dumbbell held
  vertically with both palms under the top plate, and the hands together behind the head.
- **med · keyframes/engine (E1)**: in the bottom row at 38–63% the elbows flare wide, which the exercise data
  lists as a mistake ("keep them narrow and forward"). Some of this comes from the bad forearm path above, so
  check again after the `fa` fix. The elbows should point forward: keep `ua` at 165–170 in both frames.
- **low · keyframes**: nothing else moves. Add a slight rib-down brace at the bottom (`bend: 0.3`) and a small
  head nod forward (`hd: 4`) so the head makes room for the weight.

## pike-push-ups: verdict **polish**
- Auto `floor` sinks 2.7 cm at 832–1836 ms (bottom): **dismiss / low**. It is the palms and wrists at the IK
  depth; to clean it up, change the hand IK y from -4.5 to -5.5.
- **med · keyframes**: the range of motion is short. The head only drops about a forearm-length, and at 50% it
  is still well above the floor. The cue says "head lands just ahead of your hands". At the bottom, lower
  `tor` to about 15 and set `hd: -10` so the crown nearly reaches the floor in front of the hands. Move the
  hand IK x from 62 to about 58 so the head lands ahead of the hands.
- **med · engine (E1)**: in the bottom row the elbows flare straight out (about 90°), but the cue says about
  45°. A side-view spec cannot set elbow flare.
- **low · keyframes**: hips are high enough (good). The legs stay rigid. Allow a slight heel lift at the bottom
  (`ft` 52 → 46).

## pull-ups: verdict **rework**
- **high · keyframes**: the known issue is confirmed. In the side angle at 0% and 88% the feet are only about
  5 cm off the floor, so at the dead hang she looks like she is standing or on tiptoe. They only clear the
  floor clearly near the top (38–63%). The 2D numbers (pelvis -129, about 39 units of lift) do not give real
  clearance on the 3D model (see E7). Raise everything about 35 units: bar `y: -265`, hand IK `[-27, -263]` /
  `[27, -263]`, pelvis pin -164 at the bottom and -214 at the top. That gives at least 30 cm of clear air at
  the dead hang.
- Auto `knee` (right knee bends backwards 16°, 453–2417 ms): **confirm · high · keyframes + engine (E4)**. In
  front view, `th: 7, sh: -9` is a sideways kink at the knee, and the 3D model reads it as a backward or
  inward bend. Use matching values (`th: 3, sh: 3` and `th: 5, sh: 5`). A natural hang with slightly bent
  knees and crossed ankles needs sagittal knee flexion, which front view cannot express (E4).
- **med · keyframes**: the bottom is not a full hang. The cue says "start every rep from a full hang", but at
  0% the elbows are still slightly bent. With the higher pins above, make sure the shoulder-to-hand distance
  equals the arm length so the arms lock straight. Also add a scapular set at the start of the pull: a short
  frame (t 250) that raises the pelvis 6 units before the elbows bend.
- **low · keyframes**: legs and body are completely static. Add `hd: -6` at the top (chin over the bar, eyes
  forward) and a slight hollow body (`bend: 0.3`).

## band-lat-pulldown: verdict **polish**
- Auto: no issues flagged.
- **med · keyframes**: the posture does not match the cue ("kneel or sit tall"); she stands with the anchor
  at -258. Either make it a tall kneel (pin the pelvis at about -48 with the shins behind on the floor;
  this needs E4 knee flexion in front view, or switch the spec to side view) and lower the anchor to about
  -200, or keep standing and change the exercise copy.
- **med · camera**: the band anchor is out of frame in both rows, so the band looks like it hangs from
  nowhere. Lower the anchor or have the camera include it (E5).
- **low · keyframes**: the bottom position is fine (hands at shoulder height, elbows by the ribs). For "elbows
  to back pockets", bring the bottom to `ua: 25` with `fa: 175`, and add a slight chest lift (`bend: -0.4`,
  `hd: -4`). Right now the torso is completely static.

## band-row: verdict **polish**
- Auto: no issues flagged.
- **low · keyframes**: the anchor height is wrong for the cue ("chest height"). The peg is at -112 (about
  navel height) and the hands start at about -124, so the band slopes down. Raise the anchor to `y: -122` on
  both the bar prop and the band `from`.
- **low · keyframes**: the cue "let shoulders reach forward" is missing. At the start frame add
  `tor: 178, hd: 2` (a slight protraction lean). Keep `bend: -1` at the finish (good).
- **low · engine (E1)**: in the second angle the elbows drift slightly away from the ribs at the finish. This
  is acceptable.

## db-bent-over-row: verdict **polish**
- Auto: no issues flagged. The dumbbells sit correctly in the palms (neutral grip), and the forearms stay
  vertical through the pull.
- **low · keyframes**: the hinge looks steeper than "flat back". At `tor: 115` the torso is about 25° above
  horizontal, but in 3D the spine rounds a little and the torso reads closer to 45°. Use `tor: 108` with
  `bend: -0.3` (neutral or slightly arched) and `th: 30`.
- **low · keyframes**: the head is cranked down at the floor (`hd: -4`, and the default camera shows the face
  pointing at the feet). For a neutral neck use `hd: 4`.
- **low · keyframes**: tempo is good (850 ms up, 1200 ms down). The finish has no squeeze. Add `bend: -0.4`
  on frame 1 so the chest lifts slightly as the shoulder blades retract.

## bb-bent-over-row: verdict **fix**
- Auto: no issues flagged.
- **med · keyframes**: at the bottom (0% and 88%) the bar hangs at knee level. With `ua: -8` (the arm angled
  back) and `th: 38` (knees forward), the bar passes through or touches the knees and front thighs. In the
  default view the bar crosses the legs. Set `ua: 0, fa: 0` and `th: 30`, or move the hands forward to
  `ua: 4`, so the bar hangs just in front of the kneecaps.
- **low · engine (E1)**: the grip is exactly shoulder width. A barbell row uses a grip slightly wider than the
  shoulders, which side view cannot set.
- **low · keyframes**: the same head and flat-back notes as db-bent-over-row apply (`tor: 108`, `hd: 4`).
  The top correctly reaches the lower ribs and upper belly.

## single-arm-row: verdict **fix**
- Auto `floor` sinks 1.9 cm for the whole loop: **confirm · low · keyframes**. The standing foot IK target is
  y -4. Change it to -5.5.
- **high · engine (E5)**: the bench sits under the midline of the body, but in this exercise the working side
  hangs off the bench. In the second angle the dumbbell hangs right at the bench edge, at bench-top height,
  touching or clipping it. The bench needs a lateral offset toward the support side (about 0.15 m) so the
  near arm and leg are clear of it.
- **high · keyframes**: the dumbbell never "hangs long". With the pelvis pinned at full standing height (-88)
  and `tor: 102`, the hand only reaches about -44, which is above the 32-unit bench. Lower the body and use a
  normal bench height: bench `h: 42`, pelvis pin `['pelvis', 0, -80]`, standing leg slightly bent
  (`foot1: [10, -5.5]`), and `tor: 98` so the back is closer to flat. With that change the dumbbell hangs
  near mid-shin at the bottom.
- **med · keyframes**: the support hand and knee probably float. Hand IK y -44.5 is about 8 units above the
  32-unit bench top (a planted hand is about top − 4.5 = -36.5). By the 2D numbers the far knee sits about
  8 units above the pad. The filmstrip cannot confirm this clearly. Recompute the values for the new bench
  height (hand y = -(h + 4.5)).
- **low · keyframes**: the row path is good (elbow to the hip pocket, shoulders square). Add 2° of torso
  rotation toward the working side at the top, if the engine supports a twist key.

## renegade-row: verdict **fix**
- Auto `pop` on elbow1 at 0.156 and 0.354–0.375 and on elbow2 at 0.656 and 0.854–0.875 (5–8 cm per step):
  **confirm · med · engine (E2)**. The elbow snaps when the hand leaves IK (`hand1: null`) and again when it
  re-plants. The planted pose (`ua: 0, fa: 0`) and the IK solution do not line up, and IK is switched on and
  off without being blended. A keyframe workaround: add a "hover" frame between plank and row that keeps
  `ik: { hand1: [121, -12] }` (dumbbell 5 units up), then release IK.
- **med · engine (E1)**: the feet are together, but the cue says "feet wide". Side view has no stance width,
  and narrow feet are exactly the setup that lets the hips rotate.
- **low · keyframes**: the dumbbells are placed correctly (under the shoulders, palms on the handles). The row
  reaches the hip (good). Tempo is fast for "slow is harder, and better": go from 650 ms to 800–900 ms per
  segment. Do not add torso roll: the cue says hips stay square.

## bicep-curls: verdict **fine**
- Auto: no issues flagged. The dumbbells use a supinated grip with the handles across the body, the elbows
  stay by the sides, and the lowering is slow (1300 ms) against a 900 ms lift.
- **low · keyframes**: there is no small elbow travel or wrist curl at the top. This is optional: on frame 1
  use `ua: 12`.

## hammer-curls: verdict **fine**
- Auto: no issues flagged. The neutral grip is correct (the dumbbell stands vertical at the top and points
  forward at the bottom).
- **low**: the timing is identical to bicep-curls. That is acceptable.

## face-pulls: verdict **fix**
- Auto: no issues flagged.
- **med · keyframes**: the finish is too high. At 38–63% the hands go above and behind the top of the head
  (`ua: -80, fa: 165`), and in the default view the two band strands run right across her face and head. The
  cue is "pull toward your forehead, hands by the ears". Use `ua: -80, fa: 140` (hands at ear and temple
  height beside the head), and keep `L_ua: 0.6` so the elbows stay high.
- **low · engine (E1)**: the elbows flare to shoulder height correctly in the second angle. With the side
  view, the hands cannot separate laterally (the "rotate hands back" part).
- **low · keyframes**: the anchor at -150 is about chin height (OK). The torso leans back slightly through
  `bend: -0.8`. The exercise data lists "leaning back" as a mistake, so use `bend: -0.3`.

## burpees: verdict **rework**
- Auto `pop` on knee1/2 and ankle1/2 at 0.29–0.31 and 0.54–0.57 (13–29 cm per step), plus `ankle` extreme at
  the same moments: **confirm · high · keyframes + engine (E2)**. During the hop back (frames 2→3, 110 ms) and
  the hop in (frames 5→6), the foot IK targets jump 78 units, and the knee pole flips: the knees snap from
  pointing at the floor to pointing forward, and the feet twist. To fix it, lengthen the hops to t 170–200,
  add a middle frame with the feet at about (-40, -40) and knees tucked under, keep `bend` +1 on the feet
  through the hop, and set `ft` to keep the ankle between 60 and 120.
- Auto `footSlide` 7.7 cm at 0.281 and 17.9 cm at 0.573: **confirm · high · keyframes**. In the "pop" frames
  the feet target y -6, which counts as touching the floor, while their x is still moving. The feet must
  arrive at their final x while airborne (y ≤ -14), then drop straight down.
- Auto `handSlide` 3.1 cm at 0.219 (408–449 ms): **confirm · med · keyframes**. The hand IK only appears at
  frame 1, so the hands blend from free arms onto the floor target and skid at contact. Add a reach frame
  (t 180) with `H` at y -14, then plant at -4.5.
- Auto `floor` 1.9–2.7 cm: **dismiss / low**. These are palm and toe contacts.
- **med · keyframes**: in the plank at 50% the hips sag and the knees look soft. Pelvis pin -44 is low for a
  86-unit leg with the feet at -17. Use -47.
- **med · keyframes**: tempo. The whole burpee takes 1.96 s, and the floor phases are 90–140 ms each. They
  read as glitchy pops rather than a fast but controlled burpee. Target about 2.6–3.0 s per rep.
- **low**: the jump and reach (75%) and the landing (88%) look good.

## squat-jumps: verdict **polish**
- Auto `ankle` extreme at 0.49 (397–558 ms, in the air): **confirm · low · keyframes**. `ft: 35` points the
  toes too hard (about 55° of plantar flexion relative to a vertical shin). Use `ft: 50` on frames 1–2.
- **low · keyframes**: on landing (frame 3, `th: 8, sh: -6`) the knees are almost straight at touchdown, and
  the absorption happens only in the wrap back to the squat. Use `th: 20, sh: -14` at touchdown, and make
  frame 0 ease 'out' so the landing cushions.
- **low**: the arm swing (back at the bottom, up in flight) and the jump height look good.

## jump-lunges: verdict **polish**
- Auto: no issues flagged.
- **med · keyframes**: there is no scissor in mid-air. `jlAir` puts both legs nearly straight and together, so
  frames 25–38% look like a vertical pogo hop between two lunges. Bend both knees in flight and show the
  legs passing: `th1: 30, sh1: -20, th2: -5, sh2: -45` (the legs pass each other).
- **low · keyframes**: in flight the arms drop to `ua: 5` on both sides. The arms should counter-swing and
  switch with the legs (for example `ua1: 20, ua2: -10`), going smoothly into the swapped lunge.
- **low · keyframes**: the landing uses ease 'in' into the lunge, so the figure is moving fastest at the bottom
  and then stops. Use 'out' (the lunge absorbs the landing) or add a touchdown frame part-way down.

## tuck-jumps: verdict **fix**
- Auto `footSlide` 2.4 cm at 0.281: **dismiss / low**. The toes skid at take-off as the anchor switches from
  toe1 to pelvis. To clean it up, keep `['toe1', 14]` through frame 2.
- **high · keyframes**: there is no real tuck. At the peak (50%) `th: 108` gives a seated chair shape with the
  knees at hip height and the arms reaching forward. The cue is "pull your knees up toward your chest". Use
  `th: 132, sh: -10, tor: 166, ua: 40, fa: 95` (hands come down to touch the knees), with `air` about 70.
- **med · keyframes**: the landing is shallow and stiff. Frame 5 (`th: 36`, t 120 ms) is quick and small, the
  opposite of "land softly". Use `th: 55, sh: -30`, t 200, and a short hold.
- **low · keyframes**: at 0–13% she stands dead still (hold 100 ms, plus 260 ms to the same pose). This is
  acceptable ("reset briefly"), but add a breathing or arm-settle change.

## plank-shoulder-taps: verdict **rework**
- Auto `pop` on elbow1 at 0.396 and elbow2 at 0.896 (5.1 cm): **confirm · med · engine (E2)**. The elbow
  snaps when the tapping hand re-acquires IK.
- **high · engine (E1) + keyframes**: the tap goes to the wrong place. With `ua1: -12, fa1: 168` the hand comes
  up to her own same-side shoulder, and in the second angle at 25% it reaches her face and forehead. The cue
  is the **opposite** shoulder, a cross-body reach. Side view cannot express this. Engine support is needed
  for a cross-body hand target (for example a `lat` offset or `ik: { hand1: ['shoulder2'] }`).
- **high · keyframes/engine (E2)**: the return path is wrong. In the second angle at 38% and 88% the released
  hand swings far out to the side and lands on the floor next to the hip before sliding back in to the plant
  point. The FK pose and the IK target are far apart and are not blended. Add a "lift" frame that keeps the
  hand on IK at y -14 above its plant spot, both before and after the tap.
- **med · engine (E1)**: the feet are together, but the cue says "feet a little wider".
- **low · keyframes**: tempo (380 ms segments) suits a fast set, but the cue is "slow taps are harder — pause
  on each tap". Use 500–600 ms segments with a 250 ms hold on the tap.

## db-thrusters: verdict **fix**
- Auto: no issues flagged.
- **high · keyframes + engine (E1)**: the dumbbells go through the face. Frame 1 (the drive out of the squat)
  already has `ua: 75, fa: 182`: upper arms horizontal and forearms up. That puts the dumbbells in front of
  the forehead and nose at 13–25%, and again at 63–75% on the way down. In a thruster the weights stay racked
  on the shoulders until the hips extend, then press straight up. Change frame 1 to `ua: 30, fa: 168` (still
  racked) and let frame 2 do the press. For the descent, add a frame `ua: 120, fa: 178, hd: -10` (head back
  out of the way). The rest of the problem is E1: side-view arms are at shoulder width and in the sagittal
  plane, so the medial end of each dumbbell overlaps the face.
- **low · keyframes**: the squat depth and torso angle are good. Total time of 1.82 s is fine.

## db-snatch: verdict **fix**
- Auto `pop` on pelvis, head, hand2 and elbow2 at 0.073–0.104 (head 18 cm per step): **confirm · high ·
  keyframes**. Frame 1 goes from the deep hinge to fully standing in 260 ms with ease 'out', so the largest
  speed is right at the floor. The first pull should start slow and accelerate. Use `t: 420, ease: 'in'`.
- Auto `pop` on hand1 at 0.198–0.208 (22–23 cm per step, about 9 m/s): **confirm · high · keyframes**. The high
  pull (140 ms) to the punch-under (170 ms) is far too fast to read. Use 200 ms and 240 ms.
- **med · keyframes + engine (E1)**: the high-pull pose `ua1: 70, fa1: 168` swings the elbow forward to
  shoulder height, so the dumbbell loops out in front of the face. That is the listed mistake ("weight looping
  far forward"). In real technique the elbow goes up and out to the side. In sagittal terms, keep the hand
  close: `ua1: 35, fa1: 172`.
- **med · engine (E1)**: "weight between your feet". The start frame has the hand IK at x 8, but in 3D the
  near hand stays at shoulder width, so the dumbbell sits outside the near foot instead of between the feet.
- **low**: lowering in two stages (overhead, then shoulder, then floor) is correct. The lockout hold (260 ms)
  is good.

## bear-crawl: verdict **polish**
- Auto: no issues flagged. Speed variation is 0.52, the lowest in this group, which makes the movement look
  mechanical.
- **med · keyframes**: the movement barely reads. The filmstrip frames look almost identical because the
  lift is `LIFT: 9`, the 170 ms steps are quick, and the pelvis stays at exactly -56. Use `LIFT: 13` and
  t 240 per half-step (the cue says "slow and steady"), and add a ±1.5-unit pelvis bob plus a `tor` ±2
  rock between steps.
- **low**: knees hover about an inch, the back is flat, the steps pair opposite limbs, and there is no slide.
  All correct.
- **low · engine (E1)**: hands and feet are at hip and shoulder width with no lateral shift of weight.

## push-press: verdict **fix**
- Auto `pop` on pelvis, head, hands and elbows at 0.281–0.302 (hands 10–11 cm per step): **confirm · high ·
  keyframes**. The drive (frame 2, t 170) moves the dumbbells about half a metre in 170 ms. Use `t: 240` on
  frame 2 and `t: 280` on frame 3, and add `ease: 'out'` on frame 1 (the dip) so the dip decelerates.
- **high · keyframes + engine (E1)**: the rack and the lowering go through the face. With the start pose
  `ua: 40, fa: 175`, the dumbbells sit in front of the chin and mouth in the default view at 0–13%. On the
  700 ms lowering, at 88%, the dumbbell crosses the face in the second angle. Rack at `ua: 20, fa: 165`, and
  add a lowering mid frame `ua: 120, fa: 178, hd: -8`. Elbow flare (E1) is the real fix.
- **med · keyframes**: the dip is too deep for a push press. `th: 30, sh: -29` is about a 60° knee bend that
  reads like a quarter squat. Use `th: 20, sh: -18`, and keep the torso vertical (it already is).
- **low**: the overhead lockout and hold (250 ms) are good.

---

## Engine-level patterns
- **E1 · side view is purely sagittal: no elbow flare, cross-body reach or stance width.** Arms and legs
  always sit at shoulder and hip width. As a result: dumbbells overlap the face in overhead and front-rack
  positions (overhead-tricep-ext, db-thrusters, push-press, db-snatch); taps cannot reach the opposite
  shoulder (plank-shoulder-taps); "feet wide" cannot be done (renegade-row, plank-shoulder-taps); the snatch
  start cannot put the dumbbell between the feet; the barbell row cannot use a wide grip; pike push-up elbow
  angle cannot be set. Suggestion: an optional per-frame lateral offset, e.g. `lat: { hand1: 8, elbow1: 12,
  foot1: 10 }` in 2D units (side view only), applied in 3D as a frontal-plane abduction before IK. Also
  allow IK targets to name body points (`hand1: ['shoulder2']`).
- **E2 · IK switches on and off without blending.** Setting `ik: { handN: null }` and then re-planting snaps
  the elbow 5–8 cm (renegade-row, plank-shoulder-taps), and a released hand travels along the FK path, which
  can sweep wide (plank-shoulder-taps). Fast IK target moves also flip the knee pole (burpees). Suggestion:
  blend IK weight over about 120 ms on release and re-acquire; keep the pole direction from the previous
  frame so the bend side cannot flip in a single step.
- **E3 · no wrap-around in angle interpolation.** Authors write negative angles (`fa: -28`) that make the
  limb swing the long way round, through the body (overhead-tricep-ext). Suggestion: a dev-time lint in
  `dev/audit.js` that flags a segment passing through the torso or head capsule, or let the anims format
  declare a path (`via: 'back'`).
- **E4 · front view cannot bend knees forward.** `th` and `sh` in front view are frontal-plane angles, so any
  difference between them becomes a sideways kink, and the 3D model reports it as hyperextension
  (pull-ups knee 16°). A hanging or front-view pose cannot have soft knees. Suggestion: a front-view
  `flex1` / `flex2` key for sagittal knee bend (and elbow bend, which the lat pulldown also needs).
- **E5 · props are centred on the body and the camera ignores them.** The bench is always centred under the
  midline, so in single-arm-row the dumbbell grinds along the bench edge. The camera frames the body only,
  so the high band anchor is cropped (band-lat-pulldown). Suggestion: a lateral `z` offset for bench, box and
  bar props, and include the anchor and bar props in the framing box (around figure3d.js line 825).
- **E6 · no "one dumbbell, both hands" prop.** `hand: 'both'` always draws two dumbbells. Overhead tricep
  extension (and goblet-style holds) need one vertical dumbbell centred between the palms. Suggestion:
  `{ type: 'dumbbell', hand: 'both', single: true, orient: 'vertical' }`.
- **E7 · height scale differs between 2D and 3D (suspected).** K is calibrated from thigh length only. In
  pull-ups, a pelvis pinned 39 units above standing leaves only about 5 cm of foot clearance in 3D. Pinned
  airborne or hanging poses (and the bench and knee heights in single-arm-row) should be checked against the
  3D lowest vertex instead of the 2D numbers. Suggestion: an audit check that flags pinned, non-jump frames
  whose lowest vertex is within 6 cm of the floor when the spec intends to hang.
