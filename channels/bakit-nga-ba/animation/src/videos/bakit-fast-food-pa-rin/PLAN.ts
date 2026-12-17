import type {EpisodePlanData} from "../../engine";

// Silent blocking for shot 1. Replace the provisional time with the recorded cue when conforming the board.
export const plan: EpisodePlanData = {
  slug: "bakit-fast-food-pa-rin",
  durationSec: 2.8,
  fps: 30,
  shots: [{
    id: 1,
    name: "Waiting number above an empty tray",
    setId: "modern-counter",
    startSec: 0,
    endSec: 2.8,
    archetype: "lowAngleHero",
    narrativePurpose: "hook_mystery",
    visualNewInfo: "The cashier hands over a numbered card. The customer's tray stays empty.",
    transitionIn: "cut",
    lightPreset: "bright_day",
    holdStyle: "authored",
    camPos: [-0.24, 1.9, 3.1],
    target: [0.03, 1.11, 0.04],
    fov: 49,
    keys: [
      {sec: 0, camPos: [-0.24, 1.9, 3.1], target: [0.03, 1.11, 0.04], fov: 49},
      {sec: 0.1, durSec: 0.94, camPos: [0.12, 1.92, 3.18], target: [0.15, 1.13, 0.04], fov: 49},
      {sec: 1.24, durSec: 0.44, camPos: [0.16, 1.88, 3.14], target: [0.18, 1.16, 0.04], fov: 49},
    ],
  }],
  actors: [
    {
      setId: "modern-counter",
      character: {
        id: "cashier", build: "broad", heightM: 1.69, hair: "shortCap", hat: "visor",
        skin: "#bd7956", hairColor: "#342633", top: "apron", topColor: "#eaa043",
        accentColor: "#922f32", hatColor: "#922f32", pantsColor: "#4b333e",
      },
      initialPos: [-0.49, 0, -0.39],
      initialYaw: 0.38,
      performance: true,
      fitSockets: true,
      beats: [
        {startSec: 0, endSec: 0.91, gesture: "idle", leftHandSocket: "cardBack", lookAt: [0.09, 1.12, 0.24]},
        {startSec: 0.91, endSec: 2.8, gesture: "idle", lookAt: [0.62, 1.64, 0.47], reaction: {emotion: "satisfaction", delay: 0.11}},
      ],
    },
    {
      setId: "modern-counter",
      character: {
        id: "customer", build: "lean", heightM: 1.77, hair: "sidePart", skin: "#d58f61",
        hairColor: "#302633", top: "buttoned", topColor: "#20877c", accentColor: "#f2cc8a", pantsColor: "#32475b",
      },
      initialPos: [0.65, 0, 0.5],
      initialYaw: -0.9,
      performance: true,
      fitSockets: true,
      beats: [
        {startSec: 0, endSec: 0.83, gesture: "idle", lookAt: [-0.33, 1.54, 0.31], leftHandSocket: "openPalm"},
        {startSec: 0.83, endSec: 1.71, gesture: "idle", rightHandSocket: "cardFront", leftHandSocket: "openPalm", lookAt: [0.13, 1.1, 0.35], reaction: {emotion: "confusion", delay: 0.21}},
        {startSec: 1.71, endSec: 2.8, gesture: "idle", rightHandSocket: "cardFront", lookAt: [-0.54, 1.24, 0.03], reaction: {emotion: "suspicion", delay: 0.12}},
      ],
    },
  ],
};
