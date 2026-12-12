import fs from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
const [, ,command,slug,environment="room",intent="discovery"] = process.argv;
if (!/^[a-z][a-z0-9-]{1,60}$/.test(slug??"")) throw Error("Provide a lowercase episode slug");
const folder=path.resolve("src/videos",slug);
const entry=path.join(folder,"episode.tsx");
const manifest=path.join(folder,"episode.json");
const input=path.resolve("../../../productions/bakit-nga-ba",slug);
const run=(args)=>{
  const result=spawnSync(process.execPath,args,{stdio:"inherit"});
  if(result.status!==0) throw Error("Gate failed: "+args.join(" "));
};
if(command==="new") {
  const emotions = new Map([["reaction","disbelief"],["discovery","curiosity"],["demonstration","concentration"],
    ["pursuit","excitement"],["comparison","confusion"]]);
  if(!emotions.has(intent)||!["room","shop"].includes(environment)) throw Error("Choose room/shop and a coverage preset");
  const source=fs.readFileSync("src/benchmarks/episode.tsx","utf8")
    .replace('"../engine"','"../../engine"').replace('"StudioBenchmark"',JSON.stringify(slug))
    .replace("benchmark:true","benchmark:false").replace('coverage:"reaction"', 'coverage:"'+intent+'"')
    .replace('emotion:"curiosity"','emotion:"'+emotions.get(intent)+'"')
    .replace("hasBackWindow:true","hasBackWindow:true,floorStyle:"+JSON.stringify(environment==="shop"?"checker":"wood"))
    .replace("const durationSec = 6;",'import timing from "./approved-timing.json";\nconst durationSec = timing.duration_seconds;')
    .replace("captions={[]}","captions={[]} audioSrc="+JSON.stringify(slug+"/narration.wav"));
  fs.mkdirSync(folder);
  fs.writeFileSync(entry,source);
  fs.writeFileSync(manifest,JSON.stringify({slug,engineVersion:2,environment,intent,approved:false},null,2)+"\n");
  console.log("Created",folder);
} else if (command==="check" || command==="render") {
  const spec=JSON.parse(fs.readFileSync(manifest,"utf8"));
  if(spec.slug!==slug || spec.engineVersion!==2) throw Error("Review episode version before migration");
  const wav=path.join("public",slug,"narration.wav");
  const timing=path.join(input,"timing.json");
  const missing=[entry,wav,timing].filter(file=>!fs.existsSync(file)||!fs.statSync(file).size);
  if(missing.length) throw Error("Required inputs missing: "+missing.join(", "));
  const duration_seconds=JSON.parse(fs.readFileSync(timing,"utf8")).duration_seconds;
  if(!Number.isFinite(duration_seconds)||duration_seconds<=0) throw Error("Invalid duration_seconds");
  const probe=spawnSync("ffprobe",["-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",wav],{encoding:"utf8"});
  if(probe.status!==0 || !Number.isFinite(Number(probe.stdout)) ||
      Math.abs(Number(probe.stdout)-duration_seconds)>1/30) throw Error("Check ffprobe and narration duration against timing");
  const digest=createHash("sha256");
  for(const file of [entry,timing,wav]) digest.update(fs.readFileSync(file));
  const hash=digest.digest("hex");
  console.log("Review input digest",hash);
  const generated=path.join(folder,"approved-timing.json");
  fs.writeFileSync(generated,JSON.stringify({duration_seconds}));
  run(["node_modules/typescript/bin/tsc","--strict","--noEmit","--resolveJsonModule","--jsx","react-jsx","--module","preserve","--target","es2020","--skipLibCheck",entry]);
  run(["scripts/check-camera.mjs"]);
  process.env.EPISODE_ENTRY=entry;
  run(["scripts/scene_audit.mjs",slug,"out/"+slug+"/audit"]);
  if(command==="render"){
    if(spec.approved!==true || spec.inputDigest!==hash) throw Error("Approve this inputDigest in episode.json after reviewing audit");
    run(["scripts/render.mjs",slug,"out/"+slug+"/video.mp4"]);
  }
} else throw Error("Use new, check or render");
