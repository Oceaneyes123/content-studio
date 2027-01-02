import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createUrbanClayMaterialLibrary} from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/materials.js';

export function createDesign(T) {
 const matLib=createUrbanClayMaterialLibrary(T,{seed:9916,mood:'home-warm'});
 const mat=(color,roughness=.76,metalness=0)=>matLib.makeClay(color,roughness,metalness);
 const palette={cream:mat(0xe5d9bf),teal:mat(0x527e77),wood:mat(0x9a6549),dark:mat(0x263741),brass:mat(0xb38a46,.36,.65),floor:mat(0xb5b0a1),paper:mat(0xf8ecd4),rug:mat(0x706c82,.93),red:mat(0xbf5244),green:mat(0x697e54),mint:mat(0x89af96),skyCream:mat(0xdfe8ec,.95)};
 function box(w,h,d,m,x=0,y=0,z=0,r=.035){
   const g=new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4));
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;
 }
 function sphere(r,m,x=0,y=0,z=0,scale=[1,1,1]){const o=new T.Mesh(new T.SphereGeometry(r,20,14),m);o.position.set(x,y,z);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;return o;}
 function cyl(r1,r2,h,m,x=0,y=0,z=0){const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,24),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
 function bar(a,b,r,m){const u=new T.Vector3(...a),v=new T.Vector3(...b);let o=cyl(r,r,u.distanceTo(v),m);o.position.copy(u.clone().add(v).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return o;}
 const canvas=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return c;};
 function imagePlane(w,h,c){const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));return mesh;}
 function card(w,h,paint,frame=palette.paper,pad=.034){const root=new T.Group();const back=box(w+pad,h+pad,.022,frame);back.position.z=-.005;root.add(back);const img=imagePlane(w,h,canvas(512,Math.round(512*h/w),paint));img.position.z=.008;root.add(img);return root;}

 function paintPhoto(kind,ctx,w,h){
   const grad=ctx.createLinearGradient(0,0,0,h);
   if(kind==='breakfast'){grad.addColorStop(0,'#f3d5a3');grad.addColorStop(.62,'#e3ba83');grad.addColorStop(1,'#8c9c89');}
   else if(kind==='birthday'){grad.addColorStop(0,'#f7e2be');grad.addColorStop(.6,'#ecc8ad');grad.addColorStop(1,'#a8b6a1');}
   else if(kind==='bike'){grad.addColorStop(0,'#9ecbe0');grad.addColorStop(.52,'#d9eaf0');grad.addColorStop(.53,'#78967c');grad.addColorStop(1,'#c7c0b0');}
   else if(kind==='new'){grad.addColorStop(0,'#e8cfb4');grad.addColorStop(1,'#859ea0');}
   else{grad.addColorStop(0,'#cbb8a2');grad.addColorStop(1,'#6f7b72');}
   ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);

   const drawPerson=(x,y,r,hair,shirt,smile=true,eyesOpen=true,noseDot=false)=>{
     ctx.fillStyle=shirt;ctx.beginPath();ctx.ellipse(x,y+r*1.28,r*1.08,r*.92,0,0,7);ctx.fill();
     ctx.fillStyle='#c9936a';ctx.beginPath();ctx.ellipse(x,y+r*.72,r*.28,r*.3,0,0,7);ctx.fill();
     ctx.fillStyle='#dca77d';ctx.beginPath();ctx.ellipse(x,y,r*.78,r*.94,0,0,7);ctx.fill();
     ctx.fillStyle=hair;ctx.beginPath();ctx.ellipse(x,y-r*.52,r*.84,r*.48,0,Math.PI-.15,Math.PI*2+.15);ctx.fill();
     ctx.fillStyle='#242a30';
     for(const ex of [-.28,.28]){
       if(eyesOpen){ctx.beginPath();ctx.ellipse(x+r*ex,y-r*.08,r*.09,r*.14,0,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+r*(ex-.03),y-r*.13,r*.035,0,7);ctx.fill();ctx.fillStyle='#242a30';}
       else{ctx.lineWidth=4;ctx.strokeStyle='#242a30';ctx.beginPath();ctx.arc(x+r*ex,y-r*.06,r*.1,0.1,Math.PI-.1);ctx.stroke();}
     }
     ctx.fillStyle='#c98e64';ctx.beginPath();ctx.ellipse(x,y+r*.09,r*.09,r*.07,0,0,7);ctx.fill();
     if(noseDot){ctx.fillStyle='#fff7ec';ctx.beginPath();ctx.ellipse(x,y+r*.06,r*.16,r*.12,0,0,7);ctx.fill();}
     ctx.strokeStyle='#6e3c33';ctx.lineWidth=Math.max(4,r*.09);ctx.lineCap='round';
     ctx.beginPath();
     if(smile)ctx.arc(x,y+r*.23,r*.24,0.18,Math.PI-.18);
     else ctx.arc(x,y+r*.42,r*.18,Math.PI+.25,Math.PI*2-.25);
     ctx.stroke();
   };

   if(kind==='breakfast'){
     ctx.fillStyle='rgba(255,250,240,.55)';
     for(const [cx,cy,cr] of [[w*.72,h*.28,32],[w*.77,h*.18,26],[w*.68,h*.14,22]]){ctx.beginPath();ctx.arc(cx,cy,cr,0,7);ctx.fill();}
     drawPerson(w*.38,h*.42,w*.19,'#9f9f9a','#70816b',true,true,false);
     ctx.fillStyle='#2e3940';ctx.fillRect(w*.56,h*.67,w*.26,h*.05);ctx.beginPath();ctx.ellipse(w*.69,h*.67,w*.14,h*.07,0,0,7);ctx.fill();
     ctx.fillStyle='#4a2c1e';ctx.beginPath();ctx.roundRect(w*.62,h*.48,w*.18,h*.20,14);ctx.fill();
     ctx.fillStyle='#2a1912';ctx.beginPath();ctx.roundRect(w*.64,h*.51,w*.14,h*.14,10);ctx.fill();
     ctx.fillStyle='#a87148';ctx.fillRect(w*.07,h*.84,w*.86,h*.06);
   }else if(kind==='birthday'){
     const bCols=['#b36884','#e5c26c','#6c9e8d'];
     for(let i=0;i<6;i++){ctx.fillStyle=bCols[i%3];ctx.beginPath();ctx.moveTo(i*w/6,0);ctx.lineTo((i+1)*w/6,0);ctx.lineTo((i+.5)*w/6,h*.16);ctx.closePath();ctx.fill();}
     drawPerson(w*.50,h*.42,w*.19,'#443025','#e8c56a',true,true,true);
     ctx.fillStyle='#f6ece0';ctx.beginPath();ctx.ellipse(w*.5,h*.88,w*.32,h*.07,0,0,7);ctx.fill();
     ctx.fillStyle='#d59d70';ctx.fillRect(w*.28,h*.71,w*.44,h*.17);
     ctx.fillStyle='#f8e0e0';ctx.beginPath();ctx.roundRect(w*.26,h*.67,w*.48,h*.09,12);ctx.fill();
     ctx.fillStyle='#c45147';ctx.fillRect(w*.485,h*.55,w*.03,h*.13);
     ctx.fillStyle='#f8c852';ctx.beginPath();ctx.ellipse(w*.5,h*.52,w*.022,w*.04,0,0,7);ctx.fill();
   }else if(kind==='bike'){
     ctx.fillStyle='#f3eadb';for(let x=0;x<w;x+=28)ctx.fillRect(x,h*.42,12,h*.18);
     ctx.fillStyle='#9e6b4c';ctx.fillRect(w*.82,h*.43,w*.035,h*.28);
     ctx.fillStyle='#bf5244';ctx.beginPath();ctx.roundRect(w*.76,h*.36,w*.16,h*.10,8);ctx.fill();
     drawPerson(w*.42,h*.40,w*.135,'#3c2b24','#be758b',true,true,false);
     ctx.strokeStyle='#222d33';ctx.lineWidth=14;
     for(const wx of [.30,.58]){ctx.beginPath();ctx.arc(w*wx,h*.78,w*.10,0,7);ctx.stroke();}
     ctx.strokeStyle='#b96477';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(w*.30,h*.78);ctx.lineTo(w*.42,h*.61);ctx.lineTo(w*.55,h*.61);ctx.lineTo(w*.58,h*.78);ctx.stroke();
   }else if(kind==='new'){
     ctx.fillStyle='rgba(255,244,218,.4)';ctx.beginPath();ctx.arc(w*.5,h*.22,w*.32,0,7);ctx.fill();
     drawPerson(w*.33,h*.45,w*.19,'#3a2921','#344f70',true,true,false);
     drawPerson(w*.68,h*.54,w*.16,'#35261f','#784761',true,true,false);
   }else{
     ctx.fillStyle='rgba(255,242,216,.35)';ctx.beginPath();ctx.arc(w*.5,h*.38,w*.34,0,7);ctx.fill();
     drawPerson(w*.50,h*.45,w*.21,'#9e9f9a','#70816b',true,true,false);
   }
   ctx.strokeStyle='rgba(255,248,234,.9)';ctx.lineWidth=14;ctx.strokeRect(7,7,w-14,h-14);
 }
 const photo=kind=>card(.25,.19,(c,w,h)=>paintPhoto(kind,c,w,h),palette.paper,.04);

 function paper(kind){
   const isNotice=kind==='notice';
   const w=isNotice?.35:.30, h=isNotice?.44:.23;
   return card(w,h,(c,W,H)=>{
     c.fillStyle=kind==='last'?'#fdf3dd':'#fff4de';c.fillRect(0,0,W,H);
     if(kind==='record'||kind==='last'){
       c.strokeStyle='#c9d5db';c.lineWidth=3;
       for(let y=86;y<H-16;y+=44){c.beginPath();c.moveTo(42,y);c.lineTo(W-18,y);c.stroke();}
       c.strokeStyle='#d68f84';c.lineWidth=3;c.beginPath();c.moveTo(64,14);c.lineTo(64,H-14);c.stroke();
       c.fillStyle='#37474f';
       for(let y=34;y<H-20;y+=48){c.beginPath();c.roundRect(8,y,24,12,6);c.fill();}
       c.textAlign='left';c.fillStyle='#1f2c34';
       if(kind==='last'){
         c.font='bold 42px Georgia, serif';c.fillText('Take care',82,130);c.fillText('of her.',82,182);
         c.font='italic 28px Georgia, serif';c.fillStyle='#5c4a3d';c.fillText('— Dad, last evening',82,256);
       }else{
         c.font='bold 34px Arial';c.fillText('MEMORY RECORD',80,58);
         c.font='bold 27px Arial';c.fillStyle='#2a3942';
         ['1. Breakfast — burnt toast','2. Birthday — nose frosting','3. First word — "Dad"','4. Bike — mailbox / let go'].forEach((l,i)=>c.fillText(l,80,124+i*44));
       }
       return;
     }
     c.textAlign='center';c.fillStyle='#26343d';c.font='bold 46px Arial';
     if(kind==='notice'){
       c.fillStyle='#ad4537';c.fillRect(0,0,W,26);
       c.fillStyle='#26343d';c.fillText('FINAL NOTICE',W/2,102);
       c.fillStyle='#ad4537';c.font='bold 78px Arial';c.fillText('$6,000',W/2,H*.50);
       c.fillStyle='#26343d';c.font='bold 48px Arial';c.fillText('DUE 6 PM',W/2,H*.70);
       c.fillStyle='#5f6c6e';c.font='25px Arial';c.fillText('Mortgage repayment deadline',W/2,H*.86);
     }else{
       c.fillStyle='#2b8067';c.fillRect(0,0,W,24);
       c.fillText('PAYMENT',W/2,H*.33);c.fillText('RECEIVED',W/2,H*.52);
       c.fillStyle='#1f2c34';c.font='bold 56px Arial';c.fillText('$6,000 PAID',W/2,H*.78);
     }
   },palette.paper,.024);
 }

 const smokeTex=new T.CanvasTexture(canvas(128,128,(c,w,h)=>{
   const g=c.createRadialGradient(w/2,h/2,6,w/2,h/2,w/2);
   g.addColorStop(0,'rgba(235,232,224,.72)');g.addColorStop(.5,'rgba(218,214,205,.36)');g.addColorStop(1,'rgba(218,214,205,0)');
   c.fillStyle=g;c.fillRect(0,0,w,h);
 }));
 function createSmokeGroup(){
   const g=new T.Group();
   for(let i=0;i<7;i++){
     const m=new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:.65});
     const s=new T.Sprite(m);s.scale.set(.38,.38,1);g.add(s);
   }
   return g;
 }

 // Soft translucent clay memory-absence silhouette for S005 / S044
 function createAbsenceSilhouette(){
   const g=new T.Group();
   const ghostMat=new T.MeshStandardMaterial({
     color:0xd8ccb8,
     roughness:.92,
     metalness:0,
     transparent:true,
     opacity:.46,
     depthWrite:false,
   });
   const head=new T.Mesh(new T.SphereGeometry(.205,24,18),ghostMat);
   head.scale.set(1,1.14,1.02);
   head.position.set(0,1.42,0);
   const torso=new T.Mesh(new T.CapsuleGeometry(.175,.42,10,18),ghostMat);
   torso.position.set(0,.98,0);
   const legs=new T.Mesh(new T.CylinderGeometry(.16,.14,.72,18),ghostMat);
   legs.position.set(0,.36,0);
   const halo=new T.Mesh(new T.TorusGeometry(.36,.012,8,32),new T.MeshBasicMaterial({color:0xf4e4c7,transparent:true,opacity:.32}));
   halo.rotation.x=Math.PI/2;
   halo.position.set(0,.02,0);
   g.add(head,torso,legs,halo);
   g.userData.mats=[ghostMat,halo.material];
   return g;
 }

 // Physical retro clay camera prop for Birthday memory (S052-S053)
 function createCameraProp(){
   const g=new T.Group();
   const body=box(.19,.115,.085,palette.dark,0,0,0,.02);
   const topPlate=box(.185,.026,.082,mat(0xc9ced1,.42,.38),0,.056,0,.01);
   const lensRing=cyl(.046,.046,.045,mat(0xd4d6d2,.32,.5),0,-.004,.048);
   lensRing.rotation.x=Math.PI/2;
   const lensGlass=cyl(.035,.035,.012,mat(0x162230,.12,.3),0,-.004,.07);
   lensGlass.rotation.x=Math.PI/2;
   const shutter=cyl(.014,.014,.018,palette.red,.06,.075,0);
   const flash=box(.044,.026,.015,mat(0xfff1cc,.3,0),-.052,.025,.046,.005);
   g.add(body,topPlate,lensRing,lensGlass,shutter,flash);
   return g;
 }

 // Sky backdrop with warm gradient, clouds, distant hills & neighbor roofline
 function exteriorBackdrop(){
   const c=canvas(1024,512,(ctx,w,h)=>{
     const g=ctx.createLinearGradient(0,0,0,h);
     g.addColorStop(0,'#7cb0cf');g.addColorStop(.52,'#c7e0eb');g.addColorStop(.72,'#f2e2c8');g.addColorStop(.73,'#6b8667');g.addColorStop(1,'#536c51');
     ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
     ctx.fillStyle='rgba(255,250,242,.85)';
     for(const [cx,cy,rx,ry] of [[180,120,76,26],[225,112,56,30],[520,90,88,28],[580,82,58,30],[820,138,78,24],[870,130,50,26]]){
       ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,7);ctx.fill();
     }
     ctx.fillStyle='#5c7b63';
     for(const [cx,cy,rx,ry] of [[80,368,120,62],[290,372,140,56],[540,365,155,66],[770,372,135,58],[960,368,120,60]]){
       ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,7);ctx.fill();
     }
     ctx.fillStyle='#cfd2c8';ctx.fillRect(720,295,120,76);
     ctx.fillStyle='#7c6255';ctx.beginPath();ctx.moveTo(705,297);ctx.lineTo(780,252);ctx.lineTo(855,297);ctx.closePath();ctx.fill();
     ctx.fillStyle='#96b3c0';ctx.fillRect(748,318,26,22);ctx.fillRect(790,318,26,22);
   });
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(24,11),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
   m.position.set(0,3.2,-6.5);return m;
 }

 // 3-wall cutaway room: back wall, left wall, and partial right cutaway return wall with doorway trim
 function room(w,d,floor=palette.floor,{rightReturn=true,doorwayOnRight=false}={}){
   const g=new T.Group();
   g.add(box(w,.16,d,floor,0,-.08,0),box(w,2.65,.16,palette.cream,0,1.325,-d/2),box(.16,2.65,d,palette.cream,-w/2,1.325,0));
   g.add(box(w,.66,.175,palette.teal,0,.33,-d/2+.02),box(.175,.66,d,palette.teal,-w/2+.02,.33,0),box(w,.068,.19,palette.wood,0,.69,-d/2+.035),box(.19,.068,d,palette.wood,-w/2+.035,.69,0));
   if(rightReturn){
     const segLen=d*0.48;
     const segZ=-d/2+segLen/2;
     g.add(box(.16,2.65,segLen,palette.cream,w/2,1.325,segZ));
     g.add(box(.175,.66,segLen,palette.teal,w/2-.02,.33,segZ));
     g.add(box(.19,.068,segLen,palette.wood,w/2-.035,.69,segZ));
     if(doorwayOnRight){
       // Warm framed doorway casing on the cutaway edge leading to hallway
       const dz=segZ+segLen/2;
       g.add(box(.22,2.14,.11,palette.wood,w/2,1.07,dz));
       g.add(box(.22,.12,.96,palette.wood,w/2,2.14,dz+.44));
     }
   }
   for(let i=0;i<=Math.floor(w/.6);i++)g.add(box(.014,.006,d,mat(0x9a9b91),-w/2+i*.6,.006,0));
   for(let j=0;j<=Math.floor(d/.6);j++)g.add(box(w,.006,.014,mat(0x9a9b91),0,.006,-d/2+j*.6));
   return g;
 }
 function windowAt(g,x,y,z,w=1.28,h=.97,evening=false){
   const glass=mat(evening?0x324b6b:0xb9d8e6,.45);
   g.add(box(w+.12,h+.12,.07,palette.wood,x,y,z),box(w,h,.04,glass,x,y,z+.045));
   for(let i=0;i<3;i++)g.add(box(.024,h,.055,palette.cream,x-w/3+i*w/3,y,z+.072));
   g.add(box(w,.024,.055,palette.cream,x,y,z+.072),box(w+.25,.085,.15,palette.wood,x,y-h/2-.075,z+.06));
   const curtain=mat(evening?0x585c75:0xc9926b,.92);
   for(const ix of [-1,1])for(let i=0;i<3;i++){
     const fold=cyl(.045,.052,h+.22,curtain,x+ix*(w*.54+i*.065),y-.02,z+.105+(i%2)*.015);
     g.add(fold);
   }
   g.add(bar([x-w*.76,y+h/2+.10,z+.10],[x+w*.76,y+h/2+.10,z+.10],.018,palette.brass));
 }
 function table(g,x,z,w=1.6,d=.76,y=.79){g.add(box(w,.075,d,palette.wood,x,y,z,.045));for(const a of [-1,1])for(const b of [-1,1])g.add(box(.09,y-.065,.09,palette.dark,x+a*(w/2-.11),(y-.065)/2,z+b*(d/2-.11)));return y+.04;}
 // Chair with exact top seat flush at y = 0.46 (matches sitPose(char, 0.46) feet flush at y = 0!)
 function chair(g,x,z,rotY=0){
   const c=new T.Group();
   c.position.set(x,0,z);
   c.rotation.y=rotY;
   c.add(box(.42,.06,.42,palette.wood,0,.43,0),box(.45,.48,.07,palette.teal,0,.70,-.185));
   for(const a of [-1,1])for(const b of [-1,1])c.add(box(.048,.40,.048,palette.dark,a*.17,.20,b*.17));
   g.add(c);
   return c;
 }
 function clock(g,x,y,z){const r=cyl(.22,.22,.08,palette.wood,x,y,z);r.rotation.x=Math.PI/2;g.add(r);const d=cyl(.192,.192,.015,palette.paper,x,y,z+.048);d.rotation.x=Math.PI/2;g.add(d);for(let a=0;a<12;a++){const t=a*Math.PI/6;g.add(box(.018,.023,.01,palette.dark,x+.158*Math.sin(t),y+.158*Math.cos(t),z+.06));}const hand=box(.021,.138,.012,palette.dark,x,y,z+.075);hand.geometry.translate(0,.06,0);g.add(hand);const minute=box(.014,.18,.012,palette.dark,x,y,z+.078);minute.geometry.translate(0,.083,0);g.add(minute);return {hand,minute};}
 function plant(g,x,z){
   g.add(cyl(.14,.115,.25,mat(0xc48465),x,.125,z));
   g.add(cyl(.155,.148,.05,mat(0xb37455),x,.24,z));
   for(let i=0;i<8;i++){
     const q=i*Math.PI/4;
     const tilt=.28+(i%2)*.26;
     const leaf=sphere(.14,palette.green,x+Math.cos(q)*(.08+(i%2)*.05),.36+(i%3)*.06,z+Math.sin(q)*(.08+(i%2)*.05),[.48,1.35,.22]);
     leaf.rotation.set(Math.sin(q)*tilt,q,-Math.cos(q)*tilt);
     g.add(leaf);
   }
 }
 function floralBox(){
   const r=new T.Group();
   const m=mat(0xc5a27a);
   r.add(box(.58,.06,.45,m,0,.03,0));
   for(const x of [-.28,.28])r.add(box(.035,.36,.45,m,x,.2,0));
   for(const z of [-.22,.22])r.add(box(.58,.36,.035,m,0,.2,z));
   const fc=canvas(460,280,(c,w,h)=>{c.fillStyle='#c5a27a';c.fillRect(0,0,w,h);});
   const fctx=fc.getContext('2d');
   const ftex=new T.CanvasTexture(fc);
   ftex.colorSpace=T.SRGBColorSpace;
   ftex.anisotropy=4;
   const decal=new T.Mesh(new T.PlaneGeometry(.53,.32),new T.MeshBasicMaterial({map:ftex,toneMapped:false}));
   decal.position.set(0,.205,.24);
   r.add(decal);
   let lastProg=-1;
   r.userData.updateProgress=(prog=1)=>{
     const q=Math.max(0,Math.min(1,Math.round(prog*40)/40));
     if(q===lastProg)return;
     lastProg=q;
     const w=fc.width,h=fc.height;
     fctx.fillStyle='#c5a27a';
     fctx.fillRect(0,0,w,h);
     for(let i=0;i<3;i++){
       const fp=Math.max(0,Math.min(1,(q-i*0.28)/0.34));
       if(fp<=0.01)continue;
       const x=70+i*145,y=104+(i%2)*45;
       const stemP=Math.min(1,fp/0.4);
       fctx.strokeStyle='#4c7d66';fctx.lineWidth=9;fctx.lineCap='round';
       fctx.beginPath();fctx.moveTo(x,y+90);fctx.lineTo(x,y+90-90*stemP);fctx.stroke();
       const petalCount=Math.floor(Math.max(0,(fp-0.3)/0.55)*5.99);
       for(let j=0;j<Math.min(5,petalCount);j++){
         fctx.fillStyle='#9c4870';fctx.beginPath();fctx.ellipse(x+23*Math.cos(j*1.26),y+23*Math.sin(j*1.26),20,16,0,0,7);fctx.fill();
       }
       if(fp>0.72){fctx.fillStyle='#eec16d';fctx.beginPath();fctx.arc(x,y,13,0,7);fctx.fill();}
     }
     ftex.needsUpdate=true;
   };
   r.userData.updateProgress(1);
   return r;
 }
 function door(g,x,z){
   g.add(box(.99,2.12,.11,palette.dark,x,1.06,z),box(.88,2.02,.13,palette.wood,x,1.01,z+.08),box(.69,.76,.035,mat(0x81563e),x,1.52,z+.16),box(.69,.62,.035,mat(0x81563e),x,.46,z+.16));
   g.add(box(.065,.21,.028,palette.brass,x+.34,1.03,z+.16));
   for(const [sx,sy] of [[-.018,.082],[.018,.082],[-.018,-.082],[.018,-.082],[0,.048]])g.add(sphere(.006,palette.dark,x+.34+sx,1.03+sy,z+.176));
   g.add(sphere(.044,palette.brass,x+.34,1.04,z+.21),box(.125,.03,.032,palette.brass,x+.395,1.04,z+.24));
 }
 function bed(g,x,z,color=0x7b8595){
   g.add(box(1.72,.32,.86,palette.wood,x,.16,z),box(1.64,.18,.82,palette.cream,x,.41,z),box(1.33,.13,.84,mat(color),x+.15,.55,z),box(.4,.17,.62,palette.paper,x-.59,.56,z),box(.10,.74,.87,palette.wood,x-.86,.48,z));
   return g;
 }
 function nightstand(g,x,z,glowLamp=false){
   g.add(box(.42,.63,.42,palette.wood,x,.315,z),box(.35,.10,.015,palette.dark,x,.45,z+.22));
   const shadeMat=glowLamp?new T.MeshStandardMaterial({color:0xffe4b3,emissive:0xffb85c,emissiveIntensity:1.15,roughness:.75}):mat(0xd5b183);
   g.add(cyl(.115,.165,.28,shadeMat,x,.96,z),cyl(.025,.025,.25,palette.brass,x,.75,z));
   if(glowLamp){const pt=new T.PointLight(0xffb96c,1.6,4.2,1.6);pt.position.set(x,.92,z+.05);g.add(pt);return pt;}
   return null;
 }
 function bicycle(small=false){
   const r=new T.Group(),rad=small?.23:.32,span=small?.58:.78,paint=mat(small?0xb96477:0x467a7e,.56),tire=mat(0x202b31,.88);const wheels=[];
   for(const x of [-span/2,span/2]){const w=new T.Group();w.position.set(x,rad+.025,0);w.add(new T.Mesh(new T.TorusGeometry(rad,.043,12,36),tire),new T.Mesh(new T.TorusGeometry(rad-.045,.013,10,32),palette.brass));for(let i=0;i<8;i++){const a=i*Math.PI/4;w.add(bar([0,0,0],[Math.cos(a)*(rad-.05),Math.sin(a)*(rad-.05),0],.006,palette.brass));}w.add(sphere(.036,palette.dark));r.add(w);wheels.push(w);}
   const wh=rad+.025,seat=[-.09,wh+.32,0],crank=[-.04,wh+.015,0],head=[span*.25,wh+.30,0];
   for(const [a,b] of [[[-span/2,wh,0],seat],[seat,crank],[crank,[span/2,wh,0]],[crank,head],[seat,head],[head,[span/2,wh,0]]])r.add(bar(a,b,.027,paint));
   r.add(bar(seat,[seat[0],seat[1]+.13,0],.021,palette.dark),box(.18,.052,.12,palette.dark,seat[0],seat[1]+.13,0),bar(head,[head[0]+.06,head[1]+.18,0],.025,palette.dark),bar([head[0]+.06,head[1]+.18,-.17],[head[0]+.06,head[1]+.18,.17],.023,palette.dark));
   return {root:r,wheels,rad,seatY:seat[1]+.13,seatLocal:[seat[0],seat[1]+.13,0],barLocal:[head[0]+.06,head[1]+.18,0]};
 }

 const worlds={};
 const kitchen=room(5.5,4.3,palette.floor,{rightReturn:true,doorwayOnRight:true});
 windowAt(kitchen,.35,1.83,-2.04,1.32,.84);
 const kclock=clock(kitchen,1.55,2.02,-2.03);
 kitchen.add(box(1.45,.88,.58,palette.teal,-1.53,.44,-1.58),box(1.50,.06,.60,palette.cream,-1.53,.91,-1.58),box(.64,.65,.54,palette.dark,-1.75,.40,-1.56),box(.5,.26,.025,mat(0x3f4b55),-1.75,.51,-1.28),box(.58,.06,.56,palette.dark,-1.75,.95,-1.58));
 for(let i=0;i<2;i++)kitchen.add(cyl(.1,.1,.025,palette.dark,-1.92+i*.3,.985,-1.55));
 const pan=cyl(.18,.15,.09,palette.dark,-1.75,1.025,-1.55);
 kitchen.add(pan,bar([-1.58,1.05,-1.48],[-1.32,1.05,-1.22],.022,palette.dark),box(.15,.03,.12,mat(0x493023),-1.75,1.09,-1.55));
 kitchen.add(box(1.01,.06,.24,palette.wood,1.6,1.18,-1.91));
 const p1=photo('breakfast');p1.position.set(1.35,1.31,-1.84);const p2=photo('birthday');p2.position.set(1.75,1.31,-1.84);kitchen.add(p1,p2);
 table(kitchen,.18,-.45,1.35,.70);
 // Aligned chairs: far chair (for empty-chair gaze) + Dad's seated chair left of table
 chair(kitchen,.18,-1.02,0);
 chair(kitchen,-.78,-.36,Math.PI*.45);
 plant(kitchen,2.05,-1.37);
 kitchen.add(cyl(.09,.08,.15,palette.red,.61,.905,-.51),box(.22,.013,.16,palette.paper,-.2,.84,-.38));
 worlds.K={
   g:kitchen,
   clock:kclock,
   anchors:{
     seatY:.46,
     dadChair:[-.78,-.36,Math.PI*.45],
     emptyChair:[.18,-1.02,0],
     tableTop:[-.08,.86,-.36],
     noticePos:[.22,.88,-.34],
     doorway:[2.18,0,.42],
   },
 };

 const breakfast=kitchen.clone(true);
 worlds.B={g:breakfast,clock:null,anchors:{stovePan:[-1.75,1.05,-1.55],panHandle:[-1.34,1.05,-1.24]}};

 const makeHall=()=>{
   const h=room(4.65,3.8,mat(0xbaafa0),{rightReturn:true,doorwayOnRight:true});
   door(h,.9,-1.78);
   windowAt(h,-.84,1.74,-1.79,.85,.66);
   h.add(box(1.24,.07,.23,palette.wood,-1.15,.80,-1.34));
   h.add(box(.86,.085,.038,palette.wood,-1.40,1.18,-1.80));
   for(let i=0;i<3;i++)h.add(cyl(.014,.014,.06,palette.brass,-1.68+i*.28,1.18,-1.76).rotateX(Math.PI/2),sphere(.026,palette.brass,-1.68+i*.28,1.18,-1.73));
   h.add(box(1.25,.03,.58,palette.rug,.9,.022,-.55));
   plant(h,1.85,-1.25);
   return h;
 };
 worlds.H={g:makeHall(),anchors:{doorHandle:[1.24,1.04,-1.56]}};
 worlds.H5={g:makeHall(),anchors:{doorHandle:[1.24,1.04,-1.56]}};

 const birthday=room(4.8,3.8,palette.floor,{rightReturn:true,doorwayOnRight:false});
 windowAt(birthday,.3,1.9,-1.8);table(birthday,0,-.38,1.72,.83);
 birthday.add(cyl(.33,.29,.028,palette.paper,-.18,.84,-.46));
 birthday.add(cyl(.24,.24,.16,mat(0xd6a074),-.18,.93,-.46),cyl(.255,.255,.048,mat(0xf8e2de),-.18,1.02,-.46));
 for(let i=0;i<10;i++){const a=i*Math.PI*2/10;birthday.add(sphere(.032,mat(0xf8e2de),-.18+.242*Math.cos(a),1.0,-.46+.242*Math.sin(a),[.9,1.25,.9]));}
 birthday.add(cyl(.022,.022,.14,palette.red,-.18,1.11,-.46),sphere(.028,new T.MeshStandardMaterial({color:0xffd86b,emissive:0xff9c2a,emissiveIntensity:1.5,roughness:.3}),-.18,1.20,-.46,[.65,1.4,.65]));
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;birthday.add(sphere(.029,mat(i%2?0xe5c768:0xb56883),-.18+.185*Math.cos(a),1.05,-.46+.185*Math.sin(a)));}
 for(let i=0;i<7;i++){const x=-1.75+i*.58;const flag=new T.Mesh(new T.ConeGeometry(.116,.23,3),mat([0xa96782,0xe0bf6b,0x6d9e8d][i%3]));flag.rotation.z=Math.PI;flag.position.set(x,2.15+.09*Math.cos(i),-1.46);birthday.add(flag);}
 // Clay wooden highchair directly behind the cake facing +Z so baby's face & frosting nose face the camera cleanly
 const hc=new T.Group();
 hc.position.set(-.30,0,-.98);
 hc.rotation.y=Math.PI;
 hc.add(box(.40,.055,.36,palette.wood,0,.76,0,.02),box(.40,.38,.05,palette.wood,0,.97,.16,.02));
 for(const lx of [-.17,.17])for(const lz of [-.14,.14])hc.add(box(.048,.76,.048,palette.dark,lx,.38,lz,.012));
 // Safety footrest bar
 hc.add(box(.38,.032,.05,palette.wood,0,.46,-.14,.01));
 birthday.add(hc);
 worlds.P={g:birthday,anchors:{cake:[-.18,1.02,-.46],highchair:[-.30,.79,-.98]}};

 const nursery=room(4.4,3.65,palette.floor,{rightReturn:true,doorwayOnRight:true});
 windowAt(nursery,.75,1.82,-1.71,.76,.65);bed(nursery,-.6,-.43,0xa6aa83);nightstand(nursery,1,-1.15,true);
 nursery.add(box(.5,.04,.34,mat(0xe1ba68),-.6,.65,-.43));plant(nursery,1.78,-1.35);
 worlds.N={g:nursery,anchors:{bed:{pillowX:-.98,z:-.43,mattressY:.60}}};

 const yard=()=>{
   const g=new T.Group();
   g.add(exteriorBackdrop());
   g.add(box(9,.22,5,matLib.brickPaverMat,0,-.11,0),box(9,.035,1.1,mat(0x63796a),0,.005,-1.62));
   g.add(box(3.6,2.35,.18,palette.cream,-1.8,1.175,-2.27),box(3.75,.15,.48,palette.wood,-1.8,2.4,-2.22));
   door(g,-1.9,-2.13);windowAt(g,-.65,1.65,-2.13,.78,.65);
   for(let x=-4.1;x<4.2;x+=.35)g.add(box(.11,.87,.10,palette.cream,x,.44,-2.18));
   g.add(box(8.5,.08,.12,palette.cream,0,.72,-2.1));
   g.add(box(.09,.95,.09,palette.wood,2.25,.48,-.27),box(.42,.23,.30,palette.red,2.25,1.01,-.27),box(.43,.038,.31,palette.red,2.25,1.15,-.27),box(.28,.14,.022,palette.dark,2.25,1.0,-.102));
   for(let i=0;i<5;i++)plant(g,-4.0+i*1.9,-1.9);
   return g;
 };
 worlds.Y={g:yard(),anchors:{mailbox:[2.25,1.0,-.27]}};
 worlds.Y7={g:yard(),anchors:{mailbox:[2.25,1.0,-.27]}};

 // Father's bedroom: dim practical lamp + quilt covering legs + aligned bedside chair placed clearly beside pillow!
 const father=room(4.9,3.8,mat(0xb4a89f),{rightReturn:true,doorwayOnRight:true});
 windowAt(father,.8,1.9,-1.8,.94,.74,true);
 bed(father,.1,-.65,0x747b86);
 // Raised sculpted quilt blanket covering Grandfather's lower torso & legs (leaves chest, resting hand & face open)
 const quilt=box(1.00,.20,.86,mat(0x4c5a6a,.95),.55,.61,-.65,.08);
 father.add(quilt);
 const quiltFold=box(.12,.22,.88,palette.paper,.03,.61,-.65,.04);
 father.add(quiltFold);
 const fLamp=nightstand(father,-1.12,-1.33,true);
 chair(father,-.08,.12,Math.PI*.96);
 father.add(box(.52,.035,.42,palette.rug,-.83,.021,.26));
 worlds.F={
   g:father,
   lamp:fLamp,
   anchors:{
     bed:{pillowX:-.49,z:-.65,mattressY:.56},
     chair:[-.08,.12,Math.PI*.96],
     seatY:.46,
     doorway:[2.1,.95,.3],
   },
 };

 // Daughter's bedroom: cutaway doorway wall + books + bed seat anchor
 const daughter=room(4.8,3.8,mat(0xbbaca0),{rightReturn:true,doorwayOnRight:true});
 windowAt(daughter,.85,1.7,-1.8,.92,.78,true);
 bed(daughter,.15,-.75,0xae748a);
 const dLamp=nightstand(daughter,-1.18,-1.4,true);
 daughter.add(box(1.36,.027,.88,mat(0xb697a5),.65,.02,.24));
 const shelf=box(.65,.63,.37,palette.teal,1.75,.315,-1.41);daughter.add(shelf);
 const bCols=[0xc98170,0xe2c171,0x61817c,0x9a7792];
 for(let i=0;i<4;i++){
   const bh=.21+(i%2)*.05, bk=new T.Group();bk.position.set(1.55+.11*i,.63+bh/2,-1.4);if(i===3)bk.rotation.z=-.18;
   bk.add(box(.075,bh,.18,mat(bCols[i]),0,0,0,.012),box(.077,.02,.182,palette.paper,0,bh*.25,0,.005),box(.077,.015,.182,palette.paper,0,-bh*.28,0,.005));
   daughter.add(bk);
 }
 worlds.D={
   g:daughter,
   lamp:dLamp,
   anchors:{
     bed:{pillowX:-.44,z:-.75,mattressY:.56},
     bedSeat:[-.18,-.32,0],
     seatY:.54,
     doorway:[2.1,0,.4],
   },
 };

 return {
   matLib,mat,palette,box,sphere,cyl,bar,canvas,card,photo,paper,floralBox,bicycle,
   createSmokeGroup,createAbsenceSilhouette,createCameraProp,worlds,
 };
}
