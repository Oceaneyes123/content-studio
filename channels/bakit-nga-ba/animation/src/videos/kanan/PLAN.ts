import type { ActorTrackSpec, EpisodePlanData, ShotSpec } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/41-sa-kanan-ang-takbo/words.json" with { type: "json" };

export const FPS = 30;
export const FRAMES = timing.frames;
export const durationSec = FRAMES / FPS;
const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const tokens = timing.words.map(w => normalize(w.word));
export function at(phrase: string) {
  const needle = phrase.split(" ").map(normalize);
  const i = tokens.findIndex((_, j) => needle.every((w, k) => tokens[j + k] === w));
  if (i < 0) throw new Error(`Missing Kanan speech cue: ${phrase}`);
  return Math.max(0, Math.round(timing.words[i].start * FPS) - 1) / FPS;
}
export const C = {
  corner: at("Tingnan mo ang kotse"), right: at("Nasa kanan ito ngayon"), past: at("Pero ibalik mo"),
  same: at("Pareho ang direksiyon"), position: at("Noon iyon ang tamang"),
  decree: at("Heto kasi ang nangyari"), nationwide: at("Hindi lang ang kantong"), why: at("Bakit sa panahong iyon"),
  military: at("May mga sasakyang militar"), american: at("at sanay sa kanan"), local: at("Sa Pilipinas naman"),
  port: at("May dahilan din sa pantalan"), cheaper: at("inaasahang mas mura"),
  twist: at("Pero hindi lang mga kotse"), animal: at("Kasama sa utos"), return: at("Kaya balikan natin"),
  meeting: at("Salubong ang kotse"), wrong: at("Hindi puwedeng ang kotse"),
  both: at("Kailangang pareho silang"), clear: at("para malinaw kung"),
  payoff: at("Pagkalampas ng karwahe"), swap: at("palitan natin ng modernong"), modern: at("Hindi na kailangang ilipat"),
  inherited: at("Kumaliwa man dito"), loop: at("Kaya bumabalik tayo"),
};
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const opener = v(4.3, 3.6, 6.8), openingTarget = v(0, .65, 0);
const close = v(0, 2.3, 6.5), closeTarget = v(-.4, .7, .4);
const top = v(0, 10.2, 1.9), topTarget = v(0, 0, 0);
type Board = [number, string, string, ShotSpec["archetype"], ReturnType<typeof v>, ReturnType<typeof v>, number, string, ShotSpec["transitionIn"]?];
const board: Board[] = [
  [0, "street", "The familiar corner", "establishingWide", opener, openingTarget, 49, "A modern car approaches on its own right, establishing the lane and travel direction."],
  [C.corner, "street", "Follow this car", "mediumGroup", close, closeTarget, 50, "The camera follows the car between pavement and center line."],
  [C.right, "street", "Its right-hand lane", "birdsEyeOverhead", top, topTarget, 51, "An overhead angle separates the driver's right from screen right."],
  [C.past, "street", "Same corner, earlier rules", "establishingWide", opener, openingTarget, 49, "An older car replaces the modern one, traveling the same direction in the opposite lane.", "whipPanLeft"],
  [C.same, "street", "Same direction, other side", "birdsEyeOverhead", top, topTarget, 51, "Directional arrows retain the direction of travel while the car occupies the old left lane."],
  [C.position, "street", "Correct for its time", "mediumGroup", v(-3.7, 2.8, 7.6), v(.55, .65, .4), 51, "The old car follows the historical rule without meeting opposing traffic."],
  [C.decree, "office", "The presidential order", "twoShot", v(1.7, 2.4, 3.3), v(0, .95, 0), 51, "An official turns toward the order, and a pen begins the physical signing action.", "whipPanRight"],
  [at("nilagdaan ni Pangulong"), "office", "Signed into policy", "macroInsert", v(.5, 2.7, 1.4), v(0, .95, 0), 48, "A moving pen leaves an ink signature beside the seal."],
  [at("ang utos na ilipat"), "office", "A new traffic rule", "reactionMCU", v(-1.3, 1.7, 2.8), v(-.75, .94, 0), 48, "The official acknowledges the change rather than showing another car pass."],
  [C.nationwide, "network", "Beyond one corner", "birdsEyeOverhead", v(0, 7.8, 1.8), v(0, 0, 0), 50, "The street becomes a miniature junction within a Philippine island road network.", "whipZoomOut"],
  [at("Babaguhin ng utos"), "network", "Many roads, one rule", "macroInsert", v(.8, 5.7, 1.1), v(0, 0, 0), 52, "Multiple separated junctions change their traffic flow together."],
  [C.why, "street", "Why then?", "lowAngleHero", v(-3.1, 1.3, 5.6), v(0, .6, 0), 52, "An army vehicle appears behind the familiar civilian car."],
  [C.military, "street", "Shared roads", "mediumGroup", opener, openingTarget, 51, "Military and civilian traffic use the same narrow street."],
  [C.american, "street", "Different driver habits", "birdsEyeOverhead", top, topTarget, 51, "The military vehicle's route indicates its drivers' right-side habit, not a crash."],
  [C.local, "street", "The local left-side rule", "mediumGroup", v(-4.1, 3.3, 8.8), v(.4, .65, .5), 51, "The civilian car's contrasting lane makes the mismatch visible."],
  [C.port, "port", "The import dock", "establishingWide", v(4, 3.2, 6), v(0, 1, 0), 53, "A suspended imported car hangs between a ship and the quay.", "whipPanRight"],
  [C.cheaper, "port", "Lowering the import", "mediumGroup", v(2.6, 2.6, 4.5), v(0, .9, 0), 51, "The car descends onto the dock while the ropes go slack."],
  [at("mula sa Estados Unidos"), "port", "Ready for the same road rule", "macroInsert", v(-2.8, 1.8, 4.5), v(0, .7, 0), 51, "A landed car rests beside cargo, distinguishing an expected cost benefit from a collision story."],
  [C.twist, "office", "Not just engines", "macroInsert", v(.5, 2.7, 1.4), v(0, .95, 0), 48, "The order returns, now with a horse-and-cart pictogram beside the vehicle motif.", "whipPanLeft"],
  [C.animal, "street", "The carriage is included", "mediumGroup", v(-3.4, 3.1, 8), v(.78, .75, 2.8), 53, "A horse-drawn carriage enters the same road, with reins, shafts and turning wheels."],
  [C.return, "street", "Back to our corner", "establishingWide", v(2.6, 8, 13.8), v(0, .5, 0), 53, "The same landmarks establish the car and carriage approaching from opposite ends."],
  [C.meeting, "street", "Opposing directions", "birdsEyeOverhead", top, topTarget, 54, "The road arrows show the two headings without staging an impact."],
  [C.wrong, "street", "If only the car changes", "macroInsert", v(0, 13.6, 2.6), topTarget, 54, "Red projected paths overlap while both vehicles remain safely stopped apart."],
  [C.both, "street", "Both choose their own right", "birdsEyeOverhead", top, topTarget, 54, "The opposing routes separate into their correct lanes before either vehicle advances."],
  [C.clear, "street", "A clear passing path", "twoShot", v(-3.8, 3.8, 6.7), v(0, .65, 0), 54, "Car and carriage pass with a full lane of lateral clearance."],
  [C.payoff, "street", "Then and now", "mediumGroup", close, closeTarget, 50, "The old car match-cuts to a modern one in exactly the same lane."],
  [C.modern, "street", "The lane stays put", "birdsEyeOverhead", top, topTarget, 51, "The modern car follows the same right-side arrow after the carriage leaves."],
  [C.inherited, "street", "The rule we inherited", "establishingWide", opener, openingTarget, 49, "The familiar street returns with modern traffic using the inherited rule."],
  [C.loop, "street", "Back to the question", "establishingWide", v(4.6, 3.9, 7.3), openingTarget, 50, "The camera and car return to their opening positions for the spoken loop.", "matchFollow"],
];
export const SHOTS: ShotSpec[] = board.map(([startSec, setId, name, archetype, camPos, target, fov, visualNewInfo, transitionIn = "cut"], i) => {
  const endSec = board[i + 1]?.[0] ?? durationSec;
  const closing = i === board.length - 1;
  const returning = i === board.length - 2;
  const dx = (i % 2 ? -1 : 1) * (setId === "network" ? .16 : .24);
  const endPos = closing ? opener : returning ? board[i + 1][4] : v(camPos[0] + dx, camPos[1] + .07, camPos[2] - .14);
  const endTarget = closing || returning ? openingTarget : v(target[0] + dx * .22, target[1], target[2]);
  const glide = Math.min(.85, (endSec - startSec) * .3);
  return {id: i + 1, startSec, endSec, setId, name, archetype, transitionIn, lightPreset: "bright_day",
    narrativePurpose: i === 0 ? "hook_mystery" : closing ? "loop_bridge" : startSec >= C.both ? "payoff_reveal" : archetype === "macroInsert" ? "insert_proof" : "setup",
    visualNewInfo, camPos, target, fov, holdStyle: "authored", dofBlur: archetype === "macroInsert" ? 7 : 0,
    pushRate: closing || returning ? 0 : .045, subtitleTopPercent: 80,
    keys: [{sec: startSec, camPos, target, fov}, {sec: closing ? endSec - glide - 1 / FPS : startSec + (endSec - startSec) * .38,
      durSec: glide, camPos: endPos, target: endTarget, fov: closing ? 49 : returning ? 50 : fov - 1, roll: closing || returning ? 0 : dx * .10}],
  };
});
const actors: ActorTrackSpec[] = [
  {character: {id: "osmena", build: "elderStooped", heightM: 1.7, skin: "#bd8b66", hair: "balding", hairColor: "#45404a", accessory: "eyeglasses", top: "barong", topColor: "#eee8d7", pantsColor: "#485163"},
    setId: "office", initialPos: [-.85, 0, -.05], beats: [
      {startSec: C.decree, endSec: at("nilagdaan ni Pangulong"), gesture: "nod", lookAt: [0, .95, .3], mouth: "concentrate"},
      {startSec: at("nilagdaan ni Pangulong"), endSec: at("ang utos na ilipat"), gesture: "idle", lookAt: [0, .95, .3], mouth: "concentrate"},
      {startSec: at("ang utos na ilipat"), endSec: C.nationwide, gesture: "pointForward", lookAt: [-.8, 1.1, 3], mouth: "smile"},
    ]},
  {character: {id: "dockworker", build: "broad", heightM: 1.6, skin: "#bb7c54", hair: "shortCap", hairColor: "#302838", hat: "bandana", hatColor: "#ac5b43", top: "vest", topColor: "#688f8c", pantsColor: "#485a71", accessory: "mustache"},
    setId: "port", initialPos: [1.25, 0, -.25], beats: [
      {startSec: C.port, endSec: C.cheaper, gesture: "beckonWave", lookAt: [0, 1.5, 0]},
      {startSec: C.cheaper + .2, endSec: at("mula sa Estados Unidos"), gesture: "pointForward", lookAt: [0, .7, 0], mouth: "concentrate"},
      {startSec: at("mula sa Estados Unidos"), endSec: C.twist, gesture: "nod", lookAt: [0, .6, 0], mouth: "smile"},
    ]},
];
export const PLAN: EpisodePlanData = {slug: "kanan", durationSec, fps: FPS, shots: SHOTS, actors};
