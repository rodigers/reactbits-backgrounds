'use client';

import React, { useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  Plus,
  Check,
  Play,
  AlertTriangle,
  Trash2,
  Wallet,
  KeyRound,
} from 'lucide-react';
import { bytesToHex, evaluateCompositeBIOS } from '@circuits/index';
import { AppShell } from '@/components/AppShell';
import { useVault } from '@/lib/vault-store';
import { CALLDATA_PRESETS, decodeAndAuditCalldata } from '@/lib/calldata-decoder';

export default function VaultPage() {
  const {
    walletAddress,
    walletError,
    connectWallet,
    realOkbBalance,
    realUsdt0Balance,
    biosCircuit,
    latchStateBytes,
    epochSpentTier,
    epochCapTier,
    setEpochCapTier,
    vaultFrozen,
    require3of5,
    setRequire3of5,
    whitelist,
    addWhitelist,
    removeWhitelist,
    proposals,
    signers,
    activeSignerId,
    setActiveSignerId,
    createProposal,
    signProposal,
    executeProposalOnChip,
    tripEmergencyFreeze,
    resetEpochAndUnfreeze,
    domTampered,
  } = useVault();

  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [token, setToken] = useState<'USDT0' | 'OKB'>('USDT0');
  const [amountTier, setAmountTier] = useState<number>(15);
  const [operation, setOperation] = useState<0 | 1>(0);
  const [calldataHex, setCalldataHex] = useState<string>('0x');
  const [execBanner, setExecBanner] = useState<{ allowed: boolean; reason: string } | null>(null);
  const [newWlLabel, setNewWlLabel] = useState('');
  const [newWlAddr, setNewWlAddr] = useState('');

  const calldataAudit = useMemo(
    () => decodeAndAuditCalldata(calldataHex, operation),
    [calldataHex, operation]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^0x[a-fA-F0-9]{40}$/.test(target)) return;
    const wlMatch = whitelist.find((w) => w.address.toLowerCase() === target.toLowerCase());
    await createProposal({
      title: title.trim() || `${calldataAudit.methodName} #${proposals.length + 1}`,
      target: target as `0x${string}`,
      targetLabel: wlMatch?.label ?? `${target.slice(0, 8)}...${target.slice(-6)}`,
      token,
      amountDisplay: token === 'USDT0' ? (amountTier * 1000).toLocaleString() : String(amountTier),
      amountTier,
      operation,
      calldataHex,
    });
    setTitle('');
  };

  const composerPreflight = useMemo(() => {
    const isWl =
      whitelist.some((w) => w.address.toLowerCase() === target.toLowerCase()) &&
      !calldataAudit.isUnsafeSelector;
    return evaluateCompositeBIOS(biosCircuit, latchStateBytes, {
      isDelegateCall: operation === 1,
      isWhitelisted: isWl,
      txAmountTier: amountTier,
      epochCapTier,
      signerMask: require3of5 ? 0b00111 : 0b00011,
      require3of5,
      triggerFreeze: false,
      resetEpochOrUnfreeze: false,
    });
  }, [
    amountTier,
    biosCircuit,
    calldataAudit.isUnsafeSelector,
    epochCapTier,
    latchStateBytes,
    operation,
    require3of5,
    target,
    whitelist,
  ]);

  return (
    <AppShell
      title="Vault Terminal"
      subtitle={`Real EIP-712 ECDSA signing + Calldata Firewall + ${biosCircuit.name} (${biosCircuit.gateCount} gates)`}
      actions={
        <>
          <select
            aria-label="Active Sandbox Signer"
            value={activeSignerId}
            onChange={(e) => setActiveSignerId(Number(e.target.value))}
            className="h-9 px-3 rounded-xl border border-[#D1D5DB] bg-white text-xs font-medium text-[#111827]"
          >
            {signers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setRequire3of5(!require3of5)}
            className="btn-secondary h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Quorum: {require3of5 ? '3-of-5' : '2-of-3'}
          </button>

          {!vaultFrozen ? (
            <button
              type="button"
              onClick={tripEmergencyFreeze}
              className="btn-tactile h-9 px-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Emergency Freeze
            </button>
          ) : (
            <button
              type="button"
              onClick={resetEpochAndUnfreeze}
              className="btn-primary h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              Quorum Unfreeze
            </button>
          )}
        </>
      }
    >
      {walletError && (
        <div className="mb-5 p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-xs font-medium">
          {walletError}
        </div>
      )}

      {domTampered && (
        <div className="mb-5 p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
          DeWEB SHA-256 Mismatch Active — Signing &amp; execution halted until restored on /deweb.
        </div>
      )}

      {execBanner && (
        <div
          className={`mb-5 p-4 rounded-xl border text-xs font-medium flex items-center justify-between gap-4 ${
            execBanner.allowed
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          <span className="font-mono">{execBanner.reason}</span>
          <button type="button" onClick={() => setExecBanner(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* 4 Real Telemetry KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="enterprise-card p-5">
          <div className="text-xs font-medium text-[#6B7280]">Connected X Layer Wallet</div>
          {walletAddress ? (
            <>
              <div className="font-mono text-xl font-bold text-[#111827] mt-1 tabular-nums">
                {realOkbBalance ?? '0.0000'} OKB
              </div>
              <div className="font-mono text-xs text-[#6B7280] mt-0.5 tabular-nums">
                {realUsdt0Balance ?? '0.00'} USDT0
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={connectWallet}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E52] hover:underline cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" /> Connect Live Wallet
            </button>
          )}
        </div>

        <div className="enterprise-card p-5">
          <div className="text-xs font-medium text-[#6B7280]">8-Bit Epoch Accumulator</div>
          <div className="font-mono text-xl font-bold text-[#111827] mt-1 tabular-nums">
            {epochSpentTier} / {epochCapTier} tiers
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#6B7280]">
            <span>Epoch Cap:</span>
            <input
              type="number"
              min={1}
              max={255}
              value={epochCapTier}
              onChange={(e) => setEpochCapTier(Math.max(1, Math.min(255, Number(e.target.value) || 1)))}
              className="w-16 h-6 px-2 rounded-md border border-[#D1D5DB] font-mono text-xs text-[#111827] bg-[#F6F8FA]"
            />
          </div>
        </div>

        <div className="enterprise-card p-5">
          <div className="text-xs font-medium text-[#6B7280]">Hardware LATCH Register</div>
          <div className="font-mono text-xl font-bold text-[#111827] mt-1 tabular-nums">
            {bytesToHex(latchStateBytes)}
          </div>
          <div className="text-xs mt-0.5 font-medium">
            {vaultFrozen ? (
              <span className="text-[#DC2626]">Locked (Freeze Bit = 1)</span>
            ) : (
              <span className="text-[#0D6E52]">Armed (Freeze Bit = 0)</span>
            )}
          </div>
        </div>

        <div className="enterprise-card p-5">
          <div className="text-xs font-medium text-[#6B7280]">Destination Whitelist</div>
          <div className="font-mono text-xl font-bold text-[#111827] mt-1 tabular-nums">
            {whitelist.length} allowed
          </div>
          <div className="text-xs text-[#6B7280] mt-0.5">
            {proposals.length} proposal(s) in queue
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Whitelist + Calldata-Aware Proposal Composer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="enterprise-card p-6 space-y-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0D6E52]">
                Step 1 · Whitelist Registry
              </div>
              <h2 className="font-display font-bold text-base text-[#111827] mt-0.5">
                Authorized Destinations
              </h2>
            </div>

            {whitelist.length === 0 ? (
              <p className="text-xs text-[#6B7280]">
                No destinations whitelisted yet. Add a recipient address to authorize standard CALL execution.
              </p>
            ) : (
              <div className="space-y-2">
                {whitelist.map((w) => (
                  <div
                    key={w.address}
                    className="p-3 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#111827] truncate">{w.label}</div>
                      <div className="font-mono text-[11px] text-[#6B7280] truncate">{w.address}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWhitelist(w.address)}
                      className="p-1.5 text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
                      aria-label="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Label"
                  value={newWlLabel}
                  onChange={(e) => setNewWlLabel(e.target.value)}
                  className="w-2/5 h-9 px-3 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] text-xs"
                />
                <input
                  type="text"
                  placeholder="0x... address"
                  value={newWlAddr}
                  onChange={(e) => setNewWlAddr(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] font-mono text-xs"
                />
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const sample = walletAddress ?? '0x6d8dEA42111AB542D32584af42B05E048033C36b';
                    setNewWlLabel(walletAddress ? 'My Wallet' : 'Settlement Target');
                    setNewWlAddr(sample);
                  }}
                  className="text-[11px] text-[#6B7280] hover:text-[#111827] underline cursor-pointer"
                >
                  Fill Sample / Connected Address
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (/^0x[a-fA-F0-9]{40}$/.test(newWlAddr)) {
                      addWhitelist(newWlLabel.trim() || 'Authorized Target', newWlAddr as `0x${string}`);
                      setTarget(newWlAddr);
                      setNewWlLabel('');
                      setNewWlAddr('');
                    }
                  }}
                  className="btn-secondary h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Add Target
                </button>
              </div>
            </div>
          </div>

          <form onSubmit={handleCreate} className="enterprise-card p-6 space-y-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0D6E52]">
                Step 2 · Calldata-Verified Proposal
              </div>
              <h2 className="font-display font-bold text-base text-[#111827] mt-0.5">
                Compose &amp; Sign EIP-712 Proposal
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">Title</label>
              <input
                type="text"
                placeholder="e.g. Q4 Treasury Settlement"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9.5 px-3 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">
                Recipient Address
              </label>
              <input
                type="text"
                placeholder="0x..."
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full h-9.5 px-3 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Asset</label>
                <select
                  value={token}
                  onChange={(e) => setToken(e.target.value as 'USDT0' | 'OKB')}
                  className="w-full h-9.5 px-2.5 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] text-xs font-medium"
                >
                  <option value="USDT0">USDT0 (×$1,000)</option>
                  <option value="OKB">OKB</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">
                  Amount Tier (1–255)
                </label>
                <input
                  type="number"
                  min={1}
                  max={255}
                  value={amountTier}
                  onChange={(e) => setAmountTier(Math.max(1, Math.min(255, Number(e.target.value) || 1)))}
                  className="w-full h-9.5 px-3 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#4B5563]">Calldata Template / Hex</label>
                <select
                  onChange={(e) => {
                    const p = CALLDATA_PRESETS.find((x) => x.id === e.target.value);
                    if (p) {
                      setCalldataHex(p.calldata);
                      setOperation(p.operation);
                    }
                  }}
                  className="text-[11px] text-[#0D6E52] font-semibold bg-transparent cursor-pointer"
                >
                  {CALLDATA_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label.slice(0, 28)}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={calldataHex}
                onChange={(e) => setCalldataHex(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] font-mono text-[11px]"
              />
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="font-mono text-[#6B7280]">{calldataAudit.methodName}</span>
                <span
                  className={
                    calldataAudit.riskLevel === 'CRITICAL'
                      ? 'text-[#DC2626] font-semibold'
                      : 'text-[#0D6E52] font-medium'
                  }
                >
                  {calldataAudit.riskLevel} RISK
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOperation(0)}
                className={`h-9 rounded-lg text-xs font-semibold border cursor-pointer ${
                  operation === 0
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F6F8FA] text-[#4B5563] border-[#E5E7EB]'
                }`}
              >
                CALL (0x00)
              </button>
              <button
                type="button"
                onClick={() => setOperation(1)}
                className={`h-9 rounded-lg text-xs font-semibold border cursor-pointer ${
                  operation === 1
                    ? 'bg-[#DC2626] text-white border-[#DC2626]'
                    : 'bg-[#F6F8FA] text-[#4B5563] border-[#E5E7EB]'
                }`}
              >
                DELEGATECALL (0x01)
              </button>
            </div>

            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                composerPreflight.allowExec
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              }`}
            >
              <span className="font-semibold">TAP-02 Silicon Pre-Flight</span>
              <span className="font-mono font-bold">
                {composerPreflight.allowExec ? 'WILL PASS' : 'WILL REJECT'}
              </span>
            </div>

            <button
              type="submit"
              disabled={!/^0x[a-fA-F0-9]{40}$/.test(target)}
              className="btn-primary w-full h-10 rounded-xl disabled:opacity-40 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Sign EIP-712 &amp; Queue Proposal
            </button>
          </form>
        </div>

        {/* Right: Active Proposals with Real ECDSA Signatures */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-[#111827]">
              Proposal Queue ({proposals.length})
            </h2>
            <span className="text-xs text-[#6B7280]">
              Verifiable EIP-712 ECDSA + TAP-02 Gate Check
            </span>
          </div>

          {proposals.length === 0 ? (
            <div className="enterprise-card p-12 text-center">
              <div className="font-display font-bold text-base text-[#111827]">
                Queue is clean
              </div>
              <p className="text-xs text-[#6B7280] mt-2 max-w-md mx-auto leading-relaxed">
                Add a whitelisted target on the left, then submit a standard <code className="font-mono">CALL</code> or test an unsafe <code className="font-mono">approve(MAX)</code> / <code className="font-mono">DELEGATECALL</code> to inspect real EIP-712 signatures and silicon gate enforcement.
              </p>
            </div>
          ) : (
            proposals.map((prop) => {
              const isWhitelisted =
                whitelist.some((w) => w.address.toLowerCase() === prop.target.toLowerCase()) &&
                !prop.calldataAudit.isUnsafeSelector;
              let mask = 0;
              for (const id of prop.approverIds) mask |= 1 << id;
              const liveCheck = evaluateCompositeBIOS(biosCircuit, latchStateBytes, {
                isDelegateCall: prop.operation === 1,
                isWhitelisted,
                txAmountTier: prop.amountTier,
                epochCapTier,
                signerMask: mask,
                require3of5,
                triggerFreeze: false,
                resetEpochOrUnfreeze: false,
              });
              const hasSigned = prop.approverIds.includes(activeSignerId);

              return (
                <div key={prop.id} className="enterprise-card p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#EAECEF]">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-[#6B7280]">
                        <span>#{prop.id}</span>
                        <span>·</span>
                        <span>{prop.calldataAudit.methodName}</span>
                        <span>·</span>
                        <span
                          className={
                            prop.operation === 1 ? 'text-[#DC2626] font-bold' : 'text-[#0D6E52]'
                          }
                        >
                          {prop.operation === 1 ? 'DELEGATECALL' : 'CALL'}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[#111827] mt-1">
                        {prop.title}
                      </h3>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        prop.status === 'EXECUTED'
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0D6E52]'
                          : prop.status === 'BLOCKED'
                            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                            : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                      }`}
                    >
                      {prop.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                      <div className="text-[#6B7280]">Amount</div>
                      <div className="font-mono font-semibold text-[#111827] mt-0.5">
                        {prop.amountDisplay} {prop.token}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                      <div className="text-[#6B7280]">Target</div>
                      <div className="font-mono text-[#111827] truncate mt-0.5">
                        {prop.targetLabel}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                      <div className="text-[#6B7280]">Quorum</div>
                      <div className="font-mono font-semibold text-[#111827] mt-0.5">
                        {prop.approverIds.length} / {require3of5 ? 3 : 2}
                      </div>
                    </div>
                  </div>

                  {/* Verified 65-Byte EIP-712 ECDSA Signatures */}
                  <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] space-y-1.5 font-mono text-[11px]">
                    <div className="text-[#6B7280] text-[10px] uppercase">
                      Verified EIP-712 ECDSA Signatures (ecrecover)
                    </div>
                    {prop.signatures.map((sig, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 text-[#111827]">
                        <span className="truncate">
                          ✓ {sig.recoveredAddress.slice(0, 10)}... ({sig.source === 'CONNECTED_WALLET' ? 'Wallet' : `Key #${i + 1}`})
                        </span>
                        <span className="text-[#6B7280]">{sig.signatureHex.slice(0, 14)}...</span>
                      </div>
                    ))}
                  </div>

                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                      liveCheck.allowExec
                        ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                        : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    }`}
                  >
                    <span className="font-medium">
                      {liveCheck.allowExec ? 'Silicon Policy Ready' : 'Silicon Gate Blocked'}
                    </span>
                    <span className="font-mono text-[11px]">
                      nextLatch={bytesToHex(liveCheck.newState)}
                    </span>
                  </div>

                  {prop.status === 'PENDING' && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {walletAddress && (
                        <button
                          type="button"
                          onClick={() => signProposal(prop.id, activeSignerId, true)}
                          className="btn-secondary h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#0D6E52]" />
                          Sign with Wallet (EIP-712)
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={hasSigned || domTampered}
                        onClick={() => signProposal(prop.id, activeSignerId, false)}
                        className="btn-secondary h-9 px-3.5 rounded-xl text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {hasSigned ? `Signed (S${activeSignerId + 1})` : `Approve as S${activeSignerId + 1}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExecBanner(executeProposalOnChip(prop.id))}
                        className="btn-primary h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Execute
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
