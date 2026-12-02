'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { SiliconSafeBrand } from '@/components/MarketingNavbar';
import { XLAYER_CONTRACTS, XLAYER_EXPLORER } from '@/lib/xlayer';

const DEWEB_SHA256 = '0x7c9e52ffa1824916c96c8408888b7df8714e9b5c21f348a7b47b3b7e090de0ec';

function shortHex(hex: string, head = 8, tail = 6): string {
  return `${hex.slice(0, head)}...${hex.slice(-tail)}`;
}

const ONCHAIN_LINKS = [
  { label: 'SiliconSafeFactory', address: XLAYER_CONTRACTS.siliconSafeFactory },
  { label: 'Genesis vault', address: XLAYER_CONTRACTS.genesisVault },
  { label: 'SiteRegistry', address: XLAYER_CONTRACTS.siteRegistry },
  { label: 'DeWebHub', address: XLAYER_CONTRACTS.deWebHub },
];

export function Closing() {
  const [copiedKey, setCopiedKey] = useState<'bios' | 'deweb' | null>(null);

  const copyHash = (key: 'bios' | 'deweb', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Full-bleed lime closing CTA block */}
      <section
        className="relative overflow-hidden py-24 md:py-36"
        style={{ background: 'var(--signal)', color: '#0a0d14' }}
      >
        {/* Oversized NAND die mark cropped off the right edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          fill="none"
          className="pointer-events-none select-none absolute -right-24 top-1/2 -translate-y-1/2 w-[380px] h-[380px] md:w-[560px] md:h-[560px]"
          style={{ color: 'rgba(10, 13, 20, 0.08)' }}
        >
          <path
            d="M9 3.5H27.5V28.5H4.5V8L9 3.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M10.5 11H16a5 5 0 0 1 0 10H10.5V11Z" fill="currentColor" />
          <path d="M4.5 13.5H10.5M4.5 18.5H10.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="23" cy="16" r="2.4" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 max-w-[1240px] mx-auto px-5 sm:px-8">
          <h2 className="font-display font-extrabold text-[clamp(3.5rem,11vw,11rem)] tracking-[-0.05em] leading-[0.88] max-w-[12ch]">
            Tape out your treasury.
          </h2>

          <div className="mt-10">
            <Link
              href="/deploy?plan=growth&billing=annual"
              className="h-[54px] px-7 rounded-[8px] text-[16px] font-semibold inline-flex items-center gap-2 transition-opacity hover:opacity-90"
              style={{ background: '#0a0d14', color: '#f6f7f9' }}
            >
              Deploy a vault
              <ArrowUpRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-5 text-[15px] leading-[1.5] max-w-[52ch]" style={{ color: '#0a0d14' }}>
            Connect a wallet to deploy live on X Layer, or switch the app to Gasless Sandbox to
            try every flow without gas.
          </p>
        </div>
      </section>

      {/* Architectural dark stage footer */}
      <footer
        data-theme="dark"
        className="theme-scope relative overflow-hidden border-t border-[var(--border-subtle)] pt-16 md:pt-20 pb-0"
      >
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          {/* Top bar: Brand + live hardware pin-out strip + back to top */}
          <div className="pb-12 border-b border-[var(--border-strong)] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="flex items-center justify-between gap-6">
              <Link href="/" aria-label="SiliconSafe home" className="shrink-0">
                <SiliconSafeBrand />
              </Link>
              <button
                type="button"
                onClick={scrollToTop}
                className="lg:hidden h-10 px-3.5 border border-[var(--border-strong)] text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--ink-muted)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                Top
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-0 lg:divide-x lg:divide-[var(--border-subtle)]">
              <div className="lg:pr-8">
                <p className="text-[13px] text-[var(--ink-muted)]">Settlement chain</p>
                <p className="mt-1 text-[15px] font-medium text-[var(--ink)] num">
                  OKX X Layer (ID 196)
                </p>
              </div>

              <div className="lg:px-8">
                <p className="text-[13px] text-[var(--ink-muted)]">Pinned policy netlist</p>
                <button
                  type="button"
                  onClick={() => copyHash('bios', XLAYER_CONTRACTS.biosKeccak256)}
                  title={XLAYER_CONTRACTS.biosKeccak256}
                  className="mt-1 inline-flex items-center gap-2 font-mono text-[13px] text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                >
                  <span>{shortHex(XLAYER_CONTRACTS.biosKeccak256)}</span>
                  {copiedKey === 'bios' ? (
                    <Check className="w-3.5 h-3.5 text-[var(--signal)]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="lg:pl-8 flex items-center justify-between gap-6">
                <div>
                  <p className="text-[13px] text-[var(--ink-muted)]">DeWEB shell SHA-256</p>
                  <button
                    type="button"
                    onClick={() => copyHash('deweb', DEWEB_SHA256)}
                    title={DEWEB_SHA256}
                    className="mt-1 inline-flex items-center gap-2 font-mono text-[13px] text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                  >
                    <span>{shortHex(DEWEB_SHA256)}</span>
                    {copiedKey === 'deweb' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--signal)]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={scrollToTop}
                  aria-label="Back to top"
                  className="hidden lg:inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--signal)] cursor-pointer transition-colors"
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Main editorial grid with hairline dividers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 border-b border-[var(--border-subtle)]">
            {/* Statement + die readout */}
            <div className="sm:col-span-2 lg:col-span-4 py-10 lg:py-12 lg:pr-10 lg:border-r lg:border-[var(--border-subtle)] flex flex-col justify-between gap-8">
              <div>
                <p className="text-[18px] leading-[1.5] text-[var(--ink)] max-w-[34ch]">
                  Treasury custody enforced by a 392-gate logic circuit on OKX X Layer, powered
                  by TapeOut.
                </p>
                <p className="mt-3 text-[15px] leading-[1.5] text-[var(--ink-muted)] max-w-[34ch]">
                  Every rule is compiled once, hashed into the vault, and reproducible in any
                  browser.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-[15px]">
                <Link
                  href="/deploy"
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--signal)] hover:underline"
                >
                  Deploy a vault
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/audit"
                  className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
                >
                  Run live audit
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Product */}
            <div className="py-8 lg:py-12 lg:px-8 border-t sm:border-t-0 lg:col-span-2 lg:border-r lg:border-[var(--border-subtle)]">
              <h3 className="text-[13px] font-medium text-[var(--ink-muted)]">Product</h3>
              <ul className="mt-4 space-y-3 text-[15px]">
                {[
                  ['/deploy', 'Deploy a vault'],
                  ['/vault', 'Vault'],
                  ['/circuits', 'Policy circuits'],
                  ['/tapesend', 'TapeSend'],
                  ['/deweb', 'DeWEB mirror'],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="group inline-flex items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
                    >
                      <span>{label}</span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[opacity,transform]"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Verify */}
            <div className="py-8 lg:py-12 lg:px-8 border-t sm:border-t-0 lg:col-span-2 lg:border-r lg:border-[var(--border-subtle)]">
              <h3 className="text-[13px] font-medium text-[var(--ink-muted)]">Verify</h3>
              <ul className="mt-4 space-y-3 text-[15px]">
                <li>
                  <Link
                    href="/audit"
                    className="group inline-flex items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
                  >
                    <span>Audit console</span>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[opacity,transform]"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
                {[
                  ['/api/openapi.json', 'OpenAPI 3.1'],
                  ['/api/judge/manifest', 'Manifest'],
                  ['/llms.txt', 'llms.txt'],
                  ['https://github.com/hosein-ul/siliconsafe', 'GitHub'],
                ].map(([href, label]) => (
                  <li key={href}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
                    >
                      <span>{label}</span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[opacity,transform]"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* On-chain addresses */}
            <div className="sm:col-span-2 lg:col-span-4 py-8 lg:py-12 lg:pl-8 border-t lg:border-t-0 border-[var(--border-subtle)]">
              <h3 className="text-[13px] font-medium text-[var(--ink-muted)]">
                On-chain contracts (OKLink)
              </h3>
              <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                {ONCHAIN_LINKS.map((item) => (
                  <li key={item.label}>
                    <a
                      href={`${XLAYER_EXPLORER}/address/${item.address}`}
                      target="_blank"
                      rel="noreferrer"
                      title={item.address}
                      className="group py-2.5 flex items-center justify-between gap-4 text-[15px]"
                    >
                      <span className="text-[var(--ink-secondary)] group-hover:text-[var(--ink)] transition-colors">
                        {item.label}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-[var(--ink-muted)] group-hover:text-[var(--accent)] transition-colors">
                        {shortHex(item.address, 6, 4)}
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Legal & status row */}
          <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] leading-[1.5] text-[var(--ink-muted)]">
            <p>
              Built for the X Layer TapeOut Accelerate hackathon. Contracts are deployed on X
              Layer mainnet; see the README for the honest deployment status.
            </p>
            <p className="shrink-0 font-mono text-[13px] text-[var(--ink-muted)]">
              TAP-02 · CompositeTreasuryBIOS
            </p>
          </div>
        </div>

        {/* Monumental architectural baseline wordmark */}
        <div
          aria-hidden="true"
          className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-2 overflow-hidden select-none"
        >
          <p className="font-display font-extrabold text-[clamp(3.6rem,15.5vw,13.2rem)] tracking-[-0.055em] leading-[0.78] text-[rgba(237,239,243,0.065)] whitespace-nowrap -mb-[0.12em]">
            SiliconSafe<span className="text-[rgba(198,242,78,0.6)]">.</span>
          </p>
        </div>
      </footer>
    </>
  );
}
