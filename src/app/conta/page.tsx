"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  ArrowDownToLine,
  CheckCircle2,
  MessageSquare,
  Wallet,
} from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { ReceiptModal } from "@/components/ReceiptModal";
import { RiskBanner } from "@/components/RiskBanner";
import type { PreviewParticipation } from "@/components/ParticipationFlow";
import { CONTRACT_TEMPLATE_TEXT } from "@/lib/mock-data";
import { normalizeMozPhone } from "@/lib/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import {
  fetchUserPayouts,
  fetchUserParticipations,
  fetchUserProfile,
  fetchUserSupportMessages,
  submitSupportMessage,
  updateUserPayoutSettings,
  type FirestoreParticipation,
  type InvestorPayoutItem,
  type SupportMessageRecord,
} from "@/lib/firebase/firestore-service";

interface AccountParticipation {
  id: string;
  lot_id: string;
  lot_name: string;
  tier_name: string;
  quotas_count: number;
  amount_mt: number;
  method: "mpesa" | "emola";
  sender_phone: string;
  transaction_ref: string;
  status: "aguardando_confirmacao" | "confirmada" | "rejeitada";
  created_at: string;
}

export default function AccountPage() {
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string>("");
  const [items, setItems] = useState<AccountParticipation[]>([]);
  const [payouts, setPayouts] = useState<InvestorPayoutItem[]>([]);

  // Conta de recebimento M-Pesa / e-Mola
  const [payoutMethod, setPayoutMethod] = useState<"mpesa" | "emola">("mpesa");
  const [payoutPhone, setPayoutPhone] = useState<string>("");
  const [autoPayout, setAutoPayout] = useState<boolean>(true);
  const [editingPayout, setEditingPayout] = useState<boolean>(false);
  const [savingPayout, setSavingPayout] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Suporte (Sugestões e Reclamações)
  const [supportMessages, setSupportMessages] = useState<
    SupportMessageRecord[]
  >([]);
  const [supportType, setSupportType] = useState<
    "sugestao" | "reclamacao" | "duvida"
  >("sugestao");
  const [supportText, setSupportText] = useState("");
  const [sendingSupport, setSendingSupport] = useState(false);

  const [modalDoc, setModalDoc] = useState<{
    title: string;
    subtitle: string;
    body: string;
  } | null>(null);

  useEffect(() => {
    const firebaseReady = isFirebaseConfigured();
    if (firebaseReady) {
      try {
        localStorage.removeItem("avicola_support_messages");
        localStorage.removeItem("avicola_preview_participations");
        localStorage.removeItem("avicola_payout_method");
        localStorage.removeItem("avicola_payout_phone");
      } catch {
        // Ignora erro de localStorage
      }
    } else {
      try {
        const raw = localStorage.getItem("avicola_preview_participations");
        if (raw) {
          const parsed = JSON.parse(raw) as PreviewParticipation[];
          const localItems = parsed.map((p) => ({
            ...p,
            status: p.status || "aguardando_confirmacao",
          }));
          setItems(localItems);
          if (localItems[0]?.sender_phone) {
            setPayoutPhone(localItems[0].sender_phone);
          }
        }
        const savedMethod = localStorage.getItem("avicola_payout_method");
        if (savedMethod === "mpesa" || savedMethod === "emola") {
          setPayoutMethod(savedMethod);
        }
        const savedPhone = localStorage.getItem("avicola_payout_phone");
        if (savedPhone) setPayoutPhone(savedPhone);
        const savedSupport = localStorage.getItem("avicola_support_messages");
        if (savedSupport) setSupportMessages(JSON.parse(savedSupport));
      } catch {
        // Ignora erro de localStorage
      }
    }

    const auth = getFirebaseAuth();
    if (!auth) return;

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setDisplayName("");
        setItems([]);
        setPayouts([]);
        setSupportMessages([]);
        setPayoutMethod("mpesa");
        setPayoutPhone("");
        return;
      }

      const fallbackName =
        currentUser.displayName || currentUser.email || "Investidor";
      setDisplayName(fallbackName);

      const [profile, remoteParts, remotePayouts, remoteSupport] =
        await Promise.all([
          fetchUserProfile(currentUser.uid),
          fetchUserParticipations(currentUser.uid),
          fetchUserPayouts(currentUser.uid),
          fetchUserSupportMessages(currentUser.uid),
        ]);

      if (profile) {
        if (profile.full_name) setDisplayName(profile.full_name);
        setPayoutMethod(profile.preferred_payout_method);
        setPayoutPhone(profile.preferred_payout_phone || "");
        setAutoPayout(profile.auto_payout_on_close);
      } else {
        setPayoutMethod("mpesa");
        setPayoutPhone("");
      }

      const mapped: AccountParticipation[] = remoteParts.map(
        (r: FirestoreParticipation) => ({
          id: r.id,
          lot_id: r.lot_id,
          lot_name: r.lot_name,
          tier_name: r.tier_name,
          quotas_count: r.quotas_count,
          amount_mt: r.amount_mt,
          method: r.method,
          sender_phone: r.sender_phone,
          transaction_ref: r.transaction_ref,
          status: r.status,
          created_at: r.created_at_label,
        })
      );
      setItems(mapped);
      setPayouts(remotePayouts);
      setSupportMessages(remoteSupport);
    });

    return () => unsub();
  }, []);

  // Cálculos 100% reais (zero placeholders com colchetes)
  const confirmedTotalMt = items
    .filter((i) => i.status === "confirmada")
    .reduce((sum, i) => sum + i.amount_mt, 0);

  const pendingTotalMt = items
    .filter((i) => i.status === "aguardando_confirmacao")
    .reduce((sum, i) => sum + i.amount_mt, 0);

  const receivedTotalMt = payouts
    .filter((p) => p.status === "enviado")
    .reduce((sum, p) => sum + p.amount_mt, 0);

  const availableToWithdrawMt = payouts
    .filter((p) => p.status === "pendente")
    .reduce((sum, p) => sum + p.amount_mt, 0);

  const activeLotsCount = new Set(
    items.filter((i) => i.status !== "rejeitada").map((i) => i.lot_id)
  ).size;

  async function handleSavePayoutSettings(e: React.FormEvent) {
    e.preventDefault();
    const normalized = payoutPhone.trim()
      ? normalizeMozPhone(payoutPhone)
      : "";
    if (normalized.length < 9) {
      setStatusMessage("Insere um número M-Pesa ou e-Mola válido.");
      return;
    }

    if (isFirebaseConfigured() && !user) {
      setStatusMessage("Inicia sessão primeiro para guardar a conta de recebimento.");
      return;
    }

    setSavingPayout(true);
    setStatusMessage(null);
    try {
      if (user) {
        await updateUserPayoutSettings({
          userId: user.uid,
          fullName: displayName || undefined,
          method: payoutMethod,
          phone: normalized,
          autoPayoutOnClose: autoPayout,
        });
      } else {
        localStorage.setItem("avicola_payout_method", payoutMethod);
        localStorage.setItem("avicola_payout_phone", normalized);
      }
      setPayoutPhone(normalized);
      setEditingPayout(false);
      setStatusMessage(
        "Conta de recebimento atualizada para " +
          `${payoutMethod === "mpesa" ? "M-Pesa" : "e-Mola"} (${normalized}).`
      );
    } catch {
      setStatusMessage("Não foi possível guardar agora. Tenta novamente.");
    } finally {
      setSavingPayout(false);
    }
  }

  async function handleSendSupport(e: React.FormEvent) {
    e.preventDefault();
    const clean = supportText.trim();
    if (clean.length < 5) {
      setStatusMessage("Escreve uma mensagem um pouco mais detalhada.");
      return;
    }

    if (isFirebaseConfigured() && !user) {
      setStatusMessage("Inicia sessão primeiro para enviar uma mensagem ao suporte.");
      return;
    }

    setSendingSupport(true);
    setStatusMessage(null);
    const record: SupportMessageRecord = {
      id: `sup-${Date.now()}`,
      user_id: user?.uid || "local",
      user_name: displayName || user?.email || "Investidor",
      user_contact: user?.email || payoutPhone || "Sem contacto",
      type: supportType,
      message: clean,
      status: "aberta",
      created_at_label: new Date().toLocaleDateString("pt-PT"),
    };

    try {
      if (user) {
        const remoteId = await submitSupportMessage({
          userId: user.uid,
          userName: record.user_name,
          userContact: record.user_contact,
          type: supportType,
          message: clean,
        });
        if (remoteId) record.id = remoteId;
      } else {
        const nextLocal = [record, ...supportMessages];
        localStorage.setItem("avicola_support_messages", JSON.stringify(nextLocal));
      }
      setSupportMessages((prev) => [record, ...prev]);
      setSupportText("");
      setStatusMessage("Mensagem enviada para o suporte! Vais receber a resposta aqui.");
    } catch {
      setStatusMessage("Não foi possível enviar para o servidor agora. Tenta novamente.");
    } finally {
      setSendingSupport(false);
    }
  }

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
        {/* Cabeçalho pessoal */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#18221B]">
              Minha conta
            </h1>
            <p className="mt-0.5 text-xs text-[#5B665E]">
              {user ? (
                <>
                  Olá,{" "}
                  <strong className="text-[#18221B]">
                    {displayName || user.email}
                  </strong>
                </>
              ) : (
                "Entra na tua conta para sincronizar os teus lotes e saldo."
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="#suporte"
              aria-label="Suporte e sugestões"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2F6B3A]/30 bg-[#DCF0DF]/60 px-3.5 text-xs font-semibold text-[#2F6B3A] hover:bg-[#DCF0DF]"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Suporte</span>
            </a>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  const auth = getFirebaseAuth();
                  if (auth) signOut(auth);
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E8DFCE] bg-white px-4 text-sm font-semibold text-[#5B665E] hover:text-[#18221B]"
              >
                Sair
              </button>
            ) : (
              <Link
                href="/entrar"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-[#2F6B3A] px-5 text-sm font-semibold text-white"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>

        {statusMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#2F6B3A]/25 bg-[#DCF0DF] px-4 py-3 text-xs font-medium text-[#18221B]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F6B3A]" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Card Verde Principal com Saldo Real (2x2) */}
        <section className="mt-5 grid grid-cols-2 gap-4 rounded-2xl bg-[#2F6B3A] p-5 text-white sm:grid-cols-4">
          <div>
            <p className="text-xs text-white/80">Total aplicado</p>
            <p className="mt-1 font-heading text-2xl font-bold">
              {confirmedTotalMt.toLocaleString("pt-PT")} MT
            </p>
          </div>
          <div>
            <p className="text-xs text-white/80">Em confirmação</p>
            <p className="mt-1 font-heading text-2xl font-bold">
              {pendingTotalMt.toLocaleString("pt-PT")} MT
            </p>
          </div>
          <div>
            <p className="text-xs text-white/80">Já recebido</p>
            <p className="mt-1 font-heading text-2xl font-bold">
              {receivedTotalMt.toLocaleString("pt-PT")} MT
            </p>
          </div>
          <div>
            <p className="text-xs text-white/80">Lotes ativos</p>
            <p className="mt-1 font-heading text-2xl font-bold">
              {activeLotsCount}
            </p>
          </div>
        </section>

        {/* Conta de Recebimento + Levantamento Automático */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#2F6B3A]" />
                <h2 className="text-sm font-bold text-[#18221B]">
                  Conta de recebimento
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPayout((prev) => !prev)}
                className="min-h-[36px] px-2 text-xs font-semibold text-[#2F6B3A] hover:underline"
              >
                {editingPayout ? "Cancelar" : "Alterar"}
              </button>
            </div>

            {!editingPayout ? (
              <div className="mt-2.5 text-sm">
                <p className="font-semibold text-[#18221B]">
                  {payoutMethod === "mpesa" ? "M-Pesa" : "e-Mola"} ·{" "}
                  {payoutPhone || "Número ainda não definido"}
                </p>
                <p className="mt-1 text-xs text-[#5B665E]">
                  {autoPayout
                    ? "Recebimento automático ativo ao fechar o lote."
                    : "Levantamento manual mediante pedido."}
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSavePayoutSettings}
                className="mt-3 space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: "mpesa", label: "M-Pesa" },
                      { key: "emola", label: "e-Mola" },
                    ] as const
                  ).map((op) => (
                    <button
                      key={op.key}
                      type="button"
                      onClick={() => setPayoutMethod(op.key)}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                        payoutMethod === op.key
                          ? "border-[#2F6B3A] bg-[#DCF0DF] text-[#2F6B3A]"
                          : "border-[#E8DFCE] bg-[#FBF7EF] text-[#5B665E]"
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
                <input
                  type="tel"
                  required
                  placeholder="Ex.: 84 123 4567"
                  value={payoutPhone}
                  onChange={(e) => setPayoutPhone(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-sm focus:border-[#2F6B3A] focus:outline-none"
                />
                <label className="flex items-center gap-2 text-xs text-[#5B665E]">
                  <input
                    type="checkbox"
                    checked={autoPayout}
                    onChange={(e) => setAutoPayout(e.target.checked)}
                    className="h-4 w-4 accent-[#2F6B3A]"
                  />
                  <span>Receber automaticamente ao fechar cada lote</span>
                </label>
                <button
                  type="submit"
                  disabled={savingPayout}
                  className="min-h-[44px] w-full rounded-xl bg-[#2F6B3A] text-xs font-semibold text-white disabled:opacity-60"
                >
                  {savingPayout ? "A guardar..." : "Guardar número"}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="h-4 w-4 text-[#2F6B3A]" />
                <h2 className="text-sm font-bold text-[#18221B]">
                  Levantamento e devoluções
                </h2>
              </div>
              <span className="font-heading text-sm font-bold text-[#2F6B3A]">
                {availableToWithdrawMt.toLocaleString("pt-PT")} MT disponível
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#5B665E]">
              Quando um lote fecha, o valor calculado é enviado para o teu{" "}
              <strong>{payoutMethod === "mpesa" ? "M-Pesa" : "e-Mola"}</strong>{" "}
              (ou podes acompanhar aqui o estado de cada transferência).
            </p>

            {payouts.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-[#E8DFCE] pt-2.5 text-xs">
                {payouts.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-[#18221B]">
                      {p.lot_name} · {p.amount_mt.toLocaleString("pt-PT")} MT
                    </span>
                    <span
                      className={`font-semibold ${
                        p.status === "enviado"
                          ? "text-[#2F6B3A]"
                          : "text-[#9A6B16]"
                      }`}
                    >
                      {p.status === "enviado" ? "Enviado" : "Agendado"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Os meus lotes + Recibos e contratos */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section>
            <h2 className="text-lg font-bold text-[#18221B]">Os meus lotes</h2>

            {items.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-[#E8DFCE] bg-white p-5">
                <p className="text-sm font-semibold text-[#18221B]">
                  Ainda não tens participações
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5B665E]">
                  Quando participares num lote a partir de 50 MT, ele aparece
                  aqui com o estado em tempo real.
                </p>
                <Link
                  href="/#lotes"
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#2F6B3A] px-5 text-xs font-semibold text-white"
                >
                  Ver lotes abertos
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {items.map((item) => {
                  const isConfirmed = item.status === "confirmada";
                  async function handleSendSupport(e: React.FormEvent) {
    e.preventDefault();
    const clean = supportText.trim();
    if (clean.length < 5) {
      setStatusMessage("Escreve uma mensagem um pouco mais detalhada.");
      return;
    }

    if (isFirebaseConfigured() && !user) {
      setStatusMessage("Inicia sessão primeiro para enviar uma mensagem ao suporte.");
      return;
    }

    setSendingSupport(true);
    setStatusMessage(null);
    const record: SupportMessageRecord = {
      id: `sup-${Date.now()}`,
      user_id: user?.uid || "local",
      user_name: displayName || user?.email || "Investidor",
      user_contact: user?.email || payoutPhone || "Sem contacto",
      type: supportType,
      message: clean,
      status: "aberta",
      created_at_label: new Date().toLocaleDateString("pt-PT"),
    };

    try {
      if (user) {
        const remoteId = await submitSupportMessage({
          userId: user.uid,
          userName: record.user_name,
          userContact: record.user_contact,
          type: supportType,
          message: clean,
        });
        if (remoteId) record.id = remoteId;
      } else {
        const nextLocal = [record, ...supportMessages];
        localStorage.setItem("avicola_support_messages", JSON.stringify(nextLocal));
      }
      setSupportMessages((prev) => [record, ...prev]);
      setSupportText("");
      setStatusMessage("Mensagem enviada para o suporte! Vais receber a resposta aqui.");
    } catch {
      setStatusMessage("Não foi possível enviar para o servidor agora. Tenta novamente.");
    } finally {
      setSendingSupport(false);
    }
  }

  return (
                    <Link
                      key={item.id}
                      href={`/lotes/${item.lot_id}`}
                      className="block rounded-2xl border border-[#E8DFCE] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#18221B]">
                            {item.lot_name} · {item.tier_name}
                          </p>
                          <p className="mt-0.5 text-sm text-[#5B665E]">
                            {item.quotas_count}{" "}
                            {item.quotas_count === 1 ? "quota" : "quotas"} ·{" "}
                            {item.amount_mt.toLocaleString("pt-PT")} MT
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                            isConfirmed
                              ? "bg-[#DCF0DF] text-[#2F6B3A]"
                              : "bg-[#F5E6B8] text-[#7A5908]"
                          }`}
                        >
                          {isConfirmed ? "Confirmado" : "Em confirmação"}
                        </span>
                      </div>

                      {/* Barra simples de estado em 4 passos */}
                      <div className="mt-3 grid grid-cols-4 gap-1.5">
                        <div className="h-1.5 rounded-full bg-[#2F6B3A]" />
                        <div
                          className={`h-1.5 rounded-full ${
                            isConfirmed ? "bg-[#2F6B3A]" : "bg-[#D18D1A]"
                          }`}
                        />
                        <div
                          className={`h-1.5 rounded-full ${
                            isConfirmed ? "bg-[#DCF0DF]" : "bg-[#EAE5D8]"
                          }`}
                        />
                        <div className="h-1.5 rounded-full bg-[#EAE5D8]" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-lg font-bold text-[#18221B]">
              Recibos e contratos
            </h2>
            <div className="mt-3 divide-y divide-[#E8DFCE] rounded-2xl border border-[#E8DFCE] bg-white px-4">
              {items.length === 0 ? (
                <div className="py-5 text-xs text-[#5B665E]">
                  Os teus recibos M-Pesa/e-Mola e contratos aceites ficam
                  guardados aqui após a primeira participação.
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`doc-${item.id}`}
                    className="flex min-h-[56px] items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <span className="block font-medium text-[#18221B]">
                        {item.lot_name} · {item.method.toUpperCase()}
                      </span>
                      <span className="text-xs text-[#5B665E]">
                        Ref: {item.transaction_ref} · {item.created_at}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setModalDoc({
                          title: `Recibo — ${item.lot_name}`,
                          subtitle: `${item.amount_mt} MT · ${item.method.toUpperCase()}`,
                          body: `Comprovativo de participação\n\nLote: ${item.lot_name}\nPacote: ${item.tier_name} (${item.quotas_count} quotas)\nValor: ${item.amount_mt} MT\nOperadora: ${item.method.toUpperCase()}\nTelefone remetente: ${item.sender_phone}\nReferência SMS: ${item.transaction_ref}\nEstado: ${
                            item.status === "confirmada"
                              ? "Confirmado pelo administrador"
                              : "A aguardar confirmação manual"
                          }.`,
                        })
                      }
                      className="min-h-[36px] shrink-0 text-xs font-semibold text-[#2F6B3A] hover:underline"
                    >
                      Ver recibo
                    </button>
                  </div>
                ))
              )}

              <div className="flex min-h-[52px] items-center justify-between py-2 text-sm">
                <span className="text-[#18221B]">
                  Contrato de participação (v1.0)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setModalDoc({
                      title: "Contrato de Participação",
                      subtitle: "Versão v1.0",
                      body: CONTRACT_TEMPLATE_TEXT,
                    })
                  }
                  className="min-h-[36px] text-xs font-semibold text-[#2F6B3A] hover:underline"
                >
                  Ver
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Secção de Suporte (Sugestões, Reclamações e Dúvidas) */}
        <section
          id="suporte"
          className="mt-6 scroll-mt-20 rounded-2xl border border-[#E8DFCE] bg-white p-5"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#2F6B3A]" />
            <h2 className="text-lg font-bold text-[#18221B]">
              Suporte, Sugestões e Reclamações
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#5B665E]">
            Envia uma dúvida, sugestão ou reclamação direto para o administrador.
            A resposta aparece aqui mesmo.
          </p>

          <form onSubmit={handleSendSupport} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: "sugestao", label: "Sugestão" },
                  { key: "reclamacao", label: "Reclamação" },
                  { key: "duvida", label: "Dúvida" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSupportType(t.key)}
                  className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                    supportType === t.key
                      ? "border-[#2F6B3A] bg-[#DCF0DF] text-[#2F6B3A]"
                      : "border-[#E8DFCE] bg-[#FBF7EF] text-[#5B665E]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              required
              placeholder="Escreve aqui a tua mensagem..."
              value={supportText}
              onChange={(e) => setSupportText(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3 text-sm focus:border-[#2F6B3A] focus:outline-none"
            />

            <button
              type="submit"
              disabled={sendingSupport}
              className="min-h-[44px] rounded-xl bg-[#2F6B3A] px-5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {sendingSupport ? "A enviar..." : "Enviar ao suporte"}
            </button>
          </form>

          {supportMessages.length > 0 && (
            <div className="mt-5 space-y-2.5 border-t border-[#E8DFCE] pt-4">
              <p className="text-xs font-bold text-[#18221B]">
                As tuas mensagens
              </p>
              {supportMessages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold capitalize text-[#18221B]">
                      {m.type} · {m.created_at_label}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        m.status === "respondida"
                          ? "bg-[#DCF0DF] text-[#2F6B3A]"
                          : "bg-[#F5E6B8] text-[#7A5908]"
                      }`}
                    >
                      {m.status === "respondida" ? "Respondida" : "Aberta"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#18221B]">{m.message}</p>
                  {m.admin_reply && (
                    <div className="mt-2 rounded-lg border border-[#2F6B3A]/20 bg-white p-2.5 text-[#18221B]">
                      <strong className="text-[#2F6B3A]">
                        Resposta do suporte:
                      </strong>{" "}
                      {m.admin_reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <RiskBanner />
      </main>

      <ReceiptModal
        open={Boolean(modalDoc)}
        onClose={() => setModalDoc(null)}
        title={modalDoc?.title ?? ""}
        subtitle={modalDoc?.subtitle}
        body={modalDoc?.body ?? ""}
      />

      <AppFooter />
      <BottomNav />
    </div>
  );
}
