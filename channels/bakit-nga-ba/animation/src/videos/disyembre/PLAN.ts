import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/40-nawalang-disyembre-31/words.json" with { type: "json" };

export const FPS = 30;
export const FRAMES = timing.frames;
const durationSec = FRAMES / FPS;
export const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const normalize = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const words = timing.words.map(({word}) => normalize(word));
function at(phrase: string) {
  const tokens = phrase.split(" ").map(normalize);
  const i = words.findIndex((_, j) => tokens.every((token, k) => words[j + k] === token));
  if (i < 0) throw new Error(`Missing Disyembre timing: ${phrase}`);
  return snap(Math.max(0, timing.words[i].start - 1 / FPS));
}

export const C = {
  horn: at("Isipin mong handa"), tear: at("pinunit mo ang pahina"), jan: at("Enero uno na"),
  route: at("Noong panahon ng mga galyon"), crossing: at("sa pagitan ng Acapulco"), america: at("Nakasunod ang bilang"), asia: at("isang araw na nauuna"),
  dock: at("Isipin ang dalawang bangkang"), tuesday: at("Martes ang ilalagay"), wednesday: at("Miyerkules na Pareho"),
  compare: at("pero magkaiba ang petsa"), cargo: at("Habang lumalawak ang kalakalan"),
  decree: at("Ang solusyon ni Gobernador-Heneral"), night: at("Pagkatapos ng Lunes"),
  missing: at("hindi na Martes"), reveal: at("Miyerkules na agad"), clock: at("Tuloy ang ikot ng orasan"), harborPay: at("ang petsa lang ang lumaktaw"),
  hornPay: at("Kaya ihanda mo na ang torotot"), recap: at("Ang nawala lang"),
  finalTear: at("Pagkapunit mo sa Disyembre"), loop: at("Kaya bumabalik tayo"),
};

const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
export const POS = {
  kid: v(-0.49, 0, 0.36), local: v(-0.48, 0, 0.35), visitor: v(0.48, 0, 0.35),
  calendar: v(0.01, 0.77, 0.16), clock: v(-0.5, 2.15, -0.75),
};
const home = "home", ocean = "ocean", voyage = "voyage", harbor = "harbor";
const day = "bright_day", night = "moonlit_night", dawn = "golden_hour";
const insert = "macroInsert", wide = "establishingWide", reaction = "reactionMCU", pair = "twoShot";
const opener = v(-0.18, 1.42, 2.62), openingTarget = v(-0.23, 0.81, 0.10);
const map = v(0, 1.15, -0.53), ledger = v(0, 0.86, -0.567), decree = v(3.8, 1.05, -0.4);
export const voyageX = [4.2, 0.6, -4.2] as const;
const following = (x: number, distance: number) => v(x - distance * 0.32, distance * 0.40, distance);
const shipTarget = (x: number) => v(x - 0.04, 0.49, 0);

type Beat = [number, string, string, ShotSpec["archetype"], ReturnType<typeof v>, ReturnType<typeof v>, number, string, ShotSpec["lightPreset"]?, ShotSpec["transitionIn"]?];
const board: Beat[] = [
  [0, home, "The last page", pair, opener, openingTarget, 47, "An eager kid stands beside a December 30 calendar, ready to flip it."],
  [C.horn, home, "Ready to celebrate", reaction, v(-0.76, 1.31, 2.47), v(-0.46, 0.99, 0.25), 48, "A bright paper party horn is already in their hand."],
  [at("Disyembre trenta pa lang"), home, "One day left", insert, v(0.21, 1.05, 1.60), POS.calendar, 46, "The old calendar page still shows December 30."],
  [C.tear, home, "Paper tear", pair, opener, openingTarget, 47, "The child's own hand pulls the corner and curls away the old page."],
  [C.jan, home, "Already January", pair, v(0.06, 1.47, 3.05), openingTarget, 49, "January is already on the wall; the kid freezes mid-celebration."],
  [C.route, voyage, "Leaving Acapulco", wide, following(voyageX[0], 3.6), shipTarget(voyageX[0]), 49, "The camera sails alongside the galleon as the Acapulco shore recedes.", day, "whipZoomOut"],
  [C.crossing, voyage, "Westbound to Manila", "portalFlyThrough", following(voyageX[1], 2.97), shipTarget(voyageX[1]), 48, "The camera follows the same galleon across open water and into Manila Bay."],
  [C.america, ocean, "Same calendar", "mediumGroup", v(0, 1.28, 5.10), map, 57, "Synchronized date tokens connect the two ports."],
  [C.asia, ocean, "One day ahead", insert, v(-1.28, 1.90, 1.88), v(-0.73, 1.23, -0.5), 51, "A third token near Manila shows the next day already arrived."],
  [C.dock, harbor, "One pier", wide, v(0, 2.55, 7.2), v(0, 0.91, -0.65), 54, "Two boats converge at the same wharf.", day, "whipPanRight"],
  [C.tuesday, harbor, "The Manila ledger", insert, v(-0.92, 1.99, 0.64), v(-0.38, 1.0, -0.4), 45, "One sailor records Tuesday.", day],
  [at("Para naman sa mandaragat"), harbor, "The visiting sailor", reaction, v(1.50, 1.69, 2.61), v(0.48, 1.21, 0.35), 45, "The visiting sailor checks the other entry and shakes his head."],
  [C.wednesday, harbor, "The second ledger", insert, v(0.98, 1.98, 0.71), v(0.37, 1.0, -0.4), 48, "The other sailor writes Wednesday for that same landing."],
  [C.compare, harbor, "Both records", "birdsEyeOverhead", v(0, 3.35, 1.10), ledger, 54, "Both ledgers refer to the same landing, but the dates disagree."],
  [C.cargo, harbor, "Trade keeps moving", wide, v(-2.25, 2.95, 4.45), v(0, 0.79, -0.70), 49, "Matching boat colors carry through to bundles moved between the two crews."],
  [C.decree, harbor, "A signed order", insert, v(3.8, 2.48, 0.54), decree, 57, "The full signature identifies who signed the order.", day, "whipPanLeft"],
  [at("At sa dulo mismo"), home, "The last Monday", wide, v(-0.24, 1.95, 2.79), v(0, 1.42, -0.68), 52, "Evening settles on the still-intact December page.", night],
  [C.night, home, "Midnight approaching", insert, v(-0.95, 2.34, 0.52), POS.clock, 43, "Clock hands continue past midnight without stopping.", night],
  [C.missing, home, "Where Tuesday should be", "overTheShoulder", v(0.30, 1.20, 2.06), v(0.25, 0.77, 0.16), 53, "December 31 appears only as the missing calendar slot.", night],
  [C.reveal, home, "Wednesday sunrise", pair, v(-0.11, 1.45, 2.32), v(0.14, 0.84, 0.12), 52, "Sunrise finds January 1 already in the calendar.", dawn],
  [C.clock, home, "The clock never stopped", insert, v(-0.75, 2.48, 0.66), POS.clock, 44, "The clock keeps moving into the new morning.", dawn],
  [C.harborPay, harbor, "The same date", "birdsEyeOverhead", v(0.04, 3.35, 1.10), ledger, 54, "Both crews now date their records January 1.", day, "whipZoomIn"],
  [C.hornPay, home, "Time for the torotot", reaction, v(-0.78, 1.32, 2.60), v(-0.43, 1.05, 0.25), 47, "The held horn returns and finally gets used."],
  [C.recap, home, "Only the page went missing", "overTheShoulder", v(0.41, 1.20, 1.87), v(0.25, 0.77, 0.16), 55, "The missing date is distinguished from the night that really passed."],
  [C.finalTear, home, "A real New Year", pair, opener, openingTarget, 47, "The child tears off the page again and breaks into a grin."],
  [C.loop, home, "Back to the first page", "mediumGroup", v(0.35, 1.78, 3.92), v(-0.12, 1.17, -0.38), 48, "The camera returns to the opening reach toward December 30."],
];

export const SHOTS: ShotSpec[] = board.map(([startSec, setId, name, archetype, camPos, target, fov, visualNewInfo, lightPreset = day, transitionIn = "cut"], i) => {
  const endSec = board[i + 1]?.[0] ?? durationSec;
  if (setId === voyage) {
    const arriving = startSec === C.crossing;
    const x = voyageX[arriving ? 2 : 1];
    return {id: i + 1, startSec, endSec, setId, name, archetype, transitionIn, lightPreset, visualNewInfo,
      camPos, target, fov, holdStyle: "authored", dofBlur: 0, narrativePurpose: "setup",
      camPosEnd: following(x, arriving ? 3.2 : 2.8), targetEnd: shipTarget(x)};
  }
  const closing = i === board.length - 1;
  const delta = (i % 2 ? -1 : 1) * (archetype === insert ? 0.10 : 0.25);
  const moved = v(camPos[0] + delta, camPos[1] + 0.04, camPos[2] - 0.12);
  const endCam = closing ? opener : moved;
  const endTarget = closing ? openingTarget : v(target[0] + delta * 0.2, target[1], target[2]);
  return {
    id: i + 1, startSec, endSec, setId, name, archetype, transitionIn, lightPreset, visualNewInfo,
    camPos, target, fov, holdStyle: "authored", pushRate: closing ? 0 : 0.045,
    dofBlur: archetype === wide ? 0 : 3,
    narrativePurpose: i === 0 ? "hook_mystery" : closing ? "loop_bridge" : startSec >= C.reveal ? "payoff_reveal" : archetype === insert ? "insert_proof" : "setup",
    keys: [{sec: startSec, camPos, target, fov}, {
      sec: closing ? endSec - 1 / FPS : startSec + (endSec - startSec) * 0.62,
      durSec: Math.min(0.9, (endSec - startSec) * 0.6), camPos: endCam, target: endTarget,
      fov: closing ? 47 : fov - 1, roll: closing ? 0 : delta * 0.14,
    }],
  };
});

const child: CharacterIdentity = {id: "calendar-kid", build: "child", heightM: 1.38, skin: "#d99a71", hair: "spiky", hairColor: "#36263d", top: "striped", topColor: "#e47749", accentColor: "#fae2a6", pantsColor: "#3a5575"};
const sailor: CharacterIdentity = {id: "manila-sailor", build: "lean", heightM: 1.59, skin: "#bc7c51", hair: "sidePart", hairColor: "#382534", hat: "salakot", hatColor: "#d6aa68", top: "barong", topColor: "#f0dec2", pantsColor: "#48596d"};
const visitor: CharacterIdentity = {id: "visiting-sailor", build: "broad", heightM: 1.66, skin: "#ce9464", hair: "shortCap", hairColor: "#342931", hat: "bandana", hatColor: "#315a87", top: "vest", topColor: "#508c83", pantsColor: "#514a70", accessory: "mustache"};
const beat = (startSec: number, endSec: number, gesture: ActionBeat["gesture"], extra: Partial<ActionBeat> = {}): ActionBeat => ({startSec, endSec, gesture, ...extra});
const ready = {heldPropRight: "disyembre-horn", mouth: "smile", lookAt: v(0.14, 0.77, 0.62)} as const;
const pulling = {...ready, rightHandSocket: "calendar-tear", heldPropRight: "none", heldPropLeft: "disyembre-horn", lookAt: v(0.10, 0.74, 1.1)} as const;
const actors: ActorTrackSpec[] = [
  {character: child, setId: home, initialPos: POS.kid, beats: [
    beat(0, C.horn, "pointUp", ready),
    beat(C.horn, C.tear - 0.28, "nod", {...ready, lookAt: v(-0.36, 1.2, 2.4)}),
    beat(C.tear - 0.28, C.tear + 0.60, "idle", pulling),
    beat(C.tear + 0.60, C.jan, "idle", ready),
    beat(C.jan, C.route, "shakeHead", {...ready, mouth: "aweO", eye: "wide", brow: "raised"}),
    beat(C.hornPay, C.hornPay + 0.65, "idle", {heldPropRight: "disyembre-horn", rightArmTarget: {wristX: 0.14, wristY: -0.24, handPose: "grip", heldProp: "disyembre-horn"}, mouth: "aweO"}),
    beat(C.hornPay + 0.65, C.finalTear, "excitedHop", {...ready, eye: "happyArc", lookAt: v(-0.18, 1.4, 1.9)}),
    beat(C.finalTear, C.finalTear + 0.72, "idle", pulling),
    beat(C.finalTear + 0.72, C.loop, "nod", ready),
    beat(C.loop, durationSec, "pointUp", ready),
  ]},
  {character: sailor, setId: harbor, initialPos: POS.local, beats: [
    beat(C.dock, C.tuesday, "beckonWave", {lookAt: v(-1.2, 1, -0.4)}),
    beat(C.tuesday, C.wednesday, "pointForward", {lookAt: v(-0.38, 1, -0.4), mouth: "concentrate"}),
    beat(C.compare, C.cargo, "shakeHead", {lookAt: POS.visitor, brow: "skeptical"}),
    beat(C.cargo, C.decree, "handOffProp", {lookAt: v(0.3, 1.15, 0.5)}),
    beat(C.harborPay, C.hornPay, "nod", {lookAt: POS.visitor, eye: "happyArc", mouth: "smile"}),
  ]},
  {character: visitor, setId: harbor, initialPos: POS.visitor, beats: [
    beat(C.dock + 0.5, C.tuesday, "nod", {lookAt: POS.local}),
    beat(at("Para naman sa mandaragat"), C.wednesday, "shakeHead", {lookAt: v(0.21, 1.1, 2.35), brow: "furrowed"}),
    beat(C.wednesday, C.compare, "pointForward", {lookAt: v(0.37, 1, -0.4), mouth: "concentrate"}),
    beat(C.cargo + 0.4, C.decree, "handOffProp", {lookAt: v(-0.3, 1.12, 0.5)}),
    beat(C.harborPay + 0.45, C.hornPay, "nod", {lookAt: POS.local, mouth: "grinTeeth"}),
  ]},
];

export const PLAN: EpisodePlanData = {slug: "disyembre", durationSec, fps: FPS, shots: SHOTS, actors};
