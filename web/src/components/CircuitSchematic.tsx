'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Activity,
  MousePointerClick,
  Layers,
  Eye,
  Sun,
  Moon,
} from 'lucide-react';
import type { Bit, SchematicGraph, SchematicNode } from '@circuits/index';

interface CircuitSchematicProps {
  graph: SchematicGraph;
  signals: Bit[];
  maxNodes?: number;
  onToggleInput?: (inputIndex: number) => void;
}

export function CircuitSchematic({
  graph,
  signals,
  maxNodes = 72,
  onToggleInput,
}: CircuitSchematicProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeOnly, setActiveOnly] = useState(false);
  const [darkCanvas, setDarkCanvas] = useState(false);

  const layout = useMemo(() => {
    const inputs = graph.nodes.filter((n) => n.kind === 'INPUT');
    const latches = graph.nodes.filter((n) => n.kind === 'LATCH');
    const outputs = graph.nodes.filter((n) => n.kind === 'OUTPUT');
    const middle = graph.nodes.filter(
      (n) => n.kind !== 'INPUT' && n.kind !== 'LATCH' && n.kind !== 'OUTPUT'
    );

    const budget = Math.max(14, maxNodes - inputs.length - latches.length - outputs.length);
    const keptMiddle = middle.length > budget ? middle.slice(middle.length - budget) : middle;
    const visible = [...inputs, ...latches, ...keptMiddle, ...outputs];

    const layerMap = new Map<number, SchematicNode[]>();
    for (const n of visible) {
      const arr = layerMap.get(n.layer) ?? [];
      arr.push(n);
      layerMap.set(n.layer, arr);
    }

    const layers = Array.from(layerMap.keys()).sort((a, b) => a - b);
    const colGap = 188;
    const rowGap = 40;
    const padX = 140;
    const padY = 48;

    const maxRows = Math.max(1, ...Array.from(layerMap.values()).map((a) => a.length));
    const width = Math.max(980, layers.length * colGap + padX * 2);
    const height = Math.max(460, maxRows * rowGap + padY * 2);

    const coords = new Map<number, { x: number; y: number; node: SchematicNode }>();
    const signalCoords = new Map<number, { x: number; y: number; nodeId: number }>();

    layers.forEach((layerNum, colIdx) => {
      const colNodes = layerMap.get(layerNum) ?? [];
      const colHeight = (colNodes.length - 1) * rowGap;
      const startY = (height - colHeight) / 2;
      colNodes.forEach((node, rowIdx) => {
        const x = padX + colIdx * colGap;
        const y = startY + rowIdx * rowGap;
        coords.set(node.id, { x, y, node });
        if (node.kind !== 'OUTPUT') {
          signalCoords.set(node.signalIndex, { x, y, nodeId: node.id });
        }
      });
    });

    const inputOrderMap = new Map<number, number>();
    inputs.forEach((inp, i) => inputOrderMap.set(inp.id, i));

    return {
      visible,
      coords,
      signalCoords,
      inputOrderMap,
      width,
      height,
      truncated: middle.length > budget,
    };
  }, [graph, maxNodes]);

  const focusedId = hoveredId ?? selectedId;

  const highlightedSet = useMemo(() => {
    if (focusedId === null) return null;
    const set = new Set<number>([focusedId]);
    const focused = layout.coords.get(focusedId)?.node;
    if (!focused) return set;

    for (const srcSig of focused.inputs) {
      const src = layout.signalCoords.get(srcSig);
      if (src) set.add(src.nodeId);
    }
    for (const n of layout.visible) {
      if (n.inputs.includes(focused.signalIndex)) {
        set.add(n.id);
      }
    }
    return set;
  }, [focusedId, layout]);

  const inspectedNode = focusedId !== null ? layout.coords.get(focusedId)?.node ?? null : null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-interactive="true"]')) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setPan({
      x: dragStart.current.panX + (e.clientX - dragStart.current.x),
      y: dragStart.current.panY + (e.clientY - dragStart.current.y),
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedId(null);
  };

  const activeCount = useMemo(
    () => layout.visible.filter((n) => signals[n.signalIndex] === 1).length,
    [layout.visible, signals]
  );

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-colors ${
        darkCanvas
          ? 'bg-[#0B111B] border-[#1E293B] text-white'
          : 'bg-white border-[#E5E7EB] text-[#111827] shadow-[0_1px_3px_rgba(17,24,39,0.04)]'
      }`}
    >
      {/* Clean Modern Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b font-sans ${
          darkCanvas ? 'border-[#1E293B] bg-[#0F172A]' : 'border-[#EAECEF] bg-[#FAFBFD]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              darkCanvas ? 'bg-[#0D6E52]/20 text-[#34D399]' : 'bg-[#ECFDF5] text-[#0D6E52]'
            }`}
          >
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-[-0.01em]">
              Interactive TAP-02 Logic Canvas
            </div>
            <div className={`text-xs ${darkCanvas ? 'text-[#94A3B8]' : 'text-[#6B7280]'}`}>
              {graph.nIn} Inputs · {graph.nState} Stateful Latches · {graph.nOut} Outputs ·{' '}
              <span className={darkCanvas ? 'text-[#34D399] font-medium' : 'text-[#0D6E52] font-medium'}>
                {activeCount} active signals
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Canvas Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveOnly((v) => !v)}
            className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
              activeOnly
                ? 'bg-[#0D6E52] text-white border-[#0D6E52]'
                : darkCanvas
                ? 'bg-[#1E293B] text-[#CBD5E1] border-[#334155] hover:bg-[#334155]'
                : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-[#F3F5F8]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {activeOnly ? 'Active Paths Only' : 'All Paths'}
          </button>

          <div
            className={`inline-flex items-center rounded-lg border overflow-hidden ${
              darkCanvas ? 'border-[#334155] bg-[#1E293B]' : 'border-[#E5E7EB] bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)))}
              className="h-8 px-2.5 hover:opacity-75 cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-semibold tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
              className="h-8 px-2.5 hover:opacity-75 cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={resetView}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
              darkCanvas
                ? 'border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
                : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F5F8]'
            }`}
            title="Reset zoom & pan"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fit
          </button>

          <button
            type="button"
            onClick={() => setDarkCanvas((v) => !v)}
            className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer ${
              darkCanvas
                ? 'border-[#334155] bg-[#1E293B] text-[#FBBF24]'
                : 'border-[#E5E7EB] bg-white text-[#4B5563]'
            }`}
            title="Toggle Light / Blueprint Canvas"
          >
            {darkCanvas ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Pannable & Zoomable Canvas Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative h-[500px] overflow-hidden select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundImage: darkCanvas
            ? 'radial-gradient(rgba(148,163,184,0.16) 1px, transparent 1px)'
            : 'radial-gradient(rgba(17,24,39,0.09) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          backgroundColor: darkCanvas ? '#0B111B' : '#FAFBFD',
        }}
      >
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="w-full h-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <defs>
            <style>{`
              @keyframes wirePulse {
                from { stroke-dashoffset: 24; }
                to { stroke-dashoffset: 0; }
              }
              .wire-animated {
                stroke-dasharray: 6 6;
                animation: wirePulse 1.1s linear infinite;
              }
            `}</style>
          </defs>

          {/* Signal Traces */}
          {layout.visible.map((node) => {
            const dst = layout.coords.get(node.id);
            if (!dst) return null;
            return node.inputs.map((srcSig, idx) => {
              const src = layout.signalCoords.get(srcSig);
              if (!src) return null;
              const high = signals[srcSig] === 1;
              if (activeOnly && !high) return null;

              const isConnectedToFocus =
                highlightedSet !== null &&
                highlightedSet.has(node.id) &&
                highlightedSet.has(src.nodeId);
              const dimmed = highlightedSet !== null && !isConnectedToFocus;
              const isLatchFeedback = node.kind === 'LATCH';
              const midX = (src.x + dst.x) / 2;
              const startX = src.x + (layout.coords.get(src.nodeId)?.node.kind === 'INPUT' ? 56 : 22);
              const endX = dst.x - (node.kind === 'OUTPUT' ? 68 : 22);

              const strokeColor = isLatchFeedback
                ? high
                  ? '#D97706'
                  : darkCanvas
                  ? '#78350F'
                  : '#FDE68A'
                : high
                ? '#0D6E52'
                : darkCanvas
                ? '#334155'
                : '#D1D5DB';

              return (
                <g key={`${node.id}-${srcSig}-${idx}`} opacity={dimmed ? 0.14 : high ? 1 : 0.7}>
                  <path
                    d={`M ${startX} ${src.y} C ${midX} ${src.y}, ${midX} ${dst.y}, ${endX} ${dst.y}`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isConnectedToFocus ? 2.8 : high ? 2.1 : 1.2}
                  />
                  {high && !dimmed && (
                    <path
                      d={`M ${startX} ${src.y} C ${midX} ${src.y}, ${midX} ${dst.y}, ${endX} ${dst.y}`}
                      fill="none"
                      stroke={isLatchFeedback ? '#FBBF24' : '#34D399'}
                      strokeWidth={isConnectedToFocus ? 2.4 : 1.7}
                      className="wire-animated"
                    />
                  )}
                </g>
              );
            });
          })}

          {/* Interactive Nodes */}
          {layout.visible.map((node) => {
            const pos = layout.coords.get(node.id);
            if (!pos) return null;
            const high = signals[node.signalIndex] === 1;
            const isFocused = focusedId === node.id;
            const dimmed = highlightedSet !== null && !highlightedSet.has(node.id);

            if (node.kind === 'INPUT') {
              const inputIdx = layout.inputOrderMap.get(node.id) ?? 0;
              return (
                <g
                  key={node.id}
                  data-node-interactive="true"
                  transform={`translate(${pos.x}, ${pos.y})`}
                  opacity={dimmed ? 0.25 : 1}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    setSelectedId(node.id);
                    onToggleInput?.(inputIdx);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={-84}
                    y={-14}
                    width={140}
                    height={28}
                    rx={8}
                    fill={
                      high
                        ? darkCanvas
                          ? 'rgba(16,185,129,0.22)'
                          : '#ECFDF5'
                        : darkCanvas
                        ? '#161F30'
                        : '#FFFFFF'
                    }
                    stroke={
                      isFocused
                        ? '#0D6E52'
                        : high
                        ? '#10B981'
                        : darkCanvas
                        ? '#334155'
                        : '#D1D5DB'
                    }
                    strokeWidth={isFocused ? 2.2 : 1.3}
                  />
                  <circle
                    cx={-70}
                    cy={0}
                    r={4}
                    fill={high ? '#10B981' : darkCanvas ? '#475569' : '#CBD5E1'}
                  />
                  <text
                    x={-60}
                    y={4}
                    fill={high ? (darkCanvas ? '#ECFDF5' : '#065F46') : darkCanvas ? '#CBD5E1' : '#374151'}
                    fontSize={11.5}
                    fontWeight={600}
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {node.label.slice(0, 14)}
                  </text>
                  <text
                    x={44}
                    y={4}
                    textAnchor="end"
                    fill={high ? '#0D6E52' : '#9CA3AF'}
                    fontSize={11}
                    fontWeight={700}
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {high ? '1' : '0'}
                  </text>
                </g>
              );
            }

            if (node.kind === 'OUTPUT') {
              const isErrorPin = node.label.startsWith('err');
              const activeFill = isErrorPin
                ? darkCanvas
                  ? 'rgba(239,68,68,0.22)'
                  : '#FEF2F2'
                : darkCanvas
                ? 'rgba(16,185,129,0.22)'
                : '#ECFDF5';
              const activeStroke = isErrorPin ? '#DC2626' : '#0D6E52';
              const activeText = isErrorPin
                ? darkCanvas
                  ? '#FCA5A5'
                  : '#B91C1C'
                : darkCanvas
                ? '#34D399'
                : '#065F46';

              return (
                <g
                  key={node.id}
                  data-node-interactive="true"
                  transform={`translate(${pos.x}, ${pos.y})`}
                  opacity={dimmed ? 0.25 : 1}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={-68}
                    y={-15}
                    width={166}
                    height={30}
                    rx={9}
                    fill={high ? activeFill : darkCanvas ? '#161F30' : '#FFFFFF'}
                    stroke={high ? activeStroke : darkCanvas ? '#334155' : '#D1D5DB'}
                    strokeWidth={isFocused ? 2.4 : high ? 1.8 : 1.2}
                  />
                  <circle
                    cx={-54}
                    cy={0}
                    r={4.5}
                    fill={high ? activeStroke : darkCanvas ? '#475569' : '#CBD5E1'}
                  />
                  <text
                    x={-42}
                    y={4}
                    fill={high ? activeText : darkCanvas ? '#94A3B8' : '#4B5563'}
                    fontSize={11.5}
                    fontWeight={high ? 700 : 500}
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {node.label.slice(0, 16)}
                  </text>
                  <text
                    x={86}
                    y={4}
                    textAnchor="end"
                    fill={high ? activeStroke : '#9CA3AF'}
                    fontSize={11}
                    fontWeight={700}
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {high ? 'HIGH' : 'LOW'}
                  </text>
                </g>
              );
            }

            if (node.kind === 'LATCH') {
              return (
                <g
                  key={node.id}
                  data-node-interactive="true"
                  transform={`translate(${pos.x}, ${pos.y})`}
                  opacity={dimmed ? 0.25 : 1}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={-24}
                    y={-14}
                    width={48}
                    height={28}
                    rx={8}
                    fill={high ? (darkCanvas ? 'rgba(217,119,6,0.28)' : '#FFFBEB') : darkCanvas ? '#1C1917' : '#FFFFFF'}
                    stroke={isFocused ? '#D97706' : high ? '#D97706' : '#F59E0B'}
                    strokeWidth={isFocused ? 2.4 : 1.6}
                  />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fill={darkCanvas ? '#FBBF24' : '#B45309'}
                    fontSize={11}
                    fontWeight={700}
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    L{node.latchIndex}
                  </text>
                </g>
              );
            }

            return (
              <g
                key={node.id}
                data-node-interactive="true"
                transform={`translate(${pos.x}, ${pos.y})`}
                opacity={dimmed ? 0.22 : 1}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedId(node.id)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={-22}
                  y={-13}
                  width={44}
                  height={26}
                  rx={7}
                  fill={
                    high
                      ? darkCanvas
                        ? 'rgba(16,185,129,0.2)'
                        : '#ECFDF5'
                      : darkCanvas
                      ? '#161F30'
                      : '#FFFFFF'
                  }
                  stroke={isFocused ? '#0D6E52' : high ? '#10B981' : darkCanvas ? '#334155' : '#D1D5DB'}
                  strokeWidth={isFocused ? 2.2 : 1.2}
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fill={high ? (darkCanvas ? '#34D399' : '#065F46') : darkCanvas ? '#94A3B8' : '#6B7280'}
                  fontSize={10.5}
                  fontWeight={600}
                  fontFamily="var(--font-sans), sans-serif"
                >
                  {node.kind === 'REF' ? 'REF' : 'NAND'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Live Inspector Popover */}
        {inspectedNode ? (
          <div
            className={`absolute bottom-4 left-4 max-w-sm rounded-xl border p-4 shadow-lg backdrop-blur-md transition-all font-sans ${
              darkCanvas
                ? 'bg-[#0F172A]/95 border-[#334155] text-white'
                : 'bg-white/95 border-[#E5E7EB] text-[#111827]'
            }`}
          >
            <div className="flex items-center justify-between gap-4 mb-1.5">
              <span className="text-xs font-bold">{inspectedNode.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  signals[inspectedNode.signalIndex] === 1
                    ? 'bg-[#ECFDF5] text-[#0D6E52] border border-[#A7F3D0]'
                    : 'bg-[#F3F5F8] text-[#6B7280] border border-[#E5E7EB]'
                }`}
              >
                {signals[inspectedNode.signalIndex] === 1 ? 'HIGH (1)' : 'LOW (0)'}
              </span>
            </div>
            <div className={`text-xs space-y-1 ${darkCanvas ? 'text-[#94A3B8]' : 'text-[#4B5563]'}`}>
              <div>
                Element Type:{' '}
                <strong className={darkCanvas ? 'text-white' : 'text-[#111827]'}>
                  {inspectedNode.kind}
                </strong>{' '}
                · Wire #{inspectedNode.signalIndex}
              </div>
              {inspectedNode.inputs.length > 0 && (
                <div>
                  Upstream Signals:{' '}
                  {inspectedNode.inputs.map((s) => `W${s}=${signals[s] ?? 0}`).join(' , ')}
                </div>
              )}
              {inspectedNode.kind === 'INPUT' && onToggleInput && (
                <div className="text-[#0D6E52] font-medium pt-0.5">
                  Click this pin directly to toggle bit live.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`absolute bottom-4 left-4 rounded-xl border px-3.5 py-2 text-xs inline-flex items-center gap-2 backdrop-blur-md font-sans ${
              darkCanvas
                ? 'bg-[#0F172A]/90 border-[#334155] text-[#CBD5E1]'
                : 'bg-white/90 border-[#E5E7EB] text-[#4B5563]'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5 text-[#0D6E52]" />
            <span>
              Drag to pan · Hover any gate to trace signal cone · Click any Input Pin to flip bit live
            </span>
          </div>
        )}

        {/* Bottom-Right Legend Pill */}
        <div
          className={`absolute bottom-4 right-4 hidden sm:flex items-center gap-4 rounded-xl border px-3.5 py-2 text-xs backdrop-blur-md font-sans ${
            darkCanvas
              ? 'bg-[#0F172A]/90 border-[#334155] text-[#CBD5E1]'
              : 'bg-white/90 border-[#E5E7EB] text-[#4B5563]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Activity className="w-3.5 h-3.5 text-[#0D6E52]" /> Active (1)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" /> Idle (0)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#FDE68A] border border-[#D97706]" /> LATCH
          </span>
        </div>
      </div>

      {layout.truncated && (
        <div
          className={`px-5 py-2.5 border-t text-xs font-sans ${
            darkCanvas
              ? 'border-[#1E293B] bg-[#0F172A] text-[#94A3B8]'
              : 'border-[#EAECEF] bg-[#FAFBFD] text-[#6B7280]'
          }`}
        >
          Showing primary I/O, all {graph.nState} stateful LATCH registers, and the final combinational decision stage. The full netlist executes bit-exact in the evaluator.
        </div>
      )}
    </div>
  );
}
