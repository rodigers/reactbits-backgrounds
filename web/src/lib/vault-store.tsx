'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { concatHex, keccak256, recoverTypedDataAddress, toBytes } from 'viem';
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
  SILICON_VAULT_ABI,
  XLAYER_CHAIN_ID,
  XLAYER_CONTRACTS,
  fetchDeployedVaults,
  fetchLiveProcessorsSample,
  fetchLiveXLayerTelemetry,
  fetchOnChainVaultState,
  fetchWalletBalances,
  getBrowserWalletClient,
  xLayerClient,
  type LiveProcessorSummary,
  type LiveXLayerTelemetry,
  type OnChainVaultState,
} from './xlayer';
import {
  createInstitutionalSigners,
  sealTapeSendPayload,
  type SealedEnvelope,
  type SignerIdentity,
} from './tapesend';
import { decodeAndAuditCalldata, type DecodedCalldataReport } from './calldata-decoder';

export type ExecutionMode = 'mainnet' | 'sandbox';
export type PlanId = 'starter' | 'growth' | 'institutional';
export type BillingCycle = 'annual' | 'monthly';

export interface ActivePlanSelection {
  plan: PlanId;
  billing: BillingCycle;
  activated: boolean;
}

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
  onChainTxHash?: `0x${string}`;
}

export const DEWEB_MANIFEST_SHA256 =
  '0x7c9e52ffa1824916c96c8408888b7df8714e9b5c21f348a7b47b3b7e090de0ec' as const;

// Deterministic local sandbox ECDSA keys ONLY for offline Gasless Sandbox testing
const SANDBOX_ECDSA_KEYS = [
  '0x1111111111111111111111111111111111111111111111111111111111111111',
  '0x2222222222222222222222222222222222222222222222222222222222222222',
  '0x3333333333333333333333333333333333333333333333333333333333333333',
] as const;

const EIP712_TX_TYPES = {
  SiliconTx: [
    { name: 'to', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'dataHash', type: 'bytes32' },
    { name: 'operation', type: 'uint8' },
    { name: 'amountTier', type: 'uint16' },
    { name: 'nonce', type: 'uint256' },
  ],
} as const;

const EIP712_WHITELIST_TYPES = {
  WhitelistUpdate: [
    { name: 'target', type: 'address' },
    { name: 'allowed', type: 'bool' },
    { name: 'nonce', type: 'uint256' },
  ],
} as const;

const EIP712_RESET_TYPES = {
  ResetEpochAndUnfreeze: [{ name: 'nonce', type: 'uint256' }],
} as const;

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'error';
}

export interface OnChainActionResult {
  allowed: boolean;
  reason: string;
  txHash?: `0x${string}`;
}

interface VaultContextValue {
  executionMode: ExecutionMode;
  setExecutionMode: (mode: ExecutionMode) => void;
  activePlan: ActivePlanSelection;
  setActivePlan: (next: ActivePlanSelection) => void;
  deployedVaults: `0x${string}`[];
  activeVaultAddress: `0x${string}`;
  setActiveVaultAddress: (addr: `0x${string}`) => void;
  onChainVaultState: OnChainVaultState | null;
  refreshOnChainVault: () => Promise<void>;
  refreshDeployedVaults: () => Promise<void>;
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
  executeProposalOnChip: (proposalId: number) => OnChainActionResult;
  executeProposalOnChain: (proposalId: number) => Promise<OnChainActionResult>;
  tripEmergencyFreeze: () => void;
  tripEmergencyFreezeOnChain: () => Promise<OnChainActionResult>;
  resetEpochAndUnfreeze: () => void;
  resetEpochOnChain: () => Promise<OnChainActionResult>;
  updateWhitelistOnChain: (target: `0x${string}`, allowed: boolean) => Promise<OnChainActionResult>;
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

  const [executionMode, setExecutionModeState] = useState<ExecutionMode>('mainnet');
  const [activePlan, setActivePlan] = useState<ActivePlanSelection>({
    plan: 'growth',
    billing: 'annual',
    activated: false,
  });

  const [deployedVaults, setDeployedVaults] = useState<`0x${string}`[]>([
    XLAYER_CONTRACTS.genesisVault,
  ]);
  const [activeVaultAddress, setActiveVaultAddress] = useState<`0x${string}`>(
    XLAYER_CONTRACTS.genesisVault
  );
  const [onChainVaultState, setOnChainVaultState] = useState<OnChainVaultState | null>(null);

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
  const [latchStateBytes, setLatchStateBytes] = useState<Uint8Array>(() =>
    packCompositeState(0, false)
  );
  const [epochCapTier, setEpochCapTier] = useState<number>(100);
  const [require3of5, setRequire3of5] = useState<boolean>(false);
  const [whitelist, setWhitelist] = useState<WhitelistEntry[]>([
    { label: 'X Layer USDT0 Contract', address: XLAYER_CONTRACTS.usdt0 },
  ]);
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
    }, 4200);
  }, []);

  const setExecutionMode = useCallback(
    (mode: ExecutionMode) => {
      setExecutionModeState(mode);
      pushToast(
        mode === 'mainnet'
          ? 'Live X Layer Mainnet mode (Chain ID 196)'
          : 'Gasless Sandbox mode (zero-gas simulation)',
        'neutral'
      );
    },
    [pushToast]
  );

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

  const refreshDeployedVaults = useCallback(async () => {
    const list = await fetchDeployedVaults();
    setDeployedVaults(list);
  }, []);

  const refreshOnChainVault = useCallback(async () => {
    const state = await fetchOnChainVaultState(activeVaultAddress);
    if (state) setOnChainVaultState(state);
  }, [activeVaultAddress]);

  useEffect(() => {
    refreshTelemetry();
    refreshDeployedVaults();
    const timer = setInterval(refreshTelemetry, 20_000);
    return () => clearInterval(timer);
  }, [refreshTelemetry, refreshDeployedVaults]);

  useEffect(() => {
    refreshOnChainVault();
  }, [refreshOnChainVault]);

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
    try {
      const { address } = await getBrowserWalletClient();
      setWalletAddress(address);
      setWalletChainId(XLAYER_CHAIN_ID);
      pushToast(`Connected ${address.slice(0, 6)}...${address.slice(-4)} on X Layer`, 'success');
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

  const activeEip712Domain = useMemo(
    () => ({
      name: 'SiliconSafeVault',
      version: '1',
      chainId: XLAYER_CHAIN_ID,
      verifyingContract: activeVaultAddress,
    }),
    [activeVaultAddress]
  );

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
    dataHash: keccak256(
      prop.calldataHex === '0x' ? new Uint8Array(0) : toBytes(prop.calldataHex)
    ),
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
      domain: activeEip712Domain,
      types: EIP712_TX_TYPES,
      primaryType: 'SiliconTx',
      message,
    });
    const recovered = await recoverTypedDataAddress({
      domain: activeEip712Domain,
      types: EIP712_TX_TYPES,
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
      const propNonce =
        executionMode === 'mainnet' && onChainVaultState
          ? onChainVaultState.nonce
          : proposals.length;
      const rawHex = (
        input.calldataHex?.trim().startsWith('0x') ? input.calldataHex.trim() : '0x'
      ) as `0x${string}`;
      const audit = decodeAndAuditCalldata(rawHex, input.operation);
      const digest = keccak256(
        toBytes(`SiliconSafe:Proposal:${id}:${propNonce}:${input.target}:${rawHex}:${Date.now()}`)
      );

      let initialSig: VerifiedSignature | null = null;
      if (executionMode === 'sandbox') {
        initialSig = await signWithSandboxKey(activeSignerId, {
          target: input.target,
          operation: input.operation,
          amountTier: input.amountTier,
          nonce: propNonce,
          calldataHex: rawHex,
        });
      }

      const newProp: VaultProposal = {
        id,
        nonce: propNonce,
        title: input.title,
        target: input.target,
        targetLabel: input.targetLabel,
        token: input.token,
        amountDisplay: input.amountDisplay,
        amountTier: input.amountTier,
        operation: input.operation,
        calldataHex: rawHex,
        calldataAudit: audit,
        approverIds: initialSig ? [activeSignerId] : [],
        signatures: initialSig ? [initialSig] : [],
        status: 'PENDING',
        createdAt: Date.now(),
        txDigest: digest,
      };
      setProposals((prev) => [newProp, ...prev]);

      const sender = signers[activeSignerId];
      const recipient = signers[(activeSignerId + 1) % signers.length];
      const env = sealTapeSendPayload(sender, recipient, digest, {
        type: 'SiliconTx',
        vault: activeVaultAddress,
        proposalId: id,
        nonce: propNonce,
        to: input.target,
        operation: input.operation === 1 ? 'DELEGATECALL' : 'CALL',
        selector: audit.selector,
        method: audit.methodName,
        amountTier: input.amountTier,
        eip712Signature: initialSig?.signatureHex ?? 'pending_wallet_signature',
      });
      setEnvelopes((prev) => [env, ...prev]);
      pushToast(
        executionMode === 'mainnet'
          ? `Mainnet Proposal #${id} queued (nonce ${propNonce}) — sign with wallet to submit`
          : `Sandbox Proposal #${id} created & sealed over TapeSend`,
        'success'
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSignerId, activeVaultAddress, executionMode, onChainVaultState, proposals.length, pushToast, signers]
  );

  const signProposal = useCallback(
    async (proposalId: number, signerId: number, useBrowserWallet = false) => {
      const targetProp = proposals.find((p) => p.id === proposalId);
      if (!targetProp) return;

      let verifiedSig: VerifiedSignature;

      if (useBrowserWallet || executionMode === 'mainnet') {
        const { walletClient, address } = await getBrowserWalletClient();
        setWalletAddress(address);
        setWalletChainId(XLAYER_CHAIN_ID);

        const message = buildEip712Message(targetProp);
        const sigHex = await walletClient.signTypedData({
          account: address,
          domain: activeEip712Domain,
          types: EIP712_TX_TYPES,
          primaryType: 'SiliconTx',
          message,
        });
        const recovered = await recoverTypedDataAddress({
          domain: activeEip712Domain,
          types: EIP712_TX_TYPES,
          primaryType: 'SiliconTx',
          message,
          signature: sigHex,
        });
        verifiedSig = {
          signerLabel: `Connected Wallet (${address.slice(0, 6)}...)`,
          signerAddress: address,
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
          const dedupedSigs = p.signatures.filter(
            (s) => s.recoveredAddress.toLowerCase() !== verifiedSig.recoveredAddress.toLowerCase()
          );
          return {
            ...p,
            approverIds: nextApprovers,
            signatures: [...dedupedSigs, verifiedSig],
          };
        })
      );

      const sender = signers[signerId];
      const recipient = signers[(signerId + 1) % signers.length];
      const env = sealTapeSendPayload(sender, recipient, targetProp.txDigest, {
        type: 'EIP712Approval',
        vault: activeVaultAddress,
        proposalId,
        signer: verifiedSig.signerAddress,
        recoveredEcrecover: verifiedSig.recoveredAddress,
        signatureHex: verifiedSig.signatureHex,
        txDigest: targetProp.txDigest,
      });
      setEnvelopes((prev) => [env, ...prev]);
      pushToast(
        `Verified EIP-712 ECDSA signature (${verifiedSig.recoveredAddress.slice(0, 8)}...)`,
        'success'
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeEip712Domain, activeVaultAddress, executionMode, proposals, pushToast, signers]
  );

  const executeProposalOnChip = useCallback(
    (proposalId: number): OnChainActionResult => {
      if (domTampered) {
        pushToast('Blocked by DeWEB SHA-256 Tamper Lock', 'error');
        return {
          allowed: false,
          reason: 'DeWEB Integrity Lock: DOM SHA-256 mismatch halted signing.',
        };
      }
      const prop = proposals.find((p) => p.id === proposalId);
      if (!prop) return { allowed: false, reason: 'Proposal not found' };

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
        if (prop.calldataAudit.isUnsafeSelector)
          reasons.push(`UNSAFE_SELECTOR_${prop.calldataAudit.methodName}`);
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
      const okMsg = `Sandbox Executed on TAP-02 BIOS · newLatch=${bytesToHex(evalRes.newState)}`;
      pushToast(okMsg, 'success');
      return { allowed: true, reason: okMsg };
    },
    [biosCircuit, domTampered, epochCapTier, latchStateBytes, proposals, pushToast, require3of5, whitelist]
  );

  const executeProposalOnChain = useCallback(
    async (proposalId: number): Promise<OnChainActionResult> => {
      if (domTampered) {
        return { allowed: false, reason: 'DeWEB SHA-256 Tamper Lock halted on-chain submission.' };
      }
      const prop = proposals.find((p) => p.id === proposalId);
      if (!prop) return { allowed: false, reason: 'Proposal not found.' };
      if (prop.signatures.length === 0) {
        return {
          allowed: false,
          reason: 'Sign the proposal with your connected wallet first before submitting on-chain.',
        };
      }
      try {
        const { walletClient, address } = await getBrowserWalletClient();
        setWalletAddress(address);

        const sortedSigs = [...prop.signatures]
          .sort((a, b) => (BigInt(a.recoveredAddress) < BigInt(b.recoveredAddress) ? -1 : 1))
          .map((s) => s.signatureHex);
        const packed = concatHex(sortedSigs);

        const txHash = await walletClient.writeContract({
          account: address,
          chain: walletClient.chain,
          address: activeVaultAddress,
          abi: SILICON_VAULT_ABI,
          functionName: 'executeProposal',
          args: [prop.target, 0n, prop.calldataHex, prop.operation, prop.amountTier, packed],
        });
        await xLayerClient.waitForTransactionReceipt({ hash: txHash });
        setProposals((prev) =>
          prev.map((p) =>
            p.id === proposalId ? { ...p, status: 'EXECUTED', onChainTxHash: txHash } : p
          )
        );
        await refreshOnChainVault();
        const msg = `Confirmed on X Layer Mainnet: ${txHash}`;
        pushToast('Vault proposal executed on X Layer Mainnet', 'success');
        return { allowed: true, reason: msg, txHash };
      } catch (e) {
        const msg =
          (e as { shortMessage?: string; message?: string }).shortMessage || (e as Error).message;
        pushToast(`On-chain execution reverted: ${msg}`, 'error');
        return { allowed: false, reason: msg };
      }
    },
    [activeVaultAddress, domTampered, proposals, pushToast, refreshOnChainVault]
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
    pushToast('Sandbox Emergency Freeze LATCH tripped — vault locked', 'error');
  }, [biosCircuit, epochCapTier, latchStateBytes, pushToast]);

  const tripEmergencyFreezeOnChain = useCallback(async (): Promise<OnChainActionResult> => {
    try {
      const { walletClient, address } = await getBrowserWalletClient();
      setWalletAddress(address);
      const txHash = await walletClient.writeContract({
        account: address,
        chain: walletClient.chain,
        address: activeVaultAddress,
        abi: SILICON_VAULT_ABI,
        functionName: 'tripEmergencyFreeze',
      });
      await xLayerClient.waitForTransactionReceipt({ hash: txHash });
      await refreshOnChainVault();
      pushToast('On-chain Emergency Freeze LATCH tripped on X Layer', 'error');
      return { allowed: true, reason: `Emergency Freeze confirmed: ${txHash}`, txHash };
    } catch (e) {
      const msg =
        (e as { shortMessage?: string; message?: string }).shortMessage || (e as Error).message;
      pushToast(`Freeze failed: ${msg}`, 'error');
      return { allowed: false, reason: msg };
    }
  }, [activeVaultAddress, pushToast, refreshOnChainVault]);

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
    pushToast('Sandbox quorum reset complete — LATCH cleared to 0x0000', 'success');
  }, [biosCircuit, epochCapTier, latchStateBytes, pushToast, require3of5]);

  const resetEpochOnChain = useCallback(async (): Promise<OnChainActionResult> => {
    try {
      const { walletClient, address } = await getBrowserWalletClient();
      setWalletAddress(address);
      const currentNonce = BigInt(onChainVaultState?.nonce ?? 0);
      const sigHex = await walletClient.signTypedData({
        account: address,
        domain: activeEip712Domain,
        types: EIP712_RESET_TYPES,
        primaryType: 'ResetEpochAndUnfreeze',
        message: { nonce: currentNonce },
      });
      const txHash = await walletClient.writeContract({
        account: address,
        chain: walletClient.chain,
        address: activeVaultAddress,
        abi: SILICON_VAULT_ABI,
        functionName: 'resetEpochAndUnfreeze',
        args: [sigHex],
      });
      await xLayerClient.waitForTransactionReceipt({ hash: txHash });
      await refreshOnChainVault();
      pushToast('On-chain epoch reset & unfreeze confirmed on X Layer', 'success');
      return { allowed: true, reason: `Reset & Unfreeze confirmed: ${txHash}`, txHash };
    } catch (e) {
      const msg =
        (e as { shortMessage?: string; message?: string }).shortMessage || (e as Error).message;
      pushToast(`Reset failed: ${msg}`, 'error');
      return { allowed: false, reason: msg };
    }
  }, [activeEip712Domain, activeVaultAddress, onChainVaultState, pushToast, refreshOnChainVault]);

  const updateWhitelistOnChain = useCallback(
    async (target: `0x${string}`, allowed: boolean): Promise<OnChainActionResult> => {
      try {
        const { walletClient, address } = await getBrowserWalletClient();
        setWalletAddress(address);
        const currentNonce = BigInt(onChainVaultState?.nonce ?? 0);
        const sigHex = await walletClient.signTypedData({
          account: address,
          domain: activeEip712Domain,
          types: EIP712_WHITELIST_TYPES,
          primaryType: 'WhitelistUpdate',
          message: { target, allowed, nonce: currentNonce },
        });
        const txHash = await walletClient.writeContract({
          account: address,
          chain: walletClient.chain,
          address: activeVaultAddress,
          abi: SILICON_VAULT_ABI,
          functionName: 'updateWhitelistWithQuorum',
          args: [target, allowed, sigHex],
        });
        await xLayerClient.waitForTransactionReceipt({ hash: txHash });
        if (allowed) {
          addWhitelist(`On-Chain (${target.slice(0, 6)}...)`, target);
        } else {
          removeWhitelist(target);
        }
        await refreshOnChainVault();
        pushToast('On-chain whitelist updated on X Layer Mainnet', 'success');
        return { allowed: true, reason: `Whitelist updated on X Layer: ${txHash}`, txHash };
      } catch (e) {
        const msg =
          (e as { shortMessage?: string; message?: string }).shortMessage || (e as Error).message;
        pushToast(`Whitelist tx failed: ${msg}`, 'error');
        return { allowed: false, reason: msg };
      }
    },
    [
      activeEip712Domain,
      activeVaultAddress,
      addWhitelist,
      onChainVaultState,
      pushToast,
      refreshOnChainVault,
      removeWhitelist,
    ]
  );

  return (
    <VaultContext.Provider
      value={{
        executionMode,
        setExecutionMode,
        activePlan,
        setActivePlan,
        deployedVaults,
        activeVaultAddress,
        setActiveVaultAddress,
        onChainVaultState,
        refreshOnChainVault,
        refreshDeployedVaults,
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
        epochSpentTier:
          executionMode === 'mainnet' && onChainVaultState
            ? onChainVaultState.epochSpentTier
            : decodedLatch.epochSpentTier,
        epochCapTier:
          executionMode === 'mainnet' && onChainVaultState
            ? onChainVaultState.epochCapTier
            : epochCapTier,
        setEpochCapTier,
        vaultFrozen:
          executionMode === 'mainnet' && onChainVaultState
            ? onChainVaultState.frozen
            : decodedLatch.frozen,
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
        executeProposalOnChain,
        tripEmergencyFreeze,
        tripEmergencyFreezeOnChain,
        resetEpochAndUnfreeze,
        resetEpochOnChain,
        updateWhitelistOnChain,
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
