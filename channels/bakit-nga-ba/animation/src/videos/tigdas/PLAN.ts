import type { ActionBeat, ActorTrackSpec, CharacterIdentity, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(5494268 * FPS / 48000); // 3434 frames (114.4667s)
const durationSec = FRAMES / FPS;
export const snap = (s: number) => Math.round(s * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const C = {
  hook: 0,
  fever: 3.98,
  thermometer: 9.18,
  aparador: 13.86,
  handover: 17.16,
  tradition: 22.74,
  calendarChange: 27.38,
  calendarEarlier: 35.54,
  rashSpread: 42.26,
  shirtSide: 54.60,
  airSpread: 60.44,
  callCenter: 66.48,
  pointDates: 71.98,
  guidance: 76.24,
  visitor: 81.52,
  emergency: 87.80,
  vaccine: 93.12,
  redOptional: 98.72,
  phoneHero: 103.30,
  payoff: 108.46,
  loop: 112.80,
};

export const POS = {
  bedChild: v(-1.25, 0.14, -1.35),
  bedSide: v(-0.25, 0, -1.10),
  aparador: v(1.35, 0, -1.15),
  chairSide: v(0.95, 0, 0.20),
  tableAdult: v(0.25, 0, -0.45),
  tableHelper: v(-0.95, 0, -0.60),
  doorHost: v(-1.35, 0, -0.35),
  doorVisitor: v(-2.35, 0, -0.35),
  emergencyAdult: v(0.15, 0, -0.55),
};

const bed = "bedroom";
const hall = "hallway";
const emerg = "emergency";

const day = "warm_workshop";
const soft = "moody_interior";
const bright = "bright_day";
const golden = "golden_hour";

const wideBed = v(0.15, 2.05, 3.85);
const bedTarget = v(-0.10, 0.95, -1.10);

type Board = [
  number,
  string,
  string,
  ShotSpec["archetype"],
  ReturnType<typeof v>,
  ReturnType<typeof v>,
  number,
  ShotSpec["lightPreset"],
  string,
  ShotSpec["transitionIn"]?,
];

const board: Board[] = [
  [C.hook, bed, "open-aparador-red-shirt", "mediumGroup", v(1.65, 1.55, 1.65), v(0.55, 1.05, -1.25), 50, day, "Relative lifts a red shirt at the open aparador while the child rests behind."],
  [C.fever, bed, "child-fever-noticed", "reactionMCU", v(-0.95, 1.48, 0.65), v(-1.22, 0.96, -1.35), 45, day, "Child rests in bed with fever as family notices symptoms."],
  [C.thermometer, bed, "thermometer-and-notes", "twoShot", v(0.25, 1.42, 0.95), v(-0.35, 0.85, -1.15), 48, day, "Picking up the thermometer while noting when fever and cough began."],
  [C.aparador, bed, "relative-opens-aparador", "mediumGroup", v(0.90, 1.62, 1.85), v(1.35, 1.08, -1.25), 49, day, "Relative opens the aparador looking for the red shirt."],
  [C.handover, bed, "handing-over-red-shirt", "twoShot", v(0.55, 1.52, 1.75), v(0.55, 1.02, -1.10), 47, day, "Focus on the gesture of handing over the red shirt as a family custom."],
  [C.tradition, bed, "that-was-done-before", "reactionMCU", v(1.55, 1.48, 0.55), v(1.15, 1.12, -1.15), 44, day, "Relative shrugs and explains that it was done that way before."],
  [C.calendarChange, bed, "two-page-calendar-rash", "macroInsert", v(-0.15, 1.75, -0.55), v(-0.15, 1.72, -2.55), 46, day, "Two-page calendar shows days passing and rash changing while the red shirt stays the same.", "whipPanLeft"],
  [C.calendarEarlier, bed, "earlier-fever-cough-marks", "macroInsert", v(-0.48, 1.72, -0.85), v(-0.48, 1.72, -2.55), 42, day, "Closer look at earlier calendar marks: fever and cough appear before the rash."],
  [C.rashSpread, bed, "face-to-shoulder-diagram", "macroInsert", v(1.15, 1.72, -0.75), v(1.15, 1.72, -2.55), 44, day, "Medical diagram of face and shoulders showing rash spreading downward.", "whipPanRight"],
  [C.shirtSide, bed, "red-shirt-on-chair-people-across", "twoShot", v(0.10, 1.55, 2.35), v(0.15, 0.95, -0.45), 52, soft, "Red shirt stays on the chair on one side while focus shifts to people around the child."],
  [C.airSpread, bed, "shared-air-in-room", "establishingWide", wideBed, bedTarget, 54, soft, "Wide room view showing faint air-drift streaks shared by those inside."],
  [C.callCenter, hall, "calling-health-center", "mediumGroup", v(0.95, 1.52, 1.55), v(0.25, 1.00, -0.45), 48, bright, "Adult picks up the telephone at the table to call the health center before leaving.", "whipPanLeft"],
  [C.pointDates, hall, "pointing-to-symptom-dates", "macroInsert", v(0.45, 1.38, 0.65), v(0.15, 0.85, -0.45), 44, bright, "Adult points to the calendar showing when fever started versus when the rash appeared."],
  [C.guidance, hall, "listening-to-safe-advice", "reactionMCU", v(0.65, 1.46, 0.92), v(0.25, 1.12, -0.45), 44, bright, "Adult nods while receiving safer checkup guidance on the phone."],
  [C.visitor, hall, "visitor-stopped-at-door", "twoShot", v(-1.10, 1.62, 2.25), v(-1.85, 1.05, -0.35), 50, bright, "Visitor arrives at the doorway and is gently kept outside by another family member.", "whipPanRight"],
  [C.emergency, emerg, "conditional-emergency-call", "mediumGroup", v(0.75, 1.48, 1.35), v(0.15, 1.02, -0.55), 46, soft, "Separate conditional shot: adult dials emergency immediately if breathing is hard.", "whipZoomIn"],
  [C.vaccine, hall, "vaccine-record-earlier-timeline", "macroInsert", v(-0.45, 1.38, 0.65), v(-0.75, 0.82, -0.45), 43, golden, "Earlier timeline: immunization record card on the table highlights vaccine protection.", "whipZoomOut"],
  [C.redOptional, bed, "folded-red-shirt-optional", "twoShot", v(1.35, 1.45, 1.65), v(0.95, 0.88, 0.15), 48, day, "Folded red shirt sits calmly at the side as an optional comfortable garment.", "whipPanLeft"],
  [C.phoneHero, hall, "person-holding-phone-is-key", "mediumGroup", v(0.85, 1.52, 1.48), v(0.20, 1.02, -0.45), 48, bright, "Telephone and symptom notes are front and center as the family listens.", "whipPanRight"],
  [C.payoff, hall, "family-listening-to-advice", "twoShot", v(-0.30, 1.58, 1.95), v(-0.20, 1.02, -0.45), 50, bright, "Family members gather calmly around the phone and symptom log."],
  [C.loop, bed, "loop-back-to-aparador", "mediumGroup", v(1.65, 1.55, 1.65), v(0.55, 1.05, -1.25), 50, day, "Return to the open aparador geometry as the narration loops back to the opening question."],
];

export const SHOTS: ShotSpec[] = board.map(
  ([at, setId, name, archetype, camPos, target, fov, lightPreset, visualNewInfo, transitionIn = "cut"], i) => {
    const startSec = snap(at);
    const endSec = board[i + 1] ? snap(board[i + 1][0]) : durationSec;
    const closing = i === board.length - 1;
    const insert = archetype === "macroInsert";
    const dx = (i % 2 ? -0.22 : 0.26) * (insert ? 0.4 : 1);
    const end = closing ? camPos : v(camPos[0] + dx, camPos[1] + (insert ? -0.03 : 0.06), camPos[2] - 0.14);
    const look = closing ? target : v(target[0] + dx * 0.2, target[1] + 0.025, target[2]);
    return {
      id: i + 1,
      name,
      setId,
      startSec,
      endSec,
      archetype,
      camPos,
      camPosEnd: end,
      target,
      targetEnd: look,
      fov,
      lightPreset,
      visualNewInfo,
      transitionIn,
      holdStyle: "authored",
      pushRate: closing ? 0.015 : insert ? 0.025 : 0.04,
      narrativePurpose: i === 0 ? "hook_mystery" : closing ? "loop_bridge" : i >= 16 ? "payoff_reveal" : insert ? "insert_proof" : "setup",
      dofBlur: insert ? 5 : archetype === "establishingWide" ? 0 : 3,
      subtitleTopPercent: 81,
      keys: [
        { sec: startSec, camPos, target, fov },
        {
          sec: startSec + (endSec - startSec) * 0.25,
          durSec: Math.min(0.85, (endSec - startSec) * 0.5),
          camPos: end,
          target: look,
          fov: closing ? fov - 0.5 : fov - 1.2,
          roll: closing ? 0 : i % 2 ? -0.02 : 0.02,
        },
      ],
    };
  }
);

export const CAST = {
  bata: {
    id: "tigdas-bata",
    build: "child",
    heightM: 1.32,
    hair: "shortCap",
    hairColor: "#2d2133",
    skin: "#d89872",
    top: "striped",
    topColor: "#e67f66",
    accentColor: "#ffe4a8",
    pantsColor: "#4b527a",
  },
  nanay: {
    id: "tigdas-nanay",
    build: "average",
    heightM: 1.62,
    hair: "grandmaBun",
    hairColor: "#2f2436",
    skin: "#c78560",
    top: "apron",
    topColor: "#57989b",
    accentColor: "#f3dc99",
    pantsColor: "#3f4c69",
  },
  tita: {
    id: "tigdas-tita",
    build: "lean",
    heightM: 1.60,
    hair: "braids",
    hairColor: "#38263b",
    skin: "#cc8b65",
    top: "buttoned",
    topColor: "#e0a96d",
    accentColor: "#f9e3af",
    pantsColor: "#54486b",
  },
  bisita: {
    id: "tigdas-bisita",
    build: "broad",
    heightM: 1.68,
    hair: "sidePart",
    hairColor: "#30283a",
    skin: "#b97a58",
    top: "vest",
    topColor: "#7c8cb8",
    accentColor: "#f2ca7e",
    pantsColor: "#444154",
    accessory: "eyeglasses",
  },
} satisfies Record<string, CharacterIdentity>;

const off = v(-25, 0, -18);
const act = (a: number, b: number, gesture: ActionBeat["gesture"], lookAt: ActionBeat["lookAt"], pose: Partial<ActionBeat> = {}): ActionBeat => ({
  startSec: snap(a),
  endSec: snap(b),
  gesture,
  lookAt,
  ...pose,
});
const cut = (t: number, a: ReturnType<typeof v>, b: ReturnType<typeof v>) => [
  { sec: snap(t) - 1 / FPS, pos: a },
  { sec: snap(t), pos: b },
];

const actors: ActorTrackSpec[] = [
  // Child in bedroom
  {
    character: CAST.bata,
    setId: bed,
    initialPos: POS.bedChild,
    waypoints: [
      ...cut(C.calendarChange, POS.bedChild, off),
      ...cut(C.shirtSide, off, POS.bedChild),
    ],
    beats: [
      act(C.hook, C.fever, "idle", v(-0.2, 0.9, -1.0), { eye: "squint", brow: "furrowed", mouth: "concentrate" }),
      act(C.fever, C.thermometer, "shakeHead", v(-0.4, 1.1, 0.4), { eye: "squint", brow: "furrowed", sweatDrop: true }),
      act(C.thermometer, C.aparador, "nod", POS.bedSide, { eye: "squint", brow: "raised" }),
      act(C.aparador, C.calendarChange, "idle", POS.aparador, { brow: "raised" }),
      act(C.shirtSide, C.callCenter, "idle", POS.chairSide, { brow: "neutral" }),
      act(C.redOptional, C.phoneHero, "nod", POS.chairSide, { mouth: "smile" }),
    ],
  },
  // Nanay in bedroom (thermometer + notes + watching)
  {
    character: CAST.nanay,
    setId: bed,
    initialPos: POS.bedSide,
    waypoints: [
      ...cut(C.calendarChange, POS.bedSide, off),
      ...cut(C.shirtSide, off, POS.bedSide),
    ],
    beats: [
      act(C.hook, C.thermometer, "idle", POS.bedChild, { brow: "furrowed" }),
      act(C.thermometer, C.aparador, "patSurface", "bedside-thermometer", { rightHandSocket: "bedside-thermometer", brow: "furrowed", mouth: "concentrate" }),
      act(C.aparador, C.handover, "idle", POS.aparador, { brow: "raised" }),
      act(C.handover, C.tradition, "idle", POS.aparador, { brow: "skeptical" }),
      act(C.shirtSide, C.callCenter, "pointForward", POS.bedChild, { brow: "furrowed" }),
    ],
  },
  // Tita in bedroom (aparador + red shirt)
  {
    character: CAST.tita,
    setId: bed,
    initialPos: POS.aparador,
    waypoints: [
      ...cut(C.calendarChange, POS.aparador, off),
      ...cut(C.shirtSide, off, v(0.35, 0, -0.45)),
      ...cut(C.redOptional, v(0.35, 0, -0.45), POS.aparador),
    ],
    beats: [
      act(C.hook, C.fever, "pointUp", "red-shirt-hanger", { rightHandSocket: "red-shirt-hanger", brow: "raised", mouth: "talkOpen" }),
      act(C.aparador, C.handover, "crankSocket", "aparador-door", { rightHandSocket: "aparador-door", mouth: "talkOpen" }),
      act(C.handover, C.tradition, "handOffProp", POS.bedSide, { mouth: "talkOpen", brow: "raised" }),
      act(C.tradition, C.calendarChange, "shakeHead", v(0.8, 1.3, 1.0), { brow: "raised", mouth: "smile" }),
      act(C.shirtSide, C.callCenter, "idle", POS.chairSide, { brow: "neutral" }),
      act(C.redOptional, C.phoneHero, "idle", POS.chairSide, { mouth: "smile" }),
      act(C.loop, durationSec, "pointUp", "red-shirt-hanger", { rightHandSocket: "red-shirt-hanger", brow: "raised" }),
    ],
  },
  // Nanay in hallway (phone call + pointing to calendar + listening)
  {
    character: CAST.nanay,
    setId: hall,
    initialPos: off,
    waypoints: [
      ...cut(C.callCenter, off, POS.tableAdult),
      ...cut(C.emergency, POS.tableAdult, off),
      ...cut(C.phoneHero, off, POS.tableAdult),
    ],
    beats: [
      act(C.callCenter, C.pointDates, "patSurface", "hall-phone", { rightHandSocket: "hall-phone", mouth: "talkOpen", brow: "furrowed" }),
      act(C.pointDates, C.guidance, "pointForward", "hall-calendar", { mouth: "talkOpen", brow: "furrowed" }),
      act(C.guidance, C.visitor, "nod", "hall-phone", { brow: "raised", mouth: "smile" }),
      act(C.visitor, C.emergency, "idle", POS.doorHost, { brow: "neutral" }),
      act(C.phoneHero, durationSec, "nod", "hall-phone", { mouth: "smile", brow: "raised" }),
    ],
  },
  // Tita in hallway (stopping visitor at door, gathering around table)
  {
    character: CAST.tita,
    setId: hall,
    initialPos: off,
    waypoints: [
      ...cut(C.visitor, off, POS.doorHost),
      ...cut(C.emergency, POS.doorHost, off),
      ...cut(C.phoneHero, off, POS.tableHelper),
    ],
    beats: [
      act(C.visitor, C.emergency, "beckonWave", POS.doorVisitor, { brow: "furrowed", mouth: "talkOpen" }),
      act(C.phoneHero, durationSec, "idle", POS.tableAdult, { mouth: "smile", brow: "raised" }),
    ],
  },
  // Visitor at doorway
  {
    character: CAST.bisita,
    setId: hall,
    initialPos: off,
    waypoints: [
      ...cut(C.visitor, off, POS.doorVisitor),
      ...cut(C.emergency, POS.doorVisitor, off),
    ],
    beats: [
      act(C.visitor, C.emergency, "nod", POS.doorHost, { brow: "raised" }),
    ],
  },
  // Adult in separate emergency conditional shot
  {
    character: CAST.nanay,
    setId: emerg,
    initialPos: POS.emergencyAdult,
    beats: [
      act(C.emergency, C.vaccine, "patSurface", "emerg-phone", { rightHandSocket: "emerg-phone", mouth: "talkOpen", brow: "furrowed" }),
    ],
  },
];

export const PLAN: EpisodePlanData = {
  slug: "tigdas",
  durationSec,
  fps: FPS,
  shots: SHOTS,
  actors,
};

const event = (sec: number, type: string, pan = 0, dur?: number) => ({
  sec: snap(sec),
  type,
  pan,
  ...(dur === undefined ? {} : { dur }),
});

export const EVENTS = [
  ...SHOTS.filter((s) => s.transitionIn && s.transitionIn.startsWith("whip")).map((s) =>
    event(s.startSec, "whipPan", s.transitionIn!.endsWith("Left") ? -0.28 : 0.28)
  ),
  event(0.25, "cloth", 0.25, 0.55),
  event(C.thermometer + 0.15, "click", -0.15),
  event(C.thermometer + 1.4, "scribble", 0.12, 0.85),
  event(C.aparador + 0.1, "woodCreak", 0.28, 0.65),
  event(C.handover + 0.2, "cloth", 0.10, 0.60),
  event(C.calendarChange + 0.2, "paperFlip", 0.0, 0.45),
  event(C.calendarChange + 3.1, "paperFlip", 0.05, 0.45),
  event(C.calendarEarlier + 0.25, "popBadge", -0.15),
  event(C.rashSpread + 0.35, "popBadge", 0.15),
  event(C.airSpread + 0.3, "airDrift", 0.0, 2.8),
  event(C.callCenter + 0.15, "phoneRing", 0.18, 0.9),
  event(C.callCenter + 1.15, "click", 0.15),
  event(C.pointDates + 0.25, "paperFlip", -0.10, 0.40),
  event(C.visitor + 0.25, "doorKnock", -0.35, 0.55),
  event(C.emergency + 0.15, "emergTone", 0.0, 0.85),
  event(C.vaccine + 0.25, "popBadge", -0.12),
  event(C.redOptional + 0.25, "cloth", 0.22, 0.55),
  event(C.loop + 0.15, "woodCreak", 0.24, 0.50),
];
