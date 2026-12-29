"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { AlertTriangle, CheckCircle2, Database, Lock, Plus, X } from "lucide-react";
import { AuthPasswordField } from "@/components/AuthPasswordField";
import { BrandLogo } from "@/components/BrandLogo";
import {
  DEFAULT_TIERS,
  MOCK_LOTS,
  type LotItem,
  type LotPhase,
} from "@/lib/mock-data";
import type { PreviewParticipation } from "@/components/ParticipationFlow";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import {
  closeLotInFirestore,
  confirmParticipationInFirestore,
  deleteSupportMessageInFirestore,
  fetchAllContractsForAdmin,
  fetchAllParticipationsForAdmin,
  fetchAllPayoutsForAdmin,
  fetchAllSupportMessagesForAdmin,
  fetchAllUsersForAdmin,
  fetchLotsWithFallback,
  fetchPlatformConfig,
  fetchRecentAuditLogs,
  fetchUserProfile,
  logAdminAudit,
  markPayoutSentInFirestore,
  replySupportMessageInFirestore,
  saveLotToFirestore,
  savePlatformConfig,
  seedLotsToFirestore,
  type AdminContractRecord,
  type AdminUserRecord,
  type FirestoreParticipation,
  type InvestorPayoutItem,
  type PlatformConfig,
  type SupportMessageRecord,
} from "@/lib/firebase/firestore-service";
import { uploadFileToStorage } from "@/lib/firebase/storage-service";

type AdminTab =
  | "resumo"
  | "lotes"
  | "investidores"
  | "despesas"
  | "pagamentos"
  | "contratos"
  | "suporte"
  | "config";

interface AuditEntry {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
}

export function AdminClient() {
  const [authStatus, setAuthStatus] = useState<
    "checking" | "unauthenticated" | "forbidden" | "authorized"
  >("checking");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [adminLoginEmail, setAdminLoginEmail] = useState("");
  const [adminLoginPassword, setAdminLoginPassword] = useState("");
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminLoggingIn, setAdminLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("resumo");
  const [lots, setLots] = useState<LotItem[]>(MOCK_LOTS);
  const [selectedLotId, setSelectedLotId] = useState<string>("lote-02");
  const [participations, setParticipations] = useState<PreviewParticipation[]>(
    []
  );
  const [allUsers, setAllUsers] = useState<AdminUserRecord[]>([]);
  const [allParticipations, setAllParticipations] = useState<
    FirestoreParticipation[]
  >([]);
  const [allContracts, setAllContracts] = useState<AdminContractRecord[]>([]);
  const [supportMessages, setSupportMessages] = useState<
    SupportMessageRecord[]
  >([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>({
    app_name: process.env.NEXT_PUBLIC_APP_NAME || "Avícola Campo Verde",
    location: "Boane, Província de Maputo",
    support_phone: "+258 87 206 4982",
    support_email: "avicola@gmail.com",
    mpesa_number: process.env.NEXT_PUBLIC_MPESA_NUMBER || "87 206 4982",
    mpesa_name: process.env.NEXT_PUBLIC_MPESA_NAME || "Avícola Campo Verde",
    emola_number: process.env.NEXT_PUBLIC_EMOLA_NUMBER || "87 206 4982",
    emola_name: process.env.NEXT_PUBLIC_EMOLA_NAME || "Avícola Campo Verde",
    default_management_fee_pct: 20,
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [payouts, setPayouts] = useState<InvestorPayoutItem[]>([]);
  const [payoutRefs, setPayoutRefs] = useState<Record<string, string>>({});
  const [investorSearch, setInvestorSearch] = useState("");
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

  // Modais / Formulários inline
  const [showNewLotModal, setShowNewLotModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  // Form: Novo Lote
  const [newLotName, setNewLotName] = useState("");
  const [newLotQuotas, setNewLotQuotas] = useState("400");
  const [newLotChicks, setNewLotChicks] = useState("500");
  const [newLotCycle, setNewLotCycle] = useState("42");
  const [newLotMgmtPct, setNewLotMgmtPct] = useState("20");
  const [newLotStartDate, setNewLotStartDate] = useState("A definir");
  const [lotStartDateDraft, setLotStartDateDraft] = useState("");

  // Form: Registar Despesa
  const [expDesc, setExpDesc] = useState("");
  const [expCategory, setExpCategory] = useState("Ração");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState("");
  const [expFile, setExpFile] = useState<File | null>(null);
  const [uploadingExpense, setUploadingExpense] = useState(false);

  // Form: Atualizar Lote
  const [updWeek, setUpdWeek] = useState("4");
  const [updPhase, setUpdPhase] = useState<LotPhase>("crescimento");
  const [updMortality, setUpdMortality] = useState("0");
  const [updFeedKg, setUpdFeedKg] = useState("150");
  const [updNote, setUpdNote] = useState("");
  const [updPhotoFile, setUpdPhotoFile] = useState<File | null>(null);
  const [uploadingUpdate, setUploadingUpdate] = useState(false);

  // Form: Fechar Lote
  const [saleRevenueInput, setSaleRevenueInput] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) {
      setAuthStatus("authorized");
      return;
    }

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setAuthStatus("unauthenticated");
        setUserEmail(null);
        return;
      }
      const email = currentUser.email || "";
      setUserEmail(email || currentUser.uid);
      const allowedAdminEmail = (
        process.env.NEXT_PUBLIC_ADMIN_EMAIL || "jaimitonhama@gmail.com"
      ).toLowerCase();
      if (email.toLowerCase() === allowedAdminEmail) {
        setAuthStatus("authorized");
        return;
      }
      const profile = await fetchUserProfile(currentUser.uid);
      if (profile?.role === "admin") {
        setAuthStatus("authorized");
      } else {
        setAuthStatus("forbidden");
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (authStatus !== "authorized") return;

    const firebaseReady = isFirebaseConfigured();
    if (firebaseReady) {
      try {
        localStorage.removeItem("avicola_support_messages");
        localStorage.removeItem("avicola_preview_participations");
      } catch {
        // Ignora
      }
    } else {
      try {
        const savedLots = localStorage.getItem("avicola_admin_lots");
        if (savedLots) setLots(JSON.parse(savedLots));
        const savedParts = localStorage.getItem("avicola_preview_participations");
        if (savedParts) setParticipations(JSON.parse(savedParts));
        const savedAudit = localStorage.getItem("avicola_audit_logs");
        if (savedAudit) setAuditLogs(JSON.parse(savedAudit));
        const savedPayouts = localStorage.getItem("avicola_admin_payouts");
        if (savedPayouts) setPayouts(JSON.parse(savedPayouts));
        const localSup = localStorage.getItem("avicola_support_messages");
        if (localSup) setSupportMessages(JSON.parse(localSup));
      } catch {
        // Ignora erro de localStorage
      }
      return;
    }

    void fetchLotsWithFallback(true).then(({ lots: remoteLots, source }) => {
      setLots(remoteLots);
      if (source === "local") {
        void seedLotsToFirestore().catch(() => {
          // Silencioso se o admin ainda não estiver propagado
        });
      }
    });
    void fetchAllPayoutsForAdmin().then((remote) => {
      setPayouts(remote);
    });
    void Promise.all([
      fetchAllUsersForAdmin(),
      fetchAllParticipationsForAdmin(),
      fetchAllContractsForAdmin(),
      fetchAllSupportMessagesForAdmin(),
      fetchPlatformConfig(),
      fetchRecentAuditLogs(),
    ]).then(([usersRes, partsRes, contractsRes, supportRes, cfgRes, logsRes]) => {
      setAllUsers(usersRes);
      setAllParticipations(partsRes);
      setParticipations(
        partsRes
          .filter((p) => p.status === "aguardando_confirmacao")
          .map((p) => ({
            id: p.id,
            lot_id: p.lot_id,
            lot_name: p.lot_name,
            tier_name: p.tier_name,
            quotas_count: p.quotas_count,
            amount_mt: p.amount_mt,
            method: p.method,
            sender_phone: p.sender_phone,
            transaction_ref: p.transaction_ref,
            status: "aguardando_confirmacao" as const,
            created_at: p.created_at_label,
          }))
      );
      setAllContracts(contractsRes);
      setSupportMessages(supportRes);
      if (cfgRes) setPlatformConfig(cfgRes);
      if (logsRes.length > 0) {
        setAuditLogs(
          logsRes.map((l) => ({
            id: l.id,
            action: l.action,
            detail: l.detail,
            timestamp: "Firestore",
          }))
        );
      }
    });
  }, [authStatus]);

  function persistLots(
    nextLots: LotItem[],
    action?: string,
    detail?: string,
    updatedLot?: LotItem
  ) {
    setLots(nextLots);
    if (updatedLot) {
      void saveLotToFirestore(updatedLot);
    }
    if (action && detail) {
      void logAdminAudit(action, detail);
    }
    try {
      localStorage.setItem("avicola_admin_lots", JSON.stringify(nextLots));
      if (action && detail) {
        const entry: AuditEntry = {
          id: `aud-${Date.now()}`,
          action,
          detail,
          timestamp: new Date().toLocaleTimeString("pt-PT"),
        };
        const nextAudit = [entry, ...auditLogs].slice(0, 20);
        setAuditLogs(nextAudit);
        localStorage.setItem("avicola_audit_logs", JSON.stringify(nextAudit));
      }
    } catch {
      // Ignora erro de localStorage
    }
  }

  async function handleSeedFirebase() {
    try {
      const count = await seedLotsToFirestore();
      setFeedbackMsg(
        `${count} lotes gravados no Cloud Firestore (projeto carla-v5).`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao gravar.";
      setFeedbackMsg(`Não foi possível gravar no Firestore: ${msg}`);
    }
  }

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];

  // Cálculo em tempo real do fecho do lote (só calcula quando o admin digita a receita)
  const hasRevenueInput = saleRevenueInput.trim() !== "";
  const revenueNum = hasRevenueInput ? Number(saleRevenueInput) || 0 : 0;
  const expensesNum = activeLot.costs_so_far_mt;
  const grossProfit = revenueNum - expensesNum;
  const mgmtFee =
    hasRevenueInput && grossProfit > 0
      ? Number(((grossProfit * activeLot.management_fee_pct) / 100).toFixed(2))
      : 0;
  const netToInvestors = grossProfit - mgmtFee;
  const quotasBasis = Math.max(1, activeLot.filled_quotas);
  const resultPerQuota = Number((netToInvestors / quotasBasis).toFixed(2));
  const payoutPerQuota = Math.max(
    0,
    Number((activeLot.base_quota_mt + resultPerQuota).toFixed(2))
  );
  const missingReceiptsCount = activeLot.expenses.filter(
    (e) => !e.receipt_url
  ).length;

  function handleCreateLot(e: React.FormEvent) {
    e.preventDefault();
    const totalQuotas = Math.max(20, Number(newLotQuotas) || 400);
    const id = `lote-${Date.now().toString().slice(-4)}`;
    const nextLot: LotItem = {
      id,
      code: `LOTE-${lots.length + 1}`,
      name: newLotName.trim() || `Lote 0${lots.length + 1}`,
      objective: "Novo lote comercial criado pelo administrador.",
      description: "Novo lote criado pelo administrador.",
      status: "aberto",
      current_phase: "pintos_recebidos",
      planned_start_label: newLotStartDate.trim() || "A definir",
      cycle_days: Number(newLotCycle) || 42,
      current_week: 0,
      total_weeks: 6,
      filled_quotas: 0,
      total_quotas: totalQuotas,
      min_quotas_to_start: Math.round(totalQuotas * 0.7),
      participants_count: 0,
      base_quota_mt: 50,
      management_fee_pct: Number(newLotMgmtPct) || 20,
      chicks_count: Number(newLotChicks) || 500,
      mortality_pct: 0,
      feed_used_kg: 0,
      costs_so_far_mt: 0,
      photo_url: null,
      gallery_images: [
        { url: "/images/lots/pintos-recebidos.svg", caption: "Pintos & Aquecimento" },
        { url: "/images/lots/vacinacao-agua.svg", caption: "Vacinação & Água" },
        { url: "/images/lots/racao-crescimento.svg", caption: "Ração do Lote" },
      ],
      expenses: [],
      weekly_updates: [],
      tiers: DEFAULT_TIERS,
    };

    const nextLots = [nextLot, ...lots];
    persistLots(
      nextLots,
      "Criar lote",
      `${nextLot.name} (${totalQuotas} quotas)`,
      nextLot
    );
    setSelectedLotId(nextLot.id);
    setShowNewLotModal(false);
    setNewLotName("");
    setNewLotStartDate("A definir");
    setFeedbackMsg(`${nextLot.name} criado com sucesso.`);
  }

  function handleSaveLotStartDate(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = lotStartDateDraft.trim();
    if (!cleaned) return;
    const nextLots = lots.map((lot) =>
      lot.id === activeLot.id
        ? { ...lot, planned_start_label: cleaned }
        : lot
    );
    const updated = nextLots.find((l) => l.id === activeLot.id);
    persistLots(
      nextLots,
      "Atualizar data do lote",
      `${activeLot.name}: início definido para ${cleaned}`,
      updated
    );
    setLotStartDateDraft("");
    setFeedbackMsg(`Data do ${activeLot.name} atualizada para "${cleaned}".`);
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(expAmount) || 0;
    if (amount <= 0) return;

    setUploadingExpense(true);
    let receiptUrl: string | null = null;
    try {
      if (expFile) {
        receiptUrl = await uploadFileToStorage("receipts", activeLot.id, expFile);
      }

      const nextLots = lots.map((lot) => {
        if (lot.id !== activeLot.id) return lot;
        const newExpense = {
          id: `exp-${Date.now()}`,
          expense_date:
            expDate.trim() || new Date().toLocaleDateString("pt-PT"),
          description: expDesc.trim(),
          category: expCategory,
          amount_mt: amount,
          receipt_url: receiptUrl,
          receipt_note: receiptUrl
            ? `Comprovativo enviado (${expFile?.name || "ficheiro"}).`
            : undefined,
        };
        return {
          ...lot,
          costs_so_far_mt: lot.costs_so_far_mt + amount,
          expenses: [newExpense, ...lot.expenses],
        };
      });

      const updated = nextLots.find((l) => l.id === activeLot.id);
      persistLots(
        nextLots,
        "Registar despesa",
        `${activeLot.name}: ${expDesc} (${amount} MT)`,
        updated
      );
      setShowExpenseModal(false);
      setExpDesc("");
      setExpAmount("");
      setExpDate("");
      setExpFile(null);
      setFeedbackMsg(
        receiptUrl
          ? "Despesa e comprovativo guardados no Firebase Storage."
          : "Despesa registada (comprovativo em falta)."
      );
    } catch {
      setFeedbackMsg("Erro ao enviar comprovativo. Verifica as regras do Storage.");
    } finally {
      setUploadingExpense(false);
    }
  }

  function handleAttachReceipt(expenseId: string) {
    const nextLots = lots.map((lot) => {
      if (lot.id !== activeLot.id) return lot;
      return {
        ...lot,
        expenses: lot.expenses.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                receipt_url: `#comprovativo-${expenseId}`,
                receipt_note: "Comprovativo anexado posteriormente pelo admin.",
              }
            : e
        ),
      };
    });
    persistLots(nextLots, "Anexar comprovativo", `Despesa ${expenseId}`);
    setFeedbackMsg("Comprovativo marcado como anexado.");
  }

  async function handleUpdateLot(e: React.FormEvent) {
    e.preventDefault();
    const week = Number(updWeek) || activeLot.current_week;
    const addedDeaths = Number(updMortality) || 0;
    const addedFeed = Number(updFeedKg) || 0;

    setUploadingUpdate(true);
    let uploadedPhotoUrl: string | null = null;
    try {
      if (updPhotoFile) {
        uploadedPhotoUrl = await uploadFileToStorage(
          "lot-photos",
          activeLot.id,
          updPhotoFile
        );
      }

      const nextLots = lots.map((lot) => {
        if (lot.id !== activeLot.id) return lot;
        const prevDeaths = Math.round(
          (lot.mortality_pct / 100) * lot.chicks_count
        );
        const totalDeaths = prevDeaths + addedDeaths;
        const newMortalityPct =
          lot.chicks_count > 0
            ? Number(((totalDeaths / lot.chicks_count) * 100).toFixed(1))
            : 0;

        const phaseLabelMap: Record<LotPhase, string> = {
          pintos_recebidos: "Pintos recebidos",
          crescimento: "Crescimento",
          pronto: "Pronto",
          vendido: "Vendido",
        };

        return {
          ...lot,
          status: lot.status === "aberto" ? "em_curso" : lot.status,
          current_week: week,
          current_phase: updPhase,
          mortality_pct: newMortalityPct,
          feed_used_kg: lot.feed_used_kg + addedFeed,
          photo_url: uploadedPhotoUrl || lot.photo_url,
          weekly_updates: [
            {
              week,
              phase: phaseLabelMap[updPhase],
              mortality_count: addedDeaths,
              feed_used_kg: addedFeed,
              note: updNote.trim() || "Atualização semanal publicada.",
              date_label: `Semana ${week}`,
            },
            ...lot.weekly_updates,
          ],
        };
      });

      const updated = nextLots.find((l) => l.id === activeLot.id);
      persistLots(
        nextLots,
        "Atualizar lote",
        `${activeLot.name}: Semana ${week}, +${addedFeed} kg ração`,
        updated
      );
      setShowUpdateModal(false);
      setUpdNote("");
      setUpdPhotoFile(null);
      setFeedbackMsg(`Atualização semanal da Semana ${week} publicada.`);
    } catch {
      setFeedbackMsg("Erro ao enviar foto semanal. Verifica as regras do Storage.");
    } finally {
      setUploadingUpdate(false);
    }
  }

  function handleStartLotCycle() {
    const nextLots = lots.map((lot) =>
      lot.id === activeLot.id
        ? { ...lot, status: "em_curso" as const, current_week: 1 }
        : lot
    );
    const updated = nextLots.find((l) => l.id === activeLot.id);
    persistLots(
      nextLots,
      "Iniciar ciclo",
      `${activeLot.name} passou para Em curso (Semana 1)`,
      updated
    );
    setFeedbackMsg(`${activeLot.name} iniciado (Em curso · Semana 1).`);
  }

  async function handleReplySupport(messageId: string) {
    const reply = (replyDrafts[messageId] || "").trim();
    if (reply.length < 2) {
      setFeedbackMsg("Escreve uma resposta antes de enviar.");
      return;
    }

    const next = supportMessages.map((m) =>
      m.id === messageId
        ? { ...m, admin_reply: reply, status: "respondida" as const }
        : m
    );
    setSupportMessages(next);
    if (!isFirebaseConfigured()) {
      try {
        localStorage.setItem("avicola_support_messages", JSON.stringify(next));
      } catch {
        // Ignora
      }
    }
    await replySupportMessageInFirestore(messageId, reply);
    setReplyDrafts((prev) => ({ ...prev, [messageId]: "" }));
    setFeedbackMsg("Resposta de suporte enviada ao utilizador.");
  }

  async function handleDeleteSupport(messageId: string) {
    const next = supportMessages.filter((m) => m.id !== messageId);
    setSupportMessages(next);
    if (!isFirebaseConfigured()) {
      try {
        localStorage.setItem("avicola_support_messages", JSON.stringify(next));
      } catch {
        // Ignora
      }
    }
    await deleteSupportMessageInFirestore(messageId);
    setFeedbackMsg("Mensagem de suporte apagada.");
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await savePlatformConfig(platformConfig);
      setFeedbackMsg("Configurações da plataforma guardadas no Firebase.");
    } catch {
      setFeedbackMsg("Não foi possível guardar as configurações.");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleMarkPayoutSent(payoutId: string) {
    const refCode = (payoutRefs[payoutId] || "").trim().toUpperCase();
    if (refCode.length < 4) {
      setFeedbackMsg("Insere a referência M-Pesa/e-Mola da transferência enviada.");
      return;
    }

    const nextPayouts = payouts.map((p) =>
      p.id === payoutId
        ? { ...p, status: "enviado" as const, transaction_ref: refCode }
        : p
    );
    setPayouts(nextPayouts);
    try {
      localStorage.setItem("avicola_admin_payouts", JSON.stringify(nextPayouts));
    } catch {
      // Ignora
    }
    await markPayoutSentInFirestore(payoutId, refCode);
    setFeedbackMsg(`Devolução marcada como enviada (Ref: ${refCode}).`);
  }

  function handleCloseLot() {
    if (revenueNum <= 0) {
      setFeedbackMsg("Insere a receita real da venda (em MT) antes de fechar.");
      return;
    }

    const nextLots = lots.map((lot) => {
      if (lot.id !== activeLot.id) return lot;
      return {
        ...lot,
        status: "concluido" as const,
        current_phase: "vendido" as const,
        result_summary: {
          total_revenue_mt: revenueNum,
          total_expenses_mt: expensesNum,
          management_fee_mt: mgmtFee,
          result_per_quota_mt: resultPerQuota,
        },
      };
    });

    void closeLotInFirestore(activeLot, revenueNum);
    persistLots(
      nextLots,
      "Fechar lote",
      `${activeLot.name}: Receita ${revenueNum} MT · Resultado ${resultPerQuota} MT/quota`
    );
    setFeedbackMsg(
      `${activeLot.name} fechado! Resultado publicado: ${
        resultPerQuota >= 0 ? "+" : ""
      }${resultPerQuota} MT por quota (devolução de ${payoutPerQuota} MT/quota).`
    );
  }

  async function handleConfirmParticipation(id: string) {
    const target = participations.find((p) => p.id === id);
    if (!target) return;

    const nextParts = participations.filter((p) => p.id !== id);
    setParticipations(nextParts);
    if (!isFirebaseConfigured()) {
      try {
        localStorage.setItem(
          "avicola_preview_participations",
          JSON.stringify(nextParts)
        );
      } catch {
        // Ignora
      }
    }

    const matchedLot = lots.find((l) => l.id === target.lot_id);
    if (isFirebaseConfigured() && matchedLot) {
      await confirmParticipationInFirestore(id, matchedLot, target.quotas_count);
    }

    const nextLots = lots.map((lot) => {
      if (lot.id !== target.lot_id) return lot;
      return {
        ...lot,
        filled_quotas: lot.filled_quotas + target.quotas_count,
        participants_count: lot.participants_count + 1,
      };
    });

    persistLots(
      nextLots,
      "Confirmar pagamento",
      `${target.lot_name}: ${target.amount_mt} MT (${target.transaction_ref})`
    );
    setFeedbackMsg(
      `Pagamento ${target.transaction_ref} (${target.amount_mt} MT) confirmado.`
    );
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAdminLoginError(null);
    const auth = getFirebaseAuth();
    if (!auth) return;
    setAdminLoggingIn(true);
    try {
      await signInWithEmailAndPassword(
        auth,
        adminLoginEmail.trim(),
        adminLoginPassword
      );
    } catch {
      setAdminLoginError("E-mail ou palavra-passe incorretos.");
    } finally {
      setAdminLoggingIn(false);
    }
  }

  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FBF7EF] p-4">
        <p className="text-sm text-[#5B665E]">A verificar permissões de administrador...</p>
      </div>
    );
  }

  if (authStatus === "unauthenticated" || authStatus === "forbidden") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FBF7EF] p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E8DFCE] bg-white p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCF0DF] text-[#2F6B3A]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-bold text-[#18221B]">
            Acesso restrito ao administrador
          </h1>
          {authStatus === "unauthenticated" ? (
            <form onSubmit={handleAdminLogin} className="mt-4 space-y-3 text-left">
              <p className="text-center text-xs leading-relaxed text-[#5B665E]">
                Inicia sessão com o e-mail de administrador para gerir lotes,
                despesas e pagamentos.
              </p>
              <input
                type="email"
                required
                placeholder="E-mail de administrador"
                value={adminLoginEmail}
                onChange={(e) => setAdminLoginEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-sm focus:border-[#2F6B3A] focus:outline-none"
              />
              <AuthPasswordField
                id="admin-password"
                value={adminLoginPassword}
                onChange={setAdminLoginPassword}
                compact
              />
              {adminLoginError && (
                <p className="text-xs text-red-700">{adminLoginError}</p>
              )}
              <button
                type="submit"
                disabled={adminLoggingIn}
                className="min-h-[44px] w-full rounded-xl bg-[#2F6B3A] text-xs font-semibold text-white disabled:opacity-60"
              >
                {adminLoggingIn ? "A entrar..." : "Entrar no Painel Admin"}
              </button>
              <Link
                href="/"
                className="flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[#E8DFCE] text-xs font-semibold text-[#18221B]"
              >
                Voltar ao site
              </Link>
            </form>
          ) : (
            <>
              <p className="mt-2 text-xs leading-relaxed text-[#5B665E]">
                A conta <strong>{userEmail}</strong> tem perfil de investidor.
                Para aceder ao painel Admin, define{" "}
                <code className="rounded bg-[#FBF7EF] px-1.5 py-0.5">
                  role: &quot;admin&quot;
                </code>{" "}
                no teu documento da coleção{" "}
                <code className="rounded bg-[#FBF7EF] px-1.5 py-0.5">
                  users
                </code>{" "}
                no Firebase Firestore.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#2F6B3A] text-xs font-semibold text-white"
              >
                Voltar ao site do investidor
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] md:flex">
      {/* Barra lateral verde escura */}
      <aside className="bg-[#182B1D] p-5 text-white md:w-64 md:shrink-0">
        <div className="flex items-center justify-between md:block">
          <BrandLogo href="/admin" inverted />
          <Link
            href="/"
            className="text-xs text-white/75 underline md:mt-3 md:inline-block"
          >
            Ver site do investidor
          </Link>
        </div>

        <nav className="mt-5 flex gap-2 overflow-x-auto md:flex-col">
          {(
            [
              { key: "resumo", label: "Visão Geral" },
              { key: "lotes", label: "Lotes" },
              { key: "investidores", label: `Investidores (${allUsers.length})` },
              { key: "despesas", label: "Despesas" },
              {
                key: "pagamentos",
                label: `Pagamentos (${participations.length})`,
              },
              { key: "contratos", label: `Contratos (${allContracts.length})` },
              {
                key: "suporte",
                label: `Suporte (${
                  supportMessages.filter((m) => m.status === "aberta").length
                })`,
              },
              { key: "config", label: "Auditoria & Config." },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`min-h-[44px] shrink-0 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                tab === item.key
                  ? "bg-[#2F6B3A] text-white"
                  : "text-white/75 hover:bg-white/10"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-8 hidden border-t border-white/15 pt-4 md:block">
          <button
            type="button"
            onClick={handleSeedFirebase}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Database className="h-3.5 w-3.5" />
            Gravar lotes no Firebase
          </button>
        </div>

        {auditLogs.length > 0 && (
          <div className="mt-8 hidden border-t border-white/15 pt-4 md:block">
            <p className="text-xs font-semibold text-white/70">
              Auditoria recente
            </p>
            <ul className="mt-2 space-y-2 text-[11px] text-white/65">
              {auditLogs.slice(0, 4).map((log) => (
                <li key={log.id}>
                  <strong className="text-white/90">{log.action}</strong>:{" "}
                  {log.detail}
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* Área principal */}
      <main className="flex-1 p-5 md:p-8">
        {feedbackMsg && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#2F6B3A]/30 bg-[#DCF0DF] px-4 py-3 text-xs font-medium text-[#18221B]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#2F6B3A]" />
              <span>{feedbackMsg}</span>
            </div>
            <button type="button" onClick={() => setFeedbackMsg(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* TAB 0: VISÃO GERAL */}
        {tab === "resumo" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-[#18221B]">
                Visão Geral da Empresa
              </h1>
              <p className="mt-1 text-sm text-[#5B665E]">
                Resumo em tempo real dos utilizadores, capital nos lotes e
                pendências.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Total de utilizadores</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#18221B]">
                  {allUsers.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Capital total nos lotes</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#2F6B3A]">
                  {lots
                    .reduce(
                      (s, l) => s + l.filled_quotas * l.base_quota_mt,
                      0
                    )
                    .toLocaleString("pt-PT")}{" "}
                  MT
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Pagamentos pendentes</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#9A6B16]">
                  {participations.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Lotes abertos / curso</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#18221B]">
                  {lots.filter((l) => l.status === "aberto").length} /{" "}
                  {lots.filter((l) => l.status === "em_curso").length}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
                <h2 className="text-base font-bold text-[#18221B]">
                  Últimos utilizadores registados
                </h2>
                {allUsers.length === 0 ? (
                  <p className="mt-3 text-xs text-[#5B665E]">
                    Nenhum utilizador encontrado no Firestore ainda.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#E8DFCE] text-xs">
                    {allUsers.slice(0, 5).map((u) => (
                      <li
                        key={u.id}
                        className="flex items-center justify-between py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-[#18221B]">
                            {u.full_name}
                          </p>
                          <p className="text-[#5B665E]">
                            {u.email || u.phone || u.id}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#FBF7EF] px-2.5 py-1 text-[11px] font-medium text-[#5B665E]">
                          {u.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
                <h2 className="text-base font-bold text-[#18221B]">
                  Ações rápidas
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab("lotes")}
                    className="min-h-[44px] rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-xs font-semibold text-[#18221B]"
                  >
                    Gerir lotes
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("investidores")}
                    className="min-h-[44px] rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-xs font-semibold text-[#18221B]"
                  >
                    Ver investidores
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("pagamentos")}
                    className="min-h-[44px] rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-xs font-semibold text-[#18221B]"
                  >
                    Confirmar M-Pesa
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("config")}
                    className="min-h-[44px] rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-xs font-semibold text-[#18221B]"
                  >
                    Configurações
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: LOTES */}
        {tab === "lotes" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Selecionar lote"
                  value={activeLot.id}
                  onChange={(e) => setSelectedLotId(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[#E8DFCE] bg-white px-3.5 font-heading text-lg font-bold text-[#18221B]"
                >
                  {lots.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.status})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewLotModal(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E8DFCE] bg-white px-3.5 text-xs font-semibold text-[#18221B]"
                >
                  <Plus className="h-4 w-4" />
                  Novo lote
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeLot.status === "aberto" && (
                  <button
                    type="button"
                    onClick={handleStartLotCycle}
                    className="min-h-[44px] rounded-xl border border-[#D18D1A] bg-[#F5E6B8]/40 px-4 text-sm font-semibold text-[#7A5908]"
                  >
                    Iniciar ciclo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(true)}
                  className="min-h-[44px] rounded-xl border border-[#2F6B3A] bg-white px-4 text-sm font-semibold text-[#2F6B3A]"
                >
                  Atualizar lote
                </button>
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(true)}
                  className="min-h-[44px] rounded-xl bg-[#2F6B3A] px-4 text-sm font-semibold text-white"
                >
                  Registar despesa
                </button>
              </div>
            </div>

            {/* 4 KPIs */}
            <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Quotas vendidas</p>
                <p className="mt-1 font-heading text-2xl font-bold">
                  {activeLot.filled_quotas} / {activeLot.total_quotas}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Capital recebido</p>
                <p className="mt-1 font-heading text-2xl font-bold">
                  {(
                    activeLot.filled_quotas * activeLot.base_quota_mt
                  ).toLocaleString("pt-PT")}{" "}
                  MT
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Despesas registadas</p>
                <p className="mt-1 font-heading text-2xl font-bold">
                  {activeLot.costs_so_far_mt.toLocaleString("pt-PT")} MT
                </p>
              </div>
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4">
                <p className="text-xs text-[#5B665E]">Mortalidade</p>
                <p className="mt-1 font-heading text-2xl font-bold">
                  {activeLot.mortality_pct.toFixed(1).replace(".", ",")} %
                </p>
              </div>
            </section>

            {/* Editor rápido de data de início do lote */}
            <form
              onSubmit={handleSaveLotStartDate}
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8DFCE] bg-white p-4"
            >
              <div className="text-xs">
                <span className="text-[#5B665E]">Data prevista de início atual: </span>
                <strong className="text-[#18221B]">
                  {activeLot.planned_start_label}
                </strong>
              </div>
              <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-initial">
                <input
                  type="text"
                  placeholder="Nova data (ex.: 15/01/2027)"
                  value={lotStartDateDraft}
                  onChange={(e) => setLotStartDateDraft(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-xs sm:w-52"
                />
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-[#2F6B3A] px-4 text-xs font-semibold text-white"
                >
                  Guardar data
                </button>
              </div>
            </form>

            {/* Tabela de despesas + Fechar lote */}
            <section className="mt-6 grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4 lg:col-span-2">
                <h2 className="text-base font-bold text-[#18221B]">
                  Despesas do {activeLot.name}
                </h2>
                {activeLot.expenses.length === 0 ? (
                  <p className="mt-4 text-sm text-[#5B665E]">
                    Nenhuma despesa registada neste lote ainda.
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E8DFCE] text-xs text-[#5B665E]">
                          <th className="py-2 pr-3">Data</th>
                          <th className="py-2 pr-3">Descrição</th>
                          <th className="py-2 pr-3">Categoria</th>
                          <th className="py-2 pr-3">Valor</th>
                          <th className="py-2">Comprovativo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8DFCE]">
                        {activeLot.expenses.map((exp) => (
                          <tr key={exp.id}>
                            <td className="py-3 pr-3 text-[#5B665E]">
                              {exp.expense_date}
                            </td>
                            <td className="py-3 pr-3 font-medium text-[#18221B]">
                              {exp.description}
                            </td>
                            <td className="py-3 pr-3 text-[#5B665E]">
                              {exp.category}
                            </td>
                            <td className="py-3 pr-3 font-medium">
                              {exp.amount_mt.toLocaleString("pt-PT")} MT
                            </td>
                            <td className="py-3">
                              {exp.receipt_url ? (
                                <span className="font-semibold text-[#2F6B3A]">
                                  Anexado
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleAttachReceipt(exp.id)}
                                  className="font-semibold text-[#9A6B16] underline"
                                >
                                  Em falta (Anexar)
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-[#E8DFCE] bg-[#FBF7EF] font-bold text-[#18221B]">
                          <td className="py-3 pr-3" colSpan={3}>
                            Total
                          </td>
                          <td className="py-3 pr-3">
                            {activeLot.costs_so_far_mt.toLocaleString("pt-PT")}{" "}
                            MT
                          </td>
                          <td className="py-3 text-xs font-medium text-[#5B665E]">
                            {activeLot.expenses.length}{" "}
                            {activeLot.expenses.length === 1
                              ? "registo"
                              : "registos"}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>

              {/* Fechar lote e dividir (Etapa 6) */}
              <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
                <h2 className="text-base font-bold text-[#18221B]">
                  Fechar lote e dividir
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5B665E]">
                  Insere a receita real da venda. Se houver prejuízo, a gestão
                  cobra 0% e a perda é dividida pelas quotas.
                </p>

                {missingReceiptsCount > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Atenção: existem {missingReceiptsCount} despesa(s) com
                      comprovativo em falta.
                    </span>
                  </div>
                )}

                <div className="mt-4">
                  <label className="block text-xs font-medium text-[#18221B]">
                    Receita da venda (MT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Ex.: 45000"
                    value={saleRevenueInput}
                    onChange={(e) => setSaleRevenueInput(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3 text-sm"
                  />
                </div>

                <div className="mt-4 space-y-2 border-t border-[#E8DFCE] pt-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#5B665E]">Despesas</span>
                    <span>{expensesNum.toLocaleString("pt-PT")} MT</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B665E]">
                      Parte da gestão ({activeLot.management_fee_pct}%)
                    </span>
                    <span>
                      {hasRevenueInput
                        ? `${mgmtFee.toLocaleString("pt-PT")} MT`
                        : "— MT"}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span className="text-[#18221B]">
                      Resultado por quota (50 MT)
                    </span>
                    <span
                      className={
                        !hasRevenueInput
                          ? "text-[#5B665E]"
                          : resultPerQuota >= 0
                          ? "text-[#2F6B3A]"
                          : "text-red-700"
                      }
                    >
                      {!hasRevenueInput
                        ? "— MT"
                        : `${resultPerQuota >= 0 ? "+" : ""}${resultPerQuota} MT`}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#5B665E]">
                    <span>Devolução total / quota</span>
                    <span className="font-semibold text-[#18221B]">
                      {hasRevenueInput ? `${payoutPerQuota} MT` : "— MT"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={activeLot.status === "concluido"}
                  onClick={handleCloseLot}
                  className="mt-4 min-h-[48px] w-full rounded-xl bg-[#2F6B3A] text-sm font-semibold text-white disabled:opacity-50"
                >
                  {activeLot.status === "concluido"
                    ? "Lote já concluído"
                    : "Calcular e publicar resultado"}
                </button>
              </div>
            </section>
          </>
        )}

        {/* TAB 2: DESPESAS */}
        {tab === "despesas" && (
          <section className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
            <h1 className="text-xl font-bold text-[#18221B]">
              Todas as despesas publicadas
            </h1>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8DFCE] text-xs text-[#5B665E]">
                    <th className="py-2 pr-3">Lote</th>
                    <th className="py-2 pr-3">Descrição</th>
                    <th className="py-2 pr-3">Categoria</th>
                    <th className="py-2 pr-3">Valor</th>
                    <th className="py-2">Comprovativo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DFCE]">
                  {lots.flatMap((l) =>
                    l.expenses.map((e) => (
                      <tr key={e.id}>
                        <td className="py-3 pr-3 font-medium">{l.name}</td>
                        <td className="py-3 pr-3">{e.description}</td>
                        <td className="py-3 pr-3 text-[#5B665E]">
                          {e.category}
                        </td>
                        <td className="py-3 pr-3">
                          {e.amount_mt.toLocaleString("pt-PT")} MT
                        </td>
                        <td className="py-3">
                          {e.receipt_url ? (
                            <span className="font-semibold text-[#2F6B3A]">
                              Anexado
                            </span>
                          ) : (
                            <span className="font-semibold text-[#9A6B16]">
                              Em falta
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: INVESTIDORES (Total de utilizadores, Gmail/Telefone, Lote escolhido e Valor investido) */}
        {tab === "investidores" && (
          <section className="space-y-4 rounded-2xl border border-[#E8DFCE] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-[#18221B]">
                  Utilizadores e Investidores ({allUsers.length})
                </h1>
                <p className="mt-1 text-sm text-[#5B665E]">
                  Vê o nome, Gmail/telefone, lote escolhido e valor total
                  investido por cada pessoa.
                </p>
              </div>
              <input
                type="search"
                placeholder="Pesquisar nome, Gmail ou telefone..."
                value={investorSearch}
                onChange={(e) => setInvestorSearch(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3.5 text-sm sm:w-72"
              />
            </div>

            {allUsers.length === 0 ? (
              <p className="text-sm text-[#5B665E]">
                Nenhum utilizador registado no Firestore ainda.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E8DFCE] text-xs text-[#5B665E]">
                      <th className="py-2.5 pr-3">Utilizador</th>
                      <th className="py-2.5 pr-3">Gmail / Telefone</th>
                      <th className="py-2.5 pr-3">Lote(s) escolhido(s)</th>
                      <th className="py-2.5 pr-3">Total investido</th>
                      <th className="py-2.5">Recebimento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8DFCE]">
                    {allUsers
                      .filter((u) => {
                        const q = investorSearch.toLowerCase();
                        return (
                          u.full_name.toLowerCase().includes(q) ||
                          u.email.toLowerCase().includes(q) ||
                          u.phone.toLowerCase().includes(q)
                        );
                      })
                      .map((u) => {
                        const userParts = allParticipations.filter(
                          (p) => p.user_id === u.id
                        );
                        const totalInvested = userParts.reduce(
                          (sum, p) => sum + p.amount_mt,
                          0
                        );
                        const chosenLots = Array.from(
                          new Set(userParts.map((p) => p.lot_name))
                        );

                        return (
                          <tr key={u.id}>
                            <td className="py-3 pr-3 font-medium text-[#18221B]">
                              {u.full_name}
                              {u.role === "admin" && (
                                <span className="ml-2 rounded-full bg-[#DCF0DF] px-2 py-0.5 text-[10px] font-semibold text-[#2F6B3A]">
                                  Admin
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-3 text-xs text-[#5B665E]">
                              {u.email && <p>{u.email}</p>}
                              {u.phone &&
                                u.phone !== u.email &&
                                !u.phone.includes("@") && <p>{u.phone}</p>}
                            </td>
                            <td className="py-3 pr-3 text-xs text-[#18221B]">
                              {chosenLots.length > 0
                                ? chosenLots.join(", ")
                                : "Ainda sem lote"}
                            </td>
                            <td className="py-3 pr-3 font-heading font-bold text-[#2F6B3A]">
                              {totalInvested.toLocaleString("pt-PT")} MT
                            </td>
                            <td className="py-3 text-xs text-[#5B665E]">
                              {u.preferred_payout_method.toUpperCase()} ·{" "}
                              {u.preferred_payout_phone &&
                              !u.preferred_payout_phone.includes("@")
                                ? u.preferred_payout_phone
                                : "Por definir"}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: PAGAMENTOS PENDENTES + DEVOLUÇÕES */}
        {tab === "pagamentos" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
              <h1 className="text-xl font-bold text-[#18221B]">
                Entradas a confirmar (M-Pesa / e-Mola)
              </h1>
              {participations.length === 0 ? (
                <p className="mt-3 text-sm text-[#5B665E]">
                  Nenhum pagamento pendente de confirmação.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {participations.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-4"
                    >
                      <div>
                        <p className="font-bold text-[#18221B]">
                          {p.lot_name} · {p.amount_mt} MT ({p.quotas_count}{" "}
                          quotas)
                        </p>
                        <p className="text-xs text-[#5B665E]">
                          {p.method.toUpperCase()} · Tel: {p.sender_phone} · Ref
                          SMS: <strong>{p.transaction_ref}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleConfirmParticipation(p.id)}
                        className="min-h-[44px] rounded-xl bg-[#2F6B3A] px-4 text-xs font-semibold text-white"
                      >
                        Confirmar pagamento
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
              <h2 className="text-xl font-bold text-[#18221B]">
                Devoluções a enviar (lotes concluídos)
              </h2>
              <p className="mt-1 text-xs text-[#5B665E]">
                Após transferir o retorno para o M-Pesa ou e-Mola do investidor,
                regista aqui o código da transação.
              </p>
              {payouts.length === 0 ? (
                <p className="mt-3 text-sm text-[#5B665E]">
                  Ainda não existem devoluções pendentes de envio.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {payouts.map((po) => (
                    <div
                      key={po.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-4"
                    >
                      <div>
                        <p className="font-bold text-[#18221B]">
                          {po.lot_name} · {po.amount_mt.toLocaleString("pt-PT")}{" "}
                          MT
                        </p>
                        <p className="text-xs text-[#5B665E]">
                          {po.method.toUpperCase()} · {po.phone} · Estado:{" "}
                          <strong>
                            {po.status === "enviado" ? "Enviado" : "Pendente"}
                          </strong>
                        </p>
                      </div>
                      {po.status === "pendente" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            placeholder="Ref. SMS enviada"
                            value={payoutRefs[po.id] || ""}
                            onChange={(e) =>
                              setPayoutRefs((prev) => ({
                                ...prev,
                                [po.id]: e.target.value,
                              }))
                            }
                            className="min-h-[40px] rounded-xl border border-[#E8DFCE] bg-white px-3 text-xs uppercase"
                          />
                          <button
                            type="button"
                            onClick={() => handleMarkPayoutSent(po.id)}
                            className="min-h-[40px] rounded-xl bg-[#2F6B3A] px-3.5 text-xs font-semibold text-white"
                          >
                            Marcar como enviado
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
                          Enviado · {po.transaction_ref}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: CONTRATOS ACEITES */}
        {tab === "contratos" && (
          <section className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
            <h1 className="text-xl font-bold text-[#18221B]">
              Contratos digitais aceites ({allContracts.length})
            </h1>
            <p className="mt-1 text-xs text-[#5B665E]">
              Registo de todos os participantes que aceitaram os termos e o
              aviso de risco antes do pagamento.
            </p>
            {allContracts.length === 0 ? (
              <p className="mt-4 text-sm text-[#5B665E]">
                Nenhum contrato registado no Firestore ainda.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E8DFCE] text-xs text-[#5B665E]">
                      <th className="py-2 pr-3">Utilizador</th>
                      <th className="py-2 pr-3">Lote</th>
                      <th className="py-2 pr-3">Versão</th>
                      <th className="py-2 pr-3">Risco aceite</th>
                      <th className="py-2">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8DFCE]">
                    {allContracts.map((c) => {
                      const u = allUsers.find((usr) => usr.id === c.user_id);
                      return (
                        <tr key={c.id}>
                          <td className="py-3 pr-3 font-medium">
                            {u?.full_name || c.user_id}
                          </td>
                          <td className="py-3 pr-3 text-[#5B665E]">{c.lot_id}</td>
                          <td className="py-3 pr-3">{c.contract_version}</td>
                          <td className="py-3 pr-3 font-semibold text-[#2F6B3A]">
                            {c.risk_acknowledged ? "Sim" : "Não"}
                          </td>
                          <td className="py-3 text-xs text-[#5B665E]">
                            {c.accepted_at_label}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 5B: SUPORTE (Sugestões, Reclamações e Respostas) */}
        {tab === "suporte" && (
          <section className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
            <h1 className="text-xl font-bold text-[#18221B]">
              Suporte, Sugestões e Reclamações ({supportMessages.length})
            </h1>
            <p className="mt-1 text-xs text-[#5B665E]">
              Mensagens enviadas pelos utilizadores a partir do perfil. Responde
              abaixo para aparecer direto na conta do utilizador.
            </p>

            {supportMessages.length === 0 ? (
              <p className="mt-4 text-sm text-[#5B665E]">
                Ainda não existem mensagens de suporte, sugestões ou reclamações.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {supportMessages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#18221B]">
                          {m.user_name}{" "}
                          <span className="text-xs font-normal text-[#5B665E]">
                            ({m.user_contact})
                          </span>
                        </p>
                        <p className="text-xs capitalize text-[#5B665E]">
                          {m.type} · {m.created_at_label}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          m.status === "respondida"
                            ? "bg-[#DCF0DF] text-[#2F6B3A]"
                            : "bg-[#F5E6B8] text-[#7A5908]"
                        }`}
                      >
                        {m.status === "respondida" ? "Respondida" : "Aberta"}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm text-[#18221B]">{m.message}</p>

                    {m.admin_reply && (
                      <div className="mt-2.5 rounded-lg border border-[#2F6B3A]/20 bg-white p-3 text-xs text-[#18221B]">
                        <strong className="text-[#2F6B3A]">
                          Tua resposta:
                        </strong>{" "}
                        {m.admin_reply}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      <input
                        type="text"
                        placeholder={
                          m.admin_reply
                            ? "Atualizar resposta..."
                            : "Escreve a tua resposta para o utilizador..."
                        }
                        value={replyDrafts[m.id] || ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [m.id]: e.target.value,
                          }))
                        }
                        className="min-h-[40px] flex-1 rounded-xl border border-[#E8DFCE] bg-white px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleReplySupport(m.id)}
                        className="min-h-[40px] rounded-xl bg-[#2F6B3A] px-4 text-xs font-semibold text-white"
                      >
                        Enviar resposta
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSupport(m.id)}
                        className="min-h-[40px] rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Apagar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 6: AUDITORIA & CONFIGURAÇÕES */}
        {tab === "config" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveConfig}
              className="space-y-4 rounded-2xl border border-[#E8DFCE] bg-white p-5"
            >
              <h1 className="text-xl font-bold text-[#18221B]">
                Configurações da Plataforma
              </h1>
              <p className="text-xs text-[#5B665E]">
                Atualiza o nome da avícola, números M-Pesa/e-Mola de receção e
                taxa padrão de gestão.
              </p>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-medium text-[#18221B]">
                    Nome da Avícola
                  </label>
                  <input
                    type="text"
                    value={platformConfig.app_name}
                    onChange={(e) =>
                      setPlatformConfig({
                        ...platformConfig,
                        app_name: e.target.value,
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#18221B]">
                    Onde fica o Aviário (Localização visível no site)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Boane, Bairro Chinonanquila, Maputo"
                    value={platformConfig.location}
                    onChange={(e) =>
                      setPlatformConfig({
                        ...platformConfig,
                        location: e.target.value,
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#18221B]">
                      Telefone / WhatsApp de Suporte
                    </label>
                    <input
                      type="text"
                      value={platformConfig.support_phone}
                      onChange={(e) =>
                        setPlatformConfig({
                          ...platformConfig,
                          support_phone: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#18221B]">
                      Gmail / E-mail de Contacto
                    </label>
                    <input
                      type="email"
                      value={platformConfig.support_email}
                      onChange={(e) =>
                        setPlatformConfig({
                          ...platformConfig,
                          support_email: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#18221B]">
                      Número M-Pesa
                    </label>
                    <input
                      type="text"
                      value={platformConfig.mpesa_number}
                      onChange={(e) =>
                        setPlatformConfig({
                          ...platformConfig,
                          mpesa_number: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#18221B]">
                      Titular M-Pesa
                    </label>
                    <input
                      type="text"
                      value={platformConfig.mpesa_name}
                      onChange={(e) =>
                        setPlatformConfig({
                          ...platformConfig,
                          mpesa_name: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#18221B]">
                      Número e-Mola
                    </label>
                    <input
                      type="text"
                      value={platformConfig.emola_number}
                      onChange={(e) =>
                        setPlatformConfig({
                          ...platformConfig,
                          emola_number: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#18221B]">
                      Titular e-Mola
                    </label>
                    <input
                      type="text"
                      value={platformConfig.emola_name}
                      onChange={(e) =>
                        setPlatformConfig({
                          ...platformConfig,
                          emola_name: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] px-3"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="min-h-[46px] w-full rounded-xl bg-[#2F6B3A] text-sm font-semibold text-white disabled:opacity-60"
              >
                {savingConfig ? "A guardar..." : "Guardar configurações"}
              </button>
            </form>

            <section className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
              <h2 className="text-xl font-bold text-[#18221B]">
                Registo de Auditoria
              </h2>
              <p className="mt-1 text-xs text-[#5B665E]">
                Histórico completo de ações realizadas no painel administrativo.
              </p>
              {auditLogs.length === 0 ? (
                <p className="mt-4 text-sm text-[#5B665E]">
                  Nenhuma ação registada ainda.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E8DFCE] text-xs">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="py-2.5">
                      <span className="font-bold text-[#2F6B3A]">
                        {log.action}
                      </span>{" "}
                      · <span className="text-[#18221B]">{log.detail}</span>
                      <span className="ml-2 text-[#5B665E]">
                        ({log.timestamp})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>

      {/* MODAL: NOVO LOTE */}
      {showNewLotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleCreateLot}
            className="w-full max-w-md rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-5"
          >
            <h3 className="font-heading text-lg font-bold">Criar novo lote</h3>
            <div className="mt-4 space-y-3 text-sm">
              <input
                type="text"
                required
                placeholder="Nome (ex.: Lote 04)"
                value={newLotName}
                onChange={(e) => setNewLotName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Total quotas (400)"
                  value={newLotQuotas}
                  onChange={(e) => setNewLotQuotas(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
                <input
                  type="number"
                  placeholder="Pintos (500)"
                  value={newLotChicks}
                  onChange={(e) => setNewLotChicks(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Ciclo dias (42)"
                  value={newLotCycle}
                  onChange={(e) => setNewLotCycle(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
                <input
                  type="number"
                  placeholder="Gestão % (20)"
                  value={newLotMgmtPct}
                  onChange={(e) => setNewLotMgmtPct(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
              </div>
              <input
                type="text"
                placeholder="Data de início (ex.: 15/01/2027)"
                value={newLotStartDate}
                onChange={(e) => setNewLotStartDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowNewLotModal(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#E8DFCE] bg-white font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-xl bg-[#2F6B3A] font-semibold text-white"
              >
                Criar lote
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REGISTAR DESPESA */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleAddExpense}
            className="w-full max-w-md rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-5"
          >
            <h3 className="font-heading text-lg font-bold">
              Registar despesa — {activeLot.name}
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <input
                type="text"
                required
                placeholder="Descrição (ex.: Ração crescimento)"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
              />
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
              >
                <option value="Pintos">Pintos</option>
                <option value="Ração">Ração</option>
                <option value="Sanidade">Sanidade</option>
                <option value="Energia e Água">Energia e Água</option>
                <option value="Outros">Outros</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Valor em MT"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
              />
              <input
                type="text"
                placeholder="Data da despesa (ex.: 10/01/2027, opcional)"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
              />
              <div>
                <label className="block text-xs font-medium text-[#18221B]">
                  Comprovativo (imagem ou PDF)
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setExpFile(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-xs text-[#5B665E] file:mr-3 file:rounded-lg file:border-0 file:bg-[#DCF0DF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#2F6B3A]"
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#E8DFCE] bg-white font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={uploadingExpense}
                className="min-h-[44px] flex-1 rounded-xl bg-[#2F6B3A] font-semibold text-white disabled:opacity-60"
              >
                {uploadingExpense ? "A enviar..." : "Guardar despesa"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ATUALIZAR LOTE */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleUpdateLot}
            className="w-full max-w-md rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-5"
          >
            <h3 className="font-heading text-lg font-bold">
              Atualização semanal — {activeLot.name}
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Semana"
                  value={updWeek}
                  onChange={(e) => setUpdWeek(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
                <select
                  value={updPhase}
                  onChange={(e) => setUpdPhase(e.target.value as LotPhase)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                >
                  <option value="pintos_recebidos">Pintos recebidos</option>
                  <option value="crescimento">Crescimento</option>
                  <option value="pronto">Pronto</option>
                  <option value="vendido">Vendido</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Baixas semana"
                  value={updMortality}
                  onChange={(e) => setUpdMortality(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
                <input
                  type="number"
                  placeholder="Ração (kg)"
                  value={updFeedKg}
                  onChange={(e) => setUpdFeedKg(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-white px-3"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Notas da semana para os investidores..."
                value={updNote}
                onChange={(e) => setUpdNote(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFCE] bg-white p-3"
              />
              <div>
                <label className="block text-xs font-medium text-[#18221B]">
                  Foto da semana (opcional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setUpdPhotoFile(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-xs text-[#5B665E] file:mr-3 file:rounded-lg file:border-0 file:bg-[#DCF0DF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#2F6B3A]"
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#E8DFCE] bg-white font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={uploadingUpdate}
                className="min-h-[44px] flex-1 rounded-xl bg-[#2F6B3A] font-semibold text-white disabled:opacity-60"
              >
                {uploadingUpdate ? "A enviar..." : "Publicar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
