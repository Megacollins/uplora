import { ImageResponse } from "next/og";
import { explorerTx } from "@uplora/shared";
import { fmtToken, shortAddr } from "./format";
import type { Receipt } from "./server";

export const RECEIPT_SIZE = { width: 1200, height: 675 };

const LOGO = (
  <svg width="52" height="52" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="9" fill="#4a2fbf" />
    <path d="M9.5 10v7.25a6.5 6.5 0 0 0 13 0V7.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M18.75 11.25 22.5 7.5l3.75 3.75" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 1200×675 return receipt. Every value comes from the user's two RewardClaimed events. */
export function receiptImage(r: Receipt | null) {
  if (!r) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#faf9f7", color: "#6b6779", fontSize: 36 }}>
          No return receipt for this wallet yet.
        </div>
      ),
      RECEIPT_SIZE,
    );
  }
  const host = new URL(explorerTx(r.returnTx)).host;
  const tx = `tx ${r.returnTx.slice(0, 10)}…${r.returnTx.slice(-6)} on ${host}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 64, background: "#faf9f7", color: "#17151f", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {LOGO}
            <span style={{ fontSize: 36, fontWeight: 600, letterSpacing: -1 }}>uplora</span>
          </div>
          <span style={{ fontSize: 22, color: "#6b6779", border: "1px solid #e9e5df", background: "#fff", borderRadius: 999, padding: "8px 18px" }}>Return receipt · QIE Mainnet</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <span style={{ fontSize: 26, color: "#6b6779" }}>{r.dApp}</span>
          <span style={{ fontSize: 60, lineHeight: 1.05, fontFamily: "serif", letterSpacing: -1.5, marginTop: 8 }}>{r.quest}</span>
        </div>

        <div style={{ display: "flex", gap: 20, marginTop: "auto" }}>
          {[
            ["Came back after", `${r.hoursAway}h`, false],
            ["Total earned", `${fmtToken(r.earned)} QUSDC`, true],
            ["Wallet", shortAddr(r.user), false],
          ].map(([k, v, accent]) => (
            <div
              key={k as string}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                background: accent ? "#efebfd" : "#fff",
                border: `1px solid ${accent ? "#ddd5fa" : "#e9e5df"}`,
                borderRadius: 16,
                padding: "22px 26px",
              }}
            >
              <span style={{ fontSize: 22, color: accent ? "#3a2596" : "#6b6779" }}>{k}</span>
              <span style={{ fontSize: 44, fontFamily: "monospace", marginTop: 6, color: accent ? "#4a2fbf" : "#17151f" }}>{v}</span>
            </div>
          ))}
        </div>
        <span style={{ fontSize: 20, color: "#9a96a8", marginTop: 22 }}>Paid from an on-chain escrow · {tx}</span>
      </div>
    ),
    RECEIPT_SIZE,
  );
}
