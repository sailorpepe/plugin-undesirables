# Changelog

## 2.8.2 — 2026-12-27

Installs with the current ElizaOS.

- Works with ElizaOS 2 from 2.0.3-beta.7 on, and allows the coming 3.x. It used to ask for exactly 2.0.3-beta.7, so
  `npm install` failed next to the current 2.0.5.
- Builds against ElizaOS 2.0.5, where an action must always return a result.

## 2.8.1 — 2026-12-25

The right skill.

- A word picks a skill only when it stands alone. "Can you help me decide when to sell?" ran the yield farming
  skill, because "help" contains "lp". It runs the exit strategy now.
- Every skill of a soul can be asked for by its name. Eleven of the demo soul's 26 could not be reached.
- The skill or token the model fills in is used, also where ElizaOS 2 puts it (`options.parameters`).
- A soul without skills is no longer said to have one, and the counts are right: 26 skills, 9 of them with live
  data, and 11 actions.

## 2.8.0 — 2026-12-23

No made-up signals.

- Entry, exit and conviction skills look up the coin that was asked about (24 known). They used to get the
  prices of BTC, ETH, SOL and ARB, whatever the question was.
- When nothing could be looked up, the model is told so and is no longer asked for a signal, grade or verdict.
- Risk check: total value locked now comes from DeFiLlama's own total. The old sum counted borrowed money on top
  (Aave V3 showed $30B instead of $12.5B). Maker, Curve and Convex are found again.
- Portfolio check says that only the wallet's ETH was read, and no longer grades the whole portfolio from it.
- Card prices are called "last published" with their date, not live.
- Soul leaderboard keeps the oracle's ranking by skill.

## 2.7.1 — 2026-09-12

- README and package description: USD prices are frozen at 2026-09-07 (responses carry `usd_panel`); market snapshot / simulate / trending actions are suspended and answer `{"status":"suspended"}` without charging; product count 456K+.

## 2.7.0 — 2026-08-07

Souls now show their receipts. Two read-only actions expose the on-chain
prediction track record that already existed but was invisible to agents:

- `UNDESIRABLE_SOUL_RATING` — a soul's graded record: letter rating, hit rate
  vs baseline, skill, Brier, recent graded calls (defaults to the loaded
  soul's own token; accepts token_id or "soul N" in the message)
- `UNDESIRABLE_SOUL_LEADERBOARD` — 251 rated souls ranked, plus the latest
  Merkle-locked prediction batch (root + tx, graded after 30-day maturity)

Both wrap the free /api/v1/soul-rating endpoints. No auth, no payment path.
Every call was locked on-chain before its outcome — the record is falsifiable,
not claimed.

## 2.6.1 — 2026-08-07

Live-path audit fixes. 2.6.0's oracle integrations read response fields that do
not exist, so the provider and evaluator narrated "$0.00 (undefined)" into
agent context as real market data, and the market-snapshot branch silently
called a paid x402 endpoint with a bare fetch (always 402, never any data).

- Oracle search mapping fixed: `market_price_usd` + `set` + `product_id`
  (the real response shape); null-priced products dropped instead of shown as $0.00
- Market snapshot now uses the free forecast board (`/api/v1/forecast`,
  200 priced cards with conformal bands) instead of the paid `/api/v1/market`
- Price-question boilerplate ("worth", "price", "current", ...) stripped from
  outbound oracle queries so the index matches the card, not the sentence
- 2 regression tests pin the mapping and ban the retired fields (13 total)

All notable changes to this project will be documented in this file.

## [2.0.3] - 2026-05-10

### Changed
- Optimized npm description for search result truncation (130-char limit)
- Expanded Related Projects into full Ecosystem section (14 links across 4 categories)
- Fixed MCP server tool count reference (36 → 34)
- Fixed skill count consistency (23 → 24 to match actual source code)
- Added npm download, ElizaOS, MCP Server, and x402 badges to README
- Added `funding` field to package.json
- Added 8 new discovery keywords (x402, trading-cards, tcg, coinbase, base, usdc, content-creation, business-automation)
- Synced `plugin.json` version with `package.json` (was drifted at 2.0.0)

### Fixed
- License updated from MIT to BUSL-1.1 across all files (v2.0.1)

## [2.0.2] - 2026-04-24

### Added
- Vitest test suite (`src/index.test.ts`)
- `plugin.json` registry metadata for ElizaOS submission
- `MemeTrendService` background service scaffold

### Fixed
- 21 TypeScript compilation errors against real `@elizaos/core` v2 API
- `ActionExample` uses `name` field (was `user`) per v2 protobuf schema
- `Handler` returns `Promise<ActionResult>` (was `Promise<boolean>`)
- `Provider` has required `name` field and returns `ProviderResult`

## [2.0.1] - 2026-04-24

### Fixed
- **CRITICAL**: Action handlers were leaking raw prompt instructions to end users via `callback()`. Now routes through `runtime.generateText()`
- **CRITICAL**: Global state collision — second agent overwrote first agent's personality. Now uses `Map<string, SoulWorkspace>` keyed by `runtime.agentId`
- Replaced hand-written `elizaos-core.d.ts` type stubs with real `@elizaos/core@2.0.0-alpha.77`
- All `fs.readFileSync` calls replaced with `await fs.promises.readFile()`
- Replaced regex YAML parser with `js-yaml` using `JSON_SCHEMA` (no custom types)
- LICENSE file corrected from MIT to BUSL-1.1

## [2.0.0] - 2026-04-24

### Added
- Full ElizaOS v2 API compatibility
- 4 actions: `UNDESIRABLE_MARKET_ANALYSIS`, `UNDESIRABLE_BUSINESS_PILOT`, `UNDESIRABLE_MEME_MACHINE`, `UNDESIRABLE_LOAD_SKILL`
- `soulProvider` — injects personality context into every agent response
- 24-skill keyword matcher with trigger word routing
- Path traversal protection via `getSafePath()`
- Prototype pollution blocking in YAML parser
- ESM module format with `tsup` bundler

### Changed
- Complete rewrite from v1.x Python G.A.M.E. SDK architecture to native TypeScript
