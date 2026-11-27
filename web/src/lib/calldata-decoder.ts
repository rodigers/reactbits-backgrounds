/**
 * Real EVM Calldata Disassembler & Blind-Signing Risk Analyzer
 * Decodes common institutional treasury selectors (ERC-20 transfer/approve/transferFrom,
 * proxy upgradeTo/upgradeToAndCall, Safe setFallbackHandler/execTransaction) and flags
 * blind-signing threats before feeding boolean risk signals into TAP-02 policy circuits.
 */

import { decodeFunctionData, formatUnits, parseAbi } from 'viem';

const KNOWN_ABI = parseAbi([
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)',
  'function upgradeTo(address newImplementation)',
  'function upgradeToAndCall(address newImplementation, bytes data)',
  'function setFallbackHandler(address handler)',
]);

export type RiskLevel = 'SAFE' | 'MODERATE' | 'CRITICAL';

export interface DecodedCalldataReport {
  selector: string;
  methodName: string;
  signature: string;
  args: Array<{ name: string; value: string }>;
  riskLevel: RiskLevel;
  isUnsafeSelector: boolean;
  warnings: string[];
  summary: string;
}

const MAX_UINT256_HALF = 1n << 250n;

export function decodeAndAuditCalldata(
  calldataHex: string,
  operation: 0 | 1 = 0
): DecodedCalldataReport {
  const clean = calldataHex.trim();
  const warnings: string[] = [];
  let isUnsafeSelector = false;

  if (operation === 1) {
    warnings.push('DELEGATECALL (0x01) executes target code inside the Vault storage context.');
  }

  if (!clean || clean === '0x' || clean.length < 10) {
    const riskLevel: RiskLevel = operation === 1 ? 'CRITICAL' : 'SAFE';
    return {
      selector: '0x00000000',
      methodName: 'Native Transfer',
      signature: 'receive() / native OKB transfer',
      args: [],
      riskLevel,
      isUnsafeSelector: false,
      warnings,
      summary:
        operation === 1
          ? 'Bare DELEGATECALL with empty calldata — critical storage hijack risk.'
          : 'Standard native value transfer with empty calldata.',
    };
  }

  const selector = clean.slice(0, 10).toLowerCase();

  try {
    const decoded = decodeFunctionData({
      abi: KNOWN_ABI,
      data: clean as `0x${string}`,
    });

    if (decoded.functionName === 'transfer') {
      const [to, amount] = decoded.args;
      return {
        selector,
        methodName: 'ERC20.transfer',
        signature: 'transfer(address to, uint256 amount)',
        args: [
          { name: 'to', value: to },
          { name: 'amount (6 dec)', value: `${formatUnits(amount, 6)} (${amount.toString()})` },
        ],
        riskLevel: operation === 1 ? 'CRITICAL' : 'SAFE',
        isUnsafeSelector: false,
        warnings,
        summary: `Direct ERC-20 token transfer to ${to.slice(0, 10)}...`,
      };
    }

    if (decoded.functionName === 'approve') {
      const [spender, amount] = decoded.args;
      const isInfinite = amount >= MAX_UINT256_HALF;
      if (isInfinite) {
        isUnsafeSelector = true;
        warnings.push('Infinite / unbounded ERC-20 allowance exposes entire vault token balance.');
      }
      return {
        selector,
        methodName: 'ERC20.approve',
        signature: 'approve(address spender, uint256 amount)',
        args: [
          { name: 'spender', value: spender },
          { name: 'allowance', value: isInfinite ? 'UNLIMITED (uint256.max)' : formatUnits(amount, 6) },
        ],
        riskLevel: operation === 1 || isInfinite ? 'CRITICAL' : 'MODERATE',
        isUnsafeSelector,
        warnings,
        summary: isInfinite
          ? `CRITICAL: Unbounded token approval granted to ${spender.slice(0, 10)}...`
          : `Bounded ERC-20 approval to ${spender.slice(0, 10)}...`,
      };
    }

    if (decoded.functionName === 'transferFrom') {
      const [from, to, amount] = decoded.args;
      return {
        selector,
        methodName: 'ERC20.transferFrom',
        signature: 'transferFrom(address from, address to, uint256 amount)',
        args: [
          { name: 'from', value: from },
          { name: 'to', value: to },
          { name: 'amount', value: formatUnits(amount, 6) },
        ],
        riskLevel: operation === 1 ? 'CRITICAL' : 'MODERATE',
        isUnsafeSelector: false,
        warnings,
        summary: `ERC-20 transferFrom moving funds to ${to.slice(0, 10)}...`,
      };
    }

    if (
      decoded.functionName === 'upgradeTo' ||
      decoded.functionName === 'upgradeToAndCall' ||
      decoded.functionName === 'setFallbackHandler'
    ) {
      isUnsafeSelector = true;
      const targetAddr = String(decoded.args[0]);
      warnings.push(
        `Implementation / fallback mutation (${decoded.functionName}) can seize full control of vault storage.`
      );
      return {
        selector,
        methodName: decoded.functionName,
        signature: `${decoded.functionName}(address, ...)`,
        args: [{ name: 'targetContract', value: targetAddr }],
        riskLevel: 'CRITICAL',
        isUnsafeSelector: true,
        warnings,
        summary: `CRITICAL: Proxy implementation or fallback hijack targeting ${targetAddr.slice(0, 10)}...`,
      };
    }
  } catch {
    // Unknown / unverified selector
  }

  isUnsafeSelector = true;
  warnings.push(`Unrecognized 4-byte selector (${selector}) — blind-signing hazard.`);
  return {
    selector,
    methodName: 'Unknown Contract Call',
    signature: `${selector}(bytes)`,
    args: [{ name: 'rawCalldataBytes', value: `${(clean.length - 2) / 2} bytes` }],
    riskLevel: operation === 1 ? 'CRITICAL' : 'MODERATE',
    isUnsafeSelector,
    warnings,
    summary: `Opaque contract invocation (${selector}) flagged as unverified selector.`,
  };
}

export const CALLDATA_PRESETS = [
  {
    id: 'native-okb',
    label: 'Native OKB Settlement (Empty Calldata)',
    calldata: '0x',
    operation: 0 as const,
  },
  {
    id: 'erc20-transfer',
    label: 'ERC-20 USDT0 Transfer (25,000 USDT0)',
    calldata:
      '0xa9059cbb0000000000000000000000006d8dea42111ab542d32584af42b05e048033c36b00000000000000000000000000000000000000000000000000000005d21dba00',
    operation: 0 as const,
  },
  {
    id: 'infinite-approve',
    label: 'Dangerous: Infinite ERC-20 Approve (uint256.max)',
    calldata:
      '0x095ea7b3000000000000000000000000999999cf1046e68e36e1aa2e0e07105eddd1f08effffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    operation: 0 as const,
  },
  {
    id: 'bybit-upgrade',
    label: 'Attack: Proxy upgradeTo() + DELEGATECALL Hijack',
    calldata:
      '0x3659cfe6000000000000000000000000999999cf1046e68e36e1aa2e0e07105eddd1f08e',
    operation: 1 as const,
  },
] as const;
