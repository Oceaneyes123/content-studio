import timing from "../../../../../../productions/bakit-nga-ba/mercury-drug-sa-sm/jesse-stress-revised-ending/timing.json";
import type { EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
const durationSec = FRAMES / FPS;
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const entrance = v(.15, 1.79, 6.83);
const entranceTarget = v(.58, 1.72, -.6);

export const cue = {
  hook: 0, absent: 4.46, whisper: 6.85, stakes: 9.06, question: 13.44,
  legend: 16.90, shoes: 19.36, proposal: snap(23.74), decline: snap(28.58), mallRise: 30.26,
  barred: 33.39, correction: 37.26, letter: 41.26, rent: 44.52, venture: snap(47.48),
  arrival: 51.70, home: 54.03, rival: 58.93, otherMalls: 62.10, contrast: 67.04,
  strategy: snap(69.17), inside: 73.50, outside: 75.47, loop: 77.64,
};

type Shot = {
  at: number;
  set: string;
  name: string;
  target: ReturnType<typeof v>;
  camera: ReturnType<typeof v>;
  archetype: ShotSpec["archetype"];
  fov: number;
  endCamera?: ReturnType<typeof v>;
  endTarget?: ReturnType<typeof v>;
  direction: NonNullable<ShotSpec["direction"]>;
  purpose?: ShotSpec["narrativePurpose"];
  blur?: number;
};

const shots: Shot[] = [
  {at: cue.hook, archetype: "establishingWide", set: "mall", name: "Pull back from the street divide to place Watsons inside and Mercury across the road",
    target: entranceTarget, camera: entrance, fov: 58, endCamera: v(.06, 2.04, 6.97), endTarget: v(.58, 1.82, -.51),
    direction: {move: "pull", coverage: "comparison", travel: [.08, .51]}, purpose: "hook_mystery"},
  {at: cue.absent, archetype: "mediumClose", set: "mall", name: "Track through the entrance toward the occupied Watsons bay",
    target: v(-.65, 1.81, -.61), camera: v(-1.32, 1.86, 3.43), fov: 40, endCamera: v(-1.01, 1.83, 2.92),
    direction: {move: "track", travel: [.05, .56]}},
  {at: cue.whisper, archetype: "twoShot", set: "mall", name: "Follow the shopper’s glance to the friend’s skeptical reaction",
    target: v(.28, 1.37, 1.03), camera: v(.12, 1.55, 3.67), fov: 44,
    endCamera: v(.39, 1.52, 3.63), endTarget: v(.38, 1.38, 1.03),
    direction: {move: "track", travel: [.27, .72], focus: {from: v(.03, 1.5, .94), to: v(.66, 1.5, .88), during: [.28, .64]}}, blur: 4},
  {at: cue.stakes, archetype: "birdsEyeOverhead", set: "model", name: "Crane up as model mall properties multiply down the block",
    target: v(-.35, 1.33, -.1), camera: v(.63, 2.01, 2.47), fov: 56, endTarget: v(.03, 1.30, -.07), endCamera: v(.40, 2.62, 2.84),
    direction: {move: "crane", travel: [.03, .62]}},
  {at: cue.question, archetype: "mediumGroup", set: "mall", name: "Trace the street separating the two pharmacies",
    target: v(.40, 1.56, -.28), camera: v(.71, 1.87, 5.28), fov: 51, endTarget: v(.49, 1.79, -.34), endCamera: v(.46, 2.07, 5.47),
    direction: {move: "track", travel: [.06, .63]}},
  {at: cue.legend, archetype: "establishingWide", set: "street", name: "Find the street seller’s table next to the period drugstore",
    target: v(.02, 1.37, -.49), camera: v(-.85, 1.77, 4.26), fov: 48, endCamera: v(-1.12, 1.72, 4.02),
    direction: {move: "track", coverage: "discovery", travel: [.05, .75]}, purpose: "setup"},
  {at: cue.shoes, archetype: "macroInsert", set: "street", name: "Follow the shoe display up to the seller watching the shopkeeper",
    target: v(-.75, 1.03, .25), camera: v(-1.04, 1.45, 2.16), fov: 40, endTarget: v(-.71, 1.36, .02), endCamera: v(-.95, 1.54, 2.34),
    direction: {move: "crane", travel: [.40, .75], focus: {from: v(-.82, 1.03, .27), to: v(-.72, 1.5, -.25), during: [.38, .70]}}, blur: 4},
  {at: cue.proposal, archetype: "twoShot", set: "street", name: "Follow the seller’s pointing gesture toward the vacant curb",
    target: v(-.14, 1.39, -.12), camera: v(.34, 1.82, 3.70), fov: 49, endTarget: v(-.16, 1.13, -.19), endCamera: v(.14, 1.62, 3.61),
    direction: {move: "arc", bend: v(0, .08, .10), travel: [.13, .42]}},
  {at: cue.decline, archetype: "reactionMCU", set: "street", name: "The shopkeeper turns down the request with a small head shake",
    target: v(.54, 1.36, -.66), camera: v(1.08, 1.61, 1.91), fov: 34, endCamera: v(1.00, 1.60, 1.77),
    direction: {move: "push", coverage: "reaction", travel: [.13, .61], focusOn: {actor: "shopkeeper"}}, blur: 4},
  {at: cue.mallRise, archetype: "mediumClose", set: "model", name: "Tilt up from the original bay as larger mall blocks rise behind it",
    target: v(-.29, 1.29, -.08), camera: v(-.57, 1.78, 2.52), fov: 42, endTarget: v(.0, 1.54, -.16), endCamera: v(-.32, 2.01, 2.69),
    direction: {move: "crane", travel: [.07, .73]}},
  {at: cue.barred, archetype: "macroInsert", set: "model", name: "A striped arm drops across Mercury’s path in the rumor reenactment",
    target: v(.49, 1.29, .23), camera: v(.82, 1.77, 2.26), fov: 39, endTarget: v(.50, 1.22, .46), endCamera: v(.70, 1.64, 2.08),
    direction: {move: "track", travel: [.03, .30]}},
  {at: cue.correction, archetype: "mediumGroup", set: "office", name: "An official statement takes over from the rumor",
    target: v(-.35, 1.31, -.15), camera: v(.12, 1.92, 2.58), fov: 44, endTarget: v(-.32, 1.15, .02), endCamera: v(.12, 2.02, 2.40),
    direction: {move: "push", travel: [.35, .79]}, purpose: "payoff_reveal"},
  {at: cue.letter, archetype: "macroInsert", set: "office", name: "Hold on the letter as the 2002 statement is cited",
    target: v(-.41, 1.02, .13), camera: v(-.77, 1.57, 1.22), fov: 37,
    direction: {move: "hold"}},
  {at: cue.rent, archetype: "birdsEyeOverhead", set: "office", name: "Two stacks of different heights approach the unsigned lease, then back away",
    target: v(.13, 1.07, .16), camera: v(.15, 2.23, 1.46), fov: 48,
    direction: {move: "hold"}, blur: 0},
  {at: cue.venture, archetype: "macroInsert", set: "office", name: "Track partners’ blue and teal documents as they meet and stay together",
    target: v(.02, 1.04, -.09), camera: v(-.63, 1.64, 1.67), fov: 43, endTarget: v(.01, 1.03, .09), endCamera: v(-.40, 1.64, 1.52),
    direction: {move: "push", travel: [.37, .80]}},
  {at: cue.arrival, archetype: "mediumClose", set: "model", name: "Follow Watsons as it slots into the model mall",
    target: v(-.46, 1.26, .38), camera: v(-.31, 1.85, 2.22), fov: 40, endTarget: v(-.46, 1.34, .04), endCamera: v(-.43, 1.89, 1.89),
    direction: {move: "track", travel: [.15, .71]}},
  {at: cue.home, archetype: "establishingWide", set: "house", name: "Establish the blue house with Watsons already on its doorstep",
    target: v(-.38, 1.37, -.26), camera: v(-.55, 1.73, 2.94), fov: 43, endCamera: v(-.37, 1.85, 3.15), endTarget: v(-.18, 1.39, -.15),
    direction: {move: "pull", travel: [.09, .53]}},
  {at: cue.rival, archetype: "macroInsert", set: "house", name: "Stay on the occupied doorstep as Mercury rolls up and stops short",
    target: v(.37, 1.27, .28), camera: v(.70, 1.51, 2.23), fov: 65, endTarget: v(.29, 1.23, .26), endCamera: v(.58, 1.47, 2.16),
    direction: {move: "track", travel: [.02, .45]}},
  {at: cue.otherMalls, archetype: "establishingWide", set: "other", name: "Reveal Mercury on the inside of a different mall entrance",
    target: v(-.47, 1.67, -1), camera: v(.37, 2.00, 4.00), fov: 47, endCamera: v(-.25, 1.89, 3.56),
    direction: {move: "arc", bend: v(0, .10, .10), travel: [.09, .58]}},
  {at: cue.contrast, archetype: "mediumClose", set: "mall", name: "Match the storefront composition on Watsons inside SM",
    target: v(-.76, 1.80, -.62), camera: v(-.32, 1.79, 2.97), fov: 40,
    direction: {move: "hold"}},
  {at: cue.strategy, archetype: "birdsEyeOverhead", set: "model", name: "One pharmacy stays in the mall while the other takes the curb across the road",
    target: v(.03, 1.29, .16), camera: v(.19, 2.41, 2.76), fov: 55, endTarget: v(.07, 1.26, .34), endCamera: v(.26, 2.77, 2.83),
    direction: {move: "crane", travel: [.12, .68]}, purpose: "payoff_reveal", blur: 0},
  {at: cue.inside, archetype: "mediumClose", set: "mall", name: "Hold Watsons under the mall canopy for the inside half of the answer",
    target: v(-.76, 1.98, -.89), camera: v(-1.21, 1.90, 3.14), fov: 34,
    direction: {move: "hold"}},
  {at: cue.outside, archetype: "macroInsert", set: "mall", name: "Match-cut across the street to Mercury’s red fascia",
    target: v(1.53, 1.79, .42), camera: v(1.40, 1.83, 3.85), fov: 43, endCamera: v(1.25, 1.81, 3.66),
    direction: {move: "push", travel: [.16, .65]}},
  {at: cue.loop, archetype: "establishingWide", set: "mall", name: "Settle precisely into the opening view for the unfinished question",
    target: v(.58, 1.80, -.51), camera: v(.09, 1.96, 6.61), fov: 58, endTarget: entranceTarget, endCamera: entrance,
    direction: {move: "pull", coverage: "comparison", travel: [0, .88]}, purpose: "loop_bridge"},
];

const plannedShots: ShotSpec[] = shots.map((shot, i) => ({
  id: i + 1, name: shot.name, visualNewInfo: shot.name, setId: shot.set,
  startSec: snap(shot.at), endSec: shots[i + 1] ? snap(shots[i + 1].at) : durationSec,
  target: shot.target, targetEnd: shot.endTarget, camPos: shot.camera, camPosEnd: shot.endCamera,
  archetype: shot.archetype, narrativePurpose: shot.purpose ?? "insert_proof",
  fov: shot.fov, fovEnd: shot.fov, holdStyle: "authored", transitionIn: "cut",
  lightPreset: shot.set === "office" ? "window_day" : shot.set === "street" ? "overcast_tension" : "bright_day",
  dofBlur: shot.blur ?? 2, direction: shot.direction,
}));

const character = {
  id: "shopper", build: "lean", heightM: 1.66, hair: "sidePart", hairColor: "#342841",
  skin: "#bc815e", top: "apron", topColor: "#435da3", accentColor: "#efc06d", pantsColor: "#4a435b",
} as const;
export const PLAN: EpisodePlanData = {
  slug: "mercury-sm", fps: FPS, durationSec, shots: plannedShots,
  actors: [
    {character, setId: "mall", initialPos: v(-.03, 0, .94), initialYaw: .15, beats: [
      {startSec: cue.whisper, endSec: cue.stakes, gesture: "idle", lookAt: v(.66, 1.44, 1.28),
        body: "inspect", reaction: {emotion: "suspicion", delay: .08}},
    ]},
    {character: {...character, id: "friend", hair: "braids", skin: "#ac694e", topColor: "#ec926e", pantsColor: "#466f68"},
      setId: "mall", initialPos: v(.66, 0, .88), initialYaw: -.18, beats: [
        {startSec: cue.whisper, endSec: cue.stakes, gesture: "idle", lookAt: v(-.03, 1.51, 1.33),
          body: "listen", reaction: {emotion: "disbelief", delay: .58, settleTo: "confusion"}},
      ]},
    {character: {...character, id: "seller", topColor: "#90704e", accentColor: "#d7b87b"},
      setId: "street", initialPos: v(-.72, 0, -.25), beats: [
        {startSec: cue.shoes, endSec: 21.6, gesture: "idle", lookAt: v(-.82, 1.04, .27),
          body: "inspect", reaction: {emotion: "concentration"}},
        {startSec: 21.6, endSec: cue.proposal, gesture: "idle", lookAt: v(.58, 1.46, -.40),
          reaction: {emotion: "curiosity", delay: .15}},
        {startSec: cue.proposal, endSec: cue.decline, gesture: "pointForward", actionSec: 1.35, lookAt: v(.27, 1.05, .43),
          reaction: {emotion: "curiosity", settleTo: "confusion", settleAfter: 2.5}},
      ]},
    {character: {...character, id: "shopkeeper", skin: "#c88d65", accessory: "eyeglasses", topColor: "#664952", accentColor: "#efd69e"},
      setId: "street", initialPos: v(.54, 0, -.68), initialYaw: -.20, beats: [
        {startSec: cue.proposal, endSec: cue.decline, gesture: "idle", lookAt: v(-.65, 1.37, -.02), body: "listen"},
        {startSec: cue.decline, endSec: cue.mallRise, gesture: "shakeHead", actionSec: .98, lookAt: v(-.22, 1.45, .28),
          body: "hesitate", reaction: {emotion: "suspicion", delay: .10}},
      ]},
    {character: {...character, id: "representative", topColor: "#467c92", hair: "braids", accessory: "eyeglasses"},
      setId: "office", initialPos: v(-.57, 0, -.67), beats: [
        {startSec: cue.correction, endSec: cue.letter, gesture: "pointForward", actionSec: .90,
          lookAt: v(-.41, 1.04, .09), body: "inspect", reaction: {emotion: "concentration"}},
      ]},
  ],
};
