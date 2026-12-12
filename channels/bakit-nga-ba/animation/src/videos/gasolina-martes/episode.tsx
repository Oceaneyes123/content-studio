import { Inserts } from "./Inserts";
import { Composition, registerRoot } from "remotion";
import { StudioSceneComposer } from "../../engine";
import { plan } from "./PLAN";
import { buildSets } from "./sets";

function Episode() {
  return (
    <>
      <StudioSceneComposer
        plan={plan}
        captions={[]}
        audioSrc="gasolina-martes/storyboard.wav"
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
