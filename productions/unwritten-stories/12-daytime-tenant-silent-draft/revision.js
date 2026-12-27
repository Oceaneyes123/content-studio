import { ease, mount } from "../_silent-preview/player.js";
import { box, character, group, scene, stick, wall } from "../_silent-preview/stage.js";
import { draw as previous, room, shots as base } from "./worlds.js";

const bedroom=scene(0x94999c,0x876e62,0xffd0ad,0xa1adc2);
wall(bedroom,0xcbb59c,0,-1.75,6);
box(bedroom,0xb29d85,0,.02,0,5.5,.03,4.15);
box(bedroom,0x5c544e,.39,.38,-.63,1.65,.61,1.98);
box(bedroom,0x354955,.39,.73,-.63,1.67,.18,1.98);
box(bedroom,0xe4d9c5,.39,.86,-1.32,1.14,.13,.33);
const sheet=box(bedroom,0x95bbc8,.39,.84,-.53,1.65,.055,1.55);
const bag=group(bedroom,.58,.25,.56);
box(bag,0x596f51,0,.05,0,.54,.27,.30);
box(bag,0xb3b28d,0,.19,0,.36,.025,.035);
box(bedroom,0xb07c52,-.78,.39,-.81,.46,.085,.36);
for(const x of [-.97,-.60]) box(bedroom,0x876245,x,.20,-.81,.055,.4,.27);
const ben=character(bedroom,"staff",{jacket:0x284c64,shirt:0x355971,hair:0x211e20,skin:0xa5694b});
const ray=character(bedroom,"dad",{jacket:0x718951,shirt:0xb4aa74,hair:0x382a26,skin:0xcc9471,openJacket:true});
const breakfast=group(room.world,-2.01,.12,-2.71);
box(breakfast,0xc98e56,0,-.10,0,.25,.32,.17);
const bills=group(room.world,1.01,.92,.35);
for(let i=0;i<4;i++) box(bills,0x9aa981,i*.012,i*.006,0,.20,.006,.095);

const title=["A stranger at breakfast","Ray shows his key","Both keys turn","Ray’s rental address","Tuesday shift canceled","Ben’s six-month terms","Ray waits outside","Two signatures","The clean drainboard","Ray strips the bed","The bag under the bed","The wooden stool","The spare for repairs","Linda hears both tenants","Luke opens the door","Money beside the receipt","Who gets it next?","Linda stays on speaker","Three keys","The folded blue sheet","Coffee while Ray rests","Saturday at the threshold"];
const shots=[
 [1],[1,[1.61,1.58,.91],[.68,1.15,.01],46],[2],[5],[4],
 [6,[.52,1.55,1.15],[.39,1.14,.24],49],
 [3,[-2.45,1.69,-3.53],[-1.5,1.36,-2.1],35],[10],[9],
 ["sheet",[2.34,1.85,1.15],[.42,.94,-.50],40],
 ["bag",[-.48,1.00,1.52],[.50,.29,.58],40],
 ["stool",[-1.20,1.28,1.06],[-.78,.54,-.77],39],
 [13,[-.76,1.65,-3.15],[-1.52,1.25,-1.71],48],[12],[13],
 ["cash",[1.72,1.63,1.18],[.65,1.10,.20],42],
 ["cash",[-.97,1.54,1.24],[.63,1.23,.24],39],
 ["refund",[.89,1.58,1.27],[.75,1.16,.25],49],
 ["keys",[.66,1.93,1.17],[.64,.89,.17],47],
 ["fold",[1.98,1.67,1.21],[.21,.84,-.33],46],
 [20,[-1.02,1.67,1.30],[.60,1.07,-.27],36],
 ["visit",[-.61,1.67,-.21],[-1.64,1.18,-2.22],36],
].map(([beat,pos,aim,lens],i)=>({
 ...(base[beat-1]??{}),...(pos?{pos,aim,lens,move:[i%2?.16:-.17,-.06,-.13]}:{}),beat,title:title[i],speakers:[]
}));

function draw(state) {
  const {shot,t,progress:u}=state;
  const {beat}=shot;
  bills.visible=false;
  breakfast.visible=false;
  if(typeof beat==="number") {
    const result=previous({...state,shot:{...shot,id:beat}});
    if(shot.id===2) {
      room.keys[1].visible=true;
      room.keys[1].position.set(.47,.93,.30);
    }
    return {...result,evidence:[shot.title]};
  }
  if(["sheet","bag","stool","fold"].includes(beat)) {
    const amount=ease(.18,.73,u);
    sheet.visible=beat==="sheet"||beat==="fold";
    sheet.position.set(beat==="fold"?-.13+.23*amount:.39,beat==="sheet"?.84+.26*amount:.92,beat==="sheet"?-.53+.69*amount:-.53);
    sheet.scale.set(beat==="fold"?1-.57*amount:1,1,beat==="fold"?1-.62*amount:1);
    sheet.rotation.x=beat==="sheet"?-.37*amount:0;
    bag.position.z=beat==="bag"?.30+.50*amount:.28;
    ben.act(t,-1.42,.10,.92,{gaze:.16,nod:.15});
    ray.act(t,-.05,.48,.40,{reach:[[-.19,beat==="bag"?.69:1.05,.43],[.26,1.10,.39]],gaze:-.14});
    return {scene:bedroom,frame:shot,evidence:[shot.title]};
  }
  previous({...state,shot:{...shot,id:beat==="visit"?1:6}});
  if(beat==="visit") {
    room.door.hinge.rotation.y=-.88;
    room.eli.act(t,-1.49,-.56,2.74,{gaze:.15,reach:[null,[.24,1.11,.35]]});
    room.tomas.act(t,-1.86,-2.52,.02,{gaze:-.13,reach:[null,[.22,1.04,.36]]});
    breakfast.visible=true;
    stick(room.tomas,breakfast,1,[.03,-.13,.03]);
  } else if(beat==="keys") {
    room.papers.forEach(item=>{item.visible=false;});
    room.keys.forEach((item,i)=>{
      item.visible=true;
      item.position.set(.42+i*.18+(i===1?.13*(1-u):0),.94,.26+i*.02);
      item.rotation.y=.30*i;
    });
  } else {
    bills.visible=true;
    room.colin.act(t,1.38,.24,-.89,{reach:[[-.21,1.06,.34],[.24,1.03,.33]],gaze:-.23});
    room.papers[0].position.set(.25,.93,.18);
    room.papers[1].position.set(.71,.93,.04);
    for(const page of room.papers.slice(0,2)) page.rotation.x=-Math.PI/2;
    if(beat==="refund") {room.ownerPhone.item.visible=true;room.callGraphic.visible=true;}
  }
  return {scene:room.world,frame:shot,evidence:[shot.title]};
}
await mount({shots,draw,script:"./SCRIPT.md"});
