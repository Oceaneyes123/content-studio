import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5464718 * FPS / 48000);
const durationSec = FRAMES / FPS;
export const snap = (s: number) => Math.round(s * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
export const C = {
  room: 5.87, reach: 13.47, sleep: 15.7, wake: 17.13, blame: 22.27, sweat: 26.63,
  airflow: 30.7, eye: 34.17, car: 38.87, flinch: 44.3, adjust: 49.7, slow: 52.67,
  curtain: 53.73, comfort: 56.83, cold: 60.5, virus: 63.37, jeep: 66.3, tissue: 67.63,
  home: 71.63, recall: 74.7, doubt: 77.83, compare: 83.9, off: 88.4, wash: 94.1,
  cover: 95.37, dial: 98.0, night: 100.3, share: 103.9, question: 108.1, loop: 112.27,
};
export const POS = { left: v(-.93, .09, -.65), right: v(.93, .15, -.69), reach: v(.40, 0, .64),
  fan: v(0, 1.10, .52), switch: v(.14, .77, .58), sink: v(.55, .99, -.95),
  rider: v(-.49, -.35, -.30), passenger: v(.53, -.27, -.34) };
const fan = POS.fan;
const bed = "bedroom", car = "ride", bath = "washroom";
const night = "moody_interior", day = "warm_workshop", road = "bright_day";
const wide = v(0, 2.12, 4.62), room = v(0, .94, -.53);
const pivot = v(.03, .89, -.34);
const fanCam = v(-.65, 1.45, 2.15), switchCam = v(.72, 1.10, 1.72);
const lead = v(.95, 1.10, -.68), kuya = v(-.91, 1.15, -.65);
const leftCam = v(-1.72, 1.77, 1.42), rightCam = v(1.57, 1.71, 1.47);
const rider = v(-.49, .87, -.30), passenger = v(.53, 1.07, -.34);

type Board = [number, string, string, ShotSpec["archetype"], ReturnType<typeof v>, ReturnType<typeof v>, number, ShotSpec["lightPreset"], string, ShotSpec["transitionIn"]?];
const board: Board[] = [
  [0, bed, "one-fan-two-beds", "establishingWide", wide, room, 50, night, "Two beds flank one fan; both siblings follow its sweep."],
  [C.room, bed, "closest-to-the-switch", "twoShot", v(.95,2.01,3.64), v(.54,.84,-.63), 49, night, "The younger sibling notices that the switch is on their side."],
  [9.2, bed, "kuya-dozes-off", "reactionMCU", leftCam, v(-.94,.64,-1.25), 47, night, "Kuya rolls over and leaves the switch unguarded."],
  [C.reach, bed, "one-secret-click", "macroInsert", switchCam, v(.25,.74,.61), 52, night, "The wrist reaches the control and the fan turns toward the right bed."],
  [C.sleep, bed, "only-one-blanket-flutters", "lowAngleHero", v(-.14,.88,3.69), v(0,.46,-.77), 55, night, "Only the right blanket flutters; Kuya's edge stays still."],
  [C.wake, bed, "morning-blinks", "reactionMCU", rightCam, lead, 47, day, "The younger sibling sits up, blinking instead of waking with a cold."],
  [C.blame, bed, "the-accusation", "twoShot", v(-.66,1.88,3.66), v(-.10,.95,-.65), 56, day, "Kuya points to the fan; the other sibling looks back unconvinced."],
  [C.sweat, bed, "the-other-bed-was-hot", "reactionMCU", leftCam, kuya, 45, day, "Kuya's sweat makes his real grievance visible."],
  [C.airflow, bed, "stream-stays-in-one-lane", "macroInsert", fanCam, fan, 48, day, "The spinning rotor sends a narrow stream toward the pillow."],
  [C.eye, bed, "blink-against-the-draft", "reactionMCU", v(1.34,1.48,1.04), lead, 43, day, "The child squeezes one eye shut and turns out of the stream."],
  [C.car, car, "open-window-match", "mediumGroup", v(.42,1.32,2.67), v(-.53,.77,-.34), 49, road, "Scenery races past the open side of the vehicle." ,"whipPanLeft"],
  [C.flinch, car, "wind-makes-you-look-away", "reactionMCU", v(-1.28,1.22,1.51), rider, 46, road, "The same squint recurs without a bedroom fan."],
  [C.adjust, bed, "give-the-fan-room", "mediumGroup", v(.73,1.78,3.14), v(.16,.89,.37), 48, day, "The fan is moved away from the pillow before the dial is lowered.", "whipPanRight"],
  [C.slow, bed, "lower-speed", "macroInsert", v(.56,1.16,1.77), v(.12,.76,.97), 52, day, "The control moves down a notch and the air softens."],
  [C.curtain, bed, "follow-the-curtain", "lowAngleHero", v(-.16,2.01,2.55), v(1.24,1.73,-1.87), 43, day, "The curtain lifts only when the sweep comes around."],
  [C.comfort, bed, "no-need-to-fight-the-breeze", "reactionMCU", rightCam, lead, 47, day, "The child opens both eyes and relaxes."],
  [C.cold, bed, "the-tissue-is-a-different-clue", "macroInsert", v(1.26,1.29,1.94), v(1.58,.69,-.90), 48, day, "The tissue box shifts attention from dry eyes to a runny nose."],
  [C.virus, car, "a-different-ride-home", "establishingWide", v(0,1.60,3.53), v(0,.78,-.51), 52, "golden_hour", "Two people share a bench in a different ride, now warm late-afternoon light.", "whipZoomOut"],
  [C.jeep, car, "sharing-a-bench", "twoShot", v(-.13,1.39,2.05), v(.08,.82,-.36), 56, "golden_hour", "The two passengers are near each other, with no visual claim of transmission."],
  [C.tissue, car, "passenger-uses-a-tissue", "reactionMCU", v(1.20,1.38,1.49), passenger, 45, "golden_hour", "The neighboring passenger brings a tissue to their nose."],
  [C.home, bed, "later-at-home", "reactionMCU", rightCam, lead, 46, day, "A later moment at home shows the child reaching for a tissue.", "whipPanRight"],
  [C.recall, bed, "a-very-obvious-suspect", "macroInsert", v(-.96,1.54,1.96), fan, 45, night, "The remembered fan is the easiest thing to blame."],
  [C.doubt, car, "a-possible-exposure", "twoShot", v(.73,1.64,2.65), v(.03,.77,-.36), 50, "golden_hour", "The memory widens to both riders; the source remains uncertain.", "whipPanLeft"],
  [C.compare, bed, "draft-means-blinking", "reactionMCU", rightCam, v(.74,1.24,-.18), 51, day, "Air streaks and the dry-eye reaction occupy the same frame."],
  [C.off, bed, "cold-even-with-the-fan-off", "mediumGroup", v(-.35,1.67,3.07), v(.48,1.02,-.02), 52, day, "Stationary blades remain in frame as the child uses a tissue."],
  [C.wash, bath, "water-not-the-switch", "macroInsert", v(.93,1.65,.43), POS.sink, 48, day, "The contact point is hands under running water.", "whipZoomIn"],
  [C.cover, bath, "cover-the-sneeze", "reactionMCU", v(-.60,1.64,1.65), v(.32,1.11,-.34), 47, day, "The child turns into a raised sleeve rather than reaching for a fan."],
  [C.dial, bed, "switch-gets-the-blame", "macroInsert", switchCam, POS.switch, 50, day, "A still dial does not explain the sneeze."],
  [C.night, bed, "oscillation-switch", "lowAngleHero", v(-.63,1.69,2.08), v(.08,1.24,.55), 48, night, "The rotor restarts and the head begins to sweep both sides."],
  [C.share, bed, "both-blankets-take-turns", "establishingWide", wide, room, 50, night, "The two blanket edges now flutter in turn, not together."],
  [C.question, bed, "neither-volunteers", "twoShot", v(-.85,1.88,3.70), pivot, 55, night, "Both siblings eye the switch, waiting for the other one to move."],
  [C.loop, bed, "return-to-the-foot-of-the-beds", "establishingWide", v(.25,2.18,4.82), room, 50, night, "Return to the opening geometry as the narration loops."],
];
export const SHOTS: ShotSpec[] = board.map(([at, setId, name, archetype, camPos, target, fov, lightPreset, visualNewInfo, transitionIn = "cut"], i) => {
  const startSec = snap(at), endSec = board[i+1] ? snap(board[i+1][0]) : durationSec;
  const closing = i === board.length - 1, insert = archetype === "macroInsert";
  const dx = (i % 2 ? -.31 : .37) * (insert ? .5 : 1);
  const end = closing ? wide : v(camPos[0]+dx, camPos[1]+(insert ? -.04 : .09), camPos[2]-.13);
  const look = closing ? room : v(target[0]+dx*.25, target[1]+.035, target[2]);
  return { id:i+1, name, setId, startSec, endSec, archetype, camPos, camPosEnd:end, target, targetEnd:look,
    fov, lightPreset, visualNewInfo, transitionIn, holdStyle:"authored", pushRate:closing ? 0 : insert ? .025 : .043,
    narrativePurpose:i===0 ? "hook_mystery" : closing ? "loop_bridge" : i>27 ? "payoff_reveal" : insert ? "insert_proof" : "setup",
    dofBlur:insert ? 5 : archetype === "establishingWide" ? 0 : 3, subtitleTopPercent:81,
    keys:[{sec:startSec,camPos,target,fov}, {sec:startSec + (endSec-startSec)*.24, durSec:Math.min(.75,(endSec-startSec)*.46),
      camPos:end,target:look,fov:closing ? 50 : fov-1,roll:closing ? 0 : (i%2 ? -.022 : .022)}] };
});

export const CAST = {
  kid:{id:"fan-kid",build:"child",heightM:1.35,hair:"braids",hairColor:"#39263b",skin:"#d6946d",top:"striped",topColor:"#e58069",accentColor:"#ffe2a0",pantsColor:"#48426b"},
  kuya:{id:"fan-kuya",build:"lean",heightM:1.55,hair:"spiky",hairColor:"#302638",skin:"#ba7c5b",top:"buttoned",topColor:"#76a8a8",accentColor:"#e8d396",pantsColor:"#3d536b"},
  passenger:{id:"fan-passenger",build:"broad",heightM:1.70,hair:"sidePart",hairColor:"#322b3e",skin:"#b97d5d",top:"vest",topColor:"#a87bb0",accentColor:"#f1c579",pantsColor:"#4c4759",accessory:"eyeglasses"},
} satisfies Record<string,CharacterIdentity>;
const off = v(-25,0,-18);
const act = (a:number,b:number,gesture:ActionBeat["gesture"],lookAt:ActionBeat["lookAt"],pose:Partial<ActionBeat>={}):ActionBeat =>
  ({ startSec:snap(a),endSec:snap(b),gesture,lookAt,...pose });
const cut = (t:number, a:ReturnType<typeof v>, b:ReturnType<typeof v>) => [{sec:snap(t)-1/FPS,pos:a},{sec:snap(t),pos:b}];
const squint = {eye:"squint",brow:"furrowed",mouth:"concentrate"} as const;
const wipe = {eye:"squint",brow:"raised",rightArmTarget:{wristX:-38,wristY:-52,bendDir:1,handPose:"grip",heldProp:"fan-tissue"}} as const;
const smile = {mouth:"smile"} as const;
export const PRESS = { secret:snap(13.87), slow:snap(52.77), sweep:snap(101.83) };
const actors: ActorTrackSpec[] = [
  {character:CAST.kid,setId:bed,initialPos:off, waypoints:[...cut(C.reach,off,POS.reach),...cut(C.sleep,POS.reach,off),
    ...cut(C.wake,off,v(.93,-.12,-.74)),{sec:snap(C.wake+.55),pos:POS.right},...cut(C.adjust,POS.right,POS.reach),
    {sec:snap(C.adjust+.70),pos:v(.30,0,.98)},...cut(C.comfort,v(.30,0,.98),POS.right),
    ...cut(C.dial,POS.right,off)], beats:[act(C.reach,PRESS.secret-.25,"idle","fan-switch",{brow:"raised",mouth:"smile"}),
    act(PRESS.secret-.25,PRESS.secret+.33,"patSurface","fan-switch",{rightHandSocket:"fan-switch",actionSec:.58}),
    act(PRESS.secret+.33,C.sleep,"idle","fan-switch",{brow:"raised",mouth:"smile"}),
    act(C.wake,C.blame,"shakeHead",v(.88,1.17,2),squint),act(C.blame,C.sweat,"idle",kuya,{brow:"raised"}),
    act(C.eye,C.car,"shakeHead",v(.40,1.28,2.40),squint),act(C.adjust,C.slow,"pointForward",fan,{mouth:"concentrate"}),
    act(C.slow,C.curtain,"idle","fan-switch",{rightHandSocket:"fan-switch",brow:"skeptical"}),
    act(C.curtain,C.comfort,"pointUp",v(1.54,2.13,-1.99),smile),act(C.comfort,C.cold,"nod",v(.8,1.3,2),smile),
    act(C.home,C.recall,"idle",v(.80,1.20,2.20),wipe),act(C.compare,C.off,"shakeHead",v(.42,1.25,2),squint),
    act(C.off,C.wash,"idle",v(.7,1.22,2.55),wipe)]},
  {character:CAST.kuya,setId:bed,initialPos:off,waypoints:[...cut(C.wake,off,POS.left),...cut(C.adjust,POS.left,off)], beats:[
    act(C.blame,C.sweat,"pointForward",v(-.10,1.14,1.80),{mouth:"talkOpen",brow:"furrowed"}),
    act(C.sweat,C.airflow,"tugSleeve",v(-.60,1.33,2),{sweatDrop:true,eye:"squint",mouth:"concentrate"})]},
  {character:CAST.kid,setId:car,initialPos:POS.rider, beats:[act(C.car,C.flinch,"idle",v(-1,.86,1),squint),
    act(C.flinch,C.adjust,"shakeHead",v(-.73,.86,1.6),squint),act(C.virus,C.tissue,"idle",v(-.1,.88,2.4),smile),
    act(C.tissue,C.home,"idle",v(.14,.84,2.1),{brow:"raised"}),act(C.doubt,C.compare,"idle",v(.31,.87,1.42),{brow:"skeptical"})]},
  {character:CAST.passenger,setId:car,initialPos:off,waypoints:[...cut(C.virus,off,POS.passenger)], beats:[
    act(C.virus,C.tissue,"idle",v(.42,1,2),{brow:"raised"}),act(C.tissue,C.home,"nod",v(.45,.96,2),wipe),act(C.doubt,C.compare,"idle",v(.45,.96,2),wipe)]},
  {character:CAST.kid,setId:bath,initialPos:off, waypoints:cut(C.cover,off,v(.26,0,-.33)), beats:[
    act(C.cover,97.03,"idle",v(.06,1.08,1.59),{brow:"raised"}),
    act(97.03,C.dial,"nod",v(.06,1.08,1.59),{eye:"squint",mouth:"concentrate",rightArmTarget:{wristX:-71,wristY:-73,bendDir:1,handPose:"grip"}})]},
];
export const PLAN: EpisodePlanData = {slug:"fan",durationSec,fps:FPS,shots:SHOTS,actors};
const event = (sec:number,type:string,pan=0,dur?:number) => ({sec:snap(sec),type,pan,...(dur===undefined?{}:{dur})});
export const EVENTS = [
  ...SHOTS.filter(shot=>shot.transitionIn.startsWith("whip")).map(shot=>event(shot.startSec,"whipPan",shot.transitionIn.endsWith("Left") ? -.27 : .27)),
  event(.1,"fan",0,3.1),event(C.room+.45,"linen",.33,.42),event(PRESS.secret,"click",.17),
  event(PRESS.secret+.07,"fan",.23,3.2),event(C.sleep+.12,"linen",.35,.66),event(C.wake+.12,"linen",.31,.51),
  event(C.airflow+.05,"fan",.14,2.4),event(C.car+.15,"road",-.31,4.7),event(C.flinch+.23,"gust",-.31,.65),
  event(C.adjust+.18,"slide",.13,.61),event(PRESS.slow,"click",.15),event(PRESS.slow+.05,"fan",.09,1.0),
  event(C.curtain+.69,"linen",.31,.8),event(C.virus+.2,"road",-.25,4.8),event(C.tissue+.28,"tissue",.22,.63),
  event(C.home+.43,"tissue",.30,.60),event(C.recall+.18,"fan",0,2.1),event(C.off+.42,"tissue",.33,.60),
  event(C.wash+.03,"click",.18),event(C.wash+.08,"water",.16,Math.max(.25,C.cover-C.wash-.12)),
  event(97.07,"sneeze",.04,.46),event(PRESS.sweep,"click",.08),event(PRESS.sweep+.04,"fan",0,5.2),
  event(C.share+.50,"linen",-.39,.68),event(C.share+1.95,"linen",.39,.67),event(C.question+.67,"popBadge",.18),
];
