#!/usr/bin/env node
/**
 * Gate 3–5 Headless Scene Audit & Turnaround Sheet Generator (`scene_audit.mjs`):
 * Usage:
 *   PUBLIC_DIR=shorts/<nn-slug>/public node scripts/scene_audit.mjs <CompId> <outDir>
 *
 * Outputs:
 *   1. <outDir>/turnaround_sheet.jpg (Gate 3 character turnaround sheet with front, profile, rear, and expressive poses)
 *   2. <outDir>/scene_audit.json     (Gate 4 & 5: draw calls/set, raycast face occlusions,
 *                                     PropSocket IK errors, spectator gaze, 30°/180° continuity lint)
 */
import fs from "node:fs";
import path from "node:path";

const tmpDir = path.resolve(process.env.REMOTION_TMP || ".remotion-tmp");
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = process.env.TMP = tmpDir;

import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [compId, outDir = "out/audit"] = process.argv.slice(2);
if (!compId) {
  console.error("Usage: node scripts/scene_audit.mjs <CompId> [outDir]");
  process.exit(2);
}

fs.mkdirSync(outDir, { recursive: true });

const windowsChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || (fs.existsSync(windowsChrome) ? windowsChrome : undefined);
const chromiumOptions = { gl: process.env.REMOTION_GL || "angle" };
const publicDir = path.resolve(process.env.PUBLIC_DIR || "public");

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.EPISODE_ENTRY || "src/index.ts"),
  publicDir,
});

// Gate 3: Render Turnaround Contact Sheet
const turnaroundComp = await selectComposition({
  serveUrl,
  id: compId,
  inputProps: { auditMode: "turnaround" },
  browserExecutable,
  chromiumOptions,
});

const turnaroundPath = path.join(outDir, "turnaround_sheet.jpg");
await renderStill({
  composition: turnaroundComp,
  serveUrl,
  frame: 0,
  output: turnaroundPath,
  imageFormat: "jpeg",
  jpegQuality: 90,
  scale: 1,
  inputProps: { auditMode: "turnaround" },
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
});
console.log("Gate 3 Turnaround Sheet:", turnaroundPath);

// Gate 4 & 5: Run Headless 3D Scene Audit
let capturedReport = null;
const auditComp = await selectComposition({
  serveUrl,
  id: compId,
  inputProps: { auditMode: "audit" },
  browserExecutable,
  chromiumOptions,
});

await renderStill({
  composition: auditComp,
  serveUrl,
  frame: 0,
  output: path.join(outDir, "_audit_probe_f0.jpg"),
  imageFormat: "jpeg",
  jpegQuality: 70,
  scale: 0.5,
  inputProps: { auditMode: "audit" },
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
  onBrowserLog: (l) => {
    const idx = l.text.indexOf("SCENE_AUDIT_JSON:");
    if (idx !== -1) {
      try {
        capturedReport = JSON.parse(l.text.slice(idx + "SCENE_AUDIT_JSON:".length));
      } catch (err) {
        console.error("Failed to parse SCENE_AUDIT_JSON:", err);
      }
    } else if (l.type === "error") {
      console.error("[browser error]", l.text.slice(0, 300));
    }
  },
});

if (!capturedReport) {
  console.error("[FAIL] Did not receive SCENE_AUDIT_JSON from composition. Does it use StudioSceneComposer?");
  process.exit(1);
}

const reportPath = path.join(outDir, "scene_audit.json");
fs.writeFileSync(reportPath, JSON.stringify(capturedReport, null, 2));

console.log(`=== SCENE AUDIT: ${compId} (${capturedReport.slug}) ===`);
console.log("Batched mesh estimates by set:", JSON.stringify(capturedReport.drawCallsBySet));
console.log(
  `Cast (${capturedReport.castSummary.length}):`,
  capturedReport.castSummary.map((c) => `${c.id}[${c.build}/${c.hair}/${c.top}]`).join(", ")
);
console.log(
  `Face occlusions: ${capturedReport.faceOcclusions.length} | PropSocket checks: ${capturedReport.propSocketChecks.length} | Crowd gaze checks: ${capturedReport.spectatorGazeChecks.length}`
);

for (const w of capturedReport.warnings ?? []) {
  console.log(`  [WARN] ${w}`);
}
for (const e of capturedReport.errors ?? []) {
  console.error(`  [FAIL] ${e}`);
}

if ((capturedReport.errors ?? []).length > 0) {
  process.exit(1);
}
if (!capturedReport.shots?.length) throw Error("Missing shot metadata");
fs.writeFileSync(path.join(outDir,"shots.json"),JSON.stringify({shots:capturedReport.shots},null,2));
console.log(`  [PASS] Scene audit complete -> ${reportPath}`);
