import * as T from "three";
import { Batch, NOINK, buildInteriorRoom, addHeritageHouse, addStylizedTree, makeToonMaterial, texWoodPlanks, texPlaster, CameraDirector, computeTurnaround, drawCharacterRig, SILHOUETTES, registerProp2D, type CharacterIdentity, type EvaluatedActorPose, type StageSetHandle } from "../../engine";
import { CAST, CUE, SEATED, PLAN, FPS } from "./PLAN";

const mat=(color:string)=>makeToonMaterial({color,blotch:.045});
const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
function stage(id:string):StageSetHandle{const group=new T.Group();group.name=id;return {id,group,practicals:[],sockets:{}};}
function group(p:T.Group,name:string,x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;}
function mesh(p:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a;}
// Card-local held props reuse the engine's real wrist drawing. No unmeasured 3D socket claim.
registerProp2D("ligo-towel",({g,ink})=>{g.fillStyle="#f7e1a7";g.strokeStyle=ink.color;g.lineWidth=5;g.beginPath();g.roundRect(-9,-5,67,91,8);g.fill();g.stroke();g.strokeStyle="#d08765";for(const y of [65,74]){g.beginPath();g.moveTo(0,y);g.lineTo(50,y);g.stroke();}});
registerProp2D("ligo-phone",({g,ink})=>{g.fillStyle="#35465d";g.strokeStyle=ink.color;g.lineWidth=5;g.beginPath();g.roundRect(-15,-35,30,58,6);g.fill();g.stroke();g.fillStyle="#9ac9ce";g.fillRect(-9,-25,18,32);});
registerProp2D("ligo-fan",({g,ink})=>{g.fillStyle="#d5b66a";g.strokeStyle=ink.color;g.lineWidth=5;g.beginPath();g.moveTo(0,9);g.lineTo(-39,-23);g.quadraticCurveTo(0,-79,42,-23);g.closePath();g.fill();g.stroke();for(const x of [-25,-12,12,25]){g.beginPath();g.moveTo(0,4);g.lineTo(x,-31);g.stroke();}g.fillStyle="#825b4e";g.fillRect(-4,4,8,28);});
registerProp2D("ligo-cup",({g,ink})=>{g.fillStyle="#d7eff0";g.strokeStyle=ink.color;g.lineWidth=5;g.beginPath();g.moveTo(-20,-23);g.lineTo(20,-23);g.lineTo(16,24);g.lineTo(-16,24);g.closePath();g.fill();g.stroke();g.fillStyle="#78bfd0";g.fillRect(-13,-6,26,23);});

export function buildSets():StageSetHandle[]{
  const ink=mat("#303b4c"),cream=mat("#f5e6bc"),teal=mat("#4a9da0"),mint=mat("#90bcaa"),red=mat("#c86c58"),gold=mat("#dfb75e"),blue=mat("#639bb7"),green=mat("#638e75"),orange=mat("#e78a47");
  const wood=makeToonMaterial({map:texWoodPlanks("#af794f",3,2,333),blotch:.04});
  const waterMat=new T.MeshBasicMaterial({color:"#9ddce8",transparent:true,opacity:.63,depthWrite:false});
  const unit=new T.BoxGeometry(1,1,1);
  function block(p:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){const o=mesh(p,unit,m,x,y,z);o.scale.set(w,h,d);return o;}
  function ring(b:Batch,m:T.Material,r:number,x:number,y:number,z:number,rx=0){b.add(new T.TorusGeometry(r,.017,7,36),m,{tr:g=>g.rotateX(rx).translate(x,y,z)});}
  function bench(b:Batch,x:number,z:number,w:number){b.box(wood,w,.085,.46,x,.49,z);b.box(teal,w,.28,.06,x,.77,z-.22);for(const s of [-1,1]){b.box(ink,.07,.47,.36,x+s*(w/2-.13),.235,z);b.box(ink,.04,.49,.04,x+s*(w/2-.08),.61,z-.21);}for(let i=0;i<4;i++)b.box(cream,w-.06,.008,.012,x,.538,z-.16+i*.1);}
  function pail(b:Batch,x:number,z:number,r:number,y:number,h:number){b.cyl(teal,r*.9,r*.74,.04,x,y+.02,z,24);for(let i=0;i<28;i++){const a=i*Math.PI/14;b.box(i%4?teal:mint,2*r*Math.sin(Math.PI/28)*1.03,h,.023,x+Math.sin(a)*r,y+h/2,z+Math.cos(a)*r,a);}ring(b,cream,r,x,y+h,z,Math.PI/2);}
  function plant(b:Batch,x:number,z:number){b.cyl(red,.17,.12,.25,x,.125,z,16);for(let i=0;i<7;i++){const a=i*2.4;b.sph(i%2?green:mint,.17,x+Math.sin(a)*.17,.42+(i%3)*.11,z+Math.cos(a)*.14,.5,1.5,.35,12);}}
  function bottle(b:Batch,x:number,y:number,z:number){b.cyl(blue,.065,.065,.21,x,y+.105,z,14);b.cyl(cream,.031,.035,.07,x,y+.245,z,12);b.cyl(ink,.038,.038,.025,x,y+.29,z,12);}
  const court=stage("court"),c=new Batch();
  c.box(makeToonMaterial({map:texPlaster("#cfb28d",4,4,33),blotch:.06}),21,.18,18,1,-.11,-2);
  c.box(teal,7,.025,9,0,-.005,-.7);c.box(mat("#c9a77d"),3,.014,3.7,0,.015,-2.45);
  for(const x of [-3.25,3.25])c.box(cream,.035,.012,8.4,x,.016,-.7);
  for(const z of [-4.9,3.5])c.box(cream,6.5,.012,.035,0,.016,z);
  c.box(cream,6.5,.012,.033,0,.018,.7);ring(c,cream,.95,0,.025,.7,Math.PI/2);
  for(const x of [-1.4,1.4])c.box(cream,.033,.012,2.7,x,.023,-3.55);
  c.box(cream,2.8,.012,.033,0,.023,-2.2);ring(c,cream,.65,0,.024,-2.2,Math.PI/2);
  // All hoop supports and net cords stay behind the players, out of the running aisle.
  c.cyl(ink,.10,.13,3.5,0,1.75,-4.4,12);c.box(ink,.14,.14,.95,0,3.43,-3.98);
  c.box(cream,1.55,.94,.09,0,3.43,-3.56);c.box(teal,1.41,.8,.018,0,3.43,-3.502);
  c.box(cream,.62,.035,.02,0,3.28,-3.48);for(const x of [-.3,.3])c.box(cream,.035,.38,.02,x,3.45,-3.48);
  ring(c,red,.29,0,3.02,-3.17,Math.PI/2);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;c.box(cream,.012,.36,.012,Math.cos(a)*.24,2.83,-3.17+Math.sin(a)*.24);}
  ring(c,cream,.21,0,2.65,-3.17,Math.PI/2);
  // A roof and a tree cast real shade across the aid bench. The front remains open to camera.
  c.box(wood,3.6,.13,3.9,4.25,2.75,-.85);c.box(cream,3.72,.09,4.0,4.25,2.86,-.85);
  for(const x of [2.6,5.9])for(const z of [-2.2,1.05])c.box(ink,.09,2.7,.09,x,1.35,z);
  bench(c,4.1,-.42,1.6);
  // Supplies are rear-right, never at the confused player's mouth. No emergency drinking.
  c.box(wood,.68,.07,.50,5.35,.78,-1.65);for(const x of [5.1,5.6])c.box(ink,.045,.75,.38,x,.375,-1.65);
  for(let i=0;i<3;i++)bottle(c,5.13+i*.18,.82,-1.72);
  for(let i=0;i<3;i++)c.box(i%2?cream:mint,.43,.035,.27,5.3,.85+i*.04,-1.4);
  pail(c,5.4,-.8,.23,.02,.32);c.cyl(waterMat,.21,.21,.012,5.4,.33,-.8,24);
  // Text-free first-aid case, sports bags, fence, worn sidelines, and distant houses.
  c.box(red,.42,.27,.24,3.3,.14,-1.7);c.box(cream,.09,.16,.015,3.3,.16,-1.57);c.box(cream,.22,.055,.017,3.3,.16,-1.56);
  for(const x of [-2.7,-1.85]){c.box(blue,.50,.35,.28,x,.19,-4.4);ring(c,ink,.10,x,.41,-4.4);}
  for(let i=0;i<26;i++){const x=-7+i*.55;c.cyl(ink,.018,.018,1.8,x,.9,-5.5,6);}
  for(const y of [.3,1.55])c.box(ink,14,.025,.025,-.1,y,-5.5);
  for(let i=0;i<4;i++)addHeritageHouse(c,court.group,{x:-6+i*4,z:-8.8,width:3.6,depth:3.2,groundH:2.2,upperH:1.8,wallColor:["#e0b98e","#9abcb0","#e1c979","#a9bdd0"][i],roofColor:i%2?"#9d685b":"#7d7899"});
  addStylizedTree(c,court.group,6.4,-3.4,1.3);addStylizedTree(c,court.group,-4.8,-3.6,1.1);
  c.flush(court.group);
  const ball=group(court.group,"the-last-game-ball"),bb=new Batch();bb.sph(orange,.16,0,0,0,1,1,1,20);for(const rx of [0,Math.PI/2])ring(bb,ink,.162,0,0,0,rx);bb.flush(ball);
  const cloth=group(court.group,"cool-cloth-ready-on-bench",4.65,.57,-.42),cb=new Batch();cb.box(mint,.27,.035,.15,0,0,0);for(const x of [-.09,.09])cb.box(cream,.014,.008,.15,x,.022,0);cb.flush(cloth);

  const home=stage("home");
  const {batch:h}=buildInteriorRoom(home.group,home.practicals,{width:10,depth:9,height:4.1,wallColor:"#eed7ae",dadoColor:"#8eb3a2",hasBackWindow:true,pendantLampPos:[-2.8,3.6,-2.6],pendantIntensity:.8});
  // Internal bathroom, opaque lower screen, a wide open threshold, and a dry clear front aisle.
  h.box(blue,2.7,.028,2.4,0,.015,-2.3);h.box(teal,2.7,2.65,.09,0,1.34,-3.43);
  for(let i=0;i<13;i++)h.box(mint,.012,2.54,.013,-1.25+i*.21,1.34,-3.377);
  for(let i=0;i<12;i++)h.box(mint,2.6,.012,.013,0,.16+i*.21,-3.375);
  for(const x of [-1.43,1.43])h.box(wood,.12,2.75,.16,x,1.375,-1.4);
  h.box(wood,2.98,.13,.17,0,2.75,-1.4);
  h.box(mint,2.66,1.03,.08,0,.55,-1.62);h.box(cream,2.77,.065,.13,0,1.09,-1.62);
  // Tap is beside the entrance, not behind an actor or through the partition.
  h.box(cream,.69,.07,.48,.12,.7,-1.16);h.box(teal,.69,.64,.37,.12,.34,-1.29);
  h.cyl(ink,.035,.04,.45,.12,.97,-1.34,12);h.box(ink,.27,.055,.055,.24,1.20,-1.34);h.cyl(ink,.04,.04,.12,.37,1.14,-1.34,12);
  pail(h,.38,-1.08,.20,.75,.28);h.cyl(waterMat,.18,.18,.01,.38,1.025,-1.08,24);
  const tap=group(home.group,"tap-handle",.12,1.23,-1.34),tb=new Batch();tb.box(gold,.25,.035,.055,0,0,0);tb.cyl(cream,.04,.04,.04,0,.02,0,12);tb.flush(tap);
  // Shower hardware stays at the rear. Training clothes remain on during visible rinsing.
  h.box(ink,.055,.055,.53,-.15,2.36,-3.12);h.cyl(cream,.15,.13,.06,-.15,2.32,-2.87,20);
  h.cyl(ink,.028,.028,1.28,-.15,1.72,-3.36,12);
  h.box(wood,.63,.07,.30,-.95,1.75,-2.85);for(let i=0;i<3;i++)h.box(i%2?cream:mint,.40,.04,.22,-.95,1.82+i*.04,-2.85);
  for(let i=0;i<3;i++){h.cyl(i%2?gold:red,.055,.055,.19,.7+i*.17,1.46,-3.24,12);h.cyl(cream,.035,.035,.05,.7+i*.17,1.58,-3.24,12);}
  bench(h,-.58,.85,1.18);h.box(mint,1.4,.012,.8,-.58,.014,1.0);
  // Towel rail and unmarked shelf of folded spare clothes.
  h.box(ink,1.0,.035,.035,-2.5,1.6,-1.6);h.box(cream,.46,.57,.055,-2.5,1.35,-1.58);
  for(const y of [1.13,1.21])h.box(red,.44,.022,.012,-2.5,y,-1.545);
  h.box(wood,1.0,.08,.45,-2.6,1.98,-2.8);for(let i=0;i<4;i++)h.box(i%2?blue:cream,.65,.045,.33,-2.6,2.05+i*.045,-2.8);
  // Dry-side table, cup, plant, wicker basket, washboard, soap, and visible drainage.
  h.box(wood,.45,.07,.40,-1.65,.73,.38);h.box(wood,.10,.69,.10,-1.65,.345,.38);
  h.cyl(cream,.10,.075,.18,-1.65,.85,.38,20);bottle(h,-1.82,.78,.38);
  plant(h,-3.3,-2.7);plant(h,3,-2.6);
  h.box(wood,.92,.06,.63,1.7,.86,-1.18);for(const x of [1.35,2.05])h.box(wood,.07,.82,.46,x,.41,-1.18);
  h.box(cream,.16,.055,.12,1.9,.93,-1.14);h.box(blue,.29,.07,.30,1.55,.93,-1.2);
  for(let i=0;i<22;i++){const a=i*Math.PI/11;h.box(gold,.07,.58,.06,1.5+Math.sin(a)*.39,.30,-.25+Math.cos(a)*.31,a);}
  for(const y of [.1,.2,.3,.4,.5,.59]){h.add(new T.TorusGeometry(.37,.026,6,30),wood,{tr:g=>g.scale(1, .82,1).rotateX(Math.PI/2).translate(1.5,y,-.25)});}
  h.box(wood,.40,.69,.055,2.32,.39,-1.50,0,-.15);for(let i=0;i<11;i++)h.box(cream,.33,.024,.02,2.32,.12+i*.047,-1.46);
  h.box(ink,.18,.012,.18,.65,.043,-2.35);for(let i=0;i<5;i++)h.box(cream,.13,.005,.008,.65,.052,-2.41+i*.03);
  h.flush(home.group);
  const jersey=group(home.group,"old-orange-jersey",1.55,.95,-1.2),jb=new Batch();
  jb.box(orange,.44,.43,.025,0,0,0);for(const x of [-.15,.15])jb.box(orange,.12,.18,.026,x,.27,0);jb.box(cream,.22,.025,.03,0,.18,.017);for(const x of [-.18,.18])jb.box(gold,.025,.37,.03,x,-.01,.018);jb.flush(jersey);
  const drops=Array.from({length:28},(_,i)=>{const a=mesh(home.group,new T.SphereGeometry(1,7,6),waterMat);a.layers.set(NOINK);a.castShadow=false;a.userData.phase=i/28;return a;});
  const tapDrops=Array.from({length:10},(_,i)=>{const a=mesh(home.group,new T.SphereGeometry(1,6,5),waterMat);a.layers.set(NOINK);a.castShadow=false;a.userData.phase=i/10;return a;});
  const director=new CameraDirector(PLAN.shots,PLAN.kicks);
  // ponytail: reuse shared character artwork and author only seated legs locally. No second character engine.
  function seated(set:StageSetHandle,identity:CharacterIdentity,x:number,z:number,patient:boolean){
    const canvas=document.createElement("canvas"),art=document.createElement("canvas");canvas.width=art.width=600;canvas.height=art.height=1000;
    const g=canvas.getContext("2d",{willReadFrequently:true})!,tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;
    const geo=new T.PlaneGeometry(1,1);geo.translate(0,.435,0);
    const card=mesh(set.group,geo,new T.MeshBasicMaterial({map:tex,alphaTest:.5,depthWrite:true,side:T.DoubleSide}),x,.025,z);card.name=patient?"seated-heat-patient":"seated-alert-drinker";card.layers.set(NOINK);card.castShadow=false;
    const height=identity.heightM*1.12;card.scale.set(height*.6,height,1);
    const sh=SILHOUETTES[identity.build],cut=935-sh.legs*2*sh.a*.95,shift=660-cut;
    function update(t:number,cam:T.Vector3,visible:boolean){card.visible=visible;if(!visible)return;card.rotation.y=Math.atan2(cam.x-x,cam.z-z);
      const drinking=!patient&&t>=CUE.drink&&t<CUE.drink+1.2;
      const pose:EvaluatedActorPose={turn:computeTurnaround(card.position,0,cam),stretchY:1,torsoLean:patient?.045:0,headTilt:patient?.08:0,gazeX:patient?.15:0,gazeY:0,brow:patient?"furrowed":"raised",eye:patient?(t>=CUE.confused?"wide":"squint"):(t%3.5>3.35?"blink":"open"),mouth:patient?"concentrate":"smile",hopY:0,secondaryLag:0,
        ...(drinking?{rightArmTarget:{wristX:26,wristY:-38,bendDir:1,handPose:"grip" as const,heldProp:"ligo-cup"}}:{})};
      art.getContext("2d")!.reset();drawCharacterRig(art,identity,pose,1);g.reset();g.lineCap="round";g.lineJoin="round";
      for(const s of [-1,1])for(const [co,w] of [["#281825",23],[identity.pantsColor??"#48627b",13]] as const){g.strokeStyle=co;g.lineWidth=w;g.beginPath();g.moveTo(300+s*44,654);g.lineTo(300+s*96,760);g.lineTo(300+s*100,932);g.stroke();}
      g.drawImage(art,0,0,600,cut,0,shift,600,cut);g.fillStyle="#281825";for(const s of [-1,1]){g.beginPath();g.ellipse(300+s*105,935,23,9,0,0,Math.PI*2);g.fill();}tex.needsUpdate=true;
    }
    return {update};
  }
  const rest=seated(home,CAST.player,-.58,1.0,false),patient=seated(court,CAST.friend,4.1,-.3,true);
  const fanTargets=PLAN.actors.filter(a=>a.setId==="court").flatMap(a=>a.beats).map(b=>b.rightArmTarget).filter(a=>a?.heldProp==="ligo-fan");
  court.onTick=t=>{
    const cam=director.evaluate(t,FPS).pos;patient.update(t,cam,t>=SEATED.court[0]&&t<SEATED.court[1]);
    // Set update precedes choreography. Animate the real card-local wrist, not a floating 3D fan.
    fanTargets.forEach(a=>{if(a){a.wristX=70+12*Math.sin((t-CUE.cool)*7);a.wristY=-5+18*Math.sin((t-CUE.cool)*7);}});
    // Three purposeful passes. Ball parks when the dangerous symptom appears.
    const launches=[CUE.lastGame+.3,CUE.thirdGame+.3,CUE.thirdGame+1.2];const launch=[...launches].reverse().find(a=>t>=a);
    if(t>=CUE.stop){const u=ease(t,CUE.stop,CUE.stop+1.5);ball.position.set(1.2+u*.8,.17,.75+u*.4);}
    else if(launch!==undefined&&t<launch+.18){const u=(t-launch)/.18;ball.position.set(-.25,.17+1.43*u,-.3);}
    else if(launch!==undefined&&t<launch+1.1){const u=(t-launch-.18)/.92;ball.position.set(-.25*(1-u),1.6+1.3*u+1.6*Math.sin(Math.PI*u),-.3-2.87*u);}
    else ball.position.set(-.45,.22+.32*Math.abs(Math.sin(t*5)),.12);
    ball.rotation.set(t*1.7,t*2.3,0);
    cloth.visible=t>=CUE.cool&&t<CUE.ask;
  };
  home.onTick=t=>{
    rest.update(t,director.evaluate(t,FPS).pos,t>=SEATED.home[0]&&t<SEATED.home[1]);
    tap.rotation.y=.8*ease(t,CUE.tap,CUE.tap+.55)-.55*ease(t,CUE.comfortable,CUE.comfortable+.6);
    const pouring=(t>=CUE.pour&&t<CUE.lolaProof)||(t>=CUE.rinse&&t<CUE.noTimer);
    drops.forEach((d,i)=>{d.visible=pouring;const u=(t*1.9+i/28)%1;d.position.set(-.15+Math.sin(i*2.4)*(.10+u*.17),2.28-u*2.16,-2.65+Math.cos(i*1.6)*.16);d.scale.set(.013,.043,.013);});
    const running=(t>=CUE.tap&&t<CUE.warning)||(t>=CUE.comfortable&&t<CUE.comfortable+1.4);
    tapDrops.forEach((d,i)=>{d.visible=running;const u=(t*3+i/10)%1;d.position.set(.37,1.1-u*.10,-1.08);d.scale.set(.011,.025,.011);});
    jersey.visible=t>=CUE.washed&&t<CUE.loop;const u=ease(t,CUE.jersey,CUE.laundry+.35);jersey.position.set(T.MathUtils.lerp(1.55,1.5,u),T.MathUtils.lerp(.95,.22,u)+.28*Math.sin(Math.PI*u),T.MathUtils.lerp(-1.2,-.25,u));jersey.rotation.set(-.6*u,.3*u,-.35*u);
  };
  const sets=[court,home];sets.forEach(s=>s.onTick?.(0,0));return sets;
}
