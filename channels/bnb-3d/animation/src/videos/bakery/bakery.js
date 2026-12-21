import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function bakery(canvas,direction){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setSize(canvas.width,canvas.height,false);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,9/16,.05,35);
 scene.background=new T.Color('#f5c792');
 const ink='#341927', cream='#fff0cb', teal='#176263', wood='#924632', gold='#ffad35';
 function add(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
 const group=(p,...pos)=>add(p,new T.Group(),...pos);
 const materials=new Map();
 function mesh(p,g,c,...pos){
  if(!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.73}));
  const o=add(p,new T.Mesh(g,materials.get(c)),...pos);
  o.castShadow=o.receiveShadow=true;return o;
 }
 const sphere=new T.SphereGeometry(1,32,20);
 function ball(p,c,x,y,z,w,h=w,d=w){
  const o=mesh(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o;
 }
 const box=(p,c,x,y,z,w,h,d,r=.025)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z);
 function line(p,c,r,...pts){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),14,r,8),c,0,0,0);
 }
 function label(p,text,x,y,z,w,h){
  const el=document.createElement('canvas');el.width=1024;el.height=256;
  const ctx=el.getContext('2d');ctx.fillStyle=cream;ctx.font='900 166px Georgia';ctx.textAlign='center';
  ctx.fillText(text,512,182,960);
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
  add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true})),x,y,z);
 }
 function bread(p,x,y,z){
  const b=group(p,x,y,z);
  ball(b,'#dc7123',0,0,0,.29,.19,.22);
  for(let i=-1;i<=1;i++)line(b,'#ffce77',.021,[i*.117-.042,.119,.126],[i*.117,.185-.018*i*i,0],[i*.117+.036,.132,-.11]);
  return b;
 }
 // Shop interior
 box(scene,'#edaf76',0,2,-2.5,12,8,.2);
 for(let i=-10;i<=10;i++)box(scene,teal,i*.5,2,-2.33,.49,7,.1);
 for(let row=0;row<3;row++){
  const y=1.04+row*.65;
  box(scene,wood,0,y,-2,9,.11,.74);
  box(scene,'#d58848',0,y,-1.62,9,.04,.04);
  for(let i=-6;i<=6;i++){
   if(row===1){
    const x=i*.65;
    box(scene,i%2?'#ab3c31':'#da8030',x,y+.27,-1.92,.38,.43,.37,.08);
    box(scene,gold,x,y+.5,-1.92,.36,.07,.36);
    ball(scene,cream,x,y+.27,-1.73,.113,.122,.01);
   }else bread(scene,i*.65,y+.24,-1.88);
  }
 }
 const signY=direction?3.65:3.4;
 box(scene,wood,0,signY,-2,4.25,.98,.16,.08);
 box(scene,'#a52d29',0,signY,-1.9,4.1,.86,.1);
 label(scene,direction?.sign??'PANADERYA',0,signY+.01,-1.84,direction?3.18:3.92,direction ? .71 : .88);
 for(let i=-9;i<=9;i++){
  const c=i%2?cream:'#ca3937';
  box(scene,c,i*.46,4.28,-.6,.46,.7,.15);
  ball(scene,c,i*.46,3.93,-.6,.23,.19,.076);
 }
 for(const x of (direction ? [-2.23,2.23] : [-1.68,1.68])){
  box(scene,ink,x,4,.04,.025,1.6,.025);
  mesh(scene,new T.CylinderGeometry(.083,.32,.29,32),gold,x,3.26,.04);
  ball(scene,cream,x,3.1,.04,.113).material=new T.MeshBasicMaterial({color:0xfff5c4});
  add(scene,new T.PointLight(0xffb357,2,3),x,3,.04);
 }
 for(let i=0;i<6;i++)box(scene,i%2?'#b76339':'#c97546',0,.9,.21+i*.29,9,.16,.285);
 box(scene,teal,0,0,1.69,9,1.66,.13);
 for(let i=-12;i<=12;i++)box(scene,'#287477',i*.32,0,1.77,.28,1.6,.07);
 box(scene,wood,0,.82,1.83,9,.15,.22);
 for(const x of [-1.39,1.39]){
  box(scene,'#69322b',x,1.02,1.36,1.27,.09,.8);
  for(let j=-1;j<=1;j++)for(let k=0;k<2;k++)bread(scene,x+j*.405,1.2,1.18+k*.36).scale.setScalar(.7);
 }
 function actor(side,skin,shirt,{blush=false}={}){
  const x=side*.83, baker=side<0;
  const head=group(scene,x,2.24,0);
  ball(head,skin,0,0,0,.602,.565,.546);
  if(!direction) ball(head,ink,0,.1,-.12,.635,.56,.53);
  const eyes=[];
  for(const s of [-1,1]){
   ball(head,skin,s*.56,-.057,0,.11,.134,.094);
   if(blush) ball(head,'#df7757',s*.31,-.103,.461,.084,.042,.019);
   const eye=group(head,s*.194,.004,.52);eyes.push(eye);
   ball(eye,ink,0,0,0,.052,.083,.027);
   ball(eye,'#ffffff',-.012,.034,.024,.014);
   line(head,ink,.023,[s*.115,.161,.52],[s*.2,.197,.493],[s*.28,.18,.45]);
  }
  line(head,ink,.018,[-.112,-.121,.528],[0,-.174,.527],[.112,-.121,.528]);
  const animate=direction?.dress(head,side);
  if(!animate && baker){
   for(let i=-2;i<=2;i++)ball(head,cream,i*.208,.688-.035*i*i,0,.278,.257,.42);
   mesh(head,new T.CylinderGeometry(.56,.585,.2,48),cream,0,.372,0);
  }else if(!animate){
   ball(head,ink,.29,.643,-.24,.32);
   for(let i=-2;i<=2;i++)ball(head,ink,i*.2,.414-.018*i*i,.298,.235,.134,.189).rotation.z=.38;
   line(head,gold,.041,[-.53,.33,.2],[0,.63,.14],[.53,.33,.2]);
  }
  ball(scene,shirt,x,1.27,0,.44,.58,.344);
  if(baker){
   box(scene,cream,x,1.22,.324,.55,.57,.088,.04);
   for(const s of [-1,1])box(scene,cream,x+s*.222,1.565,.254,.077,.26,.086);
   ball(scene,'#bf3930',x,1.32,.38,.095,.095,.022);
  }else for(let i=0;i<3;i++)ball(scene,cream,x,1.55-i*.141,.34,.023);
  line(scene,ink,.052,[x+side*.33,1.52,0],[x+side*.55,1.25,.15],[x+side*.43,1.08,.56]);
  ball(scene,skin,x+side*.43,1.08,.56,.102);
  const hand=ball(scene,skin,x,1,.7,.135,.095,.134);
  const shoulder=new T.Vector3(x-side*.32,1.49,.04);
  const arm=mesh(scene,new T.CylinderGeometry(.054,.054,1,14),ink,0,0,0);
  ball(scene,shirt,...shoulder.toArray(),.146);
  return (t,contact,bun,lift)=>{
   const blink=Math.min(1,Math.abs(Math.sin((t+side*.7)*1.43))*14);
   eyes.forEach(e=>e.scale.y=Math.max(.06,blink));
   if(animate) animate(t);
   else head.rotation.set(.19-.17*lift,-side*.37-side*.13*lift,side*(.047+.08*lift));
   hand.position.set(x,1.14,.63).lerp(new T.Vector3(bun.x+side*.161,Math.max(1.09,bun.y-.161),bun.z),contact);
   const dir=hand.position.clone().sub(shoulder);
   arm.position.copy(shoulder).lerp(hand.position,.5);
   arm.scale.y=dir.length();
   arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  };
 }
 const left=actor(-1,'#be6a40',teal);
 const right=actor(1,'#e4955b','#bc3541',{blush:true});
 const bun=bread(scene,0,1.3,.75);
 scene.add(new T.HemisphereLight(0xfff4ea,0xffcebc,1.52));
 const key=add(scene,new T.DirectionalLight(0xffedd2,2.15),-3,6,4);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 add(scene,new T.DirectionalLight(0xffcf98,1.55),3,4,-2);
 // Each camera key contains time, eye position and the point of interest.
 const keys=direction?.keys??[[0,0,2.35,7.6,0,1.93,0],[2,-1.52,2.25,4.65,-.8,2,0],
 [3.7,-.73,2.65,2.82,-.5,1.57,.73],[5,0,2.36,4.92,0,1.8,.55],
 [6.6,1.1,2.06,4.2,.74,1.94,.21],[8,1.23,2.22,4.2,.82,2.04,0],
 [10,0,2.35,7.6,0,1.93,0]];
 function draw(t){
  const ease=(a,b)=>T.MathUtils.smootherstep(t,a,b);
  const pass=ease(3,7), lift=ease(1.6,3.3)-ease(7.6,9.25);
  bun.position.set(-.66+pass*1.32,1.17+.43*lift,.78);
  left(t,ease(.4,1.6)-ease(5.1,6.4),bun.position,lift);
  right(t,ease(3.6,4.9)-ease(9.25,9.95),bun.position,lift);
  const i=keys.findIndex((k,i)=>i>0&&k[0]>=t),a=keys[i-1],b=keys[i];
  const [,x,y,z,u,v,w]=a.map((n,j)=>T.MathUtils.lerp(n,b[j],ease(a[0],b[0])));
  camera.position.set(x,y,z);camera.lookAt(u,v,w);
  renderer.render(scene,camera);
 }
 return {draw,dispose(){
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
  key.shadow.dispose();renderer.dispose();
 }};
}

