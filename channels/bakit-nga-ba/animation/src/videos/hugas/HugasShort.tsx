import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { words } from "../../../../../../productions/bakit-nga-ba/36-hugas-kamay-pasma/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(words, {maxWords:2, maxChars:15, maxGapSec:.22, endTimeLimit:PLAN.durationSec});
export const HugasShort = () => <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="hugas/mix.wav" />;
