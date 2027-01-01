import {createUrbanClayCharacter} from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/character.js';
import {evaluateExpressionTimeline} from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/expressions.js';
import {createDesign} from './worlds.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>clamp(v)**2*(3-2*clamp(v));
const between=(a,b,p)=>a+(b-a)*p;
const shotNumber=s=>Number(s.id.slice(1));
export function activeShot(shots,t){
 let lo=0,hi=shots.length-1;while(lo<hi){const m=(lo+hi)>>1;if(t<shots[m].endSec)hi=m;else lo=m+1;}
 return shots[lo];
}
export function createScene({THREE:T,width=1920,height=1080,board}){
 const scene=new T.Scene();scene.background=new T.Color(0x192a34);
 const camera=new T.PerspectiveCamera(36,width/height,.025,45);
 const design=createDesign(T),{worlds,matLib,mat,palette,box,sphere,cyl,bar,photo,paper,bicycle,floralBox}=design;
 const probe=new T.HemisphereLight(0xf8e7cf,0x4f6979,1.28);scene.add(probe);
 const key=new T.DirectionalLight(0xffdfb3,3.1);key.position.set(-3.6,5,3.9);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:.4,far:15});key.shadow.normalBias=.027;key.shadow.bias=-.00035;scene.add(key,key.target);
 const rim=new T.DirectionalLight(0x91b9dc,1.05);rim.position.set(4,3,-2.5);scene.add(rim);
 scene.environment=matLib.envMap;
 for(const w of Object.values(worlds)){scene.add(w.g);w.g.visible=false;}
 const make=(name,opts,scale=1)=>{const a=createUrbanClayCharacter(T,{materials:matLib,...opts});a.root.name=name;a.root.scale.setScalar(scale);scene.add(a.root);return a;};
 const dad=make('Dad',{hairStyle:'parted',hairColor:0x3c2b24,shirtColor:0x344f70,shirtTrimColor:0xc69a58,shirtStyle:'polo',pantsColor:0x35404b,footwear:'sneakers',shoeColor:0xadb5b4,watch:true});
 const dadPast=make('Dad earlier',{hairStyle:'parted',hairColor:0x3c2b24,shirtColor:0xb99466,pantsColor:0x414c56,footwear:'sneakers',shoeColor:0xc1b5a3});
 const grandfather=make('Grandfather',{hairStyle:'short-crop',hairColor:0x9e9f9a,shirtColor:0x70816b,shirtTrimColor:0xe0dbbf,shirtStyle:'polo',pantsColor:0x716759,footwear:'slipons',skinTone:0xc18b66});
 const girl=make('Daughter age ten',{age:'child',gender:'female',hairStyle:'top-bun',hairColor:0x35261f,shirtColor:0x784761,pantsColor:0x46786d,pantsStyle:'pants',footwear:'sneakers',shoeColor:0xf1d7b0},1.06);
 const young=make('Daughter age seven',{age:'child',gender:'female',hairStyle:'bangs-tuft',hairColor:0x35261f,shirtColor:0xbe758b,pantsColor:0x697f8a,pantsStyle:'pants',footwear:'sneakers',shoeColor:0xe6d5bc},.91);
 const baby=make('Daughter baby',{age:'child',gender:'female',hairStyle:'bangs-tuft',shirtColor:0xe8c56a,pantsColor:0xf2dfbd,footwear:'slipons',shoeColor:0xf2e4cb},.56);
 const chars=[dad,dadPast,grandfather,girl,young,baby];chars.forEach((a,i)=>a.seed=i+1);
 const props={};
 function add(name,o){props[name]=o;scene.add(o);o.visible=false;return o;}
 const phone=new T.Group();phone.add(box(.212,.372,.034,palette.dark,0,0,0,.035));phone.add(box(.196,.348,.008,mat(0x152433),0,0,.023,.021));
 const pc=document.createElement('canvas');pc.width=420;pc.height=730;const ctx=pc.getContext('2d');const pt=new T.CanvasTexture(pc);pt.colorSpace=T.SRGBColorSpace;const display=new T.Mesh(new T.PlaneGeometry(.191,.34),new T.MeshBasicMaterial({map:pt,toneMapped:false}));display.position.z=.029;phone.add(display,box(.048,.007,.008,palette.dark,0,.165,.035));add('phone',phone);
 add('notice',paper('notice'));add('paid',paper('paid'));add('notes',paper('record'));add('lastnote',paper('last'));
 for(const name of ['birthday','breakfast','bike','father','new']) add('photo-'+name,photo(name));
 add('box',floralBox());
 const keys=new T.Group();const ring=new T.Mesh(new T.TorusGeometry(.036,.009,8,20),palette.brass);keys.add(ring,box(.018,.15,.025,palette.brass,.022,-.06,0),box(.04,.024,.025,palette.brass,.031,-.11,0),box(.013,.11,.025,palette.brass,-.015,-.049,0));add('keys',keys);
 const pencil=bar([0,0,0],[0,.135,0],.008,mat(0xd5a350));add('pencil',pencil);
 const crayon=bar([0,0,0],[0,.085,0],.012,palette.red);add('crayon',crayon);
 const towel=box(.23,.25,.015,palette.paper);add('towel',towel);
 const screwdriver=new T.Group();screwdriver.add(box(.043,.12,.044,palette.red,0,-.03,0),bar([0,.03,0],[0,.19,0],.009,palette.brass));add('tool',screwdriver);
 const helmet=(color)=>{const a=new T.Group();a.add(sphere(.13,mat(color),0,0,0,[1,.63,.86]));a.add(box(.17,.025,.14,palette.dark,0,-.053,.025));for(const x of [-.07,.07])a.add(bar([x,-.04,.02],[0,-.13,.02],.009,palette.dark));return a;};
 add('helmet',helmet(0xe2be62));add('oldhelmet',helmet(0xa6a483));
 const tiny=bicycle(true),large=bicycle(false);add('smallbike',tiny.root);add('bigbike',large.root);
 const smoke=new T.Group();for(let i=0;i<5;i++){let o=sphere(.09,mat(0xc2bdae,.97),0,0,0,[1,1.5,1]);smoke.add(o);}add('smoke',smoke);
 let lastScreen=null;
 const cash=n=>'$'+n.toLocaleString('en-US');
 const memoryLabels=['BREAKFAST','BIRTHDAY','FIRST WORD','BICYCLE','FRONT DOOR','LAST EVENING'];
 const memories=['breakfast','birthday','first-word','bicycle','door','last-words'];
 function drawPhone(s,p){
 const id=shotNumber(s);const e=s.economy;const state=e.event&&p<.58&&id!==6?e.before:e.after;
 let mode='APP';if([4,37,38,54,55,59,60,61,102,125,166].includes(id)||/receipt|bank balance|cash|payment received/i.test(s.staging))mode='BALANCE';
 if([12,13].includes(id))mode='CALLS';if([11,98,149].includes(id))mode='CLOCK';if(id===167&&state.paidToBank===0)mode='PAY';if(id>=167&&id<=170&&state.paidToBank===6000)mode='PAID';if(id===187||id===185||id===184)mode='PHOTO';
 if(id===2||id===14||id===15||id===16)mode='OFFER';if(id===168)mode='PAID';
 const keyString=JSON.stringify([mode,state.sold,state.bankBalance,id===149?554:id===98?400:350,id>=167]);
 if(keyString===lastScreen)return;lastScreen=keyString;
 ctx.fillStyle='#10232e';ctx.fillRect(0,0,420,730);ctx.fillStyle='#25404e';ctx.fillRect(0,0,420,98);
 ctx.fillStyle='#fbedcf';ctx.font='bold 25px Arial';ctx.textAlign='left';ctx.fillText(['PAID','PAY'].includes(mode)?'HOME BANK':'MEMORY EXCHANGE',28,62);
 const text=(str,y,size=44,color='#ffffff')=>{ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.fillText(str,210,y);};
 if(mode==='OFFER'){text('SELL A',210,56);text('MEMORY',270,61);text('$1,000',400,87,'#f4c86b');text('PER MEMORY',465,34);ctx.fillStyle='#579a88';ctx.fillRect(44,523,332,100);text('VIEW OFFER',586,38);}
 else if(mode==='BALANCE'){text('BANK BALANCE',190,34);text(cash(state.bankBalance),315,82,'#f2cd75');text('TRANSFER RECEIVED',410,29,'#b7e0ce');text(state.remaining+' MEMORIES LEFT',504,31);}
 else if(mode==='CLOCK'){text(id>=145?'5:54 PM':id>=97?'4:00 PM':'6:00 PM',300,72);text(id>=145?'6 MINUTES LEFT':id>=97?'2 HOURS LEFT':'FINAL DEADLINE',420,36,'#f1ac78');}
 else if(mode==='CALLS'){text('LOAN REQUESTS',175,38);for(let j=0;j<3;j++){ctx.fillStyle='#2e4654';ctx.fillRect(30,215+j*110,360,88);text('NOT AVAILABLE',268+j*110,28,'#ed9c87');}}
 else if(mode==='PAY'){text('PAY BANK',210,60);text('$6,000',350,82,'#f4c86b');text('CONFIRM',585,49,'#83d2ae');}
 else if(mode==='PAID'){text('PAYMENT',250,58,'#83d2ae');text('RECEIVED',312,58,'#83d2ae');text('$6,000 PAID',445,49);text('DEADLINE CLEARED',548,31,'#83d2ae');}
 else if(id===165){ctx.fillStyle='#f8ebd8';ctx.fillRect(0,0,420,730);}
 else if(mode==='PHOTO'){text('NEW PHOTO',181,42);ctx.fillStyle='#d4c7a7';ctx.fillRect(34,220,352,320);for(let i=0;i<2;i++){ctx.fillStyle=i?'#765067':'#34546f';ctx.fillRect(70+160*i,390,120,110);ctx.fillStyle='#d9a276';ctx.beginPath();ctx.ellipse(130+i*160,337,53,70,0,0,7);ctx.fill();}text('TOGETHER',615,36);}
 else{ text(cash(state.bankBalance),169,57,'#f2cd75');text(state.remaining+' OF 6 LEFT',210,26,'#c5d4da');
 memories.forEach((m,i)=>{const x=30+185*(i%2),y=242+113*Math.floor(i/2);const sold=state.sold.includes(m);ctx.fillStyle=sold?'#3b4548':'#395d68';ctx.fillRect(x,y,175,98);ctx.fillStyle=sold?'#8f9b9e':'#fff0ca';ctx.font='bold 19px Arial';ctx.textAlign='center';ctx.fillText(memoryLabels[i],x+87,y+35);ctx.font='bold 23px Arial';ctx.fillText(sold?'SOLD':'$1,000',x+87,y+71);});
 ctx.fillStyle=state.remaining?'#b47a45':'#40595d';ctx.fillRect(44,600,332,77);text(state.remaining?'SELL':'COMPLETE',650,37);}
 pt.needsUpdate=true;
 }
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 function reset(a,t,still){a.root.visible=false;a.root.position.set(0,0,0);a.root.rotation.set(0,0,0);if(a.shadowDisc)a.shadowDisc.visible=true;
 a.setPose({hipY:a.hipHeight,hipsRot:[0,0,0],spineRot:[0,0,0],neckRot:[0,0,0],headRot:[0,0,0],leftShoulder:[.04,0,-.15],rightShoulder:[.04,0,.15],leftElbow:[-.15,0,0],rightElbow:[-.15,0,0],leftHip:[0,0,0],rightHip:[0,0,0],leftKnee:[0,0,0],rightKnee:[0,0,0]});
 for(const arm of [a.joints.leftArm,a.joints.rightArm]){arm.hand.rotation.set(0,0,0);for(const f of arm.handRig.fingers)f.rotation.set(0,0,0);}
 a.applyExpression('neutral',still?0:t,{autoBlink:!still});}
 const place=(a,x,z,y=0,rot=0)=>{a.root.visible=true;a.root.position.set(x,y,z);a.root.rotation.y=rot;};
 const pose=(a,kind,p,t,still=false)=>{
 let a0=still?0:Math.sin(t*2.1+a.seed*.17)*.025, r=still?0:Math.sin(t*1.8+a.seed*.13)*.025;
 const arms={leftShoulder:[.10,0,-.16],rightShoulder:[.10,0,.16],leftElbow:[-.18,0,0],rightElbow:[-.18,0,0],spineRot:[.015+a0,0,r],headRot:[a0,0,r]};
 const kinds={phone:{rightShoulder:[-.68,0,.16],rightElbow:[-1.25,0,.18],leftShoulder:[-.32,0,-.22],leftElbow:[-.60,0,.0],headRot:[.17,0,-.03]},record:{leftShoulder:[-.60,0,-.14],leftElbow:[-1.10,0,-.08],rightShoulder:[-.54,0,.12],rightElbow:[-.94,0,.0],headRot:[.18,0,-.03]},point:{rightShoulder:[-1.07,0,.15],rightElbow:[-.27,0,0],headRot:[0,-.08,.03]},wave:{rightShoulder:[-1.8+.32*Math.sin(t*3),0,.7],rightElbow:[-.7,0,0]},lift:{rightShoulder:[-.85,0,.12],leftShoulder:[-.85,0,-.12],rightElbow:[-.45,0,0],leftElbow:[-.45,0,0]},hug:{rightShoulder:[-1.07,0,.32],leftShoulder:[-1.07,0,-.32],rightElbow:[-.78,0,-.3],leftElbow:[-.78,0,.3]},sad:{spineRot:[.10,0,-.03],headRot:[.14,0,.04]},nod:{headRot:[Math.sin(p*Math.PI)*.17,0,0]},sit:{spineRot:[.09,0,.03],leftHip:[-1.11,0,0],rightHip:[-1.11,0,0],leftKnee:[1.43,0,0],rightKnee:[1.43,0,0],hipY:a.hipHeight*.61},kneel:{leftHip:[-.45,0,0],rightHip:[-.62,0,0],leftKnee:[.87,0,0],rightKnee:[1.20,0,0],hipY:a.hipHeight*.83,spineRot:[.18,0,0]},sleep:{leftHip:[.035,0,0],rightHip:[-.02,0,0],headRot:[0,0,-.025]},reach:{rightShoulder:[-1.26+.28*(1-p),0,.20],rightElbow:[-.4-.35*p,0,0],leftShoulder:[-.49,0,-.14],leftElbow:[-.60,0,0]}};
 a.setPose({...arms,...(kinds[kind]||{})});
 };
 function face(a,expr,t,p,still=false,talk=false,gazeX=0,gazeY=0){const e=evaluateExpressionTimeline([{t:0,expr:expr==='surprised'?'focused':expr},{t:.23,expr}],p);a.applyExpression(talk?'talk':e,still?0:t+a.seed*.053,{gazeX,gazeY,autoBlink:!still});}
 function attach(name,a,side='right',offset=[0,-.035,.025],rot=[0,0,0]){const o=props[name];a.root.updateMatrixWorld(true);const hand=a.joints[side+'Arm'].hand;let v=hand.localToWorld(vec(...offset));if(name.startsWith('photo-')||name==='notes'||name==='lastnote')v.z+=.095;o.position.copy(v);o.rotation.set(...rot);o.visible=true;return o;}
 function stage(name,x,y,z,rx=0,ry=0,rz=0){const o=props[name];o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.visible=true;return o;}
 function groundWalk(a,x0,x1,z,p,t){const x=between(x0,x1,p),speed=Math.abs(x1-x0),direction=Math.sign(x1-x0)||1;place(a,x,z,0,direction*Math.PI/2);const travel=Math.abs(x-x0),phase=travel/.52*Math.PI*2;const blend=Math.min(1,p/.15,(1-p)/.15);const l=Math.sin(phase)*.45*blend,rr=-l;a.setPose({leftHip:[l,0,0],rightHip:[rr,0,0],leftKnee:[Math.max(0,-l)*.9,0,0],rightKnee:[Math.max(0,l)*.9,0,0],hipY:a.hipHeight-.025*blend*Math.abs(Math.sin(phase)),leftShoulder:[rr*.7,0,-.13],rightShoulder:[l*.7,0,.13]});return speed;}
 function cycleRide(a,small,x,p,stand=false){const b=small?tiny:large, name=small?'smallbike':'bigbike';stage(name,x,.025,.38,0,0,0);for(const w of b.wheels)w.rotation.z=-x/b.rad;const scale=a.root.scale.x;place(a,x-.09,.38,stand?0:b.seatY-scale*a.hipHeight*.69,Math.PI/2);if(!stand){const k=Math.sin(x/b.rad)*.62;a.setPose({hipY:a.hipHeight*.73,leftHip:[-.77+k,0,0],rightHip:[-.77-k,0,0],leftKnee:[1.18-k*.45,0,0],rightKnee:[1.18+k*.45,0,0],spineRot:[.12,0,0],leftShoulder:[-1.01,0,-.17],rightShoulder:[-1.01,0,.17],leftElbow:[-.48,0,0],rightElbow:[-.48,0,0]});}else pose(a,'point',p,0);}
 const shotFor=t=>activeShot(board.shots,clamp(t,0,board.durationSec-.000001));
 let current=null;
 function renderAt(time){
 const t=clamp(time,0,board.durationSec-.000001),s=shotFor(t),id=shotNumber(s),p=clamp((t-s.startSec)/(s.endSec-s.startSec)),e=smooth(p),locked=s.camera.mode==='LOCKED_EVIDENCE'||s.camera.mode==='SHOCK_HOLD',motion=locked?0:1;
 const action=s.staging.toLowerCase(),text=s.text.toLowerCase(),mem=['B','P','N','Y7','H5','F'].includes(s.location),paid=id>=168;
 for(const [k,w] of Object.entries(worlds))w.g.visible=k===s.location;
 for(const a of chars)reset(a,t,locked);
 for(const o of Object.values(props)){o.visible=false;o.rotation.set(0,0,0);o.scale.setScalar(1);}
 const world=worlds[s.location];
 key.color.set(mem||paid?0xffddb0:0xe1cce0);key.intensity=mem||paid?3.1:2.65;rim.intensity=mem?1.0:1.32;probe.intensity=mem?.95:1.05;
 if(world.clock){const hours=id<6?3.83:id<98?3.5+(id-6)/200:id<132?4:5.9;world.clock.hand.rotation.z=-hours*Math.PI/6;world.clock.minute.rotation.z=-(hours%1)*Math.PI*2;}
 let main=dad, other=null, focus=null, focusSize=1.15, angle=(id%5-2)*.135, focusName='actor', groupShot=false;
 const showPhone= /phone|card|tile|app|bank balance|receipt|button|screen|balance|device|offer|transfer|slot/i.test(action)||[3,4,14,15,16,36,37,38,54,59,60,61,101,102,124,125,126,147,148,149,162,164,165,166,167,168,169,184,185].includes(id);
 const evidence=locked||/doll+y|rack|close|tight|oblique|tilt|detail|over shoulder|over dad|over the shoulder/i.test(action);
 const isPhoto=/photo|portrait|picture|album/i.test(action), isNotes=/notebook|pencil|scribble|write|record/i.test(action);
 const getPhoto=()=>/birthday|cake|frost/i.test(action)?'photo-birthday':/bike|bicycle|ride/i.test(action)?'photo-bike':/new|selfie|together/i.test(action)?'photo-new':/father|portrait/i.test(action)&&!/toast|breakfast/i.test(action)?'photo-father':'photo-breakfast';
 const emotional=id>=139&&id<170||[43,44,45,68,69,70,71,72,73,74,75,93,105,106,107,108,109,110,111,112,113,114,115,129,130,131,132,133,134,135,136].includes(id);
 let expr=emotional?'sad':mem||paid||[37,38,55,60,61,62,63,77,78,79,123,125].includes(id)?'happy':'focused';
 let kind=showPhone?'phone':isNotes?'record':/nod|smile/i.test(action)?'nod':/point|asks|reaches|reach|gesture|waves/.test(action)?'point':emotional?'sad':'idle';
 if(s.location==='K'){
  place(dad,-.58,.32,0,.12);pose(dad,kind,e,t,locked);
  if(id<=1||id===6||id===7||id===9||id===49||id>=64&&id<=81||id===86){place(girl,.68,.38,0,-.2);pose(girl,id===7?'record':id===73?'point':'idle',e,t,locked);other=girl;groupShot=true;}
  if(id===1||[10,11,47,49].includes(id)){stage('notice',.28,.98,-.40,-.75);focus=props.notice.position.clone();focusSize=.65;focusName='notice';}
  if(id>=39&&id<=46||isPhoto){attach(getPhoto(),dad,'left',[0,-.035,.05],[0,-.12,0]);focus=props[getPhoto()].position.clone();focusSize=.67;focusName='photo';}
  if(isNotes){stage('notes',.25,.85,-.28,-Math.PI/2.3,0,0);focus=props.notes.position.clone();focusSize=.67;focusName='notes';}
  if(id===176||id===177||id===178||id===179||id===180){stage('lastnote',.25,.85,-.28,-.65,0,0);focus=props.lastnote.position.clone();focusSize=.70;focusName='lastnote';}
 }else if(s.location==='B'){
  main=grandfather;place(grandfather,-1.30,-.80,0,.29);place(dadPast,.15,-.47,0,-.45);other=dadPast;groupShot=true;pose(grandfather,id===34?'wave':'point',e,t,locked);pose(dadPast,'idle',e,t,locked);expr='laugh';
  stage('smoke',-1.75,1.27,-1.55);for(let i=0;i<smoke.children.length;i++){const o=smoke.children[i],f=(p*.73+i*.19)%1;o.position.set(.05*Math.sin(f*6+i),f*.78, .06*Math.cos(i));o.scale.setScalar(.45+f*.55);}
  if(id===34)attach('towel',grandfather,'right',[0,-.03,.03],[0,0,.23]);if(id===5||id===44){grandfather.root.visible=id!==5||p<.65;dadPast.root.visible=id!==5||p<.65;}
 }else if(s.location==='P'){
  place(dadPast,-.77,.02,0,.25);place(young,.58,.35,0,-.10);pose(young,'reach',e,t,locked);place(baby,.06,-.3,.78,-.05);baby.root.visible=false;pose(dadPast,'point',e,t,locked);pose(baby,'reach',e,t,locked);main=young;other=dadPast;groupShot=true;expr='happy';
  if([20,39,40,50,51,52,53].includes(id)){const nose=young.joints.headGroup.getWorldPosition(vec(0,0,0));focus=nose.add(vec(0,-.015,.1));focusSize=.63;focusName='frosting';}
 }else if(s.location==='N'){
  place(dadPast,-.15,.18,0,-.2);pose(dadPast,'kneel',e,t,locked);
  place(baby,-.57,-.40,.69,0);baby.root.rotation.z=Math.PI/2;baby.shadowDisc.visible=false;pose(baby,'sleep',e,t,locked);main=dadPast;other=baby;groupShot=true;expr='happy';focus=vec(-.34,1,-.1);focusSize=1.12;focusName='baby';
 }else if(s.location==='H'||s.location==='H5'){
  main=s.location==='H5'?dadPast:dad;place(main,-.55,.35,0,.25);pose(main,kind,e,t,locked);
  if(s.location==='H5'){place(grandfather,.55,.03,0,-.40);pose(grandfather,'reach',e,t,locked);other=grandfather;attach('tool',grandfather,'right',[0,-.04,.04],[0,0,.18]);groupShot=true;}
  if([7,8,9,103,104,119,120,121,122,123,150,181,182,183,184,185,187,188].includes(id)){place(girl,.72,.31,0,-.25);pose(girl,id>=187?'hug':id===181?'lift':id===182?'point':'idle',e,t,locked);other=girl;groupShot=true;}
  if([7,8,9,49,150,181,187].includes(id)){stage('box',1.08,.02,.45);if(id===181){props.box.position.y=.02+e*.12;}}
  if(id===150){groundWalk(dad,-1.2,.65,.35,e,t);focus=dad.root.position.clone().add(vec(0,1.12,0));focusSize=1.8;focusName='walk';}
  if(id===103||id===104||id===182){stage('helmet',.56,.68,.41);focus=props.helmet.position.clone();focusSize=.85;focusName='helmet';}
  if(id>=127&&id<=130){place(dad,1.04,-.91,0,Math.PI*.6);pose(dad,'reach',e,t,locked);focus=vec(1.22,1.04,-1.49);focusSize=.76;focusName='door';}
  if(id>=187){place(dad,-.26,.40,0,.40);place(girl,.28,.44,0,-.55);pose(dad,'hug',e,t,locked);pose(girl,'hug',e,t,locked);groupShot=true;other=girl;expr='happy';}
  if(id===184||id===185){attach('photo-new',girl,'left',[0,-.05,.06],[0,.1,0]);focus=props['photo-new'].position.clone();focusSize=.72;focusName='new photo';}if(id===188){pose(dad,'idle',e,t,locked);pose(girl,'idle',e,t,locked);focus=vec(.0,1.12,.42);focusSize=1.85;focusName='family together';}
 }else if(s.location==='Y7'||s.location==='Y'){
  const small=s.location==='Y7',kid=small?young:girl;main=kid;const riding=small&&id>=91&&id<=96||!small&&id>=105&&id<=106;
  const x=small?(riding?between(-1.7,2.65,(id-91+p)/6):-1.7):(riding?between(-.3,2.65,(id-105+p)/2):1.65);
  cycleRide(kid,small,x,p,!riding);place(small?dadPast:dad,small?Math.min(x-.55,-.35):.47,riding?-.04:1.0,0,.55);other=small?dadPast:dad;pose(other,small&&id<91?'kneel':small&&id<=94?'reach':id>=117?'hug':id>=110&&id<=116?'record':'idle',e,t,locked);groupShot=true;expr=small?'happy':id>=109&&id<=116?'sad':'happy';
  if(id===91||id===92||id===93){groundWalk(other,x-.61,x-.29,1.0,e,t);pose(other,'reach',e,t,locked);}
  if(!small&&id>=108&&id<=116){pose(other,'record',e,t,locked);attach('notes',other,'left',[0,-.035,.05],[0,-.05,0]);}
  if(!small&&id>=117&&id<=123){place(kid,.58,.65,0,-.65);place(dad,.03,.73,0,.55);pose(kid,'hug',e,t,locked);pose(dad,'hug',e,t,locked);props.bigbike.position.x=1.72;groupShot=true;}
  focus=vec(riding?x:small?x-.2:((id>=117&&id<=123)?.3:1.1),riding?.87:1.02,small?.45:.63);focusSize=riding?1.65:small?1.88:1.48;focusName='bike / conversation';
 }else if(s.location==='F'){
  place(grandfather,.96,-.52,.76,0);grandfather.root.rotation.z=Math.PI/2;grandfather.shadowDisc.visible=false;pose(grandfather,'sleep',e,t,locked);place(dadPast,-1.58,-.13,0,.72);pose(dadPast,id===138||id===143?'reach':'sad',e,t,locked);main=grandfather;other=dadPast;expr='sad';groupShot=true;
  if(id===138||id===143||id===145){focus=vec(-.96,.92,-.48);focusSize=1.20;focusName='bedside hands';}
  if(id===24||id>=132&&id<=143){focus=grandfather.joints.headGroup.getWorldPosition(vec(0,0,0));focusSize=.90;angle=.3;focusName='grandfather';}
  if(id===186){grandfather.root.visible=false;dadPast.root.visible=false;focus=vec(-.38,.85,-.38);focusSize=1.42;focusName='empty bed';}
 }else if(s.location==='D'){
  place(dad,-.57,.40,0,.30);place(girl,.60,.43,0,-.30);pose(dad,kind,e,t,locked);pose(girl,id>=171?'hug':id>=151&&id<=156?'lift':'idle',e,t,locked);other=girl;groupShot=true;
  if(id===141){dad.root.visible=false;girl.root.visible=false;main=young;other=null;place(young,.68,-.72,.64,0);young.root.rotation.z=Math.PI/2;pose(young,'sleep',e,t,locked);young.shadowDisc.visible=false;}
  if(id>=151&&id<=161){stage('box',.72,.02,.72);focus=props.box.position.clone().add(vec(0,.25,0));focusSize=.93;focusName='packing';
   const contents=[['photo-birthday',152,-.14,.12],['photo-breakfast',153,.13,.12],['photo-father',154,-.05,-.10],['oldhelmet',155,.13,-.09]];
   for(const [name,first,x,z] of contents)if(id>=first){let y=.18;if(id===first)y+=.42*(1-e);stage(name,.72+x,y,.72+z,-.82,0,0);}
  }
  if(id===163||isNotes){stage('lastnote',-.17,.66,-.48,-.6,0,0);focus=props.lastnote.position.clone();focusSize=.78;focusName='lastnote';}
  if(id===169){stage('paid',.38,.64,-.50,-.60,0,0);focus=props.paid.position.clone();focusSize=.74;focusName='paid';}
  if(id===170){attach('keys',dad,'right',[0,-.09,.035],[0,0,.15]);focus=props.keys.position.clone();focusSize=.65;focusName='keys';}
  if(id>=171&&id<=175){place(dad,-.30,.40,0,.90);place(girl,.26+(id===171?.30*(1-e):0),.39,0,-.90);pose(dad,id===173?'nod':'hug',e,t,locked);pose(girl,id===173?'idle':'hug',e,t,locked);groupShot=true;expr=id===173?'happy':id>=174?'sad':'happy';focus=vec(.0,1.04,.4);focusSize=1.75;}
 }
 // Physical props are placed using a live rig hand transform; UI state only derives from the ledger.
 if(showPhone&&s.location!=='F'&&s.location!=='Y7'&&s.location!=='B'&&s.location!=='P'&&s.location!=='N'){
   const holder=id>=184&&id<=185&&girl.root.visible?girl:main===girl?dad:main;
   if(holder.root.visible){pose(holder,'phone',locked?0:e,locked?0:t,locked);const o=attach('phone',holder,'right',[.015,-.04,.015],[0,.03,0]);o.position.add(vec(.02,.070,.100));drawPhone(s,p);
   if(locked||/phone|bank balance|receipt|screen|button|slot|card|offer|transfer|app/i.test(action)&&!(/walk|doorway|hug|pull away/i.test(action))){
      focus=o.position.clone().add(vec(.01,.025,.04));focusSize=locked?.52:.69;angle=locked?.09:.13+(id%3-1)*.12;focusName='phone';
   }}
 }
 if(!focus&&isPhoto&&main.root.visible&&s.location!=='F'&&s.location!=='Y7'&&s.location!=='P'&&s.location!=='N'&&id!==184&&id!==185){const name=getPhoto();if(!props[name].visible)attach(name,main,'left',[0,-.03,.05],[0,-.05,.03]);focus=props[name].position.clone();focusSize=.72;focusName='photo';}
 if(!focus&&isNotes&&main.root.visible&&s.location!=='F'){if(!props.notes.visible)attach('notes',main,'left',[0,-.04,.08],[-.2,0,0]);focus=props.notes.position.clone();focusSize=.72;focusName='notebook';}
 if(/crayon|draw/i.test(action)&&girl.root.visible){attach('crayon',girl,'right',[0,-.05,.04],[0,0,-.4]);}
 if(/pencil|writes|writing/i.test(action)&&dad.root.visible){attach('pencil',dad,'right',[0,-.06,.04],[0,0,-.5]);}
 if(id===1&&girl.root.visible){stage('box',.93,.02,.72);pose(dad,'phone',e,t,locked);const notice=attach('notice',dad,'right',[0,-.04,.02],[0,.05,0]);notice.position.add(vec(.04,.035,.12));focus=vec(.02,1.04,.50);focusSize=1.72;focusName='opening house and notice';}
 if(!focus){
   const who=main.root.visible?main:other;
   if(who){who.root.updateMatrixWorld(true);focus=who.root.position.clone().add(vec(0,who.height*who.root.scale.x*.80,0));}
   else focus=vec(0,.9,0);
   if(groupShot&&other?.root.visible&&!/close|tight|reaction|reverse|face|eyes/i.test(action)){focus.add(other.root.position.clone().sub(main.root.position).multiplyScalar(.42));focus.y=Math.min(focus.y,1.07);focusSize=1.87;}
   else{focusSize=/close|tight|reaction|face|eyes/i.test(action)?.80:s.camera.lensMm<40?1.87:1.19;}
 }
 const talk=[8,66,72,76,109,112,118,143,157,172].includes(id);
 for(const a of chars){if(!a.root.visible)continue;const ex=a===main?expr:a===girl||a===young?emotional?'sad':'happy':mem?'happy':'focused';const speaker=talk&&(id===143?a===grandfather:id===76?a===dad:a===girl||a===young);
 face(a,ex,t,p,locked,speaker,a===main?0:.12,showPhone&&a===main?.12:0);}
 // Preserve intentional evidence exact framing. Non-evidence shots move for their entire duration.
 const lens=s.camera.lensMm;camera.fov=2*Math.atan(36/(2*lens*(width/height)))*180/Math.PI;
 const fov=camera.fov*Math.PI/180;let distance=focusSize/(2*Math.tan(fov/2));distance=clamp(distance,.72,8.5);
 const pan=/pan|track|truck|orbit/i.test(action),push=/push|dolly|rack|tilt|ease|track/i.test(action);
 const travel=motion*(s.camera.mode==='MOTIVATED_MOVE'?.14:.04),phase=t*1.67+id*.27;
 const target=focus.clone();if(motion){target.x+=(p-.5)*(pan?.20:.035);target.y+=.008*Math.sin(phase);}
 const yaw=angle+(pan?between(-.09,.09,p):0)*motion+motion*.008*Math.sin(phase);
 const radial=distance*(1+(push?-.065*(p-.5):.023*(p-.5))*motion);
 const elev=focusName==='phone'||focusName==='photo'||focusName==='notice'||focusName==='keys'||focusName==='lastnote' ?.04 : /overhead|top|rim/i.test(action)?.38: .10;
 camera.position.set(target.x+Math.sin(yaw)*radial,target.y+radial*elev+motion*.012*Math.cos(phase),target.z+Math.cos(yaw)*radial+travel*(p-.5));
 camera.lookAt(target);camera.rotation.z+=motion*.006*Math.sin(phase*.74);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 current={id:s.id,time:t,shot:s,focus:focusName,bank:s.economy.after.bankBalance,remaining:s.economy.after.remaining,position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,visible:chars.filter(a=>a.root.visible).map(a=>a.root.name)};
 return current;
 }
 renderAt(0);
 return {scene,camera,renderAt,shotFor,meta:{width,height,duration:board.durationSec,style:'urban-clay-diorama',status:'silent-provisional'},get current(){return current;}};
}
