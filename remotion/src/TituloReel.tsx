import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const TituloReel: React.FC<{titulo: string}> = ({titulo}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const entrada = spring({frame, fps, config: {damping: 200}});
  const zoom = interpolate(frame, [0, 90], [1, 1.05]);
  return (
    <AbsoluteFill style={{backgroundColor: '#111', justifyContent: 'center', alignItems: 'center', transform: `scale(${zoom})`}}>
      <div style={{color: 'white', fontFamily: 'sans-serif', fontWeight: 900, fontSize: 90, textAlign: 'center',
        WebkitTextStroke: '3px black', opacity: entrada, transform: `translateY(${(1 - entrada) * 80}px)`}}>
        {titulo}
      </div>
    </AbsoluteFill>
  );
};
