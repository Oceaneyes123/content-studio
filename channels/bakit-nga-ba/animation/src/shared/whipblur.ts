// Directional whip-pan motion blur Effect for postprocessing (zero-cost bypass when uDir is near 0).
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform, Vector2 } from "three";

const frag = /* glsl */ `
uniform vec2 uDir;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float mag = length(uDir);
  if (mag < 0.0001) {
    outputColor = inputColor;
    return;
  }
  vec3 acc = vec3(0.0);
  const int TAPS = 12;
  for (int i = 0; i < TAPS; i++) {
    float t = (float(i) / float(TAPS - 1)) - 0.5;
    vec2 suv = clamp(uv + uDir * t, vec2(0.001), vec2(0.999));
    acc += texture2D(inputBuffer, suv).rgb;
  }
  outputColor = vec4(acc / float(TAPS), inputColor.a);
}`;

export class WhipBlurEffect extends Effect {
  constructor() {
    super("WhipBlurEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([["uDir", new Uniform(new Vector2(0, 0))]]),
    });
  }

  set dir(v: [number, number] | Vector2) {
    const u = this.uniforms.get("uDir")!.value as Vector2;
    if (Array.isArray(v)) u.set(v[0], v[1]);
    else u.copy(v);
  }

  get dir(): Vector2 {
    return this.uniforms.get("uDir")!.value as Vector2;
  }
}

/** Converts frame-to-frame camera/screen delta into a clamped UV blur vector. */
export function whipVectorFromDelta(
  dx: number,
  dy: number,
  threshold = 0.012,
  gain = 0.65,
  maxBlur = 0.045,
): [number, number] {
  const len = Math.hypot(dx, dy);
  if (len <= threshold) return [0, 0];
  const strength = Math.min(maxBlur, (len - threshold) * gain);
  return [(dx / len) * strength, (dy / len) * strength];
}
