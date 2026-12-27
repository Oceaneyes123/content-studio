import { ease, mix, mount } from "../_silent-preview/player.js";
import { hide, stick, walk } from "../_silent-preview/stage.js";
import { rental, shiftStop } from "./sets.js";

const room=rental();
const warehouse=shiftStop();
const shot=(title,pos,aim,lens,move,speakers)=>({title,pos,aim,lens,move,speakers});
const shots=[
  shot("A stranger at breakfast",[-1.84,1.69,1.83],[-.02,1.28,-.30],34,[.13,.04,-.14],["tomas"]),
  shot("Both keys open Unit Three",[-2.36,1.18,-2.19],[-1.36,1.02,-1.61],39,[.05,.03,.09]),
  shot("The same blue cap",[-1.55,1.46,-3.16],[-1.59,1.18,-2.16],52,[.08,-.07,.06],["tomas"]),
  {...shot("The first canceled shift",[-2.22,1.61,.23],[-.75,1.57,-1.78],42,[.20,.06,-.08]),warehouse:true},
  shot("Tomas has a receipt",[1.23,1.66,1.40],[1.05,1.36,-.12],45,[-.12,-.08,-.11]),
  shot("Two payments for Unit Three",[.70,1.62,1.70],[.68,1.14,.24],40,[-.07,-.03,-.08]),
  shot("Daytime hours",[2.09,1.68,1.34],[.94,1.40,-.64],47,[-.27,-.04,-.16]),
  shot("A laptop behind one door",[3.10,1.51,.37],[2.15,.60,-1.00],47,[-.17,-.10,-.17]),
  shot("The folded towel",[-.54,1.51,-.37],[.46,1.16,-1.18],46,[.22,-.025,-.10]),
  shot("They keep both receipts",[1.60,2.43,.99],[.67,1.00,.19],40,[-.18,-.16,-.10]),
  shot("The application gave away his hours",[.63,1.64,1.14],[.54,1.19,.26],43,[.08,-.09,-.08]),
  shot("Colin says he is coming",[-.78,1.65,1.37],[.36,1.32,.22],39,[.21,-.05,-.19]),
  shot("The spare key from outside",[-2.34,1.23,-2.20],[-1.33,1.035,-1.64],37,[.08,.02,.11]),
  shot("Colin asks for a signature",[-1.73,1.57,-3.68],[-1.48,1.26,-2.72],36,[.08,-.06,.09]),
  shot("Two agreements on the landing",[-1.72,1.85,-3.75],[-1.68,1.19,-2.43],43,[-.19,-.10,.12]),
  shot("The refund is put in writing",[.63,1.58,-3.64],[-.47,1.25,-2.44],42,[-.22,-.045,.11]),
  shot("Tomas empties his cupboard",[2.61,1.62,.53],[2.02,.96,-.60],45,[-.20,-.04,-.10]),
  shot("Would you like your toast?",[-.95,1.67,2.09],[.26,1.38,-.16],40,[.18,-.04,-.13],["eli","tomas"]),
  shot("The guest waits",[1.90,1.61,1.14],[.62,1.29,-.02],44,[-.30,-.06,-.10]),
  shot("Toast by the window",[2.65,1.51,1.31],[.79,1.23,-.50],37,[.17,.02,.15]),
];
shots[1].proof=[.14,.32,.65,.78];
shots[7].proof=[.84];
const guestReach=[.28,1.08,.30];
const documentReach=[.24,1.19,.30];
const leftReach=[-.22,1.17,.32];
const knobX=-1.32;
const keyZ=-1.68;

function reset() {
  const s=room;
  hide(s.eli,s.tomas,s.colin);
  s.door.hinge.rotation.y=0;
  s.cupboard.rotation.y=0;
  s.laptop.visible=false;
  s.laptop.position.set(2.12,.44,-.89);
  s.laptop.rotation.set(0,0,0);
  s.breakfast.visible=true;
  s.breakfast.position.set(.61,.9,.029);
  s.knife.visible=true;
  s.knife.position.set(.24,.038,-.04);
  s.knife.rotation.set(0,-.27,0);
  s.eggs.visible=true;
  s.guestChair.position.set(.82,0,-.64);
  s.guestChair.rotation.y=0;
  s.renterChair.position.set(.09,0,1.01);
  s.renterChair.rotation.y=Math.PI;
  s.mobile.item.visible=false;
  s.mobile.item.position.set(1.10,1.26,.29);
  s.mobile.item.rotation.set(0,0,0);
  s.ownerPhone.item.visible=false;
  s.callGraphic.visible=false;
  s.cameraGraphic.visible=false;
  s.pen.visible=false;
  s.ownerPhone.item.position.set(.35,1.28,.28);
  s.ownerPhone.item.rotation.set(0,0,0);
  s.application.visible=false;
  s.papers.forEach((item,i)=>{
    item.visible=false;
    item.position.set(...[[.38,1.13,.24],[1.01,1.13,.24],[-1.55,1.23,-2.35],[-1.07,1.22,-2.35]][i]);
    item.rotation.set(0,0,0);
  });
  s.keys.forEach(key=>{
    key.visible=false;
    key.position.set(knobX,1.0,keyZ);
    key.rotation.set(0,0,0);
  });
}
function exterior({shot,t,progress:u}) {
  const s=room;
  const id=shot.id;
  s.breakfast.visible=false;
  s.eggs.visible=false;
  if(id===2) {
    const holder=u<.46?s.eli:s.tomas;
    const selected=u<.46?s.keys[0]:s.keys[1];
    const attempt=(u<.46?u:u-.46)/(u<.46?.46:.54);
    s.eli.act(t,u<.46?-1.52:-.48,-2.14,u<.46?.02:-.54,{reach:u<.46?[null,[.20,1.00,.46]]:[]});
    s.tomas.act(t,u<.46?-.57:-1.52,-2.13,u<.46?-.55:.03,{reach:u<.46?[]:[null,[.20,1.00,.45]]});
    selected.visible=true;
    selected.position.set(knobX,.99,keyZ);
    selected.rotation.y=-Math.PI*.45;
    selected.rotateX(ease(.24,.54,attempt)*1.15);
    if(attempt<.28 || attempt>.56) stick(holder,selected,1,[0,.02,-.045]);
    s.door.hinge.rotation.y=-.92*(ease(.48,.76,attempt)-ease(.79,1,attempt));
    return ["same cylinder tested twice"];
  }
  if(id===3) {
    s.eli.act(t,-2.12,-1.86,Math.PI-.16,{reach:[[-.26,1.13,.33]],gaze:.17});
    s.tomas.act(t,-1.11,-1.88,Math.PI+.15,{reach:[null,[.25,1.13,.34]],words:shot.speech.tomas});
    s.keys[0].visible=s.keys[1].visible=true;
    stick(s.eli,s.keys[0],0,[.029,.035,-.045]);
    stick(s.tomas,s.keys[1],1,[-.019,.035,-.035]);
    s.keys[0].rotation.set(.46,.19,-.11);
    s.keys[1].rotation.set(.46,-.11,.09);
    return ["matching blue key caps"];
  }
  if(id===13) {
    s.colin.act(t,-1.52,-2.14,.04,{reach:[null,[.20,1.01,.46]],nod:.14});
    s.tomas.act(t,-.71,-2.36,-1.21,{gaze:-.11,nod:.12});
    s.keys[2].visible=true;
    s.keys[2].rotation.y=-1.34;
    s.keys[2].rotateX(ease(.27,.65,u)*1.1);
    s.door.hinge.rotation.y=-.26*ease(.48,.79,u);
    return ["Colin's spare key"];
  }
  s.eli.act(t,-2.03,-2.09,2.58,{reach:id===15?[null,documentReach]:[],gaze:.18});
  s.tomas.act(t,-1.06,-2.11,-2.37,{reach:id===15?[documentReach]:[],gaze:-.25});
  s.colin.act(t,id===16?-.37:id===15?-.80:-.92,id===16?-2.67:id===15?-2.92:-3.00,id===16?-.80:id===15?-.84:.09,
    {reach:[null,documentReach],sit:id===16,height:id===16?.63:.88,nod:.15});
  if(id===14) {
    s.papers[2].visible=true;
    s.papers[2].position.set(-1.53,1.24,-2.72);
    s.papers[2].rotation.set(.16,Math.PI+.09,.03);
  }
  if(id===15) {
    s.papers[0].visible=s.papers[1].visible=true;
    s.papers[0].position.set(-2.03,1.17,-2.46);
    s.papers[1].position.set(-1.31,1.17,-2.48);
    s.papers[0].rotation.set(.18,Math.PI,.06);
    s.papers[1].rotation.set(.18,Math.PI,-.05);
  }
  if(id===16) {
    s.papers[3].visible=true;
    s.papers[3].position.set(-.41,1.20,-2.77);
    s.papers[3].rotation.set(.16,Math.PI+.28,0);
    s.pen.visible=u<.63;
    s.pen.position.set(-.40+Math.sin(u*19)*.04,1.105,-2.81);
    s.pen.rotation.set(.26,0,-.50);
    s.keys[2].visible=true;
    stick(s.eli,s.keys[2],1,[.04,.05,-.04]);
  }
  return id===14?["Monday cancellation presented on Friday"]:id===15?["same landlord on both papers"]:["written refund and spare key"];
}

function interior({shot,t,progress:u}) {
  const s=room;
  const id=shot.id;
  if(id===1) {
    s.door.hinge.rotation.y=-.88;
    s.eli.act(t,-1.18,.46,1.93,{reach:[null,documentReach],gaze:.29},{shock:.42});
    s.keys[0].visible=true;
    stick(s.eli,s.keys[0],1,[.014,.022,.035]);
    s.tomas.act(t,.62,-.51,-.62,{height:.66,sit:true,reach:u<.68?[null,guestReach]:[],
      words:shot.speech.tomas,nod:.06,gaze:-.10},{alarm:.31});
    if(u<.68) {
      stick(s.tomas,s.knife,1,[.035,.017,.028]);
      s.knife.rotation.y=1.1;
    }
    return ["stranger at breakfast","renter's key"];
  }
  s.eli.act(t,-.38,.36,id===18||id===19?2.12:-.79,{gaze:.20,nod:.08,words:shot.speech.eli,
    reach:[6,10,11,18,19].includes(id)?[null,documentReach]:[]});
  s.tomas.act(t,id===8||id===17?1.70:.87,id===8||id===17?-.52:-.57,id===8||id===17?2.7:-.23,
    {gaze:-.20,words:shot.speech.tomas,reach:[5,8,12,17,18,19].includes(id)?[leftReach,guestReach]:[]});
  if(id===5) {
    s.mobile.item.visible=true;
    stick(s.tomas,s.mobile.item,1,[.11,.14,.045]);
    s.mobile.item.rotation.y=.14;
    return ["day-use receipt 8:45 to 4:15"];
  }
  if(id===6 || id===10) {
    s.papers[0].visible=s.papers[1].visible=true;
    if(id===10) {
      s.papers[0].position.set(.27,.908,.18);
      s.papers[1].position.set(.88,.908,.18);
      for(const item of s.papers.slice(0,2)) item.rotation.x=-Math.PI/2;
      s.breakfast.visible=false;
      s.eggs.visible=false;
      s.ownerPhone.item.visible=true;
      s.cameraGraphic.visible=true;
      s.ownerPhone.item.rotation.x=-1.17;
      stick(s.eli,s.ownerPhone.item,1,[.14,.103,.01]);
    }
    return ["two receipts share Unit 3 and Colin"];
  }
  if(id===7) {
    s.guestChair.rotation.y=.58*ease(.24,.77,u);
    s.tomas.act(t,1.29,-.62,-.44,{gaze:-.35,reach:[null,guestReach]});
  }
  if(id===8 || id===17) {
    s.cupboard.rotation.y=-ease(.02,.63,u)*1.39;
    s.laptop.visible=true;
    if(id===17&&u>.50) {
      stick(s.tomas,s.laptop,0,[.01,-.03,.08]);
      s.papers[3].visible=true;
      s.papers[3].position.set(1.3,1.11,-1.30);
      s.papers[3].rotation.set(-.68,-.12,0);
    }
    return ["Tomas's laptop in his cupboard"];
  }
  if(id===9) {
    s.eli.act(t,.81,-.76,2.83,{reach:[null,[.24,1.01,.34]],nod:.19});
    s.guestChair.rotation.y=.47;
    return ["folded towel"];
  }
  if(id===11) {
    s.application.visible=true;
    return ["warehouse start explained by application"];
  }
  if(id===12) {
    s.ownerPhone.item.visible=true;
    s.callGraphic.visible=true;
    s.ownerPhone.item.rotation.x=-.18;
    return ["speaker call with Colin"];
  }
  if(id===18 || id===19) {
    s.breakfast.position.x=mix(.37,.71,ease(.22,.79,u));
    s.tomas.act(t,1.10,-.58,-.78,{gaze:-.12,words:shot.speech.tomas,
      reach:id===19?[leftReach]:[]},{relief:.4});
    return ["toast passed to guest"];
  }
  if(id===20) {
    hide(s.tomas);
    s.eli.act(t,.67,-.60,.23,{height:.65,sit:true,reach:[null,guestReach]},{relief:.42});
    s.guestChair.position.z=mix(-.83,-.59,ease(.0,.45,u));
    return ["resident eats his own breakfast"];
  }
  return [];
}
function draw(state) {
  const {shot,t,progress}=state;
  if(shot.warehouse) {
    walk(warehouse.eli,t,progress,[-2.67,-.40],[-1.89,-.61],1.76,{gaze:.19});
    return {scene:warehouse.world,frame:shot,evidence:["first Friday shift cancellation"]};
  }
  reset();
  const landing=[2,3,13,14,15,16].includes(shot.id);
  return {scene:room.world,frame:shot,evidence:landing?exterior(state):interior(state)};
}

await mount({shots,draw});
