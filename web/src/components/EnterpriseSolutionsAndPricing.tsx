'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Check,
  Cpu,
  Landmark,
  Layers,
  Minus,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';

const SOLUTIONS = [
  {
    id: 'exchanges',
    label: 'Exchanges & Custodians',
    icon: Building2,
    headline: 'Eliminate blind-signed cold-to-hot wallet sweeps forever.',
    problem:
      'Exchange treasury signers routinely approve high-value sweeps through web dashboards. A single compromised JS bundle can swap a benign transfer into a malicious DELEGATECALL proxy upgrade.',
    solution:
      'SiliconSafe compiles a non-upgradeable TAP-02 BybitShield circuit that physically rejects DELEGATECALL at the silicon gate layer and serves the signing shell from byte-verified X Layer DeWEB.',
    primitives: ['BybitShield TAP-02 Chip', 'DeWEB Zero-CDN Shell', 'Calldata Blind-Sign Firewall'],
    workflow: [
      'Cold-sweep proposal is disassembled into human-readable ABI parameters before any hardware wallet prompt.',
      'Signers coordinate encrypted EIP-712 approvals over X25519 TapeSend with zero centralized relay servers.',
      'SiliconSafeVault verifies the pinned TAP-02 netlist hash and executes strictly whitelisted CALLs.',
    ],
  },
  {
    id: 'daos',
    label: 'DAO & DeFi Treasuries',
    icon: Landmark,
    headline: 'Enforce hard epoch outflow caps that survive compromised signers.',
    problem:
      'Protocol treasuries hold millions in liquid reserves. Even with a 3-of-5 multisig, colluding or phished signers can drain the entire balance in one transaction—and public relay queues leak governance strategy.',
    solution:
      'Bind an 8-bit EpochVaultGuard or custom-etched TAP-02 policy chip directly to the vault. Cumulative outflows are tracked inside stateful silicon LATCH registers, while TapeSend hides pending proposals end-to-end.',
    primitives: ['EpochVaultGuard 8-Bit LATCH', 'Custom Etched DAO Silicon', 'X25519 Encrypted Queue'],
    workflow: [
      'Governance encodes per-tx and epoch spending limits directly into constant silicon wires (SIG_ZERO / SIG_ONE).',
      'Any single signer can trigger the sticky Emergency Freeze LATCH in one click if anomalies occur.',
      'Unfreezing or modifying whitelists strictly requires M-of-N EIP-712 quorum signatures.',
    ],
  },
  {
    id: 'funds',
    label: 'Crypto Funds & OTC Desks',
    icon: TrendingUp,
    headline: 'Fast operational liquidity without exposing full treasury principal.',
    problem:
      'Trading desks need rapid transfers to whitelisted market-making venues, but centralized MPC custodians charge steep AUM custody fees and introduce counterparty withdrawal freezes.',
    solution:
      'Self-custodial X Layer vaults with quorum-gated venue whitelists, predictable SaaS pricing, and sub-cent settlement gas—giving funds institutional guardrails with 100% sovereign key control.',
    primitives: ['Quorum-Gated Whitelist', 'EIP-712 Hardware Signing', 'X Layer Sub-Cent Settlement'],
    workflow: [
      'Operations desk submits transfers strictly to pre-approved exchange or OTC settlement addresses.',
      'Partners approve via OKX Wallet, Rabby, or hardware signers using verified EIP-712 typed data.',
      'Settlement executes directly on X Layer Mainnet with full on-chain audit trails.',
    ],
  },
  {
    id: 'protocols',
    label: 'Protocol Admin Multisigs',
    icon: Layers,
    headline: 'Protect upgrade keys and fee switches with hardware timelocks.',
    problem:
      'DeFi protocol admin multisigs control contract upgrades, oracle parameters, and pause switches. Silent UI tampering during emergency upgrades is a catastrophic single point of failure.',
    solution:
      'Pair QuorumTimelock 5-of-N stateful countdown circuits with our Calldata Disassembler so every admin operation is visibly decoded, timelocked in silicon, and verified against on-chain netlist hashes.',
    primitives: ['QuorumTimelock 5-of-N FSM', 'Proxy Upgrade Detector', 'AI Audit & Fuzzing API'],
    workflow: [
      'Admin proposals are automatically flagged whenever upgradeTo or setFallbackHandler selectors appear.',
      'Hardware LATCH countdown enforces mandatory waiting cycles before execution bit opens.',
      'Autonomous monitoring agents continuously verify circuit parity via /api/judge/challenge.',
    ],
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Frontend Tamper Protection',
    siliconsafe: '13.6 KB DeWEB SSTORE2 + Live WebCrypto SHA-256 Lock',
    safe: 'Mutable Web2 CDN / DNS Hosting',
    mpc: 'Proprietary Closed SaaS Portal',
  },
  {
    feature: 'DELEGATECALL Kill-Switch',
    siliconsafe: 'Immutable TAP-02 Silicon Gate Enforcement',
    safe: 'Allowed by Default (Root Cause of $1.4B Exploit)',
    mpc: 'Off-chain Policy Server (Centralized Trust)',
  },
  {
    feature: 'Pending Proposal Privacy',
    siliconsafe: 'Client-side X25519 + XChaCha20-Poly1305 (TapeSend)',
    safe: 'Plaintext Public REST API (safe-transaction-service)',
    mpc: 'Custodian-Controlled Internal Database',
  },
  {
    feature: 'Epoch Spend Cap Enforcement',
    siliconsafe: 'On-Chain Stateful 8-Bit Silicon LATCH Registers',
    safe: 'Requires Custom Upgradeable Module Audits',
    mpc: 'Off-Chain API Limit (Bypassable if Vendor Compromised)',
  },
  {
    feature: 'Custody & Counterparty Risk',
    siliconsafe: '100% Self-Custodial · Zero Admin Upgrade Keys',
    safe: 'Self-Custodial Smart Contract',
    mpc: 'Vendor Dependency & Freezing Risk',
  },
  {
    feature: 'Pricing Model',
    siliconsafe: 'Transparent SaaS ($199–$999/mo) + 1 bps High-Value Guard',
    safe: 'Free (No Hardware Guardrails or E2E Relay)',
    mpc: '$30,000–$150,000+ / Year + AUM Basis Points',
  },
];

const PRICING_TIERS = [
  {
    name: 'Protocol & DAO',
    price: '$199',
    period: '/ month',
    tagline: 'For DeFi protocols, early DAOs, and on-chain teams securing operational treasuries.',
    highlight: false,
    cta: 'Provision DAO Vault',
    features: [
      'Up to 3 SiliconSafe Vaults on X Layer Mainnet',
      'Standard TAP-02 Chips (BybitShield, EpochVaultGuard, QuorumTimelock)',
      'Calldata Blind-Signing Firewall & EIP-712 Verification',
      'Encrypted TapeSend X25519 Signer Coordination',
      'Shared DeWEB SiteRegistry Integrity Mirror',
    ],
  },
  {
    name: 'Institutional Custody',
    price: '$599',
    period: '/ month',
    tagline: 'For scaling treasuries, crypto funds, and OTC desks requiring custom silicon rules.',
    highlight: true,
    badge: 'Most Popular',
    cta: 'Deploy Institutional Vault',
    features: [
      'Unlimited X Layer Vaults & Signer Committees',
      'Custom Policy Chip Synthesis Studio (Hard-Etched Caps)',
      'Dedicated X Layer DeWEB SiteRegistry Container & Mirror',
      'Real-Time LATCH Freeze & Calldata Anomaly Webhooks',
      'Autonomous MCP & OpenAPI Continuous Audit Endpoints',
    ],
  },
  {
    name: 'Exchange & Sovereign',
    price: '$999',
    period: '/ month',
    tagline: 'For centralized exchanges, custodians, and large foundations managing $50M+ reserves.',
    highlight: false,
    cta: 'Configure Exchange Vault',
    features: [
      'Bespoke Audited TAP-02 Silicon Circuits (FabX Co-Design)',
      '1 bps High-Value Settlement Guard (Capped per Outflow > $100k)',
      'Air-Gapped DeWEB Signing Bundle & Custom Hardware Key Policies',
      'Dedicated X Layer RPC Failover & 24/7 Incident Response SLA',
      'Custom Compliance & Board-Ready Cryptographic Audit Exports',
    ],
  },
];

export function EnterpriseSolutionsAndPricing() {
  const [activeTab, setActiveTab] = useState(SOLUTIONS[0].id);
  const [monthlyOutflowM, setMonthlyOutflowM] = useState(15); // $15M monthly guarded volume
  const [activeVaults, setActiveVaults] = useState(25); // 25 institutional vaults for protocol unit-economics model
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const activeSolution = SOLUTIONS.find((s) => s.id === activeTab) ?? SOLUTIONS[0];
  const ActiveIcon = activeSolution.icon;

  // Transparent Unit-Economics Calculator (Pure arithmetic model — NOT fake traction)
  const economics = useMemo(() => {
    const monthlyGuardFeePerVault = Math.min(monthlyOutflowM * 1_000_000 * 0.0001, 2500); // 1 bps capped at $2,500/mo per desk
    const singleClientMonthly = 599 + Math.round(monthlyGuardFeePerVault);
    const protocolSaasMrr = activeVaults * 599;
    const protocolGuardMrr = activeVaults * Math.round(monthlyGuardFeePerVault * 0.4); // conservative 40% high-value utilization
    const fabxRoyaltyMrr = activeVaults * 45; // 10% protocol take on chip marketplace bindings
    const totalMrr = protocolSaasMrr + protocolGuardMrr + fabxRoyaltyMrr;
    const totalProjectedArr = totalMrr * 12;

    const months = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];
    const trajectory = months.map((label, idx) => {
      // Smooth adoption ramp from 25% of target activeVaults in M1 to 100% in M12
      const scale = 0.25 + (0.75 * idx) / 11;
      const saas = Math.round(protocolSaasMrr * scale);
      const guard = Math.round(protocolGuardMrr * scale);
      const royalty = Math.round(fabxRoyaltyMrr * scale);
      return { label, saas, guard, royalty, total: saas + guard + royalty };
    });

    return {
      monthlyGuardFeePerVault: Math.round(monthlyGuardFeePerVault),
      singleClientMonthly,
      protocolSaasMrr,
      protocolGuardMrr,
      fabxRoyaltyMrr,
      totalProjectedArr,
      trajectory,
    };
  }, [monthlyOutflowM, activeVaults]);

  return (
    <>
      {/* 1. Target Customers & Concrete Industry Solutions */}
      <section id="solutions" className="py-20 sm:py-24 bg-[#F6F8FA] border-t border-[#EAECEF]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0D6E52]">
              Target Markets &amp; Use Cases
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-[-0.025em] mt-2">
              Purpose-built for teams that cannot afford a single bad signature.
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] mt-3 leading-relaxed">
              Explore how exchanges, DAO treasuries, trading funds, and protocol admin teams deploy SiliconSafe on X Layer.
            </p>
          </div>

          {/* Interactive Segment Selector */}
          <div className="flex flex-wrap gap-2 mb-6">
            {SOLUTIONS.map((sol) => {
              const Icon = sol.icon;
              const isSelected = sol.id === activeTab;
              return (
                <button
                  key={sol.id}
                  type="button"
                  onClick={() => setActiveTab(sol.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#111827] text-white shadow-sm'
                      : 'bg-white text-[#4B5563] border border-[#E5E7EB] hover:border-[#D1D5DB] hover:text-[#111827]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-[#34D399]' : 'text-[#6B7280]'}`} />
                  {sol.label}
                </button>
              );
            })}
          </div>

          {/* Solution Detail Card */}
          <div className="enterprise-card-elevated p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#0D6E52]">
                <ActiveIcon className="w-3.5 h-3.5" />
                {activeSolution.label}
              </div>

              <h3 className="font-display text-2xl sm:text-[28px] font-bold text-[#111827] leading-tight">
                {activeSolution.headline}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-xl bg-[#FEF2F2]/70 border border-[#FECACA]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B91C1C] mb-1.5">
                    Operational Risk Today
                  </div>
                  <p className="text-xs text-[#4B5563] leading-relaxed">{activeSolution.problem}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#ECFDF5]/70 border border-[#A7F3D0]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0D6E52] mb-1.5">
                    SiliconSafe Hardware Solution
                  </div>
                  <p className="text-xs text-[#374151] leading-relaxed">{activeSolution.solution}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeSolution.primitives.map((p) => (
                  <span
                    key={p}
                    className="px-2.5 py-1 rounded-md bg-[#F3F5F8] border border-[#E5E7EB] font-mono text-[11px] text-[#374151]"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#F6F8FA] rounded-xl border border-[#EAECEF] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-4">
                  Production Execution Flow
                </div>
                <ol className="space-y-4">
                  {activeSolution.workflow.map((step, idx) => (
                    <li key={step} className="flex items-start gap-3 text-xs text-[#374151] leading-relaxed">
                      <span className="w-5 h-5 rounded-full bg-[#111827] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-6 pt-5 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
                <Link
                  href="/deploy"
                  className="btn-primary h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Deploy This Architecture
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/vault"
                  className="text-xs font-semibold text-[#0D6E52] hover:underline"
                >
                  Try Live Sandbox →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Competitive Matrix: Why Teams Upgrade & Stay Retained */}
      <section id="comparison" className="py-20 sm:py-24 bg-white border-t border-[#EAECEF]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0D6E52]">
              Security Differentiation &amp; Retention Moat
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-[-0.025em] mt-2">
              How SiliconSafe compares to legacy multisigs &amp; MPC.
            </h2>
          </div>

          <div className="enterprise-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-[#F6F8FA] border-b border-[#EAECEF]">
                    <th className="py-4 px-5 font-semibold text-[#6B7280] w-1/4">Capability</th>
                    <th className="py-4 px-5 font-bold text-[#0D6E52] bg-[#ECFDF5]/60 w-1/4">
                      SiliconSafe (TapeOut)
                    </th>
                    <th className="py-4 px-5 font-semibold text-[#374151] w-1/4">
                      Traditional Multisig (Safe)
                    </th>
                    <th className="py-4 px-5 font-semibold text-[#374151] w-1/4">
                      Centralized MPC Vendors
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEF]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-[#F9FAFB] transition-colors">
                      <td className="py-4 px-5 font-semibold text-[#111827]">{row.feature}</td>
                      <td className="py-4 px-5 bg-[#ECFDF5]/30 text-[#111827] font-medium">
                        <span className="inline-flex items-start gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#0D6E52] shrink-0 mt-0.5" />
                          <span>{row.siliconsafe}</span>
                        </span>
                      </td>
                      <td className="py-4 px-5 text-[#6B7280]">
                        <span className="inline-flex items-start gap-2">
                          <X className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                          <span>{row.safe}</span>
                        </span>
                      </td>
                      <td className="py-4 px-5 text-[#6B7280]">
                        <span className="inline-flex items-start gap-2">
                          <Minus className="w-4 h-4 text-[#9CA3AF] shrink-0 mt-0.5" />
                          <span>{row.mpc}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Transparent Enterprise Pricing & Interactive Unit-Economics Model */}
      <section id="pricing" className="py-20 sm:py-24 bg-[#F6F8FA] border-t border-[#EAECEF]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0D6E52]">
                Business Model &amp; Enterprise Pricing
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-[-0.025em] mt-2">
                Predictable SaaS custody + aligned protocol economics.
              </h2>
              <p className="text-sm sm:text-base text-[#4B5563] mt-3 leading-relaxed">
                Zero custody AUM rent-extraction. Three sustainable revenue streams: institutional SaaS subscriptions, a capped 1 bps high-value settlement guard fee, and a 10% royalty take-rate on the FabX TAP-02 Policy Chip Marketplace.
              </p>
            </div>
            <Link
              href="/deploy"
              className="btn-primary h-11 px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 shrink-0"
            >
              Start Vault Provisioning
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 3-Tier Enterprise Pricing Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all ${
                  tier.highlight
                    ? 'bg-[#111827] text-white border border-[#111827] shadow-xl'
                    : 'bg-white text-[#111827] border border-[#E5E7EB]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-display text-lg font-bold">{tier.name}</h3>
                    {tier.badge && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0D6E52] text-white text-[11px] font-semibold">
                        {tier.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="font-display text-4xl font-bold tabular-nums">{tier.price}</span>
                    <span className={`text-xs ${tier.highlight ? 'text-[#9CA3AF]' : 'text-[#6B7280]'}`}>
                      {tier.period}
                    </span>
                  </div>

                  <p
                    className={`text-xs leading-relaxed mt-3 pb-5 border-b ${
                      tier.highlight ? 'text-[#D1D5DB] border-[#262C36]' : 'text-[#6B7280] border-[#EAECEF]'
                    }`}
                  >
                    {tier.tagline}
                  </p>

                  <ul className="space-y-3 mt-5 text-xs">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            tier.highlight ? 'text-[#34D399]' : 'text-[#0D6E52]'
                          }`}
                        />
                        <span className={tier.highlight ? 'text-[#E5E7EB]' : 'text-[#374151]'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/deploy"
                  className={`mt-7 w-full h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                    tier.highlight
                      ? 'bg-[#0D6E52] hover:bg-[#095740] text-white'
                      : 'bg-[#F3F5F8] hover:bg-[#E5E7EB] text-[#111827]'
                  }`}
                >
                  {tier.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>

          {/* Interactive Unit-Economics & Settlement Guard Modeler */}
          <div className="enterprise-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0D6E52]">
                  <Cpu className="w-3.5 h-3.5" />
                  Transparent Unit-Economics Modeler
                </div>
                <h3 className="font-display text-xl font-bold text-[#111827] mt-1">
                  Model customer ROI &amp; protocol sustainability
                </h3>
                <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                  Adjust guarded treasury volume and active institutional clients to inspect exact fee mechanics (illustrative financial model — not fabricated traction).
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#374151]">
                      Client Monthly Guarded Outflow (&gt;$100k sweeps)
                    </span>
                    <span className="font-display font-bold text-[#111827] tabular-nums">
                      ${monthlyOutflowM}M / mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={50}
                    value={monthlyOutflowM}
                    onChange={(e) => setMonthlyOutflowM(Number(e.target.value))}
                    className="w-full accent-[#0D6E52]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#374151]">
                      Projected Active Institutional Vaults
                    </span>
                    <span className="font-display font-bold text-[#111827] tabular-nums">
                      {activeVaults} vaults
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={200}
                    step={5}
                    value={activeVaults}
                    onChange={(e) => setActiveVaults(Number(e.target.value))}
                    className="w-full accent-[#0D6E52]"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">Single Client Monthly Cost</div>
                <div className="font-display text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                  ${economics.singleClientMonthly.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#0D6E52] mt-1">
                  $599 SaaS + ${economics.monthlyGuardFeePerVault.toLocaleString()} (1 bps cap)
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0]">
                <div className="text-[11px] text-[#0D6E52] font-medium">Modeled Protocol ARR</div>
                <div className="font-display text-2xl font-bold text-[#0D6E52] mt-1 tabular-nums">
                  ${economics.totalProjectedArr.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#047857] mt-1">
                  At {activeVaults} active institutional desks
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">SaaS + Guard MRR</div>
                <div className="font-display text-lg font-bold text-[#111827] mt-1 tabular-nums">
                  ${(economics.protocolSaasMrr + economics.protocolGuardMrr).toLocaleString()}/mo
                </div>
                <div className="text-[11px] text-[#6B7280] mt-0.5">Recurring custody revenue</div>
              </div>

              <div className="p-4 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                <div className="text-[11px] text-[#6B7280]">FabX Chip Royalty MRR</div>
                <div className="font-display text-lg font-bold text-[#111827] mt-1 tabular-nums">
                  ${economics.fabxRoyaltyMrr.toLocaleString()}/mo
                </div>
                <div className="text-[11px] text-[#6B7280] mt-0.5">10% take on policy bindings</div>
              </div>
            </div>

            {/* Interactive 12-Month Modeled Revenue Trajectory & Stream Breakdown Chart */}
            <div className="lg:col-span-12 pt-6 border-t border-[#EAECEF]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <div className="text-xs font-semibold text-[#111827]">
                    12-Month Modeled Revenue Trajectory &amp; Stream Breakdown
                  </div>
                  <div className="text-[11px] text-[#6B7280]">
                    Hover any bar to inspect monthly SaaS Custody, 1 bps Settlement Guard, and FabX Royalty mix
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#4B5563]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#111827]" /> SaaS Custody
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#0D6E52]" /> 1 bps Guard
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#34D399]" /> FabX Royalties
                  </span>
                </div>
              </div>

              <div className="relative rounded-xl bg-[#FAFBFD] border border-[#EAECEF] p-4 sm:p-5">
                {(() => {
                  const maxTotal = Math.max(
                    1,
                    ...economics.trajectory.map((m) => m.total)
                  );
                  const activeItem =
                    hoveredMonth !== null ? economics.trajectory[hoveredMonth] : null;
                  return (
                    <>
                      <div className="grid grid-cols-12 gap-2 sm:gap-3 items-end h-44 pt-4">
                        {economics.trajectory.map((m, idx) => {
                          const totalH = Math.max(8, Math.round((m.total / maxTotal) * 100));
                          const saasPct = (m.saas / Math.max(1, m.total)) * 100;
                          const guardPct = (m.guard / Math.max(1, m.total)) * 100;
                          const royaltyPct = (m.royalty / Math.max(1, m.total)) * 100;
                          const isHovered = hoveredMonth === idx;
                          return (
                            <div
                              key={m.label}
                              onMouseEnter={() => setHoveredMonth(idx)}
                              onMouseLeave={() => setHoveredMonth(null)}
                              className="h-full flex flex-col justify-end items-center gap-1.5 group cursor-pointer"
                            >
                              <div
                                className={`w-full max-w-[36px] rounded-t-md overflow-hidden flex flex-col-reverse transition-all duration-150 ${
                                  isHovered
                                    ? 'ring-2 ring-[#0D6E52] ring-offset-2 scale-[1.03]'
                                    : hoveredMonth !== null
                                    ? 'opacity-55'
                                    : ''
                                }`}
                                style={{ height: `${totalH}%` }}
                              >
                                <div
                                  style={{ height: `${saasPct}%` }}
                                  className="w-full bg-[#111827]"
                                />
                                <div
                                  style={{ height: `${guardPct}%` }}
                                  className="w-full bg-[#0D6E52]"
                                />
                                <div
                                  style={{ height: `${royaltyPct}%` }}
                                  className="w-full bg-[#34D399]"
                                />
                              </div>
                              <span
                                className={`text-[10.5px] font-medium tabular-nums ${
                                  isHovered ? 'text-[#0D6E52] font-bold' : 'text-[#6B7280]'
                                }`}
                              >
                                {m.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Interactive Hover Tooltip Strip */}
                      <div className="mt-4 pt-3 border-t border-[#EAECEF] flex flex-wrap items-center justify-between gap-3 text-xs">
                        {activeItem ? (
                          <>
                            <span className="font-semibold text-[#111827]">
                              {activeItem.label} Modeled MRR Breakdown:
                            </span>
                            <div className="flex flex-wrap items-center gap-4 tabular-nums">
                              <span className="text-[#374151]">
                                SaaS: <strong className="text-[#111827]">${activeItem.saas.toLocaleString()}</strong>
                              </span>
                              <span className="text-[#374151]">
                                1 bps Guard: <strong className="text-[#0D6E52]">${activeItem.guard.toLocaleString()}</strong>
                              </span>
                              <span className="text-[#374151]">
                                FabX Royalties: <strong className="text-[#047857]">${activeItem.royalty.toLocaleString()}</strong>
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] font-display font-bold text-[#0D6E52]">
                                Total: ${activeItem.total.toLocaleString()}/mo
                              </span>
                            </div>
                          </>
                        ) : (
                          <span className="text-[#6B7280]">
                            Move your cursor over any month (M1–M12) to inspect the exact revenue stream composition for {activeVaults} vaults at ${monthlyOutflowM}M/mo guarded outflow.
                          </span>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
