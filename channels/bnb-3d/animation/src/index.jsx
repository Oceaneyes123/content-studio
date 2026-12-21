import React,{useLayoutEffect,useRef} from 'react';
import {Composition,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion';
import {bakery} from './videos/bakery/bakery';
function Shot({create=bakery}){
 const ref=useRef(null), rig=useRef(null);
 const frame=useCurrentFrame(), {fps,width,height}=useVideoConfig();
 useLayoutEffect(()=>{
  rig.current=create(ref.current);
  return ()=>rig.current.dispose();
 },[create]);
 useLayoutEffect(()=>rig.current.draw(frame/fps),[frame,fps]);
 return <canvas ref={ref} width={width} height={height}/>;
}
import {TitoBoy,duration} from "./videos/tito-boy/Episode";
import {Nanay,duration as nanayFrames} from "./videos/nanay/Episode";
import {Spaghetti,duration as spaghettiFrames} from "./videos/spaghetti/Episode";
import {pandesal} from './videos/00-unang-pandesal-preview/film';
function UnangPandesal(){return <Shot create={pandesal}/>;}
import {saranggola} from './videos/01-saranggola-preview/film';
function Saranggola(){return <Shot create={saranggola}/>;}
registerRoot(()=> <>
 <Composition id="SaranggolaPreview" component={Saranggola} width={1080} height={1920} fps={30} durationInFrames={300}/>
 <Composition id="UnangPandesalPreview" component={UnangPandesal} width={1080} height={1920} fps={30} durationInFrames={300}/>
 <Composition id="Spaghetti" component={Spaghetti} width={1080} height={1920} fps={30} durationInFrames={spaghettiFrames}/>
 <Composition id="Nanay" component={Nanay} width={1080} height={1920} fps={30} durationInFrames={nanayFrames}/>
 <Composition id="TitoBoy" component={TitoBoy} width={1080} height={1920} fps={30} durationInFrames={duration}/><Composition id="Bakery" component={Shot} width={1080} height={1920} fps={30} durationInFrames={300}/></>);


