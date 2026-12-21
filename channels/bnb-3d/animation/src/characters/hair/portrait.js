import * as T from 'three';
export function portraitRig(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setSize(440,392);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1.1,1.1,.98,-.98,.1,20);
  camera.position.set(0,.56,5);
  camera.lookAt(0,.05,0);
  scene.add(new T.HemisphereLight(0xfffaff,0xffcfbf,1.57));
  for(const [x,y,z,p] of [[-3,5,4,2.16],[3,3,-3,3.4]]){
    const light=new T.DirectionalLight(0xfff2dc,p);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const bust=new T.Group();
  scene.add(bust);
  const skin=0xe8955f,ink=0x271925;
  function ball(color,x,y,z,w,h,d){
    const m=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({color}));
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    bust.add(m);
  }
  ball(0x237d83,0,-.965,0,.443,.547,.319);
  ball(0xffdc84,0,-.59,0,.24,.14,.248);
  ball(skin,0,0,0,.555,.508,.502);
  for(const s of [-1,1]){
    ball(skin,s*.533,-.043,0,.092,.128,.086);
    ball(0xab493c,s*.576,-.043,.04,.036,.064,.042);
    ball(ink,s*.186,0,.482,.044,.079,.027);
    ball(0xffffff,s*.186+.01,.026,.507,.012,.012,.012);
    ball(ink,s*.188,.157,.453,.107,.027,.027);
  }
  const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.085,-.18,.464),new T.Vector3(0,-.252,.451),new T.Vector3(.085,-.18,.464));
  bust.add(new T.Mesh(new T.TubeGeometry(smile,24,.013,10),new T.MeshStandardMaterial({color:ink})));
  return {renderer,scene,camera,bust};
}
