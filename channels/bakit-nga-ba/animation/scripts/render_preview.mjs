import fs from "node:fs";
const tmpDir = path.resolve(process.env.REMOTION_TMP || ".remotion-tmp");
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = process.env.TMP = tmpDir;

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";

const [compId = "FoodHolesShort", outPath = "out/food-holes/preview.mp4", scaleArg = "0.5"] = process.argv.slice(2);
const scale = Number(scaleArg);
const windowsChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || (fs.existsSync(windowsChrome) ? windowsChrome : undefined);
const chromiumOptions = { gl: "angle" };
console.log("Preview target dims:", Math.round(1080 * scale), "x", Math.round(1920 * scale));

const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
  onProgress: (p) => { if (p % 25 === 0) console.log("Bundle", p + "%"); },
});

const composition = await selectComposition({
  serveUrl,
  id: compId,
  browserExecutable,
  chromiumOptions,
});

fs.mkdirSync(path.dirname(outPath), { recursive: true });
let lastPct = -1;
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 20,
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
console.log("Rendered preview", outPath);
