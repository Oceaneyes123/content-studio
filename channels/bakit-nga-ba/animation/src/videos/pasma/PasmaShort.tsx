import { groupWordsToCards, registerProp2D, StudioSceneComposer } from "../../engine";
import words from "../../../../../../productions/bakit-nga-ba/26-bawal-maligo-pasma/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

registerProp2D("pasma-towel", ({g,ink,handAngle})=>{
  g.save();g.rotate(-handAngle-.45);g.scale(1.42,1.42);
  g.beginPath();g.moveTo(-10,-4);g.quadraticCurveTo(9,-26,27,-17);g.quadraticCurveTo(19,19,32,51);g.quadraticCurveTo(13,58,-15,49);g.quadraticCurveTo(-14,23,-10,-4);g.closePath();g.fillStyle="#f3dcb0";g.fill();g.strokeStyle=ink.color;g.lineWidth=ink.seam;g.stroke();
  g.strokeStyle="#589086";g.lineWidth=5;g.beginPath();g.moveTo(-14,40);g.quadraticCurveTo(9,48,27,43);g.stroke();g.restore();
});
registerProp2D("pasma-cup", ({g,ink,handAngle})=>{
  g.save();g.rotate(-handAngle-.23);g.scale(1.17,1.17);g.beginPath();g.moveTo(-17,-31);g.lineTo(18,-31);g.lineTo(13,9);g.quadraticCurveTo(0,15,-12,9);g.closePath();g.fillStyle="#70aeb4";g.fill();g.strokeStyle=ink.color;g.lineWidth=ink.seam;g.stroke();
  g.beginPath();g.ellipse(.5,-31,17.5,5.4,0,0,2*Math.PI);g.fillStyle="#b0dfe2";g.fill();g.stroke();g.restore();
});

const captions=groupWordsToCards(words,{maxWords:2,maxChars:15,maxGapSec:.22,endTimeLimit:PLAN.durationSec});
export const PasmaShort=()=> <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="pasma/mix.wav" />;
