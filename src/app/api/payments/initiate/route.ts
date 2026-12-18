import { NextResponse } from "next/server";

interface InitiatePaymentBody {
  lotId: string;
  lotName: string;
  method: "mpesa" | "emola";
  phone: string;
  amountMt: number;
  quotasCount: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as InitiatePaymentBody;
    const digits = (body.phone || "").replace(/\D/g, "");

    if (digits.length < 9) {
      return NextResponse.json(
        { ok: false, error: "Número de telefone inválido." },
        { status: 400 }
      );
    }

    if (!body.amountMt || body.amountMt <= 0) {
      return NextResponse.json(
        { ok: false, error: "Valor de pagamento inválido." },
        { status: 400 }
      );
    }

    // Se a API externa (ex.: Zumbo Pay / M-Pesa / e-Mola) estiver configurada no .env.local,
    // a chamada HTTP segura é feita aqui no servidor usando as chaves privadas.
    const providerUrl = process.env.PAYMENT_API_URL;
    const providerKey = process.env.PAYMENT_API_KEY;

    if (providerUrl && providerKey) {
      const apiRes = await fetch(providerUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${providerKey}`,
        },
        body: JSON.stringify({
          wallet: body.method,
          phone: digits.startsWith("258") ? digits : `258${digits}`,
          amount: body.amountMt,
          reference: `${body.lotId}-${Date.now()}`,
        }),
      });

      const apiData = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            error:
              apiData?.message ||
              "Operadora recusou o pedido de pagamento. Tenta novamente.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "live",
        transactionRef: apiData?.transactionId || `ZP-${Date.now()}`,
        message: "Pedido enviado para o teu telemóvel. Digita o teu PIN.",
      });
    }

    // Modo de simulação até as chaves da API serem colocadas no .env.local
    return NextResponse.json({
      ok: true,
      mode: "simulation",
      transactionRef: `AUTO-${body.method.toUpperCase()}-${Date.now()
        .toString()
        .slice(-6)}`,
      message:
        "Pedido de confirmação simulado. Adiciona PAYMENT_API_URL e PAYMENT_API_KEY no .env.local para ativar o Push real.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro interno ao iniciar pagamento." },
      { status: 500 }
    );
  }
}
