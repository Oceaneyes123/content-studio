import { Inserts } from "./Inserts";
import { Composition, registerRoot } from "remotion";
import { StudioSceneComposer } from "../../engine";
import { plan } from "./PLAN";
import { buildSets } from "./sets";

import { groupWordsToCards } from "../../engine/compose/Subtitles";
import words from "./word-timing.json";

const captions = groupWordsToCards(words, {
  maxWords: 2,
  maxChars: 18,
  maxGapSec: 0.22,
  endTimeLimit: plan.durationSec,
});

function Episode() {
  return (
    <>
      <StudioSceneComposer
        plan={plan}
        captions={captions}
        audioSrc="gasolina-martes/road-score.wav"
        buildSets={buildSets}
      />
      <Inserts />
    </>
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
