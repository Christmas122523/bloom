# Bloom — architecture & shared contract

Bloom is a personal workout app for one person (an iPhone user who likes the app *Ladder* but wants more
customization). It is a **Progressive Web App**: plain HTML/CSS/JS, installed from Safari via
*Share → Add to Home Screen*. No App Store, no build step, no external CDNs (must work offline).

This file is the contract every contributor codes against. **Do not change an interface here without
saying so in your final report.** If you need something from a file you don't own, code against the
interface below and list the request in your report.

## What she wants (product requirements)

1. Pick **how long** to work out (15–75 min) and **which areas** to train: Push, Pull, Legs (+ Core).
2. The app generates a workout with three parts:
   - **Warm-up**: some cardio to raise heart rate (jog, jacks…), then mobility/activation moves for the
     body parts she'll train.
   - **Strength**: 2–3 lifts (squats, deadlifts…) with sets × reps and rest timers, weight logging.
   - **Conditioning / HIIT**: AMRAP, EMOM, Tabata or work/rest intervals.
   - Optional short **cool-down** stretch.
3. **Flexibility**: strength can target one area while HIIT targets another (e.g. strength = Legs,
   HIIT = Push).
4. **Novelty**: surface exercises she has never tried; let her **rate** exercises so the app slowly builds a
   **taste profile** and favors what she loves.
5. **Dashboard**: progress, streaks, muscle balance, strength progress, affirmations, useful tips.
6. **Animations** of every exercise, with the **working muscles highlighted** (e.g. biceps glow during curls),
   plus a front/back **muscle map** for education.
7. Later: heart rate from her watch (not in scope for v1; don't build it).

## Tech rules

- Vanilla JS **ES modules** (`<script type="module">`), no frameworks, no bundler, no npm runtime deps.
- Target: iOS Safari 16.4+ in standalone (home-screen) mode, and desktop Chrome for development.
- Mobile-first, one-hand use, big tap targets (≥ 44px), respect `env(safe-area-inset-*)`.
- Persist with `localStorage` only through `js/store.js`. Wrap storage access in try/catch.
- Escape any user-entered text with `esc()` from `js/ui.js` before inserting as HTML.
- Dark theme only. Use CSS variables from `css/tokens.css`; never hard-code colors in views.
- Dev server: `python bloom/dev/serve.py` → http://localhost:8642 (no-cache headers). The service worker
  must **not** register on localhost (so edits are always visible).

## File layout & ownership

| Path | Owner | What |
|---|---|---|
| `ARCHITECTURE.md`, `js/anim/figure.js`, `js/anim/anims.js` | Lead | Contract, animation engine, anim merge |
| `js/anim/anims-warm.js` | Animator A | Keyframes for warm-up + cool-down exercises |
| `js/anim/anims-train.js` | Animator B | Keyframes for strength + HIIT exercises |
| `dev/gallery.html` | Lead (animators may edit) | Grid of every animation for visual QA |
| `js/data/exercises.js`, `js/data/muscles.js`, `js/data/content.js`, `js/anim/bodymap.js`, `dev/bodymap.html` | Kinesiology | Exercise metadata, muscle education, tips/affirmations, front/back muscle map |
| `index.html`, `css/tokens.css`, `css/app.css`, `js/app.js`, `js/ui.js`, `js/views/today.js`, `js/views/plan.js`, `js/views/player.js`, `js/views/library.js`, `js/views/exercise.js`, `js/views/settings.js` | App design | Shell, router, design system, all screens except Progress |
| `js/store.js`, `js/engine/generator.js`, `js/engine/taste.js`, `js/views/progress.js`, `css/progress.css`, `dev/test-generator.mjs` | Data & visuals | Persistence, workout generator, taste profile, dashboard |
| `manifest.webmanifest`, `sw.js`, `icons/*`, `js/pwa.js`, `README.md`, `dev/serve.py`, `dev/make-icons.mjs`, `.github/workflows/*` | Release | Installability, offline, icons, deploy guide |

## Vocabulary (ids are fixed)

**Areas**: `push`, `pull`, `legs`, `core`

**Muscles** (16): `chest`, `shoulders`, `triceps`, `biceps`, `forearms`, `lats`, `upper-back`, `lower-back`,
`abs`, `obliques`, `glutes`, `quads`, `hamstrings`, `adductors`, `calves`, `hip-flexors`

**Equipment**: `dumbbell`, `kettlebell`, `barbell`, `bench`, `pullup-bar`, `band`, `box`, `jump-rope`
(bodyweight = no equipment). Settings hold the list she owns.

**Roles**: `warmup`, `strength`, `hiit`, `cooldown`. Warm-ups also have `warmupType`: `cardio` | `mobility`.

## Data shapes

### Exercise (`js/data/exercises.js` → `export const EXERCISES = [...]`, `export function getExercise(id)`)

```js
{
  id: 'goblet-squat',             // fixed list below
  name: 'Goblet Squat',
  roles: ['strength'],            // one or more of warmup|strength|hiit|cooldown
  warmupType: null,               // 'cardio' | 'mobility' when roles includes 'warmup'
  areas: ['legs'],                // areas it trains (used for targeting)
  primary: ['quads', 'glutes'],   // muscle ids — highlighted strongly
  secondary: ['adductors', 'abs', 'upper-back'],
  equipment: ['dumbbell|kettlebell'], // ALL entries required; '|' = any one of. [] = bodyweight
  impact: 'low',                  // 'none' | 'low' | 'high' (high = jumping; hidden in low-impact mode)
  level: 1,                       // 1 beginner, 2 intermediate, 3 advanced
  tier: 1,                        // strength only: 1 main compound, 2 secondary, 3 accessory; else null
  unilateral: false,              // true → reps/time are "each side"
  pattern: 'squat',               // squat|hinge|lunge|push-h|push-v|pull-h|pull-v|core|cardio|plyo|mobility|stretch|arms|full
  dose: {                         // defaults per role (only include roles it has)
    strength: { sets: [3, 4], reps: [8, 12], rest: 75 },
    hiit:     { reps: 12, secs: 40 },
    warmup:   { secs: 40 },
    cooldown: { secs: 40 },
  },
  tempo: 3,                       // est. seconds per rep (for time estimates)
  tags: ['kettlebell', 'glutes', 'squat'], // taste-profile features: equipment, pattern, vibe words
  summary: 'One line: what it is and why it is great.',
  cues: ['Short how-to cue', '…'],      // 3–4
  mistakes: ['Common mistake → fix', '…'], // 2
  benefits: '1–2 encouraging, educational sentences.',
  easier: 'air-squats',           // optional id
  harder: 'back-squat',           // optional id
}
```

### Muscles (`js/data/muscles.js`)

```js
export const MUSCLES = { glutes: { id, name: 'Glutes', sci: 'Gluteus maximus & medius', area: 'legs',
  desc: 'Plain-English what/where', does: 'What it does in daily life', fact: 'Fun/useful fact' }, … }
export const AREAS = { push: { id, name: 'Push', blurb, muscles: ['chest','shoulders','triceps'] }, … }
```

### Content (`js/data/content.js`)
`export const AFFIRMATIONS = [string…]` (≥ 50, warm, not cheesy), `export const TIPS = [{ id, title, body, muscles?:[], exercises?:[] }]` (≥ 40).

### Settings (store)
```js
{ name: '', units: 'lb', weeklyGoal: 3, equipment: ['dumbbell'], level: 2, lowImpact: false,
  voice: true, sounds: true, discovery: 0.5, defaultMinutes: 30, cooldown: true }
```

### Plan (generator output)

```js
{
  id, createdAt,                       // ISO string
  params: { minutes, strengthAreas: ['legs'], hiitAreas: ['push'], hiitFormat: 'auto', cooldown: true },
  estMinutes: 31,
  blocks: [
    { kind: 'warmup',   title: 'Warm-up',  items: [{ exId, secs }] },
    { kind: 'strength', title: 'Strength', items: [{ exId, sets, reps, rest, perSide, weight /*suggested or null*/ }] },
    { kind: 'hiit', title: 'AMRAP · 8 min', format: 'amrap', minutes: 8, restBefore: 60,
      items: [{ exId, reps }] },
    // format: 'emom'      → { minutes, items:[{exId, reps}] }          minute i does items[i % n]
    // format: 'tabata'    → { rounds: 8, work: 20, rest: 10, sets, setRest: 60, items:[{exId}] }  alternate items
    // format: 'intervals' → { rounds, work: 40, rest: 20, roundRest: 60, items:[{exId}] }
    // There may be 2 hiit blocks (e.g. two AMRAPs); restBefore = seconds of rest before the block.
    { kind: 'cooldown', title: 'Cool-down', items: [{ exId, secs }] },
  ],
}
```

### History entry (store)

```js
{ id, date /*ISO end time*/, startedAt, minutes /*actual*/, plannedMinutes, planId,
  strengthAreas, hiitAreas, hiitFormat,
  exercises: [{ exId, block: 'warmup'|'strength'|'hiit'|'cooldown',
                sets?: [{ reps, weight }], secs?: number }],
  rounds?: number,        // AMRAP rounds completed (sum if several)
  rpe?: 1..5,             // how hard it felt
  note?: string }
```

Ratings: `{ [exId]: -1 | 1 | 2 }` → -1 “not for me” (excluded from auto-generation), 1 “like”, 2 “love”. Unrated = absent.

## Module interfaces

```js
// js/store.js  (Data & visuals)
getSettings(); setSettings(patch)
getRatings(); getRating(id); setRating(id, value /* -1|1|2|null */)
getHistory();            // newest first
addWorkout(entry)        // returns saved entry (adds id/date if missing)
exerciseStats(id)        // { count, last /*ISO|null*/ }
lastWeight(id)           // number|null — last logged working weight
weightHistory(id)        // [{ date, weight, reps }]
getPinned(); togglePin(id)   // "try next time" list; generator includes pinned ids when they fit
getDraftPlan(); setDraftPlan(plan|null)
exportJSON(); importJSON(text)   // backup/restore
subscribe(fn) → unsubscribe     // fn() after any change

// js/engine/generator.js  (Data & visuals)
generateWorkout({ minutes, strengthAreas, hiitAreas, hiitFormat /*'auto'|'amrap'|'emom'|'tabata'|'intervals'*/, cooldown }) → Plan
rerollItem(plan, blockIndex, itemIndex) → Plan        // new object; swaps one exercise for a fitting alternative
estimateMinutes(plan) → number
// reads settings/ratings/history/pinned from store itself

// js/engine/taste.js  (Data & visuals)
preferenceWeight(exercise, { discovery }) → number   // used by generator
tasteProfile() → { loves:[id], likes:[id], dislikes:[id], tags:[{ tag, score }], summary:[string] }
recommendations(n = 6) → [{ exId, reason }]          // untried exercises she'll probably like
isNew(id) → bool                                      // never completed

// js/anim/figure.js  (Lead)
createFigure(container, exId, { primary, secondary, showMuscles = true, autoplay = true, speed = 1 })
  → { el, play(), pause(), setMuscles({ primary, secondary }), setShowMuscles(bool), setSpeed(n), destroy() }
hasAnimation(exId) → bool
// Figures auto-pause when off-screen. Container should have an explicit size; the SVG fills it.

// js/anim/bodymap.js  (Kinesiology)
bodyMapSVG({ primary = [], secondary = [], heat = null /* {muscleId: 0..1} */, view = 'both' /*'front'|'back'|'both'*/, selected = null })
  → SVG markup string. Every muscle region carries data-muscle="<id>" so callers can handle taps.

// js/ui.js  (App design)
esc(str); toast(msg); icon(name) → inline SVG string; sheet({ title, html, onMount }) → close fn

// Views: export function render(root, params) → optional cleanup fn
// Routes (hash): #/today  #/plan  #/play  #/library  #/library/<exId>  #/progress  #/settings
```

## Exercise master list (ids are fixed — animations and metadata both key on these)

View = camera for the animation (`side` = facing right in profile, `front` = facing viewer).
Notes describe the motion for animators; kinesiology decides final roles/areas/muscles.

### Warm-up · cardio
| id | name | view | props | motion |
|---|---|---|---|---|
| march-in-place | March in Place | side | – | alternate knees to hip height, opposite arm swings, low impact |
| jog-in-place | Jog in Place | side | – | light jog with small hop, elbows bent ~90° swinging |
| jumping-jacks | Jumping Jacks | front | – | jump feet wide + arms overhead, jump back |
| step-jacks | Step Jacks | front | – | step one foot out + arms overhead, alternate sides, no jump |
| high-knees | High Knees | side | – | fast run in place, knees to hip height |
| butt-kicks | Butt Kicks | side | – | jog in place, heels to glutes |
| jump-rope | Jump Rope | side | jump-rope | small bounces on balls of feet, wrists turning rope |
| skaters | Skaters | front | – | lateral bound side to side, trailing leg sweeps behind |
| shadow-boxing | Shadow Boxing | front | – | fighting stance, alternating jab/cross |
| mountain-climbers | Mountain Climbers | side | – | high plank, drive knees to chest alternating fast |

### Warm-up · mobility / activation
| id | name | view | props | motion |
|---|---|---|---|---|
| arm-circles | Arm Circles | front | – | arms straight out to sides, hands trace circles |
| arm-swings | Arm Swings | front | – | arms open wide, then hug across chest |
| band-pull-aparts | Band Pull-Aparts | front | band | arms forward at chest height, pull band apart to a T |
| cat-cow | Cat-Cow | side | – | on all fours, round spine up, then arch down |
| inchworm | Inchworm | side | – | stand, fold, walk hands out to plank, walk back, stand |
| scap-push-ups | Scapular Push-Ups | side | – | high plank, chest sinks between shoulders, push away |
| ytw-raises | Y-T-W Raises | front | – | slight hinge; arms sweep into Y, then T, then W |
| leg-swings | Leg Swings | side | – | balance on one leg, swing other leg forward/back |
| air-squats | Air Squats | side | – | bodyweight squat, arms reach forward as hips sit back |
| alt-reverse-lunges | Alternating Reverse Lunges | side | – | step back into lunge, return, switch legs |
| hip-circles | Hip Circles | front | – | hands on hips, hips sway in a circle |
| glute-bridges | Glute Bridges | side | – | on back, knees bent, lift hips to straight line |
| worlds-greatest-stretch | World's Greatest Stretch | side | – | deep lunge, hand down, rotate other arm to sky |
| good-mornings | Good Mornings | side | – | hands behind head, hinge with flat back, stand |
| lateral-lunges | Lateral Lunges | front | – | step wide, sit into one hip, other leg straight; alternate |
| calf-raises | Calf Raises | side | – | rise onto toes, lower slowly |
| dead-bug | Dead Bug | side | – | on back, arms up, knees 90°; extend opposite arm + leg |
| bird-dog | Bird Dog | side | – | all fours, extend opposite arm + leg |
| plank | Forearm Plank | side | – | hold forearm plank, gentle breathing |
| superman | Superman | side | – | face down, lift arms + legs, hold, lower |

### Strength · legs
| id | name | view | props | motion |
|---|---|---|---|---|
| goblet-squat | Goblet Squat | side | kettlebell at chest | squat to depth |
| back-squat | Barbell Back Squat | side | barbell on upper back | squat |
| db-rdl | Dumbbell Romanian Deadlift | side | dumbbells | soft knees, hips back, dumbbells to mid-shin |
| bb-deadlift | Barbell Deadlift | side | barbell from floor | floor to lockout |
| bulgarian-split-squat | Bulgarian Split Squat | side | dumbbells, bench | rear foot on bench, lower front knee |
| db-reverse-lunge | Dumbbell Reverse Lunge | side | dumbbells | step back into lunge |
| hip-thrust | Hip Thrust | side | barbell, bench | shoulders on bench, drive hips up |
| step-ups | Step-Ups | side | dumbbells, box | step up, stand tall, step down |
| single-leg-rdl | Single-Leg RDL | side | dumbbell | hinge on one leg, back leg lifts |
| sumo-squat | Sumo Squat | front | dumbbell hanging between legs | wide-stance squat |
| kb-swing | Kettlebell Swing | side | kettlebell | hike, snap hips, bell floats to chest height |
| wall-sit | Wall Sit | side | wall | back on wall, thighs parallel, hold |

### Strength · push
| id | name | view | props | motion |
|---|---|---|---|---|
| push-ups | Push-Ups | side | – | plank, chest to floor, press up |
| knee-push-ups | Knee Push-Ups | side | – | push-up from knees |
| incline-push-ups | Incline Push-Ups | side | bench | hands on bench, push-up |
| db-bench-press | Dumbbell Bench Press | side | dumbbells, bench | lying on bench, press up |
| bb-bench-press | Barbell Bench Press | side | barbell, bench | lying on bench, bar to chest, press |
| db-shoulder-press | Dumbbell Shoulder Press | front | dumbbells | from shoulders to overhead |
| bb-overhead-press | Barbell Overhead Press | side | barbell | front rack to overhead |
| lateral-raises | Lateral Raises | front | dumbbells | raise arms out to shoulder height |
| front-raises | Front Raises | side | dumbbells | raise straight arms forward to shoulder height |
| bench-dips | Bench Dips | side | bench | hands on bench behind, bend elbows to dip |
| overhead-tricep-ext | Overhead Triceps Extension | side | dumbbell | dumbbell behind head, extend elbows overhead |
| pike-push-ups | Pike Push-Ups | side | – | hips high, head lowers toward floor, press |

### Strength · pull
| id | name | view | props | motion |
|---|---|---|---|---|
| pull-ups | Pull-Ups | front | pullup-bar | hang, pull chin over bar |
| band-lat-pulldown | Band Lat Pulldown | front | band anchored overhead | pull hands from overhead to shoulders |
| band-row | Banded Row | side | band anchored in front | pull hands to ribs, squeeze back |
| db-bent-over-row | Dumbbell Bent-Over Row | side | dumbbells | hinged, row to hips |
| bb-bent-over-row | Barbell Bent-Over Row | side | barbell | hinged, row to belly |
| single-arm-row | Single-Arm Dumbbell Row | side | dumbbell, bench | hand + knee on bench, row |
| renegade-row | Renegade Row | side | dumbbells | high plank on dumbbells, row one side at a time |
| bicep-curls | Biceps Curls | side | dumbbells | curl to shoulders |
| hammer-curls | Hammer Curls | side | dumbbells | neutral-grip curl |
| face-pulls | Band Face Pulls | side | band anchored at face height | pull to face, elbows high |

### Strength · core
| id | name | view | props | motion |
|---|---|---|---|---|
| russian-twist | Russian Twist | front | – | seated lean-back, feet up, rotate side to side |
| bicycle-crunch | Bicycle Crunches | side | – | on back, elbow to opposite knee, pedal legs |
| hollow-hold | Hollow Body Hold | side | – | on back, arms + legs extended off floor, hold |
| leg-raises | Lying Leg Raises | side | – | on back, raise straight legs to vertical |
| side-plank | Side Plank | front | – | on one forearm, body in a straight diagonal line |
| flutter-kicks | Flutter Kicks | side | – | on back, small alternating leg kicks |

### HIIT
| id | name | view | props | motion |
|---|---|---|---|---|
| burpees | Burpees | side | – | squat, hands down, jump to plank, jump in, jump up |
| squat-jumps | Squat Jumps | side | – | squat then explode into a jump |
| jump-lunges | Jump Lunges | side | – | lunge, jump and switch legs mid-air |
| tuck-jumps | Tuck Jumps | side | – | jump, knees to chest |
| plank-shoulder-taps | Plank Shoulder Taps | side | – | high plank, tap opposite shoulder alternating |
| db-thrusters | Dumbbell Thrusters | side | dumbbells | front squat into overhead press |
| db-snatch | Dumbbell Snatch | side | dumbbell | one arm, floor to overhead in one motion |
| bear-crawl | Bear Crawl | side | – | knees hover, crawl forward and back |
| push-press | Dumbbell Push Press | side | dumbbells | dip knees, drive dumbbells overhead |

### Cool-down
| id | name | view | props | motion |
|---|---|---|---|---|
| childs-pose | Child's Pose | side | – | hold; gentle breathing |
| cobra-stretch | Cobra Stretch | side | – | lying face down, press chest up |
| quad-stretch | Standing Quad Stretch | side | – | hold ankle behind, knees together |
| hamstring-stretch | Seated Hamstring Stretch | side | – | sit, legs straight, fold forward |
| figure-four | Figure-Four Stretch | side | – | on back, ankle over knee, pull leg in |
| chest-opener | Chest Opener | side | – | hands clasped behind, lift + open chest |
| tricep-stretch | Overhead Triceps Stretch | side | – | hand behind head, other hand presses elbow |
| downward-dog | Downward Dog | side | – | inverted V, heels press down, pedal feet |
| hip-flexor-stretch | Low Lunge Hip Flexor Stretch | side | – | back knee down, hips forward |
| cross-body-stretch | Cross-Body Shoulder Stretch | front | – | arm across chest, other arm hugs it in |

## Generator rules (summary)

- Budget: warm-up ≈ 18% (4–9 min, ~40% of it cardio), cool-down 2–4 min if enabled, remainder split
  ~55/45 strength/HIIT (HIIT capped ~20 min, extra goes to strength).
- Warm-up targets the **union** of strength + HIIT areas; starts gentle, ramps up.
- Strength: 2 exercises if < 12 min, else 3; ordered by tier; spread across chosen areas; sets/reps
  from dose, scaled by level; reps × tempo + rest fit to the time budget.
- Respect equipment, low-impact (no `impact: 'high'`), level, and exclude “not for me” ratings.
- Selection weight = preferenceWeight (love ≫ like > unrated; novelty boost scaled by `discovery`;
  recently-done penalty for variety; tag affinity from taste profile). Pinned exercises included when they fit.

## 3D figure (prototype)

- `js/anim3d/figure3d.js` — `createFigure3D(container, exId, opts)`, same API shape as `createFigure`. Renders a
  realistic rigged athlete (Microsoft Rocketbox `Sports_Female_02`, MIT — see `models/athlete/LICENSE.txt`) with three.js,
  driven by the **same** animation specs as the 2D engine via `sampleSpec()` exported from `js/anim/figure.js`.
  2D segment angles → bone directions (hinge-controlled twist), own floor placement from skinned vertices, 3D IK for
  planted limbs, grip-aware forearm rotation (`GRIP` table), muscle glow from a per-vertex muscle mask.
- `vendor/three/` — three.js r187 (MIT), ES modules with relative imports (no CDN, no import map).
- `models/athlete/` — FBX + JPEG/PNG textures (~2.5 MB). Preview page: `dev/3d.html?id=<exId>&grid=<ids>`.
- Not yet wired into the app views; adding a new 2D animation automatically gives a 3D one.

### 3D in the app
- `js/anim3d/hybrid.js` → `createHybridFigure()` shows the 2D figure at once, loads the 3D athlete in the
  background and cross-fades to her; no WebGL / any 3D failure → the 2D figure stays.
- Used for the big figures only: exercise page hero (`mountFigure(..., { threeD: true })`) and the workout
  player. Thumbnails and lists stay 2D (each 3D figure is a WebGL context; iOS allows few).
- Settings → "3D coach" (`settings.figure3d`, default on) turns it off app-wide.
- `dev/stamp.mjs` precaches `.fbx` too, so the model and textures work offline (~6.4 MB precache total).
