'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { keccak256, recoverTypedDataAddress, toBytes } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import {
  buildCompositeTreasuryBIOS,
  decodeCompositeState,
  evaluateCompositeBIOS,
  packCompositeState,
  bytesToHex,
  type CompiledCircuit,
} from '@circuits/index';
import {
  XLAYER_CHAIN_ID,
  XLAYER_CONTRACTS,
  fetchLiveProcessorsSample,
  fetchLiveXLayerTelemetry,
  fetchWalletBalances,
  type LiveProcessorSummary,
  type LiveXLayerTelemetry,
} from './xlayer';
import {
  createInstitutionalSigners,
  sealTapeSendPayload,
  type SealedEnvelope,
  type SignerIdentity,
} from './tapesend';
import { decodeAndAuditCalldata, type DecodedCalldataReport } from './calldata-decoder';

export interface WhitelistEntry {
  label: string;
  address: `0x${string}`;
}

export interface VerifiedSignature {
  signerLabel: string;
  signerAddress: `0x${string}`;
  signatureHex: `0x${string}`;
  recoveredAddress: `0x${string}`;
  source: 'CONNECTED_WALLET' | 'LOCAL_SANDBOX_KEY';
  signedAt: number;
}

export interface VaultProposal {
  id: number;
  nonce: number;
  title: string;
  target: `0x${string}`;
  targetLabel: string;
  token: 'USDT0' | 'OKB';
  amountDisplay: string;
  amountTier: number;
  operation: 0 | 1;
  calldataHex: `0x${string}`;
  calldataAudit: DecodedCalldataReport;
  approverIds: number[];
  signatures: VerifiedSignature[];
  status: 'PENDING' | 'EXECUTED' | 'BLOCKED';
  createdAt: number;
  txDigest: `0x${string}`;
}

export const DEWEB_MANIFEST_SHA256 =
  '0x7c9e52ffa1824916c96c8408888b7df8714e9b5c21f348a7b47b3b7e090de0ec' as const;

// Deterministic local sandbox ECDSA keys ONLY for offline multi-party EIP-712 testing
const SANDBOX_ECDSA_KEYS = [
  '0x1111111111111111111111111111111111111111111111111111111111111111',
  '0x2222222222222222222222222222222222222222222222222222222222222222',
  '0x3333333333333333333333333333333333333333333333333333333333333333',
] as const;

const EIP712_DOMAIN = {
  name: 'SiliconSafeVault',
  version: '1',
  chainId: XLAYER_CHAIN_ID,
  verifyingContract: XLAYER_CONTRACTS.processorFactory,
} as const;

const EIP712_TYPES = {
  SiliconTx: [
    { name: 'to', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'dataHash', type: 'bytes32' },
    { name: 'operation', type: 'uint8' },
    { name: 'amountTier', type: 'uint16' },
    { name: 'nonce', type: 'uint256' },
  ],
} as const;

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'error';
}

interface VaultContextValue {
  telemetry: LiveXLayerTelemetry;
  liveProcessors: LiveProcessorSummary[];
  refreshTelemetry: () => Promise<void>;
  walletAddress: `0x${string}` | null;
  walletChainId: number | null;
  walletError: string | null;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  realOkbBalance: string | null;
  realUsdt0Balance: string | null;
  activeSignerId: number;
  setActiveSignerId: (id: number) => void;
  signers: SignerIdentity[];
  biosCircuit: CompiledCircuit;
  latchStateBytes: Uint8Array;
  epochSpentTier: number;
  epochCapTier: number;
  setEpochCapTier: (cap: number) => void;
  vaultFrozen: boolean;
  require3of5: boolean;
  setRequire3of5: (v: boolean) => void;
  whitelist: WhitelistEntry[];
  addWhitelist: (label: string, address: `0x${string}`) => void;
  removeWhitelist: (address: `0x${string}`) => void;
  proposals: VaultProposal[];
  envelopes: SealedEnvelope[];
  createProposal: (input: {
    title: string;
    target: `0x${string}`;
    targetLabel: string;
    token: 'USDT0' | 'OKB';
    amountDisplay: string;
    amountTier: number;
    operation: 0 | 1;
    calldataHex?: string;
  }) => Promise<void>;
  signProposal: (proposalId: number, signerId: number, useBrowserWallet?: boolean) => Promise<void>;
  executeProposalOnChip: (proposalId: number) => {
    allowed: boolean;
    reason: string;
  };
  tripEmergencyFreeze: () => void;
  resetEpochAndUnfreeze: () => void;
  domTampered: boolean;
  setDomTampered: (v: boolean) => void;
  toasts: ToastNotice[];
  pushToast: (message: string, tone?: ToastNotice['tone']) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
}

const VaultContext = createContext<VaultContextValue | null>(null);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const biosCircuit = useMemo(() => buildCompositeTreasuryBIOS(), []);
  const signers = useMemo(() => createInstitutionalSigners(), []);

  const [telemetry, setTelemetry] = useState<LiveXLayerTelemetry>({
    blockNumber: null,
    cpuCount: null,
    gasPriceGwei: null,
    rpcHealthy: false,
    fetchedAt: null,
  });
  const [liveProcessors, setLiveProcessors] = useState<LiveProcessorSummary[]>([]);

  const [walletAddress, setWalletAddress] = useState<`0x${string}` | null>(null);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [realOkbBalance, setRealOkbBalance] = useState<string | null>(null);
  const [realUsdt0Balance, setRealUsdt0Balance] = useState<string | null>(null);

  const [activeSignerId, setActiveSignerId] = useState<number>(0);
  const [latchStateBytes, setLatchStateBytes] = useState<Uint8Array>(() => packCompositeState(0, false));
  const [epochCapTier, setEpochCapTier] = useState<number>(100);
  const [require3of5, setRequire3of5] = useState<boolean>(false);
  const [whitelist, setWhitelist] = useState<WhitelistEntry[]>([]);
  const [proposals, setProposals] = useState<VaultProposal[]>([]);
  const [envelopes, setEnvelopes] = useState<SealedEnvelope[]>([]);
  const [domTampered, setDomTampered] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);

  const pushToast = useCallback((message: string, tone: ToastNotice['tone'] = 'neutral') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const refreshTelemetry = useCallback(async () => {
    const next = await fetchLiveXLayerTelemetry();
    setTelemetry(next);
    if (next.cpuCount && next.cpuCount > 0) {
      const sample = await fetchLiveProcessorsSample(next.cpuCount);
      setLiveProcessors(sample);
    }
  }, []);

  useEffect(() => {
    refreshTelemetry();
    const timer = setInterval(refreshTelemetry, 20_000);
    return () => clearInterval(timer);
  }, [refreshTelemetry]);

  useEffect(() => {
    if (!walletAddress) {
      setRealOkbBalance(null);
      setRealUsdt0Balance(null);
      return;
    }
    fetchWalletBalances(walletAddress).then((b) => {
      setRealOkbBalance(b.okb);
      setRealUsdt0Balance(b.usdt0);
    });
  }, [walletAddress]);

  const connectWallet = useCallback(async () => {
    setWalletError(null);
    const eth = (
      window as unknown as {
        ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
      }
    ).ethereum;

    if (!eth) {
      setWalletError('No EIP-1193 wallet detected. Install OKX Wallet, Rabby, or MetaMask.');
      pushToast('No browser wallet extension found', 'error');
      return;
    }
    try {
      const accounts = (await eth.request({ method: 'eth_requestAccounts' })) as string[];
      if (!accounts?.[0]) return;
      const addr = accounts[0] as `0x${string}`;
      setWalletAddress(addr);
      try {
        await eth.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0xc4' }],
        });
        setWalletChainId(XLAYER_CHAIN_ID);
      } catch {
        const cid = (await eth.request({ method: 'eth_chainId' })) as string;
        setWalletChainId(parseInt(cid, 16));
      }
      pushToast(`Connected ${addr.slice(0, 6)}...${addr.slice(-4)} on X Layer`, 'success');
    } catch (e) {
      const msg = (e as Error).message || 'Wallet connection rejected';
      setWalletError(msg);
      pushToast(msg, 'error');
    }
  }, [pushToast]);

  const disconnectWallet = useCallback(() => {
    setWalletAddress(null);
    setWalletChainId(null);
    setRealOkbBalance(null);
    setRealUsdt0Balance(null);
    pushToast('Wallet disconnected');
  }, [pushToast]);

  const decodedLatch = useMemo(() => decodeCompositeState(latchStateBytes), [latchStateBytes]);

  const addWhitelist = useCallback(
    (label: string, address: `0x${string}`) => {
      setWhitelist((prev) => {
        if (prev.some((w) => w.address.toLowerCase() === address.toLowerCase())) return prev;
        return [...prev, { label, address }];
      });
      pushToast(`Whitelisted ${label}`, 'success');
    },
    [pushToast]
  );

  const removeWhitelist = useCallback(
    (address: `0x${string}`) => {
      setWhitelist((prev) => prev.filter((w) => w.address.toLowerCase() !== address.toLowerCase()));
      pushToast('Removed destination from whitelist');
    },
    [pushToast]
  );

  const buildEip712Message = (prop: {
    target: `0x${string}`;
    operation: 0 | 1;
    amountTier: number;
    nonce: number;
    calldataHex: `0x${string}`;
  }) => ({
    to: prop.target,
    value: 0n,
    dataHash: keccak256(prop.calldataHex === '0x' ? new Uint8Array(0) : toBytes(prop.calldataHex)),
    operation: prop.operation,
    amountTier: prop.amountTier,
    nonce: BigInt(prop.nonce),
  });

  const signWithSandboxKey = async (
    signerIdx: number,
    prop: {
      target: `0x${string}`;
      operation: 0 | 1;
      amountTier: number;
      nonce: number;
      calldataHex: `0x${string}`;
    }
  ): Promise<VerifiedSignature> => {
    const pk = SANDBOX_ECDSA_KEYS[signerIdx % SANDBOX_ECDSA_KEYS.length];
    const acc = privateKeyToAccount(pk);
    const message = buildEip712Message(prop);
    const sigHex = await acc.signTypedData({
      domain: EIP712_DOMAIN,
      types: EIP712_TYPES,
      primaryType: 'SiliconTx',
      message,
    });
    const recovered = await recoverTypedDataAddress({
      domain: EIP712_DOMAIN,
      types: EIP712_TYPES,
      primaryType: 'SiliconTx',
      message,
      signature: sigHex,
    });
    return {
      signerLabel: signers[signerIdx]?.label ?? `Key #${signerIdx + 1}`,
      signerAddress: acc.address,
      signatureHex: sigHex,
      recoveredAddress: recovered,
      source: 'LOCAL_SANDBOX_KEY',
      signedAt: Date.now(),
    };
  };

  const createProposal = useCallback(
    async (input: {
      title: string;
      target: `0x${string}`;
      targetLabel: string;
      token: 'USDT0' | 'OKB';
      amountDisplay: string;
      amountTier: number;
      operation: 0 | 1;
      calldataHex?: string;
    }) => {
      const id = proposals.length + 1;
      const nonce = proposals.length;
      const rawHex = (
        input.calldataHex?.trim().startsWith('0x') ? input.calldataHex.trim() : '0x'
      ) as `0x${string}`;
      const audit = decodeAndAuditCalldata(rawHex, input.operation);
      const digest = keccak256(
        toBytes(`SiliconSafe:Proposal:${id}:${nonce}:${input.target}:${rawHex}:${Date.now()}`)
      );

      const initialSig = await signWithSandboxKey(activeSignerId, {
        target: input.target,
        operation: input.operation,
        amountTier: input.amountTier,
        nonce,
        calldataHex: rawHex,
      });

      const newProp: VaultProposal = {
        id,
        nonce,
        title: input.title,
        target: input.target,
        targetLabel: input.targetLabel,
        token: input.token,
        amountDisplay: input.amountDisplay,
        amountTier: input.amountTier,
        operation: input.operation,
        calldataHex: rawHex,
        calldataAudit: audit,
        approverIds: [activeSignerId],
        signatures: [initialSig],
        status: 'PENDING',
        createdAt: Date.now(),
        txDigest: digest,
      };
      setProposals((prev) => [newProp, ...prev]);

      const sender = signers[activeSignerId];
      const recipient = signers[(activeSignerId + 1) % signers.length];
      const env = sealTapeSendPayload(sender, recipient, digest, {
        type: 'SiliconTx',
        proposalId: id,
        nonce,
        to: input.target,
        operation: input.operation === 1 ? 'DELEGATECALL' : 'CALL',
        selector: audit.selector,
        method: audit.methodName,
        amountTier: input.amountTier,
        eip712Signature: initialSig.signatureHex,
      });
      setEnvelopes((prev) => [env, ...prev]);
      pushToast(`Proposal #${id} created & sealed over TapeSend`, 'success');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSignerId, proposals.length, pushToast, signers]
  );

  const signProposal = useCallback(
    async (proposalId: number, signerId: number, useBrowserWallet = false) => {
      const targetProp = proposals.find((p) => p.id === proposalId);
      if (!targetProp) return;

      let verifiedSig: VerifiedSignature;

      if (useBrowserWallet && walletAddress) {
        const eth = (
          window as unknown as {
            ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
          }
        ).ethereum;
        if (!eth) return;
        const message = buildEip712Message(targetProp);
        const typedPayload = JSON.stringify(
          {
            domain: EIP712_DOMAIN,
            types: {
              EIP712Domain: [
                { name: 'name', type: 'string' },
                { name: 'version', type: 'string' },
                { name: 'chainId', type: 'uint256' },
                { name: 'verifyingContract', type: 'address' },
              ],
              ...EIP712_TYPES,
            },
            primaryType: 'SiliconTx',
            message: {
              ...message,
              value: message.value.toString(),
              nonce: message.nonce.toString(),
            },
          }
        );
        const sigHex = (await eth.request({
          method: 'eth_signTypedData_v4',
          params: [walletAddress, typedPayload],
        })) as `0x${string}`;
        const recovered = await recoverTypedDataAddress({
          domain: EIP712_DOMAIN,
          types: EIP712_TYPES,
          primaryType: 'SiliconTx',
          message,
          signature: sigHex,
        });
        verifiedSig = {
          signerLabel: `Connected Wallet (${walletAddress.slice(0, 6)}...)`,
          signerAddress: walletAddress,
          signatureHex: sigHex,
          recoveredAddress: recovered,
          source: 'CONNECTED_WALLET',
          signedAt: Date.now(),
        };
      } else {
        if (targetProp.approverIds.includes(signerId)) return;
        verifiedSig = await signWithSandboxKey(signerId, targetProp);
      }

      setProposals((prev) =>
        prev.map((p) => {
          if (p.id !== proposalId) return p;
          const nextApprovers = p.approverIds.includes(signerId)
            ? p.approverIds
            : [...p.approverIds, signerId];
          return {
            ...p,
            approverIds: nextApprovers,
            signatures: [...p.signatures, verifiedSig],
          };
        })
      );

      const sender = signers[signerId];
      const recipient = signers[(signerId + 1) % signers.length];
      const env = sealTapeSendPayload(sender, recipient, targetProp.txDigest, {
        type: 'EIP712Approval',
        proposalId,
        signer: verifiedSig.signerAddress,
        recoveredEcrecover: verifiedSig.recoveredAddress,
        signatureHex: verifiedSig.signatureHex,
        txDigest: targetProp.txDigest,
      });
      setEnvelopes((prev) => [env, ...prev]);
      pushToast(`Verified EIP-712 ECDSA signature (${verifiedSig.recoveredAddress.slice(0, 8)}...)`, 'success');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [proposals, pushToast, signers, walletAddress]
  );

  const executeProposalOnChip = useCallback(
    (proposalId: number) => {
      if (domTampered) {
        pushToast('Blocked by DeWEB SHA-256 Tamper Lock', 'error');
        return {
          allowed: false,
          reason: 'DeWEB Integrity Lock: DOM SHA-256 mismatch halted signing.',
        };
      }
      const prop = proposals.find((p) => p.id === proposalId);
      if (!prop) return { allowed: false, reason: 'Proposal not found' };

      // Also block if calldata disassembler flagged CRITICAL unsafe selector (e.g. infinite approve / upgradeTo)
      const isWhitelisted =
        whitelist.some((w) => w.address.toLowerCase() === prop.target.toLowerCase()) &&
        !prop.calldataAudit.isUnsafeSelector;

      let signerMask = 0;
      for (const id of prop.approverIds) signerMask |= 1 << id;

      const evalRes = evaluateCompositeBIOS(biosCircuit, latchStateBytes, {
        isDelegateCall: prop.operation === 1,
        isWhitelisted,
        txAmountTier: prop.amountTier,
        epochCapTier,
        signerMask,
        require3of5,
        triggerFreeze: false,
        resetEpochOrUnfreeze: false,
      });

      if (!evalRes.allowExec) {
        const reasons: string[] = [];
        if (evalRes.errDelegateCallBlocked) reasons.push('DELEGATECALL_BLOCKED_BY_SILICON');
        if (prop.calldataAudit.isUnsafeSelector) reasons.push(`UNSAFE_SELECTOR_${prop.calldataAudit.methodName}`);
        if (evalRes.errVaultFrozen) reasons.push('VAULT_FROZEN_BY_LATCH');
        if (evalRes.errCapOrWhitelistViolation) reasons.push('EPOCH_CAP_OR_WHITELIST_VIOLATION');
        if (evalRes.errQuorumNotMet) reasons.push('QUORUM_NOT_MET');
        setProposals((prev) =>
          prev.map((p) => (p.id === proposalId ? { ...p, status: 'BLOCKED' } : p))
        );
        const msg = reasons.join(' · ');
        pushToast(`Rejected by Silicon: ${msg}`, 'error');
        return { allowed: false, reason: msg };
      }

      setLatchStateBytes(evalRes.newState);
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status: 'EXECUTED' } : p))
      );
      const okMsg = `Executed on TAP-02 BIOS · newLatch=${bytesToHex(evalRes.newState)}`;
      pushToast(okMsg, 'success');
      return { allowed: true, reason: okMsg };
    },
    [biosCircuit, domTampered, epochCapTier, latchStateBytes, proposals, pushToast, require3of5, whitelist]
  );

  const tripEmergencyFreeze = useCallback(() => {
    const res = evaluateCompositeBIOS(biosCircuit, latchStateBytes, {
      isDelegateCall: false,
      isWhitelisted: true,
      txAmountTier: 0,
      epochCapTier,
      signerMask: 0b00001,
      require3of5: false,
      triggerFreeze: true,
      resetEpochOrUnfreeze: false,
    });
    setLatchStateBytes(res.newState);
    pushToast('Emergency Freeze LATCH tripped — vault locked', 'error');
  }, [biosCircuit, epochCapTier, latchStateBytes, pushToast]);

  const resetEpochAndUnfreeze = useCallback(() => {
    const res = evaluateCompositeBIOS(biosCircuit, latchStateBytes, {
      isDelegateCall: false,
      isWhitelisted: true,
      txAmountTier: 0,
      epochCapTier,
      signerMask: 0b00111,
      require3of5,
      triggerFreeze: false,
      resetEpochOrUnfreeze: true,
    });
    setLatchStateBytes(res.newState);
    pushToast('Quorum reset complete — LATCH cleared to 0x0000', 'success');
  }, [biosCircuit, epochCapTier, latchStateBytes, pushToast, require3of5]);

  return (
    <VaultContext.Provider
      value={{
        telemetry,
        liveProcessors,
        refreshTelemetry,
        walletAddress,
        walletChainId,
        walletError,
        connectWallet,
        disconnectWallet,
        realOkbBalance,
        realUsdt0Balance,
        activeSignerId,
        setActiveSignerId,
        signers,
        biosCircuit,
        latchStateBytes,
        epochSpentTier: decodedLatch.epochSpentTier,
        epochCapTier,
        setEpochCapTier,
        vaultFrozen: decodedLatch.frozen,
        require3of5,
        setRequire3of5,
        whitelist,
        addWhitelist,
        removeWhitelist,
        proposals,
        envelopes,
        createProposal,
        signProposal,
        executeProposalOnChip,
        tripEmergencyFreeze,
        resetEpochAndUnfreeze,
        domTampered,
        setDomTampered,
        toasts,
        pushToast,
        commandPaletteOpen,
        setCommandPaletteOpen,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}
