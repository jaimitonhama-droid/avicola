import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { getFirebaseDb } from "./config";
import { MOCK_LOTS, type LotItem, type LotPhase } from "@/lib/mock-data";

export interface UserProfile {
  full_name: string;
  phone: string;
  role: "investor" | "admin";
  preferred_payout_method: "mpesa" | "emola";
  preferred_payout_phone: string;
  auto_payout_on_close: boolean;
}

export interface InvestorPayoutItem {
  id: string;
  lot_id: string;
  lot_name: string;
  amount_mt: number;
  method: "mpesa" | "emola";
  phone: string;
  status: "pendente" | "enviado";
  transaction_ref?: string;
  created_at_label: string;
}

export interface FirestoreParticipation {
  id: string;
  user_id: string;
  lot_id: string;
  lot_name: string;
  tier_name: string;
  quotas_count: number;
  amount_mt: number;
  method: "mpesa" | "emola";
  sender_phone: string;
  transaction_ref: string;
  status: "aguardando_confirmacao" | "confirmada" | "rejeitada";
  gateway_status?: "paid" | "pending" | "simulation";
  created_at_label: string;
}

export async function fetchUserProfile(
  userId: string
): Promise<UserProfile | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, "users", userId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      full_name: String(d.full_name || "Investidor"),
      phone: String(d.phone || ""),
      role: d.role === "admin" ? "admin" : "investor",
      preferred_payout_method:
        d.preferred_payout_method === "emola" ? "emola" : "mpesa",
      preferred_payout_phone: String(d.preferred_payout_phone || d.phone || ""),
      auto_payout_on_close: d.auto_payout_on_close !== false,
    };
  } catch {
    return null;
  }
}

export async function updateUserPayoutSettings(params: {
  userId: string;
  fullName?: string;
  method: "mpesa" | "emola";
  phone: string;
  autoPayoutOnClose: boolean;
}): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await setDoc(
    doc(db, "users", params.userId),
    {
      ...(params.fullName ? { full_name: params.fullName } : {}),
      preferred_payout_method: params.method,
      preferred_payout_phone: params.phone,
      auto_payout_on_close: params.autoPayoutOnClose,
      updated_at: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function fetchUserPayouts(
  userId: string
): Promise<InvestorPayoutItem[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const q = query(
      collection(db, "investor_payouts"),
      where("user_id", "==", userId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        lot_id: String(data.lot_id || ""),
        lot_name: String(data.lot_name || "Lote"),
        amount_mt: Number(data.payout_amount_mt || data.amount_mt || 0),
        method: data.payout_method === "emola" ? "emola" : "mpesa",
        phone: String(data.payout_phone || ""),
        status: data.status === "enviado" ? "enviado" : "pendente",
        transaction_ref: data.payout_transaction_ref
          ? String(data.payout_transaction_ref)
          : undefined,
        created_at_label: String(data.created_at_label || "Recente"),
      };
    });
  } catch {
    return [];
  }
}

function mergeLotsWithMock(
  remoteLots: LotItem[],
  includeDrafts: boolean
): LotItem[] {
  const remoteById = new Map(remoteLots.map((lot) => [lot.id, lot]));
  const mockIds = new Set(MOCK_LOTS.map((lot) => lot.id));

  const extraRemoteLots = remoteLots.filter((lot) => !mockIds.has(lot.id));
  const mergedBaseLots = MOCK_LOTS.map(
    (mockLot) => remoteById.get(mockLot.id) ?? mockLot
  );

  const combined = [...extraRemoteLots, ...mergedBaseLots];
  return includeDrafts
    ? combined
    : combined.filter((lot) => lot.status !== ("rascunho" as string));
}

export async function fetchLotsWithFallback(
  includeDrafts = false
): Promise<{
  lots: LotItem[];
  source: "firebase" | "local";
}> {
  const db = getFirebaseDb();
  if (!db) return { lots: MOCK_LOTS, source: "local" };

  try {
    const q = includeDrafts
      ? collection(db, "lots")
      : query(
          collection(db, "lots"),
          where("status", "in", ["aberto", "em_curso", "concluido"])
        );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { lots: MOCK_LOTS, source: "local" };
    }
    const items = snap.docs.map((d) => ({
      ...(d.data() as LotItem),
      id: d.id,
    }));
    return { lots: mergeLotsWithMock(items, includeDrafts), source: "firebase" };
  } catch {
    return { lots: MOCK_LOTS, source: "local" };
  }
}

export async function fetchLotByIdWithFallback(
  id: string
): Promise<LotItem | null> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDoc(doc(db, "lots", id));
      if (snap.exists()) {
        return { ...(snap.data() as LotItem), id: snap.id };
      }
    } catch {
      // Fallback para MOCK_LOTS se Firestore ainda não estiver populado
    }
  }
  return MOCK_LOTS.find((l) => l.id === id) || null;
}

export async function seedLotsToFirestore(): Promise<number> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase não configurado.");
  let count = 0;
  for (const lot of MOCK_LOTS) {
    await setDoc(doc(db, "lots", lot.id), lot, { merge: true });
    count += 1;
  }
  return count;
}

export async function saveLotToFirestore(lot: LotItem): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await setDoc(doc(db, "lots", lot.id), lot, { merge: true });
}

export async function submitParticipationToFirestore(params: {
  userId: string;
  lotId: string;
  lotName: string;
  tierName: string;
  quotasCount: number;
  amountMt: number;
  method: "mpesa" | "emola";
  senderPhone: string;
  transactionRef: string;
  contractTextSnapshot: string;
  chargeId?: string | null;
  gatewayStatus?: "paid" | "pending" | "simulation";
}): Promise<string | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const contractRef = await addDoc(collection(db, "contracts_accepted"), {
    user_id: params.userId,
    lot_id: params.lotId,
    contract_version: "v1.0",
    contract_text_snapshot: params.contractTextSnapshot,
    risk_acknowledged: true,
    accepted_at: serverTimestamp(),
  });

  const isAutoPaid = params.gatewayStatus === "paid";

  const partRef = await addDoc(collection(db, "participations"), {
    user_id: params.userId,
    lot_id: params.lotId,
    lot_name: params.lotName,
    tier_name: params.tierName,
    contract_id: contractRef.id,
    quotas_count: params.quotasCount,
    amount_mt: params.amountMt,
    method: params.method,
    sender_phone: params.senderPhone,
    transaction_ref: params.transactionRef,
    ...(params.chargeId ? { netshop_charge_id: params.chargeId } : {}),
    ...(params.gatewayStatus ? { gateway_status: params.gatewayStatus } : {}),
    status: isAutoPaid ? "confirmada" : "aguardando_confirmacao",
    created_at_label: new Date().toLocaleDateString("pt-PT"),
    created_at: serverTimestamp(),
  });

  await addDoc(collection(db, "payments"), {
    participation_id: partRef.id,
    user_id: params.userId,
    lot_id: params.lotId,
    method: params.method,
    sender_phone: params.senderPhone,
    transaction_ref: params.transactionRef,
    ...(params.chargeId ? { netshop_charge_id: params.chargeId } : {}),
    ...(params.gatewayStatus ? { gateway_status: params.gatewayStatus } : {}),
    amount_mt: params.amountMt,
    status: isAutoPaid ? "confirmado" : "pendente",
    created_at: serverTimestamp(),
  });

  return partRef.id;
}

export async function fetchUserParticipations(
  userId: string
): Promise<FirestoreParticipation[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const q = query(
      collection(db, "participations"),
      where("user_id", "==", userId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<FirestoreParticipation, "id">),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function fetchPendingParticipations(): Promise<
  FirestoreParticipation[]
> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const q = query(
      collection(db, "participations"),
      where("status", "==", "aguardando_confirmacao")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<FirestoreParticipation, "id">),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function confirmParticipationInFirestore(
  participationId: string,
  lot: LotItem,
  quotasCount: number
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  await updateDoc(doc(db, "participations", participationId), {
    status: "confirmada",
  });

  await setDoc(
    doc(db, "lots", lot.id),
    {
      ...lot,
      filled_quotas: lot.filled_quotas + quotasCount,
      participants_count: lot.participants_count + 1,
    },
    { merge: true }
  );

  await addDoc(collection(db, "audit_logs"), {
    action: "confirmar_pagamento",
    detail: `${lot.name}: +${quotasCount} quotas (${participationId})`,
    created_at: serverTimestamp(),
  });
}

export async function fetchAllPayoutsForAdmin(): Promise<InvestorPayoutItem[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, "investor_payouts"));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        lot_id: String(data.lot_id || ""),
        lot_name: String(data.lot_name || "Lote"),
        amount_mt: Number(data.payout_amount_mt || data.amount_mt || 0),
        method: data.payout_method === "emola" ? "emola" : "mpesa",
        phone: String(data.payout_phone || ""),
        status: data.status === "enviado" ? "enviado" : "pendente",
        transaction_ref: data.payout_transaction_ref
          ? String(data.payout_transaction_ref)
          : undefined,
        created_at_label: String(data.created_at_label || "Recente"),
      };
    });
  } catch {
    return [];
  }
}

export async function markPayoutSentInFirestore(
  payoutId: string,
  transactionRef: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await updateDoc(doc(db, "investor_payouts", payoutId), {
    status: "enviado",
    payout_transaction_ref: transactionRef,
    paid_at: serverTimestamp(),
  });
  await logAdminAudit(
    "enviar_devolucao",
    `Devolução ${payoutId} enviada (Ref: ${transactionRef})`
  );
}

export async function logAdminAudit(
  action: string,
  detail: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  try {
    await addDoc(collection(db, "audit_logs"), {
      action,
      detail,
      created_at: serverTimestamp(),
    });
  } catch {
    // Ignora caso regras bloqueiem em preview sem login admin
  }
}

export async function closeLotInFirestore(
  lot: LotItem,
  totalRevenueMt: number
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const grossProfit = totalRevenueMt - lot.costs_so_far_mt;
  const mgmtFee =
    grossProfit > 0
      ? Number(((grossProfit * lot.management_fee_pct) / 100).toFixed(2))
      : 0;
  const netToInvestors = grossProfit - mgmtFee;
  const quotasBasis = Math.max(1, lot.filled_quotas);
  const resultPerQuota = Number((netToInvestors / quotasBasis).toFixed(2));
  const payoutPerQuota = Math.max(
    0,
    Number((lot.base_quota_mt + resultPerQuota).toFixed(2))
  );

  const resultSummary = {
    total_revenue_mt: totalRevenueMt,
    total_expenses_mt: lot.costs_so_far_mt,
    management_fee_mt: mgmtFee,
    result_per_quota_mt: resultPerQuota,
  };

  await setDoc(doc(db, "lot_results", lot.id), {
    lot_id: lot.id,
    ...resultSummary,
    payout_per_quota_mt: payoutPerQuota,
    total_confirmed_quotas: quotasBasis,
    closed_at: serverTimestamp(),
  });

  await updateDoc(doc(db, "lots", lot.id), {
    status: "concluido",
    current_phase: "vendido" as LotPhase,
    result_summary: resultSummary,
  });

  await logAdminAudit(
    "fechar_lote",
    `${lot.name}: Receita ${totalRevenueMt} MT · Resultado ${resultPerQuota} MT/quota`
  );
}

export interface AdminUserRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: "investor" | "admin";
  preferred_payout_method: "mpesa" | "emola";
  preferred_payout_phone: string;
}

export interface AdminContractRecord {
  id: string;
  user_id: string;
  lot_id: string;
  contract_version: string;
  risk_acknowledged: boolean;
  accepted_at_label: string;
}

export interface PlatformConfig {
  app_name: string;
  location: string;
  support_phone: string;
  support_email: string;
  mpesa_number: string;
  mpesa_name: string;
  emola_number: string;
  emola_name: string;
  default_management_fee_pct: number;
}

export interface SupportMessageRecord {
  id: string;
  user_id: string;
  user_name: string;
  user_contact: string;
  type: "sugestao" | "reclamacao" | "duvida";
  message: string;
  admin_reply?: string;
  status: "aberta" | "respondida";
  created_at_label: string;
}

export async function submitSupportMessage(params: {
  userId: string;
  userName: string;
  userContact: string;
  type: "sugestao" | "reclamacao" | "duvida";
  message: string;
}): Promise<string | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  const docRef = await addDoc(collection(db, "support_messages"), {
    user_id: params.userId,
    user_name: params.userName,
    user_contact: params.userContact,
    type: params.type,
    message: params.message,
    status: "aberta",
    created_at_label: new Date().toLocaleDateString("pt-PT"),
    created_at: serverTimestamp(),
  });
  return docRef.id;
}

export async function fetchUserSupportMessages(
  userId: string
): Promise<SupportMessageRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const q = query(
      collection(db, "support_messages"),
      where("user_id", "==", userId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        user_id: String(data.user_id || ""),
        user_name: String(data.user_name || "Utilizador"),
        user_contact: String(data.user_contact || ""),
        type:
          data.type === "reclamacao"
            ? "reclamacao"
            : data.type === "duvida"
            ? "duvida"
            : "sugestao",
        message: String(data.message || ""),
        admin_reply: data.admin_reply ? String(data.admin_reply) : undefined,
        status: data.status === "respondida" ? "respondida" : "aberta",
        created_at_label: String(data.created_at_label || "Recente"),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchAllSupportMessagesForAdmin(): Promise<
  SupportMessageRecord[]
> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, "support_messages"));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        user_id: String(data.user_id || ""),
        user_name: String(data.user_name || "Utilizador"),
        user_contact: String(data.user_contact || ""),
        type:
          data.type === "reclamacao"
            ? "reclamacao"
            : data.type === "duvida"
            ? "duvida"
            : "sugestao",
        message: String(data.message || ""),
        admin_reply: data.admin_reply ? String(data.admin_reply) : undefined,
        status: data.status === "respondida" ? "respondida" : "aberta",
        created_at_label: String(data.created_at_label || "Recente"),
      };
    });
  } catch {
    return [];
  }
}

export async function replySupportMessageInFirestore(
  messageId: string,
  replyText: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await updateDoc(doc(db, "support_messages", messageId), {
    admin_reply: replyText,
    status: "respondida",
    replied_at: serverTimestamp(),
  });
  await logAdminAudit("responder_suporte", `Mensagem ${messageId} respondida`);
}

export async function deleteSupportMessageInFirestore(
  messageId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, "support_messages", messageId));
  await logAdminAudit("apagar_suporte", `Mensagem ${messageId} removida`);
}

export async function fetchAllUsersForAdmin(): Promise<AdminUserRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, "users"));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        full_name: String(data.full_name || "Utilizador"),
        email: String(data.email || ""),
        phone: String(data.phone || ""),
        role: data.role === "admin" ? "admin" : "investor",
        preferred_payout_method:
          data.preferred_payout_method === "emola" ? "emola" : "mpesa",
        preferred_payout_phone: String(
          data.preferred_payout_phone || data.phone || ""
        ),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchAllParticipationsForAdmin(): Promise<
  FirestoreParticipation[]
> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, "participations"));
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<FirestoreParticipation, "id">),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function fetchAllContractsForAdmin(): Promise<
  AdminContractRecord[]
> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, "contracts_accepted"));
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.accepted_at?.toDate?.();
      return {
        id: d.id,
        user_id: String(data.user_id || ""),
        lot_id: String(data.lot_id || ""),
        contract_version: String(data.contract_version || "v1.0"),
        risk_acknowledged: Boolean(data.risk_acknowledged),
        accepted_at_label: ts
          ? ts.toLocaleDateString("pt-PT")
          : "Registado",
      };
    });
  } catch {
    return [];
  }
}

export async function fetchPlatformConfig(): Promise<PlatformConfig | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  try {
    // Lê primeiro de lot_results/_platform_config (leitura pública permitida nas regras Firestore atuais)
    const publicSnap = await getDoc(doc(db, "lot_results", "_platform_config"));
    const snap = publicSnap.exists()
      ? publicSnap
      : await getDoc(doc(db, "settings", "platform")).catch(() => null);
    if (!snap || !snap.exists()) return null;
    const d = snap.data();
    return {
      app_name: String(d.app_name || "Avícola Campo Verde"),
      location: String(d.location || "Boane, Província de Maputo"),
      support_phone: String(d.support_phone || "+258 87 206 4982"),
      support_email: String(d.support_email || "avicola@gmail.com"),
      mpesa_number: String(d.mpesa_number || "87 206 4982"),
      mpesa_name: String(d.mpesa_name || "Avícola Campo Verde"),
      emola_number: String(d.emola_number || "87 206 4982"),
      emola_name: String(d.emola_name || "Avícola Campo Verde"),
      default_management_fee_pct: Number(d.default_management_fee_pct ?? 20),
    };
  } catch {
    return null;
  }
}

export async function savePlatformConfig(
  config: PlatformConfig
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const payload = { ...config, updated_at: serverTimestamp() };
  await setDoc(doc(db, "lot_results", "_platform_config"), payload, {
    merge: true,
  });
  try {
    await setDoc(doc(db, "settings", "platform"), payload, { merge: true });
  } catch {
    // Ignora se a regra de /settings ainda não tiver sido publicada no Console
  }
  await logAdminAudit("atualizar_config", `Configurações da plataforma atualizadas`);
}

export async function fetchRecentAuditLogs(): Promise<
  { id: string; action: string; detail: string }[]
> {
  const db = getFirebaseDb();
  if (!db) return [];
  try {
    const q = query(collection(db, "audit_logs"), orderBy("created_at", "desc"));
    const snap = await getDocs(q);
    return snap.docs.slice(0, 10).map((d) => ({
      id: d.id,
      action: String(d.data().action || ""),
      detail: String(d.data().detail || ""),
    }));
  } catch {
    return [];
  }
}
