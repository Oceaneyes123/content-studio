import type {EpisodePlanData, LightPresetName, ShotArchetype, ShotSpec, TransitionIn} from "../../engine";
import {plan as opening} from "./PLAN";

type V = [number, number, number];
type Track = EpisodePlanData["actors"][number];

interface ShotDef {
  setId: string;
  name: string;
  camPos: V;
  camPosEnd: V;
  target: V;
  targetEnd?: V;
  fov?: number;
  archetype?: ShotArchetype;
  transitionIn?: TransitionIn;
  lightPreset?: LightPresetName;
}

const coverage: ShotDef[] = [
  {setId: "modern-counter", name: "The waiting number lands over the empty tray", camPos: [0, 0, 0], camPosEnd: [0, 0, 0], target: [0, 0, 0]},
  {setId: "lunch", name: "A different bag leaves the pickup shelf", camPos: [1.55, 1.78, 3.85], camPosEnd: [1.18, 1.65, 3.35], target: [0.68, 1.18, -0.10], fov: 44, archetype: "mediumGroup", lightPreset: "window_day"},
  {setId: "dining", name: "The chit is clipped before cooking starts", camPos: [1.45, 1.62, 0.45], camPosEnd: [1.05, 1.54, 0.25], target: [-0.32, 1.16, -0.72], fov: 44, archetype: "mediumClose", lightPreset: "moody_interior"},
  {setId: "dining", name: "One cook works while the dining clock advances", camPos: [-0.95, 1.28, 2.38], camPosEnd: [-0.62, 1.36, 2.08], target: [-0.30, 1.36, -0.60], fov: 46, archetype: "establishingWide", lightPreset: "moody_interior"},
  {setId: "lunch", name: "The burger crosses the pass without chicken", camPos: [0.35, 1.52, 1.38], camPosEnd: [0.48, 1.48, 1.16], target: [0.76, 1.14, -0.12], fov: 40, archetype: "macroInsert", lightPreset: "window_day"},
  {setId: "lunch", name: "The glass entrance swings open onto the lunch queue", camPos: [-3.85, 1.72, 1.25], camPosEnd: [-2.75, 1.68, 1.15], target: [-1.15, 1.28, 0.25], fov: 50, archetype: "establishingWide", transitionIn: "whipPanRight", lightPreset: "window_day"},
  {setId: "lunch", name: "A departing diner carries a tray past the line", camPos: [-0.15, 1.56, 2.95], camPosEnd: [-1.55, 1.56, 2.75], target: [-0.95, 1.24, 1.15], fov: 46, archetype: "mediumGroup", lightPreset: "window_day"},
  {setId: "lunch", name: "The freed spot at the register fills", camPos: [-1.25, 3.05, 2.25], camPosEnd: [-1.12, 2.72, 1.98], target: [-0.95, 1.05, 0.45], fov: 42, archetype: "birdsEyeOverhead", lightPreset: "window_day"},
  {setId: "lunch", name: "Over the cashier shoulder as card 42 is issued", camPos: [-1.45, 1.76, -1.62], camPosEnd: [-1.32, 1.70, -1.42], target: [-0.95, 1.26, 0.35], fov: 44, archetype: "overTheShoulder", lightPreset: "window_day"},
  {setId: "lunch", name: "Waiting customers hold numbered cards facing the shelf", camPos: [2.65, 1.58, 2.45], camPosEnd: [2.32, 1.52, 2.12], target: [1.32, 1.22, 0.85], fov: 46, archetype: "mediumGroup", lightPreset: "window_day"},
  {setId: "lunch", name: "The pickup shelf clears for another customer", camPos: [1.58, 1.34, 1.68], camPosEnd: [1.20, 1.24, 1.34], target: [1.18, 1.14, 0.96], fov: 40, archetype: "macroInsert", lightPreset: "window_day"},
  {setId: "speedee", name: "Pull back to reveal the 1948 walk-up burger stand", camPos: [0.45, 1.52, 1.85], camPosEnd: [0.15, 2.02, 4.45], target: [0.0, 1.48, -0.25], fov: 48, archetype: "establishingWide", transitionIn: "whipZoomIn", lightPreset: "golden_hour"},
  {setId: "speedee", name: "The McDonald brothers slide the wrapper rack beside the window", camPos: [-2.05, 1.82, -1.62], camPosEnd: [-1.68, 1.76, -1.42], target: [0.12, 1.22, -0.20], fov: 46, archetype: "mediumGroup", lightPreset: "golden_hour"},
  {setId: "speedee", name: "Lateral sweep follows griddle, assembly and wrapping at once", camPos: [-1.45, 1.56, 1.92], camPosEnd: [0.72, 1.56, 1.92], target: [-0.55, 1.18, -0.35], targetEnd: [0.45, 1.18, -0.35], fov: 44, archetype: "mediumGroup", lightPreset: "golden_hour"},
  {setId: "speedee", name: "Overhead view of prepared buns and patties repeating in rhythm", camPos: [-0.55, 2.48, 1.05], camPosEnd: [-0.25, 2.32, 0.95], target: [-0.35, 1.06, -0.24], fov: 42, archetype: "birdsEyeOverhead", lightPreset: "golden_hour"},
  {setId: "speedee", name: "Close side angle on the pre-wrapped burger waiting in the rack", camPos: [1.42, 1.55, 0.95], camPosEnd: [1.28, 1.46, 0.85], target: [0.55, 1.12, -0.20], fov: 38, archetype: "macroInsert", lightPreset: "golden_hour"},
  {setId: "speedee", name: "Exterior profile trade at the walk-up window", camPos: [2.15, 1.60, 1.75], camPosEnd: [1.85, 1.56, 1.62], target: [0.88, 1.24, 0.15], fov: 44, archetype: "twoShot", lightPreset: "golden_hour"},
  {setId: "rush", name: "Tilt from three clipped tickets down to the fryer basket", camPos: [0.15, 2.15, 1.75], camPosEnd: [0.45, 1.65, 1.55], target: [-0.25, 1.78, -0.65], targetEnd: [0.65, 1.18, -0.15], fov: 44, archetype: "macroInsert", lightPreset: "bright_day"},
  {setId: "rush", name: "Side sweep across rice, spaghetti and waiting chicken plates", camPos: [-1.85, 1.66, 1.65], camPosEnd: [-1.15, 1.60, 1.55], target: [-0.55, 1.15, -0.08], fov: 44, archetype: "mediumGroup", lightPreset: "bright_day"},
  {setId: "rush", name: "Wide bottleneck with drive-thru car, fryer lift and rider pickup", camPos: [2.25, 2.28, 3.35], camPosEnd: [1.85, 2.12, 2.95], target: [0.75, 1.24, -0.30], fov: 48, archetype: "establishingWide", lightPreset: "bright_day"},
  {setId: "dining", name: "Return to the quiet dining room as one plate finishes", camPos: [1.05, 1.52, 2.35], camPosEnd: [0.75, 1.38, 1.95], target: [0.22, 1.05, 0.65], fov: 44, archetype: "mediumGroup", lightPreset: "moody_interior"},
  {setId: "lunch", name: "The meal is collected while the next order comes in", camPos: [1.55, 1.78, 3.95], camPosEnd: [1.32, 1.70, 3.52], target: [0.92, 1.16, 0.25], fov: 46, archetype: "mediumGroup", lightPreset: "window_day"},
  {setId: "modern-counter", name: "The next number slides into the opening", camPos: [0, 0, 0], camPosEnd: [0, 0, 0], target: [0, 0, 0]},
];

const diner = opening.actors[1].character;
const clerk = opening.actors[0].character;
const cook = {...clerk, hair: "none", hat: "bandana", topColor: "#f6e4c2", hatColor: "#f6e4c2", accentColor: "#817065"} as const;
const partner = {...cook, build: "average", hair: "sidePart", hat: "none", topColor: "#679393", accessory: "eyeglasses"} as const;

export function makePlan(starts: number[], durationSec: number): EpisodePlanData {
  const home = opening.shots[0];
  const shots: ShotSpec[] = coverage.map((s, i) => {
    const startSec = starts[i];
    const endSec = starts[i + 1] ?? durationSec;
    if (i === 0) return {...home, endSec};
    if (i === coverage.length - 1) {
      return {...home, id: i + 1, name: s.name, visualNewInfo: s.name, startSec, endSec, keys: [], narrativePurpose: "loop_bridge"};
    }
    const targetEnd = s.targetEnd ?? s.target;
    return {
      id: i + 1,
      name: s.name,
      visualNewInfo: s.name,
      setId: s.setId,
      startSec,
      endSec,
      camPos: s.camPos,
      camPosEnd: s.camPosEnd,
      target: s.target,
      targetEnd,
      fov: s.fov ?? 45,
      archetype: s.archetype ?? "mediumGroup",
      transitionIn: s.transitionIn ?? "cut",
      lightPreset: s.lightPreset ?? "bright_day",
      holdStyle: "authored",
      narrativePurpose: i === 12 ? "payoff_reveal" : "insert_proof",
      keys: [
        {sec: startSec, camPos: s.camPos, target: s.target, fov: s.fov ?? 45},
        {sec: startSec + 0.04, durSec: Math.max(0.1, (endSec - startSec) * 0.65), camPos: s.camPosEnd, target: targetEnd, fov: s.fov ?? 45},
      ],
    };
  });

  function worker(setId: string, id: string, person: Track["character"], pos: V, grip?: string, look?: V): Track {
    return {
      setId,
      character: {...person, id},
      initialPos: pos,
      performance: true,
      fitSockets: true,
      beats: shots
        .filter((s) => s.setId === setId)
        .map((s) => ({
          startSec: s.startSec,
          endSec: s.endSec,
          gesture: "idle",
          rightHandSocket: grip,
          mouth: "neutral",
          lookAt: look ?? grip ?? [pos[0] + 0.15, 1.11, pos[2] + 0.55],
        })),
    };
  }

  function pickup(setId: string, id: string, shotIndex: number, start: V, counter: V, grip: string, look: V): Track {
    const shot = shots[shotIndex];
    const contact = shot.startSec + (shot.endSec - shot.startSec) * 0.43;
    return {
      setId,
      character: {...diner, id},
      initialPos: start,
      performance: true,
      fitSockets: true,
      waypoints: [{sec: shot.startSec, pos: start}, {sec: contact, pos: counter}],
      beats: [
        {startSec: 0, endSec: contact, gesture: "idle", lookAt: look},
        {startSec: contact, endSec: shot.endSec, gesture: "idle", lookAt: grip, rightHandSocket: grip},
        {startSec: shot.endSec, endSec: durationSec, gesture: "idle", lookAt: look},
      ],
    };
  }

  const queue = [0, 1, 2].map((i): Track => {
    const start: V = [-0.95, 0, 0.52 + i * 0.58];
    const step: V = [-0.95, 0, 0.38 + i * 0.55];
    const person = {...diner, id: `queue-${i}`, topColor: ["#20877c", "#ce664c", "#4d648b"][i], heightM: [1.77, 1.57, 1.86][i]};
    return {
      setId: "lunch",
      character: person,
      initialPos: start,
      performance: true,
      fitSockets: true,
      waypoints: [
        {sec: shots[7].startSec, pos: start},
        {sec: shots[7].endSec - 0.18, pos: step},
      ],
      beats: shots
        .filter((s) => s.setId === "lunch")
        .map((s) => ({
          startSec: s.startSec,
          endSec: s.endSec,
          gesture: "idle",
          lookAt: [-0.95, 1.32, -0.35],
          rightHandSocket: i === 0 && s.id === 9 ? "orderCard" : undefined,
        })),
    };
  });

  const actors = opening.actors.map((actor) => ({
    ...actor,
    beats: [...actor.beats, {...actor.beats[0], startSec: shots[22].startSec, endSec: durationSec}],
  }));

  actors.push(
    ...queue,
    // Lunch actors: door entrant (Shot 6), departing diner (Shot 7), waiting card-holders (Shots 10-11), register, pass, pickup
    {
      setId: "lunch",
      character: {...diner, id: "door-customer", topColor: "#20877c"},
      initialPos: [-2.6, 0, -2.55],
      performance: true,
      fitSockets: true,
      waypoints: [
        {sec: shots[5].startSec, pos: [-2.6, 0, -2.55]},
        {sec: shots[5].endSec, pos: [-2.25, 0, -0.95]},
      ],
      beats: [{startSec: shots[5].startSec, endSec: shots[5].endSec, gesture: "idle", lookAt: [-0.95, 1.32, 0.85]}],
    },
    {
      setId: "lunch",
      character: {...diner, id: "departing-diner", topColor: "#537a5a", heightM: 1.72},
      initialPos: [-0.15, 0, 1.25],
      performance: true,
      fitSockets: true,
      waypoints: [
        {sec: shots[6].startSec, pos: [-0.15, 0, 1.25]},
        {sec: shots[6].endSec, pos: [-2.10, 0, 1.25]},
      ],
      beats: [
        {startSec: 0, endSec: shots[6].startSec, gesture: "idle", lookAt: [-2.6, 1.32, 1.25]},
        {startSec: shots[6].startSec, endSec: shots[6].endSec, gesture: "idle", rightHandSocket: "departTray", lookAt: [-2.6, 1.32, 1.25]},
        {startSec: shots[6].endSec, endSec: durationSec, gesture: "idle", lookAt: [-2.6, 1.32, 1.25]},
      ],
    },
    worker("lunch", "waiter-17", {...diner, topColor: "#5b6f8c", heightM: 1.71}, [1.24, 0, 0.96], "waitCard17", [0.85, 1.25, -0.35]),
    worker("lunch", "waiter-29", {...diner, topColor: "#b96a48", heightM: 1.65}, [1.44, 0, 1.46], "waitCard29", [0.85, 1.25, -0.35]),
    worker("lunch", "lunch-register", clerk, [-0.95, 0, -0.78], undefined, [-0.95, 1.25, 0.35]),
    worker("lunch", "lunch-pass", cook, [0.42, 0, -0.82], "bag", [0.85, 1.25, 0.25]),
    pickup("lunch", "meal-pickup", 21, [1.78, 0, 0.56], [1.24, 0, 0.34], "bagPickup", [0.95, 1.25, -0.25]),

    // Dining cook (Shots 3, 4, 21)
    worker("dining", "table-cook", cook, [-0.20, 0, -1.25], "pan", [-0.25, 1.02, -0.72]),

    // Speedee cooks + McDonald brothers (Shot 13) + exterior buyer (Shot 17)
    worker("speedee", "griddle-cook", cook, [-1.45, 0, -0.82], "spatula"),
    worker("speedee", "assembler", clerk, [-0.40, 0, -0.82], "assembly"),
    worker("speedee", "wrap-cook", partner, [0.68, 0, -0.82], "wrap"),
    {
      setId: "speedee",
      character: {...partner, id: "richard", topColor: "#486b8a", hat: "none", accessory: "eyeglasses"},
      initialPos: [-1.85, 0, -1.45],
      performance: true,
      fitSockets: true,
      waypoints: [
        {sec: shots[12].startSec, pos: [-1.85, 0, -1.45]},
        {sec: shots[12].startSec + 0.5, pos: [-0.95, 0, -1.30]},
      ],
      beats: [{startSec: shots[12].startSec, endSec: shots[12].endSec, gesture: "idle", mouth: "neutral", lookAt: [0.45, 1.25, 0.25]}],
    },
    {
      setId: "speedee",
      character: {...clerk, id: "maurice", topColor: "#d9b97e", hat: "none"},
      initialPos: [-1.85, 0, -1.45],
      performance: true,
      fitSockets: true,
      waypoints: [
        {sec: shots[12].startSec, pos: [0.12, 0, -0.95]},
        {sec: shots[12].endSec, pos: [-1.85, 0, -1.45]},
      ],
      beats: [
        {startSec: shots[12].startSec, endSec: shots[12].endSec, gesture: "idle", mouth: "neutral", rightHandSocket: "rackSlide", lookAt: [0.45, 1.25, 0.25]},
        {startSec: shots[12].endSec, endSec: shots[16].endSec, gesture: "idle", mouth: "neutral", lookAt: [0.45, 1.25, 0.25]},
      ],
    },
    pickup("speedee", "walk-up-buyer", 16, [1.55, 0, 0.65], [1.05, 0, 0.42], "burgerPickup", [0.85, 1.28, -0.15]),

    // Rush cooks + courier grabbing insulated bag (Shot 20)
    worker("rush", "sides-cook", clerk, [-0.82, 0, -0.68], "scoop"),
    worker("rush", "fry-cook", cook, [0.22, 0, -0.76], "basket"),
    {
      setId: "rush",
      character: {...diner, id: "courier", hat: "baseballCap", hatColor: "#b1383c", topColor: "#606f4a"},
      initialPos: [1.85, 0, 0.72],
      performance: true,
      fitSockets: true,
      waypoints: [
        {sec: shots[19].startSec, pos: [1.85, 0, 0.72]},
        {sec: shots[19].startSec + (shots[19].endSec - shots[19].startSec) * 0.45, pos: [1.45, 0, 0.48]},
      ],
      beats: shots
        .filter((s) => s.setId === "rush")
        .map((s) => ({
          startSec: s.startSec,
          endSec: s.endSec,
          gesture: "idle",
          rightHandSocket: s.id === 20 ? "riderBag" : undefined,
          lookAt: [0.95, 1.25, -0.15],
        })),
    },
  );

  return {...opening, durationSec, shots, actors};
}
