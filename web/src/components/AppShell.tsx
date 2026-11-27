'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Vault,
  Cpu,
  Radio,
  ShieldCheck,
  Terminal,
  Rocket,
  ArrowLeft,
  Menu,
  Moon,
  Search,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { useVault } from '@/lib/vault-store';
import { useTheme } from '@/lib/theme-provider';
import { SiliconSafeBrand } from './MarketingNavbar';

const APP_NAV = [
  { href: '/deploy', label: 'Deploy New Vault', icon: Rocket },
  { href: '/vault', label: 'Vault Terminal', icon: Vault },
  { href: '/circuits', label: 'Policy Studio & Chips', icon: Cpu },
  { href: '/tapesend', label: 'TapeSend E2E Bus', icon: Radio },
  { href: '/deweb', label: 'DeWEB Integrity', icon: ShieldCheck },
  { href: '/audit', label: 'AI Judge & Audit API', icon: Terminal },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    executionMode,
    setExecutionMode,
    telemetry,
    walletAddress,
    connectWallet,
    disconnectWallet,
    realOkbBalance,
    realUsdt0Balance,
    domTampered,
    vaultFrozen,
    setCommandPaletteOpen,
  } = useVault();
  const { theme, toggleTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const SidebarInner = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2 pt-1">
          <Link href="/">
            <SiliconSafeBrand />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer"
            aria-label="Toggle Light/Dark theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
            )}
          </button>
        </div>

        {/* Production vs Gasless Sandbox Explicit Toggle */}
        <div className="p-1 rounded-xl bg-[var(--surface-inset)] border border-[var(--border-subtle)] grid grid-cols-2 gap-1 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setExecutionMode('mainnet')}
            className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
              executionMode === 'mainnet'
                ? 'bg-[var(--accent)] text-white shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Live X Layer
          </button>
          <button
            type="button"
            onClick={() => setExecutionMode('sandbox')}
            className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
              executionMode === 'sandbox'
                ? 'bg-[var(--ink)] text-[var(--bg)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Gasless Sandbox
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="w-full h-9 px-3 rounded-xl bg-[var(--surface-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs text-[var(--ink-muted)] flex items-center justify-between cursor-pointer transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            Quick jump...
          </span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border-subtle)]">
            ⌘K
          </kbd>
        </button>

        {/* Real Wallet Card (Zero Fake Balances) */}
        <div className="p-3.5 rounded-xl bg-[var(--surface-inset)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-medium text-[var(--ink-muted)] mb-1.5">
            X Layer Wallet (Chain 196)
          </div>
          {walletAddress ? (
            <div className="space-y-1">
              <div className="font-mono text-xs font-semibold text-[var(--ink)]">
                {walletAddress.slice(0, 8)}...{walletAddress.slice(-6)}
              </div>
              <div className="font-display text-sm font-bold text-[var(--ink)] tabular-nums">
                {realOkbBalance ?? '—'} OKB
              </div>
              <div className="text-xs text-[var(--ink-secondary)] tabular-nums">
                {realUsdt0Balance ?? '—'} USDT0
              </div>
              <button
                type="button"
                onClick={disconnectWallet}
                className="text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] underline cursor-pointer pt-1"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div>
              <p className="text-[11.5px] text-[var(--ink-secondary)] leading-relaxed mb-2.5">
                Connect OKX, Rabby, or MetaMask for live balances &amp; EIP-712 signing.
              </p>
              <button
                type="button"
                onClick={connectWallet}
                className="btn-primary w-full h-8.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                Connect Wallet
              </button>
            </div>
          )}
        </div>

        <nav className="space-y-1">
          {APP_NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-inset)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
        <div className="p-3 rounded-xl bg-[var(--surface-inset)] border border-[var(--border-subtle)] space-y-1.5 font-mono text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-muted)]">X Layer Block</span>
            <span className="text-[var(--ink)] font-medium">
              {telemetry.blockNumber ? `#${telemetry.blockNumber.toLocaleString()}` : 'Syncing...'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-muted)]">TapeOut CPUs</span>
            <span className="text-[var(--ink)] font-medium">{telemetry.cpuCount ?? '—'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-muted)]">Integrity</span>
            <span
              className={
                domTampered || vaultFrozen ? 'text-[var(--danger)] font-semibold' : 'text-[var(--accent)] font-semibold'
              }
            >
              {domTampered ? 'DOM Tampered' : vaultFrozen ? 'LATCH Frozen' : 'Verified'}
            </span>
          </div>
        </div>

        <Link
          href="/"
          className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Product Overview
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)] flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-[var(--surface)] border-r border-[var(--border-subtle)] sticky top-0 h-dvh">
        {SidebarInner}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--surface)] h-full border-r border-[var(--border-subtle)] z-10">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-inset)]"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarInner}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[var(--surface)] border-b border-[var(--border-subtle)] px-5 sm:px-8 py-5">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden mt-0.5 p-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)]"
                aria-label="Open sidebar"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight">
                  {title}
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-0.5">{subtitle}</p>
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 py-7">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
