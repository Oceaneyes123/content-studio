import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {createFilm, SECONDS_PER_DOG, SHOWCASE} from './film.js';

export const lineupFrames = Math.ceil(SHOWCASE.length * SECONDS_PER_DOG * 30);

export function DogLineupPreview() {
  const ref = useRef(null);
  const rig = useRef(null);
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const seconds = frame / fps;
  const idx = Math.min(SHOWCASE.length - 1, Math.floor(seconds / SECONDS_PER_DOG));
  const current = SHOWCASE[idx];

  useLayoutEffect(() => {
    rig.current = createFilm(ref.current);
    return () => rig.current.dispose();
  }, []);

  useLayoutEffect(() => {
    rig.current.draw(seconds);
  }, [seconds]);

  return (
    <AbsoluteFill>
      <canvas ref={ref} width={width} height={height} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 180,
          textAlign: 'center',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            background: 'rgba(38, 30, 24, 0.84)',
            color: '#fff8ee',
            padding: '18px 34px',
            borderRadius: 24,
            boxShadow: '0 10px 28px rgba(0,0,0,0.18)',
          }}
        >
          <div style={{fontSize: 44, fontWeight: 800, letterSpacing: -0.5}}>
            {idx + 1}. {current.label}
          </div>
          <div style={{fontSize: 28, fontWeight: 500, opacity: 0.86, marginTop: 6}}>
            pose: {current.pose} · emotion: {current.emotion}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
