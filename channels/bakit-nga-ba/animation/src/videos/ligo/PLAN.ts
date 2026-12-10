import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS=30;
// Measured approved narration: mono 48kHz, 5,504,174 samples. Never trim the final syllable.
export const FRAMES=Math.ceil(5504174*FPS/48000);
export const snap=(s:number)=>Math.round(s*FPS)/FPS;
const durationSec=FRAMES/FPS;
const v=(x:number,y:number,z:number):[number,number,number]=>[x,y,z];
// Reviewed stitched-WAV acoustic word estimates from alignment_report.json and words.json.
// Reactions lead the spoken word by at most 3 frames; snap() resolves the picture clock.
export const CUE={
  court:3.10,lastGame:6.90,thirdGame:8.34,home:11.22,tap:15.92,warning:19.02,
  belief:22.60,pour:30.10,startle:31.50,lolaProof:32.70,temperature:34.72,notIllness:37.54,
  okay:43.08,comfortable:47.74,sit:53.12,thirst:54.80,drink:58.12,rinse:62.10,noTimer:65.28,
  danger:69.98,dizzy:75.48,stop:78.14,shade:79.54,cool:81.48,confused:83.06,emergency:85.14,
  actNow:90.28,ask:94.32,lolaQuestion:96.38,answer:98.92,washed:102.08,jersey:107.78,laundry:110.98,loop:112.62,
  family:11.22,explanation:22.60,eyeHealth:43.08,exam:69.98,payoff:107.78,
  comfort:43.08,heatAid:69.98,warmReturn:94.32,
} satisfies Record<string,number>;
export const CUE_TIMING="locked-reviewed-word-alignment";
export const CAST={
  player:{id:"toni",build:"lean",heightM:1.82,hair:"spiky",hairColor:"#342736",skin:"#bc8058",top:"vest",topColor:"#e78a47",accentColor:"#ffe3a0",pantsColor:"#3e607e"},
  friend:{id:"bea",build:"broad",heightM:1.77,hair:"sidePart",hairColor:"#493143",skin:"#dfa072",top:"striped",topColor:"#55a5a1",accentColor:"#fff0c2",pantsColor:"#62628d"},
  lola:{id:"lola",build:"elderStooped",heightM:1.78,hair:"grandmaBun",hairColor:"#93818d",skin:"#b77c59",top:"apron",topColor:"#b783b5",accentColor:"#f2cf79",pantsColor:"#586a7b",accessory:"eyeglasses"},
  helper:{id:"helper",build:"average",heightM:1.78,hair:"braids",hairColor:"#34283d",skin:"#a76e4c",top:"buttoned",topColor:"#d5ae54",accentColor:"#fff0cf",pantsColor:"#566f8b"},
} satisfies Record<string,CharacterIdentity>;
const opening=v(-1.75,1.85,3.55),door=v(-.1,1.05,-.1);
type Board=[number,string,string,ShotSpec["archetype"],ReturnType<typeof v>,ReturnType<typeof v>,number,string,ShotSpec["transitionIn"]?];
const board:Board[]=[
  [0,"home","towel-at-the-threshold","twoShot",opening,door,49,"A sweaty player holds a towel but stops short of an inviting tiled bathroom."],
  [CUE.court,"court","one-more-game","establishingWide",v(2.3,3.9,7.3),v(0,1,-1),51,"A neighborhood court has worn paint, low houses and a shaded sideline.","whipZoomOut"],
  [CUE.lastGame,"court","last-shot-promise","lowAngleHero",v(-1.6,1.15,4.3),v(0,1.35,-.55),49,"The shooter raises both hands; a friend asks for one more round."],
  [CUE.thirdGame,"court","still-playing","mediumGroup",v(2.3,2.25,4.9),v(0,1,-.25),50,"Three staggered ball arcs and a delayed cheer make the supposedly last game repeat."],
  [CUE.home,"home","jersey-stuck-to-the-back","mediumClose",v(-2.25,1.8,2.75),v(-.45,1.1,-.05),47,"The player tugs a damp jersey and carries a towel along the clear bathroom aisle.","whipPanRight"],
  [CUE.tap,"home","tap-before-the-warning","macroInsert",v(-1.35,1.65,-.1),v(.12,1.12,-1.15),47,"The tap turns over the bucket before the warning interrupts."],
  [CUE.warning,"home","lolas-warning","reactionMCU",v(-.55,1.8,2.45),v(.75,1.08,-.15),47,"Lola raises a hand while the player pauses, not a frozen-body transformation."],
  [CUE.belief,"home","a-familiar-household-rule","twoShot",v(1.7,2.05,4.25),v(0,1.0,-.15),50,"Lola points toward the wet threshold; the player considers the warning.","whipZoomOut"],
  [27.2,"home","water-not-magic","macroInsert",v(-1.05,1.6,.05),v(.12,.77,-1.2),46,"Ordinary clear water fills a pail. No hot-cold damage icons or body effects."],
  [CUE.pour,"home","first-cool-rinse","mediumGroup",v(-1.45,2.15,4.25),v(-.1,1.2,-1.75),49,"An opaque screen hides the bathing area; only the clothed upper silhouette and falling water read."],
  [CUE.startle,"home","the-small-startle","reactionMCU",v(-1.6,1.9,1.4),v(-.15,1.55,-2.0),47,"The fully dressed player reacts once to the first cool water."],
  [CUE.lolaProof,"home","lola-notices","reactionMCU",v(-1.0,1.85,2.75),v(.75,1.1,-.15),46,"Lola raises one eyebrow at the surprised sound; no injury appears."],
  [CUE.notIllness,"home","surprise-settles","twoShot",v(1.75,2.1,4.45),v(0,1,-.15),49,"The player is back at the dry threshold, relaxed and still able to answer."],
  [CUE.okay,"home","ordinary-tiredness","mediumClose",v(-2.2,1.85,3.0),v(-.45,1.15,-.05),47,"A calm nod and an easy breath replace the startled face.","whipPanLeft"],
  [CUE.comfortable,"home","choose-comfort","macroInsert",v(-1.35,1.75,.15),v(.12,1.12,-1.15),46,"The tap adjusts gently; the same safe water keeps flowing."],
  [CUE.sit,"home","take-the-seat","twoShot",v(-2,1.85,4.8),v(-.35,.8,.65),49,"The player rests on the low bench, with clear feet and Lola beside rather than in front."],
  [CUE.drink,"home","rest-and-drink","mediumClose",v(-2.7,1.7,3.6),v(-.58,.95,1.0),46,"The alert seated player drinks from a cup. This is separate from the later emergency."],
  [CUE.rinse,"home","cool-water-at-home","mediumGroup",v(-1.3,2.2,4.3),v(0,1.15,-1.65),50,"Water falls behind the opaque bathroom screen while a spare dry shirt waits on a shelf."],
  [CUE.noTimer,"home","no-countdown-needed","twoShot",v(1.8,2.1,4.3),v(0,1,-.1),49,"Lola moves away from the door and lets the player decide, without a timer graphic."],
  [CUE.danger,"court","another-court-story","establishingWide",v(2.2,3.3,7.1),v(.4,1,-.3),51,"The same court returns with a slow, unsteady player instead of an ordinary post-game pause.","whipPanRight"],
  [CUE.dizzy,"court","notice-the-player","reactionMCU",v(-1.7,1.9,3.5),v(.35,1.1,-.15),47,"The friend frowns and sways slightly; the ball stops being the center of attention."],
  [CUE.stop,"court","stop-the-game","twoShot",v(1.4,2.15,4.65),v(.4,1,-.25),49,"A teammate signals stop while the ball rolls away, clear of their feet."],
  [CUE.shade,"court","a-short-clear-route-to-shade","establishingWide",v(5.2,2.8,5.6),v(3.3,.9,-.15),51,"The pair follow an unobstructed sideline toward a roofed aid bench."],
  [CUE.cool,"court","cool-at-the-bench","mediumGroup",v(3.3,2.1,5.5),v(4.25,.85,-.35),51,"The player sits in shade while a teammate fans and a cool cloth is ready."],
  [CUE.confused,"court","confusion-changes-the-response","reactionMCU",v(2.7,1.65,2.65),v(4.1,.9,-.3),46,"The seated player looks unfocused. There is no cup near their face."],
  [CUE.emergency,"court","call-and-keep-cooling","twoShot",v(5.4,2.1,6.2),v(4.25,1,-.25),51,"One helper calls on a phone while another continues fanning the seated player."],
  [CUE.actNow,"court","help-now-not-after-a-wait","mediumGroup",v(2.15,2.4,5.4),v(4.1,.9,-.35),50,"Both helpers stay with the player in the shaded aid area. Water bottles remain unopened and distant."],
  [CUE.ask,"home","a-better-question","twoShot",v(1.8,2.0,4.3),v(0,1,-.1),49,"Lola asks gently instead of blocking the bathroom door.","whipPanLeft"],
  [CUE.answer,"home","answer-not-the-sweat","reactionMCU",v(-2.15,1.85,2.95),v(-.45,1.15,-.05),47,"The player answers with a smile while Lola listens rather than inspecting the jersey."],
  [CUE.washed,"home","fresh-shirt-old-jersey","mediumGroup",v(-1.9,2.1,4.3),v(0,1,-.1),49,"The player now wears a clean blue top; the orange jersey waits in the laundry tray."],
  [CUE.jersey,"home","three-games-of-laundry","macroInsert",v(1.35,2.15,1.45),v(1.5,.68,-.25),48,"An unmistakable orange sleeveless jersey slides from a tray into the woven laundry basket."],
  [CUE.loop,"home","back-to-the-question","twoShot",v(-1.25,1.95,3.8),door,49,"The original towel and doorway composition return as the next question begins.","whipZoomIn"],
];
export const SHOTS:ShotSpec[]=board.map(([at,setId,name,archetype,camPos,target,fov,visualNewInfo,transitionIn="cut"],i)=>{
  const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec,last=i===board.length-1;
  const drift=(i%2?-.34:.38)*(archetype==="macroInsert"?.5:1);
  const end=last?opening:v(camPos[0]+drift,camPos[1]+.07,camPos[2]-.13);
  const look=last?door:v(target[0]+drift*.16,target[1]+.025,target[2]);
  return {id:i+1,name,setId,startSec,endSec,archetype,transitionIn,lightPreset:"bright_day",visualNewInfo,
    narrativePurpose:last?"loop_bridge":i===0?"hook_mystery":startSec>=CUE.ask?"payoff_reveal":archetype==="macroInsert"?"insert_proof":"setup",
    camPos,target,camPosEnd:end,targetEnd:look,fov,holdStyle:"authored",pushRate:last?0:archetype==="establishingWide"?-.018:.045,
    dofBlur:archetype==="establishingWide"?0:archetype==="macroInsert"?8:4,subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov,roll:i===0?0:i%2?.035:-.035},
      {sec:startSec+Math.min((last?.14:.34)*(endSec-startSec),endSec-startSec-.85),durSec:last?.65:.8,camPos:end,target:look,fov:last?49:fov-1,roll:last?0:i%2?-.012:.012}]};
});
const act=(a:number,b:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],mood:Partial<ActionBeat>={}):ActionBeat=>({startSec:snap(a),endSec:snap(b),gesture,lookAt,...mood});
const smile={mouth:"smile"} as const,sweaty={sweatDrop:true,brow:"raised",mouth:"aweO"} as const;
const towel={wristX:58,wristY:35,bendDir:1,handPose:"grip",heldProp:"ligo-towel"} as const;
const phone={wristX:18,wristY:-65,bendDir:1,handPose:"grip",heldProp:"ligo-phone"} as const;
const fan={wristX:70,wristY:-5,bendDir:1,handPose:"grip",heldProp:"ligo-fan"} as const;
const home=v(-.45,0,-.05),away=v(-20,0,0),bath=v(-.15,0,-2.0);
const jump=(t:number,from:ReturnType<typeof v>,to:ReturnType<typeof v>)=>[{sec:snap(t)-1/FPS,pos:from},{sec:snap(t),pos:to}];
export const SEATED={home:[snap(CUE.sit),snap(CUE.rinse)],court:[snap(CUE.cool),snap(CUE.ask)]} as const;
const actors:ActorTrackSpec[]=[
  {character:CAST.player,setId:"home",initialPos:home,initialYaw:.15,
    waypoints:[...jump(CUE.pour,home,bath),...jump(CUE.lolaProof,bath,home),...jump(CUE.sit,home,away),...jump(CUE.rinse,away,bath),...jump(CUE.noTimer,bath,home),...jump(CUE.washed,home,away),...jump(CUE.loop,away,home)],
    beats:[act(0,CUE.court,"idle",v(.75,1,-.15),{...sweaty,rightArmTarget:towel}),
      act(CUE.home,CUE.tap,"tugSleeve",v(.12,1.1,-1.15),{...sweaty,rightArmTarget:towel}),
      act(CUE.tap,CUE.warning,"idle",v(.12,1.1,-1.15),{rightArmTarget:towel}),
      act(CUE.warning,CUE.belief,"idle",v(.75,1,-.15),{...sweaty,rightArmTarget:towel}),
      act(CUE.belief,CUE.pour,"idle",v(.75,1,-.15),{brow:"skeptical",rightArmTarget:towel}),
      act(CUE.pour,CUE.startle,"idle",v(-1.3,1.5,2),smile),act(CUE.startle,CUE.lolaProof,"excitedHop",v(-1.3,1.5,2),{eye:"wide",mouth:"aweO"}),
      act(CUE.notIllness,CUE.okay,"shakeHead",v(.75,1,-.15),smile),act(CUE.okay,CUE.comfortable,"nod",v(.75,1,-.15),smile),
      act(CUE.comfortable,CUE.sit,"idle",v(.12,1.1,-1.15),smile),act(CUE.rinse,CUE.noTimer,"idle",v(-1,1.5,2),smile),
      act(CUE.noTimer,CUE.danger,"nod",v(.75,1,-.15),smile),act(CUE.ask,CUE.answer,"idle",v(.75,1,-.15),smile),
      act(CUE.answer,CUE.washed,"nod",v(.75,1,-.15),{mouth:"talkOpen"}),act(CUE.loop,durationSec,"idle",v(.75,1,-.15),{...sweaty,rightArmTarget:towel})]},
  {character:{...CAST.player,id:"toni-clean",topColor:"#609bc0",accentColor:"#e8f1ca"},setId:"home",initialPos:away,initialYaw:.15,
    waypoints:[...jump(CUE.washed,away,home),...jump(CUE.loop,home,away)],beats:[act(CUE.washed,CUE.jersey,"nod",v(.75,1,-.15),smile),act(CUE.jersey,CUE.loop,"pointForward",v(1.5,.6,-.25),{mouth:"grinTeeth"})]},
  {character:CAST.lola,setId:"home",initialPos:v(.75,0,-.15),initialYaw:-.15,
    beats:[act(0,CUE.court,"idle",v(-.45,1,-.05),{brow:"raised"}),act(CUE.warning,CUE.belief,"pointForward",v(-.45,1,-.05),{brow:"furrowed",mouth:"talkOpen"}),
      act(CUE.belief,CUE.pour,"shakeHead",v(-.45,1,-.05),{brow:"raised"}),act(CUE.lolaProof,CUE.notIllness,"nod",bath,{brow:"skeptical"}),
      act(CUE.okay,CUE.sit,"idle",v(-.45,1,-.05),smile),act(CUE.sit,CUE.rinse,"nod",v(-.58,.9,1),smile),
      act(CUE.noTimer,CUE.danger,"beckonWave",home,smile),act(CUE.ask,CUE.answer,"idle",home,{brow:"raised",mouth:"talkOpen"}),
      act(CUE.answer,CUE.washed,"nod",home,smile),act(CUE.washed,CUE.jersey,"idle",home,smile),act(CUE.jersey,CUE.loop,"pointForward",v(1.5,.6,-.25),{mouth:"grinTeeth"}),act(CUE.loop,durationSec,"idle",home,{brow:"raised"})]},
  {character:CAST.player,setId:"court",initialPos:v(-.55,0,.1),initialYaw:.1,
    waypoints:[{sec:snap(CUE.lastGame),pos:v(-.55,0,.1)},{sec:snap(CUE.lastGame+1),pos:v(-.2,0,-.3)},{sec:snap(CUE.thirdGame),pos:v(-.2,0,-.3)},{sec:snap(CUE.thirdGame+1.4),pos:v(-.65,0,.2)},
      {sec:snap(CUE.stop),pos:v(-.65,0,.2)},{sec:snap(CUE.shade),pos:v(1.8,0,.1)},{sec:snap(CUE.cool),pos:v(3.3,0,.25)}],
    beats:[act(CUE.lastGame,CUE.lastGame+1.2,"cheerHandsUp",v(0,2.8,-3.4),smile),act(CUE.thirdGame,CUE.home,"cheerHandsUp",v(0,2.8,-3.4),smile),
      act(CUE.danger,CUE.dizzy,"idle",v(.35,1,-.15),{brow:"raised"}),act(CUE.dizzy,CUE.stop,"idle",v(.35,1,-.15),{brow:"furrowed"}),
      act(CUE.stop,CUE.shade,"pointUp",v(.35,1,-.15),{eye:"wide"}),act(CUE.shade,CUE.cool,"beckonWave",v(4.1,.8,-.3),{brow:"furrowed"}),
      act(CUE.cool,CUE.emergency,"beckonWave",v(4.1,.8,-.3),{rightArmTarget:fan,brow:"furrowed",actionSec:2.2}),
      act(CUE.emergency,CUE.ask,"idle",v(4.1,.8,-.3),{rightArmTarget:phone,brow:"furrowed",mouth:"talkOpen"})]},
  {character:CAST.friend,setId:"court",initialPos:v(.7,0,-.45),initialYaw:-.1,
    waypoints:[{sec:snap(CUE.danger),pos:v(.7,0,-.45)},{sec:snap(CUE.dizzy),pos:v(.35,0,-.15)},{sec:snap(CUE.stop),pos:v(.35,0,-.15)},{sec:snap(CUE.shade),pos:v(2.5,0,-.3)},...jump(CUE.cool,v(2.5,0,-.3),away)],
    beats:[act(CUE.lastGame+.6,CUE.thirdGame,"pointUp",v(-.55,1,.1),smile),act(CUE.thirdGame+.6,CUE.home,"cheerHandsUp",v(0,2.8,-3.4),smile),
      act(CUE.danger,CUE.dizzy,"idle",v(-.65,1,.2),sweaty),act(CUE.dizzy,CUE.stop,"idle",v(-.65,1,.2),{eye:"squint",mouth:"concentrate",brow:"furrowed",sweatDrop:true}),
      act(CUE.stop,CUE.cool,"idle",v(4.1,1,-.3),{eye:"squint",sweatDrop:true})]},
  {character:CAST.helper,setId:"court",initialPos:v(5.3,0,-.3),initialYaw:-.4,
    beats:[act(CUE.shade,CUE.cool,"beckonWave",v(2.5,1,-.3),{brow:"raised"}),
      act(CUE.cool,CUE.confused,"idle",v(4.1,.8,-.3),{rightArmTarget:fan,brow:"furrowed"}),
      act(CUE.confused,CUE.emergency,"pointForward",v(3.3,1,.25),{brow:"furrowed"}),
      act(CUE.emergency,CUE.ask,"beckonWave",v(4.1,.8,-.3),{rightArmTarget:fan,brow:"furrowed",actionSec:2.2})]},
];
export const PLAN:EpisodePlanData={slug:"ligo",fps:FPS,durationSec,shots:SHOTS,actors,kicks:[{sec:snap(CUE.startle),amp:.018,decaySec:.18,reason:"Small first-water startle"}]};
// whipPan is supported by audio_lib/sfx_auto.py. Other named types are the episode mix.py contract.
export const EVENTS=[...SHOTS.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:s.transitionIn.endsWith("Left")?-.25:.25})),
  ...[CUE.lastGame+.3,CUE.thirdGame+.3,CUE.thirdGame+1.2].map(sec=>({sec,type:"basketballBounce",pan:-.2})),
  {sec:CUE.home,type:"fabric",pan:-.2},{sec:CUE.tap,type:"faucet",pan:-.1},
  {sec:CUE.pour,type:"coolWater",dur:snap(CUE.lolaProof)-snap(CUE.pour),pan:-.15},
  {sec:CUE.comfortable,type:"faucet",dur:1.4,pan:-.15},
  {sec:CUE.rinse,type:"coolWater",dur:snap(CUE.noTimer)-snap(CUE.rinse),pan:-.15},{sec:CUE.cool,type:"fabric",pan:.2},
  {sec:CUE.emergency,type:"emergencyPhone",pan:-.2},
  {sec:CUE.jersey,type:"fabric",pan:.2},{sec:CUE.laundry,type:"fabric",pan:.2},
].map(e=>({...e,sec:snap(e.sec)}));
export function checkPlan():void{
  if(FRAMES!==3441||SHOTS.length!==32||SHOTS[0].startSec!==0||SHOTS.at(-1)?.endSec!==durationSec)throw new Error("Ligo duration/coverage");
  SHOTS.forEach((s,i)=>{if(s.endSec<=s.startSec||(i>0&&s.startSec!==SHOTS[i-1].endSec))throw new Error(`Ligo shot ${s.id}`);if(!s.keys||s.keys.length<2||s.holdStyle!=="authored")throw new Error(`Ligo motion ${s.id}`);[...s.camPos!,...s.target,...s.camPosEnd!,...s.targetEnd!,s.fov!].forEach(n=>{if(!Number.isFinite(n))throw new Error("Ligo nonfinite camera");});});
  if(!(0<CUE.family&&CUE.family<CUE.explanation&&CUE.explanation<CUE.eyeHealth&&CUE.eyeHealth<CUE.exam&&CUE.exam<CUE.payoff&&CUE.payoff<durationSec))throw new Error("Ligo music sections");
  EVENTS.forEach(e=>{if(e.sec<0||e.sec>=durationSec||("dur" in e&&e.dur!==undefined&&e.sec+e.dur>durationSec))throw new Error(`Ligo event ${e.type}`);});
  actors.forEach(a=>{a.beats.forEach((b,i)=>{if(b.startSec<0||b.endSec>durationSec||b.endSec<=b.startSec||(i>0&&b.startSec<a.beats[i-1].endSec))throw new Error(`Ligo beat ${a.character.id}:${i}`);});a.waypoints?.forEach((w,i)=>{if(w.pos[1]<0||(i>0&&w.sec<=a.waypoints![i-1].sec))throw new Error(`Ligo path ${a.character.id}:${i}`);});});
}
