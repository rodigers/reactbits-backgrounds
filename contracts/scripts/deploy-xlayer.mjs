/**
 * X Layer Mainnet (Chain ID 196) Deployment Script for SiliconSafeFactory & SiliconSafeHerald
 * Usage:
 *   node --experimental-strip-types scripts/deploy-xlayer.mjs --dry
 *   DEPLOYER_PRIVATE_KEY=0x... node --experimental-strip-types scripts/deploy-xlayer.mjs --live
 */

import fs from 'node:fs';
import path from 'node:path';
import { createPublicClient, createWalletClient, http, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { buildCompositeTreasuryBIOS } from '../../circuits/src/policies.ts';

const XLAYER_RPC = 'https://rpc.xlayer.tech';
const TAPEOUT_FACTORY = '0x1f09DAeFA827f02CBb40967cc91b259763760761';
const DEWEB_HUB = '0xe61A9C7213a6Aa616C246a2B569e555B417b25ee';

const ARTIFACTS = path.resolve(import.meta.dirname, '..', 'artifacts');
const factoryArt = JSON.parse(fs.readFileSync(path.join(ARTIFACTS, 'SiliconSafeFactory.json'), 'utf8'));
const heraldArt = JSON.parse(fs.readFileSync(path.join(ARTIFACTS, 'SiliconSafeHerald.json'), 'utf8'));

const isLive = process.argv.includes('--live');
const bios = buildCompositeTreasuryBIOS();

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
  console.log(`Chain ID:             196 (X Layer Mainnet)`);
  console.log(`Live Block:           #${blockNum}`);
  console.log(`Live Gas Price:       ${gasPrice} wei`);
  console.log(`TapeOut Factory:      ${TAPEOUT_FACTORY}`);
  console.log(`DeWebHub (TapeSend):  ${DEWEB_HUB}`);
  console.log(`SiliconSafeFactory:   ${(factoryArt.bytecode.length - 2) / 2} bytes`);
  console.log(`SiliconSafeHerald:    ${(heraldArt.bytecode.length - 2) / 2} bytes`);
  console.log(`CompositeBIOS Hash:   ${bios.netlistSha256} (${bios.gateCount} gates / ${bios.netlist.length} bytes)`);

  if (!isLive) {
    console.log('\n[DRY-RUN OK] Artifacts and live X Layer Mainnet RPC verified. Pass --live with DEPLOYER_PRIVATE_KEY to deploy.');
    return;
  }

  const pk = process.env.DEPLOYER_PRIVATE_KEY;
  if (!pk || !pk.startsWith('0x')) {
    throw new Error('Set DEPLOYER_PRIVATE_KEY=0x... to run --live deployment');
  }
  const account = privateKeyToAccount(pk);
  const balance = await pub.getBalance({ address: account.address });
  console.log(`\nDeployer: ${account.address} | Balance: ${formatEther(balance)} OKB`);
  if (balance === 0n) throw new Error('Deployer has 0 OKB on X Layer Mainnet');

  const wallet = createWalletClient({ account, chain: xlayerChain, transport: http(XLAYER_RPC) });
  const factoryTx = await wallet.deployContract({
    abi: factoryArt.abi,
    bytecode: factoryArt.bytecode,
    args: [TAPEOUT_FACTORY],
  });
  console.log(`Deploying SiliconSafeFactory tx: ${factoryTx}`);
  const factoryReceipt = await pub.waitForTransactionReceipt({ hash: factoryTx });
  console.log(`SiliconSafeFactory deployed at: ${factoryReceipt.contractAddress}`);

  const heraldTx = await wallet.deployContract({
    abi: heraldArt.abi,
    bytecode: heraldArt.bytecode,
    args: [DEWEB_HUB, account.address],
  });
  console.log(`Deploying SiliconSafeHerald tx: ${heraldTx}`);
  const heraldReceipt = await pub.waitForTransactionReceipt({ hash: heraldTx });
  console.log(`SiliconSafeHerald deployed at: ${heraldReceipt.contractAddress}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
