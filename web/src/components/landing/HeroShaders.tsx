'use client';

import React, { useEffect, useState } from 'react';
import {
  GodRays,
  GrainGradient,
  MeshGradient,
  Warp,
} from '@paper-design/shaders-react';

export type HeroBgStyle = 'mesh' | 'silk' | 'rays' | 'grain';

interface HeroBackgroundProps {
  style: HeroBgStyle;
  allowExec: boolean;
  className?: string;
}

export function HeroBackground({ style, allowExec, className }: HeroBackgroundProps) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const commonStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    position: 'absolute',
    inset: 0,
  };

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#07090d] ${className ?? ''}`} aria-hidden="true">
      {style === 'mesh' && (
        <MeshGradient
          style={commonStyle}
          speed={reduced ? 0 : 0.45}
          colors={
            allowExec
              ? ['#07090d', '#0d1b2a', '#1b3b1e', '#c6f24e']
              : ['#07090d', '#111827', '#3a1414', '#ff6b57']
          }
          distortion={0.85}
          swirl={0.22}
          grainMixer={0.05}
          grainOverlay={0.06}
        />
      )}

      {style === 'silk' && (
        <Warp
          style={commonStyle}
          speed={reduced ? 0 : 0.4}
          colors={
            allowExec
              ? ['#07090d', '#141c2b', '#223824', '#c6f24e']
              : ['#07090d', '#161b28', '#331718', '#e85d4a']
          }
          proportion={0.42}
          softness={1}
          distortion={0.24}
          swirl={0.82}
          swirlIterations={8}
          shape="edge"
          shapeScale={0.55}
          scale={1.15}
        />
      )}

      {style === 'rays' && (
        <GodRays
          style={commonStyle}
          speed={reduced ? 0 : 0.55}
          colorBack="#07090d"
          colorBloom={allowExec ? '#3d5a12' : '#5e1a14'}
          colors={
            allowExec
              ? ['#0f172a', '#2430e488', '#c6f24ecc', '#eef5d3']
              : ['#0f172a', '#7f1d1d99', '#ff6b57cc', '#ffd2c9']
          }
          offsetX={0.28}
          offsetY={-0.62}
          density={0.34}
          spotty={0.3}
          midIntensity={0.45}
          midSize={0.22}
          intensity={0.78}
          bloom={0.45}
        />
      )}

      {style === 'grain' && (
        <GrainGradient
          style={commonStyle}
          speed={reduced ? 0 : 0.5}
          colorBack="#07090d"
          colors={
            allowExec
              ? ['#142033', '#1f3d28', '#c6f24e']
              : ['#171c2b', '#421818', '#ff6b57']
          }
          softness={0.75}
          intensity={0.44}
          noise={0.36}
          shape="wave"
          scale={1.1}
        />
      )}

      {/* Atmospheric contrast veil so bottom typography and right scenario list always hit AA+ */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, rgba(7,9,13,0.92) 0%, rgba(7,9,13,0.56) 44%, rgba(7,9,13,0.22) 100%)',
        }}
      />
    </div>
  );
}
