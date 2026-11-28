/**
 * End-to-end test of the whole Uplora loop on a local fork of QIE Mainnet.
 *
 *   anvil --fork-url https://rpc1mainnet.qie.digital --port 8545
 *   npm run e2e -w apps/worker
 *
 * Deploys UploraEscrow, funds a QIEDex-swap campaign with real QUSDC (from an impersonated holder),
 * makes a real swap through the QIEDex router, and drives the verifier + contract through:
 * eligible -> completion_claimable -> claim 30% -> retention_period -> (time passes) -> retention_waiting
 * -> swap again -> retention_claimable -> claim 70% -> completed, then checks the dashboard metrics.
 */
import { readFileSync } from "node:fs";
import { createTestClient, createWalletClient, getAddress, http, parseUnits, publicActions, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const RPC = process.env.FORK_RPC ?? "http://127.0.0.1:8545";
process.env.QIE_RPC_URL = RPC;
process.env.QIE_RPC_ONLY = "1";

// anvil default keys
const DEPLOYER = privateKeyToAccount("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
const VERIFIER_KEY: Hex = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const VERIFIER = privateKeyToAccount(VERIFIER_KEY);
const DAPP = privateKeyToAccount("0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a");
const USER = privateKeyToAccount("0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6");
process.env.VERIFIER_PRIVATE_KEY = VERIFIER_KEY;

const { ADDRESSES, uploraEscrowAbi, erc20Abi, QIE_MAINNET } = await import("@uplora/shared");
const { qie } = await import("../src/client");

const chain = { ...qie, rpcUrls: { default: { http: [RPC] } } };
const test = createTestClient({ mode: "anvil", chain, transport: http(RPC) }).extend(publicActions);
const wallet = (acc: typeof DEPLOYER) => createWalletClient({ account: acc, chain, transport: http(RPC) });

const step = (s: string) => console.log(`\n▸ ${s}`);
const ok = (s: string) => console.log(`  ✓ ${s}`);
function expect(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    console.error(`  ✗ ${msg}`);
    process.exit(1);
  }
  ok(msg);
}
const mine = (n = 3) => test.mine({ blocks: n });

const routerAbi = [
  {
    type: "function",
    name: "swapExactTokensForTokens",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ type: "uint256[]" }],
  },
] as const;

async function main() {
  const chainId = await test.getChainId();
  expect(chainId === QIE_MAINNET.id, `fork reports QIE chain id ${chainId}`);

  step("Fund test accounts with QIE gas and QUSDC from a real holder");
  for (const a of [DEPLOYER, VERIFIER, DAPP, USER]) await test.setBalance({ address: a.address, value: parseUnits("100", 18) });
  // fork-only: the QIELend QUSDC market holds most QUSDC, so borrow from it via impersonation
  const whale = getAddress(ADDRESSES.QIELEND_MARKETS.QUSDC);
  await test.impersonateAccount({ address: whale });
  await test.setBalance({ address: whale, value: parseUnits("10", 18) });
  const whaleWallet = createWalletClient({ account: whale, chain, transport: http(RPC) });
  await whaleWallet.writeContract({ address: ADDRESSES.QUSDC, abi: [...erc20Abi, { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "v", type: "uint256" }], outputs: [{ type: "bool" }] }], functionName: "transfer", args: [DAPP.address, parseUnits("50", 6)] });
  await whaleWallet.writeContract({ address: ADDRESSES.QUSDC, abi: [...erc20Abi, { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "v", type: "uint256" }], outputs: [{ type: "bool" }] }], functionName: "transfer", args: [USER.address, parseUnits("20", 6)] });
  await mine(1);
  ok(`QUSDC from holder ${whale}`);

  step("Deploy UploraEscrow (fee 5%)");
  const art = JSON.parse(readFileSync(new URL("../../../contracts/out/UploraEscrow.sol/UploraEscrow.json", import.meta.url), "utf8"));
  const treasury = privateKeyToAccount("0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a").address;
  const deployHash = await wallet(DEPLOYER).deployContract({ abi: uploraEscrowAbi, bytecode: art.bytecode.object, args: [DEPLOYER.address, VERIFIER.address, treasury, 500] });
  await mine(1);
  const deployReceipt = await test.getTransactionReceipt({ hash: deployHash });
  const escrow = deployReceipt.contractAddress!;
  await wallet(DEPLOYER).writeContract({ address: escrow, abi: uploraEscrowAbi, functionName: "setTokenAllowed", args: [ADDRESSES.QUSDC, true] });
  await mine(1);
  process.env.NEXT_PUBLIC_ESCROW_ADDRESS = escrow;
  process.env.NEXT_PUBLIC_ESCROW_DEPLOY_BLOCK = deployReceipt.blockNumber.toString();
  ok(`escrow ${escrow} at block ${deployReceipt.blockNumber}`);

  // import the verifier only now so it picks up the env
  const { getClient, getQuestStatus, signClaim, getIndex, campaignStats } = await import("../src/index");
  const client = getClient();

  step("dApp creates and funds a QIEDex swap campaign: 1 QUSDC per user, 30/70, 1h retention, 10 QUSDC budget");
  await wallet(DAPP).writeContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "approve", args: [escrow, parseUnits("10", 6)] });
  await mine(1);
  const now = Number((await test.getBlock()).timestamp);
  const treasuryBefore = await test.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "balanceOf", args: [treasury] });
  const metadata = {
    v: 1,
    title: "Make your first swap on QIEDex",
    description: "Fork test",
    category: "trading",
    partner: { name: "QIEDex", url: "https://www.dex.qie.digital/#/swap" },
    action: { kind: "qiedex_swap", minUsd: 1 },
    eligibility: { requireQieId: false, minTxCount: 0 },
  };
  await wallet(DAPP).writeContract({
    address: escrow,
    abi: uploraEscrowAbi,
    functionName: "createCampaign",
    args: [
      {
        token: ADDRESSES.QUSDC,
        rewardPerUser: parseUnits("1", 6),
        completionBps: 3000,
        startTime: BigInt(now - 10),
        endTime: BigInt(now + 7 * 86400),
        retentionWindow: 3600n,
        maxParticipants: 0,
        actionConfigHash: `0x${"00".repeat(32)}`,
        metadata: JSON.stringify(metadata),
        initialFunding: parseUnits("10", 6),
      },
    ],
  });
  await mine(3);
  const treasuryBal = await test.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "balanceOf", args: [treasury] });
  expect(treasuryBal - treasuryBefore === parseUnits("0.5", 6), "treasury received the 0.5 QUSDC platform fee");

  let s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "eligible", `before any swap the user is "${s.state}"`);

  const swap = async (label: string) => {
    await wallet(USER).writeContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "approve", args: [ADDRESSES.QIEDEX_ROUTER, parseUnits("2", 6)] });
    await mine(1);
    const t = Number((await test.getBlock()).timestamp);
    const hash = await wallet(USER).writeContract({
      address: ADDRESSES.QIEDEX_ROUTER,
      abi: routerAbi,
      functionName: "swapExactTokensForTokens",
      args: [parseUnits("2", 6), 0n, [ADDRESSES.QUSDC, ADDRESSES.WQIE], USER.address, BigInt(t + 600)],
    });
    await mine(1);
    const r = await test.getTransactionReceipt({ hash });
    expect(r.status === "success", `${label}: swapped 2 QUSDC -> WQIE through the real QIEDex router`);
  };

  step("User swaps on QIEDex");
  await swap("first swap");
  s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "verification_pending", `right after the swap: "${s.state}" (waiting for confirmations)`);
  await mine(3);
  s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "completion_claimable", `after confirmations: "${s.state}", swap valued at $${s.completionAction?.usd?.toFixed(2)}`);

  const claim = async (stage: 0 | 1) => {
    const sig = await signClaim(client, 1n, USER.address, stage);
    const before = await test.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "balanceOf", args: [USER.address] });
    await wallet(USER).writeContract({
      address: escrow,
      abi: uploraEscrowAbi,
      functionName: "claim",
      args: [1n, sig.user, stage, BigInt(sig.amount), BigInt(sig.deadline), sig.signature],
    });
    await mine(1);
    const after = await test.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "balanceOf", args: [USER.address] });
    return after - before;
  };

  step("Claim the completion reward");
  const got1 = await claim(0);
  expect(got1 === parseUnits("0.3", 6), "user received 0.3 QUSDC (30%)");
  s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "retention_period", `now "${s.state}", window opens at ${new Date(s.retentionOpensAt! * 1000).toISOString()}`);

  let refused = false;
  try {
    await signClaim(client, 1n, USER.address, 1);
  } catch {
    refused = true;
  }
  expect(refused, "verifier refuses to sign the retention claim before the window opens");

  step("One hour passes");
  await test.increaseTime({ seconds: 3700 });
  await mine(1);
  s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "retention_waiting", `window open, no repeat action yet: "${s.state}"`);

  step("User comes back and swaps again");
  await swap("second swap");
  await mine(3);
  s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "retention_claimable", `"${s.state}"`);

  step("Claim the retention reward");
  const got2 = await claim(1);
  expect(got2 === parseUnits("0.7", 6), "user received 0.7 QUSDC (70%)");
  s = await getQuestStatus(client, 1n, USER.address, 0);
  expect(s.state === "completed", `"${s.state}"`);

  step("Dashboard metrics from escrow events");
  await mine(3); // let the claim pass the indexer's confirmation depth
  const index = (await getIndex(client, 0))!;
  const stats = campaignStats(index, index.campaigns.get("1")!);
  console.log("  ", { completions: stats.completions, retained: stats.retained, paid: stats.paid, fees: stats.fees, costPerRetainedUser: stats.costPerRetainedUser, available: stats.available });
  expect(stats.completions === 1 && stats.retained === 1, "1 completion, 1 retained user");
  expect(stats.costPerRetainedUser === "1500000", "cost per retained user = 1.5 QUSDC (1 reward + 0.5 fee)");
  expect(stats.available === "8500000", "8.5 QUSDC still available");

  step("Return arcs, feed and receipt data");
  const { participants, returnFeed } = await import("../src/index");
  const ps = participants(index, 1n);
  const me = ps.find((p) => p.user === getAddress(USER.address));
  expect(ps.length === 1 && !!me, "one participant (one arc) for the user");
  expect(me!.returnedAt !== null && !!me!.returnTx, "marked as returned, with the return tx");
  expect(me!.earned === "1000000", "earned 1 QUSDC in total (0.3 + 0.7)");
  expect(me!.hoursAway !== null && me!.hoursAway >= 1, `hours away = ${me!.hoursAway}h`);
  const feed = returnFeed(index);
  expect(feed.length === 1 && feed[0].returnAmount === "700000", "return feed has exactly the 0.7 QUSDC return");

  console.log("\nAll end-to-end checks passed.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
