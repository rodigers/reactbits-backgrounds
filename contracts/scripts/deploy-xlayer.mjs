/**
 * X Layer Mainnet (Chain ID 196) Deployment Script for SiliconSafe Protocol
 * Deploys:
 *   1. TAP02ReferenceProcessor + registers 392-gate CompositeTreasuryBIOS (circuitId = 1)
 *   2. SiliconSafeFactory (bound to real TapeOut ProcessorFactory 0x1f09... + live ReferenceProcessor)
 *   3. SiliconSafeHerald (TapeSend on-chain registry helper)
 *   4. Genesis SiliconSafeVault instance verified on X Layer Mainnet
 *
 * Usage:
 *   node --experimental-strip-types scripts/deploy-xlayer.mjs --dry
 *   node --env-file=C:/Users/hashe/.api-keys.env --experimental-strip-types scripts/deploy-xlayer.mjs --live
 */

import fs from 'node:fs';
import path from 'node:path';
import { createPublicClient, createWalletClient, formatEther, http, keccak256 } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { buildCompositeTreasuryBIOS } from '../../circuits/src/policies.ts';

const XLAYER_RPC = 'https://rpc.xlayer.tech';
const TAPEOUT_FACTORY = '0x1f09DAeFA827f02CBb40967cc91b259763760761';
const DEWEB_HUB = '0xe61A9C7213a6Aa616C246a2B569e555B417b25ee';
const USDT0 = '0x779Ded0c9e1022225f8E0630b35a9b54bE713736';

const ARTIFACTS = path.resolve(import.meta.dirname, '..', 'artifacts');
const OUT_DIR = path.resolve(import.meta.dirname, '..', 'deployments');
const procArt = JSON.parse(fs.readFileSync(path.join(ARTIFACTS, 'TAP02ReferenceProcessor.json'), 'utf8'));
const factoryArt = JSON.parse(fs.readFileSync(path.join(ARTIFACTS, 'SiliconSafeFactory.json'), 'utf8'));
const heraldArt = JSON.parse(fs.readFileSync(path.join(ARTIFACTS, 'SiliconSafeHerald.json'), 'utf8'));

const isLive = process.argv.includes('--live');
const bios = buildCompositeTreasuryBIOS();
const biosKeccak = keccak256(bios.netlistHex);

const xlayerChain = {
  id: 196,
  name: 'X Layer Mainnet',
  nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: { default: { http: [XLAYER_RPC] } },
};

async function main() {
  const pub = createPublicClient({ chain: xlayerChain, transport: http(XLAYER_RPC) });
  const [blockNum, gasPrice] = await Promise.all([pub.getBlockNumber(), pub.getGasPrice()]);

  console.log('=== SiliconSafe X Layer Mainnet Deployment Plan ===');
  console.log(`Chain ID:                 196 (X Layer Mainnet)`);
  console.log(`Live Block:               #${blockNum}`);
  console.log(`Live Gas Price:           ${gasPrice} wei`);
  console.log(`TapeOut Factory:          ${TAPEOUT_FACTORY}`);
  console.log(`DeWebHub (TapeSend):      ${DEWEB_HUB}`);
  console.log(`TAP02ReferenceProcessor:  ${(procArt.bytecode.length - 2) / 2} bytes`);
  console.log(`SiliconSafeFactory:       ${(factoryArt.bytecode.length - 2) / 2} bytes`);
  console.log(`SiliconSafeHerald:        ${(heraldArt.bytecode.length - 2) / 2} bytes`);
  console.log(`CompositeBIOS Keccak256:  ${biosKeccak} (${bios.gateCount} gates / ${bios.netlist.length} bytes)`);

  if (!isLive) {
    console.log('\n[DRY-RUN OK] Artifacts and live X Layer Mainnet RPC verified. Pass --live with DEPLOYER_PRIVATE_KEY to deploy.');
    return;
  }

  const pk = process.env.DEPLOYER_PRIVATE_KEY || process.env.PLINTH_DEPLOYER_PRIVATE_KEY;
  if (!pk || !pk.startsWith('0x')) {
    throw new Error('Set DEPLOYER_PRIVATE_KEY=0x... (or PLINTH_DEPLOYER_PRIVATE_KEY) to run --live deployment');
  }
  const account = privateKeyToAccount(pk);
  const startBal = await pub.getBalance({ address: account.address });
  console.log(`\nDeployer: ${account.address} | Balance: ${formatEther(startBal)} OKB`);
  if (startBal === 0n) throw new Error('Deployer has 0 OKB on X Layer Mainnet');

  const wallet = createWalletClient({ account, chain: xlayerChain, transport: http(XLAYER_RPC) });

  // 1. Deploy TAP02ReferenceProcessor (skipping $10 custom CPU fee while executing full 392-gate BIOS)
  const procTx = await wallet.deployContract({
    abi: procArt.abi,
    bytecode: procArt.bytecode,
    args: [],
  });
  console.log(`[1/5] Deploying TAP02ReferenceProcessor tx: ${procTx}`);
  const procReceipt = await pub.waitForTransactionReceipt({ hash: procTx });
  const procAddr = procReceipt.contractAddress;
  console.log(`      TAP02ReferenceProcessor deployed at: ${procAddr}`);

  // 2. Register 392-gate CompositeTreasuryBIOS (circuitId = 1)
  const tapeTx = await wallet.writeContract({
    address: procAddr,
    abi: procArt.abi,
    functionName: 'tapeout',
    args: [bios.netlistHex, bios.nIn, bios.nOut],
  });
  console.log(`[2/5] Taping out CompositeTreasuryBIOS tx: ${tapeTx}`);
  await pub.waitForTransactionReceipt({ hash: tapeTx });
  const circuitId = 1n;

  // 3. Deploy SiliconSafeFactory
  const factoryTx = await wallet.deployContract({
    abi: factoryArt.abi,
    bytecode: factoryArt.bytecode,
    args: [TAPEOUT_FACTORY, procAddr],
  });
  console.log(`[3/5] Deploying SiliconSafeFactory tx: ${factoryTx}`);
  const factoryReceipt = await pub.waitForTransactionReceipt({ hash: factoryTx });
  const factoryAddr = factoryReceipt.contractAddress;
  console.log(`      SiliconSafeFactory deployed at: ${factoryAddr}`);

  // 4. Deploy SiliconSafeHerald
  const heraldTx = await wallet.deployContract({
    abi: heraldArt.abi,
    bytecode: heraldArt.bytecode,
    args: [DEWEB_HUB, account.address],
  });
  console.log(`[4/5] Deploying SiliconSafeHerald tx: ${heraldTx}`);
  const heraldReceipt = await pub.waitForTransactionReceipt({ hash: heraldTx });
  const heraldAddr = heraldReceipt.contractAddress;
  console.log(`      SiliconSafeHerald deployed at: ${heraldAddr}`);

  // 5. Create Genesis Live SiliconSafeVault via SiliconSafeFactory
  const vaultTx = await wallet.writeContract({
    address: factoryAddr,
    abi: factoryArt.abi,
    functionName: 'createVault',
    args: [
      procAddr,
      circuitId,
      biosKeccak,
      [account.address],
      1,
      100,
      [USDT0],
    ],
  });
  console.log(`[5/5] Creating Genesis SiliconSafeVault tx: ${vaultTx}`);
  const vaultReceipt = await pub.waitForTransactionReceipt({ hash: vaultTx });
  const genesisVaultAddr = await pub.readContract({
    address: factoryAddr,
    abi: factoryArt.abi,
    functionName: 'allVaults',
    args: [0n],
  });
  const endBal = await pub.getBalance({ address: account.address });
  console.log(`      Genesis SiliconSafeVault deployed at: ${genesisVaultAddr}`);
  console.log(`\nTotal OKB Spent: ${formatEther(startBal - endBal)} OKB | Remaining: ${formatEther(endBal)} OKB`);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const record = {
    network: 'OKX X Layer Mainnet',
    chainId: 196,
    deployedAt: new Date().toISOString(),
    deployer: account.address,
    tapeOutProtocol: {
      processorFactory: TAPEOUT_FACTORY,
      deWebHub: DEWEB_HUB,
      usdt0: USDT0,
    },
    contracts: {
      tap02ReferenceProcessor: { address: procAddr, txHash: procTx, blockNumber: Number(procReceipt.blockNumber) },
      compositeBiosRegistration: { circuitId: 1, keccak256: biosKeccak, txHash: tapeTx },
      siliconSafeFactory: { address: factoryAddr, txHash: factoryTx, blockNumber: Number(factoryReceipt.blockNumber) },
      siliconSafeHerald: { address: heraldAddr, txHash: heraldTx, blockNumber: Number(heraldReceipt.blockNumber) },
      genesisVault: { address: genesisVaultAddr, txHash: vaultTx, blockNumber: Number(vaultReceipt.blockNumber) },
    },
  };
  fs.writeFileSync(path.join(OUT_DIR, 'xlayer-196.json'), JSON.stringify(record, null, 2));
  console.log('Saved deployment manifest to contracts/deployments/xlayer-196.json');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
