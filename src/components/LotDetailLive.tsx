"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { LotItem, LotPhase, LotStatus } from "@/lib/mock-data";
import { fetchLotByIdWithFallback } from "@/lib/firebase/firestore-service";
import { ExpensesListWithModal } from "./ExpensesListWithModal";
import { LotPhotoCarousel } from "./LotPhotoCarousel";
import { ParticipationFlow } from "./ParticipationFlow";
import { RiskBanner } from "./RiskBanner";
import { StickyParticipateBar } from "./StickyParticipateBar";

const STATUS_BADGE: Record<LotStatus, { label: string; className: string }> = {
  aberto: { label: "Aberto", className: "bg-[#DCF0DF] text-[#2F6B3A]" },
  em_curso: { label: "Em curso", className: "bg-[#F5E6B8] text-[#7A5908]" },
  concluido: { label: "Concluído", className: "bg-[#EAE5D8] text-[#4C534E]" },
};

const PHASES: { key: LotPhase; label: string }[] = [
  { key: "pintos_recebidos", label: "Pintos recebidos" },
  { key: "crescimento", label: "Crescimento" },
  { key: "pronto", label: "Pronto" },
  { key: "vendido", label: "Vendido" },
];

interface LotDetailLiveProps {
  lotId: string;
  initialLot: LotItem | null;
}

export function LotDetailLive({ lotId, initialLot }: LotDetailLiveProps) {
  const [lot, setLot] = useState<LotItem | null>(initialLot);
  const [loading, setLoading] = useState(!initialLot);

  useEffect(() => {
    let active = true;
    void fetchLotByIdWithFallback(lotId)
      .then((remote) => {
        if (active && remote) {
          setLot(remote);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lotId]);

  if (!lot) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-[#E8DFCE] bg-white p-6">
          <h1 className="text-xl font-bold text-[#18221B]">
            {loading ? "A carregar lote..." : "Lote não encontrado"}
          </h1>
          {!loading && (
            <>
              <p className="mt-2 text-sm text-[#5B665E]">
                Este lote pode ter sido removido ou ainda está em rascunho.
              </p>
              <Link
                href="/lotes"
                className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#2F6B3A] px-5 text-sm font-semibold text-white"
              >
                Ver lotes disponíveis
              </Link>
            </>
          )}
        </div>
      </main>
    );
  }

  const badge = STATUS_BADGE[lot.status];
  const currentPhaseIndex = PHASES.findIndex(
    (p) => p.key === lot.current_phase
  );

  return (
    <>
      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* Topo do lote */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/lotes"
              aria-label="Voltar aos lotes"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8DFCE] bg-white text-[#18221B] hover:bg-[#EAE5D8]/40"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-[#18221B] sm:text-3xl">
                {lot.name}
              </h1>
              <p className="text-xs text-[#5B665E]">
                {lot.code} · {lot.participants_count} participantes · Gestão{" "}
                {lot.management_fee_pct}% apenas sobre lucro
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        {/* Layout responsivo: 7 colunas detalhes + 5 colunas participação */}
        <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
            <LotPhotoCarousel
              images={
                lot.photo_url
                  ? [
                      { url: lot.photo_url, caption: "Foto semanal" },
                      ...lot.gallery_images.slice(0, 2),
                    ]
                  : lot.gallery_images
              }
              lotName={lot.name}
            />

            {/* Linha do tempo do ciclo */}
            <section className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5B665E]">Fase do ciclo</span>
                <span className="font-bold text-[#18221B]">
                  Semana {lot.current_week} de {lot.total_weeks}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {PHASES.map((phase, idx) => {
                  let barColor = "bg-[#EAE5D8]";
                  if (idx < currentPhaseIndex) barColor = "bg-[#2F6B3A]";
                  else if (idx === currentPhaseIndex) {
                    barColor =
                      lot.status === "concluido"
                        ? "bg-[#2F6B3A]"
                        : "bg-[#D18D1A]";
                  }
                  return (
                    <div key={phase.key}>
                      <div className={`h-2 w-full rounded-full ${barColor}`} />
                      <p className="mt-1.5 text-[11px] leading-tight text-[#5B665E]">
                        {phase.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Indicadores 2x2 */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Pintos</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#18221B]">
                  {lot.chicks_count.toLocaleString("pt-PT")}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Mortalidade</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#18221B]">
                  {lot.mortality_pct.toFixed(1).replace(".", ",")} %
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Ração usada</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#18221B]">
                  {lot.feed_used_kg} kg
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Custos até agora</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#18221B]">
                  {lot.costs_so_far_mt.toLocaleString("pt-PT")} MT
                </p>
              </div>
            </section>

            {/* Resultado final (quando concluído) */}
            {lot.result_summary && (
              <section className="rounded-2xl border border-[#2F6B3A]/25 bg-white p-4">
                <h2 className="text-sm font-bold text-[#18221B]">
                  Resultado final publicado
                </h2>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#5B665E]">Receita da venda</span>
                    <span className="font-semibold">
                      {lot.result_summary.total_revenue_mt.toLocaleString(
                        "pt-PT"
                      )}{" "}
                      MT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B665E]">Despesas comprovadas</span>
                    <span className="font-semibold">
                      {lot.result_summary.total_expenses_mt.toLocaleString(
                        "pt-PT"
                      )}{" "}
                      MT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B665E]">Parte da gestão</span>
                    <span className="font-semibold">
                      {lot.result_summary.management_fee_mt.toLocaleString(
                        "pt-PT"
                      )}{" "}
                      MT
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E8DFCE] pt-2">
                    <span className="font-bold text-[#18221B]">
                      Resultado por quota (50 MT)
                    </span>
                    <span
                      className={`font-bold ${
                        lot.result_summary.result_per_quota_mt >= 0
                          ? "text-[#2F6B3A]"
                          : "text-red-700"
                      }`}
                    >
                      {lot.result_summary.result_per_quota_mt >= 0 ? "+" : ""}
                      {lot.result_summary.result_per_quota_mt} MT
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Orçamento previsto do galpão */}
            {lot.budget_breakdown && lot.budget_breakdown.length > 0 && (
              <section className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <h2 className="text-sm font-bold text-[#18221B]">
                  Orçamento previsto deste galpão
                </h2>
                <p className="mt-1 text-xs text-[#5B665E]">{lot.objective}</p>
                <div className="mt-3 space-y-2 text-xs">
                  {lot.budget_breakdown.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 py-2"
                    >
                      <span className="text-[#5B665E]">{item.label}</span>
                      <span className="font-semibold text-[#18221B]">
                        {item.amount_mt.toLocaleString("pt-PT")} MT
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Despesas com modal de comprovativo */}
            <section className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
              <h2 className="text-sm font-bold text-[#18221B]">
                Últimas despesas e comprovativos
              </h2>
              <ExpensesListWithModal
                expenses={lot.expenses}
                lotName={lot.name}
              />
            </section>

            {/* Diário semanal */}
            {lot.weekly_updates.length > 0 && (
              <section className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <h2 className="text-sm font-bold text-[#18221B]">
                  Registo semanal da granja
                </h2>
                <div className="mt-3 space-y-3">
                  {lot.weekly_updates.map((upd) => (
                    <div
                      key={upd.week}
                      className="rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-[#18221B]">
                        <span>
                          {upd.date_label} · {upd.phase}
                        </span>
                        <span className="text-[#5B665E]">
                          Ração: {upd.feed_used_kg} kg · Baixas:{" "}
                          {upd.mortality_count}
                        </span>
                      </div>
                      <p className="mt-1 text-[#5B665E]">{upd.note}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <RiskBanner compact />
          </div>

          <div className="lg:sticky lg:top-20 lg:col-span-5">
            <ParticipationFlow lot={lot} />
          </div>
        </div>
      </main>

      {lot.status === "aberto" && <StickyParticipateBar />}
    </>
  );
}
