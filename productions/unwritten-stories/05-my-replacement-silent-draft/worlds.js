import { ease, mix, mount } from "../_silent-preview/player.js";
import { display, hide, sign, stick, walk } from "../_silent-preview/stage.js";
import { cctvPos, cctvAim, corridorSet, lobby, serviceDesk } from "./sets.js";

const front=lobby();
const hall=corridorSet();
const service=serviceDesk();
const surveillance=display(640,360);
const monitorUV=service.screen.geometry.getAttribute("uv");
const monitorUVRest=monitorUV.array.slice();
const replayLabel=sign(service.monitor,["CAM 02  •  RECONSTRUCTION"],{
  x:0,y:-.336,z:.047,w:1.18,h:.105,bg:"#172830",fg:"#d8eddf",font:61,
});
const lobbyFrame=(title,pos,aim,lens,move)=>({title,set:front,pos,aim,lens,move});
const hallFrame=(title,pos,aim,lens,move)=>({title,set:hall,pos,aim,lens,move});
const serviceFrame=(title,pos,aim,lens,move)=>({title,set:service,pos,aim,lens,move});
const shots=[
  lobbyFrame("Who are you training?",[2.49,1.72,2.72],[.07,1.33,-.38],37,[-.26,-.02,-.16]),
  lobbyFrame("Assignment canceled",[-1.62,1.51,1.55],[-.78,1.35,.56],44,[.12,-.06,-.13]),
  lobbyFrame("Daniel pockets the staff photo",[2.12,1.68,-.51],[.98,1.47,-1.88],35,[-.23,.03,-.16]),
  lobbyFrame("Rose in two photographs",[.39,1.52,1.58],[.04,1.27,.36],39,[-.09,-.05,-.13]),
  lobbyFrame("My sister",[-1.06,1.52,.85],[-.09,1.49,-.39],57,[.11,0,-.04]),
  lobbyFrame("June decides to listen",[-1.65,1.59,1.55],[-.98,1.42,-.31],55,[.09,-.03,-.15]),
  lobbyFrame("The real assignment",[.02,1.52,1.34],[.18,1.26,.32],43,[.10,-.055,-.07]),
  lobbyFrame("He asked for the shift",[2.10,1.72,1.28],[.02,1.36,-.22],43,[-.19,.039,-.15]),
  serviceFrame("Daniel's cropped copy",[-.83,1.61,.96],[-.39,1.25,.13],49,[.10,-.10,-.07]),
  serviceFrame("The original surveillance",[.81,1.79,1.24],[.18,1.52,-.44],37,[-.23,-.065,-.15]),
  hallFrame("The yellow streak",cctvPos,cctvAim,26,[0,0,0]),
  hallFrame("Two different doors",[.58,1.62,3.09],[.03,1.48,-1.40],25,[.34,0,-.45]),
  hallFrame("June takes the cart",[-1.53,1.62,.84],[.31,1.12,-1.24],37,[.19,.012,-.22]),
  hallFrame("Cart crosses the mirror",cctvPos,cctvAim,26,[0,0,0]),
  serviceFrame("The yellow cloth test",[-.15,1.56,1.16],[.18,1.49,-.46],42,[.06,.03,-.15]),
  serviceFrame("June remembers Connie",[-1.72,1.52,.36],[-.95,1.40,-.58],45,[.13,.05,-.12]),
  serviceFrame("Connie produces the scarf",[1.99,1.47,1.32],[.90,1.20,.02],49,[-.18,-.05,-.20]),
  serviceFrame("A room with a closed door",[1.67,1.65,.58],[1.11,1.40,-.60],52,[-.11,-.02,-.12]),
  hallFrame("The lobby route",[-2.74,1.67,.87],[-.35,1.36,-.84],29,[.35,-.07,-.10]),
  serviceFrame("The cropped clip's sender",[-.55,1.62,1.17],[-.32,1.29,.12],39,[.10,-.07,-.10]),
  serviceFrame("Rose controls the call",[2.35,1.58,.17],[.92,1.37,-.49],41,[-.21,.01,-.17]),
  serviceFrame("Daniel looks again",[1.72,1.59,.90],[1.02,1.37,-.27],46,[-.17,-.025,-.11]),
  serviceFrame("He leaves his number",[.88,1.47,.87],[.40,1.25,.18],49,[-.16,-.06,-.12]),
  lobbyFrame("He returns the badge",[1.39,1.61,1.48],[.34,1.24,.40],46,[-.15,-.04,-.15]),
  lobbyFrame("The staff photo is back",[-.62,1.75,-.12],[.85,1.71,-1.95],41,[.17,.04,-.14]),
  hallFrame("Only the room in the mirror",[.74,1.67,2.83],[.19,1.32,-1.31],30,[.18,.05,-.45]),
];
shots[0].speakers=["boss"];
shots[1].speakers=["june"];
shots[3].speakers=["june"];
shots[4].speakers=["daniel","daniel"];
shots[17].speakers=["connie","connie"];
shots[22].speakers=["daniel"];
shots[10].steadiness=.18;
shots[13].steadiness=.18;
const show=[.25,1.20,.32];
const rest=[-.24,1.08,.31];

function frontAction({shot,progress:u,t}) {
  const s=front, id=shot.id, speech=shot.speech;
  hide(s.june,s.daniel,s.boss);
  s.staffPhoto.visible=[1,3,4,25].includes(id);
  s.staffPhoto.position.set(1.09,1.82,-2.13);
  s.staffPhoto.rotation.set(0,0,0);
  s.staffPhoto.scale.setScalar(1);
  s.grad.visible=id===4 || id===5;
  s.grad.position.set(.21,1.29,.32);
  s.grad.rotation.set(-.24,.07,.03);
  s.tablet.visible=id===2;
  s.tablet.rotation.set(-.20,-.19,0);
  s.paper.visible=id===7 || id===8;
  s.paper.rotation.set(-.31,0,0);
  s.badge.visible=id===24;
  s.badge.rotation.x=-.9;
  s.handset.visible=id===1;
  s.exit.hinge.rotation.y=0;
  s.seat.position.set(-.33,0,-.77);
  if(id===1) {
    s.june.act(t,-.99,-.69,.83,{gaze:.42},{alarm:.36});
    s.daniel.act(t,-.22,-.80,.16,{height:.65,sit:true,reach:[null,[.23,1.20,.18]]});
    stick(s.daniel,s.handset,1,[0,.026,.032]);
    s.handset.rotation.z=1.25;
    s.boss.act(t,1.28,.74,-1.63,{reach:[null,[.30,1.42,.40]],gaze:.17,words:speech.boss},{alarm:.28});
    return ["manager points at trainee"];
  }
  if(id===2) {
    s.boss.act(t,-.53,.34,.43,{reach:[null,show]});
    s.june.act(t,-1.31,.12,-.58,{nod:.22,gaze:.32,words:speech.june});
    return ["A-184 canceled"];
  }
  if(id===3) {
    const take=ease(.19,.61,u);
    s.daniel.act(t,1.08,-1.58,Math.PI-.15,{
      reach:[null,[.26,mix(1.47,1.03,take),.40]],
      bend:.12,gaze:-.28,nod:.08,
    });
    if(u>.19) {
      stick(s.daniel,s.staffPhoto,1,[.11,.17,.015]);
      s.staffPhoto.rotation.z=-take*.18;
      s.staffPhoto.scale.setScalar(mix(1,.70,take));
      s.staffPhoto.visible=u<.86;
    } else s.staffPhoto.scale.setScalar(1);
    return ["staff photo removal"];
  }
  s.staffPhoto.scale.setScalar(1);
  if(id===4) {
    s.staffPhoto.position.set(-.36,1.34,.29);
    s.staffPhoto.rotation.set(-.22,.08,-.04);
    s.staffPhoto.scale.setScalar(.87);
    s.grad.position.x=mix(.45,.29,ease(.05,.52,u));
    s.june.act(t,-.79,-.46,.37,{words:speech.june,gaze:.29});
    s.daniel.act(t,.43,-.28,0,{reach:[null,[.22,1.12,.43]],nod:.19});
    return ["staff photo","graduation photo"];
  }
  if(id===25) {
    s.june.act(t,.77,-1.48,2.43,{reach:[null,[.25,1.48,.35]],gaze:.20});
    s.staffPhoto.position.z=mix(-1.93,-2.13,ease(.1,.7,u));
    s.daniel.act(t,-.66,-.66,.63,{nod:.10,gaze:.06});
    return ["staff photo restored","empty chair"];
  }
  s.june.act(t,-.87,-.28,.35,{gaze:id===6?.41:.15,nod:id===6?.18:.04});
  s.daniel.act(t,.08,-.60,id===5?-.40:.10,{gaze:-.25,
    words:speech.daniel,reach:(id===7||id===8)?[rest,show]:id===24?[null,[.24,1.13,.45]]:[],
  },{shock:id===5?.08:0,relief:id===24?.32:0});
  if(id===24) s.boss.act(t,1.02,.42,-.84,{reach:[rest],nod:.14});
  return id===7?["A-184 genuine confirmation"]:id===24?["returned badge"]:[];
}

function corridorAction(id,t,u) {
  const s=hall;
  const test=id===15;
  const archive=id===10 || id===11;
  const route=archive||id===14||test;
  hide(s.june,s.daniel,s.connie,s.rose);
  const roll=ease(0,.74,u);
  s.cloth.visible=archive||test;
  s.street.hinge.rotation.y=id===26?1.35*(ease(.25,.56,u)-ease(.70,.98,u)):archive?mix(.9,0,ease(.17,.76,u)):0;
  s.luggage.hinge.rotation.y=id===19?ease(.1,.46,u)*.75:0;
  s.cart.position.set(route?mix(-.60,1.39,roll):id===26?1.38:-.64,0,-.61);
  s.cart.rotation.y=route?Math.PI/2:id===26?Math.PI/2:.73;
  if(id===13) {
    s.june.act(t,-1.16,-.61,Math.PI/2,{reach:[[-.18,1.29,.23],[.18,1.29,.23]]});
    s.daniel.act(t,1.77,1.79,-2.51,{nod:.14,gaze:-.19});
  } else if(id===12) {
    s.june.act(t,-.48,1.18,-2.52,{reach:[null,[.22,1.36,.35]],gaze:.22});
    s.daniel.act(t,.45,1.38,-2.72,{gaze:-.35});
    s.cart.position.z=-1.12;
  } else if(id===14 || test) {
    if(test&&u<.24) {
      s.daniel.act(t,-2.05,-.44,-2.45,{reach:[null,[.20,1.05,.42]]});
    }
    walk(s.june,t,Math.min(1,u/.74),[-1.12,-.61],[.87,-.61],Math.PI/2,{reach:[[-.18,1.29,.23],[.18,1.29,.23]]});
  } else if(id===19) {
    s.cloth.visible=false;
    walk(s.connie,t,u,[-1.56,-.51],[.66,1.08],.96);
    walk(s.rose,t,ease(.15,1,u),[-2.09,-.85],[.09,.77],.96);
  } else if(id===26) {
    walk(s.daniel,t,ease(0,.68,u),[.19,.82],[2.13,-2.0],2.52);
    s.daniel.root.visible=u<.73;
  }
  return route?["cart in front of mirror",s.cloth.visible?"yellow cloth in reflected luggage doorway":"no yellow cloth"]:[];
}

function screenAction({shot,progress:u,t}) {
  const s=service, id=shot.id, speech=shot.speech;
  hide(s.june,s.daniel,s.connie);
  s.scarf.visible=id>=17 && id<=18 || id===21 || id===22 || id===23;
  s.scarf.position.set(.81,1.014,.08);
  s.card.visible=id===22;
  s.reply.visible=id===23;
  s.card.rotation.x=-.24;
  s.reply.rotation.x=-.29;
  s.device.visible=[9,20].includes(id);
  s.device.rotation.set(-.28,.11,.04);
  const test=id===15;
  replayLabel.visible=test;
  s.tag.visible=!test;
  const live=id===10 || test || id===17;
  if(live || s.device.visible) {
    corridorAction(test?15:10,t,id===17 || s.device.visible ? .57 : u);
    surveillance.render(hall.world,cctvPos,cctvAim,42.56);
  }
  s.crop.material.map=surveillance.map;
  s.crop.material.needsUpdate=true;
  s.screen.material.map=live?surveillance.map:null;
  s.screen.material.color.setHex(live?0xffffff:0x2e434c);
  s.screen.material.needsUpdate=true;
  const zoom=test ? ease(.18,.76,u) : 0;
  for(let i=0;i<monitorUV.count;i++) {
    monitorUV.setXY(i,mix(monitorUVRest[i*2],.58+(monitorUVRest[i*2]-.5)*.55,zoom),
      mix(monitorUVRest[i*2+1],.55+(monitorUVRest[i*2+1]-.5)*.55,zoom));
  }
  monitorUV.needsUpdate=true;
  s.june.act(t,-.95,-.58,.43,{gaze:.25,nod:id===16?.21:.03,reach:id===16?[null,show]:[]});
  s.daniel.act(t,id===22?.89:.35,id===22?-.29:-.62,.28,{gaze:id>=20?.32:-.22,nod:id===22?.23:.06,
    words:speech.daniel,reach:[9,20,22,23].includes(id)?[rest,show]:[],
  },{alarm:id===20?.23:0,relief:id===23?.22:0});
  if(id>=17 && id!==19) {
    s.connie.act(t,1.12,-.54,-.35,{gaze:-.29,nod:.09,words:speech.connie,reach:id===17?[null,show]:[]});
    if(id===17&&u<.54) stick(s.connie,s.scarf,1,[.15,.01,.08]);
  }
  if(id===20) s.device.position.x=mix(-.43,.47,ease(.15,.78,u));
  else s.device.position.x=-.38;
  if(id===22) stick(s.daniel,s.card,1,[.13,.09,.045]);
  if(id===23) s.reply.position.x=mix(.32,.62,ease(.43,.76,u));
  return id===15?["yellow cloth matches the archive streak"]:id===17?["Connie's yellow scarf"]:id===23?["Rose controls contact"]:[];
}
function draw(state) {
  const {shot,t,progress}=state;
  let evidence;
  if(shot.set===front) evidence=frontAction(state);
  if(shot.set===hall) evidence=corridorAction(shot.id,t,progress);
  if(shot.set===service) evidence=screenAction(state);
  return {scene:shot.set.world,frame:shot,evidence};
}

await mount({shots,draw});
