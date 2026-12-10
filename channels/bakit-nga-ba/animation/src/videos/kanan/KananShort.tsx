import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/41-sa-kanan-ang-takbo/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(timing.words, {maxWords: 2, maxChars: 15, maxGapSec: .22, endTimeLimit: PLAN.durationSec});
export const KananShort = () => <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="kanan/mix-foley.wav" />;
