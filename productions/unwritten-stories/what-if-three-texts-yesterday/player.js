import * as THREE from 'three';
import { createScene,board,duration } from './scene.js';
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(1280,720,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const ep=createScene({THREE,width:1280,height:720});
const seek=document.getElementById('seek'),play=document.getElementById('play'),clock=document.getElementById('clock'),caption=document.getElementById('caption'),cap=document.getElementById('captions'),audio=document.getElementById('narration');
seek.max=String(duration);let time=0,playing=false,epoch=0,base=0,raf=0,usingAudioClock=false;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function syncAudio(t){
  if(!audio)return;
  if(Number.isFinite(audio.duration)&&Math.abs(audio.currentTime-t)>0.08){
    try{audio.currentTime=Math.min(audio.duration,t);}catch{}
  }
}
function render(t,{fromAudio=false}={}){
  time=Math.min(duration,Math.max(0,t));
  if(!fromAudio)syncAudio(time);
  const state=ep.renderAt(time);
  renderer.render(ep.scene,ep.camera);
  seek.value=String(time);clock.textContent=fmt(time)+' / '+fmt(duration);caption.textContent=state.shot.text;return state;
}
function pause(){playing=false;usingAudioClock=false;play.textContent='Play';cancelAnimationFrame(raf);if(audio&&!audio.paused)audio.pause();}
function tick(now){
  if(!playing)return;
  const next=usingAudioClock&&audio&&!audio.paused&&!audio.ended?audio.currentTime:base+(now-epoch)/1000;
  render(next,{fromAudio:usingAudioClock});
  if(time>=duration||(audio&&audio.ended)){pause();return;}
  raf=requestAnimationFrame(tick);
}
if(audio)audio.addEventListener('ended',()=>{if(playing)pause();render(duration);});
play.addEventListener('click',()=>{
  if(playing){pause();return;}
  if(time>=duration)render(0);
  playing=true;play.textContent='Pause';base=time;epoch=performance.now();
  if(audio){
    syncAudio(time);
    const p=audio.play();
    if(p&&typeof p.then==='function')p.then(()=>{if(playing)usingAudioClock=true;}).catch(()=>{usingAudioClock=false;});
    else usingAudioClock=!audio.paused;
  }
  raf=requestAnimationFrame(tick);
});
seek.addEventListener('input',()=>{render(Number(seek.value));if(playing){base=time;epoch=performance.now();}});
cap.addEventListener('click',()=>{const on=caption.classList.toggle('active');cap.setAttribute('aria-pressed',String(on));});
window.__episode={renderAt:render,inspectAt:t=>ep.renderAt(t),duration,board,renderer,scene:ep.scene,camera:ep.camera,audio};render(0);
