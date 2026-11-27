# Uplora: QIE feasibility check

Checked 2026-11-27 against QIE mainnet (chain 1990) with direct RPC calls, the Blockscout explorer API, docs.qie.digital and github.com/qieadmin. Addresses are in `packages/shared/src/addresses.ts`.

## Confirmed

| Component | Status | Evidence |
|---|---|---|
| **Mainnet** | ✅ | chainId `0x7c6` (1990) returned by rpc1–rpc5mainnet.qie.digital, all in sync. Average block time is about 3.6 s. |
| **eth_getLogs** | ✅, with a limit | Maximum range is 10,000 blocks (the RPC returns an error above that). The worker pages in 10k-block chunks. |
| **Explorer** | ✅ | mainnet.qie.digital is Blockscout with the v2 REST API. Contracts can be verified with `forge verify-contract --verifier blockscout`, which we'll test when we deploy. |
| **QIE Wallet** | ✅ desktop | EIP-1193 + EIP-6963 (`rdns: me.qiewallet`, plus `window.qie`). It sets `isMetaMask=true`, so we can't use that flag to detect it. It never emits `disconnect`. `signTypedData_v4` is supported. wagmi `injected()` works. |
| **QUSDC** | ✅ | `0x3F43…5DA5`: verified source, **6 decimals**, 127 holders, 2,766 transfers. Two lookalike "QUSDC" mock tokens exist, so we hard-pin this address. |
| **QIE Oracle** | ✅ | Chainlink `AggregatorV3`, 8 decimals, 7 feeds (QIE, BTC, ETH, BNB, XRP, SOL, XAUt). Live reads: QIE/USD $0.1612, BTC/USD about $61.6k. Update cadence differs per feed: BTC about every 25 min, BNB about every 45 min, QIE/USD only every few hours (it looks deviation-driven). The verifier accepts prices up to 24 h old. |
| **QIEDex** | ✅ | Uniswap V2-style. Factory `0x8E23…398C` has 36 pairs. Router `0x08cd…53ef`: all sampled swaps go through it, and `factory()`/`WETH()` match. Swap event is the standard V2 `Swap`. |
| **QIELend** | ✅ | Compound v2 fork (CErc20). The comptroller is `0x69a3…fBD4`. There are 4 markets (QUSDC, WQIE, WETH, WBNB), listed in the official qie-lend-sdk and checked on chain (`underlying()` of qQUSDC = QUSDC). A supply emits `Mint(minter, mintAmount, mintTokens)`. |
| **QIE ID** | ✅ partly | `.qie` names are an ERC-721 Enumerable at `0x9aab…7bdc` (13,842 names). `balanceOf(user) > 0` is a reliable "has a QIE ID" check. |

## Gaps and proposed fallbacks

1. **QIE ID reverse lookup (address → name).** There's no working on-chain resolver: `tokenURI` is empty and tokenIds aren't ENS namehashes. The name string is in the registration calldata, though, so it can be recovered.
   **Fallback:** show a "QIE ID holder ✓" badge from `balanceOf`, plus the shortened address. Name display goes in as a stretch goal: the worker indexes registrar calls and maps owner → `name.qie`. We'll label it "best-effort" until we've checked it against id.qie.digital.

2. **QIE Pass.** qiepass.qie.digital now redirects to id.qie.digital/verify, so **QIE Pass looks like the old name of QIE ID**. I found no separate on-chain or public KYC/"verified human" check.
   **Fallback:** the "Sybil gate" is: holds a QIE ID (on chain) + minimum wallet age + minimum prior tx count. The UI labels it like that and never says "verified human".

3. **QIE Wallet on mobile.** The wallet ships for Android and iOS, but the docs don't cover connecting a dApp on mobile (no in-app browser, deep link or WalletConnect mentioned).
   **Fallback:** design for desktop extension + "open in QIE Wallet's browser" if one exists. **This needs a real phone test from you.**

4. **Real activity is thin.** I scanned about 300k blocks (≈12 days): **44 DEX swaps** and **3 QIELend supplies** in total across all users. That's fine for verification, but campaigns will create most of the activity, and the traction milestones will be hard to hit. Small minimum values (for example a swap worth $1 or more) keep the demo affordable.

5. **Swap attribution.** In router swaps the pair's `sender` is the router, so the user is `tx.from` (or the `to` field). The worker resolves the transaction sender for each matched log. Swaps through aggregators or contract wallets won't be counted, and we'll document that.

6. **Hackathon page conflict.** The header says "Mainnet only", but the quickstart describes a testnet deploy. We follow the spec: mainnet.

## Cost / setup you'll need to provide
- A deployer wallet with a little QIE for gas (gas is about 1.1 gwei, so contract deploys cost cents).
- Some QUSDC to fund demo campaigns (for example 50–100 QUSDC).
- A verifier signer key (new, used only for this; it's stored as a Vercel/worker env secret).
- A Supabase Postgres database and a Vercel project named `uplora`.
- Worker hosting. Vercel Cron (every minute) can run the indexer, which avoids a separate server. I recommend that given the deadline.
