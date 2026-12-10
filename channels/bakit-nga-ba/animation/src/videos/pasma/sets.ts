import * as T from "three";
import { Batch, NOINK, addHeritageHouse, addStylizedTree, buildInteriorRoom, makeToonMaterial, texPlaster, texWoodPlanks, type StageSetHandle } from "../../engine";
import { CUE, SHOTS } from "./PLAN";

const mat=(color:string)=>makeToonMaterial({color,blotch:.045});
const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
const clamp=(v:number)=>T.MathUtils.clamp(v,0,1);
const box=new T.BoxGeometry(1,1,1);
function group(p:T.Group,x:number,y:number,z:number) {const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function socket(p:T.Group,x:number,y:number,z:number){const s=new T.Object3D();s.position.set(x,y,z);p.add(s);return s;}
function mesh(p:T.Group,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a;}
function block(p:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){const a=mesh(p,box,m,x,y,z);a.scale.set(w,h,d);return a;}

export function buildSets():StageSetHandle[]{
  const cream=mat("#eddbb1"), trim=mat("#75513f"), dark=mat("#27484a"), mint=mat("#80ad9c"), tile=mat("#5099a5"), cobalt=mat("#3c748c"), red=mat("#b85448"), gold=mat("#e9b453"), chalk=mat("#eee4c7"), steel=mat("#7e9aa1"), sky=mat("#81c9d1"), orange=mat("#e38845");
  const wood=makeToonMaterial({map:texWoodPlanks("#9c6745",3,2,26),blotch:.045});
  const waterMat=new T.MeshBasicMaterial({color:"#87dce4",transparent:true,opacity:.68,depthWrite:false});
  const rippleMat=new T.MeshBasicMaterial({color:"#bcecf3",side:T.DoubleSide,transparent:true,opacity:.74,depthWrite:false});
  const droplet=new T.SphereGeometry(1,7,6);
  const ring=new T.RingGeometry(.88,1,22);ring.rotateX(-Math.PI/2);
  function dots(p:T.Group,count:number){return Array.from({length:count},()=>{const a=mesh(p,droplet,waterMat,0,0,0);a.castShadow=false;a.layers.set(NOINK);return a;});}
  function ripples(p:T.Group,count:number){return Array.from({length:count},()=>{const a=mesh(p,ring,rippleMat,0,0,0);a.castShadow=false;a.layers.set(NOINK);return a;});}
  function water(p:T.Group,x:number,y:number,z:number,r:number){const g=new T.CircleGeometry(r,32);g.rotateX(-Math.PI/2);const a=mesh(p,g,new T.MeshBasicMaterial({color:"#5cb3bf"}),x,y,z);a.castShadow=false;return a;}
  function pail(b:Batch,x:number,z:number,r:number,y:number,h:number,co=tile){
    b.cyl(co,r*.92,r*.72,.05,x,y+.025,z,32);
    for(let i=0;i<32;i++){const a=i*Math.PI/16;b.box(i%4===0?mint:co,2*r*Math.sin(Math.PI/32)*1.04,h,.028,x+Math.sin(a)*r,y+h/2,z+Math.cos(a)*r,a);}
    b.add(new T.TorusGeometry(r,.019,7,32),steel,{tr:g=>g.rotateX(Math.PI/2).translate(x,y+h,z)});
  }
  const street=new T.Group(), road=new Batch();
  const pavement=makeToonMaterial({map:texPlaster("#807d84",4,4,18),blotch:.07});
  road.box(pavement,27,.18,22,0,-.09,-3);
  road.box(cream,27,.16,1.3,0,0,-3.88);road.box(trim,27,.085,.16,0,.018,-3.19);
  for(const x of [-1.6,0,1.6])road.box(chalk,.032,.012,4.3,x,.009,-.48);
  for(const z of [-2.63,-1.23,.19,1.67])road.box(chalk,3.17,.012,.032,0,.01,z);
  for(let i=0;i<4;i++)addHeritageHouse(road,street,{x:(i-1.5)*4.1,z:-6.7-(i%2)*.38,width:3.8,depth:4.1,groundH:2.15,upperH:1.95,wallColor:["#dfbd9e","#b7c4a3","#e0b77d","#a6bac1"][i],roofColor:i%2?"#845449":"#9d6861"});
  addStylizedTree(road,street,-4.2,-2.9,1.15);addStylizedTree(road,street,4.8,-4.35,.95);
  road.box(cream,1.17,.085,.76,1.53,.041,-.86);road.cyl(dark,.17,.20,.14,1.31,.15,-.94,18);
  road.cyl(tile,.115,.14,.94,1.31,.58,-.94,18);road.cyl(dark,.16,.145,.12,1.31,1.06,-.94,18);
  road.box(tile,.38,.105,.12,1.49,.96,-.84);road.cyl(tile,.059,.067,.15,1.66,.902,-.83,12);
  const handle=group(street,1.31,1.13,-.94);block(handle,dark,.66,.043,.07,-.29,.015,0);block(handle,steel,.13,.065,.095,-.60,.015,0);
  pail(road,1.65,-.74,.26,.08,.42,red);water(street,1.65,.477,-.74,.244);
  const pump=dots(street,23), pumpRip=ripples(street,3);
  road.flush(street);

  const home=new T.Group(), lamps:StageSetHandle["practicals"]=[];
  const {batch:h}=buildInteriorRoom(home,lamps,{width:10.0,depth:8.8,height:3.76,hasBackWindow:true,wallColor:"#e2c39b",dadoColor:"#7a9c87",pendantLampPos:[-.85,3.22,.53],pendantIntensity:1.1});
  // Open door between the hall and washroom. The actors stay in front of its jambs.
  const zz=-1.05;
  h.box(trim,.15,2.22,.19,-.76,1.12,zz);h.box(trim,.15,2.22,.19,.76,1.12,zz);h.box(trim,1.66,.16,.2,0,2.21,zz);
  h.box(cream,1.3,2.2,.14,-1.46,1.10,zz);h.box(cream,1.16,2.2,.14,1.40,1.10,zz);
  h.box(wood,.07,2.03,1.10,.68,1.03,-1.58);h.box(red,.07,.15,.69,.64,.94,-1.62);h.cyl(gold,.038,.038,.08,.60,1.04,-1.76,12,0,Math.PI/2);
  h.box(tile,1.38,.035,2.32,0,.029,-2.25);h.box(mint,1.4,1.35,.13,0,.68,-3.43);
  for(let i=0;i<7;i++)h.box(cream,.015,1.27,.023,-.61+i*.20,.63,-3.35);
  h.box(steel,.06,.07,.52,.28,1.68,-3.13);h.cyl(steel,.16,.126,.05,.28,1.65,-2.87,20);
  pail(h,-.29,-1.88,.23,.052,.45,cobalt);water(home,-.29,.476,-1.88,.215);
  h.box(wood,.92,.105,.42,-1.29,.45,.32);for(const x of [-1.6,-.99])h.box(trim,.095,.42,.31,x,.21,.32);
  h.box(wood,.35,.056,.38,-.22,.77,.39);h.box(trim,.15,.74,.16,-.22,.37,.39);
  const cup=group(home,-.19,.80,.39);const cupBatch=new Batch();
  cupBatch.cyl(cream,.108,.084,.018,0,.009,0,22);
  for(let i=0;i<22;i++){const a=i*Math.PI/11;cupBatch.box(cobalt,.033,.171,.013,.101*Math.sin(a),.095,.101*Math.cos(a),a);}
  cupBatch.flush(cup);water(cup,0,.159,0,.093);const cupRing=ripples(cup,1)[0];
  h.box(mint,.64,.026,.43,-1.43,.014,.95);
  h.box(wood,.68,.078,.29,-1.31,1.67,-.90);for(let i=0;i<4;i++)h.box(i%2?mint:cream,.33,.046,.21,-1.33,1.73+i*.044,-.9);
  h.box(trim,.65,.58,.09,-2.78,1.91,-.96);h.box(mint,.52,.45,.1,-2.78,1.91,-.91);h.box(gold,.19,.16,.013,-2.81,1.94,-.850,0,.3);
  const scale=group(home,3.22,0,-.57);
  const pedestal=new Batch();pedestal.box(cobalt,2.52,2.66,.11,0,1.34,-.75);pedestal.box(mint,2.32,2.45,.099,0,1.34,-.69);
  pedestal.cyl(trim,.47,.54,.083,0,.78,0,24);pedestal.cyl(gold,.076,.09,.68,0,1.1,0,16);pedestal.cyl(cream,.115,.115,.10,0,1.456,.0,16,Math.PI/2);pedestal.flush(scale);
  const beam=group(scale,0,1.45,0);block(beam,trim,1.36,.058,.075,0,0,0);
  const pans=[-.58,.58].map(x=>{
    const arm=group(beam,x,0,0), pan=group(arm,0,-.14,0);
    const b=new Batch();b.cyl(gold,.199,.16,.048,0,0,0,22);b.cyl(trim,.025,.025,.14,0,.09,0,10);b.flush(pan);return {arm,pan};});
  const sun=group(pans[0].pan,0,.24,0), drop=group(pans[1].pan,0,.24,0);
  const sym=new Batch();sym.cyl(gold,.123,.123,.046,0,0,0,24,Math.PI/2);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;sym.box(orange,.046,.038,.045,.171*Math.cos(a),.171*Math.sin(a),0,0,a);}
  sym.flush(sun);
  const dropShape=new T.Shape();dropShape.moveTo(0,.20);dropShape.bezierCurveTo(.065,.09,.15,.005,.13,-.07);dropShape.bezierCurveTo(.104,-.19,-.12,-.18,-.13,-.069);dropShape.bezierCurveTo(-.15,.007,-.066,.115,0,.20);
  mesh(drop,new T.ExtrudeGeometry(dropShape,{depth:.038,bevelThickness:.015,bevelSize:.016,bevelSegments:2,curveSegments:12}),sky,0,0,-.02);
  h.flush(home);
  const thought=makeThought(home);

  const gym=new T.Group(), gymLights:StageSetHandle["practicals"]=[];
  const {batch:g}=buildInteriorRoom(gym,gymLights,{width:9.8,depth:9.1,height:4.42,wallColor:"#d7cfb9",dadoColor:"#83a8a6",pendantLampPos:[-1.25,4.02,.24],pendantIntensity:.72});
  g.box(wood,7.9,.034,7.1,0,-.019,-.1);
  for(const x of [-2.2,2.2])g.box(cream,.036,.012,6.2,x,.015,-.25);
  g.box(red,4.4,.014,.035,0,.018,.69);g.box(cream,4.4,.014,.039,0,.015,-1.7);
  g.box(dark,1.66,.93,.13,-.81,2.99,-3.68);g.box(cream,1.48,.79,.16,-.81,2.99,-3.59);g.box(red,.56,.34,.015,-.81,2.86,-3.50);g.box(cream,.45,.25,.020,-.81,2.86,-3.49);
  const hoop=new T.TorusGeometry(.25,.017,7,18);hoop.rotateX(Math.PI/2);mesh(gym,hoop,red,-.81,2.68,-3.32);
  for(const x of [-2.92,-2.43,-1.94]){g.box(tile,.43,1.84,.43,x,.95,-3.28);g.box(dark,.038,.138,.05,x+.12,1.03,-3.047);}
  g.box(tile,2.27,2.62,.12,.85,1.31,-2.63);
  for(let i=0;i<11;i++)g.box(mint,.018,2.55,.013,-.22+i*.216,1.3,-2.565);
  for(let i=0;i<12;i++)g.box(mint,2.22,.015,.013,.85,.18+i*.21,-2.563);
  g.box(steel,.061,.066,.59,.83,2.37,-2.29);g.cyl(steel,.165,.13,.073,.83,2.30,-2.02,20);
  // The athlete walks behind the tub. The shower is an open bay, not a collision wall.
  pail(g,.80,-.48,.46,.025,.53, tile);water(gym,.80,.53,-.48,.444);
  const ice=Array.from({length:11},(_,i)=>{const m=block(gym,i%2?sky:cream,.09,.078,.085,.80,.62,-.48);m.rotation.set(i*.21,i*.7,i*.18);return m;});
  const shower=dots(gym,64), showerRings=ripples(gym,4), splash=dots(gym,20), tubRip=ripples(gym,3);
  const ball=group(gym,-.63,.83,.26);mesh(ball,new T.SphereGeometry(.20,24,16),orange,0,0,0);
  for(let i=0;i<3;i++){const r=mesh(ball,new T.TorusGeometry(.200,.007,5,32),dark,0,0,0);r.rotation.set(i===1?Math.PI/2:0,i===2?.92:0,0);}
  g.flush(gym);

  return [
    {id:"street",group:street,practicals:[],sockets:{pail:socket(street,1.65,.59,-.74)},onTick:t=>{
      const p=t-CUE.pump;handle.rotation.z=p>=0&&p<3.15?.22*Math.sin(p*10):0;
      pump.forEach((m,i)=>{const u=(p*2.9+i/23)%1;m.visible=p>=.4&&p<4.60;m.position.set(1.648+.029*Math.sin(i*13+u*6),.831-.31*u, -.82+.07*u+.017*Math.sin(i*7));m.scale.set(.015,.044,.016);});
      pumpRip.forEach((m,i)=>{const u=(p*2+i/3)%1;m.visible=p>=.4&&p<4.60;m.position.set(1.65,.479+i*.001,-.75);m.scale.setScalar(.037+.18*u);});
    }},
    {id:"home",group:home,practicals:lamps,sockets:{door:socket(home,0,1.18,-1.02)},onTick:t=>{
      scale.visible=t>=SHOTS[15].startSec&&t<SHOTS[18].startSec;
      const p=ease(t,CUE.balance-.5,CUE.balance+1.2), tap=Math.sin((t-CUE.balance)*8)*Math.exp(-Math.max(0,t-CUE.balance)*1.6);
      beam.rotation.z=.08-.255*p-(t>CUE.balance?.05*tap:0);
      pans.forEach(({arm},i)=>{arm.rotation.z=-beam.rotation.z;arm.scale.setScalar(.7+.3*ease(t,SHOTS[15].startSec,SHOTS[15].startSec+1.0+i*.21));});
      const q=(t-CUE.cup)*1.7;cupRing.visible=q>=0&&q<1.6;cupRing.position.set(0,.161,0);cupRing.scale.setScalar(.02+.062*(q%1));
      thought.visible=t>=SHOTS[6].startSec&&t<SHOTS[7].startSec;thought.material.rotation=t>=CUE.shake?Math.sin((t-CUE.shake)*17)*.078*Math.exp(-.41*(t-CUE.shake)):0;
      cup.visible=t<SHOTS[22].startSec || t>=94;
    }},
    {id:"gym",group:gym,practicals:gymLights,sockets:{},onTick:t=>{
      const start=CUE.bounce[0], last=CUE.bounce.at(-1)!;
      const phase=((t-start)/.70%1+1)%1;
      ball.position.y=.208+(t<start?.64*clamp((start-t)/.64):t>last?0:Math.sin(phase*Math.PI)*.71);ball.rotation.z=(t-start)*2.6;
      const p=t-CUE.ice;
      ice.forEach((m,i)=>{const d=p-i*.045,a=i*2.39996,u=clamp(d/.5);m.visible=d>-.37;m.position.set(.80+(.065+.245*u)*Math.cos(a),.629+(d<0?(-d)*1.6:.023*Math.sin(d*9+i)),-.48+(.065+.245*u)*Math.sin(a));});
      splash.forEach((m,i)=>{const u=clamp(p/.62),a=i*2.39996;m.visible=p>=0&&p<.62;m.position.set(.8+Math.cos(a)*(.075+u*.45),.58+(.19+.12*(i%3))*Math.sin(u*Math.PI),-.48+Math.sin(a)*(.08+u*.43));m.scale.set(.014,.026,.014);});
      tubRip.forEach((m,i)=>{const u=(p-i*.11)/.83;m.visible=u>=0&&u<1;m.position.set(.80,.533+i*.001,-.48);m.scale.setScalar(.05+u*.34);});
      const time=t-CUE.shower;
      shower.forEach((m,i)=>{const a=i*2.39996,u=(time*1.85+(i%16)/16)%1,r=.055+.21*u;m.visible=time>=0&&time<7.45;m.position.set(.83+r*Math.cos(a),2.27-2.24*u,-2.02+r*Math.sin(a)+u*.22);m.scale.set(.016,.075+.027*u,.015);});
      showerRings.forEach((m,i)=>{const u=(time*2+i/4)%1;m.visible=time>=0&&time<7.45;m.position.set(.83,.021+i*.001,-1.80);m.scale.setScalar(.065+.21*u);});
    }},
  ];
}

function makeThought(parent:T.Group){
  const c=document.createElement("canvas");c.width=600;c.height=440;const g=c.getContext("2d")!;
  g.lineJoin="round";g.lineCap="round";g.lineWidth=10;g.strokeStyle="#30213f";
  g.beginPath();g.moveTo(130,109);g.bezierCurveTo(75,46,211,32,239,65);g.bezierCurveTo(284,10,378,32,381,71);g.bezierCurveTo(507,45,546,126,491,154);g.bezierCurveTo(582,204,529,282,481,288);g.bezierCurveTo(482,370,380,379,347,347);g.bezierCurveTo(303,400,219,388,194,344);g.bezierCurveTo(93,367,45,294,101,251);g.bezierCurveTo(36,210,46,137,130,109);g.closePath();g.fillStyle="#e4dbef";g.fill();g.stroke();
  for(const [x,y,r] of [[126,355,22],[91,393,12]]){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke();}
  g.beginPath();g.moveTo(215,285);g.quadraticCurveTo(181,255,185,211);g.quadraticCurveTo(186,194,201,205);g.lineTo(223,226);g.lineTo(222,152);g.quadraticCurveTo(238,131,250,153);g.lineTo(254,201);g.lineTo(271,128);g.quadraticCurveTo(286,114,297,133);g.lineTo(288,203);g.lineTo(320,144);g.quadraticCurveTo(334,134,344,152);g.lineTo(319,214);g.lineTo(347,184);g.quadraticCurveTo(365,180,371,198);g.lineTo(340,262);g.quadraticCurveTo(331,286,305,291);g.lineTo(302,321);g.lineTo(220,317);g.closePath();g.fillStyle="#cd9b82";g.fill();g.stroke();
  g.lineWidth=7;g.strokeStyle="#90679e";for(const x of [139,390]){g.beginPath();g.moveTo(x+12,158);g.quadraticCurveTo(x-8,185,x+9,213);g.quadraticCurveTo(x+28,234,x+8,262);g.stroke();}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sprite.scale.set(.82,.60,1);sprite.position.set(-.52,1.15,.43);sprite.layers.set(NOINK);sprite.renderOrder=4;parent.add(sprite);return sprite;
}
