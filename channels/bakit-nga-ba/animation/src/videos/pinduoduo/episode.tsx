import {useCallback,useEffect,useState} from "react";
import {Composition,cancelRender,continueRender,delayRender,registerRoot,staticFile} from "remotion";
import {StudioSceneComposer} from "../../engine";
import {groupWordsToCards} from "../../engine/compose/Subtitles";
import {PLAN,duration,fps} from "./PLAN";
import {buildSets} from "./sets";
import words from "./word-timing.json";

const captions=groupWordsToCards(words.words,{maxWords:2,maxChars:22,maxGapSec:.22,endTimeLimit:duration});
function Episode(){
  const [logo,setLogo]=useState<HTMLImageElement>();
  const [handle]=useState(()=>delayRender("Load Pinduoduo logo"));
  useEffect(()=>{
    let active=true;
    const img=new Image();
    img.onload=()=>{if(active)setLogo(img);};
    img.onerror=()=>cancelRender(new Error("Failed to load pinduoduo/pinduoduo-logo.png"));
    img.src=staticFile("pinduoduo/pinduoduo-logo.png");
    return()=>{active=false;};
  },[]);
  useEffect(()=>{if(logo)continueRender(handle);},[handle,logo]);
  const episodeSets=useCallback(()=>logo?buildSets(logo):[],[logo]);
  if(!logo)return null;
  return <StudioSceneComposer plan={PLAN} captions={captions} audioSrc="pinduoduo/mix.wav" buildSets={episodeSets}/>;
}
registerRoot(()=> <Composition id="pinduoduo" component={Episode} fps={fps} durationInFrames={Math.ceil(duration*fps)} width={1080} height={1920}/>);
