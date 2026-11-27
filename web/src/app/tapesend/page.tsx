'use client';

import React, { useState } from 'react';
import { Lock, Unlock, Send, Search, CheckCircle2 } from 'lucide-react';
import { keccak256, toBytes } from 'viem';
import { AppShell } from '@/components/AppShell';
import { useVault } from '@/lib/vault-store';
import { openTapeSendPayload, sealTapeSendPayload } from '@/lib/tapesend';
import { DEWEB_HUB_ABI, XLAYER_CONTRACTS, queryDeWebHubContainer, xLayerClient } from '@/lib/xlayer';

export default function TapeSendPage() {
  const { signers, envelopes, pushToast } = useVault();
  const [senderIdx, setSenderIdx] = useState(0);
  const [recipientIdx, setRecipientIdx] = useState(1);
  const [customMessage, setCustomMessage] = useState(
    '{\n  "type": "SiliconTxApproval",\n  "chainId": 196,\n  "operation": "CALL",\n  "note": "E2E sealed via TapeSend"\n}'
  );
  const [localEnvelopes, setLocalEnvelopes] = useState(envelopes);
  const [decryptedById, setDecryptedById] = useState<Record<string, string>>({});
  const [onChainDigestCheck, setOnChainDigestCheck] = useState<Record<string, string>>({});

  const [queryAddr, setQueryAddr] = useState<string>('');
  const [hubResult, setHubResult] = useState<{
    container: string;
    endpoint: string;
    inboxCount: number;
    outboxCount: number;
  } | null>(null);
  const [hubError, setHubError] = useState<string | null>(null);
  const [queryingHub, setQueryingHub] = useState(false);

  const allEnvelopes = [
    ...localEnvelopes.filter((l) => !envelopes.some((e) => e.id === l.id)),
    ...envelopes,
  ];

  const handleSealAndSend = (e: React.FormEvent) => {
    e.preventDefault();
    const sender = signers[senderIdx];
    const recipient = signers[recipientIdx];
    const ref = keccak256(toBytes(`TapeSend:Ref:${Date.now()}`));
    let parsed: unknown = customMessage;
    try {
      parsed = JSON.parse(customMessage);
    } catch {
      parsed = { raw: customMessage };
    }
    const sealed = sealTapeSendPayload(sender, recipient, ref, parsed);
    setLocalEnvelopes((prev) => [sealed, ...prev]);
    pushToast('Sealed envelope with ephemeral X25519 + XChaCha20', 'success');
  };

  const handleDecrypt = (envId: string, recipientAddress: string) => {
    const env = allEnvelopes.find((x) => x.id === envId);
    const rec = signers.find((s) => s.address.toLowerCase() === recipientAddress.toLowerCase());
    if (!env || !rec) return;
    try {
      const plain = openTapeSendPayload(rec, env);
      setDecryptedById((prev) => ({ ...prev, [envId]: plain }));
    } catch (e) {
      setDecryptedById((prev) => ({ ...prev, [envId]: `Decryption failed: ${(e as Error).message}` }));
    }
  };

  const handleVerifyDigestOnChain = async (envId: string) => {
    const env = allEnvelopes.find((x) => x.id === envId);
    if (!env) return;
    setOnChainDigestCheck((prev) => ({ ...prev, [envId]: 'Calling X Layer DeWebHub.digestOf()...' }));
    try {
      const chainDigest = await xLayerClient.readContract({
        address: XLAYER_CONTRACTS.deWebHub,
        abi: DEWEB_HUB_ABI,
        functionName: 'digestOf',
        args: [env.proposalRef, env.payloadHex],
      });
      const match = chainDigest.toLowerCase() === env.deWebHubDigest.toLowerCase();
      setOnChainDigestCheck((prev) => ({
        ...prev,
        [envId]: match
          ? `On-Chain Digest Match Verified (${chainDigest.slice(0, 18)}...)`
          : `Mismatch: chain=${chainDigest}`,
      }));
    } catch (e) {
      setOnChainDigestCheck((prev) => ({ ...prev, [envId]: `RPC Error: ${(e as Error).message}` }));
    }
  };

  const handleQueryHub = async () => {
    if (!/^0x[a-fA-F0-9]{40}$/.test(queryAddr.trim())) {
      setHubError('Enter a valid 0x container address (40 hex chars).');
      return;
    }
    setQueryingHub(true);
    setHubError(null);
    try {
      const res = await queryDeWebHubContainer(queryAddr.trim() as `0x${string}`);
      setHubResult(res);
    } catch (e) {
      setHubError((e as Error).message);
    } finally {
      setQueryingHub(false);
    }
  };

  return (
    <AppShell
      title="TapeSend E2E Signer Bus"
      subtitle={`Client-side X25519 + XChaCha20-Poly1305 signer coordination · DeWebHub (${XLAYER_CONTRACTS.deWebHub.slice(0, 12)}...)`}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {signers.map((s) => (
          <div key={s.id} className="enterprise-card p-5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[#6B7280] font-medium">{s.role}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#0D6E52] text-[10px] font-semibold">
                X25519 Ready
              </span>
            </div>
            <div className="font-display font-bold text-sm text-[#111827]">{s.label}</div>
            <div className="mt-3 space-y-1 font-mono text-[11px] text-[#6B7280]">
              <div className="truncate">ID: {s.address}</div>
              <div className="truncate text-[#111827]">PubKey: {s.x25519PubHex}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleSealAndSend} className="enterprise-card p-6 space-y-4">
            <h2 className="font-display font-bold text-base text-[#111827] pb-3 border-b border-[#EAECEF]">
              Seal Signer Payload
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">From</label>
                <select
                  value={senderIdx}
                  onChange={(e) => setSenderIdx(Number(e.target.value))}
                  className="w-full h-9.5 px-2.5 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] text-xs font-medium"
                >
                  {signers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">Recipient</label>
                <select
                  value={recipientIdx}
                  onChange={(e) => setRecipientIdx(Number(e.target.value))}
                  className="w-full h-9.5 px-2.5 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] text-xs font-medium"
                >
                  {signers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5563] mb-1">JSON Payload</label>
              <textarea
                rows={4}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#D1D5DB] bg-[#F6F8FA] font-mono text-xs text-[#111827]"
              />
            </div>

            <button
              type="submit"
              className="btn-primary w-full h-10 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Encrypt with X25519 + XChaCha20
            </button>
          </form>

          <div className="enterprise-card p-6 space-y-3">
            <div className="text-xs font-bold text-[#111827]">
              Live X Layer DeWebHub Container Lookup
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Paste any 0x container address..."
                value={queryAddr}
                onChange={(e) => setQueryAddr(e.target.value)}
                className="flex-1 h-9.5 px-3 rounded-lg border border-[#D1D5DB] bg-[#F6F8FA] font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleQueryHub}
                disabled={queryingHub}
                className="btn-secondary h-9.5 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                {queryingHub ? '...' : 'Query'}
              </button>
            </div>
            {hubError && <div className="text-xs text-[#DC2626]">{hubError}</div>}
            {hubResult && (
              <div className="p-3.5 rounded-xl bg-[#0D1117] text-[#E6EDF3] font-mono text-[11px] space-y-1">
                <div className="truncate text-[#8B949E]">Container: {hubResult.container}</div>
                <div className="text-[#34D399] truncate">Endpoint: {hubResult.endpoint}</div>
                <div>
                  Inbox: {hubResult.inboxCount} · Outbox: {hubResult.outboxCount}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-[#111827]">
              Encrypted Envelopes ({allEnvelopes.length})
            </h2>
            <span className="text-xs text-[#6B7280]">Verifiable via DeWebHub.digestOf()</span>
          </div>

          {allEnvelopes.length === 0 ? (
            <div className="enterprise-card p-12 text-center">
              <div className="font-display font-bold text-base text-[#111827]">
                No envelopes sealed yet
              </div>
              <p className="text-xs text-[#6B7280] mt-2 max-w-md mx-auto">
                Seal a payload on the left (or create a proposal in /vault) to inspect live X25519 + XChaCha20-Poly1305 ciphertext and verify its digest on X Layer Mainnet.
              </p>
            </div>
          ) : (
            allEnvelopes.map((env) => {
              const unlocked = decryptedById[env.id];
              const chainCheck = onChainDigestCheck[env.id];
              return (
                <div key={env.id} className="enterprise-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAECEF]">
                    <div className="flex items-center gap-2">
                      {unlocked ? (
                        <Unlock className="w-4 h-4 text-[#0D6E52]" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#6B7280]" />
                      )}
                      <span className="font-semibold text-sm text-[#111827]">{env.senderLabel}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleVerifyDigestOnChain(env.id)}
                        className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Verify on X Layer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecrypt(env.id, env.recipientAddress)}
                        className="btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        {unlocked ? 'Re-Verify' : 'Decrypt'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-[#6B7280]">
                    <div className="truncate">Endpoint: {env.recipientEndpoint}</div>
                    <div className="truncate">Digest: {env.deWebHubDigest}</div>
                    <div className="truncate">Ephemeral Pub: {env.ephemeralPubHex}</div>
                    <div className="truncate">24B Nonce: {env.nonceHex}</div>
                  </div>

                  {chainCheck && (
                    <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-mono text-[11px] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#0D6E52]" />
                      <span>{chainCheck}</span>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-[#0D1117] text-[#8B949E] font-mono text-[11px] break-all">
                    Ciphertext: {env.ciphertextHex.slice(0, 140)}...
                  </div>

                  {unlocked && (
                    <pre className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-mono text-[11px] overflow-x-auto">
                      {unlocked}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
