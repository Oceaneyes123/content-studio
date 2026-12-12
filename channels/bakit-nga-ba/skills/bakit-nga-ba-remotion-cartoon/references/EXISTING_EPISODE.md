# Resume an episode

Run commands in channels/bakit-nga-ba/animation. Find the requested folder under src/videos. Inspect local changes first. Choose the first matching row.

| Files found | Action |
|---|---|
| episode.json with engineVersion 2 and episode.tsx | Keep the existing files. Keep existing module boundaries, including inline plans. Apply the requested edits and resume [independent workflow](NEW_EPISODE.md) at step 4. |
| A matching Composition in src/Root.tsx | Copy its exact id and trace its imports to the active plan and sets. Use the commands below. |
| Source folder only | Search for its registerRoot entry or sandbox instructions. If neither exists, report the missing registration. Avoid replacing it with a starter. |

## Registered composition example

Replace MangInasalJollibeeShort and mang-inasal-jollibee with the actual id and folder. Check the production imports in Root.tsx first. A missing file from another composition can block this bundle.

1. Edit only the requested shots. Preserve timing and adjacent cuts unless timing changes are requested.
2. Run the audit and inspect targeted stills. Replace the example frames with valid zero-based frames from your shot. The audit creates the output folder.

```sh
npm run audit:scene -- MangInasalJollibeeShort out/mang-inasal-jollibee/audit
npm run stills -- out/mang-inasal-jollibee/frame- 0,30,60 0.5 MangInasalJollibeeShort
npm run preview -- MangInasalJollibeeShort out/mang-inasal-jollibee/preview.mp4 0.5
```

3. Review the [checks](QA_GATES.md). For an authorized final export run the following command.

```sh
npm run render -- MangInasalJollibeeShort out/mang-inasal-jollibee/video.mp4
```

Check the exported video and audio. Preserve its existing mix. Use [recovery](RECOVERY.md) for missing inputs or browser errors.
