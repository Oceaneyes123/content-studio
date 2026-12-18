import React,{useLayoutEffect,useRef} from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import timing from '../../../../../../productions/bnb-3d/02-ang-kanin-ni-nanay/jesse-tira/timing.json';
import {createFilm} from './film';

export const duration=Math.ceil(timing.duration_seconds*30);
const chunks=[];
for(const cue of timing.segments){
 const words=timing.words.slice(cue.word_start,cue.word_end);
 let block=[];
 for(const w of words){
  if(block.length && (block.length===3 || block.map(v=>v.word).join(' ').length+w.word.length>16 || /^(kutsara|guhit|dalawang|Simot|Magpapadagdag)\b/i.test(w.word))){
   chunks.push(block);block=[];
  }
  block.push(w);
 }
 if(block.length)chunks.push(block);
}
export function Nanay(){
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig(),time=frame/fps;
 const ref=useRef(null),film=useRef(null);
 useLayoutEffect(()=>{
  film.current=createFilm(ref.current);
  return ()=>film.current.dispose();
 },[]);
 useLayoutEffect(()=>film.current.draw(time),[time]);
 const words=chunks.findLast(c=>c[0].start<=time);
 return <AbsoluteFill style={{background:'#231525'}}>
  <canvas ref={ref} width={width} height={height}/>
  <Audio src={staticFile('nanay/mix.wav')}/>
  {words && time<words.at(-1).end+.18 && <div style={{position:'absolute',bottom:'18%',textAlign:'center',width:'100%',font:'1000 78px Arial',letterSpacing:-2,WebkitTextStroke:'15px #21162a',paintOrder:'stroke fill',textShadow:'0 9px #21162a'}}>
   {words.map(w=><span key={w.start} style={{color:time>=w.start&&time<w.end?'#ffdb56':'white'}}>{w.word} </span>)}
  </div>}
 </AbsoluteFill>;
}
