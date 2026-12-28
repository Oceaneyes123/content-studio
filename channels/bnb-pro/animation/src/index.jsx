import React, { useLayoutEffect, useRef } from 'react';
import { Composition, registerRoot, useCurrentFrame, useVideoConfig } from 'remotion';
import { createFilm as createStorybookPreview } from './videos/00-storybook-preview/film.js';
import {
  Episode as BakitUmiikotAngAso,
  calculateEpisodeMetadata as calculateAsoMetadata,
} from './videos/01-bakit-umiikot-ang-aso-bago-matulog/Episode';
import asoProps from './videos/01-bakit-umiikot-ang-aso-bago-matulog/preview.json';

function Shot({ create }) {
  const ref = useRef(null);
  const rig = useRef(null);
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  useLayoutEffect(() => {
    rig.current = create(ref.current);
    return () => rig.current.dispose();
  }, [create]);

  useLayoutEffect(() => {
    rig.current.draw(frame / fps);
  }, [frame, fps]);

  return <canvas ref={ref} width={width} height={height} />;
}

function StorybookPreview() {
  return <Shot create={createStorybookPreview} />;
}

registerRoot(() => (
  <>
    <Composition
      id="BakitUmiikotAngAso"
      component={BakitUmiikotAngAso}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={Math.ceil(asoProps.seconds * 30)}
      defaultProps={asoProps}
      calculateMetadata={calculateAsoMetadata}
    />
    <Composition
      id="StorybookPreview"
      component={StorybookPreview}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={90}
    />
  </>
));
