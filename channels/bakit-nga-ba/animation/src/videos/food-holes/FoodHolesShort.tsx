import captionWords from "../../../../../../productions/bakit-nga-ba/42-butas-ng-donut-at-skyflakes/jesse-stress/caption-words.json";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(captionWords, {
  maxWords: 2,
  maxChars: 18,
  maxGapSec: .22,
  endTimeLimit: PLAN.durationSec,
});

export function FoodHolesShort() {
  return <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="food-holes/mix.wav" />;
}
