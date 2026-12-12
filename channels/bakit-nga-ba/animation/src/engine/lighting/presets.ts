import * as THREE from "three";

export interface LightPreset {
  name: string;
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunDir: [number, number, number]; // normalized direction FROM target TO sun
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  cardAmbient: string;
  cardSun: string;
  cardRim: string;
  rimStrength: number;
  bloomIntensity: number;
  bloomThreshold: number;
  gradeLift: [number, number, number];
  gradeGamma: [number, number, number];
  gradeGain: [number, number, number];
  saturation: number;
  vignette: number;
  castSunShadow: boolean;
}

export type LightPresetName =
  | "bright_day"
  | "window_day"
  | "golden_hour"
  | "overcast_tension"
  | "warm_workshop"
  | "moody_interior"
  | "festival_dusk"
  | "moonlit_night"
  | "spotlight_reveal";

const daylight: LightPreset = {
  name: "bright_day",
  skyTop: "#3a92e6",
  skyHorizon: "#9ed6ff",
  skyBottom: "#dff2ff",
  fogColor: "#b8e1ff",
  fogNear: 38,
  fogFar: 135,
  sunColor: "#fff4dc",
  sunIntensity: 2.35,
  sunDir: [0.55, 0.72, 0.42],
  hemiSky: "#9bd2ff",
  hemiGround: "#c99f72",
  hemiIntensity: 0.85,
  ambientColor: "#fff8ee",
  ambientIntensity: 0.35,
  cardAmbient: "#eae2d8",
  cardSun: "#ffffff",
  cardRim: "#fff5d6",
  rimStrength: 0.16,
  bloomIntensity: 0.22,
  bloomThreshold: 0.88,
  gradeLift: [0.008, 0.006, 0.014],
  gradeGamma: [1.0, 1.0, 1.0],
  gradeGain: [1.03, 1.01, 0.99],
  saturation: 1.24,
  vignette: 0.14,
  castSunShadow: true,
};

export const LIGHT_PRESETS: Record<LightPresetName, LightPreset> = {
  bright_day: daylight,
  window_day: {
    ...daylight,
    name: "window_day",
    sunColor: "#fffefa",
    sunIntensity: 1.84,
    sunDir: [-.76, .53, .38],
    hemiSky: "#dbeaff",
    hemiGround: "#c8beb2",
    ambientColor: "#ffffff",
    ambientIntensity: .46,
    cardAmbient: "#e7e8ec",
    cardRim: "#fafcff",
    bloomIntensity: .12,
  },
  golden_hour: {
    name: "golden_hour",
    skyTop: "#5c4d8c",
    skyHorizon: "#f29759",
    skyBottom: "#ffd384",
    fogColor: "#f0a873",
    fogNear: 32,
    fogFar: 120,
    sunColor: "#ffbe73",
    sunIntensity: 2.5,
    sunDir: [0.68, 0.36, 0.63],
    hemiSky: "#ffa978",
    hemiGround: "#6d4854",
    hemiIntensity: 0.82,
    ambientColor: "#ffd8b8",
    ambientIntensity: 0.3,
    cardAmbient: "#e5c5b5",
    cardSun: "#ffe3be",
    cardRim: "#ffbe6b",
    rimStrength: 0.32,
    bloomIntensity: 0.3,
    bloomThreshold: 0.84,
    gradeLift: [0.016, 0.006, 0.022],
    gradeGamma: [1.02, 0.99, 0.97],
    gradeGain: [1.06, 1.0, 0.95],
    saturation: 1.26,
    vignette: 0.18,
    castSunShadow: true,
  },
  overcast_tension: {
    name: "overcast_tension",
    skyTop: "#4f6275",
    skyHorizon: "#8fa2b2",
    skyBottom: "#b9c5cf",
    fogColor: "#95a7b5",
    fogNear: 26,
    fogFar: 98,
    sunColor: "#dce6f2",
    sunIntensity: 1.35,
    sunDir: [-0.38, 0.78, 0.49],
    hemiSky: "#9cb0c2",
    hemiGround: "#545863",
    hemiIntensity: 0.9,
    ambientColor: "#cdd8e3",
    ambientIntensity: 0.4,
    cardAmbient: "#cfd6df",
    cardSun: "#eef4fa",
    cardRim: "#c5dcf2",
    rimStrength: 0.18,
    bloomIntensity: 0.16,
    bloomThreshold: 0.9,
    gradeLift: [0.01, 0.014, 0.022],
    gradeGamma: [0.98, 0.99, 1.02],
    gradeGain: [0.98, 1.0, 1.04],
    saturation: 1.08,
    vignette: 0.22,
    castSunShadow: true,
  },
  warm_workshop: {
    name: "warm_workshop",
    skyTop: "#271f3b",
    skyHorizon: "#533b5e",
    skyBottom: "#382840",
    fogColor: "#3b2a38",
    fogNear: 20,
    fogFar: 75,
    sunColor: "#ffcf8c",
    sunIntensity: 0.65,
    sunDir: [0.32, 0.82, 0.47],
    hemiSky: "#d99b66",
    hemiGround: "#47302c",
    hemiIntensity: 0.78,
    ambientColor: "#ecc6a4",
    ambientIntensity: 0.42,
    cardAmbient: "#d8b89e",
    cardSun: "#ffe8c8",
    cardRim: "#ffbf69",
    rimStrength: 0.36,
    bloomIntensity: 0.28,
    bloomThreshold: 0.84,
    gradeLift: [0.018, 0.01, 0.016],
    gradeGamma: [1.02, 1.0, 0.97],
    gradeGain: [1.05, 1.01, 0.95],
    saturation: 1.22,
    vignette: 0.22,
    castSunShadow: false,
  },
  moody_interior: {
    name: "moody_interior",
    skyTop: "#1a1830",
    skyHorizon: "#2d284d",
    skyBottom: "#1c1829",
    fogColor: "#241e38",
    fogNear: 18,
    fogFar: 68,
    sunColor: "#ffd199",
    sunIntensity: 0.45,
    sunDir: [0.25, 0.88, 0.4],
    hemiSky: "#7a6fa8",
    hemiGround: "#362630",
    hemiIntensity: 0.68,
    ambientColor: "#a89cc8",
    ambientIntensity: 0.35,
    cardAmbient: "#b8afd0",
    cardSun: "#ffe4bd",
    cardRim: "#ffbe73",
    rimStrength: 0.4,
    bloomIntensity: 0.32,
    bloomThreshold: 0.82,
    gradeLift: [0.015, 0.012, 0.026],
    gradeGamma: [1.0, 0.99, 1.02],
    gradeGain: [1.03, 1.0, 1.02],
    saturation: 1.2,
    vignette: 0.25,
    castSunShadow: false,
  },
  festival_dusk: {
    name: "festival_dusk",
    skyTop: "#2c2252",
    skyHorizon: "#b85678",
    skyBottom: "#f59d62",
    fogColor: "#5e3868",
    fogNear: 28,
    fogFar: 110,
    sunColor: "#ffae68",
    sunIntensity: 1.45,
    sunDir: [-0.52, 0.34, -0.78],
    hemiSky: "#9d6ec4",
    hemiGround: "#4f3245",
    hemiIntensity: 0.78,
    ambientColor: "#bfa8d9",
    ambientIntensity: 0.34,
    cardAmbient: "#cbb8de",
    cardSun: "#ffe2ba",
    cardRim: "#ffd06b",
    rimStrength: 0.42,
    bloomIntensity: 0.36,
    bloomThreshold: 0.8,
    gradeLift: [0.018, 0.01, 0.03],
    gradeGamma: [1.02, 1.0, 1.01],
    gradeGain: [1.05, 1.01, 1.02],
    saturation: 1.28,
    vignette: 0.2,
    castSunShadow: true,
  },
  moonlit_night: {
    name: "moonlit_night",
    skyTop: "#101935",
    skyHorizon: "#233663",
    skyBottom: "#30497a",
    fogColor: "#1d2d52",
    fogNear: 24,
    fogFar: 95,
    sunColor: "#9dc4ff",
    sunIntensity: 1.15,
    sunDir: [-0.45, 0.68, 0.57],
    hemiSky: "#587ec4",
    hemiGround: "#23263a",
    hemiIntensity: 0.65,
    ambientColor: "#7e9cd4",
    ambientIntensity: 0.32,
    cardAmbient: "#9cb0d9",
    cardSun: "#dceaff",
    cardRim: "#9ec9ff",
    rimStrength: 0.38,
    bloomIntensity: 0.34,
    bloomThreshold: 0.8,
    gradeLift: [0.01, 0.015, 0.032],
    gradeGamma: [0.99, 1.0, 1.04],
    gradeGain: [0.96, 1.0, 1.08],
    saturation: 1.18,
    vignette: 0.24,
    castSunShadow: true,
  },
  spotlight_reveal: {
    name: "spotlight_reveal",
    skyTop: "#181326",
    skyHorizon: "#332447",
    skyBottom: "#241934",
    fogColor: "#221833",
    fogNear: 16,
    fogFar: 64,
    sunColor: "#ffe2a8",
    sunIntensity: 0.8,
    sunDir: [0.15, 0.92, 0.36],
    hemiSky: "#7d689e",
    hemiGround: "#2e1f2b",
    hemiIntensity: 0.58,
    ambientColor: "#9c8ab8",
    ambientIntensity: 0.28,
    cardAmbient: "#b8a8cf",
    cardSun: "#fff0d4",
    cardRim: "#ffd875",
    rimStrength: 0.46,
    bloomIntensity: 0.36,
    bloomThreshold: 0.8,
    gradeLift: [0.014, 0.01, 0.024],
    gradeGamma: [1.01, 1.0, 1.01],
    gradeGain: [1.06, 1.02, 1.0],
    saturation: 1.26,
    vignette: 0.28,
    castSunShadow: false,
  },
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();

function lerpHex(a: string, b: string, k: number): string {
  _cA.set(a);
  _cB.set(b);
  _cA.lerp(_cB, k);
  return "#" + _cA.getHexString();
}

function lerp3(a: [number, number, number], b: [number, number, number], k: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

export function resolveLightPreset(
  a: LightPresetName,
  b?: LightPresetName,
  blend = 0
): LightPreset {
  const pa = LIGHT_PRESETS[a];
  if (!b || blend <= 0.001 || a === b) return pa;
  const pb = LIGHT_PRESETS[b];
  if (blend >= 0.999) return pb;
  const k = Math.max(0, Math.min(1, blend));
  const sd = lerp3(pa.sunDir, pb.sunDir, k);
  const len = Math.hypot(sd[0], sd[1], sd[2]) || 1;
  return {
    name: `${a}->${b}`,
    skyTop: lerpHex(pa.skyTop, pb.skyTop, k),
    skyHorizon: lerpHex(pa.skyHorizon, pb.skyHorizon, k),
    skyBottom: lerpHex(pa.skyBottom, pb.skyBottom, k),
    fogColor: lerpHex(pa.fogColor, pb.fogColor, k),
    fogNear: pa.fogNear + (pb.fogNear - pa.fogNear) * k,
    fogFar: pa.fogFar + (pb.fogFar - pa.fogFar) * k,
    sunColor: lerpHex(pa.sunColor, pb.sunColor, k),
    sunIntensity: pa.sunIntensity + (pb.sunIntensity - pa.sunIntensity) * k,
    sunDir: [sd[0] / len, sd[1] / len, sd[2] / len],
    hemiSky: lerpHex(pa.hemiSky, pb.hemiSky, k),
    hemiGround: lerpHex(pa.hemiGround, pb.hemiGround, k),
    hemiIntensity: pa.hemiIntensity + (pb.hemiIntensity - pa.hemiIntensity) * k,
    ambientColor: lerpHex(pa.ambientColor, pb.ambientColor, k),
    ambientIntensity: pa.ambientIntensity + (pb.ambientIntensity - pa.ambientIntensity) * k,
    cardAmbient: lerpHex(pa.cardAmbient, pb.cardAmbient, k),
    cardSun: lerpHex(pa.cardSun, pb.cardSun, k),
    cardRim: lerpHex(pa.cardRim, pb.cardRim, k),
    rimStrength: pa.rimStrength + (pb.rimStrength - pa.rimStrength) * k,
    bloomIntensity: pa.bloomIntensity + (pb.bloomIntensity - pa.bloomIntensity) * k,
    bloomThreshold: pa.bloomThreshold + (pb.bloomThreshold - pa.bloomThreshold) * k,
    gradeLift: lerp3(pa.gradeLift, pb.gradeLift, k),
    gradeGamma: lerp3(pa.gradeGamma, pb.gradeGamma, k),
    gradeGain: lerp3(pa.gradeGain, pb.gradeGain, k),
    saturation: pa.saturation + (pb.saturation - pa.saturation) * k,
    vignette: pa.vignette + (pb.vignette - pa.vignette) * k,
    castSunShadow: k < 0.5 ? pa.castSunShadow : pb.castSunShadow,
  };
}
