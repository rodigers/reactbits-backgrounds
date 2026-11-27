'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useVault } from '@/lib/vault-store';
import { useTheme } from '@/lib/theme-provider';
import { SiliconSafeMark } from '@/components/BrandIcons';

export function SiliconSafeBrand() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <SiliconSafeMark size={30} />
      <span className="font-display font-bold text-[16px] tracking-[-0.03em] text-[var(--ink)]">
        SiliconSafe
      </span>
    </span>
  );
}

const LINKS = [
  { href: '#architecture', label: 'Defense Layers' },
  { href: '#solutions', label: 'Solutions' },
  { href: '#pricing', label: 'Pricing' },
  { href: '/vault', label: 'Vault' },
  { href: '/audit', label: 'AI Audit' },
];

export function MarketingNavbar() {
  const { setCommandPaletteOpen } = useVault();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50" style={{ background: 'transparent' }}>
      <div className="frosted-nav-inner">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <SiliconSafeBrand />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3.5 py-2 rounded-[10px] text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-inset)] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-secondary h-9 w-9 rounded-[10px] inline-flex items-center justify-center cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--accent)]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--ink-secondary)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="btn-secondary h-9 px-3 rounded-[10px] text-xs font-medium text-[var(--ink-secondary)] inline-flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              <span>Command</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-[var(--surface-inset)] text-[var(--ink-muted)]">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/deploy"
              className="btn-primary h-9 px-4 rounded-[10px] text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              Deploy Vault
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-secondary h-11 w-11 rounded-[10px] inline-flex items-center justify-center cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="btn-secondary h-11 w-11 rounded-[10px] inline-flex items-center justify-center cursor-pointer"
              aria-label="Menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-[var(--surface)] border-b border-[var(--border-subtle)] px-5 py-4 space-y-1.5 shadow-lg">
          {LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2.5 rounded-[10px] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-inset)]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/deploy"
            onClick={() => setOpen(false)}
            className="mt-2 w-full h-11 rounded-[10px] btn-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            Deploy Vault <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
