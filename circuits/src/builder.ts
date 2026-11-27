/**
 * High-Level Boolean & Sequential Gate Synthesizer -> TAP-02 NAND/LATCH Netlist
 * Produces strictly well-formed, minimized NAND/LATCH TAP-02 binary netlists.
 */

import {
  OP_LATCH,
  OP_NAND,
  type NetlistRecord,
  encodeNetlist,
  decodeAndValidateNetlist,
  sha256Hex,
  bytesToHex,
} from './tap02.ts';

export const SIG_ZERO = 0;
export const SIG_ONE = 1;

export interface CompiledCircuit {
  name: string;
  slug: string;
  description: string;
  nIn: number;
  nOut: number;
  nState: number;
  gateCount: number;
  nandCount: number;
  latchCount: number;
  netlist: Uint8Array;
  netlistHex: `0x${string}`;
  netlistSha256: `0x${string}`;
  inputLabels: string[];
  outputLabels: string[];
  latchLabels: string[];
}

export class NetlistBuilder {
  private readonly nIn: number;
  private readonly records: NetlistRecord[] = [];
  private nextSig: number;
  private readonly latchRecordIndices: number[] = [];

  constructor(nIn: number) {
    this.nIn = nIn;
    this.nextSig = 2 + nIn;
  }

  input(i: number): number {
    if (i < 0 || i >= this.nIn) throw new Error(`Input index ${i} out of range [0, ${this.nIn})`);
    return 2 + i;
  }

  inputBus(start: number, width: number): number[] {
    const bus: number[] = [];
    for (let i = 0; i < width; i++) bus.push(this.input(start + i));
    return bus;
  }

  nand(a: number, b: number): number {
    const sig = this.nextSig++;
    this.records.push({ op: OP_NAND, a, b });
    return sig;
  }

  latch(initialD: number = SIG_ZERO): { sig: number; handle: number } {
    const sig = this.nextSig++;
    const recIdx = this.records.length;
    this.records.push({ op: OP_LATCH, d: initialD });
    this.latchRecordIndices.push(recIdx);
    return { sig, handle: recIdx };
  }

  wireLatch(handle: number, dSignal: number): void {
    const rec = this.records[handle];
    if (!rec || rec.op !== OP_LATCH) throw new Error('Invalid latch handle');
    rec.d = dSignal;
  }

  not(a: number): number {
    if (a === SIG_ZERO) return SIG_ONE;
    if (a === SIG_ONE) return SIG_ZERO;
    return this.nand(a, a);
  }

  and(a: number, b: number): number {
    if (a === SIG_ZERO || b === SIG_ZERO) return SIG_ZERO;
    if (a === SIG_ONE) return b;
    if (b === SIG_ONE) return a;
    if (a === b) return a;
    const t = this.nand(a, b);
    return this.nand(t, t);
  }

  andMany(sigs: readonly number[]): number {
    if (sigs.length === 0) return SIG_ONE;
    return sigs.reduce((acc, s) => this.and(acc, s));
  }

  or(a: number, b: number): number {
    if (a === SIG_ONE || b === SIG_ONE) return SIG_ONE;
    if (a === SIG_ZERO) return b;
    if (b === SIG_ZERO) return a;
    if (a === b) return a;
    return this.nand(this.not(a), this.not(b));
  }

  orMany(sigs: readonly number[]): number {
    if (sigs.length === 0) return SIG_ZERO;
    return sigs.reduce((acc, s) => this.or(acc, s));
  }

  xor(a: number, b: number): number {
    if (a === SIG_ZERO) return b;
    if (b === SIG_ZERO) return a;
    if (a === SIG_ONE) return this.not(b);
    if (b === SIG_ONE) return this.not(a);
    if (a === b) return SIG_ZERO;
    const nab = this.nand(a, b);
    return this.nand(this.nand(a, nab), this.nand(b, nab));
  }

  xnor(a: number, b: number): number {
    return this.not(this.xor(a, b));
  }

  mux(sel: number, whenZero: number, whenOne: number): number {
    if (sel === SIG_ZERO) return whenZero;
    if (sel === SIG_ONE) return whenOne;
    if (whenZero === whenOne) return whenZero;
    const nSel = this.not(sel);
    return this.nand(this.nand(nSel, whenZero), this.nand(sel, whenOne));
  }

  muxBus(sel: number, whenZero: readonly number[], whenOne: readonly number[]): number[] {
    if (whenZero.length !== whenOne.length) throw new Error('muxBus width mismatch');
    return whenZero.map((z, i) => this.mux(sel, z, whenOne[i]));
  }

  addN(a: readonly number[], b: readonly number[]): { sum: number[]; carryOut: number } {
    if (a.length !== b.length) throw new Error('addN width mismatch');
    const sum: number[] = [];
    let carry: number = SIG_ZERO;
    for (let i = 0; i < a.length; i++) {
      const axb = this.xor(a[i], b[i]);
      const s = this.xor(axb, carry);
      const c1 = this.and(a[i], b[i]);
      const c2 = this.and(axb, carry);
      carry = this.or(c1, c2);
      sum.push(s);
    }
    return { sum, carryOut: carry };
  }

  lteN(a: readonly number[], b: readonly number[]): number {
    if (a.length !== b.length) throw new Error('lteN width mismatch');
    let gt: number = SIG_ZERO;
    let eq: number = SIG_ONE;
    for (let i = a.length - 1; i >= 0; i--) {
      const aGtB = this.and(a[i], this.not(b[i]));
      const bitEq = this.xnor(a[i], b[i]);
      gt = this.or(gt, this.and(eq, aGtB));
      eq = this.and(eq, bitEq);
    }
    return this.not(gt);
  }

  eqN(a: readonly number[], b: readonly number[]): number {
    if (a.length !== b.length) throw new Error('eqN width mismatch');
    return this.andMany(a.map((ai, i) => this.xnor(ai, b[i])));
  }

  popcount5(bits: readonly number[]): { gte2: number; gte3: number; countBits: [number, number, number] } {
    if (bits.length !== 5) throw new Error('popcount5 requires 5 signals');
    const axb = this.xor(bits[0], bits[1]);
    const s0 = this.xor(axb, bits[2]);
    const c0 = this.or(this.and(bits[0], bits[1]), this.and(axb, bits[2]));
    const s1 = this.xor(bits[3], bits[4]);
    const c1 = this.and(bits[3], bits[4]);
    const bit0 = this.xor(s0, s1);
    const carryFrom0 = this.and(s0, s1);
    const c0xc1 = this.xor(c0, c1);
    const bit1 = this.xor(c0xc1, carryFrom0);
    const bit2 = this.or(this.and(c0, c1), this.and(c0xc1, carryFrom0));

    const gte2 = this.or(bit2, bit1);
    const gte3 = this.or(bit2, this.and(bit1, bit0));
    return { gte2, gte3, countBits: [bit0, bit1, bit2] };
  }

  finalize(meta: {
    name: string;
    slug: string;
    description: string;
    outputs: readonly number[];
    inputLabels: string[];
    outputLabels: string[];
    latchLabels: string[];
  }): CompiledCircuit {
    if (meta.outputs.length === 0) throw new Error('Must declare at least one output');
    if (meta.inputLabels.length !== this.nIn) throw new Error('inputLabels length mismatch');
    if (meta.outputLabels.length !== meta.outputs.length) throw new Error('outputLabels length mismatch');

    const inverted = meta.outputs.map((sig) => this.nand(sig, sig));
    for (const inv of inverted) {
      this.nand(inv, inv);
    }

    const netlist = encodeNetlist(this.records);
    const decoded = decodeAndValidateNetlist(netlist, this.nIn, meta.outputs.length);

    if (meta.latchLabels.length !== decoded.latchCount) {
      throw new Error(`latchLabels (${meta.latchLabels.length}) != latchCount (${decoded.latchCount})`);
    }

    return {
      name: meta.name,
      slug: meta.slug,
      description: meta.description,
      nIn: decoded.nIn,
      nOut: decoded.nOut,
      nState: decoded.nState,
      gateCount: decoded.gateCount,
      nandCount: decoded.nandCount,
      latchCount: decoded.latchCount,
      netlist,
      netlistHex: bytesToHex(netlist),
      netlistSha256: sha256Hex(netlist),
      inputLabels: meta.inputLabels,
      outputLabels: meta.outputLabels,
      latchLabels: meta.latchLabels,
    };
  }
}
