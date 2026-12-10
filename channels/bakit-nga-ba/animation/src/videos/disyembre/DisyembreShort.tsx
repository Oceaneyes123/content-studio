import { groupWordsToCards, registerProp2D, StudioSceneComposer } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/40-nawalang-disyembre-31/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

registerProp2D("disyembre-horn", ({g, ink}) => {
  const u = ink.outer / 3;
  g.scale(u, u);
  g.lineJoin = "round";
  g.lineWidth = 2.6;
  g.strokeStyle = ink.color;
  g.fillStyle = "#efb93c";
  g.beginPath();
  g.moveTo(-9, -4);
  g.lineTo(13, -4);
  g.lineTo(40, -13);
  g.lineTo(41, 12);
  g.lineTo(13, 5);
  g.lineTo(-9, 5);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = "#d45643";
  g.beginPath();
  g.ellipse(41, -0.5, 5.5, 12.5, 0, 0, 2 * Math.PI);
  g.fill();
  g.stroke();
});

const captions = groupWordsToCards(timing.words, {maxWords: 2, maxChars: 15, maxGapSec: 0.22, endTimeLimit: PLAN.durationSec});

export const DisyembreShort = () => (
  <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="disyembre/mix-foley.wav" />
);
