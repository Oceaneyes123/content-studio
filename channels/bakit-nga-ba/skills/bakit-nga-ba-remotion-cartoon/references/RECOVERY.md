# When a step fails

Read the first meaningful error. Fix its cause, repeat that step and record the outcome. Keep unrelated work intact.

| Symptom | Next action |
|---|---|
| Missing package.json or npm script | Confirm the current directory is channels/bakit-nga-ba/animation. Inspect package.json. |
| EEXIST during creation | Inspect the existing folder. Resume it if it belongs to this request. Never overwrite it. |
| Missing timing.json, WAV or captions | Locate the approved episode assets and check paths. List exact missing files. Keep any mock data outside production. |
| Timing differs from narration by more than one frame | Check the master version with ffprobe. Realign the approved WAV. Do not pad audio or edit the duration to pass. |
| An unrelated episode blocks Root.tsx | Keep existing registrations. Use the requested independent entry if present. For engine checks use npm run test:camera and npm run benchmark. Report the blocked episode separately. |
| Chromium or WebGL fails | Check the browser executable. For episode:check and episode:render on headless Linux set REMOTION_BROWSER_EXECUTABLE to the installed Chromium path and REMOTION_GL to swangle. For direct Remotion CLI use --browser-executable and --gl=swangle. |
| Printed digest followed by an error | Preflight failed. Read the error and rerun after fixing it. |
| Missing or changed approval | Review the current preview. Preserve the prior decision. Obtain authorization for the changed version before updating the approval record. |
| Character or prop looks wrong although audit passed | Inspect the actual frame. Use the [engine limits](CAPABILITIES.md) to choose a supported alternative. |
| No playback or listening tool | Report exactly which stills or metadata were checked. Leave playback or listening pending. |
