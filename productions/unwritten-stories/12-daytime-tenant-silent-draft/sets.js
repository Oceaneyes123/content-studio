import * as T from "three";
import { ball, boards, box, bulb, chair, character, cylinder, group, mesh, phone, plankDoor, scene, sign, table, wall } from "../_silent-preview/stage.js";

const oak=0xb58a5f;
const blue=0x427b84;
const dry=0xceb89d;
const renter={jacket:0x284c64,shirt:0x355971,hair:0x211e20,skin:0xa5694b};
const daytime={jacket:0x718951,shirt:0xb4aa74,hair:0x382a26,skin:0xcc9471,openJacket:true};
const landlord={jacket:0x925d36,shirt:0xd5b788,hair:0x575050,hairAccent:0x8a8279,skin:0x9d7663,beard:false};

export function key(parent,x,y,z,color=0x25628a) {
  const item=group(parent,x,y,z);
  cylinder(item,color,-.067,0,0,.049,.048,.027,8).rotation.x=Math.PI/2;
  mesh(item,new T.TorusGeometry(.022,.005,6,10),0xa58b64,-.067,0,.017);
  box(item,0xd4b97b,.017,0,0,.127,.026,.015);
  for(const [x,w] of [[.023,.027],[.069,.023]]) box(item,0xc2a469,x,-.018,0,w,.017,.013);
  return item;
}
function paper(parent,{x,y,z,w,h,lines,bg="#e3cfaa",fg="#314b49",font=55}) {
  const item=group(parent,x,y,z);
  box(item,0xdbc9a9,0,0,0,w,h,.017);
  sign(item,lines,{x:0,y:0,z:.011,w:w*.967,h:h*.952,bg,fg,font});
  return item;
}
function toaster(parent) {
  const base=group(parent,.93,.998,-1.36);
  box(base,0x8bafab,0,.11,0,.38,.22,.26);
  for(const x of [-.085,.085]) {
    box(base,0x35484a,x,.225,0,.041,.012,.166);
    box(base,0xb0c0ab,x,.232,-.105,.054,.011,.021);
  }
  box(base,0x476a6b,.20,.14,.011,.028,.035,.048);
  return base;
}
function breakfast(parent) {
  const breakfast=group(parent,.61,.9,.029);
  cylinder(breakfast,0xe5dac1,0,0,0,.206,.198,.027,18);
  cylinder(breakfast,0xb2b9ae,0,.014,0,.163,.163,.011,18);
  const bread=group(breakfast,-.023,.04,0);
  box(bread,0xa46c40,0,0,0,.192,.04,.162).rotation.y=.12;
  box(bread,0xd8aa67,0,.023,0,.167,.014,.143).rotation.y=.12;
  box(bread,0xeac986,-.026,.033,.005,.061,.007,.089).rotation.y=.13;
  const knife=group(breakfast,.24,.038,-.04);
  box(knife,0x9ba6a4,0,0,-.077,.029,.013,.14);
  box(knife,0x465660,0,0,.031,.038,.032,.084);
  knife.rotation.y=-.27;
  return {breakfast,bread,knife};
}

export function rental() {
  const world=scene(0x9cafbd,0xb1aa96,0xffe2b1,0xa7d1e2);
  const landingLight=new T.DirectionalLight(0xe2edff,2.40);
  landingLight.position.set(-3.7,4.7,-4.2);
  world.add(landingLight);
  boards(world,[0xbe9b76,0xc4a782,0xb79878,0xcaad8e],{width:8,depth:4.45,z:.99,plank:.36});
  wall(world,0xb8bdad,-3.35,-1.65,1.91,3.15);
  wall(world,0xe0c6a7,.20,-1.65,2.41,3.15);
  wall(world,0xcdb39b,3.30,-1.65,1.94,3.15);
  box(world,0xc9c2ad,-1.78,2.73,-1.65,1.45,.86,.16);
  box(world,0xc9c2ad,2.0,2.88,-1.65,1.30,.55,.16);
  box(world,0xc9c2ad,2.0,.31,-1.65,1.30,.65,.16);
  const door=plankDoor(world,{x:-2.30,z:-1.51,color:0x427b84});
  // The same hinge and knob are visible from the landing and from the kitchen.
  cylinder(door.hinge,0xcfa369,.98,.99,-.102,.038,.038,.12,8).rotation.x=Math.PI/2;
  const externalNumber=sign(door.hinge,["3"],{x:.58,y:1.79,z:-.079,w:.18,h:.20,bg:"#315a64",fg:"#f6dea5",font:185});
  externalNumber.rotation.y=Math.PI;
  sign(world,["UNIT 3"],{x:-.84,y:1.81,z:-1.749,w:.45,h:.16,bg:"#415f64",fg:"#f6dea5",font:92}).rotation.y=Math.PI;
  box(world,0x776c67,0,.006,-2.53,7.90,.11,1.64);
  table(world,-.37,-2.66,.90,.40,0x866b59,.49);
  box(world,0x4b656e,-1.77,.066,-2.05,.90,.022,.55);
  for(let i=0;i<8;i++) {
    box(world,0x8c8f89,2.10,-.178-i*.169,-2.94-i*.31,2.10,.27,.33);
    box(world,0xb0b7ae,2.1,-.036-i*.169,-2.94-i*.31,2.12,.036,.34);
    box(world,0x5a6f70,3.13,.44-i*.169,-2.94-i*.31,.04,.96,.045);
  }
  box(world,0x627d7b,3.13,.79,-4.1,.075,.068,2.55).rotation.x=-.46;
  box(world,0x5f5150,-1.71,.014,-.99,.93,.03,.48);
  for(let i=0;i<17;i++) for(let j=0;j<3;j++) box(world,(i+j)%3?0x80a4a0:0xa6b6a8,-.90+i*.282,1.104+j*.151,-1.558,.268,.134,.029);
  box(world,0xe1ccac,.53,.494,-1.37,2.65,1.0,.58);
  box(world,0x949a91,.53,1.00,-1.37,2.70,.07,.69);
  for(let i=0;i<5;i++) {
    box(world,0xc3ab88,-.55+i*.53,.46,-1.056,.49,.80,.04);
    box(world,blue,-.40+i*.53,.71,-1.028,.087,.016,.025);
  }
  box(world,0xc5cfc6,2.85,.861,-1.10,.73,1.72,.64);
  box(world,0xb3c6bc,2.85,1.09,-.767,.70,1.20,.04);
  box(world,0x617c77,2.63,.76,-.732,.041,.17,.037);
  for(const x of [1.89,2.43]) box(world,oak,x,.55,-1.20,.057,1.11,.51);
  for(const y of [.30,1.07]) box(world,oak,2.16,y,-1.20,.55,.052,.51);
  box(world,0x655e57,2.16,.66,-1.427,.54,.89,.041);
  bulb(world,2.12,.89,-.89,0xffe0aa,4,1.6);
  const cupboard=group(world,1.887,.25,-.918);
  box(cupboard,0xc8ae91,.268,.40,0,.53,.85,.049);
  box(cupboard,blue,.425,.51,.054,.057,.020,.027);
  const laptop=group(world,2.12,.44,-.89);
  box(laptop,0x697a82,0,0,-.09,.339,.045,.277);
  box(laptop,0x354350,0,.103,-.189,.338,.209,.030).rotation.x=-.19;
  for(let i=0;i<4;i++) box(laptop,0xa6a899,0,.026,-.042-i*.026,.27,.008,.013);
  cylinder(laptop,0x303a47,.13,.04,-.085,.052,.052,.034,12);
  sign(world,["PERSONAL"],{x:2.15,y:1.11,z:-.886,w:.39,h:.139,bg:"#6d665a",fg:"#f5e2b4",font:84});
  for(const h of [.64,2.56]) box(world,oak,2.00,h,-1.53,1.27,.056,.18);
  for(const x of [1.34,2.66]) box(world,oak,x,1.59,-1.52,.055,1.94,.18);
  box(world,0x719396,2.0,1.62,-1.62,1.29,1.86,.021);
  box(world,0x9ec1c1,2.0,1.62,-1.605,1.27,1.82,.010);
  box(world,oak,2.0,1.62,-1.49,.044,1.91,.11);
  box(world,oak,2.0,1.49,-1.49,1.28,.044,.11);
  const plant=group(world,3.05,0,-.36);
  cylinder(plant,0xa87050,0,.24,0,.28,.21,.47,10);
  for(let i=0;i<8;i++) ball(plant,i%2?0x5c845c:0x759761,Math.sin(i*4)*.20,.52+i%4*.09,Math.cos(i*4)*.15,.12,.26,.08);
  const dining=table(world,.55,.15,1.56,.81,oak,.85);
  const guestChair=chair(world,.82,-.64,0x59827b);
  const renterChair=chair(world,.09,1.01,0x59757e);
  renterChair.rotation.y=Math.PI;
  const meal=breakfast(world);
  const eggs=group(world,-.03,.93,.32);
  box(eggs,0xb9a98d,0,0,0,.34,.08,.19);
  for(const x of [-.110,0,.110]) for(const z of [-.041,.041]) ball(eggs,0xe1c9b1,x,.068,z,.042,.058,.039);
  const towel=group(world,.34,1.038,-1.30);
  for(let i=0;i<4;i++) box(towel,i%2?0x84938d:0xa3afa4,0,i*.015,0,.35-i*.024,.024,.21-i*.013);
  const papers=[
    paper(world,{x:.38,y:1.13,z:.24,w:.59,h:.38,lines:["UNIT 3  •  LEASE RECEIPT","FULL MONTH","PAID TO COLIN"]}),
    paper(world,{x:1.01,y:1.13,z:.24,w:.59,h:.38,lines:["UNIT 3  •  DAY USE","WEEKDAYS 8:45–4:15","PAID TO COLIN"],bg:"#e8d4a8",fg:"#665038"}),
    paper(world,{x:-1.55,y:1.23,z:-2.35,w:.62,h:.39,lines:["REFUND FORM","TENANT CANCELED MONDAY","SIGN HERE"],fg:"#70443f"}),
    paper(world,{x:-1.07,y:1.22,z:-2.35,w:.62,h:.38,lines:["REFUND NOTE","UNIT 3 • DOUBLE BOOKING","COLIN"],fg:"#405a54"}),
  ];
  const application=paper(world,{x:.56,y:1.19,z:.26,w:.69,h:.39,lines:["UNIT 3  •  APPLICATION","WAREHOUSE SHIFT","OUT BY 7:30 A.M."]});
  const mobile=phone(world,1.10,1.26,.29,.275);
  sign(mobile.item,["UNIT 3","RENT PAID","8:45–4:15","COLIN"],{x:0,y:0,z:.038,w:mobile.w,h:mobile.h,bg:"#253f46",fg:"#e9ecd5",font:102});
  const ownerPhone=phone(world,.35,1.28,.28,.30);
  const callGraphic=sign(ownerPhone.item,["SPEAKER CALL","Colin"],{x:0,y:0,z:.038,w:ownerPhone.w,h:ownerPhone.h,bg:"#385459",fg:"#e3efd9",font:125});
  const cameraGraphic=sign(ownerPhone.item,["CAMERA","◯"],{x:0,y:0,z:.038,w:ownerPhone.w,h:ownerPhone.h,bg:"#303c47",fg:"#dbe9e6",font:110});
  const pen=group(world,-.49,1.1,-2.77);
  cylinder(pen,0x304050,0,0,0,.012,.013,.151,8);
  cylinder(pen,0xb5a276,0,-.085,0,.010,.003,.024,8);
  const keys=[key(world,-2.13,.98,-1.64),key(world,-2.13,.98,-1.64),key(world,-2.13,.98,-1.64,0x845436)];
  bulb(world,2.26,2.39,-1.48,0xffdb9a,16,4.50);
  return {world,door,keys,cupboard,laptop,dining,guestChair,renterChair,eggs,towel,papers,application,mobile,ownerPhone,callGraphic,cameraGraphic,pen,...meal,
    eli:character(world,"staff",renter),tomas:character(world,"dad",daytime),colin:character(world,"staff",landlord)};
}
export function shiftStop() {
  const world=scene(0x557688,0x889293,0xd6e9ef,0xa1c3d2);
  wall(world,0x658795,0,-1.92,10);
  for(let i=-8;i<=8;i++) box(world,0x537786,i*.42,1.65,-1.831,.031,3.3,.03);
  box(world,0x374954,1.24,1.28,-1.78,2.18,2.57,.12);
  for(let i=0;i<11;i++) box(world,0x576e78,1.24,.14+i*.227,-1.707,2.19,.032,.025);
  for(const x of [.36,2.12]) box(world,0xddbb71,x,.561,-1.51,.079,1.10,.08);
  const roster=paper(world,{x:-.80,y:1.64,z:-1.80,w:1.23,h:.63,lines:["FRIDAY  •  WAREHOUSE","MORNING SHIFT CANCELED"],bg:"#25404f",fg:"#f6d8a2",font:58});
  for(const x of [-2.66,3.20]) {
    box(world,0xb0966d,x,.29,-1.45,.74,.57,.60);
    box(world,0x8e7a5e,x+.29,.56,-1.35,.62,.53,.46);
  }
  return {world,roster,eli:character(world,"staff",renter)};
}
