import { NextResponse } from 'next/server';
import {
  buildBybitShield,
  buildCompositeTreasuryBIOS,
  buildCustomEtchedPolicy,
  bytesToHex,
  decodeAndValidateNetlist,
  evalCircuit,
  evaluateCompositeBIOS,
  hexToBytes,
  numberToBitsLE,
  packBits,
  packCompositeState,
  sha256Hex,
  stepCircuit,
} from '@circuits/index';
import { decodeAndAuditCalldata } from '@/lib/calldata-decoder';
import {
  callLiveMainnetEvalOrStep,
  fetchLiveMainnetCircuit,
  fetchLiveXLayerTelemetry,
} from '@/lib/xlayer';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const body = await request.json();
    const mode = String(body?.mode ?? 'evaluate_bios');

    if (mode === 'evaluate_bios') {
      const bios = buildCompositeTreasuryBIOS();
      const stateBytes =
        typeof body.latchStateHex === 'string' && body.latchStateHex.startsWith('0x')
          ? hexToBytes(body.latchStateHex)
          : packCompositeState(Number(body.epochSpentTier ?? 0), Boolean(body.frozen ?? false));

      const params = {
        isDelegateCall: Boolean(body.isDelegateCall ?? false),
        isWhitelisted: Boolean(body.isWhitelisted ?? true),
        txAmountTier: Number(body.txAmountTier ?? 25),
        epochCapTier: Number(body.epochCapTier ?? 100),
        signerMask: Number(body.signerMask ?? 0b00011),
        require3of5: Boolean(body.require3of5 ?? false),
        triggerFreeze: Boolean(body.triggerFreeze ?? false),
        resetEpochOrUnfreeze: Boolean(body.resetEpochOrUnfreeze ?? false),
      };

      const res = evaluateCompositeBIOS(bios, stateBytes, params);
      let solidityAction = 'VaultExecuted';
      if (res.errDelegateCallBlocked) solidityAction = 'Revert: DelegateCallBlockedBySilicon()';
      else if (res.errVaultFrozen) solidityAction = 'Revert: VaultFrozenByLatch()';
      else if (!res.allowExec) solidityAction = `Revert: SiliconPolicyRejected(${bytesToHex(res.outputs)})`;

      return NextResponse.json({
        ok: true,
        mode,
        durationMs: Date.now() - startedAt,
        circuit: {
          name: bios.name,
          gateCount: bios.gateCount,
          latchCount: bios.latchCount,
          netlistSha256: bios.netlistSha256,
        },
        inputs: params,
        packedInputsHex: bytesToHex(res.inputBytes),
        priorLatchStateHex: bytesToHex(stateBytes),
        outputs: {
          allowExec: res.allowExec,
          errDelegateCallBlocked: res.errDelegateCallBlocked,
          errCapOrWhitelistViolation: res.errCapOrWhitelistViolation,
          errQuorumNotMet: res.errQuorumNotMet,
          errVaultFrozen: res.errVaultFrozen,
          rawOutputBits: res.outputBits,
          packedOutputHex: bytesToHex(res.outputs),
        },
        nextLatchStateHex: bytesToHex(res.newState),
        nextLatchDecoded: res.nextStateDecoded,
        solidityVaultParity: solidityAction,
      });
    }

    if (mode === 'compile_custom_policy') {
      const chip = buildCustomEtchedPolicy({
        name: body.name,
        singleTxCapTier: Number(body.singleTxCapTier ?? 50),
        epochCapTier: Number(body.epochCapTier ?? 150),
        require3of5: Boolean(body.require3of5 ?? true),
        blockDelegateCall: body.blockDelegateCall !== false,
        blockUnsafeSelector: body.blockUnsafeSelector !== false,
      });

      const validCheck = stepCircuit(
        chip.netlist,
        chip.nIn,
        chip.nOut,
        new Uint8Array(2),
        packBits([
          0,
          1,
          0,
          ...numberToBitsLE(Math.min(10, Number(body.singleTxCapTier ?? 50)), 8),
          ...numberToBitsLE(0b00111, 5),
          0,
        ])
      );
      const delegateCheck = stepCircuit(
        chip.netlist,
        chip.nIn,
        chip.nOut,
        new Uint8Array(2),
        packBits([1, 1, 0, ...numberToBitsLE(5, 8), ...numberToBitsLE(0b00111, 5), 0])
      );

      return NextResponse.json({
        ok: true,
        mode,
        durationMs: Date.now() - startedAt,
        synthesizedCircuit: {
          name: chip.name,
          description: chip.description,
          nIn: chip.nIn,
          nOut: chip.nOut,
          nState: chip.nState,
          gateCount: chip.gateCount,
          nandCount: chip.nandCount,
          latchCount: chip.latchCount,
          byteLength: chip.netlist.length,
          netlistSha256: chip.netlistSha256,
          netlistHexPreview: chip.netlistHex.slice(0, 130) + '...',
        },
        automatedSelfTest: {
          validCallAllowed: validCheck.outputBits[0] === 1,
          delegateCallBlocked:
            body.blockDelegateCall !== false ? delegateCheck.outputBits[0] === 0 : true,
        },
      });
    }

    if (mode === 'audit_calldata') {
      const calldataHex = String(body.calldataHex ?? '0x');
      const operation = body.operation === 1 ? 1 : 0;
      const isWhitelisted = body.isWhitelisted !== false;
      const amountTier = Number(body.amountTier ?? 25);
      const capTier = Number(body.capTier ?? 100);

      const report = decodeAndAuditCalldata(calldataHex, operation);
      const shield = buildBybitShield();
      const effectiveWhitelisted = isWhitelisted && !report.isUnsafeSelector;
      const step = stepCircuit(
        shield.netlist,
        shield.nIn,
        shield.nOut,
        new Uint8Array(1),
        packBits([
          operation,
          effectiveWhitelisted ? 1 : 0,
          ...numberToBitsLE(amountTier, 8),
          ...numberToBitsLE(capTier, 8),
          0,
          0,
        ])
      );

      return NextResponse.json({
        ok: true,
        mode,
        durationMs: Date.now() - startedAt,
        calldataDisassembly: report,
        bybitShieldVerdict: {
          allowExec: step.outputBits[0] === 1,
          errDelegateCallBlocked: step.outputBits[1] === 1,
          errCapOrWhitelistViolation: step.outputBits[2] === 1,
          errVaultFrozen: step.outputBits[3] === 1,
          netlistSha256: shield.netlistSha256,
        },
      });
    }

    if (mode === 'live_xlayer_parity') {
      const processorIndex = Number(body.processorIndex ?? 272);
      const circuitId = Number(body.circuitId ?? 15);
      const live = await fetchLiveMainnetCircuit(processorIndex, circuitId);
      const netlistBytes = hexToBytes(live.netlistHex);
      const decoded = decodeAndValidateNetlist(netlistBytes, live.nIn, live.nOut);

      const inputBytes =
        typeof body.inputHex === 'string' && body.inputHex.startsWith('0x')
          ? hexToBytes(body.inputHex)
          : packBits(Array.from({ length: live.nIn }, (_, i) => ((i * 5 + 1) & 1) as 0 | 1));
      const stateBytes = new Uint8Array(Math.ceil(live.nState / 8));

      const localOutHex =
        live.nState === 0
          ? bytesToHex(evalCircuit(netlistBytes, live.nIn, live.nOut, inputBytes).outputs)
          : bytesToHex(stepCircuit(netlistBytes, live.nIn, live.nOut, stateBytes, inputBytes).outputs);

      const chainRes = await callLiveMainnetEvalOrStep(
        live.processorAddress,
        live.circuitId,
        live.nState,
        bytesToHex(stateBytes),
        bytesToHex(inputBytes)
      );
      const telemetry = await fetchLiveXLayerTelemetry();

      return NextResponse.json({
        ok: true,
        mode,
        durationMs: Date.now() - startedAt,
        xLayerBlock: telemetry.blockNumber,
        targetCircuit: {
          canonicalName: live.canonicalName,
          processorAddress: live.processorAddress,
          circuitId: live.circuitId,
          nIn: live.nIn,
          nOut: live.nOut,
          nState: live.nState,
          gateCount: decoded.gateCount,
          netlistSha256: sha256Hex(netlistBytes),
        },
        inputHex: bytesToHex(inputBytes),
        localEvaluatorOutputHex: localOutHex,
        onChainRpcOutputHex: chainRes.outputsHex,
        bitExactParity: localOutHex.toLowerCase() === chainRes.outputsHex.toLowerCase(),
      });
    }

    if (mode === 'fuzz_invariants') {
      const iterations = Math.max(10, Math.min(200, Number(body.iterations ?? 64)));
      const bios = buildCompositeTreasuryBIOS();
      let violations = 0;
      const samples: Array<Record<string, unknown>> = [];

      for (let i = 0; i < iterations; i++) {
        const rnd = new Uint8Array(6);
        globalThis.crypto.getRandomValues(rnd);
        const isDelegateCall = (rnd[0] & 1) === 1;
        const isWhitelisted = ((rnd[0] >> 1) & 1) === 1;
        const require3of5 = ((rnd[0] >> 2) & 1) === 1;
        const triggerFreeze = ((rnd[0] >> 3) & 1) === 1;
        const priorFrozen = ((rnd[0] >> 4) & 1) === 1;
        const txAmountTier = rnd[1];
        const epochCapTier = Math.max(1, rnd[2]);
        const priorSpent = rnd[3] % 120;
        const signerMask = rnd[4] & 0x1f;

        const state = packCompositeState(priorSpent, priorFrozen);
        const res = evaluateCompositeBIOS(bios, state, {
          isDelegateCall,
          isWhitelisted,
          txAmountTier,
          epochCapTier,
          signerMask,
          require3of5,
          triggerFreeze,
          resetEpochOrUnfreeze: false,
        });

        // Mathematical Invariant Checks
        const popcount =
          (signerMask & 1) +
          ((signerMask >> 1) & 1) +
          ((signerMask >> 2) & 1) +
          ((signerMask >> 3) & 1) +
          ((signerMask >> 4) & 1);
        const expectedQuorum = require3of5 ? popcount >= 3 : popcount >= 2;
        const expectedAllow =
          !isDelegateCall &&
          isWhitelisted &&
          priorSpent + txAmountTier <= epochCapTier &&
          priorSpent + txAmountTier <= 255 &&
          expectedQuorum &&
          !priorFrozen &&
          !triggerFreeze;

        if (res.allowExec !== expectedAllow) {
          violations++;
        }
        if (i < 4) {
          samples.push({
            vector: i + 1,
            isDelegateCall,
            isWhitelisted,
            priorSpent,
            txAmountTier,
            epochCapTier,
            popcount,
            allowExec: res.allowExec,
            invariantHeld: res.allowExec === expectedAllow,
          });
        }
      }

      return NextResponse.json({
        ok: violations === 0,
        mode,
        durationMs: Date.now() - startedAt,
        circuitNetlistSha256: bios.netlistSha256,
        randomizedVectorsExecuted: iterations,
        invariantViolations: violations,
        invariantsVerified: [
          'DELEGATECALL (op=1) never outputs allowExec=1',
          'priorFrozen || triggerFreeze never outputs allowExec=1',
          'priorSpent + txAmount > epochCap (or 8-bit overflow) never outputs allowExec=1',
          'popcount(signerMask) < threshold never outputs allowExec=1',
        ],
        sampleVectors: samples,
      });
    }

    return NextResponse.json({ ok: false, error: `Unknown mode: ${mode}` }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message || 'Challenge execution failed' },
      { status: 500 }
    );
  }
}
