import timing from "../../../../../../productions/bakit-nga-ba/sm-10am/timing.json";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
export const DURATION_SEC = FRAMES / FPS;
export const snap = (sec: number) => Math.round(sec * FPS) / FPS;

// Exact aligned timestamps from productions/bakit-nga-ba/sm-10am/timing.json
// (Jesse continuation WAV, 97.4315s, 294 words, 2923 frames @ 30 fps)
export const cue = {
  s1_locked: 0.0,
  s2_reveal: snap(5.9),
  s3_prep: snap(11.06),
  s4_power: snap(33.0),
  s5_empty: snap(42.4),
  s6_precool: snap(54.12),
  s7_edsa: snap(59.24),
  s8_mmda: snap(73.96),
  s9_payoff: snap(82.74),
  end: DURATION_SEC,
} as const;
