import * as THREE from 'three';
import { createScene,board,duration } from './scene.js';
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(1280,720,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const ep=createScene({THREE,width:1280,height:720});
const seek=document.getElementById('seek'),play=document.getElementById('play'),clock=document.getElementById('clock'),caption=document.getElementById('caption'),cap=document.getElementById('captions');
seek.max=String(duration);let time=0,playing=false,epoch=0,base=0,raf=0;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function render(t){time=Math.min(duration,Math.max(0,t));const state=ep.renderAt(time);renderer.render(ep.scene,ep.camera);seek.value=String(time);clock.textContent=fmt(time)+' / '+fmt(duration);caption.textContent=state.shot.text;return state;}
function pause(){playing=false;play.textContent='Play';cancelAnimationFrame(raf);}
function tick(now){if(!playing)return;render(base+(now-epoch)/1000);if(time>=duration){pause();return;}raf=requestAnimationFrame(tick);}
play.addEventListener('click',()=>{if(playing){pause();return;}if(time>=duration)render(0);playing=true;play.textContent='Pause';base=time;epoch=performance.now();raf=requestAnimationFrame(tick)});
seek.addEventListener('input',()=>{render(Number(seek.value));if(playing){base=time;epoch=performance.now();}});
cap.addEventListener('click',()=>{const on=caption.classList.toggle('active');cap.setAttribute('aria-pressed',String(on));});
window.__episode={renderAt:render,inspectAt:t=>ep.renderAt(t),duration,board,renderer,scene:ep.scene,camera:ep.camera};render(0);
