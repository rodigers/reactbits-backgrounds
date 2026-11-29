import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SiliconSafeBrand } from '@/components/MarketingNavbar';
import { XLAYER_CONTRACTS, XLAYER_EXPLORER } from '@/lib/xlayer';

const DEWEB_SHA256 = '0x7c9e52ffa1824916c96c8408888b7df8714e9b5c21f348a7b47b3b7e090de0ec';

export function Closing() {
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

      {/* Dark stage footer */}
      <footer
        data-theme="dark"
        className="theme-scope border-t border-[var(--border-subtle)] py-16 md:py-20"
      >
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
            {/* Col 1: Brand + hash */}
            <div>
              <Link href="/" aria-label="SiliconSafe home">
                <SiliconSafeBrand />
              </Link>
              <p className="mt-4 text-[15px] leading-[1.55] text-[var(--ink-secondary)]">
                Treasury custody enforced by an on-chain logic circuit on OKX X Layer, powered by
                TapeOut.
              </p>
              <p
                className="mt-4 font-mono text-[13px] text-[var(--ink-muted)]"
                title={DEWEB_SHA256}
              >
                DeWEB shell SHA-256 0x7c9e52ff...90de0ec
              </p>
            </div>

            {/* Col 2: Product */}
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--ink)]">Product</h3>
              <ul className="mt-4 space-y-2.5 text-[15px] text-[var(--ink-secondary)]">
                <li>
                  <Link href="/deploy" className="hover:text-[var(--ink)] transition-colors">
                    Deploy a vault
                  </Link>
                </li>
                <li>
                  <Link href="/vault" className="hover:text-[var(--ink)] transition-colors">
                    Vault
                  </Link>
                </li>
                <li>
                  <Link href="/circuits" className="hover:text-[var(--ink)] transition-colors">
                    Policy circuits
                  </Link>
                </li>
                <li>
                  <Link href="/tapesend" className="hover:text-[var(--ink)] transition-colors">
                    TapeSend
                  </Link>
                </li>
                <li>
                  <Link href="/deweb" className="hover:text-[var(--ink)] transition-colors">
                    DeWEB mirror
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Verify */}
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--ink)]">Verify</h3>
              <ul className="mt-4 space-y-2.5 text-[15px] text-[var(--ink-secondary)]">
                <li>
                  <Link href="/audit" className="hover:text-[var(--ink)] transition-colors">
                    Audit console
                  </Link>
                </li>
                <li>
                  <a
                    href="/api/openapi.json"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    OpenAPI 3.1
                  </a>
                </li>
                <li>
                  <a
                    href="/api/judge/manifest"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    Manifest
                  </a>
                </li>
                <li>
                  <a
                    href="/llms.txt"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    llms.txt
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/hosein-ul/siliconsafe"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    GitHub
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 4: On-chain */}
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--ink)]">
                On-chain (X Layer, chain 196)
              </h3>
              <ul className="mt-4 space-y-2.5 text-[15px] text-[var(--ink-secondary)]">
                <li>
                  <a
                    href={`${XLAYER_EXPLORER}/address/${XLAYER_CONTRACTS.siliconSafeFactory}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    SiliconSafeFactory
                  </a>
                </li>
                <li>
                  <a
                    href={`${XLAYER_EXPLORER}/address/${XLAYER_CONTRACTS.genesisVault}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    Genesis vault
                  </a>
                </li>
                <li>
                  <a
                    href={`${XLAYER_EXPLORER}/address/${XLAYER_CONTRACTS.siteRegistry}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    SiteRegistry
                  </a>
                </li>
                <li>
                  <a
                    href={`${XLAYER_EXPLORER}/address/${XLAYER_CONTRACTS.deWebHub}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    DeWebHub
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-14 pt-6 border-t border-[var(--border-subtle)] text-[13px] leading-[1.5] text-[var(--ink-muted)]">
            Built for the X Layer TapeOut Accelerate hackathon. Contracts are deployed on X Layer
            mainnet; see the README for the honest deployment status.
          </div>
        </div>
      </footer>
    </>
  );
}
