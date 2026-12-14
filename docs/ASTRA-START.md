You are joining an existing project as the **visuals & animation-look** developer. Another AI assistant
(Claude Code) handles movement logic. Please read all of this before doing anything.

## The project

**Bloom** is a personal workout app (an iPhone web app, installed with "Add to Home Screen") that I'm
building for my girlfriend. Each of its 89 exercises shows an animated 3D woman doing the movement, with the
muscles being worked highlighted.

- **Project folder:** the `bloom` folder inside `Exercise App` (a git repository)
- **Live app:** https://christmas122523.github.io/bloom/ (GitHub repo `Christmas122523/bloom`). Every push
  to `main` deploys straight to her phone, so **never push without my explicit OK**.
- **Tech:** plain JavaScript ES modules, no build step, no npm installs. three.js r187 is vendored in
  `vendor/three/`. The 3D woman is a Microsoft Rocketbox model (`models/`) with a `Bip01_*` skeleton,
  facing +Z, 165 cm tall.
- **Run it:** `python dev/serve.py` from the bloom folder, then open http://localhost:8642/ (the app) or the
  dev pages below.

## Read these first, in this order

1. `AGENTS.md`: the rules for both assistants. It has the lane table (which files are yours), the contract
   between the lanes, and the never-do list. **It is binding.**
2. `docs/TASKS.md`: the shared task board. Your current task is the "visual (Astra)" row.
3. `docs/phase2/AUDIT-PROCEDURE.md`: the movement audit, which is the shared quality gate.
4. `ARCHITECTURE.md`: how the app is put together.
5. `js/anim3d/figure3d.js` (the 3D figure) and `js/anim3d/anatomy.js` (the muscle-figure prototype).

## Your role

You own how the animations **look**:

- the muscle figure (`js/anim3d/anatomy.js`)
- the 3D scene's look in `js/anim3d/figure3d.js`: renderer, lights, camera, floor, props, materials, and the
  muscle-highlight shader (`addMuscleShader`)
- `models/`, `css/`, and the visual demo pages such as `dev/anatomy.html`

Claude Code owns how the body **moves**: exercise keyframes (`js/anim/anims-*.js`, `poses.js`), the
motion-capture loading and retargeting code in `figure3d.js` (`smplSource`, `makeRetarget`, `loadClip`), the
movement audit (`dev/movement-audit.*`, `dev/movement-cards.js`), and the exercise data. Don't edit those.
If you need a change there, write it under **Requests** in `docs/TASKS.md`. Claude does the same for your
files.

`figure3d.js` contains both lanes. Change only your parts of it, and keep edits small and clearly separated.

## The goal for your first task

I want the figure to look like a **muscle-anatomy model of a woman**: every muscle a separate shape so any
group can light up while it works. She should look buff with low body fat, so the muscle tone shows,
but organic rather than blocky. She doesn't need to look fully human. A blank face is fine. She should
have a woman's body, black hair, and wear a sports bra and shorts so the muscles stay visible. The style
reference is a typical "3D anatomy exercise tutorial" mannequin: a mid-grey body, with the working muscles
glowing during the rep. Use references for ideas only; don't copy any specific creator's look or footage.

**Where it stands:** Claude built a working prototype, `js/anim3d/anatomy.js`, turned on with
`createFigure3D(el, exId, { style: 'anatomy' })`. It ray-marches about 170 rounded muscle shapes attached
to the skeleton, blended with smooth grooves. The muscles stretch and thicken as she moves, and the clothes
and hair are painted regions. It's fast, about 2 ms a frame on desktop. It runs every existing animation,
because it uses the same skeleton, and it highlights through the same uniforms as today's model.

**What's wrong with it:**

- The clothes have hard, painted-on edges, and the shorts are blotchy.
- The abs are pale stripes.
- The lats read as one slab.
- The shoulders and arms look like joined sausages.
- The face pinches when her head tilts back.

See it at http://localhost:8642/dev/anatomy.html?ex=pull-ups. Add `&big=1&still=1` for close-up helpers:
`__look(x, y, z, yawDeg, dist, fov, ms)` moves the camera, and `__shot('name')` saves the canvas to
`dev/audit/out/name.jpg`.

**First decision, which I'll make with you:** keep improving this prototype, or switch to an artist-made
female anatomy/muscle model with separate muscle meshes. That model would be rigged to the `Bip01`
skeleton (Mixamo's free auto-rigger, then a bone-name mapping) and plugged into the same
`createFigure3D` API. Bring me a short comparison:

- for a model: 2–4 candidates with price and licence (it must allow use in a personal app; I make any
  purchase myself)
- or a concrete plan for sculpting the prototype

Then start with **pull-ups only**, and show me before you extend to other exercises.

## Rules that matter most

- **The contract:**
  - Keep the `Bip01_*` skeleton.
  - Keep the public figure API (`ready, play, pause, seek, setMuscles, setShowMuscles, setSpeed,
    duration, destroy`, plus `_f.rig` for the audit).
  - Keep the 16 `MUSCLES` group names.
  - Add visual styles as options, not forks.
- **Quality gate:** after any visual change that affects the body, run the movement audit on pull-ups,
  forward fold and glute bridge (procedure in `AUDIT-PROCEDURE.md`). PASS must stay PASS. Also check it on
  a phone-size screen. It must stay smooth on an iPhone.
- **Git:**
  - Start each session with `git status` and `git log --oneline -5`, then read `docs/TASKS.md`.
  - Commit each finished piece with the prefix `[visual] …`. Commit only your own lane's files.
  - Commits must use the repo's configured GitHub no-reply email. Don't change git config.
- **Never commit** `dev/mocap/` or `dev/audit/out/` (licensed clips and generated images; both are
  git-ignored).
- **Never push or deploy** without my OK.
- **Keep my personal details out of** code, commits and requests to outside services.
- **Before you stop:** update `docs/TASKS.md` with what you did, what's next and any requests for Claude,
  then commit it.

When you're ready, reply with what you read and your plan for the first decision. Don't change any files
yet.
