import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/39-pulang-damit-tigdas/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(timing.words, {
  maxWords: 2,
  maxChars: 15,
  maxGapSec: 0.22,
  endTimeLimit: PLAN.durationSec,
});

export const TigdasShort = () => (
  <StudioSceneComposer
    plan={PLAN}
    buildSets={buildSets}
    captions={captions}
    audioSrc="tigdas/mix.wav"
  />
);
