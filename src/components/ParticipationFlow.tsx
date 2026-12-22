"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import type { LotItem, LotTier } from "@/lib/mock-data";
import { CONTRACT_TEMPLATE_TEXT } from "@/lib/mock-data";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import { submitParticipationToFirestore } from "@/lib/firebase/firestore-service";
import { ReceiptModal } from "./ReceiptModal";

export interface PreviewParticipation {
  id: string;
  lot_id: string;
  lot_name: string;
  tier_name: string;
  quotas_count: number;
  amount_mt: number;
  method: "mpesa" | "emola";
  sender_phone: string;
  transaction_ref: string;
  status: "aguardando_confirmacao";
  created_at: string;
}

const SHORT_TIER_LABEL: Record<number, string> = {
  50: "Vacinação",
  100: "Higiene",
  200: "Ração Ini.",
  300: "Ração Cresc.",
  500: "Ração Final",
  1000: "Pintos",
};

export function ParticipationFlow({ lot }: { lot: LotItem }) {
  const [selectedTier, setSelectedTier] = useState<LotTier>(lot.tiers[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [step, setStep] = useState<
    "escolher" | "pagar" | "aguardar_pin" | "concluido"
  >("escolher");
  const [contractAccepted, setContractAccepted] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);

  const [method, setMethod] = useState<"mpesa" | "emola">("mpesa");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [chargeId, setChargeId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<
    "paid" | "pending" | "simulation" | null
  >(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const persistedRef = useRef(false);

  const totalAmount = selectedTier.amount_mt * quantity;
  const totalQuotas = selectedTier.quotas_count * quantity;
  const remainingQuotas = Math.max(0, lot.total_quotas - lot.filled_quotas);

  if (lot.status !== "aberto") {
    return (
      <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-[#18221B]">
          Participações encerradas
        </h2>
        <p className="mt-1.5 text-sm text-[#5B665E]">
          Este lote está{" "}
          <strong>
            {lot.status === "em_curso" ? "em curso" : "concluído"}
          </strong>
          .
        </p>
      </div>
    );
  }

  const persistParticipation = useCallback(
    async (
      txRef: string,
      gatewayStatus: "paid" | "pending" | "simulation",
      activeChargeId: string | null
    ): Promise<boolean> => {
      if (persistedRef.current) return true;
      persistedRef.current = true;

      const record: PreviewParticipation = {
        id: `part-${Date.now()}`,
        lot_id: lot.id,
        lot_name: lot.name,
        tier_name: selectedTier.name,
        quotas_count: totalQuotas,
        amount_mt: totalAmount,
        method,
        sender_phone: phone.trim(),
        transaction_ref: txRef,
        status: "aguardando_confirmacao",
        created_at: new Date().toLocaleDateString("pt-PT"),
      };

      try {
        let savedInCloud = false;
        if (isFirebaseConfigured()) {
          const auth = getFirebaseAuth();
          if (!auth?.currentUser) {
            persistedRef.current = false;
            setError(
              "Inicia sessão na tua conta antes de confirmar o pagamento."
            );
            return false;
          }
          await submitParticipationToFirestore({
            userId: auth.currentUser.uid,
            lotId: lot.id,
            lotName: lot.name,
            tierName: selectedTier.name,
            quotasCount: totalQuotas,
            amountMt: totalAmount,
            method,
            senderPhone: phone.trim(),
            transactionRef: txRef,
            contractTextSnapshot: CONTRACT_TEMPLATE_TEXT,
            chargeId: activeChargeId,
            gatewayStatus,
          });
          savedInCloud = true;
        }

        if (!savedInCloud) {
          try {
            const existingRaw = localStorage.getItem(
              "avicola_preview_participations"
            );
            const existing: PreviewParticipation[] = existingRaw
              ? JSON.parse(existingRaw)
              : [];
            localStorage.setItem(
              "avicola_preview_participations",
              JSON.stringify([record, ...existing])
            );
          } catch {
            // Ignora
          }
        }

        setSubmittedRef(txRef);
        setPaymentStatus(gatewayStatus);
        setStep("concluido");
        return true;
      } catch {
        persistedRef.current = false;
        setError("Pagamento processado, mas falhou ao gravar o registo local.");
        return false;
      }
    },
    [lot.id, lot.name, method, phone, selectedTier.name, totalAmount, totalQuotas]
  );

  const verifyChargeStatus = useCallback(
    async (targetChargeId: string) => {
      if (!targetChargeId) return;
      setCheckingStatus(true);
      try {
        const res = await fetch(
          `/api/payments/status?id=${encodeURIComponent(targetChargeId)}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) return;

        if (data.status === "paid") {
          const finalRef = String(data.transactionRef || targetChargeId);
          await persistParticipation(finalRef, "paid", targetChargeId);
        } else if (data.status === "failed") {
          setChargeId(null);
          setError(
            data.failedReason ||
              "O pagamento foi recusado ou cancelado na carteira. Tenta novamente."
          );
          setStep("pagar");
        }
      } catch {
        // Silencioso durante polling automático; utilizador pode tentar de novo
      } finally {
        setCheckingStatus(false);
      }
    },
    [persistParticipation]
  );

  useEffect(() => {
    if (step !== "aguardar_pin" || !chargeId) return;
    let attempts = 0;
    const maxAttempts = 60;
    const timer = setInterval(() => {
      attempts += 1;
      if (attempts > maxAttempts) {
        clearInterval(timer);
        return;
      }
      void verifyChargeStatus(chargeId);
    }, 5000);

    return () => clearInterval(timer);
  }, [chargeId, step, verifyChargeStatus]);

  async function handleExecuteAutomaticPayment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    persistedRef.current = false;

    if (isFirebaseConfigured() && !getFirebaseAuth()?.currentUser) {
      setError("Inicia sessão na tua conta antes de efetuar o pagamento.");
      return;
    }

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 9) {
      setError("Insere um número válido (ex.: 84 123 4567 ou 86 123 4567).");
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lotId: lot.id,
          lotName: lot.name,
          method,
          phone: phone.trim(),
          amountMt: totalAmount,
          quotasCount: totalQuotas,
          idempotencyKey,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Não foi possível iniciar o pagamento.");
        return;
      }

      const txRef = String(data.transactionRef || `AUTO-${Date.now()}`);
      const activeChargeId = data.chargeId ? String(data.chargeId) : null;

      if (data.mode === "simulation") {
        await persistParticipation(txRef, "simulation", null);
        return;
      }

      if (data.status === "paid") {
        await persistParticipation(txRef, "paid", activeChargeId);
        return;
      }

      setChargeId(activeChargeId);
      setSubmittedRef(txRef);
      setPaymentStatus("pending");
      setStep("aguardar_pin");
    } catch {
      setError("Erro de ligação ao servidor de pagamentos. Tenta novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      id="participar"
      className="rounded-2xl border border-[#E8DFCE] bg-white p-5 shadow-[0_1px_3px_rgba(24,34,27,0.04)]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-[#18221B]">
          Participar e Pagar
        </h2>
        <span className="rounded-full bg-[#DCF0DF] px-2.5 py-1 text-xs font-semibold text-[#2F6B3A]">
          {remainingQuotas} livres
        </span>
      </div>

      {/* PASSO 1: Escolher pacote */}
      {step === "escolher" && (
        <div className="mt-4 space-y-3.5">
          <div className="grid grid-cols-3 gap-2">
            {lot.tiers.map((tier) => {
              const active = tier.id === selectedTier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors ${
                    active
                      ? "border-[#2F6B3A] bg-[#DCF0DF]/60 text-[#2F6B3A]"
                      : "border-[#E8DFCE] bg-[#FBF7EF] text-[#18221B] hover:border-[#2F6B3A]/40"
                  }`}
                >
                  <span className="font-heading text-sm font-bold">
                    {tier.amount_mt} MT
                  </span>
                  <span className="text-[10px] text-[#5B665E]">
                    {SHORT_TIER_LABEL[tier.amount_mt] ||
                      `${tier.quotas_count}q`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 py-2">
            <div className="text-xs">
              <span className="text-[#5B665E]">Total: </span>
              <strong className="font-heading text-sm text-[#2F6B3A]">
                {totalAmount.toLocaleString("pt-PT")} MT
              </strong>
              <span className="text-[#5B665E]"> ({totalQuotas} quotas)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DFCE] bg-white font-bold"
              >
                -
              </button>
              <span className="w-6 text-center font-heading text-sm font-bold">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DFCE] bg-white font-bold"
              >
                +
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E8DFCE] bg-white p-3">
            <input
              type="checkbox"
              checked={contractAccepted}
              onChange={(e) => setContractAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#2F6B3A]"
            />
            <span className="text-[11px] leading-snug text-[#5B665E]">
              Aceito o{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowContractModal(true);
                }}
                className="font-semibold text-[#2F6B3A] underline"
              >
                contrato
              </button>{" "}
              e sei que <strong>o retorno não é garantido</strong> (depende da
              venda real).
            </span>
          </label>

          <button
            type="button"
            disabled={!contractAccepted}
            onClick={() => setStep("pagar")}
            className="min-h-[48px] w-full rounded-xl bg-[#2F6B3A] text-sm font-semibold text-white transition-colors hover:bg-[#23522C] disabled:opacity-50"
          >
            Pagar {totalAmount.toLocaleString("pt-PT")} MT
          </button>
        </div>
      )}

      {/* PASSO 2: Pagamento Automático via Carteira (Push PIN no telemóvel) */}
      {step === "pagar" && (
        <form
          onSubmit={handleExecuteAutomaticPayment}
          className="mt-4 space-y-3.5"
        >
          <div className="flex items-center justify-between rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3.5 py-2.5 text-xs">
            <span className="text-[#5B665E]">Valor a confirmar no telemóvel</span>
            <strong className="font-heading text-base text-[#2F6B3A]">
              {totalAmount.toLocaleString("pt-PT")} MT
            </strong>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-[#18221B]">
              1. Escolhe a tua carteira
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    key: "mpesa",
                    label: "M-Pesa",
                    logo: "/images/wallets/mpesa.png",
                  },
                  {
                    key: "emola",
                    label: "e-Mola",
                    logo: "/images/wallets/emola.png",
                  },
                ] as const
              ).map((op) => (
                <button
                  key={op.key}
                  type="button"
                  onClick={() => setMethod(op.key)}
                  className={`flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                    method === op.key
                      ? "border-[#2F6B3A] bg-[#DCF0DF] text-[#2F6B3A]"
                      : "border-[#E8DFCE] bg-white text-[#5B665E]"
                  }`}
                >
                  <img
                    src={op.logo}
                    alt={op.label}
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                  <span>{op.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#18221B]">
              2. O teu número {method === "mpesa" ? "M-Pesa" : "e-Mola"}
            </label>
            <input
              type="tel"
              required
              placeholder={
                method === "mpesa" ? "Ex.: 84 123 4567" : "Ex.: 86 123 4567"
              }
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 text-sm focus:border-[#2F6B3A] focus:outline-none"
            />
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-[#FBF7EF] p-3 text-[11px] leading-snug text-[#5B665E]">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6B3A]" />
            <span>
              Ao clicar em <strong>Executar pagamento</strong>, vais receber uma
              notificação no teu telemóvel para digitares o teu PIN e confirmar.
            </span>
          </p>

          {error && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep("escolher")}
              className="min-h-[48px] w-1/3 rounded-xl border border-[#E8DFCE] bg-white text-sm font-semibold text-[#18221B]"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] flex-1 rounded-xl bg-[#2F6B3A] text-sm font-semibold text-white hover:bg-[#23522C] disabled:opacity-60"
            >
              {submitting ? "A enviar pedido..." : "Executar pagamento"}
            </button>
          </div>
        </form>
      )}

      {/* PASSO 3A: Aguardar confirmação do PIN no telemóvel */}
      {step === "aguardar_pin" && (
        <div className="mt-4 space-y-3 rounded-xl border border-[#2F6B3A]/25 bg-[#F3F8F4] p-4">
          <div className="flex items-start gap-2.5">
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#2F6B3A]" />
            <div>
              <p className="text-sm font-bold text-[#18221B]">
                Confirma o PIN no teu telemóvel!
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5B665E]">
                Enviámos o pedido Push de <strong>{totalAmount} MT</strong> via{" "}
                <strong>{method === "mpesa" ? "M-Pesa" : "e-Mola"}</strong> para{" "}
                <strong>{phone}</strong> (Ref.{" "}
                <strong>{submittedRef}</strong>). Digita o teu PIN — verificamos
                automaticamente a cada 5 segundos.
              </p>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={checkingStatus || !chargeId}
            onClick={() => chargeId && void verifyChargeStatus(chargeId)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2F6B3A] px-3 text-xs font-semibold text-white hover:bg-[#23522C] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checkingStatus ? "animate-spin" : ""}`}
            />
            {checkingStatus
              ? "A verificar pagamento..."
              : "Já digitei o PIN — Verificar agora"}
          </button>

          <button
            type="button"
            onClick={() =>
              void persistParticipation(
                submittedRef || chargeId || `AUTO-${Date.now()}`,
                "pending",
                chargeId
              )
            }
            className="min-h-[40px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3 text-[11px] font-medium text-[#5B665E] hover:border-[#2F6B3A]/40"
          >
            Registar como pendente e acompanhar em &ldquo;Minha conta&rdquo;
          </button>
        </div>
      )}

      {/* PASSO 3B: Participação registada / confirmada */}
      {step === "concluido" && (
        <div className="mt-4 space-y-3 rounded-xl border border-[#2F6B3A]/25 bg-[#F3F8F4] p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2F6B3A]" />
            <div>
              <p className="text-sm font-bold text-[#18221B]">
                {paymentStatus === "paid"
                  ? "Pagamento confirmado na carteira!"
                  : paymentStatus === "simulation"
                  ? "Participação simulada registada!"
                  : "Pedido registado — confirma no telemóvel!"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5B665E]">
                {paymentStatus === "paid" ? (
                  <>
                    Recebemos a confirmação automática de{" "}
                    <strong>{totalAmount} MT</strong> via{" "}
                    <strong>{method === "mpesa" ? "M-Pesa" : "e-Mola"}</strong>{" "}
                    (Ref. <strong>{submittedRef}</strong>).
                  </>
                ) : (
                  <>
                    Enviámos o pedido de <strong>{totalAmount} MT</strong> para o
                    número <strong>{phone}</strong> (Ref.{" "}
                    <strong>{submittedRef}</strong>). Digita o teu PIN para
                    concluir.
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#2F6B3A]">
            <ShieldCheck className="h-4 w-4" />
            <span>Podes acompanhar o estado em &ldquo;Minha conta&rdquo;.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep("escolher");
              setPhone("");
              setChargeId(null);
              setPaymentStatus(null);
              setError(null);
              persistedRef.current = false;
            }}
            className="min-h-[44px] w-full rounded-xl border border-[#2F6B3A] bg-white text-xs font-semibold text-[#2F6B3A]"
          >
            Nova participação
          </button>
        </div>
      )}

      <ReceiptModal
        open={showContractModal}
        onClose={() => setShowContractModal(false)}
        title="Contrato de Participação"
        subtitle={`${lot.name} · Versão v1.0`}
        body={CONTRACT_TEMPLATE_TEXT}
      />
    </div>
  );
}
