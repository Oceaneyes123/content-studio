// Geometry-only regression probe. Canvas drawing is mocked; no pixels are rendered.
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const root = path.resolve(__dirname, '..').replaceAll('\\', '/');
const native = require('module').createRequire(root + '/package.json');
const ts = native('typescript'), T = native('three');
const cache = new Map();
let engine;
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const module = { exports: {} }; cache.set(file, module);
  const source = fs.readFileSync(file, 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX }}).outputText;
  const req = spec => {
    if (spec === '../../engine' && file.endsWith('/kanan/sets.ts')) return engine;
    if (!spec.startsWith('.')) return native(spec);
    const base = path.resolve(path.dirname(file), spec).replaceAll('\\', '/');
    const resolved = [base, base + '.ts', base + '.tsx', base + '/index.ts'].find(p => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!resolved) throw new Error('Missing module ' + base);
    if (resolved.endsWith('.js')) return native(resolved);
    return load(resolved);
  };
  new Function('require','module','exports',code)(req,module,module.exports); return module.exports;
}
global.document = { createElement: tag => {
  assert.equal(tag, 'canvas'); const canvas = { width: 1, height: 1 };
  const context = new Proxy({ canvas, createLinearGradient: () => ({addColorStop(){}}), createRadialGradient: () => ({addColorStop(){}}), measureText: () => ({width:10}) }, { get: (o,k) => k in o ? o[k] : () => {} });
  canvas.getContext = () => context; return canvas;
}};
engine = {
  ...load(root + '/src/engine/materials/batch.ts'),
  ...load(root + '/src/engine/lighting/shade.ts'),
  ...load(root + '/src/engine/world/interiorKit.ts'),
  NOINK: load(root + '/src/engine/post/ink.ts').NOINK,
};
const setsModule = load(root + '/src/videos/kanan/sets.ts');
const plan = load(root + '/src/videos/kanan/PLAN.ts');
const result = setsModule.assertVehicleRoutes();
const sets = setsModule.buildSets();
assert.deepEqual(sets.map(s=>s.id), ['street','office','port','network']);
let meshCount = 0;
for (const s of sets) s.group.traverse(o=> {
  if (o.isMesh) { meshCount++; const attr = o.geometry.getAttribute('position'); for(let i=0;i<attr.array.length;i++) assert(Number.isFinite(attr.array[i])); }
});
function snapshot(s,t) {
  s.onTick(t,Math.round(t*30)); s.group.updateMatrixWorld(true);
  const list=[]; s.group.traverse(o=>list.push([o.visible,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]));
  assert(list.flat().every(v=>typeof v==='boolean'||Number.isFinite(v))); return JSON.stringify(list);
}
let seeks=0;
const samples = [...Object.values(plan.C).flatMap(t=>[Math.max(0,t-1/30),t,t+1/30]), ...Array.from({length:101},(_,i)=>i*plan.durationSec/100)];
for (const set of sets) for (const t of samples) {
  const a=snapshot(set,t); snapshot(set,plan.durationSec-t); assert.equal(snapshot(set,t),a,`Seek mismatch ${set.id} at ${t}`); seeks++;
}
const street = sets[0];
let physicalGap = Infinity;
for(let t=plan.C.wrong;t<plan.C.both;t+=1/30){
 street.onTick(t,0); street.group.updateMatrixWorld(true);
 const old=street.group.children.find(o=>o.isGroup&&o.children.length>20&&o.visible);
 const carriage=street.sockets.carriage;
 if (old) {
  const carBox=new T.Box3().setFromObject(old), horseBox=new T.Box3().setFromObject(carriage);
  physicalGap=Math.min(physicalGap, horseBox.min.z-carBox.max.z);
 }
}
assert(physicalGap>=1.5,`Physical stopped clearance ${physicalGap}`);
console.log(JSON.stringify({timing:'actual PLAN word cues',...result,physicalStoppedGap:physicalGap,meshCount,reverseSeekChecks:seeks,sets:sets.map(s=>s.id)},null,2));
const {CameraDirector} = load(root + '/src/engine/camera/CameraDirector.ts');
const director = new CameraDirector(plan.PLAN.shots);
const camera = new T.PerspectiveCamera(50, 1080/1920, .05, 500);
const framing = [];
for (const shot of plan.PLAN.shots.filter(s => s.setId === 'street')) {
  for (let f = Math.ceil(shot.startSec*30); f < Math.floor(shot.endSec*30); f += 3) {
    const t=f/30, state=setsModule.vehicleState(t), cam=director.evaluate(t,30);
    camera.position.copy(cam.pos); camera.fov=cam.fov;
    camera.up.set(Math.sin(cam.roll),Math.cos(cam.roll),0); camera.lookAt(cam.target);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    street.onTick(t,f);street.group.updateMatrixWorld(true);
    const subjects=[];
    if(state.carVisible)subjects.push(['car',street.sockets.car]);
    if(state.carriageVisible)subjects.push(['carriage',street.sockets.carriage]);
    for(const [name,obj] of subjects){
      const b=new T.Box3().setFromObject(obj), pts=[];
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])pts.push(new T.Vector3(x,y,z).project(camera));
      const worst=Math.max(...pts.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))));
      if(worst>1)framing.push({shot:shot.id,name,frame:f,worst:+worst.toFixed(2)});
    }
  }
}
const clipped = Object.values(framing.reduce((a,x) => {
  const key=x.shot+':'+x.name;
  if(!a[key] || x.worst>a[key].worst)a[key]=x;
  return a;
},{}));
assert.equal(framing.length,0,JSON.stringify(clipped));
const first=setsModule.vehicleState(0),last=setsModule.vehicleState((plan.FRAMES-1)/plan.FPS);
assert.equal(first.carX,last.carX);assert.equal(first.carZ,last.carZ);assert.equal(first.modern,last.modern);
console.log('PASS actual moving-camera vehicle silhouettes, correct lanes, deterministic seeks and loop positions');
