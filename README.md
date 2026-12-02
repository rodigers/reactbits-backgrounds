# reactbits-backgrounds

A reusable AI coding agent skill for fetching and integrating studio-grade WebGL2 and Canvas backgrounds from [reactbits.dev](https://reactbits.dev) with zero extra dependencies, crisp text contrast, and mobile-optimized DPR.

## What's Inside

- [`SKILL.md`](./SKILL.md) — Agent skill instructions covering:
  - Direct registry extraction from `https://reactbits.dev/r/<ComponentName>-TS-TW.json`
  - Curated zero-dependency WebGL2/Canvas presets (`GradientBlinds`, `GradientASCII`, `GradientWaves`, `Grainient`, `LightRays`, `Aurora`, `DarkVeil`)
  - Production readability scrims, SSR hydration (`intro={false}`), and mobile GPU optimization (`dpr={1.5}`)

## Quick Usage

### 1. Fetch any ReactBits background directly
```bash
curl -fsSL "https://reactbits.dev/r/GradientBlinds-TS-TW.json" -o /tmp/rb.json
jq -r '.files[0].content' /tmp/rb.json > src/components/reactbits/GradientBlinds.tsx
```

### 2. Render with a readability scrim & capped mobile DPR
```tsx
import GradientBlinds from '@/components/reactbits/GradientBlinds';

export function HeroBackground() {
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07090d]" aria-hidden="true">
      <GradientBlinds intro={false} dpr={1.5} className="w-full h-full" />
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
```

## Install as an Agent Skill

Copy `SKILL.md` into your agent's skills directory (for example `~/.gemini/skills/reactbits-backgrounds/SKILL.md` or `.agents/skills/reactbits-backgrounds/SKILL.md`).
