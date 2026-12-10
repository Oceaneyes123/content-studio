import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5107867 * FPS / 48000);
const durationSec = FRAMES / FPS;
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const opening = v(.47, 1.34, 4.13), openLook = v(-.04, .84, .55);
const shoe = v(-.75, .19, 1.03), denim = v(.71, .26, .96), display = v(0, 1.15, -1.2);
const shoeCase = v(-.74, .99, -1.05), denimCase = v(.76, 1.35, -1.16), marketRack = v(0, 1.28, -1.25);
export const CUE = { shiny: snap(34.27), comeback: snap(48.5), copies: snap(72.67), reject: snap(78.7), payoff: snap(92.63) };
export const STEPS = [4.27, 4.80, 11.87, 12.40, 12.93, 13.46, 89.37, 89.90].map(snap);
export const HEMS = [5.7, 15.9, 16.43, 16.87].map(snap);

const board: [number, string, string, ShotSpec["archetype"], ReturnType<typeof v>, ReturnType<typeof v>, number, string, ShotSpec["transitionIn"]?][] = [
  [0,"yard","the-look-they-judged","mediumGroup",opening,openLook,49,"One proud kid leads the way; a classmate notices the outfit."],
  [2.13,"yard","the-first-side-eye","reactionMCU",v(2.46,1.52,1.66),v(.84,1.24,.06),43,"The friend looks at the outfit before looking to the other kids."],
  [3.93,"yard","the-shoes-get-a-say","macroInsert",v(-1.11,.34,2.02),shoe,51,"A pink flash on the heel of one sneaker draws the eye to a second green one."],
  [5.45,"yard","denim-with-its-own-shadow","macroInsert",v(1.03,.31,2.03),denim,48,"An exaggerated cuff sweeps just above the tile."],
  [7.26,"yard","between-classes","establishingWide",v(-.21,2.4,5.80),v(-.28,1.10,-.8),49,"The kids pass a sunlit school corridor with benches and open arches.","whipZoomOut"],
  [11.2,"yard","heels-light-the-tile","macroInsert",v(-1.33,.33,2.19),shoe,49,"Alternating heel strikes light up the floor, a different colour per foot."],
  [14.33,"yard","cuffs-as-brooms","lowAngleHero",v(.60,.25,2.18),denim,45,"Loose, flared hems puddle over a pair of plain sneakers."],
  [18.42,"yard","the-whisper-spreads","twoShot",v(.84,1.62,3.25),v(.94,1.16,-.12),48,"One child begins the whisper, the other laughs late, and the wearer sees both."],
  [22.52,"yard","the-walk-slows","mediumClose",v(-1.98,1.59,2.42),v(-.63,1.03,.55),45,"The owner looks down and tries to make the bright shoes less conspicuous."],
  [27.55,"mall","turn-back-the-window","establishingWide",v(-.12,2.17,5.61),display,49,"A velvet rope and raised display frame the same shapes as coveted items.","whipPanRight"],
  [32.14,"mall","two-tone-light-up-sneaker","macroInsert",v(-1.72,1.30,.87),shoeCase,48,"The polished display sneaker pivots so both lit heel pods become visible."],
  [36.18,"mall","baggy-denim-on-display","lowAngleHero",v(1.93,.99,1.17),denimCase,47,"Low angle reveals the denim silhouette, deep seams and oversized pockets."],
  [40.32,"mall","kids-dream-of-it","twoShot",v(-2.23,1.79,3.66),v(-.51,1.18,-.04),49,"Two shoppers trade wide-eyed looks at a pedestal they cannot approach."],
  [44.56,"mall","the-modern-window","establishingWide",v(.21,2.12,5.42),display,48,"A bright runway replaces the rope while the same pair of jeans remains at center.","whipZoomOut"],
  [48.4,"mall","same-cut-new-light","mediumClose",v(1.87,1.61,1.51),denimCase,46,"A moving spotlight lands on the old pocket stitching and wide cuffs."],
  [52.85,"mall","a-second-look","reactionMCU",v(.14,1.51,1.96),v(.65,1.23,.15),45,"An initially dismissive shopper now looks up and approves."],
  [57.4,"mall","the-gap-in-the-display","overTheShoulder",v(-1.28,1.76,3.84),display,49,"An empty display spot links the old luxury item to the copies outside."],
  [62.95,"market","from-one-window-to-many-stalls","establishingWide",v(.15,2.46,5.67),marketRack,49,"The same shape now hangs under hand-sewn awnings in a crowded open market.","whipPanLeft"],
  [67.65,"market","folded-stacks-and-copies","macroInsert",v(-1.79,1.46,.87),v(-.85,.91,-1.04),47,"New folded pairs stack up where a pedestal once held one."],
  [71.75,"market","copies-fill-the-rail","mediumGroup",v(1.40,2.33,3.95),v(.3,1.31,-.93),49,"Pairs fan into place along the rail, each keeping the original exaggerated cut."],
  [76.37,"market","the-line-doesnt-stop","twoShot",v(-.35,1.61,4.24),v(-.10,1.06,.34),48,"Two neighbors arrive independently and point at the same rack."],
  [78.67,"market","one-shopper-turns-away","reactionMCU",v(2.09,1.70,2.64),v(.98,1.29,.12),47,"The shopper looks at the crowd, not at the garment, then loses interest."],
  [82.08,"market","the-shopper-isnt-the-trend","mediumClose",v(2.63,1.41,2.35),v(.47,1.17,-.68),46,"The turn away exposes the rack still full of copies."],
  [85.55,"market","same-outfit-new-reaction","overTheShoulder",v(-1.44,1.87,3.48),v(.39,1.20,-.83),49,"The crowd closes the space that once separated the buyer and display."],
  [88.73,"yard","still-the-same-shoes","macroInsert",v(-.74,.30,2.20),shoe,48,"The exact same soles still flash at ground contact, untouched by the judgment.","whipZoomIn"],
  [92.63,"mall","its-the-display-that-changed","lowAngleHero",v(-1.48,1.05,3.36),display,48,"Changing ropes and light, rather than changing clothes, exposes the status trick."],
  [99.1,"market","who-gets-to-choose","mediumGroup",v(.26,1.88,4.14),v(.15,1.11,-.10),49,"The buyers shrug and keep looking at what they like."],
  [103.12,"yard","the-question-loops","twoShot",v(-.14,1.60,4.79),openLook,49,"The camera returns to the same kid and framing as the first shot.","whipPanRight"],
];

export const SHOTS: ShotSpec[] = board.map(([at,setId,name,archetype,camPos,target,fov,visualNewInfo,transitionIn="cut"],i) => {
  const startSec=snap(at), endSec=board[i+1] ? snap(board[i+1][0]) : durationSec, last=i===board.length-1;
  const dx=(i%2 ? .29 : -.36)*(archetype==="macroInsert" ? .6 : 1);
  const end=last ? opening : v(camPos[0]+dx,camPos[1]+(i%2 ? -.12 : .12),camPos[2]-.19);
  const look=last ? openLook : v(target[0]+dx*.19,target[1]+(i%2 ? .025 : -.035),target[2]);
  return {id:i+1,startSec,endSec,setId,name,archetype,camPos,target,camPosEnd:end,targetEnd:look,fov,visualNewInfo,transitionIn,
    lightPreset:setId==="mall" ? "warm_workshop" : "bright_day",
    narrativePurpose: last ? "loop_bridge" : !i ? "hook_mystery" : startSec>=88.73 ? "payoff_reveal" : archetype==="macroInsert" ? "insert_proof" : "setup",
    holdStyle:"authored",pushRate:last ? 0 : archetype==="establishingWide" ? -.025 : .047,dofBlur:archetype==="macroInsert" ? 12 : 5,
    subtitleTopPercent:archetype==="macroInsert" ? 78 : 81,
    keys:[{sec:startSec,camPos,target,fov,roll:i===0 ? 0 : i%2 ? -.04 : .04},
      {sec:startSec+(endSec-startSec)*(last ? .26 : .42),durSec:last ? 1.05 : .82,camPos:end,target:look,fov:last ? 49 : fov-1.1,roll:last ? 0 : i%2 ? .015 : -.016}],
  };
});

const kid: CharacterIdentity={id:"kit",heightM:1.41,build:"child",hair:"spiky",hairColor:"#301f2a",skin:"#ba8058",top:"striped",topColor:"#dc6056",accentColor:"#ffd47e",pantsColor:"#436389"};
const lea: CharacterIdentity={id:"lea",heightM:1.51,build:"lean",hair:"braids",hairColor:"#30232e",skin:"#cf925f",top:"vest",topColor:"#508e87",accentColor:"#fed68c",pantsColor:"#5074a0"};
const tom: CharacterIdentity={id:"tom",heightM:1.64,build:"broad",hair:"sidePart",hairColor:"#35252c",skin:"#d4976c",top:"buttoned",topColor:"#a172ae",pantsColor:"#405870",accessory:"eyeglasses"};
const vendor: CharacterIdentity={id:"seller",heightM:1.68,build:"average",hair:"grandmaBun",hairColor:"#594044",skin:"#ad7452",top:"apron",topColor:"#e3a14e",accentColor:"#518c81",pantsColor:"#484564"};
const act=(startSec:number,endSec:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],face:Partial<ActionBeat>={}):ActionBeat=>({startSec,endSec,gesture,lookAt,...face});
const grin={mouth:"smile"} as const, awe={eye:"wide",mouth:"aweO"} as const;
const actors:ActorTrackSpec[]=[
  {character:kid,setId:"yard",initialPos:v(-.64,0,.52),initialYaw:.19,waypoints:[{sec:7.26,pos:v(-.64,0,.52)},{sec:8.67,pos:v(-1.49,0,-.42)},{sec:10.98,pos:v(-.65,0,.52)},{sec:11.19,pos:v(-.64,0,.52)},{sec:84,pos:v(-.64,0,.52)},{sec:87,pos:v(-1.85,0,-.25)},{sec:93,pos:v(-1.85,0,-.25)},{sec:96,pos:v(-.64,0,.52)},{sec:96.1,pos:v(-.64,0,.52)}],beats:[act(0,3.35,"idle",v(.2,1.13,1.4),grin),act(9.9,11.2,"excitedHop",v(.7,1.25,1.1),grin),act(18.82,22.52,"idle",v(.91,1.29,.15),{brow:"raised"}),act(22.52,27.55,"shakeHead",shoe,{brow:"sad",mouth:"concentrate"}),act(103.12,durationSec,"idle",v(.2,1.13,1.4),grin)]},
  {character:lea,setId:"yard",initialPos:v(.82,0,.10),initialYaw:-.20,beats:[act(0,2.13,"idle",shoe,{brow:"raised"}),act(2.13,3.93,"shakeHead",v(-.64,1.2,.54),{brow:"skeptical"}),act(18.42,22.52,"pointForward",v(1.37,1.28,-.50),{mouth:"openLaugh"}),act(103.12,durationSec,"idle",shoe,{brow:"raised"})]},
  {character:tom,setId:"yard",initialPos:v(1.35,0,-.61),initialYaw:-.29,beats:[act(7.68,11.2,"nod",v(.54,1.19,1.4),grin),act(19.6,22.52,"excitedHop",v(.82,1.20,.10),{mouth:"openLaugh"})]},
  {character:kid,setId:"mall",initialPos:v(-.61,0,.20),initialYaw:-.30,beats:[act(29.2,32.14,"pointForward",shoeCase,awe),act(40.45,44.56,"excitedHop",denimCase,awe),act(57.4,62.95,"idle",display,{brow:"raised"})]},
  {character:tom,setId:"mall",initialPos:v(.67,0,.15),initialYaw:.26,beats:[act(40.88,44.56,"nod",denimCase,grin),act(47.9,52.85,"idle",denimCase,awe),act(53,57.4,"nod",v(-.45,1.23,.10),grin)]},
  {character:vendor,setId:"market",initialPos:v(-1.13,0,-1.63),initialYaw:.35,beats:[act(63.38,67.65,"beckonWave",v(.3,1.2,.9),grin),act(72.55,76.37,"pointUp",marketRack,grin),act(99.1,103.12,"nod",v(-.2,1.1,.65),grin)]},
  {character:lea,setId:"market",initialPos:v(-1.26,0,.44),initialYaw:.29,waypoints:[{sec:75.78,pos:v(-1.26,0,.44)},{sec:77.14,pos:v(-.49,0,.50)}],beats:[act(77.16,80.65,"pointForward",marketRack,grin),act(86.18,88.73,"nod",marketRack,grin),act(99.8,103.12,"pointForward",marketRack,grin)]},
  {character:{...kid,id:"secondBuyer",topColor:"#deac47"},setId:"market",initialPos:v(.74,0,.78),initialYaw:-.28,waypoints:[{sec:76.60,pos:v(.74,0,.78)},{sec:77.73,pos:v(.18,0,.26)}],beats:[act(77.75,80.65,"excitedHop",marketRack,awe),act(85.55,88.73,"pointUp",marketRack,grin),act(100.39,103.12,"nod",marketRack,grin)]},
  {character:tom,setId:"market",initialPos:v(.99,0,.12),initialYaw:-.26,beats:[act(CUE.reject,85.55,"shakeHead",v(-.46,1.23,.48),{brow:"skeptical",mouth:"concentrate"}),act(87.11,90.36,"idle",v(1.3,1.4,1.9),{brow:"skeptical"})]},
];
export const PLAN: EpisodePlanData={slug:"jologs",fps:FPS,durationSec,shots:SHOTS,actors};
export const EVENTS=[...SHOTS.filter(x=>x.transitionIn.startsWith("whip")).map(x=>({sec:x.startSec,type:"whipPan",pan:x.transitionIn.endsWith("Left") ? -.35 : .35})),
  ...STEPS.map((sec,i)=>({sec,type:"heel",pan:i%2 ? -.20 : .20})),...HEMS.map(sec=>({sec,type:"cloth",pan:.2})),
  ...[CUE.shiny,CUE.comeback,CUE.payoff].map(sec=>({sec,type:"glint",pan:-.12})),
  ...[CUE.copies,CUE.copies+.4,CUE.copies+.8].map(s=>({sec:snap(s),type:"hanger",pan:.24})),
  {sec:CUE.reject,type:"cloth",pan:.28},{sec:snap(63.4),type:"crowdCheer",pan:0,dur:2.8}];
