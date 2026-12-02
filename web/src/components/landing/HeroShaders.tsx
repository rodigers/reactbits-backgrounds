'use client';

import React from 'react';
import GradientASCII from '@/components/reactbits/GradientASCII';
import GradientWaves from '@/components/reactbits/GradientWaves';
import Grainient from '@/components/reactbits/Grainient';
import GradientBlinds from '@/components/reactbits/GradientBlinds';
import LightRays from '@/components/reactbits/LightRays';

export type HeroBgStyle = 'ascii' | 'waves' | 'grainient' | 'blinds' | 'rays';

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
      {/* Pure reactbits.dev Background Studio defaults */}
      {style === 'ascii' && (
        <GradientASCII
          shape="horizon"
          clickEffect="wave"
          intro={false}
          className="w-full h-full"
        />
      )}

      {style === 'waves' && (
        <GradientWaves
          intro={false}
          className="w-full h-full"
        />
      )}

      {style === 'grainient' && (
        <Grainient
          intro={false}
          className="w-full h-full"
        />
      )}

      {style === 'blinds' && (
        <GradientBlinds
          intro={false}
          className="w-full h-full"
        />
      )}

      {style === 'rays' && (
        <LightRays
          raysOrigin="top-center"
          raysColor="#c6f24e"
          raysSpeed={0.75}
          lightSpread={0.85}
          rayLength={2.0}
          rayDensity={1.15}
          glow={0.8}
          haze={0.3}
          intensity={1.35}
          intro={false}
          className="w-full h-full"
        />
      )}

      {/* Top nav + bottom headline/panel readability scrim while keeping ReactBits Background Studio art vibrant */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(7,9,13,0.68) 0%, rgba(7,9,13,0.18) 12%, rgba(7,9,13,0) 24%, rgba(7,9,13,0) 46%, rgba(7,9,13,0.62) 72%, rgba(7,9,13,0.94) 100%)',
        }}
      />
    </div>
  );
}
