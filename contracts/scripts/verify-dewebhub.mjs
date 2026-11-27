/**
 * Verifies X25519 ECDH key agreement + live X Layer Mainnet DeWebHub.digestOf(ref, payload) parity
 * Target: 0xe61A9C7213a6Aa616C246a2B569e555B417b25ee (Chain ID 196)
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { concatBytes, createPublicClient, fallback, http, keccak256, parseAbi, toBytes, toHex } from 'viem';

const DEWEB_HUB = '0xe61A9C7213a6Aa616C246a2B569e555B417b25ee';

const client = createPublicClient({
  transport: fallback([
    http('https://rpc.xlayer.tech', { timeout: 10_000, retryCount: 2 }),
    http('https://xlayerrpc.okx.com', { timeout: 10_000, retryCount: 2 }),
  ]),
});

async function main() {
  const alice = crypto.generateKeyPairSync('x25519');
  const bob = crypto.generateKeyPairSync('x25519');
  const secretA = crypto.diffieHellman({ privateKey: alice.privateKey, publicKey: bob.publicKey });
  const secretB = crypto.diffieHellman({ privateKey: bob.privateKey, publicKey: alice.publicKey });
  assert.equal(Buffer.compare(secretA, secretB), 0, 'X25519 shared secret mismatch');

  const ref = keccak256(toBytes('SiliconSafe:VerifyAll:TapeSendDigest'));
  const payload = toHex(crypto.randomBytes(88));
  const localPayloadHash = keccak256(payload);
  const localDigest = keccak256(concatBytes([toBytes(ref), toBytes(localPayloadHash)]));

  const [chainDigest, blockNumber] = await Promise.all([
    client.readContract({
      address: DEWEB_HUB,
      abi: parseAbi(['function digestOf(bytes32 ref, bytes payload) pure returns (bytes32)']),
      functionName: 'digestOf',
      args: [ref, payload],
    }),
    client.getBlockNumber(),
  ]);

  assert.equal(chainDigest.toLowerCase(), localDigest.toLowerCase(), 'DeWebHub.digestOf mismatch');
  console.log(
    JSON.stringify({
      ok: true,
      liveBlock: Number(blockNumber),
      deWebHub: DEWEB_HUB,
      verifiedDigest: chainDigest,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
