import { Composition, registerRoot } from "remotion";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { plan } from "./PLAN";
import { buildSets } from "./sets";
import words from "./captions.json";

const captions = groupWordsToCards(words, {
  maxWords: 2,
  maxChars: 18,
  maxGapSec: 0.22,
  endTimeLimit: plan.durationSec,
});

function Episode() {
  return (
    <StudioSceneComposer
      plan={plan}
      captions={captions}
      audioSrc="sm-10am/mix.wav"
      buildSets={buildSets}
    />
  );
}

registerRoot(() => (
  <Composition
    id={plan.slug}
    component={Episode}
    fps={plan.fps}
    durationInFrames={Math.ceil(plan.durationSec * plan.fps)}
    width={1080}
    height={1920}
  />
));
