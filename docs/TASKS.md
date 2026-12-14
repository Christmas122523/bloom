# Bloom task board

Both assistants read this at the start of a session and update it before stopping. Newest notes on top.
Keep entries short; details go in commits and docs.

## Now

| Lane | Task | Status |
|---|---|---|
| visual (Astra) | **Muscle figure look.** Prototype in `js/anim3d/anatomy.js` works (separate muscles, glow, pull-up) but looks crude: painted clothes with hard edges, pale stripy abs, lats as one slab, sausage-like shoulders/arms, pinched face when the head tilts. Decide: keep sculpting it, or rig an artist-made female muscle model (separate muscle meshes) via Mixamo onto the `Bip01` skeleton. Pull-ups first. | open |
| movement (Claude) | **Written coaching specs + new audit checks**, starting with the forward fold: detailed description → checks for symmetry, natural elbows/gravity, target-muscle stretch/load, common mistakes; blind reviewer pass on filmstrips. Then fix the fold (arms/elbows still wrong). | open |

## Next

- movement: apply the written-spec audit to the glute bridge, then all 89 exercises (cards first, then run).
- visual: once a figure is chosen, check it against the audit on pull-ups, fold and bridge (PASS must stay PASS).
- both: decide per exercise whether motion comes from keyframes, Mixamo or video (the audit decides).

## Requests between lanes

_(Write here when you need the other lane to change one of its files.)_

## Done

- 2026-12-13 · movement · Movement audit built and validated (fold and bridge FAIL→PASS); video-to-motion
  pilot; glute bridge keyframes repaired; anatomy figure prototype. Commit `614b7bc` (local, not pushed).
