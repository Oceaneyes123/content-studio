import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import {createFilm} from './film.js';
import shots from './shots.json';

const fps = 30;
const secondsPerWord = 60 / 152;
let runningTime = 0;
export const boardTiming = shots.map(({text}) => {
  const start = runningTime;
  runningTime += text.split(/\s+/).length * secondsPerWord + (text.match(/[,.?]/g)?.length ?? 0) * 0.12;
  return start;
});
export const defaultProps = {starts: boardTiming, seconds: runningTime};
export const episodeFrames = Math.ceil(runningTime * fps);

export function calculateIceMetadata({props}) {
  const {starts, seconds} = props;
  if (starts.length !== shots.length || starts.some((start, i) =>
    !Number.isFinite(start) || start < 0 || start >= seconds || (i > 0 && start <= starts[i - 1])) ||
    !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('Provide one increasing shot start for each scene and the narration duration in seconds.');
  }
  return {durationInFrames: Math.ceil(seconds * fps)};
}

const pill = {
  color: '#fff8e1', background: '#213a49', padding: '11px 25px',
  fontWeight: 800, fontSize: 42, borderRadius: 16, display: 'inline-block',
};

function Graphics({shot, progress}) {
  if (shot === 'title' && progress > 0.08) {
    return <div style={{position: 'absolute', top: '8.5%', left: '8%', right: '8%', textAlign: 'center',
      color: '#fff8e1', fontSize: 85, lineHeight: 0.98, fontWeight: 900,
      WebkitTextStroke: '11px #25444a', paintOrder: 'stroke fill'}}>
      Bakit ang daming <span style={{color: '#ffcf67'}}>yelo?</span>
    </div>;
  }
  if (shot === 'mix' && progress > 0.11 && progress < 0.81) {
    return <div style={{position: 'absolute', inset: '16% 9% auto', display: 'flex', justifyContent: 'space-between'}}>
      <span style={{...pill, background: '#854529'}}>Syrup</span>
      <span style={{...pill, background: '#24677a'}}>Tubig na may bula</span>
    </div>;
  }
  if ((shot === 'cost' || shot === 'tradeoff') && progress > 0.23) {
    return <div style={{position: 'absolute', inset: '71% 12% auto', display: 'flex', justifyContent: 'space-between'}}>
      <span style={pill}>May yelo</span>
      <span style={pill}>Walang yelo</span>
    </div>;
  }
  return null;
}

export function FastFoodIce({starts, seconds, audio, canvasWidth = 720}) {
  const canvas = useRef(null);
  const rig = useRef(null);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const canvasHeight = Math.round(canvasWidth * video.height / video.width);
  const time = frame / video.fps;
  const index = Math.max(0, starts.findLastIndex(start => start <= time));
  const start = starts[index];
  const elapsed = Math.max(0, time - start);
  const duration = (starts[index + 1] ?? seconds) - start;
  const shot = shots[index].id;

  const draw = useRef(null);
  useLayoutEffect(() => {
    draw.current = film => film.draw(shot, elapsed, duration);
    if (rig.current) draw.current(rig.current);
  }, [shot, elapsed, duration]);
  useLayoutEffect(() => {
    const handle = delayRender('Load Coca-Cola wordmark');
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
    logo.onerror = () => cancelRender(new Error('Could not load the Coca-Cola wordmark.'));
    logo.src = staticFile('fast-food-ice/coca-cola-white.png');
    return () => {
      logo.onload = logo.onerror = null;
      rig.current?.dispose();
      rig.current = null;
      continueRender(handle);
    };
  }, [delayRender, continueRender, cancelRender, canvasWidth, canvasHeight]);

  return <AbsoluteFill style={{background: '#213a49', fontFamily: 'Arial, sans-serif'}}>
    <canvas ref={canvas} width={canvasWidth} height={canvasHeight} style={{width: video.width, height: video.height}}/>
    {audio && <Audio src={staticFile(audio)}/>}
    <Graphics shot={shot} progress={elapsed / duration}/>
  </AbsoluteFill>;
}
