import * as T from "three";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const shots=[
["walkProfile","Follow Daniel's approach toward the frame, not a static frontal close-up."],["notice","Controlled memorial insert: face then name."],["hallWide","Connect Daniel's window sightline with the mourning hall."],["entryFollow","Cross the threshold from behind Daniel."],["flowerTilt","Track the mourner's dropped flowers, then lift to her reaction."],["reverseClose","Isolate the mourner's impossible recognition."],["coffin","Motivated turn toward the coffin."],
["exteriorWide","Cold, wide arrival geography for estrangement."],["walkProfile","Closer traveling angle moving with Daniel home."],["tight","Pause on Daniel absorbing irony."],["sideTwo","Aunt interrupts and redirects him into corridor."],["reverseClose","Aunt's urgent warning in a tight reversal."],["tight","Daniel's question close enough to read fear."],["hallPeek","Look back toward the distant hall with aunt."],["overShoulder","Aunt answers without revealing the secret."],["guestbook","Read the physical guestbook."],["reaction","Lift back to Daniel as unfamiliar names register."],["guestbook","Second brief insert: reveal the mechanic clue."],["lowClose","Hold disbelief in Daniel, not another book shot."],
["corridorWide","Stranger appears at end of corridor."],["sideTwo","Show both men, clear personal distance."],["tight","Daniel processes impossible familiarity."],["overShoulder","Daniel asks from mechanic's eyeline."],["reverseClose","Mechanic's ordinary answer contrasts panic."],["photo","New physical evidence, three unique portraits."],["scar","Punch in to the left-brow identifying mark."],["tight","Recognition is Daniel's face rather than another evidence card."],["extreme","Brief, still emotional recognition."],["reaction","Wider profile and memory of leaving."],
["returnWide","Walk from corridor toward mother's seat by coffin."],["overShoulder","Question from Daniel toward mother."],["closeLow","Mother's seated reaction and tentative hand."],["reverseClose","One-word answer: protect eye-line and silence."],["tight","Daniel demands explanation."],["motherProfile","Mother cannot answer; shift to profile and keep Daniel out of foreground."],["slowPush","Suspicion builds in a slow controlled close movement."],["sideTwo","Daniel and mother with open distance as he demands records."],["returnWide","Mother stands and directs him onward."],
["paperwork","Top evidence angle confirms Aaron's official legal name."],["notice","Matching memorial notice comparison distinguishes paper from alias."],["tight","Daniel asks why; return to emotion."],["phone","Angle down toward raised phone evidence."],["reaction","Daniel sees daughter's unexpected existence."],["reverseClose","Mother reveals Lucy's name."],["garageWide","Flashback establishes distinct vehicle/workbench geography."],["garageMedium","Closer mechanic's work interaction."],["childWide","Shared bedroom geography, matching twin silhouettes."],["childLow","Child-height isolation conveys comparison."],["childTwo","Same actors share frame with distinct wardrobes."],["slowPush","Present mother recounts failed promises."],["hospitalWide","Hospital establishes changed stakes."],["closeLow","Seated patient's vulnerable reaction with mother in depth."],["notice","Memorial notice repeated to show her decision, not a new clue."],["phone","Profile photograph explains the alias."],["reaction","Mother's silence close."],["deskReaction","Daniel studies the profile photograph; frame the character instead of repeating the earlier phone insert."],["tight","Daniel voices hurt in isolated close."],["closeLow","Mother's tearful regret, not an identical angle."],["sideTwo","Quiet admission shared in one frame."],
["doorway","Lucy enters and changes the composition."],["childLow","Her eye-level question invites empathy."],["childTwo","Reaction match between child and uncle."],["childLow","Lucy notices family resemblance."],["drawing","New physical drawing clue; hold enough to read labels."],["childTwo","Lucy asks about Aaron in the shared frame."],["reverseClose","Mother starts to speak, Daniel interrupts."],["quietChild","Daniel gently names Aaron from lower eye level."],["childLow","Lucy processes contradictory names."],["quietChild","Daniel makes the direct emotional confession."],["childPhoto","Floor-level twin photo, intentionally repeated face motif."],["childTwo","Daniel tells pirate story, subtle shared smiles."],["childWide","Wider emotional relief before return to service."],
["returnWide","Re-establish chapel geography as Daniel approaches the front."],["noticeAction","Daniel changes the memorial board."],["notice","Match the opening evidence composition, now Aaron."],["noticeAction","Show placement beside the coffin."],["hallAddress","Daniel addresses the room with off-axis audiences."],["reverseClose","Mechanic raises his hand."],["audienceClose","Mechanic accepts his friend under the real name."],["hallWide","Gathered people reconvene, no explanatory insert."],["slowPush","Daniel listens and begins to understand."],["coffin","Quiet physical reminder of the brother lost."],["exiting","Slow move away from the corrected sign and protagonist."],["finalHold","Final emotional portrait of Daniel beside Aaron's notice."]
];
export const COVERAGE=shots.map(([recipe,reason],i)=>({shot:i+1,recipe,reason}));
function clampCamera(pos,set){let w=[4.5,4.5,3.48,3.5,4.5,3.5,3.5][set];pos.x=T.MathUtils.clamp(pos.x,-w,w);pos.z=T.MathUtils.clamp(pos.z,[-3.35,-4.25,-4.01,-3.40,-4.22,-3.44,-3.40][set],4.30);pos.y=T.MathUtils.clamp(pos.y,.31,9);return pos;}
function head(a){const p=a.face.getWorldPosition(V(0,0,0));return V(a.root.position.x,p.y+.035,a.root.position.z);}
function actorFacing(a){return V(Math.sin(a.root.rotation.y),0,Math.cos(a.root.rotation.y)).normalize();}
export function composeCamera({num,set,p,u,actors,subject,partner,insert,defaultPosition,defaultFocus,coffin,notice}){
 const recipe=shots[num-1]?.[0]||"tight";
 const a=actors[subject],alt=actors[partner],target=head(a),other=alt?.root.visible?head(alt):null;
 let pos=defaultPosition.clone(),f=defaultFocus.clone(),fov=43;
 const face=actorFacing(a),side=V(face.z,0,-face.x),center=other?target.clone().add(other).multiplyScalar(.5):target.clone();
 function focusActor(dist=2.1,offset=.65,vertical=.25,down=.15){f=target.clone();f.y-=down;pos=target.clone().addScaledVector(face,dist-.16*p).addScaledVector(side,offset-.12*p);pos.y=target.y+vertical;}
 function pair(dist=3.2,offset=0.6,vertical=.5,down=.26){f=center.clone();f.y-=down;pos=V(center.x+offset-.2*p,center.y+vertical,center.z+dist-.25*p);}
 if(insert&&["notice","guestbook","photo","scar","paperwork","phone","drawing","childPhoto","noticeAction","coffin"].includes(recipe)){
  f=insert.pos.clone();
  if(recipe==="notice"){pos=V(f.x-.1+.055*p,f.y+.06,f.z+(num===2?2.12:1.90));fov=37;}
  else if(recipe==="scar"){f.y+=.085;pos=V(f.x+.02,f.y+.035,f.z+.68);fov=31;}
  else if(insert.top){const dist=insert.size*(recipe==="paperwork"?.78:recipe==="guestbook"?(num===18?.68:.97):1.0);pos=V(f.x+(num===18?.13:num%2?.27:-.20)*(1-.30*p),f.y+dist,f.z+(num===18?.14:.08));fov=38;}
  else{pos=V(f.x+(num%2?.14:-.16),f.y+.11,f.z+insert.size*.77-.06*p);fov=40;}
 }else{
 switch(recipe){
 case "walkProfile":f=V(target.x+.65,1.3,target.z-1.1);pos=V(target.x-2.00+.35*p,1.7,target.z+2.7-.2*p);fov=46;break;
 case "exteriorWide":f=V(.4,1.35,-2.1);pos=V(-3.5+.4*p,1.75,3.2);fov=58;break;
 case "hallWide":f=V(-.6,1.05,-2.20);pos=V(3.25-.32*p,2.04,3.42);fov=54;break;
 case "entryFollow":f=V(-.8,1.20,-2.35);pos=V(-2.7+.28*p,1.68,3.22-.35*p);fov=48;break;
 case "flowerTilt":f=V(.73,u<.7?.65-.42*Math.sin(Math.PI*u):.45+.45*p,1.36);pos=V(.96-.19*p,1.45,2.76);fov=48;break;
 case "coffin":f=V(0,.91,-3.35);pos=V(1.85-.24*p,1.56,-.6);fov=44;break;
 case "hallPeek":f=V(.08,1.18,-2.75);pos=V(-2.2+.18*p,1.6,.62);fov=49;break;
 case "corridorWide":pair(3.7,-1.9,.63,.28);fov=55;break;
 case "returnWide":f=V(-1.06,1.18,-2.0);pos=V(-3.19+.38*p,1.78,2.82-.65*p);fov=55;break;
 case "sideTwo":pair(2.85,num%2?1.48:-1.32,.43,.27);fov=45;break;
 case "overShoulder":if(other){f=target.clone();f.y-=.09;pos=V(other.x+(num%2?.4:-.4),other.y+.14,other.z+1.8-.12*p);fov=42;}else focusActor(2.04,.82,.17,.1);break;
 case "reverseClose":focusActor(1.93,num%2?-.70:.68,.12,.09);fov=37;break;
 case "tight":focusActor(1.75,num%2?.34:-.38,.18,.10);fov=35;break;
 case "extreme":focusActor(1.17,.15,.08,.04);fov=31;break;
 case "lowClose":focusActor(1.83,-.54,.02,.10);fov=39;break;
 case "closeLow":focusActor(1.99,.54,.08,.10);fov=39;break;
 case "slowPush":focusActor(2.34-.54*p,-.49,.2,.13);fov=39;break;
 case "reaction":focusActor(2.21,.89,.18,.15);fov=41;break;
 case "garageWide":f=V(.45,1.15,-2.1);pos=V(-3.2+.36*p,2.10,2.4);fov=58;break;
 case "garageMedium":pair(2.6,1.25,.38,.29);fov=46;break;
 case "childWide":f=V(0,.87,-1.9);pos=V(-2.7+.25*p,1.56,2.65);fov=55;break;
 case "childLow":focusActor(1.54,num===68?-.55:.46,.04,.09);fov=40;break;
 case "quietChild":pair(2.15,num===69?.72:-.75,.13,.12);fov=40;break;
 case "childTwo":pair(2.44,.92,.16,.20);fov=46;break;
 case "hospitalWide":f=V(.77,1.14,-1.8);pos=V(-2.5+.23*p,1.85,2.7);fov=52;break;
 case "doorway":f=V(.3,.92,-.24);pos=V(-2+.2*p,1.28,2.6);fov=48;break;
 case "hallAddress":f=V(-.75,1.36,-2.15);pos=V(.15-.2*p,1.76,.26);fov=38;break;
 case "noticeAction":f=V(-2.18,1.36,-2.66);pos=num===76?V(-3.74+.20*p,1.65,.13):V(-.1-.12*p,1.58,-.45);fov=num===76?48:44;break;
 case "motherProfile":focusActor(1.88,1.16,.06,.075);fov=40;break;
 case "deskReaction":f=V(-.35,1.19,-1.70);pos=V(1.36-.34*p,1.56,.98);fov=48;break;
 case "audienceClose":focusActor(1.91,-.64,.13,.10);fov=39;break;
 case "exiting":f=V(-1.75,1.4,-2.67);pos=V(-.2+.14*p,1.7,1.5+.5*p);fov=52;break;
 case "finalHold":f=V(-1.65,1.38,-2.72);pos=V(-.02-.07*p,1.56,.75+.08*p);fov=42;break;
 default:focusActor(2.2,.75,.2,.11);fov=42;
 }}
 return {position:clampCamera(pos,set),focus:f,fov,recipe};
}
