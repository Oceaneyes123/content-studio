import type { ActionBeat, ActorTrackSpec, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS=30, FRAMES=Math.ceil(5650334*FPS/48000);
const durationSec=FRAMES/FPS;
const snap=(t:number)=>Math.round(t*FPS)/FPS;
const v=(x:number,y:number,z:number):[number,number,number]=>[x,y,z];
export const CUE={oil:7.90, call:13.02, grab:18.73, stop:27.30, tap:33.47, clock:36.28, relax:40.70, watch:48.35, cloth:50.27, mint:57.15, paste:65.03, reject:68.97, blister:74.43, serious:76.86, hazards:82.33, time:87.37, phone:91.93, repeat:107.17, tapAgain:111.47, replace:113.65, loop:116.07};
const pan=v(0,1.04,-.78), tube=v(-.51,1.04,-.93), basin=v(.27,1.04,-.72), card=v(0,1.39,-.45);
const opening=v(.57,1.74,1.80);
type Row=[number,ShotSpec['setId'],string,ShotSpec['archetype'],ReturnType<typeof v>,ReturnType<typeof v>,number,number,ShotSpec['transitionIn']?];
const rows:Row[]=[
  [0,'kitchen','the-pan-before-the-splash','macroInsert',opening,pan,43,-.23],
  [3.77,'kitchen','follow-the-ladle','mediumGroup',v(-.29,1.95,2.88),v(.13,1.16,-.46),47,.32],
  [CUE.oil,'kitchen','oil-jumps-cook-startles','reactionMCU',v(.70,1.82,2.22),v(.28,1.20,-.37),46,-.31],
  [10.57,'kitchen','a-voice-from-the-door','twoShot',v(-.56,1.94,3.02),v(.48,1.24,-.59),48,.52],
  [CUE.call,'kitchen','family-calls-an-old-remedy','reactionMCU',v(1.54,1.84,2.22),v(1.00,1.35,-.87),43,-.29],
  [17.25,'bath','the-familiar-tube','macroInsert',v(-.90,1.57,.61),tube,41,.22,'whipPanRight'],
  [21.90,'bath','a-hasty-offer','twoShot',v(-.50,1.93,2.96),v(-.04,1.20,-.44),47,.37],
  [25.03,'bath','tube-stops-with-cap-on','macroInsert',v(-.96,1.49,.76),v(-.18,1.09,-.65),44,.24],
  [CUE.stop,'bath','put-it-down','reactionMCU',v(.61,1.84,2.42),v(.08,1.22,-.45),46,-.30],
  [31.60,'bath','turn-to-the-faucet','overTheShoulder',v(.97,1.68,1.49),basin,46,-.19],
  [CUE.tap,'bath','cool-stream-crosses-forearm','macroInsert',v(-.50,1.58,.79),basin,46,.19],
  [CUE.clock,'bath','timer-starts-after-water','macroInsert',v(.87,1.66,.85),v(.45,1.14,-.87),44,-.20],
  [CUE.relax,'bath','relief-but-keep-the-water-on','reactionMCU',v(.66,1.83,2.27),v(.35,1.30,-.21),47,-.28],
  [45.89,'bath','loose-watch-slips-off','macroInsert',v(-.54,1.58,.75),v(.14,1.00,-.69),45,.23],
  [CUE.cloth,'diagram','leave-stuck-cloth-alone','mediumGroup',v(-.36,1.66,1.67),card,43,.30,'whipZoomIn'],
  [53.95,'bath','mint-is-a-sensation','macroInsert',v(-.90,1.60,.78),tube,42,.26,'whipZoomOut'],
  [58.49,'diagram','mint-versus-running-water','mediumGroup',v(.40,1.66,1.87),card,44,-.33],
  [63.37,'diagram','paste-obscures-the-diagram','macroInsert',v(-.38,1.58,1.54),card,42,.30],
  [CUE.reject,'diagram','three-remedies-move-away','mediumGroup',v(.30,1.98,1.75),v(0,1.30,-.26),46,-.36],
  [CUE.blister,'diagram','leave-the-blister-intact','macroInsert',v(-.35,1.50,1.53),card,42,.34],
  [CUE.serious,'diagram','sensitive-areas-need-help','mediumGroup',v(.27,1.84,1.93),card,43,-.43],
  [CUE.hazards,'diagram','different-hazards-same-call','macroInsert',v(-.32,1.60,1.64),card,43,.30],
  [85.22,'diagram','report-the-cause-and-the-time','mediumGroup',v(.35,1.87,2.02),card,44,-.41],
  [89.27,'bath','one-cools-the-other-calls','twoShot',v(-.15,1.88,3.22),v(.11,1.19,-.53),47,.18,'whipPanLeft'],
  [94.40,'bath','stay-with-the-stream','macroInsert',v(.68,1.61,.77),basin,45,-.24],
  [97.12,'bath','a-familiar-reflex','reactionMCU',v(-.79,1.83,2.33),v(-.30,1.24,-.35),46,.30],
  [102.45,'bath','choose-the-water','twoShot',v(.55,1.90,2.86),v(-.01,1.20,-.47),49,-.37],
  [106.33,'kitchen','same-ladle-different-response','macroInsert',opening,pan,43,-.23,'whipPanRight'],
  [109.27,'bath','straight-to-the-faucet','overTheShoulder',v(.72,1.60,.81),basin,46,-.26],
  [112.37,'bath','back-beside-the-brush','macroInsert',v(-.83,1.56,.69),tube,42,.25],
  [CUE.loop,'kitchen','match-the-opening-pan','macroInsert',v(.42,1.77,1.89),pan,43,.15],
];
export const SHOTS:ShotSpec[]=rows.map(([at,setId,name,archetype,camPos,target,fov,slide,transitionIn='cut'],i)=>{
  const startSec=snap(at),endSec=rows[i+1]?snap(rows[i+1][0]):durationSec;
  const loop=i===rows.length-1, insert=archetype==='macroInsert';
  const camPosEnd=loop?opening:v(camPos[0]+slide,camPos[1]+(i%2?.06:-.05),camPos[2]-(insert?.10:.18));
  const targetEnd=loop?pan:v(target[0]+slide*.26,target[1]+.018,target[2]);
  return {id:i+1,name,setId,startSec,endSec,archetype,camPos,target,camPosEnd,targetEnd,fov,transitionIn,
    lightPreset:setId==='diagram'?'spotlight_reveal':setId==='bath'?'bright_day':'warm_workshop',
    narrativePurpose:loop?'loop_bridge':!i?'hook_mystery':insert?'insert_proof':at>=CUE.repeat?'payoff_reveal':'setup',
    visualNewInfo:name.replaceAll('-',' '),holdStyle:'authored',pushRate:loop?0:insert?.036:.051,dofBlur:insert?5:3,subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov,roll:i?slide*.06:0},
      {sec:startSec+.28,durSec:.73,camPos:camPosEnd,target:targetEnd,fov:loop?fov:fov-1,roll:loop?0:-slide*.04}]};
});
const cook={id:'cook',build:'lean',heightM:1.67,hair:'sidePart',hairColor:'#41283a',skin:'#d89771',top:'apron',topColor:'#d66b48',accentColor:'#f4c477',pantsColor:'#477786'} as const;
const aide={id:'aide',build:'average',heightM:1.61,hair:'braids',hairColor:'#352a43',skin:'#a96950',top:'striped',topColor:'#578890',accentColor:'#ffe1a8',pantsColor:'#64517a',accessory:'eyeglasses'} as const;
const act=(a:number,b:number,gesture:ActionBeat['gesture'],lookAt:ActionBeat['lookAt'],pose:Partial<ActionBeat>={}):ActionBeat=>({startSec:snap(a),endSec:snap(b),gesture,lookAt,...pose});
const pain={mouth:'aweO',eye:'wide',brow:'raised'} as const, doubt={mouth:'concentrate',brow:'furrowed'} as const;
const door=v(1.06,0,-.93), stove=v(.49,0,-.29), sink=v(.47,0,-.26), helper=v(-.39,0,-.33), off=v(9,0,-3);
const cut=(at:number,from:ReturnType<typeof v>,to:ReturnType<typeof v>)=>[{sec:snap(at)-1/FPS,pos:from},{sec:snap(at),pos:to}];
const sidePan=v(-.62,1.13,.08), sideSink=v(-.33,1.06,-.13), phoneLook=v(-.13,1.39,.62);
const actors:ActorTrackSpec[]=[
  {character:cook,setId:'kitchen',initialPos:off,waypoints:[...cut(3.77,off,stove),{sec:snap(CUE.oil+.12),pos:stove},{sec:snap(CUE.oil+.53),pos:v(.59,0,-.10)},...cut(CUE.call,v(.59,0,-.10),off)],beats:[act(3.77,CUE.oil,'idle',sidePan,doubt),act(CUE.oil,10.57,'tugSleeve',sidePan,pain),act(10.57,CUE.call,'idle',v(1.14,1.40,-.08),doubt)]},
  {character:aide,setId:'kitchen',initialPos:off,waypoints:[...cut(10.57,off,door),...cut(17.25,door,off)],beats:[act(10.57,CUE.call,'idle',v(.48,1.45,-.2),doubt),act(CUE.call,17.25,'beckonWave',v(.70,1.48,.06),{mouth:'talkOpen',brow:'raised'})]},
  {character:cook,setId:'bath',initialPos:off,waypoints:[...cut(21.90,off,sink),...cut(25.03,sink,off),...cut(CUE.stop,off,sink),...cut(31.60,sink,off),...cut(CUE.relax,off,sink),...cut(45.89,sink,off),...cut(89.27,off,sink),...cut(94.40,sink,off),...cut(102.45,off,sink),...cut(106.33,sink,off)],beats:[act(21.90,25.03,'idle',v(-.55,1.34,-.04),pain),act(CUE.stop,31.60,'shakeHead',sideSink,doubt),act(CUE.relax,45.89,'nod',sideSink,{mouth:'smile'}),act(89.27,94.40,'idle',sideSink,doubt),act(102.45,106.33,'nod',sideSink,{mouth:'smile'})]},
  {character:aide,setId:'bath',initialPos:off,waypoints:[...cut(21.90,off,helper),...cut(25.03,helper,off),...cut(CUE.stop,off,helper),...cut(31.60,helper,off),...cut(89.27,off,helper),...cut(94.40,helper,off),...cut(97.12,off,helper),...cut(106.33,helper,off)],beats:[act(21.90,25.03,'pointForward',v(.32,1.40,-.08),{mouth:'talkOpen'}),act(27.30,31.55,'nod',v(.32,1.40,-.08),doubt),act(91.93,94.40,'idle',phoneLook,{mouth:'talkOpen',rightArmTarget:{wristX:30,wristY:-52,bendDir:1,handPose:'grip',heldProp:'paso-phone'}}),act(97.12,102.45,'tugSleeve',phoneLook,doubt),act(102.45,106.33,'nod',v(.32,1.4,-.04),{mouth:'smile'})]},
];
export const PLAN:EpisodePlanData={slug:'paso',fps:FPS,durationSec,shots:SHOTS,actors,kicks:[]};
const e=(sec:number,type:string,pan=0,dur?:number)=>({sec:snap(sec),type,pan,...(dur===undefined?{}:{dur})});
export const EVENTS=[e(3.77,'sizzle',-.20,4.5),e(CUE.oil,'splash',-.20),e(10.80,'metalTap',-.15),e(CUE.grab,'slide',-.2),e(CUE.stop,'metalTap',-.2),e(CUE.tap,'faucet',.22),e(CUE.tap,'water',.22,16.4),e(CUE.clock,'popBadge',.29),e(CUE.watch,'metalTap',-.15),e(CUE.mint,'popBadge',-.3),e(CUE.paste,'slide',0),e(CUE.reject+.35,'slide',-.22),e(CUE.blister+.5,'popBadge',.12),e(CUE.serious,'popBadge'),e(CUE.hazards,'popBadge',.18),e(CUE.time,'metalTap',.2),e(89.28,'water',.22,7.55),e(CUE.phone,'popBadge',-.25),e(CUE.repeat,'splash',-.2),e(CUE.tapAgain,'faucet',.23),e(CUE.tapAgain,'water',.23,.87),e(CUE.replace,'metalTap',-.22),
  ...SHOTS.filter(s=>s.transitionIn.startsWith('whip')).map(s=>e(s.startSec,'whipPan',s.transitionIn.endsWith('Left')?-.22:.22))].sort((a,b)=>a.sec-b.sec);
