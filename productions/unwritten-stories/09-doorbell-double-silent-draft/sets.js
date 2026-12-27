import * as T from "three";
import { ball, boards, box, bulb, chair, character, cylinder, group, mesh, phone, picture, plankDoor, scene, sign, wall } from "../_silent-preview/stage.js";

const ian={skin:0xb48162,hair:0x51423d,hairAccent:0x746767,shirt:0xe3d2b7,jacket:0x6f4f3d,pants:0x33373c};
const sleep={...ian,shirt:0x666d88,jacket:0x666d88,pants:0x453e53};
const mira={skin:0x9f6651,hair:0x30252c,shirt:0xe2b8ae,jacket:0x855c73,pants:0x4c4458};
const alex={skin:0x9a715c,hair:0x26232b,shirt:0x617a8b,jacket:0x304d70,pants:0x313c4f};

function glasses(actor) {
  const frame=group(actor.face,0,.007,.121);
  for(const x of [-.062,.062]) {
    for(const y of [-.021,.021]) box(frame,0x4a302b,x,y,0,.063,.007,.008);
    for(const side of [-1,1]) box(frame,0x4a302b,x+side*.030,0,0,.006,.040,.008);
  }
  box(frame,0x4a302b,0,.006,.004,.076,.007,.007);
  return actor;
}
function bag(parent,x,y,z,filled) {
  const item=group(parent,x,y,z);
  box(item,0xc66e39,0,.013,0,.30,.026,.198);
  for(const x of [-.146,.146]) box(item,0xc66e39,x,.163,0,.012,.326,.198);
  for(const z of [-.095,.095]) box(item,0xcf7740,0,.163,z,.30,.326,.010);
  box(item,0xe18d48,.147,.164,.008,.012,.314,.176);
  box(item,0xe4a668,0,.236,.105,.27,.037,.012).rotation.z=-.09;
  for(const sx of [-1,1]) {
    const handle=mesh(item,new T.TorusGeometry(.073,.010,5,10,Math.PI),0x8d583b,0,.323,sx*.064);
    handle.rotation.z=0;
  }
  if(filled) {
    box(item,0xe7e5cd,.054,.341,.041,.092,.136,.072).rotation.z=-.14;
    box(item,0x718985,.054,.416,.041,.091,.025,.071).rotation.z=-.14;
  }
  return item;
}
function flowerpot(parent,x,y,z) {
  const item=group(parent,x,y,z);
  cylinder(item,0x935545,0,.155,0,.211,.152,.294,12);
  cylinder(item,0xb87256,0,.288,0,.225,.214,.051,12);
  cylinder(item,0xdbc5aa,0,.235,0,.215,.209,.025,12);
  cylinder(item,0x523b38,0,.316,0,.187,.187,.019,12);
  for(let i=0;i<7;i++) {
    const branch=ball(item,i%2?0x5d7b5c:0x78946a,Math.sin(i*4)*.12,.44+i%3*.055,Math.cos(i*4)*.10,.084,.185,.074);
    branch.rotation.z=Math.sin(i*3)*.39;
  }
  return item;
}
function bucket(parent,x,y,z) {
  const item=group(parent,x,y,z);
  cylinder(item,0x63707e,0,.143,0,.176,.137,.276,11);
  cylinder(item,0x8f9c9e,0,.287,0,.183,.177,.033,11);
  cylinder(item,0x454e55,0,.301,0,.149,.149,.009,11);
  for(const [dx,dz,a] of [[.01,.05,.4],[-.08,-.03,-.4],[.08,-.02,.84]]) {
    box(item,0xad6c54,dx,.312,dz,.121,.047,.080).rotation.z=a;
  }
  box(item,0xd4b69b,-.045,.354,.026,.145,.035,.065).rotation.z=-.27;
  mesh(item,new T.TorusGeometry(.166,.009,6,12,Math.PI),0x9baba9,0,.254,0).rotation.y=.4;
  return item;
}
export const camPos=[.86,1.55,-1.25];
export const camTarget=[-.10,1.19,1.26];
export function porch(day) {
  const world=scene(day?0xa0b0b8:0x182537,day?0x79897e:0x344953,day?0xffd3a1:0x93b5e9,day?0xcde3e3:0x8ba5ce);
  const bounce=new T.DirectionalLight(day?0xffe7c6:0xa6badb,day?1.49:.50);
  bounce.position.set(.9,3.4,-5.2);
  world.add(bounce);
  box(world,day?0x858e8c:0x343f53,0,.004,5.83,20,.02,1.94);
  for(const [x,color] of [[-3.8,day?0x9ba093:0x414d61],[1.2,day?0xb4a897:0x4d5361],[5.1,day?0xaaa894:0x48596a]]) {
    box(world,color,x,1.0,8.1,2.76,2.01,1.83);
    const roof=box(world,day?0x717d76:0x283a52,x,2.13,8.07,3.01,.31,2.1);
    roof.rotation.x=.16;
    for(const dx of [-.68,.68]) box(world,day?0xa2b2b1:0x6b7374,x+dx,1.38,7.16,.49,.54,.03);
  }
  wall(world,day?0x6f8b8b:0x435d70,-2.28,-1.56,2.98,3.30);
  wall(world,day?0x6f8b8b:0x435d70,2.13,-1.56,2.91,3.30);
  box(world,0x47626a,-.02,2.77,-1.56,1.51,1.08,.19);
  for(let i=0;i<8;i++) for(const [x,w] of [[-2.28,2.98],[2.13,2.91]]) {
    box(world,0x567381,x,.16+i*.402,-1.433,w,.022,.021);
  }
  box(world,0x334b57,-.95,3.32,-.46,7.20,.19,2.30);
  const door=plankDoor(world,{x:-.62,z:-1.38,color:0x744e49});
  box(world,0x9b8576,-.18,.062,-.46,4.65,.123,2.50);
  for(let i=0;i<3;i++) box(world,0x877971,-.18,.038-i*.058,.85+i*.19,4.69,.142,.20);
  box(world,0x666964,-.08,.137,-.71,.99,.026,.45);
  for(let i=0;i<8;i++) box(world,0xa49b89,-.53+i*.126,.154,-.71,.041,.009,.29);
  const stain=mesh(world,new T.RingGeometry(.135,.203,14),0x68665a,-.76,.132,.21);
  stain.rotation.x=-Math.PI/2;
  const pot=flowerpot(world,-.76,.145,.21);
  const broken=bucket(world,-.52,.127,.27);
  const fragment=box(world,0xdcc2a5,-.76,.16,.31,.166,.041,.065);
  fragment.rotation.y=.12;
  for(const x of [-2.45,2.06]) {
    box(world,0x3c555e,x,1.72,-.02,.127,3.14,.139);
    box(world,0x486370,x,.66,.51,.09,.11,1.11);
    for(let i=0;i<4;i++) box(world,0x496370,x,.36,.14+i*.24,.063,.66,.064);
  }
  const sconce=group(world,.87,2.26,-1.31);
  box(sconce,0x38424c,0,0,0,.15,.35,.12);
  const lamp=box(sconce,0xd5b398,0,0,.077,.111,.208,.047);
  lamp.material=lamp.material.clone();
  const porchLight=bulb(world,.84,2.29,-.72,0xffba75,day?0:18,4.5);
  box(world,0x273844,.86,1.54,-1.314,.088,.203,.048);
  ball(world,0x8bafb7,.86,1.587,-1.279,.035,.035,.015);
  const walkTiles=[0x7a8182,0x89928d,0x778184];
  for(let i=0;i<9;i++) box(world,walkTiles[i%3],.04+Math.sin(i*.8)*.11,.014,1.74+i*.39,.97,.032,.33);
  for(let i=0;i<8;i++) {
    const x=i<4?-3.31-i*.19:3.22+(i-4)*.24;
    ball(world,day?0x506f60:0x3d5756,x,.62,1.6+i*.38,.52,.82,.57);
  }
  const owner=glasses(character(world,"staff",ian));
  const visitor=character(world,"staff",alex);
  const spouse=character(world,"mom",mira);
  const groceries=bag(world,.60,.145,.62,true);
  const emptyCase=group(world,0,0,0);
  box(emptyCase,0x3a4857,0,-.12,0,.44,.02,.17);
  for(const x of [-.214,.214]) box(emptyCase,0x3a4857,x,-.019,0,.027,.217,.171);
  for(const z of [-.079,.079]) box(emptyCase,0x3a4857,0,-.019,z,.44,.217,.019);
  const caseLid=group(emptyCase,0,.095,-.086);
  box(caseLid,0x44536a,0,0,.083,.442,.031,.171);
  box(emptyCase,0x687386,0,.14,0,.18,.031,.052);
  for(const x of [-.134,.134]) box(emptyCase,0x998366,x,.034,.091,.058,.042,.015);
  return {world,door,pot,stain,broken,fragment,lamp,porchLight,owner,visitor,spouse,groceries,emptyCase,caseLid};
}
function handset(parent,x,y,z,w) {
  const item=phone(parent,x,y,z,w);
  const inset=picture(item.item,null,0,.01,.038,item.w*.94,item.h*.552);
  const insetUv=inset.geometry.getAttribute("uv");
  for(let i=0;i<insetUv.count;i++) insetUv.setX(i,.29 + insetUv.getX(i)*.54);
  const header=[
    sign(item.item,["MESSAGE  •  02:06","FRONT DOOR"],{x:0,y:item.h*.36,z:.039,w:item.w,h:item.h*.236,bg:"#2a3d50",fg:"#deebe9",font:83}),
    sign(item.item,["CAMERA HISTORY","LAST EVENT  21:17"],{x:0,y:0,z:.039,w:item.w,h:item.h,bg:"#263c4b",fg:"#dfede8",font:85}),
    sign(item.item,["THURSDAY  •  18:14","FRONT DOOR"],{x:0,y:item.h*.36,z:.039,w:item.w,h:item.h*.236,bg:"#465445",fg:"#f2e6cb",font:79}),
    sign(item.item,["CALL  •  INSTALLER","JOB 031 COMPLETE"],{x:0,y:0,z:.039,w:item.w,h:item.h,bg:"#293e48",fg:"#e8ede4",font:86}),
    sign(item.item,["LIVE  •  FRONT DOOR","NEW EVENT"],{x:0,y:item.h*.36,z:.039,w:item.w,h:item.h*.236,bg:"#183149",fg:"#e5ebec",font:86}),
    sign(item.item,["ALEX  •  SERVICE VISIT","CLIP SHARED THURSDAY"],{x:0,y:0,z:.039,w:item.w,h:item.h,bg:"#3a424f",fg:"#f1dfc9",font:80}),
    sign(item.item,["JOB 031","NO CALL BOOKED","COMPLETE"],{x:0,y:0,z:.039,w:item.w,h:item.h,bg:"#273e47",fg:"#e3e8da",font:85}),
  ];
  const button=sign(item.item,["FRONT DOOR CAMERA"],{x:0,y:-item.h*.343,z:.039,w:item.w,h:item.h*.125,bg:"#2f414c",fg:"#c6d8da",font:70});
  return { ...item,inset,header,button };
}

export function bedroom() {
  const world=scene(0x312d42,0x57465d,0xbebbdc,0x859bc9);
  wall(world,0x59516f,0,-2.02,8);
  wall(world,0x514c67,3.07,-1.50,1.43);
  boards(world,[0x716171,0x786978,0x645664],{width:8,depth:6,plank:.33});
  box(world,0x684e60,-.46,.41,-.34,2.09,.73,2.27);
  box(world,0xb6a3a9,-.46,.80,-.36,2.12,.14,2.30);
  box(world,0x3d3a55,-.46,1.03,-1.48,2.23,1.38,.20);
  for(const x of [-.98,.09]) {
    ball(world,0xc5aeb2,x,.94,-1.09,.42,.127,.33);
    box(world,0x5b526f,x,.89,.18,.97,.11,1.35);
  }
  box(world,0x7c667e,-.46,.951,.07,1.98,.049,.91);
  box(world,0x72595f,1.06,.45,-.95,.58,.90,.60);
  box(world,0x8e7275,1.06,.91,-.95,.63,.06,.63);
  const clockFace=sign(world,["02:07"],{x:1.067,y:1.058,z:-.673,w:.40,h:.185,bg:"#292433",fg:"#edc19f",font:180});
  cylinder(world,0x996e75,1.31,1.39,-1.05,.136,.27,.24,10);
  bulb(world,1.28,1.24,-.95,0xffb88e,15,4.2);
  chair(world,2.35,-.77,0x705964).rotation.y=-.16;
  const shopper=bag(world,2.35,.45,-.72,false);
  const rear=plankDoor(world,{x:1.79,z:-1.96,color:0x53475d});
  const phoneA=handset(world,.16,1.32,.06,.34);
  const phoneB=handset(world,.67,1.32,.08,.32);
  return {world,phoneA,phoneB,rear,clockFace,shopper,
    owner:glasses(character(world,"staff",sleep)),spouse:character(world,"mom",mira)};
}
export function entry() {
  const world=scene(0x2a394c,0x64596e,0xb7c3dc,0x97abc8);
  wall(world,0x736679,-1.99,-1.51,2.76,3.22);
  wall(world,0x6d6278,2.18,-1.51,3.08,3.22);
  box(world,0x685d6b,-.04,2.79,-1.53,1.26,1.14,.14);
  const door=plankDoor(world,{x:-.62,z:-1.38,color:0x744e49});
  box(world,0x54717e,0,.013,-.87,.91,.023,.45);
  for(let i=0;i<5;i++) box(world,0x958393,-1.88,.078+i*.143,.13+i*.249,1.66,.17,.275);
  box(world,0x68505a,1.79,.54,-.90,1.09,1.07,.49);
  box(world,0x997d78,1.79,1.071,-.9,1.14,.078,.53);
  box(world,0x25364a,1.83,1.17,-.83,.45,.147,.26);
  for(const x of [1.68,1.74,1.8]) ball(world,0x6ea18b,x,1.164,-.690,.011,.011,.012);
  const ticket=sign(world,["JOB 031","PICTURE CHECK","COMPLETE"],{x:1.75,y:1.58,z:-1.414,w:.47,h:.40,bg:"#e0c9ad",fg:"#54465a",font:85});
  const servicePhone=handset(world,.53,1.18,-.48,.28);
  const bucketBack=bucket(world,2.31,0,.30);
  const brokenFrag=box(world,0xd4b69b,2.23,.026,.64,.147,.034,.065);
  bulb(world,-.72,2.32,-.71,0xffb887,12,4.2);
  return {world,door,ticket,servicePhone,bucketBack,brokenFrag,
    owner:glasses(character(world,"staff",sleep)),spouse:character(world,"mom",mira),worker:character(world,"staff",alex)};
}
