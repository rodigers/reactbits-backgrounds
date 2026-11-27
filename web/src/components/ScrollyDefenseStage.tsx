'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { ArrowRight, CheckCircle2, Lock, Radio, Cpu, ShieldCheck, AlertTriangle } from 'lucide-react';
import { DEWEB_MANIFEST_SHA256, useVault } from '@/lib/vault-store';
import { XLAYER_CONTRACTS } from '@/lib/xlayer';

const CHAPTERS = [
  {
    num: '01',
    kicker: 'The Supply-Chain Vulnerability',
    title: 'Audited smart contracts fail when the frontend lies.',
    body: 'Institutional multisig exploits rarely break Solidity. Attackers poison Web2 CDNs and centralized signature servers so hardware signers unknowingly approve a hidden DELEGATECALL implementation swap.',
    specKey: 'Eliminated Attack Surface',
    specVal: 'DNS · Web2 CDN · Centralized Tx-Service',
    href: '#firewall',
    cta: 'Test Calldata Firewall',
  },
  {
    num: '02',
    kicker: 'Layer 1 · DeWEB SiteRegistry',
    title: 'Byte-verified signing UI served from X Layer.',
    body: 'SiliconSafe compiles a standalone 13.6 KB signing shell with zero external scripts or stylesheets. WebCrypto verifies the SHA-256 digest against X Layer SiteRegistry before any wallet signature is permitted.',
    specKey: 'Pinned Manifest SHA-256',
    specVal: `${DEWEB_MANIFEST_SHA256.slice(0, 22)}...`,
    href: '/deweb',
    cta: 'Inspect DeWEB Mirror',
  },
  {
    num: '03',
    kicker: 'Layer 2 · TapeSend E2E Bus',
    title: 'Zero-server signer coordination via X25519.',
    body: 'Pending EIP-712 proposals and 65-byte ECDSA signatures are sealed client-side with ephemeral X25519 + XChaCha20-Poly1305 and verified against live X Layer DeWebHub digests—zero relay servers to compromise.',
    specKey: 'X Layer DeWebHub Proxy',
    specVal: `${XLAYER_CONTRACTS.deWebHub.slice(0, 22)}...`,
    href: '/tapesend',
    cta: 'Open TapeSend Bus',
  },
  {
    num: '04',
    kicker: 'Layer 3 · TAP-02 Silicon Policy Die',
    title: 'Immutable NAND & LATCH gates enforce treasury rules.',
    body: 'On execution, SiliconSafeVault verifies the pinned TAP-02 netlist hash and steps a 392-gate circuit on-chain—blocking DELEGATECALL, metering 8-bit epoch spend in LATCH registers, and holding sticky emergency freezes.',
    specKey: 'Master Policy Circuit',
    specVal: '383 NAND + 9 LATCH · Zero Admin Keys',
    href: '/circuits',
    cta: 'Open Policy Studio',
  },
];

export function ScrollyDefenseStage() {
  const runwayRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pct, setPct] = useState(0);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });
  const { biosCircuit } = useVault();

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setPct(v);
    setActive(Math.min(3, Math.max(0, Math.floor(v * 4))));
  });

  const jumpTo = (idx: number) => {
    setActive(idx);
    const el = runwayRef.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({ top: top + (idx / 4 + 0.08) * scrollable, behavior: 'smooth' });
  };

  const current = CHAPTERS[active];

  return (
    <section id="architecture" className="relative bg-[#F6F8FA] border-y border-[#EAECEF]">
      <div ref={runwayRef} className="relative lg:h-[300vh]">
        <div className="lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] flex items-center py-16 lg:py-0">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left: Serene Editorial Chapter Navigation */}
              <div className="lg:col-span-5 space-y-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5E7EB] text-xs font-medium text-[#4B5563]">
                    Defense-in-Depth Architecture
                  </span>
                  <span className="font-mono text-xs text-[#6B7280]">
                    0{active + 1} / 04
                  </span>
                </div>

                {/* Progress Pills */}
                <div className="grid grid-cols-4 gap-2">
                  {CHAPTERS.map((ch, idx) => (
                    <button
                      key={ch.num}
                      type="button"
                      onClick={() => jumpTo(idx)}
                      className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                        idx <= active ? 'bg-[#0D6E52]' : 'bg-[#D1D5DB] hover:bg-[#9CA3AF]'
                      }`}
                      aria-label={`Chapter ${ch.num}`}
                    />
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.num}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#0D6E52]">
                      {current.kicker}
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] leading-[1.12]">
                      {current.title}
                    </h2>
                    <p className="text-[15px] text-[#4B5563] leading-relaxed">{current.body}</p>

                    <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] font-medium text-[#6B7280]">
                          {current.specKey}
                        </div>
                        <div className="font-mono text-xs font-semibold text-[#111827] mt-0.5">
                          {current.specVal}
                        </div>
                      </div>

                      <Link
                        href={current.href}
                        className="btn-secondary h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        {current.cta}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Right: Elevated Nordic Titanium Stage */}
              <div className="lg:col-span-7">
                <div className="enterprise-card-elevated p-6 sm:p-8 min-h-[390px] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-4 border-b border-[#EAECEF] text-xs">
                    <span className="font-semibold text-[#111827]">
                      Stage 0{active + 1} · Protocol Verification Layer
                    </span>
                    <span className="font-mono text-[11px] text-[#0D6E52] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full">
                      Scroll {Math.round(pct * 100)}%
                    </span>
                  </div>

                  <div className="py-6 flex-1 flex items-center">
                    <AnimatePresence mode="wait">
                      {active === 0 && (
                        <motion.div
                          key="c0"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="w-full space-y-3.5"
                        >
                          <div className="p-4 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] flex items-center justify-between">
                            <div>
                              <div className="text-xs text-[#6B7280]">What Poisoned Web2 UI Displays</div>
                              <div className="font-semibold text-sm text-[#111827] mt-0.5">
                                Transfer 25,000 USDT0 → Cold Treasury
                              </div>
                            </div>
                            <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-white border border-[#E5E7EB] text-[#4B5563]">
                              Spoofed DOM
                            </span>
                          </div>

                          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#991B1B] mb-1.5">
                              <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
                              Hidden EIP-712 Payload Signed by Hardware Wallets
                            </div>
                            <div className="font-mono text-xs text-[#7F1D1D] break-all leading-relaxed">
                              operation: DELEGATECALL (0x01) · selector: upgradeTo(0x9999cf...f08e)
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {active === 1 && (
                        <motion.div
                          key="c1"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="w-full space-y-3"
                        >
                          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#111827] mb-2">
                            <ShieldCheck className="w-5 h-5 text-[#0D6E52]" />
                            X Layer SiteRegistry Byte-for-Byte Verification
                          </div>
                          {[
                            ['Standalone HTML Bundle', '13,608 bytes · 1 SSTORE2 chunk'],
                            ['External Script / Font Links', '0 (100% Self-Contained)'],
                            ['WebCrypto SHA-256 Digest', `${DEWEB_MANIFEST_SHA256.slice(0, 26)}...`],
                          ].map(([k, v]) => (
                            <div
                              key={k}
                              className="p-3.5 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] flex items-center justify-between text-xs"
                            >
                              <span className="text-[#4B5563] font-medium">{k}</span>
                              <span className="font-mono text-[#0D6E52] font-semibold inline-flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {v}
                              </span>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {active === 2 && (
                        <motion.div
                          key="c2"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="w-full space-y-4"
                        >
                          <div className="grid grid-cols-3 gap-3">
                            {['Signer #1', 'Signer #2', 'Signer #3'].map((label) => (
                              <div
                                key={label}
                                className="p-3.5 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] text-center"
                              >
                                <Radio className="w-4 h-4 text-[#0D6E52] mx-auto mb-1.5" />
                                <div className="text-xs font-semibold text-[#111827]">{label}</div>
                                <div className="font-mono text-[10px] text-[#6B7280] mt-0.5">
                                  X25519 Container
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="p-4 rounded-xl bg-[#0D1117] text-[#E6EDF3] font-mono text-xs space-y-1.5">
                            <div className="text-[#34D399] text-[11px]">
                              Ephemeral X25519 ECDH + XChaCha20-Poly1305 AEAD
                            </div>
                            <div className="text-[#8B949E] truncate">
                              DeWebHub.digestOf(ref, payload) == keccak256(ref || keccak256(wire))
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {active === 3 && (
                        <motion.div
                          key="c3"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="w-full space-y-3"
                        >
                          <div className="flex items-center justify-between text-sm font-semibold text-[#111827] mb-1">
                            <span className="inline-flex items-center gap-2">
                              <Cpu className="w-4 h-4 text-[#0D6E52]" />
                              {biosCircuit.name}
                            </span>
                            <span className="font-mono text-xs text-[#6B7280]">
                              {biosCircuit.nandCount} NAND · {biosCircuit.latchCount} LATCH
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                              <div className="text-[#6B7280]">DELEGATECALL Policy</div>
                              <div className="font-mono font-semibold text-[#111827] mt-1">
                                Hard-Blocked at Gate 0
                              </div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                              <div className="text-[#6B7280]">Rolling Spend Cap</div>
                              <div className="font-mono font-semibold text-[#111827] mt-1">
                                8-Bit LATCH Accumulator
                              </div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[#F6F8FA] border border-[#EAECEF]">
                              <div className="text-[#6B7280]">Signer Quorum</div>
                              <div className="font-mono font-semibold text-[#111827] mt-1">
                                5-Bit Hardware Popcount
                              </div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-between">
                              <div>
                                <div className="text-[#065F46]">Upgrade / Admin Keys</div>
                                <div className="font-mono font-bold text-[#0D6E52] mt-1">ZERO</div>
                              </div>
                              <Lock className="w-4 h-4 text-[#0D6E52]" />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="pt-3 border-t border-[#EAECEF] flex items-center justify-between text-[11px] text-[#6B7280]">
                    <span>Scroll or click stage bars to inspect each layer</span>
                    <span className="font-mono">{biosCircuit.netlistSha256.slice(0, 16)}...</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
