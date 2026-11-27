/**
 * Real Client-Side TapeSend Cryptographic Envelope Module
 * Matches @tapekit/send cryptography:
 *   - Key Agreement: X25519 (RFC 7748) via @noble/curves/ed25519
 *   - AEAD Cipher:   XChaCha20-Poly1305 (24-byte nonce + 16-byte tag) via @noble/ciphers/chacha
 *   - Digest:        keccak256(ref || keccak256(payload)) matching DeWebHub.digestOf()
 */

import { x25519 } from '@noble/curves/ed25519';
import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { sha256 } from '@noble/hashes/sha256';
import { concatBytes, keccak256, toBytes, toHex } from 'viem';

export interface SignerIdentity {
  id: number;
  label: string;
  role: string;
  address: `0x${string}`;
  containerAddress: `0x${string}`;
  endpoint: `0x${string}`;
  x25519PrivKey: Uint8Array;
  x25519PubKey: Uint8Array;
  x25519PubHex: `0x${string}`;
}

export interface SealedEnvelope {
  id: string;
  senderAddress: `0x${string}`;
  senderLabel: string;
  recipientAddress: `0x${string}`;
  recipientEndpoint: `0x${string}`;
  proposalRef: `0x${string}`;
  ephemeralPubHex: `0x${string}`;
  nonceHex: `0x${string}`;
  ciphertextHex: `0x${string}`;
  payloadHex: `0x${string}`;
  deWebHubDigest: `0x${string}`;
  timestamp: number;
  plaintextPreview: string;
}

function derivedLocalAddress(seed: string): `0x${string}` {
  const h = keccak256(toBytes(seed));
  return ('0x' + h.slice(-40)) as `0x${string}`;
}

function deterministicPrivKey(seedLabel: string): Uint8Array {
  return sha256(new TextEncoder().encode(`SiliconSafe:LocalX25519:v1:${seedLabel}`));
}

/**
 * Creates 3 transparently labeled local X25519 session keypairs for browser E2E testing.
 * These are local sandbox keys (not funded mainnet wallets).
 */
export function createInstitutionalSigners(): SignerIdentity[] {
  const specs = [
    { id: 0, label: 'Local Key 1 · Officer', role: 'Local Sandbox Key' },
    { id: 1, label: 'Local Key 2 · Risk', role: 'Local Sandbox Key' },
    { id: 2, label: 'Local Key 3 · HSM', role: 'Local Sandbox Key' },
  ];

  return specs.map((s) => {
    const address = derivedLocalAddress(`SiliconSafe:Signer:${s.id}`);
    const containerAddress = derivedLocalAddress(`SiliconSafe:Container:${s.id}`);
    const priv = deterministicPrivKey(address);
    const pub = x25519.getPublicKey(priv);
    // DeWebHub endpoint format: uint32(0) || uint64(196) || address
    const endpoint = ('0x0000000000000000000000c4' + containerAddress.slice(2).toLowerCase()) as `0x${string}`;
    return {
      ...s,
      address,
      containerAddress,
      endpoint,
      x25519PrivKey: priv,
      x25519PubKey: pub,
      x25519PubHex: toHex(pub),
    };
  });
}

function randomBytes(len: number): Uint8Array {
  const out = new Uint8Array(len);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(out);
  } else {
    for (let i = 0; i < len; i++) out[i] = Math.floor(Math.random() * 256);
  }
  return out;
}

export function sealTapeSendPayload(
  sender: SignerIdentity,
  recipient: SignerIdentity,
  proposalRef: `0x${string}`,
  plaintextObject: unknown
): SealedEnvelope {
  const plaintextStr = JSON.stringify(plaintextObject, null, 2);
  const plaintextBytes = new TextEncoder().encode(plaintextStr);

  const ephPriv = randomBytes(32);
  const ephPub = x25519.getPublicKey(ephPriv);
  const sharedSecret = x25519.getSharedSecret(ephPriv, recipient.x25519PubKey);
  const aeadKey = sha256(concatBytes([sharedSecret, toBytes(proposalRef)]));

  const nonce = randomBytes(24);
  const cipher = xchacha20poly1305(aeadKey, nonce);
  const ciphertext = cipher.encrypt(plaintextBytes);

  const wirePayload = concatBytes([ephPub, nonce, ciphertext]);
  const payloadHash = keccak256(wirePayload);
  const deWebHubDigest = keccak256(concatBytes([toBytes(proposalRef), toBytes(payloadHash)]));

  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    senderAddress: sender.address,
    senderLabel: sender.label,
    recipientAddress: recipient.address,
    recipientEndpoint: recipient.endpoint,
    proposalRef,
    ephemeralPubHex: toHex(ephPub),
    nonceHex: toHex(nonce),
    ciphertextHex: toHex(ciphertext),
    payloadHex: toHex(wirePayload),
    deWebHubDigest,
    timestamp: Date.now(),
    plaintextPreview: plaintextStr,
  };
}

export function openTapeSendPayload(
  recipient: SignerIdentity,
  envelope: SealedEnvelope
): string {
  const wire = toBytes(envelope.payloadHex);
  if (wire.length < 56) throw new Error('Payload too short');
  const ephPub = wire.slice(0, 32);
  const nonce = wire.slice(32, 56);
  const ciphertext = wire.slice(56);

  const sharedSecret = x25519.getSharedSecret(recipient.x25519PrivKey, ephPub);
  const aeadKey = sha256(concatBytes([sharedSecret, toBytes(envelope.proposalRef)]));
  const cipher = xchacha20poly1305(aeadKey, nonce);
  const plaintext = cipher.decrypt(ciphertext);
  return new TextDecoder().decode(plaintext);
}
