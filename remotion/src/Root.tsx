import React from 'react';
import {Composition} from 'remotion';
import {TituloReel} from './TituloReel';

// Formato Reel: 1080x1920 (9:16) a 30 fps
export const RemotionRoot: React.FC = () => (
  <Composition
    id="TituloReel"
    component={TituloReel}
    durationInFrames={90}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{titulo: 'Moreno Santos Joiers'}}
  />
);
