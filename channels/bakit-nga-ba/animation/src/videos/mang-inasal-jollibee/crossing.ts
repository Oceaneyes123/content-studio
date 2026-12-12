import {MathUtils} from "three";

// Single source of truth for blocking and camera tracking.
export function crossing(t: number, i: number) {
  const progress = MathUtils.smootherstep(t, 40.45 + i*.68, 42.30 + i*.68);
  const stride = Math.sin(progress*Math.PI);
  return {
    x: MathUtils.lerp(-.66+i*.073, .68-i*.068, progress),
    z: MathUtils.lerp(.28,.245,progress) + i*.108 + stride*.34,
    y: .051 + .018*Math.abs(Math.sin(t*14+i))*stride,
    yaw: Math.PI + stride*1.32,
  };
}
