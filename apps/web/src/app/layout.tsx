import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const url = process.env.NEXT_PUBLIC_SITE_URL ?? "https://uplora.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "Uplora · Turn on-chain activity into real users", template: "%s · Uplora" },
  description:
    "Launch verifiable quests on QIE, reward meaningful product usage, and pay most of each reward only when users come back.",
  openGraph: {
    title: "Uplora · Turn on-chain activity into real users",
    description: "Verifiable, retention-based quests for the QIE ecosystem.",
    url,
    siteName: "Uplora",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Uplora · Turn on-chain activity into real users",
    description: "Verifiable, retention-based quests for the QIE ecosystem.",
  },
};

export const viewport: Viewport = { themeColor: "#faf9f7", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${instrument.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:shadow-[var(--shadow-pop)]">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
