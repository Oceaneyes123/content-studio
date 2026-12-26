# Published-cut scene review

Only explicitly verified final published cuts may be uploaded and confirmed. Timing must match the linked public video within one second for representation; no scaling is performed. Titles and durations do not establish identity. Reviewing or replacing a map may delete local notes. Cache expiry, authorization loss, disconnect, relinking, and changed video metadata invalidate the affected map.

The version 1 manifest requires production and video IDs, a revision, `timingBasis: "published-cut"`, duration, timing and camera source revisions, and ordered, uniquely identified non-overlapping shots. Shots supply scene ID, start and end, optional spoken text, and camera recipe, reason, and set. Half-open sample intervals represent source measurements approximately; the inspector shows source dates and watch ratios without interpreting causation. Manual cut boundaries select the incoming shot. Editorial notes remain local and retain their source dates.

## Unwritten Stories converter

Run `node channels/unwritten-stories/scripts/export-review-timeline.mjs final-timing.json camera-audit.json productions/unwritten-stories/new-manifest.json`. The output must be a new file under ignored `productions/`. The timing JSON must include schema version 1, published-cut timing basis, IDs, cut revision, duration, source revisions, `stages: [{id,start,end}]` and `shots: [{id,sceneId,stageId,start,end,text?}]`. The camera audit requires schema version 1, matching `cutRevision`, `timingRevision`, `cameraRevision` and duration, `observed: [{shot,stageId,t,recipe,set?}]` at each shot midpoint, and `coverage: [{shot,recipe,reason?}]`. All shot IDs and observations must match; every shot must fit its stage. The converter cannot prove publication: verify the actual cut before confirming.

The Funeral estimated timing is about 371.647 seconds and its camera audit corresponds to that estimate; the newer narration-aligned cut is about 386.824 seconds. Neither is evidence of publication, and estimates must not be relabeled as a published cut.

## Required pilot

Choose an actually published linked production and independently verify its exact final timing, camera observations and revisions against playback. Confirm the full manifest in Publishing; compare boundary and gap timestamps, source dates, note persistence and invalidation. This pilot remains outstanding.
