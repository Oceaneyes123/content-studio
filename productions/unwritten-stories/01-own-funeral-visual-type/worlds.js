import * as T from "three";
import {facetLettering,materialFacets} from "./scene-type.js";
import {applyHandheld} from "./handheld-camera.js";
import {expressionCue,createStoryActing,ACTING_INTENT} from "./story-acting.js";
import {enrichEnvironment,LIGHT_PRESETS} from "./environment-design.js";
import {composeCamera,COVERAGE} from "./camera-design.js";
import {createLowPolyActor} from "../../../channels/unwritten-stories/characters/lowpoly-cast.js";
const timeline=await (await fetch("./timing.json")).json();
const W=640,H=360,V=(x,y,z)=>new T.Vector3(x,y,z), rgb=(c)=>new T.MeshStandardMaterial({color:c,roughness:.86,flatShading:true});
const sc=new T.Scene();sc.background=new T.Color(0x151b25);sc.fog=new T.Fog(0x151b25,8,30);
const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});ren.setPixelRatio(1);ren.setSize(W,H);ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.16;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const screen=document.querySelector("#screen"),ctx=screen.getContext("2d"),cam=new T.PerspectiveCamera(43,W/H,.06,50);
const hemi=new T.HemisphereLight(0xbcd6fc,0x624e42,2.0);sc.add(hemi);
const key=new T.DirectionalLight(0xffdab0,2.2);key.position.set(-4,6,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;key.shadow.camera.near=0.5;key.shadow.camera.far=19;key.shadow.bias=-.00055;key.shadow.normalBias=.018;key.shadow.radius=2;sc.add(key);
const rim=new T.DirectionalLight(0x6a9ce0,1.4);rim.position.set(3,3,-4);sc.add(rim);const softFill=new T.DirectionalLight(0xa7c1ce,.48);softFill.position.set(4,3,5);sc.add(softFill);
const matCache=new Map();function M(c){if(!matCache.has(c))matCache.set(c,rgb(c));return matCache.get(c);}
function box(g,x,y,z,w,h,d,c){let m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);g.add(m);return m;}
function ball(g,x,y,z,r,c,n=7){let m=new T.Mesh(new T.IcosahedronGeometry(r,0),M(c));m.position.set(x,y,z);g.add(m);return m;}
function cylinder(g,x,y,z,r,h,c,n=8){let m=new T.Mesh(new T.CylinderGeometry(r,r,h,n),M(c));m.position.set(x,y,z);g.add(m);return m;}
function textTex(lines,bg="#e6d8ba",fg="#322721",draw=null,kind="paper"){
 const a=document.createElement("canvas"),wide=kind==="plaque";a.width=wide?960:512;a.height=wide?200:512;let c=a.getContext("2d");
 c.fillStyle=bg;c.fillRect(0,0,a.width,a.height);materialFacets(c,a.width,a.height,kind);if(draw)draw(c);
 if(wide){c.strokeStyle="#8d7f65";c.lineWidth=4;c.strokeRect(12,12,a.width-24,a.height-24);facetLettering(c,lines[0],a.width/2,130,{color:fg,height:69,maxWidth:880,style:"plaque"});}
 else lines.forEach((l,i)=>facetLettering(c,l,256,draw?394+i*49:145+i*53,{color:fg,height:i===0?38:24,maxWidth:kind==="drawing"?452:390,style:kind==="screen"?"screen":kind==="drawing"?"hand":i===0?"headline":"print"}));
 let tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function card(g,x,y,z,w,h,tex,rx=0){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.x=rx;g.add(m);return m;}
const groups=Array.from({length:7},()=>{let g=new T.Group();sc.add(g);return g;});
const [outside,hall,corridor,office,garage,childhood,hospital]=groups;
// Shot sets remain local and world scaled; positive Z is camera-facing.
function room(g,w,d,color=0x484340){box(g,0,-.06,-.3,w,.12,d,0x323235);box(g,0,1.65,-d/2,w,3.3,.15,color);box(g,-w/2,1.65,-.3,.15,3.3,d,color);box(g,w/2,1.65,-.3,.15,3.3,d,color);for(let i=-2;i<=2;i++)box(g,i*1.7,.008,-.2,.024,.012,d,0x68605b);box(g,0,.13,-d/2+.12,w,.18,.08,0x28282b);}
const specs={hero:["staff",{jacket:0x3f5661,shirt:0xb1a38b,pants:0x29313a,hair:0x2c211e}],mother:["mom",{jacket:0x504143,shirt:0x818276,hair:0x77695d,hairAccent:0xaca29b}],aunt:["mom",{jacket:0x625248,shirt:0x9c9890,hair:0x40332c}],mechanic:["dad",{jacket:0x53493b,shirt:0xbab29b,pants:0x303830,hair:0x332b24}],lucy:["ben",{shirt:0xb78c45,jacket:0xb78c45,hair:0x403027,pants:0x353e4b,shoe:0x74604b,hoodie:false}],mourner:["mom",{jacket:0x444755,hair:0x493e31}],aaron:["staff",{jacket:0x635444,shirt:0xb1a38b,pants:0x29313a,hair:0x2c211e}],boyA:["ben",{shirt:0xc58b44,jacket:0xc58b44,hair:0x2c211e}],boyD:["ben",{shirt:0x3f5661,jacket:0x3f5661,hair:0x2c211e}],colleague:["staff",{skin:0x986040,shirt:0x8a8972,jacket:0x56645b,hair:0x493f2e,headScale:[.95,1.09,.93]}],guestA:["staff",{skin:0xb18165,jacket:0x484748,shirt:0x8a8273,hair:0x54443a}],guestB:["mom",{skin:0xa56e52,jacket:0x554854,shirt:0x9d968b,hair:0x726459}]};
let curShot=null;let actors={};for(const [name,[kind,appearance]] of Object.entries(specs)){const a=createLowPolyActor(sc,kind,0,0,0,{appearance,performanceAt:t=>{const n=curShot?Number(curShot.id.slice(1)):0;const u=curShot?T.MathUtils.clamp((t-curShot.start)/(curShot.end-curShot.start),0,1):0;return expressionCue(name,n,u,t);}});actors[name]=a;}
// Capture a still from same faceted rig to make an accurate likeness in the memorial.
for(const g of groups)g.visible=false;for(const [n,a] of Object.entries(actors))a.root.visible=n==="hero";actors.hero.pose(0);cam.position.set(0,1.77,1.25);cam.lookAt(0,1.62,0);ren.render(sc,cam);
const portrait=document.createElement("canvas");portrait.width=180;portrait.height=240;portrait.getContext("2d").drawImage(ren.domElement,220,22,200,294,0,0,180,240);
function castPortrait(name){for(const [n,a] of Object.entries(actors))a.root.visible=n===name;const a=actors[name];a.root.position.set(0,0,0);a.root.rotation.y=0;a.pose(0);const y=a.face.getWorldPosition(V(0,0,0)).y;cam.position.set(0,y+.04,1.28);cam.lookAt(0,y-.09,0);ren.render(sc,cam);const c=document.createElement("canvas");c.width=180;c.height=240;c.getContext("2d").drawImage(ren.domElement,220,22,200,294,0,0,180,240);return c;}
const photoAaron=castPortrait("aaron"),photoMechanic=castPortrait("mechanic"),photoColleague=castPortrait("colleague"),photoLucy=castPortrait("lucy"),photoBoyA=castPortrait("boyA"),photoBoyD=castPortrait("boyD");
const notice=textTex(["DANIEL","IN LOVING MEMORY"],"#d5cabb","#382c25",c=>{c.drawImage(portrait,156,24,200,320);c.fillStyle="#251f24";c.beginPath();c.moveTo(128,26);c.lineTo(245,26);c.lineTo(123,158);c.closePath();c.fill();});
const photo=textTex(["GARAGE STAFF","FOUR YEARS TOGETHER"],"#c6b6a0","#2a2c31",c=>{c.fillStyle="#393d41";c.fillRect(54,30,404,305);[photoMechanic,photoAaron,photoColleague].forEach((im,i)=>c.drawImage(im,58+i*132,48,128,270));c.strokeStyle="#8b4032";c.lineWidth=5;c.beginPath();c.moveTo(248,130);c.lineTo(257,118);c.stroke();});
const certificate=(()=>{const a=document.createElement("canvas");a.width=a.height=512;let c=a.getContext("2d");c.fillStyle="#eee4cf";c.fillRect(0,0,512,512);c.strokeStyle="#827562";c.lineWidth=4;c.strokeRect(20,20,472,472);c.lineWidth=2;c.strokeRect(30,30,452,452);materialFacets(c,512,512);facetLettering(c,"DEATH CERTIFICATE",256,86,{color:"#303b3a",height:26,maxWidth:420,style:"headline"});facetLettering(c,"Official record",256,122,{color:"#303b3a",height:18,maxWidth:420});facetLettering(c,"AARON",256,237,{color:"#303b3a",height:48,maxWidth:420,style:"headline"});c.strokeStyle="#93866d";for(let y of [155,263,301,336,371]){c.beginPath();c.moveTo(66,y);c.lineTo(446,y);c.stroke();}c.fillStyle="#a28a55";c.beginPath();c.arc(407,420,29,0,Math.PI*2);c.fill();const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;return tex;})();
function bookPage(detail){const c=document.createElement("canvas");c.width=640;c.height=440;let ctx=c.getContext("2d");ctx.fillStyle="#b9aa88";ctx.fillRect(0,0,640,440);ctx.fillStyle="#ecdfbf";ctx.fillRect(12,8,303,423);ctx.fillRect(325,8,303,423);ctx.fillStyle="#968465";ctx.fillRect(315,5,10,432);materialFacets(ctx,640,440);facetLettering(ctx,"IN LOVING MEMORY",30,44,{align:"left",color:"#554638",height:19,maxWidth:267,style:"headline"});facetLettering(ctx,"Remembrances",344,44,{align:"left",color:"#554638",height:20,maxWidth:265,style:"headline"});let a=detail?["Always there.","Fixed our cars.","Never turned us away."]:["We’ll miss you.","A kind friend.","The best jokes."];let r=detail?["Always helped at","the garage.","Thank you, Daniel."]:["With sympathy,","Old friends,","Our prayers are","with the family."];a.forEach((x,i)=>facetLettering(ctx,x,34,105+i*62,{align:"left",color:"#554638",height:22,maxWidth:269,style:"hand"}));r.forEach((x,i)=>facetLettering(ctx,x,348,105+i*62,{align:"left",color:"#554638",height:22,maxWidth:252,style:"hand"}));for(let j=0;j<4;j++){ctx.strokeStyle="#bfaf8f";ctx.beginPath();ctx.moveTo(30,134+j*62);ctx.lineTo(296,134+j*62);ctx.stroke();ctx.beginPath();ctx.moveTo(346,134+j*62);ctx.lineTo(615,134+j*62);ctx.stroke();}const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;}
const guestbook=bookPage(false),garageBook=bookPage(true),programCover=textTex(["MEMORIAL","SERVICE"],"#e4d8bf","#554638");
const drawing=textTex(["ME     DAD    UNCLE"],"#fff0c8","#393c5a",c=>{c.lineWidth=11;c.strokeStyle="#575a76";for(let i=0;i<3;i++){let x=110+i*144,y=i===0?188:142;c.beginPath();c.arc(x,y,28,0,6.283);c.moveTo(x,y+29);c.lineTo(x,y+112);c.lineTo(x-31,y+170);c.moveTo(x,y+112);c.lineTo(x+31,y+170);c.moveTo(x-38,y+70);c.lineTo(x+38,y+70);c.stroke();}},"drawing");
const named=textTex(["AARON","IN LOVING MEMORY"],"#e1d6c0","#2b2424",c=>c.drawImage(portrait,157,24,200,320));const blankNotice=textTex(["",""],"#e1d6c0","#2b2424");
const phoneTex=textTex(["AARON","LUCY • SEVEN"],"#252e37","#e8dfc8",c=>{c.fillStyle="#364857";c.fillRect(20,25,472,310);c.drawImage(photoAaron,42,55,206,266);c.drawImage(photoLucy,262,55,206,266);},"screen");
const phoneProfile=textTex(["DANIEL","Profile picture"],"#252e37","#e8dfc8",c=>{c.fillStyle="#364857";c.fillRect(19,20,474,325);c.drawImage(portrait,158,24,198,320);},"screen");
const twinTex=textTex(["AGE TWELVE","DANIEL & AARON"],"#d7bda1","#493c31",c=>{c.drawImage(photoBoyD,38,36,210,290);c.drawImage(photoBoyA,264,36,210,290);});
// Exterior
room(outside,10,9,0x3d454b);box(outside,0,.02,2.8,10,.04,1.7,0x46535b);box(outside,0,1.6,-3.6,8.8,3.2,.35,0x4e4945);box(outside,0,2.52,-3.33,8.6,.18,.12,0x8e7d62);
for(let x of [-1.9,0,1.9]){box(outside,x,1.3,-3.32,1.6,2.15,.11,0x293e4b);box(outside,x-.83,1.3,-3.24,.06,2.25,.11,0x847b67);box(outside,x+.83,1.3,-3.24,.06,2.25,.11,0x847b67);box(outside,x,2.42,-3.24,1.72,.08,.11,0x847b67);}
card(outside,0,2.85,-3.37,2.2,.45,textTex(["FUNERAL HOME"],"#554b42","#e9d7b5",null,"plaque"));
box(outside,2.65,1.1,-2.8,1.12,1.4,.13,0x393329);const outsideNotice=card(outside,2.65,1.19,-2.72,.98,1.25,notice);box(outside,2.65,.22,-2.8,.08,.44,.1,0x372c26);
for(let x of [-4.2,4.1]){box(outside,x,.3,-2.75,.62,.6,.62,0x6f6254);for(let i=0;i<6;i++)ball(outside,x+.22*Math.sin(i*2),.72+.055*i,-2.73+.18*Math.cos(i),.23,0x3b5b54);}
// Main hall
room(hall,10,10,0x615751);box(hall,0,.1,-3.5,6,.2,2.3,0x51413a);box(hall,0,.12,0,1.95,.06,6.3,0x513b42);
for(let z of [0,1.15,2.3])for(let x of [-2.7,2.7]){box(hall,x,.47,z,2.1,.15,.6,0x443932);box(hall,x,.88,z+.25,2.1,.68,.1,0x4c3b31);for(let k of [-.8,.8])box(hall,x+k,.24,z,.12,.5,.45,0x312c29);}
const coffin=box(hall,0,.76,-3.35,2.35,.58,.84,0x594036);box(hall,0,1.02,-3.35,2.16,.13,.83,0x8d6950);box(hall,0,.37,-3.35,2.5,.26,1.1,0x40312a);for(let x of [-.73,.73])box(hall,x,.8,-2.9,.32,.065,.08,0xc4aa6c);
const stand=box(hall,-2.65,.72,-3.05,.12,1.44,.1,0x392e28);box(hall,-2.65,1.55,-3.05,.99,1.18,.09,0x382c25);const hallNotice=card(hall,-2.65,1.55,-2.99,.9,1.08,notice);
for(let x of [-3.85,3.85]){cylinder(hall,x,.7,-3.3,.25,1.4,0x70614e);for(let i=0;i<10;i++)ball(hall,x+Math.cos(i*2.4)*.4,1.42+Math.sin(i)*.08,-3.3+Math.sin(i*2.4)*.35,.17,i%3===0?0xe3c9ac:0xa4aa7c);}
for(let x of [-4.2,4.2]){box(hall,x,2.2,-4.82,.34,.5,.14,0xb49a64);box(hall,x,2.2,-4.72,.24,.38,.11,0xeac997);}
// Corridor with guestbook, photo.
room(corridor,8,9,0x57565c);for(let i=-2;i<=2;i++){let x=i*1.5;box(corridor,x,1.23,-4.3,1.15,2.42,.12,0x3c3330);box(corridor,x+.44,1.18,-4.2,.08,.07,.11,0xad9662);}
box(corridor,1,.9,-2.65,2.1,.13,.85,0x65503f);for(let x of [.1,1.9])box(corridor,x,.46,-2.65,.1,.92,.65,0x4e3b31);
box(corridor,.83,1.01,-2.62,.56,.06,.4,0x291f1e);let book=card(corridor,.83,1.046,-2.62,.52,.37,guestbook,-Math.PI/2);
const mechanicPhoto=card(corridor,-.35,1.35,-1.8,.72,.66,photo);mechanicPhoto.visible=false;
// Office
room(office,8,8,0x525b5f);box(office,0,.08,-.4,4.8,.12,3,0x514b49);
box(office,.9,.88,-2.65,2.2,.15,1.02,0x695342);for(let x of [-.05,1.85])box(office,x,.44,-2.65,.18,.9,.9,0x3d3533);
for(let i=0;i<4;i++){box(office,-3.05,.4+i*.58,-3.77,1.12,.12,.57,0x443e39);for(let j=0;j<4;j++)box(office,-3.46+j*.23,.66+i*.58,-3.72,.15,.39,.45,j%2?0x6b5c4e:0x414b51);}
box(office,-3.05,1.25,-3.8,1.25,2.4,.15,0x413b37);box(office,2.4,1.98,-3.85,1.66,1.03,.12,0x2a3e4e);for(let y of [1.67,1.95,2.23])box(office,2.4,y,-3.76,1.6,.04,.05,0x8a8270);
const paperwork=card(office,.62,.963,-2.58,.65,.7,certificate,-Math.PI/2);
const phoneBase=box(office,1.38,.99,-2.6,.26,.06,.42,0x20242d);const phone=card(office,1.38,1.026,-2.6,.23,.39,phoneTex,-Math.PI/2);
const art=card(office,-.12,1.33,-1.16,.7,.7,drawing);const twin=card(office,.85,1.35,-1.25,.7,.66,twinTex);art.visible=false;twin.visible=false;

// Flashback sets are separate from present-time scenes.
room(garage,10,10,0x45515a);box(garage,0,1.45,-4.8,4.6,2.9,.13,0x667279);for(let j=0;j<7;j++)box(garage,0,.38+j*.38,-4.7,4.6,.035,.1,0x343e45);
box(garage,2.1,.68,-2.3,2.5,.75,1.3,0x5c7c78);box(garage,2.15,1.2,-2.6,1.36,.65,1.06,0x3b4c54);box(garage,2.1,.55,-1.64,2.55,.18,.1,0x26343b);for(let x of [1.2,3]){const wh=cylinder(garage,x,.38,-1.61,.38,.19,0x242b32);wh.rotation.x=Math.PI/2;let hub=cylinder(garage,x,.38,-1.5,.16,.13,0xb5a58c);hub.rotation.x=Math.PI/2;}box(garage,-2.6,.9,-3.15,1.65,.16,.75,0x665549);for(let x of [-3.25,-1.95])box(garage,x,.45,-3.15,.14,.9,.6,0x423c35);for(let i=0;i<6;i++)box(garage,-3.15+i*.22,1.12,-3.14,.13,.32,.13,0x8e897b);
room(childhood,8,8,0x7e7162);box(childhood,0,.025,-.3,4.8,.06,3.7,0x77604e);for(let x of [-2.1,2.1]){box(childhood,x,.45,-2.5,1.5,.45,1.8,0x715445);box(childhood,x,.72,-2.45,1.42,.18,1.68,x<0?0x64818c:0xaa7853);box(childhood,x,.86,-3.02,1.05,.19,.4,0xe3cbb0);}card(childhood,0,2.2,-3.9,1.3,1,twinTex);
room(hospital,8,8,0x637273);box(hospital,1.1,.55,-2.35,2.1,.14,1.15,0x90a4a3);for(let x of [.3,1.9])box(hospital,x,.28,-2.35,.13,.55,1,0x40575b);box(hospital,1.1,.71,-2.35,1.98,.2,1.05,0xd9dbce);box(hospital,1.35,.86,-2.42,1.35,.14,.84,0x6e8b91);box(hospital,.32,.87,-2.35,.38,.18,.62,0xf0e6d4);box(hospital,1.15,.43,-1.16,.6,.14,.57,0x6b7d7d);box(hospital,1.15,.83,-1.41,.6,.7,.09,0x7b8f8e);for(let x of [.91,1.39])box(hospital,x,.18,-1.15,.07,.36,.45,0x3a5055);box(hospital,2.65,1.05,-3.1,.65,.8,.7,0x788a86);box(hospital,2.65,1.56,-3.1,.48,.26,.09,0x263940);box(hospital,-2.1,1.9,-3.9,2.4,1.2,.1,0x415a70);for(let y of [1.5,1.9,2.3])box(hospital,-2.1,y,-3.83,2.3,.043,.06,0xafad9a);
const scar=new T.Mesh(new T.BoxGeometry(.012,.045,.006),M(0x68433b));scar.position.set(.047,.088,.127);scar.rotation.z=-.42;actors.aaron.face.add(scar);

const productionDesign=enrichEnvironment(groups,actors,sc);
const storyActing=createStoryActing({T,groups,actors,props:{book,phone,phoneBase,mechanicPhoto,art,twin,hallNotice,programCover,drawing},poseActor,placeActor:setActor});
function stage(t,shot){const k=timeline.stageWords;let n=0;while(n<k.length&&shot.first>=k[n])n++;return n;}
function pick(t,list){let lo=0,hi=list.length-1;while(lo<hi){let m=Math.floor((lo+hi+1)/2);if(list[m].start<=t)lo=m;else hi=m-1;}return list[lo];}
const poseStates={};
function poseActor(n,overrides={}){const a=actors[n];const prev=poseStates[n]||{};const options={...prev,...overrides};poseStates[n]=options;a.root.updateMatrixWorld(true);a.pose(curTime,options);}
function setActor(n,x,z,angle,motion=0,pose={}){const a=actors[n];a.root.visible=true;a.root.position.set(x,0,z);a.root.rotation.y=angle;a.root.updateMatrixWorld(true);poseStates[n]={walk:Math.abs(motion),gaze:.13*Math.sin(curTime*.9+n.length),...pose};a.pose(curTime,poseStates[n]);}
function targetActor(name){const a=actors[name];const h=a.face.getWorldPosition(V(0,0,0));return V(a.root.position.x,h.y+.03,a.root.position.z);}
function captionLayout(text){ctx.font="bold 19px 'DejaVu Sans', Arial, sans-serif";let lines=[],line="";for(let w of text.split(" ")){let nx=(line?line+" ":"")+w;if(ctx.measureText(nx).width>555&&line){lines.push(line);line=w}else line=nx}if(line)lines.push(line);let widest=Math.max(...lines.map(l=>ctx.measureText(l).width)),pw=Math.min(602,Math.max(150,widest+36)),ph=lines.length*23+12,px=(W-pw)/2,py=H-14-ph;return{lines,widest,pw,ph,px,py}}
let curTime=0,captionsOn=true;
function seek(t,measureOnly=false){curTime=T.MathUtils.clamp(t,0,timeline.duration-.0001);curShot=pick(curTime,timeline.shots);let s=stage(curTime,curShot),text=curShot.text.toLowerCase(),num=Number(curShot.id.slice(1)),u=(curTime-curShot.start)/Math.max(.01,curShot.end-curShot.start),p=(1-Math.cos(Math.PI*u))/2;
groups.forEach(g=>g.visible=false);for(const [name,a] of Object.entries(actors)){a.root.visible=false;delete poseStates[name];}
let set=num<=2?0:num<=7?1:num<=10?0:num<=29?2:num<=38?1:num===40?1:num<=44?3:num<=46?4:num<=49?5:num===50?3:num<=52?6:num===53?1:num<=59?3:num<=72?3:1;groups[set].visible=true;
const light=LIGHT_PRESETS[set];sc.fog.color.set(light.bg);sc.background.copy(sc.fog.color);hemi.color.set(light.hemi);hemi.groundColor.set(light.ground);hemi.intensity=light.hi;key.color.set(light.key);key.intensity=light.ki;rim.color.set(light.rim);rim.intensity=light.ri;ren.toneMappingExposure=light.exposure;
softFill.intensity=set===3?.76:set===0?.33:.45;
if(set===1&&num>=73){hemi.intensity+=.16;key.intensity+=.18;rim.intensity-=.25;}if(set===3&&num>=60){key.color.set(0xffdfb5);hemi.intensity+=.13;}
let subject="hero",partner="mother",insert=null;
mechanicPhoto.visible=false;mechanicPhoto.scale.set(1,1,1);mechanicPhoto.rotation.y=0;art.visible=false;art.rotation.set(0,0,0);twin.visible=false;paperwork.visible=s===3;phoneBase.visible=phone.visible=s===4||num===56;book.material.map=num===18?garageBook:guestbook;phone.material.map=num>=54?phoneProfile:phoneTex;art.material.map=num>=64?drawing:programCover;art.scale.set(num>=64?.68:.43,num>=64?.68:.43,1);hallNotice.material.map=num>=75?named:(num===74&&p>.6?blankNotice:notice);hallNotice.rotation.y=num===74?.22*Math.sin(Math.PI*p):0;
if(set===0){setActor("hero",-1.65+1.6*p,-.6,1.18,1.6*p);if(num===2||/photograph|beneath|name|birthday/.test(text)&&num!==1)insert={pos:outsideNotice.position.clone(),size:2.1};}
if(set===1){if(num===40||num===53){insert={pos:hallNotice.position.clone(),size:1.85};setActor("mother",-2.05,-1.9,.5);}else if(num>=30&&num<=38){setActor("hero",-.85+.6*p,-1.5,.55,(/walked/.test(text)?.6*p:0));setActor("mother",.45,-1.65,-.65,0,{sit:num!==38,height:num===38?.88:.54,nod:.2*Math.sin(curTime*.7)});setActor("mechanic",2.1,-.3,-.2);partner="mother";if(/mother|she looked|she took|yes|she didn/.test(text))subject="mother";}else if(s===6){setActor("hero",-.98+.38*p,-2.1,.08,(/walked|front/.test(text)?.38*p:0));setActor("mother",.45,-1.65,-.65,0,{sit:true,height:.54});setActor("mechanic",2.15,-.22,-.2);setActor("aunt",2.7,1.1,-.05,0,{sit:true,height:.54});setActor("mourner",-2.9,1.2,.05,0,{sit:true,height:.54});if(num===75)insert={pos:hallNotice.position.clone(),size:1.9};if(/mechanic|whatever|friend/.test(text))subject="mechanic";}else{setActor("hero",-.8+.6*p,1.2,3.0,.6*p);setActor("mourner",.7,1.3,-1.45);setActor("mother",.45,-1.65,-.65,0,{sit:true,height:.54});partner="mourner";if(num===7){insert={pos:V(0,.85,-3.2),size:3.4};}if(num===3){subject="mother";partner="hero";}else if(/woman|whispered/.test(text))subject="mourner";}}
if(set===2){setActor("hero",-.85+.25*p,-1.45,.55,(/pulled|walked/.test(text)?.25*p:0));if(num<=19){setActor("aunt",.5,-1.06,-1.02,0,{nod:.10*Math.sin(curTime*2)});partner="aunt";if(/aunt|your mother|she glanced/.test(text))subject="aunt";}else{setActor("mechanic",.6,-1.5,-.65,0,{nod:.11*Math.sin(curTime*1.4)});partner="mechanic";if(/worked with|stranger|mechanic|held out/.test(text))subject="mechanic";}
if(num===16||num===18)insert={pos:book.position.clone(),size:1.6,top:true};
if(num===25||num===26){mechanicPhoto.visible=true;const hp=actors.mechanic.arms[0].hand.getWorldPosition(V(0,0,0));mechanicPhoto.position.copy(hp).add(V(0,.10,.14));insert={pos:mechanicPhoto.position.clone(),size:1.2};}}
if(set===3){setActor("hero",-.82+.1*p,-1.06,.65,0,{bend:/sat beside|floor/.test(text)?.05:0});setActor("mother",.82,-1.45,-.6,0,{nod:.1*Math.sin(curTime*1.8)});if(s===5){setActor("lucy",.45,-.1,-.45,0,{nod:.14*Math.sin(curTime*1.4)});if(num>=70){setActor("hero",-.62,-.12,.65,0,{sit:true,height:.33,nod:.12*Math.sin(curTime*1.5)});}partner="lucy";if(/lucy|little girl|dad said|her hands|she frowned/.test(text))subject="lucy";if(num===60||num===64){art.visible=true;const hp=actors.lucy.arms[0].hand.getWorldPosition(V(0,0,0));art.position.copy(hp).add(V(0,.15,.20));insert={pos:art.position.clone(),size:num===64?.78:1.2};}if(num===70||num===71){twin.visible=true;const a=actors.hero;const center=a.root.localToWorld(V(.08,num===70?.93:.65,.49));twin.position.copy(center);poseActor("hero",{sit:true,height:.33,targets:[center.clone().add(V(-.26,-.13,-.07)),center.clone().add(V(.26,-.13,-.07))],nod:.06*Math.sin(curTime*1.2)});if(num===70)insert={pos:twin.position.clone(),size:1.18};}}
if(num===39)insert={pos:paperwork.position.clone(),size:1.36,top:true};if((num===42||num===43||num===53||num===54)&&set===3)insert={pos:phone.position.clone(),size:1.05,top:true};
if(/mother|she looked|she stood|she had|she said|she'd|her eyes|hospital/.test(text)&&!insert)subject="mother";if(!actors[partner].root.visible)partner="mother";}
if(set===4){setActor("aaron",.25+.2*p,-1.25,.3,.2*p);setActor("mechanic",-1.65,-1.3,.8);subject="aaron";partner="mechanic";}
if(set===5){setActor("boyA",-.72,-1.24,.5);setActor("boyD",.65,-1.22,-.5);subject="boyA";partner="boyD";}
if(set===6){setActor("aaron",1.15,-1.12,.4,0,{sit:true,height:.52,bend:.15});setActor("mother",-.2,-1.1,.9);subject="aaron";partner="mother";}
const speakerByShot={6:"mourner",12:"aunt",13:"hero",15:"aunt",21:"mechanic",23:"hero",24:"mechanic",31:"hero",33:"mother",34:"hero",37:"hero",38:"mother",41:"hero",44:"mother",57:"hero",59:"mother",61:"lucy",63:"lucy",65:"lucy",67:"hero",68:"lucy",69:"hero",77:"hero",78:"mechanic",79:"mechanic"};
if(speakerByShot[num]&&actors[speakerByShot[num]].root.visible){subject=speakerByShot[num];if(set===2)partner=subject==="hero"?(num<=19?"aunt":"mechanic"):"hero";if(set===3)partner=subject==="hero"?(num>=60?"lucy":"mother"):"hero";if(set===1)partner=subject==="hero"?(num>=73?"mechanic":"mother"):"hero";}
const gestureShots=new Set([6,12,13,15,21,23,24,31,33,34,37,38,41,44,57,59,61,63,65,67,68,69,77,78,79]);const speaking=gestureShots.has(num)&&actors[subject]?.root.visible;
if(speaking){const a=actors[subject];a.root.updateMatrixWorld(true);let wave=.5-.5*Math.cos(2*Math.PI*u);let side=(num%2?1:-1);let rhythm=([6,13,33,41,61,68].includes(num)?0.35:[23,34,37,77,78].includes(num)?1.13:.76);let y0=([44,61,63,65,67,68,69].includes(num)?1.03:1.12);let v=a.root.localToWorld(V(side*(.25+.09*wave*rhythm),y0+.18*wave*rhythm,.21+.12*wave*rhythm));let targets=side===-1?[v,undefined]:[undefined,v];let inQuote=false;let quoted=timeline.words.slice(curShot.first,curShot.last).filter(w=>{if(w.word.includes("“"))inQuote=true;const yes=inQuote;if(w.word.includes("”"))inQuote=false;return yes;});poseActor(subject,{gaze:.12*Math.sin(curTime*.8),nod:.13*Math.sin(curTime*1.7),targets,words:quoted});}
let target=targetActor(subject),pos,focus;
if(insert){focus=insert.pos.clone();if(insert.top){const dist=insert.size*1.23;pos=V(focus.x-.12+.11*p,focus.y+dist,focus.z+.12);}else{pos=V(focus.x-.20+.20*p,focus.y+.10,focus.z+insert.size);}}
else{const mode=num%5;const a=actors[subject],alt=actors[partner];let other=alt?.root.visible?targetActor(partner):null;const height=target.y;const z=target.z;const x=target.x;if(mode===0&&other){focus=V((x+other.x)/2,1.12,(z+other.z)/2);pos=V(focus.x+2.35-.26*p,1.78,focus.z+3.5-.38*p);}else if(mode===1){focus=V(x,height-.12,z);pos=V(x-.78+.24*p,height+.12,z+1.72-.18*p);}else if(mode===2){focus=V(x,height-.17,z);pos=V(x+.92-.18*p,height+.42,z+2.1-.29*p);}else if(mode===3){focus=V(x,1.15,z-.1);pos=V(x-2.8+.4*p,1.9,z+3.6-.2*p);}else{focus=V(x,1.2,z-.05);pos=V(x+.65-.2*p,1.5,z+2.17+.12*p);}}
if(num===74||num===76){const a=actors.hero;a.root.position.x=-1.85;a.root.position.z=-2.24;a.root.rotation.y=-.75;a.root.updateMatrixWorld(true);poseActor("hero",{targets:[V(-2.13,1.28+.08*p,-2.70),undefined],nod:.12});}
if(num===78){const a=actors.mechanic;a.root.updateMatrixWorld(true);poseActor("mechanic",{targets:[a.root.localToWorld(V(-.37,1.43+.14*p,.13)),undefined],nod:.1});}
const actionState=storyActing.apply({n:num,set,u,t:curTime,subject,partner,insert});insert=actionState.insert;
productionDesign.update(num,set,actors,u,actionState.dropPoint);
const visibleActors=Object.entries(actors).filter(([n,a])=>a.root.visible);let closePairs=[];for(let i=0;i<visibleActors.length;i++)for(let j=i+1;j<visibleActors.length;j++){let [n,a]=visibleActors[i],[m,b]=visibleActors[j];let d=Math.hypot(a.root.position.x-b.root.position.x,a.root.position.z-b.root.position.z);if(d<.34)closePairs.push({a:n,b:m,rootSeparation:d});}
const shotDesign=composeCamera({num,set,p,u,actors,subject,partner,insert,defaultPosition:pos,defaultFocus:focus});
cam.fov=shotDesign.fov;cam.updateProjectionMatrix();
const evidenceRecipes=new Set(["notice","guestbook","photo","scar","paperwork","phone","drawing","childPhoto","coffin"]);
const actionRecipes=new Set(["walkProfile","exteriorWide","entryFollow","flowerTilt","corridorWide","returnWide","noticeAction","exiting","garageWide","hospitalWide","doorway"]);
const strength=insert||evidenceRecipes.has(shotDesign.recipe)?.32:actionRecipes.has(shotDesign.recipe)?.68:.9;
const cameraMotion=applyHandheld(cam,shotDesign.position,shotDesign.focus,curTime,strength);
if(measureOnly)return {shot:curShot.id,set,recipe:shotDesign.recipe,t:curTime,...cameraMotion};
ren.render(sc,cam);
ctx.drawImage(ren.domElement,0,0,W,H);
// Faceted low-poly typography: high contrast angular matte panel; exact caption data unchanged.
function facetPanel(x,y,w,h,cut,fill){ctx.beginPath();ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+cut);ctx.lineTo(x+w,y+h-cut);ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
if(captionsOn){let c=pick(curTime,timeline.captions);let {lines,widest,pw,ph,px,py}=captionLayout(c.text);
facetPanel(px,py,pw,ph,8,"rgba(13,21,27,.90)");ctx.fillStyle="rgba(166,136,86,.85)";ctx.beginPath();ctx.moveTo(px+8,py);ctx.lineTo(px+pw-8,py);ctx.lineTo(px+pw-10,py+2);ctx.lineTo(px+10,py+2);ctx.fill();ctx.fillStyle="#fff1d6";ctx.textAlign="center";lines.forEach((l,i)=>ctx.fillText(l,W/2,py+19+i*23))}
return {shot:curShot.id,stage:s,set,recipe:shotDesign.recipe,insert:!!insert,t:curTime,cameraMotion,actingIntent:actionState.intent,contacts:actionState.contacts,closePairs,actorRoots:visibleActors.map(([name,a])=>({name,pos:a.root.position.toArray(),yaw:a.root.rotation.y}))};
}
window.episode={duration:timeline.duration,shotCount:timeline.shots.length,coverage:COVERAGE,actingIntent:ACTING_INTENT,cameraProbe(t){return seek(t,true)},captionQA(){const cards=timeline.captions.map(c=>{let p=captionLayout(c.text);return{...p,text:c.text,matched:p.lines.join(" ")===c.text,valid:p.lines.length>0&&p.widest<=p.pw-36+.001&&p.px>=0&&p.px+p.pw<=W+.001&&p.py>=32&&p.py+p.ph<=H}});return{count:cards.length,failed:cards.filter(c=>!c.valid||!c.matched),maxLines:Math.max(...cards.map(c=>c.lines.length)),widest:Math.max(...cards.map(c=>c.widest)),minY:Math.min(...cards.map(c=>c.py))}},seek,frames(times){return times.map(t=>{seek(t);return screen.toDataURL("image/jpeg",.91).split(",")[1];});},sample(t){return {...seek(t),jpg:screen.toDataURL("image/jpeg",.93).split(",")[1]};}};
const audioEl=document.querySelector("#audio"),seekEl=document.querySelector("#seek"),timecodeEl=document.querySelector("#timecode"),muteEl=document.querySelector("#muteToggle");
const fmtTime=s=>{const sec=Math.max(0,Math.floor(s));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");};
if(seekEl)seekEl.max=String(timeline.duration);
if(timecodeEl)timecodeEl.textContent=fmtTime(0)+" / "+fmtTime(timeline.duration);
let playing=false,last=performance.now();
function loop(now){if(playing){const next=(audioEl&&!audioEl.paused&&!audioEl.ended)?audioEl.currentTime:curTime+Math.min(.1,(now-last)/1000);seek(next);if(seekEl)seekEl.value=curTime;if(timecodeEl)timecodeEl.textContent=fmtTime(curTime)+" / "+fmtTime(timeline.duration);if(curTime>=timeline.duration-.01||(audioEl&&audioEl.ended)){playing=false;if(audioEl)audioEl.pause();}}last=now;requestAnimationFrame(loop);}
document.querySelector("#play").onclick=()=>{playing=!playing;if(audioEl){if(playing){if(Math.abs(audioEl.currentTime-curTime)>.05)audioEl.currentTime=curTime;audioEl.play().catch(()=>{});}else{audioEl.pause();}}};
if(seekEl)seekEl.oninput=e=>{playing=false;const t=Number(e.target.value);if(audioEl){audioEl.pause();audioEl.currentTime=t;}seek(t);if(timecodeEl)timecodeEl.textContent=fmtTime(curTime)+" / "+fmtTime(timeline.duration);};
document.querySelector("#captionToggle").onchange=e=>{captionsOn=e.target.checked;seek(curTime);};
if(muteEl)muteEl.onchange=e=>{if(audioEl)audioEl.muted=e.target.checked;};
if(new URLSearchParams(location.search).has("render"))document.querySelector("#controls").hidden=true;seek(0);requestAnimationFrame(loop);
