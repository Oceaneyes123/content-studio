import * as THREE from 'three';
import {gsap} from 'gsap';
import board from './board.aligned.json' with {type:'json'};
import {createScene} from './animation.js';

try{
 const canvas=document.querySelector('canvas'), stage=document.querySelector('main'), slider=document.querySelector('#seek'), toggle=document.querySelector('#play'), clock=document.querySelector('#clock'), audio=document.querySelector('#narration');
 const quality=new URLSearchParams(location.search).get('quality');
 const size=quality==='test'?[640,360]:[1920,1080];
 const r=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(...size,false);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.0;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 const production=createScene({THREE,width:size[0],height:size[1],board});
 const duration=board.durationSec;let playing=false,time=0,start=0,raf=0,usingAudioClock=false;
 slider.max=String(duration);stage.dataset.duration=String(duration);
 const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function syncAudio(t){
  if(!audio)return;
  if(Number.isFinite(audio.duration)&&Math.abs(audio.currentTime-t)>0.08){
   try{audio.currentTime=Math.min(audio.duration,t);}catch{}
  }
 }
 function seek(t,{draw=true,fromAudio=false}={}){
  time=Math.max(0,Math.min(duration,Number(t)||0));
  if(!fromAudio)syncAudio(time);
  const info=production.renderAt(time);
  if(draw)r.render(production.scene,production.camera);
  slider.value=time;slider.setAttribute('aria-valuetext',fmt(time));clock.value=fmt(time)+' / '+fmt(duration);
  return {...info,x:time};
 }
 function pause(){playing=false;usingAudioClock=false;cancelAnimationFrame(raf);if(audio&&!audio.paused)audio.pause();toggle.textContent='Play';}
 function tick(now){
  const next=usingAudioClock&&audio&&!audio.paused&&!audio.ended?audio.currentTime:(now-start)/1000;
  seek(next,{fromAudio:usingAudioClock});
  if(time>=duration||(audio&&audio.ended))pause();
  else if(playing)raf=requestAnimationFrame(tick);
 }
 if(audio)audio.addEventListener('ended',()=>{if(playing)pause();seek(duration);});
 toggle.addEventListener('click',()=>{
  if(playing)return pause();
  if(time>=duration)seek(0);
  playing=true;start=performance.now()-time*1000;toggle.textContent='Pause';
  if(audio){
   syncAudio(time);
   const p=audio.play();
   if(p&&typeof p.then==='function'){
    p.then(()=>{if(playing){usingAudioClock=true;}}).catch(()=>{usingAudioClock=false;});
   }else{usingAudioClock=!audio.paused;}
  }
  raf=requestAnimationFrame(tick);
 });
 slider.addEventListener('input',()=>{seek(slider.value);if(playing)start=performance.now()-time*1000;});
 const playhead={seconds:0};const timeline=gsap.timeline({paused:true});timeline.to(playhead,{seconds:duration,duration,ease:'none',onUpdate:()=>seek(playhead.seconds)});
 window.__timelines??={};window.__timelines[stage.dataset.compositionId]=timeline;
 window.episode={duration,timing:board.shots,seek,get playing(){return playing;},pause,production,renderer:r,board,audio};
 seek(0);
}catch(err){document.querySelector('#error').hidden=false;document.querySelector('#error').textContent=String(err.stack||err);throw err;}
