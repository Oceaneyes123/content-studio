import fs from "node:fs";
import {checkStyle} from "./check-style.mjs";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
const [, ,command,slug,environment="room",intent="discovery"] = process.argv;
if (!/^[a-z][a-z0-9-]{1,60}$/.test(slug??"")) throw Error("Provide a lowercase episode slug");
const folder=path.resolve("src/videos",slug);
const entry=path.join(folder,"episode.tsx");
const manifest=path.join(folder,"episode.json");

const run=(args)=>{
  const result=spawnSync(process.execPath,args,{stdio:"inherit"});
  if(result.status!==0) throw Error("Gate failed: "+args.join(" "));
};
if(command==="new") {
  if(!["reaction","discovery","demonstration","pursuit","comparison"].includes(intent) ||
      !["room","shop"].includes(environment)) throw Error("Choose room/shop and a coverage preset");
  fs.mkdirSync(folder);
  fs.writeFileSync(entry,`import {Composition, registerRoot} from "remotion";
import {StudioSceneComposer} from "../../engine";
import {plan} from "./PLAN";
import {buildSets} from "./sets";

function Episode() {
  return <StudioSceneComposer plan={plan} captions={[]} audioSrc="${slug}/narration.wav" buildSets={buildSets}/>;
}
registerRoot(() => <Composition id={plan.slug} component={Episode} fps={plan.fps}
  durationInFrames={Math.ceil(plan.durationSec * plan.fps)} width={1080} height={1920}/>);
`);
  fs.writeFileSync(path.join(folder,"PLAN.ts"),`import type {EpisodePlanData} from "../../engine";
import timing from "./approved-timing.json";

// Opening brief: ${environment}, ${intent}. Board the action, evidence and camera arrival first.
export const plan: EpisodePlanData = {
  slug: "${slug}", durationSec: timing.duration_seconds, fps: 30,
  shots: [],
  actors: [],
};
`);
  fs.writeFileSync(path.join(folder,"sets.ts"),`import type {StageSetHandle} from "../../engine";

export function buildSets(): StageSetHandle[] {
  // Author distinct locations and prop contacts for the approved board.
  return [];
}
`);
  fs.writeFileSync(manifest,JSON.stringify({slug,engineVersion:2,environment,intent,approved:false},null,2)+"\n");
  console.log("Created",folder);
} else if (["style","check","review","render"].includes(command)) {
  const spec=JSON.parse(fs.readFileSync(manifest,"utf8"));
  if(spec.slug!==slug || spec.engineVersion!==2) throw Error("Review episode version before migration");
  checkStyle(folder,spec);
  if(command==="style") process.exit(0);
  const wav=path.join("public",slug,"narration.wav");
  const timing=path.resolve("../../../productions/bakit-nga-ba",spec.productionFolder ?? slug,spec.timingFile ?? "timing.json");
  const missing=[entry,wav,timing].filter(file=>!fs.existsSync(file)||!fs.statSync(file).size);
  if(missing.length) throw Error("Required inputs missing: "+missing.join(", "));
  const duration_seconds=JSON.parse(fs.readFileSync(timing,"utf8")).duration_seconds;
  if(!Number.isFinite(duration_seconds)||duration_seconds<=0) throw Error("Invalid duration_seconds");
  const probe=spawnSync("ffprobe",["-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",wav],{encoding:"utf8"});
  if(probe.status!==0 || !Number.isFinite(Number(probe.stdout)) ||
      Math.abs(Number(probe.stdout)-duration_seconds)>1/30) throw Error("Check ffprobe and narration duration against timing");
  const digest=createHash("sha256");
  const sources = fs.readdirSync(folder,{recursive:true}).sort()
    .filter(name=>/\.(tsx?|jsx?|json)$/.test(name) && !["episode.json","approved-timing.json"].includes(name));
  for(const file of [...sources.map(name=>path.join(folder,name)),timing,wav]){
    digest.update(path.relative(".",file).replaceAll("\\","/"));
    digest.update(createHash("sha256").update(fs.readFileSync(file)).digest());
  }
  const hash=digest.digest("hex");
  console.log("Review input digest",hash);
  const generated=path.join(folder,"approved-timing.json");
  fs.writeFileSync(generated,JSON.stringify({duration_seconds}));
  run(["node_modules/typescript/bin/tsc","--strict","--noEmit","--resolveJsonModule","--jsx","react-jsx","--module","preserve","--target","es2020","--skipLibCheck",entry]);
  run(["scripts/check-camera.mjs"]);
  process.env.EPISODE_ENTRY=entry;
  run(["scripts/scene_audit.mjs",slug,"out/"+slug+"/audit"]);
  const out = path.join("out",slug);
  const metadata = path.join(out,"audit","shots.json");
  const reviewed = path.join(out,"review-digest.txt");
  function analyze(video,dir) {
    const result = spawnSync("python",["scripts/short_qa.py",path.join(out,video),path.join(out,dir),metadata],{stdio:"inherit"});
    if(result.status !== 0) throw Error("Video QA failed. Inspect "+dir+"/report.md and resolve before delivery.");
  }
  if(command==="review"){
    fs.rmSync(reviewed,{force:true});
    run(["scripts/render.mjs",slug,path.join(out,"preview.mp4"),"--preview"]);
    analyze("preview.mp4","preview-qa");
    fs.writeFileSync(reviewed,hash);
  }
  if(command==="render"){
    if(!fs.existsSync(reviewed) || fs.readFileSync(reviewed,"utf8")!==hash)
      throw Error("Run episode:review for the current inputs before export");
    if(spec.approved!==true || spec.inputDigest!==hash) throw Error("Approve this inputDigest in episode.json after reviewing audit");
    run(["scripts/render.mjs",slug,"out/"+slug+"/video.mp4"]);
    analyze("video.mp4","qa");
  }
} else throw Error("Use new, style, check, review or render");
