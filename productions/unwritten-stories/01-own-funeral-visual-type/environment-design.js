import * as T from "three";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mat=(c)=>new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.84});
const materials=new Map();
function M(c){if(!materials.has(c))materials.set(c,mat(c));return materials.get(c);}
function b(g,x,y,z,w,h,d,c){const o=new T.Mesh(new T.BoxGeometry(w,h,d),M(c));o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o;}
function cyl(g,x,y,z,r,h,c,n=9,r2=r){let o=new T.Mesh(new T.CylinderGeometry(r,r2,h,n),M(c));o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o;}
function ico(g,x,y,z,r,c,n=0){let o=new T.Mesh(new T.IcosahedronGeometry(r,n),M(c));o.position.set(x,y,z);g.add(o);return o;}
function line(g,a,z,w,h,c){return b(g,a[0],a[1],a[2],w,h,z,c);}
function fabric(g,x,y,z,w,h,c,folds=9){for(let i=0;i<folds;i++){let o=b(g,x-w/2+(i+.5)*w/folds,y,z+.045*(i%2),w/folds+.017,h,.075,i%2?c:Math.max(0,c-0x0a0908));o.receiveShadow=true;}}
function sconce(g,x,y,z,metal=0x735b40,glow=0xe4bd84,intensity=12){b(g,x,y-.1,z,.22,.32,.07,metal);cyl(g,x,y,z+.15,.15,.06,metal);let shade=new T.Mesh(new T.CylinderGeometry(.13,.2,.21,6),new T.MeshStandardMaterial({color:glow,emissive:glow,emissiveIntensity:.29,roughness:.9,flatShading:true}));shade.position.set(x,y+.14,z+.15);g.add(shade);let l=new T.PointLight(glow,intensity,4,2);l.position.set(x,y+.03,z+.31);g.add(l);return l;}
function pendant(g,x,y,z,w=.9,color=0xffd4a0,strength=18){b(g,x,y+.27,z,.035,.54,.035,0x45413b);b(g,x,y,z,w,.085,.21,0x4f4940);let panel=new T.Mesh(new T.BoxGeometry(w-.06,.04,.16),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.7,roughness:.8}));panel.position.set(x,y-.058,z);g.add(panel);let l=new T.PointLight(color,strength,6,2);l.position.set(x,y-.2,z);g.add(l);return l;}
function trim(g,w,d,c,base=0x3e3834){b(g,0,.15,-d/2+.13,w,.23,.07,base);b(g,0,1.1,-d/2+.13,w,.075,.07,c);b(g,0,3.04,-d/2+.13,w,.13,.12,c);for(let x of [-w/2+.12,w/2-.12]){b(g,x,.16,-.35,.08,.22,d,base);b(g,x,1.1,-.35,.08,.075,d,c);b(g,x,3.04,-.35,.12,.13,d,c);}}
function panelling(g,w,d,count,color=0x4b4138){const z=-d/2+.145;for(let i=0;i<count;i++){let x=-w/2+(i+.5)*w/count, pw=w/count-.16;b(g,x,.61,z,pw,.78,.06,color);b(g,x,.23,z+.04,pw,.04,.045,0x6c5948);b(g,x,1.0,z+.04,pw,.04,.045,0x6c5948);for(let dx of [-1,1])b(g,x+dx*(pw/2-.04),.62,z+.04,.05,.74,.055,0x6c5948);}}
function floor(g,w,d,kind,palette,z0=-.3){const rows=kind==="wood"?Math.ceil(d/.43):Math.ceil(d/.92); const cols=kind==="wood"?Math.ceil(w/1.65):Math.ceil(w/.92);
for(let iz=0;iz<rows;iz++)for(let ix=0;ix<cols;ix++){let ww=w/cols,dd=d/rows;let x=-w/2+(ix+.5)*ww,z=z0-d/2+(iz+.5)*dd;let pi=Math.abs((ix*11+iz*7+ix*iz*3)%palette.length);b(g,x,.014,z,ww-.012,.028,dd-.012,palette[pi]);}}
function arch(g,x,y,z,w,h,c){const shape=new T.Shape(),r=w/2;shape.moveTo(-r,0);shape.lineTo(-r,h-r);shape.absarc(0,h-r,r,Math.PI,0,true);shape.lineTo(r,0);shape.lineTo(-r,0);const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:false,curveSegments:8}),M(c));m.position.set(x,y,z);g.add(m);return m;}
function plant(g,x,y,z,c=0x52675d,base=0x5e4d3d,r=.25){cyl(g,x,y+.17,z,r,.34,base,8,r*.72);for(let i=0;i<10;i++){let a=i*2.4;let leaf=ico(g,x+.2*Math.cos(a),y+.41+.03*i,z+.2*Math.sin(a),.15,c-(i%3)*0x030503);leaf.scale.set(1,.6,1.2);leaf.rotation.z=.55*Math.sin(a);}}
function wreath(g,x,y,z){for(let i=0;i<18;i++){let a=i*Math.PI/9;ico(g,x+Math.cos(a)*.28,y+Math.sin(a)*.28,z,.08,i%3?0x657660:0xd0bf9e);}}
function shelfRow(g,x,y,z,n){for(let i=0;i<n;i++){let h=.23+(i%3)*.055;b(g,x+i*.12,y+h/2,z,.095,h,.21,[0x77795d,0x536269,0x8b614c,0x928477][i%4]);b(g,x+i*.12,y+h*.77,z+.112,.075,.023,.015,0xc3b39b);}}
function horizontalLamp(g,x,y,z){cyl(g,x,y+.04,z,.13,.08,0x5f4c38);cyl(g,x,y+.2,z,.021,.27,0x8d7853);let shade=new T.Mesh(new T.CylinderGeometry(.11,.22,.22,8),new T.MeshStandardMaterial({color:0xc3ad80,emissive:0xd9a767,emissiveIntensity:.25,flatShading:true,roughness:.8}));shade.position.set(x,y+.39,z);g.add(shade);let l=new T.PointLight(0xffd4a0,8,3,2);l.position.set(x,y+.29,z);g.add(l);}
function photoFrame(g,x,y,z,w=.48,h=.58,c=0x6d5b46){b(g,x,y,z,w,h,.045,c);b(g,x,y,z+.03,w-.06,h-.06,.023,0xa59a81);b(g,x,y,z+.05,(w-.06)*.8,(h-.06)*.68,.01,0x46565a);}
function curtain(g,x,y,z,w,h,c){fabric(g,x,y,z,w,h,c);cyl(g,x,y+h/2+.08,z,.027,w+.15,0x6d5843).rotation.z=Math.PI/2;}
function contactTexture(){const c=document.createElement("canvas");c.width=c.height=64;let t=c.getContext("2d"),d=t.createRadialGradient(32,32,3,32,32,32);d.addColorStop(0,"rgba(8,13,18,.58)");d.addColorStop(.54,"rgba(8,13,18,.26)");d.addColorStop(1,"rgba(8,13,18,0)");t.fillStyle=d;t.fillRect(0,0,64,64);return new T.CanvasTexture(c);}
export function enrichEnvironment(groups,actors,scene){
 const [e,h,c,o,g,k,p]=groups;
 // Exterior: stone facing, recessed warm windows, entrance canopy, rain-dark paving.
 floor(e,9.92,2.2,"tile",[0x4c555c,0x465057,0x586168,0x424d54],2.93);
 b(e,0,.065,3.96,10,.14,.23,0x7a7d79);b(e,0,.016,4.32,10,.035,.4,0x292f38);
 for(const x of [-3.73,-.98,.98,3.74]){b(e,x,1.62,-3.25,.19,3.14,.23,0x82796a);b(e,x,.18,-3.21,.34,.35,.35,0x6d6458);b(e,x,2.98,-3.2,.34,.23,.35,0xa09783);}
 for(let y of [.48,.89,1.28,1.67,2.06,2.45])for(let x of [-4.08,4.08])b(e,x,y,-3.31,.92,.035,.035,0x3b3b3c);
 b(e,0,2.68,-2.87,4.75,.15,1.05,0x2e3b43);b(e,0,2.78,-2.9,4.8,.08,1.03,0x7b7566);b(e,0,2.60,-2.36,4.7,.065,.09,0xb5a387);
 for(let x of [-4.2,4.2])sconce(e,x,2.02,-3.18,0x6f6250,0xf4c184,18);
 for(let x of [-1.9,0,1.9]){b(e,x,1.26,-3.217,1.42,1.98,.025,0x374953);for(let j=0;j<4;j++)b(e,x-.52+j*.34,1.27,-3.18,.023,1.98,.017,0x98836a);b(e,x,2.12,-3.17,1.43,.055,.03,0xb4a182);b(e,x,.61,-3.17,1.43,.05,.03,0x5f6b70);b(e,x,1.21,-3.13,.025,.32,.05,0x947c54);}
 b(e,2.65,1.82,-2.67,1.06,.065,.09,0xb19a70);b(e,2.65,.56,-2.67,1.06,.065,.09,0xb19a70);for(let dx of [-.515,.515])b(e,2.65+dx,1.19,-2.67,.045,1.24,.09,0xb19a70);
 const posterLamp=new T.SpotLight(0xffe0ac,24,5,.45,.6,2);posterLamp.position.set(2.65,2.62,-1.9);posterLamp.target.position.set(2.65,1.25,-2.72);e.add(posterLamp,posterLamp.target);
 // Hall: walnut wainscot, chapel-like window arches, cloth valance, upholstered pews, floral and memorial dressing.
 floor(h,9.86,8.9,"wood",[0x45403b,0x514840,0x4c443d,0x574c43]);trim(h,9.8,10,0x80694f);panelling(h,9.7,10,8,0x5b4738);
 for(let x of [-3.5,0,3.5]){arch(h,x,1.15,-4.78,1.4,1.72,0x272d31);arch(h,x,1.25,-4.71,1.15,1.46,x===0?0x687d88:0x626b72);b(h,x,1.96,-4.63,.048,1.45,.045,0xa38b65);b(h,x,1.84,-4.63,1.17,.045,.045,0xa38b65);b(h,x,1.17,-4.61,1.4,.085,.11,0xb0a083);}
 curtain(h,-1.16,2.11,-4.50,.59,1.72,0x746153);curtain(h,1.16,2.11,-4.50,.59,1.72,0x746153);
 for(let x of [-4.3,4.3]){b(h,x,1.56,-4.68,.22,3.06,.24,0x75604c);b(h,x,2.95,-4.62,.34,.22,.3,0xa48c6a);sconce(h,x,2.12,-4.48,0x8b7455,0xffcb91,18);}
 for(let z of [0,1.15,2.3])for(let x of [-2.7,2.7]){b(h,x,.566,z,1.96,.065,.55,0x6a5550);b(h,x,.86,z+.318,1.96,.49,.045,0x5d4434);for(let dx of [-.97,.97]){b(h,x+dx,.73,z+.03,.10,.79,.67,0x67513d);b(h,x+dx,.99,z+.03,.135,.07,.68,0x927558);}for(let j=0;j<3;j++)b(h,x-.64+j*.64,.83,z+.35,.075,.43,.04,0x8c7357);}
 for(let dx of [-.91,.91])b(h,dx,.161,-.05,.065,.014,5.95,0xbba078);
 b(h,0,.21,-2.53,5.75,.08,.1,0x986e49);
 for(let z of [-3.8,-2.90]){b(h,0,.58,z,2.28,.065,.05,0xa37c51);b(h,0,.97,z,2.28,.043,.05,0xb18b5d);for(let x of [-.78,0,.78]){b(h,x,.76,z,.38,.11,.055,0x7a543a);b(h,x,.76,z+.075,.26,.037,.06,0xc6a36a);}}
 for(let x of [-1.6,1.6]){cyl(h,x,.37,-3.1,.16,.4,0x5f4b3b);for(let i=0;i<5;i++){let j=x+.09*i-.18;let candle=cyl(h,j,.66+(i%3)*.07,-3.1+.04*(i%2),.039,.22,0xe6d2ac);ico(h,j,candle.position.y+.13,-3.1,.026,0xf6d48a);}}
 wreath(h,-3.55,1.78,-3);wreath(h,3.55,1.78,-3);
 b(h,-2.65,1.02,-3.03,1.05,.05,.14,0xa78b65);for(let dx of [-.49,.49])b(h,-2.65+dx,1.55,-2.98,.067,1.22,.12,0x9a805d);
 // Mother's continuous front-row chair: seat, back and supports centered at her position.
 const motherChair=new T.Group();motherChair.position.set(.45,0,-1.65);motherChair.rotation.y=-.65;h.add(motherChair);
 b(motherChair,0,.45,0,.6,.105,.58,0x6e5750);b(motherChair,0,.87,-.25,.61,.78,.11,0x69513d);
 for(let x of [-.24,.24])for(let z of [-.22,.22])b(motherChair,x,.22,z,.075,.44,.075,0x69523c);
 b(motherChair,0,1.25,-.25,.65,.06,.14,0x9d805c);
 // Corridor: narrow sightline, console table, timber door frames with brass plaque and dim ceiling lights.
 floor(c,7.88,8.6,"tile",[0x535159,0x5e5b5d,0x494b54,0x64615b]);trim(c,7.8,9,0x77706a);panelling(c,7.8,9,8,0x535050);
 b(c,0,.037,-.3,1.45,.016,7.3,0x674e50);for(let x of [-.71,.71])b(c,x,.05,-.3,.035,.012,7.26,0xb59a78);
 for(let i=-2;i<=2;i++){let x=i*1.5;for(let dx of [-.61,.61])b(c,x+dx,1.28,-4.19,.075,2.55,.11,0x9a8470);b(c,x,2.52,-4.19,1.3,.10,.11,0x9a8470);b(c,x,1.72,-4.19,.87,.83,.025,0x584943);b(c,x,.65,-4.19,.87,.75,.035,0x6c5647);b(c,x,2.03,-4.14,.37,.095,.025,0xb09970);}
 for(let z of [-3.05,-.7,1.62])pendant(c,0,2.86,z,1.22,0xe0c4a4,14);
 b(c,1,.72,-2.26,1.88,.22,.09,0x574335);for(let x of [.45,1.54])b(c,x,.74,-2.19,.13,.045,.08,0xab946d);
 horizontalLamp(c,1.64,.967,-2.84);plant(c,2.82,.03,-3.44,0x596c60,0x66584a,.2);photoFrame(c,-2.7,2,-4.12,.5,.62);
 // Office: warm desk enclave, blind slats, filing labels, lamp, visitor seat, paper envelope and scattered stationery.
 floor(o,7.9,7.65,"wood",[0x4a4140,0x554d49,0x5e554d,0x665b50]);trim(o,7.8,8,0x81705b);panelling(o,7.8,8,7,0x514946);
 b(o,0,.046,-.33,4.1,.016,2.55,0x6e5f55);for(let x of [-2.02,2.02])b(o,x,.06,-.33,.055,.012,2.51,0xa58b6c);
 for(let j=0;j<8;j++){let y=1.57+j*.12;b(o,2.4,y,-3.68,1.74,.035,.05,j%2?0x687985:0x818b89);}
 b(o,2.4,2.55,-3.6,1.92,.10,.1,0x665a50);b(o,1.51,2.04,-3.6,.075,1.03,.1,0x787066);b(o,3.29,2.04,-3.6,.075,1.03,.1,0x787066);
 for(let i=0;i<4;i++)shelfRow(o,-3.54,.49+i*.58,-3.45,8);
 horizontalLamp(o,1.94,.97,-2.88);b(o,-.03,.971,-2.82,.39,.035,.28,0xa0967f);b(o,-.06,1.004,-2.80,.34,.017,.23,0xd6c8a8);
 b(o,1.85,.98,-2.27,.041,.025,.29,0x827459);
 b(o,-2.75,.46,-2.3,.65,.13,.62,0x6f6154);b(o,-2.75,.90,-2.60,.65,.79,.13,0x5b4b42);for(let x of [-3.01,-2.49])b(o,x,.23,-2.32,.06,.46,.5,0x51433a);
 photoFrame(o,-.85,2.1,-3.75,.48,.62);photoFrame(o,-.22,2.04,-3.75,.39,.48);
 // Garage: concrete service bay, shutter ribs, tool board, tire rack, believable vehicle fixtures, shop practical.
 floor(g,9.82,9.5,"tile",[0x53595b,0x5c6462,0x4e5555,0x686b66]);for(let x of [-1.08,3.62])b(g,x,.048,-.1,.05,.015,5.15,0xb8a865);
 for(let y of [.56,1.03,1.5,1.97,2.44])b(g,0,y,-4.67,4.58,.035,.075,0x919a98);
 b(g,-2.65,1.79,-4.55,2.12,1.08,.085,0x4c4a44);
 for(let i=0;i<8;i++)for(let j=0;j<4;j++)b(g,-3.55+i*.26,1.40+j*.22,-4.49,.022,.022,.015,0xa6a18a);
 for(let i=0;i<5;i++){let tool=b(g,-3.37+i*.34,1.75,-4.41,.06,.36,.045,0x9ca39b);tool.rotation.z=(i%2?.14:-.12);b(g,-3.37+i*.34,1.94,-4.4,.12,.065,.04,0x888f8d);}
 for(let i=0;i<4;i++){let tire=cyl(g,4.28,.3+i*.23,-3.3,.36,.21,0x33373a,12);tire.rotation.z=Math.PI/2;}
 for(let x of [1.07,3.14]){b(g,x,1.05,-1.62,.16,.12,.05,0x9a8770);b(g,x,.84,-1.58,.13,.11,.06,0xbeccca);}
 b(g,2.14,.54,-1.54,2.55,.14,.13,0x959a92);b(g,2.14,.66,-1.49,.44,.13,.04,0xbebaaa);b(g,2.15,1.25,-1.99,1.29,.42,.06,0x526c76);b(g,2.15,1.44,-1.92,1.31,.045,.07,0xaebcbb);
 pendant(g,-1.8,3.0,-1.6,2.15,0xdde8e2,16);pendant(g,2,3.0,-1.6,2.15,0xdbe7e8,19);
 // Childhood: shared bedroom, quilt folds/trim, illustrated wall photos, shelves, soft window and desk.
 floor(k,7.88,7.6,"wood",[0x665340,0x745d45,0x80674d,0x5f503e]);trim(k,7.8,8,0x97836d);
 for(let x of [-2.1,2.1]){b(k,x,.78,-3.36,1.49,.82,.08,0x7c5f43);b(k,x,1.18,-3.30,1.55,.12,.11,0x9f7c55);
 for(let j=0;j<9;j++)b(k,x-.64+j*.16,.83,-2.18,.035,.02,1.09,x<0?0x849e9b:0xb38c66);
 for(let j=0;j<4;j++)b(k,x,.843,-2.62+j*.28,1.33,.018,.028,x<0?0x819d9a:0xb68a64);
 }
 b(k,0,.03,-.42,2.25,.013,2.4,0x9a7d5b);for(let j=0;j<9;j++)b(k,0,.04,-1.54+j*.28,2.15,.012,.05,j%2?0xcfb28d:0x907e63);
 b(k,0,1.6,-3.85,1.4,1.25,.10,0x7794a0);for(let x of [-.7,0,.7])b(k,x,1.6,-3.72,.05,1.28,.06,0xb7a789);b(k,0,1.6,-3.73,1.42,.04,.06,0xd3c6a6);curtain(k,-.86,1.6,-3.55,.44,1.4,0x9f866b);curtain(k,.86,1.6,-3.55,.44,1.4,0x9f866b);
 photoFrame(k,-2.46,2.05,-3.76,.44,.55);photoFrame(k,2.46,2.05,-3.76,.44,.55);
 b(k,0,.7,-2.5,.7,.15,.56,0x806043);for(let x of [-.29,.29])b(k,x,.35,-2.5,.075,.71,.5,0x68513d);horizontalLamp(k,0,.8,-2.67);
 b(k,3.1,.27,-.95,.55,.5,.65,0x8b6b48);for(let i=0;i<3;i++)b(k,3.1,.48+i*.1,-.95,.42-.08*i,.08,.45-i*.06,[0x526d75,0x995c44,0xac9661][i]);
 // Hospital: linoleum, handrail, privacy curtain, window blind, bed rail, monitor housing and IV stand.
 floor(p,7.88,7.7,"tile",[0x697c7b,0x728380,0x617371,0x7a8b84]);trim(p,7.85,8,0x7e9b97);
 b(p,0,.94,-3.85,7.8,.11,.1,0xaab7ae);b(p,0,.77,-3.84,7.8,.065,.09,0x6b8885);
 b(p,-2.1,2.55,-3.72,2.4,.09,.08,0x9faaa5);for(let j=0;j<9;j++)b(p,-2.1,1.46+j*.13,-3.71,2.28,.035,.05,0x9faeaa);
 for(let x of [.12,2.1]){b(p,x,.98,-2.35,.07,.48,1.05,0xb4c6bd);for(let z of [-2.85,-1.85])cyl(p,x,.66,z,.075,.14,0x788987);}
 b(p,1.46,1.005,-2.4,1.12,.03,.83,0x819a9f);for(let j=0;j<5;j++)b(p,1.03+j*.21,1.025,-2.40,.022,.014,.8,0x789295);
 b(p,2.65,1.59,-3.03,.54,.31,.04,0x3b5556);b(p,2.65,1.59,-3.005,.43,.22,.016,0x243c3d);for(let i=0;i<8;i++)b(p,2.47+i*.05,1.59+(i%3-.8)*.035,-2.99,.042,.013,.01,0x99c5a1);
 cyl(p,2.98,1.07,-2.8,.025,1.86,0x9daead);b(p,2.98,1.98,-2.8,.39,.035,.038,0x9daead);b(p,2.81,1.78,-2.8,.15,.23,.073,0xd9d8bf);
 curtain(p,-3.30,1.56,-2.12,.67,2.15,0x889e99);pendant(p,0,2.94,-.75,1.6,0xe5eee8,18);
 // Real shadow maps for actors and meaningful furniture; soft contact gradients guarantee ground contact at low resolution.
 groups.forEach(q=>q.traverse(n=>{if(n.isMesh){n.receiveShadow=true;if(n.geometry?.parameters?.width<3&&n.geometry?.parameters?.height<1.9&&n.geometry?.parameters?.height>.11)n.castShadow=true;}}));
 const tex=contactTexture(),contacts={};
 for(const [name,a] of Object.entries(actors)){a.root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});let m=new T.Mesh(new T.PlaneGeometry(.9,.73),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.61}));m.rotation.x=-Math.PI/2;m.position.y=.057;scene.add(m);contacts[name]=m;}
 const bouquet=new T.Group();h.add(bouquet);for(let i=0;i<7;i++){let a=i*2.399;let stem=cyl(bouquet,.054*Math.cos(a),-.12,.054*Math.sin(a),.014,.35,0x5d725a);stem.rotation.z=.15*Math.sin(a);ico(bouquet,.12*Math.cos(a),.08+.02*i,.12*Math.sin(a),.065,i%3===0?0xd6bcaa:0xe3d7b5);}let wrap=cyl(bouquet,0,-.16,0,.10,.28,0x9d856b,6,.055);wrap.rotation.z=.06;bouquet.visible=false;
 return {
  update(num,set,actors,u,releasePoint){
   for(const [name,mesh] of Object.entries(contacts)){let a=actors[name];mesh.visible=a.root.visible;mesh.position.set(a.root.position.x,.057,a.root.position.z);}
   bouquet.visible=set===1&&num>=5&&num<=7;
   if(bouquet.visible){let a=actors.mourner;let hp=a.arms[0].hand.getWorldPosition(V(0,0,0));let fall=num===5?Math.min(1,u*2.3):1;bouquet.position.set(hp.x+.21*fall,Math.max(.11,hp.y-(hp.y-.11)*fall*fall),hp.z+.11+.2*fall);bouquet.rotation.z=.17+1.3*fall;}
  }
 };
}
export const LIGHT_PRESETS=[
 {bg:0x14262e,hemi:0x9cbcd1,ground:0x322e2a,hi:.80,key:0xc9ddf0,ki:2.3,rim:0xffbd77,ri:1.9,exposure:1.05},
 {bg:0x332d2b,hemi:0x91a5b7,ground:0x554235,hi:.75,key:0xffd3aa,ki:2.45,rim:0x7999bb,ri:1.40,exposure:1.10},
 {bg:0x2b303a,hemi:0xb1bcc9,ground:0x46392f,hi:.70,key:0xe6d1b2,ki:2.05,rim:0x7e9fbb,ri:1.32,exposure:1.08},
 {bg:0x2a3439,hemi:0xa9bed1,ground:0x4d3f35,hi:.84,key:0xffd2a1,ki:2.10,rim:0x819cb6,ri:1.45,exposure:1.08},
 {bg:0x414f52,hemi:0xb7c4bc,ground:0x334336,hi:.9,key:0xdce5d9,ki:2.0,rim:0x96abb5,ri:1.25,exposure:1.1},
 {bg:0x776652,hemi:0xe1cda7,ground:0x735a40,hi:.84,key:0xffd3a0,ki:2.1,rim:0xb2bfac,ri:1.25,exposure:1.18},
 {bg:0x435a58,hemi:0xb6d0cd,ground:0x53665e,hi:.95,key:0xd6e7e5,ki:2.2,rim:0x88adaf,ri:1.05,exposure:1.08}
];
