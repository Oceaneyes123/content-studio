import * as T from "three";
import { addHeritageHouse, Batch, buildInteriorRoom, drawCharacterRig, makeToonMaterial, NOINK, registerProp2D,
  type EvaluatedActorPose, type StageSetHandle } from "../../engine";
import { C, CAST, POS, PRESS, snap } from "./PLAN";

registerProp2D("fan-tissue", ({g,ink}) => {
  g.fillStyle="#fff3df"; g.strokeStyle=ink.color; g.lineWidth=4;
  g.beginPath(); g.moveTo(-15,-19); g.lineTo(20,-27); g.lineTo(32,-20); g.lineTo(48,-10);
  g.lineTo(41,9); g.lineTo(18,28); g.lineTo(-14,17); g.quadraticCurveTo(-4,0,-15,-19); g.fill(); g.stroke();
});

type XYZ = [number,number,number];
const box = new T.BoxGeometry(1,1,1), egg = new T.SphereGeometry(1,24,16);
const mat = (color:string) => makeToonMaterial({color,blotch:.045});
const ease = T.MathUtils.smootherstep;
const clamp = T.MathUtils.clamp;
const between = (t:number,a:number,b:number) => t>=snap(a) && t<snap(b);
const stage = (id:string):StageSetHandle => ({id,group:new T.Group(),practicals:[],sockets:{}});
function group(p:T.Group,x=0,y=0,z=0) { const g=new T.Group(); g.position.set(x,y,z); p.add(g); return g; }
function mesh(p:T.Group,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0) {
  const o=new T.Mesh(g,m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; p.add(o); return o;
}
function block(p:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number) {
  const o=mesh(p,box,m,x,y,z); o.scale.set(w,h,d); return o;
}
function oval(p:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {
  const o=mesh(p,egg,m,x,y,z); o.scale.set(w,h,d); return o;
}
function tube(p:T.Group,m:T.Material,r:number,pts:XYZ[]) {
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),20,r,7,false),m);
}
function ring(p:T.Group,m:T.Material,r:number,w:number,x=0,y=0,z=0) {
  return mesh(p,new T.TorusGeometry(r,w,8,48),m,x,y,z);
}
function socket(s:StageSetHandle,p:T.Group,name:string,x:number,y:number,z:number) {
  const o=new T.Object3D(); o.position.set(x,y,z); p.add(o); s.sockets[name]=o; return o;
}
function cloth(p:T.Group,m:T.Material,w:number,h:number) {
  m.side=T.DoubleSide;
  return mesh(p,new T.PlaneGeometry(w,h,28,14),m);
}

function pillowFace(parent:T.Group, who:typeof CAST.kid | typeof CAST.kuya, sign:number) {
  // ponytail: use the same rig art cropped to the head; the quilt hides the reclining body.
  const rig=document.createElement("canvas"), crop=document.createElement("canvas");
  crop.width=305; crop.height=270;
  const ctx=crop.getContext("2d")!;
  const map=new T.CanvasTexture(crop); map.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map,alphaTest:.5,depthWrite:true,side:T.DoubleSide,color:"#bcc5e2"});
  const o=mesh(parent,new T.PlaneGeometry(.51,.45),m,0,.24,-1.26);
  o.layers.set(NOINK); o.castShadow=o.receiveShadow=false;
  let last="";
  return (visible:boolean,t:number,awake:boolean,gaze:number) => {
    o.visible=visible; if(!visible) return;
    const blink=awake && ((t+sign*.6)%2.63+2.63)%2.63<.14;
    const pose:EvaluatedActorPose={turn:"S",stretchY:1,torsoLean:0,headTilt:sign*.11,gazeX:gaze,gazeY:.20,
      brow:awake?"raised":"neutral",eye:awake&&!blink?"open":"blink",mouth:awake?"smile":"neutral",hopY:0,secondaryLag:0};
    const key=`${pose.eye}:${gaze}:${awake}`;
    if(key!==last) {
      drawCharacterRig(rig,who,pose,1); ctx.clearRect(0,0,440,388);
      ctx.drawImage(rig,147,who.build==="child"?334:175,305,270,0,0,305,270); map.needsUpdate=true; last=key;
    }
    o.rotation.x=-.47; o.rotation.z=sign*(awake?.09:.21);
  };
}

export function buildSets():StageSetHandle[] {
  const bed=stage("bedroom"), ride=stage("ride"), bath=stage("washroom");
  const cream=mat("#f2ddaf"), wood=mat("#aa6445"), dark=mat("#4d3249"), steel=mat("#a1b8bc");
  const brass=mat("#eac471"), teal=mat("#4e969b"), seafoam=mat("#87c8ba"), coral=mat("#df7c6f"), navy=mat("#3d5287");
  const {batch:b}=buildInteriorRoom(bed.group,bed.practicals,{width:7,depth:6.3,height:3.55,wallColor:"#9d9bc8",dadoColor:"#697ea6",
    pendantLampPos:[-.88,3.17,-1.65],pendantIntensity:1.03,pendantColor:"#ffc079"});
  b.box(wood,3.27,.045,.58,0,.019,1.60);
  for(let i=0;i<15;i++) b.box(i%3===0?cream:teal,.059,.008,.54,-1.48+i*.211,.046,1.60);
  b.box(dark,1.80,1.33,.11,1.35,1.98,-2.86);
  const glass=new T.MeshBasicMaterial({color:"#849cda"});
  const sky=block(bed.group,glass,1.63,1.16,.018,1.35,1.98,-2.789);
  sky.layers.set(NOINK);
  const moon=oval(bed.group,new T.MeshBasicMaterial({color:"#fff1b6"}),1.57,2.25,-2.765,.165,.165,.013);
  moon.layers.set(NOINK); moon.castShadow=false;
  for(const x of [.54,1.35,2.16]) b.box(cream,.042,1.17,.055,x,1.98,-2.76);
  b.box(cream,1.65,.046,.055,1.35,1.98,-2.75);
  b.box(wood,1.88,.052,.062,1.35,2.67,-2.61);
  const curtains=[.72,2.02].map((x,i)=>cloth(group(bed.group,x,2.06,-2.67),mat(i?"#eed29c":"#e3ba91"),.42,1.16));
  b.box(wood,.73,.53,.36,1.72,.34,-1.31);
  b.box(cream,.76,.045,.41,1.72,.632,-1.30);
  const tissues=group(bed.group,1.59,.659,-1.19);
  block(tissues,coral,.30,.105,.19,0,.048,0);
  block(tissues,dark,.19,.009,.046,0,.103,0);
  const tissue=cloth(group(tissues,0,.145,0),cream.clone(),.17,.10);
  tissue.rotation.x=-.28;
  b.box(wood,.78,.035,.22,-1.55,1.85,-2.94);
  for(let i=0;i<7;i++) b.box([navy,teal,coral,cream][i%4],.063,.16+(i%3)*.041,.16,-1.81+i*.085,1.95+(i%3)*.021,-2.96);
  b.box(dark,.54,.44,.052,-.40,2.10,-2.99);
  b.box(cream,.47,.37,.023,-.40,2.10,-2.954);
  oval(bed.group,brass,-.38,2.14,-2.936,.095,.095,.012);
  oval(bed.group,navy,-.45,2.03,-2.932,.15,.049,.015);
  const beds=[[-.94,CAST.kuya,seafoam],[.94,CAST.kid,coral]] as const;
  const sleep=beds.map(([x,who,color],i)=>{
    const p=group(bed.group,x,.39,-.55);
    for(const dx of [-.37,.37]) for(const z of [-1.48,.30]) b.box(dark,.082,.38,.086,x+dx,.19,z);
    b.box(wood,.86,.12,2.02,x,.25,-.59);
    b.box(cream,.84,.115,1.99,x,.344,-.59);
    for(const [z,h] of [[-1.58,.64],[.42,.26]]) {
      b.box(wood,.91,h,.075,x,.32+h*.30,z);
      b.box(dark,.94,.047,.093,x,.32+h*.8,z);
      for(const dx of [-.43,.43]) b.box(dark,.054,h+.07,.090,x+dx,.34+h*.30,z);
    }
    oval(p,cream,0,.055,-.735,.36,.083,.245);
    const quiltM=color.clone();
    const q=cloth(p,quiltM,.87,1.35); q.rotation.x=-Math.PI/2; q.position.set(0,.105,.128);
    const hem=cloth(p,mat(i?"#f8b08b":"#b7e0c4"),.885,.082); hem.rotation.x=-Math.PI/2; hem.position.set(0,.112,.735);
    const head=group(p,0,0,.47);
    return {q,hem,face:pillowFace(head,who,i?1:-1)};
  });
  b.flush(bed.group);

  const stand=group(bed.group,0,0,POS.fan[2]);
  oval(stand,teal,0,.042,0,.345,.063,.245);
  oval(stand,dark,0,.019,0,.34,.028,.24);
  mesh(stand,new T.CylinderGeometry(.034,.043,.68,20),steel,0,.395,0);
  mesh(stand,new T.CylinderGeometry(.068,.071,.16,18),teal,0,.155,0);
  block(stand,dark,.156,.22,.102,.095,.740,0);
  block(stand,seafoam,.126,.182,.082,.105,.746,.026);
  const dial=group(stand,.124,.768,.079);
  const knob=mesh(dial,new T.CylinderGeometry(.039,.043,.034,24),brass); knob.rotation.x=Math.PI/2;
  block(dial,dark,.009,.029,.009,0,.007,.021);
  for(const [i,a] of [-1.1,0,1.1].entries()) oval(stand,i===2?coral:cream,.124+.056*Math.sin(a),.77+.055*Math.cos(a),.071,.006,.006,.004);
  socket(bed,stand,"fan-switch",.124,.768,.113);
  tube(bed.group,dark,.009,[[.12,.026,.48],[.39,.022,.92],[1.11,.022,1.09],[2,.036,.99],[3.1,.061,1.11]]);
  const head=group(stand,0,1.10,0);
  oval(head,teal,0,0,-.093,.142,.143,.128);
  const rotor=group(head,0,0,.015);
  const spinMat=seafoam.clone(); spinMat.side=T.DoubleSide;
  const blade=new T.Shape(); blade.moveTo(.032,-.038); blade.bezierCurveTo(.110,-.120,.274,-.144,.286,-.021);
  blade.bezierCurveTo(.301,.111,.150,.071,.036,.048); blade.closePath();
  const bladeGeo=new T.ExtrudeGeometry(blade,{depth:.013,bevelEnabled:true,bevelSegments:1,bevelThickness:.006,bevelSize:.004,steps:1});
  for(let i=0;i<3;i++) mesh(rotor,bladeGeo,spinMat).rotation.z=i*Math.PI*2/3;
  for(const z of [-.057,.104]) {
    ring(head,dark,.318,.009,0,0,z);
    for(const r of [.119,.204,.270]) ring(head,steel,r,.0035,0,0,z);
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8;
      tube(head,steel,.0032,[[.06*Math.cos(a),.06*Math.sin(a),z*1.14],[.23*Math.cos(a),.23*Math.sin(a),z*1.08],[.319*Math.cos(a),.319*Math.sin(a),z]]);
    }
  }
  ring(head,teal,.318,.017,0,0,.029);
  oval(head,brass,0,0,.119,.073,.073,.024);
  const sweepSwitch=mesh(stand,new T.CylinderGeometry(.035,.04,.048,16),brass,.06,1.37,.04);
  socket(bed,stand,"fan-sweep",.06,1.404,.045);
  const pressHand=group(stand,.09,1.41,.05), kidSkin=mat(CAST.kid.skin);
  oval(pressHand,kidSkin,.095,.014,0,.082,.040,.046);
  oval(pressHand,kidSkin,.011,.003,0,.053,.022,.019);
  oval(pressHand,coral,.20,.041,.015,.094,.046,.052);
  const dialHand=group(stand,.127,.76,.134);
  oval(dialHand,kidSkin,.087,-.014,.014,.065,.032,.039);
  oval(dialHand,kidSkin,.020,.016,-.004,.044,.014,.019);
  oval(dialHand,kidSkin,.042,-.038,-.004,.043,.015,.019);
  oval(dialHand,coral,.196,-.043,.029,.091,.035,.042);
  const airMat=new T.MeshBasicMaterial({color:"#d0eeff",transparent:true,opacity:.49,depthWrite:false});
  const air=Array.from({length:11},(_,i)=>{
    const o=oval(bed.group,airMat,0,0,0,.144+(i%3)*.048,.012,.013); o.layers.set(NOINK); o.castShadow=o.receiveShadow=false; return o;
  });
  bed.onTick=(t)=>{
    const nocturnal=t<C.wake || between(t,C.recall,C.doubt) || t>=snap(C.night);
    glass.color.set(nocturnal?"#7284bd":"#b9e2e3"); moon.visible=nocturnal;
    const opening=t<snap(C.reach), last=t>=snap(C.night), oscillates=t>=snap(C.curtain)&&t<snap(C.cold);
    const moved=between(t,C.adjust,C.cold)?ease(t,C.adjust+.14,C.adjust+.73):0;
    stand.position.set(-.13*moved,0,POS.fan[2]+.36*moved);
    const on=!between(t,C.off,PRESS.sweep) && !between(t,C.home,C.recall) && !between(t,C.cold,C.home);
    const phase=last?(t-PRESS.sweep)*2.12:opening?t*1.59:(t-C.curtain)*1.57;
    const yaw=opening||last||oscillates? .78*Math.sin(phase) : .72*ease(t,PRESS.secret,PRESS.secret+.46);
    // Fan faces into the beds, so both grilles have modeled wire and moving blades.
    head.rotation.y=Math.PI-yaw;
    const speed=t>=PRESS.slow&&t<C.cold?9.7:15.9;
    rotor.rotation.z=on?t*speed:1.18;
    const atDial=between(t,PRESS.secret-.32,PRESS.secret+.42)?PRESS.secret:
      between(t,PRESS.slow-.20,PRESS.slow+.49)?PRESS.slow:undefined;
    dialHand.visible=atDial!==undefined;
    if(atDial!==undefined) {
      const grip=ease(t,atDial-.20,atDial-.04)*(1-ease(t,atDial+.12,atDial+.40));
      dialHand.position.x=.127+.27*(1-grip);
      dialHand.rotation.z=(atDial===PRESS.secret?.33:-.35)*ease(t,atDial-.025,atDial+.13);
    }
    dial.rotation.z=-.90+1.83*ease(t,PRESS.secret-.025,PRESS.secret+.13)-1.23*ease(t,PRESS.slow-.025,PRESS.slow+.13);
    if(t>=snap(C.cold)) dial.rotation.z=t<PRESS.sweep?-.90:-.30;
    sweepSwitch.position.y=1.37-.020*ease(t,PRESS.sweep-.07,PRESS.sweep+.08);
    pressHand.visible=between(t,PRESS.sweep-.44,PRESS.sweep+.42);
    pressHand.position.x=.04+.27*(1-ease(t,PRESS.sweep-.43,PRESS.sweep-.02)* (1-ease(t,PRESS.sweep+.08,PRESS.sweep+.41)));
    pressHand.position.y=sweepSwitch.position.y+.046;
    const explain=between(t,C.airflow,C.car)||between(t,C.compare,C.off)||between(t,C.curtain,C.comfort);
    air.forEach((o,i)=>{
      const u=(t*.83+i*.149)%1, r=.24+u*1.60;
      o.visible=on&&explain;
      o.position.set(stand.position.x+Math.sin(yaw)*r+.13*Math.sin(i*4),1.16+(i%4-1.5)*.086+.09*Math.sin(u*4+i),stand.position.z-Math.cos(yaw)*r);
      o.rotation.y=Math.PI/2-yaw; o.scale.y=.010*(1-u*.65);
    });
    sleep.forEach(({q,hem,face},i)=>{
      const sign=i?1:-1, gust=on?Math.max(0,sign*yaw):0;
      const covered=t<snap(C.wake)||t>=snap(C.dial);
      face(covered && !(i===1&&between(t,C.reach,C.sleep)),t,last||t<(i===1?C.sleep:9.3),last&&t>C.question+.7?0:-sign);
      for(const o of [q,hem]) {
        const a=o.geometry.attributes.position; const trim=o===hem;
        for(let j=0;j<a.count;j++) {
          const x=a.getX(j), y=a.getY(j), edge=trim?1:clamp((.67-y)/1.34,0,1);
          const mound=trim?0:(covered?.107:.052)*Math.exp(-8*x*x)*Math.cos(y*1.5)**2;
          a.setZ(j,mound+.012*Math.cos(x*30)+gust*edge**3*(.046+.032*Math.sin(x*13-t*9.4)));
        }
        a.needsUpdate=true; o.geometry.computeVertexNormals();
      }
    });
    curtains.forEach((o,i)=>{
      const a=o.geometry.attributes.position;
      for(let j=0;j<a.count;j++) {
        const x=a.getX(j),y=a.getY(j); const draft=on?Math.max(0,yaw):0;
        a.setZ(j,.034*Math.sin(x*50)+draft*(.57-y)*(.08+.12*Math.sin(t*7+x*9+i)));
      }
      a.needsUpdate=true; o.geometry.computeVertexNormals();
    });
    const lift=between(t,C.cold,C.virus)?Math.sin(Math.PI*ease(t,C.cold+.33,C.virus-.06))*.045:0;
    tissue.position.y=.145+lift;
  };

  // Open passenger side is the camera wall; curb and capiz facades slide past the opposite windows.
  const r=new Batch(), street=new Batch(), village=group(ride.group);
  const vehicle=group(ride.group), vehiclePaint=mat("#57a6ac"), red=mat("#ad5770"), rust=mat("#a46a52"), seat=mat("#a55166");
  r.box(dark,3.26,.14,1.92,0,-.24,-.28);
  for(let i=0;i<13;i++) r.box(i%2?navy:dark,.034,.011,1.8,-1.49+i*.246,-.163,-.28);
  r.box(vehiclePaint,3.35,.52,.106,0,.07,-1.18);
  r.box(steel,3.44,.083,.13,0,.36,-1.14);
  r.box(red,3.41,.083,.137,0,.25,-1.10);
  for(const x of [-1.60,-.92,.08,1.02,1.59]) {
    r.box(steel,.050,1.20,.075,x,.95,-1.13);
    r.box(brass,.019,1.14,.080,x+.02,.95,-1.112);
  }
  r.box(steel,3.42,.11,1.92,0,1.60,-.28);
  r.box(vehiclePaint,3.43,.071,1.97,0,1.67,-.28);
  r.box(cream,3.27,.034,.07,0,1.49,-1.10);
  r.box(seat,2.90,.35,.093,0,.28,-.86);
  r.box(red,2.84,.13,.60,0,.065,-.63);
  for(const x of [-1.32,-.58,.19,.96,1.40]) r.box(rust,.038,.31,.032,x,.29,-.806);
  r.box(vehiclePaint,.24,.68,1.85,1.66,.20,-.31);
  r.box(dark,.038,.038,1.68,1.50,1.06,-.33);
  r.box(steel,3.24,.051,.055,0,1.45,-.62);
  for(const x of [-1.2,-.46,.31,1.07]) ring(vehicle,brass,.055,.009,x,1.35,-.62);
  r.flush(vehicle);
  street.box(mat("#828b99"),250,.15,19,0,-.54,-4.0);
  street.box(mat("#c2ac87"),250,.16,2.7,0,-.46,-9.05);
  for(let i=-8;i<=8;i++) {
    const x=i*7;
    street.box(i%2?cream:brass,2.5,.013,.078,x,-.46,-5.9);
    addHeritageHouse(street,village,{x,z:-13.7,width:6.54,depth:4.7,groundH:2.37,upperH:1.82,wallColor:["#f0cc95","#8dc2b0","#cb92a5","#b3b8d6"][(i+8)%4], roofColor:i%2?"#ad675a":"#708794"});
  }
  street.flush(village);
  ride.onTick=(t)=>{
    const late=t>=snap(C.virus), start=late?(t>=snap(C.doubt)?C.doubt:C.virus):C.car;
    village.position.x=(t-start)*(late?-3.22:-4.37);
    vehicle.position.y=.011*Math.sin(t*11)+.008*Math.sin(t*17);
  };

  const {batch:w}=buildInteriorRoom(bath.group,bath.practicals,{width:6.9,depth:5.7,height:3.45,floorStyle:"checker",
    dadoColor:"#86b7b2",wallColor:"#bfd6bf",pendantLampPos:[-.94,2.96,-.65],pendantIntensity:1.05});
  const sink=group(bath.group,.55,0,-1.06);
  block(sink,teal,.74,.70,.46,0,.35,0);
  block(sink,seafoam,.65,.53,.032,0,.35,.235);
  block(sink,brass,.13,.032,.042,-.08,.49,.254);
  for(const x of [-.30,.30]) block(sink,cream,.15,.085,.71,x,.82,0);
  for(const z of [-.30,.30]) block(sink,cream,.48,.085,.12,0,.82,z);
  block(sink,steel,.49,.08,.51,0,.74,0);
  tube(sink,steel,.025,[[.02,.88,-.29],[.02,1.09,-.27],[.02,1.15,-.16],[.02,1.13,.08],[.02,1.10,.12]]);
  oval(sink,brass,.15,.882,-.25,.064,.031,.039);
  oval(sink,coral,-.257,.887,.19,.059,.021,.044);
  socket(bath,sink,"wash-hands",.022,.969,.123);
  socket(bath,sink,"wash-left",-.116,.972,.146);
  w.box(wood,.79,.64,.068,.55,1.65,-1.66);
  w.box(new T.MeshBasicMaterial({color:"#a5c9c6"}),.68,.53,.025,.55,1.65,-1.616);
  for(let i=0;i<11;i++) for(let j=0;j<3;j++) w.box((i+j)%4?seafoam:cream,.139,.131,.031,-.20+i*.146,.91+j*.139,-1.607);
  w.box(wood,.44,.038,.06,-.36,1.36,-1.39);
  block(bath.group,coral,.27,.36,.062,-.36,1.18,-1.36);
  w.flush(bath.group);
  const drops=Array.from({length:17},()=>{
    const o=oval(sink,new T.MeshBasicMaterial({color:"#b4eff3",transparent:true,opacity:.70,depthWrite:false}),0,0,0,.008,.023,.008);
    o.layers.set(NOINK); o.castShadow=o.receiveShadow=false; return o;
  });
  const hands=group(sink,.02,.94,.16), skin=mat(CAST.kid.skin);
  const palms=[-1,1].map(i=>{
    const hand=group(hands,i*.076,0,.02);
    oval(hand,coral,0,-.019,.194,.076,.044,.103);
    oval(hand,skin,0,-.010,.087,.046,.030,.105);
    oval(hand,skin,0,0,.002,.068,.029,.080);
    for(let f=0;f<4;f++) oval(hand,skin,(f-1.5)*.024,0,-.067,.015,.016,.045-(f===3?.014:0));
    oval(hand,skin,-i*.055,.015,.017,.026,.022,.053).rotation.y=i*.55;
    return hand;
  });
  bath.onTick=(t)=>{
    hands.visible=between(t,C.wash,C.cover);
    palms.forEach((p,i)=>{p.rotation.y=(i?-.42:.42)+.18*Math.sin(t*11+i*2);p.position.y=i*.041+.018*Math.sin(t*14+i*2);});
    drops.forEach((o,i)=>{
      const u=(t*3.6+i*.137)%1;
      o.visible=between(t,C.wash+.07,C.cover-.08);
      o.position.set(.022+Math.sin(i*2.4)*.016*u,1.096-u*(i%3?.14:.29),.119+Math.cos(i*3.1)*.024*u);
    });
  };
  return [bed,ride,bath];
}
