import { SiteHeader } from "@/components/SiteHeader";
import { MobileTabBar } from "@/components/MobileTabBar";
import { Providers } from "@/components/Providers";

/** App screens: header, content and (on phones) the tab bar. The marketing footer lives on the landing page only. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <SiteHeader />
      <main id="main" className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:pt-10 md:pb-20">
        {children}
      </main>
      <MobileTabBar />
    </Providers>
  );
}
