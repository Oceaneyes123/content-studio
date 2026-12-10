import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { words } from "../../../../../../productions/bakit-nga-ba/30-salamin-encyclopedia-matalino/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(words,{maxWords:2,maxChars:15,maxGapSec:.22,endTimeLimit:PLAN.durationSec});
export const SalaminShort = () => <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="salamin/mix.wav" />;
