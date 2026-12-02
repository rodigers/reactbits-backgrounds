'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { evaluateCompositeBIOS, packCompositeState } from '@circuits/index';
import { BIOS, SCENARIOS } from './bios';
import { HeroBackground, type HeroBgStyle } from './HeroShaders';

const BG_OPTIONS: Array<{ id: HeroBgStyle; label: string }> = [
  { id: 'ascii', label: 'Gradient ASCII' },
  { id: 'waves', label: 'Gradient Waves' },
  { id: 'grainient', label: 'Grainient' },
  { id: 'blinds', label: 'Gradient Blinds' },
  { id: 'rays', label: 'Light Rays' },
];

export function Hero() {
  // Default to scenario index 1 ("Proxy upgrade via DELEGATECALL") so visitors first see an attack blocked.
  const [selectedId, setSelectedId] = useState<string>(SCENARIOS[1].id);
  const [bgStyle, setBgStyle] = useState<HeroBgStyle>('ascii');

  const sc = useMemo(
    () => SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[1],
    [selectedId]
  );

  const res = useMemo(
    () => evaluateCompositeBIOS(BIOS, packCompositeState(sc.spent, sc.frozen), sc.params),
    [sc]
  );

  const reasons = useMemo(() => {
    const out: string[] = [];
    if (res.errDelegateCallBlocked) out.push('DELEGATECALL blocked');
    if (res.errCapOrWhitelistViolation) out.push('cap or whitelist breach');
    if (res.errQuorumNotMet) out.push('quorum missing');
    if (res.errVaultFrozen) out.push('vault frozen');
    return out;
  }, [res]);

  return (
    <section
      data-theme="dark"
      className="theme-scope relative min-h-[100dvh] overflow-hidden flex flex-col justify-end"
    >
      {/* Full-bleed ReactBits WebGL background */}
      <div className="absolute inset-0">
        <HeroBackground style={bgStyle} />
      </div>

      {/* Bottom content layer */}
      <div className="relative z-10 w-full max-w-[1240px] mx-auto px-5 sm:px-8 pt-[36vh] md:pt-[44vh] pb-12 md:pb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 lg:gap-12">
          {/* Headline block */}
          <div className="min-w-0 flex-1">
            <h1 className="font-display font-extrabold text-[clamp(3rem,7.4vw,7.4rem)] tracking-[-0.045em] leading-[0.92] text-[var(--ink)]">
              Tape out
              <br />
              your <span className="hl">treasury.</span>
            </h1>

            <p className="mt-6 text-[18px] leading-[1.55] text-[var(--ink-secondary)] max-w-[34rem]">
              SiliconSafe freezes your spending rules into an on-chain logic circuit.
              Hijacked pages and stolen keys still can&apos;t move funds outside them.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/deploy"
                className="btn-signal h-[52px] px-6 rounded-[8px] text-[16px] font-semibold inline-flex items-center gap-2 shrink-0"
              >
                Deploy a vault
                <ArrowUpRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>

              {/* ReactBits Background Studio style switcher */}
              <div
                role="radiogroup"
                aria-label="ReactBits hero background"
                className="inline-flex flex-wrap border border-[var(--border-strong)] bg-[rgba(7,9,13,0.78)] backdrop-blur-md p-0.5 rounded-[8px]"
              >
                {BG_OPTIONS.map((opt) => {
                  const active = opt.id === bgStyle;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setBgStyle(opt.id)}
                      className={`h-9 px-3 rounded-[6px] text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--signal)] text-[var(--signal-ink)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Scenario panel */}
          <div className="w-full lg:w-[380px] shrink-0">
            <div aria-live="polite" className="pb-4 border-b border-[var(--border-strong)]">
              <p className="font-display font-bold text-[28px] leading-[1.1] tracking-[-0.03em]">
                {res.allowExec ? (
                  <span className="text-[var(--signal)]">Released.</span>
                ) : (
                  <span className="text-[var(--danger)]">Reverted.</span>
                )}
              </p>
              <p className="mt-1.5 text-[15px] leading-[1.5] text-[var(--ink-secondary)]">
                {res.allowExec
                  ? '3 of 5 signed, inside the cap.'
                  : `${reasons.join(' and ')}.`}
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Transaction scenario"
              className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]"
            >
              {SCENARIOS.map((item) => {
                const active = item.id === sc.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full min-h-[44px] py-2.5 flex items-center gap-3 text-left text-[15px] leading-[1.4] cursor-pointer transition-colors ${
                      active
                        ? 'text-[var(--ink)] font-medium'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-[10px] h-[10px] shrink-0 block transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--signal)' : 'transparent',
                        border: active ? '1px solid var(--signal)' : '1px solid var(--border-strong)',
                      }}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 text-[13px] leading-[1.45] text-[var(--ink-muted)]">
              {sc.note}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
