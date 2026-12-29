"use client";

import { useState } from "react";
import Link from "next/link";
import type { LotItem, LotStatus } from "@/lib/mock-data";
import { calculateEstimatedProfitMt } from "@/lib/mock-data";
import { LotPhotoCarousel } from "./LotPhotoCarousel";
import { RiskBanner } from "./RiskBanner";

const STATUS_BADGE: Record<
  LotStatus,
  { label: string; className: string }
> = {
  aberto: {
    label: "Aberto",
    className: "bg-[#DCF0DF] text-[#2F6B3A]",
  },
  em_curso: {
    label: "Em curso",
    className: "bg-[#F5E6B8] text-[#7A5908]",
  },
  concluido: {
    label: "Concluído",
    className: "bg-[#EAE5D8] text-[#4C534E]",
  },
};

export function LotsExplorer({ lots }: { lots: LotItem[] }) {
  const [filter, setFilter] = useState<"todos" | LotStatus>("todos");

  const filtered =
    filter === "todos" ? lots : lots.filter((lot) => lot.status === filter);

  return (
    <div>
      {/* Filtros: grelha 2x2 no telemóvel para não cortar nada */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {(
            [
              { key: "todos", label: "Todos" },
              { key: "aberto", label: "Abertos" },
              { key: "em_curso", label: "Em curso" },
              { key: "concluido", label: "Concluídos" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors ${
                  active
                    ? "border-[#2F6B3A] bg-[#2F6B3A] text-white"
                    : "border-[#E8DFCE] bg-white text-[#18221B] hover:border-[#2F6B3A]/40"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#5B665E]">
          {filtered.length}{" "}
          {filtered.length === 1 ? "lote encontrado" : "lotes encontrados"}
        </p>
      </div>

      {/* Grelha responsiva de lotes */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((lot) => {
          const badge = STATUS_BADGE[lot.status];
          const progressPct = Math.min(
            100,
            Math.round((lot.filled_quotas / lot.total_quotas) * 100)
          );
          const weekPct = Math.min(
            100,
            Math.round((lot.current_week / lot.total_weeks) * 100)
          );
          const raisedMt = lot.filled_quotas * lot.base_quota_mt;
          const targetMt = lot.total_quotas * lot.base_quota_mt;
          const missingQuotas = Math.max(
            0,
            lot.total_quotas - lot.filled_quotas
          );
          const missingMt = missingQuotas * lot.base_quota_mt;
          const estimatedDeaths = Math.round(
            (lot.mortality_pct / 100) * lot.chicks_count
          );

          // Exemplo concreto nos lotes concluídos usando a regra de lucro
          const isPositiveLot =
            lot.result_summary && lot.result_summary.result_per_quota_mt > 0;
          const exampleProfit100 = isPositiveLot
            ? calculateEstimatedProfitMt(100)
            : lot.result_summary
            ? 2 * lot.result_summary.result_per_quota_mt
            : null;
          const exampleReturn100 =
            exampleProfit100 !== null ? 100 + exampleProfit100 : null;

          return (
            <article
              key={lot.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E8DFCE] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,27,0.03)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-[#18221B]">
                      {lot.name}
                    </h3>
                    <p className="text-xs text-[#5B665E]">
                      {lot.participants_count} participantes · {lot.chicks_count}{" "}
                      pintos
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {/* Carrossel horizontal de 3 imagens por lote */}
                <div className="mt-3">
                  <LotPhotoCarousel
                    images={lot.gallery_images}
                    lotName={lot.name}
                    compact
                  />
                </div>

                {lot.status === "aberto" && (
                  <>
                    <p className="mt-3 text-xs leading-relaxed text-[#5B665E]">
                      <strong className="text-[#18221B]">Objetivo:</strong>{" "}
                      {lot.objective}
                    </p>
                    <p className="mt-1.5 text-xs text-[#5B665E]">
                      Duração: <strong>{lot.cycle_days} dias</strong> · Início:{" "}
                      {lot.planned_start_label}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#5B665E]">
                      <span>
                        Juntámos{" "}
                        <strong className="text-[#18221B]">
                          {raisedMt.toLocaleString("pt-PT")} MT
                        </strong>{" "}
                        de {targetMt.toLocaleString("pt-PT")} MT
                      </span>
                      <span className="font-semibold text-[#18221B]">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EAE5D8]">
                      <div
                        className="h-full rounded-full bg-[#2F6B3A]"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[#5B665E]">
                      Faltam{" "}
                      <strong>
                        {missingQuotas} quotas (
                        {missingMt.toLocaleString("pt-PT")} MT)
                      </strong>{" "}
                      para completar este lote.
                    </p>
                  </>
                )}

                {lot.status === "em_curso" && (
                  <>
                    <p className="mt-3 text-sm text-[#5B665E]">
                      Gastos até agora:{" "}
                      <strong className="text-[#18221B]">
                        {lot.costs_so_far_mt.toLocaleString("pt-PT")} MT
                      </strong>
                    </p>
                    <p className="mt-1 text-xs text-[#5B665E]">
                      Mortalidade: {estimatedDeaths} de {lot.chicks_count}{" "}
                      pintos ({lot.mortality_pct.toFixed(1)}%)
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#5B665E]">
                      <span>Andamento do ciclo</span>
                      <span className="font-semibold text-[#18221B]">
                        Semana {lot.current_week} de {lot.total_weeks}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EAE5D8]">
                      <div
                        className="h-full rounded-full bg-[#D18D1A]"
                        style={{ width: `${weekPct}%` }}
                      />
                    </div>
                  </>
                )}

                {lot.status === "concluido" && (
                  <>
                    <p className="mt-3 text-sm leading-relaxed text-[#5B665E]">
                      {lot.description}
                    </p>
                    {lot.result_summary &&
                      exampleReturn100 !== null &&
                      exampleProfit100 !== null && (
                        <div className="mt-3 rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[#5B665E]">
                              Lucro por 50 MT
                            </span>
                            <span
                              className={`font-heading text-sm font-bold ${
                                lot.result_summary.result_per_quota_mt >= 0
                                  ? "text-[#2F6B3A]"
                                  : "text-red-700"
                              }`}
                            >
                              {lot.result_summary.result_per_quota_mt >= 0
                                ? "+"
                                : ""}
                              {lot.result_summary.result_per_quota_mt} MT
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] text-[#5B665E]">
                            Exemplo: quem pôs <strong>100 MT</strong> recebeu{" "}
                            <strong
                              className={
                                exampleProfit100 >= 0
                                  ? "text-[#2F6B3A]"
                                  : "text-red-700"
                              }
                            >
                              {exampleReturn100} MT (
                              {exampleProfit100 >= 0 ? "+" : ""}
                              {exampleProfit100} MT)
                            </strong>
                            .
                          </p>
                        </div>
                      )}
                  </>
                )}
              </div>

              <div className="mt-5">
                {lot.status === "aberto" && (
                  <div className="flex items-center justify-between gap-3">
                    <div className="whitespace-nowrap text-sm">
                      <span className="text-[#5B665E]">Desde </span>
                      <span className="font-bold text-[#18221B]">
                        {lot.base_quota_mt} MT
                      </span>
                    </div>
                    <Link
                      href={`/lotes/${lot.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#2F6B3A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#23522C]"
                    >
                      Participar
                    </Link>
                  </div>
                )}

                {lot.status === "em_curso" && (
                  <Link
                    href={`/lotes/${lot.id}`}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#2F6B3A] bg-white text-sm font-semibold text-[#2F6B3A] transition-colors hover:bg-[#F3F8F4]"
                  >
                    Ver acompanhamento
                  </Link>
                )}

                {lot.status === "concluido" && (
                  <Link
                    href={`/lotes/${lot.id}`}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#E8DFCE] bg-white text-sm font-semibold text-[#18221B] transition-colors hover:bg-[#FBF7EF]"
                  >
                    Ver relatório completo
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <RiskBanner />
    </div>
  );
}
