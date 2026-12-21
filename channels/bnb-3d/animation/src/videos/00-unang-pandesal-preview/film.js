import {Group,MathUtils} from 'three';
import {bakery} from '../bakery/bakery.js';
import {applyAppearance} from '../../characters/appearance.js';
import sheet from './appearance.json';

export function poseAt(t,side){
  const ease=(a,b)=>MathUtils.smootherstep(t,a,b);
  const look=ease(.35,1.13)-ease(8.47,9.33);
  const bread=ease(2.4,3.25)-ease(5.72,6.35);
  const nod=side===1 ? 7.12 : 1.72;
  const yes=ease(nod,nod+.27)-ease(nod+.27,nod+.59);
  return {
    yaw:side*(.27-1.28*look+.59*bread),
    pitch:.05+.275*bread+.234*yes,
  };
}

export function dress(head,side){
  // The original bakery skull is slightly larger than the channel reference.
  const fit=new Group();
  fit.scale.set(1.09,1.12,1.09);
  head.add(fit);
  const hair=applyAppearance(fit,sheet,side===1?'lina':'mang-ben');
  const sample=t=>poseAt(t,side);
  return t=>{
    const {pitch,yaw}=sample(t);
    head.rotation.set(pitch,yaw,.035*side,'YXZ');
    hair.updateMotion(t,sample);
  };
}

export function pandesal(canvas){
  return bakery(canvas,{
    sign:'UNANG PANDESAL',dress,
    keys:[
      [0,0,2.35,9.55,0,2.09,0],
      [1.24,.43,2.43,5.55,1.055,2.16,0],
      [2.18,-.49,2.49,5.75,-.83,2.16,0],
      [3.32,-.63,2.31,5.35,-.75,2.07,.32],
      [4.62,0,2.3,7.55,0,1.96,.22],
      [5.55,0,2.23,7.75,0,1.96,.22],
      [6.89,.31,2.48,5.47,1.075,2.15,0],
      [7.98,.36,2.38,5.55,1.075,2.08,0],
      [10,0,2.35,9.55,0,2.09,0]
    ]
  });
}
