import { groupWordsToCards, registerProp2D, StudioSceneComposer } from "../../engine";
import words from "../../../../../../productions/bakit-nga-ba/27-tamad-cable-tv-internet/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

registerProp2D("tamad-remote",({g,ink,handAngle})=>{
  g.save();g.rotate(-handAngle+.66);
  g.beginPath();g.roundRect(-11,-48,22,58,5);g.fillStyle="#384759";g.fill();g.lineWidth=ink.seam;g.strokeStyle=ink.color;g.stroke();
  g.fillStyle="#ed745f";g.fillRect(-5,-40,10,8);g.fillStyle="#e0dfc0";
  for(let i=0;i<8;i++)g.fillRect(-6+(i%2)*8,-25+Math.floor(i/2)*7,4,4);
  g.restore();
});

const captions=groupWordsToCards(words,{maxWords:2,maxChars:15,maxGapSec:.22,endTimeLimit:PLAN.durationSec});
export const TamadShort=()=> <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="tamad/mix.wav" />;
