import * as T from 'three';
import {applyAppearance} from '../../characters/appearance.js';
import sheet from './appearance.json';

const {sin,cos,PI}=Math;
const ease=T.MathUtils.smootherstep;
const ink=0x321f36,cream=0xfff0cc,red=0xe63844,gold=0xffba26,teal=0x127584;
export function saranggola(canvas){
  const render=new T.WebGLRenderer({canvas,antialias:true});
  render.setSize(canvas.width,canvas.height,false);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,9/16,.05,65);
  scene.background=new T.Color(0x7ad6f7);
  scene.fog=new T.Fog(0xb8e9ef,11,29);
  scene.add(new T.HemisphereLight(0xfffaff,0xffdeb8,1.79));
  const sun=new T.DirectionalLight(0xffefc8,2.15);
  sun.position.set(-4,7,4);
  scene.add(sun);
  const sphere=new T.SphereGeometry(1,32,22);
  const materials=new Map();
  function add(parent,obj,x=0,y=0,z=0){
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const group=(p,...xyz)=>add(p,new T.Group(),...xyz);
  function mesh(p,geo,c,...xyz){
    if(!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,side:T.DoubleSide}));
    return add(p,new T.Mesh(geo,materials.get(c)),...xyz);
  }
  function ball(p,c,x,y,z,w,h=w,d=w){
    const m=mesh(p,sphere,c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  const unit=new T.CylinderGeometry(1,1,1,16);
  function connect(m,a,b,r){
    const dir=b.clone().sub(a);
    m.position.lerpVectors(a,b,.5);
    m.scale.set(r,dir.length(),r);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  }
  function rod(p,c,r,a,b){
    const m=mesh(p,unit,c);
    connect(m,new T.Vector3(...a),new T.Vector3(...b),r);
    return m;
  }
  // Rice fields, distant cone and palms.
  ball(scene,0x90c940,0,-.52,0,24,.52,22);
  mesh(scene,new T.ConeGeometry(6.1,6.8,48),0x437e8c,-1,3,-15);
  for(let i=-6;i<=6;i++){
    ball(scene,0x418c64,i*2,.08,-8,2.4,1.22+.47*cos(i*4),1.8);
    ball(scene,0xf6be38,i*2,.06,-4,1.6,.32,.9);
    const cloud=group(scene,i*4,6.8+2*sin(i*13),-10);
    for(let j=-2;j<=2;j++) ball(cloud,0xfff9e3,j*.45,0,0,.77,.64-.095*j*j,.54);
  }
  for(const s of [-1,1]){
    const palm=group(scene,2.68*s,0,-3.8);
    palm.rotation.z=s*.14;
    rod(palm,0x874331,.11,[0,0,0],[0,4,0]);
    for(let i=0;i<9;i++){
      const leaf=group(palm,0,4,0);
      leaf.rotation.y=i*2.4;
      ball(leaf,0x217c50,.69,.125,0,.86,.14,.31).rotation.z=.39*sin(i*5);
    }
    for(let i=0;i<3;i++)ball(palm,0x94502d,i*.16-.16,3.89,.17,.134);
  }
  for(let i=0;i<65;i++){
    const x=3*sin(i*19),z=-1.4+1.2*cos(i*7);
    if(Math.abs(x)<1.44) continue;
    ball(scene,0x479d43,x,.095,z,.046,.175,.042).rotation.z=.53*sin(i);
    if(i%3===0)ball(scene,gold,x,.26,z,.071);
  }
  function actor(side,id,skin,shirt){
    const maya=side<0;
    const body=group(scene,.77*side,0,0);
    ball(body,0x629536,0,.004,0,.55,.018,.315);
    for(const s of [-1,1]){
      rod(body,ink,.078,[s*.184,.16,0],[s*.16,.87,0]);
      ball(body,cream,s*.184,.115,.065,.149,.115,.223);
      ball(body,0x29506b,s*.159,.694,0,.213,.237,.258);
    }
    ball(body,shirt,0,1.116,0,.417,.552,.319);
    for(const s of [-1,1]){
      ball(body,shirt,s*.347,1.324,0,.163,.175,.17);
      ball(body,cream,s*.095,1.489,.213,.132,.076,.055).rotation.z=s*.43;
    }
    for(let i=0;i<3;i++) ball(body,cream,0,1.32-i*.131,.309,.025);
    rod(body,ink,.05,[side*.36,1.29,0],[side*.462,.88,.124]);
    ball(body,skin,side*.462,.88,.124,.105);
    const arm=mesh(body,unit,ink);
    const hand=ball(body,skin,0,0,0,.112);
    const shoulder=new T.Vector3(-side*.37,1.32,.025);
    const head=group(body,0,2.036,0);
    ball(head,skin,0,0,0,.555,.508,.502);
    const eyes=[];
    for(const s of [-1,1]){
      ball(head,skin,s*.533,-.043,0,.092,.128,.086);
      const eye=group(head,s*.186,0,.477);
      eyes.push(eye);
      ball(eye,ink,0,0,0,.046,.082,.029);
      ball(eye,cream,.011,.03,.026,.013);
      ball(head,ink,s*.184,.153,.453,.098,.023,.025).rotation.z=s*.097;
    }
    const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.1,-.151,.466),new T.Vector3(0,-.251,.453),new T.Vector3(.1,-.151,.466));
    mesh(head,new T.TubeGeometry(smile,18,.015,8),ink);
    const hair=applyAppearance(head,sheet,id);
    function pose(t){
      const glance=ease(t,.36,1.19)-ease(t,3.21,4.02);
      const rise=ease(t,3.4,4.88)-ease(t,8.31,9.5);
      const follow=sin(t*2.33)*rise;
      return {yaw:-side*(.14+.81*glance+.19*rise)+.305*follow,pitch:.117-.14*glance-.588*rise-.062*follow};
    }
    return t=>{
      const {yaw,pitch}=pose(t);
      head.rotation.set(pitch,yaw,side*.04,'YXZ');
      hair.updateMotion(t,pose);
      eyes.forEach(e=>e.scale.y=Math.max(.055,Math.min(1,15*Math.abs(sin(t*1.49+side*.41)))));
      const point=ease(t,2.13,2.84)-ease(t,4.25,4.91);
      const tug=ease(t,3.18,3.63)-ease(t,3.65,4.23);
      if(maya) hand.position.set(.517-.138*tug,1.21-.196*tug+.035*sin(4*t),.32);
      else hand.position.set(-.477-.175*point,.931+.86*point,.23);
      connect(arm,shoulder,hand.position,.055);
      return hand.getWorldPosition(new T.Vector3());
    };
  }
  const maya=actor(-1,'maya',0xdf8755,gold),nico=actor(1,'nico',0xbf693f,teal);
  const reel=group(scene);
  rod(reel,cream,.092,[-.126,0,0],[.126,0,0]);
  for(const x of [-.13,.13]) rod(reel,red,.127,[x-.02,0,0],[x+.02,0,0]);
  const string=mesh(scene,unit,ink);
  const kite=group(scene);
  const points=[[0,.596,0],[.474,.084,0],[0,-.648,0],[-.474,.084,0]];
  for(let i=0;i<4;i++){
    const a=points[i],b=points[(i+1)%4];
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,0,0,.09],3));
    geo.computeVertexNormals();
    mesh(kite,geo,[red,gold,red,cream][i]);
    rod(kite,ink,.009,a,b);
  }
  ball(kite,teal,0,0,.094,.075);
  const tail=Array.from({length:13},(_,i)=>{
    const link=group(kite,0,i?-.09:-.64,0);
    rod(link,red,.014,[0,0,0],[0,-.097,0]);
    if(i%4===2) for(const s of [-1,1])ball(link,i===6?teal:gold,s*.062,0,0,.077,.044,.02).rotation.z=s*.37;
    return link;
  });
  tail.slice(1).forEach((link,i)=>tail[i].add(link));
  const keys=[[0,0,2.23,8.7],[1.34,-.77,2.05,3.58],[2.87,.77,2.06,3.65],[3.95,0,2.28,8.72],[5.81,0,5.12,5.12],[6.61,0,5.12,5.12],[8,0,2.84,9.46],[10,0,2.63,10.32]];
  function draw(t){
    const grip=maya(t);
    nico(t);
    reel.position.copy(grip);
    reel.position.y+=.063;
    reel.position.z-=.051;
    const up=ease(t,3.74,5.81);
    kite.position.set((.21+.53*up)*sin(2.33*t),4.06+1.25*up+.161*sin(3*t),-.67);
    kite.rotation.z=.29*cos(t*2.33);
    tail.forEach((link,i)=>link.rotation.z=.126*sin(5*t-.54*i));
    connect(string,reel.position,kite.localToWorld(new T.Vector3(0,0,.09)),.006);
    const i=keys.findIndex((key,i)=>i>0&&key[0]>=t);
    const a=keys[i-1],b=keys[i];
    const [,x,y,z]=a.map((v,j)=>T.MathUtils.lerp(v,b[j],ease(t,a[0],b[0])));
    camera.position.set(x,y+.13,z);
    camera.lookAt(x,y,0);
    render.render(scene,camera);
  }
  return {draw,dispose(){
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    render.dispose();
  }};
}
