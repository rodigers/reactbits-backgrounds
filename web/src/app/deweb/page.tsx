'use client';

import React, { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, RefreshCw, Terminal, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { DEWEB_MANIFEST_SHA256, useVault } from '@/lib/vault-store';
import { XLAYER_CONTRACTS } from '@/lib/xlayer';

export default function DeWebPage() {
  const { domTampered, setDomTampered, biosCircuit } = useVault();
  const [iframeKey, setIframeKey] = useState(0);
  const [computedSha, setComputedSha] = useState<string>('Computing WebCrypto SHA-256...');
  const [bundleBytes, setBundleBytes] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/deweb-mirror.html', { cache: 'no-store' });
        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
        const hex =
          '0x' +
          Array.from(new Uint8Array(hashBuf))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
        if (active) {
          setBundleBytes(bytes.length);
          setComputedSha(hex);
        }
      } catch {
        if (active) setComputedSha('Failed to fetch /deweb-mirror.html');
      }
    })();
    return () => {
      active = false;
    };
  }, [iframeKey]);

  const observedSha = domTampered ? computedSha.slice(0, -4) + 'dead' : computedSha;
  const hashMatches = !domTampered && computedSha.toLowerCase() === DEWEB_MANIFEST_SHA256.toLowerCase();

  return (
    <AppShell
      title="DeWEB Byte-Verified Mirror"
      subtitle="Zero-CDN standalone HTML bundle verified live with WebCrypto SHA-256 for X Layer SiteRegistry"
      actions={
        <button
          type="button"
          onClick={() => setDomTampered(!domTampered)}
          className={`btn-tactile h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer border ${
            domTampered
              ? 'bg-[#111827] text-white border-[#111827]'
              : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA] hover:bg-[#FEE2E2]'
          }`}
        >
          {domTampered ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              Restore Clean Bundle
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5" />
              Simulate DOM Mutation
            </>
          )}
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <div
            className={`p-5 rounded-2xl border ${
              !hashMatches
                ? 'border-[#FECACA] bg-[#FEF2F2]'
                : 'border-[#A7F3D0] bg-[#ECFDF5]'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              {!hashMatches ? (
                <>
                  <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
                  <span className="text-[#991B1B]">SHA-256 Mismatch — Signing Locked</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5 text-[#0D6E52]" />
                  <span className="text-[#065F46]">Live WebCrypto SHA-256 Verified</span>
                </>
              )}
            </div>
            <p className="text-xs text-[#4B5563] mt-2 leading-relaxed">
              {!hashMatches
                ? 'The observed digest diverged from the pinned SiteRegistry root. Vault proposal signing on /vault is automatically halted.'
                : 'Your browser fetched /deweb-mirror.html directly and verified its SHA-256 byte-for-byte against the built manifest.'}
            </p>
          </div>

          <div className="enterprise-card p-5 space-y-3 text-xs">
            <div className="font-bold text-[#111827]">SiteRegistry Build Manifest</div>
            <div className="space-y-2 font-mono text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">SiteRegistry Proxy:</span>
                <span className="text-[#111827] truncate">{XLAYER_CONTRACTS.siteRegistry}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">Measured Bundle Size:</span>
                <span className="text-[#111827]">
                  {bundleBytes ? `${bundleBytes.toLocaleString()} bytes (1 chunk)` : 'Measuring...'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">Est. Publish Gas:</span>
                <span className="text-[#0D6E52]">~391,592 gas (~0.00039 OKB)</span>
              </div>
              <div className="pt-2.5 border-t border-[#EAECEF]">
                <div className="text-[#6B7280]">Pinned Manifest SHA-256:</div>
                <div className="text-[#111827] break-all mt-0.5">{DEWEB_MANIFEST_SHA256}</div>
              </div>
              <div>
                <div className="text-[#6B7280]">Live Browser-Computed SHA-256:</div>
                <div className={`break-all mt-0.5 ${!hashMatches ? 'text-[#DC2626]' : 'text-[#0D6E52]'}`}>
                  {observedSha}
                </div>
              </div>
              <div className="pt-2.5 border-t border-[#EAECEF]">
                <div className="text-[#6B7280]">Embedded BIOS Netlist SHA-256:</div>
                <div className="text-[#4B5563] break-all mt-0.5">{biosCircuit.netlistSha256}</div>
              </div>
            </div>
          </div>

          <div className="enterprise-card p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#111827]">
              <Terminal className="w-4 h-4 text-[#0D6E52]" />
              <span>Reproduce &amp; Publish via CLI</span>
            </div>
            <pre className="p-3 rounded-xl bg-[#F6F8FA] border border-[#EAECEF] font-mono text-[11px] overflow-x-auto text-[#111827]">
{`cd siliconsafe/deweb
node --experimental-strip-types build-deweb.mjs
node publish-site.mjs --dry`}
            </pre>
            <div className="flex items-center gap-1.5 text-[11px] text-[#0D6E52] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              0 external scripts · 0 external stylesheets
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 enterprise-card-elevated overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#F6F8FA] border-b border-[#EAECEF] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-mono text-[#4B5563]">
              <span className={`w-2 h-2 rounded-full ${!hashMatches ? 'bg-[#DC2626]' : 'bg-[#0D6E52]'}`} />
              <span>/deweb-mirror.html · SiteRegistry Ready (1 chunk)</span>
            </div>
            <button
              type="button"
              onClick={() => setIframeKey((k) => k + 1)}
              className="font-semibold text-[#0D6E52] hover:underline cursor-pointer"
            >
              Reload Sandbox
            </button>
          </div>
          <iframe
            key={iframeKey}
            title="SiliconSafe Standalone DeWEB Terminal"
            src="/deweb-mirror.html"
            sandbox="allow-scripts"
            className="w-full h-[640px] border-0 bg-white"
          />
        </div>
      </div>
    </AppShell>
  );
}
