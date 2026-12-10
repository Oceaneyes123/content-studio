import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/38-electric-fan-sa-pagtulog/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(timing.words, {maxWords:2, maxChars:15, maxGapSec:.22, endTimeLimit:PLAN.durationSec});
export const FanShort = () => <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="fan/mix.wav" />;
