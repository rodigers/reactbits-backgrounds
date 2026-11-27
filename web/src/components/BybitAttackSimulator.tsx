'use client';

import React, { useMemo, useState } from 'react';
import { ShieldCheck, ShieldAlert, Code2 } from 'lucide-react';
import {
  buildBybitShield,
  bytesToHex,
  numberToBitsLE,
  packBits,
  stepCircuit,
  type Bit,
} from '@circuits/index';
import { CALLDATA_PRESETS, decodeAndAuditCalldata } from '@/lib/calldata-decoder';

export function BybitAttackSimulator() {
  const chip = useMemo(() => buildBybitShield(), []);
  const [presetId, setPresetId] = useState<string>('bybit-upgrade');
  const [customCalldata, setCustomCalldata] = useState<string>(CALLDATA_PRESETS[3].calldata);
  const [operation, setOperation] = useState<0 | 1>(1);
  const [amountTier, setAmountTier] = useState<number>(25);
  const [capTier, setCapTier] = useState<number>(100);
  const [whitelisted, setWhitelisted] = useState<boolean>(true);
  const [freezeTripped, setFreezeTripped] = useState<boolean>(false);

  const selectPreset = (id: string) => {
    setPresetId(id);
    const p = CALLDATA_PRESETS.find((x) => x.id === id);
    if (p) {
      setCustomCalldata(p.calldata);
      setOperation(p.operation);
      setFreezeTripped(false);
    }
  };

  const decoded = useMemo(
    () => decodeAndAuditCalldata(customCalldata, operation),
    [customCalldata, operation]
  );

  const evalRes = useMemo(() => {
    // Calldata firewall feeds unsafe-selector check into whitelist eligibility
    const effectiveWhitelist = whitelisted && !decoded.isUnsafeSelector;
    const bits: Bit[] = [
      operation === 1 ? 1 : 0,
      effectiveWhitelist ? 1 : 0,
      ...numberToBitsLE(amountTier, 8),
      ...numberToBitsLE(capTier, 8),
      freezeTripped ? 1 : 0,
      0,
    ];
    const inBytes = packBits(bits);
    const step = stepCircuit(chip.netlist, chip.nIn, chip.nOut, new Uint8Array(1), inBytes);
    return {
      inputHex: bytesToHex(inBytes),
      outputHex: bytesToHex(step.outputs),
      newStateHex: bytesToHex(step.newState),
      allowExec: step.outputBits[0] === 1,
      errDelegate: step.outputBits[1] === 1,
      errCapOrWl: step.outputBits[2] === 1,
      errFrozen: step.outputBits[3] === 1,
    };
  }, [amountTier, capTier, chip, decoded.isUnsafeSelector, freezeTripped, operation, whitelisted]);

  return (
    <section id="firewall" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#0D6E52] mb-3">
            Interactive Calldata Firewall &amp; TAP-02 Gate Bench
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
            Disassemble raw calldata and step the silicon chip live.
          </h2>
          <p className="text-[15px] text-[#4B5563] mt-3 leading-relaxed">
            Select a real exploit vector or paste any hex calldata. SiliconSafe disassembles the 4-byte selector, detects infinite approvals or proxy upgrades, and executes the{' '}
            <code className="font-mono text-xs bg-[#F3F5F8] px-1.5 py-0.5 rounded">{chip.name}</code>{' '}
            ({chip.gateCount} gates) binary netlist in real time.
          </p>
        </div>

        {/* Preset Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CALLDATA_PRESETS.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id)}
                className={`btn-tactile px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F6F8FA] text-[#4B5563] border-[#EAECEF] hover:border-[#D1D5DB] hover:text-[#111827]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Raw Calldata & Policy Parameters */}
          <div className="lg:col-span-6 enterprise-card p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAECEF]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                <Code2 className="w-4 h-4 text-[#0D6E52]" />
                Transaction Calldata &amp; Context
              </div>
              <span className="font-mono text-[11px] text-[#6B7280]">Selector: {decoded.selector}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1.5">
                Raw EVM Calldata Hex
              </label>
              <textarea
                rows={3}
                value={customCalldata}
                onChange={(e) => {
                  setPresetId('custom');
                  setCustomCalldata(e.target.value);
                }}
                className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-[#E5E7EB] font-mono text-xs text-[#111827]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] text-[#6B7280] mb-1">Operation</label>
                <select
                  value={operation}
                  onChange={(e) => setOperation(Number(e.target.value) as 0 | 1)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F6F8FA] border border-[#E5E7EB] font-mono text-xs"
                >
                  <option value={0}>CALL (0)</option>
                  <option value={1}>DELEGATE (1)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#6B7280] mb-1">Tx Tier</label>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={amountTier}
                  onChange={(e) => setAmountTier(Math.max(0, Math.min(255, Number(e.target.value) || 0)))}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F6F8FA] border border-[#E5E7EB] font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6B7280] mb-1">Cap Tier</label>
                <input
                  type="number"
                  min={1}
                  max={255}
                  value={capTier}
                  onChange={(e) => setCapTier(Math.max(1, Math.min(255, Number(e.target.value) || 1)))}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F6F8FA] border border-[#E5E7EB] font-mono text-xs"
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whitelisted}
                    onChange={(e) => setWhitelisted(e.target.checked)}
                  />
                  Whitelisted
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freezeTripped}
                    onChange={(e) => setFreezeTripped(e.target.checked)}
                  />
                  Freeze Latch
                </label>
              </div>
            </div>

            {/* Decoded Calldata Summary */}
            <div className="p-4 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#111827]">{decoded.methodName}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    decoded.riskLevel === 'CRITICAL'
                      ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                      : decoded.riskLevel === 'MODERATE'
                        ? 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                        : 'bg-[#ECFDF5] text-[#0D6E52] border border-[#A7F3D0]'
                  }`}
                >
                  {decoded.riskLevel} RISK
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#6B7280]">{decoded.signature}</div>
              {decoded.args.map((a) => (
                <div key={a.name} className="flex justify-between gap-3 font-mono text-[11px] pt-1 border-t border-[#E5E7EB]/70">
                  <span className="text-[#6B7280]">{a.name}:</span>
                  <span className="text-[#111827] truncate">{a.value}</span>
                </div>
              ))}
              {decoded.warnings.map((w, i) => (
                <div key={i} className="text-[11px] text-[#DC2626] font-medium pt-1">
                  • {w}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Deterministic Silicon Gate Output */}
          <div className="lg:col-span-6 enterprise-card-elevated p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#EAECEF]">
                <div>
                  <div className="text-xs text-[#6B7280]">TAP-02 Hardware Gate Verdict</div>
                  <div className="font-display font-bold text-lg text-[#111827] mt-0.5">
                    {chip.name} ({chip.nandCount} NAND · {chip.latchCount} LATCH)
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    evalRes.allowExec
                      ? 'bg-[#ECFDF5] text-[#0D6E52] border-[#A7F3D0]'
                      : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                  }`}
                >
                  {evalRes.allowExec ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" /> ALLOW_EXEC = 1
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5" /> BLOCKED = 0
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-5 font-mono text-xs">
                {[
                  ['allowExec', evalRes.allowExec, false],
                  ['errDelegate', evalRes.errDelegate, true],
                  ['errPolicy/Cap', evalRes.errCapOrWl, true],
                  ['errFrozen', evalRes.errFrozen, true],
                ].map(([label, active, isErr]) => (
                  <div
                    key={String(label)}
                    className={`p-3.5 rounded-xl border text-center ${
                      active
                        ? isErr
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                          : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0D6E52]'
                        : 'bg-[#F6F8FA] border-[#EAECEF] text-[#6B7280]'
                    }`}
                  >
                    <div className="text-[10px]">{String(label)}</div>
                    <div className="text-xl font-bold mt-1">{active ? '1' : '0'}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0D1117] text-[#E6EDF3] font-mono text-[11px] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Packed 20-bit Input</span>
                <span>{evalRes.inputHex}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Output Byte</span>
                <span className={evalRes.allowExec ? 'text-[#34D399]' : 'text-[#F87171]'}>
                  {evalRes.outputHex}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Next LATCH State</span>
                <span>{evalRes.newStateHex}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Netlist SHA-256</span>
                <span className="truncate max-w-[220px]">{chip.netlistSha256}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
