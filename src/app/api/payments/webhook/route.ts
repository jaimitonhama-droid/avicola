import { NextResponse } from "next/server";
import { getNetShopConfig, verifyNetShopSignature } from "@/lib/netshop";

export async function POST(request: Request) {
  try {
    const cfg = getNetShopConfig();
    if (!cfg.webhookSecret) {
      return NextResponse.json(
        { ok: false, error: "webhook_secret_not_configured" },
        { status: 503 }
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-netshop-signature");

    if (!verifyNetShopSignature(rawBody, signature, cfg.webhookSecret)) {
      return NextResponse.json(
        { ok: false, error: "Assinatura inválida." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      id?: string;
      status?: string;
      reference?: string;
      data?: { id?: string; status?: string; reference?: string };
    };

    const eventType = payload.event || "unknown";
    const chargeId = payload.data?.id || payload.id || "";
    const status = payload.data?.status || payload.status || "";

    console.info(
      `[NetShop Webhook] event=${eventType} id=${chargeId} status=${status}`
    );

    return NextResponse.json({
      received: true,
      event: eventType,
      chargeId,
      status,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload de webhook inválido." },
      { status: 400 }
    );
  }
}
