import React from "react";
import { Composition, registerRoot } from "remotion";
import { ShowcaseShort, SHOWCASE_FRAMES } from "./Showcase";

const ShowcaseRoot: React.FC = () => (
  <Composition
    id="ShowcaseShort"
    component={ShowcaseShort}
    durationInFrames={SHOWCASE_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(ShowcaseRoot);
