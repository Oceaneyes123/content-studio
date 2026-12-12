import {Box3, MathUtils, Ray, Vector3} from "three";

type Point = [number,number,number];
export const SAFE = {
  shorts: [.09,.19,.11,.23], reels: [.08,.18,.12,.24], tiktok: [.08,.21,.1,.25],
  clean: [.075,.075,.11,.11],
} as const; // conservative authoring guides: left, right, top, bottom

export interface Framing {
  platform: keyof typeof SAFE;
  points: (seconds:number)=>Point[];
  obstacles?: [Point,Point][];
  maxFov?: number;
}

// Solve in camera space at 9:16. Pull forward before an authored blocker,
// then widen just enough to fit the marked head, hands and/or product edges.
export function fit(pos:Vector3,target:Vector3,fov:number,frame:Framing,seconds:number) {
  const axis = target.clone().sub(pos).normalize();
  const ray = new Ray(target,axis.clone().negate());
  for (const [low,high] of frame.obstacles ?? []) {
    const hit = ray.intersectBox(new Box3(new Vector3(...low),new Vector3(...high)).expandByScalar(.23),new Vector3());
    if (hit && hit.distanceTo(target)<pos.distanceTo(target)) pos.copy(hit);
  }
  const right = new Vector3().crossVectors(axis,new Vector3(0,1,0)).normalize();
  const up = new Vector3().crossVectors(right,axis);
  const [l,r,t,b] = SAFE[frame.platform];
  let slope = Math.tan(MathUtils.degToRad(fov/2));
  for (const point of frame.points(seconds)) {
    const p = new Vector3(...point).sub(pos);
    const x = p.dot(right)*16/9, y = p.dot(up), z = p.dot(axis);
    if (z <= .2) throw Error("Framing point behind near plane");
    slope = Math.max(slope,Math.abs(x)/z/(1-2*(x<0?l:r)),Math.abs(y)/z/(1-2*(y<0?b:t)));
  }
  return Math.min(frame.maxFov ?? 72,MathUtils.radToDeg(2*Math.atan(slope)));
}

export function verticalFov(mm:number, sensorHeight=36) {
  if (!(mm>0 && sensorHeight>0)) throw Error("Lens and sensor dimensions must be positive");
  return MathUtils.radToDeg(2*Math.atan(sensorHeight/(2*mm)));
}
