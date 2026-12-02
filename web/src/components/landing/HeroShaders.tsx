'use client';

import React from 'react';
import LightRays from '@/components/reactbits/LightRays';
import Aurora from '@/components/reactbits/Aurora';
import DarkVeil from '@/components/reactbits/DarkVeil';

export type HeroBgStyle = 'rays' | 'aurora' | 'veil';

interface HeroBackgroundProps {
  style: HeroBgStyle;
  className?: string;
}

export function HeroBackground({ style, className }: HeroBackgroundProps) {
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#07090d] ${className ?? ''}`}
      aria-hidden="true"
    >
      {style === 'rays' && (
        <LightRays
          raysOrigin="top-center"
          raysColor="#c6f24e"
          raysSpeed={0.75}
          lightSpread={0.85}
          rayLength={2.1}
          rayDensity={1.2}
          raySharpness={0.38}
          glow={0.85}
          haze={0.32}
          atmosphere={0.55}
          intensity={1.55}
          followMouse
          mouseInfluence={0.16}
          noiseAmount={0.04}
          distortion={0.08}
          intro={false}
          className="w-full h-full"
        />
      )}

      {style === 'aurora' && (
        <Aurora
          colorStops={['#0d9488', '#c6f24e', '#1d4ed8']}
          amplitude={1.0}
          blend={0.58}
          speed={0.65}
          height={0.6}
          scale={1.05}
          glow={0.55}
          brightness={0.78}
          layers={3}
          direction="top"
          mouseInteraction
          intro={false}
          className="w-full h-full"
        />
      )}

      {style === 'veil' && (
        <DarkVeil
          color="#c6f24e"
          speed={0.6}
          scale={1.05}
          flow={0.85}
          warp={0.45}
          brightness={1.35}
          sheen={0.88}
          glow={0.6}
          grain={0.03}
          fade={0.22}
          mouseInteraction
          mouseStrength={0.5}
          intro={false}
          className="w-full h-full"
        />
      )}

      {/* Top nav + bottom headline readability scrim while preserving vibrant mid-stage shader */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(7,9,13,0.52) 0%, rgba(7,9,13,0) 18%, rgba(7,9,13,0) 56%, rgba(7,9,13,0.88) 100%)',
        }}
      />
    </div>
  );
}
