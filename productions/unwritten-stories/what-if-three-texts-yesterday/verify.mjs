import assert from 'node:assert/strict';
import { readFile,mkdir } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../../..');
const board=JSON.parse(await readFile(path.join(here,'board.json'),'utf8')), narration=(await readFile(path.join(here,'SCRIPT.md'),'utf8')).split('## Narration')[1].trim().replace(/\s+/g,' ');
assert.equal(board.shots.map(s=>s.text).join(' ').replace(/\s+/g,' '),narration);
assert.equal(narration.split(' ').length,board.wordCount);assert.equal(board.shots.length,board.shotCount);
assert.equal(board.shots[0].startSec,0);assert.equal(board.shots.at(-1).endSec,board.durationSec);
for(let i=0;i<board.shots.length;i++){const s=board.shots[i];assert.equal(s.id,'S'+String(i+1).padStart(3,'0'));assert.equal(s.wordRange[1]-s.wordRange[0],s.text.split(/\s+/).length);assert.ok(s.endSec>s.startSec);if(i){assert.equal(s.startSec,board.shots[i-1].endSec);assert.equal(s.wordRange[0],board.shots[i-1].wordRange[1]);}assert.equal(s.economy.after.remaining,3-s.economy.after.sent.length);}
for(const m of Object.values(board.messages))assert.equal(m.split(/\s+/).length,10);
assert.deepEqual(board.shots.filter(s=>s.economy.event).map(s=>[s.economy.event,s.economy.after.bankBalance,s.economy.after.remaining]),[['SEND_1_COLD_OPEN',12000,2],['REWIND_TO_BEFORE_SEND',40,3],['REPLAY_SEND_1_SAME_TRANSACTION',12000,2],['SEND_2',18000,1],['SEND_3_OVERRIDE_FIRST_TWO',40,0]]);
for(let i=0;i<4;i++){const d=board.cycleEndsSec[i]-(board.cycleEndsSec[i-1]??0);assert.ok(d>60&&d<120);}
console.log('Static coverage/economy confirmed:',board.wordCount,board.shotCount,board.durationSec);
if(!process.argv.includes('--browser'))process.exit(0);
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css'};
const server=createServer((req,res)=>{const uri=decodeURIComponent(req.url.split('?')[0]);const f=path.resolve(root,'.'+uri);if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');const st=createReadStream(f);st.on('error',()=>res.writeHead(404).end());st.pipe(res);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||'/tmp/chromium',env:{...process.env,...(process.env.FONTCONFIG_PATH||!existsSync('/tmp/fonts/fonts.conf')?{}:{FONTCONFIG_PATH:'/tmp/fonts',FONTCONFIG_FILE:'/tmp/fonts/fonts.conf',XDG_CACHE_HOME:'/tmp/texts-font-cache'})},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:960,height:600}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
 await page.goto('http://127.0.0.1:'+server.address().port+'/productions/unwritten-stories/what-if-three-texts-yesterday/index.html');
 await page.waitForFunction(()=>window.__episode,{timeout:45000});
 const samples=[0,1,4,11,28,32,41,56,67,68,73,74,79,88,113,117,119,124,130,134,137,140,147,149,154,157,162,163,166];
 const directory=process.env.FRAME_DIR||'/tmp/texts-qa';await mkdir(directory,{recursive:true});
 const checks=await page.evaluate(()=>window.__episode.board.shots.map(s=>{const e=window.__episode,a=s.startSec+(s.endSec-s.startSec)*.15,b=s.startSec+(s.endSec-s.startSec)*.85,r=e.inspectAt((a+b)/2),p=e.inspectAt(a),q=e.inspectAt(b);return {id:r.id,actors:r.visibleActors,delta:Math.hypot(...p.camera.pos.map((v,j)=>q.camera.pos[j]-v))};}));
 let frozen=0;
 for(let i=0;i<checks.length;i++){const s=board.shots[i],r=checks[i];assert.equal(r.id,s.id);assert.ok(r.actors>0||s.id==='S075',s.id);if(s.camera.mode==='LOCKED_EVIDENCE'){assert.ok(r.delta<1e-5,r.id);frozen++;}else assert.ok(r.delta>.01,r.id);}
 console.log('Evaluated all',checks.length,'shot camera/actor states');
 const captureIds=process.argv.includes('--all-renders')?board.shots.map((s,i)=>i):samples;
 let total=0;
 for(const index of captureIds){const s=board.shots[index],mid=(s.startSec+s.endSec)/2;await page.evaluate(t=>window.__episode.renderAt(t),mid);if(samples.includes(index))await page.locator('canvas').screenshot({path:path.join(directory,s.id+'.png')});if(++total%10===0)console.log('Rendered',total,'/',captureIds.length);}
 const checkTime=board.shots[32].startSec+.5;
 const capture=async t=>page.evaluate(t=>{window.__episode.renderAt(t);return document.querySelector('canvas').toDataURL()},t);
 const first=await capture(checkTime);await capture(board.durationSec-1);const again=await capture(checkTime);assert.equal(first,again,'reverse seek pixels');
 assert.deepEqual(errors,[]);
 await page.getByRole('button',{name:'Play',exact:true}).click();await page.waitForTimeout(160);await page.getByRole('button',{name:'Pause',exact:true}).click();
 console.log(JSON.stringify({browserShotStates:checks.length,renderedShots:total,lockedEvidence:frozen,errors,reverseSeek:true,controls:true,frames:directory}));
}finally{await browser?.close();server.close();}
