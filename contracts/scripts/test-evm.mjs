/**
 * Real End-to-End EVM Execution Test Suite for SiliconSafeVault & SiliconSafeFactory
 * Runs compiled solc 0.8.28 bytecode inside @ethereumjs/evm against the REAL 392-gate
 * CompositeTreasuryBIOS TAP-02 binary netlist using real secp256k1 EIP-712 signatures.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createEVM } from '@ethereumjs/evm';
import { Account, Address, createAddressFromString, hexToBytes as utilHexToBytes, bytesToHex as utilBytesToHex } from '@ethereumjs/util';
import {
  concatHex,
  decodeErrorResult,
  decodeFunctionResult,
  encodeDeployData,
  encodeFunctionData,
  keccak256,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { buildCompositeTreasuryBIOS } from '../../circuits/src/policies.ts';

const ARTIFACTS = path.resolve(import.meta.dirname, '..', 'artifacts');
const loadArt = (name) => JSON.parse(fs.readFileSync(path.join(ARTIFACTS, `${name}.json`), 'utf8'));

const factoryArt = loadArt('SiliconSafeFactory');
const vaultArt = loadArt('SiliconSafeVault');
const procArt = loadArt('TAP02ReferenceProcessor');
const mockFactoryArt = loadArt('MockTapeOutFactory');

async function main() {
  const evm = await createEVM();

  // Deterministic local test signers (private keys ONLY for local in-memory EVM test)
  const s1 = privateKeyToAccount('0x1111111111111111111111111111111111111111111111111111111111111111');
  const s2 = privateKeyToAccount('0x2222222222222222222222222222222222222222222222222222222222222222');
  const s3 = privateKeyToAccount('0x3333333333333333333333333333333333333333333333333333333333333333');
  const deployer = s1;
  const recipient = '0x000000000000000000000000000000000000bEEF';
  const attacker = '0x000000000000000000000000000000000000dEaD';

  // Fund deployer in EVM state
  const deployerAddr = createAddressFromString(deployer.address);
  await evm.stateManager.putAccount(deployerAddr, new Account(0n, 10n ** 21n));

  async function deploy(art, args = [], caller = deployer.address) {
    const data = encodeDeployData({ abi: art.abi, bytecode: art.bytecode, args });
    const res = await evm.runCall({
      caller: createAddressFromString(caller),
      data: utilHexToBytes(data),
      gasLimit: 30_000_000n,
    });
    if (res.execResult.exceptionError) {
      throw new Error(`Deploy ${art.contractName} failed: ${res.execResult.exceptionError.error}`);
    }
    return res.createdAddress.toString();
  }

  async function callContract(to, abi, functionName, args = [], caller = deployer.address, value = 0n) {
    const data = encodeFunctionData({ abi, functionName, args });
    const res = await evm.runCall({
      caller: createAddressFromString(caller),
      to: createAddressFromString(to),
      data: utilHexToBytes(data),
      value,
      gasLimit: 30_000_000n,
    });
    const retHex = utilBytesToHex(res.execResult.returnValue);
    if (res.execResult.exceptionError) {
      let errName = res.execResult.exceptionError.error;
      if (retHex && retHex.length >= 10) {
        try {
          const decoded = decodeErrorResult({ abi, data: retHex });
          errName = decoded.errorName;
        } catch {}
      }
      return { ok: false, errorName: errName, returnHex: retHex };
    }
    const decoded =
      retHex && retHex !== '0x'
        ? decodeFunctionResult({ abi, functionName, data: retHex })
        : undefined;
    return { ok: true, result: decoded, gasUsed: res.execResult.executionGasUsed };
  }

  async function signOrdered(digest, accounts) {
    const sorted = [...accounts].sort((a, b) =>
      BigInt(a.address) < BigInt(b.address) ? -1 : 1
    );
    const sigs = [];
    for (const acc of sorted) {
      const sig = await acc.sign({ hash: digest });
      sigs.push(sig);
    }
    return concatHex(sigs);
  }

  // 1. Deploy MockTapeOutFactory & TAP02ReferenceProcessor
  const mockFactoryAddr = await deploy(mockFactoryArt);
  const procAddr = await deploy(procArt);
  assert.equal((await callContract(mockFactoryAddr, mockFactoryArt.abi, 'registerCPU', [procAddr])).ok, true);

  // 2. Tape-Out REAL 392-gate CompositeTreasuryBIOS binary netlist into EVM Processor
  const bios = buildCompositeTreasuryBIOS();
  const tapeRes = await callContract(procAddr, procArt.abi, 'tapeout', [bios.netlistHex, bios.nIn, bios.nOut]);
  assert.equal(tapeRes.ok, true, 'tapeout CompositeTreasuryBIOS failed');
  const circuitId = tapeRes.result;
  const expectedNetlistHash = keccak256(bios.netlistHex);

  // 3. Deploy SiliconSafeFactory & Create Vault (2-of-3, epochCap=100, initial whitelist=[recipient])
  const safeFactoryAddr = await deploy(factoryArt, [mockFactoryAddr, procAddr]);
  const createRes = await callContract(safeFactoryAddr, factoryArt.abi, 'createVault', [
    procAddr,
    circuitId,
    expectedNetlistHash,
    [s1.address, s2.address, s3.address],
    2,
    100,
    [recipient],
  ]);
  assert.equal(createRes.ok, true, `createVault failed: ${createRes.errorName}`);
  const vaultAddr = createRes.result;
  // Fund vault with 5 OKB
  await evm.stateManager.putAccount(createAddressFromString(vaultAddr), new Account(0n, 5n * 10n ** 18n));

  console.log(`EVM Vault deployed: ${vaultAddr} (bound to 392-gate CompositeTreasuryBIOS #${circuitId})`);

  // TEST 1: Valid whitelisted CALL (amountTier=25) -> SUCCEEDS & updates LATCH state to 0x1900
  const hash1 = (await callContract(vaultAddr, vaultArt.abi, 'getTxHash', [recipient, 1000n, '0x', 0, 25, 0n])).result;
  const sigs1 = await signOrdered(hash1, [s1, s2]);
  const exec1 = await callContract(vaultAddr, vaultArt.abi, 'executeProposal', [recipient, 1000n, '0x', 0, 25, sigs1]);
  assert.equal(exec1.ok, true, `Valid CALL unexpectedly reverted: ${exec1.errorName}`);
  const latchAfter1 = (await callContract(vaultAddr, vaultArt.abi, 'policyLatchState')).result;
  assert.equal(latchAfter1, '0x1900', `Expected LATCH 0x1900 (25 spent, unfrozen), got ${latchAfter1}`);
  console.log(`  [PASS] 1. Valid whitelisted CALL executed -> policyLatchState=${latchAfter1} (gas=${exec1.gasUsed})`);

  // TEST 2: Bybit-style DELEGATECALL (operation=1) with valid quorum & whitelisted target -> REVERTS DelegateCallBlockedBySilicon
  const hash2 = (await callContract(vaultAddr, vaultArt.abi, 'getTxHash', [recipient, 0n, '0x', 1, 5, 1n])).result;
  const sigs2 = await signOrdered(hash2, [s1, s2]);
  const exec2 = await callContract(vaultAddr, vaultArt.abi, 'executeProposal', [recipient, 0n, '0x', 1, 5, sigs2]);
  assert.equal(exec2.ok, false);
  assert.equal(exec2.errorName, 'DelegateCallBlockedBySilicon');
  console.log(`  [PASS] 2. Bybit DELEGATECALL attack blocked by silicon -> ${exec2.errorName}`);

  // TEST 3: Epoch cap overflow (25 + 80 = 105 > 100) -> REVERTS SiliconPolicyRejected
  const hash3 = (await callContract(vaultAddr, vaultArt.abi, 'getTxHash', [recipient, 0n, '0x', 0, 80, 1n])).result;
  const sigs3 = await signOrdered(hash3, [s1, s3]);
  const exec3 = await callContract(vaultAddr, vaultArt.abi, 'executeProposal', [recipient, 0n, '0x', 0, 80, sigs3]);
  assert.equal(exec3.ok, false);
  assert.equal(exec3.errorName, 'SiliconPolicyRejected');
  console.log(`  [PASS] 3. Epoch cap overflow (25+80 > 100) blocked by 8-bit LATCH -> ${exec3.errorName}`);

  // TEST 4: Single-signer Emergency Freeze trips sticky LATCH -> subsequent valid CALL reverts VaultFrozenByLatch
  const freezeRes = await callContract(vaultAddr, vaultArt.abi, 'tripEmergencyFreeze', [], s3.address);
  assert.equal(freezeRes.ok, true);
  const latchFrozen = (await callContract(vaultAddr, vaultArt.abi, 'policyLatchState')).result;
  assert.equal(latchFrozen, '0x1901');
  const hash4 = (await callContract(vaultAddr, vaultArt.abi, 'getTxHash', [recipient, 0n, '0x', 0, 10, 1n])).result;
  const sigs4 = await signOrdered(hash4, [s1, s2]);
  const exec4 = await callContract(vaultAddr, vaultArt.abi, 'executeProposal', [recipient, 0n, '0x', 0, 10, sigs4]);
  assert.equal(exec4.ok, false);
  assert.equal(exec4.errorName, 'VaultFrozenByLatch');
  console.log(`  [PASS] 4. Sticky Freeze LATCH (${latchFrozen}) blocked valid tx -> ${exec4.errorName}`);

  // TEST 5: M-of-N Quorum Reset & Unfreeze clears LATCH -> 0x0000
  const resetHash = (await callContract(vaultAddr, vaultArt.abi, 'getResetHash', [1n])).result;
  const resetSigs = await signOrdered(resetHash, [s2, s3]);
  const resetRes = await callContract(vaultAddr, vaultArt.abi, 'resetEpochAndUnfreeze', [resetSigs]);
  assert.equal(resetRes.ok, true, `resetEpochAndUnfreeze failed: ${resetRes.errorName}`);
  const latchReset = (await callContract(vaultAddr, vaultArt.abi, 'policyLatchState')).result;
  assert.equal(latchReset, '0x0000');
  console.log(`  [PASS] 5. Quorum resetEpochAndUnfreeze cleared LATCH -> ${latchReset}`);

  // TEST 6: Single-signer whitelist tamper fails; 2-of-3 quorum whitelist succeeds
  const wlHash = (await callContract(vaultAddr, vaultArt.abi, 'getWhitelistHash', [attacker, true, 2n])).result;
  const singleSig = await signOrdered(wlHash, [s1]);
  const badWl = await callContract(vaultAddr, vaultArt.abi, 'updateWhitelistWithQuorum', [attacker, true, singleSig]);
  assert.equal(badWl.ok, false);
  assert.equal(badWl.errorName, 'InvalidSignatureLength');
  const goodSigs = await signOrdered(wlHash, [s1, s2]);
  const goodWl = await callContract(vaultAddr, vaultArt.abi, 'updateWhitelistWithQuorum', [attacker, true, goodSigs]);
  assert.equal(goodWl.ok, true);
  console.log(`  [PASS] 6. Single-signer whitelist rejected (${badWl.errorName}); 2-of-3 quorum approved`);

  console.log('\nAll 6 EVM end-to-end SiliconSafeVault security assertions PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
