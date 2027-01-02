const {chromium}=require('../../../dashboard/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const root=path.resolve(__dirname,'../../..');const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');const p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}const b=fs.readFileSync(p);res.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});res.end(b);}catch(e){res.writeHead(404);res.end(String(e));}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:640,height:400}});const errs=[];
 page.on('pageerror',e=>{errs.push(e.message);console.error('PAGEERROR',e.message);});
 page.on('console',m=>{if(m.type()==='error')console.error('CONSOLE ERROR',m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/productions/unwritten-stories/what-if-sell-your-memories/index.html?quality=test',{waitUntil:'load',timeout:60000});
 await page.waitForFunction(()=>!!window.episode,{timeout:120000});
 console.log('loaded',await page.evaluate(()=>({duration:episode.duration,shots:episode.timing.length})));
 const sampled=await page.evaluate(()=>{const e=episode;const results=[],fails=[];
 for(const s of e.timing){const mid=(s.startSec+s.endSec)/2;try{const b=e.seek(mid,{draw:false}),a=e.seek(s.startSec+(s.endSec-s.startSec)*.1,{draw:false}),c=e.seek(s.startSec+(s.endSec-s.startSec)*.9,{draw:false}),again=e.seek(mid,{draw:false});
 const d=Math.hypot(...a.position.map((x,i)=>x-c.position[i]));if(b.id!==s.id||JSON.stringify(b.position)!==JSON.stringify(again.position)||b.visible.length===0&&s.id!=='S186'||!b.position.every(Number.isFinite))fails.push(s.id+':invalid');if(s.camera.mode==='LOCKED_EVIDENCE'&&d>1e-6)fails.push(s.id+':locked drift '+d);if(s.camera.mode!=='LOCKED_EVIDENCE'&&d<1e-5)fails.push(s.id+':no move');results.push({id:s.id,delta:d,mode:s.camera.mode,focus:b.focus,visible:b.visible,bank:b.bank,remaining:b.remaining});}catch(err){fails.push(s.id+':'+err.message);}}
 return {fails,results};});
 console.log('all camera samples',sampled.results.length,'failures',sampled.fails);assert.equal(sampled.results.length,188);assert.deepEqual(sampled.fails,[]);
 const ids=['S001','S002','S003','S004','S005','S006','S019','S020','S023','S033','S041','S054','S059','S065','S072','S087','S091','S095','S101','S105','S112','S123','S124','S127','S132','S143','S152','S164','S168','S173','S184','S188'];
 if(process.env.SCREENSHOT_DIR)fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
 if(process.env.SCREENSHOT_DIR)for(const id of ids){await page.evaluate(id=>{const s=episode.timing.find(x=>x.id===id);episode.seek((s.startSec+s.endSec)/2);},id);await page.locator('canvas').screenshot({path:path.join(process.env.SCREENSHOT_DIR,id+'.png'),timeout:30000});console.log('frame',id);}
 const same=async id=>{await page.evaluate(id=>{const s=episode.timing.find(x=>x.id===id);episode.seek((s.startSec+s.endSec)/2);},id);return crypto.createHash('sha256').update(await page.locator('canvas').screenshot()).digest('hex')};
 const before=await same('S164');await same('S033');const after=await same('S164');console.log('reverse seek pixels',before===after);assert.equal(before,after);
 await page.click('#play');await page.waitForTimeout(2200);await page.click('#play');const state=await page.evaluate(()=>({playing:episode.playing,time:Number(document.querySelector('#seek').value)}));console.log('play control',state);assert.equal(state.playing,false);assert.ok(state.time>0);
 console.log('errors',errs);assert.deepEqual(errs,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;})
