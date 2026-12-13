import * as T from "three";
import {makeToonMaterial,type StageSetHandle} from "../../engine";

function store(id:string):StageSetHandle {
 const group=new T.Group(), materials=new Map<string,T.Material>(), cube=new T.BoxGeometry();
 function box(color:string,x:number,y:number,z:number,w:number,h:number,d=.06){
  if(!materials.has(color))materials.set(color,makeToonMaterial({color,blotch:.025}));
  const obj=new T.Mesh(cube,materials.get(color)); obj.position.set(x,y,z);obj.scale.set(w,h,d);group.add(obj);return obj;
 }
 const dark="#284959",white="#fff3d6",orange="#ff892e",red="#e84238",green="#00926c";
 const cafe=id==="cafe";
 box(cafe?"#a66442":"#9cdded",0,2,-2.5,20,12);
 box(cafe?"#ca996e":"#ede5d2",0,-.06,0,20,.1,18);
 for(let i=-6;i<=6;i++){
  box("#bbc8bf",i*.75,0,0,.012,.01,12);
  box("#bbc8bf",0,0,i*.75,12,.01,.012);
  if(!cafe){
   const h=1.6+Math.sin(i*4)*.42;
   box(i%2?"#70afbd":"#78b2a9",i*.65,h/2,-2.3,.64,h);
   for(let j=0;j<3;j++)box("#c6e6d7",i*.65,.56+j*.32,-2.24,.42,.17);
  }else box("#683927",i*.45,1.5,-2.3,.055,4);
 }
 if(cafe){
  for(const x of [-.95,.82]){
   box(dark,x,3,-1.5,.02,1.6);
   box("#ffbd52",x,2.25,-1.5,.52,.22);
   box(white,x,2.11,-1.5,.38,.07);
  }
 }else{
  for(const x of [-1.75,-.96,.94,1.73])box(dark,x,1.68,-1.64,.065,3.4);
  box(white,0,2.63,-1.5,9,.52);
  [orange,green,red].forEach((c,i)=>box(c,0,2.77-.14*i,-1.44,9,.12));
  box(dark,0,.32,-1.65,8,.64);
  for(const x of [-1.36,1.35,...(id==="till"||id==="aisle"?[0]:[])]){
   box(dark,x,.96,-1.14,.93,1.92,.16);
   for(let j=0;j<4;j++){
    box(white,x,.21+j*.43,-.94,.94,.053,.36);
    for(let k=0;k<5;k++){
     const h=.23+.055*((k+j)%3),px=x-.36+k*.18;
     box([red,orange,"#35aeab",white,"#ffc943"][(k+j)%5],px,.24+h/2+j*.43,-.92,.153,h,.16);
     box(white,px,.34+j*.43,-.83,.13,.04);
    }
   }
  }
 }

 const set:StageSetHandle={id,group,sockets:{},practicals:[]};
 const material=(color:string)=>makeToonMaterial({color,blotch:.015});
 function node(x:number,y:number,z:number){
  const g=new T.Group();g.position.set(x,y,z);group.add(g);return g;
 }
 function part(parent:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number){
  const m=box(c,x,y,z,w,h,d);parent.add(m);return m;
 }
 function cyl(g:T.Group,c:string,y:number,r:number,h:number,b=r){
  const m=new T.Mesh(new T.CylinderGeometry(r,b,h,32),material(c));m.position.y=y;g.add(m);return m;
 }
 function cup(x:number,y:number,z:number){
  const g=node(x,y,z);
  cyl(g,white,.105,.109,.21,.077);
  cyl(g,red,.104,.102,.128,.083);
  cyl(g,white,.21,.114,.018);
  cyl(g,"#fcb43d",.222,.102,.009);
  const label=cyl(g,"#ffbe36",.1,.044,.016);
  label.rotation.x=Math.PI/2;label.position.z=.095;
  for(let i=0;i<3;i++)part(g,red,0,.08+i*.018,.106,.054,.005,.004);
  return g;
 }
 const p=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
 if(id==="glass"||id==="return"){
  box("#95562d",.65,.87,.19,1.25,.078,.36);
  box("#ffe1a9",.65,.914,.19,1.26,.025,.37);
  for(const x of [.39,1.11])box(dark,x,.43,.24,.049,.87,.08);
  const pot=cup(.187,.929,.204);
  const search=node(-.51,.66,.09);
  set.sockets[id+"Search"]=search;
  const fork=node(.12,1.16,.29);
  part(fork,"#dfeef2",0,.012,0,.17,.016,.018);
  for(let i=0;i<3;i++)part(fork,white,-.088+i*.011,-.011,0,.007,.052,.012);
  const forkGrip=node(0,0,0);
  if(id==="glass")set.sockets.fork=forkGrip;
  const noodle=[0,1,2].map(i=>box("#ffc527",0,0,0,.011,1,.012));
  if(id==="return")set.sockets.returnCup=pot;
  const steam=[0,1,2].map(()=>{
   const mist=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}));
   mist.scale.set(.016,.049,.016);group.add(mist);return mist;
  });
  set.onTick=t=>{
   const eating=t>=5.67&&t<9.24||t>57.9&&t<61.23;
   const lift=t<10?p(t,6.83,7.6)-p(t,8.4,9.13):p(t,58.4,59.61)-p(t,59.93,60.62);
   search.position.set(-.44-.1*(t>70?p(t,73.15,74.61):1),.64-.19*(p(t,0,.79)-p(t,4,5)),.06);
   fork.visible=eating;
   fork.position.set(.206-.218*lift,1.157+.063*lift,.236);
   fork.rotation.z=-lift*.1;
   if(id==="glass")forkGrip.position.set(fork.position.x+.083,fork.position.y-.043,.1);
   noodle.forEach((m,i)=>{
    m.visible=eating&&lift>.06&&(t<9.22||t<59.96);
    const a=new T.Vector3(.166+i*.013,1.155,.235),b=new T.Vector3(fork.position.x-.086+i*.011,fork.position.y-.014,.27);
    m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
   });
   pot.position.y=.929+(id==="return"?.19*(1-p(t,70.6,71.96)):0);
   steam.forEach((m,i)=>{
    m.position.set(.13+.053*i+.016*Math.sin(i+t*6),pot.position.y+.265+(t*.11+i*.07)%.2,.21);
    m.rotation.z=.24*Math.sin(i+t*6);
   });
  };
 }

 function chair(x:number,z:number,soft=false){
  const g=node(x,0,z);
  for(const i of [-1,1])for(const j of [-1,1])
   part(g,dark,i*.185,.139,j*.155,.042,.28,.042);
  part(g,soft?green:red,0,.287,0,.49,.081,.43);
  part(g,soft?green:red,-.21,.568,0,.085,.57,.46);
  if(soft){
   part(g,"#1d655e",0,.14,0,.54,.28,.46);
   part(g,"#389785",0,.32,.2,.51,.13,.08);
  }
  return g;
 }
 function water(x:number,y:number,z:number){
  const g=node(x,y,z);
  cyl(g,"#37c5c9",.12,.069,.24);
  cyl(g,"#58e3da",.259,.036,.055,.069);
  cyl(g,green,.301,.039,.045);
  cyl(g,white,.119,.071,.112);
  const label=cyl(g,"#398ac4",.12,.032,.008);
  label.position.z=.072;label.rotation.x=Math.PI/2;
  return g;
 }
 function meal(){
  const g=node(0,.94,.14);
  part(g,dark,0,.03,0,.4,.06,.23);
  part(g,white,0,.065,0,.384,.02,.22);
  for(let i=0;i<16;i++){
   const grain=cyl(g,i%3===0?"#b46432":"#884023",.087,.024,.03);
   grain.position.x=.026+.041*(i%4);grain.position.z=-.064+.041*Math.floor(i/4);
  }
  const rice=new T.Mesh(new T.SphereGeometry(.092,18,12),material("#fff9e4"));
  rice.position.set(-.091,.067,0);rice.scale.y=.74;g.add(rice);
  return g;
 }
 let signPanel:T.Mesh|undefined;
 if(!cafe&&id!=="plan"){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=384;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle=green;ctx.fillRect(0,0,384,384);
  ctx.fillStyle="white";ctx.fillRect(25,20,334,344);
  ctx.lineWidth=68;ctx.strokeStyle="#f47922";ctx.beginPath();ctx.moveTo(66,73);ctx.lineTo(280,73);ctx.lineTo(238,124);ctx.stroke();
  ctx.strokeStyle="#e53528";ctx.beginPath();ctx.moveTo(260,96);ctx.quadraticCurveTo(155,183,155,336);ctx.stroke();
  ctx.fillRect(25,160,334,92);ctx.fillStyle=green;ctx.textAlign="center";ctx.font="900 83px Arial";ctx.fillText("ELEVEN",192,238,317);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(.64,.64),new T.MeshBasicMaterial({map,toneMapped:false}));
  const windowSign=id==="glass"||id==="return";
  if(windowSign){
   sign.scale.setScalar(.8);
   sign.position.set(.19,1.91,-1.38);
  }
  else sign.position.set(id==="door"||id==="dream"?-.45:.12,2.39,-1.38);
  group.add(sign);
  if(!windowSign)signPanel=sign;
 }
 if(id==="dream"||cafe){
  chair(cafe?-.356:-.37,cafe?-.135:-.036,cafe);
  const table=node(.25,0,.02);
  cyl(table,"#96532c",.763,.35,.081);
  cyl(table,dark,.372,.045,.74);
  cyl(table,dark,.03,.21,.06);
  if(!cafe)cup(.156,.809,.14);
  else{
   const mug=node(.34,.811,.12);
   cyl(mug,white,.102,.099,.2);
   cyl(mug,"#592f20",.206,.092,.01);
   const handle=new T.Mesh(new T.TorusGeometry(.06,.017,9,24),material(white));
   handle.position.set(.096,.097,0);mug.add(handle);
   const book=node(.092,.821,.177);book.scale.setScalar(.83);
   for(const side of [-1,1]){
    const page=part(book,white,.087*side,.017,0,.173,.014,.19);
    page.rotation.z=side*.19;
   }
   const leaf=part(book,"#ffdb99",0,0,0,.174,.009,.181);
   set.onTick=t=>{
    mug.position.x=.34+.14*(1-p(t,51.18,52.18));
    const a=Math.PI*p(t,52.9,53.86);
    leaf.rotation.z=a;leaf.position.set(.087*Math.cos(a),.05+.087*Math.sin(a),0);
   };
  }
 }
 if(id==="till"||id==="orders"||id==="scan"){
  const front=id==="till"?.08:-.8;
  box("#177e73",front+.66,.427,.112,1.32,.852,.47);
  box("#fcdfab",front+.66,.893,.112,1.4,.092,.512);
  for(const [i,c] of [orange,green,red].entries())box(c,front+.66,.72-i*.07,.358,1.32,.062,.015);
  if(id==="scan"){
   box(dark,0,.95,.14,.35,.03,.33);
   const scanner=box("#ec3821",0,1.067,.263,.32,.016,.008);
   const item=water(-.27,.972,.14);
   set.onTick=t=>{item.position.x=-.27+.56*p(t,46.45,47.19);scanner.visible=t>46.72&&t<47.03};
  }else{
   const tray=meal(),take=cup(.1,.94,.16);
   set.sockets.boxGrip=tray;const grip=node(.12,1,.13);set.sockets.takeGrip=grip;
   set.onTick=t=>{
    tray.visible=t<24.3;
    tray.position.x=id==="till"?.44-.17*p(t,20.6,21.81):.022-.82*p(t,23.24,24.31);
    take.visible=t>23.73;
    if(id==="orders")take.position.y=.94+.65*(1-p(t,23.78,24.46));
    else {
     const walk=p(t,56.38,57.82);
     take.position.set(.14-.116*p(t,55.17,55.92)+2.09*walk,.94+.014*p(t,55.3,55.93)-.114*p(t,56.03,56.43),.18+.56*p(t,55.93,56.38));
     grip.position.copy(take.position);grip.position.x-=.081;grip.position.y+=.097;
    }
   };
  }
 }
 if(id==="ledge"){
  box("#efb875",0,.893,.036,2,.08,.31);
  box("#abd6dd",0,1.45,-.143,2,1.14,.035);
  for(const x of [-.43,.45])box(white,x,1.36,-.114,.025,.52,.02).rotation.z=-.44;
  cup(-.067,.936,.071);
  const flask=water(.17,.939,-.03);
  set.onTick=t=>flask.position.set(.18-.145*p(t,26.2,27.8)+.13*p(t,27.87,29.35),.939+.23*(1-p(t,26.62,27.8)),-.032+.098*p(t,27.94,29.4));
 }

 if(id==="aisle"){
  for(const y of [.4,.91,1.47]){
   box(white,.59,y,0,1,.045,.32);
   for(let j=0;j<5;j++)if(j||y!==.91)water(.182+.166*j,y+.024,.06);
  }
  const bottle=water(.182,.934,.06);
  const grip=node(.182,1.107,.1);
  set.sockets.bottleGrip=grip;
  set.onTick=t=>{
   const take=p(t,44.57,45.66);
   bottle.position.set(.182-.169*take,.934+.05*Math.sin(Math.PI*take)-.13*take,.06+.152*take);
   grip.position.copy(bottle.position);grip.position.y+=.15;grip.position.x-=.058;
  };
 }
 if(id==="door"||id==="dream"){
  const frame=node(.4,0,-.82);
  for(const x of [-.476,.476])part(frame,dark,x,1.013,0,.054,2.05,.072);
  part(frame,dark,0,2.025,0,1,.067,.09);
  const door=node(.4,0,-.79);
  part(door,"#94d9e0",0,1,0,.91,1.98,.044);
  part(door,white,-.34,1,.048,.032,.44,.05);
  part(door,green,0,1.38,.026,.91,.07,.022);
  const bin=node(-.478,0,.23),trash=cup(-.478,.956,.23);
  bin.visible=trash.visible=id==="door";
  cyl(bin,"#417783",.34,.183,.68,.154);
  cyl(bin,dark,.681,.197,.055);
  const discard=node(-.41,.93,.23);set.sockets.discard=discard;
  set.onTick=t=>{
   door.position.x=.4+(id==="dream"?.95*(p(t,12.34,13.32)-p(t,14.16,15.75)):.95*(1-p(t,61.76,62.38)+p(t,62.49,63.42)));
   trash.visible=id==="door"&&t<61.49;trash.position.y=.898-.49*p(t,61.22,61.49);discard.position.y=.93-.14*p(t,61.23,61.39);
  };
 }
 if(id==="plan"){
  group.clear();
  box("#d9e6d9",0,-.046,0,6,.08,6);
  for(let i=-5;i<=5;i++){
   box("#abc4bd",i*.4,0,0,.009,.004,5);
   box("#abc4bd",0,0,i*.4,5,.004,.009);
  }
  for(const x of [-.88,.88])box(dark,x,.095,0,.058,.19,3.21);
  box(green,0,.1,-1.59,1.76,.2,.09);
  box(dark,-.39,.095,1.57,1,.19,.058);
  box("#ffc642",-.417,.016,0,.766,.021,.94);
  const rack=node(-.42,0,0);
  part(rack,dark,0,.098,0,.588,.14,.79);
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
   part(rack,[red,white,green,orange][(j+k)%4],(k-1)*.178,.229,(j-1.5)*.188,.147,.133,.146);
  }
  const seat=chair(-.41,0);seat.scale.setScalar(1.03);
  const basket=node(.39,.08,-1.2);
  part(basket,green,0,0,0,.38,.133,.43);
  for(let j=0;j<3;j++)part(basket,[red,orange,white][j],.105*(j-1),.106,0,.093,.112,.24);
  part(basket,dark,0,.173,0,.395,.038,.034);
  for(let j=0;j<5;j++)for(const side of [-1,1])
   box(white,.4+.045*side,.024,-1+j*.48,.033,.022,.139).rotation.y=-side*.66;
  set.onTick=t=>{
   const swap=t<39.15||t>47.1&&t<50;
   rack.position.x=-.42-1.55*(t<39.15?p(t,36.38,37.87):swap?p(t,47.23,48.16):0);
   seat.visible=swap;seat.position.y=.03+.215*(1-p(t,36.38,37.93));
   seat.position.x=-.41+1.75*(1-(t<39.15?p(t,33.42,35.25):p(t,47.79,48.78)));
   basket.visible=!swap;
   basket.position.z=-1.3+3.21*(t<43?p(t,40.67,42.73):p(t,67.9,70.57));
  };
 }
 const update=set.onTick;
 set.onTick=(t,frame)=>{
  update?.(t,frame);
  if(signPanel)signPanel.visible=(t>=12.33&&t<22.58)||(t>=54.67&&t<57.94)||(t>=61.22&&t<66.12);
 };
 return set;
}
export const buildSets=()=>["glass","return","door","till","dream","aisle","plan","cafe","scan","orders","ledge"].map(store);
