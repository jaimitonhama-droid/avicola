import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { FaqAccordion } from "@/components/FaqAccordion";
import { LiveLotsSection } from "@/components/LiveLotsSection";
import { MOCK_LOTS } from "@/lib/mock-data";

export default function HomePage() {
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <LiveLotsSection initialLots={MOCK_LOTS} variant="home" />

        {/* FAQ */}
        <FaqAccordion />
      </main>

      <AppFooter />
      <BottomNav />
    </div>
  );
}
