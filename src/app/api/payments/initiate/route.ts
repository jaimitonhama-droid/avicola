import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  buildNetShopHeaders,
  extractChargeSummary,
  getNetShopConfig,
  isNetShopConfigured,
  mapNetShopErrorMessage,
  normalizeMozMsisdn,
  validateWalletPhonePrefix,
  type NetShopChargePayload,
  type WalletMethod,
} from "@/lib/netshop";

interface InitiatePaymentBody {
  lotId: string;
  lotName: string;
  method: WalletMethod;
  phone: string;
  amountMt: number;
  quotasCount: number;
  idempotencyKey?: string;
}

const MIN_WALLET_AMOUNT_MT = 10;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as InitiatePaymentBody;
    const method: WalletMethod = body.method === "emola" ? "emola" : "mpesa";
    const msisdn = normalizeMozMsisdn(body.phone || "");

    if (!msisdn) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Número inválido. Usa um número moçambicano de 9 dígitos (ex.: 84 123 4567 ou 86 123 4567).",
        },
        { status: 400 }
      );
    }

    const prefixError = validateWalletPhonePrefix(msisdn, method);
    if (prefixError) {
      return NextResponse.json(
        { ok: false, error: prefixError },
        { status: 400 }
      );
    }

    const amountMt = Math.round(Number(body.amountMt));
    if (!Number.isFinite(amountMt) || amountMt < MIN_WALLET_AMOUNT_MT) {
      return NextResponse.json(
        {
          ok: false,
          error: `Valor inválido. O mínimo para carteira móvel é ${MIN_WALLET_AMOUNT_MT} MT.`,
        },
        { status: 400 }
      );
    }

    const cfg = getNetShopConfig(method);
    const safeLotCode = (body.lotId || "LOTE")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .toUpperCase()
      .slice(0, 12);
    const reference = `AVC-${safeLotCode}-${Date.now().toString(36).toUpperCase()}`;

    if (isNetShopConfigured(cfg)) {
      const idempotencyKey =
        typeof body.idempotencyKey === "string" &&
        body.idempotencyKey.trim().length >= 8
          ? body.idempotencyKey.trim()
          : crypto.randomUUID();

      const apiRes = await fetch(`${cfg.baseUrl}/charges`, {
        method: "POST",
        headers: buildNetShopHeaders(cfg, idempotencyKey),
        cache: "no-store",
        body: JSON.stringify({
          amount: amountMt,
          currency: "MZN",
          method,
          msisdn,
          reference,
          metadata: {
            lot_id: String(body.lotId || ""),
            lot_name: String(body.lotName || ""),
            quotas_count: Number(body.quotasCount || 1),
          },
        }),
      });

      const apiData = (await apiRes.json().catch(() => null)) as
        | NetShopChargePayload
        | null;

      if (!apiRes.ok || !apiData) {
        return NextResponse.json(
          {
            ok: false,
            error: mapNetShopErrorMessage(apiData, method),
          },
          { status: apiRes.status >= 400 && apiRes.status < 500 ? apiRes.status : 502 }
        );
      }

      const charge = extractChargeSummary(apiData, reference);

      if (charge.status === "failed") {
        return NextResponse.json(
          {
            ok: false,
            chargeId: charge.id,
            status: charge.status,
            error: mapNetShopErrorMessage(apiData, method),
          },
          { status: 422 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "live" as const,
        chargeId: charge.id,
        status: charge.status,
        reference: charge.reference,
        transactionRef: charge.transactionID || charge.id,
        message:
          charge.status === "paid"
            ? "Pagamento confirmado automaticamente na carteira!"
            : "Pedido Push enviado para o teu telemóvel. Digita o teu PIN para confirmar.",
      });
    }

    // Modo de simulação caso NETSHOP_API_KEY e NETSHOP_WALLET_ID ainda não estejam no ambiente
    return NextResponse.json({
      ok: true,
      mode: "simulation" as const,
      chargeId: null,
      status: "pending" as const,
      reference,
      transactionRef: `AUTO-${method.toUpperCase()}-${Date.now()
        .toString()
        .slice(-6)}`,
      message:
        "Pedido simulado. Configura NETSHOP_API_KEY e NETSHOP_WALLET_ID nas variáveis de ambiente para ativar o Push real.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro interno ao iniciar pagamento." },
      { status: 500 }
    );
  }
}
