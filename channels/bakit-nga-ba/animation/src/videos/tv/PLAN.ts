import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5203422 * FPS / 48000);
const durationSec = FRAMES / FPS;
const snap = (s:number) => Math.round(s*FPS)/FPS;
const v = (x:number,y:number,z:number):[number,number,number] => [x,y,z];
// Locked to the reviewed stitched-WAV alignment in shorts/32-malapit-sa-tv.
// Source word times stay in seconds; picture and events snap to the 30fps clock.
export const CUE = {
  sofa:5.92, edge:9.16, floor:11.91, shot:11.18, motherLook:14.78, mother:17.28, back:18.92,
  blur:23.8, unreadableEnd:25.88, reverse:32.98, siblings:38.68, idol:41.76, tiny:46.36, compare:50.06,
  notBlind:52.8, fatigue:55.46, blinkSentence:60.6, blink:61.76, discomfort:64.08,
  rest:66.8, restBlink:68.54, distance:69.4, persistent:72.04,
  school:76.04, street:80.48, wave:83.36, exam:85.56, trial:91.58, glasses:91.88, home:93.7,
  payoff:97.38, brother:102.04, admit:104.2, return:106.66,
  family:5.92, explanation:28.26, eyeHealth:55.46,
} satisfies Record<string,number>;
export const CUE_TIMING = "locked-reviewed-word-alignment";
const tv=v(0,1.37,-2.64), child=v(-.47,1.07,.7);
const opening=v(-1.85,1.43,-1.27), openingLook=child;
export const POV = {cam:v(0,1.33,1.65),target:tv,fov:48};
type Board=[number,string,string,ShotSpec["archetype"],[number,number,number],[number,number,number],number,string,ShotSpec["transitionIn"]?];
const board:Board[]=[
  [0,"livingroom","too-close-question","reactionMCU",opening,openingLook,48,"A child cranes toward the game while the TV edge fills one corner."],
  [3.4,"livingroom","the-gap-keeps-shrinking","establishingWide",v(2.4,2.5,5.6),v(0,1,-.6),50,"A sofa, rug and TV establish the whole distance the child will cross.","whipZoomOut"],
  [CUE.sofa,"livingroom","starting-on-the-sofa","twoShot",v(-2.26,1.83,-.25),v(-.05,1.13,1),49,"Kuya watches calmly while his younger brother starts leaning forward."],
  [CUE.edge,"livingroom","just-one-cushion-closer","mediumClose",v(-2.67,1.93,-1.61),v(-.47,1.05,.16),46,"The child leaves the cushion and advances along the open rug edge."],
  [CUE.floor,"livingroom","last-shot-on-the-floor","lowAngleHero",v(-2.35,1.02,1.55),v(-.55,.8,-.75),47,"Now on the floor, the child follows the basketball's high arc."],
  [CUE.motherLook,"livingroom","kitchen-look","reactionMCU",v(.55,1.95,.15),v(1.8,1.35,-1.65),45,"Mother stops at the kitchen opening before the warning arrives."],
  [CUE.back,"livingroom","the-retreat","establishingWide",v(2.4,2.5,5.6),v(0,1,-.6),50,"The same rug now traces the child's retreat without implying eye damage."],
  [CUE.blur,"livingroom","sofa-pov-before","overTheShoulder",POV.cam,POV.target,POV.fov,"The court remains recognizable but its small team symbols merge into soft blobs."],
  [26.0,"livingroom","not-the-result-he-wanted","reactionMCU",v(-1.99,1.63,-.89),v(-.47,1.13,1),45,"A squint replaces excitement; Kuya can already recognize the winning team."],
  [29.0,"clinic","which-came-first","mediumGroup",v(-.7,2.1,5.5),v(0,1.3,-.2),49,"An eye-care room replaces the household warning with an examination.","whipPanRight"],
  [CUE.reverse,"livingroom","distance-before-approach","overTheShoulder",POV.cam,POV.target,POV.fov,"The distant screen is already soft before anyone moves closer.","whipPanLeft"],
  [CUE.siblings,"livingroom","same-place-two-reasons","birdsEyeOverhead",v(0,3.39,-2.44),v(0,.5,-.65),65,"Separated silhouettes share the floor but aim at different parts of the same screen."],
  [CUE.idol,"livingroom","the-big-face-fan","reactionMCU",v(1.8,1.35,-1.4),v(.51,.95,-.65),46,"The sister beams at a star cameo instead of searching the score."],
  [CUE.tiny,"livingroom","the-small-symbol-search","macroInsert",v(.35,1.5,-.95),v(.22,1.83,-2.55),48,"Tiny shoe and ball symbols make a different visual task from recognizing a large face."],
  [CUE.compare,"livingroom","same-position-different-task","mediumGroup",v(0,2.0,3.6),v(0,.65,-.65),49,"One sibling celebrates the face; the other keeps squinting at the top corner."],
  [CUE.notBlind,"clinic","no-blindness-transformation","twoShot",v(-1.9,1.8,3.4),v(-.2,1.1,.2),49,"The child and examiner remain ordinary people; there is no damaged-eye gag.","whipPanRight"],
  [CUE.fatigue,"clinic","a-tired-eye-not-a-burn","macroInsert",v(.45,1.85,2.75),v(.1,1.55,-.2),47,"A tabletop eyelid model stays open while its thin surface sheen slowly fades."],
  [CUE.blinkSentence,"clinic","a-long-stare-between-blinks","macroInsert",v(-.9,1.76,2.35),v(.1,1.55,-.2),47,"The eye model shows one brief blink surrounded by a much longer open-eyed interval."],
  [CUE.discomfort,"livingroom","fixed-on-the-screen","reactionMCU",v(-2.38,1.92,-1.89),v(-.65,.86,-.65),46,"The seated child squints and frowns without a damaged-eye transformation.","whipPanLeft"],
  [CUE.rest,"livingroom","commercial-break","twoShot",v(-2.6,1.55,-.15),v(-.4,1.15,.5),49,"The remote stays on its table as both children turn away from a shape-only commercial.","whipPanLeft"],
  [68.5,"clinic","a-blink-spreads-the-film","macroInsert",v(-.9,1.76,2.35),v(.1,1.55,-.2),47,"The lid sweeps over the model and leaves a smooth surface sheen, not a repaired retina.","whipZoomIn"],
  [71.53,"livingroom","look-outside","mediumClose",v(-1.6,1.5,3.4),v(.15,1.6,-2.4),48,"The child looks toward distant trees rather than moving even closer to the TV.","whipPanLeft"],
  [CUE.school,"school","the-board-is-still-far","overTheShoulder",v(-1.6,2.0,5.4),v(0,1.75,-2.9),49,"At school, the child squints at small chalk shapes despite having rested.","whipPanRight"],
  [CUE.street,"school","who-is-waving","establishingWide",v(9,2.1,4.3),v(9,1,-1.1),49,"Outside the school, a friend across the striped road waves before the child recognizes her."],
  [CUE.exam,"clinic","check-the-eyes","twoShot",v(-1.8,1.8,3.7),v(-.1,1.12,.3),49,"A clinician shows a trial frame; the child looks at a shape chart, not a tape measure.","whipPanLeft"],
  [CUE.trial,"clinic","try-a-lens","macroInsert",v(-.35,1.6,.6),v(.28,1.3,-.3),48,"A pair of round trial lenses turns on its stand beside the examination chair."],
  [CUE.home,"livingroom","back-on-the-sofa-with-glasses","twoShot",v(-2.11,1.79,-.52),v(0,1.15,1),49,"Visible glasses and a relaxed face return to the exact sofa used earlier.","whipPanRight"],
  [CUE.payoff,"livingroom","sofa-pov-after","overTheShoulder",POV.cam,POV.target,POV.fov,"The same tiny team icons are now distinct through a foreground glasses rim."],
  [CUE.brother,"livingroom","kuya-was-right","twoShot",v(1.0,1.8,3.5),v(-.35,1.2,.55),49,"Kuya points to the winning shoe icon; the younger brother gives a reluctant nod."],
  [CUE.return,"livingroom","the-question-loops","reactionMCU",v(-2,1.55,-1.1),openingLook,48,"The lens and the child's original curious expression return to the opening view.","whipZoomIn"],
];
export const SHOTS:ShotSpec[]=board.map(([at,setId,name,archetype,camPos,target,fov,visualNewInfo,transitionIn="cut"],i)=>{
  const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec,last=i===board.length-1;
  const isPOV=name.startsWith("sofa-pov")||name==="distance-before-approach";
  const shift=(i%2?-.23:.27)*(archetype==="macroInsert"?.5:1);
  const end=last?opening:isPOV?v(camPos[0]+.045,camPos[1],camPos[2]-.07):v(camPos[0]+shift,camPos[1]+.06,camPos[2]-.11);
  const look=last?openingLook:isPOV?target:v(target[0]+shift*.18,target[1]+.02,target[2]);
  return {id:i+1,name,setId,startSec,endSec,archetype,transitionIn,lightPreset:"bright_day",visualNewInfo,
    narrativePurpose:last?"loop_bridge":i===0?"hook_mystery":startSec>=93?"payoff_reveal":archetype==="macroInsert"?"insert_proof":"setup",
    camPos,target,camPosEnd:end,targetEnd:look,fov,holdStyle:"authored",pushRate:last||isPOV?0:archetype==="establishingWide"||archetype==="birdsEyeOverhead"?-.018:.045,
    dofBlur:isPOV||archetype==="establishingWide"?0:archetype==="macroInsert"?8:5,subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov,roll:i===0||isPOV?0:i%2?-.035:.035},
      {sec:startSec+(last?.2:.36)*(endSec-startSec),durSec:.8,camPos:end,target:look,fov:last?48:isPOV?fov:fov-1,roll:last||isPOV?0:i%2?.012:-.012}]};
});
const boy:CharacterIdentity={id:"miko",build:"child",heightM:1.78,hair:"spiky",hairColor:"#382a36",skin:"#ce9369",top:"striped",topColor:"#df9250",accentColor:"#fff0cc",pantsColor:"#496c83"};
const kuya:CharacterIdentity={id:"kuya",build:"lean",heightM:1.53,hair:"pompadour",hairColor:"#342d39",skin:"#b77b56",top:"vest",topColor:"#477f96",accentColor:"#f3d88d",pantsColor:"#4c4e75"};
const sister:CharacterIdentity={id:"aya",build:"average",heightM:1.30,hair:"braids",hairColor:"#4b3040",skin:"#dfa576",top:"buttoned",topColor:"#b9638a",accentColor:"#f8db8a",pantsColor:"#536f82"};
const mother:CharacterIdentity={id:"nanay",build:"broad",heightM:1.79,hair:"grandmaBun",hairColor:"#453240",skin:"#bd835e",top:"apron",topColor:"#65a297",accentColor:"#ffe8b1",pantsColor:"#715075"};
const doctor:CharacterIdentity={id:"doctor",build:"elderStooped",heightM:1.72,hair:"sidePart",hairColor:"#b1ada0",skin:"#a97153",top:"jacket",topColor:"#e8e4cc",accentColor:"#468c98",pantsColor:"#4b6471",accessory:"eyeglasses"};
const act=(a:number,b:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],face:Partial<ActionBeat>={}):ActionBeat=>({startSec:snap(a),endSec:snap(b),gesture,lookAt,...face});
const smile={mouth:"smile"} as const, squint={eye:"squint",mouth:"concentrate",brow:"furrowed"} as const;
export const FLOOR_CAST={boy,sister};
export const FLOOR_WINDOWS=[[snap(CUE.floor),snap(CUE.back)],[snap(CUE.siblings),snap(CUE.notBlind)],[snap(CUE.discomfort),snap(CUE.rest)]] as const;
const off=v(-20,0,.7),home=v(-.47,0,.7);
// One-frame transfers only at camera cuts, never an on-screen descent through the floor.
const jump=(at:number,from:[number,number,number],to:[number,number,number])=>[{sec:snap(at)-1/FPS,pos:from},{sec:snap(at),pos:to}];
const actors:ActorTrackSpec[]=[
  {character:boy,setId:"livingroom",initialPos:home,initialYaw:Math.PI,
    waypoints:[{sec:snap(CUE.edge),pos:home},{sec:10.3,pos:v(-.47,0,.05)},
      ...jump(CUE.floor,v(-.47,0,.05),off),...jump(CUE.back,off,v(-.47,0,-.65)),{sec:20.4,pos:home},
      ...jump(CUE.siblings,home,off),...jump(CUE.rest,off,home),
      ...jump(92.5,home,off),...jump(CUE.return,off,home)],
    beats:[act(0,CUE.sofa,"idle",v(-1,1.1,-1.5),{brow:"raised"}),act(CUE.sofa,CUE.edge,"idle",tv,smile),
      act(CUE.edge,CUE.floor,"pointForward",tv,{eye:"wide"}),act(CUE.back,20.4,"idle",tv,{brow:"raised"}),
      act(20.4,29,"idle",tv,squint),act(CUE.reverse,CUE.siblings,"idle",tv,squint),
      act(CUE.rest,68.5,"idle",v(2.4,2.3,-4),{eye:"blink",mouth:"neutral"}),
      act(71.53,CUE.school,"idle",v(2.4,2.3,-4),smile),act(CUE.return,durationSec,"idle",v(-1,1.1,-1.5),{brow:"raised"})]},
  {character:{...boy,id:"miko-glasses",accessory:"eyeglasses"},setId:"livingroom",initialPos:off,initialYaw:Math.PI,
    waypoints:[...jump(92.5,off,home),...jump(CUE.return,home,off)],
    beats:[act(CUE.home,CUE.payoff,"nod",tv,{eye:"happyArc",mouth:"smile"}),act(CUE.payoff,CUE.brother,"idle",tv,smile),
      act(CUE.brother,CUE.admit,"idle",v(.52,1.2,1),{brow:"skeptical",mouth:"concentrate"}),
      act(CUE.admit,CUE.return,"nod",v(.52,1.2,1),{brow:"skeptical",mouth:"smile"})]},
  {character:kuya,setId:"livingroom",initialPos:v(.52,0,1),initialYaw:Math.PI,
    beats:[act(CUE.sofa,CUE.edge,"idle",tv,smile),act(CUE.floor+.3,14.5,"cheerHandsUp",tv,smile),
      act(26,28.5,"nod",tv,smile),act(CUE.rest,68.5,"idle",v(2.4,2.3,-4),smile),
      act(CUE.home,CUE.payoff,"idle",v(-.47,1.2,.7),{brow:"raised"}),
      act(CUE.brother,CUE.brother+1.2,"pointForward",tv,{mouth:"grinTeeth"}),
      act(CUE.admit,CUE.return,"nod",v(-.47,1.2,.7),{mouth:"grinTeeth"})]},
  {character:mother,setId:"livingroom",initialPos:v(1.8,0,-1.65),initialYaw:0,
    beats:[act(CUE.motherLook,CUE.mother,"idle",v(-.65,.85,-.65),{brow:"raised"}),
      act(CUE.mother,CUE.mother+.9,"pointForward",v(-.65,.85,-.65),{brow:"furrowed",mouth:"talkOpen"}),
      act(CUE.mother+.9,CUE.back,"shakeHead",v(-.65,.85,-.65),{brow:"furrowed"}),
      act(CUE.rest,CUE.rest+1.3,"nod",v(-.47,1,.7),smile)]},
  {character:{...boy,id:"patient"},setId:"clinic",initialPos:v(-.65,0,.5),initialYaw:.3,
    beats:[act(29,CUE.reverse,"idle",v(.3,1.3,1),{brow:"skeptical"}),act(CUE.notBlind,CUE.fatigue,"shakeHead",v(.3,1.3,1),{brow:"raised"}),
      act(CUE.exam,CUE.trial,"idle",v(1.3,1.5,-2.5),squint),act(CUE.trial,CUE.home,"nod",v(.25,1.28,-.25),smile)]},
  {character:doctor,setId:"clinic",initialPos:v(.68,0,.45),initialYaw:-.3,
    beats:[act(29.5,CUE.reverse,"pointUp",v(-.65,1.2,.8),smile),act(CUE.notBlind,CUE.fatigue,"shakeHead",v(-.65,1.2,.8),smile),
      act(CUE.fatigue,CUE.blinkSentence,"pointForward",v(.1,1.55,-.2),smile),
      act(CUE.exam,CUE.exam+1.2,"pointForward",v(1.3,1.5,-2.5),smile),act(CUE.trial,CUE.home,"nod",v(-.65,1.2,.8),smile)]},
  {character:{...boy,id:"school-miko"},setId:"school",initialPos:v(-.55,0,1.6),initialYaw:Math.PI,
    waypoints:[...jump(CUE.street,v(-.55,0,1.6),v(8.6,0,1.3)),{sec:81.2,pos:v(8.6,0,1.3)},{sec:82.4,pos:v(8.6,0,.4)}],
    beats:[act(CUE.school,CUE.street,"idle",v(0,1.7,-2.9),squint),act(CUE.street,CUE.wave+.65,"idle",v(9,1,-2.8),squint),
      act(CUE.wave+.65,CUE.exam,"beckonWave",v(9,1,-2.8),{brow:"raised",mouth:"smile"})]},
  {character:{...sister,id:"school-friend",topColor:"#65a591"},setId:"school",initialPos:v(9.2,0,-2.8),initialYaw:0,
    beats:[act(CUE.street+.3,CUE.street+1.4,"beckonWave",v(8.6,1,1.3),smile),
      act(CUE.wave,CUE.wave+.9,"beckonWave",v(8.6,1,.4),smile),act(CUE.wave+1,CUE.exam,"nod",v(8.6,1,.4),smile)]},
];
export const PLAN:EpisodePlanData={slug:"tv",fps:FPS,durationSec,shots:SHOTS,actors,kicks:[{sec:CUE.shot,amp:.025,decaySec:.2,reason:"Basketball reaches the hoop"}]};
export const EVENTS=[
  ...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:s.transitionIn.endsWith("Left")?-.3:.3})),
  {sec:CUE.edge,type:"couchShuffle",pan:-.15},{sec:CUE.floor,type:"couchShuffle",pan:-.1},{sec:CUE.shot,type:"basketballBounce",pan:0},
  {sec:CUE.mother,type:"motherWhoosh",pan:.3},{sec:CUE.back,type:"couchShuffle",pan:-.15},{sec:CUE.blur,type:"focus",pan:0},
  {sec:CUE.blink+.12,type:"blink",pan:0},{sec:CUE.restBlink+.12,type:"blink",pan:0},{sec:CUE.rest,type:"chime",pan:.2},{sec:CUE.exam,type:"chime",pan:.1},
  {sec:CUE.home+.2,type:"glint",pan:-.1},{sec:CUE.payoff,type:"focus",pan:0},{sec:CUE.brother,type:"glint",pan:.2},
].map(e=>({...e,sec:snap(e.sec)}));
// Runnable in the focused episode probe; deliberately checks real exported data.
export function checkPlan():void {
  if(FRAMES!==3253||SHOTS[0].startSec!==0||SHOTS[SHOTS.length-1]?.endSec!==durationSec)throw new Error("TV duration/coverage");
  SHOTS.forEach((s,i)=>{if(s.endSec<=s.startSec||(i>0&&s.startSec!==SHOTS[i-1].endSec))throw new Error(`TV shot ${s.id}`);});
  if(!(0<CUE.family&&CUE.family<CUE.explanation&&CUE.explanation<CUE.eyeHealth&&CUE.eyeHealth<CUE.exam&&CUE.exam<CUE.payoff))throw new Error("TV mixer section order");
  EVENTS.forEach(e=>{if(e.sec<0||e.sec>=durationSec)throw new Error(`TV event ${e.type}`);});
  actors.forEach(a=>a.waypoints?.forEach((w,i)=>{if(w.pos[1]<0||(i>0&&w.sec<=a.waypoints![i-1].sec))throw new Error(`TV waypoint ${a.character.id}:${i}`);}));
  actors.forEach(a=>a.beats.forEach((b,i)=>{if(b.startSec<0||b.endSec>durationSec||b.endSec<=b.startSec||(i>0&&b.startSec<a.beats[i-1].endSec))throw new Error(`TV beat ${a.character.id}:${i}`);}));
}
