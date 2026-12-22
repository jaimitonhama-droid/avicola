import { NextResponse } from "next/server";
import {
  buildNetShopHeaders,
  extractChargeSummary,
  getCandidateNetShopConfigs,
  type NetShopChargePayload,
  type WalletMethod,
} from "@/lib/netshop";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const chargeId = (searchParams.get("id") || "").trim();
    const rawMethod = (searchParams.get("method") || "").trim().toLowerCase();
    const preferredMethod: WalletMethod | undefined =
      rawMethod === "mpesa" || rawMethod === "emola" ? rawMethod : undefined;

    if (!chargeId) {
      return NextResponse.json(
        { ok: false, error: "Identificador da transação em falta." },
        { status: 400 }
      );
    }

    const configs = getCandidateNetShopConfigs(preferredMethod);
    if (configs.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Gateway NetShop não configurada no servidor." },
        { status: 503 }
      );
    }

    let lastStatus = 502;
    let lastData: NetShopChargePayload | null = null;

    for (const cfg of configs) {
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

      if (apiRes.ok && apiData) {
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
      }

      lastStatus = apiRes.status;
      lastData = apiData;

      // Try next wallet if charge belongs to another configured wallet ID
      if (apiRes.status !== 404 && apiRes.status !== 403) {
        break;
      }
    }

    return NextResponse.json(
      {
        ok: false,
        error:
          lastData?.message ||
          lastData?.error ||
          "Não foi possível consultar o estado do pagamento.",
      },
      { status: lastStatus >= 400 && lastStatus < 500 ? lastStatus : 502 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao consultar estado do pagamento." },
      { status: 500 }
    );
  }
}
