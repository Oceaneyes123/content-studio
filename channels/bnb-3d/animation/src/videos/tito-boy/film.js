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
 // A single connected garage, sala and breakfast counter.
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
 for(let i=0;i<6;i++)box(set,navy,0,4.55,i*1.4-3.5,10,.23,.2);
 const bulb=ball(set,'!#fffce2',0,3.52,0,.17);
 bar(set,ink,[0,3.65,0],[0,4.55,0],.016);
 shape(set,gold,new T.CylinderGeometry(.09,.37,.22,28),0,3.7,0);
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
 plant(-1.6,-2.42,.9);plant(1.08,-2.47,1.28);plant(3.9,-1.7,1.1);
 const couch=group(set,2.55,0,-2.97);
 box(couch,'#b2413b',0,.39,0,2.31,.64,1);
 box(couch,'#cd5943',0,.92,-.4,2.32,1.24,.36,.16);
 for(const s of [-1,1]){
  box(couch,'#e57b54',s*.51,.71,.06,1,.19,.87,.085);
  box(couch,'#9d3837',s*1.1,.7,0,.22,.68,1,.09);
 }
 for(let i=0;i<3;i++){
  const x=1.95+i*.78;
  box(set,wood,x,2.78,-5.39,.66,.87,.12);
  box(set,cream,x,2.78,-5.32,.59,.79,.04);
  ball(set,[red,jade,gold][i],x,2.76,-5.28,.21,.27,.018);
 }
 const chairs=group(set);
 for(const x of [-2.05,1.9]){
  const g=group(chairs,x,0,.5);g.rotation.y=x>0?-.54:.54;
  box(g,cream,0,.55,0,.74,.09,.75);
  for(const s of [-1,1])for(const z of [-.3,.3])bar(g,cream,[s*.33,0,z],[s*.27,.54,z],.046);
  for(let i=-2;i<=2;i++)box(g,cream,i*.147,.92,-.32,.085,.73,.08);
  box(g,cream,0,1.29,-.32,.72,.13,.09);
 }
 const table=group(set,0,0,1.41);
 box(table,wood,0,.97,0,2.86,.12,1.08,.055);
 for(let i=-4;i<=4;i++)box(table,i%2?'#d48b53':'#e1995b',i*.31,1.031,0,.303,.008,1.05,0);
 for(const x of [-1.19,1.19])for(const z of [-.38,.38])box(table,wood,x,.47,z,.12,.94,.12);

 const machine=group(set,-2.53,0,-1.22);
 box(machine,navy,0,1.33,0,1.38,2.66,.91,.085);
 box(machine,ink,0,2,.47,1.23,.96,.08);
 const panel=group(machine);
 box(panel,'!#156f81',0,2,.519,1.12,.81,.024);
 label(panel,'VIDEOKE','#ffdc6f',0,2.16,.54,1,.21);
 const bars=Array.from({length:14},(_,i)=>box(panel,i%3?'!#70efc6':'!#fff192',-.49+i*.075,1.83,.54,.046,.32,.016));
 for(const [y,r] of [[.63,.393],[1.21,.128]]){
  ball(machine,ink,0,y,.48,r,r,.086);ring(machine,gold,0,y,.512,r,.024);
  ball(machine,'#45506b',0,y,.552,r*.45,r*.45,.048);
 }
 const knob=group(machine,.414,1.23,.54);
 ball(knob,cream,0,0,0,.106,.106,.064);box(knob,ink,0,.045,.062,.018,.078,.01);
 label(machine,'ECHO','#ffdfad',.414,1.406,.53,.29,.088);
 const fan=group(set,-1.39,0,-.67);
 ball(fan,jade,0,.06,0,.325,.064,.28);bar(fan,jade,[0,0,0],[0,1.6,0],.053);
 const blades=group(fan,0,1.62,0);
 for(let i=0;i<4;i++){
  const g=group(blades);g.rotation.z=i*PI/2;
  ball(g,'#36aca6',.202,0,0,.198,.099,.027);
 }
 for(let i=1;i<=5;i++)ring(fan,navy,0,1.62,.068,i*.083,.009);
 for(let i=0;i<10;i++)bar(fan,navy,[0,1.62,.09],[.415*sin(i*.628),1.62+.415*cos(i*.628),.07],.008);
 ball(fan,navy,0,1.62,.105,.095,.095,.022);
 const dog=group(set,1.03,.19,.63);
 ball(dog,'#c27639',.23,0,0,.37,.19,.21);
 ball(dog,'#ffbc69',-.116,.042,.074,.236,.21,.198);
 for(const s of [-1,1]){
  ball(dog,wood,-.11+.198*s,.043,.1,.066,.149,.083);
  ball(dog,ink,-.118+.074*s,.065,.26,.036,.009,.01);
 }
 ball(dog,cream,-.11,-.019,.27,.098,.065,.051);
 ball(dog,ink,-.11,.01,.316,.039);
 function person(type){
  const boy=type===0,joy=type===1,skin=['#ce7647','#f29c68','#dc895a'][type],hair=type===2?'#aa9aa0':ink;
  const g=group(cast),torso=group(g,0,1.13,0),h=group(torso,0,.965,0);
  const shirt=new T.MeshStandardMaterial({color:[jade,red,'#9664ba'][type]});
  ball(torso,shirt,0,.047,0,boy?.443:.35,.547,.319);
  for(let i=0;i<3;i++)ball(torso,cream,0,.33-i*.135,.31,.024);
  if(boy){
   box(torso,'#e9ae54',.206,.164,.274,.145,.128,.026);
   for(const s of [-1,1])box(torso,cream,s*.102,.431,.225,.105,.21,.057).rotation.z=-s*.74;
  }
  ball(h,skin,0,0,0,.555,.508,.502);
  ball(h,hair,0,.086,-.122,.57,.51,.47);
  if(!boy)ball(h,hair,.18,.491,-.22,.284);
  const tuft=group(h);
  for(let i=-2;i<=2;i++){
   ball(tuft,hair,.18*i,.407-.019*i*i,.22,.209,.143,.16).rotation.z=boy?.34:-.32;
  }
  if(boy)ball(tuft,ink,.12,.51,.198,.34,.136,.167).rotation.z=.29;
  if(joy)ring(h,gold,.18,.52,-.055,.17,.026);
  const eyes=[],arms=[],feet=[];
  for(const s of [-1,1]){
   ball(h,skin,s*.533,-.043,0,.092,.128,.086);
   ball(h,'#a94934',s*.576,-.043,.04,.036,.064,.042);
   if(joy)ring(h,gold,s*.565,-.16,.039,.053,.014);
   const eye=group(h,s*.186,0,.477);
   ball(eye,ink,0,0,.005,.044,.079,.027);ball(eye,'!#fff6d2',.01,.026,.03,.012);
   const brow=ball(h,ink,s*.188,.157,.453,.107,.027,.027);
   if(!joy)ring(h,navy,s*.191,0,.509,.155,.017);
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
  if(!joy)bar(h,navy,[-.05,.023,.51],[.05,.023,.51],.015);
  if(boy)for(const s of [-1,1])ball(h,'#472334',s*.059,-.115,.496,.077,.018,.019).rotation.z=-s*.2;
  const mouth=group(h,0,-.213,.464);
  ball(mouth,ink,0,0,0,.11,.085,.024);
  ball(mouth,'#ff726f',0,-.036,.021,.065,.027,.009);
  box(mouth,cream,0,.04,.02,.134,.028,.01);
  const grin=group(h,0,-.201,.469);
  for(const sign of [-1,1]){
   ball(grin,ink,sign*.048,.015,0,.064,.012,.013).rotation.z=sign*.42;
  }
  const knee=group(g);
  if(type===2){
   for(const s of [-1,1])ball(knee,navy,s*.19,.815,.24,.135,.116,.32);
  }
  function pose(t,x,z,turn,tilt,lean,open,emotion,targets,tap=0){
   g.position.set(x,0,z);
   torso.position.y=1.13+lean*.085+.009*sin(4*t);
   torso.rotation.z=lean*.15;h.rotation.set(tilt,turn,lean*.092);
   tuft.rotation.z=.016*sin(t*8)*tap;
   const happy=(type===1&&(t>49.7&&t<56.43||t>86.85))||(type===0&&((t>49.7&&t<52.47)||t>85.8));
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
    const end=targets[i]?V(...targets[i]).sub(g.position):V(s*.435,.84+.036*sin(5*t+i),.203);
    const mid=start.clone().lerp(end,.5);
    mid.y-=Math.max(.025,.29-start.distanceTo(end)*.23);
    mid.x+=s*.107;mid.z+=.045;
    link(upper,start,mid,.046);link(lower,mid,end,.045);
    elbow.position.copy(mid);hand.position.copy(end);
   });
  }
  return {g,h,pose,shirt};
 }
 const boy=person(0),joy=person(1),nanay=person(2);
 nanay.g.scale.setScalar(.884);
 const remote=group(set);
 box(remote,navy,0,0,0,.162,.058,.45);
 for(let i=0;i<6;i++)for(const s of [-1,1])ball(remote,i?cream:red,s*.036,.032,.15-i*.061,.018,.008,.019);
 const paddle=group(set);
 bar(paddle,wood,[0,-.23,0],[0,.22,0],.033);
 ball(paddle,'#efac45',0,-.373,0,.259,.248,.026);
 ring(paddle,'#a64b23',0,-.373,0,.247,.019);
 for(let i=-4;i<=4;i++){
  const a=i*.047,l=Math.sqrt(.237**2-a*a);
  bar(paddle,cream,[a,-.373-l,.024],[a,-.373+l,.024],.006);
  bar(paddle,wood,[-l,-.373+a,.026],[l,-.373+a,.026],.006);
 }
 function mic(){
  const g=group(set);
  bar(g,ink,[0,-.18,0],[0,.183,0],.046);
  ball(g,navy,0,.216,0,.092,.108,.092);
  bar(g,gold,[0,.124,0],[0,.15,0],.054);
  for(let i=-2;i<=2;i++)ring(g,'#647386',0,.216+i*.026,0,.09-i*i*.002,.005).rotation.x=PI/2;
  return g;
 }
 const m1=mic(),m2=mic();
 const cup=group(set);
 bar(cup,cream,[0,-.15,0],[0,.15,0],.154);
 bar(cup,'#502815',[0,.15,0],[0,.153,0],.142);
 ring(cup,cream,-.164,0,0,.084,.024);
 for(const y of [-.11,-.08])bar(cup,jade,[0,y,0],[0,y+.017,0],.155);
 const drop=ball(set,wood,0,0,0,.018,.034,.018);
 const basket=group(set);
 shape(basket,'#c27a37',new T.CylinderGeometry(.435,.31,.35,28,1,true),0,0,0);
 bar(basket,wood,[0,-.185,0],[0,-.165,0],.313);
 for(let i=0;i<8;i++)ring(basket,i===7?wood:'#ecab53',0,i*.05-.175,0,.312+i*.018,.017).rotation.x=PI/2;
 for(let i=0;i<20;i++){
  const a=PI*i/10;
  bar(basket,'#ffcf72',[.313*cos(a),-.17,.313*sin(a)],[.438*cos(a),.17,.438*sin(a)],.011);
 }

 // Render the actual duet cast into a phone screen from a second camera.
 const replay=new T.WebGLRenderTarget(288,512);
 const phoneCam=new T.PerspectiveCamera(40,9/16,.05,35);
 const glass=new T.MeshBasicMaterial({map:replay.texture});
 function phone(color){
  const g=group(set);
  box(g,color,0,0,0,.336,.635,.067,.032);
  box(g,navy,0,0,.031,.311,.608,.021);
  const video=shape(g,glass,new T.PlaneGeometry(.293,.531),0,0,.043);
  const rec=group(g);
  const dot=ball(rec,'!#ff423e',0,-.193,.048,.041,.041,.006);
  const meter=Array.from({length:11},(_,i)=>box(rec,'!#86e9d1',(i-5)*.022,.038,.045,.012,.176,.005));
  box(g,ink,0,.281,.044,.085,.018,.005);
  for(let i=-2;i<=2;i++)ball(g,'#545069',i*.014,.281,.047,.004,.004,.001);
  ball(g,ink,-.096,.243,-.037,.039,.039,.007);
  return {g,video,rec,dot,meter};
 }
 const coral=phone('#fa6244'),mint=phone('#42d8ad');
 const chat=group(coral.g);
 box(chat,'!#155558',0,.216,.048,.289,.061,.006);
 label(chat,'Family GC',cream,0,.216,.054,.218,.049);
 const playhead=box(chat,'!#ffd65e',0,-.241,.051,.26,.009,.002);
 const steam=Array.from({length:3},()=>ball(set,new T.MeshBasicMaterial({color:0xfff5da,transparent:true,opacity:.2,depthWrite:false}),0,0,0,.02));
 const audio=group(scene);
 // Physical wavefronts in the garage, then a cutaway of the near ear.
 const waves=Array.from({length:5},()=>ring(audio,'!#6fffff',0,0,0,.2,.011));
 const path=group(scene);
 const coil=group(path);
 const earGlow=ball(path,new T.MeshBasicMaterial({color:0x291427,transparent:true,opacity:.52,depthWrite:false}),.27,.032,-.035,.149,.144,.012);
 const cyan='!#67ffff',amber='!#ffc335';
 for(let i=0;i<23;i++){
  const angle=i*.49,r=.085-i*.003;
  ball(coil,'!#ffe2c2',r*cos(angle),r*sin(angle),0,.014);
 }
 const guide=(p,c,points)=>{
  const spline=new T.CatmullRomCurve3(points.map(a=>V(...a)));
  const pipe=shape(p,c,new T.TubeGeometry(spline,36,.007,8,false));
  const dots=Array.from({length:4},()=>ball(p,c,0,0,0,.017));
  return (t,f)=>{
   pipe.geometry.setDrawRange(0,Math.floor(f*36)*48);
   dots.forEach((o,i)=>{const u=(t*.62+i*.25)%1;o.visible=u<f;o.position.copy(spline.getPoint(u))});
  }
 };
 const air=guide(path,cyan,[[.96,-.25,0],[.73,-.21,0],[.62,.01,0],[.44,.028,0],[.27,.036,0]]);
 const bone=guide(path,amber,[[.46,-.313,0],[.31,-.286,0],[.183,-.16,0],[.207,.007,0],[.27,.036,0]]);
 const halo=ring(path,amber,.27,.036,.01,.113,.008);
 const sideLight=add(scene,new T.PointLight(0xffc780,0,2));
 const at=(o,x,y,z,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz)};
 const pos=(o,...a)=>o.localToWorld(V(...a)).toArray();
 const pair=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
 function draw(t){
  boy.g.visible=true;
  const idx=shots.findLastIndex(s=>s<=t),s=idx+1;
  const e=(a,b)=>ease(a,b,t),pulse=(a,b,c)=>e(a,b)-e(b,c);
  const u=e(shots[idx],shots[idx+1]??90);
  const duet=s===6,home=s===2||s>=7&&s<=13,test=s>=15&&s<=23,science=s>=24&&s<=30,last=s>=31;
  const sing=.64+.32*sin(15*t)+.14*sin(24*t);
  const sway=sin(t*4.3),beat=sin(t*10);
  const powered=(s===1||s===3||s===4||s===5&&t<12.76)?0:1;
  light.intensity=powered*2.5;bulb.visible=!!powered;
  sun.intensity=home?2.35:duet?1.08:1.9;
  sky.intensity=science?1.09:1.53;
  panel.visible=!!powered&&!test&&!science;
  bars.forEach((o,i)=>o.scale.y=.57+.36*sin(9*t+i));
  knob.rotation.z=1.21-2.53*e(37,37.88);
  blades.rotation.z=t<12.76?0:(t-12.76)*11;
  table.visible=duet||home||s>=15&&s<=21;
  chairs.visible=s<=4||s===31;dog.visible=s===3;
  dog.rotation.z=-.13+.36*u;
  fan.visible=!home&&!science;
  // Nanay reaches for the remote only after the point.
  const reveal=e(48.38,48.74),lift=e(49,49.65);
  nanay.g.visible=s>=17&&s<=23;
  const rx=2.55+.46*reveal+.05*lift,ry=.842+.54*lift;
  at(remote,rx,ry,-2.61+.18*lift,-lift*.82,-.25,.15*lift);
  remote.visible=nanay.g.visible&&reveal>.12;
  nanay.pose(t,2.55-.16*reveal,-2.99,-.41+.42*sin(5*t)*(1-reveal),.27+.3*pulse(48,48.8,49.8),reveal*.73,.1,.3,[[2+.13*sway,.932,-2.56],[rx,ry+.09,-2.47]]);
  let x=home?0:-.66,z=0,yaw=.19,pitch=.04,lean=.08*sway,mouth=.14,mood=.28;
  let jx=.76,jz=0,jyaw=-.46,jtilt=.073,jmouth=.19,jlean=-.21;
  let hands=[null,null],jh=[null,null];
  joy.g.visible=duet||test||s===24||s===25||last;
  boy.shirt.color.set(home?'#3976af':last?'#ba4538':jade);
  m1.visible=s===5&&powered||duet||s===13||last;
  m2.visible=duet;paddle.visible=s===1||s===3||s===4||s===5&& !powered;
  cup.visible=home&&s!==13;drop.visible=s===9&&t>25.49&&t<26.15;
  coral.g.visible=(home&&s!==13)||(test&&table.visible)||s===29||s===30||s===35;
  mint.g.visible=duet||test&&s<=21||last;
  basket.visible=t>=86.42;
  chat.visible=s===8||s===10||s===12;
  playhead.scale.x=.08+.92*u;playhead.position.x=.13*(playhead.scale.x-1);
  for(const p of [coral,mint]){
   p.video.visible=s>=8&&s<=12;p.rec.visible=test&&t>=40.42;
   p.dot.scale.x=.036+.006*beat;
   p.meter.forEach((o,i)=>o.scale.y=.25+.6*Math.abs(sin(i*6.8+t*11)));
  }
  if(paddle.visible||s===5||duet||s===13){
   const walk=e(12.76,14.3)*(s===5);
   x+=.16*sway-.5*walk;
   lean=.67*sway;pitch=-.21+.08*beat;yaw=.29*sway;mouth=sing;mood=.66;
   const prop=paddle.visible?paddle:m1;
   const flip=pulse(10.54,11.12,12.11);
   at(prop,x-.195-lean*.2,1.666+.07*beat-.12*flip,.625,-.32,0,-.45-1.3*flip);
   if(s===1)paddle.rotation.x=1.45;
   hands=[prop.position.toArray(),[x+.66,1.44+.39*sway,.35]];
   if(s===13)hands[1]=[x+.11,1.34,.368];
   if(duet){
    jx=1.66-.96*e(15.24,16.55);jlean=sway*.43;jmouth=sing;jyaw=-.24;
    at(m2,jx+.16,1.65+.05*sway,.642,-.32,0,.51);
    jh[1]=m2.position.toArray();hands[1]=[x+.48,1.45+.15*beat,.3];
    at(mint.g,.15,1.345,1.21,.14,PI,0);
   }
  }
  if(home&&s!==13){
   const drink=pulse(22.46,23.97,26.28),shock=e(23.97,24.32);
   const near=e(31.16,32.67);
   at(cup,-.38+.32*drink,1.193+.559*drink,1.068-.406*drink,.39*drink,0,-.2*drink);
   hands[0]=pos(cup,-.195,0,0);
   at(drop,-.228,mix(1.57,1.04,e(25.49,26.1)),.86);
   const pick=s===2?1:e(20.73,21.68);
   at(coral.g,.45-.16*near,1.081+pick*(.515+.264*near),1.26-.33*pick,1.57-pick*1.245,PI-.33*pick,0);
   hands[1]=pos(coral.g,-.177,-.193,0);
   pitch=.21-.15*drink-.21*pulse(24,24.5,26.22)-.108*near;
   yaw=.31-.23*near+.57*pulse(28.5,29.72,30.99);
   mood=shock-.92*pulse(27.85,29.66,31)+.38*near;
   mouth=s===2?.58*(1-e(4.55,5.4)):.08+.8*pulse(23.7,24.19,25.42)+.52*e(32.95,33.18);
   lean=-.58*pulse(23.7,24.4,26.22)+.18*sin(t*5);
  }
  steam.forEach((o,i)=>{const f=(t*.88+i/3)%1;o.visible=s===7||s===11;o.position.copy(cup.position).add(V(.048*sin(8*f+i),.18+f*.36,0));o.scale.set(.011+.028*f,.056,.02);o.material.opacity=.24*(1-f)});
  if(s===14){x=-1.38;z=-.59;hands[0]=[-2.03,1.22,-.56];yaw=-1.2;pitch=.3}
  if(test||science){
   if(table.visible){z=.46;jz=.46;}
   const shout=pulse(47,47.55,49.45)+pulse(62.9,63.55,65.24);
   const laugh=pulse(49.65,50.32,52.48);
   const point=e(46.74,47.63)-e(49.26,49.78);
   yaw=.39+.76*point+.45*e(43.96,46.6)-.32*e(49.4,50);
   pitch=.31-.34*e(43.55,44.03)+.25*e(49.49,51.9)-.27*e(55.75,57);
   mouth=.12+.8*shout+laugh*sing+.39*pulse(43.7,44.22,45.4);
   lean=.24*sin(14*t)*laugh-.28*point;
   mood=.99*e(53,55)-.44*point;
   jmouth=.2+sing*(e(49.6,50)-e(55.31,56.8));jlean=-.19+.28*jmouth*sin(13*t);
   jx=.8-.24*point;
   if(point>0)hands[1]=[x+.97,1.34+.14*point,.38-.31*point];
   if(s===22)hands[1]=[x+.29+.58*u,1.41,.34-.53*u];
   if(s===23){jlean+=pulse(60.63,61.2,62.6)*.6; pitch=.15*sin(t*5);}
   if(s===23)jh=[[.29,1.55,.2],[1.28,1.54,.15]];
   if(table.visible){
    for(const [p,k] of [[coral,-1],[mint,1]]){
     const place=e(k<0?38.58:39.31,k<0?39.29:40.03);
     at(p.g,k*(.54-.24*place),1.079+.3*(1-place),.77+.48*place,-PI/2);
     const hit=pulse(40.02,40.42,40.77)+pulse(51.76,52.13,52.55)+pulse(k<0?52.87:53.73,k<0?53.12:54.05,k<0?53.58:54.58);
     if(s===15||s===20||t>=51.7&&s===19){
      const target=pos(p.g,.16*k,0,0);
      (k<0?hands:jh)[k<0?0:1]=place<1?target:pair([k*.32,1.39,.914],[k*.3,1.162,1.44],hit);
     }
    }
   }
  }

  audio.visible=science;path.visible=s>=26&&s<=30;
  sideLight.intensity=science?.58:0;
  if(science){
   const listening=s>=29;
   yaw=1.35;pitch=0;lean=0;mouth=listening?.06:sing;
   if(s===24||s===25)jyaw=-1.35;
   sideLight.position.set(.2,2.35,1.2);
   
   at(path,x-.336,2.05,.64);
   earGlow.visible=s===27||s===28;const strength=e(69.52,72.84)*(1-e(76.5,76.82));
   air(t,1);bone(t,strength);halo.visible=strength>.94;halo.scale.setScalar(1+.12*sin(t*13));
   coil.position.set(.27,.036,0);
   at(coral.g,x+1.02,1.85,.18,-.14,-.77,0);
   if(listening)hands[1]=pos(coral.g,-.08,-.21,.01);
   else if(s===28)hands[1]=[x+.227,1.78,.467];
   waves.forEach((o,i)=>{
    const q=(t*.83+i*.2)%1;
    o.rotation.y=1.19;
    o.position.set(x+(listening?.98-.61*q:.55+.36*q),1.9+q*.132,.12+q*.07);
    o.scale.setScalar(.34+q*.82);o.visible=(s===25||listening)&&t>64.24;
   });
  }
  if(last){
   const reach=e(84.36,85.71),handover=e(86.42,87.33),release=e(87.7,88.46),pay=e(88.56,89.46);
   jx=1.51-.84*e(81.7,84.35);
   yaw=.63;pitch=.32*handover;jyaw=-.68;jtilt=.31*handover;jmouth=.13+.52*handover;
   at(m1,-.85+.82*reach-.85*e(85.68,86.36),1.44+.25*reach,.55);
   hands[0]=m1.position.toArray();
   at(basket,-.43+.55*handover,.57+.72*handover,.84);
   if(basket.visible)hands[1]=pair(pos(basket,-.425,.16,0),[-.29,1.23,.39],release);
   jh[0]=pair([jx-.39-.26*reach,1.01+.642*reach,.51],pos(basket,.372,.147,0),handover);
   at(mint.g,mix(jx+.31,.105,pay),1.23+.75*pulse(88.38,89,89.56),.57+.27*pay,-PI/2*pay,-.5*(1-pay),0);
   jh[1]=pair(pos(mint.g,.142,0,.02),[.79,1.85,.42],e(89.47,89.72));
   at(coral.g,-1.06+1.16*e(89.17,89.78),1.62-.24*e(89.24,89.81),.84,-PI/2);
   if(s===35)hands[1]=pos(coral.g,-.15,0,.015);
  }
  boy.pose(t,x,z,yaw,pitch,lean,mouth,mood,hands,m1.visible||paddle.visible?1:0);
  joy.pose(t,jx,jz,jyaw,jtilt,jlean,jmouth,.51,jh);
  // Re-stage the two singers offscreen. Restore the current pose before the main pass.
  if(coral.video.visible){
   const visible=[cup,coral.g,drop,table,joy.g,panel],saved=visible.map(o=>o.visible);
   visible.forEach(o=>o.visible=false);joy.g.visible=panel.visible=m1.visible=m2.visible=true;
   at(m1,-.53,1.58,.61,-.16,0,-.42);at(m2,.48,1.63,.63,-.19,0,.36);
   boy.shirt.color.set(jade);
   boy.pose(t,-.57,0,.13,-.13,sway*.24,sing,.52,[m1.position.toArray(),null],1);
   joy.pose(t,.54,0,-.12,-.09,-.31,sing,.6,[null,m2.position.toArray()]);
   phoneCam.position.set(0,1.75,5.9);phoneCam.lookAt(s===12?.56-1.09*e(32.38,33.04):.65,1.81,0);
   phoneCam.zoom=1.54;phoneCam.updateProjectionMatrix();
   gl.setRenderTarget(replay);gl.render(scene,phoneCam);gl.setRenderTarget(null);
   visible.forEach((o,i)=>o.visible=saved[i]);m1.visible=m2.visible=false;
   boy.shirt.color.set('#3976af');boy.pose(t,x,z,yaw,pitch,lean,mouth,mood,hands);
  }
  const camera=(a,b=a,f=u)=>{
   const [cx,cy,cz,tx,ty,tz]=pair(a,b,f);
   cam.position.set(cx,cy,cz);cam.lookAt(tx,ty,tz);
  };
  const wide=[0,2.06,7.28,0,1.67,0], face=[.21,2.12,3.25,0,1.979,0];
  const ears=[-.46,2.09,4.12,-.21,2,.2],close=[-.69,2.14,2.54,-.584,2,.51];
  switch(s){
   case 1: camera([-1.39,1.62,-.145,-1.39,1.62,-.67],[-.07,2.03,3.64,-.76,2.03,0],ease(0,3.04,t));break;
   case 2: camera([.65,1.43,1.77,.423,1.59,.77],face,e(4.43,5.9));break;
   case 3: camera([1.56,1.15,8.89,.18,1.5,0],wide);break;
   case 4: camera([1.35,2.25,3.2,-.71,1.91,.31],[.27,1.51,2.68,-.88,1.43,.54]);break;
   case 5: camera([-1.85,1.88,2.03,-1.45,1.66,-.68],[-.1,2.13,5.84,-1.49,1.73,-.5],e(12.77,14.44));break;
   case 6: camera([-1.93,2,7.3,.12,1.61,0],[.15,1.7,6.13,0,1.75,0]);break;
   case 7: camera([-.55,3.99,3.94,.015,1.18,1.25],[.51,2.37,3.73,0,1.51,.73]);break;
   case 8:case 10:case 12:{
    boy.g.visible=false;cup.visible=false;
    const p=coral.g.position,front=pos(coral.g,0,0,s===12?1.02:1.13-.15*u);
    camera([...front,...p.toArray()]);break;
   }
   case 9: camera(face,[-.51,1.69,2.85,-.14,1.47,.43],e(24.91,26.33));break;
   case 11:camera([-.42,2.05,3.72,0,2,0],face);break;
   case 13:camera([1.68,1.72,3.47,-.61,1.88,0],[.28,1.43,3.36,-.62,1.96,0]);break;
   case 14:camera([-1.48,1.68,.86,-2.15,1.32,-.66],[-1.94,1.46,.39,-2.14,1.31,-.66]);break;
   case 15:camera([.23,3.96,2.94,0,1,1.05],[.06,3.86,1.98,0,1,1.24]);break;
   case 16:camera([-2.07,1.75,2.34,-2.53,1.79,-.75]);break;
   case 17:camera([-.2,2.13,3.31,-.68,1.97,0],[2.32,1.95,1.14,2.52,1.49,-3],e(44.96,46.39));break;
   case 18:camera([1.82,1.58,.84,2.55,1.51,-2.8],[2.82,1.59,-.6,2.92,1.01,-2.68],e(47.65,48.84));break;
   case 19:camera(wide,[0,4.09,2.25,0,1,1.26],e(50.95,52.36));break;
   case 20:camera([-.41,2.75,1.83,-.3,1.08,1.25],[.43,2.75,1.83,.3,1.08,1.25],e(53.23,53.94));break;
   case 21:camera([0,1.79,6.56,.07,1.88,0]);break;
   case 22:camera([-.83,1.95,3.46,-.58,1.86,0],[.31,1.94,4.76,-.38,1.69,0]);break;
   case 23:camera([-2,2.11,9.71,.55,1.64,-.61],[-1,2.05,10.02,.62,1.68,-.62]);break;
   case 24:camera([.13,1.88,3.86,-.56,1.975,0],wide);break;
   case 25:camera(wide,[0,2.23,6.73,.07,1.99,0]);break;
   case 26:camera(ears,close);break;
   case 27:camera(close,[-.638,2.12,2.28,-.552,2.04,.58]);break;
   case 28:camera(close,ears);break;
   case 29:camera([.62,2.12,2.44,-.09,1.95,.3],ears);break;
   case 30:camera(ears);break;
   case 31:case 32:camera([1.5,2.1,9.83,.36,1.48,0],wide,e(80.66,84.35));break;
   case 33:camera([.04,1.86,4.79,0,1.77,.24],[.21,1.93,3.09,0,1.66,.51]);break;
   case 34:camera([0,1.61,5.73,.05,1.38,.35],wide);break;
   case 35:camera([.25,3.94,2.32,.13,1.37,.84],[.1,1.56,.56,.1,1.39,.559],e(89.42,89.974));break;
  }
  gl.render(scene,cam);
 }
 return {draw,dispose(){
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
  replay.dispose();sun.shadow.dispose();gl.dispose();
 }};
}

