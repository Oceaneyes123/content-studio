import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { ball, box, bulb, chair, character, cylinder, group, picture, plankDoor, scene, sign, table, texture, wall } from "../_silent-preview/stage.js";

const brass = 0xae8053;
const mulberry = 0x753e50;
const blue = 0x344057;
const pale = 0xdac4af;
const jade = 0x52797d;
const june = { jacket: 0x724f72, shirt: 0xe5c8ad, hair: 0x261b24, skin: 0xa36753 };
const daniel = { jacket: 0x435d61, shirt: 0x597377, hair: 0x211d22, skin: 0xbb8159, openJacket: true };
const manager = { jacket: 0x2a344b, shirt: 0xc9b8a1, hair: 0x514641, hairAccent: 0x726766, skin: 0x926d5a, beard: false };
const connie = { jacket: 0x735442, shirt: 0x786351, hair: 0x51443d, hairAccent: 0x9a8478, skin: 0xd09b73 };

function portraitTexture(graduation) {
  const palette = graduation ? [[0xbb8159, 0x253e5d],[0xc98761,0x573d50]] : [
    [0xa36753,0x724f72],[0xc98761,0x573d50],[0xd09b73,0x735442],[0x926d5a,0x344057],
  ];
  return texture(750,490,(ctx,w,h)=>{
    const hex = n => "#" + n.toString(16).padStart(6,"0");
    ctx.fillStyle = "#d8c5a1"; ctx.fillRect(0,0,w,h);
    ctx.fillStyle = graduation ? "#738773" : "#666c7e"; ctx.fillRect(19,19,w-38,390);
    ctx.fillStyle = graduation ? "#a7aa76" : "#9ca3a5"; ctx.fillRect(19,19,w-38,76);
    const fill = (points,color) => {
      ctx.fillStyle=color; ctx.beginPath();
      points.forEach(([x,y],i)=> i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.closePath(); ctx.fill();
    };
    palette.forEach(([skin,jacket],i)=>{
      const x = (i + 1) * w / (palette.length + 1);
      const y = 151 + (i%2)*22;
      fill([[x-69,392],[x-56,y+89],[x-24,y+72],[x+41,y+78],[x+65,y+101],[x+73,392]],hex(jacket));
      fill([[x-34,y-5],[x-22,y-39],[x+27,y-40],[x+41,y-8],[x+25,y+57],[x-18,y+58]],hex(skin));
      fill([[x-45,y+25],[x-35,y-35],[x-9,y-52],[x+33,y-48],[x+45,y+5],[x+19,y-18],[x-20,y-17]],"#332a32");
      ctx.fillStyle="#422e2d"; ctx.fillRect(x-17,y+6,7,5); ctx.fillRect(x+17,y+6,7,5);
      if (!graduation && i===2) fill([[x-32,y+62],[x+26,y+69],[x+27,y+86],[x-29,y+84]],"#77a073");
      if (graduation && i===1) {
        fill([[x-59,y-42],[x-6,y-67],[x+56,y-44],[x+8,y-24]],"#303143");
        fill([[x+42,y-44],[x+48,y-44],[x+48,y+20],[x+43,y+20]],"#d3ae58");
      }
    });
    ctx.fillStyle="#423743"; ctx.font="600 42px Georgia"; ctx.textAlign="center";
    ctx.fillText(graduation ? "Daniel & Rose" : "Bellweather Hotel  •  Staff",w/2,460);
  });
}
function photo(parent,x,y,z,graduation,w) {
  const obj=group(parent,x,y,z);
  box(obj,graduation?0xdac9ae:0x56434c,0,0,0,w,w*.68,.025);
  picture(obj,portraitTexture(graduation),0,0,.015,w*.93,w*.607);
  return obj;
}
function hotelLights(world) {
  for(const x of [-2.59,-.51,2.54]) {
    box(world,0x66545c,x,2.44,-2.48,.24,.26,.13);
    const shade=box(world,0xe2bb86,x,2.43,-2.31,.43,.14,.22);
    shade.material=shade.material.clone();
    shade.material.emissive.setHex(0x6f4729);
    bulb(world,x,2.37,-2.16,0xffc991,9,3.3);
  }
}
export function lobby() {
  const world=scene(0x393647,0x655965,0xffd5a9,0xaebbdc);
  wall(world,0x625a73,0,-2.56,10);
  box(world,0x524752,0,.69,-2.44,10,1.36,.12);
  for(let i=-8;i<=8;i++) {
    box(world,0x806d79,i*.55,.75,-2.363,.021,1.02,.015);
    for(let j=-3;j<=5;j++) box(world,(i+j)%2?0xaa9393:0xa5959e,i*.63,.012,j*.63,.617,.022,.617);
  }
  box(world,mulberry,0,.025,1.14,5.55,.018,1.07);
  for(const z of [.638,1.641]) box(world,brass,0,.036,z,5.45,.011,.043);
  hotelLights(world);
  box(world,0x524552,-.52,.53,.18,3.80,1.06,.71);
  box(world,0x302d36,-.52,1.083,.18,4.00,.10,.84);
  for(let i=-6;i<=5;i++) box(world,0x755464,-.43+i*.307,.56,.548,.281,.89,.026);
  box(world,brass,-.52,.19,.562,3.76,.038,.018);
  sign(world,["BELLWEATHER HOTEL"],{x:-.51,y:2.09,z:-2.435,w:2.66,h:.47,bg:"#4f4659",fg:"#f3d6a9",font:63});
  box(world,0x353243,1.04,1.55,-2.28,1.35,.077,.43);
  const staffPhoto=photo(world,1.09,1.82,-2.13,false,.78);
  const grad=photo(world,.05,1.27,.30,true,.52);
  const tablet=group(world,-.83,1.37,.53);
  box(tablet,0x353343,0,0,0,.67,.46,.063);
  sign(tablet,["FRIDAY  •  A-184","ASSIGNMENT CANCELED"],{x:0,y:0,z:.034,w:.607,h:.40,bg:"#342737",fg:"#f8b9af",font:68});
  const paper=group(world,.18,1.29,.33);
  box(paper,0xddc9ac,0,0,0,.59,.39,.018);
  sign(paper,["AGENCY CONFIRMATION","BELLWEATHER HOTEL  •  A-184","DANIEL  /  FRONT DESK"],{x:0,y:0,z:.011,w:.57,h:.369,font:56});
  const badge=group(world,.22,1.18,.48);
  box(badge,brass,0,0,0,.26,.118,.023);
  sign(badge,["FRONT DESK"],{x:0,y:0,z:.013,w:.243,h:.101,bg:"#dec898",fg:"#3f3644",font:84});
  const handset=group(world,-.09,1.20,.07);
  box(handset,0x1b2631,0,0,0,.26,.051,.12);
  for(const x of [-.108,.108]) box(handset,0x283541,x,-.018,0,.065,.071,.12);
  const seat=chair(world,-.33,-.77,0x533849);
  const exit=plankDoor(world,{x:2.47,z:-2.42,color:0x424c61,label:"STREET"});
  for(const x of [-3.82,3.98]) {
    cylinder(world,0x7e765a,x,.24,-1.92,.23,.19,.46,9);
    for(let i=0;i<7;i++) ball(world,i%2?0x405e58:0x58795f,x+Math.sin(i*2)*.19,.67+i%3*.13,-1.92+Math.cos(i*2)*.16,.16,.30,.13);
  }
  return {world,staffPhoto,grad,tablet,paper,badge,handset,seat,exit,
    june:character(world,"mom",june),daniel:character(world,"staff",daniel),boss:character(world,"dad",manager)};
}

export const cctvPos=[2.31,2.49,3.15];
export const cctvAim=[-.12,1.41,-1.40];
export function corridorSet() {
  const world=scene(0x4e5b60,0x717c79,0xf1dbc2,0xa9c9dd);
  wall(world,0x6e817d,-1.50,-2.39,5.85);
  wall(world,0x6e817d,3.59,-2.39,1.61);
  box(world,0x6e817d,2.055,2.89,-2.39,1.29,1.32,.15);
  box(world,0x324452,2.065,1.27,-3.45,1.76,2.5,.16);
  for(let i=-6;i<=6;i++) for(let j=-4;j<=3;j++) box(world,(i+j)%2?0x82908d:0x738582,i*.70,.011,j*.70,.684,.019,.684);
  for(const [x,width] of [[-1.50,5.85],[3.59,1.61]]) {
    box(world,0x4d6167,x,.30,-2.296,width,.59,.12);
    box(world,brass,x,.619,-2.227,width,.041,.02);
  }
  box(world,0x526c72,-.73,.64,-.46,.33,1.28,.49);
  box(world,0x73908f,-.73,1.295,-.46,.36,.05,.52);
  box(world,0x6e837e,-.73,.73,-.203,.28,.87,.025);
  box(world,0xaa9979,-.66,.95,-.184,.061,.025,.017);
  const street=plankDoor(world,{x:1.51,z:-2.19,color:0x465365,label:"STREET"});
  box(street.hinge,0x9aaba9,.55,.96,.107,.81,.045,.052);
  const luggage=plankDoor(world,{x:-2.31,z:-.79,color:0x7f604d,label:"LUGGAGE"});
  luggage.frame.rotation.y=.63;
  const alcove=box(world,0x6e817d,-2.54,1.39,-.80,.26,2.78,1.39);alcove.rotation.y=.63;
  box(world,0x69847d,-3.21,1.41,-1.41,.99,2.81,.19).rotation.y=.63;
  const pillar=box(world,0x5d6e6e,1.15,1.43,-1.56,.30,2.86,.44);
  box(world,0x3e535a,1.15,.30,-1.56,.33,.58,.46);
  const mirror=group(world,.08,1.54,-2.05);
  mirror.rotation.y=-.29;
  box(mirror,0x65584d,0,0,-.057,1.61,1.23,.09);
  const reflective = new Reflector(new T.PlaneGeometry(1.49,1.11),{color:0xe2e2d0,textureWidth:768,textureHeight:512});
  mirror.add(reflective);
  sign(world,["SERVICE CORRIDOR"],{x:-1.34,y:2.65,z:-2.25,w:1.80,h:.26,bg:"#354d53",fg:"#efdcad",font:67});
  const cart=group(world,0,0,0);
  for(const x of [-.30,.30]) for(const z of [-.26,.26]) {
    const wheel=cylinder(cart,0x28333b,x,.095,z,.075,.075,.027,9);wheel.rotation.z=Math.PI/2;
  }
  box(cart,0x3f5057,0,.20,0,.78,.12,.68);
  for(const x of [-.36,.36]) cylinder(cart,brass,x,.75,-.29,.024,.024,1.15,7);
  box(cart,brass,0,1.33,-.29,.77,.048,.055);
  box(cart,0x59647b,-.16,.48,0,.37,.53,.44);
  box(cart,0x635052,.20,.425,.03,.25,.43,.43);
  box(cart,0xa28463,-.16,.49,.234,.095,.051,.014);
  const cloth=group(luggage.hinge,.98,.83,.125);
  box(cloth,0xf6c42b,0,-.043,.008,.111,.335,.039).rotation.z=.13;
  box(cloth,0xffd355,.059,.023,.014,.070,.238,.027).rotation.z=-.11;
  const camera=group(world,2.31,2.72,2.96);
  box(camera,0xdae0d7,0,0,0,.21,.14,.32);
  box(camera,0x233542,0,-.015,-.17,.149,.10,.06);
  bulb(world,2.20,2.54,1.48,0xf4d9be,10);
  const connieActor=character(world,"mom",connie);
  box(connieActor.chest,0xe6b947,0,.51,.15,.19,.055,.031).rotation.z=.12;
  const rose=character(world,"mom",{jacket:0x694763,shirt:0xb08791,hair:0x392831,skin:0xc98761});
  return {world,cart,cloth,pillar,street,luggage,mirror,june:character(world,"mom",june),
    daniel:character(world,"staff",daniel),connie:connieActor,rose};
}

export function serviceDesk() {
  const world=scene(0x35434c,0x565c64,0xe0cbb3,0x92b8ce);
  wall(world,0x556770,0,-2.11,8);
  box(world,0x31444f,0,.56,-2.011,8,1.11,.13);
  for(const x of [-2.31,2.49]) {
    box(world,0x53636c,x,.99,-1.75,.73,1.97,.54);
    for(const y of [.39,1.04,1.69]) {
      box(world,0x627882,x,y,-1.463,.64,.54,.06);
      box(world,brass,x,y+.10,-1.426,.18,.024,.026);
    }
  }
  table(world,.14,-.31,2.28,.91,0x4f5662,.94);
  const monitor=group(world,.18,1.49,-.46);
  box(monitor,0x29363e,0,0,0,1.28,.858,.084);
  box(monitor,0x434c55,0,-.40,-.089,.15,.30,.15);
  box(monitor,0x434c55,0,-.54,.06,.37,.035,.19);
  const screen=picture(monitor,null,0,.03,.045,1.19,.69);
  const tag=sign(monitor,["CAM 02  •  CORRIDOR ARCHIVE"],{x:0,y:-.336,z:.047,w:1.18,h:.105,bg:"#172830",fg:"#d8eddf",font:61});
  const scarf=group(world,.82,1.02,.07);
  for(let i=0;i<5;i++) box(scarf,i%2?0xd5ad3f:0xe9c65e,0,.002*i,i*.034,.42-i*.021,.019,.085-i*.006).rotation.y=-.12;
  const card=photo(world,.30,1.24,.182,true,.42);
  const reply=group(world,.30,1.24,.182);
  box(reply,0xd5c2a4,0,0,0,.43,.29,.018);
  sign(reply,["ROSE","Call when you’re ready."],{x:0,y:0,z:.011,w:.413,h:.27,font:69});
  const device=group(world,-.33,1.19,.11);
  box(device,0x27343c,0,0,0,.25,.43,.035);
  sign(device,["CROPPED CLIP"],{x:0,y:.143,z:.022,w:.218,h:.084,bg:"#354452",fg:"#cadad9",font:74});
  sign(device,["FROM: UNCLE"],{x:0,y:-.143,z:.022,w:.218,h:.084,bg:"#354452",fg:"#cadad9",font:74});
  const crop=picture(device,null,0,0,.022,.218,.194);
  const cropUV=crop.geometry.getAttribute("uv");
  for(let i=0;i<cropUV.count;i++) cropUV.setX(i,.44+cropUV.getX(i)*.39);
  bulb(world,-1.11,1.78,-.75,0xffce96,13,3.2);
  const connieActor=character(world,"mom",connie);
  box(connieActor.chest,0xe6b947,0,.51,.15,.19,.055,.031).rotation.z=.12;
  box(connieActor.chest,0xd4a138,.077,.423,.154,.056,.201,.025).rotation.z=.17;
  return {world,monitor,screen,tag,scarf,card,reply,device,crop,
    june:character(world,"mom",june),daniel:character(world,"staff",daniel),connie:connieActor};
}
