# Working on Bloom — rules for every AI assistant

Bloom is a personal workout PWA (vanilla ES modules, no build step, three.js in `vendor/three`), deployed to
GitHub Pages from `main` (see README). Two assistants work on it in separate lanes. Read this file and
`docs/TASKS.md` before starting; update `docs/TASKS.md` before you stop.

## Lanes

| Lane | Owner | Owns (edits freely) |
|---|---|---|
| **Animation, models & visuals** | Astra | everything that draws or moves the figure: `js/anim/` (keyframes, poses, body map), `js/anim3d/` (3D figure, muscle figure, retargeting), `models/`, the movement audit and its cards (`dev/movement-audit.*`, `dev/movement-cards.js`, `dev/audit*`), motion capture (`dev/mocap*`, `dev/video-mocap.html`, `dev/colab/`), visual dev pages, `css/` |
| **Knowledge & app logic** | Claude Code | exercise knowledge and data (`js/data/` — exercises, cues, mistakes, muscles, workout content), workout building and app behaviour (`js/engine/`, `js/views/`, `js/app.js`, `js/store.js`, `js/backup.js`, `js/ui.js`, `js/pwa.js`, `sw.js`), written exercise specs (`docs/specs/`), data checks (`dev/check-*.mjs`), spec targets as data (`dev/spec-targets/`), number checks of audit results against specs (step 4 below, reports in `docs/audits/`) |
| **Shared, coordinate first** | both | `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `index.html`, `manifest.webmanifest` |

Claude Code does **no** animation, model or visual work. Where knowledge meets animation, Claude writes the
facts (how an exercise is done, which muscles work, what it must look like, measurable targets) in
`docs/specs/` and `js/data/`; Astra turns them into animation and audit checks.

## How we work: one exercise at a time

The user picks the next exercise and is the only one who ships. Each exercise moves along this line, and
its row in `docs/TASKS.md` → *Pipeline* shows where it is:

1. **Spec** (Claude): `docs/specs/<id>.md` — form, phases, timing, muscles, measurable targets.
2. **Animate** (Astra): model, motion and audit cards built from the spec.
3. **Audit** (Astra): run `dev/movement-audit.html` **with `&frames=1`** and record the tag in TASKS.md.
4. **Number check** (Claude): `node dev/check-audit.mjs <id> --write` recomputes every spec row from the
   exported frames against `dev/spec-targets/<id>.mjs` and saves `docs/audits/<id>.md`. Claude writes
   PASS / FIX / FAIL plus what to change into TASKS.md. Procedure: `docs/audits/README.md`. Claude only reads
   numbers; it does not look at or change visuals.
5. **Phone check** (user): looks on the iPhone and marks it done, or sends it back.

Claude stays one or two exercises ahead of Astra with specs — no bulk spec writing. The rest of Claude's
time goes to app features that don't depend on the figure (see *App backlog* in TASKS.md).

The user carries news between the two assistants (they can't talk directly), so write handoffs in
TASKS.md clearly enough to stand on their own.

## Models

The figure model is made with MakeHuman. Record each committed model's source and licence in
`models/README.md` before it goes in the public repo.

Editing outside your lane: leave a note in `docs/TASKS.md` → *Requests* and let the owner do it. Never
reformat or "tidy" a file you don't own.

## The contract between the lanes

- **Skeleton.** Every figure runs on the Rocketbox `Bip01_*` skeleton driven by `Rig`. A new body or model
  must keep that skeleton (or map to it) so every exercise animation keeps working.
- **Figure API.** `createFigure3D(el, exId, opts)` keeps its public methods (`ready, play, pause, seek,
  setMuscles, setShowMuscles, setSpeed, duration, destroy`) and `_f.rig` for the audit. Visual styles are
  options (`opts.style`), not forks.
- **Muscle groups.** Highlighting uses the 16 names in `MUSCLES` (figure3d.js); exercises list them in
  `primary` / `secondary`. Add a name only by agreement.
- **The movement audit is the shared quality gate.** Any change to a figure, a model, a retarget or a
  keyframe is re-checked with `dev/movement-audit.html` (procedure: `docs/phase2/AUDIT-PROCEDURE.md`). A
  change that turns an exercise from PASS to FIX/FAIL is not done. Visual changes also get a filmstrip
  look (the audit saves them to `dev/audit/out/`).

## Every session

1. Start with `git status` and `git log --oneline -5` (see what the other lane committed since you last
   worked), then read `docs/TASKS.md`. If `git status` shows the other lane's uncommitted edits, don't touch
   or commit them — ask the user.
2. Work in small steps. Commit after each finished piece with a clear message saying which lane it is
   (`[logic] …` for Claude, `[visual] …` for Astra). Commit only your own lane's files unless agreed.
3. Before stopping: update `docs/TASKS.md` (what you did, what's next, anything for the other lane),
   commit it.

## Never

- Push to GitHub or deploy without the user's explicit OK (a push to `main` deploys to her phone).
- Commit anything in `dev/mocap/` or `dev/audit/out/` (licensed clips: Mixamo, GVHMR output, an
  Instagram reference video; and generated images). Both are git-ignored — keep it that way.
- Put the user's personal details (name, email) in code, commits or requests to outside services.
  Commits use the repo-local GitHub no-reply email.
- Copy another creator's look, characters or footage; references are for ideas only.

## Running it

`python dev/serve.py` (port 8642; also saves audit images via POST `/__save/<name>`). Useful pages:
`/` app · `/dev/movement-audit.html?items=…` audit · `/dev/before-after.html` · `/dev/anatomy.html?ex=pull-ups`
muscle figure (`&big=1&still=1` adds close-up helpers `__look` / `__shot`).
