import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5103532 * FPS / 48000);
const durationSec = FRAMES / FPS;
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x,y,z];
// Measured against the approved stitched-WAV word alignment.
export const CUE = { book:snap(18.5), glint:snap(3.36), focus:snap(32.5), pages:snap(41.4), halo:snap(61.36), scholar:snap(76.36), shelf:snap(82.6), phone:snap(80.06), payoff:snap(92.92), return:snap(104.3) };
const opening=v(.25,1.52,4.7), openingLook=v(0,.95,.1), book=v(0,.99,-.2), eye=v(.1,1.48,-.5);

type Board = [number,string,string,ShotSpec["archetype"],ReturnType<typeof v>,ReturnType<typeof v>,number,string,ShotSpec["transitionIn"]?];
const board: Board[] = [
  [0,"classroom","the-answer-before-the-quiz","mediumGroup",opening,openingLook,49,"The center child is flanked by two classmates who look at his glasses before his face."],
  [3.1,"classroom","a-pair-of-lenses","reactionMCU",v(.64,1.52,2.66),v(0,1.22,.65),45,"Round glasses catch the window light while their owner is still silent."],
  [4.8,"classroom","a-book-that-outweighs-the-bag","macroInsert",v(-1.25,2.55,1.13),book,49,"A thick book and a soft schoolbag make the weight comparison visible."],
  [8.0,"classroom","first-day-sunlight","establishingWide",v(-.65,2.43,6.75),v(0,1.1,-.6),49,"Desks, a clean blackboard and unmarked notebooks establish a classroom before the quiz.","whipZoomOut"],
  [12.1,"classroom","already-the-authority","twoShot",v(-1.9,1.73,3.45),v(-.4,1.12,.4),49,"One classmate leans in first; another follows after seeing her reaction."],
  [16.05,"classroom","hardback-landing","macroInsert",v(.91,1.54,1.58),book,49,"The oversized volume drops onto the wood and settles with its layered pages visible."],
  [19.5,"classroom","a-heavy-reputation","lowAngleHero",v(-1.39,.81,3.43),v(-.3,1.01,.23),49,"The child stands beside his book while the class waits for an answer."],
  [22.4,"classroom","the-room-listens","mediumGroup",v(.1,1.97,5.25),v(0,1.12,.23),49,"The owner hesitates while the two listeners independently turn toward him."],
  [26.2,"classroom","wait-a-second","reactionMCU",v(1.9,1.57,2.24),v(.86,1.13,.13),45,"A classmate's raised eyebrow breaks the shared assumption."],
  [29.1,"optics","what-a-lens-actually-does","establishingWide",v(-.35,2.02,5.25),v(0,1.24,-.25),49,"A physical eye cutaway replaces classroom status with a visible optical mechanism.","whipPanRight"],
  [CUE.focus,"optics","rays-reach-the-retina","macroInsert",v(2.40,1.90,2.70),eye,48,"Light converges onto the back of the eye after the corrective lens moves into place."],
  [35.4,"optics","the-same-child-sees-clearly","twoShot",v(-2.80,1.80,3.10),v(-.42,1.13,.14),49,"The child relaxes his squint; only focus changes, not his head or body."],
  [39.0,"classroom","owning-isnt-reading","macroInsert",v(-.86,1.65,1.47),book,49,"The enormous stack of untouched pages dwarfs the few leaves being turned.","whipPanLeft"],
  [43.4,"classroom","not-every-page","reactionMCU",v(.50,1.58,2.30),v(-.78,1.20,.65),45,"The reader looks uncertain instead of pretending to know every answer."],
  [47.6,"classroom","two-things-not-a-guarantee","mediumGroup",v(.45,2.02,5.4),v(0,1.05,.13),49,"A book and glasses remain unchanged as the classmates trade skeptical looks."],
  [51.6,"classroom","respect-happens-fast","twoShot",v(1.56,1.76,3.45),v(.4,1.12,.30),49,"The skeptical friend notices the other listener still nodding before hearing an answer."],
  [55.5,"optics","the-shortcut-is-in-the-observer","mediumClose",v(-2.05,1.65,2.91),v(-.80,1.13,.57),46,"The observer points toward his own temple rather than the corrective lens.","whipZoomIn"],
  [59.2,"classroom","an-assumption-gets-a-halo","lowAngleHero",v(-.52,1.14,3.69),v(0,1.25,.45),49,"A gold orbit builds around the familiar visual signals, not around a changing brain.","whipPanLeft"],
  [63.3,"classroom","one-cue-becomes-a-whole-person","overTheShoulder",v(1.56,1.78,3.71),v(0,1.30,.5),48,"The listener's foreground shoulder leads the eye toward the increasingly idealized classmate."],
  [67.2,"classroom","the-listener-adds-the-praise","reactionMCU",v(-2.02,1.56,2.16),v(-.83,1.16,.2),45,"The admirer supplies a confident nod while the quiet owner stays the same."],
  [73.4,"library","the-old-information-gate","establishingWide",v(-.42,2.23,6.12),v(0,1.32,-.8),49,"A scholar, a reading desk and carefully matched volumes explain the older visual association.","whipPanRight"],
  [77.1,"library","knowledge-needed-a-place","twoShot",v(-1.80,1.87,3.83),v(-.1,1.17,.2),49,"The scholar gives way to a child who approaches the same scarce physical reference."],
  [79.7,"library","a-pocket-sized-comparison","macroInsert",v(1.55,1.57,1.33),v(.78,1.2,-.28),48,"A small phone with a magnifying-glass symbol contrasts with the depth of the bookcase."],
  [CUE.shelf,"library","a-whole-shelf-for-a-question","lowAngleHero",v(.29,1.08,4.21),v(0,1.40,-1.50),49,"Multiple heavy reference volumes appear in sequence across the shelf."],
  [86.0,"library","not-every-house-had-one","establishingWide",v(-.3,2.08,5.72),v(0,1.23,-.6),49,"The complete matched set fills an entire piece of furniture, beyond one student's possession."],
  [89.3,"library","the-answer-is-on-a-page","macroInsert",v(-.68,1.64,1.54),v(0,.99,-.25),49,"A page opens to a small globe illustration as the pupil finally studies the source."],
  [CUE.payoff,"classroom","the-reputation-is-the-shortcut","mediumGroup",v(.12,1.98,5.31),v(0,1.16,.3),49,"The familiar classmates return; their reactions cause the halo, not a change in intelligence.","whipPanLeft"],
  [97.1,"classroom","look-past-the-cover","twoShot",v(-1.61,1.77,3.65),v(-.30,1.12,.28),49,"The admirer drops the knowing expression and looks toward the book itself."],
  [100.5,"library","answers-still-need-reading","mediumClose",v(1.84,1.71,3.16),v(.48,1.12,.30),47,"The younger reader chooses a page instead of posing with the volume.","whipZoomIn"],
  [CUE.return,"classroom","back-to-the-question","mediumGroup",v(-.35,1.66,5.00),openingLook,49,"The lens returns to the original framing so the question can begin again.","whipPanRight"],
];

export const SHOTS: ShotSpec[] = board.map(([at,setId,name,archetype,camPos,target,fov,visualNewInfo,transitionIn="cut"],i) => {
  const startSec=snap(at), endSec=board[i+1] ? snap(board[i+1][0]) : durationSec, last=i===board.length-1;
  const side=(i%2 ? -.24 : .28)*(archetype==="macroInsert" ? .55 : 1);
  const end=last ? opening : v(camPos[0]+side,camPos[1]+(i%2 ? .09 : -.07),camPos[2]-.15);
  const look=last ? openingLook : v(target[0]+side*.16,target[1]+(i%2 ? -.02 : .025),target[2]);
  return {id:i+1,startSec,endSec,setId,name,archetype,camPos,target,camPosEnd:end,targetEnd:look,fov,visualNewInfo,transitionIn,
    lightPreset:setId==="library" ? "warm_workshop" : "bright_day",narrativePurpose:last ? "loop_bridge" : !i ? "hook_mystery" : startSec>=93 ? "payoff_reveal" : archetype==="macroInsert" ? "insert_proof" : "setup",
    holdStyle:"authored",pushRate:last ? 0 : archetype==="establishingWide" ? -.025 : .045,dofBlur:archetype==="macroInsert" ? 11 : archetype==="reactionMCU" ? 9 : 4,subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov,roll:!i ? 0 : i%2 ? -.035 : .035},
      {sec:startSec+(endSec-startSec)*(last ? .16 : .39),durSec:last ? 1 : .78,camPos:end,target:look,fov:last ? 49 : fov-1,roll:last ? 0 : i%2 ? .012 : -.012}],
  };
});

// The child drawing occupies 60% of its padded card, unlike the taller silhouettes.
const nico:CharacterIdentity={id:"nico",heightM:1.85,build:"child",hair:"sidePart",hairColor:"#322638",skin:"#c78e65",top:"buttoned",topColor:"#f4e5c6",accentColor:"#3f8291",pantsColor:"#36536e",accessory:"eyeglasses"};
const lea:CharacterIdentity={id:"lea",heightM:1.45,build:"lean",hair:"braids",hairColor:"#342536",skin:"#aa7351",top:"vest",topColor:"#ce6c74",accentColor:"#fff0d1",pantsColor:"#725b84"};
const jun:CharacterIdentity={id:"jun",heightM:1.38,build:"broad",hair:"spiky",hairColor:"#49323b",skin:"#dca272",top:"striped",topColor:"#4f9e95",accentColor:"#f7ce7d",pantsColor:"#4e6485"};
const scholar:CharacterIdentity={id:"scholar",heightM:1.70,build:"elderStooped",hair:"balding",hairColor:"#ded7c6",skin:"#b58261",top:"vest",topColor:"#7b5c88",accentColor:"#e8c8a0",pantsColor:"#4b4b68",accessory:"glassesMustache"};
const act=(a:number,b:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],face:Partial<ActionBeat>={}):ActionBeat=>({startSec:snap(a),endSec:snap(b),gesture,lookAt,...face});
const forward=v(0,1.2,3), awe={eye:"wide",mouth:"aweO"} as const, grin={mouth:"smile"} as const;
const actors:ActorTrackSpec[]=[
  {character:nico,setId:"classroom",initialPos:v(0,0,.65),initialYaw:0,
    waypoints:[{sec:14.6,pos:v(0,0,.65)},{sec:15.8,pos:v(-.78,0,.65)},{sec:21.2,pos:v(-.78,0,.65)},{sec:22.3,pos:v(0,0,.65)},{sec:37.4,pos:v(0,0,.65)},{sec:38.8,pos:v(-.78,0,.65)},{sec:45.9,pos:v(-.78,0,.65)},{sec:47.3,pos:v(0,0,.65)}],
    beats:[act(0,8,"idle",forward,grin),act(12.4,14.4,"beckonWave",v(-.6,1.15,1.2),grin),act(19.5,22.2,"idle",forward,{brow:"raised"}),act(22.6,26.1,"shakeHead",forward,{mouth:"concentrate"}),act(43.4,46.2,"shakeHead",v(-.1,1.1,2),{brow:"sad",mouth:"concentrate"}),act(59.2,66.9,"idle",forward,{brow:"raised"}),act(93.0,96.7,"idle",forward,grin),act(CUE.return,durationSec,"idle",forward,grin)]},
  {character:lea,setId:"classroom",initialPos:v(-.83,0,.2),initialYaw:.2,
    waypoints:[{sec:14.4,pos:v(-.83,0,.2)},{sec:15.7,pos:v(-1.55,0,.13)},{sec:21.3,pos:v(-1.55,0,.13)},{sec:22.4,pos:v(-.83,0,.2)},{sec:37.3,pos:v(-.83,0,.2)},{sec:38.8,pos:v(-1.55,0,.13)},{sec:46,pos:v(-1.55,0,.13)},{sec:47.4,pos:v(-.83,0,.2)}],
    beats:[act(.5,3.1,"nod",v(0,1.24,1),awe),act(8.5,11.8,"pointForward",v(.2,1.1,1),grin),act(12.1,14.4,"nod",v(0,1.24,1),awe),act(23.2,26.2,"idle",v(0,1.24,1),awe),act(48.3,51.5,"shakeHead",v(.4,1.14,1),{brow:"skeptical"}),act(59.6,63.1,"pointUp",v(0,1.7,1),awe),act(67.2,70.8,"nod",v(0,1.24,1),{eye:"happyArc"}),act(94.5,97.0,"nod",v(0,1.2,1),grin),act(97.2,100.4,"idle",v(0,.97,-.2),{brow:"raised"})]},
  {character:jun,setId:"classroom",initialPos:v(.86,0,.13),initialYaw:-.2,
    beats:[act(1.6,3.1,"idle",v(0,1.25,1),{brow:"raised"}),act(12.8,15.8,"nod",v(0,1.25,1),awe),act(CUE.book+.25,19.4,"excitedHop",v(0,1,.3),awe),act(22.9,26.1,"nod",v(0,1.24,1),grin),act(26.2,29,"shakeHead",v(.3,1.2,1.4),{brow:"skeptical"}),act(51.6,55.4,"idle",v(-.7,1.2,1),{brow:"skeptical"}),act(64.1,67.1,"nod",v(0,1.25,1),awe),act(95.1,97,"pointForward",v(0,1.2,1),grin),act(CUE.return,durationSec,"idle",v(0,1.2,1),{brow:"raised"})]},
  {character:nico,setId:"optics",initialPos:v(-.92,0,.65),initialYaw:.12,
    beats:[act(29.1,CUE.focus,"idle",v(-.3,1.3,2),{eye:"squint",mouth:"concentrate"}),act(CUE.focus,35.4,"idle",v(-.3,1.3,2),{eye:"open"}),act(35.4,38.9,"nod",v(-.3,1.3,2),grin),act(55.5,59.1,"pointUp",v(-.2,1.6,2),{brow:"raised"})]},
  {character:scholar,setId:"library",initialPos:v(-.8,0,.55),initialYaw:.1,
    beats:[act(71.1,75.0,"idle",v(0,1.2,2),grin),act(75.2,78.8,"pointForward",v(.2,1.2,2),grin),act(86.2,89.2,"nod",v(.4,1.2,1.5),grin)]},
  {character:{...nico,id:"reader"},setId:"library",initialPos:v(.72,0,.65),initialYaw:-.1,
    beats:[act(75.9,78.9,"idle",v(-.4,1.3,1.4),awe),act(79.5,82.4,"pointUp",v(.1,1.8,-1),awe),act(86.6,89.2,"shakeHead",v(0,1.2,1.5),{brow:"raised"}),act(89.4,92.9,"idle",v(0,1.0,-.25),{mouth:"concentrate"}),act(100.5,103.3,"idle",v(0,1.0,-.25),grin)]},
];
export const PLAN:EpisodePlanData={slug:"salamin",fps:FPS,durationSec,shots:SHOTS,actors,kicks:[{sec:CUE.book,amp:.035,decaySec:.23,reason:"Heavy encyclopedia lands on the classroom desk"}]};
export const EVENTS=[...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:s.transitionIn.endsWith("Left") ? -.3 : .3})),
  {sec:CUE.book,type:"bookThud",pan:0},{sec:CUE.glint,type:"glint",pan:0},{sec:CUE.focus,type:"focus",pan:.15},
  ...[CUE.pages,CUE.pages+.47,CUE.pages+.94,89.5,90.1,100.8].map(sec=>({sec:snap(sec),type:"page",pan:-.1})),
  {sec:CUE.halo,type:"glint",pan:0},{sec:CUE.shelf,type:"bookSlide",pan:-.2},{sec:CUE.phone,type:"focus",pan:.25},{sec:CUE.payoff,type:"glint",pan:0}];
