import * as T from "three";
import { ball, box, bulb, chair as seat, character, cylinder, group, mesh, picture, plankDoor, scene, sign, table, wall } from "../_silent-preview/stage.js";

const navy=0x3a546b;
const chrome=0x788995;
const grantStyle={jacket:0x775241,shirt:0xd0b69a,pants:0x594d47,hair:0x5d514b,hairAccent:0x867d77,skin:0xb1825e,beard:false};
const neilStyle={jacket:0x39516a,shirt:0x435e75,pants:0x293647,skin:0xa57656,hair:0x2d2928,hairAccent:0x595950};
const inspectorStyle={jacket:0xa85c55,shirt:0xd8b6a7,pants:0x6d5360,skin:0xcd9676,hair:0x503439,hairAccent:0x906e62};

function monitor(parent,x,y,z,w,label) {
  const item=group(parent,x,y,z);
  const h=w*.650;
  box(item,0x354450,0,0,0,w,h,.073);
  box(item,0x44515b,0,-h*.50,-.060,.19,.31,.18);
  box(item,0x45565e,0,-h*.65,.012,.43,.035,.20);
  const screen=picture(item,null,0,h*.047,.043,w*.945,h*.78);
  const tag=sign(item,[label],{x:0,y:-h*.424,z:.045,w:w*.94,h:h*.136,bg:"#172a38",fg:"#d2e5d9",font:64});
  return {item,screen,tag};
}
function signal(parent,x,y,z) {
  const light=group(parent,x,y,z);
  box(light,0x3a4c54,0,0,0,.26,.13,.092);
  const face=box(light,0xdca84c,0,0,.049,.207,.085,.018);
  face.material=face.material.clone();
  const glow=bulb(light,0,0,.12,0xffb75b,3.3,2.1);
  return {set(green,lit=true) {
    const color=green?0x68c293:0xe5a83c;
    face.material.color.setHex(lit?color:0x526364);
    face.material.emissive.setHex(lit?color:0x111717);
    face.material.emissiveIntensity=lit?.93:.22;
    glow.color.setHex(color);
    glow.intensity=lit?2.8:0;
  }};
}
function paper(parent,x,y,z,w,h,lines,bg="#dfd2ac",fg="#51453d",font=70) {
  const item=group(parent,x,y,z);
  box(item,0xbbad95,0,0,0,w,h,.016);
  sign(item,lines,{x:0,y:0,z:.011,w:w*.967,h:h*.951,bg,fg,font});
  return item;
}
export function station() {
  const world=scene(0x2a3648,0x566674,0xc2d9e1,0x9caac7);
  wall(world,0x66828a,-1.66,-1.69,3.84);
  wall(world,0x658089,2.50,-1.69,1.88);
  box(world,0x6b8186,.89,2.87,-1.70,1.24,1.28,.15);
  box(world,0x354a58,-1.63,.42,-1.592,3.90,.81,.11);
  box(world,0x99aab1,-1.62,.83,-1.511,3.91,.037,.018);
  box(world,0x526977,.24,2.66,-1.49,2.64,.079,.224);
  const fixture=box(world,0xdfebe7,.24,2.613,-1.46,2.47,.035,.18);
  fixture.material=fixture.material.clone();fixture.material.emissive.setHex(0x6c9a9d);
  const doorway=plankDoor(world,{x:.31,z:-1.52,color:0x425b6b,label:"CORRIDOR"});
  doorway.hinge.rotation.y=1.53;
  box(world,0x283b4b,.89,1.43,-2.98,1.94,2.87,.13);
  for(let i=0;i<9;i++) box(world,i%2?0x566c74:0x5e747f,-1.7+i*.51,.013,-.35,.50,.023,4.85);
  const desk=table(world,-.58,-.36,2.25,.93,navy,.86);
  box(desk,0x3d5768,0,.47,.062,2.15,.68,.12);
  const guardChair=seat(world,-.89,.46,0x394c59);
  const primary=monitor(world,-.034,1.33,-.46,1.14,"CAM 01   •   OBSERVATION ROOM");
  const left=monitor(world,-1.08,1.35,-.43,1.08,"DESK CAMERA   •   02:20");
  const right=monitor(world,.036,1.35,-.43,1.08,"CORRIDOR CAMERA   •   02:20");
  const beacon=signal(world,-.49,2.08,-1.51);
  const direction=paper(world,-1.82,1.71,-1.597,.93,.30,["AMBER  •  FACE THE WALL","20 SECONDS"],"#465e68","#f5d594",66);
  direction.rotation.y=.05;
  const stroke=box(world,0x52606c,-1.62,1.23,-1.593,.064,.015,.015);stroke.rotation.z=-.61;
  box(world,0x53606a,-1.651,1.241,-1.593,.043,.009,.014).rotation.z=.21;
  const log=paper(world,-.75,1.11,.066,.54,.34,["RELIEF LOG","NIGHTS 1–5   G. COLE"],"#d6c9b3","#48433d",84);
  const unsigned=paper(world,-.59,1.12,.075,.64,.40,["ROOM CHECK","EMPTY ☑","G. COLE  •  BUTTON CHECK"],"#e5d6b8","#51423d",58);
  const signed=paper(world,-.59,1.12,.075,.69,.42,["ONE PERSON IN ROOM","RELIEF UNVERIFIED","N. WARD"],"#d6dbc9","#38534e",68);
  const envelope=paper(world,-1.23,1.082,.026,.46,.275,["6-NIGHT BONUS"],"#cdb08a","#664a42",88);
  const folder=group(world,.93,1.12,-1.05);
  box(folder,0x805e43,0,0,0,.43,.32,.043);
  box(folder,0xbb9a75,-.164,.151,.025,.108,.052,.010);
  const clock=sign(world,["02:20"],{x:.32,y:2.04,z:-1.58,w:.46,h:.20,bg:"#2b3a43",fg:"#d9deb0",font:165});
  const neil=character(world,"guard",neilStyle);
  const grant=character(world,"dad",grantStyle);
  const inspector=character(world,"mom",inspectorStyle);
  const credential=sign(inspector.chest,["SITE","SAFETY"],{x:.088,y:.403,z:.153,w:.102,h:.115,bg:"#4a5762",fg:"#f6e3bb",font:150});
  return {world,desk,doorway,guardChair,primary,left,right,beacon,direction,log,unsigned,signed,envelope,folder,clock,neil,grant,inspector,credential};
}
export const roomView={pos:[1.72,2.25,1.90],aim:[.19,1.32,-.51],lens:42};
export function emptyRoom() {
  const world=scene(0x667d89,0x7e9298,0xd1e4ef,0xb8cfdf);
  wall(world,0x8da5aa,0,-1.84,7.8);
  wall(world,0x78939c,-2.9,-.32,.13,3.35,2.81);
  box(world,0x7b9298,0,.19,-1.74,7.66,.37,.10);
  box(world,0xc7d5d4,-.06,2.76,-.82,1.46,.10,.26);
  const wash=bulb(world,-.07,2.59,-.80,0xdcecff,17,4.8);
  box(world,0x768b8d,1.37,1.33,-1.708,.84,2.38,.064);
  box(world,0x627980,1.37,2.42,-1.666,.92,.13,.056);
  const furniture=seat(world,.39,-.96,0x667580);
  for(const z of [-1.25,-.65]) box(world,0xbdbf9d,.38,.016,z,.57,.01,.025);
  for(const x of [.09,.67]) box(world,0xbdbf9d,x,.016,-.95,.025,.01,.61);
  const lady=character(world,"mom",inspectorStyle);
  return {world,furniture,lady,wash};
}
export const corridorView={pos:[-2.67,2.29,1.75],aim:[1.57,1.27,-.42],lens:39};
export function corridor() {
  const world=scene(0x405760,0x6f8290,0xb3d0db,0x92adb8);
  wall(world,0x617c88,0,-1.39,11.2);
  box(world,0x395864,0,.27,-1.304,11.12,.51,.10);
  for(let i=-7;i<=7;i++) box(world,i%2?0x7b8b92:0x6c828e,i*.64,.012,-.18,.632,.022,3.30);
  const frames=[[-2.77,"DESK"],[-.88,"STORE"],[1.03,"OBSERVATION"]];
  frames.forEach(([x,label])=>plankDoor(world,{x,z:-1.253,color:0x456171,label}));
  const end=group(world,3.37,0,-.57);
  box(end,0x4c6671,0,1.62,-.50,1.30,3.24,.14);
  box(end,0x364f59,-.12,1.38,-.394,.25,.26,.105);
  const button=cylinder(end,0xb66f61,-.12,1.38,-.326,.052,.052,.066,12);
  button.rotation.x=Math.PI/2;
  button.material=button.material.clone();
  const status=signal(end,-.11,1.88,-.356);
  const statusLabel=sign(end,["RELIEF CONFIRM"],{x:-.08,y:1.69,z:-.387,w:.92,h:.181,bg:"#28454b",fg:"#e9dcad",font:76});
  for(const x of [-2.05,-.02,2.16]) {
    box(world,0x283e4a,x,2.68,-1.20,.69,.108,.26);
    const panel=box(world,0xd3dfd5,x,2.612,-1.201,.59,.041,.18);
    panel.material=panel.material.clone();panel.material.emissive.setHex(0x6c9090);
  }
  box(world,0x829ea4,-2.08,1.67,-1.162,.46,.66,.021);
  const beacon=signal(world,-2.06,2.18,-1.157);
  const lady=character(world,"mom",inspectorStyle);
  const badge=sign(lady.chest,["SITE","SAFETY"],{x:.100,y:.411,z:.163,w:.175,h:.154,bg:"#435461",fg:"#f3d9ac",font:154});
  return {world,lady,badge,button,status,beacon,statusLabel};
}

function rod(parent,a,b,r,color){
  const start=new T.Vector3(...a),end=new T.Vector3(...b);
  const mid=start.clone().lerp(end,.5);
  const tube=cylinder(parent,color,mid.x,mid.y,mid.z,r,r,start.distanceTo(end),9);
  tube.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
  return tube;
}
export function home() {
  const world=scene(0x84695c,0x947967,0xffd4a0,0xc2c3b9);
  wall(world,0xc6aa8e,0,-2.01,8);
  box(world,0x8b715e,0,.44,-1.904,8,.87,.09);
  const bench=table(world,-.85,-.72,2.03,.73,0x8a6454,.90);
  bulb(world,-1.10,2.06,-1.00,0xffbb6d,17,4.4);
  cylinder(world,0xd0a378,-1.10,2.19,-1.01,.115,.29,.25,10);
  const wishlist=paper(world,-.85,1.26,-.36,.66,.38,["JO'S BIKE COURSE","BASIC TOOL KIT","GREEN-HANDLED WRENCH"],"#eddbb1","#5f5748",64);
  const wrench=group(world,-.79,.963,-.59);
  box(wrench,0x708b68,.04,0,0,.257,.039,.043);
  box(wrench,0x9a9e97,.179,0,0,.118,.028,.032);
  box(wrench,0x9a9e97,-.119,0,0,.089,.026,.054);
  for(const z of [-.027,.027]) box(wrench,0xacb4ae,.223,0,z,.056,.026,.026).rotation.y=z>0?-.21:.21;
  const bicycle=group(world,1.18,0,-.27);
  const wheelColor=0x394451;
  for(const x of [-.63,.63]) {
    mesh(bicycle,new T.TorusGeometry(.41,.04,8,25),wheelColor,x,.45,0);
    mesh(bicycle,new T.TorusGeometry(.353,.012,6,25),0x7c9296,x,.45,0);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      rod(bicycle,[x,.45,0],[x+Math.cos(a)*.348,.45+Math.sin(a)*.348,0],.008,0x9ba5a3);
    }
    cylinder(bicycle,0xa5a99f,x,.45,0,.053,.053,.044,8).rotation.x=Math.PI/2;
  }
  const paint=0x617d78;
  for(const pair of [[[-.62,.45,0],[-.13,.50,0]],[[-.62,.45,0],[-.31,.91,0]],[[-.31,.91,0],[-.13,.50,0]],
     [[-.31,.91,0],[.44,.85,0]],[[.44,.85,0],[-.13,.50,0]],[[.44,.85,0],[.63,.45,0]],[[.44,.85,0],[.35,1.12,0]]]) rod(bicycle,...pair,.029,paint);
  box(bicycle,0x4d4745,-.33,.965,0,.25,.068,.17);
  box(bicycle,0x4d4745,.36,1.137,0,.05,.045,.37);
  const backpack=group(world,-.24,.26,.13);
  box(backpack,0x7b4e63,0,0,0,.34,.50,.24);
  box(backpack,0x915e71,0,-.092,.134,.29,.23,.048);
  box(backpack,0xa68379,0,.008,.161,.18,.022,.014);
  const jo=character(world,"mom",{scale:.86,jacket:0x617b8e,shirt:0xc0a18c,hair:0x3a292c,skin:0xaa7356});
  const neil=character(world,"dad",{...neilStyle,jacket:0x6b726e,shirt:0x958574,beard:false});
  return {world,wishlist,wrench,bicycle,backpack,jo,neil,bench};
}
