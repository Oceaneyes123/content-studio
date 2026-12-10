import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(4892763 * FPS / 48000);
const durationSec = FRAMES / FPS;
export const sec = (t: number) => Math.round(t * FPS) / FPS;

type V = ShotSpec["target"];
type Board = [start: number, name: string, archetype: ShotSpec["archetype"], camera: V, target: V, drift: V, fov: number, visual: string, transition?: ShotSpec["transitionIn"]];
const opening: V = [0.44, 1.38, 2.3];
const box: V = [0.38, 1.02, 0.05];
const boards: Board[] = [
  [0, "rainbow_box", "lowAngleHero", opening, box, [-.3,.16,.13], 43, "The yellow carton reads like a trophy while a stub lies beside it."],
  [4.3, "first_stares", "reactionMCU", [-1.74,1.46,1.22], [-.76,1.09,-.47], [.33,.08,-.19], 41, "The kid with glasses forgets the crayon already in reach."],
  [7.4, "classroom", "establishingWide", [.8,2.39,4.75], [.02,1.08,-.5], [-1.27,-.27,-.16], 48, "The desks form a little assembly line of mismatched supplies.", "whipZoomOut"],
  [12.15, "eight_colors", "birdsEyeOverhead", [-.82,2.72,.57], [-.68,.73,.02], [.22,-.08,-.3], 40, "The small carton has one short row and empty spots."],
  [15.35, "broken_wax", "macroInsert", [-1.52,1.05,1.10], [-.67,.75,.16], [.32,.17,.11], 34, "Crumpled wrappers expose short wax ends and a snapped pair."],
  [18.05, "carton_lands", "lowAngleHero", [1.83,1.48,2.42], [.54,1.13,-.04], [.18,.27,-.28], 46, "The big box lands on the same tabletop and springs open.", "whipZoomIn"],
  [22.1, "sharpener_side", "macroInsert", [1.63,1.37,-.68], [.55,.99,-.03], [-.14,.2,-.27], 40, "The round sharpener is part of the back panel, not a separate tool."],
  [25, "whole_room_stops", "mediumGroup", [-.59,1.82,3.75], [.06,1.21,-.63], [.75,-.05,-.31], 53, "Pencils stop; classmates look over one after another."],
  [29.05, "back_to_the_page", "overTheShoulder", [-2.02,1.7,-.32], [-.45,.81,.09], [.38,.29,.25], 45, "The untouched rainbow is no help to a drawing that has not started.", "whipZoomOut"],
  [32.55, "four_choices", "mediumClose", [-.86,1.61,1.8], [-.49,.87,.19], [.36,.21,-.26], 44, "Only four wax colors have been set beside the blank paper."],
  [35.5, "sun_and_sky", "birdsEyeOverhead", [-.34,2.27,.32], [-.35,.74,.17], [-.05,-.07,-.06], 35, "Sun and sky appear in short, uneven wax strokes."],
  [39, "tree_and_mountain", "macroInsert", [.23,1.76,1.10], [-.26,.74,.33], [-.33,.18,.03], 36, "The landscape is finished without taking a fifth color."],
  [42.4, "end_of_term", "mediumClose", [1.59,1.54,2.44], [.53,.96,.12], [-.48,.02,-.47], 43, "The used wax is shorter, but the deep rows still have sharp tips."],
  [47.4, "untouched_rainbow", "macroInsert", [.26,1.82,1.65], [.41,1.16,.07], [.42,-.16,-.08], 34, "Periwinkle, pink, and sienna are picked out in the immaculate row.", "whipZoomIn"],
  [52.3, "look_past_the_drawing", "reactionMCU", [-1.46,1.49,1.27], [-.76,1.11,-.49], [.48,-.10,-.03], 42, "The finished picture gets less attention than the box beside it."],
  [56.9, "two_sizes", "twoShot", [-.66,1.56,3.03], [-.08,.94,.0], [.58,.05,-.3], 37, "The small and large cartons sell two different ideas of enough."],
  [61.65, "design_room", "establishingWide", [-1.04,2.43,4.23], [0,1.26,-.41], [1.08,-.42,-.3], 43, "A warm design counter replaces the school desk and isolates the carton.", "whipZoomOut"],
  [65.9, "tiered_display", "lowAngleHero", [.45,1.03,2.19], [.27,1.26,.05], [-.47,.11,-.13], 37, "The tiered tray rises like a display stand for art supplies."],
  [70.1, "sharpening", "macroInsert", [1.38,1.5,-1.06], [.41,1.1,-.09], [-.17,.03,-.28], 37, "A wax tip twists in the inset and short curls fall below."],
  [72.5, "ordinary_budget", "birdsEyeOverhead", [-.65,2.8,.86], [-.13,.94,.31], [.34,-.12,-.28], 47, "A few coins stop beside the small box; the big carton takes a pile."],
  [75.9, "the_cost", "twoShot", [1.18,1.71,3.3], [-.06,1.04,.09], [-1.03,-.14,-.31], 45, "One counter holds both choices, far apart in cost and size."],
  [78.3, "the_signal", "mediumGroup", [.66,1.91,3.76], [.04,1.2,-.49], [-.68,-.15,-.2], 51, "The other children gather around the owner and leave their work behind.", "whipZoomOut"],
  [83.8, "sufficiency", "overTheShoulder", [-1.51,1.89,1.9], [-.42,.85,.21], [.28,-.16,-.25], 47, "The little box has already done all the work that was asked of it."],
  [90.8, "excess", "reactionMCU", [1.86,1.67,1.78], [.94,1.17,-.50], [-.19,.09,-.23], 44, "The owner looks from the same finished page to the classmates in front."],
  [98.15, "back_to_trophy", "lowAngleHero", [-.5,1.7,2.54], box, [.94,-.32,-.24], 43, "The camera comes back to the exact opening view of the box."]
];

const shots: ShotSpec[] = boards.map(([t,name,archetype,camPos,target,drift,fov,visualNewInfo,transitionIn = "cut"], i) => {
  const startSec = sec(t);
  const endSec = boards[i+1] ? sec(boards[i+1][0]) : durationSec;
  const last = i === boards.length - 1;
  const shop = i >= 16 && i <= 20;
  const camPosEnd: V = [camPos[0]+drift[0],camPos[1]+drift[1],camPos[2]+drift[2]];
  const targetEnd: V = last ? target : [target[0]+drift[0]*.09,target[1]+drift[1]*.16,target[2]+drift[2]*.10];
  return {
    id: i+1, name, archetype, camPos, camPosEnd, target, targetEnd, fov, visualNewInfo, startSec, endSec, transitionIn,
    setId: shop ? "shop" : "classroom", lightPreset: shop ? "warm_workshop" : "bright_day",
    narrativePurpose: i < 2 ? "hook_mystery" : last ? "loop_bridge" : i >= 21 ? "payoff_reveal" : archetype === "macroInsert" ? "insert_proof" : "setup",
    holdStyle: "authored", pushRate: last ? 0 : archetype === "birdsEyeOverhead" ? .029 : .048,
    dofBlur: archetype === "macroInsert" ? 13 : archetype === "reactionMCU" ? 12 : 5,
    subtitleTopPercent: archetype === "birdsEyeOverhead" || archetype === "macroInsert" ? 83 : 79,
    keys: [
      { sec: startSec, camPos, target, fov, roll: i === 0 ? 0 : (i % 2 ? .035 : -.032) },
      { sec: startSec + (last ? .7 : (endSec-startSec)*.41), durSec: last ? 2.8 : .84, camPos: last ? opening : camPosEnd, target: targetEnd, fov: last ? 43 : fov-1, roll: last ? 0 : (i % 2 ? -.029 : .026) },
    ],
  };
});

const jo: CharacterIdentity = {id:"jo", build:"child", heightM:1.59, skin:"#df9f6d", hair:"spiky", hairColor:"#302231", top:"vest", topColor:"#fff1d4", accentColor:"#2d6279", pantsColor:"#2b5269", accessory:"eyeglasses"};
const luz: CharacterIdentity = {id:"luz", build:"child", heightM:1.68, skin:"#bb7957", hair:"braids", hairColor:"#251b29", top:"buttoned", topColor:"#f3ca5f", accentColor:"#964f4a", pantsColor:"#345c60"};
const ben: CharacterIdentity = {id:"ben", build:"child", heightM:1.46, skin:"#e9ad81", hair:"sidePart", hairColor:"#503031", top:"striped", topColor:"#64b1a2", accentColor:"#ebebc5", pantsColor:"#493847"};
const clerk: CharacterIdentity = {id:"clerk", build:"broad", heightM:1.87, skin:"#c38965", hair:"balding", hairColor:"#3f2831", top:"apron", topColor:"#aa4e3e", accentColor:"#f0c477", pantsColor:"#51436a", accessory:"mustache"};

function beat(startSec: number, endSec: number, gesture: ActionBeat["gesture"], lookAt: ActionBeat["lookAt"], mood: Partial<ActionBeat> = {}): ActionBeat {
  return { startSec, endSec, gesture, lookAt, ...mood };
}
const awe = {eye:"wide", brow:"raised", mouth:"aweO"} as const;
const actors: ActorTrackSpec[] = [
  {character:jo,setId:"classroom",initialPos:[-.68,0,-.45],initialYaw:.14,beats:[
    beat(0,7.4,"idle","rainbow",awe),beat(8.5,13.8,"pointForward","stub",{mouth:"concentrate"}),
    beat(19.1,25.5,"excitedHop","rainbow",awe),beat(25.5,29.05,"idle","rainbow",awe),
    beat(32.55,42.4,"idle","page",{mouth:"concentrate"}),beat(52.3,56.9,"shakeHead","rainbow",{brow:"skeptical"}),
    beat(79.12,83.8,"pointForward","rainbow",awe),beat(84.4,90.8,"nod","page",{mouth:"smile"}),
  ]},
  {character:luz,setId:"classroom",initialPos:[.97,0,-.45],initialYaw:-.23,beats:[
    beat(0,7.4,"idle","rainbow",{mouth:"smile"}),beat(18.067,19.48,"idle",[.59,1.04,.24],{rightHandSocket:"cartonGrip",mouth:"smile"}),
    beat(19.48,22.1,"nod",[1.00,1.16,1.42],{mouth:"grinTeeth"}),
    beat(24.9,28.5,"nod",[-.65,1.03,-.45],{mouth:"smile"}),beat(44.4,49,"idle","rainbow",{mouth:"smile"}),
    beat(80.2,83.8,"beckonWave","rainbow",{mouth:"smile"}),beat(90.8,94.2,"idle","page",{brow:"skeptical"}),
    beat(94.2,98.15,"nod",[.65,1.06,1.86],{mouth:"smile"}),
  ]},
  {character:ben,setId:"classroom",initialPos:[.1,0,-1.74],initialYaw:.14,
    waypoints:[{sec:24,pos:[.1,0,-1.74]},{sec:25.4,pos:[.22,0,-1.18]},{sec:28.5,pos:[.22,0,-1.18]},{sec:30.25,pos:[.1,0,-1.74]},{sec:78.5,pos:[.1,0,-1.74]},{sec:81.05,pos:[.19,0,-1.09]}],beats:[
    beat(8.05,10.85,"nod",[-.7,1,-.45]),beat(24.35,27.5,"idle","rainbow",awe),beat(27.5,29.05,"pointForward","rainbow",awe),
    beat(81.08,83.8,"excitedHop","rainbow",awe),
  ]},
  {character:clerk,setId:"shop",initialPos:[-.67,0,-.62],initialYaw:.31,beats:[
    beat(61.65,64,"idle","display",{mouth:"smile"}),beat(64,65.9,"pointForward","display",{mouth:"smile"}),
    beat(72.5,75.9,"idle","change",{brow:"furrowed"}),beat(75.9,78.3,"nod","change"),
  ]},
];

export const ACTION = { lid: sec(20.87), land: sec(19.03), sharpen: sec(70.06), draft: [35.50,36.80,38.18,39.48].map(sec), budget: sec(73.88) };
export const PLAN: EpisodePlanData = {
  slug:"crayola", durationSec, fps:FPS, shots, actors,
  kicks:[{sec:ACTION.land,amp:.025,decaySec:.20,reason:"Carton hits the wooden desktop"}],
  fxCues:[{id:"first-glint",setId:"classroom",kind:"sparkle",startSec:ACTION.lid+.24,endSec:ACTION.lid+1.25,socketId:"rainbow",scale:.35}],
};

export const EVENTS = [
  ...shots.filter(s=>s.transitionIn.startsWith("whip")).map(s=>({sec:s.startSec,type:"whipPan",pan:0})),
  {sec:ACTION.land,type:"carton",pan:.22}, {sec:ACTION.lid,type:"tapeSmooth",pan:.16},
  {sec:sec(ACTION.lid+.24),type:"popBadge",pan:.25},
  ...ACTION.draft.map((t,i)=>({sec:t,type:"chalkWrite",dur:.72,pan:-.25+i*.16})),
  {sec:ACTION.sharpen,type:"waxGrind",dur:1.32,pan:.18},
  ...[0,.12,.24,.36,.48].map((offset,i)=>({sec:sec(ACTION.budget+offset),type:"metalTap",pan:.15+i*.05})),
];
