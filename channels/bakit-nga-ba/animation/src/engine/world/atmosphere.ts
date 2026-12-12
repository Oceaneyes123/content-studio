import * as T from "three";

// Call once per set. Keep animated meshes outside static batches.
export function windowLight(parent:T.Group, position:[number,number,number], target:[number,number,number]) {
  const light=new T.SpotLight("#f9fcff",8,12,.58,.54,1.5);
  light.position.set(...position);
  light.target.position.set(...target);
  light.castShadow=true;
  light.shadow.mapSize.set(512,512);
  parent.add(light,light.target);
  const bounce=new T.PointLight("#e6f1ff",1.4,4,2);
  bounce.position.set(...target);
  bounce.position.y+=.35;
  parent.add(bounce);
  return (t:number)=>{
    light.position.x=position[0]+.16*Math.sin(t*.52);
    bounce.intensity=1.4+.1*Math.sin(t*.52);
  };
}

export function atmosphere(parent:T.Group,origin:[number,number,number],count=36) {
  const positions=new T.BufferAttribute(new Float32Array(count*3),3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",positions);
  const dust=new T.Points(geometry,new T.PointsMaterial({
    size:.012,color:"#fffbe5",opacity:.42,transparent:true,depthWrite:false,
  }));
  dust.position.set(...origin);
  dust.frustumCulled=false;
  parent.add(dust);
  return (seconds:number)=>{
    for(let i=0;i<count;i++) positions.setXYZ(i,Math.sin(i*5.1+seconds*.21),
      (i*.79+seconds*.08)%2,Math.cos(i*7.7+seconds*.13));
    positions.needsUpdate=true;
  };
}

export function ripple(parent:T.Group,point:[number,number,number]) {
  const ring=new T.Mesh(new T.RingGeometry(.94,1,40),
    new T.MeshBasicMaterial({color:"#ccfaff",transparent:true,depthWrite:false}));
  ring.position.set(...point);
  ring.rotation.x=-Math.PI/2;
  parent.add(ring);
  return (progress:number)=>{
    ring.visible=progress>=0 && progress<1;
    ring.scale.setScalar(.05+.65*Math.max(0,progress));
    ring.material.opacity=.55*(1-T.MathUtils.clamp(progress,0,1));
  };
}
