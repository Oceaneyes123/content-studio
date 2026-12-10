import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5681614 * FPS / 48000);
const durationSec = FRAMES/FPS;
const snap = (s:number) => Math.round(s*FPS)/FPS;
const v = (x:number,y:number,z:number):[number,number,number] => [x,y,z];
export const CUE = {
  home:6.45, ball:9.41, gutter:11.31, bread:13.87, inspect:16.29, tap:20.33, lola:22.11,
  belief:26.33, work:33.09, tired:43.85, cold:48.29, shake:51.79, myth:55.99,
  germs:65.21, transfer:68.93, share:73.25, wet:78.15, soap:81.25, scrub:82.27,
  backs:86.11, fingers:87.05, nails:88.51, rinse:90.15, dry:91.03, comfort:92.25,
  consult:95.47, return:100.75, question:104.57, sibling:106.57, scoop:110.07, save:112.71, loop:116.59,
};
const kitchen="kitchen", street="street", macro="macro";
const day="bright_day", indoor="warm_workshop", diagram="spotlight_reveal";
const sink=v(.95,.99,-1.35), table=v(-1.05,.85,-1.34), openCam=v(.31,1.90,3.70), openLook=v(-.01,1.08,-.90);
const wide=v(-.12,2.14,3.80), room=v(.04,1.10,-.92), counter=v(.94,1.08,-.60), pan=v(-.72,1.03,-.49);
const tapCam=v(1.66,1.66,.70), topCam=v(1.68,2.10,-.09), sinkTight=v(.96,1.04,-1.32);
type Board=[number,string,string,ShotSpec["archetype"],ReturnType<typeof v>,ReturnType<typeof v>,number,ShotSpec["lightPreset"],string,ShotSpec["transitionIn"]?];
const board:Board[]=[
  [0,kitchen,"hand-or-bread","twoShot",openCam,openLook,51,indoor,"A child stops halfway to the tap with dusty fingers and a fresh plate of bread behind."],
  [CUE.home,street,"home-from-the-game","establishingWide",v(-1.05,2.33,4.55),v(.04,.92,-.51),49,day,"The neighborhood lane explains where the child came from.","whipZoomOut"],
  [CUE.ball,street,"ball-picks-up-the-dust","lowAngleHero",v(-1.34,.81,2.97),v(.14,.64,-.49),45,day,"A low track follows the ball and the dusty patches it rolls across."],
  [CUE.gutter,street,"ball-at-the-gutter","macroInsert",v(2.21,1.38,1.16),v(1.18,.20,-.35),46,day,"A bounce leaves the ball at the edge of the wet gutter."],
  [CUE.bread,kitchen,"hot-pandesal","macroInsert",v(-1.63,1.46,.52),table,43,indoor,"Sun picks out the split crust and crumbs just before the reach.","whipPanRight"],
  [CUE.inspect,kitchen,"dirty-fingers-stop-the-reach","reactionMCU",v(-1.20,1.69,2.10),pan,46,indoor,"The child pulls a hand back and inspects it rather than touching the bread."],
  [CUE.tap,kitchen,"choosing-the-sink","mediumGroup",wide,room,50,indoor,"The child crosses the room from the bread to the faucet."],
  [CUE.lola,kitchen,"lola-holds-up-the-towel","twoShot",v(2.05,1.82,2.67),v(1.28,1.08,-.74),49,indoor,"Lola offers a towel and pauses the child before the water starts."],
  [CUE.belief,kitchen,"a-familiar-warning","reactionMCU",v(-.04,1.99,2.14),v(1.45,1.24,-.91),45,indoor,"Lola's earnest look frames this as a belief, not an injury."],
  [CUE.work,kitchen,"after-work-too","mediumGroup",v(1.02,1.96,3.60),v(1.25,1.14,-.86),44,indoor,"The older family member holds up hands worn from ordinary work."],
  [38.05,kitchen,"listen-before-washing","reactionMCU",v(2.34,1.53,1.84),v(.93,1.00,-.52),45,indoor,"The child takes the warning seriously even with the faucet right there."],
  [CUE.tired,street,"hard-working-grip","reactionMCU",v(.62,1.68,2.52),v(-.28,.97,.10),46,day,"The player's tired grip loosens after the game.","whipPanLeft"],
  [CUE.cold,kitchen,"first-cold-water","macroInsert",tapCam,sink,44,indoor,"A clear stream crosses one hand for the first time.","whipPanRight"],
  [CUE.shake,kitchen,"startle-is-not-proof","reactionMCU",v(-.28,1.72,2.30),counter,45,indoor,"The startled child shakes off a few drops, then settles."],
  [CUE.myth,kitchen,"question-the-warning","twoShot",v(1.88,1.86,2.95),v(1.29,1.16,-.74),48,indoor,"The scene holds on two people talking, with no injury effect or transformation."],
  [61.43,kitchen,"why-wash-before-the-snack","reactionMCU",v(-.53,1.85,2.23),counter,45,indoor,"The child notices the bread again and then looks deliberately toward the sink."],
  [CUE.germs,macro,"clean-looking-hands","macroInsert",v(.24,1.30,1.56),v(-.20,.96,-.17),40,diagram,"An illustrative magnified view reveals traces invisible at kitchen scale.","whipZoomIn"],
  [CUE.transfer,macro,"ball-to-palm-to-bread","mediumGroup",v(-.43,1.47,1.72),v(.00,.90,-.22),46,diagram,"A matching trace follows the contact chain across the ball, hand and bread."],
  [CUE.share,kitchen,"one-shared-plate","mediumGroup",v(-.45,1.82,1.25),table,43,indoor,"Several hands approach the same rolls; sharing raises the stakes.","whipPanLeft"],
  [CUE.wet,kitchen,"wet-under-running-water","macroInsert",tapCam,sink,45,indoor,"The hands turn under clean running water before the soap step."],
  [CUE.soap,kitchen,"add-soap","macroInsert",v(.75,1.53,.34),v(1.23,1.04,-1.41),46,indoor,"Soap moves in and the first lather appears."],
  [CUE.scrub,kitchen,"lather-both-palms","mediumGroup",topCam,sinkTight,42,indoor,"Both palms rub; an animated clock makes this a compressed demonstration, not a two-second scrub."],
  [CUE.backs,kitchen,"back-of-the-hand","macroInsert",v(.48,1.87,-.02),sinkTight,43,indoor,"One hand flips so the opposite palm can scrub the back."],
  [CUE.fingers,kitchen,"between-the-fingers","macroInsert",v(1.66,1.47,-.05),sinkTight,43,indoor,"The fingers interlace and move back and forth."],
  [CUE.nails,kitchen,"under-the-nails","mediumGroup",v(.38,1.78,.14),sinkTight,41,indoor,"The fingertips curl to rub against the opposite palm."],
  [CUE.rinse,kitchen,"rinse-away-the-suds","macroInsert",v(1.61,1.71,.55),sink,45,indoor,"The second stream takes the foam down toward the drain."],
  [CUE.dry,kitchen,"clean-towel","macroInsert",v(.20,1.52,.33),sinkTight,43,indoor,"The towel folds around wet hands; the faucet is off."],
  [CUE.comfort,kitchen,"ordinary-temperature","mediumGroup",v(1.81,1.72,2.56),v(.86,1.01,-.56),47,indoor,"A relaxed child at the same sink shows the water need not be icy."],
  [CUE.consult,kitchen,"tell-an-adult","twoShot",v(-.77,1.76,2.58),v(.95,1.06,-.66),46,indoor,"The child shows the hand to Lola, who listens instead of blaming the tap."],
  [CUE.return,kitchen,"back-to-the-bread","mediumGroup",v(-1.60,2.06,3.31),v(-.47,1.04,-.76),49,indoor,"The child comes back to the same untouched bread.","whipPanLeft"],
  [CUE.question,kitchen,"lolas-new-question","reactionMCU",v(-.15,1.76,2.49),v(-.31,1.13,-1.35),46,indoor,"Lola now asks whether the child washed, a reversal of the first warning."],
  [CUE.sibling,kitchen,"sibling-claims-clean-hands","reactionMCU",v(-1.93,1.55,2.06),v(-1.38,.91,-.56),46,indoor,"The sibling starts to reach for a roll anyway."],
  [CUE.scoop,street,"who-fished-it-out","lowAngleHero",v(1.89,1.14,2.40),v(1.04,.56,-.24),45,day,"A callback shows which sibling went after the ball in the gutter.","whipPanRight"],
  [CUE.save,kitchen,"save-me-a-roll","twoShot",v(-1.21,1.70,2.79),v(-.42,.97,-.62),47,indoor,"The clean-handed child points the sibling to the faucet, leaving the rolls alone.","whipPanLeft"],
  [CUE.loop,kitchen,"back-to-the-choice","twoShot",v(.40,1.97,3.77),openLook,51,indoor,"Return to the opening setup and the unfinished question."],
];
export const SHOTS: ShotSpec[]=board.map(([at,setId,name,archetype,camPos,target,fov,lightPreset,visualNewInfo,transitionIn="cut"],i)=>{
  const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec;
  const last=i===board.length-1, insert=archetype==="macroInsert", dx=(i%2?-.22:.33)*(insert?.68:1);
  const end=last?openCam:v(camPos[0]+dx,camPos[1]+.07,camPos[2]-.11);
  const look=last?openLook:v(target[0]+dx*.23,target[1]+.035,target[2]);
  return {id:i+1,name,setId,startSec,endSec,archetype,lightPreset,visualNewInfo,transitionIn,
    narrativePurpose:last?"loop_bridge":i===0?"hook_mystery":insert?"insert_proof":startSec>=CUE.return?"payoff_reveal":"setup",
    camPos,camPosEnd:end,target,targetEnd:look,fov,holdStyle:"authored",pushRate:last?0:insert?.018:.044,
    dofBlur:insert?6:archetype==="establishingWide"?0:4,subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov,roll:i&&i%2?.024:0},
      {sec:startSec+Math.max(.06,Math.min((endSec-startSec)*.30,endSec-startSec-.45)),durSec:Math.min(.76,(endSec-startSec)*.51),camPos:end,target:look,fov:last?fov:fov-1,roll:last?0:i%2?-.017:.015}]};
});
const CAST={
  lead:{id:"miko",build:"child",heightM:1.46,hair:"spiky",hairColor:"#3c283a",skin:"#c88c66",top:"vest",topColor:"#dc7b4c",accentColor:"#f5d59a",pantsColor:"#4a8a8b"},
  sibling:{id:"nene",build:"child",heightM:1.32,hair:"braids",hairColor:"#472d41",skin:"#d79f76",top:"striped",topColor:"#66a9b3",accentColor:"#ffefb7",pantsColor:"#676385"},
  pal:{id:"tono",build:"lean",heightM:1.65,hair:"baseballCap",hairColor:"#3d3349",skin:"#a96d55",top:"buttoned",topColor:"#d7a648",accentColor:"#f4d58b",pantsColor:"#64738d"},
  lola:{id:"lola",build:"elderStooped",heightM:1.70,hair:"grandmaBun",hairColor:"#8b798b",skin:"#b77b57",top:"apron",topColor:"#a180af",accentColor:"#f2cd78",pantsColor:"#566d7f",accessory:"eyeglasses"},
} satisfies Record<string,CharacterIdentity>;
const act=(a:number,b:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],pose:Partial<ActionBeat>={}):ActionBeat=>({startSec:snap(a),endSec:snap(b),gesture,lookAt,...pose});
const smile={mouth:"smile"} as const, surprise={eye:"wide",mouth:"aweO",brow:"raised"} as const;
const trouble={brow:"furrowed",mouth:"concentrate"} as const;
const off=v(-30,0,-8), leadTap=v(.93,0,-.59), leadFood=v(-.62,0,-.48), lolaTap=v(1.72,0,-1.00), lolaFood=v(-.30,0,-1.45), sisFood=v(-1.46,0,-.61);
const look=v(.3,1.4,3.0), mark=v(1.15,.22,-.38);
const handsView=v(.16,.84,-.22), lolaView=v(1.77,1.25,-.38), sinkSide=v(.28,.93,-.62), breadSide=v(-1.30,.78,-.51);
const cut=(t:number,a:ReturnType<typeof v>,b:ReturnType<typeof v>)=>[{sec:snap(t)-1/FPS,pos:a},{sec:snap(t),pos:b}];
const at=(sec:number,pos:ReturnType<typeof v>)=>({sec:snap(sec),pos});
const actors:ActorTrackSpec[]=[
  {character:CAST.lead,setId:kitchen,initialPos:leadTap,
    waypoints:[...cut(CUE.bread,leadTap,off),...cut(CUE.inspect,off,leadFood),at(CUE.tap+.15,leadFood),at(CUE.tap+1.65,leadTap),...cut(CUE.cold,leadTap,off),...cut(CUE.shake,off,leadTap),...cut(CUE.germs,leadTap,off),...cut(CUE.comfort,off,leadTap),at(CUE.return+.12,leadTap),at(CUE.return+1.28,leadFood),...cut(CUE.loop,leadFood,leadTap)],
    beats:[act(.25,CUE.home,"tugSleeve",handsView,trouble),act(CUE.inspect,CUE.tap,"tugSleeve",breadSide,surprise),act(CUE.tap+.45,CUE.lola,"pointForward",sink,trouble),act(CUE.lola,CUE.belief,"idle",lolaView,surprise),act(CUE.belief,CUE.work,"nod",lolaView,trouble),
      act(CUE.shake,CUE.myth,"shakeHead",sinkSide,surprise),act(CUE.myth,61.43,"nod",lolaView,smile),act(61.43,CUE.germs,"pointForward",sinkSide,smile),act(CUE.comfort,CUE.consult,"idle",sinkSide,smile),act(CUE.consult,CUE.return,"pointForward",lolaView,trouble),
      act(CUE.return+1.2,CUE.question,"nod",breadSide,smile),act(CUE.question,CUE.sibling,"nod",v(-.05,1.27,-.32),smile),act(CUE.sibling,CUE.scoop,"idle",sisFood,{brow:"skeptical"}),act(CUE.save,CUE.loop,"pointForward",v(.68,1.03,-.43),{mouth:"grinTeeth"}),act(CUE.loop,durationSec,"idle",handsView,trouble)]},
  {character:CAST.lola,setId:kitchen,initialPos:lolaTap,initialYaw:-.15,
    waypoints:[...cut(CUE.bread,lolaTap,off),...cut(CUE.lola,off,lolaTap),...cut(CUE.cold,lolaTap,off),...cut(CUE.shake,off,lolaTap),...cut(CUE.germs,lolaTap,off),...cut(CUE.consult,off,lolaTap),...cut(CUE.return,lolaTap,lolaFood),...cut(CUE.loop,lolaFood,lolaTap)],
    beats:[act(CUE.lola,24.03,"idle",leadTap,{brow:"raised"}),act(24.03,CUE.belief,"beckonWave",leadTap,{mouth:"talkOpen",brow:"raised",rightArmTarget:{wristX:54,wristY:23,bendDir:1,handPose:"grip",heldProp:"hugas-towel"}}),act(CUE.belief,CUE.work,"shakeHead",leadTap,trouble),act(CUE.work,CUE.tired,"pointUp",leadTap,{mouth:"talkOpen"}),act(CUE.shake,CUE.myth,"idle",leadTap,{brow:"raised"}),act(CUE.myth,CUE.germs,"nod",leadTap,smile),act(CUE.consult,CUE.return,"nod",leadTap,{brow:"raised"}),act(CUE.question,CUE.sibling,"pointForward",leadFood,{mouth:"talkOpen"}),act(CUE.save,CUE.loop,"nod",sisFood,smile)]},
  {character:CAST.sibling,setId:kitchen,initialPos:off,
    waypoints:[...cut(CUE.return,off,sisFood),at(CUE.save+.25,sisFood),at(CUE.save+1.65,v(.31,0,-.24)),...cut(CUE.loop,v(.31,0,-.24),off)],
    beats:[act(CUE.return+.25,CUE.question,"idle",breadSide,smile),act(CUE.sibling,CUE.scoop,"pointForward",v(-1.90,1.1,.61),{mouth:"talkOpen",brow:"raised"}),act(CUE.save,CUE.loop,"nod",sink,{mouth:"grinTeeth"})]},
  {character:CAST.lead,setId:street,initialPos:v(-.49,0,.16),
    waypoints:[at(CUE.home+.14,v(-.78,0,.29)),at(CUE.ball-.05,v(-.25,0,.17)),at(CUE.tired,v(-.28,0,.10)),...cut(CUE.scoop,v(-.28,0,.10),off)],
    beats:[act(CUE.home,CUE.ball,"beckonWave",look,smile),act(CUE.ball,CUE.gutter,"pointForward",v(.91,.38,.31),smile),act(CUE.gutter,CUE.bread,"idle",mark,surprise),act(CUE.tired,CUE.cold,"tugSleeve",look,trouble)]},
  {character:CAST.sibling,setId:street,initialPos:v(.57,0,-1.00),
    waypoints:[...cut(CUE.tired,v(.57,0,-1),off),...cut(CUE.scoop,off,v(.74,0,-.53))],
    beats:[act(CUE.ball+.48,CUE.gutter,"cheerHandsUp",mark,smile),act(CUE.gutter+.36,CUE.bread,"pointForward",mark,surprise),act(CUE.scoop,CUE.save,"pointForward",mark,{mouth:"grinTeeth"})]},
  {character:CAST.pal,setId:street,initialPos:v(-1.29,0,-1.18),
    waypoints:[...cut(CUE.tired,v(-1.29,0,-1.18),off)],beats:[act(CUE.home+.68,CUE.ball,"beckonWave",look,smile),act(CUE.ball+.64,CUE.gutter,"cheerHandsUp",mark,smile)]},
];
export const PLAN:EpisodePlanData={slug:"hugas",fps:FPS,durationSec,shots:SHOTS,actors,kicks:[]};
const event=(sec:number,type:string,pan=0,dur?:number)=>({sec:snap(sec),type,pan,...(dur===undefined?{}:{dur})});
export const EVENTS=[
  ...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>event(s.startSec,"whipPan",s.transitionIn.endsWith("Left")?-.23:.23)),
  event(CUE.ball+.39,"bounce",-.28),event(CUE.ball+1.16,"bounce",-.14),event(CUE.gutter+.35,"splash",.23),
  event(CUE.bread+.44,"dish",-.25),event(CUE.cold+.08,"faucet",.20),event(CUE.cold+.20,"water",.16,CUE.shake-CUE.cold-.23),event(CUE.shake+.18,"drop",.18),
  event(CUE.germs+.35,"popBadge",0),event(CUE.transfer+1.0,"popBadge",-.18),event(CUE.transfer+2.68,"popBadge",.14),event(CUE.share+.34,"dish",-.23),
  event(CUE.wet+.08,"faucet",.15),event(CUE.wet+.19,"water",.20,Math.max(.1,CUE.soap-CUE.wet-.25)),event(CUE.soap+.22,"slide",0),
  event(CUE.scrub+.10,"scrub",.04,Math.max(.1,CUE.rinse-CUE.scrub-.12)),event(CUE.rinse+.06,"faucet",.19),event(CUE.rinse+.15,"water",.13,Math.max(.1,CUE.dry-CUE.rinse-.20)),
  event(CUE.dry+.18,"cloth",.18,Math.min(1.4,CUE.comfort-CUE.dry)),event(CUE.return+1.04,"dish",-.19),event(CUE.scoop+.59,"splash",.16),
  event(CUE.scoop+.93,"drop",.13),event(CUE.save+.54,"slide",-.10),
];
