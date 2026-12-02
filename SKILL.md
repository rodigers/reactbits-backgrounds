---
name: reactbits-backgrounds
description: Fetch and integrate ready-made WebGL/Canvas studio backgrounds from reactbits.dev (GradientBlinds, GradientASCII, GradientWaves, Grainient, LightRays, Aurora, DarkVeil, Silk, Beams, Prism, LightPillar) with zero extra dependencies and crisp text readability.
---
# ReactBits Background Studio Cookbook

Use this skill whenever the user wants modern, studio-grade WebGL or Canvas hero/section backgrounds from `reactbits.dev` without writing generic CSS gradients or AI-slop meshes from scratch.

## How to Fetch Official Components Directly

Every ReactBits component is published as a self-contained JSON payload on the official `reactbits.dev` registry (`TS-TW` = TypeScript + Tailwind, `TS-CSS` = TypeScript + CSS, `JS-TW`, `JS-CSS`):

```bash
curl -fsSL "https://reactbits.dev/r/<ComponentName>-TS-TW.json" -o /tmp/rb.json
jq -r '.files[0].content' /tmp/rb.json > src/components/reactbits/<ComponentName>.tsx
```

Check `.dependencies` in the JSON (`jq '.dependencies' /tmp/rb.json`) before copying. Many pure WebGL2/Canvas backgrounds (`GradientBlinds`, `GradientASCII`, `GradientWaves`, `Grainient`, `LightRays`, `Aurora`, `DarkVeil`) have **zero external dependencies** (`[]`). Others like `Silk`, `Beams`, or `Prism` may list `three` or `ogl`.

## Best Ready-Made Presets (Keep ReactBits Native Palettes)

1. **`GradientBlinds`** (`GradientBlinds-TS-TW`)
   - Sleek vertical light-catching blinds with pointer spotlight (`#FF9FFC`, `#5227FF` default).
   - Recommended usage: `<GradientBlinds intro={false} dpr={1.5} className="w-full h-full" />`
2. **`GradientASCII`** (`GradientASCII-TS-TW`)
   - `Atmosphere` preset (built-in default: `['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8']`, `shape="horizon"`, `clickEffect="wave"`).
   - Interactive ASCII field that scrambles under the cursor.
3. **`GradientWaves`** (`GradientWaves-TS-TW`)
   - Flowing 3D silk horizon waves (`#5227FF`, `#FF9FFC`, `#FFFFFF` default).
4. **`Grainient`** (`Grainient-TS-TW`)
   - Warm liquid film-grain gradient (`['#120f17', '#2a0f0a', '#9a3412', '#f97316', '#fed7aa']` default).
5. **`LightRays`** (`LightRays-TS-TW`)
   - Volumetric overhead light shafts (`raysOrigin="top-center"`, `intensity={1.35}`, `followMouse`).
6. **`Aurora`** (`Aurora-TS-TW`) & **`DarkVeil`** (`DarkVeil-TS-TW`)
   - Multi-layer northern lights (`layers={3}`) and flowing satin veil.

## Production Rules

1. **Preserve ReactBits native aesthetics:** Prefer each component's built-in Background Studio palette unless the user asks to recolor it.
2. **Always add a readability scrim:** Place a `pointer-events-none absolute inset-0` overlay over the canvas (`linear-gradient(to bottom, rgba(7,9,13,0.56) 0%, rgba(7,9,13,0) 16%, rgba(7,9,13,0) 42%, rgba(7,9,13,0.72) 72%, rgba(7,9,13,0.95) 100%)`) so navbar links and hero typography maintain >= 4.5:1 contrast even over bright highlights.
3. **Never block window pointer events:** ReactBits backgrounds attach `pointermove`/`pointerdown` to `window`, so keep your hero container non-blocking where needed and set `intro={false}` if you want immediate full-frame readiness on SSR/hydration.
4. **Ensure parent height & cap mobile DPR:** Always wrap inside a sized `relative` or `absolute inset-0` container with explicit height, and cap `dpr={1.5}` on WebGL shaders for smooth 60fps mobile performance.
