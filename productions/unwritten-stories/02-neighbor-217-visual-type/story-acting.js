
import * as T from "three";
import {facetLettering,materialFacets} from "./scene-type.js";
const V=(x,y,z)=>new T.Vector3(x,y,z),ease=x=>{let t=T.MathUtils.clamp(x,0,1);return t*t*(3-2*t)},mix=T.MathUtils.lerp;
const bump=x=>Math.sin(Math.PI*T.MathUtils.clamp(x,0,1));
export function expressionCue(name,n,u,t){
 let a=0,s=0,r=0,head=.025*Math.sin(t*1.1+name.length),look=0;
 if(name==="evan"){
  if(n<=13){a=.14+.20*bump(u);head=(n===9||n===13?.12:-.06)*bump(u);look=n===13?-.13:0}
  if(n>=21&&n<=26){a=.23;head=.18*bump(u)}
  if(n>=27&&n<=33){a=.26+.16*bump(u);look=-.06}
  if(n>=37&&n<=45){a=n===45?.66:.39+.15*bump(u);s=n===43?.26:0;head=-.10;look=-.06}
  if(n===48||n===49){a=.34*(1-ease(u));head=.08}
  if(n>=51&&n<=54){a=.14;head=.15*bump(u);look=-.16}
  if(n===60||n===61||n===62){a=.19;look=-.08}
  if(n>=67&&n<=72){s=.54;a=.38;look=-.12}
  if(n>=73&&n<=87){a=.10*(1-ease(u));head=-.07;look=-.06;if(n>=82)r=.26}
  if(n>=88&&n<=91){a=.14;head=.08*bump(u)}
  if(n>=92){r=.58;look=.06}
 }else if(name==="bell"){
  if(n===4||n===6||n===7||n===10){a=.16+.18*bump(u);head=.07*bump(u)}
  if(n===11){r=.30;look=-.04}
  if(n===16||n===17||n===19){r=.24;head=.05;look=-.05}
  if(n===22||n===25){a=.24}
  if(n===35||n===36){a=.11;look=-.12}
  if(n>=38&&n<=43){a=mix(.34,.79,ease(u));head=.16*bump(u);look=-.05}
  if(n>=44&&n<=47){a=.86;s=n===47?.50:.22;head=-.06;look=-.10}
  if(n===48||n===49||n===50){a=.42*(1-ease(u));r=.55*ease(u);look=-.08}
  if(n>=57&&n<=66){r=.11;look=-.08}
  if(n>=67&&n<=78){a=.27+.16*bump(u);s=.16;head=-.10;look=-.16}
  if(n>=81&&n<=87){r=.24+.16*ease(u);look=-.08}
  if(n>=92){r=.54;look=.02}
 }else if(name==="manager"&&n>=27&&n<=33){a=.18;head=n===31?.24:-.06;look=-.08}
 else if(name==="oliver"){r=.30;head=.07*bump(u)}
 return {alarm:a,shock:s,relief:r,headTurn:head,lookUp:look}
}
export const PROBE_SHOTS=[1,2,3,4,5,6,7,10,11,12,13,16,17,18,19,20,21,22,23,24,25,26,27,29,30,31,32,33,34,35,36,37,38,39,40,42,43,44,45,46,47,48,49,50,51,53,54,55,56,57,58,60,61,62,63,64,65,66,67,68,69,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94];
export function createStoryActing({groups,actors,props,box,tex,card,person,quoteWords}){
 const {hall,evan:er,bell:br,memory}=groups,{ed,bd,photo,missedBody,missedCard,memo,clockCard,clock16,clock17,fuse,movingBox,breadBox,hallMat,food}=props;
 // Extra visible room number plates are mounted on the actual moving door leaves, not text overlays.
 for(const [d,side,num] of [[ed,-1,"12"],[bd,1,"11"]]){
  const plaque=document.createElement("canvas");plaque.width=256;plaque.height=128;const pc=plaque.getContext("2d");pc.fillStyle="#524333";pc.fillRect(0,0,256,128);materialFacets(pc,256,128,"plaque");pc.strokeStyle="#c6a878";pc.lineWidth=4;pc.beginPath();pc.moveTo(12,5);pc.lineTo(244,5);pc.lineTo(251,12);pc.lineTo(251,116);pc.lineTo(244,123);pc.lineTo(12,123);pc.lineTo(5,116);pc.lineTo(5,12);pc.closePath();pc.stroke();facetLettering(pc,num,128,102,{height:76,maxWidth:206,color:"#fff1d6",style:"plaque",tracking:1.8});let pt=new T.CanvasTexture(plaque);pt.colorSpace=T.SRGBColorSpace;
  box(d,-side*.103,1.85,.47,.035,.21,.34,0x574635);
  card(d,-side*.124,1.85,.47,.315,.185,pt,0,side<0?Math.PI/2:-Math.PI/2);
 }
 // Small hallway shoe rack behind the door swing, away from the shared through-route.
 box(hall,1.55,.15,1.44,.27,.075,.68,0x6e5a46);box(hall,1.55,.40,1.44,.27,.075,.68,0x82694f);
 for(const z of [1.15,1.73])box(hall,1.60,.21,z,.26,.42,.05,0x51493e);
 for(let i=0;i<4;i++){let z=1.20+i*.148,y=i%2?.45:.20;let shoe=box(hall,1.53,y,z,.19,.075,.11,i<2?0x343a38:0x786a53);shoe.rotation.y=.08;box(hall,1.48,y+.041,z,.085,.055,.11,i<2?0x474c43:0x9c8964)}
 // Evan's interior door is positioned against the side wall, clear of existing furniture.
 const doorFrame=box(er,-2.985,1.12,1.18,.11,2.23,.99,0x6f5e50);
 box(er,-2.905,1.12,1.18,.035,1.99,.84,0x746c59);
 for(const z of [.66,1.70])box(er,-2.90,1.14,z,.16,2.27,.09,0x9a826b);
 box(er,-2.90,2.28,1.18,.15,.10,1.12,0x9a826b);
 const inHandle=box(er,-2.84,1.05,1.50,.10,.075,.095,0xc2a574);
 // A further family picture intentionally appears only after the original mother/son photo is identified.
 const frame=box(br,-2.12,1.52,-2.78,.27,.33,.065,0x6d503a);
 const second=card(br,-2.12,1.52,-2.744,.225,.29,photo.material.map);
 const lamps=[];hall.traverse(o=>{if(o.isPointLight)lamps.push({o,base:o.intensity})});
 const state={contacts:[],pairs:[],active:[],intent:""};
 // Preserve last actor pose so each intentional gaze or reach can merge with preceding shot blocking.
 for(const a of Object.values(actors)){
  const old=a.pose.bind(a);a.pose=(t,p={})=>{a._last={...p,targets:p.targets?[...p.targets]:undefined};return old(t,p)};
 }
 let currentT=0,currentShot;
 const local=(name,x,y,z)=>actors[name].root.localToWorld(V(x,y,z));
 function set(name,p={}){let a=actors[name];if(!a.root.visible)return;a.pose(currentT,{...a._last,...p,targets:p.targets??a._last?.targets??[]})}
 function change(name,x,z,yaw,p={}){let a=actors[name];a.root.visible=true;a.root.position.set(x,0,z);a.root.rotation.y=yaw;a.root.updateMatrixWorld(true);let words=a._last?.words??[];a.pose(currentT,{...p,words:p.words??words})}
 function reach(name,which,target,label,p={},kind="contact"){
  let a=actors[name];if(!a.root.visible)return;
  let targets=[...(a._last?.targets??[])];targets[which]=target.clone();set(name,{...p,targets});
  let wrist=a.arms[which].hand.getWorldPosition(V(0,0,0));state.contacts.push({name,hand:which,label,kind,error:wrist.distanceTo(target),target:target.toArray(),actual:wrist.toArray()});
 }
 function pair(name,left,right,label,p={}){set(name,{...p,targets:[left,right]});const a=actors[name];for(let i=0;i<2;i++){let target=i?right:left,wrist=a.arms[i].hand.getWorldPosition(V(0,0,0));state.contacts.push({name,hand:i,label:label+"-"+i,kind:"contact",error:wrist.distanceTo(target),target:target.toArray(),actual:wrist.toArray()})}}
 function gazeAt(name,target,p={}){
  const a=actors[name];if(!a.root.visible)return;let lp=a.root.worldToLocal(target.clone()),angle=Math.atan2(lp.x,Math.max(.13,lp.z));let g=T.MathUtils.clamp(angle,-.28,.28);set(name,{gaze:g,nod:p.nod??.02,...p})
 }
 function face(name,target,p={}){const a=actors[name],d=target.clone().sub(a.root.position);a.root.rotation.y=Math.atan2(d.x,d.z);a.root.updateMatrixWorld(true);set(name,p)}
 const viewAt=(x,y,z,cx,cy,cz)=>({target:V(x,y,z),pos:V(cx,cy,cz)});
 const e=actors.evan,b=actors.bell,m=actors.manager;
 const phoneStart=missedBody.position.clone(),phoneCardStart=missedCard.position.clone();
 function apply(n,u,p,view,t,shot){
  const originalRecipe=view.recipe;
  currentT=t;currentShot=shot;state.contacts=[];state.pairs=[];state.active=[];state.intent=shot.act;
  frame.visible=second.visible=n>=64&&n<=87||n>=93;
  missedBody.position.copy(phoneStart);missedCard.position.copy(phoneCardStart);
  for(let {o,base} of lamps){let flicker=[1,38,43,47].includes(n)?1-.10*bump((u*2)%1)-.025*Math.sin(t*9):1;o.intensity=base*flicker}
  // Initial suspense: lean toward the familiar door and pull back on hearing the knock.
  if(n===1){change("evan",-.88-.14*ease(u/.66),.12,-1.44,{bend:.075*ease(u/.65),nod:-.06,words:[]});gazeAt("evan",V(-1.65,1.48,.20),{bend:.06});}
  if(n===2||n===3){
    change("evan",2.27,-.74,Math.PI/2,{bend:.06,nod:.04});
    const a=V(2.65,1.62-.06*p,-.73);reach("evan",0,a,"breaker-toggle",{bend:.07,nod:.12});
    if(n===3)view=viewAt(2.68,1.61,-.73,2.48,1.82,-.18)
  }
  // Distinct knock beats: initial three, then measured, then urgent; the wrist follows the door's surface.
  if([4,38,43].includes(n)){
    const cycles=n===4?3:n===38?2:4,beat=Math.pow(Math.sin(Math.PI*cycles*u),4),x=-1.51+.18*(1-beat);
    change("bell",-1.09-.08*beat,.10,-Math.PI/2,{bend:.11*beat,nod:-.02,words:quoteWords(shot)});
    const anchor=V(x,1.29+.025*Math.sin(Math.PI*cycles*u),.26);
    reach("bell",1,anchor,"knuckle-door-cycle",{bend:.08*beat},beat>.65?"contact":"gesture");
    if(n===43)view=viewAt(-1.37,1.27,.21,-.61,1.55,-.54);
  }
  // Evan grips moving handle, follows its swing, releases when it opens and steps into the frame.
  if(n===5||n===48){
   let open=ease(u/.60),grip=u<.60;ed.rotation.y=-1.10*open;ed.updateMatrixWorld(true);
   const k=ed.localToWorld(V(.125,1.10,.85));const pos=k.clone().add(V(.40,0,-.12));
   if(grip){
    let yaw=Math.atan2(k.x-pos.x,k.z-pos.z);change("evan",pos.x,pos.z,yaw,{bend:.07,nod:.03});
    reach("evan",1,k.clone().add(V(.025,.02,-.01)),"door-handle-swing",{bend:.08});
   }else{let q=ease((u-.60)/.40);change("evan",mix(pos.x,-.68,q),mix(pos.z,.10,q),mix(-1.1,Math.PI/2,q),{walk:.66*q,bend:.01});}
   if(n===48){change("bell",.59+.19*p,.04,-Math.PI/2,{bend:-.04,nod:-.08});gazeAt("bell",e.face.getWorldPosition(V(0,0,0)),{nod:-.09});}
   if(n===5)view=viewAt(-1.05,1.27,.06,.15,1.64,1.51);
  }
  if(n===6||n===7||n===10||n===11||n===22||n===25||n===40||n===49||n===50||n===79||n===80){
   const hesitation=[7,10,22,40].includes(n)?bump(u):0;
   if(b.root.visible){gazeAt("bell",V(-.66,1.48,.12),{bend:n===49?-.07:.025+.05*hesitation,nod:n===11?-.08+.12*p:n===49?.11*(1-p):.05*Math.sin(u*2.3),targets:[]});if([7,22,40].includes(n))reach("bell",0,local("bell",-.16,1.19,.22+.05*bump(u)),n===40?"hesitant-plea":"small-request",{bend:.05},"gesture");}
   if(e.root.visible&&n===25)gazeAt("evan",b.face.getWorldPosition(V(0,0,0)),{bend:-.03,nod:.04})
  }
  if(n===9||n===18||n===30){reach("evan",1,local("evan",.22,1.15,.22+.06*bump(u)),"measured-question",{bend:-.035},"gesture")}
  if(n===12||n===23){change("bell",.56+.53*p,.07+.14*p,Math.PI/2,{walk:.55*p,nod:-.02});if(n===23)bd.rotation.y=.60*(1-ease(u/.55));if(e.root.visible)gazeAt("evan",b.root.position,{bend:-.04});}
  if(n===13||n===26||n===54){set("evan",{bend:.05*p,nod:.08+.12*p,gaze:-.12+.24*p,targets:[]})}
  // Shared moving box: both actors support opposite short edges at the floor-level walk and held arrival.
  if([16,17,19,20].includes(n)){
   const z=n===16?-2.20+1.95*p:.15;const x=-.22;
   movingBox.visible=true;movingBox.position.set(x,.88,z+.33);movingBox.rotation.y=0;
   change("evan",-.56,z,0,{walk:n===16?1.95*p:0,bend:.05,nod:.04});
   change("bell",.14,z+.03,0,{walk:n===16?1.95*p:0,bend:.06,nod:n===19?.09:.04});
   const a=V(x-.195,.90,z+.18),d=V(x+.02,.90,z+.19),bb=V(x+.205,.90,z+.25);
   pair("evan",a,d,"moving-box-two-edges",{bend:.05});
   if(n!==20||u<.35)reach("bell",0,bb,"moving-box-shared-edge",{bend:.07});
   else set("bell",{targets:[],nod:.10,gaze:-.20});
   if(n===19){b.pose(currentT,{...b._last,gaze:.09,nod:.07+.18*p});view=viewAt(-.10,1.14,z+.15,.05,1.75,z+1.45)}
  }
  if(n===21||n===88){const height=.57+.13*ease(u/.63);change("evan",-1.65,-.73,0,{sit:true,height,bend:.17*(1-p),nod:n===21?-.05:.15});}
  if(n===24||n===89){clockCard.material.map=n===24?(u<.20?clock16:clock17):u<.46?clock16:clock17;}
  if(n>=27&&n<=33&&m.root.visible){
   if(n===31){gazeAt("manager",V(1.55,1.80,.09),{bend:.015,nod:-.09});}
   if(n===29||n===32){reach("manager",1,local("manager",.24,1.13,.23),"manager-small-deflection",{bend:.02},"gesture")}
   if(n===33&&e.root.visible)gazeAt("evan",m.root.position,{bend:.06,nod:.03});
  }
  if(n===35){reach("bell",1,local("bell",.18,1.35,.23+.06*Math.sin(u*8)),"doorstep-wave",{bend:.02},"gesture")}
  if(n===36){hallMat.position.x=1.24+.42*p;bd.rotation.y=.75*ease(u);}
  if([37,51].includes(n)){change("evan",.66,-1.83,Math.PI,{bend:.12,nod:.16});const t=memo.position.clone().add(V(.135,.05,.105));reach("evan",1,t,n===37?"recording-start-touch":"recording-playback-touch",{bend:.12,nod:.16});}
  if(n===53){change("evan",.67,-1.94,Math.PI,{bend:.08,nod:.14});const t=memo.position.clone().add(V(.15,.047,.09));reach("evan",0,t,"memo-review-edge",{bend:.08,nod:.15});}
  // Listen through the interior door. Palm rests lightly on the jamb before the response is withheld.
  if([39,42,45].includes(n)){
   change("evan",-2.37,1.18,-Math.PI/2,{bend:.075+.06*ease(u),nod:-.10,words:[]});
   const tar=V(-2.82,1.27,.99);
   reach("evan",0,tar,"listening-door-jamb",{bend:.09,nod:-.1});
   if(n===39)view=viewAt(-2.48,1.37,1.10,-1.04,1.61,1.76);
   if(n===42)view=viewAt(-2.43,1.46,1.13,-1.53,1.69,.40);
   if(n===45){set("evan",{gaze:-.16*(1-p),nod:-.06,bend:.11});view=viewAt(-2.45,1.45,1.12,-1.18,1.52,1.53)}
  }
  if(n===44||n===46||n===47){
   if(n!==47){change("bell",-1.10+.08*p,.10,n===44?-.98:-.82,{bend:.08,words:quoteWords(shot),nod:.04});if(n===46)reach("bell",1,V(-1.51,1.18,.24),"door-rest-after-plea",{bend:.07});else set("bell",{targets:[],gaze:-.12});}
   else {change("bell",-.93+.22*p,.08,-.38-.10*p,{bend:-.045,nod:-.06,words:[]});set("bell",{gaze:.12*(1-p),targets:[]})}
  }
  if(n===55){gazeAt("evan",V(1.65,1.4,.22),{bend:.04});}
  if(n===56){const beat=Math.pow(Math.sin(Math.PI*2*u),4);change("evan",1.10+.06*beat,.10,Math.PI/2,{bend:.06*beat});reach("evan",0,V(1.51-.13*(1-beat),1.31,.26),"daytime-door-knock",{bend:.06},beat>.65?"contact":"gesture");}
  // Brief touch of the framed photo's edge keeps the image legible; the photograph stays attached to its shelf.
  if(n===60||n===61){change("evan",-2.33,-2.17,Math.PI-.19,{bend:.07,nod:.11});const t=V(-2.27,1.47,-2.69);reach("evan",0,t,n===60?"photo-frame-edge":"photo-frame-indication",{bend:.055,nod:.10});if(n===61)view=viewAt(-2.43,1.43,-2.56,-1.39,1.75,-.94);}
  if(n===62){gazeAt("evan",V(-2.53,1.65,-2.72),{bend:.06,nod:.12});}
  if(n===63||n===64){set("bell",{sit:true,height:.54,bend:.045,nod:.13*p,gaze:-.09,targets:[]})}
  // Phone slide from her reach to the center; evidence card unobstructed after release.
  if(n===67||n===68){
   let x=n===67?.79-.26*ease(u):.53,z=-.23;missedBody.position.set(x,.858,z);missedCard.position.set(x,.892,z);missedBody.visible=missedCard.visible=true;
   if(n===67){change("bell",1.05,-.54,-Math.PI/2,{sit:true,height:.54,bend:.13,nod:.18});reach("bell",0,V(x+.15,.915,z),"phone-slide-edge",{sit:true,height:.54,bend:.12,nod:.14});gazeAt("evan",missedCard.position,{sit:true,height:.54,bend:.09,nod:.24});view=viewAt(.49,1.01,-.40,-.10,1.57,1.02)}
   else {set("bell",{sit:true,height:.54,targets:[],bend:.08});gazeAt("evan",missedCard.position,{sit:true,height:.54,bend:.09,nod:.18});view={target:missedCard.position.clone(),pos:missedCard.position.clone().add(V(.03,.59,.12))}}
  }
  // Quiet emotional turn: eyes down, hands around familiar cups rather than generic speaking gestures.
  if([57,58,66,73,74,77,81,83,86,87,93,94].includes(n)){
   if(b.root.visible){change("bell",1.05,-.57,-Math.PI/2,{sit:true,height:.54,bend:n===77?.12:.045,nod:n===77?.15:n===94?-.055:.09,words:quoteWords(shot)});if(n!==81&&n!==83)reach("bell",0,V(.58,.90,-.57),"tea-cup-handle",{sit:true,height:.54,bend:.08,nod:n===77?.14:.06});}
   const left=shot.world==="memory"?"oliver":"evan";if(actors[left].root.visible){gazeAt(left,b.face.getWorldPosition(V(0,0,0)),{sit:true,height:.54,bend:n===83?.13:.035,nod:n===83?.18:.035,targets:[]});if([66,83,94].includes(n)){const a=local(left,.20,.85,.28);reach(left,1,a,n===83?"quiet-hands":"relaxed-table-hand",{sit:true,height:.54,bend:.08},"gesture")}}
  }
  if(n===72||n===75||n===82||n===84||n===85){set("evan",{sit:true,height:.54,bend:n===72?.14:.05,nod:n===72?.20:.08,targets:[]});if(n===82||n===84)reach("evan",1,local("evan",.20,.99,.28+.06*bump(u)),"gentle-explanation",{sit:true,height:.54,bend:.05},"gesture")}
  if(n===76||n===78){set("bell",{sit:true,height:.54,bend:.06,nod:.14-.04*p,gaze:-.12,targets:[]});}
  if(n===90){bd.rotation.y=0;ed.rotation.y=0}
  if(n===91){bd.rotation.y=.74*(1-ease(u/.45))}
  if(n===92){breadBox.visible=true;let z=1-.56*p,x=.60;change("evan",x,z,Math.PI/2,{walk:.56*p,bend:.025,nod:-.07});breadBox.position.copy(local("evan",0,.89,.32));breadBox.rotation.y=Math.PI/2;pair("evan",local("evan",-.14,.87,.31),local("evan",.14,.87,.31),"bread-loaf-edges",{walk:.56*p});gazeAt("bell",e.face.getWorldPosition(V(0,0,0)),{nod:-.07});}
  // Coarse collision audit records root proximity; hands intended to touch can overlap at the contact.
  const active=Object.entries(actors).filter(([,a])=>a.root.visible);
  for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){const [a,aa]=active[i],[b,bb]=active[j];const d=aa.root.position.distanceTo(bb.root.position);if(d<.46)state.pairs.push({a,b,d})}state.active=active.map(([a])=>a);
  return {...view,recipe:originalRecipe}
 }
 return {apply,audit(){return {contacts:state.contacts,pairs:state.pairs,active:state.active,intent:state.intent}}}
}
