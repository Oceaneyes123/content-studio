const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
// Run from any directory: node src/videos/friendster/sets-check.cjs
const root=path.resolve(__dirname,'../../..');
const req=require('node:module').createRequire(root+'/package.json');
const ts=req('typescript'),T=req('three');
let activeActor=null,activeTier=1,wristPoints=new Map(),canvasOps=0;
function context(){
 let m=[1,0,0,1,0,0],stack=[];
 const mul=(n)=>{const [a,b,c,d,e,f]=m,[A,B,C,D,E,F]=n;m=[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f];};
 return new Proxy({point:(x,y)=>[(m[0]*x+m[2]*y+m[4])/activeTier,(m[1]*x+m[3]*y+m[5])/activeTier]}, {get(o,n){if(n in o)return o[n];return (...args)=>{
 canvasOps++;for(const v of args)if(typeof v==='number')assert(Number.isFinite(v),'finite canvas '+String(n));
 if(n==='save')stack.push(m.slice());if(n==='restore')m=stack.pop()||[1,0,0,1,0,0];
 if(n==='translate')mul([1,0,0,1,...args]);if(n==='scale')mul([args[0],0,0,args[1],0,0]);
 if(n==='rotate'){const c=Math.cos(args[0]),s=Math.sin(args[0]);mul([c,s,-s,c,0,0]);}
 if(n==='setTransform')m=args.length===6?args:[1,0,0,1,0,0];if(n==='resetTransform')m=[1,0,0,1,0,0];
 if(String(n).startsWith('create'))return {addColorStop(){}};if(n==='measureText')return {width:10};
 if(n==='fillText'||n==='strokeText')throw Error('No in-world text');
 };},set(o,n,v){o[n]=v;return true;}});
}
const document={createElement:()=>{const g=context();return {width:600,height:1000,getContext:()=>g};}};
const cache=new Map();
function load(file){
 file=path.resolve(file);if(!path.extname(file))file=fs.existsSync(file+'.ts')?file+'.ts':fs.existsSync(file+'.tsx')?file+'.tsx':file+'/index.ts';
 if(cache.has(file))return cache.get(file);const exports={};cache.set(file,exports);
 let source=fs.readFileSync(file,'utf8');
 if(file.endsWith('character'+path.sep+'rig.ts')){const hook='  if (prop !== "none") {';assert(source.includes(hook),'Actual wrist hook remains valid');source=source.replace(hook,'  __record(g, wx, wy);\n'+hook);}
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText,{exports,console,document,Float32Array,Math,__record:(g,x,y)=>{if(activeActor)wristPoints.set(activeActor,g.point(x,y));},require:name=>{
 if(name==='../../engine')return {...load(root+'/src/engine/materials/batch.ts'),...load(root+'/src/engine/materials/paint.ts'),...load(root+'/src/engine/lighting/shade.ts'),...load(root+'/src/engine/post/ink.ts'),...load(root+'/src/engine/world/interiorKit.ts'),...load(root+'/src/engine/camera/CameraDirector.ts')};
 if(!name.startsWith('.'))return req(name);return load(path.resolve(path.dirname(file),name));
 }});
 if(file.endsWith('character'+path.sep+'rig.ts')){const draw=exports.drawCharacterRig;exports.drawCharacterRig=(canvas,c,pose,tier)=>{activeActor=c.id;activeTier=tier;draw(canvas,c,pose,tier);activeActor=null;activeTier=1;};}
 return exports;
}
const {buildSets}=load(root+'/src/videos/friendster/sets.ts'),{PLAN,CUE}=load(root+'/src/videos/friendster/PLAN.ts');
const sets=buildSets();assert.equal(JSON.stringify(sets.map(s=>s.id)),JSON.stringify(['shop','analogy','office']));
const counts={};
for(const set of sets){let meshes=0,vertices=0;set.group.traverse(n=>{if(n.isMesh){meshes++;const p=n.geometry.getAttribute('position');vertices+=p.count;for(const v of p.array)assert(Number.isFinite(v));}});assert(meshes<80);counts[set.id]={meshes,vertices};}
function snapshot(set,t){set.onTick(t,Math.round(t*30));set.group.updateMatrixWorld(true);const state=[];set.group.traverse(n=>state.push([n.visible,...n.position.toArray(),...n.scale.toArray(),...n.rotation.toArray().slice(0,3)]));return JSON.stringify(state);}
for(const set of sets)for(const t of [...Object.values(CUE),0,109]){const a=snapshot(set,t);snapshot(set,100);assert.equal(snapshot(set,t),a,'reverse seek '+set.id+' '+t);}
const {CameraDirector}=load(root+'/src/engine/camera/CameraDirector.ts');
const director=new CameraDirector(PLAN.shots),{ChoreographyStage}=load(root+'/src/engine/choreo/timeline.ts');
const choreoRoot=new T.Group(),actors=new ChoreographyStage(choreoRoot,PLAN.actors),camera=new T.PerspectiveCamera(45,9/16,.1,100);
const {CARD_SOLE_Y}=load(root+'/src/engine/character/turnaround.ts');
const contacts=[];
for(const spec of PLAN.actors)for(const beat of spec.beats){if(!beat.rightHandSocket)continue;
 const t=beat.startSec+.42*(beat.actionSec||.9),evaluated=director.evaluate(t,30),set=sets.find(s=>s.id===spec.setId);
 camera.position.copy(evaluated.pos);camera.fov=evaluated.fov;camera.lookAt(evaluated.target);camera.rotateZ(evaluated.roll);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 set.onTick(t,Math.round(t*30));set.group.updateMatrixWorld(true);
 const physical=set.group.getObjectByName({refresh:'refreshKeycap',friendKey:'friendKeycap',officeKey:'officeKeycap'}[beat.rightHandSocket]);
 const target=physical.getWorldPosition(new T.Vector3());target.y+=.0075;
 for(const a of actors.actors)for(const slot of a.tierSlots.values())slot.lastCacheKey='';
 actors.updateFrame(set.id,undefined,t,Math.round(t*30),camera,new T.Vector3(1,1,1),'#ffffff','#ffffff','#ffffff',0,[],set.sockets);choreoRoot.updateMatrixWorld(true);
 const instance=actors.actors.find(a=>a.spec.character.id===spec.character.id),p=wristPoints.get(spec.character.id);assert(p,'wrist captured');
 const wrist=instance.cardMesh.localToWorld(new T.Vector3(p[0]/600-.5,CARD_SOLE_Y/1000-p[1]/1000,0));
 const wp=wrist.clone().project(camera),sp=target.clone().project(camera),error=Math.hypot((wp.x-sp.x)*540,(wp.y-sp.y)*960);
 assert(error<2,'calibrated contact '+spec.character.id+' '+t+' '+error);
 if(spec.character.id==='nico')assert(Math.abs(sp.x)<1&&Math.abs(sp.y)<1,'paste key must stay inside portrait frame');
 contacts.push({id:spec.character.id,t:+t.toFixed(3),errorPx:+error.toFixed(4),keyInFrame:Math.abs(sp.x)<=1&&Math.abs(sp.y)<=1});
}
const shop=sets[0],glasses=shop.group.getObjectByName('hackerSunglasses');
for(const [t,visible] of [[CUE.sunglasses-.01,false],[CUE.sunglasses,true],[CUE.sunglasses+.3,true],[72.4,false]]){shop.onTick(t,Math.round(t*30));assert.equal(glasses.visible,visible);}
const sightlines=[];
for(const t of [13.5,21,65.5,77.8,93.4]){
 const e=director.evaluate(t,30),set=sets.find(s=>s.id===e.shot.setId);set.onTick(t,Math.round(t*30));set.group.updateMatrixWorld(true);
 const screens=[];set.group.traverse(n=>{if(n.isMesh&&n.geometry.type==='PlaneGeometry'&&n.material.map?.image?.width===512&&n.material.map?.image?.height===352)screens.push(n);});
 const screen=screens.find(n=>Math.abs(n.position.x)<.1);assert(screen,'hero monitor');
 const target=screen.getWorldPosition(new T.Vector3()),ray=new T.Raycaster(e.pos,target.clone().sub(e.pos).normalize(),.01,e.pos.distanceTo(target)-.001);
 const blockers=ray.intersectObjects(set.group.children,true).filter(h=>h.object.visible&&h.object.material?.transparent!==true);
 assert.equal(blockers.length,0,'monitor sightline '+t);sightlines.push({t,clear:true});
}
console.log(JSON.stringify({counts,canvasOps,reverseSeek:'PASS',sunglasses:'PASS',sightlines,contacts},null,2));