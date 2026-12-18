import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { FaqAccordion } from "@/components/FaqAccordion";
import { LotsExplorer } from "@/components/LotsExplorer";
import { INSTITUTIONAL_INFO } from "@/lib/institutional-data";
import { MOCK_LOTS } from "@/lib/mock-data";

export default function HomePage() {
  const totalCapital = MOCK_LOTS.reduce(
    (sum, lot) => sum + lot.filled_quotas * lot.base_quota_mt,
    0
  );
  const totalParticipants = MOCK_LOTS.reduce(
    (sum, lot) => sum + lot.participants_count,
    0
  );
  const concludedCount = MOCK_LOTS.filter(
    (lot) => lot.status === "concluido"
  ).length;
  const totalReceipts = MOCK_LOTS.reduce(
    (sum, lot) =>
      sum + lot.expenses.filter((exp) => Boolean(exp.receipt_url)).length,
    0
  );

  const featuredLots = [
    MOCK_LOTS.find((l) => l.id === "lote-03"),
    MOCK_LOTS.find((l) => l.id === "lote-02"),
    MOCK_LOTS.find((l) => l.id === "lote-01"),
  ].filter((l): l is NonNullable<typeof l> => Boolean(l));

  const openLotsCount = MOCK_LOTS.filter((l) => l.status === "aberto").length;

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* HERO SIMPLES E DIRETO: Qualquer pessoa entende em 10 segundos */}
        <section className="rounded-3xl border border-[#E8DFCE] bg-white p-5 sm:p-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <span className="inline-block rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
                {INSTITUTIONAL_INFO.location}
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#18221B] sm:text-4xl">
                Ajuda a financiar um lote de frangos e recebe a tua parte quando
                forem vendidos
              </h1>

              {/* 3 Passos curtos logo no topo */}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3">
                  <p className="font-heading text-xs font-bold text-[#2F6B3A]">
                    1. Pões de 50 a 1.000 MT
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B665E]">
                    Pagas via M-Pesa ou e-Mola após aceitar o contrato.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3">
                  <p className="font-heading text-xs font-bold text-[#2F6B3A]">
                    2. Vês tudo toda semana
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B665E]">
                    Fotos, ração, baixas e recibos das despesas no site.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3">
                  <p className="font-heading text-xs font-bold text-[#2F6B3A]">
                    3. Vendeu? Recebes a parte
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B665E]">
                    Em 42 dias dividimos o resultado real (lucro ou perda).
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/lotes"
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#2F6B3A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#23522C] sm:flex-none"
                >
                  Ver todos os {openLotsCount} lotes abertos
                </Link>
                <Link
                  href="/aviario"
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-5 text-sm font-semibold text-[#18221B] hover:border-[#2F6B3A] sm:flex-none"
                >
                  Conhecer o aviário
                </Link>
              </div>
            </div>

            {/* 4 Indicadores de Transparência sem quebras estranhas */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-3.5">
                <p className="text-[11px] text-[#5B665E]">Total já juntado</p>
                <p className="mt-1 whitespace-nowrap font-heading text-lg font-bold text-[#18221B]">
                  {totalCapital.toLocaleString("pt-PT")} MT
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-3.5">
                <p className="text-[11px] text-[#5B665E]">Participações</p>
                <p className="mt-1 whitespace-nowrap font-heading text-lg font-bold text-[#18221B]">
                  {totalParticipants} pessoas
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-3.5">
                <p className="text-[11px] text-[#5B665E]">Lotes concluídos</p>
                <p className="mt-1 whitespace-nowrap font-heading text-lg font-bold text-[#18221B]">
                  {concludedCount} ciclos
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-3.5">
                <p className="text-[11px] text-[#5B665E]">Recibos publicados</p>
                <p className="mt-1 whitespace-nowrap font-heading text-lg font-bold text-[#2F6B3A]">
                  {totalReceipts} comprovativos
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECÇÃO DE LOTES EM DESTAQUE (limpa para não sobrecarregar o início) */}
        <section id="lotes" className="mt-7 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#18221B]">
                Lotes em destaque
              </h2>
              <p className="mt-1 text-sm text-[#5B665E]">
                Exemplos de lotes abertos, em curso e concluídos.
              </p>
            </div>
            <Link
              href="/lotes"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[#2F6B3A] bg-white px-4 text-sm font-semibold text-[#2F6B3A] hover:bg-[#F3F8F4]"
            >
              Ver todos os {openLotsCount} lotes abertos →
            </Link>
          </div>

          <LotsExplorer lots={featuredLots} />
        </section>

        {/* FAQ */}
        <FaqAccordion />
      </main>

      <AppFooter />
      <BottomNav />
    </div>
  );
}
