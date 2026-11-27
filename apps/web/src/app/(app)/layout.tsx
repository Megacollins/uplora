import { SiteHeader } from "@/components/SiteHeader";
import { MobileTabBar } from "@/components/MobileTabBar";
import { SiteFooter } from "@/components/SiteFooter";
import { Providers } from "@/components/Providers";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <SiteHeader />
      <main id="main" className="mx-auto min-h-[70vh] max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:pt-10 md:pb-20">
        {children}
      </main>
      <div className="hidden md:block">
        <SiteFooter />
      </div>
      <MobileTabBar />
    </Providers>
  );
}
