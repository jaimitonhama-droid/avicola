import { AppHeader } from "@/components/AppHeader";
import { LotDetailLive } from "@/components/LotDetailLive";
import { MOCK_LOTS } from "@/lib/mock-data";

export function generateStaticParams() {
  return MOCK_LOTS.map((lot) => ({ id: lot.id }));
}

export default async function LotDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialLot = MOCK_LOTS.find((item) => item.id === id) ?? null;

  return (
    <div className="min-h-screen pb-24 md:pb-12">
      <AppHeader />
      <LotDetailLive lotId={id} initialLot={initialLot} />
    </div>
  );
}
