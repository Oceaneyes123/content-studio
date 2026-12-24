import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {createPreview} from './film.js';

export const previewFrames = 420;

export function TawilisPreview() {
  const canvas = useRef(null);
  const rig = useRef(null);
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const seconds = frame / fps;

  useLayoutEffect(() => {
    const preview = createPreview(canvas.current);
    rig.current = preview;
    return () => preview.dispose();
  }, []);
  useLayoutEffect(() => rig.current.draw(seconds), [seconds]);

  const transition = interpolate(seconds, [3.85, 4.2, 4.55], [0, 1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const map = seconds >= 4.2;
  const after = seconds >= 8.4;
  const pill = {
    position: 'absolute', transform: 'translate(-50%, -50%)', background: '#132633',
    border: '1px solid #e0f3e336', padding: '9px 17px', borderRadius: 11,
    whiteSpace: 'nowrap', color: '#f0f4db', fontSize: 30, fontWeight: 700,
  };

  return <AbsoluteFill style={{background: '#132633', fontFamily: 'Arial, sans-serif'}}>
    <canvas ref={canvas} width={width} height={height}/>
    {map ? <AbsoluteFill style={{color: '#f0f4db'}}>
      <div style={{position: 'absolute', top: '8.1%', left: '8%', right: '8%'}}>
        <div style={{fontSize: 31, fontWeight: 700, letterSpacing: 2, color: '#abc9bd'}}>TAAL, BATANGAS</div>
        <div style={{marginTop: 11, fontSize: 65, fontWeight: 800}}>{after ? 'Pagkaraan ng 1754' : 'Bago ang 1754'}</div>
      </div>
      <div style={{...pill, left: '64%', top: '39%'}}>Lawa ng Taal</div>
      <div style={{...pill, left: '27%', top: '69.3%'}}>Balayan Bay</div>
      {after && <>
        <div style={{position: 'absolute', top: '57.7%', left: '23%', width: '22%', height: 2, background: '#f0f4db'}}/>
        <div style={{...pill, left: '51%', top: '57.7%'}}>Ilog Pansipit</div>
      </>}
      <div style={{position: 'absolute', bottom: '10%', left: '8%', right: '8%'}}>
        <div style={{fontSize: 42, fontWeight: 700}}>{after ? 'Unti-unting tumabang ang lawa' : 'Maluwang ang daan ng tubig-dagat'}</div>
        <div style={{marginTop: 11, color: '#abc9bd', fontSize: 26}}>Pinasimpleng mapa</div>
      </div>
    </AbsoluteFill> : <div style={{position: 'absolute', left: '8%', bottom: '11%', color: '#eaf5eb', fontSize: 68, fontWeight: 800}}>Tawilis</div>}
    <AbsoluteFill style={{background: '#132633', opacity: transition, pointerEvents: 'none'}}/>
  </AbsoluteFill>;
}
