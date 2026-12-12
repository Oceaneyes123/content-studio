import * as T from "three";
import {makeToonMaterial,type StageSetHandle} from "../../engine";

import {batchScenery} from "../../engine/world/paintedSet";

type Vec=[number,number,number];
const paint=(color:string)=>makeToonMaterial({color,blotch:.025});
const plaster=paint("#d8e4d8"), cream=paint("#f8edcf"), mint=paint("#5bb69e"), jade=paint("#326e67");
const clay=paint("#bd7653"), oak=paint("#b18a62"), carton=paint("#cda16e"), blue=paint("#557a96");
const navy=paint("#314d60"), steel=paint("#91a8ab"), floor=paint("#bac3ba"), gold=paint("#e7b263");
const black=paint("#23363d"), rose=paint("#ca6957"), rubber=paint("#4c575d");
const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,20,12), cylinder=new T.CylinderGeometry(1,1,1,28);
const ease=T.MathUtils.smootherstep, mix=T.MathUtils.lerp;
function group(p:T.Group,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);p.add(o);return o;
}
function mesh(p:T.Group, g:T.BufferGeometry,m:T.Material,size:Vec,pos:Vec){
  const o=new T.Mesh(g,m);o.scale.set(...size);o.position.set(...pos);
  o.castShadow=o.receiveShadow=true;p.add(o);return o;
}
function box(p:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){
  return mesh(p,cube,m,[w,h,d],[x,y,z]);
}
function round(p:T.Group,m:T.Material,r:number,depth:number,x:number,y:number,z:number){
  const o=mesh(p,cylinder,m,[r,depth,r],[x,y,z]);o.rotation.x=Math.PI/2;return o;
}
function stage(id:string,ground:T.Material=floor):StageSetHandle{
  const s:StageSetHandle={id,group:new T.Group(),practicals:[],sockets:{}};
  box(s.group,ground,16,.16,13,0,-.08,-1);return s;
}
function socket(s:StageSetHandle,p:T.Group,id:string,x=0,y=0,z=0){s.sockets[id]=group(p,x,y,z);}
function table(p:T.Group,w:number,z:number,h=.98,m=oak,centerX=0,depth=.86){
  box(p,m,w,.10,depth,centerX,h-.05,z);
  for(const x of [-w/2+.12,w/2-.12]) for(const dz of [-depth/2+.12,depth/2-.12]){
    box(p,m,.10,h-.1,.10,centerX+x,(h-.1)/2,z+dz);
  }
}
function fan(p:T.Group,x:number,y:number,z:number,scale=1){
  const body=group(p,x,y,z);body.scale.setScalar(scale);
  box(body,jade,.125,.17,.075,0,.085,0);
  round(body,cream,.024,.01,0,.095,.045);
  round(body,jade,.133,.064,0,.267,0);
  round(body,cream,.117,.032,0,.267,.036);
  const rotor=group(body,0,.267,.058);
  for(let i=0;i<3;i++){
    const blade=group(rotor);blade.rotation.z=i*Math.PI*2/3;
    const paddle=mesh(blade,ball,mint,[.027,.049,.008],[.011,.051,0]);
    paddle.rotation.z=-.45;
  }
  round(rotor,jade,.026,.024,0,0,.009);
  mesh(body,new T.TorusGeometry(.113,.008,8,36),jade,[1,1,1],[0,.267,.074]);
  return {body,rotor};
}
function parcel(p:T.Group,x:number,y:number,z:number){
  const body=group(p,x,y,z);
  box(body,carton,.46,.23,.34,0,.115,0);
  box(body,jade,.075,.231,.012,.095,.115,.174);
  const hinge=group(body,0,.235,-.168);
  box(hinge,carton,.47,.023,.344,0,0,.17);
  box(hinge,jade,.075,.025,.343,.095,.009,.171);
  const label=box(hinge,cream,.11,.026,.10,-.09,.01,.23);
  return {body,hinge,label};
}
function tokens(p:T.Group,x:number,y:number,z:number,n:number){
  return Array.from({length:n},(_,i)=>mesh(p,cylinder,gold,[.066,.023,.066],[x,y+.014+i*.024,z]));
}
function ticket(p:T.Group,x:number,y:number,z:number){
  const o=group(p,x,y,z);
  box(o,gold,.25,.115,.017,0,0,0);
  round(o,cream,.029,.008,-.075,0,.011);
  for(const dy of [-.018,.017]) box(o,clay,.078,.009,.008,.04,dy,.013);
  return o;
}
function wall(p:T.Group,m:T.Material,width=9){
  box(p,m,width,3.3,.16,0,1.65,-2.5);
  box(p,cream,width,.15,.19,0,.11,-2.41);
}
function window(p:T.Group,x:number,y:number,w=1.3){
  box(p,blue,w,.99,.060,x,y,-2.38);
  for(const dx of [-w/2,0,w/2]) box(p,cream,.049,1.05,.065,x+dx,y,-2.33);
  for(const dy of [-.50,0,.50]) box(p,cream,w+.06,.058,.07,x,y+dy,-2.33);
}
function shelving(p:T.Group,x:number,z:number){
  for(const dx of [-.62,.62]) box(p,navy,.065,2.15,.61,x+dx,1.07,z);
  for(let level=0;level<3;level++){
    const y=.32+level*.65;
    box(p,steel,1.29,.068,.62,x,y,z);
    for(const dx of [-.36,.15]){
      box(p,carton,.44,.22,.33,x+dx,y+.145,z);
      box(p,jade,.075,.22,.009,x+dx+.08,y+.145,z+.17);
    }
  }
}
function pinduoduoFascia(logo?: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to draw Pinduoduo sign");
  ctx.fillStyle = "#fff8ee";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#e02e24";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  if (logo && logo.naturalWidth > 0) {
    const padX = 56;
    const padY = 44;
    const maxW = canvas.width - padX * 2;
    const maxH = canvas.height - padY * 2;
    const aspect = logo.naturalWidth / Math.max(1, logo.naturalHeight);
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    ctx.drawImage(logo, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#e02e24";
    ctx.font = "bold 92px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Pinduoduo", canvas.width / 2, canvas.height / 2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}
function market(logo?: HTMLImageElement){
  const s=stage("market"),p=s.group;
  wall(p,plaster);window(p,-2.05,1.92,1.65);window(p,2.21,1.94,1.60);
  box(p,clay,5.45,.11,1.12,0,2.56,-1.47);
  for(let i=0;i<12;i++) box(p,i%2?cream:clay,.45,.23,.08,-2.475+i*.45,2.46,-.91);
  for(const x of [-2.65,2.65]) box(p,jade,.10,2.53,.10,x,1.26,-.99);
  const sign=group(p,0,2.87,-.88);
  box(sign,rose,1.52,.54,.08,0,0,-.045);
  for(const dx of [-.52,.52]) box(sign,jade,.07,.24,.07,dx,-.30,-.045);
  const face=new T.Mesh(new T.PlaneGeometry(1.42,.46),pinduoduoFascia(logo));
  face.position.set(0,0,0);
  sign.add(face);
  table(p,2.46,-.09,.84);shelving(p,.81,-1.94);
  const high=fan(p,-.33,.845,.01,1.05);
  const low=fan(p,.35,.845,.01,1.05);
  tokens(p,-.33,.845,.32,6);tokens(p,.35,.845,.32,2);
  const received=parcel(p,1.3,.845,-.15);
  const reward=ticket(p,.66,.905,.19);
  socket(s,low.body,"marketCheap",0,.19,0);
  socket(s,low.body,"marketFan",0,.10,.04);
  socket(s,received.body,"marketParcel",0,.24,.13);
  socket(s,reward,"marketTicket",0,0,.012);
  s.onTick=t=>{
    const inspection=ease(t,2.25,3.12)*(1-ease(t,7,8.14));
    const payoff=ease(t,77.32,78.81)*(1-ease(t,80.34,81.72));
    const lift=Math.max(inspection,payoff);
    low.body.position.set(mix(.35,-.44,lift),.845+.40*lift,.01+.04*lift);
    low.body.rotation.set(-.17*lift,.9*lift,Math.sin(lift*Math.PI)*.22);
    low.rotor.rotation.z=payoff*Math.max(0,t-78.50)*26;
    high.rotor.rotation.z=0;
    received.body.visible=t>=16&&t<25;
    received.body.position.x=mix(1.50,.79,ease(t,16.18,17.35));
    reward.visible=t>=75.9&&t<82.24;
    reward.position.y=mix(1.29,.905,ease(t,76.04,76.48));
  };
  return s;
}

function screenDevice(p:T.Group,x:number,y:number,z:number,scale=1){
  const rig=group(p,x,y,z);rig.scale.setScalar(scale);
  box(rig,black,.57,.94,.067,0,0,0);
  const canvas=document.createElement("canvas");canvas.width=360;canvas.height=600;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Phone screen canvas unavailable");
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.527,.879),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  screen.position.z=.037;rig.add(screen);
  let last="";
  function draw(mode:string,spin=0,joins=0,scan=0){
    const key=[mode,spin,joins,scan].join("/");
    if(key===last)return;
    last=key;
    ctx!.fillStyle="#fff5de";ctx!.fillRect(0,0,360,600);
    ctx!.fillStyle="#305857";ctx!.fillRect(0,0,360,79);
    ctx!.fillStyle="#fff9e7";ctx!.font="bold 36px Arial";
    ctx!.fillText(mode==="cn"||mode==="scan"?"购物":mode==="order"?"✓":mode==="game"?"Rewards":"Shop",24,52);
    if(mode==="game"){
      const colors=["#ed8c71","#63b9a4","#edbf68","#9985bc"];
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+spin;
        ctx!.beginPath();ctx!.moveTo(180,305);ctx!.arc(180,305,117,a,a+Math.PI/4);ctx!.closePath();
        ctx!.fillStyle=colors[i%4];ctx!.fill();ctx!.strokeStyle="#304855";ctx!.lineWidth=3;ctx!.stroke();
      }
      ctx!.fillStyle="#ae4b44";ctx!.beginPath();ctx!.moveTo(167,167);ctx!.lineTo(193,167);ctx!.lineTo(180,201);ctx!.fill();
    }else if(mode==="group"){
      for(let i=0;i<3;i++){
        ctx!.fillStyle=i<joins?["#407d78","#d77959","#7666a0"][i]:"#bebeb0";
        ctx!.beginPath();ctx!.arc(69+i*110,237,37-i*3,0,Math.PI*2);ctx!.fill();
        ctx!.beginPath();ctx!.ellipse(69+i*110,312,44,38,0,0,Math.PI*2);ctx!.fill();
      }
    }else if(mode==="order"){
      ctx!.fillStyle="#328277";ctx!.font="bold 137px Arial";ctx!.fillText("✓",120,330);
    }else{
      const scroll=mode==="browse"?scan*95:0;
      ctx!.fillStyle="#367b70";ctx!.fillRect(160,321-scroll,42,91);
      ctx!.beginPath();ctx!.arc(181,251-scroll,82,0,Math.PI*2);ctx!.fill();
      ctx!.fillStyle="#b1e3ca";ctx!.beginPath();ctx!.arc(181,251-scroll,65,0,Math.PI*2);ctx!.fill();
      ctx!.fillStyle="#367b70";
      for(let i=0;i<3;i++){
        ctx!.save();ctx!.translate(181,251-scroll);ctx!.rotate(i*Math.PI*2/3);
        ctx!.beginPath();ctx!.ellipse(0,-31,18,26,.4,0,Math.PI*2);ctx!.fill();ctx!.restore();
      }
      ctx!.fillStyle="#304855";ctx!.font="bold 27px Arial";
      ctx!.fillText(mode==="cn"||mode==="scan"?"便携风扇":"Portable fan",34,448-scroll);
      if(mode==="scan"){ctx!.fillStyle="#23bda9";ctx!.fillRect(7,114+scan*370,346,9);}
    }
    if(mode==="cn"||mode==="scan"){
      ctx!.fillStyle="#e6eecf";ctx!.fillRect(24,346,76,51);
      ctx!.fillStyle="#28534e";ctx!.font="bold 25px Arial";ctx!.fillText("A/文",32,378);
    }
    ctx!.fillStyle="#c35e56";ctx!.fillRect(23,507,314,63);
    ctx!.fillStyle="#fff8e3";ctx!.font="bold 28px Arial";
    ctx!.fillText(mode==="cn"||mode==="scan"?"结算":mode==="group"?"Join":mode==="game"?"Spin":mode==="order"?"Order placed":"Checkout",39,549);
    texture.needsUpdate=true;
  }
  draw("cn");
  return {rig,draw};
}
function phone(){
  const s=stage("phone"),p=s.group;
  wall(p,cream);window(p,.95,1.91,1.9);
  // Leave the shopper a clear standing bay beside the phone stand.
  table(p,.82,-.28,1.00,oak,.26,.56);
  box(p,rose,.46,.025,.22,.26,1.012,-.30);
  box(p,cream,.44,.026,.18,.26,1.036,-.30);
  const device=screenDevice(p,.12,1.39,-.24,.77);
  device.rig.rotation.x=-.13;
  socket(s,device.rig,"screen",0,.12,.04);
  socket(s,device.rig,"tapTranslate",-.177,-.107,.059);
  socket(s,device.rig,"tapCheckout",-.079,-.348,.057);
  const reward=ticket(p,.14,1.32,-.16);
  s.onTick=t=>{
    const reach=(contact:number)=>ease(t,contact-.24,contact)-ease(t,contact+.075,contact+.27);
    const translate=Math.max(reach(11.55),reach(22.45));
    const checkout=Math.max(reach(15.23),reach(60.4),reach(65.1),reach(72.54));
    s.sockets.tapTranslate.position.z=.28-.221*translate;
    s.sockets.tapCheckout.position.z=.28-.223*checkout;
    const scan=t>=22?ease(t,22.45,23.42):ease(t,11.55,12.65);
    if(t<16.03){
      device.draw(t>=15.23?"order":t>=12.65?"en":t>=11.55?"scan":"cn",0,0,scan);
    }else if(t<25){
      device.draw(t>=23.42?"en":t>=22.45?"scan":"cn",0,0,scan);
    }else if(t<60.40){
      device.draw("en");
    }else if(t<65.1){
      const joins=[63.58,63.81,64.04].filter(sec=>t>=sec).length;
      device.draw("group",0,joins);
    }else if(t<72.54){
      const progress=1-Math.pow(1-T.MathUtils.clamp((t-65.10)/2.78,0,1),3);
      device.draw("game",progress*Math.PI*5.6);
    }else{
      device.draw("browse",0,0,ease(t,72.54,73.5));
    }
    reward.visible=t>=68.48&&t<71.73;
    const rise=ease(t,68.48,69.14);
    reward.position.set(.13+.42*rise,1.26+.42*rise,-.16+.15*rise);
    reward.rotation.z=-.22*rise;
  };
  return s;
}
function forward(){
  const s=stage("forward"),p=s.group;
  wall(p,steel,11);
  for(const x of [-2.55,-1.05,2.60])shelving(p,x,-1.94);
  table(p,3.6,-.35,.98,steel,0,.66);
  const exit=group(p,2.44,0,-1.39);
  box(exit,blue,.99,.12,1.45,0,.28,0);
  box(exit,blue,.96,1.15,.08,0,.88,-.69);
  box(exit,blue,.96,.08,1.45,0,1.47,0);
  for(const x of [-.46,.46])box(exit,navy,.07,1.15,1.34,x,.88,-.05);
  box(exit,steel,.80,.065,.49,0,.948,.25);
  box(exit,cream,.97,.80,.76,0,.70,.95);
  box(exit,navy,.77,.27,.032,0,1.08,1.34);
  for(const x of [-.48,.48])for(const z of [-.43,.93]){
    const tire=round(exit,rubber,.23,.13,x,.23,z);tire.rotation.z=Math.PI/2;
  }
  const moving=parcel(p,-1.48,.98,-.31);
  const conveyor=group(p,1.63,.91,-.35);
  for(let i=0;i<7;i++)box(conveyor,i%2?steel:navy,.115,.055,.66,i*.14-.42,0,0);
  const tape=round(group(p),gold,.12,.09,-.30,1.05,-.41);
  socket(s,moving.body,"forwardParcel",0,.242,.115);
  s.onTick=t=>{
    moving.body.position.x=mix(-1.46,-.025,ease(t,25.08,27.50))+2.26*ease(t,29.56,31.13);
    moving.body.position.z=-.31-.25*ease(t,30.85,31.42);
    moving.label.visible=t>=28.26;
    tape.rotation.z=ease(t,27.9,28.38)*Math.PI*2;
    exit.position.x=2.44+.78*ease(t,31.3,32.62);
    moving.body.position.x+=.78*ease(t,31.3,32.62);
  };
  return s;
}
function home(){
  const s=stage("home"),p=s.group;
  wall(p,plaster);window(p,-1.22,1.96,1.74);
  box(p,blue,1.36,.60,.47,1.20,.31,-1.38);
  box(p,mint,1.36,.62,.13,1.20,.71,-1.61);
  box(p,cream,.38,.32,.27,1.48,.75,-1.43);
  table(p,2,-.37,1.02,oak,0,.62);
  const opened=parcel(p,.14,1.02,-.36);
  const product=fan(p,.14,1.06,-.36,.68);
  socket(s,opened.hinge,"homeFlap",.12,0,.30);
  socket(s,product.body,"homeFan",0,.105,.052);
  s.onTick=t=>{
    opened.hinge.rotation.x=-1.64*ease(t,32.9,34.1);
    const lift=ease(t,34.12,35.34);
    product.body.visible=t>=33.45;
    product.body.position.set(.14-.28*lift,1.06+.23*lift,-.36+.12*lift);
    product.body.scale.setScalar(mix(.68,1,lift));
    product.body.rotation.y=.53*Math.sin(Math.PI*ease(t,35.18,37.55));
    product.rotor.rotation.z=22*Math.max(0,t-35.9);
  };
  return s;
}
function factory(){
  const s=stage("factory"),p=s.group;
  wall(p,steel,12);
  for(const x of [-3.8,-1.9,0,1.9,3.8]){
    box(p,navy,.15,3.2,.17,x,1.60,-2.34);
    window(p,x+.57,2.06,.82);
  }
  box(p,navy,4.4,.16,1.12,0,.84,-.35);
  for(const x of [-1.82,1.82])box(p,steel,.14,.83,.75,x,.41,-.35);
  for(let i=0;i<14;i++)box(p,i%2?rubber:steel,.25,.066,1.02,-1.97+i*.3,.946,-.35);
  for(const x of [-.47,.47])box(p,jade,.14,1.17,.61,x,1.53,-.39);
  box(p,jade,1.20,.26,.89,0,2.11,-.39);
  const press=group(p,0,1.8,-.39);
  box(press,steel,.16,.44,.16,0,0,0);
  box(press,navy,.51,.082,.49,0,-.235,0);
  const units=[fan(p,-1.43,.985,-.32),fan(p,-.6,.985,-.32),fan(p,.81,.985,-.32)];
  const demo=screenDevice(p,1.21,1.26,-.06,.79);
  const dispatch=parcel(p,1.84,.984,-.37);
  socket(s,p,"press",0,1.50,-.25);
  socket(s,p,"belt",.78,1.13,-.32);
  socket(s,demo.rig,"factoryPhone",0,.10,.05);
  s.onTick=t=>{
    const feed=ease(t,44.60,46.17),output=ease(t,47.02,50.50);
    units[1].body.position.x=mix(-1.05,-.04,feed)+1.53*output;
    units[2].body.visible=t<44.42;
    for(const [i,f] of units.entries())f.rotor.rotation.z=(t-37.74)*(9+i*4);
    press.position.y=1.80-.18*(ease(t,45.60,46.42)-ease(t,46.57,47.13));
    demo.rig.visible=t<44.42;
    if(t<44.42)demo.draw("game",ease(t,38.20,41.93)*Math.PI*2);
    dispatch.hinge.rotation.x=-1.15*(1-ease(t,49.65,50.54));
  };
  return s;
}
function routes(){
  const s=stage("routes"),p=s.group;
  wall(p,plaster,11);
  box(p,oak,4.42,.13,1.80,0,.78,-.24);
  for(const x of [-1.88,1.88])box(p,oak,.19,.71,1.47,x,.36,-.24);
  box(p,clay,3.82,.035,.50,0,.866,-.65);
  box(p,jade,3.82,.035,.46,0,.866,.18);
  for(const x of [-.59,.24]) {
    box(p,cream,.30,.31,.25,x,1.036,-.93);
    box(p,clay,.33,.055,.30,x,1.20,-.93);
  }
  const long=fan(p,-1.60,.893,-.57,.80),direct=fan(p,-1.60,.893,.19,.80);
  const upper=tokens(long.body,.15,.025,.03,5);
  tokens(direct.body,.15,.025,.03,1);
  const stations=[-.62,.27];
  const gateTokens=stations.map(x=>tokens(p,x,.893,-.28,2));
  s.onTick=t=>{
    const a=mix(-1.60,-.59,ease(t,50.84,51.52));
    const b=mix(0,.85,ease(t,51.66,52.72));
    const c=mix(0,1.03,ease(t,53,54.66));
    long.body.position.x=a+b+c;
    direct.body.position.x=mix(-1.60,1.29,ease(t,54.85,57.90));
    upper.forEach((token,i)=>token.visible=i===0||(i<=2?t>=51.52:t>=52.72));
    gateTokens.forEach((stack,i)=>stack.forEach(token=>{token.visible=t<(i===0?51.52:52.72);}));
  };
  return s;
}
export function buildSets(logo?: HTMLImageElement){
  const sets=[market(logo),phone(),forward(),home(),factory(),routes()];
  for(const set of sets)batchScenery(set.group);
  return sets;
}

