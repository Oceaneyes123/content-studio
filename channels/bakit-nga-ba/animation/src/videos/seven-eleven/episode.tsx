import {Audio, Composition, registerRoot, staticFile} from "remotion";
import {StudioSceneComposer} from "../../engine";
import {plan} from "./PLAN";
import {buildSets} from "./sets";

function Episode() {
  return <> <StudioSceneComposer plan={plan} captions={[]} audioSrc="seven-eleven/narration.wav" buildSets={buildSets}/>
    <Audio src={staticFile("seven-eleven/score-foley.wav")} />
  </>;
}
registerRoot(() => <Composition id={plan.slug} component={Episode} fps={plan.fps}
  durationInFrames={Math.ceil(plan.durationSec * plan.fps)} width={1080} height={1920}/>);

