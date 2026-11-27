import { ImageResponse } from "next/og";

export const alt = "Uplora: turn on-chain activity into real users";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#faf9f7", color: "#17151f", fontFamily: "serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="9" fill="#4a2fbf" />
            <path d="M9.5 10v7.25a6.5 6.5 0 0 0 13 0V7.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M18.75 11.25 22.5 7.5l3.75 3.75" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 40, fontFamily: "sans-serif", fontWeight: 600, letterSpacing: -1 }}>uplora</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 88, lineHeight: 1, letterSpacing: -2 }}>Turn on-chain activity</span>
          <span style={{ fontSize: 88, lineHeight: 1.05, letterSpacing: -2, color: "#4a2fbf", fontStyle: "italic" }}>into real users.</span>
        </div>
        <div style={{ display: "flex", fontSize: 28, fontFamily: "sans-serif", color: "#6b6779" }}>Verifiable, retention-based quests on QIE Mainnet</div>
      </div>
    ),
    size,
  );
}
