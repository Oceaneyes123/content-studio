import { AbsoluteFill, useCurrentFrame } from "remotion";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/37-toothpaste-sa-paso/words.json";
import { CUE, FPS, PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(timing.words, {maxWords:2, maxChars:15, maxGapSec:.22, endTimeLimit:PLAN.durationSec});
export const PasoShort = () => {
  const frame = useCurrentFrame();
  const timer = frame >= Math.round(CUE.clock * FPS) && frame < Math.round(CUE.relax * FPS);
  return <AbsoluteFill>
    <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="paso/mix.wav" />
    {timer && <div style={{position:"absolute",top:280,left:"50%",transform:"translateX(-50%)",padding:"10px 38px",borderRadius:32,border:"8px solid #30223b",background:"#fff0d4",color:"#30223b",font:"900 69px Arial, sans-serif",fontVariantNumeric:"tabular-nums"}}>20:00</div>}
  </AbsoluteFill>;
};
