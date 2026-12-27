import { ease, mix, mount } from "../_silent-preview/player.js";
import { display, hide, stick, walk } from "../_silent-preview/stage.js";
import { bedroom, camPos, camTarget, entry, porch } from "./sets.js";

const old=porch(true);
const now=porch(false);
const bed=bedroom();
const hall=entry();
const video=display(640,360);
const live=display(640,360);
const degrees=58;
const rig=(title,set,pos,aim,lens,move,speakers)=>({title,set,pos,aim,lens,move,speakers});
const shots=[
  rig("02:06 at the front door, 02:07 in bed",bed,[1.31,1.72,2.07],[.12,1.33,-.25],34,[-.18,-.025,-.10]),
  rig("The man with the orange bag",old,camPos,camTarget,18.267,[0,0,0]),
  rig("The bag was already inside",bed,[1.10,1.59,.23],[2.30,.76,-.77],43,[.15,-.025,-.10]),
  rig("Mira spots the flowerpot",old,[-1.68,.79,1.42],[-.69,.46,.28],44,[.20,-.04,-.07],["mira"]),
  rig("The actual camera history",bed,[.66,1.63,1.02],[.26,1.33,.07],44,[.07,-.07,-.09]),
  rig("April at 18:14",bed,[.48,1.59,1.11],[.11,1.32,.06],44,[-.09,-.06,-.11]),
  rig("Matching the two copies",bed,[.72,1.64,1.43],[.38,1.32,.05],42,[-.12,-.05,-.09]),
  rig("A white stripe in the broken rim",old,[-1.94,.85,1.59],[-.65,.40,.26],41,[.22,-.09,-.17]),
  rig("The knock downstairs",hall,[1.62,1.57,1.21],[-.19,1.31,-1.23],39,[-.29,-.03,-.35]),
  rig("A real visitor on the porch",now,[2.29,1.81,1.89],[.22,1.32,.18],37,[-.24,-.06,-.12]),
  rig("The empty equipment case",now,[-1.62,1.63,1.78],[.31,1.18,.22],42,[.19,-.05,-.20],["worker","worker"]),
  rig("The original picture check",old,[1.81,1.64,2.07],[.11,1.33,.48],35,[-.30,.04,-.12]),
  rig("The message thread matches",hall,[.93,1.58,.63],[.31,1.29,-.38],46,[-.10,-.04,-.08]),
  rig("The repair ticket",hall,[.83,1.60,-.21],[1.74,1.53,-1.38],45,[.10,-.045,-.05]),
  rig("Mira calls the installer",hall,[-.49,1.65,1.78],[-.82,1.33,.26],39,[.29,-.04,-.11]),
  rig("No night call was booked",hall,[-.69,1.40,1.96],[-1.13,.88,.89],40,[-.24,.02,-.13]),
  rig("He asks them to trust the badge",now,[1.74,1.58,1.08],[.42,1.39,.08],57,[-.18,-.04,-.16]),
  rig("He looks at the same camera",now,camPos,camTarget,18.267,[0,0,0]),
  rig("The new event appears in history",hall,[.93,1.62,.71],[.31,1.29,-.38],43,[-.08,-.06,-.13]),
  rig("The bare ring on the step",old,[-1.64,.74,1.51],[-.68,.21,.27],45,[.14,-.08,-.16]),
  rig("The ordinary next morning",old,[2.59,1.69,2.64],[.03,1.34,.05],34,[.35,.03,.28]),
];
shots[1].steadiness=.20;
shots[3].proof=[.72];
shots[7].proof=[.31,.81];
shots[8].proof=[.25,.48,.64];
shots[17].steadiness=.20;
const hold=[.24,1.13,.35];
const observe=[-.25,1.21,.29];

function setHandset(mobile,mode,map) {
  mobile.item.visible=mode!==undefined;
  mobile.header.forEach((part,i)=>{part.visible=i===mode;});
  mobile.inset.visible=Boolean(map);
  mobile.button.visible=Boolean(map);
  if(mobile.inset.material.map!==map) {
    mobile.inset.material.map=map??null;
    mobile.inset.material.needsUpdate=true;
  }
}
function setPorch(stage,{shot,t,progress:u},feed=false) {
  const {id}=shot;
  const isOld=stage===old;
  hide(stage.owner,stage.visitor,stage.spouse);
  stage.pot.visible=isOld&&id<16;
  stage.caseLid.rotation.x=0;
  stage.stain.visible=!stage.pot.visible;
  stage.pot.rotation.set(0,0,0);
  stage.stain.position.set(-.76,.132,.21);
  stage.broken.visible=false;
  stage.fragment.visible=false;
  stage.groceries.visible=false;
  stage.emptyCase.visible=false;
  stage.porchLight.intensity=isOld?1:19;
  stage.lamp.material.emissive.setHex(isOld?0x2c1e1e:0x764638);
  if((feed&&isOld) || id===2 || id===4) {
    const offset=feed?u:ease(.05,.80,u);
    stage.owner.act(t,-.03,.78+mix(.25,-.10,offset),Math.PI+.13,{
      gaze:-.20,nod:mix(.19,-.08,ease(.20,.64,offset)),reach:[null,[.24,1.01,.24]],
      walk:offset*.35,
    });
    stage.groceries.visible=true;
    stick(stage.owner,stage.groceries,1,[.03,-.36,.06]);
    return ["April groceries","flowerpot with white rim"];
  }
  if(id===8 || id===20) {
    stage.pot.visible=id===8 && u<.52;
    stage.stain.visible=!stage.pot.visible;
    stage.pot.rotation.z=id===8 ? -.78*ease(.17,.48,u) : 0;
    stage.broken.visible=!stage.pot.visible;
    stage.fragment.visible=id===20 && u>.42;
    stage.owner.act(t,-1.24,-.05,.40,{bend:.26,nod:.25,reach:[null,[.24,.77,.32]]});
    return ["bare dirt ring","empty current step"];
  }
  if(id===12) {
    stage.visitor.act(t,.71,.14,-.48,{reach:[null,hold],gaze:-.32});
    stage.owner.act(t,-.29,.20,.76,{reach:[observe],gaze:.22});
    stage.groceries.visible=true;
    stage.groceries.position.set(-.42,.13,.61);
    return ["April technician and householder"];
  }
  if(id===21) {
    stage.owner.act(t,-.28,.28,.36,{reach:[null,[.29,mix(1.11,1.61,ease(.47,.78,u)),.32]]},{relief:.39});
    stage.spouse.act(t,.73,.26,-.57,{reach:[observe,[.25,mix(1.07,1.51,ease(.62,.95,u)),.32]]},{relief:.26});
    stage.groceries.visible=true;
    stage.groceries.position.set(.22,.13,-.02);
    return ["morning porch, no flowerpot"];
  }
  const departure=id>=18;
  if(departure) {
    const leaving=ease(.25,.94,u);
    const face=mix(Math.PI-.24,.11,ease(.33,.67,u));
    walk(stage.visitor,t,leaving,[.34,.32],[.68,2.38],face,{reach:[null,[.28,1.00,.25]],nod:-.02});
  } else {
    stage.visitor.act(t,.43,.29,id===11?-2.55:Math.PI-.23,{
      gaze:-.13,nod:.06,reach:[null,[.28,1.02,.26]],words:shot.speech?.worker,
    },{alarm:id===17?.28:0});
  }
  stage.emptyCase.visible=true;
  if(id===11) stage.caseLid.rotation.x=-.14*ease(.25,.65,u);
  stick(stage.visitor,stage.emptyCase,1,[.04,-.18,-.06]);
  return ["visitor's blue jacket","empty step"];
}
function sealedReplay(t,progress) {
  setPorch(old,{shot:{id:2},t,progress},true);
  video.render(old.world,camPos,camTarget,degrees);
}
function bedroomAction(state) {
  const {shot,t,progress:u}=state;
  const id=shot.id;
  hide(bed.owner,bed.spouse);
  setHandset(bed.phoneA);
  setHandset(bed.phoneB);
  bed.phoneA.item.position.set(.16,1.32,.06);
  bed.phoneA.item.rotation.set(-.10,.05,0);
  bed.phoneB.item.rotation.set(-.10,-.06,0);
  bed.rear.hinge.rotation.y=id===3?-.34:0;
  bed.owner.act(t,-.61,-.52,.28,{height:id===1?.65:.75,sit:id===1,
    bend:id===1?-.24+ease(.15,.85,u)*.18:.08,gaze:.21,nod:id===3?.22:.07,
  },{shock:id===1?.33:0});
  bed.spouse.act(t,.37,-.58,-.28,{height:id===1?.69:.84,sit:id===1,
    reach:[null,hold],gaze:-.22,nod:.11,
  },{alarm:id===1?.26:0});
  if(id===3) return ["empty orange bag in bedroom"];
  if(id===5) {
    setHandset(bed.phoneA,1);
    return ["no 02:06 event in camera history"];
  }
  if(id===1) stick(bed.spouse,bed.phoneA.item,1,[.046,.18,.056]);
  const sample=id===7?.53:u;
  sealedReplay(id===7?96:t,sample);
  setHandset(bed.phoneA,id===6?2:0,video.map);
  if(id===7) setHandset(bed.phoneB,2,video.map);
  return id===7?["matched bag and white-rimmed pot in both clips"]:id===6?["April 18:14 archive"]:["02:06 message, same person in bed"];
}
function entryAction(state) {
  const {shot,t,progress:u}=state;
  const id=shot.id;
  const s=hall;
  hide(s.owner,s.spouse,s.worker);
  setHandset(s.servicePhone);
  s.servicePhone.item.position.set(.53,1.18,-.48);
  s.servicePhone.item.rotation.set(-.13,.03,0);
  s.bucketBack.visible=false;
  s.brokenFrag.visible=false;
  s.door.hinge.rotation.y=id===9?
    -.022*(Math.sin(u*33)**14)*(1-ease(.51,.80,u)):0;
  s.owner.act(t,-.64,-.29,id===9?2.83:.44,{
    nod:.07,reach:id===9?[null,[.23,mix(.88,1.06,ease(.4,.88,u)),.36]]:[],
    gaze:id===9?.21:-.24,
  },{alarm:id===9?.38:0});
  s.spouse.act(t,-1.29,.54,id===9?2.58:.79,{
    gaze:id===9?.28:.31,reach:id===15?[null,hold]:[],nod:id===16?.14:.06,
  },{alarm:id===9?.25:0,relief:id===16?.21:0});
  if(id===13 || id===19) {
    s.owner.act(t,-.09,-.69,.27,{reach:[null,hold],gaze:.22,nod:.17});
    stick(s.owner,s.servicePhone.item,1,[.08,.136,.03]);
  }
  if(id===13) setHandset(s.servicePhone,5);
  if(id===15 || id===16) {
    setHandset(s.servicePhone,id===15?3:6);
    if(id===15) {
      s.spouse.act(t,-1.03,.16,.22,{reach:[null,[.22,1.15,.39]],nod:.15});
      stick(s.spouse,s.servicePhone.item,1,[.016,.14,.04]);
    } else {
      s.servicePhone.item.position.set(-1.29,.842,.881);
      s.servicePhone.item.rotation.set(.34,-.07,0);
    }
  }
  if(id===19) {
    setPorch(now,{shot:{id:18},t,progress:u},true);
    live.render(now.world,camPos,camTarget,degrees);
    setHandset(s.servicePhone,4,live.map);
  }
  return id===9?["closed door reacts to real knock"]:id===14?["job 031 complete"]:id===19?["live event with a bare step"]:[];
}
function draw(state) {
  const {shot}=state;
  let evidence;
  if(shot.set===bed) evidence=bedroomAction(state);
  else if(shot.set===hall) evidence=entryAction(state);
  else evidence=setPorch(shot.set,state);
  return {scene:shot.set.world,frame:shot,evidence};
}

const expanded = [
  { ...shots[0], beat: 1 },
  { ...shots[1], beat: 2 },
  { ...shots[2], beat: 3 },
  { ...shots[2], beat: 3, "title":"Dry mat under the front door","pos":[0.02,0.95,1.44],"aim":[-0.45,0.11,-1.07],"lens":40,"move":[-0.18,-0.08,-0.13], insert: true, speakers: [], proof: undefined },
  { ...shots[3], beat: 4 },
  { ...shots[4], beat: 5 },
  { ...shots[4], beat: 5, "title":"Open the camera app separately","pos":[1.03,1.68,0.99],"aim":[0.26,1.28,0.05],"lens":43,"move":[-0.11,-0.04,-0.09], insert: true, speakers: [], proof: undefined },
  { ...shots[5], beat: 6 },
  { ...shots[6], beat: 7 },
  { ...shots[7], beat: 8 },
  { ...shots[8], beat: 9 },
  { ...shots[8], beat: 9, "title":"Pause by the porch switch","pos":[1.08,1.6,1.63],"aim":[-0.45,1.34,-1.22],"lens":42,"move":[-0.16,-0.03,-0.24], insert: true, speakers: [], proof: undefined },
  { ...shots[9], beat: 10 },
  { ...shots[10], beat: 11 },
  { ...shots[10], beat: 11, "title":"He knows about the clip","pos":[0.61,1.77,1.64],"aim":[0.43,1.36,0.14],"lens":43,"move":[-0.18,-0.05,-0.18], insert: true, speakers: [], proof: undefined },
  { ...shots[11], beat: 12 },
  { ...shots[12], beat: 13 },
  { ...shots[13], beat: 14 },
  { ...shots[13], beat: 14, "title":"Closed cupboard beside the ticket","pos":[1.07,1.31,0.01],"aim":[1.73,1.19,-1.32],"lens":43,"move":[0.15,-0.035,-0.11], insert: true, speakers: [], proof: undefined },
  { ...shots[14], beat: 15 },
  { ...shots[15], beat: 16 },
  { ...shots[15], beat: 16, "title":"Dispatcher stays on the line","pos":[-0.91,1.36,1.19],"aim":[-1.29,0.88,0.88],"lens":49,"move":[0.07,-0.04,-0.1], insert: true, speakers: [], proof: undefined },
  { ...shots[16], beat: 17 },
  { ...shots[16], beat: 17, "title":"Alex stops at the porch window","pos":[1.45,1.44,1.29],"aim":[0.44,1.37,0.17],"lens":43,"move":[-0.15,0.04,-0.1], insert: true, speakers: [], proof: undefined },
  { ...shots[17], beat: 18 },
  { ...shots[18], beat: 19 },
  { ...shots[18], beat: 19, "title":"Keep both kinds of evidence","pos":[0.42,1.78,1.11],"aim":[0.29,1.3,-0.39],"lens":47,"move":[-0.08,-0.09,-0.12], insert: true, speakers: [], proof: undefined },
  { ...shots[19], beat: 20 },
  { ...shots[20], beat: 21 },
];

await mount({
  shots: expanded,
  script: "./SCRIPT.md",
  draw(state) {
    const view = { ...state, shot: { ...state.shot, id: state.shot.beat } };
    const result = draw(view);
    if (state.shot.title.startsWith("Dry mat")) {
      return draw({ ...view, shot: { ...view.shot, id: 9, set: hall, proof: undefined }, progress: 1 });
    }
    if (state.shot.title === "Pause by the porch switch") {
      hall.door.hinge.rotation.y = 0;
    }
    if (state.shot.beat === 20) {
      old.broken.visible = false;
      old.fragment.visible = false;
    }
    return result;
  },
});
