# SiliconSafe Landing Redesign: Execution Spec ("Tape-out" direction)

> **Audience:** an implementing agent. Do exactly what this document says. Do not re-open the art direction.
> **Repo:** `c:\Users\hashe\Documents\projext\siliconsafe` (Next.js 15, React 19, Tailwind v4, viem, framer-motion available, lucide-react available).
> **Scope:** rebuild `/` (the landing page) from scratch. Tokens, fonts, brand mark and nav were already changed globally, so the app pages (`/deploy /vault /circuits /tapesend /deweb /audit`) must be regression-checked, not redesigned.
> **Do NOT touch:** `contracts/`, `contracts/deployments/xlayer-196.json`, `circuits/`, `deweb/`, `mcp/`, `web/src/lib/xlayer.ts` addresses, `web/src/app/api/**`.

---

## 0. Why this redesign exists (user feedback, verbatim intent)

The user rejected the current landing page as "AI slop, ugly, generic" even after many explanations. They want a **modern, long, high-converting SaaS/fintech marketing landing page** that looks like a $50k-$100k studio designed it for this specific product.

What the current page does wrong (all of these must disappear):

| Current problem | Rule for the new page |
|---|---|
| 50/50 hero: H1 left, white card right | Full-bleed hero, headline spans the width, live visual is the whole hero background |
| White rounded cards with soft shadows everywhere | No card cages. Containers are hairlines, crop marks and whitespace |
| Small pill badges and eyebrow labels (`Live on OKX X Layer...`, `Why Software Multisigs Fail`) | **Zero** eyebrows, chips, badges, kickers |
| Tabs of identical cards for threats / solutions | Editorial ledger + pinned scroll stage with real demos |
| Generic emerald-on-white palette, Outfit + Plus Jakarta | New palette and fonts (section 2) |
| Decorative AI-generated die photos (`/images/*.jpg`) | Do not use them. All visuals are drawn from the real netlist in code |
| Icons in tinted squares | Custom line icons, no tile backgrounds |

Hard rules (from the `gemini-frontend-design` and `adaptive-art-direction` skills, already read):

1. At most **2 font families** on the landing page. No third display/mono webfont. `font-variant-numeric: tabular-nums` for numbers. A monospace stack is allowed **only** inside hash/code/address contexts.
2. At most **3 body font sizes**: 18px body, 15px secondary/UI, 13px meta. Hero H1 and the nav wordmark are exempt. Nothing under 13px above the fold.
3. Sentence case for labels. No ALL CAPS micro-labels. Body prose max 65ch. Display tracking `-0.02em` to `-0.05em`.
4. At most **one primary CTA button per section**. Mode/option choices use segmented controls, radio lists, or direct canvas interaction, never button clusters.
5. No decorative numbering (`01`, `02`), no fake "LIVE" dots, no fake "SCROLL" cues, no rotated edge text. Numbered steps only where the sequence is genuinely a sequence.
6. **No fabricated data.** No fake customer logos, testimonials, TVL, user counts. Only the verified facts in this document.
7. Copy contains **no em dashes** and no spaced en dashes. Lead headings with benefits. No filler words ("seamless", "elevate", "reimagined", "cutting-edge").
8. All CSS transitions name explicit properties (never `transition: all`). Honor `prefers-reduced-motion`.
9. `@import url(...)` must precede `@import "tailwindcss";` in `globals.css` (already true, keep it).
10. Nav glass rule: header is `position: fixed` with transparent background; blur lives only on the innermost bar; no ancestor of the glass bar has `overflow: hidden`, `transform`, `filter`, `will-change`, or `isolation`. `<main>` does not need `pt-20` any more because the hero bleeds to `y = 0` behind the nav.
11. Windows PowerShell 5.1: **never** use `&&`. Put commands on separate lines and check `$LASTEXITCODE`.
12. Dev ports: port `3030` may be held by an old server. If `EADDRINUSE`, use `-p 3031` (or 3032). Do not loop on kill/restart.

---

## 1. Project design diagnosis

- **Product:** SiliconSafe is a multisig vault on OKX X Layer (chain 196). Its release policy is not code that someone can edit, it is a **fixed boolean logic circuit** (TAP-02 netlist, 392 gates, `CompositeTreasuryBIOS`) whose keccak256 is pinned in the vault. Around it: **DeWEB** (the signing page served from on-chain storage, pinned by SHA-256) and **TapeSend** (X25519 + XChaCha20-Poly1305 encrypted signer coordination over `DeWebHub`).
- **Audience:** treasury and security leads at exchanges, DAOs, funds/OTC desks, protocol teams. Secondary: hackathon judges and AI judge agents.
- **What they must believe in 5 seconds:** "The rules are frozen. A hijacked page or stolen keys cannot argue with them."
- **Competitor conventions:** Safe (green/black minimal), Fireblocks (navy + blue gradients), Anchorage (black/white editorial). **Retain:** clear pricing, comparison table, proof. **Reject:** shield/padlock icons, neon dark, purple gradients, bento cards, logo walls.

### Creative concept: "Tape-out"

In chip design, **tape-out** is the moment a design is frozen and sent to fabrication. After that nothing can be changed. That is exactly what SiliconSafe does to a treasury policy. The design grammar comes from that:

- **Layout language:** a *mask drawing sheet*: hairline column rules, crop marks (registration corners) instead of card borders, large flat color fields.
- **Signature 1, the Die Map:** the hero is the real compiled netlist drawn as a die. Wires light up with the live signal values. Switching scenarios replays evaluation as a left-to-right wavefront.
- **Signature 2, crop-mark frames:** every framed object (demos, tables) is bracketed by four 14px corner marks, no box, no radius, no shadow.
- **Signature 3, UV exposure reveals:** bars and blocks "expose" in with scroll-driven clip/scale (CSS `animation-timeline: view()`), never fade-up on every element.
- **Signature 4, signal color semantics:** lime = logic HIGH (always a *fill*), red-orange = a tripped error output (small, functional). No other decorative color.

---

## 2. Design tokens (ALREADY WRITTEN, verify only)

File: `web/src/app/tokens.css`. Same variable names as before, new values. Summary:

| Token | Light (silver sheet) | Dark (ink) |
|---|---|---|
| `--bg` | `#e8ebef` | `#07090d` |
| `--surface` | `#f6f7f9` | `#0d1117` |
| `--surface-inset` | `#dee2e8` | `#0a0d12` |
| `--ink` | `#0a0d14` | `#edeff3` |
| `--ink-secondary` | `#353c4b` | `#b6bdca` |
| `--ink-muted` | `#566072` | `#8993a5` |
| `--accent` (interactive text/links) | `#2430e4` cobalt | `#c6f24e` lime |
| `--signal` (logic HIGH fill) | `#c4f135` | `#c6f24e` |
| `--cta-bg / --cta-fg` | ink / `#f6f7f9` | lime / ink |
| `--danger` | `#d1301f` | `#ff6b57` |

- Dark tokens apply to `html.dark` **and** any element with `data-theme="dark"`. That gives **scoped dark stages inside a light page** (hero, pinned stage, verify, footer). A stage wrapper must also set `background: var(--bg); color: var(--ink)`, use the class `.theme-scope` from `landing.css`.
- Lime is **never used as text on silver** (contrast fails). On light stages the "highlight" effect is the `.hl` swash (lime band under ink text). On dark stages `.hl` becomes plain lime text.
- Radii are engineered, not bubbly: `8 / 10 / 12 / 14px`. The landing page mostly uses **0 radius** plus hairlines. Only buttons use `8px`.
- WCAG AA: verify every text/background pair after build (muted ink on silver is ~5.3:1; keep it).

### Typography (fonts already wired in `layout.tsx` and `globals.css`)

| Role | Family | Source | Usage |
|---|---|---|---|
| Display | **Bricolage Grotesque** (opsz 12..96, wght 500..800) | Google Fonts, OFL | H1/H2/H3, wordmark, big numerals. Weight 700 to 800 for display, tracking `-0.04em` to `-0.045em`, line-height `0.9` to `1.0` for H1/H2 |
| Text | **Instrument Sans** (wght 400..700) | Google Fonts, OFL | everything else; `font-variant-numeric: tabular-nums` for money/counters |
| Code only | JetBrains Mono (already loaded for the app tools) | Google Fonts, OFL | hashes, addresses, curl snippet. Use class `font-mono`. Never for headings/labels |

Scale on the landing page:

- H1: `clamp(3rem, 7.4vw, 7.4rem)`, weight 800, `letter-spacing: -0.045em`, `line-height: 0.92`.
- H2: `clamp(2.4rem, 5.2vw, 4.75rem)`, weight 700, `letter-spacing: -0.04em`, `line-height: 0.98`, `text-wrap: balance`.
- H3 (step / row titles): `clamp(1.5rem, 2.4vw, 2.1rem)`, weight 700, `-0.03em`.
- Body 18px/1.55, secondary 15px/1.5, meta 13px/1.4. **Only these three** below headings.

---

## 3. State of the work (what already exists in the repo)

Written in this session. **None of it has been built or type-checked yet.** First task is to run the type-check/build and fix errors.

| File | Status |
|---|---|
| `web/src/app/tokens.css` | New palette (above). Done |
| `web/src/app/globals.css` | Font `@import` changed to Bricolage + Instrument Sans + JetBrains Mono; `.btn-primary` now uses `--cta-bg/--cta-fg`. Done |
| `web/src/app/layout.tsx` | Google Fonts `<link>` updated. Done. **TODO:** update `metadata` (section 9) |
| `web/src/components/BrandIcons.tsx` | New mark (NAND gate inside a die frame with pin-1 notch, `currentColor`, signal bubble) + 3 restyled line icons using `var(--accent)`. Done |
| `web/src/components/MarketingNavbar.tsx` | Rewritten. Exports `SiliconSafeBrand` (used by `AppShell`) and `MarketingNavbar`. Transparent over hero (scoped dark), frosted after 24px scroll, links `#incidents #layers #use-cases #pricing #verify`. Done, untested |
| `web/src/app/landing.css` | Helpers: `.theme-scope .hl .sheet .crop .crop-mark(.tl/.tr/.bl/.br) .die-fade .btn-signal .stage-in .expose-x .expose-up .num .range-signal`. Done. Must be imported by `page.tsx` (`import './landing.css'`) |
| `web/src/components/landing/bios.ts` | `BIOS` (real compiled circuit) + `SCENARIOS[]` (6 scenarios). Done |
| `web/src/components/landing/DieMap.tsx` | Canvas die renderer + hover gate inspector. Done, **untested** (see section 6.1 for known risks) |
| `web/src/app/page.tsx` | **Still the old page.** Must be replaced completely |

Old files to delete after the new page works (grep first, delete only if unreferenced): `web/src/components/EnterpriseSolutionsAndPricing.tsx`, `web/src/components/ScrollyDefenseStage.tsx`, `web/src/components/BybitAttackSimulator.tsx`. Leave `web/public/images/*.jpg` in place but unused.

---

## 4. Target file structure

```
web/src/app/page.tsx                      // composes sections only, imports './landing.css'
web/src/components/landing/
  bios.ts                                 // done
  DieMap.tsx                              // done (verify)
  Frame.tsx                               // crop-mark wrapper
  Hero.tsx
  Incidents.tsx
  Layers.tsx                              // pinned scroll stage
  Demos.tsx                               // IntegrityDemo, EnvelopeDemo, EpochDemo
  UseCases.tsx
  Matrix.tsx
  Pricing.tsx
  Verify.tsx
  Closing.tsx                             // lime CTA block + Footer
```

`page.tsx` shape (a client component is not required; sections that use state are `'use client'`):

```tsx
import './landing.css';
import { MarketingNavbar } from '@/components/MarketingNavbar';
import { Hero } from '@/components/landing/Hero';
/* ...other sections... */
export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)]">
      <MarketingNavbar />
      <main>
        <Hero />          {/* dark stage */}
        <Incidents />     {/* light */}
        <Layers />        {/* dark stage */}
        <UseCases />      {/* light */}
        <Matrix />        {/* light */}
        <Pricing />       {/* light */}
        <Verify />        {/* dark stage */}
        <Closing />       {/* lime block, then dark footer */}
      </main>
    </div>
  );
}
```

Section ids (needed by the nav): `incidents`, `layers`, `use-cases`, `pricing`, `verify`. Add `scroll-mt-20` to each.

Page rhythm (compression and release): dark hero, light ledger, dark pinned stage, light use cases, light matrix, light pricing, dark verify, lime close, dark footer. Vertical padding `py-24 md:py-36` on content sections; hero is `min-h-[100dvh]`.

Container: `max-w-[1240px] mx-auto px-5 sm:px-8`.

### `Frame.tsx`

```tsx
export function Frame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`crop ${className}`}>
      <i className="crop-mark tl" /><i className="crop-mark tr" /><i className="crop-mark bl" /><i className="crop-mark br" />
      {children}
    </div>
  );
}
```
No background, no border, no radius. The demos inside supply their own inner surface (`bg-[var(--surface-inset)]` or transparent).

---

## 5. Section specs

### 5.1 Hero (`Hero.tsx`, dark stage, `id` not needed)

Wrapper: `<section data-theme="dark" className="theme-scope relative min-h-[100dvh] overflow-hidden flex flex-col justify-end">`. (`overflow-hidden` is allowed here because the nav is a sibling of `<main>`, not a descendant.)

Composition (NOT a 50/50 split):

1. **Die Map** fills the top of the hero: `absolute inset-x-0 top-0 h-[64vh] die-fade`. Component: `<DieMap circuit={BIOS} signals={res.signals} runKey={scenario.id} className="w-full h-full" />`. The map fades out toward the bottom so the headline reads cleanly (no dark scrim).
2. **Headline block** bottom-left, over the faded map: H1 on two lines. Copy (exact):
   - `Tape out` / `your treasury.`
   - Highlight word: wrap `treasury.` in `<span className="hl">` (renders lime text in the dark stage).
3. **Supporting copy** (exact, max 25 words, 18px, `max-w-[34rem]`, `text-[var(--ink-secondary)]`):
   > SiliconSafe freezes your spending rules into an on-chain logic circuit. Hijacked pages and stolen keys still can't move funds outside them.
4. **One CTA:** `<Link href="/deploy" className="btn-signal ...">Deploy a vault</Link>`, height 52px, `px-6`, radius 8px, 16px semibold, trailing `ArrowUpRight` lucide icon. No second button, no link.
5. **Scenario panel** bottom-right (desktop `lg:w-[380px]`, stacks under the CTA on mobile):
   - **Verdict line** (live, `aria-live="polite"`), display font 26 to 30px, weight 700:
     - If `res.allowExec`: `Released.` + muted sentence `3 of 5 signed, inside the cap.`
     - Else: `Reverted.` + muted reasons joined with ` and `, derived from `res.errDelegateCallBlocked`, `res.errCapOrWhitelistViolation`, `res.errQuorumNotMet`, `res.errVaultFrozen` → `DELEGATECALL blocked`, `cap or whitelist breach`, `quorum missing`, `vault frozen`.
   - Under it a **radio list** (`role="radiogroup" aria-label="Transaction scenario"`, each row `role="radio" aria-checked`) of the 6 `SCENARIOS` in `bios.ts`. Row = 10px square marker (filled `--signal` when selected, 1px outline otherwise) + label 15px; selected row `text-[var(--ink)]`, others `text-[var(--ink-muted)]`; rows separated by 1px `--border-subtle`; each row min-height 44px; hover raises text to ink; focus-visible 2px outline in `--accent`.
   - Selected scenario's `note` shows under the list in 13px muted.
6. Evaluation:

```ts
const res = useMemo(
  () => evaluateCompositeBIOS(BIOS, packCompositeState(sc.spent, sc.frozen), sc.params),
  [sc]
);
```
`res.signals` is the full signal vector (index = `SchematicNode.signalIndex`), exactly what `DieMap` consumes. Default scenario: `proxy` (index 1) so the first thing visitors see is an attack being blocked. Keep `runKey={sc.id}`.

Mobile (390px): map height `46vh`, labels disabled automatically below 760px width (DieMap handles it), headline `clamp` bottom-left, radio list below CTA, page not horizontally scrollable.

Nav sits over the hero at `y=0`, borderless (already implemented in `MarketingNavbar`).

### 5.2 Incidents (`Incidents.tsx`, light stage + `.sheet` column rules, `id="incidents"`)

**H2 (exact):** `Seven breaches. None of them a contract bug.`
**Sub (18px, one sentence):** `The code was audited and the teams were careful. The attacks went around the contract: through the page, the package, the DNS record, or the keys.`

A **ledger** (not cards): semantic `<ol>` with CSS grid per row, hairline between rows. Columns on `lg`: `[7.5rem date] [minmax(0,1.1fr) incident] [minmax(0,1.2fr) loss bar] [minmax(0,1.1fr) what stops it here]`. Header row (13px muted, sentence case): `Date`, `Incident`, `Loss, bars to scale`, `What stops it here`. On mobile each row stacks (date + name, bar, text).

**Bars:** the loss bar is a 12px-tall `--ink` block, `width = max(value / 1500 * 100, 0.4)%`, `min-width: 3px`, class `expose-x` (scroll-driven scaleX from the left). Amount to the right of the bar in display font 28px tabular-nums. Linear scale on purpose: Bybit's bar spans the column, the DNS losses are slivers, and the page says so in the header (`bars to scale`). The Bybit row bar uses `--signal`-adjacent emphasis: `background: var(--ink)` plus a lime 3px underline (`box-shadow: 0 3px 0 var(--signal)`), nothing else colored.

**Data (verified by live web search on 2026-11-29; figures are approximate USD at time of incident):**

| Date | Incident | Loss | Value (for bar) | How it worked (row text, 15px) | What stops it here (row text, 15px) |
|---|---|---|---|---|---|
| Dec 2021 | BadgerDAO | $120M | 120 | A stolen Cloudflare API key let attackers inject a script that slipped unlimited token approvals into users' transactions. | The calldata firewall decodes `approve(MAX_UINT256)` and flags it before any signer signs. |
| Mar 2022 | Ronin Bridge | $625M | 625 | Attackers compromised five of nine validator keys, enough to sign withdrawals. | A per-epoch cap limits what even a full quorum can move, and any single signer can freeze the vault. |
| Jun 2022 | Harmony Horizon | $100M | 100 | Two of five multisig keys were stolen. | The same epoch cap and one-signer freeze bound the drain. |
| Aug 2022 | Curve Finance | $570K | 0.57 | The domain was hijacked at the registrar and pointed at a clone that harvested approvals. | The signing page is pinned by SHA-256 on-chain. A lookalike page fails the check. |
| Sep 2023 | Balancer | $238K | 0.238 | Social engineering at the DNS provider redirected the site to a phishing front end. | Same pinned-hash check: the shell refuses to sign if a single byte differs. |
| Dec 2023 | Ledger Connect Kit | $600K | 0.6 | A phished former employee's npm access published a malicious version of the library. | The shell loads zero third-party scripts, so there is no package to poison. |
| Feb 2025 | Bybit | $1.5B | 1500 | Injected JavaScript on the Safe{Wallet} interface swapped a routine transfer for a `delegatecall` that rewrote the wallet logic. | The circuit raises `errDelegateCallBlocked` and the vault reverts. |

Footnote (13px muted): `Loss figures are approximate USD at the time of each incident, from public post-mortems and press coverage. "What stops it here" describes SiliconSafe's rules, not a claim that these teams used it.`

Honesty constraints: do not claim SiliconSafe "would have saved" anyone. Ronin/Harmony rows must say "bound the drain", not "prevent".

Motion: each row uses `expose-up` (entry 0% to 55% of view timeline); bars use `expose-x`. Without `animation-timeline` support everything is simply visible (already handled in `landing.css`).

### 5.3 How it works: pinned scroll stage (`Layers.tsx` + `Demos.tsx`, dark stage, `id="layers"`)

**H2 (exact):** `Three layers, each one checkable.`
**Sub:** `Before a coin moves, the page is verified, the proposal is private, and a circuit has the last word.`

Desktop (`lg`): two columns, `grid-cols-12 gap-16`.

- **Left (col-span-5): three scrolling steps**, each `min-h-[78vh]`, content vertically centered. Each step: step title H3, 18px paragraph, then a `dl` of 3 short facts (15px, hairline separators).
- **Right (col-span-7): sticky stage** `lg:sticky lg:top-24 self-start`, wrapped in `<Frame>`, fixed height `min-h-[560px]`. It renders the demo for the **active step** with class `stage-in` and `key={active}` so it re-animates on swap (260ms).
- Active step tracked with `IntersectionObserver` (`rootMargin: '-45% 0px -45% 0px'`, each step has `data-idx`).
- Mobile (`< lg`): no sticky. Each step is followed immediately by its own demo instance (`lg:hidden`), the sticky stage is `hidden lg:block`.

**Step 1: the page you sign on can't be swapped (DeWEB)**
- Paragraph: `The signing interface is a single 13.6 KB file stored in X Layer's SiteRegistry. Your browser hashes it and compares the result to the pinned value before any wallet prompt.`
- Facts: `Served from chain storage, no CDN` / `Zero third-party scripts` / `SHA-256 checked in your browser`.
- Facts source: bundle is `deweb/dist/index.html`, 13,608 bytes, SHA-256 `0x7c9e52ffa1824916c96c8408888b7df8714e9b5c21f348a7b47b3b7e090de0ec`, 0 external CDNs (documented in README).
- **Demo `IntegrityDemo`** (real SHA-256):
  - Deterministic sample payload: 192 bytes from a seeded xorshift PRNG (seed constant, no `Math.random`). Render as a `24 x 8` grid of `button` cells (each ~22px square, cell shade from the byte value using `color-mix` of `--ink` at 12% to 60%). `aria-label="Byte N, click to flip a bit"`.
  - Clicking a cell XORs the byte with `0x01` (toggle). Hash = `sha256(bytes)` from `@noble/hashes/sha256` (same import as `web/src/lib/tapesend.ts`), shown as hex.
  - Two readouts (code font): `Pinned on-chain` (hash of the pristine payload) and `Computed in your browser` (first 20 hex chars + ellipsis each).
  - Status line (15px, semibold): matches → `Match. This is the shell published on X Layer.` (`--signal` square marker); mismatch → `Mismatch. The shell refuses to sign.` (`--danger` marker). A `Reset` text button appears when tampered.
  - Caption (13px muted): `Demo uses a 192-byte sample so you can see one flipped bit change the whole hash. The production shell is 13,608 bytes in one SSTORE2 chunk.`

**Step 2: signers coordinate in ciphertext (TapeSend)**
- Paragraph: `Cosigners exchange pending proposals encrypted end to end through DeWebHub on X Layer. No hosted queue ever sees the amounts or destinations.`
- Facts: `X25519 key agreement` / `XChaCha20-Poly1305 encryption` / `Digest verifiable on DeWebHub`.
- **Demo `EnvelopeDemo`** (real crypto, `web/src/lib/tapesend.ts`):
  - `const signers = useMemo(createInstitutionalSigners, [])`. Textarea (controlled, default `Release 25,000 USDT0 to 0x7791...3736. Proposal nonce 7.`, max 140 chars).
  - `const sealed = useMemo(() => sealTapeSendPayload(signers[0], signers[1], PROPOSAL_REF, { note: text }), [text])` where `PROPOSAL_REF` is a fixed 32-byte hex constant defined in the file.
  - Two columns: `A hosted relay would store` → `sealed.plaintextPreview` (code font, wraps); `TapeSend publishes` → first 160 chars of `sealed.payloadHex` + `...` and `N bytes`.
  - Footer row: `Recipient key opens it:` + result of `openTapeSendPayload(signers[1], sealed)` compared to `plaintextPreview` → `Identical` (signal marker) else `Failed` (danger).
  - Caption: `Browser-side demo with local sandbox keys. Production envelopes go through DeWebHub.send().`

**Step 3: a circuit has the last word (TAP-02)**
- Paragraph: `The vault calls a logic circuit pinned by its keccak256. It blocks DELEGATECALL, checks the whitelist and quorum, and keeps a running spend total in latches that no signer can overwrite.`
- Facts: `392 NAND and LATCH gates` / `8-bit epoch spend register` / `Netlist hash pinned in the vault`.
- **Demo `EpochDemo`** (real circuit, stateful):
  - State `{ spent: number, frozen: boolean }`, constants `CAP = 100`.
  - Controls: amount slider `.range-signal` (5 to 80, step 5) with live value; switch `Send as DELEGATECALL` (native `<input type="checkbox" role="switch">`); primary `Send` button (ink or lime per theme via `.btn-primary`); two text buttons `Freeze (1 signer)` and `Reset epoch (3 signers)`.
  - `Send` evaluates `evaluateCompositeBIOS(BIOS, packCompositeState(spent, frozen), { isDelegateCall, isWhitelisted: true, txAmountTier: amount, epochCapTier: CAP, signerMask: 0b00111, require3of5: true, triggerFreeze: false, resetEpochOrUnfreeze: false })`. If `allowExec`, `spent = res.nextStateDecoded.epochSpentTier`.
  - `Freeze`: same call with `triggerFreeze: true`, set `frozen = res.nextStateDecoded.frozen`.
  - `Reset`: same call with `resetEpochOrUnfreeze: true, signerMask: 0b00111`, then set state from `res.nextStateDecoded` (spent 0, frozen false when quorum met).
  - Visual: a horizontal fill bar (0 to CAP) with a vertical cap marker; below it the **8 register bits** as 8 squares (lime when 1). Under that a log of the last 5 attempts (`Sent 30. Released.` / `Sent 60. Reverted: cap or whitelist breach.` / `Reverted: DELEGATECALL blocked.` / `Reverted: vault frozen.`), newest first, 15px.
  - Caption: `Every result comes from the same 392-gate netlist deployed on X Layer.`

### 5.4 Use cases (`UseCases.tsx`, light stage + `.sheet`, `id="use-cases"`)

**H2 (exact):** `Built for teams that can't afford one wrong signature.`

Four full-width editorial rows separated by hairlines (no tabs, no cards). `lg:grid-cols-12`: left col-span-5 = H3 + one-line promise; right col-span-7 = a policy `dl` (term/definition rows, hairline separators, 15px). Caption above the first `dl` once: `Example starting policies. Every value is editable at deploy.`

| H3 | Promise (18px) | Policy rows |
|---|---|---|
| Exchanges and custodians | Move cold storage to hot wallets without trusting the screen. | Quorum: `3 of 5` / Epoch cap: `One day of withdrawals` / Whitelist: `Your hot wallets only` / Freeze: `Any single signer` |
| DAO treasuries | Let the multisig pay contributors, not drain the treasury. | Quorum: `3 of 5` / Epoch cap: `The monthly budget` / Whitelist: `Payroll and grant recipients` / Coordination: `Private proposals over TapeSend` |
| Funds and OTC desks | Settle with known counterparties at desk speed. | Quorum: `2 of 5 under the cap` / Whitelist: `Approved venues and counterparties` / Epoch cap: `The daily desk limit` / Freeze: `Any single signer` |
| Protocol teams | Keep the funds multisig apart from upgrade authority. | DELEGATECALL: `Blocked in the circuit` / Quorum: `3 of 5` / Whitelist: `Audited contracts` / Epoch cap: `The quarterly budget` |

Constraint from the contract: the circuit supports quorum modes `2 of 5` and `3 of 5` only (`require3of5` input). Do not write any other quorum value.

### 5.5 Comparison (`Matrix.tsx`, light stage, no id needed, place under use cases with `pt-0`)

**H2:** `What changes when the rules can't be edited.`

A real `<table>` inside `overflow-x-auto` (`min-w-[760px]` table). Columns: `Capability`, `SiliconSafe`, `Safe{Wallet}`, `Centralized MPC`. SiliconSafe column header is ink-on-lime-swash (`.hl`). Cells contain a status glyph (SVG, 18px, `aria-hidden`) + 15px text + `<span className="sr-only">Yes|Partly|No</span>`. Glyphs: full = filled square in `--ink` (SiliconSafe) / outlined square with check; partial = half-filled square; none = outlined empty square with a diagonal. Keep one glyph family (square, not circle).

| Capability | SiliconSafe | Safe{Wallet} | Centralized MPC |
|---|---|---|---|
| Signing page integrity | Yes: pinned by SHA-256 on-chain | No: hosted web app | No: vendor console |
| `delegatecall` to arbitrary code | Yes: blocked by the circuit | Partly: allowed unless a guard is added | Not applicable: off-chain signing |
| Spending ceiling per epoch | Yes: stateful register in the circuit | Partly: allowance module (upgradeable software) | Partly: vendor-managed rules |
| Private signer coordination | Yes: end-to-end encrypted, on-chain | Partly: hosted transaction service by default | No: vendor server queue |
| Who can change the rules later | Yes: nobody, the policy is a pinned circuit | Partly: owners, through modules and guards | No: the vendor |
| Custody | Yes: self-custody on X Layer | Yes: self-custody | Partly: shared with the vendor |
| Price | From \$39 a month | Free app, you assemble the security | Contract pricing |

Fairness: keep Safe's strengths visible (self-custody, free). This table is the credibility section.

### 5.6 Pricing (`Pricing.tsx`, light stage, `id="pricing"`)

**H2:** `Priced like software, secured like hardware.`
**Sub:** `Launch pricing on every tier. Annual billing saves another 20%.`

Billing control: connected segmented toggle (`role="radiogroup"`, two options `Monthly` and `Annual, save 20%`), default annual.

Layout: **one spec-sheet table**, not three cards. Header row has the three plans side by side; the featured plan column (Growth) gets a full-height `--surface` band behind it plus a lime 4px top bar. Rows are shared across plans so the eye compares like with like.

Plans (exact, do not change prices):

| | Starter DAO | Growth Treasury | Institutional Desk |
|---|---|---|---|
| Monthly | \$49 | \$149 | \$399 |
| Annual (per month) | \$39 | \$119 | \$319 |
| List price struck through | \$79 | \$199 | \$599 |
| Plan id | `starter` | `growth` | `institutional` |

Price display: display font 56px, tabular-nums; struck list price 18px muted; `a month` 15px. Under price a one-sentence description (15px): Starter `For early DAOs and protocol teams securing multisig operations on X Layer.` / Growth `For growing reserves and funds that need custom spending policies.` / Institutional `For exchanges and OTC custodians that need bespoke audited circuits.`

Shared rows (glyph or text per cell, same glyph family as the matrix):

| Row | Starter | Growth | Institutional |
|---|---|---|---|
| Vaults | 2 | Unlimited | Unlimited |
| Standard policy circuit | Yes | Yes | Yes |
| Calldata firewall | Yes | Yes | Yes |
| DeWEB integrity mirror | Shared | Dedicated container | Dedicated container |
| TapeSend encrypted coordination | No | Yes | Yes |
| Custom policy circuit studio | No | Yes | Yes |
| Bespoke circuit audit | No | No | Yes |
| RPC failover and incident SLA | No | No | Yes |
| Counterparty compliance exports | No | No | Yes |

CTA per column (one per plan, last row): `Start Starter`, `Start Growth` (this one `.btn-primary` / lime on dark theme, the others outlined with a 1px `--border-strong`), `Talk to us about Institutional` is NOT allowed (no sales flow exists). Use `Start Institutional`. Each is `<Link href={`/deploy?plan=${id}&billing=${billing}`}>`. This URL contract is consumed by `web/src/app/deploy/page.tsx` and must not change.

Mobile: table collapses to one stacked block per plan (price, description, rows as a `dl`, CTA), featured plan first. Use `hidden md:block` / `md:hidden` pairs.

### 5.7 Verify (`Verify.tsx`, dark stage, `id="verify"`)

**H2:** `Don't take our word. Run it.`
**Sub:** `Every claim on this page is reproducible in your browser, from the command line, or by an AI agent.`

Two columns (`lg:grid-cols-2`, separated by a 1px vertical hairline, not two cards).

**Left: in-browser fuzz.** Primary button `Fire 256 random transactions at the circuit` (lime `.btn-signal`). On click, synchronously run 256 evaluations of `evaluateCompositeBIOS` with random params from `crypto.getRandomValues`:
- Random: `isDelegateCall`, `isWhitelisted`, `txAmountTier` 0..255, `epochCapTier` 0..255, `signerMask` 0..31, `require3of5`, `triggerFreeze`, `resetEpochOrUnfreeze`, prior `spent` 0..255, `frozen`.
- Invariants checked against `res.allowExec`:
  1. `isDelegateCall` ⇒ not allowed.
  2. `frozen || triggerFreeze` ⇒ not allowed.
  3. `spent + tx > 255 || spent + tx > cap` ⇒ not allowed.
  4. `popcount(signerMask) < (require3of5 ? 3 : 2)` ⇒ not allowed.
  (Also not allowed when `resetEpochOrUnfreeze` is set, consistent with the circuit.)
- Result readout (display font numbers): `256 transactions`, `N released`, `M blocked`, `0 violations` (violations in `--danger` if > 0), elapsed ms from `performance.now()`. Idle state before click: `Not run yet.` Loading is instant but show a 120ms `Running` state via `useTransition`/`setTimeout`.
- The four invariant sentences listed below the readout, each with a signal marker once the run completes.

**Right: on-chain + agent access.**
- A small `<table>` of the 5 deployed contracts, address truncated `0xa33e...9cac`, each linking to `${XLAYER_EXPLORER}/address/${address}` (import `XLAYER_CONTRACTS`, `XLAYER_EXPLORER` from `@/lib/xlayer`): `SiliconSafeFactory` (`siliconSafeFactory`), `Genesis vault` (`genesisVault`), `TAP-02 reference processor` (`tap02ReferenceProcessor`), `SiliconSafeHerald` (`siliconSafeHerald`), `DeWEB SiteRegistry` (`siteRegistry`). Never hardcode addresses in the component.
- Below: a code block (`font-mono`, `--well-bg` background, 1px `--well-border`) with:
```
curl -s -X POST https://siliconsafe.vercel.app/api/judge/challenge \
  -H "Content-Type: application/json" \
  -d '{"mode":"fuzz_invariants","iterations":64}'
```
  (use `window.location.origin` at runtime on the client with the production URL as the SSR fallback, so the snippet is correct everywhere).
- A plain link list (15px): `Audit console` → `/audit`, `OpenAPI 3.1` → `/api/openapi.json`, `Live manifest` → `/api/judge/manifest`, `llms.txt` → `/llms.txt`, `Source on GitHub` → `https://github.com/hosein-ul/siliconsafe`. External links `target="_blank" rel="noreferrer"`.

### 5.8 Closing + footer (`Closing.tsx`)

**Closing block:** full-bleed **lime** field (`background: var(--signal)`, ink text, regardless of theme). Giant text spanning the width, display 800, `clamp(3.5rem, 11vw, 11rem)`, tracking `-0.05em`, line-height `0.88`: `Tape out your treasury.` One CTA: ink button (`background: #0a0d14; color: #f6f7f9`) → `/deploy?plan=growth&billing=annual`, label `Deploy a vault`. Under it 15px ink copy: `Connect a wallet to deploy live on X Layer, or switch the app to Gasless Sandbox to try every flow without gas.` Add the die-frame NAND mark very large and cropped off the right edge in `rgba(10,13,20,0.08)` as the only decoration.

**Footer (dark stage, `.theme-scope`, `data-theme="dark"`):** 4 columns on desktop, stacked on mobile.
- Col 1: `SiliconSafeBrand` + sentence `Treasury custody enforced by an on-chain logic circuit on OKX X Layer, powered by TapeOut.` + SHA line: `DeWEB shell SHA-256 0x7c9e52ff...90de0ec` (code font, 13px) (full hash only in the title attribute).
- Col 2 `Product`: Deploy a vault `/deploy`, Vault `/vault`, Policy circuits `/circuits`, TapeSend `/tapesend`, DeWEB mirror `/deweb`.
- Col 3 `Verify`: Audit console `/audit`, OpenAPI 3.1 `/api/openapi.json`, Manifest `/api/judge/manifest`, llms.txt `/llms.txt`, GitHub.
- Col 4 `On-chain (X Layer, chain 196)`: links to the 4 explorer addresses: SiliconSafeFactory, Genesis vault, SiteRegistry, DeWebHub (`deWebHub`).
- Bottom row (13px muted): `Built for the X Layer TapeOut Accelerate hackathon. Contracts are deployed on X Layer mainnet; see the README for the honest deployment status.` plus theme toggle is NOT repeated here (nav has it).

---

## 6. Implementation notes and known risks

### 6.1 `DieMap.tsx` (already written, verify these)
- Imports `extractSchematicGraph` (value) and types `Bit`, `CompiledCircuit`, `SchematicNode` from `@circuits/index`. `evaluateCompositeBIOS(...).signals` indexes by `SchematicNode.signalIndex`.
- Layout: nodes placed by logic depth (`node.layer` rank → x), barycenter ordering within a layer (inputs and outputs keep their index order; outputs are compressed into the middle 56% of the height). Latch feedback wires are drawn as long backward curves; they should look intentional, check visually and lower their alpha if they muddy the map.
- `signalsRef.current` is assigned **when the effect runs** (it runs on `[graph, runKey]`). The hero passes new `signals` and a new `runKey` together, so this is correct; do not remove the `runKey` dependency.
- Verify: no hydration warnings (canvas draws only in effects), no leak on unmount (RAF + observers are cleaned up), HiDPI sharp, resize redraw works, hover tooltip stays inside the container, `prefers-reduced-motion` draws the final frame immediately.
- Cosmetic cleanup allowed: the redundant ternary `n.kind === 'OUTPUT' ? sig[...] : sig[...]`.
- Output order assumption: output node id `100000` is `allowExec` (green), all other outputs are errors (red). This matches `extractSchematicGraph` (`id: 100000 + i`).

### 6.2 Theme scoping
- `MarketingNavbar` sets `data-theme="dark"` on its inner bar only while the page is at the top. Confirm that on mobile the open menu uses the site theme (it does by switching `overHero` off when `open`).
- In dark mode (`html.dark`) everything is dark, closing block stays lime.
- Check that no `bg-white`/hardcoded hex colors are introduced; only `var(--...)`.

### 6.3 Performance and accessibility
- Landing JS budget: keep first-load JS under 260 kB. `@noble/*` is already in the app; only the two demos import it.
- Heading order `h1` once (hero), `h2` per section, `h3` for steps/rows/plans.
- All interactive elements have visible `:focus-visible` (global rule exists: 2px `--accent`). Radio lists and segmented controls are keyboard operable (arrow keys optional but `Tab` + `Space/Enter` required).
- Canvas has `role="img"` with an `aria-label`; the verdict text is the accessible equivalent.
- Target: Lighthouse accessibility >= 95 on `/`.

### 6.4 App pages after the token change
Tokens changed globally. Visit `/deploy?plan=growth&billing=annual`, `/vault`, `/circuits`, `/tapesend`, `/deweb`, `/audit` in light and dark and fix only regressions:
- `grep -rn "0d6e52\|34d399\|ecfdf5\|a7f3d0\|emerald" web/src` and replace hardcoded old emerald values with tokens (`var(--accent)`, `var(--signal)`).
- Text that used `text-[var(--accent)]` is now cobalt (light) / lime (dark): confirm contrast.
- Buttons `.btn-primary` now follow `--cta-bg/--cta-fg` (ink on light, lime on dark). Fine.
- `AppShell` imports `SiliconSafeBrand` from `MarketingNavbar`: confirm it still renders.
- Do not redesign these pages in this task. Only fix visibly broken contrast/overlap.

---

## 7. TODO (execute in this order)

- [ ] **T1. Baseline check.** `cd web`; `npx tsc --noEmit` and fix errors in the already-written files (`DieMap.tsx`, `MarketingNavbar.tsx`, `BrandIcons.tsx`, `bios.ts`). Do not start new sections until clean.
- [ ] **T2. `Frame.tsx` and `Hero.tsx`.** Replace `page.tsx` with a temporary page rendering only `MarketingNavbar` + `Hero`. Run `npx next dev -p 3032`. Confirm the die map renders, scenarios switch, the wavefront animates, nav is transparent then frosted on scroll. Screenshot 1440x900 and 390x844.
- [ ] **T3. `Incidents.tsx`** (section 5.2) with exact data and bar scale.
- [ ] **T4. `Demos.tsx`** (`IntegrityDemo`, `EnvelopeDemo`, `EpochDemo`) then **`Layers.tsx`** (sticky stage + `IntersectionObserver` + mobile inline demos).
- [ ] **T5. `UseCases.tsx`, `Matrix.tsx`, `Pricing.tsx`** (sections 5.4 to 5.6). Pricing CTAs must produce `/deploy?plan=<id>&billing=<annual|monthly>`.
- [ ] **T6. `Verify.tsx`, `Closing.tsx`** (sections 5.7, 5.8).
- [ ] **T7. Compose final `page.tsx`**, import `./landing.css`, update `metadata` in `layout.tsx` (section 9), delete unreferenced old components (section 3).
- [ ] **T8. Visual QA with the `browser` subagent** (section 8). Fix everything it reports in one focused pass.
- [ ] **T9. App regression pass** (section 6.4).
- [ ] **T10. Verification, commit, deploy** (section 10).
- [ ] **T11. Anti-slop audit report** (section 11) appended to the final message.

---

## 8. Visual QA checklist (use a browser subagent with model `flash`, serve from `http://localhost:3032`)

Capture, light AND dark theme (toggle in nav), each at **1440x900** (opening viewport + every section scrolled into view) and **390x844**:

1. Hero: map visible, headline legible over the faded map, only one CTA, no horizontal overflow, no text under 13px above the fold.
2. Nav: single line on desktop; wordmark visibly stronger than links; transparent over hero; frosted after scroll with a clean bottom hairline; mobile menu opens and links scroll to sections with correct offsets (`scroll-mt-20`).
3. Incidents: bars scale correctly (Bybit full width, DNS slivers visible at >= 3px), ledger readable at mobile.
4. Layers: stage is sticky on desktop and swaps with the scroll; on mobile each step shows its demo inline; all three demos respond to input (flip a byte, type text, press Send past the cap, DELEGATECALL switch, Freeze, Reset).
5. Matrix and pricing tables: no clipped columns on mobile (scroll wrapper or stacked layout), featured Growth plan clearly emphasized, prices exactly `$39/$119/$319` annual and `$49/$149/$399` monthly.
6. Verify: fuzz button shows `0 violations`; explorer links open the right OKLink addresses.
7. Closing + footer: lime block contrast, giant type not clipped on desktop or mobile.
8. Console: zero errors/hydration warnings. Network: fonts load (Bricolage Grotesque, Instrument Sans).
9. Contrast: sample muted text on both themes and confirm >= 4.5:1.
10. `prefers-reduced-motion: reduce`: no animation, everything visible.

Save screenshots under `web/.design/shots/` (that folder is gitignored).

---

## 9. Metadata (`layout.tsx`)

```ts
export const metadata: Metadata = {
  title: 'SiliconSafe: Tape out your treasury',
  description:
    'Multisig custody on OKX X Layer where the spending policy is a pinned on-chain logic circuit. Blocks DELEGATECALL, caps outflow per epoch, verifies the signing page and keeps signer coordination encrypted.',
};
```
Keep `data-theme="light"` default on `<html>` and `suppressHydrationWarning`.

---

## 10. Verification, commit, deploy

Run each on its own line in PowerShell 5.1 and stop on failure (`if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }`).

1. `cd c:\Users\hashe\Documents\projext\siliconsafe`; `npm run verify:all` → expect `ALL 6 VERIFICATION SUITES PASSED.`
2. `cd web`; `npm run build` → expect 11 routes, no type errors.
3. Smoke test: `npx next start -p 3032` (daemon), then HTTP 200 for `/`, `/deploy?plan=growth&billing=annual`, `/vault`, `/circuits`, `/tapesend`, `/deweb`, `/audit`, `/api/openapi.json`, `/api/judge/manifest`, `/llms.txt`.
4. `git add -A`; `git commit -m "feat(landing): tape-out redesign with live die map, pinned demos, ledger, spec-sheet pricing"`; `git push origin main`.
5. Deploy: from the repo root run `vercel --prod --yes`. The Vercel project `siliconsafe` (team `hoseims-projects`) is already linked with **Root Directory = `web`** and `sourceFilesOutsideRootDirectory = true` (needed because `web/tsconfig.json` resolves `@circuits/*` to `../circuits/src/*`). `.vercelignore` already excludes `.design`, `.next`, `node_modules`, `contracts/artifacts`, `deweb/dist`. Expected alias: `https://siliconsafe.vercel.app`.
6. Re-run the HTTP checks against `https://siliconsafe.vercel.app` and `POST /api/judge/challenge` with `{"mode":"fuzz_invariants","iterations":16}` → `ok: true, invariantViolations: 0`.
7. Update `.design/direction.md` (gitignored) with: `direction: Tape-out (chosen by user feedback 2026-11-29, supersedes Alpine Precision Studio)`.

Report back honestly: live URL, commit hash, verify output, anything not done. Do not claim a `SiteRegistry` publication: it is still pending a 0.08 OKB ERC-6551 container fee (see README).

---

## 11. Anti-slop audit (required in the final report)

List: the concept (Tape-out), the four signatures (Die Map, crop-mark frames, UV exposure reveals, signal color semantics), rejected clichés (split hero, card grids, eyebrows/chips, tabbed cards, neon dark, beige serif, shield icons, AI die photos, fake logos/testimonials), typography rationale (Bricolage Grotesque for engineered personality at display sizes, Instrument Sans for neutral reading; both OFL via Google Fonts), accessibility checks run, responsive states tested, reduced-motion behavior, component-library defaults replaced (none used on the landing page), and remaining design risks.

Run the three tests and answer in writing:
1. **Substitution test:** replace the logo with another startup's. Would the page still fit? (It must not: the die map, the incident ledger and the epoch demo are product-specific.)
2. **Trend test:** is it recognizable mainly because it copies a current fashionable aesthetic? (It must not be.)
3. **Studio-quality test:** do typography, layout, interaction, content and responsiveness show the same intent?

---

## 12. Acceptance criteria (all must be true)

- `/` has no card-cage layouts, no eyebrows/chips/badges, no emoji icons, no `/images/*.jpg`.
- Hero is full-bleed with the live Die Map driven by the real `CompositeTreasuryBIOS` netlist; six scenarios produce the correct outputs (verdict text matches circuit outputs).
- All three demos run real logic: SHA-256 (`@noble/hashes`), X25519 + XChaCha20-Poly1305 (`sealTapeSendPayload`), and `evaluateCompositeBIOS` with state carry.
- Incident figures and dates exactly as in 5.2; bars to scale; footnote present.
- Pricing exactly `$39/$119/$319` annual, `$49/$149/$399` monthly, with struck `$79/$199/$599`; CTAs deep-link to `/deploy?plan=...&billing=...`.
- Contract addresses come from `XLAYER_CONTRACTS`, never hardcoded; links go to OKLink.
- Light and dark both complete and AA-contrast; reduced motion honored; no horizontal scroll at 390px.
- `npm run verify:all` passes, `npm run build` passes, pushed to `origin/main`, deployed to `https://siliconsafe.vercel.app`, live HTTP checks pass.
