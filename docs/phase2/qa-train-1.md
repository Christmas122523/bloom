# QA — anims-train.js, part 1 (legs + push)

Reviewer evidence: spec in `js/anim/anims-train.js`, `dev/audit/out/before-audit.json`, filmstrips
`dev/audit/out/before-<id>.jpg` (top = app camera, bottom = second angle). Units = 2D world units
(1 unit ≈ 0.96 cm). "%" = moment in the loop as labelled on the filmstrip.

Verdict tally: **fine 6 · polish 8 · fix 6 · rework 2**.
Worst five: sumo-squat, kb-swing, goblet-squat, back-squat, step-ups.

---

## goblet-squat — verdict: **fix**
- **high · engine+keyframes — kettlebell is not held.** Fists sit about shoulder-width apart at collarbone height and
  the bell hangs in the gap between them (`hang:'down'`, handle at the midpoint of the palms). The handle is 11 cm wide
  and the hands are about 30 cm apart, so nothing touches it. Clearly visible in the bottom row at 0–88%. A goblet hold
  is both palms cupping the horns, hands touching under the chin, bell against the sternum. In side view the engine
  cannot bring the hands toward the midline (fixed 0.13 arm abduction, see Engine patterns). Keyframes: move the hands
  in and down to sternum height (stand `ua: 10, fa: 165` → hand close to the chest; bottom `ua: 0, fa: 150`).
- **med · keyframes — elbows flare out.** Bottom row 38–63%: the upper arms go out sideways almost to horizontal. Cue:
  elbows point down and brush the inside of the knees at the bottom. Fix with the engine hand-together option (elbows
  then fall in) and `ua ≈ 0–5` relative to the torso.
- med · keyframes — at the bottom (50–63%) the bell sinks into the chest or thigh gap with the hands at shoulder
  level. Once the hands hold the horns, keep the bell 6–8 units in front of the sternum.
- Depth (thighs a little below parallel), torso lean (146) and tempo (1.3 s down, 1.0 s up, holds) are good. Audit
  shows no issues, which is expected because the metrics cannot see an unheld prop.

## back-squat — verdict: **fix**
- **high · engine — hands are not on the bar.** `barbell at:'back'` sets no grips, so the hands are open, palms
  forward, beside the ears, above or behind the bar (bottom row: open palms at 0–88%). They should be closed fists on
  the bar outside the shoulders. Engine: set `grips[1]=grips[2]=true` and use a pronated grip for `at:'back'`, and snap
  the palms onto the bar line (IK hands to the bar, like `at:'hands'`).
- **med · engine/keyframes — grip far too narrow.** The hands sit just outside the neck, about shoulder width. A back
  squat grip is about 1.5× shoulder width with the forearms close to vertical under the bar. This needs a lateral hand
  spread option (Engine patterns). Keyframes: `relArms(tor, -30, 178)` puts the hands about 2 units above the bar. Try
  `relArms(tor, -40, 172)` so the wrists sit at bar height behind the neck.
- low · keyframes — bottom frame `hd: -10` (chin up) with tor 136 is OK, but the head pokes forward of the bar a little
  at 50–63%. Use `hd: -4`.
- Squat depth, the bar staying over mid-foot and the bar on the upper traps are all correct.

## db-rdl — verdict: **polish**
- med · keyframes — **too much knee bend for an RDL.** Bottom `th: 40, sh: -4` gives about 44° of knee flexion and
  turns it into a half-squat hinge (top row 50–63%). An RDL has soft knees of about 15–20°. Use `th: 22, sh: -4` and keep
  `tor: 100` so the hips travel back further. You may need `anchor ['ankle1',0]` to stay as it is.
- low · engine/keyframes — front angle (bottom row): the dumbbells hang beside the outer thighs. In an RDL they should
  slide down the front of the thighs and shins (grip 'pro' is already set). Needs the hand-spread/narrowing option, or
  a small forward arm angle (`ua: 10` relative) so the bells clear the thighs in front.
- low · keyframes — the top frame is fully locked and static for 250 ms. Add `tor: 182` (slight glute squeeze) at the
  top for life.
- Audit is clean, and that matches the filmstrip.

## bb-deadlift — verdict: **fine**
- Bar path is vertical over mid-foot (hand IK x = 7). Plates rest on the floor at the start, the lockout has no
  hyperextension, the head stays neutral and the timing (fast up, controlled down, hold on the floor) is good.
- low · keyframes — at 25% (frame 1) the hips already sit high while the bar is at the knee (tor 116, th 36). That is
  fine, but if anything make it `tor: 122` for a slightly more simultaneous hip/knee extension off the floor.
- low · engine — second angle shows the grip at about shoulder width. A deadlift grip is just outside the legs, so
  this is acceptable.

## bulgarian-split-squat — verdict: **polish**
- med · keyframes — **audit ankle 26% / 86% (confirmed, partly):** `ft2: -80` is fixed while the rear shin swings from
  pointing back-down to pointing back-up. The rear ankle goes past full plantar-flexion during the descent and ascent,
  and in the bottom row at 50–63% the rear foot looks lifted off the pad with the instep twisted. Let the foot roll on
  the bench: bottom frame `ft2: -100`, standing frame `ft2: -75`. You can also move the IK target to
  `foot2: [-90, -50]` so the laces stay on the pad. The pad top is -46 and the bench spans x -151…-91, so the ankle at
  -88 sits right at the bench end and the foot only just reaches the pad. Moving the bench to `x: -146` gives about
  5 units of overlap.
- low · keyframes — the front knee at the bottom (`sh1: -17`) is good. The torso at 166 is a nice slight lean.
- low — the dumbbells hang beside the front knee at the bottom. That is natural.

## db-reverse-lunge — verdict: **fix**
- **high · keyframes — audit footSlide 7.9 cm at 15% / 65% and 7.7 cm at 26% / 76% (confirmed).** The stepping foot
  touches down with its toe while still travelling backward (frame 1 → 2: `[-42,-24]` → `[-84,-16]` with `ft2: 30`).
  The toe hits the floor about 10 units early and drags. On the way back (frame 2 → 3) the toe drags forward again
  before the foot lifts. Fix: add a waypoint above the landing spot. Frame 1.5 `foot2: [-80, -30]`, then plant at
  `[-84,-16]` with a short `t: 200, ease: 'out'`. On the return, first `ft2: 10` with the heel lifting (`[-82,-20]`),
  then lift to `[-42,-28]`.
- med · keyframes — 2.3–3 cm heel slides at 1%, 44%, 51%, 94% (planted front foot at the leg switch and the return
  to standing). Confirmed as small skids where the anchor flips between `ankle1` and `ankle2`. When both feet are
  down, set the returning foot's IK target to exactly the anchored foot's x (e.g. `[0,-4]` already). The skid comes from
  the toe/heel radii in 3D, so give the standing frames `ft: 90` explicitly.
- low · keyframes — audit ankle at 33% / 83% (single sample, dismissed as momentary at push-off). It can be cured by
  the same `ft2` roll as above.
- low · keyframes — the arms hang dead straight (`ua: 0, fa: 0`) the whole time. Use `ua: 4, fa: 6` at the bottom so
  the bells settle slightly forward. The torso stays bolt upright (176–178). A 5–8° forward lean at the bottom
  (`tor: 172`) looks more natural.

## hip-thrust — verdict: **polish**
- med · keyframes — at 25–63% in the top row, **the near barbell plate covers the head and upper chest** from the
  default camera, which hides the top of the movement. Either set `layer: 'back'` on the barbell or move the camera.
  Better still, give this exercise a 3/4-front camera (engine/camera config).
- low · keyframes — bottom frame (0%, 88%): bar at hand y -36 means the plates float about 15 units above the floor.
  At the bottom of a hip thrust the plates rest on or near the floor. Use `hand y ≈ -22` (with `tor: -140` so the hips
  drop lower).
- low · keyframes — **audit neck 59° at 0% / 100% (dismissed/low):** at the bottom a tucked chin with the gaze
  forward is correct, but `hd: 45` is a bit much. Use `hd: 32` at the bottom and keep `hd: 38` at the top (chin to
  chest, looking at the knees).
- **audit floor 1.9 cm: dismissed** (shoe soles, feet IK at -4).
- The bar sits on the hip crease (x 46.8 near the pelvis), the shins are vertical at the top and the 450 ms hold at
  lockout is good.

## step-ups — verdict: **fix**
- **high · keyframes/engine — audit pop knee1 19–20 cm at 5–6% and 48%, knee2 at 55–56% and 98% (confirmed).** The
  lead knee snaps when the lead foot leaves or lands on the floor. The 2D pose for the lead leg is the default straight
  leg (`th`/`sh` not set), so the 3D knee pole comes from a straight leg and flips when IK takes over. With the pelvis at
  -89.5 the standing leg is also at the reach limit (hip-ankle 85.5 vs leg 86, singular). Fix: give every frame `th`/`sh`
  values that roughly match the IK target, e.g. frame 1 `th1: 70, sh1: -5` and frame 2 `th1: 85, sh1: -20`. Keep
  standing frames at pelvis y ≥ -88 (2 units of knee softness).
- **high · keyframes — audit prop 10 cm at 5% and 55%, 4–6 cm at 16%, 37%, 48%, 66%, 87%, 98% (confirmed).** The lead
  toe cuts the box's near top edge (x 25, top y -40). The foot path `[0,-4]` → `[30,-57]` crosses x = 25 at y ≈ -48 and
  the toe hangs below the ankle. On the way down the trail foot path `[20,-54]` → `[0,-4]` brings the toe (x + 14) into
  the box face. Fix: lift first. Lead foot frame 1 `[14,-58]`, frame 2 `[52,-44]`. Down-step trail foot via `[6,-50]`,
  or step down backward (`[-6,-4]`), with `ft: 70` so the toe points down.
- **audit floor 1.9 cm: dismissed** (sole).
- low · keyframes — torso: a slight forward lean during the drive (166–168) is good, but the arms stay rigidly
  vertical. Add `ua: 6, fa: 8` on the drive frames.

## single-leg-rdl — verdict: **polish**
- low · keyframes — at 0% / 88% the free leg hangs bent with the foot hovering about 6 units behind and above the floor
  (`th1: 0, sh1: -60`). That looks like a held-up "flamingo" leg rather than a light toe tap. Use `th1: -8, sh1: -30,
  ft1: 40` so the toes kiss the floor beside the standing heel.
- low · keyframes — the free (left) hand hangs straight down, identical to the working arm. Most coaching shows the
  free hand slightly out or on the hip for balance: `ua2: 20` relative to the torso at the bottom.
- The bottom position (torso and rear leg in one line at about horizontal, soft standing knee, dumbbell in the hand
  opposite the standing leg) is good. Audit is clean.

## sumo-squat — verdict: **rework**
- **high · engine/keyframes — audit clip forearm through torso 9.9 cm and through thighs 7.2 cm, 0–100% (confirmed).**
  `ua: -14, fa: -14` in front view mirrors to arms angled toward the midline. In 3D the forearms go behind and through
  the hips, so in the top row the hands are hidden behind the pelvis for the whole loop. The one dumbbell
  (`hand: 1, orient: 'bar'`) floats at the crotch and only the right hand "holds" it. A sumo squat is one dumbbell held
  vertically by both hands cupping the top plate, arms straight, hanging in front of the body between the legs.
  Fix: needs a front-view forward arm component (Engine patterns). Keyframes: `hand: 'both'`, plus a forward arm
  offset so the hands sit 10–12 units in front of the pelvis. As a stop-gap use the side camera with
  `relArms(tor, 8, 8)`.
- **high · keyframes — audit knee hyperextension 35° at 0% / 100% and pop knee1/knee2 11–14 cm at 9%, 98%, 100%
  (confirmed).** Standing frame pin `pelvis y -89.4` with feet IK at ±32.3, -6.4 puts both legs at full reach, so the IK
  knee pole is undefined and flips backward. The top row at 0% shows bowed-back knees. Fix: standing pin
  `['pelvis', 0, -86]` (about 4 units of knee softness), and make the 2D pose agree (`th: 16, sh: 12`).
- med · keyframes — audit footSlide 1.5 cm at the wrap (confirmed, caused by the knee pop). It disappears with the fix
  above. **audit floor 2.2 cm: dismissed** (IK feet at -6.4 are slightly deep; use -5.5).
- med · keyframes — side angle (bottom row 50–63%): the thighs point straight forward like a chair sit. With toes
  turned out about 30–45°, the knees should track out over the toes, so from the side the knees barely pass the toes.
  Bottom row 0% also shows toes pointing forward. Needs foot turn-out support or a `ft` yaw. If the engine has none,
  list it under Engine patterns (lateral-lunge has the same problem).
- low — the bottom depth (pelvis -49.5) and the upright torso are fine for a sumo goblet. `L_tor: 0.96` is unnecessary.

## kb-swing — verdict: **rework**
- **high · keyframes — the bell passes through the body.** At 75% (frame 3: `tor: 180, ua: 6, fa: 4`) the arms hang at
  the sides, so the bell at the palm midpoint sits inside the pelvis/crotch and vanishes (top row 75%, bottom row
  75–88%). In a real swing the arms stay "connected": the bell drops in front of the thighs and the hips hinge as the
  forearms meet the groin. Fix: replace frame 3 with `{ t: 260, ease: 'in', p: { tor: 160, th: 10, sh: -5, ua: 20,
  fa: 14 } }`. The bell is then still in front of the thighs while the hinge starts, and the hike (frame 0, ua -30)
  carries it back between the legs.
- **high · engine — `hang: 'arm'` is ignored** (only the palm midpoint is used, and the bell always hangs straight
  down). At float height (38–63%) the bell dangles below the wrists like a handbag. It should extend in line with the
  arms (bell body pointing away from the chest). Engine: orient the bell along the forearm direction when
  `hang: 'arm'`.
- **high · engine — hands are not on the handle.** Same problem as goblet-squat: the arms stay shoulder-width apart
  (clearly visible in the bottom row at 38–50%), and the bell hangs nearer one hand. A two-hand swing has both hands
  side by side on the handle.
- low · keyframes — top `tor: 184` is a slight lean back. The cue is "stand tall, don't lean back", so use `tor: 180`.
- Hike depth, hip snap timing (260 ms 'out') and the float hold (90 ms) feel right. The 1.29 s cycle is realistic.

## wall-sit — verdict: **fine**
- Back flat on the wall, thighs parallel, knees over ankles, arms extended forward, slow 3.4 s breathing loop.
- low · keyframes — the breathing comes from the arms drifting 84 → 87° plus a slight arch. Moving arms read as
  "fidgeting". Keep the arms fixed (`ua: 85, fa: 85`) and breathe with `bend: -0.4` plus `hd: -2 → -3` only.
  The low speedVariation (0.48) is expected for an isometric hold, so dismiss it.

## push-ups — verdict: **polish**
- med · engine — bottom row 38–63%: the **elbows flare out to about 80–90°** from the torso (T-shape). The cue is elbows
  about 45° to the body. Needs an elbow-direction (pole) hint for arm IK, such as an `ik` bend value that rotates the
  pole back toward the hips, or a per-anim arm pole. Same for knee-push-ups and incline-push-ups.
- low · **audit floor 2.7 cm at 30–82%: dismissed/low.** That is fingers and toe tips compressing at the bottom, not
  the chest. Raise the hand IK y to -5.5 if you want it clean.
- Body line from heel to head stays straight, the chest stops about a fist above the floor, and the hands sit under
  the shoulders at the top. Good.

## knee-push-ups — verdict: **polish**
- med · engine — the same elbow flare as push-ups (bottom row 50–63%).
- low · **audit floor 2.7 cm: dismissed** (knees resting on the floor, soft tissue). Use `anchor knee1` with a
  2-unit lift if needed.
- The straight line from knee to head (tor 125/100.5 vs th -55/-79.5) is correct, and the feet are lifted and relaxed.

## incline-push-ups — verdict: **polish**
- med · engine — the bench pad is only 0.30 m wide across the body, and the hands (about 0.36 m apart) sit on or just
  past its side edges (bottom row 0%: the near hand is at the pad corner). Make the bench pad 0.40–0.45 m deep, since
  real benches are about 0.30 m but hands on an incline bench normally sit at its edge corners. Alternatively narrow
  the hands with a spread option.
- low · engine — the same elbow flare as push-ups at 50–63%.
- The hand IK sits on the pad (-50.5 vs pad -46), and the chest comes close to the bench edge at the bottom. Good.

## db-bench-press — verdict: **fine**
- Pelvis on the bench end, feet planted, the press goes from chest level to stacked over the shoulders, and the
  dumbbells are level with each other.
- low · keyframes — the path is perfectly vertical. A real dumbbell press arcs slightly toward the face at lockout.
  Top `ua: 176` could become `ua: 182` (hands over the shoulders and slightly back) for polish.
- **audit floor 1.9 cm: dismissed** (shoe soles).

## bb-bench-press — verdict: **polish**
- med · engine — **grip about shoulder width** (bottom row at all moments). A bench press grip is about 1.5× shoulder
  width, with the forearms vertical over the elbows at the bottom. This needs the same hand-spread option as
  back-squat.
- low · keyframes — the bar path is vertical over the shoulders and touches high on the chest, near the clavicles
  (50–63%). A real bar touches the lower sternum and returns over the shoulders (J-curve). Bottom: `ua: 40, fa: 175`
  so the hands land about 6 units further toward the feet.
- **audit floor 1.9 cm: dismissed** (shoe soles).

## db-shoulder-press — verdict: **fine**
- Start with the elbows at about shoulder height and the dumbbells by the ears, press to near-touching overhead in a
  slight scapular plane (side angle), with good timing.
- low · keyframes — the dumbbells stop about 10 cm apart at lockout with no inward arc. Use `ua: 172, fa: 172` for a
  slight convergence. The torso is completely static. Add a tiny brace (`bend: -0.2`) at lockout.

## bb-overhead-press — verdict: **fix**
- **high · engine/keyframes — audit pop elbow1/elbow2 11–21 cm at 36–38% and 52% (confirmed).** The lockout hand target
  `[3, -191.5]` is at full arm reach (shoulder about -137, arm 55 units). The arm IK pole degenerates and flips the
  elbows as they lock and unlock. Keyframes: use `y -188` (about 1.5 units short of reach) and set the pose to straight
  arms (`ua: 178, fa: 178`) so the pole hint is stable. Engine: when the arm is nearly straight, fall back to the
  previous frame's pole instead of `(0,0,-1)`.
- **med · keyframes — the bar passes through the face** at 63–75% (and around 25%). The frame 1/3 target `[10, -168]`
  is the head height band (head centre about x 4, radius 11.5, so it reaches x about 15). The bar goes through the
  nose/forehead even with `hd: -18`. Fix: frame 1/3 `ik [15, -166]` and `tor: 186` (lean back a little more as the
  bar passes), and use `hd: -22`.
- low · keyframes — the start rack `[12,-140]` sits on the upper chest, which is correct. The lockout x 3 is roughly
  over the mid-foot, which is good.
- Tempo (press 950 ms, lower 550 + 1000 ms) is fine.

## lateral-raises — verdict: **fine**
- Raise to shoulder height with soft elbows, pinkies slightly higher, slow lower (1.2 s) and a short top hold. A
  slight forward plane shows in the side angle. Good.
- low · keyframes — fully rigid torso and legs. Optional: `hd: 2` at the top.

## front-raises — verdict: **fine**
- Raise to shoulder height, palms down, no torso swing, sensible tempo.
- low · keyframes — the dumbbells stay a little wider than shoulder width all the way (bottom row 38–63%). Fine as
  is.

## bench-dips — verdict: **fix**
- **high · keyframes — at the top she is sitting on the bench, not supporting on her arms.** The top pin is
  `pelvis [9, -57]`. The bench end is x 4 and the pad top -46, and with a pelvis radius of 12 the buttocks rest on the
  pad (top row 0–25% and 88% read as a seated pose). At the top of a bench dip the hips are just in front of the bench
  edge with the arms locked. Fix: top `pin: ['pelvis', 18, -60]`, hands IK `[-1,-50.5]` unchanged, `tor: 176` (slight
  forward lean so the back stays close to the bench).
- med · keyframes — bottom `pin: ['pelvis', 14, -32]`: the hips drop straight down and slightly forward (top row
  50–63% looks like sliding off a seat). They should move straight down close to the bench edge: bottom
  `['pelvis', 16, -30]` with `tor: 172`. The upper arms then reach about parallel with the floor and the elbows point
  straight back (they already point back, which is good).
- low · keyframes — `ft: 90` with feet at x 54/51 gives knees at 90°. Fine as the easier variant.
- **audit floor 1.9 cm: dismissed** (shoe soles).

---

## Engine-level patterns

1. **No lateral hand placement in side-view specs: two-hand props are not actually held** (`figure3d.js` arm
   mapping: fixed `0.13` abduction in profile; IK keeps `tgt.x = end.x`). Hands can never come together (kettlebell,
   goblet hold) or spread wider than the shoulders (barbell). Add an optional per-anim or per-frame
   `spread: { hand: -1..+1 }` (or `gripW` in units) that the arm direction and IK use for the lateral axis. Also make
   `kettlebell hand:'both'` IK both palms onto the handle.
   Affected: **goblet-squat, kb-swing** (hands not on handle), **back-squat, bb-bench-press** (grip too narrow),
   db-rdl (bells beside the thighs instead of in front), sumo-squat (one dumbbell, two hands).
2. **`barbell at:'back'` sets no grips**, so the hands are open palms next to the bar. Set grips and IK the palms to
   the bar line about 1.5× shoulder width out. Affected: back-squat (and any other `at:'back'` users in part 2).
3. **`kettlebell hang:'arm'` is not implemented**: the bell always hangs straight down from the palm midpoint. Orient
   it along the forearm when `hang:'arm'`. Affected: kb-swing.
4. **Front-view arms angled toward the midline go through the torso.** There is no forward (z) component, so a
   negative `ua`/`fa` in front view clips into the hips. Either add a forward offset when front-view arms cross the
   midline, or support `L_`-style depth. Affected: sumo-squat (clip 9.9 cm).
5. **IK singularity at full reach.** When the target distance is about the limb length, the pole vector degenerates.
   Arms then fall back to `(0,0,-1)` and flip, and legs hyperextend or snap. Clamp the effective reach about 1–2 % short
   and keep the previous frame's pole when `pole.lengthSq()` is tiny. Affected: **bb-overhead-press** (elbow pop
   21 cm), **sumo-squat** (knee hyperextension 35°, pop 14 cm), **step-ups** (knee pop 20 cm). Can also be patched in
   keyframes by keeping targets 2–4 units inside reach and giving matching `th`/`sh`/`ua`/`fa` hints.
6. **IK limb vs 2D pose mismatch.** When an IK leg's 2D pose is the default straight leg, the knee pole hint is
   useless and the knee can pick a side abruptly. Either derive the pole from the IK target, or require authors to pass
   approximate `th`/`sh`. Affected: step-ups (both legs), db-reverse-lunge (rear leg).
7. **Elbow direction for planted-hand IK.** There is no way to ask for "elbows 45° back". Push-ups show T-shaped
   flared elbows. Expose an arm pole direction (e.g. `ik: { hand1: [x, y, bend, poleYaw] }`). Affected: push-ups,
   knee-push-ups, incline-push-ups.
8. **Bench pad depth 0.30 m** is narrower than the grip width of a planted hand. Hands end up on or past the pad's
   side edge. Use 0.40 m (or derive it from the grip). Affected: incline-push-ups (and dips, step-ups and other
   bench/box users visually).
9. **Floor metric false alarms**: 1.9–2.7 cm sinks on every planted-shoe or knee exercise (hip-thrust, step-ups,
   sumo-squat, push-ups, knee-push-ups, db/bb-bench-press, bench-dips) are sole or skin compression. Raise the
   threshold to 3 cm for feet and knees, or measure from the shoe sole mesh.
10. **Camera framing**: the default side camera puts the near barbell plate in front of the face or torso when the bar
    is at head height in profile (hip-thrust top, and partly back-squat and bb-overhead-press). Use a per-exercise
    camera yaw (about 20–30° toward the front) for barbell exercises in side view.
