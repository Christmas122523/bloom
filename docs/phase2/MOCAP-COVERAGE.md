# Mixamo clip coverage — overview (no building yet)

58 files → **54 unique clips** (4 exact duplicates: idle(1), push-up(1), situps(1), start-plank(1)).
Every clip was played on her model and filmed (`dev/audit/out/cat-<clip>.jpg`, contact sheets `sheet1–6.jpg`).

Of the 54: **~24 are exercise loops**, **~22 are get-in / get-out transitions** (stand → plank, lie down, stand
up, put a bar down…), **4 are standing idles**, and **3 are long multi-part sequences** (clean & jerk, back-squat
with bar pick-up, snatch).

Legend: ✅ use as is (maybe add a prop) · 🔧 adapt (cut a section, add/move a weight, change the arms or
grip, hold a frame) · 🧪 possible but uncertain — test first.

## 1. Existing exercises the clips can drive

| App exercise | Clip | How | Confidence |
|---|---|---|---|
| Push-ups | push-up | as is | ✅ |
| Burpees | burpee | as is | ✅ |
| Jumping jacks | jumping-jacks | as is | ✅ |
| Bicycle crunches | bicycle-crunch | as is | ✅ |
| Air squats | air-squat | as is | ✅ |
| Barbell back squat | back-squat2 | add barbell on back | ✅ |
| Front raises | front-raises | add dumbbells | ✅ |
| Bicep curls | bicep-curl | add dumbbells | ✅ |
| Cross-body stretch | arm-stretching | as is (trim to the stretch) | ✅ |
| Goblet squat | air-squat-bent-arms | add one dumbbell at the chest | 🔧 |
| Hammer curls | bicep-curl | rotate forearms to neutral grip + dumbbells | 🔧 |
| Squat jumps | burpee (jump section) | cut the squat → jump → land part, loop it | 🔧 |
| Dumbbell RDL | kettlebell-swing1 (hinge) | trim to the hinge, add dumbbells | 🔧 |
| Good mornings | kettlebell-swing1 (hinge) | hinge + hands behind head | 🔧 |
| Barbell deadlift | clean-and-jerk (floor pull) | cut the pull, add barbell | 🔧 |
| Barbell overhead press / push press | clean-and-jerk (jerk) | cut the dip-and-press, add barbell / dumbbells | 🔧 |
| Downward dog | pike-walk (middle) | hold the pike position | 🔧 |
| Plank (forearm) | plank | lower to forearms (her plank clip is on hands) | 🔧 |
| Wall sit | air-squat (bottom) | hold the bottom, add a wall | 🔧 |
| Shadow boxing | warming-up | cut the punching section | 🔧 |
| Lateral raises | front-raises | swing the arm path out to the side | 🧪 |
| Sumo squat | air-squat-bent-arms | wider stance, toes out, dumbbell between legs | 🧪 |
| Dumbbell thrusters | air-squat-bent-arms + overhead-squat2 | squat with hands at shoulders, press at the top | 🧪 |
| Incline / knee push-ups | push-up | tilt the body onto a bench / drop the knees | 🧪 |
| Plank shoulder taps | plank | add one-arm taps over the clip | 🧪 |
| Inchworm | start-plank + pike-walk | chain walk-out and walk-in | 🧪 |
| Kettlebell swing | kettlebell-swing / swing1 | clips only show the hike and stand, not the swing up | 🧪 |
| Jump rope | cross-jumps | small hops; add rope and wrist circles | 🧪 |

**Totals: 9 ✅ + 11 🔧 + 8 🧪 = up to 28 of the 89, realistically ~20–24.**

## 2. New exercises the clips make possible

| New exercise | Clip | Notes |
|---|---|---|
| Sit-ups | situps | core, beginner-friendly |
| Circle crunches | circle-crunch | core, rolling crunch with arms out |
| Overhead squat (bodyweight) | overhead-squat2 | warm-up / mobility |
| Pistol squat | pistol | advanced legs (both sides) |
| Box jumps | box-jump | HIIT, needs a box prop |
| Kettlebell sumo high pull | sumo-high-pull1 | HIIT / strength |
| Neck stretch | neck-stretching | cool-down |
| Fast feet | quick-steps | HIIT / warm-up |
| Cross jumps | cross-jumps / cross-jumps-rotation | HIIT / warm-up |
| Plank hops | jump-push-up | HIIT (check it reads well) |

Skipped as new exercises: barbell snatch and clean & jerk (Olympic lifts — technical and risky to learn from an
app). They still supply sections for the deadlift / press above.

## 3. Bonus: transitions

22 clips are the moments between reps: standing → plank, plank → standing, lying down for sit-ups, getting up,
starting / stopping jumping jacks, settling into a pistol. The workout player could play these as a short
"get into position" intro before the reps and a "stand up" before rest — a big step up in feel. The 4 idles
give a natural breathing stance for rest screens and the start of standing moves.

## 4. Still not covered (~60 exercises)

- **Lunges & single-leg:** alt reverse lunges, DB reverse lunge, Bulgarian split squat, lateral lunges, jump
  lunges, step-ups, single-leg RDL, skaters.
- **Floor core & glutes:** glute bridges, hip thrust, dead bug, superman, bird dog, side plank, russian twist,
  hollow hold, leg raises, flutter kicks, cat-cow.
- **Cardio warm-ups:** march, jog, high knees, butt kicks, step jacks, mountain climbers, bear crawl, tuck jumps.
- **Mobility:** arm circles, arm swings, leg swings, hip circles, scap push-ups, YTW, world's greatest stretch.
- **Upper-body pulls & presses:** pull-ups, all rows (DB, BB, single-arm, renegade), band moves (pull-aparts,
  row, lat pulldown, face pulls), bench press (DB, BB), bench dips, overhead triceps, pike push-ups, DB snatch.
- **Cool-down stretches:** child's pose, cobra, quad, hamstring, figure four, chest opener, triceps, hip flexor.

These need another source (filmed video → motion, a paid pack) or stay on the current animations.

## 5. Sources for the gaps (researched 2026-12-13, nothing bought)

| Source | Cost | What it fills | Caveats |
|---|---|---|---|
| TricksUp "Sport Gym Fitness Workout — Calisthenics" (Fab) | $25.99 | 134 looped anims, FBX. Fills reverse + side lunges, split squat, glute bridge (+ single-leg), leg raises, flutter kicks, mountain climbers, high knees, tuck jumps, calf raises, sumo squat, step-ups, box triceps dips, leg swings, hip circles, shoulder taps, pike push-ups, side-plank hip lifts, crunches | Hand-keyframed by an animator, not mocap — check the preview video; licence terms not shown on the page |
| Rokoko Create (text → motion) | free (5 imports/month), Basic $12/month | Stretches, holds, simple warm-ups typed as prompts; FBX with Mixamo skeleton preset; commercial use allowed per FAQ | Best at idles and simple moves; dynamic moves "might require a few tries" |
| Rokoko Vision (video → motion) | free 30 s/month; Basic $12/month = 600 s | Anything she can film: rows, band moves, bench press, triceps, dead bug, bird dog, superman, cat-cow, inchworm, all cool-down stretches | Filming needed; one month of Basic covers ~40 short clips |
| Wolff's Studio "Workout Animations Part 2" (itch.io FBX / Fab) | $20 | 300 anims: bodyweight, dumbbell, kettlebell | No exercise names listed; Fab page says "Generated with AI"; skeleton not stated — risky |
| MultiAnim Fitness 1 (Fab) | $9.99 | 26 mocap stretches / warm-ups | Unreal-only, no FBX |

## 6. Free path: stock video → motion (researched 2026-12-13)

- **Converter: GVHMR** (SIGGRAPH Asia 2024) — the best-documented open-source video-to-motion model; reported
  more accurate than WHAM and much faster. Official Google Colab demo (free GPU, no local install) and a
  community Hugging Face demo exist. Output is SMPL-X body parameters → retarget onto her skeleton
  (same approach as the Mixamo retarget).
- **Licences:** GVHMR code: "educational, research and non-profit purposes only", commercial use by email.
  SMPL / SMPL-X body models: free registration, academic/non-commercial terms. OK for a free personal app;
  NOT OK if Bloom is ever sold or monetised — then switch to a paid source for those clips.
  Pexels / Pixabay videos: free download and modification, no attribution; don't show recognisable people
  in a bad light and don't redistribute the raw clips (we only keep the motion).
- **Permissive alternatives (weaker):** MediaPipe Pose (Apache 2.0, jittery depth), Meta SAM 3D Body
  (commercial-friendly licence, but single-image — needs heavy smoothing across frames).
- **Video supply on Pexels:** good for lunges (~5K results, many single-person), resistance bands; usable for
  glute bridges and stretching (mixed with group clips); poor for dumbbell rows, mountain climbers, bird dog.
- **Gaps with no good stock video** → Rokoko Create (free, ~5 clips/month), current animations, or filming.

## 7. Pilot result: 3 Pexels clips through GVHMR (2026-12-13)

Ran on free Colab (T4) with `dev/colab/bloom-video-to-motion.ipynb` (v3 — works on Colab's Python 3.13 by
using only pytorch3d's pure-Python rotation maths and skipping preview rendering). Loader: `smplSource()` in
`js/anim3d/figure3d.js` (auto-picks one rep as a loop, faces +Z, floors, blends the seam). Page: `dev/video-mocap.html`.

| Clip | Result |
|---|---|
| Lunge (side view, standing) | ✅ Good. Clean even reps, ~35 cm hip drop, natural arm detail (hands on hips) — 3.8 s loop |
| Forward fold (front view) | ✅ Good. Video is a hold only → 1.6 s hold with natural sway |
| Glute bridge (side view, lying) | ⚠️ Weak. Rep timing right but only ~⅓ of the hip lift (153° vs ~175° at top) and slow body tilt drift |

Takeaway: standing / upright moves convert well; floor-lying moves are GVHMR's weak spot (trained mostly on
upright people) → use Mixamo, Rokoko, or keyframes for those.
