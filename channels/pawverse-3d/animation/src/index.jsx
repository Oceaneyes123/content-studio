import React, {useLayoutEffect, useRef} from 'react';
import {Composition, registerRoot, useCurrentFrame, useVideoConfig} from 'remotion';
import {porchRain} from './videos/00-porch-rain-preview/film';
import {DogLineupPreview, lineupFrames} from './videos/01-dog-lineup-preview/Episode';

function Shot({create = porchRain}) {
  const ref = useRef(null);
  const rig = useRef(null);
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  useLayoutEffect(() => {
    rig.current = create(ref.current);
    return () => rig.current.dispose();
  }, [create]);

  useLayoutEffect(() => {
    rig.current.draw(frame / fps);
  }, [frame, fps]);

  return <canvas ref={ref} width={width} height={height} />;
}

function PorchRainPreview() {
  return <Shot create={porchRain} />;
}

registerRoot(() => (
  <>
    <Composition
      id="DogLineupPreview"
      component={DogLineupPreview}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={lineupFrames}
    />
    <Composition
      id="PorchRainPreview"
      component={PorchRainPreview}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={300}
    />
  </>
));
