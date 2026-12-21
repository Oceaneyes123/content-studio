import * as T from 'three';
import {catalog,makeHair} from './catalog.js';

// First fit is the featured pairing. Only expose cuts with room under the crown.
export const fits={
  'Baseball cap':[3,1,22],
  'Bucket hat':[12,13,17],
  'Beanie':[7,11,14],
  'Straw hat':[17,13,16],
  "Chef's hat":[2,1,3],
  'Hairnet':[3,1,22],
  'Construction helmet':[1,3,22],
  'Uniform cap':[22,1,3],
  'Hair clips':[11,13,14],
  'Ribbon':[21,17],
  'Headband':[13,12,14],
  'Scrunchie':[15,16]
};

export function makeLook(name,id=fits[name]?.[0]){
  if(!Object.hasOwn(fits,name)||!fits[name].includes(id)) throw new Error('Unsupported pairing: '+name+' / '+id);
  const look=makeHair(catalog[id]);
  look.name=name;
  const g=new T.Group();
  g.name='Accessory';
  look.add(g);
  const {PI,sin,cos}=Math;
  const navy=0x172746,gold=0xffb328,ivory=0xfff1cf,red=0xd93648;
  function add(geometry,color,x=0,y=0,z=0){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide}));
    mesh.position.set(x,y,z);
    g.add(mesh);
    return mesh;
  }
  function oval(color,x,y,z,w,h,d){
    const mesh=add(new T.SphereGeometry(1,40,24),color,x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  function shell(color,points){
    return add(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),80),color);
  }
  function ring(color,r,y,width){
    const mesh=add(new T.TorusGeometry(r,width,12,80),color,0,y);
    mesh.rotation.x=PI/2;
    return mesh;
  }
  function seam(color,points,width){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return add(new T.TubeGeometry(path,48,width,10),color);
  }
  function arc(fn,n=32){
    return Array.from({length:n+1},(_,i)=>fn(i*PI/n));
  }
  function dome(color,r,h){
    return shell(color,arc(a=>[r*cos(a/2),h*sin(a/2)]));
  }
  if(Object.keys(fits).indexOf(name)<8){
    g.position.y=.206;
    g.rotation.x=-.14;
  }
  const surface=look.getObjectByName('Silhouette');
  const ray=new T.Raycaster();
  function fitted(x,y,z,offset){
    const direction=new T.Vector3(x,y,z).normalize();
    const skull=1/Math.hypot(direction.x/.555,direction.y/.508,direction.z/.502);
    ray.set(direction.clone().multiplyScalar(2),direction.clone().negate());
    const hit=ray.intersectObject(surface,false)[0];
    let radius=hit ? Math.max(skull,2-hit.distance) : skull;
    // Bridge the small valleys between the textured fringe like stretched mesh.
    if(name==="Hairnet" && id===3){
      const forehead=T.MathUtils.smoothstep(direction.z,.12,.61);
      radius=Math.max(radius,skull+.083*forehead);
    }
    return direction.multiplyScalar(radius+offset).toArray();
  }
  switch(name){
    case 'Baseball cap':
      dome(red,.635,.484);
      oval(0x992638,0,0,.523,.501,.042,.439);
      ring(0xb42336,.629,.008,.018);
      oval(0x992638,0,.484,0,.063,.033,.063);
      for(const s of [-1,1]) seam(0xb42336,arc(a=>[s*.33*cos(a/2),.483*sin(a/2),.544*cos(a/2)]),.008);
      oval(ivory,0,.186,.586,.097,.094,.023).rotation.x=-.46;
      break;
    case 'Bucket hat':
      g.position.y=.266;
      shell(0x279a99,[[.834,-.094],[.822,-.052],[.703,.078],[.651,.46],[.599,.493],[0,.493]]);
      ring(0x176469,.832,-.088,.018);
      for(const y of [.109,.158]) ring(ivory,.713-y*.134,y,.012);
      break;
    case 'Beanie':
      dome(0xe37b28,.742,.606);
      for(let i=0;i<32;i++){
        const a=i*PI/16;
        seam(0xc05a20,arc(t=>[.741*cos(t/2)*cos(a),.605*sin(t/2),.741*cos(t/2)*sin(a)]),.009);
      }
      shell(0xffa134,[[.7,-.063],[.757,-.047],[.762,.098],[.738,.131],[.691,.13]]);
      oval(ivory,0,.64,0,.132,.127,.132);
      break;
    case 'Straw hat':
      dome(0xe9aa4d,.667,.496);
      oval(0xf3bb59,0,0,0,1.003,.053,.965);
      for(let i=0;i<6;i++) ring(0xd89339,.686+i*.049,.04-.004*i,.009);
      shell(0xae3928,[[.672,.032],[.643,.155]]);
      break;
    case "Chef's hat":
      shell(ivory,[[.67,0],[.692,.327],[.618,.4]]);
      ring(0xe4cfae,.669,.017,.016);
      for(let i=0;i<9;i++) oval(0xfff9eb,.49*cos(i*2*PI/9),.481,.49*sin(i*2*PI/9),.285,.242,.285);
      oval(0xfff9eb,0,.576,0,.534,.215,.534);
      break;
    case 'Hairnet': {
      // Fit the elastic, fabric and stitching to the same scalp surface.
      g.position.y=0;
      g.rotation.x=0;
      function netPoint(a,t,offset){
        const p=t*(1.41-.39*sin(a));
        return fitted(sin(p)*cos(a),cos(p),sin(p)*sin(a),offset);
      }
      const fabric=dome(0x74c6d6,1,1);
      const pos=fabric.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const a=Math.atan2(pos.getZ(i),pos.getX(i));
        pos.setXYZ(i,...netPoint(a,Math.acos(pos.getY(i))*2/PI,.018));
      }
      fabric.geometry.computeVertexNormals();
      fabric.material.transparent=true;
      fabric.material.opacity=.52;
      fabric.material.depthWrite=false;
      for(let i=0;i<14;i++) for(const s of [-1,1]){
        seam(0xb5eff2,arc(t=>netPoint(i*PI/7+s*t*.69,t/PI,.022)),.006);
      }
      seam(0x66b9ce,arc(t=>netPoint(2*t,1,.009),96),.018);
      break;
    }
    case 'Construction helmet':
      dome(gold,.663,.533);
      oval(gold,0,0,.091,.738,.054,.813);
      for(const x of [-.216,0,.216]) seam(0xffbf2b,arc(t=>[x,(.536-x*x*.67)*sin(t),(.648-x*x*.8)*cos(t)]),.044);
      ring(0xf09415,.66,.065,.022);
      break;
    case 'Uniform cap':
      shell(navy,[[.621,0],[.637,.157],[.771,.323],[.749,.391],[0,.44]]);
      oval(0x101626,0,-.014,.474,.521,.046,.422);
      ring(gold,.64,.143,.018);
      oval(gold,0,.255,.727,.088,.098,.031).rotation.x=.66;
      break;
    case 'Hair clips':
      for(let i=0;i<2;i++){
        const a=.83+i*.166;
        const clip=oval(i?gold:0xff627c,-.621*sin(a),.349-i*.078,.574*cos(a),.136,.037,.035);
        clip.rotation.set(-.45,-a,-.36,'YXZ');
      }
      break;
    case 'Ribbon':
      for(const s of [-1,1]){
        const x=s*(id===21?.422:.533), y=id===21?.467:-.281,z=id===21?.26:.089;
        for(const d of [-1,1]){
          oval(red,x+d*.093,y+.018,z,.105,.081,.054).rotation.z=d*.32;
          oval(red,x+d*.058,y-.084,z-.012,.042,.104,.026).rotation.z=d*.43;
        }
        oval(0xff7280,x,y,z+.03,.053,.059,.047);
      }
      break;
    case 'Headband':
      seam(0x9752dc,arc(a=>fitted(cos(a),sin(a),.15,.006),64),.023);
      break;
    case 'Scrunchie': {
      const high=id===15;
      g.position.set(high?.071:-.075,high?.527:-.244,high?-.528:-.537);
      g.rotation.x=high?1.03:2.33;
      for(let i=0;i<16;i++) oval(i%2?0xfc668d:0xd73d76,.235*cos(i*PI/8),.235*sin(i*PI/8),0,.079,.078,.069);
      break;
    }
  }
  return look;
}

