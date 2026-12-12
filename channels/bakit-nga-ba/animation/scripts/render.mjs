import fs from "node:fs";
const tmpDir = path.resolve(process.env.REMOTION_TMP || ".remotion-tmp");
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = process.env.TMP = tmpDir;

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";

const windowsChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || (fs.existsSync(windowsChrome) ? windowsChrome : undefined);
const chromiumOptions = { gl: process.env.REMOTION_GL || "angle" };
const scale = process.argv[4] === "--preview" ? 0.5 : 4 / 3;
console.log("Target dims:", 1080 * scale, 1920 * scale);

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.EPISODE_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
  onProgress: (p) => { if (p % 25 === 0) console.log("Bundle", p + "%"); },
});

const [compId = "FoodHolesShort", outPath = "out/food-holes/video.mp4"] = process.argv.slice(2);

const composition = await selectComposition({
  serveUrl,
  id: compId,
  browserExecutable,
  chromiumOptions,
});

let lastPct = -1;
fs.mkdirSync(path.dirname(outPath), { recursive: true });
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 16,
  scale,
  outputLocation: outPath,
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
  onProgress: ({ progress, renderedFrames, encodedFrames }) => {
    const pct = Math.floor(progress * 20) * 5;
    if (pct !== lastPct) {
      lastPct = pct;
      console.log(`Progress ${pct}% (rendered ${renderedFrames}, encoded ${encodedFrames})`);
    }
  },
});
console.log("Rendered", outPath);
