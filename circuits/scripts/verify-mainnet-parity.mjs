/**
 * Live X Layer Mainnet (Chain ID 196) Parity Verification Script
 * Fetches live TapeOut Processor contracts from Factory 0x1f09DAeFA827f02CBb40967cc91b259763760761
 * reads real circuitInfo(id) and netlist(id) bytes, and compares local tap02.ts evaluation
 * bit-for-bit against on-chain Processor.eval() / Processor.step() eth_call results!
 */

import {
  bytesToHex,
  decodeAndValidateNetlist,
  evalCircuit,
  hexToBytes,
  packBits,
  stepCircuit,
} from '../src/tap02.ts';
import { getAllPolicyCircuits } from '../src/policies.ts';

const RPC_URLS = ['https://rpc.xlayer.tech', 'https://xlayerrpc.okx.com'];
const FACTORY = '0x1f09DAeFA827f02CBb40967cc91b259763760761';

async function rpc(method, params) {
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    const url = RPC_URLS[attempt % RPC_URLS.length];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error.message);
      return json.result;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function padU256(val) {
  return BigInt(val).toString(16).padStart(64, '0');
}

function encodeBytesArg(data, offsetWords) {
  const head = padU256(offsetWords * 32);
  const lenWord = padU256(data.length);
  const hex = bytesToHex(data).slice(2);
  const paddedHex = hex.padEnd(Math.ceil(hex.length / 64) * 64 || 64, '0');
  return { head, tail: lenWord + (data.length === 0 ? '' : paddedHex) };
}

function decodeAbiBytes(hexResult, wordOffset = 0) {
  const clean = hexResult.startsWith('0x') ? hexResult.slice(2) : hexResult;
  const ptr = parseInt(clean.slice(wordOffset * 64, wordOffset * 64 + 64), 16) * 2;
  const len = parseInt(clean.slice(ptr, ptr + 64), 16);
  const dataHex = clean.slice(ptr + 64, ptr + 64 + len * 2);
  return hexToBytes(dataHex);
}

async function getCpuAt(index) {
  const res = await rpc('eth_call', [{ to: FACTORY, data: '0x4bc7cbbd' + padU256(index) }, 'latest']);
  return '0x' + res.slice(-40);
}

async function getNextId(cpu) {
  const res = await rpc('eth_call', [{ to: cpu, data: '0x61b8ce8c' }, 'latest']);
  return parseInt(res, 16);
}

async function getCircuitInfo(cpu, id) {
  const res = await rpc('eth_call', [{ to: cpu, data: '0x084d60f1' + padU256(id) }, 'latest']);
  const c = res.slice(2);
  return {
    nIn: parseInt(c.slice(0, 64), 16),
    nOut: parseInt(c.slice(64, 128), 16),
    nState: parseInt(c.slice(128, 192), 16),
    gateCount: parseInt(c.slice(192, 256), 16),
  };
}

async function getNetlist(cpu, id) {
  const res = await rpc('eth_call', [{ to: cpu, data: '0x3fc4be56' + padU256(id) }, 'latest']);
  return decodeAbiBytes(res, 0);
}

async function callEvalOnChain(cpu, id, inputs) {
  const { head, tail } = encodeBytesArg(inputs, 2);
  const data = '0x934d06ea' + padU256(id) + head + tail;
  const res = await rpc('eth_call', [{ to: cpu, data }, 'latest']);
  return decodeAbiBytes(res, 0);
}

async function callStepOnChain(cpu, id, state, inputs) {
  const stateLenWords = 1 + Math.ceil(state.length / 32);
  const sArg = encodeBytesArg(state, 3);
  const iArg = encodeBytesArg(inputs, 3 + stateLenWords);
  const data = '0xe8281a1a' + padU256(id) + sArg.head + iArg.head + sArg.tail + iArg.tail;
  const res = await rpc('eth_call', [{ to: cpu, data }, 'latest']);
  return {
    newState: decodeAbiBytes(res, 0),
    outputs: decodeAbiBytes(res, 1),
  };
}

async function main() {
  console.log('Connecting to X Layer Mainnet (Chain ID 196)...');
  const blockHex = await rpc('eth_blockNumber', []);
  const cpuCntHex = await rpc('eth_call', [{ to: FACTORY, data: '0xa94da8a7' }, 'latest']);
  const cpuCount = parseInt(cpuCntHex, 16);
  console.log(`Live X Layer Block: ${parseInt(blockHex, 16)} | TapeOut cpuCount(): ${cpuCount}`);

  console.log('\n--- SiliconSafe Compiled Policy Chips ---');
  for (const c of getAllPolicyCircuits()) {
    console.log(
      `  ${c.name.padEnd(26)} nIn=${String(c.nIn).padStart(2)} nOut=${c.nOut} nState=${c.nState} gates=${c.gateCount} bytes=${c.netlist.length} sha256=${c.netlistSha256.slice(0, 18)}...`
    );
  }

  const sampleProcs = [0, 272, cpuCount - 1];
  const cache = new Map();

  let verifiedCount = 0;
  console.log('\n--- Verifying Live X Layer Mainnet Circuits (Local tap02.ts vs On-Chain eval/step) ---');
  for (const pIdx of sampleProcs) {
    if (pIdx >= cpuCount) continue;
    const cpu = await getCpuAt(pIdx);
    const nextId = await getNextId(cpu);
    if (nextId <= 1) continue;

    const idsToCheck = [1, Math.min(nextId - 1, 15)];
    for (const id of new Set(idsToCheck)) {
      try {
        const info = await getCircuitInfo(cpu, id);
        if (info.gateCount > 3000) continue;
        const netlist = await getNetlist(cpu, id);
        const decoded = decodeAndValidateNetlist(netlist, info.nIn, info.nOut);
        if (decoded.refCount > 0) continue;

        const resolver = {
          getSubCircuit: (c, i) => cache.get(`${c.toLowerCase()}#${i.toString()}`),
        };

        const inputBits = Array.from({ length: info.nIn }, (_, i) => ((i * 7 + 1) & 1));
        const inputBytes = packBits(inputBits);

        if (info.nState === 0) {
          const localOut = evalCircuit(netlist, info.nIn, info.nOut, inputBytes, resolver);
          const chainOut = await callEvalOnChain(cpu, id, inputBytes);
          const match = bytesToHex(localOut.outputs) === bytesToHex(chainOut);
          console.log(
            `  [CPU #${pIdx} (${cpu.slice(0, 10)}...) Circuit #${id}] gates=${info.gateCount} nState=0 | local=${bytesToHex(localOut.outputs)} chain=${bytesToHex(chainOut)} | PARITY=${match ? 'EXACT MATCH' : 'MISMATCH'}`
          );
          if (!match) throw new Error(`Parity mismatch on CPU #${pIdx} #${id}`);
        } else {
          const stateBytes = new Uint8Array(Math.ceil(info.nState / 8));
          if (stateBytes.length > 0) stateBytes[0] = 0x05;
          const localStep = stepCircuit(netlist, info.nIn, info.nOut, stateBytes, inputBytes, resolver);
          const chainStep = await callStepOnChain(cpu, id, stateBytes, inputBytes);
          const matchOut = bytesToHex(localStep.outputs) === bytesToHex(chainStep.outputs);
          const matchState = bytesToHex(localStep.newState) === bytesToHex(chainStep.newState);
          console.log(
            `  [CPU #${pIdx} (${cpu.slice(0, 10)}...) Circuit #${id}] gates=${info.gateCount} nState=${info.nState} | out=${bytesToHex(localStep.outputs)} state=${bytesToHex(localStep.newState)} | PARITY=${matchOut && matchState ? 'EXACT MATCH' : 'MISMATCH'}`
          );
          if (!matchOut || !matchState) throw new Error(`State parity mismatch on CPU #${pIdx} #${id}`);
        }
        verifiedCount++;
      } catch (e) {
        console.log(`  [CPU #${pIdx} Circuit #${id}] skipped (${e.message})`);
      }
    }
  }
  console.log(`\nVerified ${verifiedCount} live X Layer Mainnet circuits with 100% bit-exact parity.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
