/**
 * TAP-02: Circuit Netlist Format and Evaluation Semantics
 * Exact implementation of TapeOutProtocol TAP-02 (§2-§5):
 *   - 0x00 NAND  (a:u24, b:u24)   -> 7 bytes, 1 signal = NOT(a AND b)
 *   - 0x01 LATCH (d:u24)          -> 4 bytes, 1 signal = previous state; nextState = s[d]
 *   - 0x02 REF   (cpu:20B, id:u64, nIns:u8, nOuts:u8, ins:u24*nIns)
 *   - Signals: 0=const0, 1=const1, 2..2+nIn-1=inputs, 2+nIn..S-1=element outputs
 *   - Outputs: last nOut signals [S - nOut .. S - 1]
 *   - Bit packing: LSB-first (bit i = (bytes[i >> 3] >> (i & 7)) & 1)
 */

export const OP_NAND = 0x00;
export const OP_LATCH = 0x01;
export const OP_REF = 0x02;

export type Bit = 0 | 1;

export interface NandRecord {
  op: typeof OP_NAND;
  a: number;
  b: number;
}

export interface LatchRecord {
  op: typeof OP_LATCH;
  d: number;
}

export interface RefRecord {
  op: typeof OP_REF;
  cpu: `0x${string}`;
  id: bigint;
  nIns: number;
  nOuts: number;
  ins: number[];
}

export type NetlistRecord = NandRecord | LatchRecord | RefRecord;

export interface DecodedNetlist {
  records: NetlistRecord[];
  nIn: number;
  nOut: number;
  nState: number;
  gateCount: number;
  nandCount: number;
  latchCount: number;
  refCount: number;
  totalSignals: number;
}

export interface StepResult {
  outputs: Uint8Array;
  outputBits: Bit[];
  newState: Uint8Array;
  newStateBits: Bit[];
  signals: Bit[];
}

export interface RefResolver {
  getSubCircuit(cpu: `0x${string}`, id: bigint): {
    netlist: Uint8Array;
    nIn: number;
    nOut: number;
    nState: number;
    gateCount: number;
  };
}

export interface SchematicNode {
  id: number;
  kind: 'CONST' | 'INPUT' | 'NAND' | 'LATCH' | 'REF' | 'OUTPUT';
  label: string;
  signalIndex: number;
  inputs: number[];
  layer: number;
  latchIndex?: number;
}

export interface SchematicGraph {
  nIn: number;
  nOut: number;
  nState: number;
  totalSignals: number;
  nodes: SchematicNode[];
  outputSignalIndices: number[];
}

// ---------------------------------------------------------------------------
// Bit Packing (§5 — LSB-first)
// ---------------------------------------------------------------------------

export function packBits(bits: readonly (number | boolean)[]): Uint8Array {
  const byteLen = Math.ceil(bits.length / 8);
  const out = new Uint8Array(byteLen);
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) {
      out[i >> 3] |= 1 << (i & 7);
    }
  }
  return out;
}

export function unpackBits(bytes: Uint8Array, length: number): Bit[] {
  const bits: Bit[] = new Array(length);
  for (let i = 0; i < length; i++) {
    const byteIdx = i >> 3;
    bits[i] = byteIdx < bytes.length ? (((bytes[byteIdx] >> (i & 7)) & 1) as Bit) : 0;
  }
  return bits;
}

export function numberToBitsLE(value: number, width: number): Bit[] {
  const bits: Bit[] = new Array(width);
  for (let i = 0; i < width; i++) {
    bits[i] = ((value >>> i) & 1) as Bit;
  }
  return bits;
}

export function bitsLEToNumber(bits: readonly Bit[]): number {
  let v = 0;
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) v |= 1 << i;
  }
  return v >>> 0;
}

export function bytesToHex(bytes: Uint8Array): `0x${string}` {
  let hex = '0x';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex as `0x${string}`;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') || hex.startsWith('0X') ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0) throw new Error('Invalid hex string length');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Pure synchronous SHA-256 (FIPS 180-4) — browser & Node compatible
// ---------------------------------------------------------------------------

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(data: Uint8Array): Uint8Array {
  const l = data.length;
  const bitLenHi = Math.floor((l * 8) / 0x100000000);
  const bitLenLo = (l * 8) >>> 0;
  const paddedLen = Math.ceil((l + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[l] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false); outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false); outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false); outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false); outView.setUint32(28, h7, false);
  return out;
}

export function sha256Hex(data: Uint8Array): `0x${string}` {
  return bytesToHex(sha256(data));
}

// ---------------------------------------------------------------------------
// TAP-02 Encoder & Decoder (§2)
// ---------------------------------------------------------------------------

function writeU24(buf: Uint8Array, offset: number, val: number): void {
  if (val < 0 || val > 0xffffff) throw new Error(`u24 out of range: ${val}`);
  buf[offset] = (val >>> 16) & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = val & 0xff;
}

function readU24(buf: Uint8Array, offset: number): number {
  return (buf[offset] << 16) | (buf[offset + 1] << 8) | buf[offset + 2];
}

export function encodeNetlist(records: readonly NetlistRecord[]): Uint8Array {
  let totalLen = 0;
  for (const r of records) {
    if (r.op === OP_NAND) totalLen += 7;
    else if (r.op === OP_LATCH) totalLen += 4;
    else if (r.op === OP_REF) totalLen += 31 + 3 * r.ins.length;
    else throw new Error('bad opcode');
  }

  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const r of records) {
    out[pos++] = r.op;
    if (r.op === OP_NAND) {
      writeU24(out, pos, r.a); pos += 3;
      writeU24(out, pos, r.b); pos += 3;
    } else if (r.op === OP_LATCH) {
      writeU24(out, pos, r.d); pos += 3;
    } else {
      const cpuBytes = hexToBytes(r.cpu);
      if (cpuBytes.length !== 20) throw new Error('REF cpu must be 20 bytes');
      out.set(cpuBytes, pos); pos += 20;
      let idVal = r.id;
      for (let i = 7; i >= 0; i--) {
        out[pos + i] = Number(idVal & 0xffn);
        idVal >>= 8n;
      }
      pos += 8;
      out[pos++] = r.nIns & 0xff;
      out[pos++] = r.nOuts & 0xff;
      for (const inp of r.ins) {
        writeU24(out, pos, inp); pos += 3;
      }
    }
  }
  return out;
}

export function decodeAndValidateNetlist(
  bytes: Uint8Array,
  nIn: number,
  nOut: number,
  resolver?: RefResolver
): DecodedNetlist {
  if (nOut === 0) throw new Error('no outputs');
  if (nIn < 0 || nIn > 65536 || nOut < 0 || nOut > 65536) {
    throw new Error('too many pins');
  }

  const records: NetlistRecord[] = [];
  let pos = 0;
  let signalCursor = 2 + nIn;
  let nState = 0;
  let gateCount = 0;
  let nandCount = 0;
  let latchCount = 0;
  let refCount = 0;

  while (pos < bytes.length) {
    const op = bytes[pos++];
    if (op === OP_NAND) {
      if (pos + 6 > bytes.length) throw new Error('truncated NAND record');
      const a = readU24(bytes, pos); pos += 3;
      const b = readU24(bytes, pos); pos += 3;
      if (a >= signalCursor || b >= signalCursor) {
        throw new Error('NAND: future signal');
      }
      records.push({ op: OP_NAND, a, b });
      signalCursor += 1;
      nandCount += 1;
      gateCount += 1;
    } else if (op === OP_LATCH) {
      if (pos + 3 > bytes.length) throw new Error('truncated LATCH record');
      const d = readU24(bytes, pos); pos += 3;
      records.push({ op: OP_LATCH, d });
      signalCursor += 1;
      latchCount += 1;
      nState += 1;
      gateCount += 1;
    } else if (op === OP_REF) {
      if (pos + 30 > bytes.length) throw new Error('truncated REF header');
      const cpu = bytesToHex(bytes.slice(pos, pos + 20)); pos += 20;
      let id = 0n;
      for (let i = 0; i < 8; i++) {
        id = (id << 8n) | BigInt(bytes[pos++]);
      }
      const nIns = bytes[pos++];
      const nOuts = bytes[pos++];
      if (pos + 3 * nIns > bytes.length) throw new Error('truncated REF inputs');
      const ins: number[] = [];
      for (let i = 0; i < nIns; i++) {
        const sig = readU24(bytes, pos); pos += 3;
        if (sig >= signalCursor) throw new Error('REF: future signal');
        ins.push(sig);
      }
      records.push({ op: OP_REF, cpu, id, nIns, nOuts, ins });
      if (resolver) {
        const sub = resolver.getSubCircuit(cpu, id);
        if (sub.nIn !== nIns || sub.nOut !== nOuts) throw new Error('REF: pin mismatch');
        nState += sub.nState;
        gateCount += sub.gateCount;
      }
      signalCursor += nOuts;
      refCount += 1;
    } else {
      throw new Error(`bad opcode: 0x${op.toString(16)}`);
    }
  }

  const S = signalCursor;
  if (S > 0x1000000) throw new Error('signal count exceeds 2^24');
  if (2 + nIn + nOut > S) throw new Error('too few signals for outputs');
  if (nState > 0x1000000 || gateCount > 0xffffffff) throw new Error('size overflow');

  for (const r of records) {
    if (r.op === OP_LATCH && r.d >= S) {
      throw new Error('LATCH d out of range');
    }
  }

  return {
    records,
    nIn,
    nOut,
    nState,
    gateCount,
    nandCount,
    latchCount,
    refCount,
    totalSignals: S,
  };
}

// ---------------------------------------------------------------------------
// TAP-02 One-Beat Evaluator (§4)
// ---------------------------------------------------------------------------

export function stepCircuit(
  netlistBytes: Uint8Array,
  nIn: number,
  nOut: number,
  stateBytes: Uint8Array,
  inputBytes: Uint8Array,
  resolver?: RefResolver
): StepResult {
  const decoded = decodeAndValidateNetlist(netlistBytes, nIn, nOut, resolver);
  const inputBits = unpackBits(inputBytes, nIn);
  const stateBits = unpackBits(stateBytes, decoded.nState);

  const signals: Bit[] = new Array(decoded.totalSignals).fill(0);
  signals[0] = 0;
  signals[1] = 1;
  for (let i = 0; i < nIn; i++) {
    signals[2 + i] = inputBits[i];
  }

  const newStateBits: Bit[] = new Array(decoded.nState).fill(0);
  const latchLocations: Array<{ stateIdx: number; d: number }> = [];

  let sigCursor = 2 + nIn;
  let stateCursor = 0;

  for (const r of decoded.records) {
    if (r.op === OP_NAND) {
      signals[sigCursor++] = (1 - (signals[r.a] & signals[r.b])) as Bit;
    } else if (r.op === OP_LATCH) {
      signals[sigCursor++] = stateBits[stateCursor];
      latchLocations.push({ stateIdx: stateCursor, d: r.d });
      stateCursor += 1;
    } else if (r.op === OP_REF) {
      if (!resolver) throw new Error('REF record requires RefResolver');
      const sub = resolver.getSubCircuit(r.cpu, r.id);
      const subState = packBits(stateBits.slice(stateCursor, stateCursor + sub.nState));
      const subIn = packBits(r.ins.map((idx) => signals[idx]));
      const subRes = stepCircuit(sub.netlist, sub.nIn, sub.nOut, subState, subIn, resolver);
      for (let k = 0; k < sub.nOut; k++) {
        signals[sigCursor++] = subRes.outputBits[k];
      }
      for (let k = 0; k < sub.nState; k++) {
        newStateBits[stateCursor + k] = subRes.newStateBits[k];
      }
      stateCursor += sub.nState;
    }
  }

  for (const latch of latchLocations) {
    newStateBits[latch.stateIdx] = signals[latch.d];
  }

  const outputBits = signals.slice(decoded.totalSignals - nOut, decoded.totalSignals);
  return {
    outputs: packBits(outputBits),
    outputBits,
    newState: packBits(newStateBits),
    newStateBits,
    signals,
  };
}

export function evalCircuit(
  netlistBytes: Uint8Array,
  nIn: number,
  nOut: number,
  inputBytes: Uint8Array,
  resolver?: RefResolver
): { outputs: Uint8Array; outputBits: Bit[]; signals: Bit[] } {
  const decoded = decodeAndValidateNetlist(netlistBytes, nIn, nOut, resolver);
  if (decoded.nState > 0) {
    throw new Error('has latch: use step');
  }
  const res = stepCircuit(netlistBytes, nIn, nOut, new Uint8Array(0), inputBytes, resolver);
  return { outputs: res.outputs, outputBits: res.outputBits, signals: res.signals };
}

// ---------------------------------------------------------------------------
// Schematic Topology Extractor for Live SVG Netlist Visualization
// ---------------------------------------------------------------------------

export function extractSchematicGraph(
  netlistBytes: Uint8Array,
  nIn: number,
  nOut: number,
  inputLabels?: readonly string[],
  outputLabels?: readonly string[],
  latchLabels?: readonly string[]
): SchematicGraph {
  const decoded = decodeAndValidateNetlist(netlistBytes, nIn, nOut);
  const nodes: SchematicNode[] = [];
  const sigLayer = new Map<number, number>();
  sigLayer.set(0, 0);
  sigLayer.set(1, 0);

  for (let i = 0; i < nIn; i++) {
    const sig = 2 + i;
    sigLayer.set(sig, 0);
    nodes.push({
      id: sig,
      kind: 'INPUT',
      label: inputLabels?.[i] ?? `IN_${i}`,
      signalIndex: sig,
      inputs: [],
      layer: 0,
    });
  }

  let sigCursor = 2 + nIn;
  let latchIdx = 0;

  for (const r of decoded.records) {
    if (r.op === OP_NAND) {
      const lA = sigLayer.get(r.a) ?? 0;
      const lB = sigLayer.get(r.b) ?? 0;
      const layer = Math.max(lA, lB) + 1;
      sigLayer.set(sigCursor, layer);
      nodes.push({
        id: sigCursor,
        kind: 'NAND',
        label: `G${sigCursor}`,
        signalIndex: sigCursor,
        inputs: [r.a, r.b],
        layer,
      });
      sigCursor++;
    } else if (r.op === OP_LATCH) {
      sigLayer.set(sigCursor, 1);
      nodes.push({
        id: sigCursor,
        kind: 'LATCH',
        label: latchLabels?.[latchIdx] ?? `L${latchIdx}`,
        signalIndex: sigCursor,
        inputs: [r.d],
        layer: 1,
        latchIndex: latchIdx,
      });
      latchIdx++;
      sigCursor++;
    } else if (r.op === OP_REF) {
      const layer = Math.max(0, ...r.ins.map((s) => sigLayer.get(s) ?? 0)) + 1;
      for (let k = 0; k < r.nOuts; k++) {
        sigLayer.set(sigCursor, layer);
        nodes.push({
          id: sigCursor,
          kind: 'REF',
          label: `REF#${r.id.toString()}.${k}`,
          signalIndex: sigCursor,
          inputs: r.ins,
          layer,
        });
        sigCursor++;
      }
    }
  }

  const outputSignalIndices: number[] = [];
  const maxLayer = Math.max(2, ...nodes.map((n) => n.layer)) + 1;
  for (let i = 0; i < nOut; i++) {
    const sig = decoded.totalSignals - nOut + i;
    outputSignalIndices.push(sig);
    nodes.push({
      id: 100000 + i,
      kind: 'OUTPUT',
      label: outputLabels?.[i] ?? `OUT_${i}`,
      signalIndex: sig,
      inputs: [sig],
      layer: maxLayer,
    });
  }

  return {
    nIn,
    nOut,
    nState: decoded.nState,
    totalSignals: decoded.totalSignals,
    nodes,
    outputSignalIndices,
  };
}
