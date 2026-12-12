import type {BrowPose, EyePose, MouthPose} from "./turnaround";

function pose(brow: BrowPose, eye: EyePose, mouth: MouthPose, tilt: number, lean: number, sweatDrop = false) {
  return {brow, eye, mouth, tilt, lean, sweatDrop};
}

export const EXPRESSIONS = {
  curiosity: pose("raised","open","smile", .11, .035),
  confusion: pose("skeptical","open","neutral", -.16, .02),
  suspicion: pose("skeptical","squint","concentrate", .07, -.03),
  excitement: pose("raised","happyArc","openLaugh", -.08, .05),
  realization: pose("raised","wide","aweO", -.04, -.065),
  embarrassment: pose("sad","open","grinTeeth", .14, .04, true),
  disbelief: pose("skeptical","wide","neutral", -.12, -.05),
  panic: pose("sad","wide","aweO", .08, -.08, true),
  satisfaction: pose("neutral","happyArc","smile", .05, -.02),
  concentration: pose("furrowed","open","concentrate", -.035, .03),
} as const;
export type ExpressionName = keyof typeof EXPRESSIONS;
export interface Reaction {
  emotion: ExpressionName;
  delay?: number;
  attack?: number;
  intensity?: number;
  settleTo?: ExpressionName;
  settleAfter?: number;
}

const ease = (t: number) => {
  const u = Math.min(1, Math.max(0,t));
  return u*u*(3-2*u);
};

// Discrete ink shapes switch under the entry blink. Head and body follow separately.
export function expressionAt(cue: Reaction, elapsed: number, duration: number) {
  const age = elapsed - (cue.delay ?? 0);
  const strength = Math.min(1,Math.max(0,cue.intensity ?? 1));
  if (age < 0 || elapsed >= duration || !strength) return undefined;
  const attack = Math.max(.04,cue.attack ?? .18);
  const hold = Math.max(attack,cue.settleAfter ?? .68);
  const blend = cue.settleTo ? ease((age-hold)/.22) : 0;
  const a = EXPRESSIONS[cue.emotion];
  const b = EXPRESSIONS[cue.settleTo ?? cue.emotion];
  const release = strength * ease((duration-elapsed)/.16);
  return {
    ...(blend < .5 ? a : b),
    browBlend: {from:a.brow, to:b.brow, mix:blend},
    mouthScale: .65+.35*ease(age/attack)-.44*Math.sin(Math.PI*blend),
    tilt: (a.tilt+(b.tilt-a.tilt)*blend)*ease(age/attack)*release,
    lean: (a.lean+(b.lean-a.lean)*blend)*ease((age-.05)/attack)*release,
    blink: age < .055 || (blend > .35 && blend < .65),
  };
}
