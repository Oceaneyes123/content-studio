import React,{useLayoutEffect,useRef} from 'react';
import {delayRender,continueRender,cancelRender,AbsoluteFill,Audio,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import timing from '../../../../../../productions/bnb-3d/03-jollibee-spaghetti/jesse/timing.json';
import {createFilm} from './film';

export const duration=Math.ceil(timing.duration_seconds*30);
const chunks=[];
for(const cue of timing.segments){
 const words=timing.words.slice(cue.word_start,cue.word_end);
 let block=[];
 for(const w of words){
  if(block.length && (block.length===3 || block.map(v=>v.word).join(' ').length+w.word.length>16 || /^(Banana|hotdog|Paolo|kulang)\b/i.test(w.word))){
   chunks.push(block);block=[];
  }
  block.push(w);
 }
 if(block.length)chunks.push(block);
}
export function Spaghetti(){
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig(),time=frame/fps;
 const ref=useRef(null),film=useRef(null),latest=useRef(time);
 useLayoutEffect(()=>{
  const handle=delayRender('Load Jollibee artwork');
  const logo=new Image();
  logo.onload=()=>{
   film.current=createFilm(ref.current,logo);
   film.current.draw(latest.current);
   continueRender(handle);
  };
  logo.onerror=()=>cancelRender(new Error('Cannot load spaghetti/logo.svg'));
  logo.src=staticFile('spaghetti/logo.svg');
  return ()=>{logo.onload=logo.onerror=null;film.current?.dispose();film.current=null;continueRender(handle)};
 },[]);
 useLayoutEffect(()=>{latest.current=time;film.current?.draw(time)},[time]);
 const words=chunks.findLast(c=>c[0].start<=time);
 return <AbsoluteFill style={{background:'#231525'}}>
  <canvas ref={ref} width={width} height={height}/>
  <Audio src={staticFile('spaghetti/mix.wav')}/>
  {words && time<words.at(-1).end+.18 && <div style={{position:'absolute',bottom:'18%',textAlign:'center',width:'100%',font:'1000 78px Arial',letterSpacing:-2,WebkitTextStroke:'15px #21162a',paintOrder:'stroke fill',textShadow:'0 9px #21162a'}}>
   {words.map(w=><span key={w.start} style={{color:time>=w.start&&time<w.end?'#ffdb56':'white'}}>{w.word} </span>)}
  </div>}
 </AbsoluteFill>;
}
