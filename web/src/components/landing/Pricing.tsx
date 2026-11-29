'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { StatusSquare } from './Matrix';

type Billing = 'annual' | 'monthly';

interface Plan {
  id: 'starter' | 'growth' | 'institutional';
  name: string;
  monthly: number;
  annual: number;
  listPrice: number;
  description: string;
  cta: string;
  featured?: boolean;
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter DAO',
    monthly: 49,
    annual: 39,
    listPrice: 79,
    description: 'For early DAOs and protocol teams securing multisig operations on X Layer.',
    cta: 'Start Starter',
  },
  {
    id: 'growth',
    name: 'Growth Treasury',
    monthly: 149,
    annual: 119,
    listPrice: 199,
    description: 'For growing reserves and funds that need custom spending policies.',
    cta: 'Start Growth',
    featured: true,
  },
  {
    id: 'institutional',
    name: 'Institutional Desk',
    monthly: 399,
    annual: 319,
    listPrice: 599,
    description: 'For exchanges and OTC custodians that need bespoke audited circuits.',
    cta: 'Start Institutional',
  },
];

type CellVal = boolean | string;

interface SpecRow {
  label: string;
  starter: CellVal;
  growth: CellVal;
  institutional: CellVal;
}

const SPEC_ROWS: SpecRow[] = [
  { label: 'Vaults', starter: '2', growth: 'Unlimited', institutional: 'Unlimited' },
  { label: 'Standard policy circuit', starter: true, growth: true, institutional: true },
  { label: 'Calldata firewall', starter: true, growth: true, institutional: true },
  {
    label: 'DeWEB integrity mirror',
    starter: 'Shared',
    growth: 'Dedicated container',
    institutional: 'Dedicated container',
  },
  { label: 'TapeSend encrypted coordination', starter: false, growth: true, institutional: true },
  { label: 'Custom policy circuit studio', starter: false, growth: true, institutional: true },
  { label: 'Bespoke circuit audit', starter: false, growth: false, institutional: true },
  { label: 'RPC failover and incident SLA', starter: false, growth: false, institutional: true },
  { label: 'Counterparty compliance exports', starter: false, growth: false, institutional: true },
];

function PlanCell({ val, featured }: { val: CellVal; featured?: boolean }) {
  if (typeof val === 'string') {
    return (
      <span className={`text-[15px] ${featured ? 'text-[var(--ink)] font-medium' : 'text-[var(--ink-secondary)]'}`}>
        {val}
      </span>
    );
  }
  if (val) {
    return (
      <span className="inline-flex items-center gap-2 text-[15px] text-[var(--ink)]">
        <StatusSquare kind={featured ? 'full-primary' : 'full'} />
        <span className="sr-only">Included</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-[15px] text-[var(--ink-muted)]">
      <StatusSquare kind="none" />
      <span className="sr-only">Not included</span>
    </span>
  );
}

export function Pricing() {
  const [billing, setBilling] = useState<Billing>('annual');

  const mobileOrder = [PLANS[1], PLANS[0], PLANS[2]];

  return (
    <section
      id="pricing"
      className="scroll-mt-20 py-24 md:py-36 bg-[var(--bg)] text-[var(--ink)] border-t border-[var(--border-subtle)]"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-[46rem]">
            <h2 className="font-display font-bold text-[clamp(2.4rem,5.2vw,4.75rem)] tracking-[-0.04em] leading-[0.98] [text-wrap:balance]">
              Priced like software, secured like hardware.
            </h2>
            <p className="mt-5 text-[18px] leading-[1.55] text-[var(--ink-secondary)] max-w-[54ch]">
              Launch pricing on every tier. Annual billing saves another 20%.
            </p>
          </div>

          {/* Connected segmented billing toggle */}
          <div
            role="radiogroup"
            aria-label="Billing interval"
            className="inline-flex shrink-0 border border-[var(--border-strong)] bg-[var(--surface-inset)] p-1 self-start lg:self-end"
          >
            <button
              type="button"
              role="radio"
              aria-checked={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
              className={`h-10 px-4 text-[15px] font-medium cursor-pointer transition-colors ${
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
              className={`h-10 px-4 text-[15px] font-medium cursor-pointer transition-colors ${
                billing === 'annual'
                  ? 'bg-[var(--ink)] text-[var(--bg)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              Annual, save 20%
            </button>
          </div>
        </div>

        {/* Desktop spec-sheet table */}
        <div className="hidden md:block mt-14">
          <table className="w-full border-collapse text-left table-fixed">
            <thead>
              <tr className="border-b border-[var(--border-strong)] align-top">
                <th scope="col" className="w-[28%] pb-8 pr-6 text-[13px] font-medium text-[var(--ink-muted)] align-bottom">
                  Included in each tier
                </th>
                {PLANS.map((plan) => {
                  const price = billing === 'annual' ? plan.annual : plan.monthly;
                  return (
                    <th
                      key={plan.id}
                      scope="col"
                      className={`w-[24%] px-6 pt-6 pb-8 font-normal ${
                        plan.featured
                          ? 'bg-[var(--surface)] border-t-4 border-t-[var(--signal)]'
                          : 'border-t border-t-[var(--border-subtle)]'
                      }`}
                    >
                      <h3 className="font-display font-bold text-[22px] tracking-[-0.03em] text-[var(--ink)]">
                        {plan.name}
                      </h3>

                      <div className="mt-4 flex items-baseline gap-2.5 flex-wrap">
                        <span className="font-display font-bold text-[56px] leading-none tracking-[-0.04em] text-[var(--ink)] num">
                          ${price}
                        </span>
                        <span className="text-[18px] line-through text-[var(--ink-muted)] num">
                          ${plan.listPrice}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[15px] text-[var(--ink-muted)]">a month</p>

                      <p className="mt-4 text-[15px] leading-[1.5] text-[var(--ink-secondary)]">
                        {plan.description}
                      </p>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-strong)]">
              {SPEC_ROWS.map((row) => (
                <tr key={row.label}>
                  <th
                    scope="row"
                    className="py-4 pr-6 text-[15px] font-normal text-[var(--ink-secondary)]"
                  >
                    {row.label}
                  </th>
                  <td className="py-4 px-6">
                    <PlanCell val={row.starter} />
                  </td>
                  <td className="py-4 px-6 bg-[var(--surface)]">
                    <PlanCell val={row.growth} featured />
                  </td>
                  <td className="py-4 px-6">
                    <PlanCell val={row.institutional} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="pt-6 pr-6" />
                {PLANS.map((plan) => (
                  <td
                    key={plan.id}
                    className={`pt-6 pb-7 px-6 ${plan.featured ? 'bg-[var(--surface)]' : ''}`}
                  >
                    <Link
                      href={`/deploy?plan=${plan.id}&billing=${billing}`}
                      className={
                        plan.featured
                          ? 'btn-primary w-full h-12 rounded-[8px] text-[15px] font-semibold inline-flex items-center justify-center'
                          : 'btn-secondary w-full h-12 rounded-[8px] text-[15px] font-semibold inline-flex items-center justify-center'
                      }
                    >
                      {plan.cta}
                    </Link>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Mobile stacked plans (featured first) */}
        <div className="md:hidden mt-10 space-y-8">
          {mobileOrder.map((plan) => {
            const price = billing === 'annual' ? plan.annual : plan.monthly;
            return (
              <div
                key={plan.id}
                className={`p-6 border ${
                  plan.featured
                    ? 'bg-[var(--surface)] border-[var(--border-strong)] border-t-4 border-t-[var(--signal)]'
                    : 'border-[var(--border-subtle)]'
                }`}
              >
                <h3 className="font-display font-bold text-[22px] tracking-[-0.03em] text-[var(--ink)]">
                  {plan.name}
                </h3>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="font-display font-bold text-[48px] leading-none tracking-[-0.04em] text-[var(--ink)] num">
                    ${price}
                  </span>
                  <span className="text-[18px] line-through text-[var(--ink-muted)] num">
                    ${plan.listPrice}
                  </span>
                  <span className="text-[15px] text-[var(--ink-muted)]">a month</span>
                </div>
                <p className="mt-3 text-[15px] leading-[1.5] text-[var(--ink-secondary)]">
                  {plan.description}
                </p>

                <dl className="mt-5 border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                  {SPEC_ROWS.map((row) => {
                    const val = row[plan.id];
                    return (
                      <div
                        key={row.label}
                        className="py-3 flex items-center justify-between gap-4 text-[15px]"
                      >
                        <dt className="text-[var(--ink-secondary)]">{row.label}</dt>
                        <dd className="shrink-0">
                          <PlanCell val={val} featured={plan.featured} />
                        </dd>
                      </div>
                    );
                  })}
                </dl>

                <div className="mt-6">
                  <Link
                    href={`/deploy?plan=${plan.id}&billing=${billing}`}
                    className={
                      plan.featured
                        ? 'btn-primary w-full h-12 rounded-[8px] text-[15px] font-semibold inline-flex items-center justify-center'
                        : 'btn-secondary w-full h-12 rounded-[8px] text-[15px] font-semibold inline-flex items-center justify-center'
                    }
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
