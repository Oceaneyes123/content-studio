import type {ActionBeat} from "../choreo/timeline";
import type {ExpressionName} from "./expressions";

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
