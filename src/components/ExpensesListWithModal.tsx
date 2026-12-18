"use client";

import { useState } from "react";
import type { LotExpense } from "@/lib/mock-data";
import { ReceiptModal } from "./ReceiptModal";

export function ExpensesListWithModal({
  expenses,
  lotName,
}: {
  expenses: LotExpense[];
  lotName: string;
}) {
  const [selected, setSelected] = useState<LotExpense | null>(null);

  if (expenses.length === 0) {
    return (
      <p className="mt-3 text-sm text-[#5B665E]">
        Ainda sem despesas registadas neste lote.
      </p>
    );
  }

  return (
    <>
      <ul className="mt-2 divide-y divide-[#E8DFCE]">
        {expenses.map((exp) => (
          <li
            key={exp.id}
            className="flex min-h-[52px] items-center justify-between gap-3 py-2.5 text-sm"
          >
            <div>
              <p className="font-medium text-[#18221B]">{exp.description}</p>
              <p className="text-xs text-[#5B665E]">
                {exp.category} · {exp.amount_mt.toLocaleString("pt-PT")} MT ·{" "}
                {exp.expense_date}
              </p>
            </div>
            {exp.receipt_url ? (
              <button
                type="button"
                onClick={() => setSelected(exp)}
                className="min-h-[36px] shrink-0 rounded-lg px-2.5 text-xs font-semibold text-[#2F6B3A] hover:bg-[#F3F8F4]"
              >
                Ver comprovativo
              </button>
            ) : (
              <span className="shrink-0 text-xs font-medium text-[#9A6B16]">
                Em falta
              </span>
            )}
          </li>
        ))}
      </ul>

      <ReceiptModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Comprovativo — ${selected?.description ?? ""}`}
        subtitle={`${lotName} · ${selected?.category ?? ""} · ${
          selected?.amount_mt.toLocaleString("pt-PT") ?? ""
        } MT`}
        body={
          selected?.receipt_note ||
          "Comprovativo anexado pelo administrador (documento de demonstração). Quando ligado ao Supabase Storage, o ficheiro PDF/foto original abre diretamente aqui."
        }
      />
    </>
  );
}
