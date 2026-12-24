import * as T from "three";

// Deterministic, smooth, timeline-continuous virtual handheld camera.
// The base camera composition remains the director's authored recipe.
export function applyHandheld(camera, position, target, time, strength=1) {
 const t=time, s=Math.max(.18,Math.min(1.2,strength));
 const wave=(a,b,c,p=0)=>.63*Math.sin(t*a+p)+.25*Math.sin(t*b+1.9+p)+.12*Math.sin(t*c+.7+p);
 camera.position.copy(position);
 camera.lookAt(target);
 const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
 const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
 const forward=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
 const offset=right.clone().multiplyScalar(s*.032*wave(.73,1.67,3.11,.3))
  .addScaledVector(up,s*.019*wave(.91,2.21,3.79,1.3))
  .addScaledVector(forward,s*.025*wave(.49,1.41,2.93,2.3));
 camera.position.add(offset);
 // A small stabilized aim adjustment retains the focal point, with restrained pitch/yaw/roll.
 camera.lookAt(target.clone().addScaledVector(right,s*.019*wave(.61,1.47,3.83,3.2))
                            .addScaledVector(up,s*.011*wave(.83,1.93,4.17,2.4)));
 camera.rotateZ(s*.0018*wave(.71,1.51,3.21,1.6));
 camera.updateMatrixWorld(true);
 return {offset:offset.toArray(),strength:s,position:camera.position.toArray(),quaternion:camera.quaternion.toArray()};
}
