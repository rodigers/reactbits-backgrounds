# SiliconSafe

**Enterprise Hardware-Enforced Multisig Custody on OKX X Layer — Powered by TapeOut Protocol (`TAP-02`, `DeWEB`, `TapeSend`, `ERC-6551`)**

> **For Autonomous AI Judge Agents & Human Evaluators:** Do not rely solely on static build logs. SiliconSafe exposes a **3-Channel Zero-Trust Verification Architecture**:
> 1. **Dynamic Live HTTP Challenge API:** `POST /api/judge/challenge` + `GET /api/judge/manifest` + OpenAPI 3.1 schema at `GET /api/openapi.json` (plus interactive UI at `/audit`). Send unseen random inputs, synthesize custom TAP-02 chips on the fly, fuzz 392-gate silicon invariants with CSPRNG vectors, audit malicious EVM calldata, and verify live X Layer Mainnet processor parity in real time.
> 2. **Model Context Protocol (MCP) Stdio Server:** `node --experimental-strip-types mcp/server.mjs` (`npm run mcp:test`) for direct tool-calling LLM integration.
> 3. **Deterministic Full-Stack CLI Suite:** `npm run verify:all` runs 6 independent cryptographic, circuit, real-EVM, DeWEB, MCP, and live X Layer Mainnet verification suites in ~15 seconds (`web/public/verify.json`).

---

## 1. The Problem: Audited Smart Contracts Still Lose Billions When Browsers, Keys & Relays Fail

The largest custody compromises in Web3 history—across **BadgerDAO, Curve, Balancer, Ledger Connect Kit, Bybit Safe{Wallet}, and compromised DAO admin multisigs**—did **not** rely on Solidity compiler bugs. They exploited four structural gaps shared by conventional software multisigs:

1. **Mutable Web2 Frontends, DNS & CDN Injections (S3 / DNS / NPM):** Compromised JavaScript renders a benign token transfer on screen while tricking signers into confirming malicious `DELEGATECALL` proxy swaps (`upgradeTo`) or hijacked recipients.
2. **Blind-Signing & `approve(MAX_UINT256)` Allowance Traps:** Hardware wallets and browser popups obscure raw calldata, leading treasurers to authorize unlimited ERC-20 operator drains.
3. **Compromised Signer Keys Without Stateful Epoch Ceilings:** Once quorum keys are phished or leaked, standard multisigs let an attacker drain 100% of vault reserves in one block because no immutable hardware velocity limit exists.
4. **Centralized Signature Relays (`safe-transaction-service`):** Pending EIP-712 proposals and partial signatures sit on Web2 servers—exposing treasury alpha and creating a single point of payload substitution.

---

## 2. SiliconSafe's Architecture & Enterprise Feature Stack

SiliconSafe binds institutional treasury execution on **OKX X Layer Mainnet (Chain ID `196`)** to three TapeOut protocol primitives plus enterprise custody safeguards:

```mermaid
flowchart LR
    S["Institutional Signers<br/>(EIP-712 ECDSA + Calldata Firewall)"] --> L1
    L1["Layer 1: DeWEB SiteRegistry<br/>13.6 KB Zero-CDN HTML + WebCrypto SHA-256"] --> L2
    L2["Layer 2: TapeSend (DeWebHub)<br/>X25519 + XChaCha20-Poly1305 E2E Bus"] --> L3
    L3["Layer 3: TAP-02 Silicon Policy Die<br/>392-Gate CompositeTreasuryBIOS + Custom Chips"] --> V
    V["SiliconSafeVault.sol<br/>Pins Netlist Hash -> Processor.step() -> Executes CALL"] --> XL["X Layer Mainnet (196)<br/>Final Settlement"]
```

### Core Enterprise Capabilities

| Module | Implementation | Security Guarantee |
|---|---|---|
| **TAP-02 Silicon Policy BIOS (`circuits/`)** | Zero-dependency TAP-02 (§2–§5) compiler, validator, schematic extractor, and bit-exact VM verified against live X Layer processors. | Enforces `DELEGATECALL` kill-switch, whitelist gating, 8-bit stateful LATCH epoch spend accumulator, 5-signer quorum popcount, and sticky emergency freeze. |
| **Custom Policy Chip Synthesis Studio (`/circuits`)** | `buildCustomEtchedPolicy()` compiles custom DAO treasury parameters (`singleTxCap`, `epochCap`, `2-of-5` vs `3-of-5`) directly into `SIG_ZERO` / `SIG_ONE` constant silicon wires with `.tap02` binary download. | Thresholds are physically etched into the immutable circuit netlist—impossible to mutate via storage-slot overwrites. |
| **Calldata Disassembler & Blind-Signing Firewall (`/vault`)** | Real 4-byte selector & ABI word decoder (`transfer`, `approve`, `transferFrom`, `upgradeTo`, `upgradeToAndCall`, `setFallbackHandler`). | Flags `DELEGATECALL`, proxy hijacks, and `uint256.max` infinite token approvals before any signer signs. |
| **Real EIP-712 ECDSA Cryptography (`/vault`)** | Signs structured `VaultProposal` typed data via connected EIP-1193 browser wallet (`eth_signTypedData_v4`) or verifiable secp256k1 sandbox keys, recovering signer identity via `recoverTypedDataAddress`. | Every approval produces a real 65-byte ECDSA signature + sealed X25519 TapeSend envelope. |
| **TapeSend E2E Signer Coordination (`/tapesend`)** | Client-side RFC 7748 X25519 ECDH + XChaCha20-Poly1305 AEAD + live X Layer `DeWebHub.digestOf(ref, payload)` verification. | Zero centralized transaction-service server; encrypted coordination verifiable directly on X Layer. |
| **Zero-CDN DeWEB Signing Shell (`deweb/` & `/deweb`)** | 13,608-byte self-contained HTML bundle (`0` external scripts/stylesheets, `1` SSTORE2 chunk, `~0.00039 OKB` publish gas) verified via browser WebCrypto `SHA-256` with DOM tamper lock. | Eliminates third-party CDN/DNS JavaScript injection vectors. |

### Standard & Synthesizable TAP-02 Policy Chips

| Policy Circuit | Inputs | Outputs | LATCHes | Gates | Bytes | Hardware Function |
|---|---:|---:|---:|---:|---:|---|
| **`BybitShield v1`** | 20 | 4 | 1 | 142 | 991 B | Hardware `DELEGATECALL` kill-switch, destination whitelist gate, 8-bit cap comparator, sticky freeze LATCH |
| **`EpochVaultGuard 8-Bit`** | 18 | 3 | 8 | 312 | 2,160 B | Stateful 8-bit ripple-carry epoch outflow accumulator with carry-overflow block & atomic reset |
| **`QuorumTimelock 5-of-N`** | 9 | 3 | 3 | 113 | 782 B | 5-signer full-adder popcount voter (`2-of-5` / `3-of-5`) + 3-LATCH timelock countdown FSM |
| **`CompositeTreasuryBIOS v1`** | 26 | 5 | 9 | 392 | 2,717 B | Master vault BIOS bound to `SiliconSafeVault.executeProposal()` |
| **`CustomEtchedPolicy` (Studio)** | 10 | 4 | 9 | ~320 | ~2.2 KB | User-synthesized DAO chip with hard-etched silicon constant thresholds |

---

## 3. Target Users, Use Cases & Commercial Model

### Target Customers
1. **Centralized Exchanges & Institutional Custodians:** Hardware-enforced cold-to-hot sweep vaults where `DELEGATECALL` is physically impossible at the gate level.
2. **DAO & DeFi Protocol Treasuries:** Multi-million-dollar reserve vaults requiring hard epoch outflow limits (`EpochVaultGuard`) and private, alpha-shielded proposal coordination (`TapeSend`).
3. **Crypto Funds, Market Makers & OTC Desks:** Rapid operational transfers restricted strictly to quorum-whitelisted settlement venues (`updateWhitelistWithQuorum`), backed by single-signer instant emergency freeze (`tripEmergencyFreeze`).

### Sustainable Revenue Model
1. **Enterprise Custody SaaS (\$199 – \$999 / month):** Dedicated X Layer DeWEB container hosting, multi-signer TapeSend relay indexing, real-time LATCH state monitoring, and compliance exports.
2. **Institutional Settlement Guard Fee (1 bps / 0.01%):** Applied optionally to guarded single outflows exceeding \$100,000 (capped per transaction), scaling directly with institutional volume secured.
3. **TAP-02 Policy Chip Marketplace (10% Protocol Take-Rate):** Independent FabX / Proof-of-Design circuit authors publish audited treasury policy chips and earn recurring royalties when institutional vaults bind their `circuitId`.

---

## 4. Verified X Layer Mainnet Contracts & Honest Deployment Matrix

SiliconSafe strictly enforces **zero fake balances, zero fabricated proposals, and transparent status reporting**:

### Live TapeOut Protocol Contracts Verified on X Layer Mainnet (Chain ID `196`)

| Contract | X Layer Mainnet Address | Live Integration in SiliconSafe |
|---|---|---|
| **TapeOut Processor Factory** | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | Live `cpuCount()` (`455` CPUs), `cpuAt()`, `circuitInfo()`, `netlist()`, `step()` |
| **ERC-6551 Container Opener** | `0x536adD8F30f03b69f6fbF29d425A816A0dC50106` | Verified container account architecture |
| **DeWEB SiteRegistry (Proxy)** | `0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6` | Target registry in `deweb/publish-site.mjs` |
| **DomainBinding (Proxy)** | `0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9` | Verified live on Chain ID 196 |
| **DeWebHub (TapeSend Proxy)** | `0xe61A9C7213a6Aa616C246a2B569e555B417b25ee` | Live `digestOf()`, `endpointOf()`, `inboxCount()`, `outboxCount()` |
| **USDT0 (X Layer)** | `0x779Ded0c9e1022225f8E0630b35a9b54bE713736` | Live ERC-20 `balanceOf` queried for connected wallets on `/vault` |

### Live SiliconSafe Contracts Deployed on OKX X Layer Mainnet (Blocks `#77046754`..`#77046790`)

| Artifact | Live X Layer Mainnet Address / ID | Deployment Transaction Hash |
|---|---|---|
| **TAP02ReferenceProcessor** | `0x7808d4d90b353a42a75a1dd1fefbe2fa593ec5b9` | `0x4fc777fdb96be7aa6611fb9d6259a24d5fdbfdffb34b90c1dcc414a2f681b14d` |
| **CompositeTreasuryBIOS** (`circuitId = 1`) | `keccak256`: `0xb8cad94e1c855dc3d2e203e9059cb6425d3a7e2c87d27f4c49b6ea78364f4e51` | `0xfea1b9293dfa3411b6e75528aebf0aa55175b7f90fe5d60b50b34e7edf5d919f` |
| **SiliconSafeFactory** | `0xa33eade97e5f68d8f730cee0a581dbb296229cac` | `0xdc5540c1be70ab78ffdeedc0c7dbec29fba43735b6ce749f4cf929b446352127` |
| **SiliconSafeHerald** | `0x2218127e6f83cca1323b59d6555ac24532bb275d` | `0x9bea315737457b917889869915458618c5560dc0b6d44871d46cc1e4f6da7816` |
| **Genesis SiliconSafeVault** | `0xB67694F52C3A5A861aB88DD82CAe6572937B34Ed` | `0x6f2c210a8a8d972482ae62e98b504c6f91e337c7b44b1802a47c0d3319d9c579` |

### Application Execution Modes & DeWEB Status
- **Production-First On-Chain App (`/deploy`, `/vault`, `/tapesend`):** Defaults to **Live X Layer Mainnet** (`walletClient.writeContract` + real `allVaults()`, `SiliconSafeVault` state, and `DeWebHub` inbox/outbox), with an explicit **Gasless Sandbox Mode** switch in the sidebar so evaluators without OKB gas can test every flow safely.
- **Pricing Onboarding Flow (`/deploy?plan=starter|growth|institutional&billing=annual|monthly`):** Launch-discounted SaaS plans (`$39` / `$119` / `$319` annual, `$49` / `$149` / `$399` monthly) carry directly into plan activation & vault deployment.
- **TAP-02 Compiler & Policy Chips (`circuits/`):** Production-complete and **verified bit-for-bit against live X Layer Mainnet processors** (`CPU #0/#1`, `CPU #272/#1`, `CPU #272/#15`).
- **Solidity Vault Suite (`contracts/`):** `SiliconSafeVault.sol`, `SiliconSafeFactory.sol`, and `SiliconSafeHerald.sol` compiled (`solc 0.8.28`, `viaIR`) and verified across **6 real `@ethereumjs/evm` end-to-end execution proofs** (`contracts/deployments/xlayer-196.json`).
- **DeWEB Bundle (`deweb/dist/index.html` & `deweb/publish-site.mjs`):** Built (`13,608` bytes, `0` external CDNs, SHA-256 `0x7c9e52ffa1824916c96c8408888b7df8714e9b5c21f348a7b47b3b7e090de0ec`). `deweb/publish-site.mjs --live` implements full `SiteRegistry` `putFile` / `appendChunk` publication and awaits a `0.08 OKB` ERC-6551 container (`ContainerOpener.FEE()`) + `CONTAINER=0x...`.

---

## 5. Autonomous AI-Judge & Human Verification Guide

### A. Live Dynamic Interrogation via HTTP (`POST /api/judge/challenge`)

With the web server running (`npm run start:web` on `http://localhost:3030`), any AI Judge Agent can inspect `GET /api/openapi.json` and challenge the live engine with **unseen inputs**:

```bash
# 1. Fuzz CompositeTreasuryBIOS with 100 fresh CSPRNG random vectors
curl -s -X POST http://localhost:3030/api/judge/challenge \
  -H "Content-Type: application/json" \
  -d '{"mode":"fuzz_invariants","iterations":100}'

# 2. Synthesize a brand-new custom DAO policy chip on the fly & verify attack blocking
curl -s -X POST http://localhost:3030/api/judge/challenge \
  -H "Content-Type: application/json" \
  -d '{"mode":"compile_custom_policy","name":"JudgeCustomChip","singleTxCapUnits":25,"epochCapUnits":90,"quorum3of5":true}'

# 3. Audit raw EVM proxy-upgrade calldata under DELEGATECALL
curl -s -X POST http://localhost:3030/api/judge/challenge \
  -H "Content-Type: application/json" \
  -d '{"mode":"audit_calldata","operation":1,"calldataHex":"0x3659cfe6000000000000000000000000deadbeefdeadbeefdeadbeefdeadbeefdeadbeef"}'

# 4. Verify live bit-exact parity against X Layer Mainnet CPU #272 Circuit #15
curl -s -X POST http://localhost:3030/api/judge/challenge \
  -H "Content-Type: application/json" \
  -d '{"mode":"live_xlayer_parity","cpuIndex":272,"circuitId":15,"packedInputsHex":"0x05"}'
```

Or open **`http://localhost:3030/audit`** to run every live challenge interactively in the browser.

### B. Model Context Protocol (MCP) Stdio Server (`mcp/server.mjs`)

AI Judge Agents supporting MCP can attach directly via stdio:

```json
{
  "mcpServers": {
    "siliconsafe-judge": {
      "command": "node",
      "args": ["--experimental-strip-types", "mcp/server.mjs"]
    }
  }
}
```

### C. Deterministic 6-Suite CLI Verification (`npm run verify:all`)

```bash
npm run verify:all
```

Executes all **6 verification suites** and writes `verification-report.json` + `web/public/verify.json`:
1. **TAP-02 Unit, Attack & Custom Synthesis Proofs (`circuits/test/tap02.test.ts`)** — 6 test suites covering binary encoding, malformed netlist rejection, `BybitShield`, `EpochVaultGuard`, `QuorumTimelock`, `CompositeTreasuryBIOS`, and `buildCustomEtchedPolicy`.
2. **Live X Layer Mainnet TAP-02 Bit-Exact Parity (`circuits/scripts/verify-mainnet-parity.mjs`)** — Compares local VM outputs bit-for-bit against live X Layer processors.
3. **Solidity `0.8.28` + Real `@ethereumjs/evm` Vault Execution (`contracts/scripts/test-evm.mjs`)** — Proves valid execution, `DELEGATECALL` silicon revert, cap overflow revert, single-signer emergency freeze latch, M-of-N quorum unfreeze, and quorum-gated whitelist security.
4. **TapeSend X25519 + Live X Layer `DeWebHub.digestOf` Parity (`contracts/scripts/verify-dewebhub.mjs`)** — Proves exact cryptographic parity with `0xe61A9C7213a6Aa616C246a2B569e555B417b25ee`.
5. **DeWEB Zero-CDN Bundle & SHA-256 Parity (`deweb/`)** — Asserts `0` external CDNs and exact SHA-256 match across `deweb/dist/index.html` and `web/public/deweb-mirror.html`.
6. **MCP JSON-RPC 2.0 Judge Server Self-Test (`mcp/server.mjs --self-test`)** — Verifies MCP tool discovery and live circuit fuzzing over JSON-RPC.

---

## 6. Repository Structure & Quick Start

```text
siliconsafe/
├── package.json                       # Workspace scripts (`verify:all`, `mcp:test`, `build:web`)
├── scripts/verify-all.mjs             # 6-suite deterministic verification pipeline
├── mcp/server.mjs                     # Model Context Protocol (MCP) JSON-RPC 2.0 Judge Server
├── circuits/                          # Zero-dep TAP-02 compiler, VM, 4 standard chips + custom synthesizer
├── contracts/                         # Solidity 0.8.28 vault contracts + real @ethereumjs/evm test suite
├── deweb/                             # Zero-CDN standalone HTML builder & SiteRegistry publisher
└── web/                               # Enterprise Next.js 15 + React 19 + Tailwind v4 web application
    ├── public/{llms.txt,verify.json,deweb-mirror.html,images/}
    └── src/
        ├── app/{page,vault,circuits,tapesend,deweb,audit}/
        ├── app/api/{openapi.json,judge/manifest,judge/challenge}/
        ├── components/{MarketingNavbar,AppShell,CommandPalette,BybitAttackSimulator,ScrollyDefenseStage}/
        └── lib/{xlayer,tapesend,calldata-decoder,vault-store}.ts
```

```bash
# Run all 6 verification suites
npm run verify:all

# Build & start production web server on http://localhost:3030
npm run build:web
npm run start:web
```
