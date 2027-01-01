import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { createFilm } from './film.js';
import { groupWordsToCards, StudioSubtitles } from '../../Subtitles';

const noWords = [];

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function calculateEpisodeMetadata({ props }) {
  const { seconds } = props;
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('Pass the final narration duration in seconds.');
  }
  return { durationInFrames: Math.ceil(seconds * 30) };
}

export function Episode({
  starts,
  seconds,
  audio,
  canvasWidth = 720,
  captionWords = noWords,
  captionTopPercent = 76,
}) {
  const canvas = useRef(null);
  const film = useRef(null);
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasHeight = Math.round((canvasWidth * height) / width);
  const [logos, setLogos] = useState(null);
  const [logoHandle] = useState(() => delayRender('Load official Chooks & Andoks logos'));

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadImage(staticFile('03-andoks-at-chooks-to-go/logos/chooks-logo.png')),
      loadImage(staticFile('03-andoks-at-chooks-to-go/logos/andoks-logo-clean.png')),
    ]).then(([chooksImg, andoksImg]) => {
      if (alive) {
        setLogos({ chooksImg, andoksImg });
        continueRender(logoHandle);
      }
    });
    return () => {
      alive = false;
    };
  }, [logoHandle]);

  const captions = useMemo(
    () =>
      groupWordsToCards(captionWords, {
        maxWords: 2,
        maxChars: 18,
        maxGapSec: 0.22,
        endTimeLimit: seconds,
      }),
    [captionWords, seconds],
  );

  useLayoutEffect(() => {
    if (!logos) return undefined;
    const rig = createFilm(canvas.current, starts, logos);
    film.current = rig;
    return () => {
      rig.dispose();
      film.current = null;
    };
  }, [starts, canvasWidth, canvasHeight, logos]);

  useLayoutEffect(() => {
    if (film.current) {
      film.current.draw(frame / fps);
    }
  }, [frame, fps, starts, canvasWidth, canvasHeight, logos]);

  return (
    <AbsoluteFill>
      <canvas ref={canvas} width={canvasWidth} height={canvasHeight} style={{ width, height }} />
      {audio && <Audio src={staticFile(audio)} />}
      <StudioSubtitles cards={captions} topPercent={captionTopPercent} />
    </AbsoluteFill>
  );
}
