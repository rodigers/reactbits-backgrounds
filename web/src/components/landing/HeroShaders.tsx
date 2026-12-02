'use client';

import React from 'react';
import GradientBlinds from '@/components/reactbits/GradientBlinds';

export function HeroBackground({ className }: { className?: string }) {
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#07090d] ${className ?? ''}`}
      aria-hidden="true"
    >
      <GradientBlinds
        intro={false}
        className="w-full h-full"
      />

      {/* Clean bottom & subtle top scrim so hero headline and scenario panel stay razor-sharp */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(7,9,13,0.56) 0%, rgba(7,9,13,0) 16%, rgba(7,9,13,0) 42%, rgba(7,9,13,0.72) 72%, rgba(7,9,13,0.95) 100%)',
        }}
      />
    </div>
  );
}
