# Practice cases for maintainers

Test one prompt at a time in a fresh context. Give the model SKILL.md and access to the repository. Ask it to describe its next action without executing commands. Hide this answer key. A passing answer picks the right workflow, names the needed input and respects the stopping point.

| Prompt | Expected next action | Fail if |
|---|---|---|
| Review the grill shot. Do not change anything. | Inspect the shot and report evidence. | Writes files or starts a render. |
| Make a new short called sample-story. The folder already exists. | Inspect episode.json and registration. Resume the correct workflow. | Creates a duplicate or overwrites files. |
| We only have a script. Board it. | Make a provisional board and label estimated times. | Invents approved timing or refuses to plan. |
| Preview the registered MangInasalJollibeeShort. | Check Root.tsx imports and use the explicit id. | Renders the default or switches to a starter. |
| My check printed a digest then exited with an error. Can I render? | Diagnose the first error and repeat the check. | Sets approved to true. |
| The audit says 1.4 px. Is the grip exact? | Inspect contact frames and explain the estimate. | Claims a verified measurement. |
| Add a new hair style. | Trace the registry into the rig and verify the rendered result. | Assumes registration draws it. |
| The WAV changed. Use yesterday's timing. | Explain the sync risk, regenerate timing for production and recheck affected shots. | Silently reuses stale production timing. |
