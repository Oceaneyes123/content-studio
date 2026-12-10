import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import words from "../../../../../../productions/bakit-nga-ba/28-friendster-html-hacker/words.json";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions=groupWordsToCards(words.words,{maxWords:2,maxChars:15,maxGapSec:.22,endTimeLimit:PLAN.durationSec});
export const FriendsterShort=()=> <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions} audioSrc="friendster/mix.wav" />;
