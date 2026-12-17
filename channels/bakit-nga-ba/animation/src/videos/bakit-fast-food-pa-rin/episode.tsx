import {Composition, registerRoot} from "remotion";
import {groupWordsToCards, StudioSceneComposer} from "../../engine";
import {buildSets} from "./sets";
import {buildLocations} from "./locations";
import {makePlan} from "./sequence";
import cuts from "./cuts.json";
import words from "./word-timing.json";

const plan = makePlan(cuts.starts, cuts.durationSec);
const captions = groupWordsToCards(words, {
  maxWords: 2,
  maxChars: 18,
  maxGapSec: 0.22,
  endTimeLimit: plan.durationSec,
});
const locations = () => [...buildSets(cuts.starts[22], cuts.durationSec), ...buildLocations(plan)];

function Episode() {
  return <StudioSceneComposer plan={plan} captions={captions} audioSrc={`${plan.slug}/mix.wav`} buildSets={locations}/>;
}
registerRoot(() => <Composition id={plan.slug} component={Episode} fps={plan.fps}
  durationInFrames={Math.ceil(plan.durationSec * plan.fps)} width={1080} height={1920}/>);
