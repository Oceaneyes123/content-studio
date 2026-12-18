import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {shots} from './timeline.js';

const V=(...p)=>new T.Vector3(...p), up=V(0,1,0);
const {sin,cos,PI}=Math, mix=T.MathUtils.lerp;
const ease=(a,b,t)=>T.MathUtils.smootherstep(t,a,b);
const ink='#301b30', cream='#fff0cb', red='#db4838', gold='#ffb228', jade='#137873', navy='#213344', wood='#a7512e';
export function createFilm(canvas,logo){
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
 function person(type){
  const boy=true,skin=['#efac77','#c67143','#db8d5a'][type],hair=['#592d27',ink,'#95838a'][type];
  const g=group(cast),torso=group(g,0,1.13,0),h=group(torso,0,.965,0);
  const shirt=new T.MeshStandardMaterial({color:['#217884','#e8952f','#865778'][type]});
  ball(torso,shirt,0,.047,0,boy?.443:.35,.547,.319);
  for(let i=0;i<3;i++)ball(torso,cream,0,.33-i*.135,.31,.024);
  if(boy){
   box(torso,'#e9ae54',.206,.164,.274,.145,.128,.026);
   for(const s of [-1,1])box(torso,cream,s*.102,.431,.225,.105,.21,.057).rotation.z=-s*.74;
  }
  ball(h,skin,0,0,0,.555,.508,.502);
  ball(h,hair,0,.086,-.122,.57,.51,.47);
  const tuft=group(h);
  for(let i=-2;i<=2;i++){
   ball(tuft,hair,.18*i,.407-.019*i*i,.22,.209,.143,.16).rotation.z=boy?.34:-.32;
  }
  if(type===0)ball(tuft,hair,.12,.51,.198,.34,.136,.167).rotation.z=.29;
  const eyes=[],arms=[],feet=[];
  for(const s of [-1,1]){
   ball(h,skin,s*.533,-.043,0,.092,.128,.086);
   ball(h,'#a94934',s*.576,-.043,.04,.036,.064,.042);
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
  if(type===1)for(let i=-2;i<=2;i++)ball(h,hair,.15*i,.47-.013*i*i,.14,.15,.156,.18);
  if(type===2)for(const d of [-1,1])ball(h,hair,.065*d,-.108,.493,.091,.029,.026).rotation.z=-d*.22;
  const mouth=group(h,0,-.213,.464);
  ball(mouth,ink,0,0,0,.11,.085,.024);
  ball(mouth,'#ff726f',0,-.036,.021,.065,.027,.009);
  box(mouth,cream,0,.04,.02,.134,.028,.01);
  const grin=group(h,0,-.201,.469);
  for(const sign of [-1,1]){
   ball(grin,ink,sign*.048,.015,0,.064,.012,.013).rotation.z=sign*.42;
  }

  function pose(t,x,z,turn,tilt,lean,open,emotion,targets,tap=0,y=0){
   g.position.set(x,y,z);
   torso.position.y=1.13+lean*.085+.009*sin(4*t);
   torso.rotation.z=lean*.15;h.rotation.set(tilt,turn,lean*.092);
   tuft.rotation.z=.016*sin(t*8)*tap;
   const happy=emotion<-.35;
   const blink=Math.min(1,Math.abs(sin(1.37*t+type+.9)) * 12);
   for(const {eye,brow,s} of eyes){
    eye.scale.y=blink*(happy?.69:1+emotion*.26);eye.position.x=s*.186+turn*.026;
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


 const marco=person(0),pao=person(1),dad=person(2);
 const cafe=group(set),home=group(set),street=group(set);
 const tomato='#bc251d',butter='#ffd670',skyblue='#89cce6';
 const cyl=(p,c,x,y,z,r,h)=>bar(p,c,[x,y-h/2,z],[x,y+h/2,z],r);
 const loop=(p,c,x,y,z,r,d)=>{const m=ring(p,c,x,y,z,r,d);m.rotation.x=PI/2;return m};
 box(set,wood,0,-.09,0,16,.16,15);
 box(set,'!#9edbf0',0,3,-6,19,11,.2);
 for(let i=-7;i<=7;i++){
  let h=1.8+1.72*(.5+.5*sin(i*17));
  box(street,i%2?'#718fa8':'#98adba',i,h/2,-5,.98,h,.5);
  for(let j=0;j<4;j++)for(let k of [-1,1])box(street,j%3?'#45637a':'!#ffeab0',i+k*.19,h-.28-j*.39,-4.73,.26,.23,.04);
 }
 box(street,navy,0,.1,-3.8,17,.2,1.8);
 const cars=Array.from({length:7},(_,i)=>{
  const g=group(street);
  box(g,[gold,red,jade,cream][i%4],0,.5,0,1.42,.48,.62,.1);
  box(g,navy,0,.85,0,.95,.38,.58,.08);
  for(const k of [-1,1]){
   box(g,skyblue,.22*k,.85,.3,.35,.24,.024);
   ball(g,ink,.45*k,.33,.28,.172,.172,.108);
  }
  return g;
 });
 for(const room of [home,cafe]){
  const italy=room===home;
  for(const x of [-4.1,4.1])box(room,italy?'#f5ba84':red,x,2,0,.15,6,8);
  for(const x of [-3,-1.54,0,1.54,3])box(room,italy?wood:navy,x,2,-2.52,.079,4,.12);
  box(room,italy?'#98ada2':red,0,.55,-2.53,9,1.1,.16);
  box(room,cream,0,1.15,-2.48,9,.1,.2);
  box(room,italy?'#ffc082':cream,0,3.87,-2.54,9,1.15,.15);
  for(let x of [-2.25,2.25]){
   bar(room,ink,[x,3.2,-1],[x,4.7,-1],.018);
   shape(room,italy?jade:gold,new T.CylinderGeometry(.1,.346,.26,32),x,3.2,-1);
   ball(room,'!#fff4bf',x,3.09,-1,.12);
  }
 }
 const sign=group(cafe,0,3.1,-2.19);
 box(sign,tomato,0,0,0,3.13,.77,.17,.09);
 // Jollibee Philippines header artwork, with the emblem alone on the cup.
 function decal(parent,width,height,y,z,emblem=false){
  const image=document.createElement('canvas');
  image.width=emblem?320:1200;
  image.height=350;
  image.getContext('2d').drawImage(logo,emblem?-880:0,0,1200,350);
  const map=new T.CanvasTexture(image);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  shape(parent,material,new T.PlaneGeometry(width,height),0,y,z);
 }
 decal(sign,2.31,.674,.015,.091);
 box(cafe,tomato,0,.75,-.66,5.5,1.52,.25,.125);
 for(let i=-8;i<=8;i++)box(cafe,'#cc342c',i*.31,.87,-.51,.296,1.15,.113,.055);
 box(cafe,'#ffb02e',0,1.445,-.48,5.37,.04,.1);
 const road=group(street,-.15,2.24,-4.29);
 cyl(road,navy,-.57,-1.12,-.08,.046,2.3);
 box(road,jade,0,0,0,1.45,.43,.06);
 label(road,'EDSA  →','white',0,0,.041,1.16,.3);
 for(let i=-5;i<=5;i++){
  box(home,'#e79e70',i,.86,-4.16,.98,1.69,.55);
  shape(home,tomato,new T.ConeGeometry(.82,.64,4),i,1.98,-4.16).rotation.y=.785;
  for(const k of [-1,1])box(home,jade,i+.21*k,1.31,-3.87,.24,.47,.04);
 }
 for(let x of [-2.76,2.76]){
  box(home,'#67a49c',x,2.23,-2.38,2.4,2.34,.26);
  for(let k of [-1,1]){
   box(home,'#90ba9e',x+k*.55,2.23,-2.21,1.01,2.15,.15);
   ball(home,gold,x+k*.18,2.03,-2.11,.063);
  }
 }
 box(home,cream,0,1.13,-1.88,8,.13,1);
 for(let i=0;i<9;i++){
  const x=1.08+.139*i;
  cyl(home,[wood,red,cream][i%3],x,1.42,-1.8,.064,.44);
  ball(home,'#518b43',x,1.72,-1.8,.115,.158,.13);
 }
 const chair=group(home,.72,0,-.205);
 box(chair,wood,0,.7,0,1,.126,.82,.052);
 for(let x of [-.42,.42])cyl(chair,wood,x,.97,-.27,.054,1.94);
 for(let y of [1.24,1.53,1.82])box(chair,'#a85531',0,y,-.27,.92,.153,.107,.048);
 const table=group(set,0,1.02,.93);
 box(table,wood,0,-.089,0,4.35,.154,1.39,.08);
 box(table,cream,0,-.011,0,4.33,.04,1.37,.02);
 const cloth=group(home,0,1.036,.93);
 box(cloth,'#f6d6b3',0,0,0,4.3,.014,1.35);
 for(let i=-12;i<=12;i++)box(cloth,i%2?'#e9947a':'#d77966',i*.17,.008,0,.063,.005,1.34,0);
 for(let i=-3;i<=3;i++)box(cloth,'#f9bd98',0,.012,i*.17,4.28,.005,.074,0);
 function slice(p,x,y,z){
  const g=group(p,x,y,z);
  cyl(g,'#a41a22',0,0,0,.072,.053);
  cyl(g,'#ff614e',0,.028,0,.061,.006);
  for(let j=0;j<3;j++)ball(g,'#ffad74',.03*sin(2*j),.032,.03*cos(2*j),.008);
  return g;
 }
 function noodle(p,i){
  const pts=Array.from({length:34},(_,j)=>{
   const a=j*.43+i*2.14,r=.217-.006*i+.033*sin(i+j*.69)+.015*cos(i*7+j*.33);
   return V(cos(a)*r+.019*sin(i*7),.078+i*.009+.026*sin(2*a+i)+.009*cos(5*a),sin(a)*r);
  });
  shape(p,i%3?'#ffaf3c':'#ffda73',new T.TubeGeometry(new T.CatmullRomCurve3(pts),57,.014,6));
 }
 function plate(){
  const g=group(set),food=group(g);
  ball(g,'#fffcf1',0,0,0,.366,.051,.366);
  loop(g,red,0,.04,0,.333,.013);
  ball(food,tomato,0,.113,0,.22,.091,.22);
  for(let i=0;i<9;i++)noodle(food,i);
  for(let j=0;j<11;j++){
   const a=j*2.4;
   ball(food,j%2?'#d8341e':tomato,.129*cos(a),.169+.014*sin(a*4),.119*sin(a),.089,.047,.076);
  }
  ball(food,tomato,0,.178,0,.162,.047,.153);
  for(let i=0;i<20;i++)box(food,butter,.119*sin(31*i),.228+i*.0006,.093*cos(i*3.9),.09,.012,.014).rotation.y=i;
  const meat=group(food);
  for(let i=0;i<4;i++)slice(meat,.155*sin(i*1.61),.213,.158*cos(i*1.61)).rotation.x=.31;
  return {g,food,meat};
 }
 const main=plate(),extra=plate();
 const drink=group(cafe,1.41,1.04,.71);
 shape(drink,tomato,new T.CylinderGeometry(.142,.109,.445,32),0,.23,0);
 cyl(drink,cream,0,.46,0,.152,.042);
 bar(drink,cream,[0,.47,0],[.08,.75,0],.015);
 decal(drink,.206,.225,.25,.143,true);
 const fork=group(set);
 bar(fork,navy,[-.49,0,0],[-.15,0,0],.029);
 box(fork,'#d6dadb',-.129,0,0,.092,.021,.125);
 for(let k=-1;k<2;k++)box(fork,cream,-.03,0,.05*k,.14,.016,.014,.005);
 const piece=slice(fork,0,.056,0);
 const twirl=group(fork,0,.016,0);
 for(let i=0;i<7;i++)loop(twirl,i%2?gold:butter,0,i*.013,0,.062,.013);
 const strand=cyl(twirl,gold,.052,-.082,.015,.011,.16);
 const bottles=group(set);
 function bottle(c,text){
  const g=group(bottles);
  cyl(g,c,0,.242,0,.122,.473);
  ball(g,c,0,.46,0,.122,.127,.122);
  cyl(g,c,0,.576,0,.056,.198);
  cyl(g,butter,0,.69,0,.066,.075);
  cyl(g,cream,0,.25,0,.126,.215);
  label(g,text,tomato,0,.25,.128,.229,.093);
  return g;
 }
 const oils=[bottle('#577131','OLIVA'),bottle('#686722','OLIVA')];
 const sauce=bottle('#b9181e','BANANA');
 label(sauce,'KETCHUP',ink,0,.19,.128,.19,.053);
 const stream=shape(set,tomato,rod);
 const falling=Array.from({length:3},()=>slice(set,0,0,0));
 const pan=group(home,-.69,1.068,.85);
 cyl(pan,navy,0,.105,0,.335,.21);
 loop(pan,cream,0,.211,0,.334,.016);
 bar(pan,ink,[-.32,.148,0],[-.77,.148,0],.051);
 const paddle=group(home);
 bar(paddle,wood,[0,0,0],[0,.71,0],.027);
 ball(paddle,wood,0,0,0,.081,.099,.037);
 const suitcase=group(set,-1.43,1.06,.75);
 box(suitcase,'#42729a',0,.39,0,.61,.77,.31,.068);
 box(suitcase,ink,0,.8,0,.29,.082,.093);
 for(let i=0;i<3;i++)box(suitcase,[jade,cream,red][i],(i-1)*.115,.51,.157,.115,.19,.022);
 label(suitcase,'ITALY','white',0,.254,.17,.49,.125);
 const phone=group(set),screenCam=new T.PerspectiveCamera(37,.57,.025,30);
 box(phone,ink,0,0,0,.492,.866,.073,.055);
 const target=new T.WebGLRenderTarget(360,640);
 const screen=shape(phone,new T.MeshBasicMaterial({map:target.texture}),new T.PlaneGeometry(.442,.772),0,0,.04);
 label(phone,'Paolo','white',0,.316,.049,.22,.076);
 ball(phone,tomato,0,-.315,.05,.046,.046,.012);
 const timeCard=group(set);
 box(timeCard,jade,0,0,0,1.66,.61,.07,.05);
 label(timeCard,'2 taon','white',0,0,.048,1.33,.4);

 function draw(t){
  const i=shots.findLastIndex(n=>Math.round(n*30)<=Math.round(t*30)),s=i+1;
  const u=T.MathUtils.clamp((t-shots[i])/((shots[s]??102.4921)-shots[i]),0,1);
  const q=ease(0,1,u),e=(a,b)=>ease(a,b,t);
  const memory=s>=37&&s<=41;
  const italy=s===8||s>=24&&!memory,call=s>=46;
  cast.visible=table.visible=true;
  cafe.visible=street.visible=!italy;home.visible=italy;
  sun.intensity=memory?2.75:italy?1.82:2.17;
  sky.color.set(memory?'#ffdfb0':italy?'#ffeed3':'#fff4f8');
  cars.forEach((g,k)=>g.position.set(((k*1.92+t*.43)%13.44)-6.7,.03,-3.61));
  suitcase.visible=s===6||s===7||s===21||s===22;
  timeCard.visible=s===23;timeCard.position.set(0,1.35+.04*q,.92);
  timeCard.scale.setScalar(.75+.24*q);
  const dadHere=s===8||s>=25&&s<=29;
  const walk=s===29?q:0;
  dad.g.visible=dadHere;
  dad.pose(t+.49,.71+walk*2,-.15,-.4+walk*1.4,.21,.17*sin(t*3),.08,-.45,[],walk);
  dad.g.rotation.y=walk*.9;
  chair.visible=!dadHere;
  const passing=s===12||s===13||s===20;
  const slide=s===20?.99*q:s===13?1:s===12?q:0;
  const x=-.69+slide*1.02;
  pan.visible=paddle.visible=s===25||s===8;
  main.g.position.set(x,pan.visible?1.124:1.091,.85);
  paddle.position.set(-.69+.155*cos(t*5),1.34,.85+.127*sin(t*5));paddle.rotation.z=.42+.19*sin(t*5);
  extra.g.position.set(.924,1.091,.85+slide*.363);
  extra.g.visible=!italy&&s!==23;
  extra.food.scale.setScalar(s===21||s===22?.31:1);
  main.meat.visible=!italy||s>=34;
  main.meat.children.forEach((o,k)=>o.visible=s!==34||t>72.72+.31*k);
  const size=s===20?.78:s===21||s===22||s>=43?0:s===42?1-q:1;
  main.food.scale.setScalar(Math.max(.001,size));
  const scoop=s===1?e(.45,2.12):s===9?q:s===27?q:s===35?q:s===39?q:s===42?q:0;
  const taste=[1,9,27,35,39,42].includes(s);
  const giving=s===22||s===44||s===45;
  const travel=s===22||s===44?q:s===45?1-q:0;
  const raise=s===43?q:s>=44||s===22?1:0;
  const present=e(98.3,101.2);
  const fx=-.69+travel*1.057+(call?.19+.22*present:0),fy=1.349+.475*scoop+travel*.162+raise*.136+.268*present;
  fork.visible=taste||giving||s===11||s===21||s>=43;
  fork.position.set(fx,fy+(s===11?.22*q:0),.89-.316*scoop+(call?.08+.245*e(98.2,100.95):0));
  fork.rotation.set(0,call?.59:0,.079+.15*scoop+.095*travel);
  piece.visible=!taste;
  piece.rotation.x=.62+.49*(s===11?q:call?1:.23);
  twirl.visible=taste&&scoop<.93;
  strand.scale.y=.017+.134*(1-scoop);
  twirl.rotation.y=9*scoop;
  const pickup=e(67.83,69.78),pour=e(71.09,71.66)-e(71.9,72.26);
  bottles.visible=s>=30&&s<=33;
  oils.forEach((g,k)=>g.position.set(-.48+.274*k+.15*pickup,1.06,1.19));
  sauce.position.set(-.34-.66*pickup+.32*pour,1.06+.411*pickup+.42*pour,.72+.15*pickup);
  sauce.rotation.z=-PI*.99*pour;
  sauce.rotation.y=PI*(1-e(69.75,70.19));
  stream.visible=pour>.86;
  if(stream.visible)link(stream,V(0,.72,0).applyEuler(sauce.rotation).add(sauce.position),V(-.69,1.31,.86),.024);
  falling.forEach((o,k)=>{
   const drop=e(72.28+.317*k,72.75+.317*k);
   o.visible=s===34&&drop<1;
   o.position.set(-.81+.127*k,2.12-.8*drop*drop,.87);
   o.rotation.x=drop*PI*2;
  });
  phone.visible=call;
  phone.position.set(.37-.22*e(97.1,98.2),1.18+.654*e(96.5,97.65),.89);
  phone.rotation.x=-1.35*(1-e(96.51,97.51));
  const grip=(o,...v)=>V(...v).applyEuler(o.rotation).add(o.position).toArray();
  const laugh=s===38||s===41;
  let ml=[-1.06,1.19,.436],mr=[-.33,1.19,.44],pl=[.32,1.21,.46],pr=[1.14,1.16,.39];
  if(s===25)ml=grip(paddle,0,.53,0);
  if(s===8){paddle.rotation.z=-.96;dad.pose(t,.71,0,-.3,.21,0,.07,-.5,[grip(paddle,0,.66,0)])}
  if(fork.visible)ml=grip(fork,-.35,0,0);
  if(giving){mr=ml;ml=[-1.05,1.17,.42]}
  if(passing){
   mr=[x-.34,1.125,.84];
   pl=[Math.max(.026,x+.34),1.13,.85];
  }
  if(s===13)mr=[-.42,1.29,.56];
  if(s===4||s===5||s===17)pl=[.22,1.43+.13*sin(t*5),.47];
  if(s===22)pl=[.43,1.23+.35*q,.813];
  if(s===30||s===31||s===32||s===33)ml=grip(sauce,-.086,.313,0);
  if(call)mr=grip(phone,-.19,-.22,0);
  const shocked=[2,9,10,11,28,45].includes(s);
  const looking=s===2?-.55+.96*q:s===10?.57*q:giving||call?.56:s===29?.63:s===30?.53-.61*q:passing||s===3||s===4||s===38||s===41?.46:.08*sin(t*2);
  const speaking=s===49&&u<.83?.41+.36*sin(t*26):0;
  const happy=s===6||s===19||s===22||s===36||memory||s===49;
  marco.shirt.color.set(italy&&s!==8?'#375d93':s===19||s===20?'#895491':'#217884');
  marco.pose(t,-.69,0,looking,taste?.24-.22*scoop:shocked?.033:happy?-.046:.188,.169*sin(3*t),
    speaking||(taste?scoop*.91:shocked?.79:.09),shocked?.93:happy?-.68:.11,[ml,mr]);
  pao.g.visible=!italy;
  const talk=s===4||s===5||laugh;
  function paolo(video){
   pao.pose(t+.65,.71,0,video?-.11:-.46,laugh?-.19:.12,(laugh?.52:.16)*sin(t*7),
    video&&s===49?.49:talk?.54+.38*sin(18*t):.125,s===20?.93:-.61,video?[]:[pl,pr]);
  }
  paolo(false);
  if(call){
   phone.visible=false;marco.g.visible=false;fork.visible=false;home.visible=false;
   cafe.visible=street.visible=pao.g.visible=true;sign.visible=false;
   paolo(true);
   screenCam.position.set(.71,2.12,3.55);screenCam.lookAt(.71,1.93,0);
   gl.setRenderTarget(target);gl.render(scene,screenCam);gl.setRenderTarget(null);
   phone.visible=marco.g.visible=fork.visible=home.visible=true;
   cafe.visible=street.visible=pao.g.visible=false;sign.visible=true;
  }
  function view(x,y,z,d,tilt=.12,orbit=0){
   cam.position.set(x+d*sin(orbit)*cos(tilt),y+d*sin(tilt),z+d*cos(orbit)*cos(tilt));
   cam.lookAt(x,y,z);
  }
  const wide=()=>view(0,1.76,.24,6.63-.54*q,.12,.094-.17*q);
  const face=(x=-.69)=>view(x,2.026,.29,3.38-.49*q,.07,.107-.18*q);
  const dinner=()=>view(x,1.257,.821,2.31-.26*q,.72,.14);
  switch(s){
   case 1:view(-.69,1.32+.66*scoop,.86-.44*scoop,1.78+1.62*scoop,.57-.46*scoop,-.18+.22*q);break;
   case 2:face();break;
   case 3:view(-.69+1.41*e(5.8,6.22),2.04,.17,3.45);break;
   case 4:face(.71);break;
   case 5:wide();break;
   case 6:view(-1.38+.62*q,1.48+.51*q,.63,2.19+1.69*q,.21);break;
   case 7:wide();break;
   case 8:view(.71-.88*q,1.98-.33*q,.14,3.4+2.33*q,.17,-.24);break;
   case 9:view(-.69,1.53+.42*q,.57,3.32,.16);break;
   case 10:face();break;
   case 11:view(-.69,1.38+.18*q,.85,1.46,.35);break;
   case 12:case 20:view(-.54+.93*q,1.263,.86,3.49,.81);break;
   case 13:view(.63,1.37+.51*q,.64,4.18,.34-.24*q);break;
   case 14:wide();break;
   case 15:view(0,3.11,-2,7.51,.14);break;
   case 16:case 37:
    cafe.visible=cast.visible=table.visible=false;
    view(-.36+.72*q,1.39,-3.88,5.18,.06,.24-.49*q);break;
   case 17:view(.65-1.28*q,1.66,.51,4.08,.36);break;
   case 18:face(.71);break;
   case 19:dinner();break;
   case 21:wide();break;
   case 22:case 44:view(-.61+1.16*q,1.64,.64,3.68,.18,-.13+.26*q);break;
   case 23:view(0,1.81,.88,5.15,.04);break;
   case 24:view(.68-1.36*q,2.04,.1,6.4-1.78*q,.13,.15);break;
   case 25:view(-.72,1.47,.8,2.31+.6*q,.74-.21*q);break;
   case 26:face(.71);break;
   case 27:case 35:view(-.69,1.51+.41*q,.47,2.99,.22);break;
   case 28:case 30:case 36:face();break;
   case 29:wide();break;
   case 31:view(-.34-.25*q,1.41+.29*q,.96,2.67,.24);break;
   case 32:view(-.99,1.74,.923,1.56+.39*q,.04);break;
   case 33:view(-.68,1.46,.81,2.42,.21);break;
   case 34:dinner();break;
   
   case 38:face(.71);break;
   case 39:case 42:view(-.69,1.4+.31*q,.6,2.69,.35);break;
   case 40:face();break;
   case 41:wide();break;
   case 43:view(-.69,1.36+.19*q,.84,1.9,.38);break;
   case 45:view(.57-.61*q,1.67,.11,3.68+2.79*q,.14);break;
   case 46:view(-.21,1.42+.31*q,.78,3.84,.24);break;
   case 47:view(.14,1.84,.92,1.69+.63*q,.02);break;
   case 48:view(-.081,1.82,1,2.56,.08);break;
   case 49:view(-.35,1.88,.58,4.54-.43*q,.06);break;
  }
  gl.render(scene,cam);
 }
 return {draw,dispose(){
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
  target.dispose();sun.shadow.dispose();gl.dispose();
 }};
}


