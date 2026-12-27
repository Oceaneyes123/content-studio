import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { ease, mix, mount } from "../_silent-preview/player.js";
import { boards, box, bulb, chair, character, cup, display, group, hide, phone, picture, plankDoor, scene, sign, stick, table, walk, wall } from "../_silent-preview/stage.js";
import { lobby } from "./sets.js";

const lobbySet = lobby();
const { world: hotel, june, daniel, boss, staffPhoto, grad, tablet, paper, handset, exit } = lobbySet;
const wood = 0x76604f;
const green = 0x5d955d;
sign(hotel,["BELLWEATHER HOTEL"],{x:-.51,y:2.11,z:-2.408,w:2.72,h:.45,bg:"#4f4659",fg:"#f3d6a9",font:62});
sign(tablet,["ASSIGNMENT CANCELED","MONDAY  •  DANIEL"],{x:0,y:0,z:.038,w:.61,h:.40,bg:"#342737",fg:"#f8b9af",font:63});
const receipt = sign(hotel,["BELLWEATHER HOTEL","DANIEL  •  A-184"],{x:-.37,y:1.28,z:.32,w:.56,h:.33,font:68});
const letter = sign(hotel,["FROM DANIEL","PLEASE WATCH THE LAST CLIP"],{x:.22,y:1.26,z:.32,w:.59,h:.36,font:58});
const trip = group(hotel,.85,0,.48);
box(trip,0x504947,0,.29,0,.43,.54,.31);
box(trip,0x9c8e6a,0,.59,0,.18,.035,.065);
sign(trip,["CHICAGO"],{x:0,y:.34,z:.159,w:.25,h:.10,font:88});
const phoneReview=phone(hotel,.17,1.47,.34,.33);
const phoneCaption=sign(phoneReview.item,["WEDDING VIDEO"],{x:0,y:.21,z:.039,w:.285,h:.095,bg:"#37474c",fg:"#ead8a7",font:72});
const phoneInset=picture(phoneReview.item,null,0,-.03,.038,.288,.25);
const weddingVideo=display(560,340);

const ballroom=scene(0x635967,0x8e7a74,0xffdab0,0xb9b7d4);
wall(ballroom,0x776371,-3.13,-2.55,2.4);
wall(ballroom,0x776371,0,-2.55,3.10);
wall(ballroom,0x776371,3.10,-2.55,2.46);
box(ballroom,0x776371,0,2.78,-2.55,8.7,1.1,.14);
const luggage=plankDoor(ballroom,{x:-2.49,z:-2.46,color:0x80624d,label:"LUGGAGE"});
const street=plankDoor(ballroom,{x:1.54,z:-2.46,color:0x465c6f,label:"STREET"});
box(ballroom,0x6e4f5c,0,.019,-.64,4.95,.025,3.12);
for(const x of [-2.32,2.32]) box(ballroom,0xc6a771,x,.033,-.64,.030,.012,3.05);
box(ballroom,0x827084,-.82,1.45,-.81,.30,2.9,.31);
const counter=table(ballroom,.42,-2.0,1.10,.60,0x5a4859,1.04);
const receiving = group(ballroom,0,0,2.43);
receiving.rotation.y=Math.PI;
box(receiving,0x9c8e8d,0,1.56,-.19,7.42,3.12,.15);
const mark=box(receiving,0xc5a8a0,0,1.57,-.102,4.65,1.73,.025);
const gilded=group(receiving,0,1.57,0);
for(const x of [-2.28,2.28]) box(gilded,0xc8a062,x,0,0,.083,1.75,.08);
for(const y of [-.858,.858]) box(gilded,0xc8a062,0,y,0,4.64,.080,.08);
const glass=new Reflector(new T.PlaneGeometry(4.48,1.61),{color:0xe8dac4,textureWidth:768,textureHeight:512});
gilded.add(glass);
const ballroomActors={
 rose:character(ballroom,"mom",{jacket:0xa8444d,shirt:0xe2c8aa,skin:0xc98761}),
 connie:character(ballroom,"mom",{jacket:0x735442,shirt:0x718969,skin:0xd09b73}),
 bride:character(ballroom,"mom",{jacket:0xf3e4d0,shirt:0xf3e4d0,pants:0xe2d5ce}),
 father:character(ballroom,"dad",{jacket:0x354559,shirt:0xe9d9bc}),
 june:character(ballroom,"mom",{jacket:0x724f72,shirt:0xe5c8ad,skin:0xa36753}),
 daniel:character(ballroom,"staff",{jacket:0x435d61,skin:0xbb8159}),
 boss:character(ballroom,"dad",{jacket:0x2a344b,skin:0x926d5a}),
};
box(ballroomActors.connie.chest,green,.01,.48,.15,.26,.053,.042);
box(ballroomActors.connie.chest,green,.067,.402,.147,.065,.18,.035);
const cart=group(ballroom,-1.64,0,-1.52);
box(cart,0xab8d52,0,.21,0,.76,.093,.57);
for(const x of [-.33,.33]) box(cart,0xb18e52,x,.72,-.27,.04,1.07,.04);
box(cart,0xb18e52,0,1.25,-.27,.72,.043,.043);
const garments=group(cart);
for(let i=0;i<6;i++) box(garments,i%2?0x475c83:0x657bac,-.28+i*.11,.68,.04,.088,.78,.39);
const scarf=group(ballroom,-2.52,.68,-1.53);
for(let i=0;i<3;i++) box(scarf,i%2?0x83a377:green,i*.044,-i*.043,.04,.17,.13,.019);
const boiler=box(ballroom,0x6e635f,-2.61,.50,-1.60,.35,.44,.18);
const tea=cup(ballroom,0xd7c7a7,-2.26,.52,-1.65);

const flat=scene(0x8b847f,0xa78365,0xffdbaa,0xd6d7e1);
boards(flat,[0xb3906c,0xc49f7d,0xb89776]);
wall(flat,0xb4a59b,0,-1.98,8);
for(const x of [.78,1.76]) box(flat,wood,x,.76,-1.22,.08,1.52,.51);
for(const y of [.09,.61,1.27]) box(flat,wood,1.27,y,-1.22,1.04,.06,.48);
box(flat,0x7e6859,.63,.034,-.48,1.14,.066,.22);
box(flat,0xba9272,-1.48,.45,-1.30,.68,.90,.59);
bulb(flat,-1.43,1.52,-1.22,0xffba75,10);
const instructions=sign(flat,["BOOKCASE","STEP THREE"],{x:.12,y:.035,z:-.55,w:.56,h:.40,font:88});
instructions.rotation.x=-Math.PI/2;
const flatJune=character(flat,"mom",{jacket:0x724f72,shirt:0xe5c8ad,skin:0xa36753});
const flatDaniel=character(flat,"staff",{jacket:0x435d61,skin:0xbb8159});
const call=phone(flat,.11,.95,-.09,.26);
const callLabel=sign(call.item,["ROSE","DANIEL"],{x:0,y:0,z:.039,w:call.w,h:call.h,bg:"#3e4b58",fg:"#f2ddc8",font:112});

const rows=[["front","Three nights at the desk"],["cancel","The manager’s denial"],["lift","Daniel takes the photograph"],["exit","June intercepts Daniel"],["exit","June asks for it back"],["photos","Powdered sugar on the glass"],["photos","Rose in the staff picture"],["photos","Rose at graduation"],["talk","Daniel names his sister"],["talk","The manager closes in"],["talk","June asks about the hours"],["paper","The assignment sheet"],["paper","The two copies match"],["cancel","Daniel canceled on Monday"],["train","Daniel rehearses the breakfast speech"],["talk","June asks why he stayed"],["letter","The returned letter"],["letter","June’s reply"],["paper","Friday was his last chance"],["phone","The missing end of the clip"],["suitcase","Chicago train ticket"],["talk","June keeps the manager present"],["phone","Daniel puts down the phone"],["dance","The bride, her father and Rose"],["pillar","The earlier clip stops at the pillar"],["plan","Luggage left, street right"],["plan","June’s old line of sight"],["dance","The longer dance clip"],["bags","Six blue garment bags"],["hand","June recognizes her hand"],["plan","June remembers the luggage route"],["phone","June replays the video"],["bags","The reflected cart goes right"],["plan","June looks at the door on the left"],["mirror","The guest’s viewpoint"],["mirror","Gold beside the bride"],["mark","The empty outline on the wall"],["storage","The mirror comes out of storage"],["test","June starts the cart test"],["phone","Daniel plays the new clip"],["replay","The cart reaches the luggage room"],["mirror","The reflection explains the route"],["scarf","A green scarf meets Rose"],["photos","The scarf matches the staff picture"],["talk","Daniel explains why he took it"],["radiator","Connie’s scarf on the radiator"],["scarf","Connie at the side door"],["talk","Daniel asks for the number"],["tea","Tea in the luggage room"],["call","June calls the detective"],["suitcase","The train leaves without June"],["flat","The detective calls Chicago"],["instructions","The unfinished bookcase"],["bay","Connie’s shuttle at the loading bay"],["flat","Rose asks about her father"],["flat","Daniel has his own place"],["flat","Rose asks June to stay"],["flat","Daniel answers"],["instructions","Rose remembers the doughnuts"],["flat","Daniel remembers the sugar"],["instructions","June leaves the call"]];
const patterns={
 front:[[2.53,1.76,2.57],[.02,1.33,-.29],36],
 cancel:[[-1.70,1.54,1.57],[-.83,1.35,.52],40],
 lift:[[2.06,1.62,-.41],[1.04,1.51,-1.92],32],
 exit:[[1.94,1.68,.55],[2.93,1.37,-1.68],36],
 photos:[[.57,1.52,1.62],[.12,1.29,.30],37],
 talk:[[1.56,1.73,1.47],[.01,1.40,-.30],41],
 paper:[[-.21,1.68,1.46],[-.04,1.29,.32],38],
 train:[[-2.38,1.68,1.11],[-.58,1.37,-.36],39],
 letter:[[.84,1.61,1.44],[.22,1.27,.32],41],
 phone:[[.96,1.54,1.36],[.22,1.36,.34],43],
 suitcase:[[1.76,1.0,1.17],[.85,.42,.49],51],
 dance:[[.21,1.56,.91],[.08,1.52,2.43],29],
 pillar:[[1.88,1.61,1.49],[-.75,1.35,-.64],39],
 plan:[[.45,1.92,1.79],[.16,1.29,-1.83],24],
 bags:[[.09,1.54,.84],[.10,1.43,2.43],26],
 hand:[[-2.45,1.18,-.50],[-1.19,.83,-1.55],41],
 mirror:[[.63,1.66,.89],[-.16,1.44,2.41],31],
 mark:[[1.22,1.86,.11],[.02,1.56,2.4],37],
 storage:[[-2.25,1.71,.41],[.08,1.38,2.10],34],
 test:[[2.52,1.48,-.09],[-1.26,1.13,-1.63],30],
 replay:[[.10,1.57,1.09],[.08,1.43,2.42],24],
 scarf:[[-.89,1.62,-.14],[-2.03,1.38,-1.72],39],
 radiator:[[-1.24,1.28,-.18],[-2.58,.65,-1.54],47],
 tea:[[-2.51,1.46,.05],[-2.18,1.04,-1.71],43],
 call:[[1.88,1.70,1.16],[-.18,1.42,-.50],38],
 flat:[[1.61,1.47,.74],[.06,.88,-.49],42],
 instructions:[[-.24,1.42,.68],[.12,.48,-.40],42],
 bay:[[2.42,1.68,.57],[1.76,1.24,-2.34],36],
};
const speech={2:["boss"],5:["june"],9:["daniel"],45:["daniel","daniel","daniel"],60:["daniel","daniel"]};
const takes={};
const shots=rows.map(([key,title],index)=>{
 const [pos,aim,lens]=patterns[key];
 const take=takes[key]=(takes[key]??-1)+1;
 const side=take%2?1:-1;
 const step=Math.floor((take+1)/2);
 return {key,title,pos:[pos[0]+step*.21*side,pos[1]+step*.065,pos[2]+step*.075],aim:[aim[0]-step*.075*side,aim[1],aim[2]],lens:lens-step*.65,move:[side*.14,.024,-.10],speakers:speech[index+1],proof:[3,24,39,41,43,61].includes(index+1)?[.25,.74]:undefined};
});
const pose=[.24,1.16,.32];
function showBallroom(id,t,u){
 hide(...Object.values(ballroomActors));
 mark.visible=id===37;
 gilded.visible=id!==37;
 gilded.position.y=id===38?mix(.56,1.57,ease(.1,.85,u)):1.57;
 luggage.hinge.rotation.y=[39,41,42,54].includes(id)?1.27:0;
 street.hinge.rotation.y=0;
 const filmed=[23,24,25,28,29,30,31,32,33,36,43,44].includes(id);
 const drilling=[39,40,41,42].includes(id);
 cart.visible=filmed||drilling;
 garments.visible=filmed;
 const distance=ease(.04,.88,u);
 cart.position.x=mix(.97,-1.94,distance);
 cart.position.z=-1.62;
 if(filmed&&[23,24,25,28,36,43,44].includes(id)){
   const angle=.6+u*3.0;
   const x=Math.sin(angle)*.19;
   ballroomActors.bride.act(t,.59+x,.30,angle,{reach:[pose,pose]});
   ballroomActors.father.act(t,.97-x,.47,angle+Math.PI,{reach:[pose,pose]});
   ballroomActors.rose.act(t,mix(.47,-1.90,distance),-.95,-1.56,{walk:distance*2.1});
   cart.visible=false;
 }
 if(cart.visible){
   if(drilling) cart.position.z=mix(-1.61,-2.59,ease(.65,1,u));
   ballroomActors.june.act(t,cart.position.x+.55,cart.position.z,-Math.PI/2,{walk:distance*2.2,reach:[[-.18,1.16,.27],[.18,1.16,.27]]});
 }
 if([38,39,40,41,42].includes(id)) ballroomActors.daniel.act(t,.78,1.30,.1,{reach:[null,pose]});
 if(id===38) ballroomActors.boss.act(t,-1.32,2.07,.15,{reach:[pose],bend:.07});
 if([43,44,46,47,49,54].includes(id)) ballroomActors.connie.act(t,-2.12,-1.76,.17,{reach:[null,pose]});
 if(id===49) ballroomActors.rose.act(t,-2.47,-1.52,.40,{sit:true,height:.57,reach:[null,pose]});
 if(id===54) ballroomActors.rose.act(t,mix(.85,2.24,distance),mix(-1.51,-2.50,distance),2.43,{walk:distance});
 scarf.visible=[43,46,47].includes(id);
 boiler.visible=id===46||id===49;
 tea.visible=id===49;
}
function showHotel(id,t,u,shot){
 hide(june,daniel,boss);
 staffPhoto.visible=[1,3,6,7,8,44].includes(id);
 staffPhoto.position.set(1.09,1.82,-2.13);
 staffPhoto.rotation.set(0,0,0);
 staffPhoto.scale.setScalar(1);
 grad.visible=[8,9,44].includes(id);
 grad.position.set(.25,1.27,.46);
 tablet.visible=[2,14].includes(id);
 paper.visible=[12,13,19].includes(id);
 receipt.visible=id===13;
 letter.visible=[17,18].includes(id);
 trip.visible=[21,51].includes(id);
 handset.visible=id===1||id===50;
 phoneReview.item.visible=[20,23,32,40,44].includes(id);
 phoneCaption.visible=phoneReview.item.visible;
 exit.hinge.rotation.y=0;
 lobbySet.badge.visible=false;
 june.act(t,-.72,-.45,.52,{words:shot.speech.june,nod:.07});
 daniel.act(t,.35,-.57,-.23,{words:shot.speech.daniel,reach:[null,pose],gaze:-.14});
 if([1,2,10,12,13,14,22,51].includes(id)) boss.act(t,1.18,.38,-.72,{words:shot.speech.boss,reach:[null,pose]});
 if(id===1) stick(daniel,handset,1,[0,.05,.07]);
 if(id===50) stick(june,handset,1,[.03,.10,.06]);
 if(id===3){
   daniel.act(t,1.10,-1.58,Math.PI,{reach:[null,[.24,mix(1.48,1.08,u),.39]]});
   if(u>.31) stick(daniel,staffPhoto,1,[.12,.13,.03]);
   staffPhoto.visible=u<.89;
 }
 if([4,5].includes(id)){
   walk(june,t,u,[1.84,-.13],[2.98,-1.88],2.73,{words:shot.speech.june});
   daniel.act(t,3.07,-1.74,-.31,{nod:.11});
 }
 if([6,7,8,44].includes(id)) staffPhoto.position.set(-.38,1.36,.43);
 if(phoneReview.item.visible){
   showBallroom(id===40?41:id===44?43:id===32?29:24,t,u);
   weddingVideo.render(ballroom,[.06,1.56,.89],[.08,1.48,2.43],49);
   phoneInset.material.map=weddingVideo.map;
   phoneInset.material.needsUpdate=true;
 }
}
function showFlat(id,t,u,shot){
 hide(flatJune,flatDaniel);
 const ending=id===60;
 if(ending){
   flatDaniel.act(t,.20,-.56,.16,{words:shot.speech.daniel,reach:[null,pose],gaze:.21});
   stick(flatDaniel,call.item,1,[.08,.16,.03]);
 }else{
   flatJune.act(t,-.41,-.63,.23,{height:.54,sit:true,nod:.18,reach:[null,pose]});
   call.item.position.set(.10,.74,-.17);
 }
 call.item.rotation.set(-.12,.09,0);
 callLabel.visible=id!==61;
 call.item.visible=id!==61;
 instructions.visible=[53,59,61].includes(id);
}
const ballroomKeys=new Set(["dance","pillar","plan","bags","hand","mirror","mark","storage","test","replay","scarf","radiator","tea","bay"]);
await mount({script:"./SCRIPT.md",shots,draw({shot,t,progress}){
 const key=shot.key;
 if(ballroomKeys.has(key)){
   showBallroom(shot.id,t,progress);
   return {scene:ballroom,frame:shot,evidence:[shot.title]};
 }
 if(key==="flat"||key==="instructions"){
   showFlat(shot.id,t,progress,shot);
   return {scene:flat,frame:shot,evidence:[shot.title]};
 }
 showHotel(shot.id,t,progress,shot);
 return {scene:hotel,frame:shot,evidence:[shot.title]};
}});
