import * as T from "three";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const ease=x=>{let t=T.MathUtils.clamp(x,0,1);return t*t*(3-2*t);};
const bump=x=>Math.sin(Math.PI*T.MathUtils.clamp(x,0,1));
const mix=(a,b,t)=>T.MathUtils.lerp(a,b,t);
const A=(n,k)=>n===k;
// Per-shot expression cues: earned changes after the visual evidence, no future-clue information.
export function expressionCue(name,n,u,t){
 let alarm=0,shock=0,relief=0,headTurn=.03*Math.sin(t*.9+name.length),lookUp=0;
 if(name==="hero"){
  if(n===1){shock=.23*ease((u-.5)/.42);alarm=.16*ease((u-.6)/.4);headTurn=.15*ease((u-.43)/.4);}
  if(n===2||n===3){shock=.64;alarm=.43;headTurn=.09*Math.sin(u*2.8);}
  if(n===5||n===6||n===7){alarm=.78*ease(u+.32);shock=.6;}
  if(n>=11&&n<=15){alarm=.37;headTurn=.20*Math.sin(u*Math.PI);}
  if(n>=16&&n<=24){alarm=.30;headTurn=.2;lookUp=-.11;}
  if(n===25||n===26){alarm=.59;headTurn=.04;}
  if(n===27||n===28){alarm=.74;shock=.82;headTurn=-.10;}
  if(n>=30&&n<=37){alarm=.55+.12*bump(u);}
  if(n===39||n===40){alarm=.4;shock=.27;}
  if(n===41||n===43){shock=.31;alarm=.26;}
  if(n===57||n===58||n===59){alarm=.56;headTurn=-.11;lookUp=-.08;}
  if(n>=60&&n<=67){alarm=.2*(1-ease(u));headTurn=.16;lookUp=-.13;}
  if(n>=68&&n<=72){relief=.28+.45*ease(u);lookUp=.08;}
  if(n>=73){relief=n<77?.12:.46+.10*ease(u);headTurn=.07*Math.sin(Math.PI*u);}
 }else if(name==="mourner"&&n>=5&&n<=7){alarm=.73;shock=.5;}
 else if(name==="aunt"&&n>=11&&n<=15){alarm=.29;headTurn=-.18;}
 else if(name==="mother"){alarm=n>=31&&n<=59?.3:.12;headTurn=-.09*Math.sin(Math.PI*u);lookUp=-.08;if(n>=66&&n<=72)relief=.46;}
 else if(name==="lucy"&&n>=60&&n<=72){headTurn=.12*Math.sin(u*2.8);lookUp=.13;relief=n>=70?.62:0.08;}
 else if(name==="mechanic"&&n>=78){relief=.42;headTurn=.1;}
 else if(name.startsWith("guest")){headTurn=.10*Math.sin(t*.4+name.length);lookUp=-.2;}
 return {alarm,shock,relief,headTurn,lookUp};
}
export const ACTING_INTENT=[
"Approach; eyes find the poster, footfall slows into a stop.","Lean and reach toward own name, keep it visible.","Eyes turn to the grieving figure through entrance.","Enter, glance toward mourners.","Mourner loses bouquet; hand recoils.","Stunned mourner recognizes him.","Daniel pivots toward coffin.","Establish quiet homeward travel.","Slow arrival memory.","Regret: hands pause, chin lowers.",
"Aunt tries to steer Daniel by the wrist.","Aunt whispers and withdraws hand.","Daniel pulls back to question.","Aunt glances toward hall.","Aunt points toward mother's seat.","Daniel bends to inspect guestbook, prepares page.","His gaze rises from unfamiliar names.","Page turns and exposes mechanic clue.","Daniel recoils at the contradiction.",
"Mechanic crosses into conversation.","Mechanic reaches in friendly explanation.","Daniel freezes in disbelief.","Daniel steps forward to ask.","Mechanic answers evenly.","Photo physically supported at edges by mechanic.","Scar-focused evidence; Daniel leans in.","Daniel looks up in stunned recognition.","Hold face; no generic gesture.","He drops his eyes before deciding.",
"Daniel moves toward the same front-row chair.","Daniel lowers himself near mother.","Mother reaches for Daniel's hand.","Mother answers from seated height.","Daniel rises to demand explanation.","Mother folds hands and looks away.","Daniel takes a restrained, anxious step.","Daniel spreads one palm toward records.","Mother stands using chair, leads onward.",
"Mother touches certificate corner, Daniel studies name.","Return to the misleading notice; no premature correction.","Daniel questions with one hand open.","Mother raises phone for him to see.","Daniel lowers hand, reacts to daughter.","Mother nods and explains.","Garage workbench actions, contextual props.","Mechanic points at work while Aaron inspects it.","Twins stand side-by-side before comparison.","Child's hand briefly lifts as he seeks approval.","Twin reacts to brother's pose.",
"Mother lowers gaze before illness memory.","Hospital quiet: patient settles into chair.","Mother touches Aaron's hand, patient listens.","Earlier memorial under false name.","Mother raises different phone profile.","She stops, shoulders settle.","Daniel studies phone then faces mother.","Daniel touches chest, hurt.","Mother folds hands in regret.","Mother opens palm, then holds still.",
"Lucy takes two hesitant steps into the room with service program.","She asks, program held low.","Daniel lowers to her eye-level.","Lucy looks up at family resemblance.","Lucy turns the program to reveal drawing.","Child questions while holding program.","Mother starts; Daniel gently signals to let him speak.","Daniel lowers into a supported kneel.","Lucy reacts to contradictory names.","Daniel answers quietly at child height.","Daniel settles on floor and supports twin photo.","Child leans toward photo, brother gives pirate gesture.","Shared smile and pause.",
"Daniel walks down aisle to memorial.","He reaches and turns board, no name prematurely visible.","Hold on corrected name.","Return to hand releasing notice.","Open palm addresses gathered mourners.","Mechanic raises hand; attendees turn.","Mechanic offers affirmation.","Guests turn toward each other, gentle nods.","Daniel listens, hands relax.","Coffin as emotional reminder.","Daniel turns to leave.","Quiet final reflection and lowered shoulders."
];
export function createStoryActing({T:THREE,groups,actors,props,poseActor,placeActor}){
 const [outside,hall,corridor,office,garage,childhood,hospital]=groups;
 // Low-poly rough, rain-darkened route: irregular shallow facets reflect the existing sconce hue, not mirror realism.
 const wetGroup=new THREE.Group();outside.add(wetGroup);
 const wetMat=new THREE.MeshStandardMaterial({color:0x263b47,roughness:.31,metalness:.08,transparent:true,opacity:.46,depthWrite:false,flatShading:true});
 const glintMat=new THREE.MeshBasicMaterial({color:0xcba86e,transparent:true,opacity:.15,depthWrite:false});
 for(let i=0;i<17;i++){let a=1.8+i*2.17,cx=-4.4+(i%7)*1.27,cz=-.85+Math.floor(i/7)*1.48+.20*Math.sin(a),w=.31+.30*(.5+.5*Math.sin(a)),d=.18+.20*(.5+.5*Math.cos(a));const shape=new THREE.Shape();for(let j=0;j<6;j++){let q=j*Math.PI/3,rr=.8+.15*Math.sin(i*3+j*2);let x=Math.cos(q)*w*rr,z=Math.sin(q)*d*rr;j===0?shape.moveTo(x,z):shape.lineTo(x,z);}shape.closePath();let mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),wetMat);mesh.rotation.x=-Math.PI/2;mesh.position.set(cx,.049,cz);wetGroup.add(mesh);if(i%4===0){let gl=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,.026),glintMat);gl.rotation.x=-Math.PI/2;gl.position.set(cx,.052,cz);wetGroup.add(gl);}}
 // Props support action rather than decoration: hinge page, pencil, tissue, and wrench.
 const paperMat=new THREE.MeshStandardMaterial({color:0xe6d8b7,roughness:.91,side:THREE.DoubleSide,flatShading:true});
 const pagePivot=new THREE.Group();corridor.add(pagePivot);pagePivot.position.copy(props.book.position).add(V(0,.036,0));const pg=new THREE.Mesh(new THREE.PlaneGeometry(.24,.34),paperMat);pg.rotation.x=-Math.PI/2;pg.position.x=.12;pagePivot.add(pg);pagePivot.visible=false;
 const pencil=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.22,6),new THREE.MeshStandardMaterial({color:0x806b45,flatShading:true}));pencil.rotation.z=Math.PI/2;corridor.add(pencil);pencil.position.copy(props.book.position).add(V(.33,.035,.05));
 const tissue=new THREE.Mesh(new THREE.BoxGeometry(.12,.09,.016),paperMat);hall.add(tissue);tissue.visible=false;
 const wrench=new THREE.Group();garage.add(wrench);const iron=new THREE.MeshStandardMaterial({color:0x838c88,roughness:.67,metalness:.18,flatShading:true});const stem=new THREE.Mesh(new THREE.BoxGeometry(.035,.19,.026),iron);wrench.add(stem);for(let i of [-1,1]){let head=new THREE.Mesh(new THREE.BoxGeometry(.041,.073,.026),iron);head.position.set(i*.026,.117,.0);head.rotation.z=i*.31;wrench.add(head);}wrench.visible=false;
 const basePhone=props.phoneBase.position.clone(),baseScreen=props.phone.position.clone();
 const contacts=[];
 let dropPoint=null;
 function local(name,x,y,z){const a=actors[name];a.root.updateMatrixWorld(true);return a.root.localToWorld(V(x,y,z));}
 function safe(name,idx,want){const a=actors[name],sh=a.arms[idx].shoulder.getWorldPosition(V(0,0,0));const d=want.clone().sub(sh),cap=.58*a.root.scale.x;return sh.clone().add(d.clampLength(.05,cap));}
 function doPose(name,opts){poseActor(name,opts);}
 function reach(name,idx,want,id,opts={}){const a=actors[name];const q=safe(name,idx,want);const targets=idx===0?[q,undefined]:[undefined,q];doPose(name,{...opts,targets});const hand=a.arms[idx].hand.getWorldPosition(V(0,0,0));contacts.push({id,name,arm:idx,desired:hand.distanceTo(want),solved:hand.distanceTo(q),clamp:q.distanceTo(want),target:want.toArray(),hand:hand.toArray()});return hand;}
 function gripPair(name,left,right,id,opts={}){const a=actors[name];const q0=safe(name,0,left),q1=safe(name,1,right);doPose(name,{...opts,targets:[q0,q1]});[left,right].forEach((want,i)=>{const hand=a.arms[i].hand.getWorldPosition(V(0,0,0));const q=i?q1:q0;contacts.push({id,name,arm:i,desired:hand.distanceTo(want),solved:hand.distanceTo(q),clamp:q.distanceTo(want),target:want.toArray(),hand:hand.toArray()});});}
 function gaze(name,target,opts={}){if(!actors[name].root.visible)return;const a=actors[name],root=a.root.position;const dyaw=Math.atan2(target.x-root.x,target.z-root.z)-a.root.rotation.y;const yaw=Math.atan2(Math.sin(dyaw),Math.cos(dyaw));doPose(name,{gaze:T.MathUtils.clamp(yaw*.72,-.72,.72),...opts});}
 function lean(name,targ,amt=.1){gaze(name,targ,{bend:amt,nod:.05});}
 function reset(){contacts.length=0;dropPoint=null;pagePivot.visible=false;tissue.visible=false;wrench.visible=false;props.phoneBase.position.copy(basePhone);props.phoneBase.rotation.set(0,0,0);props.phone.position.copy(baseScreen);props.phone.rotation.set(-Math.PI/2,0,0);}
 function apply({n,set,u,t,subject,partner,insert}){
  reset();const p=ease(u),half=bump(u);
  // Always communicate eye-line between human participants, without generic body swings.
  if(actors[subject]?.root.visible&&actors[partner]?.root.visible){gaze(subject,actors[partner].root.position,{nod:[28,33,55,84].includes(n)?0:.035*Math.sin(u*Math.PI)});gaze(partner,actors[subject].root.position,{nod:.035*half});}
  if(set===0&&n===1){let k=ease(u/.66),turn=ease((u-.55)/.38);placeActor("hero",-1.65+3.3*k,-.6-1.45*k,mix(1.85,2.13,turn),u<.66?3.6*k:0,{bend:.026+.03*turn,gaze:.35*turn,nod:-.10*turn});}
  if(n===2){placeActor("hero",1.92,-2.27,2.15,0,{bend:.10*half,gaze:.22,nod:.12});const goal=V(2.19,1.28,-2.62);reach("hero",1,goal,"mirror-name-edge",{bend:.08*half,nod:.14});}
  if(set===1&&[3,4,5,6,7,30,31,37,38,73,74,75,76,77,78,79,80,81,82,83,84].includes(n)){
   for(const [name,x,z,off] of [["guestA",-2.75,.05,0],["guestB",2.98,2.32,.4]]){placeActor(name,x,z,Math.PI+.08*Math.sin(t*.46+off),0,{sit:true,height:.54,bend:.08,nod:.12+.08*Math.sin(t*.61+off)});const a=actors[name],mid=a.root.localToWorld(V(0,.80,.31));gripPair(name,mid.clone().add(V(.055,0,0)),mid.clone().add(V(-.055,0,0)),"quiet-guest-hands",{sit:true,height:.54,bend:.09,nod:.10});}
  }
  if(n===3||n===4){const a=actors.mother;const hand=local("mother",-.14,1.17,.15);reach("mother",0,hand,"mother-grief-tissue",{sit:true,height:.54,bend:.14,nod:.20});tissue.visible=true;tissue.position.copy(a.arms[0].hand.getWorldPosition(V(0,0,0))).add(V(.01,.03,.025));tissue.rotation.y=a.root.rotation.y;}
  if(n===5){placeActor("hero",-.70+.12*p,1.2,2.0,0,{bend:-.09*half,nod:-.08});const a=actors.mourner,release=local("mourner",-.20,1.10,.32);const recoil=ease((u-.34)/.44);let goal=release.clone().lerp(local("mourner",-.30,1.44,.10),recoil);reach("mourner",0,goal,"bouquet-hand",{bend:-.08*recoil});dropPoint=release;}
  if(n===6){reach("mourner",1,local("mourner",.16,1.37,.20),"recognition-hand",{bend:-.06,nod:-.07});}
  if(n===7){placeActor("hero",-.6+.3*p,1.14,mix(2.12,Math.PI,ease(u)),.3*p,{bend:.04, gaze:.2});}
  if(n>=8&&n<=10){if(n===10)doPose("hero",{walk:0,bend:.065,nod:.18});}
  if(n===11){placeActor("hero",-.83+.34*p,-1.45+.18*p,.40,0,{bend:-.03});placeActor("aunt",.15-.05*p,-1.23,-1.0,0,{bend:.09});const wrist=local("hero",.31,.98,.11);reach("hero",1,wrist,"hero-wrist",{bend:-.03});const h=actors.hero.arms[1].hand.getWorldPosition(V(0,0,0));const amount=ease(u/.22)*(1-ease((u-.76)/.24));let goal=local("aunt",-.19,1.08,.15).lerp(h,amount);reach("aunt",0,goal,"aunt-wrist-guidance",{bend:.09,nod:.12});}
  if(n===12){reach("aunt",0,local("aunt",-.10,1.36,.15),"hushed-warning",{bend:.08});}
  if(n===13){reach("hero",1,local("hero",.22,1.17,.29),"question-palm",{bend:-.04});}
  if(n===14||n===15){gaze("aunt",V(0,1.3,-3.4),{nod:.06});if(n===15)reach("aunt",1,local("aunt",.24,1.26,.38),"route-indication",{});}
  if(n===16||n===18){
   placeActor("hero",.72,-1.99,Math.PI+.05,0,{bend:.19,nod:.26});const edge=V(.54,1.09,-2.42);reach("hero",1,edge,"guestbook-edge",{bend:.17,nod:.24});const pageU=n===18?ease(u/.32):ease((u-.74)/.26);let turning=n===18&&u<.33||n===16&&u>.74;
   pagePivot.visible=turning;pagePivot.rotation.z=Math.PI*.92*pageU;if(turning){const q=pagePivot.localToWorld(V(.22,.015,.15));reach("hero",0,q,"guestbook-page",{bend:.17,nod:.24});}}
  if(n===17||n===19){doPose("hero",{bend:-.07,nod:-.12,gaze:.12});}
  if(n===20){placeActor("mechanic",1.7-1.1*p,-1.5,-1.35,1.1*p,{bend:.01});}
  if(n===21||n===23||n===24){const who=n===23?"hero":"mechanic";reach(who,n===23?1:0,local(who,n===23?.24:-.25,1.16,.34),"open-explanation",{bend:.03});}
  if(n===22||n===28){doPose("hero",{gaze:0,nod:-.12,bend:-.03});}
  if(n===25||n===26){
   placeActor("mechanic",.61,-1.48,-.32,0,{bend:.02});
   const center=local("mechanic",0,1.25,.37);props.mechanicPhoto.scale.set(.70,.70,1);props.mechanicPhoto.position.copy(center);props.mechanicPhoto.rotation.y=-.12;
   const left=center.clone().add(V(-.21,-.10,-.02)),right=center.clone().add(V(.21,-.10,-.02));gripPair("mechanic",left,right,"garage-photo-edges",{bend:.02,nod:.08});
   lean("hero",center,.11);insert={pos:center.clone(),size:n===26?.92:1.02};
  }
  if(n===27||n===29){doPose("hero",{bend:n===27?-.07:.11,nod:n===27?-.13:.20,gaze:.22});}
  if(n===30){placeActor("hero",-1.26+.85*p,-.95-.5*p,.8,.97*p,{bend:.04});}
  if(n===31||n===32||n===33){
   placeActor("hero",-.37,-1.33,.72,0,{bend:.12,nod:.16});const a=actors.mother;gaze("mother",actors.hero.root.position,{sit:true,height:.54,nod:-.12});
   if(n===32){const center=V(.03,1.01,-1.34);reach("hero",1,center,"reassurance-hand",{bend:.18,nod:.16});const h=actors.hero.arms[1].hand.getWorldPosition(V(0,0,0));reach("mother",0,h,"mother-holds-hand",{sit:true,height:.54,bend:.1});}
  }
  if(n===34||n===36||n===37){doPose("hero",{bend:-.055,nod:-.05});reach("hero",1,local("hero",.20,1.25,.35),"records-question",{bend:-.03});}
  if(n===35||n===58){const mid=local("mother",0,1.00,.21);gripPair("mother",mid.clone().add(V(-.058,0,0)),mid.clone().add(V(.058,0,0)),"mother-folded-hands",{bend:.10,nod:.18});}
  if(n===38){const h=.54+.34*ease(u/.58);placeActor("mother",.45+.25*ease((u-.7)/.3),-1.65,-.65,0,{sit:u<.46,height:h,bend:.13*(1-p),nod:.1});}
  if(n===39){placeActor("mother",.76,-1.80,Math.PI,0,{bend:.14,nod:.21});reach("mother",0,V(.85,1.01,-2.31),"certificate-corner",{bend:.13,nod:.2});placeActor("hero",-.46,-1.48,2.5,0,{bend:.13,nod:.26});}
  if(n===41||n===57){reach("hero",1,local("hero",.10,1.24,.16),"hurt-self-touch",{bend:.07,nod:.14});}
  if(n===42||n===54){
   placeActor("mother",.79,-1.48,-.65,0,{bend:.02,nod:.12});
   const center=local("mother",-.13,1.23,.37);props.phoneBase.position.copy(center);props.phoneBase.rotation.x=Math.PI/2;props.phoneBase.rotation.y=0;props.phone.position.copy(center).add(V(0,0,.047));props.phone.rotation.set(0,0,0);
   reach("mother",0,center.clone().add(V(-.01,-.15,-.035)),"phone-base",{bend:.02,nod:.10});gaze("hero",center,{bend:.09,nod:.15});insert={pos:props.phone.position.clone(),size:.76};
  }
  if(n===43||n===55||n===56){gaze("hero",actors.mother.root.position,{bend:.06,nod:n===43?-.12:.17});}
  if(n===44||n===50||n===59){reach("mother",1,local("mother",.18,1.16,.32),"mother-explains",{bend:.06,nod:.1});}
  if(n===45||n===46){placeActor("aaron",.72,-1.55,1.28,0,{bend:.13,nod:.15});reach("aaron",1,local("aaron",.23,1.06,.35),"car-inspection",{bend:.13});const hp=local("mechanic",-.25,1.10,.26);reach("mechanic",0,hp,"tool-hand",{bend:.04});wrench.visible=true;wrench.position.copy(actors.mechanic.arms[0].hand.getWorldPosition(V(0,0,0))).add(V(0,.065,.03));wrench.rotation.z=-.48+.2*half;}
  if(n>=47&&n<=49){const nme=n===48?"boyA":"boyD";gaze(nme,actors[nme==="boyA"?"boyD":"boyA"].root.position,{bend:.04,nod:.13});reach(nme,1,local(nme,.19,1.23,.31),"childhood-twin-gesture",{bend:.04,nod:.12});}
  if(n===51||n===52){const a=actors.aaron;doPose("aaron",{sit:true,height:.52,bend:.15,nod:.20});if(n===52){const hand=local("aaron",-.15,.96,.23);reach("aaron",0,hand,"patient-hand",{sit:true,height:.52,bend:.15});const h=a.arms[0].hand.getWorldPosition(V(0,0,0));placeActor("mother",.58,-.98,1.20,0,{height:.78,bend:.16,nod:.14});reach("mother",1,h,"mother-patient-comfort",{height:.78,bend:.16});}}
  if(n===60){placeActor("lucy",1.42-.97*p,1.24-1.34*p,-.52,1.64*p,{bend:.025,nod:-.12});}
  if(n>=60&&n<=65){
   const a=actors.lucy;const center=local("lucy",0,1.16,.34);props.art.visible=true;props.art.position.copy(center);props.art.scale.set(.52,.52,1);props.art.rotation.set(0,n===64?(1-ease(u/.30))*Math.PI/2:0,0);
   if(n===64&&u<.30)props.art.material.map=props.programCover;else if(n>=64)props.art.material.map=props.drawing;else props.art.material.map=props.programCover;
   gripPair("lucy",center.clone().add(V(-.17,.025,-.02)),center.clone().add(V(.17,.025,-.02)),"program-edges",{bend:.03,nod:.12});
   if(n===64)insert={pos:center.clone(),size:.75};
  }
  if(n===66){reach("hero",1,local("hero",.23,1.34,.21),"let-child-speak",{bend:.05});}
  if(n>=67&&n<=69){
   const height=n===67?mix(.88,.53,ease(u/.65)):.53;
   placeActor("hero",-.68,-.15,.97,0,{height,kneel:height<.72,bend:.12,nod:.12});gaze("hero",actors.lucy.root.position,{height,kneel:height<.72,bend:.12});if(n===69){reach("hero",1,local("hero",.19,.97,.30),"gentle-palm",{height,kneel:true,bend:.12});}
  }
  if(n===70||n===71){const center=props.twin.position.clone();gripPair("hero",center.clone().add(V(-.26,-.13,-.07)),center.clone().add(V(.26,-.13,-.07)),"twin-photo-edges",{sit:true,height:.33,bend:.04,nod:.1});gaze("lucy",center,{bend:.07,nod:.15});}
  if(n===72){doPose("hero",{sit:true,height:.33,bend:.06,nod:.10*half});gaze("lucy",actors.hero.root.position,{bend:.04,nod:.08*half});}
  if(n===73){placeActor("hero",-.28-.7*p,1.44-3.53*p,Math.PI+.1,3.60*p,{bend:.03,nod:.06});}
  if(n===74||n===76){const center=props.hallNotice.position.clone();const target=center.clone().add(V(.43,-.14,.04));reach("hero",0,target,"memorial-edge",{bend:.11,nod:.12});}
  if(n===77){placeActor("hero",-.94,-2.13,.15,0,{bend:.02});reach("hero",1,local("hero",.35,1.26,.36),"address-open-palm",{bend:.02,nod:.05});}
  if(n===78){reach("mechanic",0,local("mechanic",-.32,1.43+.12*p,.19),"mechanic-raised-hand",{nod:.04});}
  if(n===79){doPose("mechanic",{bend:.05,nod:.16*half});gaze("hero",actors.mechanic.root.position,{bend:.03});}
  if(n===80||n===81){gaze("hero",actors.mechanic.root.position,{bend:.03,nod:.10*half});}
  if(n===82){gaze("hero",V(0,1,-3.3),{bend:.07,nod:.21});}
  if(n===83){placeActor("hero",-.87-.25*p,-2.07+.36*p,.2+.60*p,.44*p,{bend:.06});}
  if(n===84){doPose("hero",{walk:0,bend:.035,nod:.14*ease(u)});}
  return {insert,dropPoint,contacts:contacts.map(c=>({...c})),intent:ACTING_INTENT[n-1]};
 }
 return {apply};
}
