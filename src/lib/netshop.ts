import crypto from "crypto";

export type WalletMethod = "mpesa" | "emola";
export type NetShopChargeStatus = "paid" | "pending" | "failed";

export interface NetShopConfig {
  baseUrl: string;
  apiKey: string;
  walletId: string;
  webhookSecret: string;
}

export interface NetShopProviderInfo {
  transactionID?: string | null;
  thirdPartyReference?: string | null;
  responseCode?: string | null;
  responseDesc?: string | null;
}

export interface NetShopChargePayload {
  id?: string;
  status?: NetShopChargeStatus;
  amount?: number;
  currency?: string;
  method?: string;
  reference?: string;
  msisdn?: string;
  fee?: number;
  fees?: { platform?: number };
  net?: number;
  provider?: NetShopProviderInfo | null;
  failed_reason?: string | null;
  error?: string;
  code?: string;
  message?: string;
}

export interface ChargeSummary {
  id: string;
  status: NetShopChargeStatus;
  amount: number;
  currency: string;
  method: string;
  reference: string;
  transactionID: string | null;
  failedReason: string | null;
}

const DEFAULT_BASE_URL = "https://www.netshop.co.mz/api/v1";

/** Reads NetShop gateway settings from server-side environment variables. */
export function getNetShopConfig(): NetShopConfig {
  const rawBaseUrl = (process.env.NETSHOP_BASE_URL || DEFAULT_BASE_URL).trim();
  return {
    baseUrl: rawBaseUrl.replace(/\/+$/, ""),
    apiKey: (process.env.NETSHOP_API_KEY || "").trim(),
    walletId: (process.env.NETSHOP_WALLET_ID || "").trim(),
    webhookSecret: (process.env.NETSHOP_WEBHOOK_SECRET || "").trim(),
  };
}

export function isNetShopConfigured(cfg = getNetShopConfig()): boolean {
  return Boolean(cfg.apiKey && cfg.walletId);
}

/** Normalizes a Mozambican mobile number to +258XXXXXXXXX format expected by NetShop. */
export function normalizeMozMsisdn(phone: string): string | null {
  let digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("00258")) {
    digits = digits.slice(5);
  } else if (digits.startsWith("258") && digits.length >= 12) {
    digits = digits.slice(3);
  }
  if (!/^8\d{8}$/.test(digits)) {
    return null;
  }
  return `+258${digits}`;
}

export function buildNetShopHeaders(
  cfg: NetShopConfig,
  idempotencyKey?: string
): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${cfg.apiKey}`,
    "X-Wallet-ID": cfg.walletId,
  };
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  return headers;
}

export function extractChargeSummary(
  data: NetShopChargePayload,
  fallbackRef = ""
): ChargeSummary {
  const rawStatus = data.status;
  const status: NetShopChargeStatus =
    rawStatus === "paid" || rawStatus === "failed" ? rawStatus : "pending";

  const transactionID = data.provider?.transactionID
    ? String(data.provider.transactionID)
    : null;

  const failedReason =
    status === "failed"
      ? String(
          data.failed_reason ||
            data.provider?.responseDesc ||
            data.message ||
            "Pagamento não autorizado na carteira."
        )
      : null;

  return {
    id: String(data.id || fallbackRef),
    status,
    amount: Number(data.amount || 0),
    currency: String(data.currency || "MZN"),
    method: String(data.method || ""),
    reference: String(data.reference || fallbackRef),
    transactionID,
    failedReason,
  };
}

/** Translates NetShop HTTP/provider errors into clear Portuguese messages. */
export function mapNetShopErrorMessage(
  data: NetShopChargePayload | null,
  method: WalletMethod
): string {
  const methodLabel = method === "mpesa" ? "M-Pesa" : "e-Mola";
  const code = String(data?.error || data?.code || "").toLowerCase();
  const providerCode = String(data?.provider?.responseCode || "").toUpperCase();

  if (code === "method_disabled") {
    return `O método ${methodLabel} ainda não está ativo na tua carteira NetShop. Usa outra carteira ou ativa ${methodLabel} no painel NetShop.`;
  }
  if (
    code === "missing_or_invalid_api_key" ||
    code === "missing_or_invalid_wallet_id" ||
    code === "wallet_id_mismatch"
  ) {
    return "Credenciais da gateway NetShop inválidas ou em falta no servidor.";
  }
  if (code === "amount_below_minimum") {
    return "Valor abaixo do mínimo permitido pela carteira (10 MT).";
  }
  if (code === "amount_above_maximum") {
    return "Valor acima do limite permitido pela carteira.";
  }
  if (code === "validation_error") {
    return `Número ${methodLabel} ou dados inválidos. Verifica o número (ex.: 84/85 ou 86/87).`;
  }
  if (code === "rate_limited") {
    return "Muitos pedidos seguidos. Aguarda alguns segundos e tenta novamente.";
  }
  if (providerCode === "INS-2006") {
    return "Saldo insuficiente na tua conta móvel.";
  }
  if (providerCode === "INS-2051") {
    return `Número ${methodLabel} inválido na operadora.`;
  }

  return String(
    data?.failed_reason ||
      data?.provider?.responseDesc ||
      data?.message ||
      data?.error ||
      `Operadora ${methodLabel} recusou o pedido. Tenta novamente.`
  );
}

/** Validates X-NetShop-Signature HMAC-SHA256 digest over raw request body. */
export function verifyNetShopSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const cleanedHeader = signatureHeader.trim().replace(/^sha256=/i, "");
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const sigBuf = Buffer.from(cleanedHeader, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
