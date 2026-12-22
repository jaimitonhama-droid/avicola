import { NextResponse } from "next/server";
import {
  buildNetShopHeaders,
  extractChargeSummary,
  getNetShopConfig,
  isNetShopConfigured,
  type NetShopChargePayload,
} from "@/lib/netshop";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const chargeId = (searchParams.get("id") || "").trim();

    if (!chargeId) {
      return NextResponse.json(
        { ok: false, error: "Identificador da transação em falta." },
        { status: 400 }
      );
    }

    const cfg = getNetShopConfig();
    if (!isNetShopConfigured(cfg)) {
      return NextResponse.json(
        { ok: false, error: "Gateway NetShop não configurada no servidor." },
        { status: 503 }
      );
    }

    const apiRes = await fetch(
      `${cfg.baseUrl}/charges/${encodeURIComponent(chargeId)}`,
      {
        method: "GET",
        headers: buildNetShopHeaders(cfg),
        cache: "no-store",
      }
    );

    const apiData = (await apiRes.json().catch(() => null)) as
      | NetShopChargePayload
      | null;

    if (!apiRes.ok || !apiData) {
      return NextResponse.json(
        {
          ok: false,
          error:
            apiData?.message ||
            apiData?.error ||
            "Não foi possível consultar o estado do pagamento.",
        },
        { status: apiRes.status >= 400 && apiRes.status < 500 ? apiRes.status : 502 }
      );
    }

    const charge = extractChargeSummary(apiData, chargeId);
    return NextResponse.json({
      ok: true,
      chargeId: charge.id,
      status: charge.status,
      transactionRef: charge.transactionID || charge.id,
      failedReason: charge.failedReason,
      amount: charge.amount,
      method: charge.method,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao consultar estado do pagamento." },
      { status: 500 }
    );
  }
}
