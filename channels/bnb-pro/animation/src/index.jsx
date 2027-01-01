import React, { useLayoutEffect, useRef } from 'react';
import { Composition, registerRoot, useCurrentFrame, useVideoConfig } from 'remotion';
import { createFilm as createStorybookPreview } from './videos/00-storybook-preview/film.js';
import {
  Episode as BakitUmiikotAngAso,
  calculateEpisodeMetadata as calculateAsoMetadata,
} from './videos/01-bakit-umiikot-ang-aso-bago-matulog/Episode';
import asoProps from './videos/01-bakit-umiikot-ang-aso-bago-matulog/preview.json';
import {
  Episode as AndoksAtChooksToGo,
  calculateEpisodeMetadata as calculateAndoksMetadata,
} from './videos/03-andoks-at-chooks-to-go/Episode';
import andoksProps from './videos/03-andoks-at-chooks-to-go/preview.json';
import {
  Episode as Bakit10amBumubukasAngSM,
  calculateEpisodeMetadata as calculateSm10amMetadata,
} from './videos/04-bakit-10am-bumubukas-ang-sm/Episode';
import sm10amProps from './videos/04-bakit-10am-bumubukas-ang-sm/preview.json';
import {
  Episode as MagicSarapVsAjinomoto,
  calculateEpisodeMetadata as calculateMagicSarapMetadata,
} from './videos/05-magic-sarap-vs-ajinomoto/Episode';
import magicSarapProps from './videos/05-magic-sarap-vs-ajinomoto/preview.json';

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
      id="05-magic-sarap-vs-ajinomoto"
      component={MagicSarapVsAjinomoto}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={Math.ceil(magicSarapProps.seconds * 30)}
      defaultProps={magicSarapProps}
      calculateMetadata={calculateMagicSarapMetadata}
    />
    <Composition
      id="04-bakit-10am-bumubukas-ang-sm"
      component={Bakit10amBumubukasAngSM}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={Math.ceil(sm10amProps.seconds * 30)}
      defaultProps={sm10amProps}
      calculateMetadata={calculateSm10amMetadata}
    />
    <Composition
      id="AndoksAtChooksToGo"
      component={AndoksAtChooksToGo}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={Math.ceil(andoksProps.seconds * 30)}
      defaultProps={andoksProps}
      calculateMetadata={calculateAndoksMetadata}
    />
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
