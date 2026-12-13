import {Audio, Composition, registerRoot, staticFile} from "remotion";
import {StudioSceneComposer} from "../../engine";
import {plan} from "./PLAN";
import {buildSets} from "./sets";

import { groupWordsToCards } from "../../engine/compose/Subtitles";
import words from "./word-timing.json";

const captions = groupWordsToCards(words, {
  maxWords: 2,
  maxChars: 18,
  maxGapSec: 0.22,
  endTimeLimit: plan.durationSec,
});

function Episode() {
  return <> <StudioSceneComposer plan={plan} captions={captions} audioSrc="seven-eleven/narration.wav" buildSets={buildSets}/>
    <Audio src={staticFile("seven-eleven/score-foley.wav")} />
  </>;
}
registerRoot(() => <Composition id={plan.slug} component={Episode} fps={plan.fps}
  durationInFrames={Math.ceil(plan.durationSec * plan.fps)} width={1080} height={1920}/>);

