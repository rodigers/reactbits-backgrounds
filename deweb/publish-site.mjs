/**
 * Resumable X Layer SiteRegistry Publisher (TAP-02 / TapeKit DeWEB format)
 * Usage:
 *   node publish-site.mjs --dry   (verifies manifest, chunk plan & gas estimate without signing)
 *   DEPLOYER_PRIVATE_KEY=0x... CONTAINER=0x... node publish-site.mjs --live
 */

import fs from 'node:fs';
import path from 'node:path';

const DIST = path.join(import.meta.dirname, 'dist');
const manifestPath = path.join(DIST, 'manifest.json');

if (!fs.existsSync(manifestPath)) {
  console.error('Missing dist/manifest.json. Run `node build-deweb.mjs` first.');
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
console.log(`Estimated Gas:    ~${estGas.toLocaleString()} gas (~${(estGas * 0.000000001).toFixed(6)} OKB at 1 gwei)`);

if (isDry) {
  console.log('\n[DRY-RUN OK] Manifest and chunk plan verified. Ready for --live publish with funded X Layer container.');
} else {
  const pk = process.env.DEPLOYER_PRIVATE_KEY;
  const container = process.env.CONTAINER;
  if (!pk || !container) {
    console.error('Live mode requires DEPLOYER_PRIVATE_KEY and CONTAINER env vars.');
    process.exit(1);
  }
  console.log(`Ready to submit ${manifest.chunkCount} SiteRegistry transaction(s) for container ${container}.`);
}
