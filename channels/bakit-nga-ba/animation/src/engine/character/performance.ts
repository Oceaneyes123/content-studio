import type {ActionBeat} from "../choreo/timeline";
import type {ExpressionName} from "./expressions";
import type {Vector3} from "three";

export function kneeDrop(bend: ActionBeat["kneeBend"], u: number) {
  if (!bend) return 0;
  const [from, to] = bend;
  return 145 * Math.max(0, Math.min(1, from + (to - from) * u ** 2 * (3 - 2 * u)));
}

/** Intersect the sight line through a prop with the upright character card. */
export function cardContact(camera: Vector3, feet: Vector3, socket: Vector3) {
  const normal = camera.clone().sub(feet).setY(0).normalize();
  const ray = socket.clone().sub(camera);
  const distance = camera.clone().sub(feet).dot(normal);
  const hit = ray.multiplyScalar(distance / Math.max(.001, -ray.dot(normal)))
    .add(camera).sub(feet);
  return {x: hit.x * normal.z - hit.z * normal.x, y: hit.y};
}

export type BodyLanguage = "listen"|"recoil"|"celebrate"|"hesitate"|"inspect";
const gestures = {
  listen: [.03,.08,.01], recoil: [-.11,-.09,-.06],
  celebrate: [.03,.07,.09], hesitate: [-.035,.13,-.025], inspect: [.085,-.1,.018],
};
export function posture(kind:BodyLanguage,u:number) {
  const [lean,tilt,stretch]=gestures[kind];
  const amount=Math.sin(Math.PI*u)*(1-.32*Math.cos(3*Math.PI*u));
  return {lean:lean*amount,tilt:tilt*amount,stretch:stretch*amount};
}

export function responseChain(at:number,emotions:ExpressionName[],lookAt:ActionBeat["lookAt"],delay=.21):ActionBeat[] {
  return emotions.map((emotion,i)=>({
    startSec:at+i*delay,endSec:at+i*delay+1.2,gesture:"nod",lookAt,
    reaction:{emotion},body:"listen",
  }));
}
