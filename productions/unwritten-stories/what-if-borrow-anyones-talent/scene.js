import { createUrbanClayCharacter } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/character.js';
import { createUrbanClayMaterialLibrary } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/materials.js';
import { verticalFov } from '../../../channels/unwritten-stories/shared/camera-director.js';
import { createWorkshop } from './worlds.js';
import { makeChoreography } from './choreography.js';

export function createScene({THREE:T,width=1920,height=1080,board}){
  if(!board?.shots?.length)throw Error('A sentence-level board is required.');
  const scene=new T.Scene();scene.background=new T.Color(0x243238);
  const camera=new T.PerspectiveCamera(40,width/height,.035,80);
  const lib=createUrbanClayMaterialLibrary(T,{mood:'afternoon-sun',seed:7124});
  scene.environment=lib.envMap;
  const W=createWorkshop(T,lib), C=makeChoreography(T), V=C.vec;
  const sets={studio:W.createStudio(scene),hall:W.createHall(scene,'hall'),orch:W.createHall(scene,'orch'),final:W.createHall(scene,'final')};

  const hemi=new T.HemisphereLight(0xffe9cf,0x8b7c78,1.18);scene.add(hemi);
  const key=new T.DirectionalLight(0xffe6c6,3.25);key.position.set(-2.8,5.3,4.7);scene.add(key);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-5.7,right:5.7,top:5.7,bottom:-5.7,near:.1,far:16});
  key.shadow.bias=-.0003;key.shadow.normalBias=.016;
  const fill=new T.DirectionalLight(0xcadce8,.52);fill.position.set(3.5,2.0,-1.7);scene.add(fill);
  const rim=new T.DirectionalLight(0xf4ba78,1.15);rim.position.set(1.5,3.5,-3.0);scene.add(rim);
  function cast(name,options){
    const c=createUrbanClayCharacter(T,{...options,materials:lib,withContactShadow:true});
    c.root.name=name;c.root.userData.phase=Object.keys(actors).length*1.7+.43;scene.add(c.root);actors[name]=c;return c;
  }
  const actors={};
  const student=cast('student',{hairStyle:'short-crop',hairColor:0x38251d,skinTone:0xd69a6e,shirtColor:0xc59351,shirtTrimColor:0x7c584a,pantsColor:0x293d55,footwear:'sneakers',shoeColor:0xe4d7ba});
  const teacher=cast('daniel-practice',{hairStyle:'parted',hairColor:0x969394,skinTone:0xb77450,shirtColor:0x678674,shirtStyle:'polo',shirtTrimColor:0x405649,pantsColor:0x4b4a4e,watch:true});
  const formal=cast('daniel-formal',{hairStyle:'parted',hairColor:0x969394,skinTone:0xb77450,shirtColor:0x31475a,shirtStyle:'polo',shirtTrimColor:0xb6aa97,pantsColor:0x4b4a4e,watch:true});
  const rival=cast('rival',{hairStyle:'parted',hairColor:0x4b2c24,skinTone:0xd7aa7d,shirtColor:0x9a565b,pantsColor:0x555766,footwear:'slipons'});
  const judgeA=cast('judge-a',{gender:'female',hairStyle:'top-bun',hairColor:0x413435,skinTone:0xe1ac80,shirtColor:0x647f8c,pantsColor:0x37434d,shirtStyle:'polo'});
  const judgeB=cast('judge-b',{hairStyle:'parted',hairColor:0x544136,skinTone:0xc48762,shirtColor:0x74665e,pantsColor:0x3d4b54,shirtStyle:'polo'});
  const judgeC=cast('judge-c',{gender:'female',hairStyle:'top-bun',hairColor:0x6c4838,skinTone:0xbd805e,shirtColor:0x926f75,pantsColor:0x4b4b52});
  const audienceA=cast('audience-a',{gender:'female',hairStyle:'top-bun',skinTone:0xc6906c,shirtColor:0xc39566,pantsColor:0x52655e});
  const audienceB=cast('audience-b',{hairStyle:'short-crop',skinTone:0xd5ab83,shirtColor:0x6f8a9f,pantsColor:0x3b465c});
  const phone=W.phone(scene);
  const green=W.folder(scene,0x60876b),blue=W.folder(scene,0x517b9b),cream=W.folder(scene,0xb99e70);
  const token=W.transferCard(scene);
  const wallet=W.group(scene);W.box(wallet,.22,.13,.043,0,0,0,0x52413c,.018);
  W.box(wallet,.19,.106,.012,0,.008,.026,0x785547,.014);
  const coin=W.cylinder(wallet,.038,.038,.009,.055,.007,.039,0xd5ad55,18);coin.rotation.x=Math.PI/2;
  const contact=[];
  const duration=board.duration;
  const byNumber=id=>Number(id.slice(1));
  const locked=mode=>mode==='LOCKED_EVIDENCE'||mode==='SHOCK_HOLD';
  function facePos(c){return c.joints.headGroup.getWorldPosition(V());}
  function stand(c,p,t,op={}){C.standing(c,t,p,op);}
  function sit(c,piano,t,op={}){C.seated(c,t,piano,op);}
  function chairPose(c,p,t,{yaw=-Math.PI/2,expr='neutral',up=false,...opts}={}){
    C.standing(c,t,p,{yaw,expr,seated:!up,lookX:opts.lookX??0,still:opts.still??false});
  }
  function jury(world,t,shot,up=false,clap=false){
    const list=[judgeA,judgeB,judgeC].slice(0,world.seats?.length??0);
    for(const [i,c] of list.entries()){
      chairPose(c,world.seats[i],t,{up,expr:clap?'happy':shot.pose==='judge'?(shot.set==='orch'?'focused':'happy'):'neutral',lookX:-.2,still:locked(shot.camera.mode)});
      if(clap)C.gesture(c,t,'clap');
      else if(shot.pose==='judge'){
        // Paper/pen reaction: seated assessor lifts wrist or glances toward peer.
        C.gesture(c,t,i===0?'point':'nod',.60);
      }
    }
    return list;
  }
  let selectedPaper=null, selectedPiano=null, subject=student, focus='actor', visibleActor=null, specialTarget=null;
  let transferState='';
  function audience(world,shot,t,clap=false){
    for(const [i,c] of [audienceA,audienceB].entries()){
      chairPose(c,V(-2.38+i*.58,0,2.20),t,{yaw:Math.PI,up:clap,expr:clap?'happy':'neutral'});
      if(clap)C.gesture(c,t,'clap');
    }
  }
  function propPhone(world,shot,t,u,actor=student,anchor=null,onTable=false){
    const p=anchor??world.phoneAnchor;
    phone.group.position.copy(p);if(onTable&&world===sets.studio)phone.group.position.y-=.032;phone.group.rotation.set(onTable?-.12:0,0,0);phone.group.visible=true;
    const text=shot.screen??(shot.ruleState.status==='active'?'SESSION ACTIVE|DANIEL • PIANO':shot.ruleState.status==='returned'?'SESSION ENDED|TALENT RETURNED':'DAILY SESSION|60:00 AVAILABLE');
    // At the last day three close, tapping closes the modal without consuming a session.
    transferState=text;phone.screen.draw(text);
    if(!onTable){
      stand(actor,V(p.x-.05,0,p.z-(shot.pose==='tap'?.31:.35)),t,{yaw:0,expr:shot.pose==='tap'?'focused':'neutral',lookY:-.48,still:locked(shot.camera.mode)});
      const checks=C.holdObject(actor,phone.group,{press:shot.pose==='tap',u});
      contact.push(...checks.map(x=>({...x,object:'phone'})));
      subject=actor;
    }
    focus='phone';specialTarget=phone.group.position.clone();return phone;
  }
  function propPaper(world,shot,t,u,actor=student,anchor=null,onTable=false){
    const label=shot.paper??'PRACTICE SCORE|MARKED EXERCISE';
    const f=/FINALIST|SCHOLARSHIP WINNER/.test(label)?green:/ORCHESTRA|AUDITION|POSITION FILLED|INCOMPLETE/.test(label)?blue:cream;
    const p=anchor??world.paperAnchor;
    f.group.position.copy(p);f.group.rotation.set(onTable?-.36:0,0,0);f.group.visible=true;
    f.display.draw(label);selectedPaper=f;focus='paper';specialTarget=f.group.position.clone();
    if(!onTable){
      stand(actor,V(p.x-.045,0,p.z-.32),t,{yaw:0,expr:'neutral',lookY:-.40,still:locked(shot.camera.mode)});
      // Place the broad folder in a two-hand support rather than letting it float.
      const checks=C.holdObject(actor,f.group,{two:true,press:false,u,width:.39});
      contact.push(...checks.map(x=>({...x,object:'paper'})));
      subject=actor;
    }
    return f;
  }
  function setActorExpression(c,t,shot,expr,lookX=0,lookY=0,talk=0){
    c.applyExpression(expr,t,{lookX,lookY,talkAmount:talk,autoBlink:!locked(shot.camera.mode),blinkOffset:c.root.userData.phase*.47});
  }
  function play(c,piano,shot,t,u,kind){
    sit(c,piano,t,{expr:kind==='paused-donor'||shot.pose==='failed'?'sad':kind==='borrowed'?'happy':'focused',lookY:-.44,lean:.055,still:locked(shot.camera.mode)});
    const local=t-shot.start;
    const checks=C.keyMotion(c,piano,t,shot,local,kind);
    contact.push(...checks.map(x=>({...x,object:'keyboard',actor:c.root.name})));
    subject=c;selectedPiano=piano;focus='keys';
  }
  function freeHands(c,piano,t,shot,u){
    sit(c,piano,t,{expr:'sad',lookY:-.5,still:locked(shot.camera.mode)});
    C.gesture(c,t,'open',u);selectedPiano=piano;subject=c;focus='actor';
  }
  function studio(world,shot,t,u,id){
    const d=shot.cycle===1?teacher:formal;
    const cold=id<=10;
    const atInstruments=cold||(id>=25&&id<=41);
    if(atInstruments){
      sit(student,world.primary,t,{expr:'focused',lookY:-.2});
      sit(d,world.secondary,t,{expr:'neutral',lookX:-.2});
    } else {
      stand(student,V(-.65,0,1.02),t,{yaw:.38,expr:'neutral'});
      stand(d,V(.70,0,1.04),t,{yaw:-.65,expr:'neutral'});
    }
    if(id===46){
      C.walking(student,t,V(2.65,0,-2.05),V(2.05,0,-1.50),u,{expr:'focused'});subject=student;focus='wide';
      stand(d,V(.82,0,1.04),t,{yaw:.0,expr:'happy'});
    }else if(id===116){
      C.walking(student,t,V(2.64,0,-2.04),V(2.01,0,-1.50),u,{expr:'sad'});subject=student;focus='wide';
      stand(d,V(.7,0,1.04),t,{yaw:0,expr:'sad'});
    }else if(id===130){
      C.walking(student,t,V(1.88,0,-1.45),V(2.54,0,-2.02),u,{expr:'sad'});subject=student;focus='wide';
    }else if(shot.pose==='play'){
      play(student,world.primary,shot,t,u,shot.performerSkill);
      if(id<=3||id>=25&&id<=27) {setActorExpression(d,t,shot,'surprised');C.gesture(d,t,'open',u);}
      if(id===41){setActorExpression(d,t,shot,'happy');C.gesture(d,t,'nod',u);}
      if([3,25,26].includes(id)){focus=id===26?'keys':'actor';setActorExpression(student,t,shot,'surprised',0,-.10);}
    }else if(shot.pose==='failed'){
      const donor=[4,28,29,30].includes(id);
      play(donor?d:student,donor?world.secondary:world.primary,shot,t,u,donor?'paused-donor':'own');
      if(id===30){setActorExpression(d,t,shot,'sad');if(u>.55)C.gesture(d,t,'open',u);}
    }else if(shot.pose==='playmentor'){
      play(d,world.secondary,shot,t,u,'restored');setActorExpression(student,t,shot,'happy');
    }else if(shot.pose==='phone'||shot.pose==='rule'||shot.pose==='tap'||shot.pose==='return'){
      const onTable=id===5||id===32||id===33||id===121;
      propPhone(world,shot,t,u,student,null,onTable);
      if(id===5){focus='two-phone';}
      if(id===16){
        token.group.visible=true;token.group.position.set(.02,2.03,1.35);token.group.rotation.y=0;
        token.token.position.x=.46-.92*u;focus='rule';specialTarget=V(.02,1.72,1.35);
      }
      if(id===24){C.gesture(d,t,'point',u);}
      if(id===33){world.clock.draw('11:00');setActorExpression(student,t,shot,'surprised');}
      if(id===121){setActorExpression(d,t,shot,'sad');}
    }else if(shot.pose==='paper'){
      const owner=[48,49,50,51].includes(id)?d:student;
      let a=world.paperAnchor.clone();
      if(owner===d)a.x=.63;
      propPaper(world,shot,t,u,owner,a,false);
      if(id===20||id===39)world.primary.score.draw(['PRACTICE SCORE','●   ○   ●','CIRCLED NOTE']);
    }else if(shot.pose==='mentor'||shot.pose==='talk'){
      subject=shot.pose==='talk'?student:d;focus='actor';
      if(id===39||id===61||id===62||id===129){propPaper(world,{...shot,paper:id===129?'FINAL ROUND|TOMORROW':'PRACTICE SCORE|CIRCLED NOTE'},t,u,d,V(.64,.94,1.40),false);focus='mentor-paper';}
      if([18,21,22,23,35,36,37,40,61,62].includes(id))setActorExpression(d,t,shot,id===18?'laugh':'happy',-.2,0,[23,40].includes(id)? .5:0);
      if(id>=116)setActorExpression(d,t,shot,id>=128?'focused':'sad',-.24,-.14,[124,129].includes(id)?.4:0);
      C.gesture(subject,t,[124,129,61,40,37].includes(id)?'point':shot.pose==='talk'?'open':'explain',u);
      if(id===123){C.gesture(d,t,'open',u);d.joints.headGroup.rotation.x=.24;}
      if(id===128){propPaper(world,{...shot,paper:'CITY ORCHESTRA|AUDITION FOLDER'},t,u,d,V(.65,.94,1.40),false);focus='mentor-paper';}
      if(id===47){focus='full';}
      if([7,19,22,49,50,60].includes(id)){const detail=({7:'BEGINNER EXERCISE|ONE BAR AT A TIME',19:'PRACTICE BOOK|MARKED EXERCISES',22:'TODAY|NO AUDITIONS',49:'CITY ORCHESTRA|PIANO VACANCY',50:'CITY ORCHESTRA|AUDITION INVITATION',60:'PRACTICE CALENDAR|ONE VISIT / WEEK'})[id];propPaper(world,{...shot,paper:detail},t,u,d,V(.62,.96,1.40));focus='mentor-paper';}
    }else{
      subject=student;focus='actor';
      setActorExpression(student,t,shot,id===8||id===10||id===57||id>=119?'sad':'focused',.10,-.18);
      if(shot.pose==='worry')C.gesture(student,t,'worry',u);
      if(id===31){focus='two';subject=student;}
      if(id===43||id===44){propPaper(world,{...shot,paper:shot.paper},t,u,student);}
      if(id===63){C.gesture(student,t,'nod',u);}
      if(id===53){propPaper(world,{...shot,paper:'YOUR ROUND 10:30|DANIEL 11:00'},t,u,student,null,false);}
      if(id===57){wallet.visible=true;wallet.position.set(-.32,.89,1.4);wallet.rotation.set(-.08,0,0);specialTarget=wallet.position.clone();focus='wallet';}
      if(id===117){propPaper(world,{...shot,paper:'CITY ORCHESTRA|AUDITION FOLDER'},t,u,d,V(.48,.91,1.35),true);focus='paper';}
      if(id===118){propPhone(world,{...shot,screen:'SESSION HISTORY|DANIEL • PIANO'},t,u,student,null,true);}
      if(id===133){propPhone(world,{...shot,screen:shot.screen},t,u,student);}
    }
    if(id>=46&&id<=63)world.clock.draw('10:00');
    else if(id>=116)world.clock.draw('18:30');
    else if(id!==33)world.clock.draw(id>=34?'11:00':'10:00');
  }
  function hall(world,shot,t,u,id){
    const p=world.primary;world.clock.draw(id===68||id<73?'10:15':id>=108?'11:15':id>=103?'11:02':'10:30');
    const backstage=V(-3.62,0,.27);
    stand(student,backstage,t,{yaw:0,expr:'focused'});
    if(id>=73&&id<=80){
      play(student,p,shot,t,u,'borrowed');const jj=jury(world,t,shot,id===80,id===80);audience(world,shot,t,id===80);
      if(shot.pose==='judge'||shot.pose==='applause'){subject=jj[id===77?0:id===78?1:0];focus=shot.pose==='applause'?'applause-wide':'actor';}
      if(id===79){focus='keys';}
      if(id===75||id===76){focus='actor';subject=student;}
    }else if(id===65){
      play(rival,p,shot,t,u,'own');jury(world,t,shot);stand(student,V(-3.2,0,.9),t,{yaw:1.3,expr:'sad'});subject=rival;focus='keys';selectedPiano=p;
    }else if(id===64){
      C.walking(student,t,V(-3.5,0,1.5),V(-3.25,0,.85),u);subject=student;focus='wide';
    }else if(id===68){
      focus='clock';subject=student;
    }else if(shot.pose==='phone'||shot.pose==='tap'||shot.pose==='return'||shot.pose==='rule'){
      let text=shot.screen;
      if(id===107){
        const sec=Math.round(780*(1-u));text='TIME PASSING|'+String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')+' LEFT|STOP LOCKED';
      }
      propPhone(world,{...shot,screen:text},t,u,student);
    }else if(shot.pose==='paper'){
      propPaper(world,shot,t,u,student,null,false);
    }else if(id===109&&world.practice){
      play(student,world.practice,shot,t,u,'own');
    }else {
      subject=student;focus='actor';setActorExpression(student,t,shot,id===83?'happy':id>=87?'sad':'focused',0,-.16);
      C.gesture(student,t,id===83?'open':'worry',u);
      if(id===113||id===115){propPaper(world,{...shot,paper:'FINALIST|CONTESTANT 17'},t,u,student,null,false);if(id===113){selectedPaper.group.position.y-=.16*u;selectedPaper.group.rotation.x=-.45*u;}}
    }
  }
  function orchestra(world,shot,t,u,id){
    const p=world.primary;world.clock.draw('11:00');
    play(formal,p,shot,t,u,'paused-donor');
    const jj=jury(world,t,shot);
    if(id===88){focus='clock';}
    if(id===89||id===96){subject=formal;focus=id===96?'score':'actor';}
    if(shot.pose==='judge'){
      subject=jj[id===93?1:0];focus='actor';
      if(id===97)C.gesture(subject,t,'open',u);
      if(id===100){stand(rival,world.door.clone(),t,{yaw:-.6,expr:'focused'});subject=rival;focus='full';}
    }
    if(id===98){propPaper(world,shot,t,u,jj[0],V(2.35,.91,.0),false);focus='paper';}
    if(id===99){subject=formal;focus='actor';C.gesture(formal,t,'open',u);}
    if(id===101){
      propPaper(world,{...shot,paper:'CITY ORCHESTRA|AUDITION FOLDER'},t,u,formal,V(-2.1,.94,.1),false);focus='mentor-paper';
    }
    if(id===102){
      C.walking(formal,t,V(2.18,0,-1.62),V(2.70,0,-2.22),u,{expr:'sad'});
      stand(rival,V(3.50,0,-2.50),t,{yaw:-.4,expr:'neutral'});subject=formal;focus='two-stage';
    }
  }
  function final(world,shot,t,u,id){
    const p=world.primary;world.clock.draw('15:00');
    stand(student,V(-3.62,0,.27),t,{yaw:0,expr:'focused'});
    if(id===134){focus='wide';}
    else if(id===136){focus='chair';specialTarget=world.visitor.clone().add(V(0,.66,0));}
    else if(id<=144){
      if(shot.pose==='phone'||shot.pose==='tap'||shot.pose==='rule')propPhone(world,shot,t,u,student);
      else if(shot.pose==='paper')propPaper(world,shot,t,u,student);
      else {subject=student;focus='actor';setActorExpression(student,t,shot,'focused',0,-.34);C.gesture(student,t,'worry',u);if(id===143){stand(judgeC,V(1.18,0,-1.15),t,{yaw:0,expr:'neutral'});C.gesture(judgeC,t,'point',u);subject=judgeC;focus='full';}}
    }else if(id===145){
      C.walking(student,t,V(-2.95,0,1.16),V(-2.35,0,.50),u);subject=student;focus='wide';jury(world,t,shot);
    }else if(id>=146&&id<=163){
      play(student,p,shot,t,u,'own');
      const jj=jury(world,t,shot,false,false);audience(world,shot,t,false);
      if(id===163){C.gesture(jj[1],t,'clap');C.gesture(audienceA,t,'clap');}
      if(shot.pose==='judge'){subject=jj[0];focus='actor';}
      if(id===147||id===151){focus='actor';setActorExpression(student,t,shot,'sad',0,-.2);}
      if(id===148){propPaper(world,shot,t,u,jj[0],V(2.45,.91,.08),false);focus='paper';}
      if(id===152){focus='door';specialTarget=world.door.clone().add(V(0,1.11,0));}
      if(id>=153){
        stand(formal,world.door.clone(),t,{yaw:-.66,expr:'neutral',lookX:-.4});
        if(id===153||id===154||id===155){subject=formal;focus=id===153?'full':'actor';setActorExpression(formal,t,shot,'sad',-.18,0);if(id===155)C.gesture(formal,t,'nod',u);}
      }
      if(id===156){p.score.draw(['PRACTICE SCORE','CIRCLED NOTE','●  ○  ●']);focus='score';}
      if(id===158){subject=jj[1];focus='jury-wide';}
      if(id===160||id===161){focus='keys';}
      if(id===163){subject=jj[1];focus='applause-wide';}
    }else if(id>=164&&id<=168){
      jury(world,t,shot);stand(rival,V(1.04,0,-2.05),t,{yaw:0,expr:'happy'});
      stand(student,V(-1.95,0,.45),t,{yaw:.2,expr:'sad'});
      if(id===164||id===166){
        propPaper(world,{...shot,paper:'SCHOLARSHIP WINNER|CONTESTANT 09'},t,u,rival,V(1.78,1.02,-1.28),false);subject=rival;
      }else if(id===165){propPaper(world,shot,t,u,student,V(-1.90,.98,.79),false);}
      else if(id===167){wallet.visible=true;wallet.position.set(-1.86,1.0,.76);wallet.rotation.set(0,0,0);subject=student;focus='wallet';specialTarget=wallet.position.clone();contact.push(...C.holdObject(student,wallet,{two:false}).map(x=>({...x,object:'wallet'})));}
      else{subject=student;focus='actor';setActorExpression(student,t,shot,'sad');}
    }else if(id>=169&&id<=179){
      stand(student,V(-1.96,0,.32),t,{yaw:.45,expr:'sad'});
      stand(formal,V(-.98,0,.48),t,{yaw:-.55,expr:'neutral'});
      subject=shot.pose==='mentor'?formal:student;focus='actor';
      if(id===169){focus='two';}
      if(id===170||id===172||id===175||id===177){
        propPaper(world,shot,t,u,formal,V(-.98,.99,.83),false);focus='mentor-paper';
      }else C.gesture(subject,t,id===176?'open':id===178?'explain':id===179?'worry':'point',u);
      if(id===171||id===177)setActorExpression(formal,t,shot,'neutral',-.25,0,.45);
      if(id===176)setActorExpression(student,t,shot,'sad',.3,0,.44);
    }else{
      play(student,p,shot,t,u,'own');
      // Mentor sits on the same wider bench only after apology/choice; separate offsets.
      if(id>=183)sit(formal,p,t,{offsetX:.47,expr:'neutral',lookX:-.34,lookY:-.22});
      else stand(formal,p.world(V(-1.15,0,-.72)),t,{yaw:p.group.rotation.y+.38,expr:'neutral',lookX:.3});
      if(id===183){focus='two';subject=student;}
      if(id===184){
        propPhone(world,{...shot,screen:'DAILY SESSION UNUSED|60:00 AVAILABLE'},t,u,student,p.world(V(-.58,1.35,.11)),true);
      }
      if(id===185){focus='wide-echo';subject=student;phone.group.visible=true;phone.group.position.copy(p.world(V(-.58,1.35,.11)));phone.group.rotation.set(0,0,0);phone.screen.draw('DAILY SESSION UNUSED|60:00 AVAILABLE');transferState='DAILY SESSION UNUSED|60:00 AVAILABLE';}
    }
  }

  function cameraFor(world,shot,t,u,id){
    const motion=shot.camera.mode, l=shot.camera.lens_mm;
    let target,pos;
    const alt=(id%3)-1;
    const drift=locked(motion)?0:1;
    const r=(id%2?1:-1);
    const performer=selectedPiano??world.primary;
    if(focus==='keys'||focus==='score'){
      const echo=[1,181,182].includes(id),side=echo?1:(id%3===0?-1:1);
      const targetLocal=focus==='score'?V(0,1.31,-.15):echo?V(0,.91,-.26):V(.03,1.04,-.39);
      const cameraLocal=focus==='score'?V(-.69,1.83,-1.15):echo?V(.94,1.60,-.93):V(side*(1.44+Math.abs(alt)*.16),1.64+(id%3)*.12,-.82+(id%2)*.16);
      target=performer.world(targetLocal);pos=performer.world(cameraLocal);
      if(focus==='score')camera.fov=verticalFov(56,width/height);
      else camera.fov=verticalFov(echo?48:l,width/height);
    }else if(focus==='phone'||focus==='paper'||focus==='wallet'||focus==='mentor-paper'){
      target=specialTarget??(selectedPaper?.group.position??phone.group.position);
      const evidence=locked(motion), close=focus==='phone'?(evidence?1.43:2.28):focus==='wallet'?1.28:evidence?1.50:2.21;
      if(!evidence&&focus!=='wallet')target=target.clone().add(V(0,.29,0));
      pos=target.clone().add(V(.13+alt*.22,.14+(id%3)*.10,close));
      camera.fov=verticalFov(focus==='phone'?(evidence?61:48):focus==='wallet'?56:evidence?54:47,width/height);
    }else if(focus==='rule'){
      target=specialTarget;pos=target.clone().add(V(.03,.16,2.70));camera.fov=verticalFov(38,width/height);
    }else if(focus==='chair'||focus==='door'){
      target=specialTarget;pos=target.clone().add(V(.33, .40, 2.20));camera.fov=verticalFov(45,width/height);
    }else if(focus==='clock'){
      target=world.clock.mesh.getWorldPosition(V());pos=target.clone().add(V(.15,.12,1.45));camera.fov=verticalFov(62,width/height);
    }else if(focus==='wide'||focus==='wide-echo'||focus==='jury-wide'||focus==='applause-wide'||focus==='two-stage'||focus==='two-phone'||focus==='two'){
      if(focus==='jury-wide'){target=V(2.4,1.05,.15);pos=V(.32,1.80,3.28);}
      else if(focus==='applause-wide'){target=V(.43,.98,1.39);pos=V(.12,2.65,4.90);}
      else if(focus==='wide-echo'){target=performer.world(V(.10,.98,-.40));pos=performer.world(V(-1.80,2.45,1.65));}
      else if(focus==='two-phone'){target=V(0,1.12,.02);pos=V(.10,2.17,4.30);}
      else if(focus==='two'&&shot.set==='studio'&&id===31){target=V(0,1.0,-.1);pos=V(.35,2.3,4.4);}
      else if(focus==='two'&&id>=169&&id<180){target=V(-1.48,1.16,.41);pos=V(-.8,1.72,3.0);}
      else if(focus==='two'&&id>=180){target=performer.world(V(.18,1.04,-.52));pos=performer.world(V(-1.75,2.32,1.38));}
      else{target=V(-.45,1.02,-.22);pos=V(.6+alt*.70,2.05,4.55);}
      camera.fov=verticalFov(focus==='jury-wide'?32:focus==='applause-wide'?27:30,width/height);
    }else{
      const fp=facePos(subject);
      // Evidence/shock holds use an authored fixed point, not subtly animated head coordinates.
      if(locked(motion))fp.set(subject.root.position.x,subject.root.position.y+(subject.joints.hips.position.y<.6?1.25:1.49),subject.root.position.z);
      target=fp.clone().add(V(0,focus==='full'?-.46:-.13,0));
      const yaw=subject.root.rotation.y;
      // Remain on the subject's front quarter for readable expressions rather than facing the back.
      const off=(id%3-1)*.46;
      const angle=yaw+off;const dist=focus==='full'?3.05:2.22;
      pos=target.clone().add(V(Math.sin(angle)*dist,.23+(id%3)*.10,Math.cos(angle)*dist));
      if(selectedPiano&&['student','daniel-practice','daniel-formal','rival'].includes(subject.root.name)&&[3,25,75,76,89,96,147,151].includes(id)){
        pos=selectedPiano.world(V(-1.45,1.75,.12));
      }
      // Keep face camera safely in open room. This adjustment is fixed per shot,
      // not tied to time and never changes evidence holds.
      pos.z=Math.max(pos.z,-2.59);
      pos.x=Math.max(-4.05,Math.min(4.15,pos.x));
      camera.fov=verticalFov(focus==='full'?39:l,width/height);
    }
    const m=shot.camera.move;
    if(drift){
      pos.add(V(m[0]*u,m[1]*u,m[2]*u));
      pos.add(V(Math.sin(t*4.21+id)*.007,Math.cos(t*3.77+id*.63)*.005,Math.sin(t*2.6)*.005));
    }
    camera.position.copy(pos);camera.lookAt(target);camera.updateProjectionMatrix();
    return {mode:motion,position:pos.toArray(),target:target.toArray(),fov:camera.fov};
  }

  function renderAt(seconds){
    const t=Math.max(0,Math.min(duration,seconds));
    const shot=board.shots.findLast(s=>s.start<=t)??board.shots[0];
    const id=byNumber(shot.id),u=Math.min(1,Math.max(0,(t-shot.start)/(shot.end-shot.start)));
    const world=sets[shot.set];if(!world)throw Error('Unknown set '+shot.set);
    for(const w of Object.values(sets)){
      w.group.visible=w===world;w.primary.reset();w.secondary?.reset();w.practice?.reset();
    }
    for(const c of Object.values(actors))c.root.visible=false;
    for(const o of [phone,green,blue,cream,token])o.group.visible=false;
    wallet.visible=false;contact.length=0;selectedPaper=null;selectedPiano=null;subject=student;focus='actor';specialTarget=null;transferState='';
    scene.background.set(shot.set==='orch'?0x26394c:shot.set==='studio'?0x625b50:0x344a4c);
    key.color.set(shot.cycle===3&&shot.set==='studio'?0xe1bd99:shot.set==='orch'?0xd9dded:0xffe5c0);
    key.intensity=shot.cycle===3&&shot.set==='studio'?2.65:3.25;fill.color.set(shot.set==='orch'?0xaabfd5:0xc4d9e4);rim.intensity=shot.cycle===4?1.35:1.10;
    if(shot.set==='studio')studio(world,shot,t,u,id);
    else if(shot.set==='hall')hall(world,shot,t,u,id);
    else if(shot.set==='orch')orchestra(world,shot,t,u,id);
    else final(world,shot,t,u,id);
    scene.updateMatrixWorld(true);
    const cam=cameraFor(world,shot,t,u,id);
    return {id:shot.id,cycle:shot.cycle,t,pose:shot.pose,screen:transferState,ruleState:shot.ruleState,focus,camera:cam,actors:Object.values(actors).filter(c=>c.root.visible).map(c=>({name:c.root.name,position:c.root.position.toArray()})),contacts:contact.map(x=>({...x})),keys:contact.filter(x=>x.object==='keyboard').map(x=>({actor:x.actor,key:x.key,pressure:x.pressure}))};
  }
  return {scene,camera,renderAt,meta:{duration,width,height,shots:board.shots.length,provisional:true}};
}
