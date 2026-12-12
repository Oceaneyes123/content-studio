export {
  GradeEffect,
  GRADE_DAY2,
  GRADE_GOLDEN2,
  type GradeParams,
} from "../../shared/grade";
import {
  GRADE_DAY2,
  GRADE_GOLDEN2,
  type GradeParams,
} from "../../shared/grade";
import type { LightPresetName } from "../lighting/presets";

export const GRADE_INTERIOR: GradeParams = {
  ky: [0, 0.095, 0.255, 0.56, 0.815, 0.94, 1],
  sat: [0.98, 1.12, 1.14],
  tintS: [0.018, 0.004],
  tintM: [0.004, 0.004],
  tintH: [-0.01, 0.005],
  vig: [0.22, 0.42],
};

export const GRADE_NIGHT: GradeParams = {
  ky: [0, 0.085, 0.235, 0.52, 0.785, 0.925, 1],
  sat: [0.94, 1.06, 1.1],
  tintS: [0.025, -0.006],
  tintM: [0.012, -0.004],
  tintH: [0.0, 0.0],
  vig: [0.26, 0.38],
};

export const PRESET_GRADES: Record<LightPresetName, GradeParams> = {
  bright_day: GRADE_DAY2,
  window_day: GRADE_DAY2,
  golden_hour: GRADE_GOLDEN2,
  overcast_tension: {
    ky: [0, 0.095, 0.26, 0.56, 0.81, 0.94, 1],
    sat: [0.92, 0.96, 1.0],
    tintS: [0.022, -0.008],
    tintM: [0.012, -0.004],
    tintH: [0.004, 0],
    vig: [0.2, 0.42],
  },
  warm_workshop: GRADE_INTERIOR,
  moody_interior: {
    ky: [0, 0.09, 0.24, 0.53, 0.79, 0.93, 1],
    sat: [0.95, 1.06, 1.08],
    tintS: [0.02, -0.002],
    tintM: [-0.004, 0.004],
    tintH: [-0.01, 0.006],
    vig: [0.25, 0.4],
  },
  festival_dusk: {
    ky: [0, 0.088, 0.24, 0.54, 0.81, 0.935, 1],
    sat: [1.02, 1.14, 1.16],
    tintS: [0.024, 0.004],
    tintM: [0.006, 0.002],
    tintH: [-0.01, 0.006],
    vig: [0.2, 0.42],
  },
  moonlit_night: GRADE_NIGHT,
  spotlight_reveal: {
    ky: [0, 0.082, 0.23, 0.52, 0.8, 0.935, 1],
    sat: [0.96, 1.1, 1.12],
    tintS: [0.022, 0.0],
    tintM: [0.0, 0.002],
    tintH: [-0.01, 0.006],
    vig: [0.28, 0.4],
  },
};
