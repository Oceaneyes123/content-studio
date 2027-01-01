import * as THREE from 'three';
import {gsap} from 'gsap';
import board from './board.json' with {type:'json'};
import {createScene} from './animation.js';

try{
 const canvas=document.querySelector('canvas'), stage=document.querySelector('main'), slider=document.querySelector('#seek'), toggle=document.querySelector('#play'), clock=document.querySelector('#clock'), captions=document.querySelector('#captions'), caption=document.querySelector('#caption');
 const quality=new URLSearchParams(location.search).get('quality');
 const size=quality==='test'?[640,360]:[1920,1080];
 const r=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(...size,false);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.0;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 const production=createScene({THREE,width:size[0],height:size[1],board});
 const duration=board.durationSec;let playing=false,time=0,start=0,raf=0,showCaptions=false;
 const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function seek(t,{draw=true}={}){time=Math.max(0,Math.min(duration,Number(t)||0));const info=production.renderAt(time);if(draw)r.render(production.scene,production.camera);
 slider.value=time;slider.setAttribute('aria-valuetext',fmt(time));clock.value=fmt(time)+' / '+fmt(duration);caption.textContent=info.shot.text;caption.classList.toggle('hidden',!showCaptions);caption.style.bottom=info.focus==='phone'||info.focus==='notice'||info.focus==='lastnote'?'auto':'12%';caption.style.top=caption.style.bottom==='auto'?'9%':'auto';return {...info,x:time};}
 function pause(){playing=false;cancelAnimationFrame(raf);toggle.textContent='Play';}
 function tick(now){seek((now-start)/1000);if(time>=duration)pause();else if(playing)raf=requestAnimationFrame(tick);}
 toggle.addEventListener('click',()=>{if(playing)return pause();if(time>=duration)seek(0);playing=true;start=performance.now()-time*1000;toggle.textContent='Pause';raf=requestAnimationFrame(tick);});
 slider.addEventListener('input',()=>{seek(slider.value);if(playing)start=performance.now()-time*1000;});
 captions.addEventListener('click',()=>{showCaptions=!showCaptions;captions.setAttribute('aria-pressed',String(showCaptions));seek(time);});
 const playhead={seconds:0};const timeline=gsap.timeline({paused:true});timeline.to(playhead,{seconds:duration,duration,ease:'none',onUpdate:()=>seek(playhead.seconds)});
 window.__timelines??={};window.__timelines[stage.dataset.compositionId]=timeline;
 window.episode={duration,timing:board.shots,seek,get playing(){return playing;}, pause,production,renderer:r,board};
 seek(0);
}catch(err){document.querySelector('#error').hidden=false;document.querySelector('#error').textContent=String(err.stack||err);throw err;}
