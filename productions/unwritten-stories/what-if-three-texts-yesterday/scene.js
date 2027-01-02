import board from './board.aligned.json' with { type: 'json' };
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createUrbanClayCharacter } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/character.js';
import { createUrbanClayMaterialLibrary } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/materials.js';
import { reach } from '../../../channels/unwritten-stories/shared/interaction-ik.js';
import { createHudCard } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/graphics.js';
export { board };
export const duration = board.durationSec;
const lerp=(a,b,u)=>a+(b-a)*u, clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const smooth=u=>u*u*(3-2*u);
const num=s=>Number(s.id.slice(1));
export function shotAt(t){
  const x=clamp(t,0,duration);
  let lo=0,hi=board.shots.length-1;
  while(lo<hi){const m=(lo+hi)>>1;if(x<board.shots[m].endSec)hi=m;else lo=m+1;}
  return board.shots[lo];
}
function writeText(ctx,text,x,y,max,size=38,lineH=size*1.22,color='#f4eee4',weight=700){
  ctx.font=`${weight} ${size}px system-ui,sans-serif`;ctx.fillStyle=color;
  const words=String(text).split(/\s+/);let row='',yy=y;
  for(const word of words){const test=row?row+' '+word:word;if(row&&ctx.measureText(test).width>max){ctx.fillText(row,x,yy);row=word;yy+=lineH;}else row=test;}
  if(row)ctx.fillText(row,x,yy);
  return yy+lineH;
}
export function createScene({THREE,width=1280,height=720}){
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(40,width/height,.06,70);
  const matLib=createUrbanClayMaterialLibrary(THREE,{seed:1703});
  scene.environment=matLib.envMap;
  const mats=new Map();const clay=(c,r=.78,m=0)=>{const k=`${c}|${r}|${m}`;if(!mats.has(k))mats.set(k,matLib.makeClay(c,r,m));return mats.get(k);};
  const C={wood:0x895f45,lightWood:0xcaa574,wall:0xe7d5bc,teal:0x5d8681,petrol:0x1d3d46,cream:0xffedd6,navy:0x24334b,red:0xb9463d,brass:0xc4a776,night:0x24333e,white:0xe9e6dd};
  const mesh=(g,m,par,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o;};
  const geos=new Map();
  const rounded=(x,y,z,r=.04)=>{const k=[x,y,z,r].join();if(!geos.has(k))geos.set(k,new RoundedBoxGeometry(x,y,z,2,Math.min(r,x/2,y/2,z/2)));return geos.get(k);};
  const box=(p,c,x,y,z,w,h,d,r=.04)=>mesh(rounded(w,h,d,r),typeof c==='object'?c:clay(c),p,x,y,z);
  const sphere=(p,c,x,y,z,r,scale=[1,1,1])=>{const s=mesh(new THREE.SphereGeometry(r,16,12),clay(c),p,x,y,z);s.scale.set(...scale);return s;};
  const cyl=(p,c,x,y,z,top,bot,h,n=24)=>mesh(new THREE.CylinderGeometry(top,bot,h,n),clay(c),p,x,y,z);
  const grp=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g;};
  const rod=(p,c,a,b,r=.035)=>{const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),m=new THREE.Vector3(...a).addScaledVector(d,.5);const o=mesh(new THREE.CylinderGeometry(r,r,d.length(),12),clay(c),p,...m.toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;};
  const canvasTex=(w,h)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return {canvas,ctx:canvas.getContext('2d'),tex};};
  const paper=(p,x,y,z,w,h,bg,lines,rot=0)=>{
    const {canvas,ctx,tex}=canvasTex(480,Math.round(480*h/w));ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle='#796e64';ctx.lineWidth=7;ctx.strokeRect(12,12,456,canvas.height-24);
    let yy=52;for(const [line,color,size] of lines){yy=writeText(ctx,line,27,yy,430,size??37,(size??37)*1.22,color??'#243344')+10;}
    const g=grp(p,x,y,z);g.rotation.z=rot;box(g,0xcab8a0,0,0,0,w+.018,h+.018,.025,.012);
    const o=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}),g,0,0,.016);o.castShadow=false;return g;
  };
  const floor=(g,color=0x67716e)=>{box(g,color,0,-.12,0,6.4,.24,4.7,.07);for(let x=-3;x<3.1;x+=.55)box(g,0x485a58,x,.004,0,.009,.008,4.4,.002);};
  const room=(g,color=C.wall,base=C.teal)=>{
    floor(g,0x9f9b87);box(g,color,0,1.65,-2.25,6.4,3.3,.16,.035);box(g,base,0,.41,-2.155,6.4,.8,.06,.015);box(g,0xffe3ba,0,.84,-2.11,6.35,.06,.08,.018);
    box(g,color,-3.13,1.65,-.8,.16,3.3,2.9,.035);box(g,base,-3.03,.41,-.8,.06,.8,2.9,.015);
  };
  const table=(p,x,y,z,w=2.35,d=.94)=>{
    const t=grp(p,x,y,z);box(t,C.lightWood,0,.77,0,w,.11,d,.055);
    for(const dx of [-1,1])for(const dz of [-1,1])box(t,C.wood,dx*(w/2-.16),.36,dz*(d/2-.13),.11,.75,.11,.025);return t;
  };
  const chair=(p,x,z,color=C.wood)=>{
    const t=grp(p,x,0,z);box(t,color,0,.43,0,.57,.11,.54,.05);box(t,color,0,.83,-.23,.57,.5,.09,.045);
    for(const a of [-1,1])for(const b of [-1,1])box(t,color,a*.21,.19,b*.19,.075,.42,.075,.014);return t;
  };
  const mug=(p,x,y,z,color)=>{
    const g=grp(p,x,y,z);cyl(g,color,0,.11,0,.102,.081,.22);const loop=mesh(new THREE.TorusGeometry(.075,.021,8,20),clay(color),g,.105,.12,0);loop.rotation.y=0;
    cyl(g,0x744937,0,.217,0,.082,.082,.007);return g;
  };
  const clock=(p,x,y,z)=>{
    const g=grp(p,x,y,z);const disk=cyl(g,C.wood,0,0,0,.33,.33,.065);disk.rotation.x=Math.PI/2;
    const dial=cyl(g,C.cream,0,0,.04,.293,.293,.022);dial.rotation.x=Math.PI/2;
    for(let i=0;i<12;i++){const a=i*Math.PI/6;const tick=box(g,C.petrol,.246*Math.sin(a),.246*Math.cos(a),.058,.026,.052,.014,.005);tick.rotation.z=-a;}
    const hr=grp(g,0,0,.079),mn=grp(g,0,0,.088);box(hr,C.petrol,0,.09,0,.028,.18,.015,.005);box(mn,C.red,0,.13,0,.018,.26,.012,.005);sphere(g,C.brass,0,0,.105,.028);return {g,hr,mn};
  };
  const door=(g,x,z,color=C.teal)=>{
    const q=grp(g,x,0,z);box(q,C.wood,0,1.13,0,1.13,2.26,.12);const panel=grp(q,-.45,0,.08);box(panel,color,.45,1.1,0,.9,2.18,.08,.025);box(panel,C.brass,.78,1.02,.06,.14,.045,.05,.014);return {root:q,panel};
  };
  const plant=(p,x,y,z)=>{
    cyl(p,0xb46c4e,x,y+.14,z,.2,.15,.28);for(let i=0;i<7;i++){let a=i*2.39;const leaf=sphere(p,0x619675,x+Math.cos(a)*.16,y+.44+(i%3)*.07,z+Math.sin(a)*.16,.22,[.44,1.13,.32]);leaf.rotation.z=.75*Math.cos(a);}
  };
  const shelf=(p,x,y,z,w=1.6)=>{
    box(p,C.wood,x,y,z,w,.085,.34);
    for(let i=0;i<6;i++){let col=[0xac6e58,0x638a7d,0xc6aa70,0x4f677c,0xbfa284,0xb7beb0][i];box(p,col,x-w/2+.16+i*.18,y+.22,z,.14,.36+.035*(i%3),.23,.015);}
  };
  const window=(p,x,y,z,w=1.45,h=1.22)=>{
    box(p,C.wood,x,y,z,w+.16,h+.16,.12);box(p,0x9ebed0,x,y,z+.07,w,h,.02,.02);box(p,C.cream,x,y,z+.105,.06,h,.05);box(p,C.cream,x,y,z+.105,w,.055,.05);
    for(let i=0;i<4;i++){box(p,0xb36d42,x-w/2-.08+i*.068,y,z+.15,.12,h+.16,.13,.04);box(p,0xb36d42,x+w/2+.08-i*.068,y,z+.15,.12,h+.16,.13,.04);}
  };
  const photo=(p,x,y,z,w=.5,h=.43)=>{
    const g=grp(p,x,y,z);box(g,C.wood,0,0,0,w,h,.06,.035);
    const {canvas,ctx,tex}=canvasTex(400,330);ctx.fillStyle='#c9b78a';ctx.fillRect(0,0,400,330);
    ctx.fillStyle='#718a82';ctx.fillRect(0,230,400,100);ctx.strokeStyle='#8f673c';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(40,250);ctx.lineTo(118,164);ctx.lineTo(180,250);ctx.lineTo(248,164);ctx.lineTo(323,250);ctx.stroke();
    [[112,103,'#d49d70','#34464f'],[225,136,'#e9b78b','#9f5b45'],[307,111,'#c98b68','#4e7b77']].forEach(([a,b,skin,shirt])=>{ctx.fillStyle=shirt;ctx.fillRect(a-35,b+36,70,92);ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(a,b,35,44,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#3c2d26';ctx.beginPath();ctx.ellipse(a,b-24,34,20,0,Math.PI,2*Math.PI);ctx.fill();ctx.fillStyle='#2b2527';for(const f of [-1,1]){ctx.beginPath();ctx.ellipse(a+f*12,b,4,7,0,0,Math.PI*2);ctx.fill();}});
    mesh(new THREE.PlaneGeometry(w-.055,h-.055),new THREE.MeshBasicMaterial({map:tex}),g,0,0,.037);return g;
  };
  const suitcase=(p,x,y,z)=>{
    const g=grp(p,x,y,z);box(g,0xa43738,0,.27,0,.88,.54,.34,.065);box(g,0x73343a,0,.27,.185,.82,.025,.025,.01);
    for(const dx of [-.23,.23])box(g,0x663e36,dx,.27,.187,.07,.44,.025,.009);
    const handle=mesh(new THREE.TorusGeometry(.16,.027,8,18,Math.PI),clay(C.wood),g,0,.56,0);handle.scale.y=.6;
    for(const dx of [-.28,.28])box(g,C.brass,dx,.47,.194,.09,.07,.025,.01);
    const lid=grp(g,0,.52,-.17);box(lid,0xad3e3b,0,.025,.17,.88,.08,.35,.045);
    const stamps=grp(g,0,.54,.01);box(stamps,0xe3c99a,0,0,0,.71,.027,.29,.012);
    for(let i=0;i<10;i++){const o=box(stamps,[0xb66e58,0x60918e,0x8a759c,0xd7a85e][i%4],-.28+(i%5)*.14,.019,-.065+Math.floor(i/5)*.13,.105,.01,.097,.003);box(stamps,C.cream,o.position.x,.027,o.position.z,.052,.008,.055,.002);}
    return {g,lid,stamps};
  };
  const bike=(p,x,z)=>{
    const g=grp(p,x,0,z);const wheels=[];
    for(const dx of [-.47,.47]){const wheel=grp(g,dx,.4,0);
      mesh(new THREE.TorusGeometry(.36,.052,10,36),clay(0x263137),wheel);
      mesh(new THREE.TorusGeometry(.29,.02,8,36),clay(C.brass),wheel);
      for(let i=0;i<10;i++){const a=i*Math.PI/5;rod(wheel,0x8f9b9f,[0,0,0],[.29*Math.cos(a),.29*Math.sin(a),0],.008);}
      wheels.push(wheel);
    }
    const frame=[[-.47,.4,0],[-.03,.4,0],[-.2,.9,0],[.29,.86,0],[.47,.4,0]];
    for(const [a,b] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]])rod(g,C.red,frame[a],frame[b],.032);
    rod(g,C.wood,[-.2,.9,0],[-.2,1.02,0]);box(g,0x32323a,-.2,1.05,0,.28,.08,.16);
    rod(g,C.brass,[.3,.86,0],[.38,1.11,0]);rod(g,0x413b38,[.38,1.11,-.18],[.38,1.11,.18],.023);return {g,wheels};
  };
  const world=grp(scene);
  const sets={K:grp(world),L:grp(world),S:grp(world),H:grp(world),Y:grp(world)};
  const kitchen=sets.K;room(kitchen);
  window(kitchen,.90,2.02,-2.12);shelf(kitchen,-.7,1.45,-1.95,1.6);shelf(kitchen,-.7,2.11,-1.95,1.6);
  box(kitchen,C.wood,-1.1,.45,-1.82,2.45,.9,.65);box(kitchen,C.cream,-1.1,.94,-1.82,2.54,.08,.72);
  for(let i=0;i<4;i++)box(kitchen,0x9a7859,-2.0+i*.6,.47,-1.46,.52,.69,.06,.035);
  const kettle=cyl(kitchen,C.petrol,-.45,1.12,-1.73,.11,.18,.31);box(kitchen,C.wood,-.45,1.32,-1.73,.18,.06,.15);
  const kitchenTable=table(kitchen,0,0,.0,2.45,.94), chairL=chair(kitchen,-1.48,.12),chairR=chair(kitchen,1.55,.05);
  const mugA=mug(kitchen,-.28,.83,.12,0xb95845),mugB=mug(kitchen,.76,.83,.12,0x638e85);
  const kDoor=door(kitchen,2.4,-2.08);const kClock=clock(kitchen,2.45,2.65,-2.05);
  const kPhoto=photo(kitchen,-.68,1.20,-1.43,.46,.36);const photoNear=photo(kitchen,1.13,1.09,.18,.47,.38);
  plant(kitchen,2.68,0,-.25);
  const rent=paper(kitchen,.32,1.06,.48,.52,.53,'#ede5d3',[['RENT DUE','#9a3939',43],['$1,200','#a73536',68],['BY MIDNIGHT','#3e444b',34],['UNPAID','#a73536',39]],-.10);
  const paid=paper(kitchen,.81,1.07,-.22,.5,.52,'#ecdfc6',[['COLLECTOR','#343f47',36],['$12,000','#426e5a',56],['EARLY: $18,000','#8b563c',32]],.09);
  const bridge=grp(kitchen,1.13,1.02,-.31);for(let i=0;i<4;i++){rod(bridge,0xab7a48,[-.25+i*.15,0,0],[-.18+i*.15,.17,0],.018);rod(bridge,0xab7a48,[-.18+i*.15,.17,0],[-.10+i*.15,0,0],.018);}rod(bridge,0xa5744c,[-.31,0,0],[.31,0,0],.03);
  const shoes=grp(kitchen,1.02,.86,.15);for(const x of [-.16,.16]){sphere(shoes,0x39383a,x,.08,0,.15,[.57,.52,1.25]);box(shoes,0x4a423c,x,.025,.03,.15,.06,.26,.025);}
  const wallet=grp(kitchen,-.15,.86,.47);box(wallet,C.wood,0,0,0,.37,.065,.25,.025);box(wallet,0x8aa982,.03,.04,.02,.15,.015,.13,.007);
  const offer=paper(kitchen,.72,1.06,.45,.49,.52,'#e8e8d4',[['ENGINEERING','#354a54',29],['APPRENTICE','#354a54',35],['OFFER','#2b7654',55],['MONDAY','#354a54',34]],.02);
  const spill=mesh(new THREE.CircleGeometry(.16,24),clay(0x724835,.32),kitchen,-.28,.833,.12);spill.rotation.x=-Math.PI/2;spill.scale.set(1,.55,1);
  const teaPot=grp(kitchen,.4,.92,.10);sphere(teaPot,0x607e82,0,.07,0,.17,[1.12,.82,1]);cyl(teaPot,C.cream,0,.22,0,.07,.1,.04);rod(teaPot,0x607e82,[.13,.05,0],[.34,.14,0],.055);mesh(new THREE.TorusGeometry(.12,.025,8,20),clay(0x607e82),teaPot,-.16,.11,0);
  const grocery=grp(kitchen,1.55,.79,.28);
  for(const dx of [-.23,.23]){box(grocery,0xb49163,dx,.23,0,.37,.46,.3);sphere(grocery,0x7a965b,dx,.5,0,.10,[1,1.3,1]);sphere(grocery,0xc4974d,dx+.08,.48,.02,.10);}
  const library=sets.L;room(library,0xe1d9c5,0x8c9c85);
  for(const x of [-1.75,.2,2]){for(const y of [.45,1.02,1.59,2.16])shelf(library,x,y,-1.95,1.5);}
  table(library,.5,0,.02,2.9,1.0);paper(library,1.72,2.68,-2.05,1.2,.52,'#e9d7b6',[['LIBRARY AUCTION','#39474a',52]],0);
  const aucClock=clock(library,-2.43,2.75,-2.04);const aucCase=suitcase(library,.4,.83,.14);const aucTicket=paper(library,-.48,1.04,.46,.41,.41,'#f0dfc5',[['LOT 07','#4b585b',47],['$40','#93532f',62]],.03);
  const shop=sets.S;room(shop,0xb4b6a3,0x536e72);shelf(shop,-1.2,1.24,-1.9,2.6);shelf(shop,-1.2,2.02,-1.9,2.6);
  table(shop,0,0,.0,2.72,1.03);const shopCase=suitcase(shop,.24,.83,.06);
  const collectorReceipt=paper(shop,-.54,1.14,.42,.62,.63,'#f2e7d2',[['COLLECTOR','#344850',35],['PAID $12,000','#376b52',48],['BEFORE 11 AM','#674b3f',36],['$18,000','#a34c38',47]],.02);
  const sClock=clock(shop,2.4,2.48,-2.07);paper(shop,1.8,1.65,-2.03,1.2,.58,'#e7daba',[['VALUATIONS','#334d4a',44],['& ANTIQUES','#334d4a',36]],0);
  const hospital=sets.H;room(hospital,0xc8d9d7,0x8aadb0);
  window(hospital,-.92,2.02,-2.11,1.38,1.03);const hDoor=door(hospital,-2.28,-2.02,0xa9c6c9);
  for(let i=0;i<5;i++)box(hospital,0x98b7bb,-1.0+i*.50,2.75,-2.03,.38,.07,.05);
  box(hospital,0xb2bac0,1.08,.47,-.25,1.30,.23,2.24,.055);
  for(const a of [-.42,.42])for(const b of [-.8,.8])box(hospital,0x57787e,1.08+a,.24,-.25+b,.09,.45,.09);
  box(hospital,0xf0f1ec,1.08,.66,-.25,1.30,.17,2.18,.085);
  box(hospital,0xe5ede8,1.08,.82,-1.0,.98,.18,.48,.08);
  const blanket=box(hospital,0x83b5b4,1.08,.97,.53,1.25,.20,.96,.10);
  box(hospital,0xb7d3d5,1.08,1.03,-1.42,1.38,.82,.08,.06);chair(hospital,2.36,-.7,0x84979b);
  const blazer=box(hospital,0x3b4a61,2.36,.99,-.88,.49,.73,.15,.05);
  const hospitalCart=table(hospital,-.5,0,.3,1.05,.68);paper(hospital,2.14,2.04,-2.03,.7,.48,'#f0f3ed',[['WARD 04','#568997',49]],0);
  const hNotice=paper(hospital,-.12,1.02,.40,.43,.39,'#e8ede5',[['APPOINTMENT','#385760',33],['MISSED','#a24e46',45]],.05);
  const hospitalClock=clock(hospital,2.45,2.65,-2.06);
  const street=sets.Y;floor(street,0x667775);box(street,0x8b9a91,0,.025,-.52,6.35,.05,2.1);
  box(street,0xb6a890,0,1.65,-2.18,6.4,3.3,.15);box(street,C.petrol,0,.07,-1.42,6.2,.14,.31);
  const intDoor=door(street,.85,-2.01,0x527a83);paper(street,.85,2.64,-2.01,1.9,.45,'#dbd8c3',[['ENGINEERING INTERVIEWS','#385259',37]],0);
  for(const x of [-1.95,2.39]){box(street,0xc0d5cd,x,1.60,-2.07,.9,1.13,.06);box(street,C.wood,x,1.60,-2.01,.04,1.18,.035);}
  for(let i=0;i<8;i++)box(street,C.cream,-2.8+i*.72,.016,1.58,.38,.015,.07,.005);
  const bench=grp(street,-1.5,0,-1.3);box(bench,C.wood,0,.48,0,1.45,.11,.45);box(bench,C.wood,0,.83,-.19,1.45,.32,.07);
  for(const x of [-.53,.53])box(bench,C.petrol,x,.24,0,.11,.48,.33);
  plant(street,2.44,0,-1.12);const yBike=bike(street,.22,.5);
  const umbrella=grp(street);const canopy=mesh(new THREE.SphereGeometry(.78,24,12,0,Math.PI*2,0,Math.PI*.43),clay(0x416f78),umbrella);canopy.scale.y=.43;rod(umbrella,C.wood,[0,-.83,0],[0,.08,0],.025);
  const rain=grp(street);const drops=[];
  for(let i=0;i<65;i++){const o=mesh(new THREE.CylinderGeometry(.007,.007,.16,5),new THREE.MeshBasicMaterial({color:0xbad1d4,transparent:true,opacity:.55}),rain);o.rotation.z=-.17;drops.push(o);}
  const streetLetter=paper(street,.83,1.08,.28,.48,.52,'#ede6cf',[['APPRENTICE','#34535b',37],['OFFER','#367552',56]],.04);
  const makeActor=(opts)=>createUrbanClayCharacter(THREE,{materials:matLib,age:'adult',footwear:'sneakers',...opts});
  const you=makeActor({skinTone:0xcf9873,hairStyle:'parted',shirtStyle:'polo',shirtColor:0x344c65,pantsColor:0x394a50,shoeColor:0xdec9ad,watch:true});
  const noah=makeActor({skinTone:0xe0ab82,hairStyle:'short-crop',shirtColor:0x9c614e,pantsColor:0x40575d,shoeColor:0xddc0a0});
  const hurt=makeActor({skinTone:0xe0ab82,hairStyle:'short-crop',shirtColor:0x99afb0,pantsColor:0x526b70,shoeColor:0xd5dbd6,armCast:true});
  const dealer=makeActor({skinTone:0xbf8964,hairStyle:'short-crop',hairColor:0x776656,shirtColor:0x54746a,pantsColor:0x59594b,shirtStyle:'polo'});
  const clerk=makeActor({skinTone:0xd9a47c,gender:'female',hairStyle:'top-bun',shirtColor:0x936b7c,pantsColor:0x5e6672});
  const actors=[you,noah,hurt,dealer,clerk];for(const a of actors)scene.add(a.root);
  const phone=grp(scene);
  const phoneShell=box(phone,0x222c39,0,0,0,.47,.82,.052,.052);
  const {canvas,ctx,tex}=canvasTex(600,1000);
  mesh(new THREE.PlaneGeometry(.423,.755),new THREE.MeshBasicMaterial({map:tex}),phone,0,0,.029);
  box(phone,0x424a52,0,.399,.025,.15,.025,.018,.008);
  const phoneStand=grp(scene);box(phoneStand,0x6c6865,0,-.04,.06,.25,.08,.19);box(phoneStand,0x65666a,0,.10,.045,.12,.24,.10);
  const timeCard=createHudCard(THREE,{title:'YESTERDAY',subtitle:'Timeline changed',width:1.40,height:.36,accentHex:'#a9d5db'});scene.add(timeCard);
  const hemi=new THREE.HemisphereLight(0xffe4ca,0x495c67,1.4), key=new THREE.DirectionalLight(0xffe5c8,3.15), rim=new THREE.DirectionalLight(0xb6d4e4,1.05);
  scene.add(hemi,key,rim,key.target);key.position.set(-3.6,5.8,3.4);key.target.position.set(0,0,0);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4.5,right:4.5,top:5,bottom:-4,near:.1,far:14});key.shadow.bias=-.0003;key.shadow.normalBias=.025;
  rim.position.set(3,4,-3);
  const temp=new THREE.Vector3(), target=new THREE.Vector3();
  const PALETTE={K:[0x22383f,0xffddb4,0xadc6dc],L:[0x617273,0xffedcf,0xb7d1d3],S:[0x35474d,0xffe2ae,0x9abfbd],H:[0x536d75,0xe4f4ff,0xaac9d1],Y:[0x728387,0xd4e2e5,0xcde2e6]};
  const phoneActions=new Set(['phone','send','cash','slots','alert','calendar','words','warn','news','type','msg1','msg2','msg3','text','call','hospital','money','delete','zero','wallet']);
  const twoActions=new Set(['two','brother','talk','say','hug','coffee','walk','rain','umbrella','interview']);
  let lastPhone='';
  function drawPhone(s,u){
    const i=num(s),a=s.action,st=s.economy.after;let title='SEND TO YESTERDAY',sub='10 words per message',body='',small='',mode='app',highlight=0;
    if(i===1){mode='bank';title='BANK BALANCE';body='$40';small='RENT STILL UNPAID';}
    else if(a==='cash'||a==='wallet'||s.text.includes('rent for ten months')||i===155){mode='bank';title='BANK BALANCE';body='$'+st.bankBalance.toLocaleString('en-US');small=st.bankBalance===40?'RENT STILL UNPAID':'TRANSACTION VERIFIED';}
    else if(a==='news'){title='LOCAL NEWS';body='Rare stamps found in red suitcase';small='LIBRARY AUCTION · YESTERDAY';}
    else if(a==='calendar'){title='DELIVER TO';body='YESTERDAY';small='Your own phone · morning';}
    else if(a.startsWith('msg')||a==='type'||i===94||i===95||i===34||i===115){const n=s.cycle===1?1:s.cycle===2?2:3;title='MESSAGE '+n;body=board.messages[n];small='10 / 10 WORDS';if(i===94){body='Change the delivery, warn Noah, keep him safe, and…';small='TOO MANY WORDS';}if(i===95){body='Draft deleted';small='0 / 10 WORDS';}}
    else if(a==='send'||i===35){title='MESSAGE SENT';body='DELIVERED TO YESTERDAY';small=st.remaining+' REMAINING';}
    else if(a==='hospital'||i===66){title='HOSPITAL';body='Noah · Ward 04';small='PLEASE CALL';}
    else if(a==='call'||s.text.includes('call')){title=i>=153?'LANDLORD':i>=96&&i<101?'COLLECTOR':'NOAH';body=i===62?'VOICEMAIL':i===158?'DISCUSS TOMORROW':i===123?'RING 2':i===122?'RING 1':'CALLING…';small='PHONE';}
    else if(i>=128&&i<=131){mode='inbox';title='YESTERDAY · INBOX';sub='3 RECEIVED · newest first';highlight=i===129?1:i===130?2:i===131?3:0;}
    else if(i===146||i>=161&&i!==165){mode='off';title='';}
    else if(a==='warn'){body=st.remaining===0?'NO MESSAGES LEFT':'PERMANENT CHANGE';small='All received messages remain';}
    else if(i===101||i===103){mode='wallpaper';title='NOAH · MODEL BRIDGE';body='';}
    else if(i===112||i===82||i===25){mode='inbox';title='RECEIVED MESSAGES';sub=st.sent.length+' DELIVERED';}
    else if(i===2||i===20){body='SEND TO YOURSELF';small='YESTERDAY MORNING';}
    else if(i===23){body='EXACTLY 10 WORDS';small='PER MESSAGE';}
    else if(i===6){body='YOU HAVE TWO LEFT';small='IRREVERSIBLE LIMIT';}
    else if(a==='money'){mode='bank';title='BANK BALANCE';body='$18,000';small='HOSPITAL BILL';}
    const k=[i,mode,title,body,small,highlight].join('|');if(k===lastPhone)return;lastPhone=k;
    ctx.fillStyle=mode==='off'?'#121c27':'#13293b';ctx.fillRect(0,0,600,1000);ctx.fillStyle='#a5bfc4';ctx.fillRect(0,0,600,53);ctx.fillStyle='#263c48';ctx.font='bold 28px system-ui';ctx.fillText('●  ▪  ▰',450,37);
    if(mode==='off'){tex.needsUpdate=true;return;}
    writeText(ctx,title,35,125,530,46,52,'#f4dfa8');writeText(ctx,mode==='bank'?'BANK APP · LOCAL':sub,35,177,530,30,39,'#bcd1d5',600);
    if(mode==='bank'){writeText(ctx,body,35,390,530,102,114,'#8ad6ac',800);writeText(ctx,small,35,550,530,35,43,'#e4ded2');}
    else if(mode==='inbox'){
      const received=i>=128&&i<=131?[1,2,3]:st.sent;
      for(let n=1;n<=3;n++){const y=228+(n-1)*175;ctx.fillStyle=highlight===n?'#527b78':received.includes(n)?'#29495b':'#202e40';ctx.fillRect(28,y,544,154);writeText(ctx,'#'+n,47,y+45,500,34,40,'#e8c37e');writeText(ctx,received.includes(n)?board.messages[n]:'PENDING',104,y+41,445,29,35,'#f3f0e4');}
      if(i===131){writeText(ctx,'IGNORE #1 AND #2',35,810,530,40,45,'#9adbaf');}
    } else if(mode==='wallpaper'){ctx.fillStyle='#9ab7a2';ctx.fillRect(70,230,460,400);ctx.strokeStyle='#9f7452';ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(95,580);for(let n=0;n<4;n++){ctx.lineTo(135+n*100,400);ctx.lineTo(185+n*100,580);}ctx.stroke();ctx.fillStyle='#d7a47a';ctx.beginPath();ctx.arc(305,328,58,0,Math.PI*2);ctx.fill();}
    else {
      if(body){const y=body.startsWith('DELIVERED')?300:260;writeText(ctx,body,35,y,530,body.length>40?48:61,body.length>40?61:72,'#fff2d6');}
      if(small)writeText(ctx,small,35,690,530,35,43,small.includes('TOO')?'#e0a18c':'#a9d7cc');
      for(let n=1;n<=3;n++){ctx.fillStyle=st.sent.includes(n)?'#40555b':'#deb36f';ctx.fillRect(40+(n-1)*181,790,160,60);ctx.fillStyle=st.sent.includes(n)?'#c3d1cc':'#24333d';ctx.font='bold 32px system-ui';ctx.fillText(st.sent.includes(n)?'SENT':'OPEN',62+(n-1)*181,831);}
      writeText(ctx,st.remaining+' REMAINING',38,940,530,49,56,st.remaining===0?'#f0ab95':'#e5c48d');
    }
    tex.needsUpdate=true;
  }
  const basePose={hipsRot:[0,0,0],spineRot:[0,0,0],neckRot:[0,0,0],headRot:[0,0,0],leftShoulder:[.04,0,-.16],leftElbow:[-.12,0,0],rightShoulder:[.04,0,.16],rightElbow:[-.12,0,0],leftHip:[0,0,0],rightHip:[0,0,0],leftKnee:[0,0,0],rightKnee:[0,0,0]};
  const walkPose=(v,phase)=>{const stride=.26*Math.sin(phase);return {leftHip:[stride,0,0],rightHip:[-stride,0,0],leftKnee:[Math.max(0,-stride)*.55,0,0],rightKnee:[Math.max(0,stride)*.55,0,0],leftShoulder:[-stride*.65,0,-.10],rightShoulder:[stride*.65,0,.10]};};
  function actor(a,x,z,yaw,expr,t,phase,gesture='idle',u=.5){
    a.root.visible=true;a.root.position.set(x,0,z);a.root.rotation.set(0,yaw,0);a.shadowDisc.visible=true;a.joints.leftArm.hand.rotation.set(0,0,0);a.joints.rightArm.hand.rotation.set(0,0,0);
    const breath=.018*Math.sin(t*2.1+phase),shift=.08*Math.sin(u*Math.PI);
    const p={...basePose,hipY:a.hipHeight,spineRot:[breath,0,.016*Math.sin(t*1.3+phase)],headRot:[.018*Math.sin(t*2+phase),.08*Math.sin(u*Math.PI),0]};
    if(gesture==='walk')Object.assign(p,walkPose(0,t*6+phase));
    if(gesture==='phone')Object.assign(p,{rightShoulder:[-.37-shift,0,-.14],rightElbow:[-1.05,0,-.1],headRot:[.13,.26,0],leftShoulder:[-.13,0,-.16]});
    if(gesture==='tap')Object.assign(p,{rightShoulder:[-.48,0,-.10],rightElbow:[-.78-.28*Math.sin(u*Math.PI),0,-.08],headRot:[.15,.34,0]});
    if(gesture==='talk')Object.assign(p,{rightShoulder:[-.25-.38*Math.sin(u*Math.PI),0,.40],rightElbow:[-.75,0,-.1],headRot:[-.04,.1*Math.sin(u*Math.PI),0]});
    if(gesture==='sad')Object.assign(p,{spineRot:[.10,0,0],headRot:[.17,0,.04],rightShoulder:[-.10,0,.08]});
    if(gesture==='hug')Object.assign(p,{leftShoulder:[-.6,0,-.9],leftElbow:[-.42,0,.2],rightShoulder:[-.45,0,.65],rightElbow:[-.8,0,-.3]});
    if(gesture==='reach')Object.assign(p,{rightShoulder:[-.92,0,.26],rightElbow:[-.48,0,0],headRot:[.13,.10,0]});
    if(gesture==='relief')Object.assign(p,{rightShoulder:[-.5,0,.26],rightElbow:[-.9,0,0],leftShoulder:[-.4,0,-.22],leftElbow:[-.8,0,0],headRot:[-.06,0,-.05]});
    a.setPose(p);a.applyExpression(expr,t,{lookX:gesture==='phone'||gesture==='tap'?.70:0,lookY:gesture==='phone'||gesture==='tap'?-.21:0,autoBlink:true,blinkOffset:phase*.4,talkAmount:0});
  }
  const cameraPos=new THREE.Vector3(), cameraTarget=new THREE.Vector3();
  function renderAt(t){
    const s=shotAt(t),i=num(s),u=clamp((t-s.startSec)/(s.endSec-s.startSec),0,1), a=s.action, focus=s.camera.focus,loc=s.location;
    const f=smooth(u);for(const [n,g] of Object.entries(sets))g.visible=n===loc;
    for(const r of actors)r.root.visible=false;
    const colors=PALETTE[loc];scene.background=new THREE.Color(colors[0]);scene.fog=new THREE.Fog(colors[0],12,28);
    key.color.set(colors[1]);rim.color.set(colors[2]);key.intensity=3.1;rim.intensity=.85;hemi.intensity=1.35;
    if(loc==='K'&&i>=140){key.intensity=3.65;key.color.set(0xffd49c);hemi.intensity=1.5;}
    if(a==='rewind'){key.intensity=2.6+.7*Math.cos(u*Math.PI*4);rim.intensity=1.45;}
    if(loc==='Y'&&(i===74||i===75||i>=134&&i<=135)){key.intensity=2.3;hemi.intensity=1.4;}
    const ph=phoneActions.has(a)||focus==='phone'||[1,6,24,31,35,41,51,63,69,76,78,80,82,84,90,91,92,97,99,101,103,112,121,124,125,128,129,130,131,132,141,155,158,161,165].includes(i);
    phone.visible=ph;phoneStand.visible=ph;timeCard.visible=a==='rewind';
    // Recalculate all animated object states each frame; no accumulated animation.
    rent.visible=loc==='K';paid.visible=loc==='K'&&(i>=40&&i<=56);offer.visible=loc==='K'&&i>=150;
    wallet.visible=loc==='K'&&(a==='wallet'||i===1||i===9||i===11||i===155);shoes.visible=loc==='K'&&i===13;
    bridge.visible=loc==='K';photoNear.visible=loc==='K'&&a==='photo'&&i<163;kPhoto.visible=loc==='K';
    teaPot.visible=loc==='K'&&i>=162;chairR.position.set(i>=162?1.55+.22*(i===162?f:1):1.55,0,i>=162?.05+.15*(i===162?f:1):.05);rent.rotation.x=i>=160?-Math.PI/2:0;rent.position.y=i>=160?.85:1.06;offer.rotation.x=i>=160?-Math.PI/2:0;offer.position.y=i>=160?.85:1.06;teaPot.rotation.z=i===163?-.55*Math.sin(u*Math.PI):0;
    spill.visible=loc==='K'&&i>=59&&i<=60;spill.scale.set(i===59?Math.max(.05,f):1-f*.7,.55,1);mugA.rotation.z=i===59?-.45*Math.sin(u*Math.PI):0;
    grocery.visible=loc==='K'&&i>=148&&i<=152;
    kDoor.panel.rotation.y=i===18?-.8*f:i===147||i===148?-.8*f:0;intDoor.panel.rotation.y=i===106||i===137?-.8*f:0;
    for(const c of [kClock,aucClock,sClock,hospitalClock]){let hours=loc==='K'&&i>=140?11:loc==='L'?11:loc==='S'?11:8,minutes=loc==='K'&&i>=140?59:loc==='L'?52:loc==='S'?28:15;if(a==='rewind')minutes=15-45*u;c.hr.rotation.z=-hours*Math.PI/6-minutes*Math.PI/360;c.mn.rotation.z=-minutes*Math.PI/30;}
    aucCase.lid.rotation.x=i===29?-1.35*f:0;aucCase.stamps.visible=i===29;shopCase.lid.rotation.x=a==='stamp'?-1.35*f:0;shopCase.stamps.visible=a==='stamp';
    rain.visible=loc==='Y'&&([74,75,134,135,136].includes(i));drops.forEach((d,n)=>d.position.set(-3+((n*1.721)%6),.25+((n*.613+4-t*2.2)%3+3)%3,-1.75+(n*.581)%3.8));
    yBike.g.visible=loc==='Y'&&[74,75].includes(i);yBike.g.position.set(i===74?lerp(-1.0,.75,f):.75,0,.45);yBike.g.rotation.set(0,0,i===75?-.45:0);for(const wheel of yBike.wheels)wheel.rotation.z=i===74?-u*5:0;
    umbrella.visible=loc==='Y'&&[134,135,136].includes(i);umbrella.position.set(.0,2.12,.27);
    streetLetter.visible=loc==='Y'&&[106,107,109,137,138,139].includes(i);streetLetter.position.set(.76,1.03,.25);
    const corridor=loc==='H'&&i>=88;
    blanket.visible=loc==='H'&&!corridor;blazer.visible=loc==='H'&&!corridor;
    const appearNoah=loc==='K'&&(i>=12&&i<=18||i>=148&&i<=167);
    let px=-1.12,pz=.02,nx=1.11,nz=.05;
    let gesture=ph?(a==='send'||a==='type'||a.startsWith('msg')?'tap':'phone'):['talk','say','brother'].includes(a)?'talk':a==='hug'?'hug':a==='sad'?'sad':a==='relief'?'relief':['bill','photo','interview','case','receipt','coffee','mop'].includes(a)?'reach':'idle';
    if(loc==='Y'){px=-.65;pz=.48;nx=.60;nz=.49;if([45,105,127,133,134,135].includes(i)){px+=lerp(-.5,.40,f);nx+=lerp(-.5,.40,f);gesture='walk';}}
    if(loc==='H'){px=-.91;pz=.38;if(corridor){px=-1.12;pz=.69;}if(i===88){px=lerp(-.75,-1.32,f);gesture='walk';}}
    if(loc==='K'&&i===18){nx=lerp(1.12,2.22,f);nz=lerp(.14,-1.45,f);}
    if(loc==='K'&&i===148){nx=lerp(2.21,1.14,f);nz=lerp(-1.05,.18,f);grocery.position.set(nx,.68,nz+.24);}else grocery.position.set(1.55,.79,.28);
    if(loc==='K'&&(gesture==='tap'||i===35)){px=-.95;pz=.13;}
    if(loc==='L'||loc==='S'){px=-1.10;pz=.45;gesture=a==='case'||a==='pay'?'reach':gesture;}
    if(loc==='Y'&&i===125){px=-1.9;nx=.3;gesture='idle';}
    if(loc==='Y'&&i===74){px=-2.15;nx=yBike.g.position.x;nz=.5;}
    if(loc==='Y'&&i===75){px=-2.15;nx=2.9;}
    if(!(loc==='Y'&&[74,75,125].includes(i)) && !(loc==='L'&&i===28)) actor(you,px,pz,loc==='H'&&!corridor?.58:.18,[1,9,141].includes(i)?'sad':s.emotion,t,.73,gesture,u);
    if(appearNoah||loc==='Y'&&i!==75){
      const nGesture=i===13?'reach':i===148||i===18||[45,105,127,133,134,135].includes(i)?'walk':a==='hug'?'hug':i===125?'phone':a==='talk'||a==='say'?'talk':a==='coffee'||a==='interview'||i===148?'reach':'idle';
      actor(noah,nx,nz,-.22,i>=148||loc==='Y'?'happy':'neutral',t,1.6,nGesture,u);
      if(i===74){const bx=yBike.g.position.x,bz=yBike.g.position.z;actor(noah,bx,bz+.44,Math.PI/2,'focused',t,1.6,'walk',u);noah.root.updateMatrixWorld(true);const chain=noah.joints.rightArm;const h=new THREE.Vector3(bx+.32,1.12,bz+.18);reach(chain,h,new THREE.Vector3(0,-1,0));const wq=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),new THREE.Vector3(1,0,0));chain.hand.quaternion.copy(chain.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq));}
    }
    if(loc==='Y'&&streetLetter.visible&&noah.root.visible){noah.root.updateMatrixWorld(true);noah.joints.rightArm.hand.getWorldPosition(temp);streetLetter.position.copy(temp).add(new THREE.Vector3(.17,.17,.13));}
    if(loc==='H'&&!corridor){
      actor(hurt,1.08,-.04,0,'sad',t,1.4,'sad',u);hurt.root.position.set(1.08,.79,.70);hurt.root.rotation.set(-Math.PI/2+.11,0,0);hurt.shadowDisc.visible=false;
      hurt.setPose({...basePose,hipY:hurt.hipHeight,leftShoulder:[-.28,0,-.34],leftElbow:[-1.18,.36,.85],rightShoulder:[-.18,0,.19],rightElbow:[-.45,0,0],headRot:[-.08,0,.04]});hurt.applyExpression('sad',t,{autoBlink:true});
    }
    if(loc==='L')actor(clerk,1.14,-.25,-.35,'neutral',t,1.6,a==='case'?'talk':'idle',u);
    if(loc==='S')actor(dealer,1.16,.09,-.30,'happy',t,2.1,a==='case'||a==='pay'?'reach':'talk',u);
    // The oversized tactile phone is staged in a small visible cradle on actual furniture.
    if(loc==='K'){phone.position.set(-.38,1.27,.44);phoneStand.position.set(-.38,.88,.24);}
    else if(loc==='H'){phone.position.set(-.47,1.27,.59);phoneStand.position.set(-.47,.84,.39);}
    else if(loc==='Y'){phone.position.set(-.64,1.15,.80);phoneStand.visible=false;}
    else {phone.position.set(-.45,1.24,.51);phoneStand.position.set(-.45,.84,.31);}
    phone.rotation.set(-.07,0,.015);
    if(i===121||i===122||i===123||i===124||i===125||i===153||i===154||i===158){
      const a0=i===125?noah:you;a0.root.updateMatrixWorld(true);a0.joints.rightArm.hand.getWorldPosition(temp);phone.position.copy(temp).add(new THREE.Vector3(.06,.10,.12));phone.rotation.set(-.06,-.08,.13);phoneStand.visible=false;
    }
    if(i===132){phone.visible=u<.7;phone.position.y=lerp(1.16,.48,f);phoneStand.visible=false;}
    if(i===161){phone.position.set(-.38,lerp(1.27,.94,f),.44);phone.rotation.x=lerp(-.07,-Math.PI/2,f);}
    if(ph)drawPhone(s,u);
    let gripError=null;
    if(loc==='K'&&(a==='send'||a==='type'||a.startsWith('msg')||i===35)&&you.root.visible){
      you.root.updateMatrixWorld(true);const q=you.joints.rightArm;const touch=new THREE.Vector3(phone.position.x-.17,phone.position.y-.24,phone.position.z+.075);
      const edge=touch.clone().add(new THREE.Vector3(-.06,0,0));gripError=reach(q,edge,new THREE.Vector3(0,-1,0));
      q.hand.quaternion.copy(q.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),new THREE.Vector3(1,0,0))));
    }
    timeCard.position.set(.45,2.15,.32);timeCard.rotation.set(0,0,0);
    if(a==='rewind')timeCard.scale.setScalar(.92+.06*Math.sin(u*Math.PI));
    // Motivated miniature camera paths. Evidence shots are fixed, all others carry drift or travel.
    let tx=0,ty=1.15,tz=.10,dist=4.35,angle=(s.camera.variant-2)*.095,high=.35;
    if(focus==='phone'){tx=phone.position.x-.19;ty=phone.position.y+.03;tz=phone.position.z;dist=2.57;high=.11;angle*=.50;}
    if(focus==='hero'){tx=px;ty=1.40;tz=pz;dist=2.64;high=.20;}
    if(focus==='noah'){tx=loc==='H'?1.08:nx;ty=loc==='H'?1.15:1.38;tz=loc==='H'?-.62:nz;dist=loc==='H'?2.83:2.85;high=loc==='H'?1.80:.20;if(i===64||i===120){ty=.85;dist=3.5;}}
    if(focus==='notice'){tx=loc==='K'?.32:-.12;ty=1.05;tz=.48;dist=2.67;high=.38;}
    if(focus==='wallet'){tx=phone.position.x;ty=phone.position.y;tz=phone.position.z;dist=2.4;high=.14;}
    if(focus==='photo'){tx=loc==='K'?1.13:phone.position.x;ty=loc==='K'?1.17:phone.position.y;tz=loc==='K'?.18:phone.position.z;dist=2.80;high=.35;}
    if(focus==='clock'){tx=loc==='K'?2.45:loc==='L'?-2.43:2.4;ty=2.52;tz=-2.05;dist=3.30;high=.1;angle*=.45;if(a==='rewind'){tx=.04;ty=1.50;tz=.08;dist=4.1;high=.35;}}
    if(focus==='case'||focus==='stamp'){tx=loc==='L'?.40:.24;ty=1.25;tz=.15;dist=focus==='stamp'?2.15:3.25;high=focus==='stamp'?.91:.47;}
    if(focus==='receipt'){tx=loc==='S'?-.54:loc==='H'?-.12:.81;ty=1.19;tz=.42;dist=2.82;high=.31;}
    if(focus==='letter'){tx=loc==='Y'?.83:loc==='H'?2.13:.72;ty=loc==='H'?1.20:1.13;tz=loc==='H'?-.34:.32;dist=3.15;high=.32;}
    if(focus==='door'){tx=loc==='K'?2.2:loc==='H'?-1.8:.85;ty=1.44;tz=-.8;dist=4.5;high=.57;angle*=.3;}
    if(focus==='bike'){tx=yBike.g.position.x;ty=i===74?1.04:.70;tz=.53;dist=i===74?4.05:3.45;high=.50;angle=.03;}
    if(focus==='table'){tx=.03;ty=.94;tz=.2;dist=3.65;high=.75;}
    if(focus==='two'){tx=(px+nx)*.5;ty=1.01;tz=(pz+nz)*.5;dist=4.15;high=.49;}
    if(i===68){tx=.25;ty=1.15;tz=-.12;dist=5.05;high=1.55;}
    if(i===13){tx=1.02;ty=1.05;tz=.15;dist=2.75;high=.36;}
    if(i===164||i===166||i===167){tx=.1;ty=1.17;tz=.05;dist=4.70;high=.57;}
    if(i===1||i===9){tx=.12;ty=1.04;tz=.43;dist=3.05;high=.4;}
    if(i===3||i===35){tx=-.38;ty=1.27;tz=.44;dist=2.34;angle=0;}
    if(i===5||i===36||i===57||i===118){tx=phone.position.x;ty=phone.position.y;tz=phone.position.z;dist=1.8;angle=0;high=.10;}
    if(s.camera.mode==='LOCKED_EVIDENCE'&&focus==='phone'&&![5,36,57,118].includes(i)){tx=phone.position.x-.05;ty=phone.position.y;tz=phone.position.z;dist=1.75;angle=0;high=.10;}
    const lock=s.camera.mode==='LOCKED_EVIDENCE';const motion=lock?0:(s.camera.mode==='SUBTLE_DRIFT'?.07:.19);
    const yaw=angle+motion*(u-.5),travel=lock?0:motion*.50*Math.sin(u*Math.PI/2);
    cameraTarget.set(tx+(lock?0:.055*(u-.5)),ty+(lock?0:.022*Math.sin(u*Math.PI)),tz);
    cameraPos.set(tx+Math.sin(yaw)*(dist-travel),ty+high+(lock?0:.04*Math.sin(u*Math.PI)),tz+Math.cos(yaw)*(dist-travel));
    const lens=s.camera.lensMm;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(36/(2*lens*width/height)));
    // Phone-size readability takes precedence over optical-equivalent crop; close-ups use 45° maximum.
    if(focus==='phone'||focus==='wallet')camera.fov=36;
    else camera.fov=clamp(camera.fov,34,52);
    camera.position.copy(cameraPos);camera.up.set(0,1,0);camera.lookAt(cameraTarget);camera.updateProjectionMatrix();scene.updateMatrixWorld(true);
    return {id:s.id,index:i-1,time:t,shot:s,bank:s.economy.after.bankBalance,remaining:s.economy.after.remaining,camera:{pos:camera.position.toArray(),target:cameraTarget.toArray(),fov:camera.fov},visibleActors:actors.filter(a=>a.root.visible).length,gripError};
  }
  renderAt(0);
  return {scene,camera,renderAt,meta:{duration,style:'urban-clay-diorama',shots:board.shotCount,aspect:'16:9',provisionalWpm:165}};
}
