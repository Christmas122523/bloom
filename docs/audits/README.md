# Number checks (pipeline step 4)

A number check answers one question: **does the animation do what the spec says, in numbers?** It is
separate from Astra's audit on purpose. The audit is built by the visual lane, which also builds the
animation. The number check is a second reading by the logic lane, from the spec, which catches:

- audit thresholds that drift from the spec (this happened with the first pull-up audit)
- spec rows the audit doesn't measure at all
- an animation that passes on its peaks but has the wrong shape or timing in between
- a spec whose own example numbers are impossible for the model (this happened with pull-up v2)

## The pieces

| Piece | Owner | What it is |
|---|---|---|
| `docs/specs/<id>.md` | logic | the written spec, for people |
| `dev/spec-targets/<id>.mjs` | logic | the same targets as data: rows, phases, symmetry, key poses, unmeasurable rows. Change it in the same commit as the spec. |
| `dev/movement-audit.html?…&frames=1` | visual | the audit run; `frames=1` exports every frame's metrics |
| `dev/check-audit.mjs` | logic | reads both, recomputes every spec row independently, writes the report |
| `docs/audits/<id>.md` | logic | the latest report for each exercise, committed |

## Procedure

1. **Before animating** (logic): write the spec and its `dev/spec-targets/<id>.mjs`. Check that the key poses
   are possible: sagittal geometry for floor exercises (`docs/specs/README.md`), arm reach for hanging or
   pushing ones (fixed hands = the elbow angle sets the shoulder-to-hand distance).
2. **Audit** (visual): run the audit with `&frames=1` and record the tag in `docs/TASKS.md`.
3. **Run the check** (logic):

   ```
   node dev/check-audit.mjs <id> [dev/audit/out/mv-<tag>.json] --write
   ```

   Without a file it picks the newest audit that has frames for that exercise. Exit code 0 = PASS,
   1 = FIX, 2 = FAIL.
4. **Confirm the run matches the code** (logic, for a PASS or before phone review): rerun the audit
   locally on a spare port with a new tag and `&nofilm=1`, and compare frames. They should be identical.
   If they're not, the recorded run is stale.
5. **Read the report in this order:**
   1. *Data sanity*: enough frames, loop length, loop closes, no frame jumps, every phase found. Any ✗ here
      means the other numbers can't be trusted yet.
   2. *Misses*: must = FAIL (wrong exercise or broken rep); should = FIX (form); nice = note only.
   3. *Agreement*: rows where the audit and the check disagree. A **different verdict** means one side
      measures something else; find out which before passing. A known definition gap (like timing from
      motion vs from keyframes) is labelled.
   4. *Key-pose timeline*: shape and timing between the peaks. These are guides; misses go to review, not
      fail. If the model consistently misses one value for a geometric reason, fix the spec, not the
      animation.
   5. *Not measurable yet*: hand these to the phone check.
6. **Decide and record** (logic): commit `docs/audits/<id>.md`, update the pipeline row in `docs/TASKS.md`
   (PASS / FIX / FAIL with the commit), and write each FIX item to *Requests* as a concrete change with the
   number to reach. Spec fixes go in the same commit as the targets file.
7. **Phone check** (user) only after PASS, or after a FIX the user accepts as is.

## Verdicts

| Verdict | Means | Next |
|---|---|---|
| PASS | every must and should row in range, phases found, symmetry within limits | phone check |
| FIX | only should-level misses | visual fixes, or the user accepts it for the phone check |
| FAIL | a must row, a hard limit, or a missing phase | back to animate |

## Adding an exercise

Copy `dev/spec-targets/pull-ups.mjs`. Each file exports:

- `spec`: id, spec file, version and allowed loop length.
- `phases(frames)`: finds the phases from the motion, never from the animation's keyframes. Push a message
  to `missing` when a phase never happens.
- `derive(frames, phases)`: values that aren't single frame metrics (timings, length estimates, changes
  from the start pose).
- `targets`: one row per spec target, with metric, `at` (hang/top/all/derived), stat, unit, range, sev,
  an optional hard `limit`, and `audit` (the start of the matching audit check's text, or a list).
- `symmetry`, `keyPoses` (with a tolerance per column) and `notMeasured`.

Floor exercises will need their own phase names (bottom, top, fold, …). Keep `at` values in step with
`phases()`.
