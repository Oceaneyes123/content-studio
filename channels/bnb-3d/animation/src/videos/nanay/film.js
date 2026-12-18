import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {shots} from './timeline.js';

const V=(...p)=>new T.Vector3(...p), up=V(0,1,0);
const {sin,cos,PI}=Math, mix=T.MathUtils.lerp;
const ease=(a,b,t)=>T.MathUtils.smootherstep(t,a,b);
const ink='#301b30', cream='#fff0cb', red='#db4838', gold='#ffb228', jade='#137873', navy='#213344', wood='#a7512e';
export function createFilm(canvas){
 const gl=new T.WebGLRenderer({canvas,antialias:true});
 gl.setSize(canvas.width,canvas.height,false);
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,9/16,.025,45);
 scene.background=new T.Color('#ffdaa0');
 const mats=new Map(),geo=new Map();
 function add(p,obj,x=0,y=0,z=0){p.add(obj);obj.position.set(x,y,z);return obj}
 const group=(p,...pos)=>add(p,new T.Group(),...pos);
 function shape(p,c,g,...pos){
  if(typeof c==='string'){
   if(!mats.has(c))mats.set(c,c.startsWith('!')?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.78}));
   c=mats.get(c);
  }
  const o=add(p,new T.Mesh(g,c),...pos);
  o.receiveShadow=o.castShadow=!c.isMeshBasicMaterial;return o;
 }
 const sphere=new T.SphereGeometry(1,24,18),rod=new T.CylinderGeometry(1,1,1,16);
 function ball(p,c,x,y,z,w,h=w,d=w){
  const o=shape(p,c,sphere,x,y,z);o.scale.set(w,h,d);return o;
 }
 function box(p,c,x,y,z,w,h,d,r=.02){
  const k=[w,h,d,r].join();
  if(!geo.has(k))geo.set(k,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d));
  return shape(p,c,geo.get(k),x,y,z);
 }
 function link(o,a,b,r){
  const diff=b.clone().sub(a);
  o.position.lerpVectors(a,b,.5);o.scale.set(r,diff.length(),r);o.quaternion.setFromUnitVectors(up,diff.normalize());
  return o;
 }
 const bar=(p,c,a,b,r)=>link(shape(p,c,rod),V(...a),V(...b),r);
 const ring=(p,c,x,y,z,r,d)=>shape(p,c,new T.TorusGeometry(r,d,8,40),x,y,z);
 function label(p,text,c,x,y,z,w,h){
  const el=document.createElement('canvas');el.width=768;el.height=160;
  const ctx=el.getContext('2d');ctx.fillStyle=c;ctx.font='900 122px Arial';ctx.textAlign='center';ctx.fillText(text,384,123,745);
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
  return shape(p,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),new T.PlaneGeometry(w,h),x,y,z);
 }
 const sun=add(scene,new T.DirectionalLight('#ffe0bc',2.05),-4,7,4);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22});
 sun.shadow.normalBias=.014; sun.shadow.camera.updateProjectionMatrix();
 const sky=add(scene,new T.HemisphereLight('#fff3ec','#e9af91',1.59));
 add(scene,new T.DirectionalLight('#ffbf7c',1.6),2,4,-4);
 const set=group(scene),cast=group(scene);
 // A kitchen facing the dining table.
 box(set,'#bd8262',0,-.085,0,15,.15,15,0);
 for(let i=-5;i<=5;i++)for(let j=-5;j<5;j++)
  box(set,(i+j)%2?'#dfaa82':'#ecc293',i,-.009,j,.99,.018,.99,0);
 box(set,'#ffd09a',-1.8,2.4,-3.18,6.5,5,.2,0);
 box(set,'#e19863',3,2.5,-5.6,5,5,.2);
 box(set,'#db965b',4.75,2,-.55,.2,6,10);
 box(set,'#efab6d',-4.45,2,0,.2,6,9);
 for(let x=-4;x<1.45;x+=.24) box(set,jade,x,.66,-3,.227,1.32,.08);
 box(set,wood,-1.29,1.34,-2.95,5.5,.09,.13);
 for(const x of [1.4,4.35])box(set,wood,x,1.91,-3,.17,3.92,.24);
 box(set,wood,2.87,3.8,-3,3.05,.26,.26);

 const bulb=ball(set,'!#fffce2',0,3.52,0,.17);
 const wire=bar(set,ink,[0,3.65,0],[0,4.55,0],.016);
 const shade=shape(set,gold,new T.CylinderGeometry(.09,.37,.22,28),0,3.7,0);
 const light=add(set,new T.PointLight(0xffbd6a,2,5),0,3.35,0);
 // Louvered window, distant roofs, utility lines and plants.
 box(set,wood,-.35,2.43,-3,2.8,1.77,.17);
 box(set,'!#91d7df',-.35,2.43,-2.9,2.63,1.6,.04);
 for(let i=0;i<5;i++){
  const x=i*.51-1.36;
  box(set,i%2?'#ffbc63':'#fae6c0',x,1.95,-2.85,.5,.54,.07);
  box(set,red,x,2.22,-2.81,.52,.083,.055);
  box(set,jade,x,1.98,-2.8,.23,.24,.03);
  box(set,wood,x-.25,2.42,-2.73,.04,1.65,.06);
 }
 for(let i=0;i<6;i++)box(set,cream,-.35,1.74+i*.267,-2.69,2.62,.027,.07);
 function plant(x,z,s){
  const g=group(set,x,0,z);g.scale.setScalar(s);
  shape(g,'#ba4c30',new T.CylinderGeometry(.33,.22,.52,18),0,.26,0);
  bar(g,'#f0975a',[0,.43,0],[0,.54,0],.37);
  for(let i=0;i<10;i++){
   const a=i*2.4;
   const l=ball(g,i%2?'#50884a':'#8bb644',.23*cos(a),.8+i%3*.1,.23*sin(a),.11,.46,.077);
   l.rotation.set(.64*sin(a),0,-.64*cos(a));
  }
 }
 plant(-1.59,-2.43,1);plant(1.4,-2.46,1.45);
 box(set,'#f7bc73',2.88,2,-3.2,3,6,.22);
 for(let i=-4;i<=4;i++){
  box(set,jade,i,.52,-2.28,.98,1,.88,.04);
  box(set,'#35908b',i,.52,-1.83,.89,.86,.045);
  box(set,gold,i,.8,-1.78,.3,.046,.075);
 }
 box(set,cream,0,1.07,-2.27,9,.1,1);
 box(set,navy,-1.68,1.13,-2.18,1.21,.042,.61);
 ring(set,navy,-1.68,1.41,-2.45,.22,.032);
 for(const y of [1.68,2.31,2.94]){
  box(set,wood,2.45,y,-2.75,2.5,.09,.62);
  for(let i=0;i<5;i++){
   const x=1.53+i*.45;
   bar(set,[red,cream,jade,gold,cream][i],[x,y+.05,-2.7],[x,y+.34,-2.7],.16);
   ball(set,wood,x,y+.36,-2.7,.17,.04,.17);
   box(set,cream,x,y+.2,-2.54,.17,.085,.012);
  }
 }
 const tabletop=group(set,0,1,.94);
 box(tabletop,wood,0,-.095,0,4.7,.16,1.48,.06);
 for(let i=-3;i<=3;i++)box(tabletop,i%2?'#dd9054':'#e9a566',0,-.014,i*.207,4.65,.025,.204,.009);
 for(const x of [-2,2])for(const z of [-.5,.5])box(tabletop,wood,x,-.54,z,.12,.95,.12);
 const cloth=box(tabletop,'#ffc566',0,.004,.32,4.64,.012,.44);
 for(const z of [.14,.5])box(tabletop,red,0,.012,z,4.64,.004,.017,0);
 function person(type){
  const boy=type>=2,joy=type===0,skin=['#df8958','#efa16b','#da7848','#e78e54','#f19a62'][type],hair=ink;
  const g=group(cast),torso=group(g,0,1.13,0),h=group(torso,0,.965,0);
  const shirt=new T.MeshStandardMaterial({color:[jade,red,'#2474b1','#2474b1',gold][type]});
  ball(torso,shirt,0,.047,0,boy?.443:.35,.547,.319);
  for(let i=0;i<3;i++)ball(torso,cream,0,.33-i*.135,.31,.024);
  if(boy){
   box(torso,'#e9ae54',.206,.164,.274,.145,.128,.026);
   for(const s of [-1,1])box(torso,cream,s*.102,.431,.225,.105,.21,.057).rotation.z=-s*.74;
  }
  ball(h,skin,0,0,0,.555,.508,.502);
  ball(h,hair,0,.086,-.122,.57,.51,.47);
  if(joy){
    ball(h,hair,.18,.53,-.2,.284);
    ball(h,'#d9cad1',-.33,.38,.316,.067,.18,.05).rotation.z=-.67;
    box(torso,'#54bdb1',0,.048,.307,.46,.55,.06,.04);
    box(torso,cream,0,.093,.345,.28,.16,.023);
   }
   if(type===1){
    for(let i=0;i<4;i++)ball(h,hair,-.49-.071*i,.38-.19*i,-.25,.19);
    ball(h,gold,-.51,.4,-.16,.093);
   }
  const tuft=group(h);
  for(let i=-2;i<=2;i++){
   ball(tuft,hair,.18*i,.407-.019*i*i,.22,.209,.143,.16).rotation.z=boy?.34:-.32;
  }
  if(type===2)ball(tuft,ink,.12,.51,.198,.34,.136,.167).rotation.z=.29;
  if(joy)ring(h,gold,.18,.52,-.055,.17,.026);
  const eyes=[],arms=[],feet=[];
  for(const s of [-1,1]){
   ball(h,skin,s*.533,-.043,0,.092,.128,.086);
   ball(h,'#a94934',s*.576,-.043,.04,.036,.064,.042);
   if(joy)ring(h,gold,s*.565,-.16,.039,.053,.014);
   const eye=group(h,s*.186,0,.477);
   ball(eye,ink,0,0,.005,.044,.079,.027);ball(eye,'!#fff6d2',.01,.026,.03,.012);
   const brow=ball(h,ink,s*.188,.157,.453,.107,.027,.027);
   if(type===1)ring(h,navy,s*.191,0,.509,.155,.017);
   eyes.push({eye,brow,s});
   const upper=shape(g,ink,rod),lower=shape(g,ink,rod);
   const elbow=ball(g,ink,0,0,0,.046),hand=ball(g,skin,0,0,0,.089);
   ball(hand,skin,-s*.056,.049,.014,.047);
   ball(torso,shirt,s*.343,.218,0,.117,.15,.128);
   arms.push({upper,lower,elbow,hand,s});
   const foot=group(g,s*.2,0,.061);
   ball(foot,ink,0,.063,.038,.116,.06,.19);
   ball(foot,boy?gold:cream,0,.104,.084,.112,.05,.058);
   bar(g,navy,[s*.2,.09,.01],[s*.18,.917,0],.066);feet.push(foot);
  }
  if(type===1)bar(h,navy,[-.05,.023,.51],[.05,.023,.51],.015);
  if(type===3)for(let i=-2;i<=2;i++)ball(h,ink,i*.136,.53,0,.126);
  const mouth=group(h,0,-.213,.464);
  ball(mouth,ink,0,0,0,.11,.085,.024);
  ball(mouth,'#ff726f',0,-.036,.021,.065,.027,.009);
  box(mouth,cream,0,.04,.02,.134,.028,.01);
  const grin=group(h,0,-.201,.469);
  for(const sign of [-1,1]){
   ball(grin,ink,sign*.048,.015,0,.064,.012,.013).rotation.z=sign*.42;
  }
  if(type===4)box(mouth,ink,0,.04,.032,.045,.031,.012);

  function pose(t,x,z,turn,tilt,lean,open,emotion,targets,tap=0,y=0){
   g.position.set(x,y,z);
   torso.position.y=1.13+lean*.085+.009*sin(4*t);
   torso.rotation.z=lean*.15;h.rotation.set(tilt,turn,lean*.092);
   tuft.rotation.z=.016*sin(t*8)*tap;
   const happy=emotion<-.35;
   const blink=Math.min(1,Math.abs(sin(1.37*t+type+.9)) * 12);
   for(const {eye,brow,s} of eyes){
    eye.scale.y=blink*(happy?.17:1+emotion*.26);eye.position.x=s*.186+turn*.026;
    brow.position.y=.163+emotion*.062+(s===1?.024*sin(4*t):0);
    brow.rotation.z=s*(.18-emotion*.46);
   }
   grin.visible=happy&&open<.36;mouth.visible=!grin.visible;
   mouth.scale.set(happy?1.19:1.12-open*.41,.15+open,1);
   feet[0].position.y=tap*.062*Math.max(0,sin(11*t));
   arms.forEach(({upper,lower,elbow,hand,s},i)=>{
    const start=V(s*.343,.218,0).applyEuler(torso.rotation).add(torso.position);
    const end=targets[i]?V(...targets[i]).sub(g.position).divideScalar(g.scale.x):V(s*.435,.84+.036*sin(5*t+i),.203);
    const mid=start.clone().lerp(end,.5);
    mid.y-=Math.max(.025,.29-start.distanceTo(end)*.23);
    mid.x+=s*.107;mid.z+=.045;
    link(upper,start,mid,.046);link(lower,mid,end,.045);
    elbow.position.copy(mid);hand.position.copy(end);
   });
  }
  return {g,h,pose,shirt};
 }

 const [mom,bea,a,b,kid]=[0,1,2,3,4].map(person);
 bea.g.scale.setScalar(.87);a.g.scale.setScalar(.72);b.g.scale.setScalar(.72);kid.g.scale.setScalar(.63);
 const riceColor='#fff9df';
 function rice(p,size){
  const g=group(p);
  ball(g,riceColor,0,.062,0,.18,.107,.18);
  for(let i=0;i<49;i++){
   const r=Math.sqrt(i/49),theta=i*2.4;
   ball(g,i%3?riceColor:'#ffefc7',r*.177*cos(theta),.064+.103*Math.sqrt(1-r*r),r*.177*sin(theta),.033,.02,.017).rotation.y=theta;
  }
  g.scale.setScalar(size);return g;
 }
 function dish(color){
  const g=group(set);
  ball(g,cream,0,0,0,.313,.036,.313);
  ring(g,color,0,.035,0,.298,.022).rotation.x=PI/2;
  ring(g,color,0,.033,0,.219,.006).rotation.x=PI/2;
  return {g,pile:rice(group(g,0,.056,0),1)};
 }
 const plates=[jade,red,gold].map(dish);
 const garlic=[-.103,.103].map(x=>rice(group(plates[2].g,x,.057,0),.466));
 const pot=group(set,1.35,1.01,.79);
 bar(pot,navy,[0,0,0],[0,.43,0],.365);
 for(const x of [-1,1])box(pot,ink,x*.388,.32,0,.21,.081,.14);
 ring(pot,'#c9d1ce',0,.43,0,.366,.028).rotation.x=PI/2;
 box(pot,cream,0,.203,.36,.32,.15,.026);
 ball(pot,red,0,.21,.38,.043);
 rice(group(pot,0,.31,0),1.8);
 const spoon=group(set);
 bar(spoon,gold,[-.4,0,0],[-.078,0,0],.033);
 ball(spoon,cream,-.017,0,0,.117,.035,.084);
 const bite=rice(group(spoon,0,.035,0),.47);
 const glass=new T.MeshStandardMaterial({color:'#b0e6ef',transparent:true,opacity:.39,depthWrite:false});
 function measure(p,color){
  const g=group(p);
  bar(g,glass,[0,0,0],[0,.42,0],.188);
  for(const y of [0,.21,.42])ring(g,color,0,y,0,.19,.012).rotation.x=PI/2;
  for(let i=1;i<8;i++)box(g,color,0,i*.052,.192,i%2?.046:.09,.009,.01);
  ring(g,color,.21,.227,0,.104,.021);
  const level=group(g);
  bar(level,riceColor,[0,0,0],[0,.395,0],.173);
  rice(group(level,0,.359,0),.91).scale.y=.41;
  return {g,level};
 }
 const cup=measure(set,red),full=measure(set,red);
 const mat=group(set);
 box(mat,cream,0,0,0,1.2,.018,.83,.008);
 for(let i=-5;i<=5;i++)box(mat,i%2?jade:'#64bbaa',i*.105,.011,0,.101,.006,.815,0);
 for(let z of [-.32,.32])box(mat,cream,0,.016,z,1.18,.006,.028,0);
 const marks=[];
 for(const [row,n] of [2,12,14].entries()){
  ball(mat,[gold,red,navy][row],-.522,-.016,.234-row*.237,.036,.008,.036);
  for(let i=0;i<n;i++){
   let x=-.421+i*.068,z=.234-row*.237;
   const line=bar(mat,ink,[x,-.016,z-.065],[x+.025,-.016,z+.061],.011);
   marks.push(line);
  }
 }
 const pencil=group(set);
 bar(pencil,gold,[0,0,0],[.24,.29,0],.019);
 ball(pencil,ink,0,0,0,.022);
 const compare=group(set,0,1.045,.95);
 box(compare,'#51334a',0,0,0,1.71,.063,1.46,.06);
 const portions=[];
 for(let i=0;i<5;i++){
  const g=group(compare,i<3?(i-1)*.52:(i-3.5)*.62,.04,i<3?-.34:.34);
  bar(g,i<3?jade:gold,[0,0,0],[0,.04,0],.246);
  portions.push(rice(group(g,0,.078,0),1));
 }
 const teal=measure(compare,jade),amber=measure(compare,gold);
 for(const [i,c] of [teal,amber].entries()){
  c.g.position.set(i?.36:-.36,.06,0);c.g.scale.setScalar(1.52);
  c.level.scale.y=i?.875:.75;
 }
 const proofLabels=group(compare);
 for(const [x,name,num,c] of [[-.36,'PLATO','1½','#7fffea'],[.36,'DAGDAG','1¾','#ffda70']]){
  box(proofLabels,ink,x,1.12,0,.678,.51,.04,.047);
  label(proofLabels,name,c,x,1.235,.028,.57,.14);
  label(proofLabels,num,'#fffbe4',x,1.02,.028,.89,.255);
 }
 const chicken=[-1,1].map(sign=>{
  const g=group(set);
  bar(g,cream,[0,0,0],[sign*.17,0,0],.03);
  ball(g,'#bd541d',0,0,0,.124,.071,.086);
  ball(g,cream,sign*.17,0,0,.045);return g;
 });
 const molds=group(set,.69,1.06,.93);
 for(let i=0;i<3;i++){
  const x=i*.231;
  shape(molds,[gold,red,jade][i],new T.CylinderGeometry(.116,.08,.12,16),x,0,0);
  ball(molds,cream,x,.06,0,.113,.056,.113);
 }
 function draw(t){
  const i=shots.findLastIndex(x=>Math.round(x*30)<=Math.round(t*30)),s=i+1;
  const u=T.MathUtils.clamp((t-shots[i])/((shots[s]??102.354)-shots[i]),0,1);
  const q=ease(0,1,u),e=(a,b)=>ease(a,b,t);
  shade.visible=bulb.visible=wire.visible=![13,16,21,22,23,24,26,30,31,33].includes(s);
  const night=s<=4||s===9||s===10||s>=19&&s<=33;
  sun.intensity=night?1.12:2.09;sky.intensity=night?1.29:1.72;
  light.intensity=night?5:.35;
  const twins=s===15||s===35,final=s>=36;
  const counting=s>=25&&s<=29,proof=s===30||s===33;
  const feeding=[3,4,14,17,18,19,24,32].includes(s);
  const measureShot=[1,5,6,7,8,9,31,34].includes(s);
  const tally=s>=21&&s<=27;
  const day=s>=12&&s<=20;
  const lift=e(95.65,96.82),tug=e(98.66,99.48)-e(99.7,100.64);
  const hx=.49-.165*tug,hy=1.065+.335*lift+.045*tug,hz=.846;
  const rolled=e(100.92,101.42);
  const hunger=e(101.49,102.35);
  const stroke=s===14||s===24?u*1.999:s===18?u*1.999:s===4?.15+.82*u:s===3?.15*u:u;
  const phase=stroke%1,upward=ease(.12,.54,phase)-ease(.68,1,phase);
  const swallow=ease(.5,.67,phase);
  const source=s===14||s===24?(stroke<1?-.103:.103):s===18?(stroke<1?-.32:.32):s===19?-.02:s===17?-.32:0;
  const fraction=(t-64)*1.2;
  const scoop=fraction-Math.floor(fraction);
  const pour=ease(.15,.64,scoop)-ease(.77,.99,scoop);
  const count=s<26?0:s===26?Math.floor(u*15):s===27?16:s===28?Math.floor(q*12)+16:28;
  const replayMark=s===24&&phase>.63;
  const breakfast=[13,14,24].includes(s);
  garlic.forEach((g,k)=>g.visible=breakfast&&(s===13||stroke<k+.24));
  const dishY=1.06;
  const trio=s===2||s===19||s===35;
  const duo=s>=15&&s<=18;
  const side=s===11||s===12||s===17||s===19||s===20||tally||s===29||s===33;
  const stack=s===10||s===20;
  const child=s===13||final;
  pot.visible=!proof&&s!==6;
  molds.visible=s===6;
  for(let k=0;k<3;k++){
   const {g,pile}=plates[k];
   g.visible=!proof&&!counting&&(!tally||s===24&&!replayMark)&&(trio||stack||(duo?k<2:k===2));
   let x=trio?(k-1)*.655:duo?(k-.5)*.655:0;
   let z=.86,y=dishY;
   if(stack){x=.15;z=.565;y=1.37+.078*k-.27*(s===20?q:0)}
   if(final){x=hx;y=hy;z=hz}
   if(measureShot)x=-.16;
   g.position.set(x,y,z);
   g.rotation.set(final?lift*(.74-.42*rolled):0,0,final?-.19*rolled:0);
   let size=stack||final?0:measureShot?(s===1?e(.29,.85):s===34?e(88,89):s===8||s===9?q:0):.92;
   if(breakfast)size=0;
   if(duo)size=.86-(s===18?.37*ease(k*.5,k*.5+.28,u):0);
   if(s===35)size=.7*ease(k/3,k/3+.23,u);
   if(s===4)size=.5*(1-swallow);
   if(s===40)size=.62*ease(.85,1,u);
   pile.scale.setScalar(Math.max(.001,size));
  }
  const center=V(hx,hy,hz);
  const edge=x=>V(x,0,0).applyEuler(plates[2].g.rotation).add(center).toArray();
  compare.visible=proof;
  const jugs=s===30&&u>.49;
  proofLabels.visible=jugs;
  for(const c of [teal,amber])c.g.visible=jugs;
  portions.forEach((p,k)=>{
   p.parent.visible=!jugs;
   p.scale.setScalar((k<3?1:k===3?1.26:1.145)*(s===33&&k>=3?.01+.99*ease(.07,.65,u):1));
  });
  cup.g.visible=measureShot||counting;
  full.g.visible=s>=28&&s<=29;
  full.g.position.set(-.3,1.025,.88);
  full.level.scale.y=s===28?ease(0,.29,u):1;
  const flip=s===1?1:s===8||s===9?q:s===34?e(87.6,88.35):0;
  const cx=counting?(s>=28?.26:0):s===6?mix(.13,-.25,q):s===7||s===5?.21:-.16;
  const cy=counting?1.025:s===6?1.04+.3*q:s===7?1.03:s===1?1.59+.27*q:1.29+.32*flip;
  cup.g.position.set(cx,cy,.83);
  cup.g.rotation.z=PI*flip;
  cup.level.scale.y=Math.max(.001,counting?(s>=28?(count-16)/16:count/16):s===1?.5*(1-e(.24,.63)):s===6?0:s===7?.5*q:.5*(1-ease(.56,.9,flip)));
  const turn=e(55.86,56.94);
  mat.visible=(tally&&(s!==24||replayMark))||s===12||s===17||s===19;
  mat.position.set(tally?(s>=25?-.85:0):-.97,1.036+.43*sin(turn*PI),.945);
  mat.rotation.x=-turn*PI;
  marks.forEach((m,k)=>{m.visible=t>=56.46&&(s!==24||k<=Math.floor(stroke))});
  pencil.visible=s===12||s===17||s===19||s===26||replayMark;
  const mark=marks[Math.min(count,27)].position;
  pencil.position.set(s===26?-.85+mark.x:s===24?-.43+Math.floor(stroke)*.068:-1.15+.26*q,1.067,s===24?.66+.13*ease(.65,.98,phase):.93);
  pencil.rotation.y=replayMark?2.46:0;
  if(s===26)pencil.position.z=.945-mark.z;

  spoon.visible=feeding&&!replayMark||s===35||s===40||s===26;
  spoon.position.set(source*(1-upward),1.19+.61*upward,.86-.31*upward);
  if(s===26)spoon.position.set(.76*(1-pour),1.57+.09*sin(PI*pour),.85);
  if(s===35)spoon.position.set((Math.min(2,Math.floor(u*3))-1)*.655,1.24+.29*Math.abs(cos(PI*u*3)),.86);
  if(s===40)spoon.position.set(mix(1.24,.54,hunger),1.59+.09*sin(PI*hunger),.97);
  spoon.rotation.z=s===26?-.5*pour:feeding?.23*upward:0;
  bite.visible=s===40?u<.89:s===35?(3*u)%1<.55:s===26?scoop<.6:phase<.57;
  const grip=(obj,x,y,z)=>V(x,y,z).applyEuler(obj.rotation).add(obj.position).toArray();
  const mx=final?-.46+.26*rolled:s===35?.07:stack?-.12:0;
  let left=[mx-.39,1.21,.39],right=[mx+.41,1.19,.34];
  if(spoon.visible){
   if(s===40)right=grip(spoon,-.35,0,0);
   else left=grip(spoon,-.28,0,0);
  }
  if(measureShot){const gripPoint=grip(cup.g,.295,.215,0);if(s===1)left=gripPoint;else right=gripPoint;}
  if(stack){left=[-.15,plates[0].g.position.y,.56];right=[.45,plates[0].g.position.y,.56]}
  if(s===39)right=edge(-.295);
  if(s===25||s===27||s===29)right=grip(cup.g,.295,.209,0);
  const surprise=s===10||s===23||s===27||s===29||s===38||s===39;
  const smile=s===1||s===7||s===34||s===40;
  const look=final?.48:s===11||s===20||s===21||s===33?-.54:feeding?0:.08*sin(t*2);
  mom.g.visible=!proof&&s!==15;
  mom.pose(t,mx,0,look,feeding?.22*(1-upward):final?.26:.23+.07*sin(t*3),.18*sin(t*3),feeding?upward*.86:surprise?.68:smile?0:.14,surprise?1:smile?-.58:.12,[left,right]);
  bea.g.visible=side&&!proof;
  const penHand=grip(pencil,.104,.11,0);
  const flipHand=grip(mat,-.51,0,-.29);
  bea.pose(t,-1.13,.036,.45,tally?.42:.06,-.31,s===17?.56+.4*sin(t*18):.17,s===11?.89:.05,[[-1.44,1.19,.44],s===22||s===23&&t<56.94?flipHand:s===23?[-.76,1.24,.4]:pencil.visible?penHand:s===20?[-.66,1.74,.54]:[-.79,1.22,.47]],0,.16);
  for(const [k,c] of [a,b].entries()){
   c.g.visible=twins;
   const sign=k*2-1;
   const o=chicken[k];o.visible=s===15;
   o.position.set(sign*(.36+.15*q),1.23+.395*q,.84-.44*q);
   c.pose(t+k*.39,sign*(s===15?.51:1.12),0,-sign*.16,.24,0,.51+.27*sin(t*14),-.44,s===15?[grip(o,sign*.145,0,0),[sign*.71,1.21,.4]]:[],0,.3);
  }
  kid.g.visible=child;
  kid.pose(t,.56,s===13?-q:0,-.28+.58*rolled,.15-.31*lift,.09,.1+.75*rolled,s===40?-.72:.44,final?[edge(-.22),edge(.25)]:[],0,.48);
  function view(x,y,z,dist,angle=.15,yaw=0){
   const r=dist*cos(angle);
   cam.position.set(x+r*sin(yaw),y+dist*sin(angle),z+r*cos(yaw));
   cam.lookAt(x,y,z);
  }
  switch(s){
   case 1:view(-.12,1.33+.44*q,.68,1.99+1.55*q,.31-.22*q,.11);break;
   case 2:view(-.47+.95*q,1.12,.88,2.58,.71,-.14);break;
   case 3:view(-.12,1.2+.32*q,.73,1.95,.35);break;
   case 4:view(0,1.99,.44,2.98-.35*q,.03,-.14);break;
   case 5:view(.12,1.63+.18*q,.37,4.36-.35*q,.17,.23-.36*q);break;
   case 6:view(.73-.79*q,1.33,.78,2.64,.38,-.15);break;
   case 7:case 8:case 9:view(cx,1.33,.81,1.98-.12*q,.14);break;
   case 10:view(-.06,1.63,.35,3.97-.44*q,.12,.2);break;
   case 11:view(-.44-.59*q,1.95,.22,4.76-1.56*q,.11,-.04);break;
   case 12:view(-1.04,1.79-.55*q,.44+.37*q,3.71-q,.45,-.17);break;
   case 13:view(.16-.16*q,1.34-.25*q,.78,2.37-.55*q,.86+.32*q);break;
   case 14:case 24:if(replayMark){view(-.38,1.06,.73,1.54,1.51);break}view(0,1.59+.34*upward,.46,3.08,.18,-.24);break;
   case 15:view(0,1.53-.19*q,.38,4.76-.5*q,.29+.24*q);break;
   case 16:view(0,1.14,.87,3.47-.26*q,1.04);break;
   case 17:view(-.64,1.87,.16,5.06,.13,-.38+.2*q);break;
   case 18:view(.56*source,1.56+.22*upward,.52,3.39,.34,.12);break;
   case 19:view(-.07-.31*q,1.44,.53,4.73+.91*q,.36);break;
   case 20:view(-.56,1.66,.31,5.35-.41*q,.17,.08);break;
   case 21:view(-.63+.57*q,1.43-.36*q,.76,3.62,.68+.44*q);break;
   case 22:view(0,1.11+.31*sin(PI*turn),.95,3.77-.34*q,.45+1.11*q);break;
   case 23:view(0,1.04+.43*sin(PI*turn),.93,3.31,1.565);break;
   case 25:view(-.37+.47*q,1.32,.76,4.39-.64*q,.64);break;
   case 26:view(-.34+.35*q,1.31,.81,4.27-.85*q,.85,.09);break;
   case 27:view(0,1.38+.54*q,.64,2.07+.9*q,.08);break;
   case 28:view(-.25+.32*q,1.4,.83,2.75,.43);break;
   case 29:view(0,1.28+.3*q,.69,2.94+1.1*q,.27);break;
   case 30:view(0,jugs?1.87:1.16,.95,4.29-.57*q,jugs?.17:1.56);break;
   case 31:view(.07,1.33,.78,1.83+.7*q,.34+.68*q);break;
   case 32:view(0,1.38,.74,2.6+.65*q,.66);break;
   case 33:view(0,1.23,.95,4.3,1.56);break;
   case 34:view(-.09,1.46,.59,3.66-.24*q,.25);break;
   case 35:view(-.59+1.18*q,1.24,.78,3.41,.96);break;
   case 36:view(-.42+.68*q,1.71,.29,5.08-.71*q,.12);break;
   case 37:view(.52,1.43+.11*q,.59,2.97-.34*q,.24);break;
   case 38:view(.49,1.41,.84,1.84,.73);break;
   case 39:view(-.06,1.72,.46,4.84-.49*q,.12);break;
   case 40:view(.49+.16*rolled,1.68-.14*q,.51,3.63-.59*q,.29,.08);break;
  }
  gl.render(scene,cam);
 }
 return {draw,dispose(){
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
  sun.shadow.dispose();gl.dispose();
 }};
}

