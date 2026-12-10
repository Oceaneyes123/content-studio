import * as T from "three";
import { Batch, NOINK, buildInteriorRoom, makeToonMaterial, texPlaster, texWoodPlanks, type StageSetHandle } from "../../engine";
import { CUE, SHOTS, SORT_TAPS } from "./PLAN";

const mat=(color:string)=>makeToonMaterial({color,blotch:.045});
const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
const active=(t:number,a:number,b:number)=>t>=a&&t<b;
function group(parent:T.Group,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function stage(id:string,opts:Parameters<typeof buildInteriorRoom>[2]){
  const root=new T.Group(),practicals:StageSetHandle["practicals"]=[];
  const {batch}=buildInteriorRoom(root,practicals,opts);
  return {id,group:root,practicals,batch,sockets:{}};
}
function screen(parent:T.Group,w:number,h:number,x:number,y:number,z:number){
  const canvas=document.createElement("canvas");canvas.width=384;canvas.height=264;
  const g=canvas.getContext("2d")!;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
  mesh.position.set(x,y,z);mesh.layers.set(NOINK);parent.add(mesh);
  return (draw:(g:CanvasRenderingContext2D)=>void)=>{draw(g);tex.needsUpdate=true;};
}
function rect(g:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number){g.fillStyle=color;g.fillRect(x,y,w,h);}
function dot(g:CanvasRenderingContext2D,color:string,x:number,y:number,r:number){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();}
function tvPicture(g:CanvasRenderingContext2D,t:number,power:number,channel:number){
  rect(g,"#182333",0,0,384,264);dot(g,"#ed7156",352,239,4);
  if(!Number.isFinite(power)||power<0)return;
  if(power<.22){
    for(let i=0;i<50;i++)rect(g,i%3?"#7298a2":"#e0e8bb",(i*79+Math.floor(t*27)*63)%384,(i*113)%264,15+(i*23)%116,2+i%5);
    rect(g,"#f0e9bb",0,129,384,6);return;
  }
  const pal=channel===0?["#369797","#91d4bd","#f3c868","#db8059"]:["#6459a7","#bd89be","#f3ac70","#915689"];
  rect(g,pal[0],0,0,384,264);dot(g,pal[2],284,66,37);
  for(let i=0;i<7;i++)dot(g,pal[1],i*67,209+(i%2)*39,64);
  const x=110+31*Math.sin(t*3.3),y=143+13*Math.cos(t*5);dot(g,pal[3],x,y,27);dot(g,"#fff4bd",x+21,y-13,10);dot(g,"#243451",x+24,y-14,3);
  for(let i=0;i<264;i+=4)rect(g,"#20274733",0,i,384,1);
}
function computerPicture(g:CanvasRenderingContext2D,t:number){
  rect(g,"#163e56",0,0,384,264);rect(g,"#78cbd2",15,14,354,236);rect(g,"#3f759d",15,14,354,27);
  [31,46,61].forEach((x,i)=>dot(g,["#efa47b","#f2dc94","#91d9af"][i],x,28,4));
  const sorting=ease(t,CUE.sort,CUE.sort+1.25),share=ease(t,CUE.share,CUE.share+1.45);
  const drawCard=(x:number,y:number,i:number)=>{rect(g,"#315a71",x+3,y+4,75,40);rect(g,"#fff4d0",x,y,75,40);rect(g,["#c97d74","#74ad9c","#e4b756","#747db6"][i%4],x+5,y+6,19,28);rect(g,"#74a2aa",x+30,y+10,37,4);rect(g,"#98b5b2",x+30,y+20,29,3);};
  if(share>0){
    rect(g,"#254c6a",21,45,342,199);
    for(let i=0;i<6;i++){const a=i*Math.PI/3,x=190+126*Math.cos(a),y=143+77*Math.sin(a);g.strokeStyle="#6fdbc3";g.lineWidth=3;g.beginPath();g.moveTo(190,143);g.lineTo(x,y);g.stroke();dot(g,"#efbc73",x,y,7+4*share);dot(g,"#e6faf0",190+(x-190)*((t-CUE.share+i*.07)%1),143+(y-143)*((t-CUE.share+i*.07)%1),4);}
    drawCard(151,122,1);return;
  }
  rect(g,"#dff0df",28,52,327,23);dot(g,"#306986",42,63,6);
  if(t<CUE.search){rect(g,"#c097c2",55,60,4,9);return;}
  const count=t<SHOTS[17].startSec?Math.min(5,1+Math.floor((t-CUE.search)*4)):10;
  for(let i=0;i<count;i++){
    const keep=i%3===1, x=31+(i%4)*83, y=86+Math.floor(i/4)*52;
    if(!keep&&sorting>=.99)continue;
    drawCard(keep?T.MathUtils.lerp(x,73+Math.floor(i/3)*84,sorting):x+(i%2?1:-1)*430*sorting,keep?T.MathUtils.lerp(y,142,sorting):y+42*sorting,i);
  }
}

export function buildSets():StageSetHandle[]{
  const wood=makeToonMaterial({map:texWoodPlanks("#986048",2,2,27),blotch:.045});
  const ink=mat("#283246"),cream=mat("#e8d4ad"), teal=mat("#528f91"), mint=mat("#8abdac"),gold=mat("#e6ab5b"),rose=mat("#b76465"),purple=mat("#79698c"),clay=mat("#b16650"),pages=mat("#eddab4"),charcoal=mat("#404050"), brass=mat("#d1a762");
  const books=[rose,teal,purple,gold,mint];
  const home=stage("home",{width:13,depth:8.7,height:3.95,wallColor:"#e5c89d",dadoColor:"#789e90",hasBackWindow:true,pendantLampPos:[-.9,3.1,.15],pendantIntensity:1.25});
  const h=home.batch;
  h.box(rose,2.52,.025,1.55,-.42,.022,.05);h.box(gold,2.34,.012,1.37,-.42,.040,.05);h.box(purple,2.24,.012,1.25,-.42,.047,.05);
  h.box(teal,1.63,.81,.24,-.92,.57,-.94);h.box(teal,1.66,.33,.62,-.92,.25,-.65);
  for(const x of [-1.72,-.15]){h.box(teal,.17,.25,.7,x,.49,-.61);h.box(wood,.17,.12,.23,x,.09,-.62);}
  for(const x of [-1.35,-.58])h.box(mint,.70,.12,.44,x,.44,-.51);
  h.box(gold,.34,.32,.11,-1.48,.61,-.67,.05,.25);
  h.box(wood,1.45,.095,.52,-.78,.62,.31);h.box(wood,1.30,.12,.43,-.78,.53,.31);
  for(const x of [-1.37,-.19])for(const z of [.13,.49])h.box(wood,.07,.53,.065,x,.26,z);
  h.box(gold,.42,.06,.28,-1.03,.68,.32,.13);h.box(cream,.39,.014,.27,-1.03,.705,.32,.13);
  h.box(wood,.94,.47,.56,.98,.25,-1.06);h.box(rose,.78,.15,.025,.98,.31,-.768);h.box(brass,.16,.027,.028,.98,.31,-.745);
  const tv=group(home.group,.98,.49,-1.06);tv.rotation.y=-.23;
  const crt=(root:T.Group,w:number)=>{
    const b=new Batch();b.box(ink,w,.64*w,.49*w,0,.42*w,-.13*w);b.box(charcoal,.94*w,.66*w,.13*w,0,.43*w,.145*w);
    b.box(ink,.76*w,.55*w,.04*w,-.054*w,.44*w,.224*w);
    for(let i=0;i<5;i++)b.box(ink,.068*w,.014*w,.04*w,.375*w,(.64-i*.043)*w,.224*w);
    b.cyl(gold,.035*w,.035*w,.045*w,.374*w,.32*w,.226*w,16,Math.PI/2);
    for(const x of [-.15,.15])b.box(charcoal,.10*w,.44*w,.035*w,x*w,.92*w,-.09*w,0,x*2.8);
    b.flush(root);return screen(root,.71*w,.49*w,-.055*w,.44*w,.249*w);
  };
  const drawTv=crt(tv,1.10);
  // This desk is a separate corner. The child stands beside it, clear of its swept edge.
  const desktop=group(home.group,3.15,.70,-.58);desktop.rotation.y=.77;
  const d=new Batch();d.box(teal,1.24,.105,.77,0,-.04,0);
  for(const x of [-.54,.54])for(const z of [-.31,.31])d.box(wood,.09,.67,.09,x,-.36,z);
  d.box(ink,.91,.59,.21,-.06,.48,-.162);d.box(charcoal,.86,.56,.04,-.06,.48,-.046);d.box(ink,.30,.12,.19,-.06,.12,-.15);
  d.box(purple,.59,.045,.22,.08,.037,.25);for(let i=0;i<24;i++)d.box(cream,.026,.009,.033,-.145+(i%8)*.056,.065,.185+Math.floor(i/8)*.053);
  d.box(cream,.12,.054,.16,.47,.046,.24);d.flush(desktop);
  const drawComputer=screen(desktop,.76,.48,-.06,.48,-.017);
  const key=group(desktop,.16,.076,.35);const cap=new Batch();cap.box(gold,.036,.015,.039,0,0,0);cap.flush(key);
  const keyboard=new T.Object3D();desktop.add(keyboard);
  const frames=new Batch();for(const x of [-2,1.7,3.4]){frames.box(wood,.62,.48,.08,x,1.94,-3.95);frames.box(cream,.49,.35,.084,x,1.94,-3.91);frames.box(mint,.28,.21,.091,x+.03,1.94,-3.88,0,.25);}frames.flush(home.group);
  h.flush(home.group);

  const compare=group(home.group,1.99,.79,.22);
  const side=new Batch();side.box(wood,1.61,.12,.91,0,-.07,0);side.box(gold,.75,.012,.84,-.393,0,0);side.box(teal,.75,.012,.84,.393,0,0);
  side.box(ink,.039,.024,.96,0,.011,0);side.box(ink,.64,.044,.65,.39,.018,.0);side.box(purple,.57,.022,.57,.39,.044,.0);side.flush(compare);
  const comparisonBooks=group(compare,-.39,.026,.04);
  const compCards=Array.from({length:7},(_,i)=>{const node=group(compare);const b=new Batch();b.box(books[i%books.length],.135,.024,.17,0,0,0);b.box(cream,.081,.007,.027,0,.015,.02);b.flush(node);return node;});

  const archive=stage("archive",{width:16,height:4.4,depth:8.6,wallColor:"#dbc09f",dadoColor:"#926354",pendantLampPos:[-1.1,3.4,.12],pendantIntensity:1.1});
  const a=archive.batch;
  function book(b:Batch,x:number,y:number,z:number,w:number,d:number,c:T.Material,r=0){
    b.box(c,w,.084,d,x,y,z,r);b.box(pages,w*.89,.055,d*.95,x,y+.008,z+.012,r);b.box(c,w,.016,d,x,y+.047,z,r);
    b.box(c,.046,.067,d,x-Math.cos(r)*(w/2-.02),y+.006,z+Math.sin(r)*(w/2-.02),r);
  }
  const stack=new Batch();for(let i=0;i<5;i++)book(stack,.025*(i%2),i*.11+.04,0,.55-i*.024,.38-i*.014,books[i],.30-i*.13);stack.flush(comparisonBooks);
  for(const x of [-1.77,0,1.77]){
    for(const j of [-.78,.78])a.box(wood,.105,2.82,.45,x+j,1.41,-2.08);
    for(let s=0;s<5;s++){const y=.15+s*.575;a.box(wood,1.64,.084,.49,x,y,-2.08);
      for(let i=0;i<11;i++){const l=.26+((i*41+s*19)%19)*.012;a.box(books[(i+s)%5],.105+(i%2)*.021,l,.28,x-.69+i*.136,y+.052+l*.5,-2.00);a.box(gold,.073,.025,.013,x-.69+i*.136,y+.14,-1.855);}}
  }
  a.box(purple,2.9,.02,2.5,-.21,.014,-.4);a.box(gold,.04,.008,2.47,-1.53,.030,-.4);a.box(gold,.04,.008,2.47,1.12,.030,-.4);
  const table=group(archive.group,.02,.80,-.48);const tab=new Batch();tab.box(wood,1.03,.11,.66,0,-.054,0);
  for(const x of [-.43,.43])for(const z of [-.26,.26])tab.box(wood,.078,.76,.078,x,-.43,z);
  tab.box(cream,.47,.027,.36,.0,.045,.13);tab.box(rose,.51,.02,.39,0,.026,.13);
  tab.cyl(wood,.20,.20,.085,.24,.39,-.19,30,Math.PI/2);tab.cyl(cream,.174,.174,.086,.24,.39,-.14,30,Math.PI/2);
  for(let i=0;i<12;i++){const r=i*Math.PI/6;tab.box(ink,.009,.035,.009,.24+.143*Math.sin(r),.39+.143*Math.cos(r),-.089,0,-r);}
  tab.flush(table);const clock=group(table,.24,.39,-.083);const hands=new Batch();hands.box(ink,.015,.143,.016,0,.057,0);hands.cyl(rose,.024,.024,.021,0,0,.006,16,Math.PI/2);hands.flush(clock);
  const leaf=group(table,0,.074,.12);const pageGeo=new Batch();pageGeo.box(pages,.235,.012,.332,.117,0,0);for(let i=0;i<6;i++)pageGeo.box(gold,.16-i*.01,.002,.008,.10,.007,-.123+i*.038);pageGeo.flush(leaf);
  const heavy=group(archive.group,.61,.60,-.14);const hb=new Batch();for(let i=0;i<6;i++)book(hb,0,i*.101,0,.65-i*.019,.38,books[i%5],i*.09-.12);hb.flush(heavy);
  const radio=group(archive.group,-4.93,.79,-.55);const rb=new Batch();rb.box(wood,.79,.55,.32,0,.27,0);rb.box(brass,.73,.48,.04,0,.28,.174);
  rb.box(ink,.35,.34,.015,-.16,.27,.20);for(let j=0;j<7;j++)rb.box(cream,.28,.015,.012,-.16,.148+j*.037,.217);
  rb.box(ink,.31,.13,.015,.164,.43,.203);for(let j=0;j<7;j++)rb.box(brass,.008,.041-(j%2)*.016,.012,.055+j*.036,.43,.218);
  rb.cyl(ink,.073,.073,.045,.19,.21,.214,24,Math.PI/2);rb.flush(radio);
  const tuner=group(radio,.065,.43,.236);const needle=new Batch();needle.box(rose,.013,.089,.008,0,0,0);needle.flush(tuner);
  const comic=group(archive.group,4.12,.78,-.31);const cb=new Batch();cb.box(purple,.68,.027,.44,0,.012,0);
  for(const side of [-1,1]){cb.box(cream,.313,.017,.408,side*.16,.028,0);for(let j=0;j<3;j++)cb.box(books[(j+1+side)%5],.24,.007,.087,side*.16,.043,-.12+j*.117);}cb.flush(comic);
  const comicLeaf=group(comic,0,.052,0);const cl=new Batch();cl.box(cream,.31,.013,.4,.156,0,0);for(let j=0;j<3;j++)cl.box(books[j],.24,.008,.085,.153,.009,-.12+j*.117);cl.flush(comicLeaf);
  const oldTv=group(archive.group,5.07,.46,-.94);const drawOld=crt(oldTv,.86);
  for(const [x,w,z] of [[-4.95,1.24,-.60],[4.0,.84,-.45],[5.07,.82,-.94]]){
    const ht=x>4.5?.43:.75;a.box(wood,w,.08,.48,x,ht,z);for(const off of [-.33,.33])a.box(wood,.12,ht,.37,x+off*w,ht*.5,z);
  }
  for(const x of [-5.0,4.50]){a.box(wood,2.55,1.66,.11,x,1.41,-2.46);a.box(mint,2.37,1.46,.09,x,1.41,-2.39);for(let i=0;i<3;i++)a.box(cream,.52,.41,.04,x+(i-1)*.72,1.75,-2.32);}
  a.flush(archive.group);

  const greece=new T.Group(),p=new Batch();
  const marble=makeToonMaterial({map:texPlaster("#dcc8a4",3,2,27),blotch:.068});
  p.box(marble,14,.27,10,0,-.14,-1.4);p.box(cream,11,.18,1.0,0,-.27,3.5);
  for(let i=0;i<9;i++)p.box(gold,.018,.008,6.7,i*1.18-4.8,.004,-.62);
  for(const x of [-3.35,-1.9,1.84,3.4]){
    p.box(cream,.81,.15,.81,x,.075,-2.55);p.cyl(marble,.305,.384,2.85,x,1.56,-2.55,24);
    for(let k=0;k<12;k++){const r=k*Math.PI/6;p.cyl(cream,.034,.037,2.73,x+.326*Math.sin(r),1.53,-2.55+.326*Math.cos(r),6);}
    p.cyl(cream,.405,.32,.16,x,2.96,-2.55,24);p.box(marble,.82,.19,.82,x,3.12,-2.55);
  }
  p.box(cream,7.7,.27,1.1,0,3.28,-2.55);p.box(clay,7.85,.10,1.29,0,3.46,-2.55);
  p.box(teal,34,.06,19,0,-.79,-14);
  for(let i=0;i<6;i++)p.add(new T.IcosahedronGeometry(1,1),i%2?mint:teal,{tr:g=>g.scale(3.2+i*.5,1.4+(i%3)*.8,1.5).translate(-10+i*4,-.95,-19-i*.61)});
  for(let i=0;i<13;i++)p.box(cream,.4+(i%3)*.35,.008,.026,((i*13)%24)*.45-6,-.747,-6.2-i*.39);
  p.cyl(clay,.167,.21,.56,-1.9,.32,-.89,18);p.cyl(ink,.17,.17,.11,-1.9,.62,-.89,18);p.cyl(clay,.23,.15,.061,-1.9,.70,-.89,18);
  p.box(marble,.86,.13,.62,-.90,.92,-.37);p.box(marble,.55,.85,.45,-.90,.43,-.37);p.box(cream,.62,.063,.50,-.90,.10,-.37);
  p.flush(greece);
  const rollers=[-1,1].map(()=>{const o=group(greece,-.9,1.073,-.35);const b=new Batch();b.cyl(wood,.034,.034,.49,0,0,0,14,Math.PI/2);for(const z of [-.225,.225])b.cyl(gold,.047,.047,.05,0,0,z,16,Math.PI/2);b.flush(o);return o;});
  const parchment=new T.Mesh(new T.BoxGeometry(1,.017,.385),pages);parchment.position.set(-.90,1.061,-.35);greece.add(parchment);

  return [
    {id:home.id,group:home.group,practicals:home.practicals,sockets:{keyboard},onTick:t=>{
      const power=t>=SHOTS[24].startSec? -1 : t>=CUE.click?t-CUE.click:t-CUE.power;
      drawTv(g=>tvPicture(g,t,power,t>=CUE.click?1:0));drawComputer(g=>computerPicture(g,t));
      key.position.y=.076-.012*Math.max(...[CUE.search,...SORT_TAPS].map(s=>Math.max(0,1-Math.abs(t-s)*19)));
      // ponytail: two angle-specific grip offsets compensate for the profile card's shoulder and depth.
      const sorting=t>=SHOTS[20].startSec;
      keyboard.position.set(sorting?.023:.0633,sorting?.2125:.1184,.35);
      compare.visible=active(t,SHOTS[19].startSec,SHOTS[20].startSec);comparisonBooks.position.y=.026+.085*(1-ease(t,CUE.compare-.25,CUE.compare));
      compCards.forEach((card,i)=>{const u=ease(t,CUE.compare+i*.085,CUE.compare+.62+i*.085);card.position.set(.39+(i%3-1)*(.11+.075*u),.25*(1-u)+.07+i*.003,(Math.floor(i/3)-1)*(.06+.12*u));card.rotation.y=(1-u)*i*.32;});
    }},
    {id:archive.id,group:archive.group,practicals:archive.practicals,sockets:{},onTick:t=>{
      table.visible=active(t,SHOTS[16].startSec,SHOTS[17].startSec);clock.rotation.z=-ease(t,CUE.clock,CUE.clock+2.95)*Math.PI*1.63;
      leaf.rotation.z=ease(t,CUE.clock,CUE.clock+.69)*Math.PI;comicLeaf.rotation.z=ease(t,CUE.page,CUE.page+.59)*Math.PI;
      tuner.position.x=.065+.215*ease(t,CUE.tune,CUE.tune+.51);drawOld(g=>tvPicture(g,t,t-CUE.oldTv,1));
      heavy.visible=active(t,SHOTS[5].startSec,SHOTS[6].startSec)||active(t,SHOTS[15].startSec,SHOTS[16].startSec);
      const u=ease(t,CUE.books-.17,CUE.books+.24),walk=ease(t,SHOTS[15].startSec,SHOTS[16].startSec);
      heavy.position.set(t<40?.61+.12*u:.61-1.20*walk,t<40?.66-.55*u:.67+.034*Math.sin(t*12),t<40?-.13+.10*u:-.10-.18*walk);
      heavy.rotation.z=t<40?-.29*u:.14*Math.sin(t*8);
    }},
    {id:"greece",group:greece,practicals:[],sockets:{},onTick:t=>{
      const size=.12+.51*ease(t,CUE.scroll,CUE.scroll+.83);parchment.scale.x=size;
      rollers.forEach((o,i)=>{o.position.x=-.90+(i?1:-1)*size*.5;o.rotation.z=(i?1:-1)*size*8;});
    }},
  ];
}
