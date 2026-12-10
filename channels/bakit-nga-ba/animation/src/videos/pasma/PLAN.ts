import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5115465 * FPS / 48000);
const durationSec = FRAMES / FPS;
export const snap = (t: number) => Math.round(t * FPS) / FPS;
const V = (x: number,y: number,z: number): ShotSpec["target"] => [x,y,z];
type Board = [number, string, string, ShotSpec["archetype"], ReturnType<typeof V>, ReturnType<typeof V>, ReturnType<typeof V>, number, string, ShotSpec["transitionIn"]?];
const opening = V(.35,1.85,4.2), door = V(0,1.17,-.45);
const board: Board[] = [
  [0,"home","towel-barrier","twoShot",opening,door,V(-.62,-.12,-.27),47,"Lola blocks a doorway with a raised towel while the child skids to a stop."],
  [4.3,"street","chalk-court","establishingWide",V(.55,4.4,6.3),V(0,.7,-.5),V(-1.1,-.6,-.4),51,"A chalk grid and two defenders reveal the game.","whipZoomOut"],
  [8.2,"street","last-dash","lowAngleHero",V(1,1.17,4.35),V(.14,1.03,-.4),V(-.8,.32,.09),46,"The runner fakes left and the guard reacts a step late."],
  [12.25,"street","catch-breath","reactionMCU",V(-1.55,1.53,2.95),V(-.39,1.15,.74),V(.53,.04,-.2),42,"Sweat drops and a recovery breath replace the frantic sprint."],
  [15.4,"home","the-call","mediumGroup",V(1.1,1.85,4.24),door,V(-.72,-.24,-.34),46,"The child angles toward the bath and Lola steps into the opening.","whipZoomIn"],
  [18.15,"home","not-yet","reactionMCU",V(1.57,1.81,2.68),V(.48,1.33,-.26),V(-.44,.08,-.27),42,"Lola plants herself instead of chasing the child."],
  [21.4,"home","imagined-shake","macroInsert",V(-1.54,1.49,1.24),V(-.62,.96,.23),V(.24,.16,-.03),36,"A ghosted wobble around the hand presents the child's feared outcome, not an event."],
  [27.93,"gym","basketball-stop","lowAngleHero",V(.4,1.13,4.35),V(.0,1.2,-.58),V(-.62,.49,-.24),49,"Ball bounces break the fearful pause.","whipZoomOut"],
  [32.95,"gym","from-court-to-water","overTheShoulder",V(-2.13,1.86,3.13),V(.44,1.06,-.63),V(.72,-.25,.04),47,"The athlete leaves the ball in the foreground and approaches the recovery area."],
  [37.35,"gym","ice-inset","birdsEyeOverhead",V(1.24,2.25,.67),V(.80,.72,-.46),V(-.41,.04,-.27),44,"Ice hits the surface, spreads and bobs back to the top."],
  [40.35,"gym","athlete-reaction","mediumClose",V(1.16,1.88,3.04),V(.52,1.32,-1.23),V(-.82,.0,-.39),43,"The athlete hops at the chill, then looks relaxed."],
  [42.05,"gym","shower-proof","mediumGroup",V(-.86,1.9,4.17),V(.69,1.17,-.85),V(.71,.21,-.34),48,"The open recovery bay shows water running while the athlete in training kit remains unhurt."],
  [46.2,"gym","water-and-hand","macroInsert",V(.39,1.73,.69),V(.82,1.39,-1.85),V(-.32,.23,.19),43,"The falling water and a relaxed reaction contrast with the imaginary tremor."],
  [51.65,"home","why-the-warning","twoShot",V(-1.09,1.7,4.4),door,V(.9,.05,-.56),49,"The child looks back at Lola instead of rushing to the bath.","whipZoomOut"],
  [57.0,"home","memory","reactionMCU",V(1.59,1.77,2.65),V(.53,1.43,-.28),V(-.4,.03,-.30),41,"Lola considers how she heard the same rule as a child."],
  [63.6,"home","symbols-enter","establishingWide",V(3.16,1.96,3.87),V(3.23,1.39,-.57),V(-.21,-.27,-.23),50,"Sun and drop appear on opposite pans in a memory alcove.","whipZoomIn"],
  [68.75,"home","balance","mediumClose",V(2.74,2.15,3.21),V(3.22,1.50,-.57),V(.29,.03,-.13),51,"The two pans pass through level, then slowly trade heights."],
  [73.2,"home","heat-meets-water","macroInsert",V(4.03,1.84,1.46),V(3.65,1.51,-.55),V(-.26,.08,.16),44,"A cold drop tips the old balance, a picture of the belief rather than body damage."],
  [78.35,"street","old-pump","lowAngleHero",V(1.78,1.44,2.5),V(1.38,.95,-.74),V(-.67,.29,-.26),49,"The iron pump and enamel pail replace the imagined scale.","whipZoomOut"],
  [82.45,"street","cold-water","macroInsert",V(2.49,1.6,1.06),V(1.65,.69,-.73),V(-.3,-.11,.08),42,"A clean stream rattles the old pail and the child recoils outside its rim."],
  [86.63,"home","take-a-seat","mediumGroup",V(-1.5,1.84,4.23),V(-.16,1.12,.03),V(.52,-.18,-.39),49,"Lola stops blocking the door and redirects the child to the low bench.","whipZoomOut"],
  [89.45,"home","cloth-and-cup","overTheShoulder",V(-1.39,1.64,2.86),V(-.32,1.10,.27),V(.4,.23,-.34),43,"A folded cloth and cup replace the warning gesture."],
  [91.95,"home","water-in-glass","macroInsert",V(-.89,1.65,1.97),V(-.78,.92,.43),V(.33,.04,.03),40,"A clear drink is separate from the startling cold splash."],
  [95.25,"home","permission","twoShot",V(-.78,1.88,4.40),door,V(.64,.0,-.58),47,"The doorway clears as Lola lowers her hand and the child nods."],
  [101.7,"home","return-to-door","reactionMCU",V(-.42,1.9,4.55),door,V(.77,-.05,-.35),47,"A returning glance restores the opening composition for the loop."]
];
export const SHOTS: ShotSpec[] = board.map(([at,setId,name,archetype,camPos,target,drift,fov,visualNewInfo,transitionIn="cut"],i)=>{
  const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec, last=i===board.length-1;
  const next=last?opening:V(camPos[0]+drift[0],camPos[1]+drift[1],camPos[2]+drift[2]);
  const look=last?door:V(target[0]+drift[0]*.12,target[1]+drift[1]*.13,target[2]+drift[2]*.1);
  return {id:i+1,name,setId,archetype,camPos,camPosEnd:next,target,targetEnd:look,startSec,endSec,fov,visualNewInfo,transitionIn,
    lightPreset:setId==="street"?"golden_hour":setId==="gym"?"bright_day":i>=15&&i<=17?"warm_workshop":"bright_day",
    narrativePurpose:i<2?"hook_mystery":last?"loop_bridge":i>=20?"payoff_reveal":archetype==="macroInsert"?"insert_proof":"setup",
    holdStyle:"authored",pushRate:last?0:archetype==="macroInsert"?.035:.055,dofBlur:archetype==="macroInsert"?12:archetype==="reactionMCU"?10:4,
    subtitleTopPercent:archetype==="macroInsert"||archetype==="birdsEyeOverhead"?83:79,
    keys:[{sec:startSec,camPos,target,fov,roll:i===0?0:i%2?.035:-.035},{sec:startSec+(last?1.05:(endSec-startSec)*.40),durSec:last?2.7:.88,camPos:next,target:look,fov:last?47:fov-1,roll:last?0:i%2?-.028:.029}]};
});
export const CUE = { stop:snap(17.35), shake:snap(23.22), ice:snap(39.18), shower:snap(42.05), balance:snap(75.47), pump:snap(81.13), cup:snap(92.15), cloth:snap(90.8), payoff:snap(94.8), bounce:[28.7,29.4,30.1,30.8,31.5].map(snap) };
const kid:CharacterIdentity={id:"nico",build:"child",heightM:1.58,skin:"#b87c53",hair:"spiky",hairColor:"#302432",top:"striped",topColor:"#dd774e",accentColor:"#ffe2a2",pantsColor:"#4b5873"};
const guard:CharacterIdentity={id:"bea",build:"child",heightM:1.66,skin:"#e3a476",hair:"sidePart",hairColor:"#432c35",hat:"baseballCap",hatColor:"#d8b352",top:"buttoned",topColor:"#6a9a85",pantsColor:"#284d66"};
const gran:CharacterIdentity={id:"lola",build:"elderStooped",heightM:1.76,skin:"#bd8968",hair:"grandmaBun",hairColor:"#78717e",top:"apron",topColor:"#b895c2",accentColor:"#d6b86c",pantsColor:"#5b4567",accessory:"eyeglasses"};
const athlete:CharacterIdentity={id:"athlete",build:"broad",heightM:1.93,skin:"#ae6d4c",hair:"shortCap",hairColor:"#30222b",hat:"bandana",hatColor:"#ca5847",top:"vest",topColor:"#5a88aa",accentColor:"#f1c565",pantsColor:"#273f59"};
const action=(startSec:number,endSec:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],mood:Partial<ActionBeat>={}):ActionBeat=>({startSec,endSec,gesture,lookAt,...mood});
const scared={eye:"wide",brow:"raised",mouth:"aweO",sweatDrop:true} as const;
const smile={mouth:"smile"} as const;
const towel = {wristX:81,wristY:-45,bendDir:1,handPose:"grip",heldProp:"pasma-towel"} as const;
const drink = {wristX:35,wristY:-23,bendDir:1,handPose:"grip",heldProp:"pasma-cup"} as const;
const actors:ActorTrackSpec[]=[
  {character:kid,setId:"street",initialPos:V(-.86,0,-.9),initialYaw:.14,waypoints:[{sec:5,pos:V(-.86,0,-.9)},{sec:7.85,pos:V(-.35,0,-.42)},{sec:8.55,pos:V(-.67,0,-.15)},{sec:9.25,pos:V(.18,0,.34)},{sec:11.5,pos:V(-.37,0,.72)},{sec:14.8,pos:V(-.37,0,.72)},{sec:73,pos:V(.60,0,-1.57)},{sec:78.2,pos:V(.60,0,-1.57)},{sec:79,pos:V(.36,0,-1.52)}],beats:[action(6,11.8,"idle",V(0,1,2),smile),action(11.8,15.4,"idle",V(-1.5,1.2,3),scared),action(73.3,78.1,"idle","pail",smile),action(78.3,82.55,"excitedHop","pail",scared)]},
  {character:guard,setId:"street",initialPos:V(.71,0,-1.03),initialYaw:-.3,waypoints:[{sec:7.8,pos:V(.71,0,-1.03)},{sec:9,pos:V(.33,0,-.72)},{sec:12,pos:V(.68,0,-.99)}],beats:[action(6.7,8.3,"pointForward",V(-.8,1,-.6),smile),action(8.3,11.8,"beckonWave",V(-.55,1,.25),scared)]},
  {character:kid,setId:"home",initialPos:V(-.65,0,.25),initialYaw:.24,waypoints:[{sec:15.4,pos:V(-.77,0,.53)},{sec:17.3,pos:V(-.49,0,.14)},{sec:19.55,pos:V(-.49,0,.14)},{sec:21.25,pos:V(-.64,0,.20)},{sec:86.63,pos:V(-.64,0,.20)},{sec:89.25,pos:V(-.81,0,.47)},{sec:96.9,pos:V(-.81,0,.47)},{sec:100.9,pos:V(-.45,0,.10)},{sec:105.2,pos:V(-.65,0,.25)}],beats:[action(0,4.3,"idle",V(.75,1.25,.92),scared),action(15.4,CUE.stop,"idle","door",scared),action(CUE.stop,20,"shakeHead",V(.6,1.34,.25),scared),action(21.4,27.93,"idle",V(-1.25,1.1,1.35),scared),action(51.65,57,"nod",V(.56,1.3,.36),{brow:"raised"}),action(86.63,89.45,"idle",V(.32,1.2,.92),smile),action(89.45,91.95,"nod",V(-.23,.87,.45),smile),action(91.95,94.0,"idle",V(.19,1.15,1.6),{mouth:"concentrate",rightArmTarget:drink}),action(95,97.4,"nod",V(.6,1.2,.82),smile),action(101.7,durationSec,"idle",V(.75,1.25,.92),scared)]},
  {character:gran,setId:"home",initialPos:V(.57,0,-.30),initialYaw:-.24,waypoints:[{sec:15.4,pos:V(.88,0,-.42)},{sec:17.3,pos:V(.57,0,-.30)},{sec:86.63,pos:V(.57,0,-.30)},{sec:89.3,pos:V(.38,0,-.28)},{sec:95.25,pos:V(.38,0,-.28)},{sec:99.1,pos:V(.94,0,-.37)},{sec:105.2,pos:V(.57,0,-.30)}],beats:[action(0,4.3,"pointForward",V(-.62,1.2,.75),{brow:"furrowed",mouth:"talkOpen",rightArmTarget:towel}),action(CUE.stop,19.2,"beckonWave",V(-.5,1.18,.7),{brow:"furrowed",mouth:"talkOpen",rightArmTarget:towel}),action(19.2,21.4,"idle",V(-.5,1.18,.7),{brow:"furrowed",rightArmTarget:towel}),action(51.65,63.6,"nod",V(.42,1.25,1.84),smile),action(87.0,89.45,"pointForward",V(-.62,.95,.5),smile),action(CUE.cloth-.3,91.95,"beckonWave",V(-.42,1.1,1.1),{...smile,rightArmTarget:towel}),action(95.3,100.9,"nod",V(-.41,1.18,1),smile),action(105.2,durationSec,"idle",V(-.62,1.2,.75),{brow:"furrowed",mouth:"talkOpen",rightArmTarget:towel})]},
  {character:athlete,setId:"gym",initialPos:V(-.48,0,-.58),initialYaw:.1,waypoints:[{sec:32.95,pos:V(-.48,0,-.58)},{sec:37.35,pos:V(-.16,0,-1.3)},{sec:40.35,pos:V(-.16,0,-1.3)},{sec:42.05,pos:V(.81,0,-1.87)}],beats:[action(27.93,32.95,"idle",V(-.15,1.3,2),smile),action(32.95,38.95,"idle",V(.78,.57,-.58),smile),action(40.4,41.3,"excitedHop",V(.61,1.02,1.1),scared),action(41.3,46.2,"nod",V(.73,1.3,1.4),smile),action(46.2,51.65,"idle",V(.73,1.3,1.5),smile)]}
];
export const PLAN:EpisodePlanData={slug:"pasma",durationSec,fps:FPS,shots:SHOTS,actors,
  kicks:[{sec:CUE.ice,amp:.022,decaySec:.19,reason:"Ice hits the tub surface"}],
  fxCues:[{id:"sweat",setId:"street",kind:"sparkle",startSec:12.2,endSec:13.5,actorId:"nico",offset:V(.21,.08,0),scale:.15}]
};
export const EVENTS=[...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:0})),
  ...CUE.bounce.map(t=>({sec:t,type:"bounce",pan:-.24})),{sec:CUE.stop,type:"cloth",pan:.18},{sec:CUE.shake,type:"popBadge",pan:-.27},
  {sec:CUE.ice,type:"splash",dur:.63,pan:.2},{sec:CUE.shower,type:"water",dur:7.45,pan:.30},
  {sec:CUE.balance,type:"metalTap",pan:0},{sec:CUE.pump,type:"crankTurn",pan:.22},
  {sec:snap(CUE.pump+.4),type:"water",dur:4.2,pan:.17},{sec:CUE.cloth,type:"cloth",pan:-.16},{sec:CUE.cup,type:"sip",dur:1.0,pan:-.22}];
