import { ease, mount } from "../_silent-preview/player.js";
import { box, bulb, character, cylinder, display, group, hide, sign, stick, table } from "../_silent-preview/stage.js";
import { corridor, corridorView, emptyRoom, home, roomView, station } from "./sets.js";

const desk=station();
const monday=station();
const room=emptyRoom();
const hall=corridor();
const kitchen=home();
const reliefGrant=character(hall.world,"dad",{jacket:0x775241,shirt:0xd0b69a,pants:0x594d47,hair:0x5d514b,hairAccent:0x867d77,skin:0xb1825e,beard:false});
const roomScreen=display(560,350);
const recording=display(560,350);
const reliefScreen=display(560,350);
const stationView={pos:[.10,2.20,1.13],aim:[-.25,1.44,-1.00],lens:32};
const palm=[.26,1.26,.34];
const glasses=[.25,1.45,.34];
const raised=[.29,1.77,.25];

function label(world,lines,x,y,z,w,h,bg="#254253",font=89) {
  return sign(world,lines,{x,y,z,w,h,bg,fg:"#fff4cd",font});
}
function controls(stage) {
  const red=group(stage.world,.36,.952,-.07);
  box(red,0x982f3a,0,.016,0,.31,.050,.21);
  box(red,0xb84748,0,.075,0,.31,.065,.075);
  cylinder(stage.world,0xd8ad41,-.34,.97,.03,.083,.083,.082,14);
  box(stage.world,0x9eafb6,.01,.985,.09,.18,.046,.12);
  const toggle=cylinder(stage.world,0xd6dbe2,.01,1.042,.09,.016,.016,.099,8);
  const green=box(stage.world,0x79cf9a,-.034,1.732,-.417,1.07,.046,.035);
  green.material=green.material.clone();
  green.material.emissive.setHex(0x5fd086);
  green.material.emissiveIntensity=.82;
  const instructions=label(stage.world,["ROLL · WALL · RIGHT · LEFT","20 SECONDS"],-1.33,1.50,-.36,.81,.28);
  const report=label(stage.world,["RELIEF REPORT • G. COLE","MON  04:00:08  CONFIRMED","6 CATCHES  /  6 NIGHTS"],-.71,1.16,.18,.87,.42,"#583f32",77);
  const client=label(stage.world,["BLUE HERON CARE","OVERNIGHT COVERAGE","CLIENT REVIEW"],-.59,1.16,.18,.80,.43,"#284c62",82);
  const hold=label(stage.world,["CONTRACT ON HOLD","PRESERVE ALL 7 RECORDINGS"],-.60,1.16,.18,.88,.39,"#334e60",75);
  const flashlight=group(stage.world,.92,1.41,-1.20);
  cylinder(flashlight,0xb3a36e,0,0,0,.029,.027,.18,10).rotation.x=Math.PI/2;
  cylinder(flashlight,0xffe7ab,0,0,.101,.040,.036,.041,10).rotation.x=Math.PI/2;
  const beam=bulb(stage.world,-1.45,1.43,-1.42,0xffe4ae,11,1.5);
  return {red,toggle,green,instructions,report,client,hold,flashlight,beam};
}
const gear=controls(desk);
const replay=controls(monday);
const chairMark=label(room.world,["DID YOU GET","THE FIRST FIVE?"],.40,1.18,-.37,.73,.36,"#393d3c",97);
const wallClock=label(room.world,["03:00"],.40,2.18,-1.72,.68,.31,"#36424a",153);
const jeanCard=label(room.world,["ROLL · WALL · RIGHT · LEFT","20 SECONDS"],.48,1.16,-.38,.75,.30);
const pencil=box(desk.world,0xbd4746,-.48,1.12,.02,.20,.021,.021);
const readers=group(room.world,.49,1.26,-.27);
for(const x of [-.047,.047]) box(readers,0x323138,x,0,0,.068,.031,.023);
box(readers,0x323138,0,0,0,.034,.011,.020);
const relief=table(hall.world,3.23,-.15,1.24,.83,0x435f71,.64);
for(const x of [-.46,.46]) box(relief,0x7e8a88,x,.03,.18,.16,.054,.13);
const reliefName=label(hall.world,["RELIEF DESK","FIXED BUTTON"],3.26,1.10,.10,.83,.28);
const catchTag=label(hall.world,["LIVE CATCH","07:00:08"],3.26,1.20,.10,.84,.35,"#2c5a47",105);
const clipTag=label(desk.world,["MONDAY   04:00:08"],-.58,1.93,-.42,1.24,.21,"#1f2b39",96);
const wrenches=Array.from({length:4},(_,i)=>{
  const wrench=kitchen.wrench.clone();
  wrench.position.set(-1.43+i*.32,.81,-.51);
  wrench.scale.setScalar(.67+i*.10);
  kitchen.world.add(wrench);
  return wrench;
});
const pay=label(kitchen.world,["AIRPORT WORKSHOP","FIRST PAYCHECK"],-.68,1.13,-.40,.62,.30,"#6a4939",83);
kitchen.bicycle.visible=false;

const titles=["A woman waves from the empty room","The red phone","Jo’s airplane course","Yellow button and silver switch","Twenty seconds on the blue signal","Bolted relief desk across the hall","Monday’s beam between his hands","White chair under the clock","Jean starts the left arm first","Pencil and glasses","Did you get the first five?","A gap in the borrowed wrenches","The blue heron on the questions","Mom and an overnight worker","Six catches on the report","Monday at 04:00:08","The client watches the relief desk","Grant makes the final catch","Neil holds down the switch","Monday replay contradicts the report","Jean’s matching exercise card","Incomplete shift and hold notice","Jo hands Neil a wrench"];
const shots=[
 ["desk",[.19,1.68,1.93],[-.39,1.44,-.37],34,[.27,.61]],
 ["desk",[1.65,1.48,1.20],[-.29,1.08,-.09],46],
 ["home",[-1.61,1.73,.97],[-.56,1.24,-.50],42],
 ["desk",[.87,1.66,.88],[-.19,1.01,.01],48],
 ["desk",[-2.19,1.62,1.12],[-1.1,1.43,-1.34],39,[.27,.71]],
 ["hall",[-3.48,1.82,2.62],[.79,1.28,-.66],28],
 ["monday",[.08,1.78,1.48],[-.23,1.48,-1.27],32,[.30,.76]],
 ["room",[2.22,1.67,1.24],[.40,1.21,-.70],39],
 ["desk",[.65,1.72,1.82],[-.18,1.41,-.43],36],
 ["desk",[-1.32,1.65,1.65],[-.47,1.42,-.39],39],
 ["room",[.53,1.51,1.13],[.40,1.31,-.55],50],
 ["home",[-.89,1.88,1.26],[-.82,1.04,-.53],43,[.24,.81]],
 ["desk",[-.03,1.69,1.18],[-.51,1.12,.16],45],
 ["desk",[1.60,1.74,1.47],[-.65,1.32,-.32],34],
 ["desk",[-.60,1.60,1.69],[-.71,1.18,.18],39],
 ["desk",[-.21,1.55,1.52],[-.71,1.19,.18],42],
 ["desk",[1.06,1.64,1.31],[-.33,1.37,-.32],40],
 ["hall",[4.12,1.61,.82],[3.23,1.38,-.65],47,[.24,.72]],
 ["desk",[-1.29,1.53,1.13],[-.32,1.16,.1],42],
 ["desk",[-.71,1.68,1.54],[-.58,1.52,-.40],39,[.28,.73]],
 ["room",[-.64,1.66,1.28],[.48,1.29,-.47],43],
 ["desk",[-1.53,1.58,1.19],[-.62,1.16,.18],46],
 ["home",[.49,1.56,1.23],[-.72,1.17,-.47],41,[.30,.76]],
].map(([set,pos,aim,lens,proof],i)=>({set,pos,aim,lens,proof,title:titles[i],
  move:[i%2?.16:-.19,-.055,i%3===0?.11:-.15],speakers:[]}));

function setScreen(monitor,map) {
  monitor.screen.material.color.setHex(map?0xffffff:0x324753);
  if(monitor.screen.material.map!==map) {
    monitor.screen.material.map=map;
    monitor.screen.material.needsUpdate=true;
  }
}

function whiteRoom(id,t,u) {
  const present=[1,8,9,10,11,21].includes(id);
  room.lady.root.visible=present;
  room.furniture.visible=present;
  room.furniture.position.set(.42,0,-.94);
  chairMark.visible=id===11;
  jeanCard.visible=id===21;
  readers.visible=id===10;
  wallClock.visible=true;
  if(!present) return;
  const hand=id===1||id===9?raised:id===10?glasses:palm;
  room.lady.act(t,.41,-.73,.14,{sit:id!==21,height:id===21?1:.69,gaze:.15,
    reach:id===9&&u>.43?[hand,null]:[null,hand],nod:.11});
  if(id===10) stick(room.lady,readers,1,[.01,.07,.08]);
  if(id===11) chairMark.position.y=1.02+.25*ease(.09,.45,u);
}

function corridorAction(t,u,caught) {
  hall.lady.root.visible=false;
  reliefGrant.root.visible=caught;
  hall.badge.visible=false;
  hall.status.set(caught&&u>.51,caught);
  hall.beacon.set(false,false);
  hall.button.position.z=caught&&u>.51?-.351:-.326;
  catchTag.visible=caught&&u>.57;
  reliefName.visible=!catchTag.visible;
  if(caught) reliefGrant.act(t,3.24,-.29,Math.PI+.13,{reach:[[-.06,1.34,.37+.20*ease(.24,.55,u)],null],nod:.06});
}

function baseDesk(stage,props) {
  hide(stage.neil,stage.grant,stage.inspector);
  for(const item of [stage.left.item,stage.right.item,stage.unsigned,stage.signed,stage.folder,stage.log,stage.envelope,stage.direction]) item.visible=false;
  stage.primary.item.visible=true;
  props.instructions.visible=props.report.visible=props.client.visible=props.hold.visible=false;
  props.flashlight.visible=false;
  props.beam.intensity=0;
  props.green.visible=false;
  props.toggle.rotation.z=0;
}

function flashback(t,u) {
  baseDesk(monday,replay);
  monday.beacon.set(false,false);
  monday.grant.act(t,.90,-1.27,.09,{reach:[[-.28,1.38,.37]],gaze:-.17});
  monday.neil.act(t,-1.34,-.81,Math.PI,{reach:[[-.28,1.50,.42],[.28,1.50,.42]],nod:.035});
  replay.flashlight.visible=true;
  stick(monday.grant,replay.flashlight,0,[.01,.08,.05]);
  replay.beam.position.set(-1.36+.15*Math.sin(u*9),1.43+.055*Math.cos(u*7),-1.42);
  replay.beam.intensity=12;
  monday.primary.item.visible=false;
}

function observationDesk(id,t,u) {
  baseDesk(desk,gear);
  pencil.visible=id===10;
  clipTag.visible=id===20;
  const exercise=id===5;
  const reveal=id===20;
  const switched=[17,19,20].includes(id);
  desk.beacon.set(false,exercise||switched);
  gear.green.visible=exercise||id===17;
  gear.toggle.rotation.z=switched?-.19:0;
  gear.instructions.visible=id===4||id===5;
  gear.client.visible=id===13||id===14;
  gear.report.visible=[15,16,19].includes(id);
  gear.hold.visible=id===22;
  desk.envelope.visible=id===22;
  desk.envelope.position.set(-1.18,1.12,.22);
  desk.neil.act(t,exercise&&u>.34?-1.35:-.92,exercise&&u>.34?-.75:.43,
    exercise&&u>.34?Math.PI:2.58,{height:exercise?1:.63,sit:!exercise,
    reach:exercise?[[-.27,1.45,.37],[.27,1.48,.37]]:id===1||id===9?[null,raised]:id===10?[null,glasses]:
      switched||id===2?[null,palm]:[],gaze:id===1?.23:-.15});
  if(id===10) stick(desk.neil,pencil,1,[.015,.12,.04]);
  if(id===15||id===16) hide(desk.neil);
  if(id===14) desk.grant.act(t,.87,-1.21,.19,{gaze:-.15,nod:.12});
  if(reveal||id===17) {
    flashback(t,u);
    corridorAction(t,u,id===17);
    recording.render(monday.world,stationView.pos,stationView.aim,stationView.lens);
    reliefScreen.render(hall.world,corridorView.pos,corridorView.aim,corridorView.lens);
    desk.primary.item.visible=false;
    desk.left.item.visible=desk.right.item.visible=true;
    setScreen(desk.left,reveal?recording.map:null);
    setScreen(desk.right,reliefScreen.map);
  } else {
    whiteRoom(id,t,u);
    roomScreen.render(room.world,roomView.pos,roomView.aim,roomView.lens);
    setScreen(desk.primary,roomScreen.map);
  }
}

function homeAction(id,t,u) {
  hide(kitchen.neil,kitchen.jo);
  kitchen.wishlist.visible=id===3;
  pay.visible=id===23;
  for(const [i,wrench] of wrenches.entries()) wrench.visible=id===12&&(i!==2||u<.46);
  kitchen.wrench.visible=id===23||(id===12&&u>.50);
  kitchen.wrench.position.set(-.79,.963,-.59);
  kitchen.wrench.rotation.set(0,0,0);
  kitchen.neil.act(t,-.96,-.18,id===12&&u<.55?Math.PI:.60,{gaze:.13,nod:.13});
  kitchen.jo.act(t,.06,-.48,-.55,{reach:[null,[.24,1.07,.32]],gaze:-.15});
  if(kitchen.wrench.visible) stick(kitchen.jo,kitchen.wrench,1,[.05,.055,.04]);
}

function draw({shot,t,progress:u}) {
  const id=shot.id;
  const worlds={desk,monday,room,hall,home:kitchen};
  if(shot.set==="desk") observationDesk(id,t,u);
  if(shot.set==="monday") flashback(t,u);
  if(shot.set==="room") whiteRoom(id,t,u);
  if(shot.set==="hall") corridorAction(t,u,id===18);
  if(shot.set==="home") homeAction(id,t,u);
  return {scene:worlds[shot.set].world,frame:shot,evidence:[shot.title]};
}

await mount({shots,draw,script:"./SCRIPT.md"});
