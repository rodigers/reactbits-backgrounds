'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Building2,
  Check,
  Cpu,
  FileCheck2,
  Layers,
  Lock,
  Minus,
  Radio,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Vault,
  Zap,
  type LucideIcon,
} from 'lucide-react';

type Billing = 'annual' | 'monthly';
type PricingVariant = 'tiers' | 'split' | 'matrix';

interface PlanFeature {
  icon: LucideIcon;
  label: string;
}

interface Plan {
  id: 'starter' | 'growth' | 'institutional';
  name: string;
  tagline: string;
  icon: LucideIcon;
  monthly: number;
  annual: number;
  listPrice: number;
  description: string;
  cta: string;
  featured?: boolean;
  highlights: PlanFeature[];
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter DAO',
    tagline: 'Core silicon custody',
    icon: Vault,
    monthly: 49,
    annual: 39,
    listPrice: 79,
    description: 'For early DAOs and protocol teams securing multisig operations on X Layer.',
    cta: 'Start Starter',
    highlights: [
      { icon: Layers, label: 'Up to 2 on-chain vaults' },
      { icon: Cpu, label: 'Standard 392-gate policy circuit' },
      { icon: ShieldCheck, label: 'Real-time calldata firewall' },
      { icon: Server, label: 'Shared DeWEB integrity mirror' },
    ],
  },
  {
    id: 'growth',
    name: 'Growth Treasury',
    tagline: 'Most popular',
    icon: Sparkles,
    monthly: 149,
    annual: 119,
    listPrice: 199,
    description: 'For growing reserves and funds that need custom spending policies.',
    cta: 'Start Growth',
    featured: true,
    highlights: [
      { icon: Layers, label: 'Unlimited on-chain vaults' },
      { icon: Cpu, label: 'Standard + custom policy circuits' },
      { icon: ShieldCheck, label: 'Real-time calldata firewall' },
      { icon: Server, label: 'Dedicated DeWEB container' },
      { icon: Radio, label: 'TapeSend X25519 E2E coordination' },
      { icon: Sliders, label: 'Custom policy circuit studio' },
    ],
  },
  {
    id: 'institutional',
    name: 'Institutional Desk',
    tagline: 'Exchanges & OTC',
    icon: Building2,
    monthly: 399,
    annual: 319,
    listPrice: 599,
    description: 'For exchanges and OTC custodians that need bespoke audited circuits.',
    cta: 'Start Institutional',
    highlights: [
      { icon: Layers, label: 'Unlimited vaults & dedicated container' },
      { icon: Radio, label: 'TapeSend E2E + custom circuit studio' },
      { icon: FileCheck2, label: 'Bespoke circuit audit & sign-off' },
      { icon: Activity, label: 'RPC failover & incident SLA' },
      { icon: Lock, label: 'Counterparty compliance exports' },
    ],
  },
];

type CellVal = boolean | string;

interface MatrixRow {
  icon: LucideIcon;
  label: string;
  starter: CellVal;
  growth: CellVal;
  institutional: CellVal;
}

const MATRIX_ROWS: MatrixRow[] = [
  { icon: Layers, label: 'Vaults', starter: '2 vaults', growth: 'Unlimited', institutional: 'Unlimited' },
  { icon: Cpu, label: 'Standard policy circuit', starter: true, growth: true, institutional: true },
  { icon: ShieldCheck, label: 'Calldata firewall', starter: true, growth: true, institutional: true },
  {
    icon: Server,
    label: 'DeWEB integrity mirror',
    starter: 'Shared',
    growth: 'Dedicated',
    institutional: 'Dedicated',
  },
  { icon: Radio, label: 'TapeSend encrypted coordination', starter: false, growth: true, institutional: true },
  { icon: Sliders, label: 'Custom policy circuit studio', starter: false, growth: true, institutional: true },
  { icon: FileCheck2, label: 'Bespoke circuit audit', starter: false, growth: false, institutional: true },
  { icon: Activity, label: 'RPC failover and incident SLA', starter: false, growth: false, institutional: true },
  { icon: Lock, label: 'Counterparty compliance exports', starter: false, growth: false, institutional: true },
];

const VARIANT_OPTIONS: Array<{ id: PricingVariant; label: string }> = [
  { id: 'tiers', label: '1. Elevated tiers' },
  { id: 'split', label: '2. Split enterprise' },
  { id: 'matrix', label: '3. Feature matrix' },
];

function MatrixCell({ val, featured }: { val: CellVal; featured?: boolean }) {
  if (typeof val === 'string') {
    return (
      <span
        className={`text-[14px] font-medium ${
          featured ? 'text-[var(--ink)]' : 'text-[var(--ink-secondary)]'
        }`}
      >
        {val}
      </span>
    );
  }
  if (val) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-full"
        style={
          featured
            ? { background: 'var(--signal)', color: '#0a0d14' }
            : { background: 'var(--surface-inset)', color: 'var(--ink)' }
        }
      >
        <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
        <span className="sr-only">Included</span>
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center text-[var(--ink-muted)] opacity-50">
      <Minus className="w-4 h-4" aria-hidden="true" />
      <span className="sr-only">Not included</span>
    </span>
  );
}

export function Pricing() {
  const [billing, setBilling] = useState<Billing>('annual');
  const [variant, setVariant] = useState<PricingVariant>('tiers');

  const getPrice = (p: Plan) => (billing === 'annual' ? p.annual : p.monthly);

  return (
    <section
      id="pricing"
      className="scroll-mt-20 py-24 md:py-36 bg-[var(--bg)] text-[var(--ink)] border-t border-[var(--border-subtle)]"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
        {/* Section header + controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-[44rem]">
            <h2 className="font-display font-bold text-[clamp(2.4rem,5.2vw,4.75rem)] tracking-[-0.04em] leading-[0.98] [text-wrap:balance]">
              Priced like software, secured like hardware.
            </h2>
            <p className="mt-5 text-[18px] leading-[1.55] text-[var(--ink-secondary)] max-w-[54ch]">
              Launch pricing on every tier. Annual billing saves another 20%.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-end shrink-0">
            {/* Layout variant switcher so user can compare designs */}
            <div
              role="radiogroup"
              aria-label="Pricing layout style"
              className="inline-flex shrink-0 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-inset)] p-1"
            >
              {VARIANT_OPTIONS.map((opt) => {
                const active = opt.id === variant;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setVariant(opt.id)}
                    className={`h-9 px-3 rounded-[7px] text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Billing interval toggle */}
            <div
              role="radiogroup"
              aria-label="Billing interval"
              className="inline-flex shrink-0 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-inset)] p-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={billing === 'monthly'}
                onClick={() => setBilling('monthly')}
                className={`h-9 px-3.5 rounded-[7px] text-[14px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  billing === 'monthly'
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={billing === 'annual'}
                onClick={() => setBilling('annual')}
                className={`h-9 px-3.5 rounded-[7px] text-[14px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  billing === 'annual'
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                Annual · -20%
              </button>
            </div>
          </div>
        </div>

        {/* ────────────────────────────────────────────────────────────────── */}
        {/* VARIANT 1: ELEVATED 3-COLUMN TIERS (Obsidian center spotlight)    */}
        {/* ────────────────────────────────────────────────────────────────── */}
        {variant === 'tiers' && (
          <div className="mt-14">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PLANS.map((plan) => {
                const Icon = plan.icon;
                const price = getPrice(plan);
                const isFeatured = Boolean(plan.featured);

                return (
                  <div
                    key={plan.id}
                    className={`relative rounded-[16px] p-7 sm:p-8 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 ${
                      isFeatured
                        ? 'bg-[#0a0d14] text-[#edeff3] border border-white/[0.14] shadow-[0_28px_60px_-24px_rgba(10,13,20,0.65)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {/* Top lime radial glow on featured obsidian card */}
                    {isFeatured && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-40 rounded-t-[16px]"
                        style={{
                          background:
                            'radial-gradient(80% 70% at 50% 0%, rgba(198,242,78,0.18) 0%, rgba(10,13,20,0) 100%)',
                        }}
                      />
                    )}

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-2.5">
                          <span
                            className={`h-10 w-10 rounded-[10px] inline-flex items-center justify-center border ${
                              isFeatured
                                ? 'bg-[rgba(198,242,78,0.12)] border-[rgba(198,242,78,0.3)] text-[#c6f24e]'
                                : 'bg-[var(--surface-inset)] border-[var(--border-subtle)] text-[var(--ink)]'
                            }`}
                          >
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="font-display font-bold text-[20px] tracking-[-0.03em] leading-tight">
                              {plan.name}
                            </h3>
                            <p
                              className={`text-[13px] ${
                                isFeatured ? 'text-[#8993a5]' : 'text-[var(--ink-muted)]'
                              }`}
                            >
                              {plan.tagline}
                            </p>
                          </div>
                        </div>

                        {isFeatured && (
                          <span
                            className="rounded-full px-3 py-1 text-[12px] font-semibold"
                            style={{ background: '#c6f24e', color: '#0a0d14' }}
                          >
                            Recommended
                          </span>
                        )}
                      </div>

                      <div className="mt-7 flex items-baseline gap-2.5">
                        <span className="font-display font-bold text-[56px] leading-none tracking-[-0.04em] num">
                          ${price}
                        </span>
                        <span
                          className={`text-[18px] line-through num ${
                            isFeatured ? 'text-[#8993a5]' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          ${plan.listPrice}
                        </span>
                        <span
                          className={`text-[14px] ${
                            isFeatured ? 'text-[#b6bdca]' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          / mo
                        </span>
                      </div>

                      <p
                        className={`mt-4 text-[15px] leading-[1.55] ${
                          isFeatured ? 'text-[#b6bdca]' : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {plan.description}
                      </p>

                      <div
                        className={`my-7 h-px ${
                          isFeatured ? 'bg-white/[0.1]' : 'bg-[var(--border-subtle)]'
                        }`}
                      />

                      <ul className="space-y-3.5">
                        {plan.highlights.map((feat) => {
                          const FIcon = feat.icon;
                          return (
                            <li key={feat.label} className="flex items-start gap-3 text-[15px] leading-[1.45]">
                              <FIcon
                                className={`w-[18px] h-[18px] mt-[2px] shrink-0 ${
                                  isFeatured ? 'text-[#c6f24e]' : 'text-[var(--ink)]'
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={
                                  isFeatured ? 'text-[#edeff3]' : 'text-[var(--ink-secondary)]'
                                }
                              >
                                {feat.label}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="relative z-10 mt-9">
                      <Link
                        href={`/deploy?plan=${plan.id}&billing=${billing}`}
                        className={`w-full h-12 rounded-[10px] text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                          isFeatured
                            ? 'btn-signal'
                            : 'btn-secondary'
                        }`}
                      >
                        {plan.cta}
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Trust strip */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-4">
              {[
                { icon: ShieldCheck, text: '100% self-custodial on OKX X Layer' },
                { icon: Cpu, text: '392-gate TAP-02 netlist pinned on-chain' },
                { icon: Zap, text: 'Try every flow free in Gasless Sandbox' },
              ].map((item) => {
                const TIcon = item.icon;
                return (
                  <div key={item.text} className="flex items-center gap-3 text-[14px] text-[var(--ink-secondary)]">
                    <TIcon className="w-4 h-4 shrink-0 text-[var(--ink)]" aria-hidden="true" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ────────────────────────────────────────────────────────────────── */}
        {/* VARIANT 2: SPLIT ENTERPRISE (2 Core Plans + Full-Width Dark Desk) */}
        {/* ────────────────────────────────────────────────────────────────── */}
        {variant === 'split' && (
          <div className="mt-14 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {PLANS.slice(0, 2).map((plan) => {
                const Icon = plan.icon;
                const price = getPrice(plan);
                const isFeatured = Boolean(plan.featured);
                return (
                  <div
                    key={plan.id}
                    className={`rounded-[16px] p-8 flex flex-col justify-between bg-[var(--surface)] border ${
                      isFeatured
                        ? 'border-[var(--border-strong)] shadow-[var(--shadow-elevated)]'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="inline-flex items-center gap-3">
                          <span
                            className="h-11 w-11 rounded-[10px] inline-flex items-center justify-center"
                            style={
                              isFeatured
                                ? { background: 'var(--signal)', color: '#0a0d14' }
                                : { background: 'var(--surface-inset)', color: 'var(--ink)' }
                            }
                          >
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="font-display font-bold text-[22px] tracking-[-0.03em]">
                              {plan.name}
                            </h3>
                            <p className="text-[13px] text-[var(--ink-muted)]">{plan.tagline}</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="flex items-baseline justify-end gap-2">
                            <span className="font-display font-bold text-[44px] leading-none tracking-[-0.04em] num">
                              ${price}
                            </span>
                            <span className="text-[16px] line-through text-[var(--ink-muted)] num">
                              ${plan.listPrice}
                            </span>
                          </div>
                          <p className="text-[13px] text-[var(--ink-muted)]">per month</p>
                        </div>
                      </div>

                      <p className="mt-5 text-[15px] leading-[1.55] text-[var(--ink-secondary)]">
                        {plan.description}
                      </p>

                      <div className="mt-6 pt-6 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {plan.highlights.map((feat) => {
                          const FIcon = feat.icon;
                          return (
                            <div key={feat.label} className="flex items-start gap-2.5 text-[14px] leading-[1.45]">
                              <FIcon className="w-4 h-4 mt-[2px] shrink-0 text-[var(--ink)]" aria-hidden="true" />
                              <span className="text-[var(--ink-secondary)]">{feat.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-8">
                      <Link
                        href={`/deploy?plan=${plan.id}&billing=${billing}`}
                        className={`w-full h-12 rounded-[10px] text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 ${
                          isFeatured ? 'btn-primary' : 'btn-secondary'
                        }`}
                      >
                        {plan.cta}
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Full-width Obsidian Institutional Desk banner */}
            {(() => {
              const inst = PLANS[2];
              const price = getPrice(inst);
              return (
                <div className="relative overflow-hidden rounded-[16px] bg-[#0a0d14] text-[#edeff3] border border-white/[0.12] p-8 lg:p-10">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(198,242,78,0.16) 0%, rgba(10,13,20,0) 70%)',
                    }}
                  />
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-5">
                      <div className="inline-flex items-center gap-2.5">
                        <span className="h-10 w-10 rounded-[10px] bg-[rgba(198,242,78,0.12)] border border-[rgba(198,242,78,0.3)] text-[#c6f24e] inline-flex items-center justify-center">
                          <Building2 className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div>
                          <h3 className="font-display font-bold text-[24px] tracking-[-0.03em]">
                            {inst.name}
                          </h3>
                          <p className="text-[13px] text-[#8993a5]">{inst.tagline}</p>
                        </div>
                      </div>

                      <div className="mt-5 flex items-baseline gap-2.5">
                        <span className="font-display font-bold text-[52px] leading-none tracking-[-0.04em] num">
                          ${price}
                        </span>
                        <span className="text-[18px] line-through text-[#8993a5] num">
                          ${inst.listPrice}
                        </span>
                        <span className="text-[14px] text-[#b6bdca]">/ mo</span>
                      </div>

                      <p className="mt-3 text-[15px] leading-[1.55] text-[#b6bdca] max-w-[40ch]">
                        {inst.description}
                      </p>

                      <div className="mt-6">
                        <Link
                          href={`/deploy?plan=${inst.id}&billing=${billing}`}
                          className="btn-signal h-12 px-6 rounded-[10px] text-[15px] font-semibold inline-flex items-center gap-1.5"
                        >
                          {inst.cta}
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>

                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { icon: FileCheck2, title: 'Bespoke circuit audit', desc: 'Formal review of custom TAP-02 netlists before tape-out.' },
                        { icon: Activity, title: 'RPC failover & SLA', desc: 'Dedicated X Layer RPC endpoints with incident response.' },
                        { icon: Lock, title: 'Compliance exports', desc: 'Signed counterparty & epoch reports for auditors.' },
                        { icon: Server, title: 'Dedicated DeWEB', desc: 'Isolated on-chain signing shell container per desk.' },
                      ].map((feat) => {
                        const FIcon = feat.icon;
                        return (
                          <div
                            key={feat.title}
                            className="rounded-[12px] border border-white/[0.08] bg-white/[0.03] p-4"
                          >
                            <FIcon className="w-5 h-5 text-[#c6f24e]" aria-hidden="true" />
                            <p className="mt-2.5 text-[15px] font-semibold text-[#edeff3]">
                              {feat.title}
                            </p>
                            <p className="mt-1 text-[13px] leading-[1.45] text-[#8993a5]">
                              {feat.desc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ────────────────────────────────────────────────────────────────── */}
        {/* VARIANT 3: MODERN FEATURE MATRIX (Rich icons + elevated headers)  */}
        {/* ────────────────────────────────────────────────────────────────── */}
        {variant === 'matrix' && (
          <div className="mt-14 overflow-x-auto">
            <div className="min-w-[780px] rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden">
              <table className="w-full border-collapse text-left table-fixed">
                <thead>
                  <tr className="border-b border-[var(--border-strong)] align-top">
                    <th scope="col" className="w-[31%] p-6 align-bottom">
                      <p className="text-[13px] font-medium text-[var(--ink-muted)]">
                        Compare every capability
                      </p>
                      <p className="mt-1 text-[15px] font-normal text-[var(--ink-secondary)]">
                        All plans include self-custody on X Layer.
                      </p>
                    </th>
                    {PLANS.map((plan) => {
                      const Icon = plan.icon;
                      const price = getPrice(plan);
                      return (
                        <th
                          key={plan.id}
                          scope="col"
                          className={`w-[23%] p-6 font-normal ${
                            plan.featured
                              ? 'bg-[var(--bg)]/60 border-t-4 border-t-[var(--signal)]'
                              : ''
                          }`}
                        >
                          <div className="inline-flex items-center gap-2">
                            <Icon className="w-4 h-4 text-[var(--ink)]" aria-hidden="true" />
                            <h3 className="font-display font-bold text-[18px] tracking-[-0.02em] text-[var(--ink)]">
                              {plan.name}
                            </h3>
                          </div>
                          <div className="mt-3 flex items-baseline gap-2">
                            <span className="font-display font-bold text-[40px] leading-none tracking-[-0.04em] text-[var(--ink)] num">
                              ${price}
                            </span>
                            <span className="text-[15px] line-through text-[var(--ink-muted)] num">
                              ${plan.listPrice}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] text-[var(--ink-muted)]">a month</p>
                          <Link
                            href={`/deploy?plan=${plan.id}&billing=${billing}`}
                            className={`mt-5 w-full h-10 rounded-[8px] text-[14px] font-semibold inline-flex items-center justify-center gap-1 ${
                              plan.featured ? 'btn-primary' : 'btn-secondary'
                            }`}
                          >
                            {plan.cta}
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {MATRIX_ROWS.map((row) => {
                    const RIcon = row.icon;
                    return (
                      <tr key={row.label} className="hover:bg-[var(--surface-inset)]/40 transition-colors">
                        <th
                          scope="row"
                          className="py-4 px-6 text-[15px] font-normal text-[var(--ink)]"
                        >
                          <span className="inline-flex items-center gap-3">
                            <RIcon className="w-4 h-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                            <span>{row.label}</span>
                          </span>
                        </th>
                        <td className="py-4 px-6">
                          <MatrixCell val={row.starter} />
                        </td>
                        <td className="py-4 px-6 bg-[var(--bg)]/60">
                          <MatrixCell val={row.growth} featured />
                        </td>
                        <td className="py-4 px-6">
                          <MatrixCell val={row.institutional} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
