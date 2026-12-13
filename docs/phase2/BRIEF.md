# Phase 2 — animation QA brief (shared by all review agents)

Bloom is a workout PWA. Every exercise has ONE keyframed animation spec (2D-style joint angles) in
`js/anim/anims-warm.js` (warm-up + cool-down, 46 ids) or `js/anim/anims-train.js` (strength + HIIT, 43 ids).
The format is documented at the top of `js/anim/figure.js` (read lines 1–57 first). Helper poses live in
`js/anim/poses.js` and at the top of each anims file. The same spec drives:
- the 2D figure (`js/anim/figure.js`), and
- the realistic 3D woman (`js/anim3d/figure3d.js`), which is what the user now sees in the app.
So a keyframe fix improves both. The 3D engine converts 2D angles to bone directions, places the body
(anchor/pin), runs 2-bone IK for planted hands/feet, twists forearms for grips and adds props.

## Evidence you have
- `dev/audit/out/before-audit.json` — automatic measurements per exercise (see the metric list at the
  top of `dev/audit.js`). Fields: issues[{kind, sev 1–3, at (0–1 of the loop), ms, detail}], cycleMs,
  speedVariation (joint-speed variation; low ≈ mechanical), film (filmstrip file name).
- `dev/audit/out/before-<id>.jpg` — filmstrip, 8 evenly spaced moments of one loop. Top row: the
  default app camera. Bottom row: a second angle (for side-view moves: from the front-left; for
  front-view moves: from the side). LOOK AT EVERY FILMSTRIP for your exercises with the Read tool.
- Exercise descriptions/cues: `js/data/exercises.js` (name, cues, mistakes, primary muscles).

Automatic metrics have false alarms (e.g. a 1–2 cm "floor" sink may just be soft shoe/skin). Judge with
the filmstrip and your knowledge of how the movement really looks. Also catch what metrics cannot:
wrong technique, wrong range of motion, stiff/robotic look, missing natural motion (arm swing, head
follow, weight shift, breathing pauses), wrong tempo, wrong equipment use, odd hand/foot placement,
camera framing that hides the movement, props in the wrong place.

## Rules
- Do NOT edit any project file except the one output file you are told to write.
- Be concrete: cite the exercise id, the moment (% of loop or frame index in the spec), what is wrong,
  what it should look like, and a suggested fix in spec terms (which pose keys / frames / timing /
  ik / anchor / pin / props to change, with numbers when you can).
- Tag each finding: severity `high` (looks broken / wrong technique), `med` (clearly unnatural),
  `low` (polish). And cause: `keyframes` (fixable in the anims file) or `engine` (needs a change in
  figure3d.js / figure.js — describe the general problem once and list affected ids).
- Keep it scannable: one `##` section per exercise in spec order, bullet findings, a one-line verdict
  (`fine` / `polish` / `fix` / `rework`). End with an "Engine-level patterns" section.
