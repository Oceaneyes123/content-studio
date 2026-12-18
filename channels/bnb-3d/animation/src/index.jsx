import React,{useLayoutEffect,useRef} from 'react';
import {Composition,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion';
import {bakery} from './videos/bakery/bakery';
function Shot(){
 const ref=useRef(null), rig=useRef(null);
 const frame=useCurrentFrame(), {fps,width,height}=useVideoConfig();
 useLayoutEffect(()=>{
  rig.current=bakery(ref.current);
  return ()=>rig.current.dispose();
 },[]);
 useLayoutEffect(()=>rig.current.draw(frame/fps),[frame,fps]);
 return <canvas ref={ref} width={width} height={height}/>;
}
import {TitoBoy,duration} from "./videos/tito-boy/Episode";
import {Nanay,duration as nanayFrames} from "./videos/nanay/Episode";
import {Spaghetti,duration as spaghettiFrames} from "./videos/spaghetti/Episode";
registerRoot(()=> <>
 <Composition id="Spaghetti" component={Spaghetti} width={1080} height={1920} fps={30} durationInFrames={spaghettiFrames}/>
 <Composition id="Nanay" component={Nanay} width={1080} height={1920} fps={30} durationInFrames={nanayFrames}/>
 <Composition id="TitoBoy" component={TitoBoy} width={1080} height={1920} fps={30} durationInFrames={duration}/><Composition id="Bakery" component={Shot} width={1080} height={1920} fps={30} durationInFrames={300}/></>);


