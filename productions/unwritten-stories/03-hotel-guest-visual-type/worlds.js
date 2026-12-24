import {facetLettering, materialFacets} from "./scene-type.js";
import {applyHandheld} from "./handheld-camera.js";
import {createHotelActing, expressionCue, ACTING_SHOTS} from "./story-acting.js";
import * as T from "three";
import {createLowPolyActor} from "../../../channels/unwritten-stories/characters/lowpoly-cast.js";
const tl=await(await fetch("./timing.json")).json(),W=640,H=360,V=(x,y,z)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp;
const sc=new T.Scene();sc.background=new T.Color(0x17212d);sc.fog=new T.Fog(sc.background,9,25);
const ren=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});ren.setSize(W,H);ren.setPixelRatio(1);ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
const cam=new T.PerspectiveCamera(45,W/H,.04,50), screen=document.querySelector("#screen"),ctx=screen.getContext("2d");
const hemi=new T.HemisphereLight(0xc3d3e5,0x4a4139,1.7),key=new T.DirectionalLight(0xffd7ad,2.4),rim=new T.DirectionalLight(0x70b6dd,1.3);key.position.set(-3,3.4,4);rim.position.set(3,3,-2);sc.add(hemi,key,rim);
const mats=new Map();function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.86}));return mats.get(c)}
function box(g,x,y,z,w,h,d,c){let m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);g.add(m);return m}
function cyl(g,x,y,z,r,h,c,n=8){let m=new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat(c));m.position.set(x,y,z);g.add(m);return m}
// Story-prop textures only; the scene overlay/caption canvas never uses this function.
function tex(lines,bg="#e3dac7",fg="#3b3023"){
  let can=document.createElement("canvas");let kind="paper",type="print",w=512,h=256;
  const head=lines[0]||"", hasText=lines.some(Boolean);
  // Keep the empty window panes exactly as painted; no lettering or new material details.
  if(!hasText){can.width=w;can.height=h;let c=can.getContext("2d");c.fillStyle=bg;c.fillRect(0,0,w,h);let t=new T.CanvasTexture(can);t.colorSpace=T.SRGBColorSpace;return t}
  // Match native sign aspect ratios to prevent stretched type on wide headers.
  if(bg==="#4b3b2a"){w=1024;h=144;kind="plaque";type="headline"}
  else if(bg==="#44382e"){w=768;h=152;kind="plaque";type="headline"}
  else if(bg==="#524331"){w=1008;h=140;kind="plaque";type="plaque"}
  else if(bg==="#504538"){w=768;h=156;kind="plaque";type="plaque"}
  else if(bg==="#1b302c"||bg==="#552729"){kind="screen";type="screen";if(bg==="#552729")h=336}
  else if(/^\d+$/.test(head)){kind="plaque";type="plaque";h=288}
  else if(bg==="#625645"||bg==="#65756a"){kind="plaque";type="headline";h=bg==="#625645"?676:272}
  else if(bg==="#d9c7a8"){h=720;type="print"}
  else if(bg==="#e7ddc6"){type="hand"} // legacy ledger ruling uses its existing 512x256 coordinates.
  else if(bg==="#d6cfb9"){h=312;type="print"}
  else {h=365;type="hand"}
  can.width=w;can.height=h;const c=can.getContext("2d");c.fillStyle=bg;c.fillRect(0,0,w,h);
  materialFacets(c,w,h,kind);
  if(kind==="plaque"){
    const inset=Math.max(5,Math.min(w,h)*.052),cut=inset*.8;
    c.strokeStyle="#a38b64";c.lineWidth=Math.max(2,Math.min(w,h)*.018);
    c.beginPath();c.moveTo(inset+cut,inset);c.lineTo(w-inset-cut,inset);c.lineTo(w-inset,inset+cut);c.lineTo(w-inset,h-inset-cut);c.lineTo(w-inset-cut,h-inset);c.lineTo(inset+cut,h-inset);c.lineTo(inset,h-inset-cut);c.lineTo(inset,inset+cut);c.closePath();c.stroke();
  }
  // A title hierarchy followed by wide but uncompressed clue lines. Register baselines
  // deliberately remain aligned to its authored ruled lines.
  const n=lines.length;
  lines.forEach((line,i)=>{
    let textX=w/2,height,baseline,maxWidth=w*(kind==="plaque"?.79:.80);
    if(bg==="#e7ddc6"){
      height=i===0?36:25;baseline=[73,123,174][i];
      // Wide evidence rows remain proportional on the less-wide physical ledger.
      maxWidth=418;
      if(line==="DEPARTURE: THIS MORNING"){maxWidth=320;baseline=166;textX=220;}
    }else if(n===1){
      height=h*(/^\d+$/.test(head)?.59:kind==="plaque"?.51:.49);
      baseline=h/2+height/2;
      if(bg==="#625645"){height=65;baseline=h/2+height/2}
    }else if(bg==="#524331"){
      height=i===0?46:35;baseline=i===0?57:109;
    }else{
      const step=h/(n+.30);height=step*(i===0?.51:.40);baseline=step*(i+.80);
      if(bg==="#d9c7a8"){height=102;baseline=step*(i+.65)}
    }
    const style=i===0&&type==="hand"?"print":i===0&&bg==="#d6cfb9"?"headline":type;
    // Proportional fit: lower the height for long labels rather than squeeze
    // them into tall, thin glyphs. Center the single-line label after fitting.
    const measured=facetLettering(c,line,textX,-h,{height,color:fg,style}).width;
    if(measured>maxWidth){const before=height;height*=maxWidth/measured;if(n===1)baseline-=(before-height)*.5}
    const audit=facetLettering(c,line,textX,baseline,{height,maxWidth,color:fg,style});
    if(audit.unsupported.length)throw Error("Unsupported in-scene glyphs: "+audit.unsupported.join(" "));
  });
  let t=new T.CanvasTexture(can);t.colorSpace=T.SRGBColorSpace;return t
}
function card(g,x,y,z,w,h,map,rx=0,ry=0){let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);g.add(m);return m}
function room(g,w,d,c,floor=0x403b37){box(g,0,-.08,0,w,.14,d,floor);box(g,0,1.55,-d/2,w,3.1,.14,c);box(g,-w/2,1.55,0,.14,3.1,d,c);box(g,w/2,1.55,0,.14,3.1,d,c);for(let a=-w/2+.23;a<w/2;a+=.48)box(g,a,.004,0,.012,.012,d,0x776654);box(g,0,.125,-d/2+.08,w,.20,.06,0x3c352d)}
function lamp(g,x,y,z){cyl(g,x,y+.03,z,.12,.05,0x9a7754);cyl(g,x,y+.19,z,.019,.32,0x66503c);const sh=new T.Mesh(new T.CylinderGeometry(.12,.19,.25,8),mat(0xe2c38c));sh.position.set(x,y+.37,z);g.add(sh);let l=new T.PointLight(0xffc078,7,3);l.position.set(x,y+.32,z);g.add(l)}
const groups={};for(let n of ["hall","room","reception","memory","exterior"]){groups[n]=new T.Group();sc.add(groups[n])}
let shot=null,tNow=0;const actors={},specs={owen:["staff",{shirt:0x5c7280,jacket:0x364554,hair:0x281b17,skin:0xbb805b}],daniel:["dad",{shirt:0xb8ab94,jacket:0x625540,pants:0x373f43,hair:0x30261c,beard:false}],elena:["mom",{shirt:0xd5cab2,jacket:0x516c72,pants:0x343f3c,hair:0x605447}],dad:["dad",{shirt:0xc6b392,jacket:0x74634d,pants:0x313d3b,hair:0x32261c}],mom:["mom",{shirt:0xe1cdb5,jacket:0x856253,skin:0xb77a54}],child:["ben",{shirt:0x456c82,jacket:0x456c82,pants:0x363c43,shoe:0x776556}]};
for(let [n,[k,appearance]] of Object.entries(specs))actors[n]=createLowPolyActor(sc,k,0,0,0,{appearance,performanceAt:t=>expressionCue(n,Number(shot?.id?.slice(1)??1),shot?clamp((t-shot.start)/(shot.end-shot.start),0,1):0,t)});
function hide(){Object.values(groups).forEach(g=>g.visible=false);Object.values(actors).forEach(a=>a.root.visible=false)}
function person(n,x,z,ang,p={}){let a=actors[n];a.root.visible=true;a.root.position.set(x,0,z);a.root.rotation.y=ang;a.root.updateMatrixWorld(true);a.pose(tNow,p);return a}
const hall=groups.hall;room(hall,3.4,9,0x656964,0x5d4b43);
for(let z of [-3,-1.25,1.4,3.1]){for(let x of [-1.61,1.61]){box(hall,x,1.13,z,.10,2.25,.94,0x5d4a3a);box(hall,x-Math.sign(x)*.07,1.16,z+.23,.09,.10,.08,0xbb985c);card(hall,x-Math.sign(x)*.064,1.78,z,.31,.17,tex([x>0&&z===-1.25?"308":String(Math.round(301+(z+3)*1.1)+(x<0?0:1))],"#8d7349","#fdf0ce"),0,-Math.sign(x)*Math.PI/2)}}
const doorSign=card(hall,1.54,1.78,-1.25,.32,.18,tex(["308"],"#75603d","#f9e4bc"),0,-Math.PI/2);
box(hall,1.53,.04,-1.25,.08,.04,.94,0xe3b16b);for(let z of [-3.4,0,3.4]){box(hall,0,2.86,z,.84,.13,.28,0x9f9882);box(hall,0,2.775,z,.70,.03,.20,0xf4dfad)}
box(hall,0,1.15,-4.41,1.17,2.3,.12,0x544637);for(let i=0;i<5;i++)box(hall,0,.05+i*.20,3.7+i*.12,1.25,.14,.25,0x837362);
// Alternate entrance: a higher exterior walkway beyond corridor set, visible only in courtyard shot.
const courtyard=new T.Group();courtyard.position.set(0,0,14);hall.add(courtyard);
box(courtyard,0,-.12,0,5.1,.24,4.6,0x706c60);box(courtyard,-.1,1.52,-2.18,5.2,3.04,.20,0x877a67);box(courtyard,1.05,1.13,-2.01,.95,2.27,.11,0x5e4938);
card(courtyard,1.05,1.80,-1.935,.33,.17,tex(["308"],"#715c41","#f3d8ab"));
box(courtyard,1.39,1.09,-1.91,.12,.08,.07,0xc5a161);box(courtyard,-1.6,1.72,-2.0,.88,1.03,.12,0x566e76);
for(let i=0;i<6;i++){let y=.14*i,z=1.7-i*.29;box(courtyard,-1.63,y-.07,z,.97,.14,.31,0x898071);box(courtyard,-2.12,y+.54,z,.07,1.08,.07,0x4a4841);}
box(courtyard,-2.12,1.24,.95,.09,.08,1.72,0x52473a).rotation.x=.36;
for(let x of [-.6,.55,1.7,2.35])box(courtyard,x,.53,2.12,.074,1.06,.074,0x4e504b);
box(courtyard,.9,1.04,2.12,3.1,.10,.12,0x4e504b);
const ext=groups.exterior;box(ext,0,-.07,0,12,.13,7,0x504e4b);box(ext,0,2.65,-1.8,6.45,5.3,.55,0x77624f);
for(let x of [-2.15,0,2.15])for(let y of [1.6,3.4]){box(ext,x,y,-1.45,1.16,.95,.11,0x354d59);box(ext,x,y-.46,-1.34,1.30,.10,.20,0xa7947b);box(ext,x,y,-1.32,.05,1,.06,0x9d8a69)}
box(ext,0,1.1,-1.19,1.25,2.20,.10,0x352c25);box(ext,0,2.53,-1.05,2.51,.37,.14,0x6a5337);card(ext,0,2.53,-.96,2.38,.33,tex(["ASHFORD HOTEL"],"#4b3b2a","#f0ce94"));box(ext,-4.4,2.4,-2.0,2.5,4.8,.64,0x4a4f51);box(ext,4.4,2.75,-2,2.4,5.5,.65,0x57514d);
const rec=groups.reception;room(rec,6.4,6.5,0x80705d,0x49413a);box(rec,0,.52,-.28,2.64,1.04,.76,0x614b37);box(rec,0,1.10,-.28,2.73,.14,.88,0x9e7e5e);for(let x of [-.95,-.32,.32,.95])box(rec,x,.60,.125,.49,.83,.05,0x534133);lamp(rec,1.0,1.18,-.34);
box(rec,-1.95,1.54,-3.16,1.71,1.78,.12,0x4c3d31);for(let x=-2.68;x<=-1.28;x+=.32)for(let y=.88;y<2.3;y+=.29){box(rec,x,y,-3.05,.265,.22,.08,0x8b7053);box(rec,x,y+.01,-2.99,.08,.04,.035,0xc6a772)}
box(rec,1.55,2.02,-3.11,1.84,.42,.13,0x41362e);card(rec,1.55,2.02,-3.03,1.73,.34,tex(["RECEPTION"],"#44382e","#e6cb9d"));box(rec,2.56,.40,-1.55,.65,.80,1.0,0x5d5349);box(rec,2.56,.82,-1.55,.67,.08,1.0,0x7e6c58);
let phone=box(rec,-.83,1.225,-.29,.47,.12,.31,0x273036),phoneScreen=card(rec,-.83,1.29,-.24,.28,.14,tex(["308"],"#1b302c","#adf6d1"),-Math.PI/2);
let receiver=box(rec,-1.03,1.33,-.29,.11,.075,.24,0x20262a);let lights=box(rec,-.69,1.29,-.27,.046,.022,.05,0x78d8b9);
let ledger=box(rec,.15,1.194,-.30,.66,.055,.50,0x4b3129);
const ledgerMaps={ledger:tex(["D. MERCER","HELD · PAID","OCT — 20 YEARS"],"#e7ddc6","#4c392a"),blank:tex(["D. MERCER","ARRIVAL: ______","DEPARTURE: ______"],"#e7ddc6","#4c392a"),arrival:tex(["D. MERCER","ARRIVAL: LAST NIGHT","DEPARTURE: ______"],"#e7ddc6","#4c392a"),departure:tex(["D. MERCER","ARRIVAL: LAST NIGHT","DEPARTURE: THIS MORNING"],"#e7ddc6","#4c392a")};
// Aged registry paper, restrained margin wear and ruling; identical clue wording.
for(let map of Object.values(ledgerMaps)){let c=map.image.getContext("2d");c.save();c.globalCompositeOperation="multiply";c.fillStyle="rgba(188,163,115,.16)";c.fillRect(0,0,512,256);for(let i=0;i<9;i++){c.fillStyle="rgba(112,85,50,.035)";c.fillRect(i*3,0,10-i,256)}c.strokeStyle="rgba(91,63,39,.16)";c.lineWidth=1.6;for(let y of [139,192,245]){c.beginPath();c.moveTo(22,y);c.lineTo(490,y);c.stroke()}c.restore();map.needsUpdate=true}
const ledgerPage=card(rec,.15,1.225,-.30,.62,.46,ledgerMaps.ledger,-Math.PI/2);
box(rec,.66,1.19,-.68,.48,.04,.29,0x202b31);box(rec,.66,1.50,-.73,.65,.48,.09,0x222a2d);const booking=card(rec,.66,1.50,-.675,.60,.40,tex(["ROOM 308","PERMANENT","DO NOT RELEASE"],"#552729","#fce0c6"));
const drawer=new T.Group();drawer.position.set(.82,.79,.035);rec.add(drawer);box(drawer,0,0,.07,.52,.19,.12,0x78583f);box(drawer,0,0,-.18,.49,.11,.53,0x926c4e);box(drawer,0,.01,.15,.17,.035,.05,0xbda77d);
const envelopes=new T.Group();envelopes.position.x=-.50;rec.add(envelopes);for(let i=0;i<7;i++){let e=box(envelopes,.45+(i%3)*.15,1.245+i*.013,-.21+(i%2)*.08,.37,.024,.23,0xd4c6a4);e.rotation.y=(i%3-1)*.18}
const letter=card(rec,.62,1.275,.02,.49,.35,tex(["DANIEL MERCER","ROOM 308"],"#dfd0b5","#4b392a"),-Math.PI/2);
const finalLetter=card(rec,.62,1.278,.02,.47,.34,tex(["DANIEL MERCER","FINAL LETTER"],"#d3bd99","#49352b"),-Math.PI/2);
function bedroom(g,old){room(g,6.2,6.3,old?0x9c8568:0x777b76,old?0x725b44:0x4f4c42);box(g,-1.52,.35,-1.21,1.85,.55,2.45,0x806c58);box(g,-1.52,.67,-1.21,1.86,.20,2.43,0xe1d7c5);box(g,-1.52,.81,-1.00,1.86,.15,1.85,old?0x887350:0x596e74);box(g,-1.52,.90,-2.05,1.52,.20,.52,0xded4bc);box(g,-1.52,.87,-2.46,1.89,1.15,.14,0x68543f);box(g,-2.68,.45,-1.65,.57,.90,.60,0x6e5840);lamp(g,-2.68,.92,-1.65);
box(g,1.69,1.68,-3.07,1.64,1.18,.12,0x445d70);for(let x of [.89,1.69,2.49])box(g,x,1.68,-2.96,.07,1.27,.12,0xb09b7d);box(g,1.69,1.68,-2.96,1.66,.065,.12,0xb09b7d);box(g,1.69,1.0,-2.87,1.85,.11,.18,0xaa9376);
box(g,2.16,.47,-.75,1.14,.91,.55,0x74614c);box(g,2.16,.96,-.75,1.17,.12,.60,0x968067);box(g,2.10,1.10,-.70,.31,.12,.17,0x293337);box(g,2.10,1.19,-.70,.28,.07,.10,0x1e272c);box(g,.42,1.09,-3.04,.96,2.18,.14,0x665441);box(g,.70,1.06,-2.94,.12,.08,.08,0xc39f64);
box(g,2.98,1.12,.91,.11,2.18,1.02,0x67523d);box(g,2.88,1.08,1.23,.10,.09,.14,0xb99b5e);box(g,0,.017,.40,2.6,.035,2.0,0x777266);if(old){box(g,-.55,.27,-1.64,.63,.50,.40,0x7c664f);box(g,-.48,.52,-1.62,.55,.08,.35,0x6c5342)}}
bedroom(groups.room,false);bedroom(groups.memory,true);
const towel=box(groups.room,-2.66,.98,-1.39,.35,.10,.27,0xe4ddc8),cleanCart=box(groups.room,1.94,.48,.88,.50,.8,.54,0x55676b);box(groups.room,1.94,.94,.88,.53,.12,.57,0x6c7775);
const idCard=new T.Group();groups.room.add(idCard);box(idCard,0,0,0,.24,.15,.02,0xcbc2ae);card(idCard,0,0,.014,.23,.14,tex(["DANIEL MERCER","AGE: 29"],"#d6cfb9","#3c3026"));
const brassKey=new T.Group();sc.add(brassKey);cyl(brassKey,0,0,0,.038,.022,0xba9657,10).rotation.x=Math.PI/2;box(brassKey,0,-.075,0,.022,.112,.020,0xc6a25f);box(brassKey,.025,-.125,0,.061,.023,.02,0xc6a25f);box(brassKey,-.046,.035,0,.075,.052,.034,0x7c6041);

// Local art direction: weathered oak, brass trim, patterned runner, sandstone and cloth.
function trim(g,x,y,z,w,h,d,c=0xaf956a){return box(g,x,y,z,w,h,d,c)}
function grain(){let c=document.createElement("canvas");c.width=256;c.height=128;let q=c.getContext("2d");q.fillStyle="#725641";q.fillRect(0,0,256,128);for(let y=0;y<128;y+=2){q.strokeStyle="rgba(35,17,8,"+(.07+.12*(Math.sin(y*.43)*.5+.5))+")";q.beginPath();q.moveTo(0,y);for(let x=0;x<256;x+=8)q.lineTo(x,y+Math.sin(x*.03+y*.15)*2.0);q.stroke()}let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const woodmat=new T.MeshStandardMaterial({map:grain(),color:0xc9b28c,flatShading:true,roughness:.86});
function wood(g,x,y,z,w,h,d){let b=box(g,x,y,z,w,h,d,0x6f553e);b.material=woodmat;return b}
function picture(g,x,y,z,w,h,label,bg="#4c625c"){box(g,x,y,z,w,h,.065,0x45382a);card(g,x,y,z+.04,w-.08,h-.08,tex([label],bg,"#e5d5b2"))}
function border(g,x,y,z,w,d){trim(g,x,y,z-d/2,w,.018,.05);trim(g,x,y,z+d/2,w,.018,.05);trim(g,x-w/2,y,z,.05,.018,d);trim(g,x+w/2,y,z,.05,.018,d)}
function sconce(g,x,y,z,side){box(g,x,y,z,.09,.21,.17,0x4b3d2d);box(g,x-side*.12,y+.10,z,.15,.21,.23,0xd8b476);let l=new T.PointLight(0xffd1a0,1.9,2.2);l.position.set(x-side*.25,y+.13,z);g.add(l)}
function shadowTex(){let c=document.createElement("canvas");c.width=c.height=64;let q=c.getContext("2d"),g=q.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,"rgba(0,0,0,.72)");g.addColorStop(.6,"rgba(0,0,0,.38)");g.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=g;q.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const shTex=shadowTex();function shade(g,x,z,w,d,opacity=.69){let a=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shTex,transparent:true,opacity,depthWrite:false}));a.rotation.x=-Math.PI/2;a.position.set(x,.049,z);g.add(a);return a}
const ash={};for(let name of Object.keys(actors))ash[name]=shade(sc,0,0,.76,.70,.85);
// Corridor: runner, actual doors with period millwork, recessed lamps, wayfinding.
box(hall,0,.024,0,1.52,.035,8.65,0x63483d);box(hall,0,.044,0,1.40,.020,8.58,0x73564a);border(hall,0,.060,0,1.23,8.44);
for(let side of [-1,1]){for(let z=-4.1;z<4.2;z+=.62){wood(hall,side*1.61,.30,z,.10,.56,.56);box(hall,side*1.55,.34,z,.018,.40,.41,0x544a3e)}
trim(hall,side*1.59,.63,0,.12,.07,8.75);trim(hall,side*1.58,2.89,0,.15,.10,8.75,0x77654c);
for(let z of [-3,-1.25,1.40,3.10]){trim(hall,side*1.52,1.15,z-.50,.06,2.31,.08,0x997a53);trim(hall,side*1.52,1.15,z+.50,.06,2.31,.08,0x997a53);trim(hall,side*1.52,2.31,z,.06,.10,1.08,0x997a53);box(hall,side*1.545,1.22,z,.025,1.25,.70,0x745441)}
for(let z of [-2.1,.28,2.25])sconce(hall,side*1.55,1.97,z,side)}
box(hall,0,2.99,0,3.41,.08,8.9,0x7b7469);box(hall,0,2.93,0,2.90,.025,8.78,0x958879);
card(hall,0,2.48,-4.276,1.43,.20,tex(["THIRD FLOOR","ROOMS 301–308"],"#524331","#e5cda1"));
card(hall,1.479,1.78,-1.25,.38,.22,tex(["308"],"#624a2e","#ffdda4"),0,-Math.PI/2);box(hall,1.47,.055,-1.25,.06,.035,1.02,0xeec087);
sconce(hall,1.53,2.02,-2.0,1);
const hallCart=new T.Group();hall.add(hallCart);box(hallCart,-1.06,.48,2.95,.48,.72,.54,0x4e6566);box(hallCart,-1.06,.90,2.95,.52,.09,.56,0x7d857d);for(let y of [.97,1.015,1.06])box(hallCart,-1.06,y,2.95,.38,.042,.35,0xd7cbb2);
// Courtyard masonry and old separate entrance.
for(let i=0;i<8;i++)trim(courtyard,0,.13+i*.38,-2.045,5.1,.020,.026,0x5d594f);
for(let x of [-2.35,-1.35,-.35,.65,1.65,2.35])for(let i=0;i<6;i++)trim(courtyard,x+(i%2?.25:0),.20+i*.38,-2.04,.020,.35,.025,0x666052);
trim(courtyard,.51,1.17,-1.93,.10,2.34,.10,0x5b4a3b);trim(courtyard,1.59,1.17,-1.93,.10,2.34,.10,0x5b4a3b);trim(courtyard,1.05,2.34,-1.93,1.17,.10,.10,0x5b4a3b);
card(courtyard,-.32,2.25,-1.91,1.12,.23,tex(["COURTYARD ACCESS"],"#504538","#e1c9a0"));
let cp=new T.PointLight(0xffca82,4.8,3.6);cp.position.set(1.55,2.08,-1.63);courtyard.add(cp);box(courtyard,1.68,2.08,-1.92,.13,.24,.12,0xe2bc72);
for(let x of [-.60,.55,1.70,2.35])box(courtyard,x,.53,2.12,.065,1.06,.065,0x4e504a);box(courtyard,.89,1.04,2.12,3.10,.08,.09,0x4e504a);
// Boutique Ashford exterior: period sandstone bands, framing, mullions, canopy, front stoop and planters.
for(let x of [-3.05,-1.06,1.06,3.05]){trim(ext,x,2.45,-1.36,.20,4.90,.22,0xab987b);trim(ext,x,.26,-1.28,.32,.51,.26,0x88775f);trim(ext,x,4.8,-1.25,.30,.17,.29,0xbbab88)}
for(let y of [.42,2.43,4.72,5.22])trim(ext,0,y,-1.28,6.60,.15,.22,0xa18b6f);
for(let x of [-2.15,0,2.15])for(let y of [1.6,3.4]){for(let m of [-.58,.58])trim(ext,x+m,y,-1.31,.09,1.10,.19,0xbca88e);trim(ext,x,y+.53,-1.31,1.21,.08,.23,0xbca88e);trim(ext,x,y,-1.20,.05,.91,.06,0x98866c);trim(ext,x,y,-1.20,1.10,.055,.065,0x98866c);if(x!==0||y>2)card(ext,x,y,-1.215,1.03,.88,tex(["",""],(x===0||x===2.15&&y<2)?"#c5a16a":"#354b59"))}
box(ext,0,2.75,-.92,2.40,.12,1.22,0x4b5549);box(ext,0,2.60,-.30,2.45,.17,.18,0x58614d);for(let x of [-.90,.90]){box(ext,x,1.34,-.43,.10,2.48,.10,0x74664d);box(ext,x,.20,-.43,.22,.34,.22,0x8c775c)}
box(ext,0,.17,-.68,1.47,.34,.75,0x97866d);box(ext,0,.085,-.24,1.74,.17,.55,0x746c5f);box(ext,0,.03,2.10,11,.09,2.34,0x6f6d65);for(let x=-5;x<5;x+=.75)box(ext,x,.081,2.1,.025,.013,2.31,0x53534a);
for(let x of [-1.22,1.22]){let l=new T.PointLight(0xffc67a,6,3.3);l.position.set(x,2.13,-.52);ext.add(l);box(ext,x,2.12,-.87,.11,.27,.17,0xdbbc83)}
for(let x of [-2.1,2.1]){cyl(ext,x,.27,-.32,.21,.53,0x6b5541);cyl(ext,x,.68,-.32,.22,.30,0x455a43,7);cyl(ext,x,.91,-.32,.14,.23,0x4a6044,6)}
// Reception: checkered tile with rug, oak front panels, key hooks, ledger stack and guest luggage.
for(let x=-2.8;x<3.0;x+=.51)for(let z=-2.8;z<3.0;z+=.51){let k=(Math.round((x+3)*2)+Math.round((z+3)*2))%2;box(rec,x,.012,z,.494,.023,.494,k?0x82735e:0x524d43)}
box(rec,0,.038,1.80,3.5,.031,1.36,0x605646);border(rec,0,.066,1.80,3.32,1.18);
wood(rec,0,1.13,-.28,2.80,.085,.91);trim(rec,0,1.175,.175,2.80,.055,.065);trim(rec,0,.08,.18,2.70,.16,.07,0x725c47);
for(let x of [-.95,-.32,.32,.95]){box(rec,x,.62,.171,.50,.83,.025,0x463b30);wood(rec,x,.63,.191,.40,.68,.035);trim(rec,x,.94,.213,.35,.038,.024)}
for(let x of [-2.68,-2.36,-2.04,-1.72,-1.40])for(let y=.88;y<2.3;y+=.29){trim(rec,x,y+.07,-2.945,.022,.09,.024);card(rec,x+.05,y+.01,-2.92,.074,.042,tex([String(300+Math.round((y-.8)*10))],"#a88b59","#352e1e"))}
for(let x of [-3.08,3.08]){let side=Math.sign(x);for(let z=-2.9;z<3.1;z+=.58)wood(rec,x,.31,z,.07,.56,.53);trim(rec,x-side*.065,.63,0,.13,.07,6.21);sconce(rec,x-side*.06,2.10,-1.88,side)}
trim(rec,0,.31,-3.12,6.03,.55,.11,0x6a5845);trim(rec,0,2.82,-3.09,6.03,.13,.14,0x9c8569);picture(rec,.05,2.03,-3.0,.64,.82,"EST. 1932","#625645");
box(rec,-2.54,.39,1.16,.59,.78,.44,0x4e4135);box(rec,-2.54,.80,1.16,.61,.075,.45,0x745e48);box(rec,-2.53,.91,1.17,.48,.21,.30,0x84704f);trim(rec,-2.53,1.04,1.17,.23,.038,.045);trim(rec,-2.54,.61,1.39,.42,.04,.025);
shade(rec,-2.54,1.16,.90,.72);shade(rec,0,-.28,3.10,1.30);
const registerStack=new T.Group();rec.add(registerStack);for(let i=0;i<3;i++){wood(registerStack,-.25+i*.02,1.205+i*.045,-.60+i*.01,.30,.041,.22).rotation.y=i*.16;box(registerStack,-.25+i*.02,1.225+i*.045,-.49,.28,.024,.017,0xe0d0aa)}
const deskBell=cyl(rec,1.14,1.21,.03,.108,.046,0x9c7b4c,12);cyl(rec,1.14,1.255,.03,.081,.046,0xbfa36f,12);cyl(rec,1.14,1.29,.03,.027,.022,0xd8bb78,10);
box(rec,-1.18,1.195,-.05,.16,.024,.22,0x9e8b62);card(rec,-1.18,1.21,-.05,.145,.205,tex(["GUEST","CARD"],"#d9c7a8","#514534"),-Math.PI/2);
const cashTin=new T.Group();rec.add(cashTin);cashTin.position.set(.50,1.23,-.32);box(cashTin,0,.035,0,.25,.07,.18,0x536064);box(cashTin,0,.085,0,.26,.035,.19,0x6a7674);trim(cashTin,0,.11,.025,.07,.02,.04);
const pen=box(rec,.42,1.256,-.31,.028,.015,.21,0x31393a);pen.rotation.y=.13;
const letters={old:tex(["DANIEL MERCER","ROOM 308","ASHFORD HOTEL"],"#d3bd99","#53432e"),birth:tex(["DANIEL MERCER","HAPPY BIRTHDAY","ROOM 308"],"#e0cbac","#594735"),ordinary:tex(["DANIEL MERCER","ROOM 308","PRIVATE"],"#cbb89a","#4d392b"),recent:tex(["DANIEL MERCER","ROOM 308","PERSONAL"],"#decaaf","#4d392b")};const finalMap=finalLetter.material.map;
// Bedroom: consistent trim, fabric fold bands, side table and window drapes; period props in flashbacks.
function furnish(g,old){let base=old?0x99805e:0x645b50;for(let x=-2.85;x<2.95;x+=.58)box(g,x,.30,-3.01,.52,.55,.045,base);trim(g,0,.63,-2.99,6.0,.08,.06,0xa6906f);for(let side of [-1,1]){for(let z=-2.85;z<3.06;z+=.62)box(g,side*3.02,.29,z,.025,.55,.57,base);trim(g,side*3.0,.63,0,.06,.07,6.10,0xa6906f)}
box(g,-1.52,.83,-2.38,1.86,1.19,.065,0x8b6c50);for(let x=-2.22;x<-.81;x+=.33)wood(g,x,.95,-2.335,.28,.85,.045);trim(g,-1.52,1.44,-2.32,1.95,.075,.10);
for(let i=0;i<4;i++)box(g,-1.52,.908,-.18-i*.32,1.76,.022,.042,old?0xb8a17a:0x839091);for(let x of [-2.01,-1.03])box(g,x,1.01,-1.98,.77,.15,.57,0xe5d9c3);
box(g,-2.68,.77,-1.34,.51,.27,.03,0x8f6f51);trim(g,-2.68,.77,-1.31,.15,.04,.04);
for(let x of [.83,2.52])for(let c=0;c<5;c++)box(g,x+(x<1?c*.05:-c*.05),1.73,-2.80,.055,1.70,.095,old?0xb0996f:0x777a6c);box(g,1.69,2.55,-2.72,1.97,.13,.15,0x776246);picture(g,-1.65,2.01,-3.05,.95,.54,"ASHFORD","#65756a");
border(g,0,.056,.40,2.40,1.84);box(g,2.16,.73,-.45,1.03,.14,.045,0x837154);trim(g,2.16,.73,-.40,.17,.045,.04);
box(g,2.67,.37,-.05,.39,.70,.42,0x53483b);box(g,2.67,.75,-.05,.42,.13,.45,0x87735a);box(g,2.82,1.08,-.05,.11,.64,.40,0x675742);box(g,2.17,1.06,-1.49,.68,.06,.32,0x7d6750);
for(let i=0;i<3;i++)box(g,2.16,1.128+i*.045,-1.47,.26,.034,.23,0xddd2bd);shade(g,-1.52,-1.20,2.42,2.82);shade(g,2.18,-.75,1.48,.86);shade(g,-2.68,-1.65,.71,.81);
for(let x of [-.08,.92])trim(g,x,1.08,-2.92,.12,2.18,.12,0x8b6e51);trim(g,.42,2.22,-2.92,1.11,.12,.12,0x8b6e51);
if(old){box(g,-.52,.53,-1.43,.60,.15,.38,0x7c5c46);box(g,-.52,.64,-1.43,.54,.07,.32,0xc3a985);box(g,.48,.45,-1.22,.36,.84,.33,0x695143);trim(g,.48,.90,-1.22,.24,.055,.08);box(g,-.58,.12,.38,.36,.20,.16,0x697a77);for(let x of [-.69,-.48])cyl(g,x,.095,.45,.064,.04,0x48484a,8).rotation.x=Math.PI/2}}
furnish(groups.room,false);furnish(groups.memory,true);
const roomHandset=new T.Group();groups.room.add(roomHandset);box(roomHandset,0,0,0,.08,.068,.24,0x292a28);for(let z of [-.09,.09])box(roomHandset,0,.02,z,.12,.08,.075,0x262726);
const memoryBox=new T.Group();groups.memory.add(memoryBox);memoryBox.position.set(.44,.87,-.54);box(memoryBox,0,0,0,.40,.15,.32,0x7d5a44);box(memoryBox,0,.12,-.14,.42,.035,.36,0x967759).rotation.x=-.67;box(memoryBox,0,.07,0,.32,.07,.22,0xc2ab87);
const luggage=new T.Group();groups.room.add(luggage);box(luggage,.96,.31,.77,.52,.61,.34,0x655140);trim(luggage,.96,.65,.77,.23,.045,.06);
let warmDoorLight=new T.PointLight(0xffc481,4.5,3.6);warmDoorLight.position.set(.58,1.65,-2.74);groups.memory.add(warmDoorLight);

function pick(t,list){let a=0,b=list.length-1;while(a<b){let m=Math.floor((a+b+1)/2);if(list[m].start<=t)a=m;else b=m-1}return list[a]}
function close(n,p=0,wide=false){let a=actors[n],f=a.face.getWorldPosition(V(0,0,0)),front=V(Math.sin(a.root.rotation.y),0,Math.cos(a.root.rotation.y)),side=V(front.z,0,-front.x),target=wide?V(a.root.position.x,1.08,a.root.position.z):f.clone().add(V(0,-.09,0));return {target,pos:target.clone().add(front.multiplyScalar(wide?2.25:1.25-.12*p)).add(side.multiplyScalar(.28+.14*p)).add(V(0,wide?.38:.13,0))}}
function focus(point,dist,p=0,top=false){return {target:point.clone(),pos:point.clone().add(top?V(.12,dist-.06*p,.19):V(.16+.08*p,.12,dist-.08*p))}}
function grip(a,prop,t,side=1){const target=a.root.localToWorld(V(side*.22,1.24,.31));prop.visible=true;prop.position.copy(target);prop.rotation.set(0,a.root.rotation.y,Math.sin(t*.8)*.13);a.pose(tNow,{targets:side>0?[undefined,target]:[target,undefined],gaze:.07*Math.sin(tNow),nod:.05*Math.sin(tNow)});return target}
function quoteWords(s){let inside=false;return tl.words.slice(s.first,s.last).filter(w=>{if(w.text.includes("“"))inside=true;let yes=inside;if(w.text.includes("”"))inside=false;return yes})}
const hotelActing=createHotelActing({actors,props:{hall,room:groups.room,rec,memory:groups.memory,drawer,phoneScreen,receiver,ledgerPage,pen,brassKey,letter,finalLetter,envelopes,cashTin,roomHandset,idCard,memoryBox,cleanCart},box,cyl,card,tex,quoteWords});
let showCaptions=true;
function seek(time,probeOnly=false){tNow=clamp(time,0,tl.duration-.00001);shot=pick(tNow,tl.shots);let u=(tNow-shot.start)/(shot.end-shot.start),p=(1-Math.cos(Math.PI*u))/2,n=Number(shot.id.slice(1)),act=shot.act,world=shot.world,j=shot.paragraph,day=shot.day;
hide();groups[world].visible=true;registerStack.visible=false;cashTin.visible=false;roomHandset.visible=false;memoryBox.visible=false;luggage.visible=false;hallCart.visible=act==="walk";courtyard.visible=world==="hall"&&act==="courtyard";brassKey.visible=false;envelopes.visible=letter.visible=finalLetter.visible=false;idCard.visible=false;cleanCart.visible=act==="cleaner";receiver.position.set(-1.03,1.33,-.29);receiver.rotation.set(0,0,0);drawer.position.set(.82,.79,.035);ledgerPage.material.map=ledgerMaps.ledger;letter.material.map=letters.old;finalLetter.material.map=finalMap;lights.visible=act==="ring"&&Math.sin(tNow*7)>.1;sc.background.set(day?0x524b3c:0x17212d);sc.fog.color.copy(sc.background);hemi.intensity=day?1.65:1.10;key.intensity=day?2.1:1.40;key.color.set(day?0xffd6a2:0xc1d9f4);rim.intensity=day?.95:1.75;let view,insert=false;
if(world==="exterior")view={target:V(0,2.2,-1.3),pos:V(-.9+.45*p,3.0,5.8-.3*p)};
if(world==="hall"){
if(act==="walk"){let o=person("owen",-.35,.95-1.12*p,Math.PI,{walk:1.12*p,gaze:.12*Math.sin(tNow)});view={target:V(o.root.position.x,1.15,o.root.position.z),pos:V(-.10,1.52,2.55-1.0*p)}}
else if(act==="courtyard"){view={target:V(-.50,.98,13.12),pos:V(-.25+.35*p,2.08,17.65-.36*p)}}
else if(act==="door")view={target:V(1.52,1.35,-1.25),pos:V(.42,1.63,-.35-.18*p)};
else view=n%2?{target:V(.45,1.28,-2.05),pos:V(-.16+.28*p,1.57,3.30-.32*p)}:{target:V(.60,1.35,-1.25),pos:V(-.55+.28*p,1.85,1.85-.32*p)};
}
if(world==="reception"){
let o=person("owen",-.25,-.99,0,{gaze:.08*Math.sin(tNow*.7),nod:.04*Math.sin(tNow*1.2)});
let d;if(j>=44&&j<=57||j>=59)d=person("daniel",1.43,.51,-2.33,{gaze:.1*Math.sin(tNow*.6),nod:.07*Math.sin(tNow)});
if(act==="phone"){const target=o.root.localToWorld(V(-.14,1.56,.10));receiver.position.copy(target);receiver.rotation.set(Math.PI/2,0,-.12);o.pose(tNow,{targets:[target,undefined],words:j===21?quoteWords(shot):[],gaze:.16});view=close("owen",p)}
if(["ring","display"].includes(act)){view=focus(phoneScreen.position,.71,p,true);insert=true}
if(act==="booking"){view=focus(booking.position,1.14,p);insert=true}
if(["ledger","blank","arrival","departure","checkout"].includes(act)){ledgerPage.material.map=ledgerMaps[act==="blank"?"blank":act==="arrival"?"arrival":act==="departure"||act==="checkout"?"departure":"ledger"];if(n%3===0&&act==="ledger"){let target=V(.08,1.27,-.30);o.pose(tNow,{targets:[undefined,target],bend:.08});view={target:V(.15,1.29,-.30),pos:V(-.12,2.12,1.22-.12*p)}}else{view=focus(ledgerPage.position,.86,p,true);insert=true}}
if(act==="drawer"){drawer.position.z=.035+.36*p;envelopes.visible=true;view={target:V(.82,.83,.20),pos:V(1.52,1.29,1.17-.08*p)}}
if(["letters","final","read"].includes(act)){envelopes.visible=true;letter.visible=act!=="final";finalLetter.visible=act==="final"||act==="read";
if(act==="read"&&d){const tr=d.root.localToWorld(V(.18,1.24,.29));let prop=finalLetter;prop.position.copy(tr);prop.rotation.set(-.55,d.root.rotation.y,0);d.pose(tNow,{targets:[undefined,tr],gaze:-.11,nod:.15,words:quoteWords(shot)});view=close("daniel",p)}
else{letter.position.set(.48,1.276,.04);letter.rotation.set(-Math.PI/2,0,0);finalLetter.position.set(.48,1.278,.04);finalLetter.rotation.set(-Math.PI/2,0,0);view=focus(act==="final"?finalLetter.position:letter.position,.82,p,true);insert=true}}
if(["key","return"].includes(act)&&d){grip(d,brassKey,tNow);view=close("daniel",p)}
if(act==="two"||act==="return"){view={target:V(.40,1.18,-.15),pos:V(2.78-.15*p,1.64,2.65-.12*p)}}
view??=n%3===1&&d?close("daniel",p):n%3===2?close("owen",p):{target:V(.1,1.20,-.40),pos:V(2.5-.20*p,1.68,2.6-.16*p)};
}
if(world==="room"){
if(act==="cleaner"){const e=person("elena",1.0+.32*p,.63-.49*p,Math.PI,{walk:.57*p,gaze:.1*Math.sin(tNow)});view=j===11||j===12?close("elena",p):{target:V(.28,1.12,-.44),pos:V(.50,1.61,3.04-.22*p)}}
else if(act==="empty"||act==="morning"||act==="night"){view={target:V(-.55,.85,-1.0),pos:V(.70+.16*p,1.48,2.78-.24*p)}}
else if(act==="think"){person("owen",.17,.20,-.15,{gaze:.14*Math.sin(tNow)});view=close("owen",p)}
else{let d=person("daniel",.40,-.22,.34,{gaze:.09*Math.sin(tNow),nod:.07*Math.sin(tNow*1.4)});let o;if(j>=30&&j<=37)o=person("owen",-1.04,.84,1.42,{gaze:.13*Math.sin(tNow)});
if(act==="danielKey"){let tar=grip(d,brassKey,tNow);view=n%2?focus(tar,.62,p):close("daniel",p)}
else if(act==="id"){let tar=grip(d,idCard,tNow);view=n%2?focus(tar,.63,p):close("owen",p)}
else if(act==="danielPhone"){let tar=d.root.localToWorld(V(.23,1.54,.18));d.pose(tNow,{targets:[undefined,tar],words:quoteWords(shot)});view=close("daniel",p)}
else if(act==="talk"){d.pose(tNow,{words:quoteWords(shot),nod:.10*Math.sin(tNow*2)});view=close("daniel",p)}
view??={target:V(-.15,1.16,.10),pos:V(1.75,1.60,2.42-.15*p)}}
}
if(world==="memory"){
if(act==="family"){person("dad",.55,-.56,.35,{gaze:.08});person("mom",-.70,.04,.54,{gaze:-.1});person("child",.04,.43,.10,{gaze:.09});view={target:V(.0,1.0,-.20),pos:V(.9,1.5,2.68-.17*p)}}
else if(act==="door"){view={target:V(.42,1.13,-3.0),pos:V(.25,1.52,-.25-.19*p)}}
else if(act==="box"){let d=person("daniel",.45,.02,.17);let tar=grip(d,brassKey,tNow);view=focus(tar,.61,p)}
else{let f=person("dad",.13,-.14,.55,{nod:.06});let c=person("child",.91,.68,-2.18,{gaze:.09});if(act==="key"){let tar=grip(f,brassKey,tNow);view=n%2?focus(tar,.69,p):{target:V(.49,1.03,.18),pos:V(1.8,1.42,2.4-.15*p)}}else{person("mom",-1.03,.44,.75,{gaze:.11});view={target:V(.05,1.02,.24),pos:V(1.08,1.58,2.56-.23*p)}}if(j===42)f.pose(tNow,{words:quoteWords(shot),targets:[undefined,f.root.localToWorld(V(.22,1.24,.31))],nod:.07})}}

// Dedicated coverage choices for every narrative shot, including physical clue and reaction cuts.
function C(x,y,z,tx,ty,tz,dx=0,dz=0){return{pos:V(x+dx*p,y,z+dz*p),target:V(tx,ty,tz)}}
function CU(w,side=.3,dist=1.4,wide=false){let a=actors[w],f=a.face.getWorldPosition(V(0,0,0)),front=V(Math.sin(a.root.rotation.y),0,Math.cos(a.root.rotation.y)),s=V(front.z,0,-front.x),ta=wide?V(a.root.position.x,1.10,a.root.position.z):f.clone().add(V(0,-.09,0));return{target:ta,pos:ta.clone().add(front.multiplyScalar(dist-.10*p)).add(s.multiplyScalar(side+.07*p)).add(V(0,wide?.34:.14,0))}}
function P(prop,x,y,z){return C(x,y,z,prop.position.x,prop.position.y,prop.position.z,.055,-.07)}
function O(gaze=.08,nod=.04){actors.owen.pose(tNow,{gaze,nod})}
function holdRead(gaze,nod){let d=person("daniel",1.43,.51,-1.08,{gaze,nod});const tr=d.root.localToWorld(V(.18,1.24,.29));finalLetter.position.copy(tr);finalLetter.rotation.set(-.55,d.root.rotation.y,0);d.pose(tNow,{targets:[undefined,tr],gaze,nod,words:quoteWords(shot)})}
switch(n){
case 1:view=C(-.34,1.58,3.3,.4,1.35,-2.4,.35,-.24);break;
case 2:view=C(.63,1.78,-.72,1.48,1.78,-1.25,.11,-.08);break;
case 3:view=C(-.68,1.85,-2.75,0,1.35,2.35,.24,.18);break;
case 4:view=C(.21,1.10,1.26,1.47,.17,-1.25,.12,-.14);break;
case 5:view=C(2.42,1.75,2.46,-.39,1.2,-.37,-.16,-.12);break;
case 6:view=P(phoneScreen,-.90,1.94,.01);break;
case 7:view=CU("owen",-.38,1.12);break;
case 8:registerStack.visible=true;view=C(-1.51,1.77,.52,-.13,1.27,-.33,.1,-.11);break;
case 9:O(.1,.04);view=P(ledgerPage,.28,1.99,-.03);break;
case 10:O(-.11,.05*Math.sin(tNow));view=CU("owen",.3,1.72,true);break;
case 11:view=C(-4.4,2.95,6.42,-.1,2.35,-1.07,.2,-.1);break;
case 12:view=C(3.66,3.34,6.15,.2,2.50,-1.09,-.35,-.18);break;
case 13:view=C(.16,1.61,2.83,0,1.44,-.48,.16,-.12);break;
case 14:view=C(-1.54,1.74,.59,.66,1.50,-.675,.07,-.1);break;
case 15:view=P(booking,.56,1.50,.41);break;
case 16:person("owen",.38,-.04,.4,{gaze:-.08});view=C(.05,1.70,2.5,.74,1.22,.36,-.12,-.1);break;
case 17:actors.elena.pose(tNow,{gaze:.12*Math.sin(tNow*3),nod:-.05});view=CU("elena",-.45,1.2);break;
case 18:person("owen",.24,.18,1.37,{gaze:.1});view=C(.58,1.55,2.14,1.08,1.29,.2,.16,-.06);break;
case 19:view=C(-1.58,1.94,.54,-2.27,.91,-1.7,.12,-.14);break;
case 20:view=C(.63,1.89,-.24,-1.45,.88,-1.48,.14,-.13);break;
case 21:view=CU("owen",-.45,1.55);break;
case 22:O(-.2,.1);view=C(1.38,1.62,2.26,.17,1.31,.20,-.08,-.16);break;
case 23:registerStack.visible=true;view=C(-.95,2.03,.53,-.18,1.26,-.32,.13,-.12);break;
case 24:O(.1,.04);view=P(ledgerPage,.18,1.97,-.09);break;
case 25:registerStack.visible=true;O(.12,.10);view=C(1.65,1.66,.95,-.09,1.25,-.32,-.12,-.1);break;
case 26:ledgerPage.material.map=ledgerMaps.blank;view=C(-.35,2.01,.35,.18,1.23,-.29,.09,-.12);break;
case 27:ledgerPage.material.map=ledgerMaps.blank;view=P(ledgerPage,.15,1.83,-.19);break;
case 28:view=C(1.83,1.72,1.52,-.37,1.43,-.9,-.1,-.17);break;
case 29:view=CU("owen",.20,1.17);break;
case 30:registerStack.visible=true;view=C(-1.56,1.55,.48,-.36,1.5,-.93,.11,-.11);break;
case 31:view=CU("owen",-.45,1.7,true);break;
case 32:view=C(.85,1.52,.17,-.25,1.46,-.99,-.1,-.1);break;
case 33:view=CU("owen",.42,1.04);break;
case 34:O(-.2,.04);view=P(phoneScreen,-.94,1.92,.03);break;
case 35:view=CU("owen",-.38,1.58);break;
case 36:view=C(2.45,1.75,2.31,-.30,1.22,-.75,-.12,-.20);break;
case 37:ledgerPage.material.map=ledgerMaps.blank;view=P(ledgerPage,.36,2.01,.14);break;
case 38:view=C(.13,2.08,-.48,1.45,1.6,-1.25,.2,-.14);break;
case 39:view=C(-1.44,1.72,.66,-.80,1.24,-.29,.10,-.15);break;
case 40:O(.3,.06);view=C(1.87,1.62,1.21,-.32,1.45,-.85,-.15,-.16);break;
case 41:view=CU("owen",-.35,1.24);break;
case 42:{let d=actors.daniel,tar=d.root.localToWorld(V(.22,1.53,.15));roomHandset.visible=true;roomHandset.position.copy(tar);roomHandset.rotation.set(Math.PI/2,d.root.rotation.y,-.10);d.pose(tNow,{targets:[undefined,tar],words:quoteWords(shot),gaze:.13});view=CU("daniel",.36,1.38);break}
case 43:view=C(-.37,1.54,2.75-.8*p,-.35,1.23,.28-.75*p,.15,-.30);break;
case 44:view=C(1.83,1.67,2.32,.20,1.25,.12,-.14,-.12);break;
case 45:view=focus(brassKey.position,.46,p);break;
case 46:view=C(.36,2.34,16.8,-.2,1.0,12.66,.3,-.18);break;
case 47:view=C(-.56,1.38,16.1,-1.57,.65,15.0,.05,-.1);break;
case 48:view=C(2.12,1.88,16.35,1.05,1.23,12.00,-.18,-.19);break;
case 49:view=CU("owen",-.38,1.34);break;
case 50:idCard.visible=true;idCard.position.set(2.10,1.035,-.50);idCard.rotation.set(-Math.PI/2,0,0);view=C(2.05,1.68,-.16,2.10,1.04,-.50,.05,-.06);break;
case 51:view=CU("daniel",.35,1.13);break;
case 52:ledgerPage.material.map=ledgerMaps.ledger;view=P(ledgerPage,.39,1.89,.04);break;
case 53:O(-.16,.16);view=CU("owen",.44,1.04);break;
case 54:view=CU("daniel",-.34,1.41);break;
case 55:view=C(1.15,1.7,2.63,0,1.25,-.22,-.17,-.13);break;
case 56:view=C(-.21,1.72,1.98,-.68,1.05,-1.10,.12,-.12);break;
case 57:view=C(1.95,1.60,2.52,-.15,1.20,.22,-.14,-.15);break;
case 58:view=CU("child",-.25,1.23);break;
case 59:view=CU("mom",.37,1.25);break;
case 60:view=C(1.45,1.36,2.49,.28,1.00,.25,-.16,-.22);break;
case 61:view=focus(brassKey.position,.50,p);break;
case 62:view=CU("dad",-.34,1.23);break;
case 63:memoryBox.visible=true;view=P(memoryBox,.73,1.44,-.08);break;
case 64:memoryBox.visible=true;view=CU("daniel",-.45,1.63,true);break;
case 65:view=CU("daniel",.38,1.10);break;
case 66:view=C(2.68,1.68,2.63,.40,1.19,-.21,-.14,-.14);break;
case 67:drawer.position.z=.035+.23*p;view=C(.28,1.28,1.36,.82,.80,.20,-.08,-.08);break;
case 68:cashTin.visible=true;drawer.position.z=.36;view=C(.63,1.83,.35,.50,1.28,-.32,.03,-.06);break;
case 69:letter.visible=false;finalLetter.visible=false;view=C(-.25,1.82,.77,-.03,1.28,-.15,.08,-.14);break;
case 70:envelopes.visible=false;letter.material.map=letters.old;view=P(letter,.67,1.88,.26);break;
case 71:letter.material.map=letters.old;view=CU("owen",.32,1.45);break;
case 72:view=C(-1.38,2.01,.84,.11,1.23,-.30,.14,-.12);break;
case 73:view=CU("owen",-.38,1.32);break;
case 74:view=CU("daniel",.42,1.45);break;
case 75:view=C(-.62,1.56,-.75,.44,1.18,-2.95,.13,-.30);break;
case 76:envelopes.visible=false;letter.material.map=letters.birth;view=P(letter,.19,1.94,.29);break;
case 77:letter.material.map=letters.ordinary;view=C(1.73,1.62,.96,.48,1.27,.04,-.14,-.11);break;
case 78:envelopes.visible=false;finalLetter.material.map=letters.recent;view=P(finalLetter,.58,1.88,.14);break;
case 79:person("daniel",1.43,.51,-1.08,{gaze:.10,nod:.17});finalLetter.material.map=letters.recent;view=CU("daniel",-.25,1.17);break;
case 80:holdRead(.10,.15);view=CU("daniel",.36,1.50);break;
case 81:holdRead(-.08,.07);view=CU("daniel",-.32,1.14);break;
case 82:person("daniel",1.50,.54,-1.08,{gaze:-.08,nod:.18});grip(actors.daniel,brassKey,tNow);view=C(.60,1.40,1.07,brassKey.position.x,brassKey.position.y-.045,brassKey.position.z,.05,-.04);break;
case 83:view=CU("daniel",.42,1.57,true);break;
case 84:view=CU("owen",-.34,1.45);break;
case 85:view=C(1.82,1.61,1.87,.87,1.24,.06,-.17,-.12);break;
case 86:holdRead(-.10,.10);view=CU("daniel",-.20,1.10);break;
case 87:luggage.visible=true;person("daniel",.25,.75,.36,{gaze:-.10,nod:.08});view=C(1.63,1.50,2.17,-.59,.96,-.86,-.12,-.16);break;
case 88:brassKey.visible=true;brassKey.position.set(.84,1.246,.05);brassKey.rotation.set(-Math.PI/2,0,.40);actors.daniel.pose(tNow,{targets:[undefined,V(.84+.25*p,1.27+.19*p,.05+.24*p)],gaze:.13});view=C(.42,1.73,.54,.84,1.24,.05,.05,-.06);break;
case 89:view=C(2.35,1.7,2.50,.43,1.18,-.21,-.2,-.15);break;
case 90:ledgerPage.material.map=ledgerMaps.blank;view=C(-1.15,1.8,.78,.15,1.23,-.31,.14,-.12);break;
case 91:ledgerPage.material.map=ledgerMaps.blank;view=P(pen,.30,1.88,.04);break;
case 92:ledgerPage.material.map=ledgerMaps.arrival;view=P(ledgerPage,.07,1.90,-.08);break;
case 93:ledgerPage.material.map=ledgerMaps.departure;view=P(ledgerPage,.30,1.84,-.13);break;
case 94:view=C(1.81,1.59,2.41,-.67,.96,-.78,-.14,-.21);break;
case 95:view=C(.22,1.32,1.71,-1.45,.93,-1.22,.15,-.23);break;
}
view=hotelActing.apply(n,u,p,view,tNow,shot);
for(const [name,a] of Object.entries(actors)){let sh=ash[name];sh.visible=a.root.visible;sh.position.set(a.root.position.x,.049,a.root.position.z);sh.scale.setScalar(a.root.scale.x)}
cam.fov=insert?43:(n%4===0?41:n%4===1?45:n%4===2?49:44);cam.updateProjectionMatrix();

const evidence=[2,6,9,24,26,27,34,37,45,47,48,50,52,61,63,68,69,70,76,78,82,88,91,92,93].includes(n);const strength=evidence?.32:act==="walk"?.82:world==="exterior"?.64:act==="empty"||act==="morning"?.58:.90;const camera=applyHandheld(cam,view.pos,view.target,tNow,strength);const data={shot:shot.id,stage:world,act,insert,t:tNow,recipe:"hotel-"+n,camera,...hotelActing.result};if(probeOnly)return data;ren.render(sc,cam);ctx.drawImage(ren.domElement,0,0,W,H);
// Faceted low-poly typography: high contrast angular matte panel; exact caption data unchanged.
function facetPanel(x,y,w,h,cut,fill){ctx.beginPath();ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+cut);ctx.lineTo(x+w,y+h-cut);ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
ctx.font="bold 10px 'DejaVu Sans', Arial, sans-serif";const headerText="UNWRITTEN STORIES  ·  03  |  SYNCED AUDIO",headerWidth=Math.min(W-142,Math.max(219,Math.ceil(ctx.measureText(headerText).width)+27));facetPanel(12,10,headerWidth,22,5,"rgba(15,23,29,.80)");ctx.fillStyle="#b69b68";ctx.beginPath();ctx.moveTo(12,15);ctx.lineTo(17,10);ctx.lineTo(21,10);ctx.lineTo(21,32);ctx.lineTo(12,27);ctx.fill();ctx.font="bold 10px 'DejaVu Sans', Arial, sans-serif";ctx.fillStyle="#f0e3c9";ctx.textAlign="left";ctx.fillText(headerText,25,24);ctx.textAlign="right";facetPanel(W-120,10,108,22,5,"rgba(15,23,29,.76)");ctx.fillStyle="#c8b999";ctx.fillText(shot.id+" · "+Math.round(tl.measured_wpm||170)+" WPM",W-18,24);
if(showCaptions){let c=pick(tNow,tl.captions);ctx.font="bold 19px 'DejaVu Sans', Arial, sans-serif";let lines=[],line="";for(let w of c.text.split(" ")){let nx=(line?line+" ":"")+w;if(ctx.measureText(nx).width>555&&line){lines.push(line);line=w}else line=nx}if(line)lines.push(line);let widest=Math.max(...lines.map(l=>ctx.measureText(l).width)),pw=Math.min(602,Math.max(150,widest+36)),ph=lines.length*23+12,px=(W-pw)/2,py=H-14-ph;
facetPanel(px,py,pw,ph,8,"rgba(13,21,27,.90)");ctx.fillStyle="rgba(166,136,86,.85)";ctx.beginPath();ctx.moveTo(px+8,py);ctx.lineTo(px+pw-8,py);ctx.lineTo(px+pw-10,py+2);ctx.lineTo(px+10,py+2);ctx.fill();ctx.fillStyle="#fff1d6";ctx.textAlign="center";lines.forEach((l,i)=>ctx.fillText(l,W/2,py+19+i*23))}
return data}
function captionAudit(){ctx.font="bold 19px 'DejaVu Sans', Arial, sans-serif";return tl.captions.map(c=>{let lines=[],line="";for(let w of c.text.split(" ")){let nx=(line?line+" ":"")+w;if(ctx.measureText(nx).width>555&&line){lines.push(line);line=w}else line=nx}if(line)lines.push(line);let widest=Math.max(...lines.map(l=>ctx.measureText(l).width)),pw=Math.min(602,Math.max(150,widest+36)),ph=lines.length*23+12,px=(W-pw)/2,py=H-14-ph;return{lines,widest,pw,ph,px,py}})}
function headerAudit(){ctx.font="bold 10px 'DejaVu Sans', Arial, sans-serif";const headerText="UNWRITTEN STORIES  ·  03  |  SYNCED AUDIO",headerWidth=Math.min(W-142,Math.max(219,Math.ceil(ctx.measureText(headerText).width)+27));return{textEnd:25+ctx.measureText(headerText).width,panelEnd:12+headerWidth}}
window.episode={duration:tl.duration,shotCount:tl.shots.length,seek,captionAudit,headerAudit,actingShots:ACTING_SHOTS,actingProbe(t){return seek(t,true)},cameraProbe(t){let r=seek(t,true);return{shot:r.shot,...r.camera}},frames(ts){return ts.map(t=>{seek(t);return screen.toDataURL("image/jpeg",.90).split(",")[1]})},sample(t){return{...seek(t),jpg:screen.toDataURL("image/jpeg",.93).split(",")[1]}}};
const audio=document.querySelector("#audio"),mute=document.querySelector("#mute");
let playing=false,last=performance.now();const play=document.querySelector("#play"),slider=document.querySelector("#seek"),timeLabel=document.querySelector("#time");slider.max=String(tl.duration);function stamp(t){const sec=Math.max(0,Math.floor(t));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")}function sync(){slider.value=tNow;timeLabel.textContent=stamp(tNow)+" / "+stamp(tl.duration)}function loop(now){if(playing){const next=(audio&&!audio.paused&&!audio.ended)?audio.currentTime:tNow+Math.min(.13,(now-last)/1000);seek(next);sync();if(tNow>=tl.duration-.01||(audio&&audio.ended)){playing=false;if(audio)audio.pause();play.textContent="Play"}}last=now;requestAnimationFrame(loop)}play.onclick=()=>{if(tNow>=tl.duration-.01){seek(0);if(audio)audio.currentTime=0}playing=!playing;if(audio){if(playing){if(Math.abs(audio.currentTime-tNow)>.05)audio.currentTime=tNow;audio.play().catch(()=>{})}else audio.pause()}play.textContent=playing?"Pause":"Play"};slider.oninput=()=>{playing=false;if(audio){audio.pause();audio.currentTime=Number(slider.value)}play.textContent="Play";seek(Number(slider.value));sync()};document.querySelector("#captions").onchange=e=>{showCaptions=e.target.checked;seek(tNow)};if(mute)mute.onchange=e=>{if(audio)audio.muted=e.target.checked};if(new URLSearchParams(location.search).has("render"))document.body.classList.add("render");seek(0);sync();requestAnimationFrame(loop);
