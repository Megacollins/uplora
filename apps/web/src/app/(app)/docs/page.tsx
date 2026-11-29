import type { Metadata } from "next";
import { ADDRESSES, POINTS_FORMULA_TEXT, escrowAddressConfig, explorerAddress } from "@uplora/shared";

export const metadata: Metadata = { title: "Docs" };

const ESCROW = escrowAddressConfig();

const rows: [string, string, string][] = [
  ["UploraEscrow", ESCROW ?? "Not deployed yet", "Campaign budgets, claims, refunds"],
  ["QUSDC", ADDRESSES.QUSDC, "Reward token (6 decimals)"],
  ["QIEDex factory", ADDRESSES.QIEDEX_FACTORY, "Pair list for swap verification"],
  ["QIEDex router", ADDRESSES.QIEDEX_ROUTER, "Attributes native-QIE swaps to the sender"],
  ["QIELend comptroller", ADDRESSES.QIELEND_COMPTROLLER, "Lending markets (Compound v2 fork)"],
  ["QIE ID registry", ADDRESSES.QIE_ID_REGISTRY, ".qie names (ERC-721), eligibility check"],
  ["QIE Oracle QIE/USD", ADDRESSES.ORACLE.QIE_USD, "Prices swaps and supplies in USD"],
];

export default function DocsPage() {
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="font-display text-[44px] leading-none tracking-[-0.01em]">How Uplora works</h1>
      <p className="mt-3 text-[15px] text-muted">The short version for users, dApps and judges.</p>

      <Section title="Verification">
        <p>
          Each campaign names one on-chain action: a QIEDex swap, a QIELend supply, or any contract event on QIE. When you open a quest, the Uplora
          verifier reads QIE Mainnet logs from the campaign start (in 10,000-block chunks, the RPC limit), finds your qualifying actions, prices them with QIE
          Oracle and waits for confirmations. No screenshots, forms or manual review.
        </p>
        <p>
          Your first qualifying action unlocks the completion reward. A second qualifying action at least one retention window later unlocks the retention
          reward. The verifier recomputes everything from chain data on every check, so it is idempotent and safe across reorgs.
        </p>
      </Section>

      <Section title="Claims and escrow">
        <p>
          When a stage is claimable, the verifier signs an EIP-712 message (chain ID, contract, campaign, wallet, stage, amount, deadline). You submit it to
          the escrow contract, which checks the signature, pays once per stage, and requires completion before retention. When you complete, your full reward
          is reserved, so a campaign can never run out before paying returning users. Owners can refund unused budget 24 hours after the campaign ends.
        </p>
      </Section>

      <Section title="Trust model">
        <p>
          Today a single verifier key signs claims. It can approve a claim only up to the campaign&apos;s fixed reward, and only once per wallet and stage. The
          admin can rotate that key, set the fee (capped at 10%) and allow tokens. The admin cannot move campaign funds. Next: multiple verifier signers with
          a threshold, then verification proofs anyone can check.
        </p>
      </Section>

      <Section title="Eligibility and Sybil resistance">
        <p>
          Campaigns can require a QIE ID (a .qie name, checked on-chain against the QIE ID registry) and a minimum transaction count. QIE does not yet expose
          a separate “verified human” check on-chain, so Uplora does not claim one. Retention-based payouts also make farming expensive: most of the reward
          needs a second, real action later.
        </p>
      </Section>

      <Section title="Points">
        <p>{POINTS_FORMULA_TEXT} Points come only from verified claim events.</p>
      </Section>

      <Section title="Contracts on QIE Mainnet">
        <ul className="card divide-y divide-line sm:hidden">
          {rows.map(([name, addr, role]) => (
            <li key={name} className="px-4 py-3">
              <p className="text-sm font-medium">{name}</p>
              {addr.startsWith("0x") ? (
                <a href={explorerAddress(addr)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center font-mono text-[12px] break-all text-brand hover:underline">
                  {addr}
                </a>
              ) : (
                <p className="py-2 text-[13px] text-muted">{addr}</p>
              )}
              <p className="text-[13px] text-muted">{role}</p>
            </li>
          ))}
        </ul>
        <div className="card hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[560px] text-sm">
            <tbody>
              {rows.map(([name, addr, role]) => (
                <tr key={name} className="border-t border-line first:border-0">
                  <td className="px-4 py-3 font-medium">{name}</td>
                  <td className="px-3 py-3">
                    {addr.startsWith("0x") ? (
                      <a href={explorerAddress(addr)} target="_blank" rel="noopener noreferrer" className="font-mono text-[12px] text-brand hover:underline">{addr}</a>
                    ) : (
                      <span className="text-muted">{addr}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-muted">{role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Live vs planned">
        <ul className="list-disc space-y-1 pl-5">
          <li>Live: QIEDex swap, QIELend supply and custom event templates; QIE ID eligibility; QIE Oracle pricing; two-stage escrow; dashboard analytics and CSV.</li>
          <li>Planned: QIE ID names on profiles and the leaderboard (needs a reverse lookup), wallet-age checks, multi-signer verification, more reward tokens.</li>
        </ul>
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-2">{children}</div>
    </section>
  );
}
