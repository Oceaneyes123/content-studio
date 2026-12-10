import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5417091 * FPS / 48000);
const durationSec = FRAMES / FPS;
const snap = (s: number) => Math.round(s * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
export const CUE = {
  midnight: 5.87, aunt: 8.58, cousins: 12.1, count: 14.9, slippers: 16.8, line: 19.62, last: 25.50,
  palawan: 28.99, twelve: 34.42, high: 38.45, wish: 43.93, contrast: 50.17, plates: 55.65,
  length: 60.42, factors: 64.41, pace: 71.19, photo: 73.23, back: 77.09, exercise: 80.43, noMagic: 83.01,
  june: 87.85, months: 91.23, seconds: 95.05, return: 98.45, video: 101.09, shoesOff: 104.83, caught: 108.95, loop: 111.09,
};
const opening = v(.22, 1.76, 4.70), openingTarget = v(0, 1.13, -.12);
const family = (x: number, y = 0, z = 0) => v(x, y, z);
const kid = family(0), cousin = family(-.83, 0, -.39), little = family(.86, 0, -.42), aunt = family(1.62, 0, -.95);
const jamb = v(.40, 0, -1.55), waiting = v(-.64, 0, -.9);
const evening = "festival_dusk", day = "bright_day", warm = "warm_workshop", demo = "spotlight_reveal";
type Board = [number, string, string, ShotSpec["archetype"], ReturnType<typeof v>, ReturnType<typeof v>, number, ShotSpec["lightPreset"], string, ShotSpec["transitionIn"]?];
const board: Board[] = [
  [0,"yard","midair-question","twoShot",opening,openingTarget,47,evening,"Three cousins spring off the yard tiles beneath a paper star."],
  [CUE.midnight,"yard","hands-at-twelve","macroInsert",v(-2.04,2.75,1.1),v(-2.04,2.62,-2.25),44,evening,"Two clock hands meet at midnight; the lane beyond lights up."],
  [CUE.aunt,"yard","aunts-signal","reactionMCU",v(2.65,1.8,1.9),v(1.60,1.16,-.95),44,evening,"Tiya calls the cousins in, then points heavenward."],
  [CUE.cousins,"yard","three-kids-one-count","mediumGroup",v(-.18,1.48,4.52),v(0,1.06,-.11),51,evening,"The three take off together, but land a beat apart.","whipZoomOut"],
  [CUE.count,"yard","cousin-counting","reactionMCU",v(-1.56,1.7,2.5),v(-.82,1.04,-.38),46,evening,"The tallest cousin counts with an index finger and checks the others."],
  [CUE.slippers,"yard","platform-cheat","macroInsert",v(.72,.77,1.30),v(.1,.22,-.04),42,evening,"A thick yellow sole gives the aspiring giant an unfair head start."],
  [CUE.line,"home","morning-lineup","twoShot",v(.98,1.55,3.0),v(-.15,1.08,-1.07),49,day,"Morning shifts the race to a doorway, with only the lowest old pencil mark visible.","whipPanLeft"],
  [CUE.last,"home","big-jumper-last","reactionMCU",v(-1.71,1.65,2.2),v(-.60,1.02,-.88),45,day,"The kid who jumped hardest hangs back and eyes the measuring jamb."],
  [CUE.palawan,"yard","street-tradition","establishingWide",v(-1.18,2.5,5.0),v(.2,1.36,-.75),52,evening,"The celebration extends beyond this family to the warmly lit houses down the lane.","whipZoomOut"],
  [CUE.twelve,"yard","twelve-paper-flags","macroInsert",v(.32,3.13,1.8),v(.14,2.96,-1.67),48,evening,"Twelve paper pennants light up one at a time with the jump rhythm."],
  [CUE.high,"yard","varied-jumps","lowAngleHero",v(-.18,.91,3.82),v(.02,1.14,-.1),48,evening,"One cousin waits for a big jump while the others squeeze in quick hops."],
  [CUE.wish,"yard","watching-the-mark","reactionMCU",v(.72,1.8,2.55),v(0,1.05,0),45,evening,"The lead watches the others and braces for one last hopeful leap."],
  [CUE.contrast,"home","clock-to-jamb","macroInsert",v(.91,1.73,1.11),v(.62,1.18,-1.87),39,day,"A low pencil mark stays put when the clock ticks. A clock can't advance the mark.","whipPanRight"],
  [CUE.plates,"demo","two-growth-plates","macroInsert",v(.84,1.85,3.60),v(0,1.49,-.1),42,demo,"Coral bands isolate the growth regions at both ends of a long bone."],
  [CUE.length,"demo","shaft-lengthens","reactionMCU",v(-1.78,1.74,3.69),v(0,1.48,-.10),43,demo,"The shaft lengthens between the two growing ends, not all at once."],
  [CUE.factors,"demo","what-supports-growth","mediumGroup",v(.9,2.33,4.87),v(0,1.36,-.1),51,demo,"Paired strands, chemical shapes, food and a heart orbit the bone as visual reminders."],
  [CUE.pace,"home","different-growth-speeds","twoShot",v(-.95,1.85,3.12),v(.05,1.14,-1.11),48,day,"Marks appear at different spacings as time passes.","whipPanLeft"],
  [CUE.photo,"home","tiptoe-portrait","mediumGroup",v(1.83,1.43,3.69),v(.1,1.02,-.65),47,warm,"The shortest cousin quietly lifts their heels for the family picture."],
  [CUE.back,"home","taller-row-at-the-back","twoShot",v(-1.27,1.88,3.21),v(.03,1.18,-.87),48,warm,"The same kid now stands close to the tallest cousin in the back row."],
  [CUE.exercise,"yard","hops-for-fun","mediumGroup",v(.44,1.47,4.14),v(.02,1.04,-.2),49,evening,"A looser jump game keeps going after the clock is no longer the focus.","whipZoomOut"],
  [CUE.noMagic,"yard","unchanged-clock","macroInsert",v(-1.17,2.57,.73),v(-2.04,2.59,-2.24),41,evening,"The clock has moved on while the kids are still jumping."],
  [CUE.june,"home","higher-june-mark","twoShot",v(.73,1.53,3.05),v(.29,1.14,-1.35),45,day,"The older kid lines up with a higher mark in daylight, barefoot.","whipPanLeft"],
  [CUE.months,"home","marks-stack-up","macroInsert",v(1.28,1.96,.12),v(.63,1.15,-1.9),41,day,"The lens glides up a stack of uneven marks across six months."],
  [CUE.seconds,"yard","feet-match-cut","macroInsert",v(-.53,.48,1.85),v(0,.23,-.09),45,evening,"Feet leave the tiles then hit the same spot; the motion stops here, not higher."],
  [CUE.return,"yard","one-more-for-the-camera","twoShot",v(-.68,1.56,3.84),v(0,1.05,-.16),48,evening,"The cousins reset together for another try, this time for fun."],
  [CUE.video,"yard","family-phone","reactionMCU",v(3.04,1.77,1.96),v(1.52,1.12,-.91),46,evening,"Tiya catches the goofiest leap on the family phone."],
  [CUE.shoesOff,"home","lose-the-platforms","macroInsert",v(.99,.66,1.34),v(.22,.23,-1.17),42,day,"The sandals slide aside and bare feet stay under the jamb.","whipPanRight"],
  [CUE.caught,"home","the-cousins-know","twoShot",v(-.71,1.74,3.06),v(-.05,1.11,-1.1),46,day,"A cousin catches the trick and the lead gives a sheepish smile."],
  [CUE.loop,"yard","back-to-midnight","twoShot",v(.40,1.83,4.83),openingTarget,47,evening,"The opening group and paper star return to reset the question."],
];
export const SHOTS: ShotSpec[] = board.map(([at,setId,name,archetype,camPos,target,fov,lightPreset,visualNewInfo,transitionIn="cut"],i) => {
  const startSec=snap(at), endSec=board[i+1] ? snap(board[i+1][0]) : durationSec;
  const last=i===board.length-1, insert=archetype==="macroInsert", dx=(i%2 ? -.36 : .40)*(insert ? .58 : 1);
  const end=last ? opening : v(camPos[0]+dx,camPos[1]+(name==="marks-stack-up"?.14:.06),camPos[2]-.11);
  const look=last ? openingTarget : v(target[0]+dx*.29,target[1]+(name==="marks-stack-up"?.16:.025),target[2]);
  return {id:i+1,name,setId,startSec,endSec,archetype,transitionIn,lightPreset,visualNewInfo,camPos,target,camPosEnd:end,targetEnd:look,fov,
    narrativePurpose:last?"loop_bridge":i===0?"hook_mystery":insert?"insert_proof":startSec>=CUE.june?"payoff_reveal":"setup",
    holdStyle:"authored",pushRate:last?0:insert?.018:.043,dofBlur:insert?8:archetype==="establishingWide"?0:4,subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov,roll:i&&i%2?.030:0},
      {sec:startSec+Math.max(.13,Math.min((endSec-startSec)*.36,endSec-startSec-.60)),durSec:.64,camPos:end,target:look,fov:last?47:fov-1,roll:last?0:i%2?-.018:.016}]};
});

const CAST = {
  lead:{id:"nico",build:"child",heightM:1.43,hair:"spiky",skin:"#d18b63",hairColor:"#302634",top:"vest",topColor:"#f4a34e",accentColor:"#fff0ad",pantsColor:"#53858a"},
  cousin:{id:"ina",build:"lean",heightM:1.61,hair:"braids",skin:"#ad694d",hairColor:"#452a40",top:"striped",topColor:"#d96988",accentColor:"#f7d4a8",pantsColor:"#645f8d"},
  little:{id:"bolo",build:"child",heightM:1.27,hair:"sidePart",skin:"#e1aa79",hairColor:"#392e43",top:"buttoned",topColor:"#59b6aa",accentColor:"#d5eccb",pantsColor:"#465d91"},
  aunt:{id:"tiya",build:"broad",heightM:1.88,hair:"grandmaBun",skin:"#bf805e",hairColor:"#543748",top:"apron",topColor:"#8d79b6",accentColor:"#ffd790",pantsColor:"#54637c",accessory:"eyeglasses"},
} satisfies Record<string,CharacterIdentity>;
const smile = {mouth:"smile"} as const;
const act = (a:number,b:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],details:Partial<ActionBeat>= {}):ActionBeat => ({startSec:snap(a),endSec:snap(b),gesture,lookAt,...details});
const look = v(0,1.46,4), up = v(.2,2.6,1), door = v(.62,1.4,-1.9), far = v(-24,0,-6);
const cutMove = (t:number,a:ReturnType<typeof v>,b:ReturnType<typeof v>) => [{sec:snap(t)-1/FPS,pos:a},{sec:snap(t),pos:b}];
export const JUMPS = [0.23,1.53,2.70,CUE.cousins+.06,CUE.cousins+1.03,CUE.cousins+2.01,
  ...Array.from({length:12},(_,i)=>CUE.twelve+.64+i*.23),CUE.high+1.11,CUE.high+2.60,CUE.high+3.78,CUE.wish+2.0,
  CUE.exercise+.23,CUE.exercise+1.13,CUE.exercise+1.96,CUE.seconds+.15,CUE.seconds+1.20,CUE.seconds+2.24,
  CUE.return+.16,CUE.return+1.57,CUE.video+.37,CUE.loop+.35].map(snap);
const hops = (delay:number, pace=1) => JUMPS.map((t,i)=>act(t+delay,t+delay+(i>=6&&i<18?.21:.65),"excitedHop",i%3?look:up,
  {actionSec:i>=6&&i<18?.20:.60*pace,mouth:"grinTeeth",eye:"wide"}));
const phone = {wristX:59,wristY:-54,bendDir:1,handPose:"grip",heldProp:"talon-phone"} as const;
const actors: ActorTrackSpec[] = [
  {character:CAST.lead,setId:"yard",initialPos:kid,beats:hops(0)},
  {character:CAST.cousin,setId:"yard",initialPos:cousin,beats:[...hops(.03,.95),act(CUE.count,CUE.slippers,"pointUp",look,{mouth:"talkOpen"})].sort((a,b)=>a.startSec-b.startSec)},
  {character:CAST.little,setId:"yard",initialPos:little,beats:hops(.09,.86)},
  {character:CAST.aunt,setId:"yard",initialPos:aunt,initialYaw:-.12,beats:[act(CUE.aunt,10.33,"beckonWave",look,{mouth:"talkOpen",brow:"raised"}),act(10.33,CUE.cousins,"pointUp",look,{mouth:"talkOpen",brow:"raised"}),
    act(CUE.cousins+.8,CUE.count,"cheerHandsUp",kid,smile),act(CUE.high+.75,CUE.high+2.4,"beckonWave",little,smile),
    act(CUE.video-.45,CUE.shoesOff,"idle",v(1.12,1.13,1.13),{rightArmTarget:phone,mouth:"grinTeeth"})]},
  {character:CAST.lead,setId:"home",initialPos:waiting,waypoints:[...cutMove(CUE.contrast,waiting,far),...cutMove(CUE.pace,far,jamb),...cutMove(CUE.photo,jamb,v(.04,0,-.37)),...cutMove(CUE.back,v(.04,0,-.37),far)],
    beats:[act(CUE.line+.4,CUE.last,"idle",door,{brow:"raised"}),act(CUE.last,CUE.palawan,"shakeHead",door,{mouth:"concentrate"}),act(CUE.pace,CUE.photo,"idle",look,smile),
      act(CUE.photo+.6,CUE.back,"excitedHop",look,{...smile,actionSec:2.9})]},
  {character:{...CAST.lead,id:"nico-later",heightM:1.62},setId:"home",initialPos:far,
    waypoints:[...cutMove(CUE.back,far,v(.34,0,-1.04)),...cutMove(CUE.june,v(.34,0,-1.04),jamb),...cutMove(CUE.months,jamb,far),...cutMove(CUE.caught,far,jamb)],
    beats:[act(CUE.back,CUE.exercise,"beckonWave",look,smile),act(CUE.june,CUE.months,"pointUp",v(.85,1.29,-.68),smile),
      act(CUE.caught,CUE.loop,"nod",v(-.55,1,-.62),{mouth:"grinTeeth",brow:"raised"})]},
  {character:CAST.cousin,setId:"home",initialPos:v(.38,0,-1.38),initialYaw:.13,
    waypoints:[...cutMove(CUE.last,v(.38,0,-1.38),v(.86,0,-.77)),...cutMove(CUE.contrast,v(.86,0,-.77),far),...cutMove(CUE.photo,far,v(-.8,0,-.89)),...cutMove(CUE.june,v(-.8,0,-.89),v(-.55,0,-.72)),...cutMove(CUE.months,v(-.55,0,-.72),far),...cutMove(CUE.caught,far,v(-.55,0,-.72))],
    beats:[act(CUE.line+.5,CUE.last,"idle",look,smile),act(CUE.last+.9,CUE.palawan,"beckonWave",waiting,smile),
      act(CUE.photo,CUE.back,"idle",look,smile),act(CUE.back+.36,CUE.exercise,"pointForward",look,smile),act(CUE.caught+.10,CUE.loop,"pointForward",look,{mouth:"grinTeeth"})]},
  {character:CAST.little,setId:"home",initialPos:v(.84,0,-.45),waypoints:[...cutMove(CUE.contrast,v(.84,0,-.45),far),...cutMove(CUE.photo,far,v(.89,0,-.57)),...cutMove(CUE.june,v(.89,0,-.57),far)],
    beats:[act(CUE.line+.9,CUE.last,"nod",door,smile),act(CUE.photo+.12,CUE.back,"idle",look,smile),act(CUE.back+.5,CUE.exercise,"beckonWave",look,smile)]},
];
export const PLAN: EpisodePlanData = {slug:"talon",fps:FPS,durationSec,shots:SHOTS,actors,kicks:[
  {sec:snap(CUE.cousins+.37),amp:.012,decaySec:.16,reason:"First group landing"},
  {sec:snap(CUE.seconds+.47),amp:.012,decaySec:.16,reason:"Feet return to the same tile"},
]};
export const EVENTS = [
  ...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:s.transitionIn.endsWith("Left")?-.25:.25})),
  ...JUMPS.map((sec,i)=>({sec:snap(sec+(i>=6&&i<18?.10:.30)),type:"landing",pan:[-.18,.08,.23][i%3]})),
  ...[CUE.midnight+.30,CUE.cousins+.13,CUE.palawan+.60,CUE.return+.43].map(sec=>({sec:snap(sec),type:"fireworks",pan:.35})),
  ...[CUE.line+.52,CUE.pace+.55,CUE.june+.45,CUE.months+.58].map(sec=>({sec:snap(sec),type:"pencil",pan:.18})),
  ...[CUE.photo+1.9,CUE.back+1.05,CUE.video+.60].map(sec=>({sec:snap(sec),type:"shutter",pan:-.1})),
  {sec:snap(CUE.slippers+.22),type:"landing",pan:-.13},{sec:snap(106.64),type:"slide",pan:.12},
  {sec:snap(57.08),type:"popBadge",pan:0},
];
