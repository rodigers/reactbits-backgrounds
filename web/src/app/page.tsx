'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Check,
  Landmark,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { MarketingNavbar, SiliconSafeBrand } from '@/components/MarketingNavbar';
import { DeWebShieldIcon, PolicySiliconIcon, TapeSendWaveIcon } from '@/components/BrandIcons';
import { decodeAndAuditCalldata } from '@/lib/calldata-decoder';
import { DEWEB_MANIFEST_SHA256, useVault } from '@/lib/vault-store';
import { evaluateCompositeBIOS, packCompositeState } from '@circuits/index';

const PROXY_HIJACK_CALLDATA =
  '0x3659cfe6000000000000000000000000deadbeefdeadbeefdeadbeefdeadbeefdeadbeef';
const VALID_TRANSFER_CALLDATA =
  '0xa9059cbb000000000000000000000000779ded0c9e1022225f8e0630b35a9b54be71373600000000000000000000000000000000000000000000000000000005d21dba00';

const CUSTOMER_TRACKS = [
  {
    id: 'exchanges',
    label: 'Exchanges & Sweeps',
    icon: Building2,
    headline: 'Eliminate blind-signed cold-to-hot wallet sweeps.',
    summary:
      'Even if an attacker compromises a web CDN or injects frontend JavaScript, the pinned TAP-02 circuit blocks DELEGATECALL proxy swaps physically at the gate level.',
    highlights: ['Hardware DELEGATECALL kill-switch', 'DeWEB zero-CDN shell verification', 'Whitelisted counterparty locks'],
  },
  {
    id: 'daos',
    label: 'DAO Treasuries',
    icon: Landmark,
    headline: 'Enforce hard epoch caps inside immutable registers.',
    summary:
      'Cumulative treasury outflows track inside stateful 8-bit silicon LATCH registers, while encrypted TapeSend keeps pending governance moves private until execution.',
    highlights: ['8-bit stateful LATCH outflow caps', 'Single-signer emergency freeze latch', 'Custom etched DAO policy chips'],
  },
  {
    id: 'funds',
    label: 'Funds & OTC Desks',
    icon: TrendingUp,
    headline: 'Move liquidity fast without centralized MPC lock-in.',
    summary:
      'Self-custodial vaults on OKX X Layer give partners hardware-enforced trading venue limits, predictable flat SaaS tiers, and zero AUM custody extraction.',
    highlights: ['100% self-custodial smart vault', 'Real EIP-712 signer verification', 'Sub-cent X Layer settlement gas'],
  },
] as const;

const SECURITY_COMPARISON = [
  ['Frontend Tamper Protection', '13.6 KB DeWEB + SHA-256 Lock', 'Mutable Web2 CDN / DNS'],
  ['DELEGATECALL Proxy Hijack', 'Physically Blocked by Silicon Gate', 'Allowed by Default ($1.4B Risk)'],
  ['Pending Proposal Privacy', 'X25519 + XChaCha20-Poly1305 Bus', 'Public Transaction Relay API'],
  ['Treasury Spend Ceilings', 'Stateful 8-Bit On-Chain LATCH', 'Requires Upgradeable Modules'],
] as const;

const PRICING_PLANS = [
  {
    name: 'Starter DAO',
    monthly: '$49',
    annual: '$39',
    was: '$79',
    tag: 'Launch -38%',
    featured: false,
    desc: 'Built for early DAOs and protocol teams securing multisig operations on X Layer.',
    cta: 'Start with Starter',
    features: [
      'Up to 2 X Layer Hardware Vaults',
      'BybitShield DELEGATECALL Kill-Switch',
      'Calldata Blind-Signing Firewall',
      'Shared DeWEB Integrity Mirror',
    ],
  },
  {
    name: 'Growth Treasury',
    monthly: '$149',
    annual: '$119',
    was: '$199',
    tag: 'Most Popular',
    featured: true,
    desc: 'For scaling protocol reserves and funds requiring custom etched spending policies.',
    cta: 'Deploy Growth Vault',
    features: [
      'Unlimited X Layer Vaults & Signer Committees',
      'Custom Etched TAP-02 Policy Chip Studio',
      'Dedicated X Layer DeWEB Container',
      'Encrypted TapeSend Signer Coordination',
    ],
  },
  {
    name: 'Institutional Desk',
    monthly: '$399',
    annual: '$319',
    was: '$599',
    tag: 'Launch -33%',
    featured: false,
    desc: 'For exchanges and OTC custodians requiring bespoke audited circuits and audit automation.',
    cta: 'Configure Desk',
    features: [
      'Bespoke FabX TAP-02 Circuit Audits',
      'Optional 1 bps Guard (>$100k Sweeps, Capped)',
      'Autonomous OpenAPI 3.1 & MCP Verification',
      'Dedicated RPC Failover & Incident SLA',
    ],
  },
] as const;

export default function HomePage() {
  const { biosCircuit } = useVault();
  const [simMode, setSimMode] = useState<'attack' | 'valid'>('attack');
  const [activeTrack, setActiveTrack] = useState<'exchanges' | 'daos' | 'funds'>('exchanges');
  const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');

  const liveEval = useMemo(() => {
    const isAttack = simMode === 'attack';
    const calldata = isAttack ? PROXY_HIJACK_CALLDATA : VALID_TRANSFER_CALLDATA;
    const decoded = decodeAndAuditCalldata(calldata, isAttack ? 1 : 0);
    const chip = evaluateCompositeBIOS(biosCircuit, packCompositeState(12, false), {
      isDelegateCall: isAttack,
      isWhitelisted: true,
      txAmountTier: 25,
      epochCapTier: 140,
      signerMask: 0b00111,
      require3of5: true,
      triggerFreeze: false,
      resetEpochOrUnfreeze: false,
    });
    return { isAttack, decoded, chip };
  }, [biosCircuit, simMode]);

  const currentTrack = CUSTOMER_TRACKS.find((t) => t.id === activeTrack) ?? CUSTOMER_TRACKS[0];

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)]">
      <MarketingNavbar />

      {/* Rule 8: pt-20 clears the fixed frosted glass navbar */}
      <main className="pt-20">
        {/* 1. Direction A Hero: Left Statement, Interactive Mechanism Right */}
        <section className="max-w-[1180px] mx-auto px-5 sm:px-6 pt-12 pb-20 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <h1 className="font-display text-[clamp(2.35rem,4.6vw,3.65rem)] font-bold leading-[1.05] tracking-[-0.03em] text-balance">
                Treasury custody enforced in silicon.{' '}
                <span className="text-[var(--ink-muted)] font-medium">
                  Never trust a browser UI again.
                </span>
              </h1>

              <p className="mt-5 text-[16px] sm:text-[17px] text-[var(--ink-secondary)] leading-relaxed max-w-xl">
                Stop blind-signing and DNS hijacks on OKX X Layer. SiliconSafe compiles multisig guardrails into immutable TAP-02 hardware logic before any signature lands.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/deploy"
                  className="btn-primary h-11 px-6 rounded-[10px] text-sm font-semibold inline-flex items-center gap-2"
                >
                  Deploy Vault
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/vault"
                  className="btn-secondary h-11 px-5 rounded-[10px] text-sm font-semibold inline-flex items-center gap-2"
                >
                  Open Live Sandbox
                </Link>
              </div>

              <div className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>X Layer Launch Offer: Up to 38% off tiers + 20% annual discount · Zero admin keys</span>
              </div>
            </div>

            {/* Interactive TAP-02 Hardware Gate Proof */}
            <div className="lg:col-span-6">
              <div className="enterprise-card-elevated p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
                  <div>
                    <div className="text-sm font-bold text-[var(--ink)]">TAP-02 Hardware Gate</div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      Live {biosCircuit.gateCount}-gate circuit evaluator
                    </div>
                  </div>
                  <div
                    className="inline-flex p-1 rounded-[10px] bg-[var(--surface-inset)] border border-[var(--border-subtle)] gap-1"
                    role="tablist"
                    aria-label="Transaction simulation mode"
                  >
                    <button
                      type="button"
                      onClick={() => setSimMode('attack')}
                      className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                        simMode === 'attack'
                          ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      Proxy Hijack
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimMode('valid')}
                      className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                        simMode === 'valid'
                          ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      Valid Sweep
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="p-3.5 rounded-[14px] bg-[var(--surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink)]">
                        1. Calldata Disassembler
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)] truncate">
                        {liveEval.decoded.summary}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold shrink-0 ${
                        liveEval.isAttack
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                          : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      }`}
                    >
                      {liveEval.isAttack ? 'FLAGGED' : 'VERIFIED'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-[14px] bg-[var(--surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink)]">
                        2. {biosCircuit.name}
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)] truncate">
                        {liveEval.chip.errDelegateCallBlocked
                          ? 'Output bit 1 tripped: DELEGATECALL prohibited'
                          : 'Within cap · 3-of-5 quorum pins high'}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold shrink-0 ${
                        liveEval.chip.allowExec
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                      }`}
                    >
                      {liveEval.chip.allowExec ? 'ALLOW = 1' : 'REVERTED'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-[14px] bg-[var(--surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink)]">
                        3. X Layer Settlement Vault
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)] truncate">
                        {liveEval.chip.allowExec
                          ? 'Netlist keccak256 matched · Epoch register updated'
                          : '0 wei moved · Vault LATCH integrity intact'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-[10px] text-[11px] font-bold shrink-0 bg-[var(--accent-soft)] text-[var(--accent)]">
                      {liveEval.chip.allowExec ? 'SETTLED' : 'SECURED'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
                  <span>Real TAP-02 netlist simulation</span>
                  <Link href="/audit" className="font-semibold text-[var(--accent)] hover:underline">
                    Fuzz with AI Judge →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Three Calm Defense Layers */}
        <section id="architecture" className="py-20 sm:py-24 border-t border-[var(--border-subtle)]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] text-[var(--ink)]">
                Three calm layers between attackers and your reserve.
              </h2>
              <p className="mt-3 text-base text-[var(--ink-secondary)] leading-relaxed">
                Dedicated workspaces handle deep schematics and on-chain debugging, while every vault inherits the same triple hardware guarantee.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 items-center">
              <div className="lg:col-span-7">
                <div className="rounded-[20px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-elevated)] aspect-[16/10]">
                  <img
                    src="/images/hero-silicon-die.jpg"
                    alt="SiliconSafe TAP-02 policy silicon die assembly"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3.5">
                <Link
                  href="/circuits"
                  className="enterprise-card p-5 flex items-start gap-4 hover:border-[var(--accent)] transition-colors block"
                >
                  <PolicySiliconIcon className="w-9 h-9 shrink-0" />
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--ink)]">
                      1. TAP-02 Hardware Policy Die
                    </h3>
                    <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      392-gate netlists block DELEGATECALL physically and track cumulative outflows in stateful 8-bit LATCH registers.
                    </p>
                  </div>
                </Link>

                <Link
                  href="/deweb"
                  className="enterprise-card p-5 flex items-start gap-4 hover:border-[var(--accent)] transition-colors block"
                >
                  <DeWebShieldIcon className="w-9 h-9 shrink-0" />
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--ink)]">
                      2. Zero-CDN DeWEB Signing Shell
                    </h3>
                    <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      13.6 KB single-file bundle served directly from X Layer SiteRegistry with live browser SHA-256 tamper locking.
                    </p>
                  </div>
                </Link>

                <Link
                  href="/tapesend"
                  className="enterprise-card p-5 flex items-start gap-4 hover:border-[var(--accent)] transition-colors block"
                >
                  <TapeSendWaveIcon className="w-9 h-9 shrink-0" />
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--ink)]">
                      3. TapeSend X25519 Encrypted Bus
                    </h3>
                    <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      Signers exchange pending EIP-712 approvals encrypted end-to-end without leaking treasury strategy to centralized servers.
                    </p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Built for Real Treasury Teams + Concise Comparison */}
        <section id="solutions" className="py-20 sm:py-24 border-t border-[var(--border-subtle)] bg-[var(--surface)]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.4rem)] font-bold leading-[1.1]">
                Built for teams that cannot afford one bad signature.
              </h2>

              <div className="flex flex-wrap gap-2">
                {CUSTOMER_TRACKS.map((track) => {
                  const Icon = track.icon;
                  const active = activeTrack === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => setActiveTrack(track.id)}
                      className={`h-10 px-4 rounded-[10px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--ink)] text-[var(--bg)] border-transparent'
                          : 'bg-[var(--bg)] text-[var(--ink-secondary)] border-[var(--border-subtle)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {track.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-6 rounded-[18px] bg-[var(--bg)] border border-[var(--border-subtle)] space-y-4">
                <h3 className="font-display text-xl font-bold text-[var(--ink)]">
                  {currentTrack.headline}
                </h3>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {currentTrack.summary}
                </p>
                <ul className="space-y-2 pt-1 text-[13px] text-[var(--ink)]">
                  {currentTrack.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6 enterprise-card p-6 sm:p-7">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                  SiliconSafe vs. Legacy Multisigs
                </h3>
                <span className="text-xs font-semibold text-[var(--accent)]">Security Delta</span>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] text-xs sm:text-[13px]">
                {SECURITY_COMPARISON.map(([label, ours, legacy]) => (
                  <div
                    key={label}
                    className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 sm:items-center"
                  >
                    <span className="sm:col-span-4 font-semibold text-[var(--ink)]">{label}</span>
                    <span className="sm:col-span-4 font-semibold text-[var(--accent)]">{ours}</span>
                    <span className="sm:col-span-4 text-[var(--ink-muted)] sm:text-right">{legacy}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                <span className="text-[var(--ink-muted)]">100% self-custodial · Zero upgrade keys</span>
                <Link href="/deploy" className="font-semibold text-[var(--accent)] hover:underline">
                  Configure your vault →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Accessible Launch-Discounted Pricing */}
        <section id="pricing" className="py-20 sm:py-24 border-t border-[var(--border-subtle)]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
              <div className="max-w-xl">
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1]">
                  Accessible custody pricing.
                </h2>
                <p className="mt-2.5 text-base text-[var(--ink-secondary)]">
                  Reduced X Layer launch pricing across every tier. Lock in an extra 20% off with annual billing.
                </p>
              </div>

              <div
                className="inline-flex p-1 rounded-[10px] bg-[var(--surface)] border border-[var(--border-subtle)] gap-1 self-start sm:self-auto"
                role="tablist"
                aria-label="Billing cadence"
              >
                <button
                  type="button"
                  onClick={() => setBilling('monthly')}
                  className={`px-3.5 py-2 rounded-[7px] text-xs font-semibold cursor-pointer transition-colors ${
                    billing === 'monthly'
                      ? 'bg-[var(--ink)] text-[var(--bg)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBilling('annual')}
                  className={`px-3.5 py-2 rounded-[7px] text-xs font-semibold cursor-pointer transition-colors ${
                    billing === 'annual'
                      ? 'bg-[var(--ink)] text-[var(--bg)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  Annual (Save 20%)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {PRICING_PLANS.map((plan) => {
                const shownPrice = billing === 'annual' ? plan.annual : plan.monthly;
                return (
                  <div
                    key={plan.name}
                    className={`rounded-[18px] p-7 bg-[var(--surface)] border flex flex-col justify-between transition-shadow ${
                      plan.featured
                        ? 'border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                        : 'border-[var(--border-subtle)] shadow-[var(--shadow-card)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                          {plan.name}
                        </h3>
                        <span className="px-2.5 py-1 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold">
                          {plan.tag}
                        </span>
                      </div>

                      <div className="mt-5 flex items-baseline gap-2.5">
                        <span className="font-display text-[42px] font-bold leading-none tabular-nums text-[var(--ink)]">
                          {shownPrice}
                        </span>
                        <span className="text-base text-[var(--ink-muted)] line-through tabular-nums">
                          {plan.was}
                        </span>
                        <span className="text-xs text-[var(--ink-muted)]">/ mo</span>
                      </div>

                      <p className="mt-3 text-[13.5px] text-[var(--ink-secondary)] pb-5 border-b border-[var(--border-subtle)] leading-relaxed">
                        {plan.desc}
                      </p>

                      <ul className="mt-5 space-y-3 text-[13.5px] text-[var(--ink-secondary)]">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      href="/deploy"
                      className={`mt-7 w-full h-11 rounded-[10px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                        plan.featured ? 'btn-primary' : 'btn-secondary'
                      }`}
                    >
                      {plan.cta}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Closing CTA Band */}
        <section className="py-16 sm:py-20 border-t border-[var(--border-subtle)] bg-[var(--surface)]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink)]">
                Ready to verify SiliconSafe against live X Layer silicon?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--ink-secondary)]">
                Provision a vault in three steps or interrogate our live AI Judge endpoints with unseen random vectors.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/deploy"
                className="btn-primary h-11 px-6 rounded-[10px] text-sm font-semibold inline-flex items-center gap-2"
              >
                Deploy Vault
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/audit"
                className="btn-secondary h-11 px-5 rounded-[10px] text-sm font-semibold inline-flex items-center gap-2"
              >
                <Terminal className="w-4 h-4 text-[var(--accent)]" />
                AI Judge Console
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Enterprise Footer */}
      <footer className="bg-[var(--bg)] border-t border-[var(--border-subtle)] py-14 px-5 sm:px-6 text-xs text-[var(--ink-muted)]">
        <div className="max-w-[1180px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <SiliconSafeBrand />
            <p className="leading-relaxed">
              Hardware-enforced institutional multisig custody on OKX X Layer powered by TapeOut Protocol.
            </p>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent)]">
              <ShieldCheck className="w-3.5 h-3.5" />
              SHA: {DEWEB_MANIFEST_SHA256.slice(0, 14)}...
            </div>
          </div>

          <div>
            <div className="font-semibold text-[var(--ink)] mb-3">Platform</div>
            <ul className="space-y-2">
              <li><Link href="/deploy" className="hover:text-[var(--ink)]">Deploy New Vault</Link></li>
              <li><Link href="/vault" className="hover:text-[var(--ink)]">Vault Terminal</Link></li>
              <li><Link href="/circuits" className="hover:text-[var(--ink)]">Policy Chip Studio</Link></li>
              <li><Link href="/tapesend" className="hover:text-[var(--ink)]">TapeSend E2E Bus</Link></li>
              <li><Link href="/deweb" className="hover:text-[var(--ink)]">DeWEB Integrity Mirror</Link></li>
            </ul>
          </div>

          <div>
            <div className="font-semibold text-[var(--ink)] mb-3">Verification &amp; Judges</div>
            <ul className="space-y-2">
              <li><Link href="/audit" className="hover:text-[var(--ink)]">Interactive Audit Console</Link></li>
              <li><a href="/api/openapi.json" target="_blank" className="hover:text-[var(--ink)]">OpenAPI 3.1 Schema</a></li>
              <li><a href="/api/judge/manifest" target="_blank" className="hover:text-[var(--ink)]">Live Telemetry Manifest</a></li>
              <li><a href="/llms.txt" target="_blank" className="hover:text-[var(--ink)]">llms.txt Specification</a></li>
            </ul>
          </div>

          <div>
            <div className="font-semibold text-[var(--ink)] mb-3">TapeOut Primitives</div>
            <ul className="space-y-2">
              <li>TAP-02 NAND / LATCH VM</li>
              <li>OKX X Layer (Chain ID 196)</li>
              <li>SiteRegistry SSTORE2</li>
              <li>DeWebHub X25519 AEAD</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
