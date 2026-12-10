import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import words from "../../../../../../productions/bakit-nga-ba/25-crayola-64-piece/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(words, {
  maxWords: 2, maxChars: 15, maxGapSec: 0.22, endTimeLimit: PLAN.durationSec,
});

export const CrayolaShort = () => (
  <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="crayola/mix.wav" />
);
