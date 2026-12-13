# QA — anims-warm.js, batch 2 (good-mornings … cross-body-stretch)

Sources: spec in `js/anim/anims-warm.js`, `dev/audit/out/before-audit.json`, filmstrips `dev/audit/out/before-<id>.jpg`,
cues in `js/data/exercises.js`. Tags: severity `high` / `med` / `low`; cause `keyframes` / `engine`.
"Auto" = an automatic issue from the audit, marked **confirmed** or **dismissed**.

Verdict tally: **rework 5** (side-plank, russian-twist, bicycle-crunch, figure-four, lateral-lunges) ·
**fix 8** (good-mornings, bird-dog, leg-raises, flutter-kicks, chest-opener, cross-body-stretch, tricep-stretch, hip-flexor-stretch) ·
**polish 8** (calf-raises, dead-bug, superman, hollow-hold, cobra-stretch, hamstring-stretch, downward-dog, quad-stretch) ·
**fine 2** (plank, childs-pose).

---

## good-mornings — verdict: fix
- **high · engine (+keyframes workaround)** — "Hands behind your head, elbows wide" doesn't come through in 3D. In every frame the arms go out in a wide T/airplane: near arm reaches up and back, palm open, and the hands are a forearm's length away from the head (both rows, 0–88%). `gmArms()` relies on `L_ua 0.45 / L_fa 0.55` foreshortening, and the 3D engine turns that into a sideways arm with an extended forearm. The forearm doesn't fold back to the skull. Fix: use IK for both hands to the back of the head in each frame. Up: about `hand1/hand2: [-6, -160, -1]`. Down (tor 98): rotate that point with the torso to about `[pelvisX + 0.95·52·sin98 − 6, …]`, or compute it with a helper like `shoulderOnToe`. Longer term, the engine needs hand targets relative to a body point (see E2).
- **low · keyframes** — hinge depth (tor 98, flat back, th 21 soft knees) is good. Add a slight head-follow (`hd` −4 → +4 at the bottom so the neck stays neutral to the spine) and a 150 ms pause/exhale at the top (frame 0 `hold` 300 → 450).
- Auto: no issues reported. That's a false negative, because the arm-placement problem isn't something the metrics can see.

## lateral-lunges — verdict: rework
- **high · keyframes** — Auto `footSlide` (11.7 / 8.4 cm/step at 3%, 49%, 53%, 99%) and `pop` ankle1/ankle2 15.3 cm (4%, 54%): **confirmed**. The stepping foot isn't stepped. It slides/teleports out in 400 ms, and the pelvis anchor moves to −20 *while the foot is still in the air* (`LL_STEP`), which drags the stance foot (the "other" toe skates 2.5 cm). Fix: rebuild the move like `reverseLunge`. Pin the pelvis on a path and give both feet IK targets. Keep the stance foot fixed at `[±12.3, FRONT_FOOT_Y]`. The step foot follows `[∓12,-6.4] → [∓45,-18] (lift) → [∓82,-6.4]`, and the pelvis only starts shifting after touchdown.
- **high · engine** — Auto `clip` forearm1/forearm2 through torso (11.7–11.9 cm, whole loop) and forearm1 through forearm2 (7.6 cm): **confirmed**. The prayer hands (`LL_ARMS ua 20 fa −96`, mirrored → forearms horizontal across the midline) sit inside the chest because front-view arms get no forward depth. Workaround: hands on hips (`ua1 −28 fa1 78`-style, as in `LS_HANDS`), or IK both hands to a point in front of the sternum once the engine supports a depth offset (E3).
- **med · engine** — Auto `knee` backwards 12° (13%, 39%, 63%, 89%): **confirmed as a symptom**. In the second-angle row at 13% and 63%, the stepping leg lifts *forward* like a march step with the knee bent oddly. The cause is `L_th1 0.86` on the airborne step thigh, which the 3D engine converts to a forward depth swing. The foot should travel sideways, low.
- **med · keyframes** — In the sit (25% / 75%), the torso stays upright (`tor 182`, only `L_tor 0.86`). In the side angle she looks like she's sitting on a stool. Cue: "sit back into one hip, chest up". Add a visible hip hinge, which needs the torso to lean toward the camera (E1) or a forward lean in 3D. As a workaround, increase the hinge cue with `hd 10`. The leg geometry is otherwise right: straight trailing leg, both heels down.

## calf-raises — verdict: polish
- **med · keyframes** — The cue says "lower slowly over three seconds", but frame 0 `t` is 1500. Use `t: 2600, ease: 'inout'` and keep the 400 ms top hold. Rise `t` 700 `ease 'out'` is fine.
- **low · keyframes** — The arms hang dead straight and motionless (`ua 5 fa 10`). Cues mention a hand on a wall. Either add `{type:'wall', x: 60}` with IK `hand1: [58, -120]`, or put the hands on the hips. Add a 1–2° forward `tor` lean at the top (already 181; 182–183 reads better) so the weight shifts over the balls of the feet.
- Rise height is visible in the second-angle row (25–63%). Auto: no issues reported.

## dead-bug — verdict: polish
- **low · keyframes** — Auto `floor` 3.4 cm (0–19%, 35–100%): **confirmed, mild**. The upper back sits a little into the mat while both limbs are up. Raise the pin to `['shoulder1', 0, -14]`.
- **low · keyframes** — The contralateral pattern is correct: near arm `ua1 264` with the far leg `th2 96`. The extended leg sits horizontal at about 2 cm hover, which is good. At 38%, the second-angle row shows the returning leg crossing the other (the legs pass through each other in depth for about 100 ms). This is minor. Spreading the hips slightly (engine hip width) or `th` 178 vs 182 for the two tucked knees would separate them.
- **low · keyframes** — Add an exhale pause. `hold` 250 → 400 on the extended frames reads more controlled.

## bird-dog — verdict: fix
- **high · engine** — Auto `pop` elbow1/elbow2 8.7–9.3 cm (17%, 39%, 67%, 89%): **confirmed**. The reaching arm releases its IK (`hand1: null`) and snaps to FK at the start of the reach, then snaps back to the floor target on return. The engine switches IK on/off instantly instead of blending the IK weight across the transition (E4). Keyframe workaround: keep the IK on, and move the target through a mid frame, e.g. `hand1: [60, -30]`, then `[96, -88]` (arm reaching forward at shoulder height). Or add an intermediate frame whose FK pose puts the hand exactly at `[46,-4.5]`.
- **med · keyframes** — Auto `ankle` extreme (10%, 43%, 60%, 93%): **confirmed**. During the lift, `ft2` interpolates −95 → −12 while the shin stays at −90, so the ankle crosses full plantar- into sharp dorsiflexion mid-swing. Add a mid frame with `ft2 ≈ −60`, or use −30 instead of −12 at full extension (toes pointing down and back).
- **low · keyframes** — Reach and extension heights look good (level arm and leg at 25% / 75%). A 1–2° `tor` counter-rotation and `hd −4` (gaze at the floor ahead) on the reach would add life.

## plank — verdict: fine
- **low · keyframes** — A forearm plank with a straight body line and elbows under the shoulders, in both rows. The 1800 ms breathing (tor 97 ↔ 97.5, bend 0.8) is subtle but present. With speedVariation 0.48 it's slightly mechanical. `holds` of 300 on both frames would make the breath read as inhale-pause-exhale. Auto: no issues reported.

## superman — verdict: polish
- **med · keyframes** — The chest lift is too small relative to the legs and arms. `SUP_UP tor 99` lifts the chest only 9°, while legs/arms rise 9–12°, so at 38–75% she reads as "arms and legs flap, chest stays down". Use `tor 105, bend −4, hd −4` (gaze at the floor, neck long), with legs `th −100`.
- **low · keyframes** — The upward transition `t` 900 to a 1000 ms hold is good. Slow the descent: frame 0 `t` 900 → 1300.
- Auto: no issues reported. Legs rest on the floor correctly at 0% (`th −85` puts the ankles about 1 unit above the floor).

## russian-twist — verdict: rework
- **high · keyframes / engine** — She sits bolt upright. The second-angle row shows a vertical torso, not the "lean back slightly" V-sit. `RT_BASE` relies on `L_tor 0.82` to fake the lean in front view, but the 3D engine doesn't convert it into a backward lean (E1). Needed: torso about 45° back from vertical in depth.
- **high · engine** — There's no torso rotation. Only the arms swing and the head turns. The chest keeps facing the camera at 0%, 38% and 63%, which is exactly the mistake the cues call out ("Rotate your ribs, not just your arms"). The spec format has no spine-twist key. The engine needs a `rot` (torso yaw) pose key (E5). With that: `rot ±35` on RT_L / its mirror.
- **high · engine** — Auto `clip` forearm1/forearm2 through torso (13.7–13.8 cm, 18%, 67%, 91%): **confirmed**. Because the torso doesn't turn and the hands have no forward depth, the sweeping forearms pass through the belly (E3). The hands are also not clasped: they travel separately to each hip (0%, 63%). Clasp them with a shared IK target in front of the navel, then sweep it.
- **low · keyframes** — Auto `floor` 3.3 cm: **dismissed** (glute compression while seated).
- **low · keyframes** — Tempo 620 ms per side with a 120 ms hold is OK. Feet stay on the floor (the beginner option), which is acceptable.

## bicycle-crunch — verdict: rework
- **high · engine (+keyframes workaround)** — The hands aren't behind the head. `BC_HANDS` (`ua −172, fa −98, L_ua 0.5, L_fa 0.6`) shows up in 3D as arms stretched straight overhead along the mat (top row, every frame) and as a T in the second angle. That's the same foreshortening problem as good-mornings (E2). Workaround: IK both hands to the back of the head per frame.
- **high · engine** — There's no shoulder-to-opposite-knee rotation (cue: "Rotate a shoulder toward the opposite knee", mistake: "just flapping elbows"). Only the legs alternate. This needs torso yaw (E5): `rot ±30` in sync with the tucked knee.
- **low · keyframes** — The leg cycle is good (tuck vs. long-and-low extension). Auto `floor` 2.2–2.8 cm: **dismissed** (sacrum on the mat).

## hollow-hold — verdict: polish
- **low · keyframes** — Auto `floor` 3.0 cm (whole loop): **dismissed** (lower back pressed into the mat, which is the cue).
- **low · keyframes** — The feet are flexed (`ft 196` vs a shin at 109 → foot perpendicular, soles visible in the second angle). A hollow hold points the toes: `ft ≈ 120`.
- **low · keyframes** — The wrists flick up (second angle, hands bent back). Use `fa` = `ua` (−112) for one long line through the fingertips. The breathing micro-motion is fine.

## leg-raises — verdict: fix
- **high · keyframes** — Auto `floor` 10.5 cm (whole loop): **confirmed**. With `tor −90` (perfectly flat) and the pelvis pinned at y −12, the 3D upper back and shoulder blades sink about 10 cm into the mat. The same root cause shows up in flutter-kicks and figure-four (E6). Fix: `SUPINE_PIN` y −12 → about −16 for flat-torso supine specs, or give them their own pin `['pelvis', 40, -16]`.
- **med · keyframes** — At the bottom (`LR_DOWN th 93`), the legs rest on or into the mat (0%, 13%). The cue for leg raises is to stop just above the floor. With the raised pin, `th 96` gives about a 5 cm hover.
- **low · keyframes** — At the top, add a slight posterior pelvic tilt (`bend 1.5`) and keep the 250 ms hold. The tempo (1100 up / 1400 down) is good. Down could be slower (1800).

## side-plank — verdict: rework
- **high · keyframes** — The legs do the splits. `SP` uses the front-view shortcuts `th: 75, sh: 75`, which are **mirrored** (th1 = −75, th2 = +75), so one leg points toward the head side. A shoe sits next to the supporting hand in every top-row frame, and the second angle shows a kneeling/split tangle. Fix: write explicit `th1: 75, th2: 75, sh1: 75, sh2: 75` (and `ft1/ft2` explicitly) in `SP` and in frame 1's override (`th1/th2 74.2`, `sh1/sh2 74.2`). Stagger them slightly (th2 76) for "feet stacked or staggered".
- **med · keyframes** — Auto `floor` 4.3 cm (whole loop): **confirmed**, most likely caused by the mis-aimed leg digging into the mat. Re-check after the leg fix.
- **low · keyframes** — The top arm straight to the sky and the forearm support are good. The breathing (pelvis −37 ↔ −38.2) is OK.

## flutter-kicks — verdict: fix
- **high · keyframes** — Auto `floor` 9.3 cm (whole loop): **confirmed**. It's the flat-torso supine sink (`tor −96`, pin y −12). See leg-raises / E6.
- **med · keyframes** — The amplitude is too small, and the legs hug the mat (th 94 ↔ 104, about 10°). The second angle shows the lower foot barely off the mat. Use `th 102 ↔ 120` (low leg about 10 cm up, high leg about 35 cm up).
- **med · keyframes** — The feet are flexed (`ft 182/192` ≈ perpendicular to the shin, soles to camera). Flutter kicks are done with pointed toes: `ft ≈ th + 15`.
- **low · keyframes** — Each 260 ms kick eases in and out (default), so the legs stop dead at every switch. Use `ease: 'linear'` on both frames, or `t 300` with `ease: 'inout'` plus a third mid frame, for a continuous scissor. Add a slight `hd` lift (14 is fine).

## childs-pose — verdict: fine
- **low · keyframes** — Hips back over the heels, arms long, forehead down, and the breathing via `bend` 4 → 6 all look right in both rows. Optional: a 300 ms `hold` on each frame for a calmer breath. Auto: no issues reported.

## cobra-stretch — verdict: polish
- **low · keyframes** — Auto `floor` 2.8 cm: **dismissed** (belly and hips resting on the mat).
- **low · keyframes** — In the second angle (38–75%), the elbows flare wide. In a cobra they hug the ribs. That's an engine elbow-plane issue (E7). In spec terms, `tor 124` with the elbows still bent is a nice low cobra.
- **low · keyframes** — The shoulders look slightly shrugged at the peak. Add `hd −6` rather than −10 so the neck stays long (the cue is shoulders down and away from the ears).

## quad-stretch — verdict: polish
- **low · keyframes** — Auto `ankle` extreme (whole loop): **dismissed**. The held foot is plantarflexed (`ft1 −140` vs `sh1 −160`), which is natural when holding the top of the foot. Optionally soften to `ft1 −130`.
- **low · keyframes** — The free arm sticks straight forward at shoulder height (`ua2 82`, "zombie arm"). Cues: "hold a wall for balance". Add `{type:'wall', x: 50}` with IK `hand2: [48, -125]`, or use `ua2 40` (relaxed forward-low).
- **low · keyframes** — The knees are together and the bent knee points down, which is good. Add a slight pelvic tuck (`tor 181`, `bend −0.5`) in frame 1 to match the cue.

## hamstring-stretch — verdict: polish
- **low · keyframes** — Auto `floor` 2.9 cm (upright phase): **dismissed** (seated glutes).
- **med · keyframes** — The fold is heavily rounded (`bend 7–8`, `hd 12`). The cue is to hinge from the hips. Use `tor 118, bend 3, hd 6`, with the hands reaching to the shins/ankles rather than over the toes.
- **low · keyframes** — On the wrap back to arms-up (88%), the arms swing wide and out to the sides in the second angle because `ua` 74 → 160 interpolates through the side plane. Add a mid frame (`ua 120, fa 125, tor 150`), or lengthen frame 0 `t` 1400 → 1800.

## figure-four — verdict: rework
- **high · keyframes / engine** — Auto `knee` backwards 106° (near leg, whole loop): **confirmed**. The foot1 IK uses `bend −1`, which flips the near knee the wrong way. In both rows the crossed leg forms a reversed "Z", with the shoe pointing up next to the far shin. Fix: `bend +1`. But the real pose needs the near knee to open *out to the side*, toward the camera (hip external rotation), which the 2D side spec can't express. The engine needs a knee-out/pole direction for IK legs (E8).
- **high · keyframes** — Auto `floor` 7.1 cm: **confirmed** (flat supine torso `tor −96/−98`, see E6).
- **med · keyframes** — The hands appear to sit in front of the chest instead of threading behind the bottom (far) thigh. The grab point (62% along the thigh, 3 units above) lies in the body's midplane, while the far thigh is offset in depth. Move the grab to about 80% along the thigh, and with E3 depth support give it the far-side z offset.
- **low · keyframes** — `hd 12` lifts the head, which the mistakes list ("Lifting your head → keep it resting down"). Use `hd 2`.

## chest-opener — verdict: fix
- **high · keyframes** — The hands aren't interlaced behind the back (cue #1). The arms hang back and apart in a V, palms forward (top row). The second angle reads as "arms out to the sides". Fix: give both hands IK to one point behind the sacrum, about `[-20, -78]` in frame 0 and `[-30, -86]` (lifted) in frames 1–2, so the arms straighten and lift.
- **low · keyframes** — The chest lift (`bend −3`, `hd −9`) reads as looking up at the ceiling. Use `hd −4` so the lift comes from the chest, and add a 1° `tor` retraction.

## tricep-stretch — verdict: fix
- **med · engine** — The helping hand (IK `hand2` to the elbow) reaches *in front of the face*, so the far forearm crosses the face in both rows. It should pass over the top of the head. IK targets in side view have no depth, so the solver takes the short path through the face plane (E3). Keyframe mitigation: raise the target 6 units (`TRI_ELBOW[1] − 4`) so the forearm clears the head.
- **low · keyframes** — The stretching arm's elbow sits slightly behind the head (`ua1 172`). Use `ua1 176` (frame 1 already does) for frame 0 as well, and keep `hd 8` minimal ("head tall, not pushed forward" — use `hd 3`).

## downward-dog — verdict: polish
- **med · keyframes** — The knees are visibly bent even in the "both heels" frame (0%), and the V looks compressed. Raise and shift the pelvis back: `DD_PEL [44, -82]`. Recompute `DD_HAND` and keep `ft 66` so the legs are near straight, with the heels reaching for the floor.
- **low · keyframes** — Auto `floor` 2.7 cm: **dismissed** (palms and toes compressing).
- **low · keyframes** — The heel pedalling (ft 70/38) is good, and the head between the arms is good. Optional: a slight hip sway toward the bent knee (`DD_PEL x ±1`).

## hip-flexor-stretch — verdict: fix
- **med · keyframes** — The hands float in front of the body at knee height (`ua 30, fa 70`), as if holding an invisible tray (all frames). Put the hands on the front knee (IK `hand1/hand2: [44, -52]`), or follow the cue "reach the same-side arm overhead": far arm `ua2 170, fa2 172` in frame 1, other hand on the knee.
- **low · keyframes** — Auto `floor` 2.2 cm: **dismissed** (back knee on a soft mat).
- **low · keyframes** — The forward shift (8 units) and tuck (`tor 183`, `bend −2`) are subtle but correct. 10–12 units would read better at app scale.

## cross-body-stretch — verdict: fix
- **high · engine** — The stretching arm points *forward*, not across the chest. In the second-angle (side) row it sticks straight out in front at shoulder height. The front-view spec (`ua1 95, L_ua1 0.85`) relies on foreshortening, and the 3D engine resolves that into a forward depth direction (E1). The arm should lie horizontal across the chest, hand past the opposite shoulder, upper arm touching the chest.
- **high · keyframes / engine** — The helping arm doesn't hug the stretching arm. Its hand hovers at stomach height in front of the body (top row, about 30 cm below the crossing arm). The IK target `hand2 [8, -134]` is correct in 2D but doesn't land on the arm in 3D. Target a point on the stretching upper arm just above the elbow, about `[10, -128]`, once depth is handled (E3).
- **low · keyframes** — No other issues. The breathing variation is fine.

---

## Engine-level patterns
- **E1 — Front-view foreshortening (`L_tor`, `L_th`, `L_ua`) becomes the wrong 3D depth direction, or is ignored.** Leaning back (`L_tor`) is ignored, and arms/legs with `L_<1` swing forward or sideways in unintended ways. Affects: russian-twist (no lean-back), lateral-lunges (step leg kicks forward, torso upright), cross-body-stretch (arm points forward). Suggest explicit depth keys (e.g. `z_tor`, `z_ua1` in degrees toward the camera) instead of length multipliers.
- **E2 — "Hands behind head" can't be expressed.** Foreshortened arm specs turn into a T or overhead reach. Affects: good-mornings, bicycle-crunch. Suggest body-relative IK targets (`ik: { hand1: { at: 'head', dx, dy, dz } }`) that follow the torso.
- **E3 — IK targets and front-view arms have no depth, so hands and forearms pass through the body or face.** Affects: lateral-lunges (prayer hands in chest), russian-twist (forearms through belly), tricep-stretch (forearm across face), cross-body-stretch (helping hand misses the arm), figure-four (hands miss the far thigh). Add a z component to IK targets, or a default "in front of torso" offset for hands that cross the midline.
- **E4 — IK release/attach (`hand: null`) is instant.** It pops the limb by about 9 cm in one sample. Affects: bird-dog (also worth checking any train/warm spec that releases IK mid-loop). Blend the IK weight over the frame transition.
- **E5 — No torso yaw/rotation key.** Twisting moves can't twist. Affects: russian-twist, bicycle-crunch (and, from the brief's list, likely woodchops/rotational moves in the train file).
- **E6 — Flat supine torso sinks about 7–10 cm into the mat.** The 3D back (scapulae/rib cage) is deeper than the 2D pin assumes. Affects: leg-raises (10.5 cm), flutter-kicks (9.3), figure-four (7.1). Hollow-hold, bicycle and dead-bug only sink 2–3 cm because their torso is curled. Either the engine computes the floor contact from the 3D back surface for pinned supine poses, or the specs raise the pin to y ≈ −16.
- **E7 — Elbow plane for bent arms on the floor defaults to flared.** Affects: cobra-stretch (low). A per-limb elbow hint (in/out) would help.
- **E8 — No knee pole/rotation control for IK legs.** Hip external rotation (knee out) isn't possible, and the `bend` sign is the only option. Affects: figure-four (knee hyperextends 106°). The same control would help the lateral-lunges "knee tracks over toes".
