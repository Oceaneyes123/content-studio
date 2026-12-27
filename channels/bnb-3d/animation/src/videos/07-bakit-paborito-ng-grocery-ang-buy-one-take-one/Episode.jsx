import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {createFilm} from './film.js';
import shots from './shots.json';
import alignedWords from './captions.json';
import {groupWordsToCards, StudioSubtitles} from './Subtitles';

const fps = 30;

export const defaultProps = {
  starts: [0.0, 6.18, 11.66, 15.62, 19.4, 24.88, 30.12, 33.98, 35.74, 44.92, 48.38, 51.04, 59.12, 63.42, 67.94, 73.56],
  seconds: 74.5494,
  audio: 'b1t1-grocery/mix.wav',
};
export const episodeFrames = Math.ceil(defaultProps.seconds * fps);

export function calculateBuyOneTakeOneMetadata({props}) {
  const {starts, seconds} = props;
  if (starts.length !== shots.length || starts.some((start, i) =>
    !Number.isFinite(start) || start < 0 || start >= seconds || (i > 0 && start <= starts[i - 1])) ||
    !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('Provide one increasing shot start for each scene and the narration duration in seconds.');
  }
  return {durationInFrames: Math.ceil(seconds * fps)};
}

export function BuyOneTakeOne({starts, seconds, audio, canvasWidth = 720, captionWords = alignedWords, captionTopPercent = 76}) {
  const canvas = useRef(null);
  const rig = useRef(null);
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const canvasHeight = Math.round(canvasWidth * video.height / video.width);
  const time = frame / video.fps;
  const index = Math.max(0, starts.findLastIndex(start => start <= time));
  const start = starts[index];
  const elapsed = Math.max(0, time - start);
  const duration = Math.max(0.05, (starts[index + 1] ?? seconds) - start);
  const shot = shots[index].id;

  const captions = useMemo(() => groupWordsToCards(captionWords, {
    maxWords: 2,
    maxChars: 18,
    maxGapSec: 0.22,
    endTimeLimit: seconds,
  }), [captionWords, seconds]);

  useLayoutEffect(() => {
    const film = createFilm(canvas.current);
    rig.current = film;
    return () => {
      film.dispose();
      rig.current = null;
    };
  }, [canvasWidth, canvasHeight]);

  useLayoutEffect(() => {
    rig.current?.draw(shot, elapsed, duration, time);
  }, [shot, elapsed, duration, time]);

  return (
    <AbsoluteFill style={{background: '#162d48', fontFamily: 'Arial, sans-serif'}}>
      <canvas ref={canvas} width={canvasWidth} height={canvasHeight} style={{width: video.width, height: video.height}}/>
      {audio && <Audio src={staticFile(audio)}/>}
      <StudioSubtitles cards={captions} topPercent={captionTopPercent}/>
    </AbsoluteFill>
  );
}
