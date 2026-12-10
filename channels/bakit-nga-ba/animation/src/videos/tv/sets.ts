import * as T from "three";
import { Batch, NOINK, buildInteriorRoom, makeToonMaterial, texWoodPlanks, CameraDirector, computeTurnaround, drawCharacterRig, SILHOUETTES, type CharacterIdentity, type EvaluatedActorPose, type StageSetHandle } from "../../engine";
import { CUE, FPS, FRAMES, PLAN, FLOOR_CAST, FLOOR_WINDOWS } from "./PLAN";

const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
const mat=(color:string)=>makeToonMaterial({color,blotch:.04});
const group=(p:T.Group,name:string,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;};
function stage(id:string):StageSetHandle {const g=new T.Group();g.name=id;return {id,group:g,practicals:[],sockets:{}};}
function mesh(p:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function ring(b:Batch,m:T.Material,r:number,tube:number,x:number,y:number,z:number,rx=0){b.add(new T.TorusGeometry(r,tube,7,40),m,{tr:g=>g.rotateX(rx).translate(x,y,z)});}

export function buildSets():StageSetHandle[] {
  const ink=mat("#29313d"),cream=mat("#fff0ce"),wood=makeToonMaterial({map:texWoodPlanks("#b77f52",3,2,321),blotch:.04});
  const teal=mat("#4b9291"),red=mat("#c97461"),gold=mat("#deb560"),blue=mat("#5f93b2"),green=mat("#61886c"),pink=mat("#bd7d94");
  const colors=[teal,red,gold,blue,green,pink];
  const glow=new T.MeshBasicMaterial({color:"#fff8c9",toneMapped:false});
  const glass=new T.MeshBasicMaterial({color:"#bbecf1",transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide});
  const boxGeo=new T.BoxGeometry(1,1,1);
  const block=(p:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number)=>{const o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o;};
  function chair(b:Batch,x:number,z:number,m=teal){
    b.box(m,.54,.07,.49,x,.43,z);b.box(m,.54,.42,.075,x,.71,z+.21);
    for(const a of [-1,1])for(const c of [-1,1])b.box(ink,.035,.41,.035,x+a*.21,.205,z+c*.18);
  }
  function desk(b:Batch,x:number,z:number,w=1.1,d=.6,h=.77){
    b.box(wood,w,.08,d,x,h,z);for(const a of [-1,1])for(const c of [-1,1])b.box(ink,.045,h-.04,.045,x+a*(w/2-.08),(h-.04)/2,z+c*(d/2-.07));
  }
  function plant(b:Batch,x:number,z:number,size=.6){
    b.cyl(red,.16,.12,.28,x,.14,z,18);b.cyl(cream,.17,.17,.04,x,.27,z,18);
    for(let i=0;i<7;i++){const a=i*2.4;b.sph(i%2?green:teal,.16,x+Math.sin(a)*size*.24,.36+size*.34+(i%3)*.12,z+Math.cos(a)*size*.24,.55,1.6,.35,12);}
  }
  function book(b:Batch,x:number,y:number,z:number,m:T.Material,h=.28){b.box(m,.13,h,.23,x,y+h/2,z);b.box(cream,.10,h-.025,.20,x+.015,y+h/2,z+.015);b.box(m,.015,h,.23,x-.06,y+h/2,z);}
  function frames(b:Batch,x:number,y:number,z:number){
    for(const s of [-1,1])ring(b,ink,.14,.018,x+s*.17,y,z);
    b.box(ink,.07,.019,.025,x,y+.02,z);
    for(const s of [-1,1])b.box(ink,.022,.019,.23,x+s*.31,y+.02,z-.10);
  }
  const living=stage("livingroom");
  const {batch:l}=buildInteriorRoom(living.group,living.practicals,{width:10,depth:9,height:4.2,wallColor:"#f0dbb3",dadoColor:"#8aa296",hasBackWindow:true,pendantLampPos:[-2.7,3.7,-2.8],pendantIntensity:.65});
  // The rug is an unobstructed route. Tables and decorations stay out of the child's path.
  l.box(cream,2.65,.014,3.8,0,.012,-.08);l.box(red,2.48,.008,3.6,0,.023,-.08);
  for(const x of [-1.16,1.16])l.box(gold,.035,.004,3.45,x,.03,-.08);
  for(let i=0;i<12;i++)for(const s of [-1,1])l.box(cream,.10,.008,.018,-1.1+i*.2,.025,-.08+s*1.94);
  // Sofa's seat is low and rear of the actor anchors; its arms leave a clear exit aisle.
  l.box(teal,2.2,.28,.70,0,.22,1.42);l.box(teal,2.2,.64,.19,0,.61,1.72);
  for(const s of [-1,1]){l.box(teal,.18,.48,.78,s*1.15,.35,1.41);l.box(wood,.09,.14,.12,s*.93,.07,1.48);}
  for(const x of [-.72,0,.72]){l.box(mat("#77aaa0"),.68,.09,.61,x,.405,1.39);l.box(cream,.024,.012,.56,x-.3,.456,1.39);}
  for(const s of [-1,1])l.sph(s<0?gold:pink,.25,s*.84,.65,1.59,1,.8,.28,14);
  // TV and its shallow stand leave cameras on the reverse side outside the case.
  l.box(wood,2.12,.12,.49,0,.59,-2.78);
  for(const s of [-1,1]){l.box(wood,.10,.54,.39,s*.9,.27,-2.78);l.box(ink,.11,.08,.35,s*.5,.69,-2.78);}
  l.box(wood,1.9,.07,.43,0,.16,-2.78);l.box(ink,.50,.13,.28,-.44,.265,-2.74);
  l.box(teal,.43,.11,.28,.32,.255,-2.74);l.box(gold,.29,.08,.26,.32,.35,-2.74);
  l.box(ink,2.02,1.28,.14,0,1.37,-2.73);l.box(cream,.04,.012,.012,.84,.76,-2.651);
  l.cyl(red,.012,.012,.012,.91,.76,-2.65,10,Math.PI/2);
  // Kitchen nook: a frame, tile splash, pot, kettle and fruit, without signs or lettering.
  l.box(cream,1.3,2.66,.11,2.0,1.33,-2.9);l.box(mat("#e9bf8a"),1.10,2.44,.12,2,1.27,-2.83);
  for(const x of [1.39,2.61])l.box(wood,.09,2.71,.19,x,1.35,-2.76);
  l.box(wood,1.34,.12,.21,2,2.65,-2.76);l.box(teal,1.04,.78,.35,2,.39,-2.64);l.box(cream,1.14,.07,.45,2,.81,-2.62);
  for(let i=0;i<4;i++)l.box(cream,.23,.24,.02,1.6+i*.26,1.07,-2.75);
  l.cyl(ink,.14,.14,.22,1.84,.96,-2.59,20);l.cyl(gold,.15,.15,.028,1.84,1.08,-2.59,20);ring(l,ink,.09,.018,2.03,.99,-2.58);
  l.sph(red,.075,2.26,.90,-2.56,1,1,1,12);l.sph(gold,.072,2.37,.90,-2.60,1,1,1,12);
  desk(l,-2.12,.85,.60,.59,.63);l.cyl(ink,.15,.19,.035,-2.12,.70,.85,18);l.cyl(gold,.015,.025,.51,-2.12,.96,.85,10);
  l.add(new T.ConeGeometry(.25,.30,24,1,true),cream,{tr:g=>g.translate(-2.12,1.28,.85)});
  l.box(ink,.15,.035,.33,-2.1,.697,.65);for(let i=0;i<5;i++)l.sph(i===0?red:cream,.012,-2.10,.72,.54+i*.045,1,.4,1,8);
  plant(l,-3.45,-2.9,.95);plant(l,3.7,1.6,.6);
  // Shelf, unmarked family portrait and shape-only wall clock.
  l.box(wood,1.52,.08,.35,-2.63,1.87,-4.15);for(let i=0;i<6;i++)book(l,-3.20+i*.18,1.91,-4.12,colors[i],.25+(i%3)*.05);
  l.box(wood,.72,.63,.07,-2.65,2.75,-4.24);l.box(cream,.61,.52,.08,-2.65,2.75,-4.19);
  for(let i=0;i<3;i++){l.sph(colors[i],.11,-2.84+i*.19,2.67,-4.13,.7,1.1,.10,12);l.sph(gold,.067,-2.84+i*.19,2.85,-4.13,1,1,.15,12);}
  l.cyl(wood,.23,.23,.05,-.57,3.22,-4.31,32,Math.PI/2);l.cyl(cream,.20,.20,.06,-.57,3.22,-4.27,32,Math.PI/2);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;l.sph(ink,.009,-.57+Math.sin(a)*.17,3.22+Math.cos(a)*.17,-4.23,1,1,.5,8);}
  l.box(ink,.012,.12,.012,-.57,3.27,-4.22);l.box(ink,.10,.012,.012,-.525,3.22,-4.22);
  // Distant trees beyond the real back window motivate the rest beat.
  for(let i=0;i<4;i++){l.cyl(wood,.07,.10,1,1.6+i*.55,1.3,-5.4,8);l.sph(green,.46,1.6+i*.55,2.05+(i%2)*.2,-5.4,1,1.4,.7,14);}
  l.flush(living.group);
  living.practicals.push({pos:new T.Vector3(-2.12,1.13,.85),color:new T.Color("#ffe0a2"),intensity:.35,distance:2});
  // Original animated broadcast, drawn into a real screen rather than floating symbols.
  const screenCanvas=document.createElement("canvas");screenCanvas.width=1024;screenCanvas.height=576;
  const source=document.createElement("canvas");source.width=1024;source.height=576;
  const ctx=source.getContext("2d",{willReadFrequently:true})!,dst=screenCanvas.getContext("2d",{willReadFrequently:true})!;
  const texture=new T.CanvasTexture(screenCanvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;
  const screen=mesh(living.group,new T.PlaneGeometry(1.88,1.10),new T.MeshBasicMaterial({map:texture,toneMapped:false}),0,1.37,-2.649);
  screen.layers.set(NOINK);screen.castShadow=screen.receiveShadow=false;
  function circle(x:number,y:number,r:number,color:string){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  function stroke(points:number[][],color:string,width:number){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
  function shoe(x:number,y:number,color:string){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x-13,y-8);ctx.lineTo(x-2,y-8);ctx.lineTo(x+4,y+1);ctx.lineTo(x+18,y+5);ctx.lineTo(x+18,y+12);ctx.lineTo(x-14,y+12);ctx.closePath();ctx.fill();stroke([[x-13,y+14],[x+18,y+14]],"#fff0ca",3);}
  function basketball(x:number,y:number,r:number){circle(x,y,r,"#eb9b44");stroke([[x-r,y],[x+r,y]],"#382e3c",2);stroke([[x,y-r],[x,y+r]],"#382e3c",2);}
  function broadcast(t:number){
    // Reset drawing state as well as pixels so out-of-order seeks cannot inherit a stroke or filter.
    ctx.reset();dst.reset();ctx.fillStyle="#366880";ctx.fillRect(0,0,1024,576);
    const cameo=t>=CUE.idol&&t<CUE.tiny,commercial=t>=CUE.rest&&t<CUE.distance;
    if(cameo){
      ctx.fillStyle="#b3719b";ctx.fillRect(0,0,1024,576);
      for(let i=0;i<8;i++){const x=70+i*133;circle(x,80+40*Math.sin(t+i),22,"#edcc84");}
      circle(512,280,158,"#d99e73");ctx.fillStyle="#44303e";ctx.beginPath();ctx.ellipse(512,164,168,87,0,Math.PI,Math.PI*2);ctx.fill();
      circle(454,274,12,"#352636");circle(569,274,12,"#352636");stroke([[465,348],[510,369],[559,345]],"#582d3b",13);
      ctx.fillStyle="#55a4a0";ctx.fillRect(355,440,314,136);stroke([[682,393],[738,340],[780,276]],"#d99e73",35);
      circle(785,262+8*Math.sin(t*5),32,"#d99e73");
    }else if(commercial){
      ctx.fillStyle="#78b8b1";ctx.fillRect(0,0,1024,576);
      ctx.fillStyle="#f7e5a6";ctx.fillRect(388,180,248,249);ctx.fillStyle="#d37362";ctx.fillRect(380,147,264,55);
      circle(512,302,66,"#e4ab56");for(let i=0;i<6;i++)circle(512+120*Math.cos(i*1.05+t*.5),301+120*Math.sin(i*1.05+t*.5),14,"#fff0cb");
    }else{
      // Spectators, court markings and two independently running teams.
      for(let r=0;r<3;r++)for(let i=0;i<22;i++){circle(20+i*48,68+r*23,8,i%3?"#e5c27b":"#b87991");}
      ctx.fillStyle="#c89055";ctx.beginPath();ctx.moveTo(130,184);ctx.lineTo(884,184);ctx.lineTo(1024,576);ctx.lineTo(0,576);ctx.fill();
      stroke([[131,185],[883,185],[1020,573],[3,573],[131,185]],"#f8e0a8",5);
      stroke([[511,185],[511,576]],"#f8e0a8",4);ctx.strokeStyle="#f8e0a8";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(511,365,110,72,0,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#dae5d5";ctx.fillRect(814,204,81,60);stroke([[843,268],[892,268]],"#d86b52",7);
      for(let i=0;i<6;i++){
        const x=230+i*96+32*Math.sin(t*1.4+i*1.8),y=316+(i%2)*114+15*Math.cos(t*1.7+i),run=Math.sin(t*9+i)*14;
        circle(x,y-39,13,"#ce9469");stroke([[x,y-23],[x,y+21]],i%2?"#4b8ca6":"#b9575e",21);
        stroke([[x,y+20],[x-16,y+48+run]],"#343440",8);stroke([[x,y+20],[x+15,y+48-run]],"#343440",8);
        stroke([[x,y-10],[x-25,y+run]],"#ce9469",8);stroke([[x,y-10],[x+25,y-run]],"#ce9469",8);
      }
      const u=ease(t,CUE.shot-.8,CUE.shot);const live=t<CUE.shot-.8||t>=CUE.return;
      basketball(live?420+80*Math.sin(t*1.6):650+215*u,live?345+Math.abs(Math.sin(t*7))*65:310-190*Math.sin(Math.PI*u)+u*8,13);
      // An icon-only score strip. No numerals, letters or pseudo-writing.
      ctx.fillStyle="#263544";ctx.fillRect(319,15,385,47);shoe(350,37,"#a6d9ec");basketball(526,39,12);
      const winner=t>=CUE.shot&&t<CUE.return;
      for(let i=0;i<3;i++){circle(400+i*23,39,5,"#f5df8d");circle(574+i*23,39,5,i===2&&!winner?"#536271":"#f5df8d");}
      if(winner){circle(469,39,5,"#f5df8d");ctx.strokeStyle="#f5df8d";ctx.lineWidth=3;ctx.strokeRect(325,20,151,36);}
    }
    const blurry=(t>=Math.round(CUE.blur*FPS)/FPS&&t<26)||(t>=Math.round(CUE.reverse*FPS)/FPS&&t<Math.round(CUE.siblings*FPS)/FPS);
    dst.clearRect(0,0,1024,576);dst.filter=blurry?"blur(9px)":"none";
    dst.drawImage(source,-(blurry?10:0),-(blurry?6:0),blurry?1044:1024,blurry?588:576);dst.filter="none";texture.needsUpdate=true;
  }
  const pov=group(living.group,"foreground-corrective-frame",0,1.33,.74),pb=new Batch();
  for(const s of [-1,1])ring(pb,ink,.276,.018,s*.301,0,0);
  pb.box(ink,.065,.018,.018,0,.04,0);pb.flush(pov,{castShadow:false,receiveShadow:false});
  // Rim only: no optical miracle rays, no claim that a break corrects refractive error.
  const glint=group(living.group,"lens-catchlight",-.43,1.10,.79),gb=new Batch();
  gb.box(glow,.012,.105,.006,0,0,0);gb.box(glow,.075,.012,.006,0,0,0);gb.flush(glint,{castShadow:false,receiveShadow:false});
  glint.traverse(o=>o.layers.set(NOINK));
  // Reuse the shared front/profile/rear artwork, with folded legs authored locally.
  // No below-floor actor trick: the seated soles really rest on the rug.
  const director=new CameraDirector(PLAN.shots,PLAN.kicks);
  function seated(identity:CharacterIdentity,x:number) {
    const canvas=document.createElement("canvas"),art=document.createElement("canvas");
    canvas.width=600;canvas.height=1000;art.width=600;art.height=1000;
    art.getContext("2d",{willReadFrequently:true});
    const g=canvas.getContext("2d",{willReadFrequently:true})!;
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;
    const geo=new T.PlaneGeometry(1,1);geo.translate(0,.435,0);
    const card=mesh(living.group,geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),x,.035,-.65);
    card.name=`seated-${identity.id}`;card.layers.set(NOINK);card.castShadow=false;
    const h=identity.heightM*1.12;card.scale.set(h*.6,h,1);
    const silhouette=SILHOUETTES[identity.build],hh=2*silhouette.a*.95;
    const cut=935-silhouette.legs*hh,shift=878-cut;
    let cache="";
    function update(t:number,cam:T.Vector3,visible:boolean) {
      card.visible=visible;if(!visible)return;
      card.rotation.y=Math.atan2(cam.x-x,cam.z+.65);
      const turn=computeTurnaround(card.position,Math.PI,cam),fan=identity.id==="aya";
      const blink=(t+(fan?.43:0))%3.7>3.58;
      const pose:EvaluatedActorPose={turn,stretchY:1,torsoLean:0,headTilt:fan&&t>=CUE.idol?Math.round(.06*Math.sin((t-CUE.idol)*3)*60)/60:0,gazeX:0,gazeY:0,
        brow:fan?"raised":t>=CUE.mother?"furrowed":"raised",eye:blink?"blink":fan?"happyArc":t<CUE.mother?"wide":"squint",
        mouth:fan?"smile":t<CUE.mother?"aweO":"concentrate",hopY:0,secondaryLag:0};
      const key=JSON.stringify([turn,pose.eye,pose.mouth,pose.brow,Math.round(pose.headTilt*60)]);
      if(key===cache)return;cache=key;
      art.getContext("2d")!.reset();drawCharacterRig(art,identity,pose,1);g.reset();g.lineCap="round";g.lineJoin="round";
      for(const side of [-1,1]) {
        for(const [color,width] of [["#281825",24],[identity.pantsColor??"#496c83",14]] as const){
          g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(300+side*46,854);g.lineTo(300+side*116,904);g.lineTo(300-side*48,930);g.stroke();
        }
      }
      g.drawImage(art,0,0,600,cut,0,shift,600,cut);
      g.fillStyle="#281825";for(const side of [-1,1]){g.beginPath();g.ellipse(300+side*48,931,22,9,0,0,Math.PI*2);g.fill();}
      tex.needsUpdate=true;
    }
    return {card,update};
  }
  const seatedBoy=seated(FLOOR_CAST.boy,-.55),seatedSister=seated(FLOOR_CAST.sister,.55);
  living.onTick=(t)=>{
    broadcast(t>=CUE.return?t-(FRAMES-1)/FPS:t);
    pov.visible=t>=Math.round(CUE.payoff*FPS)/FPS&&t<Math.round(CUE.brother*FPS)/FPS;
    glint.visible=t>=CUE.home+.2&&t<CUE.home+.65;
    glint.scale.setScalar(Math.max(.001,Math.sin(Math.PI*ease(t,CUE.home+.2,CUE.home+.65))));
    const cam=director.evaluate(t,FPS).pos;
    seatedBoy.update(t,cam,FLOOR_WINDOWS.some(([a,b])=>t>=a&&t<b));
    seatedSister.update(t,cam,t>=FLOOR_WINDOWS[1][0]&&t<FLOOR_WINDOWS[1][1]);
  };

  const clinic=stage("clinic");
  const {batch:c}=buildInteriorRoom(clinic.group,clinic.practicals,{width:10,depth:8,height:4.2,wallColor:"#d9e6df",dadoColor:"#789da1",floorStyle:"checker",hasBackWindow:true,pendantLampPos:[-2.7,3.6,-2.6],pendantColor:"#edf5e4",pendantIntensity:.7});
  // Instrument table behind the performers. No barrier through their bodies.
  desk(c,0,-.45,1.05,.55,.83);chair(c,-.65,.8,blue);
  c.box(wood,1.35,1.30,.45,-2.7,.65,-3.35);c.box(cream,1.23,1.15,.025,-2.7,.66,-3.10);
  for(const x of [-3,-2.4])c.box(ink,.045,.05,.035,x,.73,-3.07);
  for(let i=0;i<5;i++){c.cyl(colors[i],.065,.065,.18,-3.2+i*.23,1.44,-3.3,14);c.cyl(cream,.069,.069,.04,-3.2+i*.23,1.55,-3.3,14);}
  plant(c,3.65,1.2,.7);plant(c,-3.7,-2.7,.6);
  c.box(cream,1.14,1.43,.08,1.35,2.04,-3.4);c.box(ink,1.02,1.31,.025,1.35,2.04,-3.345);
  // Landolt-like shape chart, exclusively rings with gaps. Not eye-chart letters.
  for(let row=0;row<4;row++)for(let col=0;col<3;col++){
    const r=.095-row*.019;
    c.add(new T.TorusGeometry(r,.012-row*.0015,6,24,Math.PI*1.65),cream,{tr:g=>g.rotateZ((row+col)*Math.PI/2).translate(1.10+col*.25,2.48-row*.28,-3.32)});
  }
  for(const x of [-2.5,-1.6]){chair(c,x,-1.8,teal);c.box(cream,.34,.02,.25,x,.49,-1.8);}
  c.box(wood,1.35,.06,.35,2.8,1.07,-3.3);for(let i=0;i<7;i++)book(c,2.24+i*.16,1.10,-3.25,colors[i%6],.27+(i%2)*.07);
  c.flush(clinic.group);
  const trial=group(clinic.group,"trial-frame",.25,1.28,-.25),tr=new Batch();frames(tr,0,0,0);tr.flush(trial);
  for(const s of [-1,1])mesh(trial,new T.CircleGeometry(.125,32),glass,s*.17,0,.006);
  const stand=new Batch();stand.cyl(ink,.13,.16,.035,.25,.89,-.26,20);stand.cyl(gold,.015,.022,.35,.25,1.07,-.26,10);stand.flush(clinic.group);
  // Tabletop anterior-eye demonstration. A blink redistributes surface tear film only.
  const model=group(clinic.group,"blink-model",.10,1.55,-.20),eb=new Batch();
  eb.sph(cream,.47,0,0,0,1.35,.77,.35,28);eb.sph(teal,.20,0,0,.152,1,.98,.18,24);eb.sph(ink,.095,0,0,.187,1,1,.12,20);
  ring(eb,ink,.47,.012,0,0,.08);eb.flush(model);
  const base=new Batch();base.box(teal,.65,.14,.37,.1,.88,-.24);base.cyl(gold,.028,.035,.20,.1,1.05,-.24,12);base.flush(clinic.group);
  const lid=mesh(model,new T.SphereGeometry(.48,30,18,0,Math.PI*2,0,Math.PI/2),mat("#d8a086"));lid.scale.set(1.35,.77,.37);
  const filmMaterial=new T.MeshBasicMaterial({color:"#a5e1ec",transparent:true,opacity:.12,depthWrite:false});
  const film=mesh(model,new T.SphereGeometry(.475,28,18),filmMaterial);film.scale.set(1.35,.77,.36);film.castShadow=false;film.layers.set(NOINK);
  const sheen=group(model,"tear-film-sheen",0,0,.191),sh=new Batch();
  for(let i=0;i<3;i++)sh.box(glow,.018,.13-i*.025,.008,-.22+i*.045,.07+i*.035,0,0,.2);sh.flush(sheen,{castShadow:false,receiveShadow:false});
  clinic.onTick=t=>{
    model.visible=(t>=Math.round(CUE.fatigue*FPS)/FPS&&t<CUE.discomfort)||(t>=68.5&&t<71.53);
    const demo=t>=68.5,at=demo?Math.round(CUE.restBlink*FPS)/FPS:Math.round(CUE.blink*FPS)/FPS;
    const phase=demo?(t-at)%1.15:t-at;
    const close=phase>=0&&phase<.24?Math.sin(Math.PI*phase/.24):0;
    lid.rotation.x=Math.PI*(-.48+.98*close);lid.position.y=.025;
    const sheenAmount=demo?ease(t,at+.1,at+.24):.22+.78*(1-ease(t,CUE.fatigue,CUE.blinkSentence));
    filmMaterial.opacity=.04+.13*sheenAmount;sheen.scale.setScalar(.35+.65*sheenAmount);
    trial.rotation.y=-.20+.45*ease(t,CUE.glasses,CUE.glasses+.8);trial.visible=t<CUE.fatigue||t>=CUE.exam;
  };

  const school=stage("school");
  const {batch:s}=buildInteriorRoom(school.group,school.practicals,{width:10,depth:8,height:4.1,wallColor:"#dfd8b6",dadoColor:"#85a49b",hasBackWindow:true,pendantLampPos:[-2.8,3.6,-2.6],pendantIntensity:.6});
  s.box(wood,3.3,1.29,.10,0,2.01,-3.45);s.box(mat("#3c6357"),3.1,1.10,.11,0,2.01,-3.38);
  // Shape exercises replace readable classroom text.
  for(let i=0;i<5;i++){ring(s,cream,.052-i*.005,.007,-.70+i*.33,2.13,-3.31);s.box(cream,.08,.008,.01,-.70+i*.33,1.88,-3.31,0,i*.2);}
  s.box(wood,3.38,.06,.20,0,1.33,-3.31);s.box(cream,.07,.018,.025,.62,1.38,-3.26);
  for(const x of [-2,0,2])for(const z of [-1.9,-.55]){desk(s,x,z,.91,.56,.71);chair(s,x,z+.54,blue);s.box(cream,.24,.018,.28,x-.1,.76,z);s.box(colors[(x+2)%6],.12,.05,.20,x+.23,.78,z);}
  plant(s,-3.8,-2.8,.6);s.box(wood,.88,.83,.46,3.4,.42,-2.5);
  for(let i=0;i<5;i++)book(s,3.08+i*.15,.88,-2.5,colors[i],.25+(i%2)*.08);
  // Exterior is a second camera zone in the school set, physically outside the enclosed classroom.
  s.box(mat("#92b29d"),8,.17,9,9,-.12,0);s.box(mat("#73808c"),7,.02,2.3,9,-.018,-.95);
  for(let i=0;i<9;i++)s.box(cream,.30,.009,1.85,7.45+i*.4,.001,-.95);
  for(const z of [.32,-2.23]){s.box(cream,7,.11,.20,9,.03,z);s.box(mat("#ccbfa3"),7,.06,1.1,9,.0,z+(z<0?-.6:.6));}
  for(const x of [6.2,12.1]){s.cyl(wood,.10,.14,1.55,x,.75,-3.1,10);s.sph(green,.64,x,1.95,-3.1,1,1.25,.85,16);}
  // School gate, low fence and backpack silhouettes establish location without signs.
  for(const x of [6,12.3])s.box(teal,.18,2.3,.18,x,1.15,-3.8);
  s.box(teal,6.5,.18,.18,9.15,2.37,-3.8);
  for(let i=0;i<13;i++)s.box(cream,.045,.70,.045,6.3+i*.47,.35,-4.0);
  for(const y of [.15,.58])s.box(wood,6.2,.04,.05,9.1,y,-4.0);
  s.box(red,.34,.43,.19,8.0,.25,-3.13);ring(s,ink,.08,.014,8,.50,-3.13);
  s.flush(school.group);
  const leaf=group(school.group,"street-leaves",12.1,1.92,-3.1),le=new Batch();
  for(let i=0;i<4;i++)le.sph(gold,.06,(i-1.5)*.17,.12*Math.sin(i),.1,1.4,.32,.5,10);le.flush(leaf);
  school.onTick=t=>{leaf.rotation.z=.025*Math.sin(t*1.4);};
  // ponytail: demonstrations are self-running props; no unused hand sockets or physics layer.
  const sets=[living,clinic,school];sets.forEach(s=>s.onTick?.(0,0));return sets;
}
