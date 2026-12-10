import * as T from "three";
import { addSwayingBanderitas, Batch, buildInteriorRoom, makeToonMaterial, NOINK, texPlaster, type StageSetHandle } from "../../engine";
import { CUE, HEMS, SHOTS, STEPS } from "./PLAN";

const tone=(color:string)=>makeToonMaterial({color,blotch:.055});
const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
const accent=(t:number,cues:number[],width:number)=>Math.max(0,...cues.map(s=>1-Math.abs(t-s)/width));
function group(parent:T.Group,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function stage(id:string):StageSetHandle{return {id,group:new T.Group(),practicals:[],sockets:{}};}
function shape(points:number[][]){const p=new T.Shape();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;}
function solid(p:T.Shape,depth:number,radius:number){return new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSegments:2,bevelThickness:radius,bevelSize:radius,curveSegments:8,steps:1}).translate(0,0,-depth*.5);}

export function buildSets():StageSetHandle[]{
  const creme=tone("#fff0d6"), gum=tone("#d6a277"), dark=tone("#34354e"), teal=tone("#387f83"), aqua=tone("#77b6aa"), purple=tone("#86577c"), rose=tone("#cc695c"), peach=tone("#eaa279"), gold=tone("#d4a658"), brown=tone("#915d51");
  const sand=makeToonMaterial({map:texPlaster("#e7c799",4,4,58),blotch:.05});
  const denim=[tone("#426292"),tone("#5b79a4"),tone("#2e4c75"),tone("#625e92")], seam=tone("#9ab0ca"), brass=tone("#d8ad65");
  const sneakerTop=solid(shape([[-.31,.053],[-.31,.188],[-.24,.245],[-.14,.206],[-.072,.145],[.08,.110],[.23,.089],[.30,.068],[.28,.045]]),.165,.033);
  const outsole=solid(shape([[-.33,.015],[-.31,.052],[-.12,.058],[.18,.053],[.31,.044],[.325,.024],[.28,.003],[-.26,.003]]),.207,.013);
  const side=solid(shape([[-.27,.083],[-.25,.174],[-.16,.148],[-.08,.105],[.09,.08],[.04,.057],[-.16,.060]]),.01,.008);
  function sneaker(parent:T.Group,x:number,y:number,z:number,color:T.Material,lit=true){
    const g=group(parent,x,y,z), b=new Batch();
    b.add(outsole,creme);b.add(sneakerTop,color);
    for(const sign of [-1,1]){
      b.add(side,dark,{tr:geo=>geo.translate(0,0,sign*.098)});
      b.box(gum,.49,.017,.012,-.014,.02,sign*.113);
      b.box(creme,.132,.027,.015,-.026,.096,sign*.11,0,-.29);
      for(let j=0;j<4;j++) b.box(dark,.030,.014,.01,-.20+.057*j,.005,sign*.115);
    }
    for(let j=0;j<5;j++) b.box(creme,.03,.02,.155,-.10+.049*j,.171-j*.015,0,0,-.29);
    b.box(aqua,.031,.066,.103,-.327,.195,0,0,-.10);b.flush(g);
    const leds=lit?["#ff548a","#ffbf57","#56f5e0"].map((hex,j)=>{
      const m=new T.MeshBasicMaterial({color:hex,toneMapped:false});
      for(const s of [-1,1]){const pod=new T.Mesh(new T.SphereGeometry(.036,12,8),m);pod.scale.set(.83,.67,.37);pod.position.set(-.267+j*.068,.049,s*.116);pod.layers.set(NOINK);g.add(pod);}
      return {m,color:new T.Color(hex)};
    }):[];
    return {g,flash:(power:number)=>leds.forEach(({m,color})=>m.color.copy(color).multiplyScalar(.31+power*2.7))};
  }
  const pantsForm=solid(shape([[-.29,.92],[.29,.92],[.33,.71],[.33,.48],[.39,.05],[.34,.015],[.075,.015],[.044,.065],[.006,.53],[-.029,.53],[-.071,.05],[-.108,.015],[-.36,.015],[-.40,.062],[-.34,.47],[-.33,.73]]),.106,.034);
  function jeans(parent:T.Group,x:number,y:number,z:number,shade:number){
    const g=group(parent,x,y,z), b=new Batch(), cloth=denim[shade];
    b.add(pantsForm,cloth);b.box(denim[2],.573,.061,.186,0,.88,0);
    for(const sign of [-1,1]){
      b.box(seam,.009,.62,.016,sign*.277,.345,.103,0,sign*.085);
      b.box(denim[2],.253,.047,.17,sign*.229,.055,0,0,sign*.035);
      b.box(seam,.22,.01,.015,sign*.23,.073,.094);
      b.box(seam,.126,.010,.012,sign*.202,.74,.107,0,sign*.44);
      for(let i=0;i<3;i++) b.box(seam,.040+i*.021,.006,.015,sign*(.19+i*.021),.46-i*.029,.101,0,sign*.22);
      b.box(cloth,.022,.08,.018,sign*.199,.884,.101);
    }
    b.box(brass,.034,.029,.012,0,.868,.106);b.box(denim[2],.018,.135,.013,0,.785,.09);b.flush(g);return g;
  }
  function plant(b:Batch,x:number,z:number,k=1){
    b.cyl(rose,.24*k,.18*k,.32*k,x,.16*k,z,12);b.cyl(dark,.22*k,.22*k,.022*k,x,.324*k,z,12);
    for(let i=0;i<7;i++){
      const a=i*2.4, h=(.61+i%3*.08)*k;
      b.cyl(teal,.016,.025,h*.62,x+Math.sin(a)*.07,.33*k+h*.26,z+Math.cos(a)*.07,7,0,Math.sin(a)*.4);
      b.add(new T.IcosahedronGeometry(.20,1),i%3?aqua:teal,{tr:g=>g.scale(.49*k,1.60*k,.56*k).rotateZ(Math.sin(a)*.83).translate(x+Math.sin(a)*.20*k,.38*k+h*.61,z+Math.cos(a)*.17*k)});
    }
  }
  function arch(b:Batch,x:number,z:number){
    const r=.92,h=1.63,p=new T.Shape();p.absarc(0,h,r+.18,0,Math.PI,false);p.absarc(0,h,r,Math.PI,0,true);p.closePath();b.add(solid(p,.22,.022),creme,{tr:g=>g.translate(x,0,z)});
    for(const sign of [-1,1]){const xx=x+sign*(r+.09);b.box(creme,.185,h,.24,xx,h*.5,z);b.box(gold,.29,.12,.31,xx,.15,z);b.box(teal,.26,.105,.31,xx,h-.06,z);}
  }
  const yard=stage("yard"), y=new Batch();
  y.box(sand,19,.24,17,0,-.135,-2);
  for(let i=-4;i<=4;i++)for(let j=-2;j<=4;j++)if((i+j)%2===0)y.box(i%2===0?creme:peach,.90,.009,.90,i*.92,-.006,j*.92);
  y.box(teal,14,.32,1.6,0,2.99,-3.77);y.box(gold,14,.11,.18,0,2.78,-2.98);
  for(const x of [-4.65,-2.34,0,2.34,4.65]){
    arch(y,x,-3.25);y.box(sand,2.15,.25,.32,x,2.71,-3.30);y.box(aqua,2.14,1.22,.19,x,.61,-5.23);
    y.box(creme,2.12,.11,.26,x,1.23,-5.18);
  }
  for(const x of [-2.35,2.35]){
    y.box(brown,1.43,.08,.40,x,.46,-1.73);y.box(brown,1.43,.27,.06,x,.75,-1.89);
    for(const sign of [-1,1])y.box(teal,.075,.46,.35,x+sign*.58,.23,-1.72);
    plant(y,x*1.31,-.9,1.3);
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*1.66,z=-7.1-(i%3)*1.18;
    y.cyl(brown,.085,.14,2.7,x,1.35,z,9);
    for(let j=0;j<3;j++) y.add(new T.IcosahedronGeometry(1,1),j%2?teal:aqua,{tr:g=>g.scale(.93,1.06,.76).translate(x+(j-1)*.52,2.64+(j%2)*.50,z)});
  }
  y.flush(yard.group);
  // Inserts use 3D footwear at floor level. The actor rig stays unchanged above the crop.
  const shoes=[sneaker(yard.group,-.79,.011,1.15,rose),sneaker(yard.group,-.49,.011,.89,teal)];
  shoes.forEach(({g},i)=>{
    g.scale.setScalar(.66);const b=new Batch();
    b.cyl(creme,.107,.096,.173,-.212,.286,0,12,0,.06);
    b.cyl(denim[i],.154,.125,.86,-.226,.776,0,14,0,.045);
    b.cyl(seam,.128,.129,.043,-.207,.366,0,14,0,.045);b.flush(g);
  });
  const cuffs=jeans(yard.group,.72,.018,.96,0);cuffs.scale.set(.69,1.02,.94);
  const cuffShoes=[sneaker(cuffs,-.18,-.015,0,dark,false),sneaker(cuffs,.22,-.015,0,dark,false)];
  cuffShoes.forEach(({g},i)=>{g.rotation.y=i?-.95:-2.2;g.scale.setScalar(.55);});
  const inserts=SHOTS.filter(s=>s.setId==="yard"&&/shoes|heels|denim|cuffs/.test(s.name));
  yard.onTick=t=>{
    const insert=inserts.find(s=>s.startSec<=t&&t<s.endSec)?.name??"";
    const inShoe=/shoes|heels/.test(insert);
    shoes.forEach(({g,flash},i)=>{
      const strike=STEPS.filter((_,n)=>n%2===i), stomp=accent(t,strike,.22);
      const lift=Math.max(0,...strike.map(s=>Math.sin(Math.PI*T.MathUtils.clamp((t-(s-.39))/.39,0,1))));
      g.visible=inShoe;g.position.set((i?-.49:-.79)+.063*lift,.011+.078*lift,i?.89:1.15);
      g.rotation.set(0,i?-.66:-.91,.25*lift);flash(stomp);
    });
    cuffs.visible=/denim|cuffs/.test(insert);
    const sweep=accent(t,HEMS,.24);cuffs.rotation.set(0,-.16+.21*sweep,-.045*sweep);cuffs.position.x=.72+.045*sweep;
  };

  const mall=stage("mall");
  const {batch:m}=buildInteriorRoom(mall.group,mall.practicals,{width:12,depth:12,height:4.65,floorStyle:"checker",wallColor:"#ebc9a5",dadoColor:"#814f76",pendantLampPos:[0,3.80,-1.5],pendantColor:"#ffd6a5",pendantIntensity:1.5});
  m.box(teal,4.38,.30,2.77,0,.15,-1.80);m.box(creme,4.48,.076,2.85,0,.32,-1.79);m.box(gold,4.45,.055,.12,0,.28,-.375);
  for(const x of [-2.18,2.18]){
    m.box(purple,.28,3.05,.48,x,1.70,-2.46);m.box(brass,.38,.11,.57,x,3.17,-2.46);m.box(creme,.46,.17,.60,x,.38,-2.46);
    m.box(dark,1.46,2.21,.16,x*1.78,1.46,-3.8);m.box(aqua,1.34,2.05,.05,x*1.78,1.48,-3.70);plant(m,x*1.52,-1.55,1.34);
  }
  m.box(purple,4.67,.26,.52,0,3.24,-2.50);m.box(gold,4.38,.06,.095,0,3.39,-2.23);
  m.box(dark,4.12,2.78,.17,0,1.78,-2.82);
  for(let i=0;i<10;i++) m.box(i%2?purple:teal,.38,2.56,.05,(i-4.5)*.404,1.79,-2.715);
  m.cyl(teal,.45,.57,.53,-.74,.63,-1.08,20);m.cyl(gold,.50,.50,.08,-.74,.91,-1.08,22);
  m.cyl(purple,.51,.62,.20,.76,.46,-1.19,24);m.cyl(gold,.55,.55,.055,.76,.585,-1.19,24);
  m.cyl(dark,.026,.026,1.23,.76,1.12,-1.31,11);m.box(brass,.69,.035,.08,.76,1.69,-1.29);
  m.flush(mall.group);
  const showShoe=sneaker(mall.group,-.74,.96,-1.05,rose);
  const showPants=jeans(mall.group,.76,.62,-1.14,0);showPants.scale.setScalar(1.19);
  const rope=group(mall.group,0,0,-.35), r=new Batch();
  for(const x of [-1.58,1.58]){r.cyl(gold,.034,.043,.62,x,.33,0,13);r.cyl(dark,.13,.155,.06,x,.045,0,16);r.add(new T.SphereGeometry(.060,12,8),gold,{tr:g=>g.translate(x,.652,0)});}
  r.add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-1.58,.59,0),new T.Vector3(0,.44,.04),new T.Vector3(1.58,.59,0)]),24,.029,8,false),rose);r.flush(rope);
  const runway=group(mall.group,0,.012,-.38),rb=new Batch();rb.box(purple,2.30,.017,2.08,0,.01,.85);
  for(const x of [-1.06,1.06])for(let j=0;j<9;j++)rb.box(gold,.043,.018,.095,x,.025,j*.22);rb.flush(runway);
  const lamp={pos:new T.Vector3(.77,2.5,-.6),color:new T.Color("#f1b877"),intensity:1.1,distance:3.1};mall.practicals.push(lamp);
  const wash=new T.PointLight("#f3bc77",12,5,2);mall.group.add(wash);
  mall.onTick=t=>{
    const modern=t>=44.56&&t<57.4, reuse=t>=CUE.payoff, weight=modern?ease(t,44.56,46.4):reuse?ease(t,CUE.payoff,CUE.payoff+1.45):0;
    rope.visible=!modern&&weight<.64;runway.visible=modern||weight>.58;
    const arc=weight*Math.sin(t*2.2);lamp.pos.set(.75+arc*.68,2.54,-.52);lamp.color.set("#edba80").lerp(new T.Color("#80c9dc"),weight);lamp.intensity=1.15+weight;
    wash.position.copy(lamp.pos);wash.color.copy(lamp.color);wash.intensity=7+weight*18;
    showShoe.g.visible=t<57.4||reuse;showShoe.g.rotation.y=-.24+.48*Math.sin((t-32)*.72);
    showShoe.flash(.17+.75*accent(t,[CUE.shiny],.72));showPants.rotation.y=.10+.25*weight*Math.sin((t-CUE.comeback)*2.2);
  };

  const market=stage("market"), q=new Batch();
  q.box(sand,21,.26,19,0,-.143,-3);
  for(let j=0;j<8;j++)for(let i=-5;i<5;i++) if((i+j)%3!==0)q.box((i+j)%2?peach:creme,.43,.012,.21,(i+(j%2)*.5)*.49,-.008,-2.07+j*.34);
  for(const [i,x] of [-3.5,0,3.5].entries()){
    const z=i===1?-1.46:-2.55;
    for(const xx of [-1.58,1.58])for(const zz of [-.70,.65])q.box(brown,.084,2.72,.086,x+xx,1.36,z+zz);
    for(let strip=0;strip<12;strip++)q.box(i===1?(strip%2?rose:creme):(strip%2?teal:aqua),.269,.055,1.57,x-1.485+strip*.27,2.65,z);
    for(let strip=0;strip<12;strip++)q.cyl(i===1?(strip%2?rose:creme):(strip%2?teal:aqua),.135,.135,.055,x-1.485+strip*.27,2.555,z+.798,12,Math.PI/2);
    q.box(dark,3.0,.52,.076,x,.31,z-.63);
    if(i!==1){q.box(brown,2.8,.095,.80,x,.78,z+.32);for(const xx of [-1.19,1.19])q.box(brown,.085,.78,.64,x+xx,.39,z+.32);
      for(let j=0;j<6;j++){const cx=x+(j-2.5)*.40;q.box(gum,.32,.16,.36,cx,.90,z+.36);for(let k=0;k<3;k++)q.box([rose,gold,teal][(j+k)%3],.29,.048,.29,cx,1.0+.05*k,z+.36);}}
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*2.25,h=3.9+i%3*.62,z=-6.8-(i%2)*.55;
    q.box(i%2?peach:creme,2.13,h,1.31,x,h*.5,z);q.box(brown,2.27,.19,1.45,x,h+.04,z);
    for(const dx of [-.54,.54]){q.box(teal,.74,.88,.08,x+dx,h-.85,z+.69);q.box(creme,.043,.87,.051,x+dx,h-.85,z+.75);q.box(creme,.76,.06,.06,x+dx,h-.85,z+.75);}
  }
  q.box(brown,.84,.095,.59,-.88,.77,-1.02);for(const x of [-1.20,-.55])q.box(brown,.075,.74,.49,x,.4,-1.02);
  q.cyl(dark,.023,.023,1.96,.44,1.74,-1.28,12,0,Math.PI/2);
  for(const x of [-.54,1.42]){q.cyl(dark,.028,.028,1.74,x,.87,-1.28,12);q.box(brown,.26,.07,.47,x,.043,-1.28);}
  plant(q,2.53,-.92,1.1);q.flush(market.group);
  addSwayingBanderitas(market.group,[-5.3,3.31,-3.36],[5.3,3.55,-3.36],.51,["#e56e62","#efd16f","#6aafa6","#af8bc2"]);
  const copies=[0,1,2,3].map((c,i)=>{
    const rail=group(market.group,-.22+.43*i,.83,-1.26+i*.055), p=jeans(rail,0,0,0,c);
    p.scale.setScalar(.87);const hanger=new Batch();hanger.box(gold,.47,.034,.095,0,.825,0);hanger.cyl(dark,.012,.012,.095,0,.87,0,8);hanger.flush(rail);return rail;
  });
  const stacks=[0,1,2,3,4].map((i)=>{const g=group(market.group,-.88,.82+i*.054,-1.02),b=new Batch();b.box(denim[i%4],.40,.054,.37,0,0,0);b.box(seam,.32,.008,.012,0,.013,.190);b.flush(g);return g;});
  market.onTick=t=>{
    copies.forEach((g,i)=>{const at=CUE.copies+(i-1)*.4, swing=i?ease(t,at,at+.33):1;g.visible=i===0||t>=at;g.position.x=-.22+.43*i-(1-swing)*.15;g.rotation.set(.15*(1-swing),-.18+i*.13+(1-swing)*1.15,0);});
    stacks.forEach((g,i)=>{const at=68.05+(i-2)*.38,u=ease(t,at,at+.26);g.visible=i<2||t>at;g.position.y=.82+i*.054+(1-u)*.23;g.rotation.y=(i%2?-.07:.058)+.20*(1-u);});
  };
  return [yard,mall,market];
}
