'use client';

import React, { useEffect, useRef } from 'react';
import type { Bit } from '@circuits/index';

export type HeroBgStyle = 'wafer' | 'monolith' | 'manhattan';

interface ShaderProps {
  allowExec: boolean;
  signals: readonly Bit[];
  runKey: string | number;
  activeOutputIndex: number; // 0 = allowExec, 1..4 = error outputs
  className?: string;
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// ─────────────────────────────────────────────────────────────────────────────
// OPTION 1: Photolithography Silicon Wafer Shader (WebGL GLSL)
// Optical diffraction sheen, stepped die reticles, UV exposure wavefront sweep,
// grazing pointer light, and fine lithographic grain.
// ─────────────────────────────────────────────────────────────────────────────
const WAFER_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_sweep;
uniform float u_isError;
uniform vec2 u_res;
uniform vec2 u_mouse;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

  // Obsidian silicon substrate base
  vec3 bg = vec3(0.027, 0.035, 0.051);
  vec3 lime = vec3(0.776, 0.949, 0.306);
  vec3 red = vec3(1.0, 0.420, 0.341);
  vec3 accent = mix(lime, red, u_isError);

  // Subtle wafer concentric interference rings
  vec2 waferCenter = vec2(0.18 * aspect, 0.22);
  float dist = length(p - waferCenter);
  float rings = sin(dist * 36.0 - u_time * 0.45) * 0.5 + 0.5;
  rings = pow(rings, 3.0) * smoothstep(1.35, 0.08, dist);

  // Anisotropic brushed metallic specular from cursor + slow drift
  vec2 lightPos = mix(vec2(0.25 * aspect * sin(u_time * 0.22), 0.15 * cos(u_time * 0.18)), m, 0.65);
  float dLight = length(p - lightPos);
  float sheen = exp(-dLight * 2.4) * 0.28;

  // Lithography die reticle grid (macro dies + micro sub-cells)
  vec2 dieUV = (p + vec2(u_time * 0.008, 0.0)) * 5.2;
  vec2 dieCell = fract(dieUV);
  vec2 dieId = floor(dieUV);
  float cellRand = hash21(dieId);

  float lineX = smoothstep(0.018, 0.0, min(dieCell.x, 1.0 - dieCell.x));
  float lineY = smoothstep(0.018, 0.0, min(dieCell.y, 1.0 - dieCell.y));
  float reticle = max(lineX, lineY);

  // Subtle sub-cell silicon blocks inside each die
  vec2 subUV = fract(dieUV * 4.0);
  float subBlock = step(0.12, subUV.x) * step(subUV.x, 0.88) * step(0.18, subUV.y) * step(subUV.y, 0.82);
  float dieFill = smoothstep(0.35, 0.95, hash21(dieId + floor(dieUV * 4.0) * 0.13)) * subBlock;

  // Active UV exposure wavefront sweeping left-to-right on scenario change
  float wavePos = mix(-0.4, 1.45, u_sweep);
  float waveDist = abs(uv.x - wavePos);
  float waveBeam = exp(-waveDist * 14.0) * (1.0 - smoothstep(0.88, 1.0, u_sweep));
  float waveTrail = smoothstep(wavePos + 0.05, wavePos - 0.35, uv.x) * smoothstep(0.0, 0.2, u_sweep);

  // Soft volumetric aura anchored top-right behind the die readout
  float aura = exp(-length((p - vec2(0.32 * aspect, 0.18)) * vec2(0.9, 1.35)) * 2.2);

  // Compose optical layers
  vec3 col = bg;
  col += vec3(0.07, 0.09, 0.13) * (rings * 0.45 + sheen * 0.9);
  col += vec3(0.11, 0.14, 0.19) * reticle * (0.28 + sheen * 1.4);
  col += vec3(0.08, 0.11, 0.15) * dieFill * (0.35 + rings * 0.5);

  // Signal-colored optical exposure
  float activeCells = smoothstep(0.72, 0.96, sin(cellRand * 6.283 + u_time * 0.8) * 0.5 + 0.5);
  col += accent * dieFill * activeCells * (0.09 + waveTrail * 0.08);
  col += accent * reticle * (0.06 + waveBeam * 0.65);
  col += accent * aura * (0.14 + 0.04 * sin(u_time * 1.4));
  col += accent * waveBeam * 0.28;

  // Fine lithographic film grain
  float g = (hash21(uv * u_res + fract(u_time)) - 0.5) * 0.022;
  col += g;

  // Clean bottom & edge vignette so typography pops with high contrast
  float fadeBottom = smoothstep(0.06, 0.52, uv.y);
  float fadeTop = smoothstep(1.02, 0.86, uv.y);
  col = mix(bg, col, fadeBottom * fadeTop);

  gl_FragColor = vec4(col, 1.0);
}
`;

// ─────────────────────────────────────────────────────────────────────────────
// OPTION 2: Stepped Silicon Monolith / Die Relief Shader (WebGL GLSL)
// Analytical heightfield normals, architectural stepped die terraces, grazing
// metallic rim light, and glowing bus channels flowing through the trenches.
// ─────────────────────────────────────────────────────────────────────────────
const MONOLITH_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_sweep;
uniform float u_isError;
uniform vec2 u_res;
uniform vec2 u_mouse;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float heightField(vec2 p) {
  // Stepped architectural die terraces
  vec2 q = p * 3.2;
  vec2 id = floor(q);
  vec2 f = fract(q);
  float h1 = floor(hash21(id) * 4.0) / 4.0;
  float bevel = smoothstep(0.0, 0.08, f.x) * smoothstep(1.0, 0.92, f.x)
              * smoothstep(0.0, 0.08, f.y) * smoothstep(1.0, 0.92, f.y);

  // Secondary micro-stepped memory arrays
  vec2 q2 = p * 9.6;
  vec2 id2 = floor(q2);
  vec2 f2 = fract(q2);
  float h2 = step(0.55, hash21(id2)) * 0.22;
  float b2 = smoothstep(0.0, 0.14, f2.x) * smoothstep(1.0, 0.86, f2.x)
           * smoothstep(0.0, 0.14, f2.y) * smoothstep(1.0, 0.86, f2.y);

  // Subtle slow tectonic wave
  float wave = sin(p.x * 2.2 - u_time * 0.55 + p.y * 1.1) * 0.06;
  return h1 * bevel * 0.65 + h2 * b2 + wave;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

  vec3 bg = vec3(0.027, 0.035, 0.051);
  vec3 lime = vec3(0.776, 0.949, 0.306);
  vec3 red = vec3(1.0, 0.420, 0.341);
  vec3 accent = mix(lime, red, u_isError);

  // Slight perspective tilt for architectural depth
  vec2 tp = vec2(p.x / (1.0 - uv.y * 0.28), p.y * 1.15);

  // Compute surface normal via finite differences
  float eps = 0.008;
  float h = heightField(tp);
  float hx = heightField(tp + vec2(eps, 0.0));
  float hy = heightField(tp + vec2(0.0, eps));
  vec3 N = normalize(vec3((h - hx) * 6.5, (h - hy) * 6.5, 1.0));

  // Studio key light + pointer rim light
  vec3 L1 = normalize(vec3(0.6 + m.x * 0.8, 0.5 + m.y * 0.8, 0.9));
  vec3 L2 = normalize(vec3(-0.7, 0.35, 0.5));
  vec3 V = vec3(0.0, 0.0, 1.0);

  float diff = max(dot(N, L1), 0.0);
  float rim = pow(max(dot(N, L2), 0.0), 3.0);
  vec3 H = normalize(L1 + V);
  float spec = pow(max(dot(N, H), 0.0), 28.0);

  // Edge detection on the terraces (trench channels)
  float edge = clamp(length(vec2(h - hx, h - hy)) * 9.0, 0.0, 1.0);

  // Travelling signal pulse along horizontal trenches
  float pulse = exp(-abs(fract(tp.x * 0.55 - u_time * 0.28) - 0.5) * 14.0);
  float sweepGlow = exp(-abs(uv.x - mix(-0.3, 1.35, u_sweep)) * 11.0) * (1.0 - smoothstep(0.85, 1.0, u_sweep));

  vec3 metal = vec3(0.055, 0.068, 0.092) + vec3(0.09, 0.11, 0.15) * diff + vec3(0.18, 0.21, 0.27) * spec;
  vec3 col = mix(bg, metal, 0.85);

  // Subtle rim tint & glowing signal trenches
  col += accent * rim * 0.08;
  col += accent * edge * (0.12 + 0.35 * pulse + 0.55 * sweepGlow);

  // Fine grain
  col += (hash21(uv * u_res + fract(u_time)) - 0.5) * 0.018;

  // Clean fade behind bottom headline
  float mask = smoothstep(0.08, 0.54, uv.y) * smoothstep(1.04, 0.84, uv.y);
  col = mix(bg, col, mask);

  gl_FragColor = vec4(col, 1.0);
}
`;

function WebGLShaderCanvas({
  fragSrc,
  allowExec,
  runKey,
  className,
}: {
  fragSrc: string;
  allowExec: boolean;
  runKey: string | number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    isError: allowExec ? 0 : 1,
    targetError: allowExec ? 0 : 1,
    sweepStart: 0,
    mouseX: 0.62,
    mouseY: 0.65,
    targetMouseX: 0.62,
    targetMouseY: 0.65,
  });

  useEffect(() => {
    stateRef.current.targetError = allowExec ? 0 : 1;
    stateRef.current.sweepStart = performance.now();
  }, [allowExec, runKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uSweep = gl.getUniformLocation(prog, 'u_sweep');
    const uIsError = gl.getUniformLocation(prog, 'u_isError');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      stateRef.current.targetMouseX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      stateRef.current.targetMouseY = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    stateRef.current.sweepStart = t0;
    let raf = 0;

    const render = (now: number) => {
      const st = stateRef.current;
      st.isError += (st.targetError - st.isError) * 0.08;
      st.mouseX += (st.targetMouseX - st.mouseX) * 0.06;
      st.mouseY += (st.targetMouseY - st.mouseY) * 0.06;

      const elapsed = reduce ? 1.0 : (now - t0) / 1000;
      const sweep = reduce ? 1.0 : Math.min(1.0, (now - st.sweepStart) / 1350);

      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uSweep, sweep);
      gl.uniform1f(uIsError, st.isError);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, st.mouseX, st.mouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduce) {
        raf = requestAnimationFrame(render);
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [fragSrc]);

  return <canvas ref={canvasRef} className={`block w-full h-full ${className ?? ''}`} aria-hidden="true" />;
}

// ─────────────────────────────────────────────────────────────────────────────
// OPTION 3: Clean Manhattan EDA Mask Bus (Canvas 2D)
// Architectural 90°/45° orthogonal bus traces organized into 5 clean logic lanes
// (zero spaghetti!), with glowing signal pulses and volumetric output halo.
// ─────────────────────────────────────────────────────────────────────────────
const LANES = [
  { inLabel: 'Quorum + Cap', outLabel: 'Release funds', idx: 0 },
  { inLabel: 'DELEGATECALL', outLabel: 'DELEGATECALL blocked', idx: 1 },
  { inLabel: 'Epoch + Whitelist', outLabel: 'Cap or whitelist breach', idx: 2 },
  { inLabel: 'Signer Popcount', outLabel: 'Quorum missing', idx: 3 },
  { inLabel: 'Freeze Latch', outLabel: 'Vault frozen', idx: 4 },
];

function ManhattanBusCanvas({
  allowExec,
  activeOutputIndex,
  runKey,
  className,
}: {
  allowExec: boolean;
  activeOutputIndex: number;
  runKey: string | number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const t = reduce ? 1 : (now - start) / 1000;
      const sweep = reduce ? 1 : Math.min(1, (now - start) / 1100);
      const wide = w >= 760;
      const padL = wide ? 176 : 28;
      const padR = wide ? 228 : 28;
      const padT = 104;
      const padB = 56;
      const innerW = w - padL - padR;
      const innerH = h - padT - padB;

      const signalCol = '#c6f24e';
      const dangerCol = '#ff6b57';
      const activeCol = allowExec ? signalCol : dangerCol;

      // Subtle architectural registration grid (only clean ticks, no noisy mesh)
      ctx.strokeStyle = 'rgba(237, 239, 243, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 6; i++) {
        const gx = padL + (innerW * i) / 6;
        ctx.beginPath();
        ctx.moveTo(gx, padT - 18);
        ctx.lineTo(gx, h - padB + 18);
        ctx.stroke();
      }

      // Soft volumetric glow behind the active output pin
      const activeY = padT + ((activeOutputIndex + 0.5) / LANES.length) * innerH;
      const halo = ctx.createRadialGradient(w - padR, activeY, 4, w - padR, activeY, Math.min(w * 0.42, 340));
      halo.addColorStop(0, allowExec ? 'rgba(198, 242, 78, 0.22)' : 'rgba(255, 107, 87, 0.24)');
      halo.addColorStop(1, 'rgba(7, 9, 13, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // Draw 5 clean Manhattan-routed logic buses
      LANES.forEach((lane, i) => {
        const y = padT + ((i + 0.5) / LANES.length) * innerH;
        const isAct = i === activeOutputIndex;
        const jogX1 = padL + innerW * (0.28 + i * 0.05);
        const jogX2 = jogX1 + 26;
        const offset = (i - 2) * 8;

        // 3 parallel micro-traces per bus (data, clock, parity)
        const offsets = [-6, 0, 6];
        offsets.forEach((dy, subIdx) => {
          const isMain = subIdx === 1;
          ctx.beginPath();
          ctx.moveTo(padL, y + dy);
          ctx.lineTo(jogX1, y + dy);
          ctx.lineTo(jogX2, y + dy + offset);
          ctx.lineTo(padL + innerW * 0.72, y + dy + offset);
          ctx.lineTo(padL + innerW * 0.72 + 26, y + dy);
          ctx.lineTo(w - padR, y + dy);

          if (isAct && isMain) {
            ctx.strokeStyle = activeCol;
            ctx.lineWidth = 2;
          } else if (isAct) {
            ctx.strokeStyle = allowExec ? 'rgba(198, 242, 78, 0.32)' : 'rgba(255, 107, 87, 0.32)';
            ctx.lineWidth = 1;
          } else {
            ctx.strokeStyle = isMain ? 'rgba(237, 239, 243, 0.14)' : 'rgba(237, 239, 243, 0.05)';
            ctx.lineWidth = 1;
          }
          ctx.stroke();
        });

        // Animated signal packet on the active bus
        if (isAct && !reduce) {
          const p = (t * 0.42) % 1;
          const px = padL + innerW * p;
          const py =
            px < jogX1
              ? y
              : px < jogX2
                ? y + ((px - jogX1) / 26) * offset
                : px < padL + innerW * 0.72
                  ? y + offset
                  : px < padL + innerW * 0.72 + 26
                    ? y + offset * (1 - (px - (padL + innerW * 0.72)) / 26)
                    : y;

          const grad = ctx.createRadialGradient(px, py, 1, px, py, 22);
          grad.addColorStop(0, activeCol);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, 22, 0, Math.PI * 2);
          ctx.fill();
        }

        // Input & output pins
        ctx.fillStyle = isAct ? activeCol : 'rgba(237, 239, 243, 0.25)';
        ctx.fillRect(padL - 4, y - 4, 8, 8);
        ctx.fillRect(w - padR - 5, y - 5, 10, 10);

        if (isAct) {
          ctx.strokeStyle = allowExec ? 'rgba(198, 242, 78, 0.5)' : 'rgba(255, 107, 87, 0.5)';
          ctx.lineWidth = 1;
          ctx.strokeRect(w - padR - 10, y - 10, 20, 20);
        }

        // Labels on wide screens
        if (wide) {
          ctx.font = `${isAct ? 600 : 500} 13px 'Instrument Sans', system-ui, sans-serif`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'right';
          ctx.fillStyle = isAct ? '#edeff3' : '#8993a5';
          ctx.fillText(lane.inLabel, padL - 18, y);

          ctx.textAlign = 'left';
          ctx.fillStyle = isAct ? activeCol : '#8993a5';
          ctx.fillText(lane.outLabel, w - padR + 20, y);
        }
      });

      // Vertical wavefront bar on scenario switch
      if (sweep < 1) {
        const sx = padL + innerW * sweep;
        const g = ctx.createLinearGradient(0, padT, 0, h - padB);
        g.addColorStop(0, 'rgba(198, 242, 78, 0)');
        g.addColorStop(0.5, allowExec ? 'rgba(198, 242, 78, 0.65)' : 'rgba(255, 107, 87, 0.65)');
        g.addColorStop(1, 'rgba(198, 242, 78, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx - 1, padT, 2, innerH);
      }

      if (!reduce) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [allowExec, activeOutputIndex, runKey]);

  return <canvas ref={canvasRef} className={`block w-full h-full ${className ?? ''}`} aria-hidden="true" />;
}

export function HeroBackground({
  style,
  allowExec,
  signals,
  runKey,
  activeOutputIndex,
  className,
}: ShaderProps & { style: HeroBgStyle }) {
  if (style === 'wafer') {
    return (
      <WebGLShaderCanvas
        fragSrc={WAFER_FRAG}
        allowExec={allowExec}
        runKey={runKey}
        className={className}
      />
    );
  }
  if (style === 'monolith') {
    return (
      <WebGLShaderCanvas
        fragSrc={MONOLITH_FRAG}
        allowExec={allowExec}
        runKey={runKey}
        className={className}
      />
    );
  }
  return (
    <ManhattanBusCanvas
      allowExec={allowExec}
      activeOutputIndex={activeOutputIndex}
      runKey={runKey}
      className={className}
    />
  );
}
