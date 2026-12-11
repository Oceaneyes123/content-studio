import { Audio, staticFile } from "remotion";
import words from "../../../../../../productions/bakit-nga-ba/46-hangin-sa-chippy/caption-words.json";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(words, {
  maxWords: 2, maxChars: 15, maxGapSec: 0.22, endTimeLimit: PLAN.durationSec,
});

export function ChippyHeadspaceShort() {
  return (
    <>
      <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions}
        audioSrc="chippy-headspace/narration.wav" />
      <Audio src={staticFile("chippy-headspace/foley.ogg")} />
    </>
  );
}
