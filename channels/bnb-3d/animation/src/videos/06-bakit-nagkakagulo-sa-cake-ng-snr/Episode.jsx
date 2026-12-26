import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import {createFilm} from './film.js';
import shots from './shots.json';
import alignedWords from './captions.json';
import {groupWordsToCards, StudioSubtitles} from './Subtitles';
import logoUrl from './snr-logo.png';

const fps = 30;
export const defaultProps = {
  starts: [0, 6.34, 11.08, 15.22, 18.70, 23.76, 27.16, 33.58, 39.04,
    42.32, 50.80, 56.40, 59.80, 63.18, 68.98, 72.36, 79.56],
  seconds: 80.47872916666667,
};
export const episodeFrames = Math.ceil(defaultProps.seconds * fps);

export function calculateSnrCakeMetadata({props}) {
  const {starts, seconds} = props;
  if (starts.length !== shots.length || starts.some((start, i) =>
    !Number.isFinite(start) || start < 0 || start >= seconds || (i > 0 && start <= starts[i - 1])) ||
    !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('Provide one increasing shot start for each scene and the narration duration in seconds.');
  }
  return {durationInFrames: Math.ceil(seconds * fps)};
}

export function SnrCake({starts, seconds, audio, canvasWidth = 720, captionWords = alignedWords, captionTopPercent = 76}) {
  const canvas = useRef(null);
  const rig = useRef(null);
  const draw = useRef(null);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const captions = useMemo(() => groupWordsToCards(captionWords, {
    maxWords: 2,
    maxChars: 18,
    maxGapSec: 0.22,
    endTimeLimit: seconds,
  }), [captionWords, seconds]);
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const canvasHeight = Math.round(canvasWidth * video.height / video.width);
  const time = frame / video.fps;
  const index = Math.max(0, starts.findLastIndex(start => start <= time));
  const start = starts[index];
  const elapsed = Math.max(0, time - start);
  const duration = Math.max(0.05, (starts[index + 1] ?? seconds) - start);
  const shot = shots[index].id;

  useLayoutEffect(() => {
    draw.current = film => film.draw(shot, elapsed, duration, time);
    if (rig.current) draw.current(rig.current);
  }, [shot, elapsed, duration, time]);

  useLayoutEffect(() => {
    const handle = delayRender('Load S&R logo');
    const logo = new Image();
    logo.onload = () => {
      try {
        rig.current = createFilm(canvas.current, logo);
        draw.current(rig.current);
        continueRender(handle);
      } catch (error) {
        cancelRender(error);
      }
    };
    logo.onerror = () => cancelRender(new Error('Could not load the S&R logo.'));
    logo.src = logoUrl;
    return () => {
      logo.onload = logo.onerror = null;
      rig.current?.dispose();
      rig.current = null;
      continueRender(handle);
    };
  }, [canvasWidth, canvasHeight, delayRender, continueRender, cancelRender]);

  return (
    <AbsoluteFill style={{background: '#16324f', fontFamily: 'Arial, sans-serif'}}>
      <canvas ref={canvas} width={canvasWidth} height={canvasHeight} style={{width: video.width, height: video.height}}/>
      {audio && <Audio src={staticFile(audio)}/>}
      <StudioSubtitles cards={captions} topPercent={captionTopPercent}/>
    </AbsoluteFill>
  );
}
