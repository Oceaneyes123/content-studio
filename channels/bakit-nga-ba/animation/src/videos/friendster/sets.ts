import * as T from "three";
import { Batch, CameraDirector, NOINK, buildInteriorRoom, makeToonMaterial, texPlaster, texWoodPlanks, type StageSetHandle } from "../../engine";
import { CUE, KEY_TAPS, SHOTS } from "./PLAN";

const mat=(color:string)=>makeToonMaterial({color,blotch:.045});
const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
const pulse=(t:number,cues:number[])=>Math.max(0,...cues.map(s=>1-Math.abs(t-s)*18));
function group(parent:T.Group,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function stage(id:string,opts:Parameters<typeof buildInteriorRoom>[2]){
  const root=new T.Group(),practicals:StageSetHandle["practicals"]=[];
  const {batch}=buildInteriorRoom(root,practicals,opts);
  return {id,group:root,practicals,batch};
}
function screen(parent:T.Group,w:number,h:number,x:number,y:number,z:number){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=352;
  const g=canvas.getContext("2d")!,tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
  mesh.position.set(x,y,z);mesh.layers.set(NOINK);parent.add(mesh);
  return (draw:(g:CanvasRenderingContext2D)=>void)=>{draw(g);tex.needsUpdate=true;};
}
function rect(g:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){g.fillStyle=c;g.fillRect(x,y,w,h);}
function dot(g:CanvasRenderingContext2D,c:string,x:number,y:number,r:number){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
function star(g:CanvasRenderingContext2D,x:number,y:number,r:number,angle:number){
  g.beginPath();for(let i=0;i<10;i++){const a=angle+i*Math.PI/5,s=i%2?r*.42:r;const px=x+Math.sin(a)*s,py=y-Math.cos(a)*s;if(i)g.lineTo(px,py);else g.moveTo(px,py);}
  g.closePath();g.fillStyle="#ffe079";g.fill();g.strokeStyle="#bd763b";g.lineWidth=1.5;g.stroke();
}
function browser(g:CanvasRenderingContext2D,bg:string){
  rect(g,"#243949",0,0,512,352);rect(g,bg,8,34,496,310);rect(g,"#87b6c0",8,8,496,26);
  ["#e58a76","#f1cf78","#9bd0aa"].forEach((c,i)=>dot(g,c,22+i*14,20,4));rect(g,"#e5eee5",78,15,379,10);
}
function profile(g:CanvasRenderingContext2D,t:number){
  const reset=ease(t,CUE.reset,CUE.reset+.85),bloom=ease(t,CUE.paste,CUE.paste+.65)*(1-reset);
  browser(g,"#e6eae4");
  if(bloom>0){rect(g,"#735596",8,34,496,310);for(let i=0;i<7;i++)rect(g,i%2?"#8b65aa":"#64518b",8+i*76,34,38,310);}
  rect(g,bloom>0?"#f3bf76":"#7593ac",23,47,466,43);
  rect(g,bloom>0?"#f2dcae":"#f8f5e8",23,101,143,224);rect(g,"#86b6b2",38,116,113,91);
  dot(g,"#f3d6ae",95,145,20);g.fillStyle="#536b87";g.beginPath();g.ellipse(95,190,35,25,0,Math.PI,0);g.fill();
  for(let i=0;i<4;i++)rect(g,i%2?"#a3bab7":"#c4d1bd",39,220+i*22,91-i*9,7);
  rect(g,"#fff4da",180,101,309,73);for(let i=0;i<3;i++)rect(g,"#a7b9ac",195,117+i*17,230-i*37,6);
  for(let i=0;i<6;i++){const x=181+(i%3)*104,y=186+Math.floor(i/3)*70;rect(g,"#f7e8ca",x,y,97,62);rect(g,["#64aaa4","#d98c78","#a28bbb"][i%3],x+7,y+7,35,34);rect(g,"#b8c3ac",x+49,y+10,39,5);rect(g,"#d0ccb3",x+49,y+22,29,4);}
  // ponytail: code is colored strokes, never glyphs or readable in-world text.
  const open=ease(t,CUE.open,CUE.open+.6)*(1-reset),code=t>=12.4&&t<20||t>=64.4&&t<68.5||open>0;
  if(code){const x=310-80*open;rect(g,"#354755",x,103,181+80*open,188);rect(g,"#72949a",x,103,181+80*open,16);
    for(let row=0;row<12;row++){const indent=(row%4)*10;for(let j=0;j<3;j++)rect(g,["#e5b86b","#82c6b6","#bc98d0"][(row+j)%3],x+9+indent+j*43,130+row*12,13+(row*11+j*7)%27,4);}}
  if(t>=CUE.stars&&bloom>.01){g.save();g.beginPath();g.rect(9,35,494,308);g.clip();for(let i=0;i<19;i++){const q=(t-CUE.stars)*(.18+i%3*.045)+i*.113;star(g,30+(i*127)%454,39+(q-Math.floor(q))*306,6+i%4*2,t*.45+i);}g.restore();}
  if(bloom>0){const x=251+95*Math.sin((t-CUE.stars)*1.4),y=180+61*Math.cos(t*1.1);g.fillStyle="#fff8da";g.strokeStyle="#55406f";g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+5,y+24);g.lineTo(x+13,y+16);g.lineTo(x+24,y+14);g.closePath();g.fill();g.stroke();}
}
function modernPage(g:CanvasRenderingContext2D,t:number){
  browser(g,"#f5f2e8");rect(g,"#326c78",19,46,474,43);dot(g,"#edb868",40,67,9);
  for(let i=0;i<4;i++)rect(g,"#b9dbce",310+i*43,63,29,5);
  const u=ease(t,CUE.assemble,CUE.assemble+1.55);
  for(let i=0;i<5;i++){
    const targetX=i===0?27:27+((i-1)%2)*239,targetY=i===0?103:213+Math.floor((i-1)/2)*59;
    const x=T.MathUtils.lerp(28+(i%3)*158,targetX,u),y=T.MathUtils.lerp(104+Math.floor(i/3)*114,targetY,u);
    const w=T.MathUtils.lerp(139,i===0?458:221,u),h=i===0?96:48;
    rect(g,["#9dc8bd","#e4b678","#a596bc","#dba795","#91b4cb"][i],x,y,w,h);
    dot(g,"#fff0cc",x+24,y+22,10);rect(g,"#f9f0dc",x+43,y+17,w-60,6);rect(g,"#f2ead7",x+43,y+30,w-79,4);
  }
}

export function buildSets():StageSetHandle[]{
  const ink=mat("#293646"),cream=mat("#ead9b6"),teal=mat("#468f91"),mint=mat("#91c5ad"),gold=mat("#e8b45f"),rose=mat("#cb7b70"),purple=mat("#8975a6"),steel=mat("#809ba9"),paper=mat("#fff0d2");
  const wood=makeToonMaterial({map:texWoodPlanks("#a87551",2,2,28),blotch:.045});
  const plaster=makeToonMaterial({map:texPlaster("#f1d6a0",2,2,28),blotch:.045});
  const colors=[teal,rose,purple,gold,mint];
  const shop=stage("shop",{width:11,depth:10,height:4.1,floorStyle:"checker",wallColor:"#e7c899",dadoColor:"#58958e",pendantLampPos:[-1.7,3.25,-1.9],pendantIntensity:1.5});
  const s=shop.batch;
  function desk(b:Batch,x:number,z:number,w:number,y=.88){
    b.box(wood,w,.085,.89,x,y,z);b.box(teal,w,.10,.08,x,y-.09,z-.40);
    for(const dx of [-w*.4,w*.4])for(const dz of [-.34,.34])b.box(teal,.065,y-.04,.065,x+dx,(y-.04)/2,z+dz);
    b.box(cream,.30,.58,.56,x+w*.28,.33,z-.06);b.box(ink,.22,.035,.014,x+w*.28,.52,z+.229);
    for(let j=0;j<4;j++)b.box(steel,.18,.013,.015,x+w*.28,.38-j*.04,z+.229);
  }
  function crt(b:Batch,x:number,y:number,z:number,w=1){
    b.box(cream,.94*w,.69*w,.44*w,x,y,z-.25*w);b.box(cream,1.01*w,.73*w,.09*w,x,y,z-.04*w);
    b.box(ink,.83*w,.59*w,.025*w,x,y+.025*w,z+.016*w);b.box(cream,.30*w,.16*w,.26*w,x,y-.40*w,z-.20*w);
    b.box(steel,.52*w,.045*w,.34*w,x,y-.49*w,z-.19*w);b.cyl(gold,.022*w,.022*w,.012*w,x+.40*w,y-.28*w,z+.022*w,12,Math.PI/2);
    for(let j=0;j<4;j++)b.box(steel,.11*w,.009*w,.012*w,x+.31*w,y+(.22-j*.04)*w,z+.013*w);
  }
  function keyboard(b:Batch,x:number,y:number,z:number){
    b.box(cream,.81,.045,.26,x,y-.018,z);
    for(let row=0;row<4;row++)for(let col=0;col<12;col++)b.box(paper,.049,.012,.042,x-.356+col*.064,y+.012,z-.093+row*.061);
    b.box(steel,.29,.014,.036,x,y+.014,z+.112);
  }
  function plant(b:Batch,x:number,z:number){
    b.cyl(rose,.19,.14,.32,x,.16,z,14);b.cyl(ink,.172,.172,.015,x,.325,z,14);
    for(let i=0;i<7;i++){const a=i*Math.PI*2/7;b.cyl(teal,.014,.014,.58,x+Math.sin(a)*.08,.59,z+Math.cos(a)*.08,7,0,Math.sin(a)*.3);b.add(new T.IcosahedronGeometry(.19,1),i%2?mint:teal,{tr:g=>g.scale(.53,1.6,.55).rotateZ(Math.sin(a)*.6).translate(x+Math.sin(a)*.19,.87+(i%3)*.09,z+Math.cos(a)*.14)});}
  }
  function stool(b:Batch,x:number,z:number,c:T.Material){
    b.cyl(c,.24,.23,.07,x,.51,z,16);for(const dx of [-.15,.15])for(const dz of [-.13,.13])b.box(c,.04,.48,.04,x+dx,.25,z+dz);b.box(c,.35,.035,.035,x,.19,z);
  }
  // The central desk stays behind the two front actors, with no apron across their silhouettes.
  desk(s,.03,-.77,.91);s.box(wood,.82,.045,.33,0,.918,-.12);crt(s,.03,1.38,-.79);
  keyboard(s,0,.96,-.12);s.box(purple,.18,.013,.22,.49,.929,-.15);s.cyl(cream,.05,.05,.045,.49,.956,-.15,14);
  const drawProfile=screen(shop.group,.78,.545,.03,1.405,-.76);
  const speakerCones=[-.62,.69].map(x=>{
    s.box(teal,.21,.34,.19,x,1.09,-.69);s.box(ink,.17,.29,.016,x,1.10,-.583);
    const cone=group(shop.group,x,1.085,-.567),b=new Batch();b.cyl(steel,.068,.078,.024,0,0,0,20,Math.PI/2);b.cyl(ink,.027,.027,.030,0,0,.016,16,Math.PI/2);b.flush(cone);return cone;
  });
  const refreshCap=group(shop.group,-.36,.984,.005),friendCap=group(shop.group,.38,.984,.005);
  const keyCaps=[refreshCap,friendCap].map((key,i)=>{const b=new Batch();b.box(i?mint:gold,.055,.015,.046,0,0,0);b.flush(key);return key;});
  refreshCap.name="refreshKeycap";friendCap.name="friendKeycap";
  // ponytail: grip anchors compensate for the drawn wrist, not the engine's proxy error field.
  const refresh=group(shop.group,-.1272286,1.5873368,-.105),friendKey=group(shop.group,-.46981,1.2764,-.105);
  const director=new CameraDirector(SHOTS),sunglasses=group(shop.group,-.48,.86,.16),sg=new Batch();
  for(const x of [-.112,.112]){sg.box(gold,.214,.145,.031,x,0,.08);sg.box(ink,.184,.115,.035,x,0,.10);sg.box(steel,.053,.012,.006,x-.035,.035,.12,0,-.25);sg.box(ink,.022,.023,.12,x*1.9,.015,.018);}
  sg.box(gold,.065,.022,.031,0,.026,.08);sg.flush(sunglasses);sunglasses.name="hackerSunglasses";sunglasses.visible=false;
  for(const x of [-2.20,2.20])for(const z of [-2.55,-4.05]){
    desk(s,x,z,1.47);crt(s,x,1.32,z-.10,.86);keyboard(s,x,.951,z+.24);stool(s,x,z+.78,x<0?rose:purple);
    const draw=screen(shop.group,.67,.46,x,1.3415,z-.0742);draw(g=>{browser(g,"#a8c7c2");for(let j=0;j<5;j++){rect(g,["#e2b46f","#9b8abb","#d2e0bb"][j%3],28+j%2*237,56+Math.floor(j/2)*90,213,76);}});
  }
  for(const x of [-3.65,3.65]){
    s.box(wood,1.12,1.88,.30,x,1.09,-4.70);for(let j=0;j<4;j++){s.box(gold,1.15,.06,.34,x,.23+j*.49,-4.52);for(let i=0;i<7;i++)s.box(colors[(i+j)%5],.095,.28+(i%3)*.04,.19,x-.44+i*.145,.42+j*.49,-4.48);}
    plant(s,x,-2.4);
  }
  s.box(teal,1.80,.53,.085,0,2.80,-4.76);s.box(gold,1.64,.37,.09,0,2.80,-4.70);
  for(let i=0;i<5;i++){s.box(colors[i],.19,.21,.03,-.58+i*.29,2.80,-4.64);s.box(cream,.24,.035,.03,-.58+i*.29,2.65,-4.64);}
  for(let i=0;i<9;i++)s.box(cream,.19,.09,.07,-3.1+i*.78,2.9+(i%2)*.08,-4.65,0,i%2?.15:-.15);
  s.flush(shop.group);
  shop.practicals.push({pos:new T.Vector3(.03,1.40,-.47),color:new T.Color("#8bdfcb"),intensity:.55,distance:2.3});

  const analogy=stage("analogy",{width:11,depth:9,height:4.2,wallColor:"#ead1ac",dadoColor:"#8baea0",pendantLampPos:[-3.0,3.25,-1.9],pendantIntensity:1.1});
  const a=analogy.batch;
  a.box(teal,4.14,.025,2.10,.1,.018,-.70);a.box(gold,4.0,.012,1.97,.1,.039,-.70);
  a.box(wood,1.95,2.24,.18,-1.08,1.21,-1.06);a.box(plaster,1.79,2.06,.055,-1.08,1.24,-.939);
  a.box(cream,1.98,.09,.22,-1.08,2.37,-.99);a.box(wood,1.98,.09,.27,-1.08,.13,-.99);
  for(const x of [-2.03,-.13])a.box(cream,.065,2.13,.11,x,1.25,-.91);
  const panels=[0,1,2].map(i=>{const o=group(analogy.group,-1.08+(i-1)*.48,1.35,-.86),b=new Batch();b.box(colors[i],.39,.57,.055,0,0,0);b.box(paper,.25,.065,.014,0,.15,.035);b.box(mint,.27,.20,.014,0,-.05,.035);b.flush(o);return o;});
  const imageTile=group(analogy.group,-1.60,.72,-.855),tile=new Batch();tile.box(cream,.43,.30,.04,0,0,0);tile.box(teal,.36,.23,.024,0,0,.025);tile.cyl(gold,.055,.055,.015,.08,.045,.045,16,Math.PI/2);tile.box(mint,.25,.10,.016,-.03,-.05,.045,0,.25);tile.flush(imageTile);
  const paintStripe=group(analogy.group,-1.84,1.87,-.888),paint=new Batch();paint.box(rose,1.49,.16,.012,.745,0,0);paint.flush(paintStripe);
  const roller=group(analogy.group,-1.84,1.87,-.79),rb=new Batch();rb.cyl(rose,.064,.064,.27,0,0,0,18,0,Math.PI/2);rb.box(steel,.24,.022,.022,.06,-.11,.03);rb.box(steel,.022,.22,.022,.17,-.20,.03);rb.cyl(teal,.032,.032,.19,.17,-.37,.03,12);rb.flush(roller);
  a.cyl(gold,.025,.025,2.21,-1.08,2.50,-.77,14,0,Math.PI/2);
  const curtains=[-1,1].map(side=>{const o=group(analogy.group,-1.08+side*.68,1.40,-.72),b=new Batch();for(let i=0;i<5;i++)b.cyl(i%2?purple:rose,.043,.043,1.94,(i-2)*.067,0,0,10);b.box(gold,.34,.045,.09,0,-.52,.03);b.flush(o);return o;});
  // Vault and its door remain fixed. Only the visible deadbolts can slide farther shut.
  a.box(steel,1.33,2.24,.49,1.32,1.20,-1.11);a.box(ink,1.18,2.02,.06,1.32,1.23,-.825);
  a.box(steel,1.06,1.89,.045,1.32,1.23,-.772);a.box(cream,.81,.06,.018,1.32,2.00,-.738);
  for(const y of [.52,1.96])a.box(gold,.10,.24,.14,.757,y,-.72);
  for(const x of [.84,1.80])for(const y of [.39,.75,1.11,1.47,1.83,2.10])a.cyl(cream,.018,.018,.014,x,y,-.736,10,Math.PI/2);
  a.cyl(ink,.16,.16,.045,1.32,1.26,-.72,24,Math.PI/2);a.cyl(gold,.112,.112,.052,1.32,1.26,-.69,24,Math.PI/2);
  for(let i=0;i<8;i++){const r=i*Math.PI/4;a.box(ink,.015,.034,.015,1.32+.088*Math.sin(r),1.26+.088*Math.cos(r),-.655,0,-r);}
  a.box(ink,.055,.20,.025,1.32,1.53,-.729);a.cyl(ink,.047,.047,.026,1.32,1.64,-.728,16,Math.PI/2);
  a.box(cream,.025,.075,.032,1.32,1.59,-.704);
  const bolts=[.83,1.68].map((y,i)=>{const o=group(analogy.group,1.78,y,-.70),b=new Batch();b.box(gold,.31,.073,.065,0,0,0);b.box(ink,.055,.135,.10,.11,0,-.02);b.flush(o);return o;});
  for(const x of [-3.7,3.7]){plant(a,x,-2.2);a.box(wood,1.15,.09,.61,x,.64,-3.25);for(const d of [-.44,.44])a.box(teal,.07,.63,.48,x+d,.31,-3.25);for(let j=0;j<4;j++)a.box(colors[j],.25,.055,.26,x-.35+j*.23,.73+j*.008,-3.24,0,j*.06);}
  for(let i=0;i<5;i++){a.box(wood,.68,.54,.06,-2.12+i*1.05,2.7,-4.33);a.box(colors[i],.55,.41,.03,-2.12+i*1.05,2.7,-4.28);a.box(cream,.29,.18,.024,-2.12+i*1.05,2.7,-4.25,0,.15*(i-2));}
  a.flush(analogy.group);

  const office=stage("office",{width:11,depth:10,height:4.2,wallColor:"#d8e1cf",dadoColor:"#648f95",hasBackWindow:true,pendantLampPos:[-2.2,3.25,-2.1],pendantIntensity:1.0});
  const o=office.batch;
  desk(o,.02,-.72,1.04,.90);o.box(teal,1.04,.018,.89,.02,.953,-.72);
  o.box(ink,1.13,.75,.08,.02,1.31,-.765);o.box(steel,1.08,.70,.035,.02,1.31,-.712);
  o.box(steel,.075,.28,.075,.02,1.00,-.80);o.box(steel,.42,.035,.24,.02,.955,-.77);
  const drawModern=screen(office.group,1.015,.635,.02,1.31,-.690);
  keyboard(o,-.04,.99,-.12);o.box(wood,.87,.045,.33,-.04,.948,-.12);o.box(rose,.19,.015,.23,.53,.955,-.12);o.cyl(cream,.05,.05,.045,.53,.99,-.12,14);
  const officeCap=group(office.group,-.25,1.014,-.105),ok=new Batch();ok.box(gold,.055,.015,.046,0,0,0);ok.flush(officeCap);
  const officeKey=group(office.group,-.31386,.72043,-.105);officeCap.name="officeKeycap";
  for(const x of [-2.45,2.45]){
    desk(o,x,-3.0,1.63,.86);o.box(ink,1.03,.65,.07,x,1.27,-3.26);o.box(mint,.93,.55,.015,x,1.27,-3.216);o.box(steel,.07,.19,.10,x,.98,-3.25);keyboard(o,x,.929,-2.8);stool(o,x,-2.02,teal);
    o.box(wood,1.45,1.24,.36,x,.62,-4.7);for(let row=0;row<3;row++){o.box(cream,1.33,.036,.37,x,.11+row*.40,-4.49);for(let j=0;j<6;j++)o.box(colors[(j+row)%5],.12,.27,.22,x-.5+j*.19,.28+row*.40,-4.43);}
  }
  plant(o,-3.5,-1.75);plant(o,3.6,-1.85);
  o.box(purple,1.45,.95,.08,-.18,2.35,-4.74);o.box(cream,1.31,.81,.03,-.18,2.35,-4.68);
  for(let i=0;i<5;i++)o.box(colors[i],.19,.22+(i%3)*.12,.025,-.66+i*.24,2.28,-4.65);
  o.box(wood,.84,.035,.22,-1.45,1.97,-4.49);for(let i=0;i<4;i++)o.box(colors[i],.12,.28+i*.025,.16,-1.71+i*.17,2.13,-4.48);
  o.flush(office.group);
  office.practicals.push({pos:new T.Vector3(.02,1.31,-.43),color:new T.Color("#a1dfcf"),intensity:.45,distance:2.4});

  return [
    {id:shop.id,group:shop.group,practicals:shop.practicals,sockets:{refresh,friendKey},onTick:t=>{
      drawProfile(g=>profile(g,t));
      keyCaps[0].position.y=.984-.012*pulse(t,[CUE.paste]);keyCaps[1].position.y=.984-.012*pulse(t,KEY_TAPS.filter(s=>s>84&&s<88));
      const grip=T.MathUtils.clamp((t-84.7)/.9,0,1);friendKey.position.set(T.MathUtils.lerp(-.46981,-.48250,grip),T.MathUtils.lerp(1.27640,1.27143,grip),-.105);
      sunglasses.visible=t>=CUE.sunglasses&&t<72.4;
      const cam=director.evaluate(t).pos;sunglasses.rotation.y=Math.atan2(cam.x+.48,cam.z-.16);sunglasses.position.y=.86+.48*(1-ease(t,CUE.sunglasses,CUE.sunglasses+.18));
      const song=t>=CUE.song&&t<CUE.reset?1:0;
      speakerCones.forEach((cone,i)=>{cone.scale.setScalar(1+song*.14*Math.max(0,Math.sin((t-CUE.song)*15+i*.18)));cone.position.z=-.567+song*.012*Math.sin((t-CUE.song)*15);});
    }},
    {id:analogy.id,group:analogy.group,practicals:analogy.practicals,sockets:{},onTick:t=>{
      const u=ease(t,CUE.layout,CUE.layout+.95),curtain=ease(t,CUE.curtain,CUE.curtain+1.0),paint=ease(t,CUE.paint,CUE.paint+1.25);
      panels.forEach((panel,i)=>{panel.scale.set(1+u*[.20,-.20,.08][i],1+u*[-.18,.32,-.05][i],1);panel.position.y=1.35+u*[.08,-.04,.12][i];});
      imageTile.position.x=T.MathUtils.lerp(-1.60,-.66,u);paintStripe.scale.x=Math.max(.001,paint);
      roller.visible=t>=48.3&&t<52.2;roller.position.x=-1.84+1.49*paint;roller.rotation.x=paint*Math.PI*5;
      curtains.forEach((c,i)=>{c.position.x=-1.08+(i?1:-1)*(.68+.34*curtain);c.scale.x=1-.42*curtain;});
      bolts[0].position.x=1.78+.045*ease(t,CUE.lock,CUE.lock+.25);bolts[1].position.x=1.69+.135*ease(t,CUE.bolt,CUE.bolt+.35);
    }},
    {id:office.id,group:office.group,practicals:office.practicals,sockets:{officeKey},onTick:t=>{
      drawModern(g=>modernPage(g,t));officeCap.position.y=1.014-.012*pulse(t,KEY_TAPS.filter(s=>s>88));
      officeKey.position.set(t<92.2?-.31386:-.18116+(t-92.9)*.0014,t<92.2?.72043:.71184-(t-92.9)*.0023,-.105);
    }},
  ];
}
