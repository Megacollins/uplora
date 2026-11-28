# Uplora

**Turn on-chain activity into real users.** Uplora is a performance-based user acquisition and retention platform for the QIE ecosystem. dApps fund quests in QUSDC, users complete real on-chain actions, and most of each reward is paid only when the user **comes back**.

- Live app: https://uplora.vercel.app
- Demo video: _add link_
- Track: Consumer Apps & Social (alt: DeFi & Financial Infrastructure)

## Why

Quest platforms usually pay for clicks and social tasks, which attracts farmers who never return. Uplora pays for verifiable product usage and weights the reward toward retention (default 30% on completion, 70% after a repeat action once the retention window has passed). dApps see the number that matters: **cost per retained user**.

## How it works

```
 dApp                          UploraEscrow (QIE Mainnet)                 User
  │ createCampaign + QUSDC ──►  budget in escrow, fee → treasury
  │                                                         ◄── swaps on QIEDex / supplies on QIELend
  │                          Verifier (Next.js API, stateless)
  │                            eth_getLogs in 10k-block chunks
  │                            price with QIE Oracle, check QIE ID
  │                            sign EIP-712 Claim(campaign,user,stage,amount,deadline)
  │                                   │
  │                                   └──────────────► user submits claim() ──► 30% paid, 70% reserved
  │                                      (retention window passes, user repeats the action)
  │                                   └──────────────► claim(RETENTION) ──► 70% paid
  ▼
 Dashboard: spend, completions, retained users, cost per retained user, CSV (all from escrow events)
```

### Verification
1. The campaign's action config (QIEDex swap ≥ $X, QIELend supply ≥ $X, or any contract event) is stored as JSON in the `CampaignCreated` event.
2. On each check, the verifier scans QIE logs from the campaign start in 10,000-block chunks (the RPC's limit), with a shared in-memory cache, and matches events to the wallet:
   - **QIEDex**: `Swap` on every factory pair. Matches when `to` is the user, or when the router received the output (swap to native QIE) and the user sent the transaction.
   - **QIELend**: `Mint(minter, mintAmount, mintTokens)` on the chosen market.
   - **Custom**: any event signature, user taken from an argument or `tx.from`, optional minimum value.
3. USD values use QUSDC = $1 and QIE Oracle (`AggregatorV3`) for WQIE/WETH/WBNB.
4. Actions count after 2 confirmations. Timing is judged by block timestamps. State is recomputed from chain data on every check, so it's idempotent and reorg-safe.
5. When a stage is claimable, the verifier signs an EIP-712 claim. The contract checks the signature, the domain (chain + contract), the deadline, one claim per (campaign, user, stage), completion before retention, and the budget.

### Escrow accounting
`available = deposited − paid − reserved − withdrawn`. A completion claim needs a **full** reward available: it pays the completion share and **reserves** the retention share, so returning users are always paid and the budget can't be overspent. The owner can refund unused budget 24 h after the end. Unclaimed reserves are released after `end + retentionWindow + 24h`.

### Trust model
- **Today:** one verifier key signs claims. It can only approve the campaign's fixed amounts, once per wallet and stage. The admin can rotate the verifier, set the fee (capped at 10%, applies to future funding) and allow tokens. **The admin can't move campaign funds.**
- **Roadmap:** an M-of-N verifier set, then public verification proofs anyone can check.

## QIE integration (all on mainnet, chain 1990)

| Component | Use | Address |
|---|---|---|
| QIE Wallet | EIP-6963 discovery (`rdns: me.qiewallet`), add/switch chain | – |
| QIE ID | Eligibility: `balanceOf(user) > 0` on the .qie registry | `0x9aab56e7727af53A3131985BFB16d845319b7bdc` |
| QIEDex | Swap quests (V2 factory + router) | factory `0x8E23128a5511223bE6c0d64106e2D4508C08398C`, router `0x08cd2e72e156d8563b4351eb4065c262a9f553ef` |
| QIELend | Supply quests (Compound v2 markets) | QUSDC market `0x3EcD3b3fa22Cc251301BA78F4Ba014f78B6FE542` |
| QIE Oracle | USD minimums | QIE/USD `0x3Bc617cF3A4Bb77003e4c556B87b13D556903D17` |
| QUSDC | Budgets, fees, rewards | `0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5` |
| **UploraEscrow** | This project | [`0x0d8C307303C17cfe4c1Bbe1A023C45B230F6D278`](https://mainnet.qie.digital/address/0x0d8C307303C17cfe4c1Bbe1A023C45B230F6D278) (verified, deploy block 12234723) |

How each address was verified is in [FEASIBILITY.md](FEASIBILITY.md).

## Sybil resistance

QIE Pass isn't available programmatically. `qiepass.qie.digital` now redirects to QIE ID (`id.qie.digital/verify`), and we found no contract or public API that answers "is this wallet a verified human". So Uplora doesn't claim proof of personhood. It uses what QIE exposes on-chain:

- **QIE ID:** campaigns can require a `.qie` name, checked with `balanceOf(wallet) > 0` on the QIE ID registry (`0x9aab56e7727af53A3131985BFB16d845319b7bdc`).
- **Wallet history:** a minimum number of past transactions (the wallet's nonce) filters out fresh wallets.
- **Retention-weighted payouts:** most of each reward needs a second real action after the retention window, so farming costs real activity twice.

If QIE publishes a QIE Pass check, it can be added as another eligibility rule.

## Live vs planned

| Live | Planned |
|---|---|
| QIEDex swap, QIELend supply, custom event templates | QIE ID names on profiles/leaderboard (no on-chain reverse lookup exists yet) |
| QIE ID eligibility + minimum tx count | Wallet-age checks |
| Two-stage escrow with reserved retention budget | Multi-signer verification |
| Dashboard: spend, completions, retention, cost per retained user, CSV | More reward tokens |

QIE Pass now redirects to QIE ID. No separate "verified human" check is exposed on-chain, so Uplora doesn't claim one.

## Repository

```
apps/web        Next.js 16 app: landing, user app, dApp dashboard, API (verifier + signer)
apps/worker     verifier library: log scanning, pricing, quest state, EIP-712 signing, analytics
contracts       Foundry: UploraEscrow + tests + deploy script
packages/shared chain config, verified addresses, ABIs, action types, claim typed data, points formula
```

No database: campaigns, claims and analytics are all derived from escrow events, and campaign metadata lives in the creation event.

## Running locally

```bash
npm install
npm run dev                      # http://localhost:3000
cd contracts && forge test       # 26 tests incl. fuzzing
```

End-to-end test on a mainnet fork (deploys the escrow, swaps through the real QIEDex router, claims both stages):

```bash
anvil --fork-url https://rpc1mainnet.qie.digital --port 8545
npm run e2e -w apps/worker
```

### Environment (Vercel)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_ESCROW_ADDRESS` | Deployed UploraEscrow |
| `NEXT_PUBLIC_ESCROW_DEPLOY_BLOCK` | Block the indexer starts from |
| `VERIFIER_PRIVATE_KEY` | Claim signer (server-only secret) |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GITHUB_URL` | Links and OG |

### Deploy the contract

```bash
cd contracts
ADMIN=0x… VERIFIER=0x… TREASURY=0x… FEE_BPS=500 \
  forge script script/Deploy.s.sol --rpc-url qie --broadcast --private-key $DEPLOYER_KEY
forge verify-contract <address> src/UploraEscrow.sol:UploraEscrow --chain 1990 \
  --verifier blockscout --verifier-url https://mainnet.qie.digital/api/ \
  --constructor-args $(cast abi-encode "constructor(address,address,address,uint16)" $DEPLOYER $VERIFIER $TREASURY 500)
```

## Points

1 point per QUSDC claimed on completion, 1.5 points per QUSDC claimed on retention. This comes only from on-chain `RewardClaimed` events and is defined in `packages/shared/src/points.ts`.
