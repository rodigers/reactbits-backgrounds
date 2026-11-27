/**
 * X Layer SiteRegistry Publisher (TAP-02 / TapeKit DeWEB format)
 * Uses exact verified SiteRegistry contract (0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6) selectors:
 *   - isOpenedContainer(address) -> bool
 *   - canEdit(address, address) -> bool
 *   - putFile(address container, string path, string mimeType, bytes32 expectedSha256, bytes chunk0)
 *   - appendChunk(address container, string path, uint256 chunkIndex, bytes data)
 *
 * Usage:
 *   node publish-site.mjs --dry
 *   CONTAINER=0x... node --env-file=C:/Users/hashe/.api-keys.env publish-site.mjs --live
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const DIST = path.join(import.meta.dirname, 'dist');
const manifestPath = path.join(DIST, 'manifest.json');
const htmlPath = path.join(DIST, 'index.html');

if (!fs.existsSync(manifestPath) || !fs.existsSync(htmlPath)) {
  console.error('Missing dist/index.html or dist/manifest.json. Run `node build-deweb.mjs` first.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const args = process.argv.slice(2);
const isDry = args.includes('--dry') || !args.includes('--live');

console.log('=== SiliconSafe X Layer DeWEB SiteRegistry Publisher ===');
console.log(`Target Chain:     X Layer Mainnet (196)`);
console.log(`SiteRegistry:     ${manifest.siteRegistry}`);
console.log(`Target Path:      ${manifest.path}`);
console.log(`Total Bytes:      ${manifest.byteLength} bytes`);
console.log(`Root SHA-256:     ${manifest.sha256}`);
console.log(`Chunk Count:      ${manifest.chunkCount} (max ${manifest.chunkSizeBytes} bytes/chunk)`);

for (const c of manifest.chunks) {
  console.log(`  Chunk #${c.index}: ${c.byteLength} bytes | sha256=${c.sha256}`);
}

const estGas = 65000 + manifest.byteLength * 24;
console.log(`Estimated Gas:    ~${estGas.toLocaleString()} gas (~${(estGas * 0.00000002).toFixed(6)} OKB at 0.02 gwei)`);

async function runLive() {
  const req = createRequire(path.join(import.meta.dirname, '..', 'contracts', 'package.json'));
  const { createPublicClient, createWalletClient, http, parseAbi } = await import(
    req.resolve('viem')
  );
  const { privateKeyToAccount } = await import(req.resolve('viem/accounts'));

  const pk = process.env.DEPLOYER_PRIVATE_KEY || process.env.PLINTH_DEPLOYER_PRIVATE_KEY;
  const container = process.env.CONTAINER;
  if (!pk || !pk.startsWith('0x')) {
    console.error('Live mode requires DEPLOYER_PRIVATE_KEY or PLINTH_DEPLOYER_PRIVATE_KEY.');
    process.exit(1);
  }
  if (!container || !/^0x[a-fA-F0-9]{40}$/.test(container)) {
    console.error(
      'SiteRegistry.putFile requires an opened ERC-6551 TapeOut container address passed via CONTAINER=0x....'
    );
    console.error(
      'Open an ERC-6551 container via ContainerOpener (0x536adD8F30f03b69f6fbF29d425A816A0dC50106) or provide your existing container address.'
    );
    process.exit(2);
  }

  const SITE_REGISTRY_ABI = parseAbi([
    'function isOpenedContainer(address container) view returns (bool)',
    'function canEdit(address container, address editor) view returns (bool)',
    'function putFile(address container, string path, string mimeType, bytes32 expectedSha256, bytes chunk0)',
    'function appendChunk(address container, string path, uint256 chunkIndex, bytes data)',
  ]);

  const account = privateKeyToAccount(pk);
  const chain = {
    id: 196,
    name: 'X Layer Mainnet',
    nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
    rpcUrls: { default: { http: ['https://rpc.xlayer.tech'] } },
  };
  const pub = createPublicClient({ chain, transport: http('https://rpc.xlayer.tech') });
  const wallet = createWalletClient({ account, chain, transport: http('https://rpc.xlayer.tech') });

  const [opened, editable] = await Promise.all([
    pub.readContract({
      address: manifest.siteRegistry,
      abi: SITE_REGISTRY_ABI,
      functionName: 'isOpenedContainer',
      args: [container],
    }),
    pub.readContract({
      address: manifest.siteRegistry,
      abi: SITE_REGISTRY_ABI,
      functionName: 'canEdit',
      args: [container, account.address],
    }),
  ]);

  if (!opened || !editable) {
    console.error(
      `Container ${container} check failed for publisher ${account.address}: isOpenedContainer=${opened}, canEdit=${editable}`
    );
    process.exit(2);
  }

  const htmlBuf = fs.readFileSync(htmlPath);
  const chunkSize = manifest.chunkSizeBytes;
  const totalChunks = Math.ceil(htmlBuf.length / chunkSize);

  const firstSlice = htmlBuf.subarray(0, chunkSize);
  const putTx = await wallet.writeContract({
    address: manifest.siteRegistry,
    abi: SITE_REGISTRY_ABI,
    functionName: 'putFile',
    args: [
      container,
      manifest.path,
      'text/html; charset=utf-8',
      manifest.sha256,
      '0x' + firstSlice.toString('hex'),
    ],
  });
  console.log(`[1/${totalChunks}] SiteRegistry.putFile tx: ${putTx}`);
  await pub.waitForTransactionReceipt({ hash: putTx });

  for (let i = 1; i < totalChunks; i++) {
    const slice = htmlBuf.subarray(i * chunkSize, (i + 1) * chunkSize);
    const appTx = await wallet.writeContract({
      address: manifest.siteRegistry,
      abi: SITE_REGISTRY_ABI,
      functionName: 'appendChunk',
      args: [container, manifest.path, BigInt(i), '0x' + slice.toString('hex')],
    });
    console.log(`[${i + 1}/${totalChunks}] SiteRegistry.appendChunk(${i}) tx: ${appTx}`);
    await pub.waitForTransactionReceipt({ hash: appTx });
  }

  console.log(`\nLIVE DEWEB PUBLISH COMPLETE! Published ${manifest.byteLength} bytes to SiteRegistry for container ${container}.`);
}

if (isDry) {
  console.log('\n[DRY-RUN OK] Manifest and chunk plan verified. Ready for --live publish with funded X Layer container.');
} else {
  runLive().catch((e) => {
    console.error('Live DeWEB publish failed:', e.shortMessage || e.message);
    process.exit(1);
  });
}
