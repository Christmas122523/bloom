# QA — warm-up set 1 (js/anim/anims-warm.js)

Sources: spec in `anims-warm.js`, `dev/audit/out/before-audit.json`, filmstrips `before-<id>.jpg`, cues in `js/data/exercises.js`.
Format: `[severity / cause]`. Auto-issues are marked **CONFIRMED** or **DISMISSED**. Frame indexes are spec frame numbers (0-based).

Verdicts: fine 3 · polish 7 · fix 8 · rework 5.

---

## march-in-place — verdict: **polish**
- **DISMISSED** floor 1.9 cm for the whole loop: constant, both feet, shoe sole softness. Optional fix: pin pelvis at -91 instead of -89.6, or fix the engine ankle-to-sole offset (see Engine). [low / engine]
- **CONFIRMED (minor)** footSlide 2.2–2.4 cm at 0.01 / 0.5 (lift-off moments): the foot leaves the floor on a straight line to `MARCH_KNEE`, so the first few ms move it forward while it still touches the floor. Fix: add a short lift frame with the foot target at `[0, -10]` (heel up first, `ft1: 70`) before the knee drive, or ease frame 1 `'in'` so the start is slow. [low / keyframes]
- Pelvis is pinned at a constant height, so there is no bob or weight shift. Real marching rises about 1 cm on the stance leg and shifts toward it. Fix: pin y -90.6 on frames 1 and 3 (knee up) and -89.6 on frames 0 and 2. [low / keyframes]
- Arms are contralateral (good). The torso is rigid, with no counter-rotation, which is acceptable at this tempo. [—]

## jog-in-place — verdict: **polish**
- **DISMISSED** floor 2.2 cm at the stance frames (0–62 ms, 261–406 ms): the stance foot is on the ball (`ballY(80)`) and the 3D toe sits about 2 cm lower than the 2D toe. This is the same systematic offset as every ball-of-foot stance (see Engine). [low / engine]
- The filmstrip reads well: flight phase in frames 1 and 3 (pelvis 3 units higher), forward lean of 176, running arms.
- Polish: the stance knee stays bent the same amount through stance, with no loading and push. Add a slight extra knee bend at mid-stance by easing pelvis -88.4 just after frames 0/2, for example by making frame 0 `hold: 30`. [low / keyframes]

## jumping-jacks — verdict: **polish**
- No automatic issues. The timing and air (13) look right, and the arms reach overhead at the landing (frame 2).
- The landings in frames 0 and 2 are stiff-legged. The side view (bottom row, 0% and 50%) shows straight knees, and the cue says "land softly, springy". Fix: frames 0 and 2 add a knee flex (front view: `L_th: 0.93, L_sh: 0.98` gives the knee toward the camera) and drop the pelvis 3 units on touch-down. [low / keyframes]
- The air of 13 units (about 13 cm) is high for jacks, which are typically 5–8 cm. Fix: `air: 8`. [low / keyframes]
- The whole cycle is 770 ms, a little fast. 900–1000 ms reads calmer. [low / keyframes]

## step-jacks — verdict: **fix**
- **CONFIRMED** pop: knee1/ankle1 jump 8.6 cm in one step at 0.01 (knee2/ankle2 at 0.51). This is the start of each side's step. Frame 0 has no `anchor` (the front default `['pelvis', 0]`), while frame 1 uses `anchor: ['pelvis', -6]` together with the lifted thigh (`L_th1: 0.86`). The "lowest point rests on the ground" rule then swaps which foot is grounded, and the leg snaps. [high / keyframes + engine]
- **CONFIRMED** footSlide 3–8.6 cm (s3) on the stepping toe at 0.01, 0.22, 0.27, 0.5 (mirrored at 0.51…1). The stepping foot never clearly leaves the floor: in the filmstrip at 13%, the foot is barely lifted while it travels 15 units sideways, so it skates out and back in. Fix: give the step a visible lift and plant it. Use `SJ_MID` with `L_th1: 0.78, sh1: -2, L_sh1: 0.98` so the foot rises about 8 cm. Set `anchor: ['pelvis', 0]` explicitly on frames 0 and 4. Better still, drive the stepping foot with IK (`foot1: [-34, FRONT_FOOT_Y]` on `SJ_OUT`, `[-26, -14]` on `SJ_MID`, `[-12.3, FRONT_FOOT_Y]` on `SJ_IN`) and the stance foot with a fixed IK target, as the in-place cardio does in side view. [high / keyframes]
- There is no lateral weight shift or torso lean toward the stepping side. Add `tor: 178` (or `fmirror`'d 182) on `SJ_OUT`. [low / keyframes]

## high-knees — verdict: **polish**
- **DISMISSED** floor about 2.2 cm: ball-of-foot offset (engine, see Engine).
- **CONFIRMED (minor)** footSlide 2.2 cm at 0.23 / 0.73: the landing foot target `[0, BALL]` arrives from `HK_LIFT` while still moving horizontally. Set the `HK_LIFT` x to 0 (pure vertical drop), or use ease `'out'` on the landing frame. [low / keyframes]
- There is no flight phase: the pelvis only changes by 1 unit (-91.5 / -90.5). High knees is a run in place, and the body should bounce 2–3 cm. Fix: pelvis -93 on frames 0/2 (knee peak) and -89.5 on frames 1/3 (landing), plus a short `hold: 0` at contact. [med / keyframes]
- The knee height (thigh 86°) and arm pump are good.

## butt-kicks — verdict: **fix**
- **CONFIRMED** pop: knee1 jumps 5.3 cm at 0.042 (knee2 at 0.542). Frame 0→1 sends the foot from `BK_T [-10,-84]` (heel at the glute) to `BK_MD [-24,-33]` in 100 ms while `ft1` swings -128 → -10, so the knee travels a long way in one sample. Fix: insert a frame between them (foot `[-24, -60]`, `ft1: -70`, 50 ms), or lengthen frame 1 to 140 ms with ease `'inout'`. [med / keyframes]
- **CONFIRMED** ankle extreme at 0.073 / 0.573: `ft1: -128` with the shin pointing up-back gives an over-plantarflexed foot as it interpolates toward -10. A relaxed heel flick has the foot roughly in line with the shin plus 20°. Use `ft1: -150` at `BK_T` and `ft1: -40` at `BK_MD`. [med / keyframes]
- **CONFIRMED** footSlide 3.7 cm (s3) at 0.25 / 0.75: the landing foot comes from `BK_MU [-22,-40]` to `BK_G [0,BALL]` on a `'linear'` frame (frames 2 and 5), so it touches down while still moving 22 units forward. Fix: change `BK_MU` to `[-6, -30]` (the foot comes down under the hip, as the cue "knees point straight down" requires) and use ease `'in'`→`'out'` instead of `'linear'`. [med / keyframes]
- **CONFIRMED** robotic: 2 of 6 frames are linear, and speedVariation 0.25 is the lowest of this set. The fix above also removes this. [low / keyframes]
- **DISMISSED** floor 2.2 cm (ball-of-foot offset, engine).
- In the filmstrip at 13% and 88%, the kicking thigh drifts back about 15° (`BK_MD` x -24), but the cue says keep thighs vertical. Fix: move the MD/MU targets so the knee stays under the hip (x -6…-10). [med / keyframes]
- The body bob is small (pelvis -90.5…-92.4 is fine), and there is no flight phase. Acceptable.

## jump-rope — verdict: **polish**
- No automatic issues. The rope phase (0.5) matches the air peak (frame 1), and the rope passes under the feet at 50%.
- The arms are frozen: frames 0 and 1 have identical `ua/fa`, so the hands do not turn the rope. The cue says turn the rope with the wrists. Fix: split into 4 frames with the hands tracing a small circle (for example `fa1: 64 → 74 → 64 → 54`, `ua1: 12 → 16 → 12 → 8`), in phase with the rope. [med / keyframes]
- The hands sit about 20 cm in front of the hips (`fa 60–64`). Jump-rope hands are at hip height, slightly to the sides, elbows tucked. Use `ua: 6, fa: 40` and `L_fa: 0.8`. [low / keyframes]
- In the second angle at 63%, the rope seems to cross in front of the thigh. Check that the rope prop arc clears the legs (rope prop width should exceed the hip width). [low / engine]

## skaters — verdict: **rework**
- **CONFIRMED** knee hyperextension 30° (s3) on the trailing leg at 0 / 0.5. `SK_A` uses `L_th2: 0.92, L_sh2: 0.66, ft2: -100` to sweep the far leg *behind* the body. The 3D engine always turns foreshortening into depth *toward the camera* (`dir()` in figure3d.js), so the shin points forward of the thigh: a backwards knee. The trailing-behind curtsy leg cannot be expressed in front view. [high / engine]
- **CONFIRMED** clip: forearm through torso (14.7 cm) and forearm through thighs (9–10 cm) for most of the landing (0–218 ms, 471–798 ms). The cross-body arm swing (`ua2: -52, fa2: -76`) is in the same depth plane as the body. Real arms swing across *in front* of the torso. This needs depth toward the camera (`L_ua2: 0.7`) plus a non-crossing path, or a higher arm. [high / keyframes + engine]
- **CONFIRMED** clip: shin1 through shin2 (9 cm) at 0.13 / 0.46 / 0.64 / 0.96. The trailing leg crosses through the stance leg instead of passing behind it. Same root cause as the knee. [high / engine]
- **CONFIRMED** ankle extremes at 0.125 / 0.47 / 0.63 / 0.97: `ft2: -100, L_ft2: 0.45` on the trailing foot. [med / keyframes]
- Filmstrip, second angle (bottom row, 0–63%): the whole body tilts *backwards* about 20° as a rigid plank, with no hip hinge. A skater lands in a single-leg squat with the chest forward about 30–45°. `tor: 185, L_tor: 0.8` was meant to show a forward lean, but the engine ignores `L_tor` (torso `dir()` is called with `len = 0`). [high / engine]
- The airborne frames 1 and 3 are an upright two-footed vertical hop with legs straight and together (25%, 38%, 75%, 88%). A skater bound is a low lateral arc with the body staying low. Fix: lower `air` to 8, keep the knees bent in mid-air (`L_th: 0.85`), and make the push-off leg extend late. [med / keyframes]
- Suggested approach: until the engine supports signed depth and torso pitch in front view, author skaters in **side view** (bound across the screen is lost) or as a 3/4 view. Alternatively, add a per-frame `dz`/signed `L_` so the trailing leg can go behind (see Engine).

## shadow-boxing — verdict: **fix**
- **DISMISSED** pops on hand1/hand2 (4–8 cm/step at 0.08–0.12 and 0.35–0.44): punches are meant to snap. These are the jab and cross outbound/return paths, not glitches.
- The jab path is wrong. `JAB` has `ua2: -96, fa2: -92` (L 0.62/0.66), so the screen-right fist travels horizontally *across the whole chest* to beyond the opposite shoulder (top row 13–25%). It looks like a horizontal elbow sweep, not a straight punch. A jab goes straight out from its own shoulder toward the camera, with the fist ending in front of the nose or chin line. Fix: `ua2: -20, fa2: -15, L_ua2: 0.3, L_fa2: 0.3` (mostly depth). [high / keyframes]
- The cross (`CROSS`, 50–63%) reads as a forearm folded across the chest in the default camera. Apply the same fix mirrored: `ua1: 20, fa1: 15, L_ua1: 0.3, L_fa1: 0.3`. [high / keyframes]
- There is no hip or shoulder rotation on the cross, which the cue "Rotate through your hips on each cross" requires. Front view cannot express torso yaw (no twist key, see Engine). Use the 2D cue for now: on `CROSS` add rear-heel pivot `ft1` and `tor: 176` (lean into the punch). [med / engine]
- The stance is square, feet parallel, with no bounce. The cue says a staggered stance with a gentle bounce. Add `th1: -6, L_th1: 0.9` (lead foot forward toward camera) and a small 2-unit pelvis bob on the GUARD frames. [med / keyframes]
- Guard: the hands sit at the mouth (0%) and look fine.

## mountain-climbers — verdict: **fix**
- **CONFIRMED** footSlide 3.1–4.1 cm (s3) on the landing back foot at 0.12–0.16 / 0.62–0.66: the foot target moves from `MC_M1/M2` to `MC_BACK [-5.6,-17]` while touching down. Fix: add a touch-down target that approaches vertically (for example `[-5.6, -22]` at the end of the switch frame), or ease the landing `'out'`. [med / keyframes]
- **CONFIRMED** ankle extremes at 0.17 / 0.21 / 0.67 / 0.71: mid-switch `ft 26–30` with the shin near horizontal gives a pointed-toe "ballet" foot. Use `ft ≈ 50` on `MC_M` so the foot stays dorsiflexed while it swings. [low / keyframes]
- **CONFIRMED (minor)** floor 1.6 cm at 0.17 / 0.67: one sample at the switch, the toe sinking on landing. Covered by the foot fix above.
- Hips pike up during the switch: `MC_M` uses `tor: 94` against `tor: 107` in plank, so the hips rise about 12 units. The cue warns "hips piking up". Keep `tor ≥ 103` on `MC_M`. [med / keyframes]
- At 13% and 75–88%, both knees are tucked under the hips together (both feet airborne), which looks like a crouch-hop. The legs should scissor through each other. Move `MC_M1` and `MC_M2` closer to the midline of their paths (for example `MC_M1 [30, -22]`, `MC_M2 [40, -26]`). [low / keyframes]

## arm-circles — verdict: **fix**
- **DISMISSED** robotic (8/8 linear): constant angular speed is correct for a circle.
- The circle degenerates. The depth component uses `L = cos(18·cos a)`, which is the same for the front and back halves of the circle. The engine always puts foreshortening depth toward the camera, so the hands go *forward* at both a = 0° and a = 180° and never behind. The result is an up-down arc with a forward bob at twice the frequency, not a circle (second angle: the hands stay 20–40 cm in front of the shoulder plane). [med / engine]
- The cues ("start small, let the circles grow; reverse direction halfway") are not represented. With 8 frames there is a single 18° circle forever. Fix: generate 16–24 frames with the radius growing 10° → 25°, then reverse the direction. [low / keyframes]
- Arms are at shoulder height and the shoulders are relaxed, which is good.

## arm-swings — verdict: **rework**
- **CONFIRMED** clip: forearm1 through forearm2 (7.2 cm) at 0.33–0.71. Both arms cross at the same height and depth and pass through each other (top row 38–63%). The cue says "Hug across, alternating which arm is on top". Fix: make it 4 frames: open, hug with arm1 on top (`ua1: 68`, `ua2: -60` → arm2 about 8° lower), open, hug with arm2 on top. Also add `L_ua: 0.85` on the hug frames so the arms come forward of the chest. [high / keyframes]
- Wrong path. Interpolating `ua 98 → -72` passes through 0, so the arms drop and hang straight down at 25% and 75% (filmstrip) on every swing. This is a pendulum through the hips, not the horizontal "open wide / hug" swing at chest height. Fix: keep the arms near horizontal the whole time. Go open `ua: 95` → mid `ua: 95, L_ua: 0.3` (pointing at the camera) → hug `ua: -70, L_ua: 0.8`, so the path sweeps forward around the front, not down. [high / keyframes]
- Opening wide should take the arms *behind* the shoulder plane (chest proud). The engine cannot place a limb behind the body in front view (see Engine). [med / engine]

## band-pull-aparts — verdict: **polish**
- No automatic issues. The arms are straight, at chest height, with slow return timing.
- Second angle at 38–63% (T position): the hands are still about 15–20 cm in front of the chest rather than in line with the shoulders. Real pull-aparts finish with the band touching the chest. With `L_ua/L_fa: 1` this should be in-plane. It looks like the 3D shoulder rest pose adds forward offset. [low / engine]
- There is no scapular retraction or chest lift at the T, which is the point of the drill. Add `hd: -2` (already there), `tor: 181`, and a tiny `bend: -1.5` on frame 1. [low / keyframes]
- The band probably grazes the chest at the T (top row 50%), which is acceptable.

## cat-cow — verdict: **polish**
- **CONFIRMED** neck 57° in cat (frame 0, `hd: 22` on top of `bend: 13`): the head hangs below wrist height between the arms (second angle 0–13%). This reads as a dropped head, not a chin tuck. Fix: `hd: 12–14`. [med / keyframes]
- The cow (frame 1) is good, with belly drop and gaze lift. The timing of 1.5 s plus a 0.4 s hold matches breathing.
- Polish: the pelvis does not tilt (the posterior tuck in cat and anterior tilt in cow are where the movement starts). If the engine maps `bend` only to the spine bones, consider a pelvis tilt term (see Engine). [low / engine]

## inchworm — verdict: **fine**
- No automatic issues. The sequence reads clearly: stand → fold → alternating hand walk with lifts → plank hold → walk back → roll up. The toes stay planted and the heels rise correctly.
- Polish: in the fold (`INCH_FOLD`, frame 1), the knees are fully locked. The cue says "soften knees as needed" and "keep a micro-bend". Add `th: 12, sh: 0`. The roll-up (frame 0, 1300 ms) could be 1600 ms for a vertebra-by-vertebra feel. [low / keyframes]

## scap-push-ups — verdict: **fine**
- No automatic issues. The arms stay straight, and the chest sinks or protracts with a small range as the cues require.
- Polish: the protraction (frame 0, `bend: 4`) is hard to see in the default camera. `bend: 6` would read better without bending the elbows. [low / keyframes]

## ytw-raises — verdict: **rework**
- No automatic issues, but the technique is wrong. The cue is "Hinge forward, flat back". `YTW_HINGE` is `tor: 180, L_tor: 0.84`, meant to show a forward lean toward the camera. The engine ignores `L_tor` (torso directions are built with `len = 0`, see Engine), so the second angle shows her standing upright with soft knees at every moment. In effect she does standing lateral raises. [high / engine]
- Because she is upright, the Y (frame 1) is arms overhead in the frontal plane, the T is a lateral raise, and the W (frame 5) is a "hands up" cactus by the ears (88%). In a hinged position, the W should pull the elbows down and back toward the ribs with the hands near shoulder level. Fix: `YTW_W ua: 40, fa: 120` once the hinge works. [med / keyframes]
- The transition DOWN → W (75%) passes through an odd low, palms-up arm position. Add a mid frame or reduce the drop between letters (`YTW_DOWN ua: 20`). [low / keyframes]
- Interim fix if the engine is not changed: author in **side view** with `tor: 135`. You lose the letter shapes but the hinge is correct. Better: make the engine honour `L_tor` in front view (pitch toward the camera).

## leg-swings — verdict: **fix**
- **CONFIRMED** footSlide 3.4–3.6 cm (s3) at 0.30 / 0.70: at `LS_MID` (`th1: 12, sh1: -14, ft1: 96`), the leg is only 2 units shorter than the stance leg and the toe points down, so the swinging toe scrapes the floor on every pass (top row 38–50%). Fix: `LS_MID sh1: -26, ft1: 110` (knee softens as the leg passes under). [high / keyframes]
- **CONFIRMED** ankle extreme at 0–0.06 / 0.94: `LS_FWD ft1: 78` with `sh1: 60` gives an almost fully pointed foot at the top of the front swing. A relaxed swing keeps the foot near 90° to the shin. Use `ft1: 140`. [med / keyframes]
- The hands are "on hips" (`LS_HANDS ua -28, fa 78`), but this puts the hands about 12 units in front of the hip line, floating in front of the belly (top row). Use `ua: -40, fa: 60` and `L_fa: 0.6` so the hands land at the iliac crest. The same applies to `RL_HANDS`. [med / keyframes]
- Optional: the cue says hold a wall, and there is no wall. Add `{type:'wall', x: 30}` with `hand2` IK on it, or keep the hands on the hips. [low / keyframes]

## air-squats — verdict: **fine**
- No automatic issues. The depth is at or just below parallel, the heels are down, the knees track (second angle), the arms reach forward, and the tempo is 2.4 s.
- Polish: the arms start rising only after the hips are well down (the rise is linear with the pose blend). That is fine. Optionally add a slight glute squeeze or posterior tilt at the top (`tor: 181` on frame 0). [low / keyframes]

## alt-reverse-lunges — verdict: **fix**
- **CONFIRMED** footSlide 11.9 cm (s3) at 0.04 / 0.54: the stepping-back foot leaves `[0,-4]` toward `[-48,-24]` on an `'out'` ease (fastest at the start), so it drags along the floor for its first few cm. Fix: on frame 1, lift first with ease `'in'`, or add a frame with the back foot at `[-8, -14]` (heel up, `ft: 40`) at 120 ms. [high / keyframes]
- **CONFIRMED** footSlide 6.6–7.6 cm at 0.21 / 0.27 / 0.44 (and the mirror): the back foot lands at `[-92, ballY(30)]` on an `'in'` ease (fastest at arrival) while the pelvis is still dropping, so it skids on landing and on take-off for the return. Fix: split the descent. First put the back toe down at `[-92, ballY(30)]` with the pelvis still at `RL_MID` (ease `'out'`, 250 ms), then lower the pelvis to `RL_LOW` with the foot fixed (400 ms). Mirror this for the return. [high / keyframes]
- **CONFIRMED (minor)** heel skate 4 cm at 0.48 / 0.98: the front heel moves as the step-back foot returns. Same cause as the previous item.
- **DISMISSED** floor 1.9 cm constant (sole offset, engine).
- The hands "on hips" float in front of the belly (`RL_HANDS`). Same fix as leg-swings. [med / keyframes]
- The bottom position (25%, 75%) looks right: back knee near the floor, front shin vertical, tall chest.

## hip-circles — verdict: **rework**
- **CONFIRMED** clip: forearm through torso (7.8 cm) at 0.25 / 0.75. The arm angles are absolute (`ua: 46, fa: -58`), so when the torso counter-tilts 7°, the hands sink into the waist on one side. Fix: hands-on-hips should be IK targets attached to the pelvis (`ik: { hand1: [d - 16, -96], hand2: [d + 16, -96] }` per frame), or reduce the torso tilt. [med / keyframes]
- **DISMISSED** robotic (12/12 linear): constant speed around a circle is correct.
- The movement is almost invisible. Every filmstrip frame looks the same. The pelvis moves only ±9 units side to side, and the front-back half of the circle is carried by `L_tor` 0.97–1.0, which the 3D engine ignores, so the second angle shows no forward or back motion at all. The cue says "big, slow circles". Fix: radius ±15 units laterally. For the front-back half, use knee softening plus a pelvis y change of ±3, or wait for engine support of `L_tor` or a signed pelvis depth. [high / keyframes + engine]
- The cycle of 2.5 s should be 3.5–4 s ("big, slow"), and the direction should reverse halfway (24 frames). [low / keyframes]

## glute-bridges — verdict: **fix**
- **CONFIRMED** floor 6.2 cm (s3), worst at the top (0.44) but present all loop: with `pin: ['shoulder1', 0, -12.5]`, the back of the head and upper back go into the mat. `hd: 38` at the top tucks the head into the floor on top of that. Fix: pin the shoulder at y -15 and limit `hd` at the top to about 20 (the neck stays long on the mat). Ideally the engine should pin by the shoulder-blade surface, not the joint centre. [med / keyframes + engine]
- The bridge top (frame 1, `tor: -62`) gives a good straight line from shoulders to knees with a 600 ms squeeze hold.
- Polish: the lowering has no spinal articulation ("one vertebra at a time"). Add `bend: 2` midway, for example with a mid frame at `tor: -75, bend: 2`. [low / keyframes]

## worlds-greatest-stretch — verdict: **rework**
- **CONFIRMED** pop: elbow2 jumps 14.6 cm at 0.44 and 13.9 cm at 0.75. Frame 1 releases `hand2` IK (`hand2: null`), so the arm snaps from the IK-solved pose to the FK angles. In the second angle at 38%, the arm briefly folds behind the head. Fix: interpolate through an explicit FK pose. Add a frame where `hand2` is already FK with `ua2: 20, fa2: 10` matching the planted position, then raise it. The engine should blend IK→FK weight over the transition rather than switch (see Engine). [high / keyframes + engine]
- The wrong arm goes up. The near leg (1) is forward, the near hand (`hand1`) stays planted *outside* the front foot, and the far arm (2) reaches up. In the real move, the hand *opposite* to the front leg (the inside hand) stays down, and the arm on the front-leg side rotates to the sky, opening the chest over the front knee. Fix: plant `hand2` inside the foot (`[16, -4.5]`) and raise arm 1 (`ua1: 178`). This also faces the opened chest toward the camera. [high / keyframes]
- There is no thoracic rotation: the torso stays square to the floor and only the arm lifts (second angle 50–63%), which is exactly the listed mistake "Rotating only your arm". There is no torso twist key in the format (see Engine). [high / engine]
- The hips are a bit high for "sink them low and forward" (`tor 104`, front thigh at about 88°). Try `th1: 95` with the pelvis lower. [low / keyframes]
- The head turn to follow the hand (`hd: -34`) is good, but it only pitches. Without twist it looks like looking up at the ceiling. [low / engine]

---

## Engine-level patterns

1. **Foreshortening depth is unsigned, so limbs can never go behind the body plane.** In `figure3d.js` `dir()`, the foreshortening `L_` always adds depth along `+Z` (front view) or toward the limb's own side (side view). Limbs meant to point away from the camera instead come toward it, which causes backward knees, crossed shins, and lost circles. Proposal: allow negative `L_` (or a `Z_<seg>` key) meaning depth away from the camera. **Affected:** skaters (trailing leg: knee hyperextension and shin clip), arm-circles (circle collapses), arm-swings (open position can't go behind), shadow-boxing (fist return path), hip-circles.
2. **`L_tor` is ignored by the 3D engine.** The torso spline is built with `this.dir(bez(s), 0, …)`, where `len = 0` gives `L = 1`, so no forward or back pitch is ever added in front view. All front-view hinges and leans disappear in 3D. **Affected:** ytw-raises (no hinge, wrong technique), skaters (no forward lean, body appears to tilt back), hip-circles (no front-back half), step-jacks/jumping-jacks (minor `L_th`-only cues). Fix: compute torso depth from `L_tor` toward the camera, as for limbs.
3. **No axial (twist) rotation key for the torso or head.** Rotational moves cannot be authored. **Affected:** worlds-greatest-stretch (thoracic rotation is the point of the stretch), shadow-boxing (hip rotation on the cross), and outside this set, russian-twist and bicycle-crunch. Proposal: a `tw` pose key (degrees of yaw of the chest relative to the pelvis) plus `hdTw`.
4. **IK release snaps.** Setting `ik: { handN: null }` switches from the IK solution to FK instantly at the start of the transition. The engine should blend the IK weight across the frame's `t`. **Affected:** worlds-greatest-stretch (elbow2 pop 14 cm). Probably also other anims that release IK.
5. **Systematic 1.6–2.3 cm floor sink with the foot on the ball or flat.** Every in-place cardio and lunge pinning the ankle at `-4` or `ballY()` sinks about 2 cm. This is a constant offset between the 2D `ballY`/`-4` convention and the 3D sole (`R3.toe 0.012`). Recalibrate `R3.toe/heel` or `ballY` once, rather than per animation. **Affected:** march-in-place, jog-in-place, high-knees, butt-kicks, alt-reverse-lunges, mountain-climbers.
6. **Supine pins use the joint centre, so the back of the body sinks into the mat.** `pin shoulder1 y -12.5` is about 6 cm too low for the 3D model's shoulder-blade and head thickness. **Affected:** glute-bridges (and likely other supine anims in anims-warm/train).
7. **Hands-on-hips is authored as absolute FK angles.** The hands float about 12 units in front of the belly in side view, and clip into the waist when the torso tilts. A shared `HANDS_ON_HIPS` IK helper (targets relative to `hip1`/`hip2`) would fix leg-swings, alt-reverse-lunges, and hip-circles at once.
8. **"Lowest point rests on the ground" with anchor changes between frames causes a grounded-foot swap pop** in front-view stepping moves. **Affected:** step-jacks (knee/ankle pop 8.6 cm). Prefer explicit foot IK for stepping moves.
