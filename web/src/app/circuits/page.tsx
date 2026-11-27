'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Play, RotateCcw, Globe, Cpu, Download, Sliders } from 'lucide-react';
import {
  buildCustomEtchedPolicy,
  bytesToHex,
  decodeAndValidateNetlist,
  extractSchematicGraph,
  getAllPolicyCircuits,
  hexToBytes,
  packBits,
  sha256Hex,
  stepCircuit,
  type Bit,
} from '@circuits/index';
import { AppShell } from '@/components/AppShell';
import { CircuitSchematic } from '@/components/CircuitSchematic';
import {
  callLiveMainnetEvalOrStep,
  fetchLiveMainnetCircuit,
  type LiveMainnetCircuit,
} from '@/lib/xlayer';
import { useVault } from '@/lib/vault-store';

export default function CircuitsPage() {
  const { pushToast } = useVault();
  const localChips = useMemo(() => getAllPolicyCircuits(), []);
  const [mode, setMode] = useState<'local' | 'custom' | 'mainnet'>('local');
  const [selectedSlug, setSelectedSlug] = useState<string>(localChips[0].slug);

  // Custom Policy Synthesizer parameters
  const [customSingleCap, setCustomSingleCap] = useState<number>(40);
  const [customEpochCap, setCustomEpochCap] = useState<number>(120);
  const [customQuorum3, setCustomQuorum3] = useState<boolean>(true);
  const [customBlockDelegate, setCustomBlockDelegate] = useState<boolean>(true);
  const [customBlockUnsafe, setCustomBlockUnsafe] = useState<boolean>(true);

  const customChip = useMemo(
    () =>
      buildCustomEtchedPolicy({
        singleTxCapTier: customSingleCap,
        epochCapTier: customEpochCap,
        require3of5: customQuorum3,
        blockDelegateCall: customBlockDelegate,
        blockUnsafeSelector: customBlockUnsafe,
      }),
    [customBlockDelegate, customBlockUnsafe, customEpochCap, customQuorum3, customSingleCap]
  );

  // Live X Layer loader
  const [cpuIndex, setCpuIndex] = useState<number>(272);
  const [circuitId, setCircuitId] = useState<number>(15);
  const [mainnetCircuit, setMainnetCircuit] = useState<LiveMainnetCircuit | null>(null);
  const [loadingMainnet, setLoadingMainnet] = useState<boolean>(false);
  const [mainnetError, setMainnetError] = useState<string | null>(null);
  const [chainParityResult, setChainParityResult] = useState<string | null>(null);

  const activeLocal = localChips.find((c) => c.slug === selectedSlug) ?? localChips[0];

  const activeSpec = useMemo(() => {
    if (mode === 'custom') return customChip;
    if (mode === 'mainnet' && mainnetCircuit) {
      const bytes = hexToBytes(mainnetCircuit.netlistHex);
      return {
        name: `X Layer Live · ${mainnetCircuit.canonicalName}`,
        description: `Fetched live from X Layer Mainnet Processor ${mainnetCircuit.processorAddress}`,
        nIn: mainnetCircuit.nIn,
        nOut: mainnetCircuit.nOut,
        nState: mainnetCircuit.nState,
        gateCount: mainnetCircuit.gateCount,
        netlist: bytes,
        netlistHex: mainnetCircuit.netlistHex,
        netlistSha256: sha256Hex(bytes),
        inputLabels: Array.from({ length: mainnetCircuit.nIn }, (_, i) => `IN_${i}`),
        outputLabels: Array.from({ length: mainnetCircuit.nOut }, (_, i) => `OUT_${i}`),
        latchLabels: Array.from({ length: mainnetCircuit.nState }, (_, i) => `L${i}`),
      };
    }
    return activeLocal;
  }, [activeLocal, customChip, mainnetCircuit, mode]);

  const [inputBits, setInputBits] = useState<Bit[]>(() => new Array(localChips[0].nIn).fill(0));
  const [stateBits, setStateBits] = useState<Bit[]>(() => new Array(localChips[0].nState).fill(0));
  const [beatCount, setBeatCount] = useState<number>(0);

  useEffect(() => {
    const nextIn = new Array(activeSpec.nIn).fill(0) as Bit[];
    if (mode === 'local' && activeSpec.name.includes('BybitShield')) {
      nextIn[1] = 1;
      nextIn[2] = 1;
      nextIn[13] = 1;
    } else if (mode === 'custom') {
      nextIn[1] = 1; // isWhitelisted
      nextIn[3] = 1; // txAmount=1
      nextIn[11] = 1;
      nextIn[12] = 1;
      nextIn[13] = 1; // 3 signers
    }
    setInputBits(nextIn);
    setStateBits(new Array(activeSpec.nState).fill(0) as Bit[]);
    setBeatCount(0);
    setChainParityResult(null);
  }, [activeSpec.name, activeSpec.nIn, activeSpec.nState, mode]);

  const evaluation = useMemo(() => {
    try {
      const inBytes = packBits(inputBits);
      const stBytes = packBits(stateBits);
      const res = stepCircuit(activeSpec.netlist, activeSpec.nIn, activeSpec.nOut, stBytes, inBytes);
      const graph = extractSchematicGraph(
        activeSpec.netlist,
        activeSpec.nIn,
        activeSpec.nOut,
        activeSpec.inputLabels,
        activeSpec.outputLabels,
        activeSpec.latchLabels
      );
      return { res, graph, inBytes, stBytes, error: null };
    } catch (e) {
      return {
        res: null,
        graph: null,
        inBytes: new Uint8Array(),
        stBytes: new Uint8Array(),
        error: (e as Error).message,
      };
    }
  }, [activeSpec, inputBits, stateBits]);

  const handleStepBeat = () => {
    if (!evaluation.res) return;
    setStateBits(evaluation.res.newStateBits);
    setBeatCount((c) => c + 1);
  };

  const handleLoadMainnet = async () => {
    setLoadingMainnet(true);
    setMainnetError(null);
    setChainParityResult(null);
    try {
      const c = await fetchLiveMainnetCircuit(cpuIndex, circuitId);
      decodeAndValidateNetlist(hexToBytes(c.netlistHex), c.nIn, c.nOut);
      setMainnetCircuit(c);
      setMode('mainnet');
      pushToast(`Loaded ${c.canonicalName} (${c.gateCount} gates) from X Layer`, 'success');
    } catch (e) {
      setMainnetError((e as Error).message);
    } finally {
      setLoadingMainnet(false);
    }
  };

  const handleVerifyOnChain = async () => {
    if (!mainnetCircuit || !evaluation.res) return;
    setChainParityResult('Querying X Layer RPC...');
    try {
      const chainRes = await callLiveMainnetEvalOrStep(
        mainnetCircuit.processorAddress,
        mainnetCircuit.circuitId,
        mainnetCircuit.nState,
        bytesToHex(evaluation.stBytes),
        bytesToHex(evaluation.inBytes)
      );
      const localHex = bytesToHex(evaluation.res.outputs);
      const match = localHex === chainRes.outputsHex;
      setChainParityResult(
        match
          ? `Exact Bit Parity Verified: local=${localHex} == on-chain=${chainRes.outputsHex}`
          : `Mismatch: local=${localHex} vs chain=${chainRes.outputsHex}`
      );
    } catch (e) {
      setChainParityResult(`RPC check error: ${(e as Error).message}`);
    }
  };

  const exportNetlistArtifact = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            name: activeSpec.name,
            nIn: activeSpec.nIn,
            nOut: activeSpec.nOut,
            nState: activeSpec.nState,
            gateCount: activeSpec.gateCount,
            netlistSha256: activeSpec.netlistSha256,
            netlistHex: activeSpec.netlistHex,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSpec.name.toLowerCase().replace(/\s+/g, '-')}.tap02.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported TAP-02 netlist artifact', 'success');
  };

  return (
    <AppShell
      title="Policy Studio & Silicon Inspector"
      subtitle="Synthesize custom DAO-specific TAP-02 chips, step built-in policy dies, or verify live X Layer Mainnet circuits"
      actions={
        <div className="flex items-center gap-2 bg-white border border-[#E5E7EB] rounded-xl p-1.5">
          <span className="text-xs text-[#6B7280] pl-2">CPU</span>
          <input
            type="number"
            min={0}
            value={cpuIndex}
            onChange={(e) => setCpuIndex(Number(e.target.value) || 0)}
            className="w-16 h-8 px-2 rounded-lg border border-[#E5E7EB] bg-[#F6F8FA] font-mono text-xs"
          />
          <span className="text-xs text-[#6B7280]">ID</span>
          <input
            type="number"
            min={1}
            value={circuitId}
            onChange={(e) => setCircuitId(Number(e.target.value) || 1)}
            className="w-14 h-8 px-2 rounded-lg border border-[#E5E7EB] bg-[#F6F8FA] font-mono text-xs"
          />
          <button
            type="button"
            onClick={handleLoadMainnet}
            disabled={loadingMainnet}
            className="btn-primary h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#34D399]" />
            {loadingMainnet ? 'Fetching...' : 'Fetch X Layer'}
          </button>
        </div>
      }
    >
      {mainnetError && (
        <div className="mb-5 p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-xs font-medium">
          Failed to load X Layer circuit: {mainnetError}
        </div>
      )}

      {/* Chip Selector + Custom Synthesizer Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        {localChips.map((chip) => {
          const active = mode === 'local' && chip.slug === selectedSlug;
          return (
            <button
              key={chip.slug}
              type="button"
              onClick={() => {
                setSelectedSlug(chip.slug);
                setMode('local');
              }}
              className={`btn-tactile text-left p-4 rounded-xl border cursor-pointer ${
                active
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : 'bg-white border-[#EAECEF] hover:border-[#D1D5DB] text-[#111827]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-medium tabular-nums opacity-70">
                <span>{chip.gateCount} Gates</span>
                <span>{chip.nState} Latch</span>
              </div>
              <div className="font-display font-bold text-sm mt-1 truncate">{chip.name}</div>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMode('custom')}
          className={`btn-tactile text-left p-4 rounded-xl border cursor-pointer ${
            mode === 'custom'
              ? 'bg-[#0D6E52] text-white border-[#0D6E52]'
              : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider opacity-85">
            <span>CUSTOM COMPILER</span>
            <Sliders className="w-3.5 h-3.5" />
          </div>
          <div className="font-display font-bold text-sm mt-1">Synthesize Custom</div>
        </button>
      </div>

      {/* Custom Policy Synthesizer Workbench */}
      {mode === 'custom' && (
        <div className="enterprise-card p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-[#4B5563] mb-1">
              Etched Single-Tx Cap
            </label>
            <input
              type="number"
              min={1}
              max={255}
              value={customSingleCap}
              onChange={(e) => setCustomSingleCap(Math.max(1, Math.min(255, Number(e.target.value) || 1)))}
              className="w-full h-9 px-3 rounded-lg bg-[#F6F8FA] border border-[#D1D5DB] font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4B5563] mb-1">
              Etched Epoch Cap
            </label>
            <input
              type="number"
              min={1}
              max={255}
              value={customEpochCap}
              onChange={(e) => setCustomEpochCap(Math.max(1, Math.min(255, Number(e.target.value) || 1)))}
              className="w-full h-9 px-3 rounded-lg bg-[#F6F8FA] border border-[#D1D5DB] font-mono text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#111827] h-9 cursor-pointer">
            <input
              type="checkbox"
              checked={customQuorum3}
              onChange={(e) => setCustomQuorum3(e.target.checked)}
            />
            Require 3-of-5 Quorum
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-[#111827] h-9 cursor-pointer">
            <input
              type="checkbox"
              checked={customBlockDelegate}
              onChange={(e) => setCustomBlockDelegate(e.target.checked)}
            />
            Kill DELEGATECALL
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-[#111827] h-9 cursor-pointer">
            <input
              type="checkbox"
              checked={customBlockUnsafe}
              onChange={(e) => setCustomBlockUnsafe(e.target.checked)}
            />
            Block Unsafe Selectors
          </label>
        </div>
      )}

      {evaluation.graph && evaluation.res && (
        <div className="space-y-6">
          <div className="enterprise-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#6B7280]">
                <Cpu className="w-4 h-4 text-[#0D6E52]" />
                <span className="font-semibold text-[#111827]">{activeSpec.name}</span>
                <span>·</span>
                <span>{activeSpec.gateCount} Gates</span>
                <span>·</span>
                <span>Beat #{beatCount}</span>
              </div>
              <p className="text-sm text-[#4B5563] mt-1">{activeSpec.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {mode === 'mainnet' && (
                <button
                  type="button"
                  onClick={handleVerifyOnChain}
                  className="btn-tactile h-9 px-3.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] text-[#0D6E52] text-xs font-semibold cursor-pointer"
                >
                  Verify On-Chain Parity
                </button>
              )}
              <button
                type="button"
                onClick={exportNetlistArtifact}
                className="btn-secondary h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export .tap02
              </button>
              <button
                type="button"
                onClick={handleStepBeat}
                className="btn-primary h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Commit Beat (step)
              </button>
              <button
                type="button"
                onClick={() => {
                  setStateBits(new Array(activeSpec.nState).fill(0) as Bit[]);
                  setBeatCount(0);
                }}
                className="btn-secondary h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Zero
              </button>
            </div>
          </div>

          {chainParityResult && (
            <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-mono text-xs font-medium">
              {chainParityResult}
            </div>
          )}

          <CircuitSchematic
            graph={evaluation.graph}
            signals={evaluation.res.signals}
            onToggleInput={(idx) =>
              setInputBits((prev) => prev.map((v, i) => (i === idx ? (v === 1 ? 0 : 1) : v)))
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 enterprise-card p-5">
              <div className="text-xs font-semibold text-[#111827] mb-3">
                Input Pins ({activeSpec.nIn} bits — click to toggle)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {inputBits.map((bit, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setInputBits((prev) => prev.map((v, i) => (i === idx ? (v === 1 ? 0 : 1) : v)))
                    }
                    className={`btn-tactile px-2.5 py-2 rounded-lg border font-mono text-[11px] flex items-center justify-between cursor-pointer ${
                      bit === 1
                        ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#0D6E52] font-semibold'
                        : 'border-[#EAECEF] bg-[#F6F8FA] text-[#4B5563]'
                    }`}
                  >
                    <span className="truncate">{activeSpec.inputLabels[idx] ?? `IN_${idx}`}</span>
                    <span>{bit}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 enterprise-card p-5 space-y-4">
              <div>
                <div className="text-xs font-semibold text-[#111827] mb-2.5">
                  Output Signals ({activeSpec.nOut} bits)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs">
                  {evaluation.res.outputBits.map((bit, idx) => {
                    const label = activeSpec.outputLabels[idx] ?? `OUT_${idx}`;
                    const isErr = label.startsWith('err');
                    return (
                      <div
                        key={idx}
                        className={`px-3 py-2 rounded-lg border flex items-center justify-between ${
                          bit === 1
                            ? isErr
                              ? 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] font-semibold'
                              : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#0D6E52] font-semibold'
                            : 'border-[#EAECEF] bg-[#F6F8FA] text-[#6B7280]'
                        }`}
                      >
                        <span>{label}</span>
                        <span>{bit}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {activeSpec.nState > 0 && (
                <div>
                  <div className="text-xs font-semibold text-[#B45309] mb-2">
                    LATCH State Register (Current → Next Beat)
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                    {stateBits.map((cur, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      >
                        {activeSpec.latchLabels[idx] ?? `L${idx}`}: {cur}→{evaluation.res!.newStateBits[idx]}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#0D1117] text-[#E6EDF3] font-mono text-[11px] break-all space-y-1">
                <div>SHA-256: {activeSpec.netlistSha256}</div>
                <div className="text-[#8B949E]">
                  Binary ({activeSpec.netlist.length}B): {activeSpec.netlistHex.slice(0, 96)}...
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
