import {bundle} from "@remotion/bundler";
import {renderStill, selectComposition} from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import {performance} from "node:perf_hooks";
fs.mkdirSync("out",{recursive:true});
const dir = fs.mkdtempSync(path.resolve("out/bench-"));
const serveUrl = await bundle({entryPoint:path.resolve("src/benchmarks/episode.tsx")});
const options = {serveUrl,browserExecutable:process.env.REMOTION_BROWSER_EXECUTABLE,chromiumOptions:{gl:"swangle"}};
const composition = await selectComposition({...options,id:"StudioBenchmark"});
const results=[];
for (const frame of [24,74,154]) {
  const start=performance.now();
  let stats;
  await renderStill({...options,composition,frame,scale:.4,timeoutInMilliseconds:180000,
    output:path.join(dir,frame+".png"),imageFormat:"png",onBrowserLog:({text})=>{
      if(text.includes("FRAME_STATS:")) stats=JSON.parse(text.split("FRAME_STATS:")[1]);
    }});
  if(stats?.frame!==frame || !stats.calls) throw Error("Missing renderer telemetry");
  results.push({...stats,elapsedMs:Math.round(performance.now()-start),nodePeakRssKiB:process.resourceUsage().maxRSS});
  fs.writeFileSync(path.join(dir,"results.json"),JSON.stringify(results,null,2));
  console.log(dir,results.at(-1));
}
