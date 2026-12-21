import {DoubleSide,MathUtils,Float32BufferAttribute} from 'three';

// Response time in seconds, then maximum turn and nod deflection in radians.
const profiles={
  1:['fixed',0,0,0],2:['fringe',.075,.055,.025],3:['fringe',.07,.048,.026],
  4:['tips',.09,.13,.075],5:['fringe',.06,.028,.014],
  7:['fringe',.135,.165,.07],8:['fringe',.145,.175,.083],10:['fringe',.09,.07,.036],
  11:['drape',.155,.24,.075],12:['drape',.13,.19,.062],
  13:['drape',.21,.36,.102],14:['drape',.235,.43,.125],
  15:['high',.245,.48,.29],16:['low',.21,.39,.25],17:['braids',.18,.29,.148],
  19:['bun',.12,.088,.052],20:['bun',.085,.045,.028],21:['bun',.115,.08,.051],
  22:['fixed',0,0,0],23:['fixed',0,0,0],24:['curls',.105,.07,.064]
};

const smooth=MathUtils.smoothstep;
function weight(kind,scalp,x,y,z){
  if(kind==='fringe') return smooth(z,.04,.42)*smooth(y,-.08,.2)*(1-smooth(y,.34,.61));
  if(kind==='drape') return 1-smooth(y,-.75,.01);
  if(scalp) return 0;
  switch(kind){
    case 'high': return smooth(-z,.53,.85)*(.4+.6*(1-smooth(y,-.39,.49)));
    case 'low': return 1-smooth(y,-.95,-.29);
    case 'braids': return 1-smooth(y,-.85,-.3);
    case 'bun': return .65;
    case 'tips': return smooth(y,.46,.82);
    case 'curls': return smooth(y,.25,.64);
    default: return 0;
  }
}

// Build local-space blend shapes once. Leave the anchor and fitted accessory rigid.
export function bindMotion(model,hair,accessory){
  const [kind,delay,turn,nod]=profiles[hair];
  const parts=[];
  if(kind==='drape') model.getObjectByName('Silhouette').material.side=DoubleSide;
  if(delay && !(accessory && kind==='fringe')){
    for(const mesh of model.children){
      if(!mesh.isMesh) continue;
      const scalp=mesh.name==='Silhouette';
      if(scalp && kind!=='fringe' && kind!=='drape') continue;
      const point=mesh.geometry.attributes.position;
      const yaw=[],pitch=[];
      mesh.updateMatrix();
      const inverse=mesh.matrix.clone().invert();
      const local=mesh.position.clone();
      const pivotY=kind==='high'?.49:kind==='low'?-.28:kind==='braids'?-.28:0;
      const pivotZ=kind==='high'?-.54:kind==='low'?-.56:0;
      let active=false;
      for(let i=0;i<point.count;i++){
        local.fromBufferAttribute(point,i).applyMatrix4(mesh.matrix);
        const {x,y,z}=local;
        const w=weight(kind,scalp,x,y,z);
        if(w>0) active=true;
        // Tangents about the attachment point, transformed back to mesh coordinates.
        for(const axis of [yaw,pitch]){
          if(axis===yaw) local.set(x+w*(kind==='low'||kind==='high'?z:z-pivotZ),y,z-w*x);
          else local.set(x,y-w*(z-pivotZ),z+w*(y-pivotY));
          local.applyMatrix4(inverse);
          axis.push(local.x-point.getX(i),local.y-point.getY(i),local.z-point.getZ(i));
        }
      }
      if(!active) continue;
      if(!scalp) mesh.geometry=mesh.geometry.clone();
      mesh.geometry.morphTargetsRelative=true;
      mesh.geometry.morphAttributes.position=[yaw,pitch].map(values=>new Float32BufferAttribute(values,3));
      mesh.updateMorphTargets();
      parts.push(mesh);
    }
  }
  // Finite pose history gives a damped rebound without state from previous frames.
  return (seconds,poseAt)=>{
    if(!parts.length) return;
    const sample=k=>poseAt(Math.max(0,seconds-k*delay));
    const now=sample(0),last=sample(1),older=sample(2),oldest=sample(3);
    function lag(axis,gain){
      const delta=(a,b)=>MathUtils.euclideanModulo(a[axis]-b[axis]+Math.PI,2*Math.PI)-Math.PI;
      return Math.tanh(gain*(delta(last,now)-.42*delta(older,last)+.11*delta(oldest,older)));
    }
    const swing=turn*lag('yaw',1.6), bounce=nod*lag('pitch',5);
    for(const mesh of parts){
      mesh.morphTargetInfluences[0]=swing;
      mesh.morphTargetInfluences[1]=bounce;
    }
  };
}
