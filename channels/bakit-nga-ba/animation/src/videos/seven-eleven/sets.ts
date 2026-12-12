import * as THREE from "three";
import { makeToonMaterial, type StageSetHandle } from "../../engine";

const paint = (color: string) => makeToonMaterial({ color, blotch: .027 });
const boxGeometry = new THREE.BoxGeometry();
const ballGeometry = new THREE.SphereGeometry(1, 16, 10);
const ease = THREE.MathUtils.smootherstep;

const pi = Math.PI;

type Vec = [number, number, number];
function group(parent: THREE.Group, x = 0, y = 0, z = 0) {
  const result = new THREE.Group();
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}
function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  size: Vec, pos: Vec) {
  const obj = new THREE.Mesh(geometry, material);
  obj.scale.set(...size);
  obj.position.set(...pos);
  obj.castShadow = obj.receiveShadow = !material.transparent;
  parent.add(obj);
  return obj;
}
function box(parent: THREE.Group, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
  return mesh(parent, boxGeometry, m, [w, h, d], [x, y, z]);
}
function ball(parent: THREE.Group, m: THREE.Material, size: Vec, pos: Vec) {
  return mesh(parent, ballGeometry, m, size, pos);
}
function cylinder(parent: THREE.Group, m: THREE.Material, top: number, bottom: number, h: number,
  x: number, y: number, z: number, open = false) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, h, 32, 1, open), m, [1, 1, 1], [x, y, z]);
}
function stage(id: string): StageSetHandle {
  return { id, group: new THREE.Group(), sockets: {}, practicals: [] };
}
const ink=paint("#20304a"), paper=paint("#fff4dc"),red=paint("#e74539"),gold=paint("#ffbd33"),blue=paint("#2187ad"),mint=paint("#58c6ba");

function sign(g:THREE.Group,str:string,w:number,h:number,x:number,y:number,z:number,bg="#192842",fg="#fff7dc"){
 const c=document.createElement("canvas");c.width=512;c.height=Math.round(512*h/w);
 const ctx=c.getContext("2d")!;
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,c.height);
 ctx.font="900 "+c.height*.79+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=fg;ctx.fillText(str,256,c.height*.54,460);
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
 return mesh(g,new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map,toneMapped:false}),[w,h,1],[x,y,z]);
}
const glow=(color:string)=>new THREE.MeshBasicMaterial({color,toneMapped:false});
const cream=glow("#fff2cc"), green=glow("#00876a"), orange=glow("#ff8522"), ruby=glow("#ed372e");
function shelves(g:THREE.Group,z:number){
 box(g,paint("#246271"),6,3,.1,0,1.5,z);
 for(let j=0;j<4;j++){
  const y=.32+j*.49;
  box(g,paper,5,.075,.33,0,y,z+.16);
  for(let i=-6;i<=6;i++){
   const h=.24+.055*((i+6+j)%3);
   box(g,[gold,mint,paper,red,blue][(i+6+2*j)%5],.27,h,.18,i*.34,y+.04+h/2,z+.2);
  }
 }
}
function counter(){
 const set=stage("counter"),g=set.group;
 shelves(g,-1.15);
 box(g,green,5,2,.3,0,2.91,-1);
 for(const x of [-.78,.78])box(g,cream,.96,.09,.22,x,2.14,-.74);
 box(g,ink,4,1,.62,0,.5,.64);
 box(g,gold,4,.08,.67,0,.97,.64);
 box(g,mint,4,.52,.65,0,.61,.64);
 const balls=[gold,red].map((m,i)=>{
  const b=group(g);
  ball(b,m,[.18,.18,.18],[0,0,0]);
  ball(b,cream,[.123,.123,.036],[0,0,.148]);
  sign(b,i?"11":"7",.166,.152,0,0,.186,"#fff2cc","#22223c");
  return b;
 });
 const cake=group(g,0,1.01,.65);
 cylinder(cake,red,.31,.31,.21,0,.11,0);
 cylinder(cake,paper,.32,.32,.07,0,.23,0);
 for(const x of [-.16,0,.16]){
  cylinder(cake,blue,.018,.018,.16,x,.34,0);
  ball(cake,gold,[.035,.067,.035],[x,.48,0]);
 }
 const shops=[-.29,0,.29].map(x=>{
  const b=group(g,x,1.01,.7);
  box(b,paper,.242,.21,.21,0,.105,0);
  box(b,blue,.12,.15,.03,0,.08,.11);
  box(b,ruby,.27,.065,.25,0,.21,0);
  box(b,green,.26,.032,.25,0,.16,0);
  return b;
 });
 set.onTick=t=>{
  cake.visible=t>=31.8&&t<34.45;
  cake.scale.setScalar(ease(t,31.8,32.55));
  shops.forEach((b,i)=>b.scale.setScalar(t>=80.65?0:ease(t,34.45+i*.48,34.92+i*.48)));
  balls.forEach((b,i)=>{
   b.visible=t<31.8||t>=80.65;
   const u=t>=29&&t<32?t-29:t;
   const hop=Math.max(0,u-i*.29);
   const arc=Math.abs(Math.sin(hop*5))*Math.exp(-hop*1.45);
   b.position.set((i?1:-1)*(.204+.13*arc)*(t>=29&&t<32?Math.cos(pi*ease(u,.24,1.46)):1),1.19+.52*arc+(t>=29&&t<32&&i?.42*Math.sin(pi*ease(u,.24,1.46)):0),.64);
   b.rotation.z=(i?1:-1)*arc;
  });
 };
 return set;
}
function marquee(g:THREE.Group,y:number){
 const b=group(g,0,y,0);
 box(b,ink,4.84,.94,.3,0,0,0);
 box(b,cream,4.76,.84,.31,0,0,0);
 [orange,green,ruby].forEach((m,i)=>box(b,m,4.76,.155,.04,0,.19-i*.19,.17));
 box(b,green,1.68,.81,.09,0,0,.21);
 sign(b,"7-ELEVEN",1.57,.61,0,0,.26,"#fffdf1","#00795e");
 return b;
}
function street(){
 const set=stage("street"),g=set.group;
 const sky=glow("#17244b");
 box(g,sky,60,30,.1,0,5,-6);
 for(let i=-10;i<=10;i++){
  const h=2.83+1.12*Math.cos(i*3);
  box(g,ink,1.08,h,1,i*1.1,h/2,-4);
  box(g,cream,.22,.19,.08,i*1.1,h-.32,-3.47);
 }
 box(g,ink,40,.14,30,0,-.18,0);
 box(g,paint("#778497"),6,.15,2,0,-.075,.38);
 shelves(g,-1.25);
 box(g,ink,4.7,.21,1.7,0,2.25,-.53);
 const lamps=glow("#fff3bc");
 const doors=[-1,1].map(s=>{
  box(g,green,.31,2.32,1.36,s*2.15,1.16,-.66);
  box(g,lamps,1.94,.14,.4,s,2.09,-.19);
  const d=group(g);
  for(const x of [-.46,.46])box(d,ink,.056,2.08,.06,x,1.04,0);
  box(d,green,.94,.13,.06,0,.92,0);
  box(d,paper,.052,.43,.08,-s*.36,1.14,.05);
  return d;
 });
 const board=marquee(g,2.78);
 const alt=sign(g,"24 / 7",1.58,.63,0,2.78,.28,"#fffdf1","#d43221");
 const shutter=group(g,0,2.24,.14);
 box(shutter,paint("#677687"),4,2.24,.1,0,-1.12,0);
 for(let i=1;i<14;i++)box(shutter,ink,4,.025,.05,0,-.16*i,.06);
 const grocery=sign(g,"GROCERY",2.2,.73,0,2.78,.29);
 const dial=group(g,0,4.15,0);
 box(g,ink,.13,1,.14,0,3.45,-.1);
 ball(dial,ink,[.7,.7,.09],[0,0,0]);
 ball(dial,cream,[.635,.635,.06],[0,0,.05]);
 for(let i=1;i<=12;i++){
  const a=i*pi/6;
  sign(dial,String(i),.164,.145,.514*Math.sin(a),.514*Math.cos(a),.12,"#fff2cc","#142842");
 }
 const hour=group(dial),minute=group(dial);
 box(hour,ruby,.065,.37,.02,0,.155,.15);
 box(minute,ink,.033,.46,.02,0,.19,.17);
 ball(dial,ink,[.066,.066,.03],[0,0,.19]);
 const week=Array.from({length:7},(_,i)=>ball(g,gold,[.098,.098,.098],[(i-3)*.32,3.37,.14]));
 const sunlight=glow("#fff2cc"); ball(g,sunlight,[.32,.32,.32],[.84,4.84,-.7]);
 set.onTick=t=>{
  const open=t<20?ease(t,4.45,5.95):t<61?ease(t,24.21,25.54):ease(t,61,62.49);
  doors.forEach((d,i)=>d.position.x=(i?1:-1)*(.49+.88*open));
  const flip=ease(t,11.58,12.42)-ease(t,14.6,15.42);
  board.scale.y=Math.max(.025,Math.abs(Math.cos(pi*flip)));
  alt.visible=flip>.5;alt.scale.y=board.scale.y;
  grocery.visible=t>=57.43&&t<60.9;
  shutter.scale.y=ease(t,57.8,60.1)-ease(t,61,62.42);
  shutter.visible=shutter.scale.y>0;
  const hours=t<37?1.5+.5*ease(t,21.52,22.93):t<57?2-19*ease(t,37.25,40.8):7+16*ease(t,64,65.45)+48*ease(t,67.7,74.8);
  hour.rotation.z=-hours*pi/6;minute.rotation.z=-hours*2*pi;
  const day=t>57&&t<75?Math.max(0,Math.cos((hours-12)*pi/12)):0;
  sky.color.set("#192950").lerp(new THREE.Color("#75dcff"),day);
  sunlight.color.set(day>.1?"#ffca43":"#fff2cc");
  lamps.color.set(t>=24&&t<24.43?"#425268":"#fff3bc");
  week.forEach((b,i)=>b.scale.setScalar(.098*(ease(t,65.6+i*.205,65.88+i*.205)-ease(t,68,68.5))));
 };
 return set;
}
function dock(){
 const set=stage("dock"),g=set.group;
 const oak=paint("#985335"),sand=paint("#db9a54");
 box(g,glow("#93daed"),40,20,.1,0,4,-5);
 box(g,sand,40,.15,30,0,-.14,0);
 for(let i=-6;i<=6;i++){
  box(g,i%2?oak:sand,.38,2.94,.15,i*.39,1.47,-1);
  box(g,i%2?sand:oak,.38,.13,1.65,i*.39,.945,.14);
 }
 box(g,ink,4,1.78,.1,0,1.57,-.83);
 for(const x of [-2,2]){
  box(g,oak,.21,3.33,.21,x,1.66,.45);
  box(g,sand,.16,1.05,.17,x*.83,2.87,.45).rotation.z=-Math.sign(x)*.8;
 }
 box(g,red,5.23,.19,2.37,0,3.31,-.09);
 box(g,oak,4.71,1,.19,0,.5,.38);
 for(let i=-2;i<=2;i++)box(g,sand,.86,.78,.12,i*.91,.51,.53);
 const old=group(g,0,2.73,.35);
 box(old,oak,3.3,.84,.18,0,0,0);
 sign(old,"TOTE'M",2.63,.67,0,0,.1,"#75332a","#ffe6aa");
 const fresh=marquee(g,2.73);
 const ice=group(g,-.34,1.22,.63);
 box(ice,glow("#82dced"),.44,.42,.39,0,0,0);
 box(ice,glow("#d2ffff"),.44,.09,.4,0,.163,0);
 for(const x of [-.12,.02])box(ice,cream,.04,.19,.015,x,0,.203).rotation.z=-.45;
 const milk=group(g,.01,1.01,.68);
 cylinder(milk,paper,.097,.097,.31,0,.155,0);
 cylinder(milk,paper,.05,.097,.102,0,.36,0);
 cylinder(milk,red,.056,.056,.051,0,.43,0);
 cylinder(milk,blue,.099,.099,.105,0,.16,0);
 const bread=group(g,.37,1.13,.64);
 ball(bread,sand,[.24,.14,.134],[0,0,0]);
 for(const x of [-.105,0,.105])ball(bread,gold,[.022,.054,.034],[x,.091,.08]).rotation.z=-.36;
 set.onTick=t=>{
  old.position.y=2.73+3*ease(t,51.25,52.85);
  fresh.position.y=2.73+3*(1-ease(t,52.93,54.1));
  ice.position.x=-.34-1.21*(1-ease(t,43.85,45.58));
  milk.visible=t>=46.1; bread.visible=t>=46.78; milk.position.y=1.01+.65*(1-ease(t,46.12,46.78));
  bread.position.y=1.14+.65*(1-ease(t,46.78,47.51));
 };
 return set;
}
export function buildSets(){return [counter(),street(),dock()]}
