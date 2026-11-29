import { buildCompositeTreasuryBIOS, type CompositeInputParams } from '@circuits/index';

/** The real 392-gate vault BIOS, compiled once. Every landing demo evaluates this circuit. */
export const BIOS = buildCompositeTreasuryBIOS();

export interface Scenario {
  id: string;
  label: string;
  note: string;
  spent: number;
  frozen: boolean;
  params: CompositeInputParams;
}

const base: CompositeInputParams = {
  isDelegateCall: false,
  isWhitelisted: true,
  txAmountTier: 25,
  epochCapTier: 140,
  signerMask: 0b00111,
  require3of5: true,
  triggerFreeze: false,
  resetEpochOrUnfreeze: false,
};

export const SCENARIOS: Scenario[] = [
  {
    id: 'payout',
    label: 'Routine payout',
    note: '3 of 5 signed, known address, under the cap.',
    spent: 12,
    frozen: false,
    params: base,
  },
  {
    id: 'proxy',
    label: 'Proxy upgrade via DELEGATECALL',
    note: 'The Bybit pattern: a signed call that rewrites the wallet logic.',
    spent: 12,
    frozen: false,
    params: { ...base, isDelegateCall: true },
  },
  {
    id: 'drain',
    label: 'Drain past the epoch cap',
    note: 'Valid signatures, but the epoch register is almost full.',
    spent: 120,
    frozen: false,
    params: { ...base, txAmountTier: 60 },
  },
  {
    id: 'stranger',
    label: 'Unknown destination',
    note: 'Funds headed to an address that is not on the whitelist.',
    spent: 12,
    frozen: false,
    params: { ...base, isWhitelisted: false },
  },
  {
    id: 'quorum',
    label: 'Only 2 of 5 signed',
    note: 'The vault requires 3 of 5 and only two keys signed.',
    spent: 12,
    frozen: false,
    params: { ...base, signerMask: 0b00011 },
  },
  {
    id: 'frozen',
    label: 'Frozen by one signer',
    note: 'Any single signer can latch the freeze. Nothing moves until a quorum resets it.',
    spent: 12,
    frozen: true,
    params: base,
  },
];
