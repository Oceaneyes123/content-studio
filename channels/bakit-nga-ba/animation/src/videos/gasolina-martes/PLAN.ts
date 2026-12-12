import timing from "../../../../../../productions/bakit-nga-ba/50-presyo-ng-gasolina-tuwing-martes/jesse-stress/timing.json";
import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";
const durationSec = timing.duration_seconds;
type Vec = [number, number, number];
type Setup = [
  number,
  string,
  string,
  ShotSpec["archetype"],
  Vec,
  Vec,
  number?,
  Vec?,
];
const setups: Setup[] = [
  [
    0,
    "cab",
    "The suspicion belongs to the driver.",
    "reactionMCU",
    [0.17, 1.72, 2.86],
    [-0.06, 1.51, 0.36],
    1.1,
    [0.06, 1.62, 2.38],
  ],
  [
    1.33,
    "dream",
    "The chat is imagined.",
    "mediumClose",
    [-0.12, 1.54, 2.63],
    [-0.06, 1.46, 0.36],
    1.8,
    [0.08, 1.55, 2.35],
  ],
  [
    3.73,
    "compare",
    "Separate stations can move together.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    5.83,
    "compare",
    "Movement can reverse.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    7.57,
    "cab",
    "Tuesday is the puzzle.",
    "macroInsert",
    [0.14, 1.72, 2.18],
    [0.16, 1.15, 0.8],
    7.87,
    [0.16, 1.24, 1.72],
  ],
  [
    8.8,
    "dream",
    "The driver is testing a theory.",
    "reactionMCU",
    [-0.55, 1.62, 2.45],
    [-0.12, 1.52, 0.36],
    10.57,
    [0.1, 1.61, 2.68],
  ],
  [
    12.23,
    "dream",
    "Closure is a hypothetical punchline.",
    "mediumClose",
    [0.22, 1.27, 2.75],
    [-0.1, 1.48, 0.35],
    12.63,
    [0, 1.42, 2.54],
  ],
  [
    14.27,
    "cab",
    "The mystery shifts to timing.",
    "mediumClose",
    [0.28, 1.84, 2.72],
    [0, 1.32, 0.48],
    15.03,
    [0.1, 1.39, 2.65],
  ],
  [
    16.47,
    "forecourt",
    "A physical meter changes.",
    "mediumClose",
    [-0.63, 1.04, 3.5],
    [0.07, 1.51, 0.15],
    16.97,
    [-0.05, 1.43, 3.94],
  ],
  [
    18.23,
    "cab",
    "The driver sees a reason to worry.",
    "reactionMCU",
    [0.24, 1.82, 2.13],
    [-0.1, 1.68, 0.42],
    19.13,
    [0, 1.77, 2.98],
  ],
  [
    20.77,
    "queue",
    "Monday night already has a queue.",
    "establishingWide",
    [3.9, 5, 5.7],
    [0.4, 1.06, -1.05],
    21.77,
    [2.7, 3.26, 5.56],
  ],
  [
    24.13,
    "cab",
    "The wait stretches toward morning.",
    "macroInsert",
    [0.44, 1.39, 2.32],
    [0.15, 1.2, 0.8],
    24.43,
    [0.19, 1.24, 1.71],
  ],
  [
    26.5,
    "cab",
    "The driver connects the signs in his head.",
    "reactionMCU",
    [-0.25, 1.67, 2.62],
    [-0.18, 1.54, 0.35],
    27,
    [0.03, 1.6, 2.12],
  ],
  [
    28.83,
    "dream",
    "A single control is his imagined explanation.",
    "macroInsert",
    [0.16, 1.48, 2.18],
    [-0.1, 1.48, 0.3],
    30.2,
    [0, 1.74, 2.88],
  ],
  [
    31.3,
    "compare",
    "The imagined prices rise together.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    32.5,
    "cab",
    "He worries about cost.",
    "mediumClose",
    [0.22, 1.59, 2.54],
    [0.035, 1.23, 0.51],
    33.1,
    [0.06, 1.36, 2.02],
  ],
  [
    34.87,
    "port",
    "The real supply chain enters the story.",
    "establishingWide",
    [0.05, 1.01, 1.94],
    [0, 0.84, 0],
    36.73,
    [1.3, 2.32, 8.9],
  ],
  [
    37.77,
    "doe",
    "The DOE receives information.",
    "mediumClose",
    [-0.5, 1.85, 3.72],
    [0, 1.51, 0.18],
    38.5,
    [-0.15, 1.67, 3.58],
  ],
  [
    40.17,
    "port",
    "Imported product reaches a local terminal.",
    "establishingWide",
    [-1.35, 1.12, 5.15],
    [0.48, 0.88, 0.2],
    41.57,
    [0.11, 1.58, 3.67],
  ],
  [
    44,
    "market",
    "The price reference comes from Singapore.",
    "mediumClose",
    [0.81, 1.92, 3.64],
    [0, 1.52, 0.15],
    45.23,
    [0.09, 1.68, 3.63],
  ],
  [
    47.03,
    "week",
    "A benchmark provides a common reference.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    49.4,
    "week",
    "Friday completes this example week.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    52.13,
    "week",
    "The change between two averages matters.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    55.17,
    "market",
    "A company prepares advance notice.",
    "mediumClose",
    [-0.37, 1.85, 3.68],
    [0, 1.37, 0.3],
    56.37,
    [0.13, 1.72, 3.69],
  ],
  [
    58.57,
    "doe",
    "Receipt comes before the pump changes.",
    "mediumClose",
    [0.28, 1.81, 3.46],
    [0, 1.48, 0.2],
    58.93,
    [-0.11, 1.67, 3.62],
  ],
  [
    61.77,
    "forecourt",
    "Tuesday morning arrives.",
    "macroInsert",
    [0.31, 2.1, 3.89],
    [0.06, 1.68, 0.16],
    63.23,
    [-0.08, 1.82, 4.12],
  ],
  [
    63.7,
    "forecourt",
    "The adjustment becomes visible.",
    "mediumClose",
    [0.65, 1.26, 3.82],
    [0.1, 1.53, 0.15],
    64.13,
    [0.14, 1.56, 3.95],
  ],
  [
    65.57,
    "week",
    "Independent desks see the same reference.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    68.47,
    "compare",
    "Similar changes need not give identical totals.",
    "mediumClose",
    [0, 1.6, 3],
    [0, 1.6, 0],
  ],
  [
    71.17,
    "cab",
    "The driver reconsiders his guess.",
    "reactionMCU",
    [-0.38, 1.63, 2.43],
    [-0.2, 1.57, 0.29],
    71.37,
    [-0.11, 1.61, 2.04],
  ],
  [
    72.47,
    "market",
    "Market movement connects to the display.",
    "mediumClose",
    [0.52, 1.78, 3],
    [0.28, 1.51, 0.32],
    73.57,
    [0.28, 1.56, 2.41],
  ],
  [
    74,
    "forecourt",
    "The driver sees the result on Tuesday.",
    "macroInsert",
    [0.28, 1.64, 3.95],
    [0.14, 1.66, 0.2],
    75.63,
    [-0.11, 1.79, 4.34],
  ],
  [
    76.67,
    "cab",
    "The question can start again.",
    "macroInsert",
    [-0.14, 1.58, 2.23],
    [-0.06, 1.51, 0.36],
    77.47,
    [0.17, 1.72, 2.86],
  ],
];
const snap = (t: number) => Math.round(t * 30) / 30;
const shots: ShotSpec[] = setups.map(
  ([at, setId, name, archetype, camPos, target, arrival, end], index) => {
    const id = index + 1,
      startSec = snap(at),
      endSec = setups[id]
        ? snap(setups[id][0])
        : Math.ceil(durationSec * 30) / 30;
    const fov = id === 11 ? 47 : 40;
    const keys = [{ sec: startSec, camPos, target, fov, durSec: 0 }];
    if (arrival && end)
      keys.push({
        sec: startSec,
        camPos: end,
        target,
        fov,
        durSec: snap(arrival) - startSec,
      });
    if (id === 11)
      keys.push({
        sec: 21.9,
        durSec: 1.23,
        camPos: [1.84, 2.03, 4.33],
        target: [0.65, 1.11, -0.45],
        fov,
      });
    if (id === 16)
      keys.push({
        sec: 33.34,
        durSec: 0.69,
        camPos: [0, 1.62, 2.31],
        target: [-0.17, 1.57, 0.32],
        fov,
      });
    if (id === 19)
      keys.push({
        sec: 41.93,
        durSec: 1.04,
        camPos: [1.32, 1.8, 4.48],
        target: [1.34, 1.02, 0],
        fov,
      });
    return {
      id,
      name,
      setId,
      visualNewInfo: name,
      startSec,
      endSec,
      archetype,
      camPos,
      target,
      keys,
      camPosEnd: keys[keys.length - 1].camPos,
      fov,
      transitionIn: "cut",
      lightPreset:
        id >= 10 && id <= 12
          ? "moonlit_night"
          : setId === "forecourt"
            ? "golden_hour"
            : setId === "market" || setId === "doe"
              ? "window_day"
              : "bright_day",
      lightPresetEnd: id === 12 ? "bright_day" : undefined,
      holdStyle: "authored",
      pushRate: 0,
      dofBlur: 1,
      subtitleTopPercent: 79,
      narrativePurpose:
        id === 1
          ? "hook_mystery"
          : id === 33
            ? "loop_bridge"
            : id === 29
              ? "payoff_reveal"
              : "insert_proof",
    };
  },
);
export const shotAt = (t: number) =>
  shots.find((s) => t >= s.startSec && t < s.endSec)?.id ?? 1;
const driver = {
  build: "lean",
  heightM: 1.61,
  hair: "sidePart",
  hairColor: "#322833",
  skin: "#b97855",
  top: "buttoned",
  topColor: "#198980",
  accentColor: "#efc77a",
  pantsColor: "#3e4a64",
} as const;
type Emotion = NonNullable<ActionBeat["reaction"]>["emotion"];
const act = (
  startSec: number,
  endSec: number,
  lookAt: ActionBeat["lookAt"],
  emotion: Emotion,
  rightHandSocket?: string,
  leftHandSocket?: string,
): ActionBeat => ({
  startSec,
  endSec,
  lookAt,
  gesture: "idle",
  reaction: { emotion, delay: 0.15 },
  eye:
    emotion === "suspicion" || emotion === "concentration" ? "open" : undefined,
  brow: emotion === "suspicion" ? "skeptical" : undefined,
  mouth:
    emotion === "suspicion" || emotion === "concentration"
      ? "neutral"
      : undefined,
  rightHandSocket,
  leftHandSocket,
});
const up: Vec = [0.41, 2, 0.8],
  left: Vec = [-0.8, 1.55, 0.78];
const attendant = {
  ...driver,
  build: "broad",
  heightM: 1.56,
  topColor: "#f58b32",
  accentColor: "#ffec83",
  hair: "shortCap",
  hat: "visor",
} as const;
export const plan: EpisodePlanData = {
  slug: "gasolina-martes",
  fps: 30,
  durationSec,
  shots,
  actors: [
    ...["cab", "dream"].map((setId) => ({
      setId,
      character: { ...driver, id: setId + "-driver" },
      initialPos: [-0.21, 0.32, 0.02] as Vec,
      beats: [
        act(-0.4, 0.53, up, "curiosity", "grip", "wheel"),
        act(0.53, 3.74, "screen", "suspicion", "grip", "wheel"),
        act(7.55, 8.8, "day", "confusion", "grip", "wheel"),
        act(8.8, 10.9, up, "suspicion", "grip", "wheel"),
        act(10.9, 14.27, left, "disbelief", "grip", "wheel"),
        act(14.27, 15.17, "screen", "concentration", "grip", "wheel"),
        act(15.17, 16.47, "day", "curiosity", undefined, "wheel"),
        act(18.22, 20.77, "mirror", "suspicion", undefined, "wheel"),
        act(24.12, 26.5, "day", "confusion", undefined, "wheel"),
        act(26.5, 27.04, left, "suspicion", undefined, "wheel"),
        act(27.04, 27.54, up, "suspicion", undefined, "wheel"),
        act(27.54, 31.3, [0.92, 1.4, 0.74], "disbelief", undefined, "wheel"),
        act(32.5, 34.87, "coin", "confusion", "palm", "wheel"),
        act(71.16, 72.47, up, "realization", undefined, "wheel"),
        act(76.65, 77.67, up, "curiosity", "grip", "wheel"),
      ].map((b) => ({
        ...b,
        lookAt: typeof b.lookAt === "string" ? setId + b.lookAt : b.lookAt,
        rightHandSocket: b.rightHandSocket && setId + b.rightHandSocket,
        leftHandSocket: b.leftHandSocket && setId + b.leftHandSocket,
      })),
    })),
    {
      setId: "forecourt",
      character: { ...attendant, id: "attendant" },
      initialPos: [-0.34, 0.22, 0.02],
      beats: [
        act(16.46, 18.23, "meter", "concentration"),
        act(61.76, 62.56, "leaf", "concentration", "leaf"),
        act(62.56, 64.85, "meter", "concentration"),
        { ...act(64.85, 65.57, left, "satisfaction"), gesture: "pointForward" },
        act(74, 76.67, "meter", "satisfaction"),
      ],
    },
    {
      setId: "queue",
      character: { ...attendant, id: "night-worker" },
      initialPos: [1.05, 0, -0.51],
      beats: [
        act(20.76, 22.24, "nozzle", "concentration", "nozzle"),
        {
          ...act(22.24, 24.14, [-0.3, 1, 0.22], "satisfaction"),
          gesture: "pointForward",
        },
      ],
    },
    {
      setId: "market",
      character: {
        ...driver,
        id: "analyst",
        hair: "pompadour",
        accessory: "eyeglasses",
        topColor: "#5679b2",
        heightM: 1.73,
      },
      initialPos: [-0.31, 0.2, -0.1],
      beats: [
        act(44, 47.03, "marketdisplay", "curiosity"),
        act(55.16, 56.3, "marketdisplay", "concentration"),
        act(56.3, 57.28, "marketmouse", "concentration", "marketmouse"),
        act(57.28, 58.57, "marketdisplay", "satisfaction", "marketmouse"),
        act(72.47, 74, "marketdisplay", "concentration"),
      ],
    },
    {
      setId: "doe",
      character: {
        ...attendant,
        id: "clerk",
        hat: "none",
        hair: "grandmaBun",
        topColor: "#493b6b",
        heightM: 1.66,
      },
      initialPos: [0.31, 0.24, -0.1],
      beats: [
        act(37.76, 40.17, "doedisplay", "curiosity", "doemouse"),
        act(58.56, 61.77, "doedisplay", "concentration", "doemouse"),
      ],
    },
  ],
};
