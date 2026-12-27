import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import {createFilm} from './film.js';
import {loadPackagingImages} from './packaging.js';
import {groupWordsToCards, StudioSubtitles} from './Subtitles';

const noWords = [];

export function calculateEpisodeMetadata({props}) {
  const {seconds} = props;
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('Pass the final narration duration in seconds.');
  }
  return {durationInFrames: Math.ceil(seconds * 30)};
}

export function Episode({starts, seconds, audio, canvasWidth = 720, captionWords = noWords, captionTopPercent = 76}) {
  const canvas = useRef(null);
  const film = useRef(null);
  const time = useRef(0);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const canvasHeight = Math.round(canvasWidth * height / width);
  const captions = useMemo(() => groupWordsToCards(captionWords, {
    maxWords: 2,
    maxChars: 18,
    maxGapSec: 0.22,
    endTimeLimit: seconds,
  }), [captionWords, seconds]);

  useLayoutEffect(() => {
    const handle = delayRender('Load checkout packaging artwork');
    let active = true;
    let rig;
    loadPackagingImages(staticFile).then(images => {
      if (!active) return;
      rig = createFilm(canvas.current, starts, images);
      film.current = rig;
      rig.draw(time.current);
      continueRender(handle);
    }).catch(error => {
      if (active) cancelRender(error);
    });
    return () => {
      active = false;
      rig?.dispose();
      film.current = null;
      continueRender(handle);
    };
  }, [starts, canvasWidth, canvasHeight, delayRender, continueRender, cancelRender]);

  useLayoutEffect(() => {
    time.current = frame / fps;
    film.current?.draw(time.current);
  }, [frame, fps, starts, canvasWidth, canvasHeight]);

  return <AbsoluteFill>
    <canvas ref={canvas} width={canvasWidth} height={canvasHeight} style={{width, height}}/>
    {audio && <Audio src={staticFile(audio)}/>}
    <StudioSubtitles cards={captions} topPercent={captionTopPercent}/>
  </AbsoluteFill>;
}
