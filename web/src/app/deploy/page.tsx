'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { encodeFunctionData, isAddress, keccak256 } from 'viem';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Cpu,
  Download,
  Lock,
  Plus,
  Rocket,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { DEWEB_MANIFEST_SHA256, useVault } from '@/lib/vault-store';
import { buildCompositeTreasuryBIOS, buildCustomEtchedPolicy } from '@circuits/index';

const FACTORY_CREATE_VAULT_ABI = [
  {
    type: 'function',
    name: 'createVault',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'signers', type: 'address[]' },
      { name: 'threshold', type: 'uint256' },
      { name: 'policyProcessor', type: 'address' },
      { name: 'policyCircuitId', type: 'uint256' },
      { name: 'expectedNetlistHash', type: 'bytes32' },
      { name: 'txCapUnits', type: 'uint8' },
      { name: 'epochCapUnits', type: 'uint8' },
    ],
    outputs: [{ name: 'vault', type: 'address' }],
  },
] as const;

const DEFAULT_SIGNERS = [
  '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
  '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
  '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
  '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65',
];

export default function DeployVaultPage() {
  const router = useRouter();
  const { walletAddress, pushToast, addWhitelist, setEpochCapTier, setRequire3of5 } = useVault();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [vaultName, setVaultName] = useState('OKX Treasury Operations Vault');
  const [signers, setSigners] = useState<string[]>(DEFAULT_SIGNERS);
  const [newSigner, setNewSigner] = useState('');
  const [thresholdMode, setThresholdMode] = useState<'2-of-5' | '3-of-5'>('3-of-5');

  const [policyMode, setPolicyMode] = useState<'standard' | 'custom'>('custom');
  const [singleTxCap, setSingleTxCap] = useState(40);
  const [epochCap, setEpochCap] = useState(140);
  const [initialWhitelist, setInitialWhitelist] = useState('0x779Ded0c9e1022225f8E0630b35a9b54bE713736');
  const [processorAddr, setProcessorAddr] = useState('0x1f09DAeFA827f02CBb40967cc91b259763760761');
  const [copiedCalldata, setCopiedCalldata] = useState(false);

  const compiledPolicy = useMemo(() => {
    if (policyMode === 'standard') {
      return buildCompositeTreasuryBIOS();
    }
    return buildCustomEtchedPolicy({
      name: `${vaultName.slice(0, 18)} Chip`,
      singleTxCapTier: singleTxCap,
      epochCapTier: epochCap,
      require3of5: thresholdMode === '3-of-5',
      blockDelegateCall: true,
      blockUnsafeSelector: true,
    });
  }, [policyMode, vaultName, singleTxCap, epochCap, thresholdMode]);

  const netlistKeccak = useMemo(() => {
    return keccak256(compiledPolicy.netlist);
  }, [compiledPolicy]);

  const encodedCreateVaultCalldata = useMemo(() => {
    const validSigners = signers.filter((s) => isAddress(s)) as `0x${string}`[];
    if (validSigners.length < 2 || !isAddress(processorAddr)) return null;
    try {
      return encodeFunctionData({
        abi: FACTORY_CREATE_VAULT_ABI,
        functionName: 'createVault',
        args: [
          validSigners,
          BigInt(thresholdMode === '3-of-5' ? 3 : 2),
          processorAddr as `0x${string}`,
          1n,
          netlistKeccak,
          singleTxCap,
          epochCap,
        ],
      });
    } catch {
      return null;
    }
  }, [signers, thresholdMode, processorAddr, netlistKeccak, singleTxCap, epochCap]);

  const addSignerAddress = () => {
    const trimmed = newSigner.trim();
    if (!isAddress(trimmed)) {
      pushToast('Enter a valid 0x Ethereum address', 'error');
      return;
    }
    if (signers.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      pushToast('Signer already in committee', 'neutral');
      return;
    }
    setSigners((prev) => [...prev, trimmed]);
    setNewSigner('');
    pushToast('Signer added to quorum committee', 'success');
  };

  const downloadTap02 = () => {
    const blob = new Blob([new Uint8Array(compiledPolicy.netlist)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${compiledPolicy.slug || 'siliconsafe-policy'}.tap02`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported TAP-02 silicon binary (.tap02)', 'success');
  };

  const activateInTerminal = () => {
    setEpochCapTier(epochCap);
    setRequire3of5(thresholdMode === '3-of-5');
    if (isAddress(initialWhitelist)) {
      addWhitelist(`${vaultName} Counterparty`, initialWhitelist as `0x${string}`);
    }
    pushToast(`Vault "${vaultName}" provisioned with ${compiledPolicy.gateCount}-gate silicon chip`, 'success');
    router.push('/vault');
  };

  return (
    <AppShell
      title="Vault Provisioning Wizard"
      subtitle="Configure signers, etch your TAP-02 hardware policy chip, and generate verifiable X Layer SiliconSafeFactory deployment calldata."
    >
      {/* Stepper Bar */}
      <div className="enterprise-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        {[
          { num: 1, label: '1. Signer Committee', icon: Users },
          { num: 2, label: '2. Etch Policy Silicon', icon: Cpu },
          { num: 3, label: '3. Provision & Calldata', icon: Rocket },
        ].map((item) => {
          const Icon = item.icon;
          const active = step === item.num;
          const done = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => setStep(item.num as 1 | 2 | 3)}
              className={`flex-1 min-w-[180px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                active
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : done
                  ? 'bg-[#ECFDF5] text-[#0D6E52] border-[#A7F3D0]'
                  : 'bg-[#F6F8FA] text-[#6B7280] border-[#EAECEF] hover:text-[#111827]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  active ? 'bg-[#0D6E52] text-white' : done ? 'bg-[#0D6E52] text-white' : 'bg-white border border-[#E5E7EB]'
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
              </span>
              <span className="text-xs font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Wizard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 enterprise-card p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <>
              <div>
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  Step 1 — Vault Identity &amp; Multi-Signer Quorum
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Define your institutional vault label, hardware signer addresses, and M-of-N approval threshold.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    Institutional Vault Name
                  </label>
                  <input
                    type="text"
                    value={vaultName}
                    onChange={(e) => setVaultName(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#0D6E52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    Hardware Quorum Threshold
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['2-of-5', '3-of-5'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setThresholdMode(m)}
                        className={`h-10 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                          thresholdMode === m
                            ? 'bg-[#ECFDF5] border-[#0D6E52] text-[#0D6E52]'
                            : 'bg-white border-[#D1D5DB] text-[#4B5563]'
                        }`}
                      >
                        {m} Signers
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#374151]">
                    Authorized Signers ({signers.length})
                  </label>
                  {walletAddress && !signers.some((s) => s.toLowerCase() === walletAddress.toLowerCase()) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSigners((prev) => [walletAddress, ...prev.slice(0, 4)]);
                      }}
                      className="text-[11px] font-semibold text-[#0D6E52] hover:underline cursor-pointer"
                    >
                      + Use Connected Wallet ({walletAddress.slice(0, 8)}...)
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {signers.map((addr, idx) => (
                    <div
                      key={addr}
                      className="px-3.5 py-2.5 rounded-lg bg-[#F6F8FA] border border-[#EAECEF] flex items-center justify-between gap-3 text-xs font-mono"
                    >
                      <span className="truncate text-[#111827]">
                        <span className="text-[#6B7280] mr-2">#{idx + 1}</span>
                        {addr}
                      </span>
                      {signers.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setSigners((prev) => prev.filter((x) => x !== addr))}
                          className="text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                          aria-label="Remove signer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Add signer address (0x...)"
                    value={newSigner}
                    onChange={(e) => setNewSigner(e.target.value)}
                    className="flex-1 h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white font-mono text-xs text-[#111827]"
                  />
                  <button
                    type="button"
                    onClick={addSignerAddress}
                    className="btn-secondary h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EAECEF] flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-primary h-10 px-5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Continue to Policy Silicon
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  Step 2 — Bind or Etch TAP-02 Hardware Policy Chip
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Choose our audited 392-gate master BIOS or etch your vault&apos;s exact spending caps into constant silicon wires.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => setPolicyMode('custom')}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                    policyMode === 'custom'
                      ? 'bg-[#ECFDF5] border-[#0D6E52]'
                      : 'bg-white border-[#E5E7EB] hover:border-[#D1D5DB]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111827]">Custom Hard-Etched Chip</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white border border-[#A7F3D0] text-[#0D6E52]">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4B5563] mt-1.5 leading-relaxed">
                    Synthesizes your exact single-tx &amp; epoch caps directly into immutable TAP-02 silicon wires.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPolicyMode('standard')}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                    policyMode === 'standard'
                      ? 'bg-[#ECFDF5] border-[#0D6E52]'
                      : 'bg-white border-[#E5E7EB] hover:border-[#D1D5DB]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#111827]">CompositeTreasuryBIOS v1</div>
                  <p className="text-[11px] text-[#4B5563] mt-1.5 leading-relaxed">
                    Standard 392-gate institutional BIOS with dynamic cap input bus, 8-bit LATCH epoch guard &amp; DELEGATECALL block.
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-5 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#374151]">Single-Tx Outflow Cap</span>
                    <span className="font-mono font-bold text-[#111827]">
                      {singleTxCap} units (${(singleTxCap * 1000).toLocaleString()})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={120}
                    value={singleTxCap}
                    onChange={(e) => setSingleTxCap(Number(e.target.value))}
                    className="w-full accent-[#0D6E52]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#374151]">Cumulative Epoch Cap</span>
                    <span className="font-mono font-bold text-[#111827]">
                      {epochCap} units (${(epochCap * 1000).toLocaleString()})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={250}
                    value={epochCap}
                    onChange={(e) => setEpochCap(Number(e.target.value))}
                    className="w-full accent-[#0D6E52]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Initial Whitelisted Counterparty (e.g., X Layer USDT0 / Treasury Sweep)
                </label>
                <input
                  type="text"
                  value={initialWhitelist}
                  onChange={(e) => setInitialWhitelist(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white font-mono text-xs text-[#111827]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-2.5 text-xs text-[#0D6E52]">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Hardware Invariant Locked:</strong> DELEGATECALL Kill-Switch &amp; Single-Signer Emergency Freeze LATCH are permanently compiled into this netlist.
                </span>
              </div>

              <div className="pt-4 border-t border-[#EAECEF] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="btn-primary h-10 px-5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Review &amp; Generate Calldata
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  Step 3 — Ready-to-Deploy X Layer Calldata &amp; Terminal Activation
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Your TAP-02 silicon policy netlist is compiled and pinned via keccak256. Export the binary, copy the exact `SiliconSafeFactory.createVault` calldata, or launch directly in the Vault Terminal.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Target TapeOut Processor Contract (X Layer Mainnet)
                </label>
                <input
                  type="text"
                  value={processorAddr}
                  onChange={(e) => setProcessorAddr(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white font-mono text-xs text-[#111827]"
                />
              </div>

              <div className="rounded-xl bg-[#0D1117] border border-[#21262D] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[#34D399]">
                    SiliconSafeFactory.createVault(...) ABI Calldata
                  </span>
                  {encodedCreateVaultCalldata && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(encodedCreateVaultCalldata);
                        setCopiedCalldata(true);
                        pushToast('Copied createVault calldata', 'success');
                        setTimeout(() => setCopiedCalldata(false), 1800);
                      }}
                      className="text-[11px] font-mono text-[#D1D5DB] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCalldata ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                      Copy Hex
                    </button>
                  )}
                </div>
                <div className="font-mono text-[11px] text-[#E5E7EB] break-all max-h-32 overflow-y-auto leading-relaxed">
                  {encodedCreateVaultCalldata ?? 'Ensure at least 2 valid signer addresses and a valid processor address.'}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EAECEF]">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-secondary h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={downloadTap02}
                    className="btn-secondary h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download .tap02
                  </button>
                  <button
                    type="button"
                    onClick={activateInTerminal}
                    className="btn-primary h-10 px-5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" /> Launch in Vault Terminal
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Live Silicon Blueprint Summary Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="enterprise-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0D6E52]">
                Live Blueprint
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#0D6E52]">
                <ShieldCheck className="w-3.5 h-3.5" /> TAP-02 Valid
              </span>
            </div>

            <div>
              <div className="text-sm font-bold text-[#111827]">{vaultName}</div>
              <div className="text-xs text-[#6B7280] mt-0.5">
                {thresholdMode} Signers · OKX X Layer (196)
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">Compiled Gates</div>
                <div className="font-mono font-bold text-[#111827] mt-0.5">
                  {compiledPolicy.gateCount} gates
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">Binary Size</div>
                <div className="font-mono font-bold text-[#111827] mt-0.5">
                  {compiledPolicy.netlist.length.toLocaleString()} B
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">Single-Tx Cap</div>
                <div className="font-mono font-bold text-[#111827] mt-0.5">{singleTxCap} units</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">Epoch Cap</div>
                <div className="font-mono font-bold text-[#111827] mt-0.5">{epochCap} units</div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EAECEF] space-y-2 text-[11px] font-mono">
              <div>
                <div className="text-[#6B7280]">Keccak256 Netlist Pin:</div>
                <div className="text-[#111827] truncate">{netlistKeccak}</div>
              </div>
              <div>
                <div className="text-[#6B7280]">Pinned DeWEB Mirror SHA-256:</div>
                <div className="text-[#0D6E52] truncate">{DEWEB_MANIFEST_SHA256}</div>
              </div>
            </div>
          </div>

          <div className="enterprise-card p-5 text-xs space-y-2.5">
            <div className="font-semibold text-[#111827]">Need full live mainnet deployment?</div>
            <p className="text-[#6B7280] leading-relaxed">
              Run <code className="font-mono text-[#0D6E52]">npm run deploy:dry</code> or supply a funded X Layer deployer key to broadcast <code className="font-mono text-[#111827]">SiliconSafeFactory</code> and bind your chip directly on Chain ID 196.
            </p>
            <Link href="/audit" className="text-[#0D6E52] font-semibold hover:underline inline-block">
              Verify via Live AI Judge Console →
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
