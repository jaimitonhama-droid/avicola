"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { INSTITUTIONAL_INFO } from "@/lib/institutional-data";
import type { LotItem } from "@/lib/mock-data";
import { fetchLotsWithFallback } from "@/lib/firebase/firestore-service";
import { LivePlatformValue } from "./LivePlatformValue";
import { LotsExplorer } from "./LotsExplorer";

interface LiveLotsSectionProps {
  initialLots: LotItem[];
  variant: "home" | "catalog";
}

export function LiveLotsSection({
  initialLots,
  variant,
}: LiveLotsSectionProps) {
  const [lots, setLots] = useState<LotItem[]>(initialLots);

  useEffect(() => {
    let active = true;
    void fetchLotsWithFallback(false).then(({ lots: remoteLots, source }) => {
      if (active && source === "firebase" && remoteLots.length > 0) {
        setLots(remoteLots);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const openLotsCount = lots.filter((l) => l.status === "aberto").length;

  if (variant === "catalog") {
    return (
      <>
        <section className="rounded-3xl border border-[#E8DFCE] bg-white p-5 sm:p-7">
          <span className="inline-block rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
            {openLotsCount} lotes abertos disponíveis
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
          <LotsExplorer lots={lots} />
        </div>
      </>
    );
  }

  const totalCapital = lots.reduce(
    (sum, lot) => sum + lot.filled_quotas * lot.base_quota_mt,
    0
  );
  const totalParticipants = lots.reduce(
    (sum, lot) => sum + lot.participants_count,
    0
  );
  const concludedCount = lots.filter(
    (lot) => lot.status === "concluido"
  ).length;
  const totalReceipts = lots.reduce(
    (sum, lot) =>
      sum + lot.expenses.filter((exp) => Boolean(exp.receipt_url)).length,
    0
  );

  const featuredIds = ["lote-03", "lote-02", "lote-01"];
  const pickedFeatured = featuredIds
    .map((id) => lots.find((l) => l.id === id))
    .filter((l): l is LotItem => Boolean(l));
  const featuredLots =
    pickedFeatured.length >= 3
      ? pickedFeatured
      : lots.slice(0, 3);

  return (
    <>
      <section className="rounded-3xl border border-[#E8DFCE] bg-white p-5 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
              <LivePlatformValue
                field="location"
                fallback={INSTITUTIONAL_INFO.location}
              />
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#18221B] sm:text-4xl">
              Ajuda a financiar um lote de frangos e recebe a tua parte quando
              forem vendidos
            </h1>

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
    </>
  );
}
