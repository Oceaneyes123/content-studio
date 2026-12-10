import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS=30;
export const FRAMES=Math.ceil(5032240*FPS/48000);
const durationSec=FRAMES/FPS;
const snap=(t:number)=>Math.round(t*FPS)/FPS;
const V=(x:number,y:number,z:number):ShotSpec["target"]=>[x,y,z];
const opening=V(-.21,1.49,3.92), living=V(.02,1.01,-.49);
type ShotRow=[number,string,string,ShotSpec["archetype"],ReturnType<typeof V>,ReturnType<typeof V>,number,string,ShotSpec["transitionIn"]?];
const board:ShotRow[]=[
  [0,"home","remote-and-raised-eyebrow","twoShot",opening,living,47,"The TV springs on as a skeptical uncle looms over the sofa."],
  [4.35,"home","a-seat-is-all-he-sees","reactionMCU",V(-1.41,1.42,1.86),V(-.76,.99,-.35),41,"The remote stays raised; only the child's eyes follow the picture."],
  [10.73,"home","desk-answers","overTheShoulder",V(5.05,1.72,2.2),V(3.55,1.08,-.4),45,"A monitor returns a stack of results before the uncle can react.","whipPanRight"],
  [13.75,"home","uncle-objects","lowAngleHero",V(.66,1.10,1.63),V(.01,1.07,-.65),40,"A raised finger fills the space the child had just occupied."],
  [17.92,"archive","the-long-walk","establishingWide",V(-.9,2.45,3.85),V(0,1.13,-.40),46,"Bookshelves frame a walker whose old journey takes several strides.","whipZoomOut"],
  [22.45,"archive","heavy-books","reactionMCU",V(1.5,1.55,2.08),V(.65,1.18,-.55),43,"The walker buckles as the pile tips toward the floor."],
  [26.93,"home","the-look-repeats","twoShot",V(-1.28,1.81,3.24),living,49,"The uncle's familiar silhouette puts his warning in doubt.","whipPanLeft"],
  [31.61,"archive","radio-era","twoShot",V(-5.4,1.68,3.53),V(-4.97,1.11,-.64),46,"A child leans in toward a dial while an elder leans in to object.","whipZoomIn"],
  [34.25,"archive","radio-dial","macroInsert",V(-4.45,1.56,1.10),V(-4.92,1.14,-.48),41,"Tuning changes the glow behind the radio scale."],
  [36.30,"archive","comics-and-TV","mediumGroup",V(4.05,1.81,3.62),V(4.23,1.04,-.62),50,"A page flips, then a pair of rabbit ears carries the gag into another era.","whipPanRight"],
  [39.88,"greece","centuries-back","establishingWide",V(-.77,2.40,4.55),V(-.34,1.11,-.72),49,"Marble columns and an open sea replace the living room.","whipZoomOut"],
  [44.15,"greece","socrates-objects","reactionMCU",V(1.73,1.89,1.95),V(.65,1.49,-.58),41,"The same skeptical gesture belongs to an entirely different century."],
  [45.90,"greece","scroll-opens","macroInsert",V(-1.57,1.85,1.21),V(-.90,1.00,-.40),44,"Two rollers spread apart and expose blank parchment."],
  [49.93,"greece","familiar-silhouette","twoShot",V(1.39,1.86,3.77),V(-.30,1.11,-.56),51,"The student notices the teacher's reaction but keeps hold of the idea."],
  [57.1,"home","same-expression","reactionMCU",V(.38,1.80,1.71),V(.04,1.19,-.59),42,"Socrates' raised brow cuts to the uncle's identical doubt."],
  [61.13,"archive","what-effort-looked-like","lowAngleHero",V(.65,1.24,3.4),V(.17,.97,-.33),46,"Low angle makes feet and a teetering pile of books look like hard labor.","whipPanLeft"],
  [65.89,"archive","book-and-clock","macroInsert",V(.72,1.97,1.17),V(.02,1.28,-.38),47,"A long search is marked by a paper turn and the sweep of a clock hand."],
  [69.60,"home","single-click","macroInsert",V(1.58,1.32,1.34),V(.92,.98,-.84),45,"A snap of the CRT picture replaces the long wait.","whipPanRight"],
  [74.87,"home","still-hands-busy-screen","overTheShoulder",V(4.98,1.63,2.50),V(3.53,1.00,-.39),46,"The monitor fills with candidates while the child stays in one place."],
  [78.8,"home","visible-versus-invisible","birdsEyeOverhead",V(1.97,3.48,.74),V(1.99,.84,.22),62,"An in-camera split puts a pile of books beside digital information cards."],
  [83.83,"home","filter-the-flood","macroInsert",V(4.45,1.74,1.09),V(3.20,1.16,-.61),43,"Irrelevant cards peel away while the useful ones align on the monitor."],
  [87.0,"home","build-and-connect","mediumClose",V(5.02,1.53,2.14),V(3.55,1.03,-.43),46,"The sorted pieces make a picture that is shared across a network."],
  [92.62,"home","uncle-gets-it","twoShot",V(1.27,1.68,3.31),living,49,"The uncle points at the screen, then looks back at the person doing the work."],
  [97.45,"home","a-different-kind-of-tired","reactionMCU",V(-1.18,1.36,1.84),V(-.77,1.03,-.40),41,"A formerly passive-looking child blinks and smiles at the finished work."],
  [102.5,"home","back-to-the-question","twoShot",V(.17,1.56,3.91),living,47,"The screen returns to standby and the two silhouettes restore the opening composition."],
];

export const SHOTS:ShotSpec[]=board.map(([at,setId,name,archetype,camPos,target,fov,visualNewInfo,transitionIn="cut"],i)=>{
  const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec,last=i===board.length-1;
  const drift=(i%2?1:-1)*(archetype==="macroInsert"?.24:.48);
  const end=last?opening:V(camPos[0]+drift,camPos[1]+(i%2?.11:-.12),camPos[2]-.15);
  const look=last?living:V(target[0]+drift*.20,target[1]+.045,target[2]);
  return {id:i+1,name,setId,archetype,startSec,endSec,camPos,target,camPosEnd:end,targetEnd:look,fov,transitionIn,visualNewInfo,
    lightPreset:setId==="greece"?"golden_hour":i===7||i===8?"warm_workshop":"bright_day",holdStyle:"authored",
    narrativePurpose:i===0?"hook_mystery":last?"loop_bridge":i>=20?"payoff_reveal":archetype==="macroInsert"?"insert_proof":"setup",
    pushRate:last?0:archetype==="macroInsert"?.027:.043,dofBlur:archetype==="macroInsert"?11:archetype==="reactionMCU"?8:4,
    subtitleTopPercent:archetype==="birdsEyeOverhead"?83:79,
    keys:[{sec:startSec,camPos,target,fov,roll:i===0?0:i%2?.03:-.03},{sec:startSec+(endSec-startSec)*.39,durSec:last?1.18:.87,camPos:end,target:look,fov:last?47:fov-1,roll:last?0:i%2?-.023:.026}]};
});
const cue=(shot:number,offset:number)=>snap(SHOTS[shot-1].startSec+offset);
export const CUE={power:cue(1,.82),search:cue(3,1.14),scold:cue(4,1.99),walk:cue(5,.97),books:cue(6,.46),tune:cue(9,.24),page:cue(10,.85),oldTv:cue(10,1.31),scroll:cue(13,.10),clock:cue(17,1.26),click:cue(18,4.80),compare:cue(20,.73),sort:cue(21,.87),share:cue(22,2.83),payoff:cue(23,0)};
export const SORT_TAPS=[CUE.sort,snap(CUE.sort+.21),snap(CUE.sort+.43)];
const kid:CharacterIdentity={id:"mia",heightM:1.51,build:"child",hair:"spiky",hairColor:"#352537",skin:"#cb895d",top:"striped",topColor:"#4ca39b",accentColor:"#ffe5a1",pantsColor:"#48546d"};
const uncle:CharacterIdentity={id:"tito",heightM:1.86,build:"broad",hair:"sidePart",hairColor:"#352630",skin:"#b37754",top:"buttoned",topColor:"#92557c",accentColor:"#e4aa63",pantsColor:"#373950",accessory:"glassesMustache"};
const walker:CharacterIdentity={id:"reader",heightM:1.67,build:"lean",hair:"pompadour",hairColor:"#41322f",skin:"#d59c71",top:"vest",topColor:"#47818d",accentColor:"#e4b158",pantsColor:"#403843"};
const listener:CharacterIdentity={id:"listener",heightM:1.40,build:"child",hair:"braids",hairColor:"#362634",skin:"#bb794f",top:"plain",topColor:"#d9864d",pantsColor:"#5c455b"};
const elder:CharacterIdentity={id:"elder",heightM:1.66,build:"elderStooped",hair:"grandmaBun",hairColor:"#66505d",skin:"#cd9470",top:"apron",topColor:"#668b65",accentColor:"#e7c077",pantsColor:"#62516a",accessory:"eyeglasses"};
const teacher:CharacterIdentity={id:"teacher",heightM:1.86,build:"broad",hair:"balding",hairColor:"#635162",skin:"#b57c58",top:"robe",topColor:"#e6d3ad",accentColor:"#a35f73",pantsColor:"#ab8268",accessory:"mustache"};
const pupil:CharacterIdentity={id:"pupil",heightM:1.47,build:"lean",hair:"shortCap",hairColor:"#4f2d2d",skin:"#dca179",top:"robe",topColor:"#6a91a1",accentColor:"#eac581",pantsColor:"#82604f"};
const action=(startSec:number,endSec:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],details:Partial<ActionBeat>={}):ActionBeat=>({startSec,endSec,gesture,lookAt,...details});
const skeptical={brow:"skeptical",mouth:"talkOpen"} as const;
const intent={mouth:"concentrate",brow:"furrowed"} as const;
const smile={mouth:"smile"} as const;
const remote={wristX:59,wristY:-44,bendDir:1,handPose:"grip",heldProp:"tamad-remote"} as const;
const sofa=V(-.75,-.03,-.39), desk=V(3.70,0,-.34), tv=V(.95,.99,-.87), uncleFace=V(.04,1.20,-.64), sofaGaze=V(.28,.94,.65), deskGaze=V(3.03,1.10,.28);
const actors:ActorTrackSpec[]=[
  {character:kid,setId:"home",initialPos:sofa,initialYaw:.43,beats:[action(0,10.73,"idle",sofaGaze,{...intent,rightArmTarget:remote}),action(13,18,"idle",uncleFace,{brow:"raised",rightArmTarget:remote}),action(27,31.92,"shakeHead",uncleFace,{brow:"raised",rightArmTarget:remote}),action(69,74.87,"idle",tv,{...intent,rightArmTarget:remote}),action(92.86,97.45,"nod",uncleFace,{...smile,rightArmTarget:remote}),action(97.45,102.5,"nod",sofaGaze,{...smile,rightArmTarget:remote}),action(102.5,durationSec,"idle",sofaGaze,{...intent,rightArmTarget:remote})]},
  {character:uncle,setId:"home",initialPos:V(.04,0,-.66),initialYaw:-.37,waypoints:[{sec:92.59,pos:V(.04,0,-.66)},{sec:93.62,pos:V(.16,0,-.63)},{sec:101.85,pos:V(.16,0,-.63)},{sec:103.94,pos:V(.04,0,-.66)},{sec:104.75,pos:V(.04,0,-.66)}],beats:[action(0,4.35,"idle",V(-.7,1,.12),{brow:"skeptical"}),action(CUE.scold-.22,17.92,"pointUp",V(-.69,1,.45),skeptical),action(27.7,31.61,"shakeHead",V(-.69,1,.42),skeptical),action(57.15,60.4,"pointUp",V(-.69,1,.36),skeptical),action(92.66,94.02,"pointForward",V(.84,.99,.33),{brow:"raised"}),action(94.08,97.45,"nod",V(-.67,1,.57),smile),action(102.5,durationSec,"idle",V(-.7,1,.12),{brow:"skeptical"})]},
  {character:{...kid,id:"mia-at-desk"},setId:"home",initialPos:desk,initialYaw:-.69,beats:[action(CUE.search-.42,CUE.search+.58,"patSurface",deskGaze,{...intent,rightHandSocket:"keyboard",actionSec:1}),action(CUE.search+.73,13.75,"nod",deskGaze,smile),action(74.65,78.8,"idle",deskGaze,intent),...SORT_TAPS.map(t=>action(t-.075,t+.105,"patSurface",deskGaze,{...intent,rightHandSocket:"keyboard",actionSec:.178})),action(CUE.share-.12,92.62,"excitedHop",deskGaze,smile)]},
  {character:walker,setId:"archive",initialPos:V(-1.08,0,-.15),initialYaw:.32,waypoints:[{sec:CUE.walk,pos:V(-1.08,0,-.15)},{sec:22.15,pos:V(.62,0,-.52)},{sec:60.42,pos:V(.62,0,-.52)},{sec:64.55,pos:V(-.53,0,-.69)}],beats:[action(17.92,22.45,"idle",V(.48,1.01,.45),intent),action(CUE.books-.22,27.1,"shakeHead",V(.57,1.09,1.1),{eye:"wide",mouth:"aweO",sweatDrop:true}),action(60.4,64.7,"idle",V(-.63,1.1,.6),{...intent,sweatDrop:true}),action(64.7,69.2,"idle",V(0,1,0),intent)]},
  {character:listener,setId:"archive",initialPos:V(-5.71,0,-.66),initialYaw:.45,beats:[action(31.63,34.25,"nod",V(-4.92,1.12,-.19),smile),action(CUE.tune-.2,36.30,"pointForward",V(-4.92,1.12,-.19),{eye:"wide",mouth:"aweO"})]},
  {character:elder,setId:"archive",initialPos:V(-4.35,0,-.92),initialYaw:-.42,beats:[action(32.8,36.9,"shakeHead",V(-5.4,1.13,-.43),skeptical)]},
  {character:{...listener,id:"comic-reader",hair:"sidePart",top:"striped",topColor:"#bb626f"},setId:"archive",initialPos:V(3.62,0,-.73),initialYaw:.22,beats:[action(36.30,39.88,"idle",V(4.0,.96,-.25),smile)]},
  {character:teacher,setId:"greece",initialPos:V(.65,0,-.64),initialYaw:-.44,beats:[action(40.1,44.15,"idle",V(-.65,1.20,-.2),{brow:"skeptical"}),action(44.5,47.65,"pointUp",V(-.68,1.12,-.28),skeptical),action(48,51.8,"idle",V(-.90,1.13,-.29),skeptical),action(52.05,57.1,"shakeHead",V(-.65,1.11,-.35),skeptical)]},
  {character:pupil,setId:"greece",initialPos:V(-1.39,0,-.69),initialYaw:.48,beats:[action(39.89,45.9,"idle",V(.57,1.42,.21),{brow:"raised"}),action(45.9,52.3,"idle",V(-.90,1.07,-.25),intent),action(52.65,57.1,"nod",V(.56,1.48,.21),smile)]},
];
export const PLAN:EpisodePlanData={slug:"tamad",durationSec,fps:FPS,shots:SHOTS,actors,
  fxCues:[{id:"books-sweat",setId:"archive",kind:"sparkle",startSec:CUE.books,endSec:CUE.books+.67,actorId:"reader",offset:V(.22,.05,0),scale:.15}]};
export const EVENTS=[...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:s.transitionIn.endsWith("Left")?-.35:.35})),
  ...[CUE.power,CUE.oldTv,CUE.click].map(sec=>({sec,type:"static",pan:.25})),...Array.from({length:5},(_,i)=>({sec:snap(CUE.walk+i*.56),type:"footstep",pan:-.25+i*.09})),
  ...[CUE.page,CUE.scroll,CUE.clock].map(sec=>({sec,type:"paper",pan:-.15})),{sec:CUE.books,type:"book",pan:.16},{sec:CUE.tune,type:"crankTurn",pan:0},
  ...[CUE.search,...SORT_TAPS].map(sec=>({sec,type:"key",pan:.20})),{sec:CUE.compare,type:"popBadge",pan:0},{sec:CUE.share,type:"chime",pan:.13}];
