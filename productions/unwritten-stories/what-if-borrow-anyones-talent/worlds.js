// Episode-native stage props; original urban-clay character/material library remains external.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createHudCard } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/graphics.js';

export function createWorkshop(T, lib) {
  const mats = new Map(), geos = new Map();
  const clay = (color,rough=.76,metal=0) => {
    const k=[color,rough,metal].join(':');
    if(!mats.has(k)) mats.set(k,lib.makeClay(color,rough,metal));
    return mats.get(k);
  };
  function box(parent,w,h,d,x,y,z,color,r=.025,mat=null) {
    const round = Math.min(r, w/2-.0001,h/2-.0001,d/2-.0001);
    const k=[w,h,d,round].join(':');
    if(!geos.has(k)) geos.set(k,round>.002?new RoundedBoxGeometry(w,h,d,2,round):new T.BoxGeometry(w,h,d));
    const o=new T.Mesh(geos.get(k),mat??clay(color));o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=true;parent.add(o);return o;
  }
  function group(parent,x=0,y=0,z=0,yaw=0){
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;parent.add(g);return g;
  }
  function sphere(parent,x,y,z,rx,ry,rz,color){
    const mesh=new T.Mesh(new T.SphereGeometry(1,14,12),clay(color));mesh.position.set(x,y,z);mesh.scale.set(rx,ry,rz);mesh.castShadow=true; parent.add(mesh);return mesh;
  }
  function cylinder(parent,rt,rb,h,x,y,z,color,segments=18){
    const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,segments),clay(color));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
  }
  function display(parent,w,h,x,y,z,{bg='#f7ecd5',fg='#34423d',size=58,align='center',margin=32}={}){
    const canvas=document.createElement('canvas'); canvas.width=768;canvas.height=Math.round(768*h/w);
    const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));mesh.position.set(x,y,z);parent.add(mesh);
    let cache='';
    function draw(input){
      const lines=Array.isArray(input)?input:String(input??'').split('|');
      const key=lines.join('|');if(key===cache)return;cache=key;
      ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=fg;
      const lineH=canvas.height/(lines.length+1);
      lines.forEach((line,i)=>{
        const f=Math.min(size*(i===0?1:0.92),lineH*.73);ctx.font=(i===0?'800 ':'650 ')+f+'px Arial';
        let s=f;while(ctx.measureText(line).width>canvas.width-margin*2&&s>11){s-=2;ctx.font=(i===0?'800 ':'650 ')+s+'px Arial';}
        ctx.fillText(line,align==='left'?margin:canvas.width/2,lineH*(i+1));
      });
      tex.needsUpdate=true;
    }
    return {mesh,draw,tex};
  }
  function floor(g,w,d,color){
    box(g,w,.15,d,0,-.075,0,color,.025);
    // Side-lit irregular floorboards, each solid and grounded.
    for(let x=-w/2+.20,n=0;x<w/2-.05;x+=.40,n++){
      box(g,.397,.011,d-.03,x+0.001,.005,0,n%4===0?0x9d7655:n%3===0?0xb58c68:0xa9815f,.002);
    }
  }
  function wall(g,w,height,z,lower,upper){
    box(g,w,height,.16,0,height/2,z,upper,.02);
    box(g,w,.86,.17,0,.43,z+.026,lower,.018);
    box(g,w,.055,.19,0,.89,z+.02,0xd8baa0,.012);
    box(g,w,.095,.20,0,.048,z+.02,0x5f5149,.012);
  }
  function door(g,x,z,label='STAGE'){
    const d=group(g,x,0,z);
    box(d,.91,2.12,.045,0,1.06,0,0x654e40,.035);
    box(d,.77,1.85,.04,0,1.06,.031,0x8c6e54,.023);
    for(const y of [.5,1.44])box(d,.64,.68,.025,0,y,.062,0x785d4c,.015);
    box(d,.10,.11,.055,.30,.99,.083,0xcaac64,.025);
    const plaque=display(d,.63,.15,0,1.85,.065,{bg:'#233743',fg:'#f4d79a',size:92});plaque.draw(label);
    return d;
  }
  function poster(g,x,y,z,w,h,lines,color=0xa9885a){
    box(g,w+.08,h+.08,.045,x,y,z,color,.018);
    const p=display(g,w,h,x,y,z+.025,{size:87});p.draw(lines);return p;
  }
  function clock(g,x,y,z,time){
    cylinder(g,.22,.22,.045,x,y,z,0x435459).rotation.x=Math.PI/2;
    const d=display(g,.36,.27,x,y,z+.03,{bg:'#ebe3ce',fg:'#253c45',size:105});d.draw(time);
    return d;
  }
  function table(parent,x,z,w=1.1,d=.68,h=.77,color=0x955f3f){
    const g=group(parent,x,0,z);
    box(g,w,.085,d,0,h,0,color,.035,lib.diningWoodMat);
    for(const a of [-1,1])for(const b of [-1,1])box(g,.09,h,.09,a*(w/2-.10),h/2,b*(d/2-.10),color,.018);
    return g;
  }
  function chair(parent,x,z,yaw=0,color=0xb76845){
    const g=group(parent,x,0,z,yaw);
    box(g,.42,.11,.42,0,.45,0,color,.035);
    box(g,.43,.40,.065,0,.76,-.18,color,.025);
    for(const a of [-1,1])for(const b of [-1,1])box(g,.045,.43,.045,a*.16,.22,b*.15,0x594a42,.012);
    return g;
  }
  function bench(parent,x,z,yaw=0,w=.68){
    const g=group(parent,x,0,z,yaw);
    box(g,w,.09,.36,0,.45,0,0x44303a,.04);
    for(const a of [-1,1])for(const b of [-1,1])box(g,.07,.42,.07,a*(w/2-.09),.21,b*.13,0x633f39,.018);
    return g;
  }
  function plant(parent,x,z,size=1){
    const g=group(parent,x,0,z);
    cylinder(g,.15*size,.11*size,.30*size,0,.15*size,0,0xad6f54);
    sphere(g,0,.32*size,0,.125*size,.025*size,.125*size,0x745846);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,tip=sphere(g,Math.cos(a)*.10*size,.53*size+(j%3)*.10*size,Math.sin(a)*.10*size,.065*size,.20*size,.04*size, j%2?0x517f62:0x789d6b);
      tip.rotation.set(.35*Math.sin(a),0,.42*Math.cos(a));
    }return g;
  }
  function lamp(g,x,z){
    const p=group(g,x,0,z);cylinder(p,.16,.18,.06,0,.03,0,0x684d3a);cylinder(p,.018,.023,1.45,0,.73,0,0xb59c71);
    const shade=new T.Mesh(new T.ConeGeometry(.29,.37,24,1,true),clay(0xe5c999));shade.position.y=1.61;shade.castShadow=true;p.add(shade);
    sphere(p,0,1.49,0,.12,.075,.12,0xf3d193);
    return p;
  }
  function keyboard(parent,x,z,yaw=0,{grand=false,small=false}={}){
    const g=group(parent,x,0,z,yaw);
    const whiteCount=14, step=.090, width=whiteCount*step;
    const bodyColor=grand?0x302c38:small?0x56474a:0x634638;
    const keyMat=clay(0xf3eee1,.54),blackMat=clay(0x252731,.53);
    // The key-row top plane is y=.879; keys extend from player side to fallboard.
    box(g,width+.14,.12,.46,0,.795,-.14,bodyColor,.035);
    const whites=[];
    for(let i=0;i<whiteCount;i++){
      const center=(i-(whiteCount-1)/2)*step;
      const k=box(g,step-.006,.047,.31,center,.861,-.207,0xf3eee1,.007,keyMat);
      whites.push(k);
    }
    for(let i=0;i<whiteCount-1;i++)if([0,1,3,4,5].includes(i%7)){
      box(g,.05,.065,.17,(i+1-whiteCount/2)*step,.899,-.125,0x29262c,.006,blackMat);
    }
    box(g,width+.18,.09,.10,0,.885,.020,bodyColor,.018);
    // A solid sculpted grand case or smaller studio upright, with visible feet and pedals.
    if(grand){
      box(g,width+.19,.28,.77,0,.916,.44,bodyColor,.09);
      box(g,width*.76,.25,.65,.13,.916,1.06,bodyColor,.14);
      box(g,width+.25,.055,1.40,.03,1.09,.58,0x48414b,.032);
      const lid=box(g,width+.18,.055,1.35,.02,1.32,.63,0x403942,.031);lid.rotation.x=-.28;
      box(g,.018,.24,.023,.44,1.17,.40,0xc4a96b,.006).rotation.x=-.32;
      for(const [a,b] of [[-.55,-.13],[.55,-.13],[.32,1.18]])box(g,.105,.78,.105,a,.39,b,bodyColor,.025);
      box(g,.18,.57,.10,0,.29,-.01,bodyColor,.015);
      for(const px of [-.065,0,.065])box(g,.045,.028,.16,px,.06,-.10,0xb99b53,.012);
    }else{
      box(g,width+.17,small?.23:.44,.46,0,small?.94:1.03,.24,bodyColor,.055);
      if(!small)box(g,width+.10,.04,.43,0,1.27,.24,0x89664f,.016);
      for(const a of [-1,1])box(g,.084,.77,.20,a*.58,.39,.12,bodyColor,.02);
      box(g,.37,.05,.28,0,.04,.09,bodyColor,.016);
      for(const px of [-.06,0,.06])box(g,.035,.025,.10,px,.04,-.13,0xbea66a,.007);
    }
    // Small two-page score, slanted toward performer; texture is physical paper, not on-screen narration.
    const rest=group(g,0,grand?1.31:1.10,grand?-.15:.105,Math.PI);
    if(grand)for(const x of [-.19,.19])box(g,.026,.25,.035,x,1.17,-.105,0x8d795e,.009);
    const scoreBacking=box(rest,.51,.31,.028,0,0,0,0x67584b,.018);
    const score=display(rest,.46,.26,0,0,.018,{size:50});
    score.draw(['PRACTICE SCORE','●   ○   ●']);
    rest.rotation.x=-.26;
    const seat=bench(g,0,-.73,0,grand?1.15:.87);
    return {
      group:g,whites,score,seat,keyPoint(i){return new T.Vector3((i-(whiteCount-1)/2)*step,.884,-.285);},
      reset(){for(const key of whites)key.position.y=.861;score.draw(['PRACTICE SCORE','●   ○   ●']);},
      press(i,d=1){if(whites[i])whites[i].position.y=.861-.028*d;},
      world(p){g.updateWorldMatrix(true,false);return g.localToWorld(p.clone());}
    };
  }
  function phone(parent){
    const g=group(parent);
    box(g,.242,.463,.045,0,0,0,0x303b42,.024);
    box(g,.225,.439,.015,0,0,.023,0x181d25,.022);
    const screen=display(g,.202,.407,0,0,.033,{bg:'#142635',fg:'#f7dc9c',size:78,margin:45});
    box(g,.06,.007,.005,0,.204,.034,0x6c7c83,.003);
    sphere(g,.077,.204,.034,.007,.007,.003,0x4c5863);
    return {group:g,screen};
  }
  function folder(parent,color,w=.39,h=.27){
    const g=group(parent);
    box(g,w,h,.038,0,0,0,color,.012);
    box(g,w*.91,h*.90,.009,.0,-.003,.021,0xece2c9,.006);
    const displayFace=display(g,w*.86,h*.82,0,0,.027,{bg:'#f4ead0',fg:'#333b39',size:80});
    return {group:g,display:displayFace};
  }
  function createStudio(parent){
    const g=group(parent);floor(g,7.4,5.9,0xa97e57);wall(g,7.4,3.1,-2.95,0x759386,0xe9d9b7);
    box(g,.15,3.10,3.9,-3.62,1.55,-.9,0xc8b99c,.023);
    // Window, stitched drapes, acoustic book shelves.
    box(g,1.45,1.12,.08,-2.45,1.91,-2.85,0x82694e,.018);
    box(g,1.29,.95,.035,-2.45,1.91,-2.80,0xabc9ce,.008);
    for(const a of [-1,1])box(g,.06,.98,.03,-2.45+a*.09,1.91,-2.76,0xe3d3ae,.01);
    box(g,1.29,.035,.035,-2.45,1.91,-2.75,0xe3d3ae,.007);
    for(let i=0;i<5;i++)for(const a of [-1,1])box(g,.10,1.31,.14,-2.45+a*(.60+i*.055),1.90,-2.65+i%2*.02,0xbe774f,.04);
    poster(g,.0,2.02,-2.82,1.18,.64,['PIANO SCHOLARSHIP','ONE YEAR TUITION','PRELIMINARY'],0x947052);
    const wallClock=clock(g,1.10,2.48,-2.82,'10:00');
    door(g,2.82,-2.80,'STUDIO');
    for(let k=0;k<3;k++){
      box(g,1.21,.065,.34,1.81,.48+k*.49,-2.72,0x8f6748,.012);
      for(let i=0;i<7;i++)box(g,.075,.30+.02*(i%3),.22,1.29+i*.14,.67+k*.49,-2.70,[0xa66553,0x6d8e7c,0xc7ac70,0x415b71][i%4],.009);
    }
    box(g,4.9,.015,2.10,0,.018,-.45,0x8c7465,.007);
    box(g,4.5,.015,1.75,0,.028,-.45,0xb39c83,.007);
    const primary=keyboard(g,-1.65,-.36,1.05,{grand:false});
    const secondary=keyboard(g,1.55,-.58,-1.05,{small:true});
    const smallTable=table(g,0,1.34,.95,.58,.72);
    chair(g,-.74,1.40,Math.PI*.5,0x799381);chair(g,.76,1.40,-Math.PI*.5,0x899484);
    lamp(g,3,-1.60);plant(g,-3.1,1.8,1.1);
    // A metronome, practice books and paper stack live on the center table.
    box(smallTable,.18,.27,.13,-.30,.91,0,0x6f4b3a,.028);
    box(smallTable,.012,.22,.012,-.30,.92,.078,0xd8b779,.002).rotation.z=.28;
    for(let i=0;i<3;i++)box(smallTable,.29,.022,.21,.20,.79+i*.026,.0,[0xdac9a7,0x547c87,0xc1785a][i],.004);
    return {group:g,primary,secondary,table:smallTable,phoneAnchor:new T.Vector3(.03,1.03,1.43),paperAnchor:new T.Vector3(.28,.93,1.38),clock:wallClock,door:new T.Vector3(2.82,0,-2.3)};
  }
  function createHall(parent,variant='hall'){
    const g=group(parent),orch=variant==='orch',fin=variant==='final';
    floor(g,8.9,6.5,0x9f795c);
    wall(g,8.9,3.48,-3.25,orch?0x445670:0x537b75,orch?0xb6bbc4:0xe1d4b3);
    // Pleated curtains and warm side columns; open playing floor rather than enclosing the camera.
    for(let i=0;i<17;i++){
      const x=-4.15+i*.34;
      box(g,.35,2.44,.18+(i%2)*.13,x,1.80,-3.04,orch?0x424960:0x557c74,.08);
    }
    for(const x of [-4.04,2.85,4.12]){
      box(g,.18,3.15,.27,x,1.575,-2.93,0xd1b67e,.025);
      box(g,.43,.10,.37,x,.10,-2.94,0xb69a67,.02);
    }
    door(g,3.56,-3.03,orch?'AUDITIONS':'BACKSTAGE');
    const plaque=poster(g,-.75,2.84,-2.84,2.43,.35,[orch?'CITY ORCHESTRA • AUDITIONS':fin?'PIANO SCHOLARSHIP • FINAL':'PIANO SCHOLARSHIP • PRELIMINARY'],0xb39a68);
    plaque.mesh.castShadow=false;
    const wc=clock(g,2.39,2.47,-2.82,orch?'11:00':fin?'15:00':'10:15');
    box(g,5.8,.023,3.45,-.66,.018,-.49,orch?0x596172:0x726a66,.011);
    box(g,5.5,.018,3.14,-.66,.030,-.49,orch?0x6e7484:0x9b8271,.008);
    const primary=keyboard(g,-.91,-.47,1.04,{grand:true});
    const practice=variant==='hall'?keyboard(g,-3.25,-1.55,-.25,{small:true}):null;
    const jury=table(g,2.32,.70,1.58,.64,.70,0x786143);jury.rotation.y=-Math.PI/2;
    const seats=[];
    // Judges sit on right side facing the performer.
    for(let j=0;j<(orch?2:3);j++){
      const z=.20+(j-1)*.56;
      seats.push(new T.Vector3(2.84,0,z));chair(g,2.84,z,-Math.PI/2,orch?0x516477:0x627a71);
      box(g,.27,.012,.22,2.25,.76,z,0xe4d4b1,.004);
      box(g,.013,.017,.14,2.18,.778,z+.07,0x9f6f43,.005).rotation.y=.18;
    }
    // Audience/visitor chairs (stage-side open empty seat is nearest).
    for(let iz=0;iz<2;iz++)for(let ix=0;ix<3;ix++){
      chair(g,-2.95+ix*.58,1.60+iz*.62,Math.PI,orch?0x62718b:0xb48464);
    }
    // Backstage prop table and quiet bench.
    table(g,-3.65,.55,.65,.63,.72,0x765c44);
    bench(g,-3.58,1.16,0,.81);plant(g,-4.03,-1.95,1.05);plant(g,4,-1.92,1.05);
    lamp(g,-3.67,-1.5);
    const podium=group(g,1.05,0,-1.65);
    box(podium,.58,.99,.39,0,.495,0,0x8b765d,.04);box(podium,.67,.075,.47,0,1.02,0,0x9a8568,.025);
    const sign=display(podium,.45,.28,0,.57,.203,{bg:'#273d44',fg:'#e9d39c',size:61});sign.draw(orch?'ORCHESTRA|AUDITION':'PIANO|SCHOLARSHIP');
    return {group:g,primary,practice,jury,seats,clock:wc,phoneAnchor:new T.Vector3(-3.63,1.03,.70),paperAnchor:new T.Vector3(-3.64,.92,.70),door:new T.Vector3(3.56,0,-2.55),visitor:new T.Vector3(-2.95,0,1.60),podium};
  }
  function transferCard(parent){
    const g=group(parent);
    const card=createHudCard(T,{title:'TALENT TRANSFER',subtitle:'DANIEL  →  YOU  •  PIANO',valueText:'60:00',width:1.34,height:.38,accentHex:'#f2c94c'});
    g.add(card);
    const token=cylinder(g,.11,.11,.045,-.5,-.37,0,0xf2c36d,28);token.rotation.x=Math.PI/2;
    return {group:g,token};
  }
  return {box,group,sphere,cylinder,display,folder,phone,keyboard,createStudio,createHall,transferCard};
}
