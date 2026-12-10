import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS=30;
export const FRAMES=Math.ceil(5251924*FPS/48000);
const durationSec=FRAMES/FPS;
const snap=(t:number)=>Math.round(t*FPS)/FPS;
const V=(x:number,y:number,z:number):[number,number,number]=>[x,y,z];
const opening=V(.68,1.72,4.72), main=V(0,1.04,-.23);
type Row=[number,string,string,ShotSpec["archetype"],[number,number,number],[number,number,number],number,string,ShotSpec["transitionIn"]?];
const board:Row[]=[
 [0,"shop","the-unlikely-hacker","mediumGroup",opening,main,48,"Three classmates crowd around a proud keyboard owner, not a dangerous intruder."],
 [4.4,"shop","master-of-the-mouse","reactionMCU",V(-1.35,1.63,1.78),V(-.48,1.18,.15),43,"A raised eyebrow becomes a self-satisfied grin."],
 [8.0,"shop","ordinary-computer-shop","establishingWide",V(.15,2.3,6.4),V(0,1.1,-.65),48,"Rows of beige CRTs and mismatched plastic stools put the hero in an ordinary shop.","whipZoomOut"],
 [12.4,"shop","the-secret-window","overTheShoulder",V(.77,1.8,2.22),V(.08,1.27,-.64),45,"An empty profile sits beside a little window of abstract colored code strokes."],
 [16.3,"shop","paste-and-refresh","macroInsert",V(.95,1.58,.88),V(-.34,.99,.005),46,"A key dips and a plain profile suddenly blossoms."],
 [20.0,"shop","a-whole-new-profile","macroInsert",V(.34,1.55,1.02),V(.03,1.38,-.76),43,"A glowing pointer crosses the newly colored profile and its decorative panels."],
 [23.5,"shop","the-profile-sings","twoShot",V(-.22,1.75,3.9),V(.05,1.08,-.12),49,"Speaker cones pulse while the first friend spots the transformation."],
 [27.2,"shop","computer-shop-genius","lowAngleHero",V(-2.20,1.05,3.25),V(-.15,1.19,.02),49,"The hero strikes a tiny victory pose as reactions spread independently."],
 [33.0,"analogy","not-a-break-in","establishingWide",V(.1,2.1,5.9),V(0,1.24,-.6),49,"A cheerful decorative wall stands beside a shut steel vault.","whipPanRight"],
 [35.6,"analogy","lock-stays-locked","macroInsert",V(2.34,1.63,1.15),V(1.32,1.26,-.78),45,"The vault's bolts remain engaged while the room changes around it."],
 [39.9,"analogy","browser-is-a-room","twoShot",V(-.95,1.85,4.0),V(-.5,1.17,-.54),49,"The novice points to movable picture blocks rather than trying the lock."],
 [44.2,"analogy","color-and-size","macroInsert",V(-1.7,1.81,1.32),V(-1.08,1.35,-.86),47,"Three colored panels resize and an image tile slides into a new slot."],
 [48.3,"analogy","paint-not-intrusion","mediumClose",V(-2.10,1.65,2.52),V(-1.03,1.16,-.51),46,"A roller travels across a blank wall and leaves a warm stripe.","whipPanLeft"],
 [52.2,"analogy","curtains-not-cracking","twoShot",V(.07,1.81,4.57),V(.0,1.24,-.70),49,"Curtains part on the left; the vault on the right never opens."],
 [56.3,"shop","why-the-awe","reactionMCU",V(1.48,1.61,2.15),V(.66,1.25,.18),44,"An awestruck friend looks from the keyboard to its ordinary owner.","whipPanLeft"],
 [60.2,"shop","the-answer-is-access","twoShot",V(-.39,1.87,4.2),V(.0,1.16,-.24),48,"The owner makes room so a friend can see the controls."],
 [64.4,"shop","rare-sight","overTheShoulder",V(-.73,1.73,2.11),V(.0,1.36,-.76),45,"A reflected glow makes the unfamiliar code window feel like a secret door."],
 [68.5,"shop","movie-hacker-fantasy","lowAngleHero",V(1.45,1.10,2.8),V(-.5,1.20,.15),47,"An oversized pair of sunglasses descends on the hero for a moment."],
 [72.4,"shop","back-to-the-kid","reactionMCU",V(.75,1.7,1.93),V(-.48,1.21,.15),43,"The sunglasses disappear, revealing the same delighted child."],
 [76.4,"shop","profile-controls-open","macroInsert",V(.17,1.55,.96),V(.03,1.37,-.76),44,"A panel swings aside on screen and exposes editable colored blocks.","whipZoomIn"],
 [80.4,"analogy","closed-by-default","macroInsert",V(2.34,1.63,1.15),V(1.32,1.26,-.78),45,"A second steel bolt slides home instead of exposing a dangerous mechanism.","whipPanRight"],
 [84.0,"shop","ordinary-hands-get-a-turn","mediumGroup",V(.47,1.92,4.63),V(0,1.14,-.12),49,"The classmates stop watching and try their own changes.","whipPanLeft"],
 [88.0,"office","first-steps-to-a-job","establishingWide",V(.1,2.12,5.25),V(0,1.13,-.46),47,"A matching shirt and familiar desk gesture connect the child to an adult developer.","whipZoomOut"],
 [92.2,"office","pieces-become-a-site","macroInsert",V(.5,1.61,1.25),V(.02,1.31,-.70),45,"Small colored blocks snap into a polished page layout."],
 [96.0,"shop","where-it-started","twoShot",V(-.54,1.85,4.15),V(0,1.1,-.22),49,"The finished modern page cuts back to a gloriously excessive old profile.","whipPanLeft"],
 [100.0,"shop","looks-like-magic","reactionMCU",V(-1.35,1.63,1.78),V(-.48,1.18,.15),43,"The supposed magician glances at the star-covered result with an innocent grin."],
 [107.2,"shop","question-returns","mediumGroup",V(.96,1.81,4.92),main,48,"The classmates settle back into the opening arrangement while the profile resets."],
];
export const SHOTS:ShotSpec[]=board.map(([at,setId,name,archetype,camPos,target,fov,visualNewInfo,transitionIn="cut"],i)=>{
 const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec,last=i===board.length-1;
 const dx=(i%2?1:-1)*(archetype==="macroInsert"?.15:.32);
 const end=last?opening:V(camPos[0]+dx,camPos[1]+(i%2?.08:-.08),camPos[2]-.08);
 const look=last?main:V(target[0]+dx*.18,target[1]+.025,target[2]);
 return {id:i+1,name,setId,archetype,startSec,endSec,camPos,target,camPosEnd:end,targetEnd:look,fov,transitionIn,visualNewInfo,
 lightPreset:setId==="shop"?"warm_workshop":"bright_day",holdStyle:"authored",narrativePurpose:i===0?"hook_mystery":last?"loop_bridge":i>=22?"payoff_reveal":archetype==="macroInsert"?"insert_proof":"setup",
 pushRate:last?0:archetype==="macroInsert"?.025:.045,dofBlur:archetype==="macroInsert"?10:archetype==="reactionMCU"?8:3,subtitleTopPercent:81,
 keys:[{sec:startSec,camPos,target,fov,roll:i===0?0:i%2?.026:-.026},{sec:startSec+(endSec-startSec)*.38,durSec:.8,camPos:end,target:look,fov:last?48:fov-.8,roll:last?0:i%2?-.018:.022}]};
});
export const CUE={paste:snap(18.55),stars:snap(25.60),song:snap(28.20),hero:snap(31.10),lock:snap(36.1),layout:snap(44.7),paint:snap(50.70),curtain:snap(52.8),reveal:snap(62.90),sunglasses:snap(71.80),open:snap(77.1),bolt:snap(81.0),learn:snap(85.0),payoff:snap(88.0),assemble:snap(93.1),magic:snap(106.50),reset:snap(107.20)};
export const KEY_TAPS=[CUE.paste,...[84.7,85.13,85.6,89.0,89.43,89.88,92.9,93.25,93.6].map(snap)];
const hero:CharacterIdentity={id:"nico",heightM:1.59,build:"child",hair:"spiky",hairColor:"#342638",skin:"#cc9067",top:"striped",topColor:"#50a29a",accentColor:"#f4ce78",pantsColor:"#48516c"};
const friend:CharacterIdentity={id:"bea",heightM:1.57,build:"lean",hair:"braids",hairColor:"#3d2931",skin:"#b87b54",top:"plain",topColor:"#d78362",pantsColor:"#635575"};
const friend2:CharacterIdentity={id:"jojo",heightM:1.66,build:"broad",hair:"sidePart",hairColor:"#45343b",skin:"#d5a173",top:"vest",topColor:"#7986ba",accentColor:"#f0d4a3",pantsColor:"#4a5263",accessory:"eyeglasses"};
const friend3:CharacterIdentity={id:"sam",heightM:1.42,build:"child",hair:"pompadour",hairColor:"#493132",skin:"#c78c62",top:"plain",topColor:"#d4ae54",pantsColor:"#655465"};
const act=(startSec:number,endSec:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],details:Partial<ActionBeat>={}):ActionBeat=>({startSec,endSec,gesture,lookAt,...details});
const screen=V(.02,1.35,-.70),owner=V(-.48,1.20,.15),awe={eye:"wide",mouth:"aweO"} as const,smile={mouth:"smile"} as const;
const actors:ActorTrackSpec[]=[
 {character:hero,setId:"shop",initialPos:V(-.48,0,.16),initialYaw:.37,beats:[act(0,4.4,"idle",V(.6,1.25,.7),{brow:"raised"}),act(4.4,8,"nod",V(-1,1.3,1.4),smile),act(8,16.3,"idle",screen,{mouth:"concentrate"}),act(CUE.paste-.21,CUE.paste+.29,"patSurface",screen,{rightHandSocket:"refresh",actionSec:.5,mouth:"concentrate"}),act(20,27.2,"idle",screen,smile),act(CUE.hero,33,"cheerHandsUp",V(-.3,1.3,1.7),smile),act(56.3,64.4,"beckonWave",V(.65,1.2,.25),smile),act(64.4,68.5,"idle",screen,{mouth:"concentrate"}),act(CUE.sunglasses,72.4,"pointUp",V(-.4,1.4,1.8),smile),act(72.4,76.4,"nod",screen,smile),act(76.4,80.4,"pointForward",screen,smile),act(84,88,"idle",V(.66,1.2,.2),smile),act(96,107.2,"nod",screen,smile),act(107.2,durationSec,"idle",V(.6,1.25,.7),{brow:"raised"})]},
 {character:friend,setId:"shop",initialPos:V(.66,0,.24),initialYaw:-.28,beats:[act(0,8,"idle",screen,awe),act(8,16,"nod",owner,smile),act(23.8,25.1,"pointForward",screen,awe),act(28.65,30.8,"excitedHop",owner,awe),act(56.3,60.2,"shakeHead",owner,{brow:"raised"}),act(61.4,63.6,"nod",screen,smile),...KEY_TAPS.filter(t=>t>84&&t<88).map(t=>act(t-.075,t+.105,"patSurface",screen,{rightHandSocket:"friendKey",actionSec:.178,mouth:"concentrate"})),act(96,103.8,"idle",screen,awe),act(104.3,durationSec,"idle",screen,awe)]},
 {character:friend2,setId:"shop",initialPos:V(.18,0,-1.48),initialYaw:.12,beats:[act(0,8,"idle",screen,awe),act(12,14.3,"pointUp",owner,{brow:"raised"}),act(24.9,26.2,"nod",screen,awe),act(29.3,30.9,"cheerHandsUp",owner,smile),act(61.8,64,"pointForward",screen,{brow:"raised"}),act(85.4,87.4,"nod",screen,smile),act(99,103.7,"idle",screen,awe)]},
 {character:friend3,setId:"shop",initialPos:V(-.96,0,-1.27),initialYaw:.3,beats:[act(0,8,"idle",screen,awe),act(13.2,15,"nod",owner,{brow:"raised"}),act(26,27.1,"pointForward",screen,awe),act(29.9,31.1,"excitedHop",owner,smile),act(86.1,87.7,"cheerHandsUp",screen,smile)]},
 {character:{...hero,id:"decorator",heightM:1.65,build:"lean"},setId:"analogy",initialPos:V(-.52,0,.32),initialYaw:.1,beats:[act(31.3,35.6,"shakeHead",V(1.32,1.2,-.8),{brow:"skeptical"}),act(40.1,43.7,"pointForward",V(-1.1,1.35,-.87),smile),act(48.4,50.0,"pointUp",V(-1,1.6,-.8),smile),act(52.3,55.9,"beckonWave",V(-1.1,1.4,-.8),smile),act(80.4,83.9,"shakeHead",V(1.32,1.2,-.8),{brow:"skeptical"})]},
 {character:{...hero,id:"developer",heightM:1.77,build:"lean",hair:"sidePart",top:"buttoned",accessory:"eyeglasses"},setId:"office",initialPos:V(-.60,0,.12),initialYaw:.30,beats:[...KEY_TAPS.filter(t=>t>88).map(t=>act(t-.075,t+.105,"patSurface",V(.02,1.31,-.70),{rightHandSocket:"officeKey",actionSec:.178,mouth:"concentrate"})),act(94,96,"nod",V(.02,1.31,-.70),smile)]},
];
export const PLAN:EpisodePlanData={slug:"friendster",durationSec,fps:FPS,shots:SHOTS,actors};
export const EVENTS=[...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:s.transitionIn.endsWith("Left")?-.35:.35})),...KEY_TAPS.map(sec=>({sec,type:"key",pan:0})),...[CUE.stars,CUE.open,CUE.assemble,CUE.magic].map(sec=>({sec,type:"chime",pan:.15})),...[CUE.lock,CUE.bolt].map(sec=>({sec,type:"metalTap",pan:.27})),{sec:CUE.paint,type:"paint",pan:-.25},{sec:CUE.curtain,type:"curtain",pan:-.2},{sec:CUE.hero,type:"popBadge",pan:0},{sec:CUE.song,type:"startup",pan:.1}];
