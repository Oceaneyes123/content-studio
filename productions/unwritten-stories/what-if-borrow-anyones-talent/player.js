import * as T from 'three';
import { gsap } from '../../../channels/unwritten-stories/node_modules/gsap/index.js';
import { createScene } from './scene.js';

const board=await fetch('./board.aligned.json').then(r=>{if(!r.ok)throw Error('Cannot load aligned storyboard');return r.json();});
const stage=document.querySelector('[data-composition-id]');
const canvas=stage.querySelector('canvas');
const width=Math.min(1920,Math.max(360,Number(new URLSearchParams(location.search).get('width'))||1280)),height=Math.round(width*9/16);
canvas.width=width;canvas.height=height;
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const core=createScene({THREE:T,width,height,board});
const {duration}=board;
stage.dataset.duration=duration;
const slider=document.querySelector('#seek'),toggle=document.querySelector('#play'),clock=document.querySelector('#clock'),audio=document.querySelector('#narration');
slider.max=duration;
const timecode=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let playing=false,current=0,origin=0,frame=0,usingAudioClock=false;
function syncAudio(t){
  if(!audio)return;
  if(Number.isFinite(audio.duration)&&Math.abs(audio.currentTime-t)>0.08){
    try{audio.currentTime=Math.min(audio.duration,t);}catch{}
  }
}
function seek(time,{fromAudio=false}={}){
  current=Math.max(0,Math.min(duration,Number(time)||0));
  if(!fromAudio)syncAudio(current);
  const evidence=core.renderAt(current);
  renderer.render(core.scene,core.camera);
  slider.value=current;slider.setAttribute('aria-valuetext',timecode(current));clock.value=timecode(current)+' / '+timecode(duration);
  return evidence;
}
function pause(){playing=false;usingAudioClock=false;cancelAnimationFrame(frame);if(audio&&!audio.paused)audio.pause();toggle.textContent='Play';}
function tick(now){
  const next=usingAudioClock&&audio&&!audio.paused&&!audio.ended?audio.currentTime:(now-origin)/1000;
  seek(next,{fromAudio:usingAudioClock});
  if(current>=duration||(audio&&audio.ended))pause();
  if(playing)frame=requestAnimationFrame(tick);
}
if(audio)audio.addEventListener('ended',()=>{if(playing)pause();seek(duration);});
toggle.addEventListener('click',()=>{
  if(playing){pause();return;}
  if(current>=duration)seek(0);
  playing=true;toggle.textContent='Pause';origin=performance.now()-current*1000;
  if(audio){
    syncAudio(current);
    const p=audio.play();
    if(p&&typeof p.then==='function')p.then(()=>{if(playing)usingAudioClock=true;}).catch(()=>{usingAudioClock=false;});
    else usingAudioClock=!audio.paused;
  }
  frame=requestAnimationFrame(tick);
});
slider.addEventListener('input',()=>{seek(slider.value);origin=performance.now()-current*1000;});
const cursor={seconds:0};
const timeline=gsap.timeline({paused:true});
timeline.to(cursor,{seconds:duration,duration,ease:'none',onUpdate:()=>seek(cursor.seconds)});
window.__timelines??={};window.__timelines[stage.dataset.compositionId]=timeline;
window.episode={duration,timing:board.shots,seek,pause,get playing(){return playing;},inspect(time){return core.renderAt(time);},rendererInfo(){return renderer.info.render;},board,audio};
seek(0);
