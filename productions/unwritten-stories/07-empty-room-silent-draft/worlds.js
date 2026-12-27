import { ease, mix, mount } from "../_silent-preview/player.js";
import { cup, display, hide, stick, walk } from "../_silent-preview/stage.js";
import { corridor, corridorView, emptyRoom, home, roomView, station } from "./sets.js";

const desk=station();
const recordedDesk=station();
const room=emptyRoom();
const hall=corridor();
const workshop=home();
const observation=display(560,350);
const deskRecording=display(560,350);
const corridorRecording=display(560,350);
const coffees=[
  cup(desk.world,0xe6d0b6,.18,.905,-.12),
  cup(desk.world,0x9e6f60,-.65,.905,.08),
];
const stationRecordPos=[1.72,2.44,1.36];
const stationRecordAim=[.01,1.35,-.67];
const frame=(title,set,pos,aim,lens,move,speakers)=>({title,set,pos,aim,lens,move,speakers});
const shots=[
  frame("The empty room waves back",desk,[.19,1.68,1.93],[-.39,1.44,-.37],34,[-.075,.01,-.12]),
  frame("She moves the chair",room,[2.22,1.67,1.24],[.40,1.00,-.70],36,[-.23,-.055,-.10]),
  frame("Grant brings two coffees",desk,[1.54,1.61,1.10],[.18,1.33,-.67],40,[-.18,-.04,-.19],["grant"]),
  frame("The amber lamp",desk,[-1.67,1.77,.98],[-1.29,1.80,-1.42],33,[.18,.06,-.19]),
  frame("Relief button at the far end",hall,[-3.48,1.82,2.62],[.42,1.33,-.66],27,[.48,.05,-.23]),
  frame("Five nights initialed",desk,[-.17,1.70,1.13],[-.74,1.10,.06],42,[.11,-.12,-.11]),
  frame("Jo's tool kit",workshop,[-1.61,1.73,.97],[-.56,1.24,-.50],42,[.22,-.06,-.14]),
  frame("A hand still on the chair",desk,[-1.68,1.57,1.37],[-.50,1.35,-.26],43,[.16,.02,-.13]),
  frame("Face the wall",desk,[1.25,1.67,.62],[.86,1.50,-1.31],47,[-.08,.01,-.12],["grant"]),
  frame("Twenty seconds",desk,[-2.12,1.58,.51],[-1.34,1.41,-1.47],39,[.18,-.02,-.12]),
  frame("The chair is closer",room,roomView.pos,roomView.aim,25,[.04,-.035,-.06]),
  frame("Grant marked the room empty",desk,[-.72,1.60,.91],[-.58,1.12,.10],48,[.09,-.10,-.12]),
  frame("The bonus on the desk",desk,[-1.76,1.61,1.03],[-1.14,1.11,.09],46,[.14,-.12,-.09]),
  frame("Check both cameras",desk,[1.31,1.80,.88],[.21,1.53,-.88],39,[-.20,.03,-.24],["neil"]),
  frame("One moment on both cameras",desk,[-.58,1.72,1.76],[-.54,1.38,-.43],36,[.12,-.08,-.12]),
  frame("Grant stays in the doorway",desk,[-1.46,1.61,1.10],[-.88,1.36,-.43],42,[.14,-.06,-.12]),
  frame("A different hand at the button",hall,[4.28,1.65,.61],[3.25,1.45,-.91],49,[-.15,-.08,-.10]),
  frame("Site Safety",hall,[2.73,1.68,1.38],[2.90,1.33,-.31],43,[-.22,.01,-.17]),
  frame("The inspector explains",desk,[2.54,1.70,.47],[.61,1.44,-.84],43,[-.21,.01,-.17],["inspector","inspector"]),
  frame("She asks for the earlier clips",desk,[-1.79,1.69,-.18],[.32,1.40,-.84],39,[.11,-.06,-.12]),
  frame("Neil writes what he saw",desk,[-.67,1.72,1.58],[-.53,1.16,.10],41,[.14,-.09,-.14]),
  frame("Grant takes back the envelope",desk,[1.41,1.58,.87],[.43,1.25,-.60],41,[-.18,-.05,-.14]),
  frame("The old wrench",workshop,[-.94,1.56,.91],[-.71,1.10,-.57],44,[.18,-.065,-.13]),
  frame("Jo fixes the bike",workshop,[2.86,1.12,1.06],[1.72,.65,-.23],40,[-.32,.08,-.18]),
];
shots[0].proof=[.31,.61];
shots[14].proof=[.33,.79];
shots[16].proof=[.38,.69];
const palm=[.24,1.09,.32];
const reach=[.26,1.22,.35];
const paperFront=[.23,1.17,.39];
const raise=[-.29,1.73,.28];

function setScreen(monitor,map) {
  monitor.screen.material.color.setHex(map?0xffffff:0x283844);
  if(monitor.screen.material.map!==map) {
    monitor.screen.material.map=map??null;
    monitor.screen.material.needsUpdate=true;
  }
}

function emptyAction(t,u,kind) {
  room.lady.root.visible=kind===1 || kind===2;
  const moved=kind===3?1:kind===2?ease(.12,.75,u):0;
  room.furniture.position.set(.39+moved*.29,0,-.96+moved*.68);
  room.furniture.rotation.y=.36*moved;
  if(kind===1) {
    const raised=ease(.05,.26,u)-ease(.74,.97,u);
    room.lady.act(t,.44,-.52,.49,{
      reach:[null,[.29+.04*Math.sin(t*7),1.06+.66*raised,.30]],
      gaze:.23,nod:.04,
    },{relief:.14});
  } else if(kind===2) {
    const sit=ease(.55,.94,u);
    room.lady.act(t,.19+moved*.37,-.64+moved*.33,.29,{
      height:mix(.88,.61,sit),sit:sit>.57,
      reach:[null,[.28,1.02-.17*sit,.35]],nod:.13,
    });
  }
}

function corridorAction(t,u,reveal=false,establish=false,press=true) {
  const end=3.25;
  hall.lady.root.visible=!establish;
  hall.badge.visible=reveal;
  const pressed=press&&u>=.54&&u<.75;
  hall.status.set(pressed||u>=.75,press);
  hall.beacon.set(u>=.54);
  hall.button.position.z=pressed?-.354:-.326;
  hall.button.material.color.setHex(pressed?0x83cc9a:0xbd7566);
  if(!establish) {
    hall.lady.act(t,reveal?mix(3.18,2.57,ease(.10,.87,u)):3.26,
      reveal?mix(-.37,-.02,ease(.10,.87,u)):-.36,reveal?-.53:Math.PI+.14,{
        nod:reveal?.02:.14,gaze:.17,
        reach:reveal?[]:[[-.060,pressed?1.43:1.35,pressed?.58:.37],null],
      });
    // When facing the wall, the left hand aligns with the fixed plate.
    if(!reveal) hall.lady.root.position.x=end+.04;
  }
}

function recordStation(t,u) {
  const s=recordedDesk;
  hide(s.neil,s.grant,s.inspector);
  s.beacon.set(u>=.54);
  s.primary.item.visible=true;
  setScreen(s.primary,null);
  s.left.item.visible=s.right.item.visible=false;
  s.log.visible=s.unsigned.visible=s.signed.visible=s.envelope.visible=false;
  s.guardChair.rotation.y=3.36;
  s.neil.act(t,-.96,.39,3.36,{height:.61,sit:true,nod:.04});
  s.grant.act(t,.91,-1.37,.13,{reach:[observeFolder],gaze:-.22});
  stick(s.grant,s.folder,0,[.08,.045,.10]);
  s.folder.rotation.set(-.12,-.06,-.14);
}
const observeFolder=[-.25,1.14,.26];

function setMainDesk(state) {
  const {shot,t,progress:u}=state;
  const id=shot.id,s=desk;
  hide(s.neil,s.grant,s.inspector);
  s.log.visible=id===6 || id===20;
  s.unsigned.visible=id===12 || id===13 || id===21;
  s.signed.visible=id===21 || id===22;
  s.envelope.visible=id===13 || id===22;
  s.envelope.position.set(-1.23,1.082,.026);
  s.envelope.rotation.set(0,0,0);
  s.signed.position.set(-.59,1.12,.075);
  s.signed.rotation.set(0,0,0);
  s.folder.visible=[3,9,13,14,15,16,19,20,21,22].includes(id);
  s.credential.visible=id>=19;
  s.direction.visible=id!==1;
  s.primary.item.visible=id<14 || id>16;
  s.left.item.visible=id===15 || id===16;
  s.right.item.visible=id===15;
  s.left.item.position.set(id===16?-.88:-1.08,1.35,-.43);
  s.right.item.position.set(.036,1.35,-.43);
  s.guardChair.rotation.y=id===10?mix(2.40,3.36,ease(.04,.52,u)):2.41;
  s.beacon.set(id>=11 || id===10&&u>.86,!([1,2,3,6,7].includes(id)));
  coffees.forEach((cup,index)=>{
    cup.visible=id===3;
    cup.position.set(index===0?.18:-.65,.905,index===0?-.12:.08);
  });
  const wave=ease(.03,.21,u)-ease(.79,.99,u);
  s.neil.act(t,id===15||id===16?-1.89:-.92,.43,s.guardChair.rotation.y,{
    height:.62,sit:true,gaze:id===1?.23:-.14,
    reach:id===1?[[raise[0]+.04*Math.sin(t*8),1.03+.70*wave,.23],null]:
      [8,13,14,21].includes(id)?[null,paperFront]:[],
    words:shot.speech.neil,
  },{shock:id===1?.49:0,alarm:id===8?.31:0});
  if(id===16) s.neil.root.visible=false;
  if(id!==1 && id!==4 && id!==6 && id!==10 && id!==12) {
    s.grant.act(t,.91,-1.25,.18,{reach:[observeFolder],gaze:-.22,words:shot.speech.grant});
    stick(s.grant,s.folder,0,[.13,.06,.10]);
    s.folder.rotation.set(-.10,.14,-.12);
  }
  if(id===3 && u<.62) stick(s.grant,coffees[0],0,[.07,-.02,.13]);
  if(id===13) s.envelope.rotation.set(-.46,.07,-.04);
  if(id===22) {
    stick(s.grant,s.envelope,0,[.10,.072,.136]);
    s.envelope.rotation.set(-.39,.11,.09);
    s.envelope.visible=u<.77;
  }
  if(id===21) {
    s.unsigned.position.set(-.98,1.12,.036);
    s.unsigned.rotation.set(-.23,.30,-.06);
    s.signed.position.set(-.46,1.10,.15);
    s.signed.rotation.set(-.32,-.13,.06);
    s.signed.visible=u>.25;
  } else {
    s.unsigned.position.set(-.59,1.12,.075);
    s.unsigned.rotation.set(-.22,.05,0);
  }
  if(id>=19) {
    s.inspector.act(t,.32,-.83,-.19,{reach:id===22?[observeFolder,palm]:[null,reach],
      words:shot.speech.inspector,gaze:-.22,nod:.05});
  }
  if(id===15 || id===16) {
    const progress=id===16?.65:u;
    recordStation(t,progress);
    corridorAction(t,progress,false,false,true);
    deskRecording.render(recordedDesk.world,stationRecordPos,stationRecordAim,42);
    corridorRecording.render(hall.world,corridorView.pos,corridorView.aim,corridorView.lens);
    setScreen(s.left,deskRecording.map);
    setScreen(s.right,corridorRecording.map);
    return id===15?["matching lamp change in both cameras"]:["Grant and folder stay in doorway"];
  }
  if(s.primary.item.visible) {
    emptyAction(t,u,id===1||id===3||id===8?1:id>=10?3:0);
    observation.render(room.world,roomView.pos,roomView.aim,roomView.lens);
    setScreen(s.primary,observation.map);
  }
  return id===1?["matching raised hands"]:id===12?["Grant marked empty"]:id===21?["signed dissent"]:id===22?["bonus withdrawn"]:[];
}

function workshopAction({shot,t,progress:u}) {
  const id=shot.id,s=workshop;
  hide(s.neil,s.jo);
  s.wishlist.visible=id===7;
  s.wrench.visible=id!==7;
  s.wrench.rotation.set(0,0,0);
  s.wrench.position.set(-.79,.963,-.59);
  if(id===7) {
    s.jo.act(t,-1.07,-.51,.43,{reach:[null,reach],nod:.16,gaze:.20});
    s.neil.act(t,.29,-.30,-.49,{gaze:-.22});
    return ["Jo's tool kit"];
  }
  if(id===23) {
    s.neil.act(t,-.98,-.56,.43,{reach:[null,reach],nod:.12});
    s.jo.act(t,.03,-.31,-.92,{gaze:-.22,nod:.14});
    stick(s.neil,s.wrench,1,[.09,.036,.07]);
    s.wrench.rotation.set(-.22,.10,.15);
    return ["green-handled old wrench"];
  }
  s.neil.act(t,-.88,-.51,.51,{gaze:.22});
  s.jo.act(t,1.43,.24,Math.PI+.06,{height:.62,kneel:true,bend:.24,nod:.21,reach:[[-.22,.49,.43],null]},{relief:.31});
  const turn=mix(-.22,.48,ease(.20,.68,u));
  s.wrench.position.set(1.81-.223*Math.cos(turn),.45-.223*Math.sin(turn),-.224);
  s.wrench.rotation.set(0,0,turn);
  if(u>.75) stick(s.jo,s.wrench,0,[.09,.02,.045]);
  return ["wrench turns the bike nut"];
}

function draw(state) {
  const {shot,t,progress}=state;
  let evidence=[];
  if(shot.set===desk) evidence=setMainDesk(state);
  if(shot.set===room) {
    emptyAction(t,progress,shot.id===2?2:3);
    evidence=["chair displaced from its marks"];
  }
  if(shot.set===hall) {
    corridorAction(t,shot.id===17?.37+.32*progress:progress,shot.id===18,shot.id===5,shot.id!==5);
    evidence=shot.id===5?["fixed button and three corridor doors"]:shot.id===17?["button press"]:["Site Safety identification"];
  }
  if(shot.set===workshop) evidence=workshopAction(state);
  return {scene:shot.set.world,frame:shot,evidence};
}
await mount({shots,draw});
