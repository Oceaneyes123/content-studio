import http from "node:http";import fs from "node:fs";import path from "node:path";import {spawn} from "node:child_process";import {fileURLToPath} from "node:url";
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,"../../..");const timing=JSON.parse(fs.readFileSync(path.join(dir,"timing.estimated.json"),"utf8"));const fps=Number(process.env.FPS||12),frames=Math.ceil(timing.duration*fps);const profile=path.join(dir,".chromium-profile");
const srv=http.createServer((req,res)=>{let p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+"/")){res.writeHead(403).end();return;}fs.readFile(p,(e,b)=>{if(e){res.writeHead(404).end();return;}const ext=path.extname(p);res.writeHead(200,{"Content-Type":{".html":"text/html",".js":"text/javascript",".json":"application/json",".mjs":"text/javascript"}[ext]||"application/octet-stream","Content-Length":b.length});res.end(b);});});
await new Promise(r=>srv.listen(0,"127.0.0.1",r));const port=srv.address().port;
const url="http://127.0.0.1:"+port+"/"+path.relative(root,path.join(dir,"index.html"))+"?render";
const c=spawn(process.env.CHROMIUM_BIN||"chromium",["--headless=new","--no-sandbox","--disable-dev-shm-usage","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--disable-background-networking","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+profile,"--window-size=640,360","about:blank"],{stdio:["ignore","ignore","pipe"]});
let debug="";const ep=await new Promise((resolve,reject)=>{c.stderr.on("data",b=>{debug+=b;const m=debug.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/);if(m)resolve(m[1]);});c.on("error",reject);setTimeout(()=>reject(new Error(debug)),20000).unref();});let p=Number(new URL(ep).port);const pages=await(await fetch("http://127.0.0.1:"+p+"/json/list")).json();const ws=new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let id=0,wait=new Map();ws.onmessage=e=>{const a=JSON.parse(e.data);if(a.id&&wait.has(a.id)){let {resolve,reject}=wait.get(a.id);wait.delete(a.id);if(a.error)reject(new Error(JSON.stringify(a.error)));else resolve(a.result);}if(a.method==="Runtime.exceptionThrown")console.error("PAGE ERROR",JSON.stringify(a.params.exceptionDetails));};function cdp(method,params={}){return new Promise((resolve,reject)=>{let n=++id;wait.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});}async function evaluate(expression){const r=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
const delay=m=>new Promise(r=>setTimeout(r,m));let ff=null;try{await cdp("Runtime.enable");await cdp("Page.navigate",{url});let ready=false;for(let k=0;k<180;k++){if(await evaluate("!!window.episode")){ready=true;break;}await delay(250);}if(!ready)throw Error("episode startup timeout");console.log("Ready",await evaluate("({duration:episode.duration,shots:episode.shotCount})"));
const sampleTimes=[0,4,9,18,31,72,92,120,155,165,180,188,220,273,300,320,329,350,370];fs.mkdirSync(path.join(dir,"samples"),{recursive:true});for(let t of sampleTimes){const a=await evaluate("episode.sample("+t+")");fs.writeFileSync(path.join(dir,"samples",Math.round(t)+".jpg"),Buffer.from(a.jpg,"base64"));console.log("sample",t,a.shot,a.stage,a.insert);}
if(process.argv.includes("--samples-only")){
const captionQA=await evaluate("episode.captionQA()");console.log("CAPTION QA",JSON.stringify(captionQA));if(captionQA.failed.length)throw Error("caption geometry or text mismatch");
const mids=timing.shots.map(s=>(s.start+s.end)/2);
let observed=await evaluate("("+JSON.stringify(mids)+").map(t=>episode.seek(t).shot)");
if(JSON.stringify(observed)!==JSON.stringify(timing.shots.map(s=>s.id)))throw Error("shot coverage mismatch");
if(process.argv.includes("--audit")){
const folder=path.join(dir,"audit-midpoints");fs.mkdirSync(folder,{recursive:true});let report=[];for(let i=0;i<mids.length;i++){let a=await evaluate("episode.sample("+mids[i]+")");fs.writeFileSync(path.join(folder,String(i+1).padStart(3,"0")+".jpg"),Buffer.from(a.jpg,"base64"));delete a.jpg;report.push(a);}const coverage=await evaluate("episode.coverage");fs.writeFileSync(path.join(dir,"shot-design-audit.json"),JSON.stringify({coverage,observed:report},null,2));if(coverage.length!==84)throw Error("coverage plan incomplete");}
if(process.argv.includes("--audit")&&await evaluate("!!episode.actingIntent")){
 const ids=[1,2,3,4,5,6,11,16,18,25,26,30,32,38,39,42,46,48,52,54,60,64,67,69,70,73,74,76,77,78,84];const folder=path.join(dir,"acting-contacts");fs.mkdirSync(folder,{recursive:true});let contactReport=[];for(const n of ids){const s=timing.shots[n-1];for(const f of [.20,.50,.80]){const t=s.start+(s.end-s.start)*f;let a=await evaluate("episode.sample("+t+")");if(f!==.50)fs.writeFileSync(path.join(folder,String(n).padStart(3,"0")+"-"+f+".jpg"),Buffer.from(a.jpg,"base64"));delete a.jpg;contactReport.push(a);}}
 const intents=await evaluate("episode.actingIntent");if(intents.length!==84)throw Error("all-shot action plan incomplete");fs.writeFileSync(path.join(dir,"acting-contact-report.json"),JSON.stringify({intentCount:intents.length,samples:contactReport},null,2));
 console.log("ACTING QA",JSON.stringify({intents:intents.length,probes:contactReport.length,contacts:contactReport.flatMap(x=>x.contacts).length,closePairs:contactReport.flatMap(x=>x.closePairs).length}));
}
if(process.argv.includes("--audit")&&await evaluate("!!episode.cameraProbe")){
 const sections=timing.shots.map(s=>({id:s.id,times:[.2,.5,.8].map(f=>s.start+(s.end-s.start)*f)}));
 let coarse=await evaluate("("+JSON.stringify(sections)+").map(s=>({id:s.id,probes:s.times.map(t=>episode.cameraProbe(t))}))");
 const fineIds=[1,2,11,25,42,73,84];
 let fine=[];for(const n of fineIds){const s=timing.shots[n-1],begin=s.start+(s.end-s.start)*.3;const count=Math.min(25,Math.floor((s.end-begin)*24));const times=Array.from({length:count},(_,i)=>begin+i/24);fine.push({id:s.id,probes:await evaluate("("+JSON.stringify(times)+").map(t=>episode.cameraProbe(t))")});}
 const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])); const step=a=>a.slice(1).map((y,i)=>d(y.offset,a[i].offset));
 const all=coarse.flatMap(x=>step(x.probes)),fsteps=fine.flatMap(x=>step(x.probes));
 const min=Math.min(...all),fmin=Math.min(...fsteps),fmax=Math.max(...fsteps);
 const wrong=coarse.filter(s=>s.probes.some(p=>p.shot!==s.id||!(p.strength>0)||!p.offset.every(Number.isFinite)));
 if(wrong.length||min<=1e-8||fmin<=1e-8||fmax>.005)throw Error("handheld continuity/strength check failed: "+JSON.stringify({min,fmin,fmax,wrong}));
 fs.writeFileSync(path.join(dir,"camera-handheld-audit.json"),JSON.stringify({coarse,fine,coarseMinOffsetDelta:min,fineMinOffsetDelta:fmin,fineMaxOffsetDelta:fmax},null,2));
 console.log("HANDHELD QA",JSON.stringify({allShots:coarse.length,allProbes:coarse.length*3,fineShots:fine.length,fineProbes:fine.reduce((n,x)=>n+x.probes.length,0),coarseMinOffsetDelta:min,fineMinOffsetDelta:fmin,fineMaxOffsetDelta:fmax,maxStrength:Math.max(...coarse.flatMap(x=>x.probes.map(p=>p.strength))),minStrength:Math.min(...coarse.flatMap(x=>x.probes.map(p=>p.strength)))}));
}
const pre=await evaluate("episode.sample(92).jpg");
await evaluate("episode.seek(350)");
const back=await evaluate("episode.sample(92).jpg");
if(pre!==back)throw Error("reverse seek non-deterministic");
const motion=await evaluate("episode.frames([0.5,1.4,3.5,4.4])");
if(new Set(motion).size!==4)throw Error("identical frames at motion probe");
console.log("PASS all",observed.length,"shot midpoints, reverse seek byte identity, 4 distinct opening motion frames; estimated duration",timing.duration);process.exitCode=0;
}else{let out=path.join(dir,"01-own-funeral-silent-review.mp4");ff=spawn("ffmpeg",["-hide_banner","-loglevel","error","-y","-f","image2pipe","-framerate",String(fps),"-codec:v","mjpeg","-i","pipe:0","-an","-c:v","libx264","-threads","3","-preset","fast","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart",out],{stdio:["pipe","inherit","inherit"]});let done=new Promise((r,j)=>ff.on("exit",code=>code===0?r():j(new Error("ffmpeg "+code))));for(let i=0;i<frames;i+=6){let ts=Array.from({length:Math.min(6,frames-i)},(_,k)=>(i+k)/fps);let result=await evaluate("episode.frames("+JSON.stringify(ts)+")");for(const jpg of result)if(!ff.stdin.write(Buffer.from(jpg,"base64")))await new Promise(r=>ff.stdin.once("drain",r));if(i%120===0)console.log("frame",i,"/",frames,"seconds",i/fps);}ff.stdin.end();await done;console.log("DONE",out);}
}finally{ws.close();c.kill("SIGTERM");srv.close();}
