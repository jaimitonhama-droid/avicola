"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQ_ITEMS } from "@/lib/institutional-data";

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="mt-8 rounded-2xl border border-[#E8DFCE] bg-white p-6">
      <h2 className="text-xl font-bold text-[#18221B]">
        Perguntas frequentes
      </h2>
      <p className="mt-1 text-xs text-[#5B665E]">
        Respostas diretas antes de participares no teu primeiro lote.
      </p>

      <div className="mt-4 divide-y divide-[#E8DFCE]">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="py-1">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2 text-left text-sm font-semibold text-[#18221B]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#5B665E] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <p className="pb-3 text-xs leading-relaxed text-[#5B665E]">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
