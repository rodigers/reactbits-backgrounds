'use client';

import React, { useState } from 'react';
import { Play, Copy, Check, Shuffle, FileJson, Terminal, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useVault } from '@/lib/vault-store';

const CHALLENGE_TEMPLATES = [
  {
    id: 'fuzz',
    label: '100-Vector Cryptographic Fuzz',
    description: 'Generates 100 fresh CSPRNG vectors on the server and proves zero invariant violations.',
    payload: {
      mode: 'fuzz_invariants',
      iterations: 100,
    },
  },
  {
    id: 'xlayer-live',
    label: 'Live X Layer Mainnet Parity',
    description: 'Fetches CPU #272 Circuit #15 live from rpc.xlayer.tech and asserts bit-exact output equality.',
    payload: {
      mode: 'live_xlayer_parity',
      processorIndex: 272,
      circuitId: 15,
    },
  },
  {
    id: 'bybit-eval',
    label: 'Evaluate BIOS on DELEGATECALL',
    description: 'Sends unseen DELEGATECALL + 3-signer quorum challenge to 392-gate CompositeTreasuryBIOS.',
    payload: {
      mode: 'evaluate_bios',
      isDelegateCall: true,
      isWhitelisted: true,
      txAmountTier: 15,
      epochCapTier: 100,
      signerMask: 7,
      require3of5: false,
    },
  },
  {
    id: 'custom-synth',
    label: 'Compile Custom Etched Chip',
    description: 'Synthesizes a bespoke TAP-02 netlist on the fly with hard-etched spend caps & self-tests it.',
    payload: {
      mode: 'compile_custom_policy',
      name: 'Judge_Dynamic_Chip',
      singleTxCapTier: 42,
      epochCapTier: 125,
      require3of5: true,
      blockDelegateCall: true,
      blockUnsafeSelector: true,
    },
  },
  {
    id: 'calldata-audit',
    label: 'Disassemble Infinite Approve',
    description: 'Audits raw ERC20.approve(uint256.max) calldata and steps BybitShield.',
    payload: {
      mode: 'audit_calldata',
      operation: 0,
      isWhitelisted: true,
      amountTier: 10,
      capTier: 100,
      calldataHex:
        '0x095ea7b3000000000000000000000000999999cf1046e68e36e1aa2e0e07105eddd1f08effffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    },
  },
];

export default function AuditPage() {
  const { pushToast } = useVault();
  const [selectedId, setSelectedId] = useState('fuzz');
  const [requestJson, setRequestJson] = useState(
    JSON.stringify(CHALLENGE_TEMPLATES[0].payload, null, 2)
  );
  const [responseJson, setResponseJson] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const selectTemplate = (id: string) => {
    setSelectedId(id);
    const tpl = CHALLENGE_TEMPLATES.find((t) => t.id === id);
    if (tpl) setRequestJson(JSON.stringify(tpl.payload, null, 2));
  };

  const runChallenge = async (overridePayload?: unknown) => {
    setRunning(true);
    try {
      const parsed = overridePayload ?? JSON.parse(requestJson);
      const res = await fetch('/api/judge/challenge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      setResponseJson(JSON.stringify(data, null, 2));
      pushToast(
        data.ok ? `Challenge passed in ${data.durationMs ?? 0}ms` : 'Challenge returned error',
        data.ok ? 'success' : 'error'
      );
    } catch (e) {
      setResponseJson(JSON.stringify({ ok: false, error: (e as Error).message }, null, 2));
    } finally {
      setRunning(false);
    }
  };

  const curlCmd = `curl -s -X POST http://localhost:3030/api/judge/challenge \\
  -H "Content-Type: application/json" \\
  -d '${requestJson.replace(/\s+/g, ' ')}'`;

  const copyCurl = () => {
    navigator.clipboard.writeText(curlCmd);
    setCopiedCurl(true);
    pushToast('Copied curl command to clipboard', 'success');
    setTimeout(() => setCopiedCurl(false), 1800);
  };

  return (
    <AppShell
      title="AI Judge & Live Cryptographic Challenge Console"
      subtitle="Unfakeable dynamic interrogation API, OpenAPI 3.1 schema, and MCP stdio server for autonomous evaluators"
      actions={
        <>
          <a
            href="/api/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileJson className="w-3.5 h-3.5 text-[#0D6E52]" />
            OpenAPI 3.1
          </a>
          <a
            href="/api/judge/manifest"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D6E52]" />
            Live Manifest
          </a>
          <button
            type="button"
            onClick={() => {
              selectTemplate('fuzz');
              runChallenge({ mode: 'fuzz_invariants', iterations: 128 });
            }}
            className="btn-primary h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Run 128-Vector Fuzz Now
          </button>
        </>
      }
    >
      {/* 3 Autonomous Discovery Protocols */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="enterprise-card p-5">
          <div className="text-xs font-semibold text-[#0D6E52] mb-1">1. Dynamic Challenge REST API</div>
          <div className="font-mono text-xs text-[#111827] font-semibold">POST /api/judge/challenge</div>
          <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
            AI agents send unseen inputs, random fuzz counts, or live X Layer CPU IDs—eliminating pre-recorded static JSON proofs.
          </p>
        </div>

        <div className="enterprise-card p-5">
          <div className="text-xs font-semibold text-[#0D6E52] mb-1">2. Model Context Protocol (MCP)</div>
          <div className="font-mono text-xs text-[#111827] font-semibold">mcp/server.mjs (stdio)</div>
          <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
            JSON-RPC 2.0 MCP tool server exposing <code className="font-mono">siliconsafe_evaluate_bios</code>, custom compiler &amp; invariant fuzzer.
          </p>
        </div>

        <div className="enterprise-card p-5">
          <div className="text-xs font-semibold text-[#0D6E52] mb-1">3. Deterministic CLI Harness</div>
          <div className="font-mono text-xs text-[#111827] font-semibold">npm run verify:all</div>
          <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
            Executes TAP-02 unit proofs, live X Layer RPC parity, @ethereumjs/evm Solidity tests, MCP self-test &amp; DeWEB SHA-256 check.
          </p>
        </div>
      </div>

      {/* Challenge Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CHALLENGE_TEMPLATES.map((tpl) => {
          const active = tpl.id === selectedId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => selectTemplate(tpl.id)}
              className={`btn-tactile px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                active
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : 'bg-white text-[#4B5563] border-[#EAECEF] hover:border-[#D1D5DB]'
              }`}
            >
              {tpl.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Editable JSON Request + cURL */}
        <div className="lg:col-span-5 space-y-5">
          <div className="enterprise-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-[#111827]">Challenge Request Body</div>
              <span className="font-mono text-[11px] text-[#0D6E52]">POST /api/judge/challenge</span>
            </div>

            <textarea
              rows={11}
              value={requestJson}
              onChange={(e) => setRequestJson(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#F6F8FA] border border-[#E5E7EB] font-mono text-xs text-[#111827]"
            />

            <button
              type="button"
              onClick={() => runChallenge()}
              disabled={running}
              className="btn-primary w-full h-10 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Executing Live Challenge...' : 'Execute Live Challenge'}
            </button>
          </div>

          <div className="enterprise-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                <Terminal className="w-4 h-4 text-[#0D6E52]" />
                Agent CLI / cURL Reproduction
              </div>
              <button
                type="button"
                onClick={copyCurl}
                className="text-xs font-semibold text-[#0D6E52] inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedCurl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCurl ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-[#0D1117] text-[#E6EDF3] font-mono text-[11px] overflow-x-auto">
              {curlCmd}
            </pre>
          </div>
        </div>

        {/* Right: Live Cryptographic Proof Response */}
        <div className="lg:col-span-7 enterprise-card-elevated overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#EAECEF] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#111827]">
              Live Server Verification Output
            </span>
            <span className="font-mono text-[11px] text-[#6B7280]">application/json</span>
          </div>
          <pre className="flex-1 p-5 bg-[#0D1117] text-[#E6EDF3] font-mono text-xs overflow-auto min-h-[420px]">
            {responseJson || '// Click "Execute Live Challenge" or "Run 128-Vector Fuzz Now" to interrogate the live server.'}
          </pre>
        </div>
      </div>
    </AppShell>
  );
}
