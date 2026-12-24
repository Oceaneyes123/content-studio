import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {createFilm} from './film.js';
import shots from './shots.json';
import captions from './captions.json';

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

export function calculateSnrCakeMetadata({props}) {
  const {starts, seconds} = props;
  if (starts.length !== shots.length || starts.some((start, i) =>
    !Number.isFinite(start) || start < 0 || start >= seconds || (i > 0 && start <= starts[i - 1])) ||
    !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('Provide one increasing shot start for each scene and the narration duration in seconds.');
  }
  return {durationInFrames: Math.ceil(seconds * fps)};
}

function popScale(t, delay = 0, speed = 7.5) {
  const x = Math.max(0, Math.min(1, (t - delay) * speed));
  if (x <= 0) return 0;
  // Crisp spring overshoot (backOut)
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

const pillBase = {
  color: '#fff8e8',
  background: '#16324f',
  padding: '12px 26px',
  fontWeight: 900,
  fontSize: 40,
  borderRadius: 18,
  display: 'inline-block',
  boxShadow: '0 10px 24px rgba(0,0,0,0.32)',
  border: '3px solid rgba(255,232,163,0.55)',
};

function Captions({time}) {
  const chunk = captions.find(c => time >= c.s && time < c.e);
  if (!chunk) return null;
  const enter = Math.min(1, (time - chunk.s) * 14);
  const scale = 0.88 + 0.12 * enter;
  return (
    <div style={{
      position: 'absolute',
      bottom: '13%',
      left: '6%',
      right: '6%',
      textAlign: 'center',
      pointerEvents: 'none',
      transform: `scale(${scale})`,
    }}>
      <div style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '10px 26px',
        padding: '10px 22px',
        borderRadius: 20,
        background: 'rgba(14, 29, 46, 0.62)',
        backdropFilter: 'blur(4px)',
      }}>
        {chunk.words.map((item, idx) => {
          const active = time >= item.s && time <= item.e + 0.06;
          return (
            <span key={idx} style={{
              fontSize: 60,
              fontWeight: 900,
              lineHeight: 1.06,
              color: active ? '#ffcf54' : '#ffffff',
              WebkitTextStroke: '7px #12253a',
              paintOrder: 'stroke fill',
              transform: active ? 'scale(1.12) translateY(-4px)' : 'scale(1)',
              display: 'inline-block',
              transition: 'none',
              textShadow: '0 6px 14px rgba(0,0,0,0.45)',
            }}>
              {item.w}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Graphics({shot, elapsed, progress}) {
  if (shot === 'title' && elapsed > 0.05) {
    const s = popScale(elapsed, 0.05, 4.5);
    const tilt = Math.sin(elapsed * 5.2) * 1.4;
    return (
      <div style={{
        position: 'absolute', top: '6.8%', left: '5%', right: '5%', textAlign: 'center',
        color: '#fff8e8', fontSize: 84, lineHeight: 0.98, fontWeight: 900,
        WebkitTextStroke: '12px #16324f', paintOrder: 'stroke fill',
        letterSpacing: '-1px',
        transform: `scale(${s}) rotate(${tilt}deg)`,
      }}>
        Bakit nagkakagulo<br/>sa <span style={{color: '#ffcf54'}}>S&amp;R cake?</span>
      </div>
    );
  }
  if (shot === 'myth' && progress > 0.04 && progress < 0.95) {
    const drop = Math.max(0, (progress - 0.62) / 0.33);
    const fade = 1 - drop * 0.65;
    const s1 = popScale(elapsed, 0.08, 4.5);
    const s2 = popScale(elapsed, 0.28, 4.5);
    return (
      <div style={{
        position: 'absolute', inset: '12% 7% auto', display: 'flex',
        justifyContent: 'space-between', opacity: fade,
      }}>
        <span style={{
          ...pillBase, background: '#8f2d36',
          transform: `translateY(${drop * 90}px) rotate(${-5 - drop * 16}deg) scale(${s1})`,
        }}>Secret recipe?</span>
        <span style={{
          ...pillBase, background: '#9c5a18',
          transform: `translateY(${drop * 110}px) rotate(${5 + drop * 18}deg) scale(${s2})`,
        }}>Promo lang?</span>
      </div>
    );
  }
  if (shot === 'truth' && elapsed > 0.08) {
    return (
      <div style={{
        position: 'absolute', top: '10%', left: '6%', right: '6%',
        display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap',
      }}>
        <span style={{...pillBase, background: '#1e5b78', fontSize: 36, transform: `scale(${popScale(elapsed, 0.15, 5)})`}}>1. Sukat</span>
        <span style={{...pillBase, background: '#b36b19', fontSize: 36, transform: `scale(${popScale(elapsed, 0.55, 5)})`}}>2. Card</span>
        <span style={{...pillBase, background: '#a6343e', fontSize: 36, transform: `scale(${popScale(elapsed, 0.95, 5)})`}}>3. FOMO</span>
      </div>
    );
  }
  if (shot === 'compare_size' && elapsed > 0.1) {
    const s1 = popScale(elapsed, 0.12, 5);
    const s2 = popScale(elapsed, 0.36, 5);
    return (
      <div style={{
        position: 'absolute', inset: '68% 8% auto', display: 'flex', justifyContent: 'space-between',
      }}>
        <span style={{...pillBase, background: '#1b5f66', transform: `scale(${s1})`}}>1 Malaki</span>
        <span style={{...pillBase, background: '#7d4431', transform: `scale(${s2})`}}>Ilang maliit</span>
      </div>
    );
  }
  if (shot === 'card' && elapsed > 0.08) {
    const s = popScale(elapsed, 0.08, 4.5);
    const pulse = 1 + Math.sin(elapsed * 7.5) * 0.03;
    return (
      <div style={{
        position: 'absolute', top: '9%', left: '0', right: '0', textAlign: 'center',
        transform: `scale(${s * pulse})`,
      }}>
        <span style={{...pillBase, background: '#16324f', fontSize: 44}}>
          Membership <span style={{color: '#ffcf54'}}>Mindset</span>
        </span>
      </div>
    );
  }
  if (shot === 'daily' && elapsed > 0.08) {
    const left = Math.max(2, Math.round(12 - progress * 10));
    const urgent = left <= 4;
    const bounce = urgent ? 1 + Math.abs(Math.sin(elapsed * 12)) * 0.08 : 1;
    return (
      <div style={{
        position: 'absolute', top: '4.5%', left: '0', right: '0', textAlign: 'center',
        transform: `scale(${popScale(elapsed, 0.08, 5) * bounce})`,
      }}>
        <span style={{...pillBase, background: urgent ? '#c92a3c' : '#1b5f66', fontSize: 42}}>
          Stock ngayon: {left}/12
        </span>
      </div>
    );
  }
  if (shot === 'scroll' && elapsed > 0.05) {
    const pct = Math.min(99, Math.round(28 + progress * 71));
    const shakeX = pct > 70 ? Math.sin(elapsed * 32) * 5 : 0;
    return (
      <>
        <div style={{
          position: 'absolute', top: '4.8%', left: '10%', right: '10%', textAlign: 'center',
          transform: `translateX(${shakeX}px) scale(${popScale(elapsed, 0.05, 5)})`,
        }}>
          <div style={{...pillBase, display: 'block', padding: '14px 22px', background: '#2a1620'}}>
            <div style={{fontSize: 36, marginBottom: 8, color: pct > 75 ? '#ff5964' : '#ffcf54'}}>
              FOMO Meter: {pct}%
            </div>
            <div style={{height: 22, borderRadius: 12, background: '#4a2936', overflow: 'hidden'}}>
              <div style={{width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #ffb84d, #e63946)'}}/>
            </div>
          </div>
        </div>
        {progress > 0.25 && (
          <div style={{
            position: 'absolute', top: '24%', right: '5%',
            transform: `rotate(8deg) scale(${popScale(elapsed, 1.45, 5)})`,
          }}>
            <span style={{...pillBase, background: '#c92a3c', fontSize: 30, padding: '8px 16px'}}>UBOS NA!</span>
          </div>
        )}
        {progress > 0.5 && (
          <div style={{
            position: 'absolute', top: '34%', right: '5%',
            transform: `rotate(-7deg) scale(${popScale(elapsed, 2.9, 5)})`,
          }}>
            <span style={{...pillBase, background: '#d97706', fontSize: 28, padding: '8px 16px'}}>LAST 1!</span>
          </div>
        )}
      </>
    );
  }
  if (shot === 'resolve' && elapsed > 0.06) {
    return (
      <div style={{
        position: 'absolute', top: '9%', left: '5%', right: '5%',
        display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap',
      }}>
        <span style={{...pillBase, background: '#1b5f66', fontSize: 38, transform: `scale(${popScale(elapsed, 0.08, 5)})`}}>Sulit</span>
        <span style={{...pillBase, background: '#a6343e', fontSize: 38, transform: `scale(${popScale(elapsed, 0.36, 5)})`}}>Limitado</span>
        <span style={{...pillBase, background: '#b36b19', fontSize: 38, transform: `scale(${popScale(elapsed, 0.64, 5)})`}}>Hype</span>
      </div>
    );
  }
  return null;
}

export function SnrCake({starts, seconds, audio, canvasWidth = 720}) {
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

  useLayoutEffect(() => {
    rig.current = createFilm(canvas.current);
    return () => {
      rig.current?.dispose();
      rig.current = null;
    };
  }, [canvasWidth, canvasHeight]);

  useLayoutEffect(() => {
    rig.current?.draw(shot, elapsed, duration, time);
  }, [shot, elapsed, duration, time]);

  return (
    <AbsoluteFill style={{background: '#16324f', fontFamily: 'Arial, sans-serif'}}>
      <canvas ref={canvas} width={canvasWidth} height={canvasHeight} style={{width: video.width, height: video.height}}/>
      {audio && <Audio src={staticFile(audio)}/>}
      <Graphics shot={shot} elapsed={elapsed} progress={elapsed / duration}/>
      <Captions time={time}/>
    </AbsoluteFill>
  );
}
