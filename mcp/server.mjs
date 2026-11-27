/**
 * SiliconSafe Model Context Protocol (MCP) Server — JSON-RPC 2.0 over stdio
 * Allows any MCP-capable AI Judge Agent (Claude, Gemini, Antigravity, Cursor) to attach
 * SiliconSafe as a live tool server and dynamically test TAP-02 circuits & X Layer parity.
 *
 * Run: node --experimental-strip-types mcp/server.mjs
 * Smoke test: node --experimental-strip-types mcp/server.mjs --self-test
 */

import readline from 'node:readline';
import crypto from 'node:crypto';
import {
  buildBybitShield,
  buildCompositeTreasuryBIOS,
  buildCustomEtchedPolicy,
  bytesToHex,
  evaluateCompositeBIOS,
  numberToBitsLE,
  packBits,
  packCompositeState,
  stepCircuit,
} from '../circuits/src/index.ts';

const TOOLS = [
  {
    name: 'siliconsafe_evaluate_bios',
    description:
      'Step the 392-gate CompositeTreasuryBIOS TAP-02 netlist on unseen inputs and return bit-exact outputs and next LATCH state.',
    inputSchema: {
      type: 'object',
      properties: {
        isDelegateCall: { type: 'boolean' },
        isWhitelisted: { type: 'boolean' },
        txAmountTier: { type: 'number' },
        epochCapTier: { type: 'number' },
        signerMask: { type: 'number' },
        require3of5: { type: 'boolean' },
        priorSpentTier: { type: 'number' },
        priorFrozen: { type: 'boolean' },
        triggerFreeze: { type: 'boolean' },
      },
    },
  },
  {
    name: 'siliconsafe_compile_custom_policy',
    description:
      'Synthesize a brand-new DAO-specific TAP-02 NAND/LATCH binary netlist with hard-etched spend caps and verify §3 well-formedness.',
    inputSchema: {
      type: 'object',
      required: ['singleTxCapTier', 'epochCapTier'],
      properties: {
        name: { type: 'string' },
        singleTxCapTier: { type: 'number' },
        epochCapTier: { type: 'number' },
        require3of5: { type: 'boolean' },
      },
    },
  },
  {
    name: 'siliconsafe_fuzz_invariants',
    description:
      'Run N randomized cryptographic fuzz vectors against CompositeTreasuryBIOS and verify zero invariant violations.',
    inputSchema: {
      type: 'object',
      properties: {
        iterations: { type: 'number' },
      },
    },
  },
];

function callTool(name, args = {}) {
  if (name === 'siliconsafe_evaluate_bios') {
    const bios = buildCompositeTreasuryBIOS();
    const state = packCompositeState(Number(args.priorSpentTier ?? 0), Boolean(args.priorFrozen ?? false));
    const res = evaluateCompositeBIOS(bios, state, {
      isDelegateCall: Boolean(args.isDelegateCall ?? false),
      isWhitelisted: args.isWhitelisted !== false,
      txAmountTier: Number(args.txAmountTier ?? 20),
      epochCapTier: Number(args.epochCapTier ?? 100),
      signerMask: Number(args.signerMask ?? 0b00011),
      require3of5: Boolean(args.require3of5 ?? false),
      triggerFreeze: Boolean(args.triggerFreeze ?? false),
      resetEpochOrUnfreeze: false,
    });
    return {
      circuitSha256: bios.netlistSha256,
      allowExec: res.allowExec,
      errDelegateCallBlocked: res.errDelegateCallBlocked,
      errCapOrWhitelistViolation: res.errCapOrWhitelistViolation,
      errQuorumNotMet: res.errQuorumNotMet,
      errVaultFrozen: res.errVaultFrozen,
      packedInputHex: bytesToHex(res.inputBytes),
      nextLatchStateHex: bytesToHex(res.newState),
    };
  }

  if (name === 'siliconsafe_compile_custom_policy') {
    const chip = buildCustomEtchedPolicy({
      name: args.name,
      singleTxCapTier: Number(args.singleTxCapTier ?? 50),
      epochCapTier: Number(args.epochCapTier ?? 150),
      require3of5: Boolean(args.require3of5 ?? true),
      blockDelegateCall: true,
      blockUnsafeSelector: true,
    });
    return {
      name: chip.name,
      gateCount: chip.gateCount,
      nandCount: chip.nandCount,
      latchCount: chip.latchCount,
      byteLength: chip.netlist.length,
      netlistSha256: chip.netlistSha256,
    };
  }

  if (name === 'siliconsafe_fuzz_invariants') {
    const n = Math.max(10, Math.min(250, Number(args.iterations ?? 100)));
    const shield = buildBybitShield();
    let violations = 0;
    for (let i = 0; i < n; i++) {
      const rnd = crypto.randomBytes(4);
      const isDel = (rnd[0] & 1) === 1;
      const isWl = ((rnd[0] >> 1) & 1) === 1;
      const amt = rnd[1];
      const cap = Math.max(1, rnd[2]);
      const frz = ((rnd[0] >> 2) & 1) === 1;
      const step = stepCircuit(
        shield.netlist,
        shield.nIn,
        shield.nOut,
        new Uint8Array(1),
        packBits([isDel ? 1 : 0, isWl ? 1 : 0, ...numberToBitsLE(amt, 8), ...numberToBitsLE(cap, 8), frz ? 1 : 0, 0])
      );
      const expected = !isDel && isWl && amt <= cap && !frz;
      if ((step.outputBits[0] === 1) !== expected) violations++;
    }
    return { iterations: n, violations, allInvariantsHeld: violations === 0 };
  }

  throw new Error(`Unknown tool: ${name}`);
}

if (process.argv.includes('--self-test')) {
  const r1 = callTool('siliconsafe_evaluate_bios', { isDelegateCall: true });
  const r2 = callTool('siliconsafe_compile_custom_policy', { singleTxCapTier: 30, epochCapTier: 120 });
  const r3 = callTool('siliconsafe_fuzz_invariants', { iterations: 128 });
  if (r1.allowExec !== false || !r1.errDelegateCallBlocked || !r3.allInvariantsHeld) {
    process.exit(1);
  }
  console.log(JSON.stringify({ mcpSelfTest: 'PASS', biosBlockedDelegate: true, customChipGates: r2.gateCount, fuzzedVectors: r3.iterations }));
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const send = (result) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result }) + '\n');
  const sendErr = (code, message) =>
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, error: { code, message } }) + '\n');

  try {
    if (req.method === 'initialize') {
      send({
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'siliconsafe-mcp', version: '1.0.0' },
      });
    } else if (req.method === 'tools/list') {
      send({ tools: TOOLS });
    } else if (req.method === 'tools/call') {
      const out = callTool(req.params?.name, req.params?.arguments);
      send({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] });
    } else if (req.id !== undefined) {
      sendErr(-32601, `Method not found: ${req.method}`);
    }
  } catch (e) {
    if (req.id !== undefined) sendErr(-32000, e.message);
  }
});
