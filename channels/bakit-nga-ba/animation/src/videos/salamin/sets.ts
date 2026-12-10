import * as T from "three";
import { Batch, NOINK, buildInteriorRoom, makeToonMaterial, texPlaster, texWoodPlanks, type StageSetHandle } from "../../engine";
import { CUE } from "./PLAN";

const ease = (t:number, a:number, b:number) => T.MathUtils.smootherstep(t,a,b);
const tone = (color:string) => makeToonMaterial({color,blotch:.04});
// Cutaway shells read from the open side, so both faces must shade.
const tone2 = (color:string) => makeToonMaterial({color,blotch:.04,side:T.DoubleSide});
function group(parent:T.Group, name:string, x=0, y=0, z=0) {
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}
function stage(id:string):StageSetHandle {const g=new T.Group();g.name=id;return {id,group:g,practicals:[],sockets:{}};}
function mesh(parent:T.Group, geo:T.BufferGeometry, material:T.Material, x=0, y=0, z=0) {
  const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function torus(b:Batch, m:T.Material, r:number, tube:number, x:number, y:number, z:number, rx=0, ry=0) {
  b.add(new T.TorusGeometry(r,tube,6,36),m,{tr:g=>g.rotateX(rx).rotateY(ry).translate(x,y,z)});
}

export function buildSets():StageSetHandle[] {
  const cream=tone("#fff0ce"), paper=tone("#f4e4b8"), ink=tone("#2c3042"), turquoise=tone("#258d99"), mint=tone("#94bea5"), gold=tone("#dfb35a"), red=tone("#c76856"), blue=tone("#568aaa"), plum=tone("#8d6589"), green=tone("#558b66");
  const wood=makeToonMaterial({map:texWoodPlanks("#b98254",3,2,30),blotch:.045});
  const plaster=makeToonMaterial({map:texPlaster("#e5d9b6",3,2,30),blotch:.045});
  const colors=[turquoise,red,blue,plum,green,gold];
  const glass=new T.MeshBasicMaterial({color:"#bde8ec",transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide});
  const light=new T.MeshBasicMaterial({color:"#fff4c1",toneMapped:false});
  const rayMaterial=new T.MeshBasicMaterial({color:"#edb347",toneMapped:false});
  const unitBox=new T.BoxGeometry(1,1,1), sphere=new T.SphereGeometry(1,24,16);
  function block(parent:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number) {
    const a=mesh(parent,unitBox,m,x,y,z);a.scale.set(w,h,d);return a;
  }
  function desk(b:Batch,x:number,z:number,w=1.15,d=.65,h=.82) {
    b.box(wood,w,.075,d,x,h-.0375,z);b.box(ink,w-.09,.075,.045,x,h-.12,z-d*.4);
    for(const sx of [-1,1])for(const sz of [-1,1])b.box(turquoise,.043,h-.075,.043,x+sx*(w/2-.085),(h-.075)/2,z+sz*(d/2-.075));
    b.box(gold,w-.14,.027,.027,x,.25,z-d*.38);
  }
  function chair(b:Batch,x:number,z:number) {
    b.box(wood,.43,.055,.40,x,.40,z);b.box(turquoise,.43,.31,.052,x,.68,z-.16);
    for(const s of [-1,1]){b.box(ink,.035,.71,.035,x+s*.17,.36,z-.16);b.box(ink,.035,.38,.035,x+s*.17,.19,z+.14);}
  }
  function volume(b:Batch,x:number,y:number,z:number,w:number,h:number,m:T.Material) {
    b.box(m,w,h,.28,x,y+h/2,z);b.box(paper,w*.79,h-.045,.253,x,y+h/2,z-.024);
    b.box(m,w,h,.034,x,y+h/2,z+.143);
    for(const yy of [.075,h-.065])b.box(gold,w*.81,.016,.012,x,y+yy,z+.165);
    b.box(gold,w*.38,.035,.013,x,y+h*.61,z+.166);
  }
  function globe(b:Batch,x:number,y:number,z:number,r=.24) {
    b.cyl(ink,r*.61,r*.76,.045,x,y+.022,z,24);b.cyl(gold,.025,.04,r*.65,x,y+r*.34,z,12);
    const cy=y+r*1.5;
    b.add(new T.SphereGeometry(r,28,18),blue,{tr:g=>g.translate(x,cy,z)});
    // Raised irregular continents, not a painted ball or a flat icon.
    for(let i=0;i<7;i++) {
      const a=.7+i*2.39996, lat=-.57+(i%4)*.36;
      b.add(new T.IcosahedronGeometry(r*.36,1),i%2?mint:green,{tr:g=>g.scale(1,.65,.19).rotateX(-lat).rotateY(a).translate(x+Math.sin(a)*Math.cos(lat)*r*.96,cy+Math.sin(lat)*r*.96,z+Math.cos(a)*Math.cos(lat)*r*.96)});
    }
    torus(b,gold,r*1.12,.012,x,cy,z,0,-.25);
    torus(b,cream,r*1.005,.004,x,cy,z,Math.PI/2);
  }
  function schoolbag(b:Batch,x:number,z:number,m:T.Material) {
    b.add(new T.SphereGeometry(.21,16,12),m,{tr:g=>g.scale(.86,1.15,.52).translate(x,.24,z)});
    b.box(m,.27,.17,.095,x,.18,z+.11);b.box(gold,.22,.012,.013,x,.248,z+.164);
    torus(b,ink,.075,.013,x,.435,z,0,0);
    for(const s of [-1,1])b.box(ink,.027,.30,.027,x+s*.125,.245,z-.093,0,s*.13);
    b.box(cream,.043,.037,.013,x+.066,.14,z+.164);
  }
  function window(b:Batch,x:number,z:number) {
    b.box(blue,1.28,1.56,.035,x,2.4,z);b.box(mint,1.25,.35,.044,x,1.80,z+.025);
    for(const s of [-1,1]){b.box(cream,.085,1.68,.14,x+s*.67,2.4,z+.04);b.box(cream,1.43,.085,.14,x,2.4+s*.80,z+.04);}
    b.box(cream,.049,1.55,.12,x,2.4,z+.07);b.box(cream,1.30,.045,.12,x,2.4,z+.07);
    b.box(wood,1.53,.09,.28,x,1.56,z+.10);
  }
  function illustrations(b:Batch,x:number,y:number,z:number) {
    // No pseudo-type: orbit, globe, leaf and a small geometric solar system.
    b.cyl(blue,.066,.066,.002,x,y,z,24);b.sph(green,.034,x+.016,y+.003,z-.008,1,.05,1.25,10);
    torus(b,gold,.086,.003,x,y+.003,z,Math.PI/2);
    b.box(green,.006,.003,.11,x+.105,y+.003,z+.01,0,.3);
    for(let i=0;i<3;i++)b.sph(mint,.024,x+.11+(i%2?.018:-.018),y+.004,z-.027+i*.027,1,.08,.5,10);
    for(let i=0;i<3;i++)b.cyl([red,gold,plum][i],.012+i*.004,.012+i*.004,.003,x-.07+i*.055,y+.004,z+.115,16);
  }
  function encyclopedia(parent:T.Group,name:string,x:number,y:number,z:number) {
    const body=group(parent,name,x,y,z), b=new Batch();
    // Spine sits on the anchor; the closed volume lies to its left and opens to the right.
    // Closed x=[-.5,0], open spread x=[-.5,.5], thickness .24 m resting on the desk.
    b.box(turquoise,.50,.027,.46,-.25,-.1065,0);b.box(paper,.452,.188,.414,-.25,.001,0);
    b.box(turquoise,.034,.231,.46,-.017,.002,0);
    for(let i=0;i<10;i++)b.box(gold,.44,.002,.004,-.25,-.078+i*.017,.209);
    for(const zz of [-.157,.157]){b.box(gold,.035,.185,.025,-.478,0,zz);b.box(gold,.035,.185,.025,-.022,0,zz);}
    illustrations(b,-.19,.097,-.035);b.flush(body);
    const cover=group(body,`${name}-cover`,0,.108,0), c=new Batch();
    c.box(turquoise,.50,.028,.46,-.25,0,0);
    for(const xx of [-.478,-.022])c.box(gold,.008,.004,.407,xx,.017,0);
    for(const zz of [-.20,.20])c.box(gold,.44,.004,.008,-.25,.017,zz);
    c.cyl(gold,.094,.094,.005,-.25,.018,-.015,32);
    torus(c,turquoise,.072,.006,-.25,.023,-.015,Math.PI/2);
    c.box(gold,.12,.004,.012,-.25,.018,.135);
    c.box(cream,.45,.004,.413,-.25,-.017,0);illustrations(c,-.26,-.021,0);c.flush(cover);
    const pages=Array.from({length:4},(_,i)=>{
      const pivot=group(body,`${name}-page-${i}`,0,.099+i*.0015,0), p=new Batch();
      p.box(i%2?cream:paper,.45,.0025,.405,-.228,0,0);illustrations(p,-.24,.002,-.02);p.flush(pivot);return pivot;
    });
    function pose(open:number, fan:number) {
      cover.rotation.z=-open*(Math.PI-.13);
      pages.forEach((p,i)=>{p.rotation.z=-ease(fan,i*.24,i*.24+.64)*(Math.PI-.14)-.012*i*open;p.visible=open>.08;});
    }
    return {body,cover,pages,pose};
  }

  const classroom=stage("classroom");
  const {batch:c}=buildInteriorRoom(classroom.group,classroom.practicals,{width:10,depth:9,height:4.1,wallColor:"#e8d6aa",dadoColor:"#77a49b",pendantLampPos:[-2.4,3.55,-2.6],pendantIntensity:.8});
  desk(c,0,-.20);
  for(const x of [-2,2])for(const z of [-2,-3.13]) {
    desk(c,x,z,.97,.60,.76);chair(c,x,z-.63);
    c.box(paper,.23,.018,.28,x-.14,.772,z+.02);c.box(colors[z===-2?0:2],.21,.042,.24,x+.18,.79,z-.03);
  }
  c.box(wood,3.60,1.38,.12,0,2.23,-4.03);c.box(tone("#315d50"),3.40,1.18,.13,0,2.23,-3.99);
  c.box(wood,3.67,.065,.21,0,1.52,-3.92);c.box(cream,.12,.021,.035,.71,1.57,-3.87);c.box(ink,.18,.06,.07,-.66,1.59,-3.90);
  for(const x of [-3.62,3.62])window(c,x,-4.33);
  c.box(wood,.84,.76,.48,2.84,.38,-2.9);globe(c,2.84,.76,-2.9,.24);
  c.box(plaster,.76,.93,.09,-2.72,2.2,-4.30);
  for(let i=0;i<5;i++)c.sph(colors[i],.075,-2.92+(i%2)*.24,2.48-Math.floor(i/2)*.21,-4.24,1,1,.07,12);
  schoolbag(c,-1.97,-1.51,red);schoolbag(c,2.36,-2.38,plum);
  // Lunch tin on a back desk and a shape-only clock stay behind the acting aisle.
  c.cyl(red,.10,.09,.22,-2.32,.87,-1.86,16);
  for(let i=0;i<5;i++)c.cyl(colors[i],.009,.009,.22,-2.37+i*.024,.98,-1.86,6,0,(i-2)*.08);
  c.cyl(wood,.24,.24,.055,0,3.36,-4.34,36,Math.PI/2);c.cyl(cream,.209,.209,.062,0,3.36,-4.305,36,Math.PI/2);
  c.box(ink,.016,.14,.012,0,3.42,-4.27,0,.2);c.box(ink,.12,.014,.012,.045,3.36,-4.27);
  c.flush(classroom.group);
  const book=encyclopedia(classroom.group,"classroom-encyclopedia",0,.94,-.20);
  const halo=group(classroom.group,"halo-orbit",0,1.47,.65), hb=new Batch();
  torus(hb,gold,.35,.009,0,0,0,1.04,.24);hb.flush(halo);
  const bead=mesh(halo,new T.SphereGeometry(.023,10,8),gold);
  const glint=group(classroom.group,"glasses-glint",-.115,1.04,.74), gb=new Batch();
  gb.box(light,.022,.16,.007,0,0,0);gb.box(light,.12,.018,.007,0,0,0);gb.flush(glint,{castShadow:false,receiveShadow:false});
  glint.traverse(o=>o.layers.set(NOINK));
  classroom.onTick=t=>{
    // Rests on the desk for the early comparison, lifts .25 m, then drops on the thud cue.
    const up=T.MathUtils.clamp((t-(CUE.book-.35))/.25,0,1), fall=T.MathUtils.clamp((t-(CUE.book-.10))/.10,0,1);
    const settle=Math.max(0,t-CUE.book), squash=t>=CUE.book?.06*Math.exp(-settle*13):0;
    book.body.position.y=.94+.25*Math.sin(Math.PI*.5*up)*(1-fall);
    book.body.scale.set(1+squash*.5,1-squash,1+squash*.4);
    book.pose(ease(t,CUE.pages-.8,CUE.pages-.1)*(1-ease(t,CUE.return-.9,CUE.return-.2)),t-CUE.pages);
    // Stays on the desk through the loop bridge, matching the opening frame.
    book.body.visible=true;
    halo.visible=(t>=CUE.halo&&t<CUE.scholar)||(t>=CUE.payoff&&t<CUE.return);
    halo.rotation.y=.3*(t-CUE.halo);halo.scale.setScalar(.78+.22*ease(t,CUE.halo,CUE.halo+.5));
    bead.position.set(.35*Math.cos(t*1.6),.16*Math.sin(t*1.6),.25*Math.sin(t*1.6));
    glint.visible=t>=CUE.glint&&t<CUE.glint+.46;glint.rotation.z=.2+(t-CUE.glint)*.9;
    glint.scale.setScalar(Math.max(.001,Math.sin(Math.PI*ease(t,CUE.glint,CUE.glint+.46))));
  };

  const optics=stage("optics");
  const {batch:o}=buildInteriorRoom(optics.group,optics.practicals,{width:10,depth:9,height:4.4,wallColor:"#c8dbe0",dadoColor:"#5f869a",floorStyle:"checker",pendantLampPos:[2.8,3.7,-2.9],pendantColor:"#e4f4ff",pendantIntensity:.7});
  o.box(ink,3.8,2.25,.12,0,1.67,-4.30);o.box(turquoise,3.62,2.09,.08,0,1.67,-4.22);
  desk(o,-2.6,-2.78,1.26,.58,.89);desk(o,2.6,-2.78,1.26,.58,.89);
  for(const x of [-2.6,2.6]) {
    o.cyl(ink,.17,.21,.06,x,.92,-2.8,24);o.cyl(gold,.028,.04,.38,x,1.13,-2.8,12);
    for(const dx of [-.13,.13])torus(o,ink,.112,.016,x+dx,1.40,-2.8);
    o.box(gold,.062,.02,.02,x,1.40,-2.8);
  }
  window(o,-3.03,-4.33);window(o,3.03,-4.33);
  for(let i=0;i<6;i++)volume(o,-1.94+i*.18,.06,-3.82,.13,.43+(i%3)*.07,colors[i]);
  o.flush(optics.group);
  // Display scale, held .35 m in front of the eye exhibit so the two silhouettes stay readable.
  const glasses=group(optics.group,"glasses-insert",-.65,1.3,-.15), g=new Batch();
  glasses.scale.setScalar(.62);
  for(const s of [-1,1]) {
    torus(g,ink,.19,.023,s*.225,0,0);
    g.box(ink,.035,.025,.31,s*.426,.045,-.14,0,-s*.15);
    g.sph(gold,.026,s*.414,.039,.002,1,1,.55,10);
    mesh(glasses,new T.CircleGeometry(.174,40),glass,s*.225,0,0).castShadow=false;
  }
  g.box(ink,.080,.025,.035,0,.035,0);g.flush(glasses);
  // Glasses sit on a display rod, not floating.
  const arm=new Batch();
  arm.cyl(ink,.15,.18,.045,-.65,.022,-.16,24);arm.cyl(ink,.018,.026,1.20,-.65,.62,-.16,10);
  arm.box(ink,.05,.032,.046,-.65,1.24,-.155);arm.box(gold,.12,.017,.017,-.65,1.195,-.16);
  arm.flush(optics.group);
  // Eye exhibit: a rear hemisphere whose opening faces the lens, on a plinth.
  const eye=group(optics.group,"eye-cutaway",.1,1.48,-.5), e=new Batch();
  e.add(new T.SphereGeometry(.68,40,26,Math.PI,Math.PI),tone2("#fff0ce"),{tr:g=>g.scale(1.18,.84,.48)});
  e.add(new T.SphereGeometry(.655,40,26,Math.PI,Math.PI),tone2("#e9b7a4"),{tr:g=>g.scale(1.18,.84,.47).translate(0,0,.008)});
  const rim=new T.TorusGeometry(.68,.016,8,60);e.add(rim,paper,{tr:g=>g.scale(1.18,.84,1)});
  // Retina puck on the rear inner wall, plus a short optic nerve out the back.
  e.sph(red,.13,0,-.015,-.292,2.35,1.7,.14,20);e.sph(cream,.09,0,-.015,-.30,1.5,1.05,.1,16);
  e.cyl(gold,.075,.10,.16,0,-.028,-.39,16,Math.PI/2);
  e.flush(eye);
  const plinth=new Batch();
  plinth.box(ink,1.02,.90,.56,.1,.45,-.42);plinth.box(gold,1.05,.035,.60,.1,.885,-.42);
  plinth.box(turquoise,.16,.12,.02,.1,.62,-.14);plinth.flush(optics.group);
  const correction=mesh(eye,sphere,new T.MeshBasicMaterial({color:"#bfe6ff",transparent:true,opacity:.42,side:T.DoubleSide}),0,0,.26);
  correction.scale.set(.62,.34,.040);correction.castShadow=false;
  const correctionRim=mesh(eye,new T.TorusGeometry(1,.018,6,56),ink,0,0,.26);
  correctionRim.scale.set(.62,.34,1);correctionRim.castShadow=false;
  const retinaSpot=mesh(eye,sphere,light,0,-.015,-.275);retinaSpot.layers.set(NOINK);retinaSpot.castShadow=false;
  // Parallel beam outside, converging inside. The focal point sits on the retina after CUE.focus.
  const rays=Array.from({length:3},(_,i)=>{
    const segments=Array.from({length:2},()=>{const m=mesh(eye,new T.CylinderGeometry(.0062,.0062,1,7),rayMaterial);m.layers.set(NOINK);m.castShadow=false;return m;});
    return {segments,off:(i-1)*.26};
  });
  const vY=new T.Vector3(0,1,0), start=new T.Vector3(), end=new T.Vector3(), delta=new T.Vector3();
  function beam(m:T.Mesh,ax:number,ay:number,az:number,bx:number,by:number,bz:number) {
    start.set(ax,ay,az);end.set(bx,by,bz);delta.subVectors(end,start);
    m.position.copy(start).add(end).multiplyScalar(.5);m.scale.set(1,Math.max(.001,delta.length()),1);
    m.quaternion.setFromUnitVectors(vY,delta.normalize());
  }
  optics.onTick=t=>{
    const focus=ease(t,CUE.focus,CUE.focus+1.0), lensZ=.26+.40*(1-focus);
    glasses.visible=t<CUE.focus-.75;glasses.rotation.y=-.13;
    correction.visible=correctionRim.visible=t>=CUE.focus-.45;
    correction.position.z=correctionRim.position.z=lensZ;
    rays.forEach(({segments,off})=>{
      beam(segments[0],off*.55,off,.98,off*.55,off,lensZ);
      beam(segments[1],off*.55,off,lensZ,0,off*(1-focus),-.28);
    });
    retinaSpot.scale.setScalar(.028+.030*focus);
  };

  const library=stage("library");
  const {batch:l}=buildInteriorRoom(library.group,library.practicals,{width:10,depth:9,height:4.1,wallColor:"#d9bb97",dadoColor:"#7c6259",pendantLampPos:[-2.7,3.45,-2.75],pendantColor:"#ffda98",pendantIntensity:1.0});
  desk(l,0,-.25,1.22,.65,.78);
  const bottoms=[.155,.675,1.135,1.705,2.305];
  for(const x of [-2.1,0,2.1]) {
    l.box(wood,2.02,2.91,.18,x,1.49,-2.68);
    for(const sx of [-1,1])l.box(wood,.11,3.02,.47,x+sx*.98,1.52,-2.5);
    for(const y of [.12,.64,1.10,1.67,2.27,2.97])l.box(wood,2.05,.065,.49,x,y,-2.5);
    l.box(gold,2.04,.05,.025,x,2.91,-2.24);
    // A thin working library stays stocked; the matched reference run arrives on cue.
    for(let row=0;row<5;row++)for(let i=0;i<3;i++)
      volume(l,x-.83+i*.184,bottoms[row],-2.40,.125+(row%2)*.02,.29+(i%3)*.04,colors[(row+i+Math.round(x+2.1))%6]);
  }
  const shelfRows=bottoms.map((bottom,row)=>{
    const g=group(library.group,`shelf-row-${row}`), b=new Batch();
    for(const x of [-2.1,0,2.1])for(let i=3;i<10;i++)
      volume(b,x-.83+i*.184,bottom,-2.40,.125+(i%2)*.025,.30+(i%3)*.045,colors[(row+i+Math.round(x+2.1))%6]);
    b.flush(g);return g;
  });
  l.box(wood,.91,.07,.43,-2.63,.45,-1.11);l.box(wood,.91,.36,.055,-2.63,.73,-1.27);
  for(const x of [-2.98,-2.27])l.box(ink,.06,.42,.34,x,.22,-1.11);
  globe(l,2.60,.6975,-1.26,.30);
  l.box(wood,.80,.075,.58,2.60,.66,-1.26);for(const x of [2.31,2.89])l.box(wood,.07,.62,.42,x,.31,-1.26);
  // Reading lamp stands on the left side table, clear of the desk book and both actors.
  l.cyl(ink,.15,.19,.05,-2.63,.51,-1.11,24);l.cyl(gold,.013,.02,.52,-2.63,.79,-1.11,10);
  l.add(new T.ConeGeometry(.18,.17,24,1,true),green,{tr:g=>g.translate(-2.63,1.10,-1.11)});
  l.sph(cream,.053,-2.63,1.045,-1.11,1,.45,1,16);
  library.practicals.push({pos:new T.Vector3(-2.63,1.00,-1.11),color:new T.Color("#ffe3a6"),intensity:.55,distance:2.1});
  // Phone rests in a brass desk cradle so it reads as standing, not floating.
  l.cyl(gold,.016,.026,.26,.78,.89,-.33,10);l.box(ink,.20,.035,.13,.78,.925,-.30);
  l.flush(library.group);
  const oldBook=encyclopedia(library.group,"library-encyclopedia",0,.92,-.25);
  oldBook.body.scale.y=7/6; // Bottom remains on .78 m desk, top is .1 m below the lamp.
  const phone=group(library.group,"phone-search",.78,1.20,-.28), p=new Batch();
  p.box(ink,.30,.54,.047,0,0,0);p.box(cream,.262,.466,.009,0,.005,.029);
  p.box(ink,.075,.012,.012,0,.236,.035);p.cyl(gold,.014,.014,.007,0,-.239,.035,16,Math.PI/2);
  torus(p,turquoise,.065,.012,-.018,.073,.043);p.box(turquoise,.063,.020,.016,.047,.008,.043,0,-.8);
  p.box(mint,.196,.048,.008,0,-.087,.042);p.box(blue,.051,.032,.009,-.063,-.085,.048);
  p.box(gold,.051,.032,.009,.063,-.085,.048);p.flush(phone);
  const results=group(phone,"search-results",0,0,.048), pr=new Batch();
  for(let i=0;i<3;i++){pr.box(colors[i],.045,.038,.009,-.073,-.147-i*.043,0);pr.box(mint,.103,.028,.008,.030,-.147-i*.043,0);}
  pr.flush(results);
  library.onTick=t=>{
    // Payoff closes the volume, then the last library visit opens it again to a page.
    const close=ease(t,CUE.payoff,CUE.payoff+.80), reopen=ease(t,99.8,100.9);
    shelfRows.forEach((g,row)=>{
      const at=CUE.shelf-.55+row*.30, push=ease(t,at,at+.5);
      g.visible=push>0;g.position.z=.09*(1-push);
    });
    const open=Math.max(1-close,reopen), pageStart=t<99.8?89.5:100.8;
    oldBook.pose(open,0);
    oldBook.pages.forEach((page,i)=>{page.rotation.z=-ease(t,pageStart+i*.6,pageStart+i*.6+.5)*(Math.PI-.14)-.012*i*open;});
    phone.rotation.y=-.10+.06*Math.sin(t*.8);
    results.visible=t>=CUE.phone;results.scale.y=.04+.96*ease(t,CUE.phone,CUE.phone+.5);
  };
  // ponytail: automatic demonstrations need no pretend hand sockets or collision system.
  const sets=[classroom,optics,library];sets.forEach(set=>set.onTick?.(0,0));return sets;
}
