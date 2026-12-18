import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { LotsExplorer } from "@/components/LotsExplorer";
import { MOCK_LOTS } from "@/lib/mock-data";

export default function LotsCatalogPage() {
  const openCount = MOCK_LOTS.filter((l) => l.status === "aberto").length;

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <section className="rounded-3xl border border-[#E8DFCE] bg-white p-5 sm:p-7">
          <span className="inline-block rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
            {openCount} lotes abertos disponíveis
          </span>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#18221B] sm:text-3xl">
            Lotes e Galpões da Granja
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5B665E]">
            Cada galpão funciona como um lote independente com orçamento
            próprio. Escolhe o lote que preferires, participa com pacotes de{" "}
            <strong>50 MT a 1.000 MT</strong> e acompanha todas as despesas até
            à venda.
          </p>
        </section>

        <div className="mt-4">
          <LotsExplorer lots={MOCK_LOTS} />
        </div>
      </main>

      <AppFooter />
      <BottomNav />
    </div>
  );
}
