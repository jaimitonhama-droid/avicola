"use client";

import { X } from "lucide-react";

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  body: string;
}

export function ReceiptModal({
  open,
  onClose,
  title,
  subtitle,
  body,
}: ReceiptModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
    >
      <div className="w-full max-w-lg rounded-t-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-5 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-heading text-lg font-bold text-[#18221B]">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#5B665E]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DFCE] bg-white text-[#18221B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-line rounded-xl border border-[#E8DFCE] bg-white p-4 text-xs leading-relaxed text-[#18221B]">
          {body}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[44px] w-full rounded-xl bg-[#2F6B3A] text-sm font-semibold text-white"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}
