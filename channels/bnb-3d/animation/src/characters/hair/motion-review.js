import {Group,MathUtils} from 'three';
import {applyAppearance} from '../appearance.js';
import {catalog} from './catalog.js';
import {portraitRig} from './portrait.js';

const {renderer,scene,camera,bust}=portraitRig();
const head=new Group();
head.add(...bust.children.slice(2));
bust.add(head);
camera.zoom=.85;
camera.updateProjectionMatrix();
renderer.setSize(400,356);
const canvas=document.createElement('canvas');
canvas.width=1248;
canvas.height=512;
const ctx=canvas.getContext('2d');
const ids=Object.keys(catalog).map(Number);
const cast=ids.map(hair=>({id:String(hair),hair,accessory:null}));
const models=cast.map(actor=>applyAppearance(head,{cast},actor.id));
head.remove(...models);
const step=MathUtils.smootherstep;
function pose(t){
  const yaw=1.13*step(t,.18,.85)-2.14*step(t,1.13,1.99)+1.01*step(t,2.36,2.97);
  const pitch=.24*step(t,2.64,2.95)-.29*step(t,2.95,3.15)+.05*step(t,3.15,3.26);
  return {yaw,pitch};
}
function label(text,x,y,size,color,align='left'){
  ctx.fillStyle=color;
  ctx.font='bold '+size+'px Arial';
  ctx.textAlign=align;
  ctx.fillText(text,x,y);
}
function draw(seconds){
  const t=seconds%4,page=Math.floor(seconds/4)%7;
  ctx.fillStyle='#153637';
  ctx.fillRect(0,0,1248,512);
  label('BAKIT NGA BA   /   3D',24,43,20,'#ffc76e');
  label('Hairstyle motion study',624,44,28,'#fff4dd','center');
  label((page+1)+'  /  7',1224,43,22,'#ffc76e','right');
  const {yaw,pitch}=pose(t);
  head.rotation.set(pitch,yaw,0,'YXZ');
  bust.rotation.y=yaw*.14;
  for(let i=0;i<3;i++){
    const index=page*3+i,model=models[index],id=ids[index],x=12+412*i;
    ctx.fillStyle='#fff4dd';
    ctx.beginPath();
    ctx.roundRect(x,70,400,410,22);
    ctx.fill();
    head.add(model);
    model.updateMotion(t,pose);
    renderer.render(scene,camera);
    ctx.drawImage(renderer.domElement,x,70);
    head.remove(model);
    label(String(id).padStart(2,'0')+'   '+catalog[id],x+200,461,24,'#153637','center');
  }
  ctx.fillStyle='#ffc76e';
  ctx.fillRect(12,493,1224*t/4,4);
}
document.body.style='margin:0;background:#153637;text-align:center;color:#fff4dd;font:16px Arial';
canvas.style='width:min(100%,1248px);display:block;margin:auto';
document.body.append(canvas);
const controls=document.createElement('div');
controls.innerHTML='<button>Previous</button> <button>Pause</button> <button>Next</button> <input aria-label="Seconds" type="range" min="0" max="27.999" step=".01" value="0">';
document.body.append(controls);
const [prev,pause,next,slider]=controls.children;
let seconds=0,playing=!location.search.includes('capture'),last=performance.now();
function seek(t){
  seconds=(t+28)%28;
  slider.value=seconds;
  draw(seconds);
}
prev.onclick=()=>seek(Math.floor(seconds/4)*4-4);
next.onclick=()=>seek(Math.floor(seconds/4)*4+4);
pause.onclick=()=>{playing=!playing;pause.textContent=playing?'Pause':'Play';};
slider.oninput=()=>{if(playing)pause.click();seek(Number(slider.value));};
function loop(now){
  if(playing) seek(seconds+(now-last)/1000);
  last=now;
  requestAnimationFrame(loop);
}
draw(0);
if(playing) requestAnimationFrame(loop);
else window.capture=t=>{draw(t);return canvas.toDataURL('image/jpeg',.96).split(',')[1];};
