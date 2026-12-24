import * as T from "three";
import {createLowPolyActor} from "../../../channels/unwritten-stories/characters/lowpoly-cast.js";
import {applyHandheld} from "./handheld-camera.js";
import {facetLettering,materialFacets} from "./scene-type.js";
import {createStoryActing,expressionCue,PROBE_SHOTS} from "./story-acting.js";
const tl=await(await fetch("./timing.json")).json(),W=640,H=360,V=(x,y,z)=>new T.Vector3(x,y,z);
const sc=new T.Scene();sc.background=new T.Color(0x182734);sc.fog=new T.Fog(sc.background,8,20);
const ren=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});ren.setSize(W,H);ren.setPixelRatio(1);ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.2;
const cam=new T.PerspectiveCamera(46,W/H,.05,40),screen=document.querySelector("#screen"),ctx=screen.getContext("2d");
const hemi=new T.HemisphereLight(0xc1d9ef,0x63503d,1.8),key=new T.DirectionalLight(0xffd7ad,2.3),rim=new T.DirectionalLight(0x76b4df,1.5);key.position.set(-3,3,4);rim.position.set(2.5,3,-2);sc.add(hemi,key,rim);
const mats=new Map();function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85}));return mats.get(c)}
function box(g,x,y,z,w,h,d,c){let m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);g.add(m);return m}
function cyl(g,x,y,z,r,h,c,n=10){let m=new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat(c));m.position.set(x,y,z);g.add(m);return m}
// Textures are scene props, never narration overlays. Match their native aspect ratio.
function plaqueFrame(c,w,h,color){c.save();c.strokeStyle=color;c.lineWidth=4;c.beginPath();c.moveTo(18,8);c.lineTo(w-18,8);c.lineTo(w-8,18);c.lineTo(w-8,h-18);c.lineTo(w-18,h-8);c.lineTo(18,h-8);c.lineTo(8,h-18);c.lineTo(8,18);c.closePath();c.stroke();c.restore()}
function digitalClock(c,text,color){
 const segments={a:[12,0,84,0,96,11,84,22,12,22,0,11],b:[86,12,98,23,98,84,86,95,76,84,76,24],c:[86,99,98,110,98,171,86,182,76,171,76,110],d:[12,172,84,172,96,183,84,194,12,194,0,183],e:[10,99,22,110,22,171,10,182,0,171,0,110],f:[10,12,22,23,22,84,10,95,0,84,0,23],g:[12,86,84,86,96,97,84,108,12,108,0,97]};
 const lit={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgecd','7':'abc','8':'abcdefg','9':'abfgcd'};
 const dx=123,sep=40;let x=(512-(3*98+2*25+sep))/2;c.save();c.translate(0,31);for(const ch of text){if(ch===':'){for(const y of [66,124]){c.fillStyle=color;c.beginPath();c.moveTo(x-13,y);c.lineTo(x-4,y-8);c.lineTo(x+5,y);c.lineTo(x-4,y+8);c.closePath();c.fill()}x+=sep-25;continue}for(const [name,p] of Object.entries(segments)){c.fillStyle=lit[ch].includes(name)?color:'#243735';c.beginPath();c.moveTo(x+p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(x+p[i],p[i+1]);c.closePath();c.fill()}x+=dx}c.restore();
}
function voiceWave(c,text,color,y){const levels={'·':4,'▂':15,'▃':23,'▅':38};const glyphs=Array.from(text),gap=24;let x=256-(glyphs.length-1)*gap/2;c.save();c.fillStyle=color;for(const ch of glyphs){const h=levels[ch];if(!h)throw Error('Unknown waveform glyph '+ch);c.beginPath();c.moveTo(x-5,y-h/2+2);c.lineTo(x-3,y-h/2);c.lineTo(x+3,y-h/2);c.lineTo(x+5,y-h/2+2);c.lineTo(x+5,y+h/2-2);c.lineTo(x+3,y+h/2);c.lineTo(x-3,y+h/2);c.lineTo(x-5,y+h/2-2);c.closePath();c.fill();x+=gap}c.restore()}
function tex(lines,bg="#293741",fg="#dcd2be",kind="plaque"){
 let canv=document.createElement("canvas");canv.width=512;canv.height=kind==='mat'?554:kind==='poster'?740:kind==='mail'?208:kind==='breaker'?121:kind==='room'?208:kind==='clock'?265:kind==='screen'?290:256;
 const c=canv.getContext("2d"),w=canv.width,h=canv.height;c.fillStyle=bg;c.fillRect(0,0,w,h);
 const style=kind==='clock'||kind==='screen'?'screen':kind==='poster'||kind==='mat'?'paper':'plaque';materialFacets(c,w,h,style);
 if(kind==='clock'){digitalClock(c,lines[0],fg)}
 else if(kind==='screen'){
   const memo=lines[0]==='VOICE MEMO';
   facetLettering(c,lines[0],w/2,63,{height:40,maxWidth:460,color:fg,style:'screen',tracking:1.25});
   c.strokeStyle=fg;c.globalAlpha=.24;c.lineWidth=2;c.beginPath();c.moveTo(36,82);c.lineTo(w-36,82);c.stroke();c.globalAlpha=1;
   facetLettering(c,lines[1],w/2,memo?151:162,{height:memo?54:66,maxWidth:440,color:fg,style:'screen'});
   if(memo)voiceWave(c,lines[2],fg,229);else facetLettering(c,lines[2],w/2,250,{height:50,maxWidth:440,color:fg,style:'screen'});
 } else if(kind==='mat'){
   plaqueFrame(c,w,h,'#aa9679');facetLettering(c,lines[0],w/2,239,{height:75,maxWidth:420,color:fg,style:'headline',tracking:1.8});facetLettering(c,lines[1],w/2,355,{height:85,maxWidth:420,color:fg,style:'headline',tracking:1.8});
 } else if(kind==='poster'){
   facetLettering(c,lines[0],w/2,123,{height:58,maxWidth:425,color:fg,style:'headline'});facetLettering(c,lines[1],w/2,226,{height:49,maxWidth:425,color:fg,style:'print'});
   c.strokeStyle='#9b9988';c.lineWidth=2;for(let y=272;y<655;y+=67){c.beginPath();c.moveTo(47,y);c.lineTo(w-47,y);c.stroke()}
 } else {
   plaqueFrame(c,w,h,kind==='breaker'?'#797e75':'#a28c68');const ht=kind==='room'?124:kind==='breaker'?66:kind==='mail'?66:80;
   facetLettering(c,lines[0],w/2,(h+ht)/2,{height:ht,maxWidth:w-58,color:fg,style:kind==='breaker'?'print':'plaque',tracking:1.5});
 }
 let t=new T.CanvasTexture(canv);t.colorSpace=T.SRGBColorSpace;return t
}
function card(g,x,y,z,w,h,map,rx=0,ry=0){let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);g.add(m);return m}
function room(g,w,d,c,floor=0x403b37){box(g,0,-.07,0,w,.14,d,floor);box(g,0,1.5,-d/2,w,3,.14,c);box(g,-w/2,1.5,0,.14,3,d,c);box(g,w/2,1.5,0,.14,3,d,c);for(let a=-w/2+.25;a<w/2;a+=.52)box(g,a,.008,0,.016,.013,d,0x73665a);box(g,0,.10,-d/2+.1,w,.16,.08,0x302c28)}
const groups={};for(let n of ["hall","evan","bell","memory"]){groups[n]=new T.Group();sc.add(groups[n])}
let shot=null,tNow=0,cameraMotion=null;
const actors={},specs={evan:["staff",{shirt:0x637c83,jacket:0x637c83,pants:0x29343a,hair:0x312721,skin:0xb67a57}],bell:["mom",{scale:.93,shirt:0xa6aaa0,jacket:0x38597f,pants:0x383e45,hair:0x918780,hairAccent:0xbab0a4,shoe:0x918478,shoulderX:.196}],manager:["dad",{shirt:0xb6a990,jacket:0x736553,pants:0x353b3d,hair:0x46352b}],oliver:["staff",{shirt:0xd0a16a,jacket:0x8c6a4a,pants:0x333e40,hair:0x45392d}]};
for(let [actorName,[k,appearance]] of Object.entries(specs))actors[actorName]=createLowPolyActor(sc,k,0,0,0,{appearance,performanceAt:t=>{let n=shot?Number(shot.id.slice(1)):0,u=shot?T.MathUtils.clamp((t-shot.start)/(shot.end-shot.start),0,1):0;return expressionCue(actorName,n,u,t)}});
function hide(){Object.values(groups).forEach(g=>g.visible=false);Object.values(actors).forEach(a=>a.root.visible=false)}
function person(n,x,z,ang,p={}){let a=actors[n];a.root.visible=true;a.root.position.set(x,0,z);a.root.rotation.y=ang;a.root.updateMatrixWorld(true);a.pose(tNow,p);return a}
const hall=groups.hall;room(hall,3.65,9,0x565d62,0x474340);for(let x of [-1.75,1.75]){for(let z of [-3.2,2.5]){box(hall,x,1.25,z,.10,2.48,1.2,0x413c37);box(hall,x-Math.sign(x)*.07,2.45,z,.12,.09,1.3,0x827562)}card(hall,x*.97,2.53,0,.57,.23,tex([x<0?"12":"11"],"#392f2a","#dcd2be","room"),0,x<0?Math.PI/2:-Math.PI/2)}
function door(x){let g=new T.Group();g.position.set(x,0,-.55);hall.add(g);box(g,0,1.10,.50,.095,2.20,1.0,0x50443c);box(g,-Math.sign(x)*.06,1.10,.50,.065,1.90,.76,0x6c5747);box(g,-Math.sign(x)*.10,1.10,.85,.12,.085,.08,0xbc9861);return g}
const ed=door(-1.70),bd=door(1.70),hallMat=card(hall,1.24,.025,-.03,.72,.78,tex(["WELCOME","HOME"],"#705e4c","#dcd2be","mat"),-Math.PI/2);hallMat.rotation.z=Math.PI/2;
for(let z of [-3.4,.4,3.4]){box(hall,0,2.82,z,1.0,.10,.28,0x8c806e);box(hall,0,2.75,z,.88,.04,.21,0xe9d4ae)}box(hall,0,1.42,-4.38,1.40,2.84,.15,0x303c45);for(let i=0;i<6;i++)box(hall,0,.3+i*.37,-4.22,1.3,.11,.33,0x665d52);
const movingBox=box(hall,0,.86,0,.48,.32,.40,0xa38b69),breadBox=box(hall,0,.86,0,.40,.15,.22,0xc49d64);
const er=groups.evan;room(er,6.2,6.3,0x4d616e);box(er,0,.03,.15,3.3,.05,2.4,0x354551);
box(er,-1.74,.42,-1.62,2,.52,1.45,0x394c5a);box(er,-1.72,.77,-1.63,1.95,.24,1.36,0x7690a0);box(er,-2.17,.93,-1.65,.68,.16,.76,0xb1b6ab);box(er,-1.28,.94,-1.64,1.05,.12,1.24,0x4f6c83);
box(er,1.65,.48,-1.68,1.34,.84,.66,0x635548);box(er,1.65,1.10,-1.67,1.20,.68,.10,0x232832);box(er,1.65,.89,-1.66,.14,.13,.21,0x2a3038);box(er,2.40,1.03,-1.70,.26,.34,.30,0x29363c);
box(er,2.1,1.75,-2.97,1.35,1.05,.12,0x6e8b97);for(let z of [-.65,.65])box(er,2.1+z,1.75,-2.88,.055,1.12,.10,0x9b8c77);box(er,2.1,1.75,-2.87,.06,1.12,.09,0x9b8c77);box(er,-2.65,.81,-.44,.62,.25,.55,0x706255);
let clk=box(er,-2.65,1.04,-.44,.32,.19,.17,0x242d2d),clockCard=card(er,-2.65,1.04,-.343,.29,.15,tex(["2:17"],"#182627","#b1e5cb","clock")),clock16=tex(["2:16"],"#182627","#b1e5cb","clock"),clock17=tex(["2:17"],"#182627","#b1e5cb","clock");
box(er,.75,.86,-2.42,1.45,.15,.70,0x625448);for(let x of [.15,1.35])box(er,x,.43,-2.42,.12,.85,.55,0x4b4139);box(er,.76,.97,-2.36,.42,.05,.24,0x242c34);let memo=card(er,.76,1.003,-2.36,.395,.225,tex(["VOICE MEMO","2:17 AM","·····▂▃▅▂····"],"#273b43","#b5d9cd","screen"),-Math.PI/2);memo.rotation.z=0;
box(er,2.8,1.63,-.73,.10,.47,.40,0x354653);const fuse=box(er,2.73,1.63,-.73,.07,.23,.1,0x77858a);
function kitchen(g){room(g,6.5,6.8,0x796d59,0x5b493b);box(g,0,.02,0,3.9,.04,3.1,0x78624e);box(g,1.45,.63,-2.59,2.2,1.26,.78,0x675346);box(g,1.45,1.29,-2.59,2.3,.15,.84,0xa28c72);box(g,1.4,1.4,-2.55,.78,.08,.42,0x454743);for(let x of [.8,1.45,2.1])box(g,x,.63,-2.16,.6,1.08,.09,0x8a7864);
box(g,-1.3,1.72,-3.29,2.05,1.16,.08,0x6c8b99);for(let x of [-2.28,-1.30,-.32])box(g,x,1.72,-3.22,.055,1.16,.10,0xafa08b);for(let y of [1.18,1.72,2.26])box(g,-1.3,y,-3.22,2.05,.06,.10,0xafa08b);
box(g,.05,.76,-.56,1.35,.10,1.07,0x6c503d);for(let x of [-.51,.61])for(let z of [-.96,-.16])box(g,x,.38,z,.11,.76,.1,0x483a2e);for(let x of [-1.07,1.14]){box(g,x,.48,-.57,.53,.13,.58,0x615344);for(let z of [-.80,-.34])box(g,x,.24,z,.07,.48,.07,0x49382f);box(g,x+(x<0?-.24:.24),.84,-.57,.1,.67,.57,0x635344)}
for(let x of [-.36,.46]){cyl(g,x,.87,-.57,.11,.15,0xddd0b7);cyl(g,x,.954,-.57,.09,.018,0x6d4534);box(g,x+.12,.88,-.57,.1,.055,.06,0xd4c3aa)}
box(g,-.18,.84,-.78,.32,.035,.27,0x46372c);for(let i=0;i<9;i++)box(g,-.29+i*.026,.868,-.78,.013,.014,.19,i%2?0xbb9a6b:0x786348);
return {soup:cyl(g,.03,.90,-.31,.21,.13,0xd4c5aa),bread:box(g,.26,.86,-.77,.43,.12,.22,0xb99a67)}}
const br=groups.bell,food=kitchen(br);kitchen(groups.memory);box(br,-2.53,1.24,-2.69,.85,.18,.46,0x6e5543);
hide();movingBox.visible=breadBox.visible=false;hall.visible=true;person("bell",-1.15,.40,Math.PI/2);person("oliver",-1.10,-.40,Math.PI/2);cam.position.set(1.15,1.44,0);cam.lookAt(-1.35,1.38,0);ren.render(sc,cam);let pc=document.createElement("canvas");pc.width=512;pc.height=384;let pctx=pc.getContext("2d");pctx.fillStyle="#cdbba3";pctx.fillRect(0,0,512,384);pctx.drawImage(ren.domElement,108,15,430,320,30,20,452,344);let pt=new T.CanvasTexture(pc);pt.colorSpace=T.SRGBColorSpace;
box(br,-2.53,1.67,-2.8,.62,.54,.09,0x524130);let photo=card(br,-2.53,1.67,-2.744,.54,.46,pt);
let missedBody=box(br,.04,.842,-.39,.32,.06,.19,0x222e37),missedCard=card(br,.04,.875,-.39,.30,.17,tex(["MISSED CALL","Oliver","2:17 AM"],"#263743","#f1c6b6","screen"),-Math.PI/2);missedCard.rotation.z=0;

/* EPISODE 02 POLISH: architecture, practical pools of light, lived-in wear. */
function group(g,x=0,y=0,z=0){const a=new T.Group();a.position.set(x,y,z);g.add(a);return a}
function emissive(g,x,y,z,w,h,d,c,level=.4){const a=box(g,x,y,z,w,h,d,c);a.material=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:level,roughness:.76,flatShading:true});return a}
function point(g,x,y,z,c,intensity,distance){const l=new T.PointLight(c,intensity,distance,2);l.position.set(x,y,z);g.add(l);return l}
function ring(g,x,y,z,r,c){let a=new T.Mesh(new T.TorusGeometry(r,r*.09,5,12),mat(c));a.position.set(x,y,z);g.add(a);return a}
function line(g,a,b,r,c){let a0=V(...a),b0=V(...b),m=new T.Mesh(new T.CylinderGeometry(r,r,a0.distanceTo(b0),7),mat(c));m.position.copy(a0.clone().add(b0).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),b0.sub(a0).normalize());g.add(m);return m}
function fadedWall(g,w,d,c,base,rail){
  box(g,0,.52,-d/2+.10,w,.95,.065,base);
  box(g,0,1.045,-d/2+.14,w,.045,.09,rail);
  box(g,0,2.79,-d/2+.10,w,.075,.09,c);
  for(let i=-w/2+.25;i<w/2;i+=.34)box(g,i,.51,-d/2+.145,.026,.84,.032,c);
  for(let i=0;i<14;i++){let x=-w*.45+(i*.831%1)*w*.9,y=1.18+(i*.357%1)*1.4;box(g,x,y,-d/2+.077,.17+.19*(i%3),.035+.025*(i%5),.008,i%2?c:rail)}
}
function bands(g,x,z,d,w,colors){
 for(let i=0;i<12;i++)box(g,x,.028,z-d/2+i*d/12,w,.021,d/12+.002,colors[i%colors.length])
 box(g,x-w/2+.05,.041,z,.045,.017,d,0xb49e83);box(g,x+w/2-.05,.041,z,.045,.017,d,0xb49e83);
}
const hallWallColor=0x52656b,hallLower=0x435358,hallTrim=0x887d68;
// The room builder had two unbroken walls. Open the actual opposing doorways.
hall.children[2].visible=false;hall.children[3].visible=false;
for(const side of [-1,1]){
 let x=side*1.825,inner=side*1.72;
 for(const z of [-2.47,2.52]){
  box(hall,x,1.50,z,.14,3,3.96,hallWallColor);
  box(hall,inner,.50,z,.075,.96,3.96,hallLower);
  box(hall,inner,1.02,z,.1,.055,3.96,0x92866f);
  box(hall,inner,2.81,z,.08,.09,3.96,0x766f61);
  for(let j=-1.7;j<1.8;j+=.52)box(hall,inner-side*.035,.51,z+j,.030,.84,.025,0x657572)
 }
 box(hall,x,2.70,0,.14,.60,1.20,hallWallColor);
 box(hall,x-side*.06,2.26,0,.14,.115,1.29,0x958570);
 for(let z of [-.61,.61]){
   box(hall,inner,1.14,z,.15,2.29,.12,0x6c5949);
   box(hall,inner-side*.085,1.15,z,.035,2.24,.038,0xa58866)
 }
 box(hall,x+side*.68,-.06,0,1.4,.12,1.35,0x3f443b);
 box(hall,x+side*1.34,1.5,0,.12,3,1.43,side<0?0x3e505e:0x796858);
 for(let z of [-.69,.69])box(hall,x+side*.66,1.50,z,1.40,3,.10,side<0?0x41545d:0x796656);
 // brass kickplate, peephole and inset jamb on the hinged slab
 let leaf=side<0?ed:bd;
 box(leaf,-side*.075,.20,.49,.025,.22,.86,0x8d795e);
 box(leaf,-side*.09,1.58,.50,.035,.04,.04,0xd4b16d);
 for(let z of [.22,.74])box(leaf,-side*.080,1.61,z,.019,.88,.028,0x8b745d);
 box(leaf,-side*.085,1.24,.49,.018,.026,.62,0x977c5b);
 box(leaf,-side*.085,.65,.49,.018,.026,.62,0x80684f);
 for(let z of [-1.55,1.72]){
   let gx=side*1.68;
   box(hall,gx,2.06,z,.12,.42,.19,0x524b3f);
   emissive(hall,gx-side*.085,2.09,z,.12,.28,.14,0xefcf93,.8);
   box(hall,gx-side*.10,1.895,z,.20,.055,.23,0x8b745c);
   point(hall,gx-side*.28,2.06,z,0xffbf74,5.8,3.3);
 }
}
for(let x of [-1.68,1.68])for(let z=-4.1;z<4.2;z+=.72)box(hall,x,.016,z,.23,.022,.66,0x394a4b);
bands(hall,0,0,8.15,.84,[0x4d5556,0x616560,0x52605f]);
for(let i=0;i<5;i++){
 const h=.13*(i+1),z=-3.45-i*.19;
 box(hall,0,h/2,z,1.27,h,.25,0x726758);
 box(hall,0,h+.012,z,1.31,.034,.28,0xb19c7f);
 box(hall,-.70,.50+h,z,.045,.96,.045,0x3b494a);
}
line(hall,[-.70,1.02,-3.39],[-.70,1.59,-4.30],.035,0x9b8159);
line(hall,[.70,.98,-3.39],[.70,1.54,-4.30],.032,0x857458);
box(hall,1.69,1.35,-2.36,.14,.7,1.04,0x625e51);
for(let j=0;j<3;j++)for(let i=0;i<4;i++){let z=-2.72+i*.22,y=1.12+j*.2;box(hall,1.59,y,z,.06,.16,.19,0x8d8170);box(hall,1.55,y+.02,z,.018,.018,.12,0x333b3f)}
card(hall,1.59,1.86,-2.36,.52,.21,tex(["RESIDENT MAIL"],"#706650","#ebe1c7","mail"),0,-Math.PI/2);
box(hall,-1.56,1.18,2.2,.08,.68,.38,0x914d3e);box(hall,-1.50,1.18,2.2,.04,.41,.21,0xddd3be);
for(let i=0;i<8;i++){let x=(i%2?1:-1)*1.57,z=-3.85+i*.89;box(hall,x,.13,z,.06,.024,.14,0x7f7666)}
// Evan's small apartment: patchwork painted walls, folded linen, practical lamp, real electronics and plumbing.
fadedWall(er,6.2,6.3,0x465964,0x485b61,0x9c8e79);
box(er,-1.76,.60,-1.62,2.15,.11,1.56,0x775d49);
box(er,-2.77,.96,-1.62,.13,.72,1.58,0x806e5b);
for(let z of [-2.33,-1.94,-1.55,-1.16])box(er,-2.69,1.01,z,.065,.58,.043,0xa58a6b);
for(let z of [-2.18,-1.89,-1.59,-1.3])box(er,-1.28,1.007,z,1.03,.025,.026,0x3d596d);
box(er,-1.15,.95,-1.16,.63,.08,.30,0x7d9296);
box(er,-2.64,.42,-.44,.54,.56,.48,0x65564a);
for(let y of [.31,.51]){box(er,-2.638,y,-.185,.46,.17,.033,0x84715c);box(er,-2.638,y,-.157,.14,.032,.04,0xc2a66f)}
cyl(er,-2.85,.99,-.48,.10,.09,0xa79b87);cyl(er,-2.85,1.15,-.48,.022,.29,0x84745e);
const shade=new T.Mesh(new T.CylinderGeometry(.12,.20,.24,8,1,true),new T.MeshStandardMaterial({color:0xc4b291,emissive:0xd2a969,emissiveIntensity:.45,side:T.DoubleSide,roughness:.95,flatShading:true}));shade.position.set(-2.85,1.39,-.48);er.add(shade);
const bedLamp=point(er,-2.77,1.40,-.42,0xffc17f,5.0,3.4);
for(let x of [-.20,.18,.58])box(er,x,.13,-2.95,.23,.18,.20,0x695b48);
box(er,1.65,.45,-1.31,1.21,.62,.08,0x7c6854);
for(let x of [1.36,1.94]){box(er,x,.48,-1.254,.52,.48,.033,0x665b50);box(er,x,.59,-1.207,.15,.025,.035,0xb6a18a)}
box(er,1.65,1.09,-1.607,1.11,.60,.024,0x1a252d);box(er,1.60,1.14,-1.587,.93,.025,.014,0x33444c).rotation.z=-.09;
for(let x of [1.08,2.26]){box(er,x,1.04,-1.66,.17,.31,.17,0x37474c);let cone=cyl(er,x,1.04,-1.56,.058,.022,0xa7ac9f,8);cone.rotation.x=Math.PI/2}
box(er,2.60,.12,-1.42,.37,.07,.13,0x8b8371);
for(let x of [2.48,2.60,2.72])box(er,x,.159,-1.42,.045,.009,.045,0x303b3d);
line(er,[2.60,.16,-1.43],[2.56,.38,-1.7],.014,0x222b30);line(er,[2.56,.38,-1.7],[2.32,.54,-1.68],.014,0x222b30);
box(er,2.79,1.63,-.73,.10,.60,.51,0x5d6667);box(er,2.72,1.78,-.73,.025,.09,.31,0x9d9c8e);
for(let z of [-.83,-.69,-.55])box(er,2.695,1.47,z,.025,.07,.025,0xa88166);
let breakerPlate=card(er,2.675,1.92,-.73,.36,.085,tex(["MAIN"],"#a29b8a","#263537","breaker"),0,-Math.PI/2);
for(let x of [1.34,2.85]){box(er,x,1.75,-2.85,.15,1.35,.18,0x7d7771);for(let i=0;i<3;i++)box(er,x+(i-1)*.105,1.75,-2.76,.075,1.31,.11,0xa09580)}
box(er,2.1,2.39,-2.80,1.74,.071,.08,0x514f43);
box(er,-.52,1.36,-2.98,.56,.78,.075,0x7b827a);
card(er,-.52,1.36,-2.927,.47,.68,tex(["INVENTORY","MONDAY"],"#c9c0ad","#4b534c","poster"));
box(er,2.63,.81,1.35,.86,1.58,.80,0x9a9d93);
box(er,2.63,1.02,1.77,.82,.92,.045,0xb1afa0);
box(er,2.63,.34,1.77,.82,.39,.046,0x93968d);
box(er,2.33,1.02,1.82,.045,.30,.055,0x6e7369);
box(er,2.13,.85,1.35,.62,.10,.68,0x83715c);
box(er,2.13,.44,1.35,.58,.77,.63,0x62584a);
for(let k=0;k<4;k++){let a=-.36+k*.17;box(er,2.10,.91,1.35+a,.22,.09,.10,k%2?0x929b8d:0x757b70)}
// Utility pipes beside the recording station.
line(er,[.03,.14,-2.89],[.03,2.81,-2.89],.033,0x79827b);
line(er,[.13,.14,-2.89],[.13,2.72,-2.89],.026,0xa0987f);
for(let y of [.28,.74,1.25,1.77,2.45])box(er,.08,y,-2.88,.23,.035,.07,0x77766b);
box(er,.76,.76,-2.40,.74,.06,.13,0x82684c);for(let x of [.17,1.34])box(er,x,.24,-2.40,.10,.10,.73,0x4f453e);
box(er,-.18,.24,.94,.44,.47,.39,0xa28666);box(er,-.18,.49,.94,.47,.035,.42,0x947c58);
box(er,.43,.19,.98,.56,.37,.53,0x8c7354);box(er,.43,.39,.98,.60,.035,.56,0xae9974);
for(let z of [.74,1.19])box(er,.43,.41,z,.065,.008,.40,0xc5b798);
const erWindowLight=point(er,2.05,2.1,-2.62,0x72a9d8,3.3,4.6);
// Mrs Bell: warm home, meaningful two cups, game, neatly kept everyday objects.
function kitchenArt(g){
 fadedWall(g,6.5,6.8,0x82765f,0x6a6e58,0xa39473);
 // patterned runner around dining corner.
 bands(g,0,-.25,2.92,2.55,[0x955e4c,0x986f53,0x81735e]);
 box(g,0,.037,1.05,2.55,.015,.11,0xb49c79);
 box(g,0,.037,-1.60,2.55,.015,.11,0xb49c79);
 for(let x of [-2.08,-1.28,-.48]){
   box(g,x,2.53,-3.12,.69,.66,.34,0x665e4e);
   box(g,x,2.53,-2.928,.63,.61,.045,0x938166);
   box(g,x+.21,2.40,-2.888,.04,.11,.04,0xc5ac78);
 }
 for(let x of [.8,1.45,2.1]){box(g,x,.62,-2.10,.53,.98,.023,0xa38a6b);box(g,x,.95,-2.075,.15,.025,.05,0xc1aa7b)}
 // tea kettle and kitchen fixtures.
 cyl(g,.84,1.43,-2.54,.16,.15,0x8d835f);
 let teaTop=cyl(g,.84,1.57,-2.54,.12,.10,0xc09e71);
 ring(g,.84,1.62,-2.49,.12,0x716c5d);
 line(g,[.95,1.47,-2.54],[1.18,1.58,-2.54],.045,0xbda67d);
 box(g,1.42,1.34,-2.52,.66,.025,.38,0x2d3e3f);
 line(g,[1.65,1.36,-2.79],[1.65,1.70,-2.79],.030,0x8b9b91);line(g,[1.65,1.70,-2.79],[1.65,1.70,-2.53],.030,0x8b9b91);
 for(let x of [1.95,2.17])cyl(g,x,1.43,-2.65,.08,.16,0x8f7855);
 for(let i=0;i<5;i++){box(g,2.56,1.43+i*.105,-2.60,.24,.065,.22,i%2?0x907a5f:0xaca082)}
 // muted window curtains, sun pool and pendant practical.
 for(let x of [-2.40,-.20])for(let j=0;j<3;j++)box(g,x+(j-1)*.085,1.79,-3.09,.073,1.30,.13,0xc2ad89);
 box(g,-1.31,2.39,-3.11,2.4,.045,.065,0x817a66);
 point(g,-1.28,2.08,-2.96,0xffd4a0,6.4,5.3);
 line(g,[.02,2.95,-.56],[.02,2.62,-.56],.025,0x686858);
 let lamp=new T.Mesh(new T.CylinderGeometry(.145,.29,.24,10,1,true),new T.MeshStandardMaterial({color:0xbda07a,emissive:0xa18a55,emissiveIntensity:.75,flatShading:true,side:T.DoubleSide}));lamp.position.set(.02,2.50,-.56);g.add(lamp);
 point(g,.02,2.36,-.56,0xffc78d,8.3,4);
 // carved chair-back slats, table rim, dishes and idle board-game pieces.
 for(let x of [-1.31,1.38])for(let z of [-.77,-.57,-.37])box(g,x,1.017,z,.055,.31,.054,0xa78b66);
 box(g,.05,.708,-.56,1.30,.072,1.03,0x806346);
 for(let x of [-.36,.46]){cyl(g,x,.821,-.57,.155,.028,0xc5b79b);let r=ring(g,x+.118,.88,-.57,.055,0xb9a88c);r.rotation.y=Math.PI/2}
 for(let i=0;i<5;i++)cyl(g,-.28+(i%3)*.085,.889,-.85+Math.floor(i/3)*.09,.025,.019,i%2?0xc0b499:0x484c43,8);
 // Recipe tin, folded tea towels, stool and wall shelf.
 box(g,2.66,.38,.92,.55,.10,.56,0x7b6850);for(let z of [.71,1.13])for(let x of [2.45,2.87])box(g,x,.19,z,.07,.36,.07,0x69563f);
 box(g,-2.60,1.17,1.34,.65,.09,.43,0x79644d);
 for(let x of [-2.78,-2.52])cyl(g,x,1.30,1.34,.085,.20,0x8f7658);
 box(g,-2.69,1.55,1.48,.52,.14,.18,0xb6a17d);
 box(g,2.24,.75,-.03,.31,.05,.35,0xb69372);box(g,2.24,.90,-.16,.31,.25,.08,0xa78969);
}
kitchenArt(br);kitchenArt(groups.memory);
for(let x of [-2.85,-2.34]){box(br,x,1.33,-2.69,.12,.12,.30,0x9b8264)}
// Silhouette-contact grounding: independent radial soft contact planes never baked into the actors.
const shCanvas=document.createElement("canvas");shCanvas.width=128;shCanvas.height=128;const shctx=shCanvas.getContext("2d"),sg=shctx.createRadialGradient(64,64,8,64,64,63);sg.addColorStop(0,"rgba(11,13,15,.73)");sg.addColorStop(.55,"rgba(16,17,20,.36)");sg.addColorStop(1,"rgba(16,17,20,0)");shctx.fillStyle=sg;shctx.fillRect(0,0,128,128);
const shtex=new T.CanvasTexture(shCanvas),contacts={};
for(let name of Object.keys(actors)){let q=new T.Mesh(new T.PlaneGeometry(.82,.66),new T.MeshBasicMaterial({map:shtex,transparent:true,depthWrite:false}));q.rotation.x=-Math.PI/2;sc.add(q);contacts[name]=q}
function contactShadows(){for(let [name,a] of Object.entries(actors)){let q=contacts[name];q.visible=a.root.visible;q.position.set(a.root.position.x,.017,a.root.position.z-.04);q.scale.setScalar(a.root.scale.x||1)}}


function pick(t,list){let a=0,b=list.length-1;while(a<b){let m=Math.floor((a+b+1)/2);if(list[m].start<=t)a=m;else b=m-1}return list[a]}
const clamp=T.MathUtils.clamp;
function close(n,wide=false,p=0){let a=actors[n],f=a.face.getWorldPosition(V(0,0,0)),front=V(Math.sin(a.root.rotation.y),0,Math.cos(a.root.rotation.y)),side=V(front.z,0,-front.x),target=wide?V(a.root.position.x,1.08,a.root.position.z):f.clone().add(V(0,-.1,0));return {target,pos:target.clone().add(front.multiplyScalar(wide?2.0:1.20)).add(side.multiplyScalar(.29+.18*p)).add(V(0,wide?.45:.13,0))}}
function focus(point,dist,top=false){return {target:point.clone(),pos:point.clone().add(top?V(.10,dist,.12):V(.05,.08,dist))}}
const quotedIndex=new Set();if(Array.isArray(tl.speakers)){for(const sp of tl.speakers)if(sp.is_quote)for(let i=sp.first;i<sp.last;i++)quotedIndex.add(i)}
function quoteWords(s){if(quotedIndex.size){const out=[];for(let i=s.first;i<s.last;i++)if(quotedIndex.has(i))out.push(tl.words[i]);return out}let active=false;return tl.words.slice(s.first,s.last).filter(w=>{if(w.text.includes("“"))active=true;let yes=active;if(w.text.includes("”"))active=false;return yes})}

/* Intentional coverage. Named camera recipes are mapped one-to-one where the story requires distinct images.
   No changes to narration, timestamps or shot IDs. Each recipe has a motivated perspective. */
const recipes=[
 "threshold-establish","power-oblique","fuse-insert","knuckle-macro","open-reverse","bell-coat","bell-request","dark-interior","evan-reverse","look-past","good-profile","leave-track","evan-doubt","move-establish","apartment-details","arrival-stairs","alone-reaction","alone-answer","box-grip","bins-direction","wake-bed","night-request","leave-door","clock-first","stereo-question","empty-doors","manager-stair","manager-listener","manager-medium","manager-eyeline","manager-glance","manager-secret","manager-depart","mat-overhead","wave-two-shot","mat-door-close","record-pipes","knock-distant","wait-over-shoulder","plea-face","silent-phone","wait-breath","knock-pressure","hello-profile","evan-listener","are-you-there","frightened-face","door-wide-reveal","relief-breathe","apology-medium","listening-three-quarter","recorded-fridge","memo-evidence","evan-realizes","approach-track","day-knock","kitchen-establish","two-cups-game","photo-shelf","photo-detail","pointing-medium","number-12-reaction","bell-nod","son-reveal","memory-lunch-wide","memory-soup-detail","phone-handoff","phone-read","memory-empty-floor","memory-different-angle","empty-fallout","evan-stunned","confession-close","confession-ots","music-question","eyes-in-warm-light","confession-hands","alive-reverse","earlier-night-two-shot","earlier-relief","cups-in-silence","sorry-close","quiet-two-shot","boundary-medium","listener-reverse","agreement-wide","morning-hope","wake-profile","clock-last","no-knock-fixed","closing-door-track","bread-arrival","soup-insert","final-grateful-wide"
];
function faceView(name,dist=1.3,offset=.28,lift=.12,p=0){const a=actors[name];const f=a.face.getWorldPosition(V(0,0,0)),front=V(Math.sin(a.root.rotation.y),0,Math.cos(a.root.rotation.y)),side=V(front.z,0,-front.x);let target=f.clone().add(V(0,-.13,0)),pos=target.clone().add(front.multiplyScalar(dist)).add(side.multiplyScalar(offset+.12*(p-.5))).add(V(0,lift,0));if(shot.world==="hall"){pos.x=clamp(pos.x,-1.57,1.57);pos.z=clamp(pos.z,-3.2,3.2)}return{target,pos,recipe:"face"}}
function staticView(tx,ty,tz,cx,cy,cz,p=0,dx=0,dz=0){return{target:V(tx,ty,tz),pos:V(cx+dx*p,cy,cz+dz*p)}}
function tableTwo(p,side=1,camY=1.77){return staticView(.02,1.02,-.54,.14*side,camY,side>0?2.20:-1.92,p,.18*side,-.19*side)}
function tableOts(who,p,side=1){let other=who==="bell"?"evan":"bell";const a=actors[who],f=a.face.getWorldPosition(V(0,0,0));return{target:f.clone().add(V(0,-.07,0)),pos:V(other==="evan"?-.79:.89,1.42,-.57+side*.76+.13*p)}}
function stageArtShot(n,view,p,u){
 const e=actors.evan,b=actors.bell,m=actors.manager;let F=(name,dist,off,lift)=>faceView(name,dist,off,lift,p),S=(tx,ty,tz,cx,cy,cz,dx=.0,dz=.0)=>staticView(tx,ty,tz,cx,cy,cz,p,dx,dz),out=view;
 switch(n){
 case 1:out=S(-.66,1.26,.05,1.05,1.78,2.85,-.3,-.22);break;
 case 2:out=S(1.46,1.38,-1.26,.0,1.67,.15,.27,-.11);break;
 case 3:out=S(2.69,1.64,-.74,2.50,1.81,-.16,.06,0);break;
 case 4:out=S(-1.47,1.32,.02,-.65,1.45,.69,.02,-.08);break;
 case 5:out=S(-.99,1.18,.02,.27,1.52,1.42,.24,-.1);break;
 case 6:out=S(.42,1.0,.04,-.25,1.4,1.83,-.16,-.1);break;
 case 7:out=F("bell",.96,.68,.12);break;
 case 8:out=S(.6,.89,-1.3,-1.62,1.80,2.32,.23,-.35);break;
 case 9:out=F("evan",1.0,-.39,.08);break;
 case 10:out=S(.05,1.26,-.01,-.25,1.74,2.25,.22,-.33);b.pose(tNow,{gaze:.24*Math.sin(u*Math.PI),nod:-.06+.09*p});break;
 case 11:out=F("bell",.92,-.40,.1);break;
 case 12:out=S(.65,1.19,.14,-.67,1.72,1.96,-.1,-.28);break;
 case 13:out=F("evan",1.48,-.65,.25);break;
 case 14:out=S(.06,1.00,.18,2.13,1.92,2.72,-.28,-.23);break;
 case 15:out=S(-1.8,1.06,-.9,1.42,1.6,1.82,-.4,-.19);break;
 case 16:{
  const z=-2.27+1.93*p;person("evan",-.47,z,.04,{walk:1.93*p});person("bell",.25,z-.14,.12,{walk:1.9*p});
  movingBox.position.set(-.21,.84,z+.32);movingBox.rotation.y=0;movingBox.visible=true;
  e.pose(tNow,{walk:1.93*p,targets:[V(-.43,.91,z+.30),V(-.13,.90,z+.30)]});
  b.pose(tNow,{walk:1.9*p,targets:[V(.06,.88,z+.27),undefined]});
  out=S(-.02,1.04,z,.1,1.35,2.30,.07,-.35);break}
 case 17:out=F("bell",.96,-.73,.15);break;
 case 18:out=F("evan",1.24,.47,.12);break;
 case 19:{
  person("bell",.19,.06,-Math.PI/2,{});const target=movingBox.position.clone().add(V(.20,.11,0));
  b.pose(tNow,{targets:[target,undefined],gaze:.07,nod:.04});
  out=S(-.04,1.15,.04,-.08,1.72,1.37,.15,-.1);break}
 case 20:out=S(1.08,1.34,-1.27,.1,1.62,2.62,.2,-.15);break;
 case 21:out=S(-1.52,1.04,-.68,.04,1.36,.89,-.17,-.13);break;
 case 22:out=F("bell",1.43,-.61,.18);break;
 case 23:out=S(.70,1.14,.24,-.31,1.29,1.8,-.19,-.08);break;
 case 24:out=S(-2.65,1.04,-.35,-2.38,1.15,.39,-.08,-.15);break;
 case 25:out=S(-.22,1.35,.08,.08,1.75,1.72,.12,-.14);break;
 case 26:out=S(-1.20,1.18,.12,.07,1.67,-2.73,-.12,.18);break;
 case 27:out=S(.06,1.18,-.30,.08,1.82,-2.50,.12,.28);break;
 case 28:out=F("manager",1.11,-.45,.13);break;
 case 29:out=F("manager",1.41,.42,.20);break;
 case 30:out=F("evan",1.04,-.47,.15);break;
 case 31:m.pose(tNow,{gaze:.42*p,nod:.035});out=S(.71,1.48,-.28,-.18,1.72,1.63,.11,-.11);break;
 case 32:out=F("manager",.94,-.20,.07);break;
 case 33:person("manager",.48,-.75-1.0*p,Math.PI,{walk:p});out=S(-.06,1.20,-.62,.08,1.69,2.22,.10,-.14);break;
 case 34:out=S(1.24,.04,-.03,.76,1.42,.68,-.12,-.16);break;
 case 35:out=S(.05,1.16,.04,-.16,1.70,2.15,.12,-.22);break;
 case 36:bd.rotation.y=1.10*p;hallMat.position.x=1.24+.42*p;out=S(1.33,.35,-.04,.3,.98,1.21,.23,-.10);break;
 case 37:out=S(.39,1.17,-2.57,-.25,1.68,-.60,.12,-.24);break;
 case 38:out=S(-1.09,1.09,.04,.14,1.78,2.94,-.08,-.45);break;
 case 39:out=F("evan",1.38,-.67,.23);break;
 case 40:out=F("bell",1.06,.40,.10);break;
 case 41:out=S(.75,1.01,-2.36,.47,1.67,-1.69,0,0);break;
 case 42:out=F("evan",1.10,.66,.08);break;
 case 43:out=S(-1.46,1.33,.02,-.74,1.62,-.53,.03,.02);break;
 case 44:case 46:case 47:{
  person("bell",-.98,.04,n===44?-.75:n===46?-.95:-.38,{words:quoteWords(shot),gaze:.32*Math.sin(p*Math.PI),nod:n===47?.15:.08});
  out=F("bell",n===44?1.03:n===46?1.18:.83,n===44?-.41:n===46?.49:.16,n===47?.15:.10);break}
 case 45:out=F("evan",.94,-.18,.07);break;
 case 48:out=S(-.35,1.22,.05,.18,1.83,-2.05,.14,.18);break;
 case 49:b.pose(tNow,{nod:.10-.15*p,gaze:.04});out=F("bell",.98,.23,.15);break;
 case 50:out=S(.12,1.31,.03,-.07,1.61,1.74,.22,-.12);break;
 case 51:out=S(.61,1.19,-1.88,1.79,1.72,-.37,-.29,-.20);break;
 case 52:out=S(2.58,.92,1.35,.94,1.4,2.66,.15,-.25);break;
 case 53:out=S(.76,1.01,-2.36,.67,1.86,-2.04,.10,-.10);break;
 case 54:out=F("evan",1.06,.49,.11);break;
 case 55:person("evan",-.62+1.18*p,.31,Math.PI/2,{walk:1.18*p});out=S(.05,1.17,.30,.10,1.73,2.86,.18,-.22);break;
 case 56:out=S(1.39,1.32,.07,.46,1.66,-.65,.10,.12);break;
 case 57:out=S(.05,1.04,-.59,-1.92,1.96,2.53,.28,-.30);break;
 case 58:out=S(.03,.88,-.65,-.12,2.13,.06,.08,-.1);break;
 case 59:out=S(-2.49,1.56,-2.75,-1.13,1.77,-.53,-.13,-.30);break;
 case 60:out=S(-2.53,1.67,-2.744,-2.56,1.75,-1.86,.06,-.09);break;
 case 61:{
 let tar=e.root.localToWorld(V(.27,1.02,.30));e.pose(tNow,{sit:true,height:.54,targets:[undefined,tar],gaze:-.30});
 out=S(-.86,1.16,-.55,-.38,1.64,1.21,.13,-.11);break}
 case 62:out=F("evan",1.13,.34,.12);break;
 case 63:out=F("bell",1.22,-.47,.17);break;
 case 64:out=F("bell",.91,.12,.09);break;
 case 65:out=S(.0,1.0,-.56,-.28,1.77,-2.20,.14,.19);break;
 case 66:{const o=actors.oliver;o.pose(tNow,{sit:true,height:.54,nod:.12*p,targets:[undefined,V(-.36,.97,-.57)]});out=S(.01,.89,-.40,-.34,1.78,.37,.12,-.10);break}
 case 67:{let a=b.arms[1].hand.getWorldPosition(V(0,0,0));out=S(.38,1.03,-.44,-.15,1.54,1.0,.13,-.14);break}
 case 68:out=S(.04,.875,-.39,.05,1.47,-.27,.04,-.05);break;
 case 69:out=S(-1.60,.59,-.98,1.18,1.24,1.89,-.27,-.22);break;
 case 70:out=S(.74,.91,-2.36,1.36,1.61,.22,-.16,-.32);break;
 case 71:out=S(-2.17,.83,-1.62,.18,.82,-.49,-.13,.04);break;
 case 72:out=F("evan",1.04,-.45,.13);break;
 case 73:out=F("bell",.98,.34,.07);break;
 case 74:out=tableOts("bell",p,-1);break;
 case 75:out=F("evan",1.1,.20,.12);break;
 case 76:out=F("bell",.69,-.24,.075);break;
 case 77:{let tar=V(.46,.97,-.57);b.pose(tNow,{sit:true,height:.54,targets:[tar,undefined],words:quoteWords(shot),gaze:-.08,nod:.10*p});out=S(.56,1.03,-.56,.02,1.58,.39,-.12,-.07);break}
 case 78:out=tableOts("bell",p,1);break;
 case 79:out=S(-.05,1.23,.05,.13,1.82,-2.25,-.15,.2);break;
 case 80:out=F("bell",.94,-.34,.13);break;
 case 81:out=S(.05,.89,-.57,.65,1.89,.08,-.16,-.09);break;
 case 82:out=F("evan",1.00,-.34,.10);break;
 case 83:out=tableTwo(p,-1,1.63);break;
 case 84:out=F("evan",1.48,.52,.30);break;
 case 85:out=tableOts("bell",p,1);break;
 case 86:out=tableTwo(p,1,1.83);break;
 case 87:out=S(-.02,1.06,-.58,2.43,1.88,1.77,-.15,-.14);break;
 case 88:out=S(-1.62,1.04,-.73,.23,1.39,-.03,-.10,.08);break;
 case 89:out=S(-2.65,1.04,-.343,-2.71,1.18,.31,.09,-.08);break;
 case 90:out=S(0,1.17,0,.05,1.65,3.05,0,0);break;
 case 91:out=S(1.14,1.14,.02,.26,1.55,1.98,.20,-.22);break;
 case 92:out=S(.38,1.03,.22,-.12,1.52,2.17,.12,-.20);break;
 case 93:out=S(.03,.91,-.31,-.36,1.57,.57,.09,-.11);break;
 case 94:out=tableTwo(p,1,1.58);break;
 }
 return {...out,recipe:recipes[n-1]||"fallback"}
}


function captionGeometry(text){ctx.font="bold 19px 'DejaVu Sans', Arial, sans-serif";let lines=[],line="";for(let w of text.split(" ")){let nx=(line?line+" ":"")+w;if(ctx.measureText(nx).width>555&&line){lines.push(line);line=w}else line=nx}if(line)lines.push(line);let widest=Math.max(...lines.map(l=>ctx.measureText(l).width)),pw=Math.min(602,Math.max(150,widest+36)),ph=lines.length*23+12,px=(W-pw)/2,py=H-14-ph;return{lines,widest,pw,ph,px,py}}
const storyActing=createStoryActing({groups,actors,props:{ed,bd,photo,missedBody,missedCard,memo,clockCard,clock16,clock17,fuse,movingBox,breadBox,hallMat,food},box,tex,card,person,quoteWords});
let showCaptions=true;
function seek(time){tNow=clamp(time,0,tl.duration-.00001);shot=pick(tNow,tl.shots);let u=(tNow-shot.start)/(shot.end-shot.start),p=(1-Math.cos(Math.PI*u))/2,s=shot.first,n=Number(shot.id.slice(1)),act=shot.act,world=shot.world,day=shot.day;
hide();hallMat.position.x=1.24;groups[world].visible=true;sc.background.set(day?0x4f493f:0x182734);sc.fog.color.copy(sc.background);hemi.intensity=day?1.35:.80;key.intensity=day?1.8:1.05;key.color.set(day?0xffd4a7:0xb5d3ed);rim.intensity=day?.90:1.35;bedLamp.intensity=day?.35:4.8;erWindowLight.intensity=day?4.1:3.2;if(world==="memory"){hemi.intensity=1.1;key.color.set(0xf5ca95)}ed.rotation.y=bd.rotation.y=0;clockCard.material.map=clock17;fuse.rotation.x=0;hallMat.visible=s>=338&&s<384;photo.visible=s>=601;missedBody.visible=missedCard.visible=act==="phone";food.bread.visible=food.soup.visible=s>=974;movingBox.visible=breadBox.visible=false;let view,insert=false;
if(world==="hall"){
let mgr=["manager","talkManager","talkEvanManager"].includes(act),atBell=["evanKnock","approach","bread"].includes(act),knock=act==="knock";
if(["open","bell","talkBell","talkEvan","leave","box"].includes(act))ed.rotation.y=-1.10*(act==="open"?p:1);
if(act==="bread")bd.rotation.y=1.15*p;
if(act!=="empty"){
let x=atBell?.63:-.68,z=act==="approach"?1.25-.75*p:act==="bread"?1-.56*p:.10;
let e=person("evan",x,z,Math.PI/2,{walk:["approach","bread"].includes(act)?.75*p:0,gaze:.13*Math.sin(tNow),nod:.05*Math.sin(tNow)});
if(mgr){let m=person("manager",.65,-.67,-1.0,{gaze:.11*Math.sin(tNow)});if(act==="talkManager")m.pose(tNow,{words:quoteWords(shot),nod:.12*Math.sin(tNow*2)});if(act==="talkEvanManager")e.pose(tNow,{words:quoteWords(shot),nod:.09*Math.sin(tNow*2)});view=n%3===0?close("manager",false,p):n%3===1?close("evan",false,p):{target:V(0,1.15,-.2),pos:V(.10,1.75,2.40-.20*p)}}
else if(!["wait","think","approach","evanKnock","mat"].includes(act)){
let b=person("bell",knock?-1.08:act==="leave"?.65+.25*p:act==="bread"?1.1:.55,act==="leave"?.08+.36*p:.04,act==="leave"?Math.PI/2:-Math.PI/2,{walk:act==="leave"?.42*p:0,gaze:.08*Math.sin(tNow),nod:.08*Math.sin(tNow*1.4)});
if(knock){e.root.visible=false;const tar=b.root.localToWorld(V(.20,1.30,.42+.11*Math.pow(Math.sin(tNow*10),2)));b.pose(tNow,{targets:[undefined,tar],words:quoteWords(shot)});view={target:V(-1.33,1.25,.04),pos:V(.22,1.55,.82-.17*p)}}
if(act==="bell"||act==="talkBell"){b.pose(tNow,{words:quoteWords(shot),nod:.10*Math.sin(tNow*2)});view=close("bell",false,p)}
if(act==="talkEvan"){e.pose(tNow,{words:quoteWords(shot),nod:.08*Math.sin(tNow*2)});view=close("evan",false,p)}
if(act==="open")view={target:V(-.62,1.17,.07),pos:V(.20,1.82,2.25-.15*p)}
if(act==="wave"){let target=b.root.localToWorld(V(.22,1.4,.24+.07*Math.sin(tNow*6)));b.pose(tNow,{targets:[undefined,target]});view=close("bell",false,p)}
if(act==="leave")view={target:V(.65,1.1,.10+.3*p),pos:V(-.35,1.60,2.08)}
if(["box","bread"].includes(act)){let item=act==="bread"?breadBox:movingBox;item.visible=true;const a=e.root.localToWorld(V(-.20,.87,.32)),z=e.root.localToWorld(V(.20,.87,.32));item.position.copy(e.root.localToWorld(V(0,.85,.37)));item.rotation.y=e.root.rotation.y; e.pose(tNow,{targets:[a,z]});view={target:V(0,1.10,.04),pos:V(0,1.65,2.58-.13*p)}}
}
if(act==="evanKnock"){let tar=e.root.localToWorld(V(.21,1.3,.50+.04*Math.sin(tNow*10)));e.pose(tNow,{targets:[undefined,tar]});view={target:V(1.10,1.27,.06),pos:V(-.26,1.6,.87)}}
if(act==="mat"){view={target:V(1.24,.035,-.03),pos:V(.30,1.5,.73)};insert=true}
if(["approach","wait","think"].includes(act))view=close("evan",n%2===0,p);
}else{bd.rotation.y=s>=945?.60*(1-p):0;view={target:V(0,1.15,-.13),pos:V(0,1.65,3.05+.12*p)}}
view??={target:V(0,1.15,0),pos:V(0,1.8,3.0-.18*p)}
}
if(world==="evan"){
if(!["dark","memoryEmpty","clock"].includes(act)){
let x=act==="power"?2.29:["record","listen"].includes(act)?.64:act==="sleep"?-1.65:act==="move"?-1+.95*p:-.61,z=act==="power"?-.73:["record","listen"].includes(act)?-1.75:act==="sleep"?-.73:.25;
let a=person("evan",x,z,act==="power"?Math.PI/2:["record","listen"].includes(act)?Math.PI:0,{walk:act==="move"?.95*p:0,sit:act==="sleep",height:act==="sleep"?.68:.88,bend:act==="sleep"?.13:0});
if(act==="power"){a.pose(tNow,{targets:[undefined,V(2.73,1.63,-.73)]});fuse.rotation.x=-.75*p;view={target:V(2.60,1.43,-.73),pos:V(.95,1.70,.30)}}
if(["record","listen"].includes(act)){a.pose(tNow,{targets:[undefined,V(.77,1.02,-2.28)],bend:.09});view=focus(memo.position,1.0,true);insert=true}
if(act==="sleep")view={target:V(-1.3,1.0,-.81),pos:V(.7,1.65,1.0-.13*p)};
view??=close("evan",n%4===0,p);
}else{view=act==="clock"?focus(clk.position,.61):{target:V(.4,1.0,-1.1),pos:V(0,1.5,2.1-.25*p)};insert=act==="clock";clockCard.material.map=s>=931&&p<.4?clock16:clock17;if(act==="dark"){key.intensity=.15;hemi.intensity=.27;rim.intensity=.55;bedLamp.intensity=0;erWindowLight.intensity=.9}}
}
if(world==="bell"||world==="memory"){
let left=world==="memory"?"oliver":"evan";person(left,-1.07,-.57,Math.PI/2,{sit:true,height:.54,gaze:.1*Math.sin(tNow*.7)});person("bell",1.14,-.57,-Math.PI/2,{sit:true,height:.54,gaze:.12*Math.sin(tNow*.7+2)});
if(["talkEvan","talkBell"].includes(act)){let who=act==="talkBell"?"bell":left,a=actors[who],tar=a.root.localToWorld(V(.22,1.02,.22+.07*Math.sin(tNow*2)));a.pose(tNow,{sit:true,height:.54,words:quoteWords(shot),targets:[undefined,tar],nod:.08*Math.sin(tNow*2)});view=close(who,false,p)}
if(act==="photo"){view=focus(photo.position,.82);insert=true}
if(act==="phone"){view=focus(missedCard.position,.59,true);insert=true}
if(act==="cups"){view={target:V(.05,.91,-.56),pos:V(.1,2.05,.5)};insert=true}
if(act==="soup")view={target:V(.03,.87,-.50),pos:V(.38,1.70,1.10-.16*p)};
view??=n%3===1?close(left,false,p):n%3===2?close("bell",false,p):{target:V(0,1.05,-.55),pos:V(.2,1.65,2.28-.14*p)}
}
view=stageArtShot(n,view,p,u);view=storyActing.apply(n,u,p,view,tNow,shot);contactShadows();cam.fov=[4,11,32,44,45,47,49,60,64,68,76,89].includes(n)?43:[1,14,16,26,27,57,65,83,86,87,90,94].includes(n)?49:46;cam.updateProjectionMatrix();cameraMotion=applyHandheld(cam,view.pos,view.target,tNow,[3,5,12,24,32,37,51,53,60,64,68,69,70,71,76,89].includes(n)?.32:[4,38,43,45,47,49].includes(n)?.68:.9);ren.render(sc,cam);ctx.drawImage(ren.domElement,0,0,W,H);
function facetPanel(x,y,w,h,cut,fill){ctx.beginPath();ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+cut);ctx.lineTo(x+w,y+h-cut);ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
ctx.font="bold 10px 'DejaVu Sans', Arial, sans-serif";const headerText="UNWRITTEN STORIES  ·  02  |  SYNCED AUDIO",headerWidth=Math.min(W-142,Math.max(219,Math.ceil(ctx.measureText(headerText).width)+27));facetPanel(12,10,headerWidth,22,5,"rgba(15,23,29,.80)");ctx.fillStyle="#b69b68";ctx.beginPath();ctx.moveTo(12,15);ctx.lineTo(17,10);ctx.lineTo(21,10);ctx.lineTo(21,32);ctx.lineTo(12,27);ctx.fill();ctx.font="bold 10px 'DejaVu Sans', Arial, sans-serif";ctx.fillStyle="#f0e3c9";ctx.textAlign="left";ctx.fillText(headerText,25,24);ctx.textAlign="right";facetPanel(W-120,10,108,22,5,"rgba(15,23,29,.76)");ctx.fillStyle="#c8b999";ctx.fillText(shot.id+" · "+Math.round(tl.measured_wpm||170)+" WPM",W-18,24);
if(showCaptions){let c=pick(tNow,tl.captions),{lines,pw,ph,px,py}=captionGeometry(c.text);
facetPanel(px,py,pw,ph,8,"rgba(13,21,27,.90)");ctx.fillStyle="rgba(166,136,86,.85)";ctx.beginPath();ctx.moveTo(px+8,py);ctx.lineTo(px+pw-8,py);ctx.lineTo(px+pw-10,py+2);ctx.lineTo(px+10,py+2);ctx.fill();ctx.fillStyle="#fff1d6";ctx.textAlign="center";lines.forEach((l,i)=>ctx.fillText(l,W/2,py+19+i*23))}
return{shot:shot.id,stage:world,act,insert,t:tNow,recipe:view.recipe}}
window.episode={duration:tl.duration,shotCount:tl.shots.length,actingProbe(t){const marker=seek(t);return {...marker,...storyActing.audit()}},actingShots:PROBE_SHOTS,cameraProbe(t){const marker=seek(t);return {...marker,...cameraMotion}},captionAudit(){return tl.captions.map(c=>({...captionGeometry(c.text),start:c.start,end:c.end}))},headerAudit(){ctx.font="bold 10px 'DejaVu Sans', Arial, sans-serif";const textWidth=ctx.measureText("UNWRITTEN STORIES  ·  02  |  SYNCED AUDIO").width,panelWidth=Math.min(W-142,Math.max(219,Math.ceil(textWidth)+27));return{textWidth,panelWidth,panelEnd:12+panelWidth,textEnd:25+textWidth}},seek,frames(ts){return ts.map(t=>{seek(t);return screen.toDataURL("image/jpeg",.90).split(",")[1]})},sample(t){return{...seek(t),jpg:screen.toDataURL("image/jpeg",.93).split(",")[1]}}};
const audio=document.querySelector("#audio"),mute=document.querySelector("#mute"),fmt=s=>{const sec=Math.max(0,Math.floor(s));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")};
let playing=false,last=performance.now();const play=document.querySelector("#play"),slider=document.querySelector("#seek"),timeLabel=document.querySelector("#time");slider.max=String(tl.duration);function sync(){slider.value=tNow;timeLabel.textContent=fmt(tNow)+" / "+fmt(tl.duration)}function loop(now){if(playing){const next=(audio&&!audio.paused&&!audio.ended)?audio.currentTime:tNow+Math.min(.13,(now-last)/1000);seek(next);sync();if(tNow>=tl.duration-.01||(audio&&audio.ended)){playing=false;if(audio)audio.pause();play.textContent="Play"}}last=now;requestAnimationFrame(loop)}play.onclick=()=>{if(tNow>=tl.duration-.01){seek(0);if(audio)audio.currentTime=0}playing=!playing;if(audio){if(playing){if(Math.abs(audio.currentTime-tNow)>.05)audio.currentTime=tNow;audio.play().catch(()=>{})}else audio.pause()}play.textContent=playing?"Pause":"Play"};slider.oninput=()=>{playing=false;if(audio){audio.pause();audio.currentTime=Number(slider.value)}play.textContent="Play";seek(Number(slider.value));sync()};document.querySelector("#captions").onchange=e=>{showCaptions=e.target.checked;seek(tNow)};if(mute)mute.onchange=e=>{if(audio)audio.muted=e.target.checked};if(new URLSearchParams(location.search).has("render"))document.body.classList.add("render");seek(0);sync();requestAnimationFrame(loop);
