import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { words } from "../../../../../../productions/bakit-nga-ba/29-jologs-ilaw-sapatos-maluwag-pantalon/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(words,{maxWords:2,maxChars:15,maxGapSec:.22,endTimeLimit:PLAN.durationSec});
export const JologsShort = () => <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="jologs/mix.wav" />;
