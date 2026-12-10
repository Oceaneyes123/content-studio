import * as T from "three";
import { addHeritageHouse, addStylizedTree, Batch, buildInteriorRoom, makeToonMaterial, NOINK, registerProp2D, texPlaster, type StageSetHandle } from "../../engine";
import { CUE, EVENTS, JUMPS } from "./PLAN";

registerProp2D("talon-phone", ({g,ink}) => {
  g.fillStyle="#485978"; g.strokeStyle=ink.color; g.lineWidth=5;
  g.beginPath(); g.roundRect(-35,-25,70,43,7); g.fill(); g.stroke();
  g.fillStyle="#b3dcdf"; g.fillRect(-27,-18,54,29); g.fillStyle="#ed7667"; g.fillRect(14,-11,6,6);
});
const stage = (id:string):StageSetHandle => ({id,group:new T.Group(),practicals:[],sockets:{}});
const ease = (t:number,a:number,b:number) => T.MathUtils.smootherstep(t,a,b);
const near = (t:number,a:number,b:number) => t>=a&&t<b;
const palette=["#ffcc69","#fa8c88","#81d3ca","#c2b5eb","#fae4ae"];

export function buildSets():StageSetHandle[] {
  const m=(color:string)=>makeToonMaterial({color,blotch:.042});
  const paper=palette.map(m), ink=m("#31304f"), wood=m("#8e584b"), trim=m("#c18856"), teal=m("#4b938f"), cream=m("#fff0c7"), terra=m("#b77566");
  const glow=palette.map(color=>new T.MeshBasicMaterial({color}));
  const box=new T.BoxGeometry(1,1,1);
  const group=(parent:T.Group,name:string,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);o.name=name;parent.add(o);return o;};
  const mesh=(parent:T.Group,geo:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
  const block=(parent:T.Group,mat:T.Material,w:number,h:number,d:number,x=0,y=0,z=0)=>{const o=mesh(parent,box,mat,x,y,z);o.scale.set(w,h,d);return o;};
  const sphere=new T.SphereGeometry(1,14,10);
  function orb(p:T.Group,mat:T.Material,x:number,y:number,z:number,sx:number,sy=sx,sz=sx){const o=mesh(p,sphere,mat,x,y,z);o.scale.set(sx,sy,sz);return o;}
  function star(n:number,r:number,inner:number){const shape=new T.Shape();for(let k=0;k<2*n;k++){const a=k*Math.PI/n+Math.PI/2,l=k%2?inner:r;const x=Math.cos(a)*l,y=Math.sin(a)*l;if(k)shape.lineTo(x,y);else shape.moveTo(x,y);}shape.closePath();return shape;}
  function clock(parent:T.Group,x:number,y:number,z:number){
    const g=group(parent,"clock",x,y,z), dial=new Batch();
    dial.add(new T.CylinderGeometry(.39,.39,.095,40),teal,{tr:o=>o.rotateX(Math.PI/2)});
    dial.add(new T.CylinderGeometry(.343,.343,.104,40),new T.MeshBasicMaterial({color:"#e4c69e"}),{tr:o=>o.rotateX(Math.PI/2).translate(0,0,.008)});
    for(let i=0;i<12;i++){let a=i*Math.PI/6;dial.sph(i===0?terra:ink,i%3?.014:.024,Math.sin(a)*.292,Math.cos(a)*.292,.84,1,.32,10);}
    dial.flush(g);
    const hands=[group(g,"hour"),group(g,"minute")];
    block(hands[0],ink,.034,.156,.025,0,.075,.075);block(hands[1],terra,.021,.26,.025,0,.112,.096);orb(g,ink,0,0,.117,.035,.035,.014);
    return (t:number)=>{hands[0].rotation.z=.03*(1-ease(t,CUE.midnight,CUE.midnight+.26));hands[1].rotation.z=.24*(1-ease(t,CUE.midnight,CUE.midnight+.26))-.39*ease(t,CUE.exercise,CUE.noMagic+.1);};
  }
  function sandals(parent:T.Group,x:number,z:number){
    const g=group(parent,"chunky-flip-flops",x,0,z);
    for(const n of [-1,1]){
      const shoe=group(g,"flip-flop",n*.136,0,0);shoe.rotation.y=n*.12;
      orb(shoe,ink,0,.045,0,.113,.047,.231);orb(shoe,paper[0],0,.079,0,.106,.071,.222);
      orb(shoe,paper[1],0,.12,.009,.108,.025,.224);
      for(const side of [-1,1]){const s=block(shoe,teal,.032,.035,.172,side*.035,.169,.057);s.rotation.y=side*-.49;}
    }
    return g;
  }

  const yard=stage("yard"), y=new Batch();
  const pavers=["#bd8976","#ad826e","#c99779","#ad867d"].map(m);
  y.box(m("#aa7869"),18,.17,12,0,-.1,-1);y.box(m("#635c7c"),25,.13,6,0,-.13,-6.2);
  for(let j=0;j<11;j++)for(let i=0;i<16;i++)y.box(pavers[(i*11+j*7+i*j)%4],.64,.027,.62,(i-7.5)*.66+(j%2)*.17,-.012,(j-6)*.65);
  for(let j=0;j<4;j++){
    const x=-6.8+4.4*j;
    addHeritageHouse(y,yard.group,{x,z:-8.2,width:3.75,depth:3.55,groundH:1.88,upperH:1.34,wallColor:["#d79685","#85a8b2","#e5ba7c","#a390ab"][j],roofColor:["#6f586a","#68495e","#72576c","#654d64"][j]});
    for(const u of [-.83,.83]){y.box(wood,.52,.65,.07,x+u,1.13,-6.36);y.box(glow[j%4],.40,.52,.06,x+u,1.13,-6.30);y.box(wood,.025,.52,.01,x+u,1.13,-6.264);}
  }
  addStylizedTree(y,yard.group,-4.1,-4.5,1.04);addStylizedTree(y,yard.group,4.4,-4.8,1.12);
  for(const x of [-2.6,2.65]){
    y.cyl(wood,.057,.076,3.52,x,1.76,-2.33,10);y.cyl(cream,.10,.10,.08,x,3.52,-2.33,12);
    y.cyl(terra,.26,.19,.36,x,.18,-2.36,18);
    for(let i=0;i<6;i++){const a=i*2.4;y.sph(i%2?teal:paper[2],.20,x+Math.sin(a)*.19,.43+(i%3)*.13,-2.37+Math.cos(a)*.19,.45,1.35,.33,10);}
  }
  y.box(wood,1.40,.085,.49,-2.33,.48,-2.49);for(const x of [-2.89,-1.79])y.box(wood,.09,.46,.4,x,.23,-2.49);
  // The clock sits atop a narrow porch column, away from the jumping path.
  y.box(teal,.56,2.91,.27,-2.04,1.45,-2.51);y.box(trim,.66,.09,.37,-2.04,2.91,-2.51);
  y.flush(yard.group);
  const turnClock=clock(yard.group,-2.04,2.61,-2.293);
  const flagShape=new T.Shape();flagShape.moveTo(-.15,0);flagShape.lineTo(.15,0);flagShape.lineTo(0,-.24);flagShape.closePath();
  const flagGeo=new T.ExtrudeGeometry(flagShape,{depth:.012,bevelEnabled:false});
  const flagY=(x:number)=>3.50-.49*(1-(x/2.6)**2);
  const line=new T.CatmullRomCurve3([-2.6,-1.3,0,1.3,2.6].map(x=>new T.Vector3(x,flagY(x),-2.29)));
  mesh(yard.group,new T.TubeGeometry(line,32,.018,5),ink);
  const flags=Array.from({length:12},(_,i)=>{const x=-2.33+i*.426;return mesh(yard.group,flagGeo,paper[i%5],x,flagY(x),-2.26);});
  const parol=group(yard.group,"parol",.48,2.69,-2.29);
  mesh(parol,new T.ExtrudeGeometry(star(5,.37,.183),{depth:.075,bevelEnabled:true,bevelSize:.026,bevelThickness:.025,bevelSegments:1}),paper[0]);
  mesh(parol,new T.ExtrudeGeometry(star(5,.32,.118),{depth:.02,bevelEnabled:false}),glow[1],0,0,.09);
  for(const side of [-1,1])block(parol,paper[2],.082,.26,.03,.13*side,-.34,.03).rotation.z=side*.18;
  const bursts=EVENTS.filter(e=>e.type==="fireworks").map((e,i)=>({at:e.sec,center:new T.Vector3([-2.45,.65,1.92,1.14][i],[3.19,2.53,3.73,2.67][i],[-3.57,-2.95,-5.56,-3.2][i]),bits:Array.from({length:20},(_,j)=>{const o=orb(yard.group,glow[(j+i)%5],0,0,0,.036);o.layers.set(NOINK);o.castShadow=false;return o;})}));
  const trick=sandals(yard.group,.04,.20);
  yard.onTick=t=>{
    turnClock(t);parol.rotation.y=.16*Math.sin(t*2.1);parol.rotation.z=.055*Math.sin(t*2.5);
    for(let i=0;i<flags.length;i++){flags[i].rotation.x=.21*Math.sin(t*4.0+i*.57);flags[i].material=near(t,JUMPS[6+i],CUE.high)?glow[i%5]:paper[i%5];}
    for(const {at,center,bits} of bursts){const u=t-at;for(let j=0;j<bits.length;j++){const o=bits[j],a=j*Math.PI/10;o.visible=near(u,0,1.14);if(o.visible){const r=.8*(1-Math.exp(-4*u))*(j%2?.72:1);o.position.set(center.x+Math.cos(a)*r,center.y+Math.sin(a)*r-u*u*.29,center.z+Math.sin(a*2)*r*.18);o.scale.setScalar(.043*(1-u/1.29));}}}
    trick.visible=near(t,CUE.slippers,CUE.line);trick.position.y=.052*Math.sin(Math.PI*ease(t,CUE.slippers,CUE.slippers+.32));
  };

  const home=stage("home");
  const {batch:h}=buildInteriorRoom(home.group,home.practicals,{width:9.6,depth:8.8,height:4.1,wallColor:"#f1d8aa",dadoColor:"#72a5a1",hasBackWindow:true,pendantLampPos:[-.6,3.65,-2.66],pendantIntensity:.6});
  const panel=makeToonMaterial({map:texPlaster("#ebc59e",3,3,34),blotch:.045});
  h.box(panel,4.45,3.48,.16,-2.25,1.74,-2.10);h.box(panel,2.95,3.48,.16,2.22,1.74,-2.10);
  for(const x of [-.035,.699]){h.box(trim,.134,2.53,.14,x,1.265,-1.995);h.box(wood,.025,2.53,.012,x-.041,1.265,-1.918);}
  h.box(trim,.95,.16,.17,.33,2.57,-1.996);h.box(panel,.78,.80,.12,.34,3.06,-2.10);
  h.box(teal,.77,2.42,.055,.34,1.21,-2.32);h.box(trim,.78,.035,.16,.34,.018,-2.035);
  for(let i=0;i<5;i++)h.box(wood,.014,2.35,.01,.05+i*.134,1.22,-2.289);
  h.sph(paper[0],.036,.12,1.03,-2.277,1,1,1,12);
  for(const x of [-2.4,2.23]){
    h.box(teal,.76,.045,.32,x,.39,-1.86);for(const dx of [-.29,.29])h.box(wood,.07,.38,.29,x+dx,.19,-1.86);
    h.box(wood,.90,.74,.065,x,1.83,-1.971);h.box(cream,.80,.64,.014,x,1.83,-1.930);h.box(paper[x<0?2:3],.64,.46,.016,x,1.83,-1.921);
    for(let i=0;i<3;i++){h.sph(paper[i],.115,x-.19+i*.19,1.87-i*.019,-1.896,1,1,.12,12);h.box(i%2?teal:terra,.16,.12,.017,x-.19+i*.19,1.72,-1.897);}
    h.cyl(terra,.20,.14,.23,x,.54,-1.85,16);for(let i=0;i<6;i++){const a=i*2.4;h.sph(i%2?teal:paper[2],.18,x+Math.sin(a)*.13,.78+(i%3)*.075,-1.85+Math.cos(a)*.12,.48,1.5,.38,12);}
  }
  h.box(paper[2],1.65,.015,1.08,-.03,.01,-.66);
  for(let i=0;i<12;i++)h.box(i%3?teal:cream,1.55,.006,.019,-.03,.02,-1.13+.084*i);
  h.flush(home.group);
  const daytime=clock(home.group,1.25,2.6,-1.996);
  const marks=[.99,1.035,1.052,1.108,1.149,1.221,1.279].map((height,i)=>{
    const root=group(home.group,"height-mark",.648,height,-1.90);root.rotation.z=(i%3-1)*.12;
    const stroke=block(root,i===6?terra:ink,.10+(i%3)*.013,.014,.009,.054,0,.001);
    block(root,i===6?terra:ink,.045,.010,.009,.024,-.021,.002).rotation.z=.24;
    return {root,stroke,width:stroke.scale.x};
  });
  const photos=EVENTS.filter(e=>e.type==="shutter"&&e.sec<CUE.exercise).map(e=>e.sec);
  const flash=new T.PointLight("#fff4d9",0,6,2);flash.position.set(.24,1.82,1.48);home.group.add(flash);
  const loose=sandals(home.group,.43,-1.07);
  const feet=group(home.group,"bare-feet-insert",.30,0,-1.48),skin=m("#d18b63"),cuff=m("#53858a");
  for(const sign of [-1,1]){
    const x=sign*.12;
    orb(feet,skin,x,.051,.085,.084,.052,.141);orb(feet,skin,x,.19,.018,.053,.18,.058);
    block(feet,cuff,.12,.32,.125,x,.46,.019);
    for(let j=0;j<4;j++)orb(feet,skin,x+sign*(j-1.5)*.031,.048,.205-j*.012,.024,.030,.031);
  }
  home.onTick=t=>{
    daytime(t+87);flash.intensity=photos.reduce((a,b)=>a+(near(t-b,0,.14)?13*(1-(t-b)/.14):0),0);
    const reveals=[-1,CUE.line+.52,CUE.pace+.55,CUE.pace+1.17,CUE.months+.58,CUE.months+1.22,CUE.june+.45];
    for(let i=0;i<marks.length;i++){
      const mark=marks[i],show=t>=reveals[i]&&!(i===6&&near(t,CUE.months,CUE.months+1.83));
      mark.root.visible=show;const p=show?Math.max(.05,ease(t,reveals[i],reveals[i]+.25)):.05;
      mark.stroke.scale.x=mark.width*p;mark.stroke.position.x=mark.width*p/2;
    }
    feet.visible=near(t,CUE.shoesOff,CUE.caught);
    loose.visible=near(t,CUE.shoesOff,CUE.loop);const s=ease(t,106.64,107.27);loose.position.set(.43+s*.54,0,-1.00+s*.13);loose.rotation.y=-s*.6;
  };

  const cutaway=stage("demo"),d=new Batch();
  const navy=m("#3e4875"),violet=m("#615b93"),cyan=m("#7dbcc7"),boneMat=m("#f5deaf"),plateMat=m("#e98183");
  d.box(navy,13,8,.16,0,2.5,-2.65);d.box(violet,10,.13,8,0,-.31,-.6);
  for(let i=0;i<9;i++)for(let j=0;j<7;j++)d.sph(i%2?cyan:paper[3],.019+((i+j)%3)*.005,-2.65+i*.66,.1+j*.53,-2.51,1,1,.5,8);
  d.cyl(ink,.72,.82,.20,0,-.12,-.12,32);d.cyl(violet,.69,.73,.08,0,.015,-.12,32);
  d.flush(cutaway.group);
  const bone=group(cutaway.group,"long-bone",0,1.45,-.13),ends=[group(bone,"lower-epiphysis"),group(bone,"upper-epiphysis")];
  const shaft=mesh(bone,new T.CylinderGeometry(.17,.18,1.47,24),boneMat);orb(bone,boneMat,0,0,0,.228,.71,.184);
  for(const [i,g] of ends.entries()){
    const sign=2*i-1;
    orb(g,boneMat,0,.05*sign,0,.345,.238,.205);for(const dx of [-.16,.13])orb(g,boneMat,dx,.12*sign,.024,.188,.205,.174);
    mesh(g,new T.CylinderGeometry(.247,.247,.066,28),plateMat,0,-.143*sign,0);
    mesh(g,new T.CylinderGeometry(.236,.236,.024,28),glow[1],0,-.168*sign,0);
  }
  const factors=Array.from({length:4},(_,i)=>{
    const g=group(cutaway.group,["paired-strands","chemical-shapes","food","health"][i]);
    const disk=mesh(g,new T.CylinderGeometry(.33,.33,.075,30),[teal,paper[3],paper[0],paper[2]][i]);disk.rotation.x=Math.PI/2;
    if(i===0){for(let k=0;k<9;k++){const u=k/8,dx=.126*Math.sin(u*Math.PI*2);orb(g,cream,dx,-.20+u*.4,.075,.04);orb(g,paper[1],-dx,-.20+u*.4,.095,.04);if(k%2===0)block(g,cream,Math.abs(dx)*2,.021,.018,0,-.20+u*.4,.072);}}
    if(i===1){for(const [x,y] of [[-.12,.085],[.11,.12],[.04,-.12]])orb(g,cream,x,y,.084,.072,.072,.035);for(const angle of [-.78,.92])block(g,ink,.03,.19,.012,0,.025,.055).rotation.z=angle;}
    if(i===2){orb(g,terra,0,-.016,.08,.16,.13,.04);block(g,ink,.028,.10,.024,.01,.14,.08);orb(g,teal,.07,.122,.085,.082,.043,.019).rotation.z=.32;}
    if(i===3){const heart=new T.Shape();heart.moveTo(0,-.175);heart.bezierCurveTo(-.27,-.028,-.21,.23,0,.083);heart.bezierCurveTo(.21,.23,.27,-.028,0,-.175);mesh(g,new T.ExtrudeGeometry(heart,{depth:.03,bevelEnabled:false}),plateMat,0,0,.087);}
    return g;
  });
  cutaway.onTick=t=>{
    const grow=ease(t,CUE.length+.72,CUE.length+2.38);const length=.72+.18*grow;shaft.scale.y=length/.72;
    for(const [i,g] of ends.entries())g.position.y=(2*i-1)*length;
    bone.rotation.y=.16*Math.sin((t-CUE.plates)*.59);bone.rotation.z=.11-.13*grow;
    for(let i=0;i<factors.length;i++){const g=factors[i],a=(i+.45)*Math.PI/2+.09*Math.sin(t);const p=ease(t,CUE.factors+i*.79,CUE.factors+i*.79+.43);g.visible=p>0;g.position.set(Math.cos(a)*.91,1.44+Math.sin(a)*.77,.63);g.scale.setScalar(p);g.rotation.y=-.15;}
  };
  return [yard,home,cutaway];
}
