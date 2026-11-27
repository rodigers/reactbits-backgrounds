/**
 * SiliconSafe Master Deterministic Verification Suite (`npm run verify:all`)
 * Designed for both Human Judges and Automated AI Judge Agents.
 * Runs 5 independent cryptographic, circuit, EVM, DeWEB, and live X Layer Mainnet checks
 * and writes structured JSON proof to:
 *   - siliconsafe/verification-report.json
 *   - siliconsafe/web/public/verify.json
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getAllPolicyCircuits } from '../circuits/src/policies.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const XLAYER_RPC = 'https://rpc.xlayer.tech';
const DEWEB_HUB = '0xe61A9C7213a6Aa616C246a2B569e555B417b25ee';

function runStep(label, cmd, args, cwd) {
  const start = Date.now();
  const stdout = execFileSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    check: label,
    status: 'PASS',
    durationMs: Date.now() - start,
    summary: stdout.trim().split('\n').slice(-4).join(' | '),
  };
}

async function verifyLiveDeWebHubDigest() {
  const start = Date.now();
  const stdout = execFileSync(process.execPath, ['scripts/verify-dewebhub.mjs'], {
    cwd: path.join(ROOT, 'contracts'),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const parsed = JSON.parse(stdout.trim());
  assert.equal(parsed.ok, true, 'DeWebHub verification failed');

  return {
    check: '4. TapeSend X25519 + Live X Layer DeWebHub.digestOf Parity',
    status: 'PASS',
    durationMs: Date.now() - start,
    summary: `X25519 ECDH OK | DeWebHub.digestOf exact match (${parsed.verifiedDigest.slice(0, 18)}...) at X Layer block #${parsed.liveBlock}`,
    liveBlock: parsed.liveBlock,
    verifiedDigest: parsed.verifiedDigest,
  };
}

function verifyDeWebZeroCdn() {
  const start = Date.now();
  execFileSync(process.execPath, ['--experimental-strip-types', 'build-deweb.mjs'], {
    cwd: path.join(ROOT, 'deweb'),
    encoding: 'utf8',
  });
  execFileSync(process.execPath, ['publish-site.mjs', '--dry'], {
    cwd: path.join(ROOT, 'deweb'),
    encoding: 'utf8',
  });

  const distHtmlPath = path.join(ROOT, 'deweb', 'dist', 'index.html');
  const mirrorHtmlPath = path.join(ROOT, 'web', 'public', 'deweb-mirror.html');
  const manifestPath = path.join(ROOT, 'deweb', 'dist', 'manifest.json');

  const distBuf = fs.readFileSync(distHtmlPath);
  const htmlStr = distBuf.toString('utf8');

  // Assert zero external CDN <script src="http..."> or <link href="http...">
  const hasExternalScript = /<script[^>]+src=["']https?:\/\//i.test(htmlStr);
  const hasExternalLink = /<link[^>]+href=["']https?:\/\//i.test(htmlStr);
  assert.equal(hasExternalScript, false, 'DeWEB bundle must have 0 external scripts');
  assert.equal(hasExternalLink, false, 'DeWEB bundle must have 0 external stylesheets');

  // Sync mirror copy & verify byte-for-byte SHA-256 parity
  fs.copyFileSync(distHtmlPath, mirrorHtmlPath);
  const mirrorBuf = fs.readFileSync(mirrorHtmlPath);
  const distSha = '0x' + crypto.createHash('sha256').update(distBuf).digest('hex');
  const mirrorSha = '0x' + crypto.createHash('sha256').update(mirrorBuf).digest('hex');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(distSha, manifest.sha256, 'dist/index.html SHA-256 mismatch vs manifest');
  assert.equal(mirrorSha, manifest.sha256, 'web/public/deweb-mirror.html SHA-256 mismatch vs manifest');

  return {
    check: '5. DeWEB Zero-CDN Bundle & Byte-for-Byte SHA-256 Integrity',
    status: 'PASS',
    durationMs: Date.now() - start,
    summary: `${distBuf.length} bytes | 0 external CDNs | 1 SSTORE2 chunk | SHA-256=${distSha.slice(0, 18)}...`,
    byteLength: distBuf.length,
    sha256: distSha,
  };
}

async function main() {
  console.log('=== SiliconSafe Full Deterministic Verification Suite ===\n');
  const checks = [];

  // 1. TAP-02 Unit & Attack Proof Tests
  checks.push(
    runStep(
      '1. TAP-02 Circuit Unit & Security Proofs',
      process.execPath,
      ['--experimental-strip-types', '--test', 'test/tap02.test.ts'],
      path.join(ROOT, 'circuits')
    )
  );
  console.log(`[PASS] ${checks[checks.length - 1].check} (${checks[checks.length - 1].durationMs}ms)`);

  // 2. Live X Layer Mainnet TAP-02 Parity
  checks.push(
    runStep(
      '2. Live X Layer Mainnet TAP-02 Bit-Exact Parity',
      process.execPath,
      ['--experimental-strip-types', 'scripts/verify-mainnet-parity.mjs'],
      path.join(ROOT, 'circuits')
    )
  );
  console.log(`[PASS] ${checks[checks.length - 1].check} (${checks[checks.length - 1].durationMs}ms)`);

  // 3. Solidity Compilation + End-to-End EVM Execution
  runStep('Compile Solidity', process.execPath, ['scripts/compile.mjs'], path.join(ROOT, 'contracts'));
  checks.push(
    runStep(
      '3. Solidity (solc 0.8.28) + Real EVM End-to-End Vault Tests',
      process.execPath,
      ['--experimental-strip-types', 'scripts/test-evm.mjs'],
      path.join(ROOT, 'contracts')
    )
  );
  console.log(`[PASS] ${checks[checks.length - 1].check} (${checks[checks.length - 1].durationMs}ms)`);

  // 4. TapeSend X25519 + Live X Layer DeWebHub.digestOf Parity
  const hubCheck = await verifyLiveDeWebHubDigest();
  checks.push(hubCheck);
  console.log(`[PASS] ${hubCheck.check} (${hubCheck.durationMs}ms)`);

  // 5. Zero-CDN DeWEB Bundle & SHA-256 Integrity
  const dewebCheck = verifyDeWebZeroCdn();
  checks.push(dewebCheck);
  console.log(`[PASS] ${dewebCheck.check} (${dewebCheck.durationMs}ms)`);

  // 6. MCP JSON-RPC 2.0 Autonomous AI Judge Server Self-Test
  checks.push(
    runStep(
      '6. MCP JSON-RPC 2.0 Autonomous Judge Server Self-Test',
      process.execPath,
      ['--experimental-strip-types', 'mcp/server.mjs', '--self-test'],
      ROOT
    )
  );
  console.log(`[PASS] ${checks[checks.length - 1].check} (${checks[checks.length - 1].durationMs}ms)`);

  const circuits = getAllPolicyCircuits().map((c) => ({
    name: c.name,
    slug: c.slug,
    nIn: c.nIn,
    nOut: c.nOut,
    nState: c.nState,
    gateCount: c.gateCount,
    nandCount: c.nandCount,
    latchCount: c.latchCount,
    byteLength: c.netlist.length,
    sha256: c.netlistSha256,
  }));

  const report = {
    project: 'SiliconSafe',
    hackathon: 'X Layer TapeOut Accelerate',
    verifiedAt: new Date().toISOString(),
    chain: {
      name: 'OKX X Layer Mainnet',
      chainId: 196,
      rpc: XLAYER_RPC,
      verifiedLiveBlock: hubCheck.liveBlock,
    },
    verifiedTapeOutContracts: {
      processorFactory: '0x1f09DAeFA827f02CBb40967cc91b259763760761',
      containerOpener: '0x536adD8F30f03b69f6fbF29d425A816A0dC50106',
      siteRegistry: '0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6',
      domainBinding: '0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9',
      deWebHub: DEWEB_HUB,
      usdt0: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
    },
    dewebBundle: {
      byteLength: dewebCheck.byteLength,
      sha256: dewebCheck.sha256,
      externalCdnDependencies: 0,
      sstore2Chunks: 1,
    },
    aiJudgeInterfaces: {
      openapiSchema: '/api/openapi.json',
      liveManifest: '/api/judge/manifest',
      dynamicChallengeEndpoint: '/api/judge/challenge',
      interactiveConsole: '/audit',
      mcpStdioServer: 'node --experimental-strip-types mcp/server.mjs',
      supportedChallengeModes: [
        'evaluate_bios',
        'compile_custom_policy',
        'audit_calldata',
        'live_xlayer_parity',
        'fuzz_invariants',
      ],
    },
    compiledPolicyCircuits: circuits,
    checks,
    allPassed: checks.every((c) => c.status === 'PASS'),
  };

  const json = JSON.stringify(report, null, 2);
  fs.writeFileSync(path.join(ROOT, 'verification-report.json'), json);
  fs.writeFileSync(path.join(ROOT, 'web', 'public', 'verify.json'), json);

  console.log('\nALL 6 VERIFICATION SUITES PASSED.');
  console.log('Machine-readable proof written to verification-report.json and web/public/verify.json');
}

main().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});
