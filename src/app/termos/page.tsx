import Link from "next/link";
import { AlertTriangle, FileText, Lock } from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { INSTITUTIONAL_INFO } from "@/lib/institutional-data";
import { CONTRACT_TEMPLATE_TEXT } from "@/lib/mock-data";

export default function TermsPage() {
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
        <span className="inline-block rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
          Transparência Legal
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18221B]">
          Termos, Contrato e Privacidade
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5B665E]">
          Lê atentamente as regras de participação, os riscos reais da
          avicultura e como protegemos os teus dados pessoais.
        </p>

        {/* Aviso de Risco */}
        <section
          id="riscos"
          className="mt-6 scroll-mt-20 rounded-2xl border border-amber-300 bg-amber-50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div>
              <h2 className="font-heading text-base font-bold text-amber-950">
                Aviso de Risco (Leitura Obrigatória)
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
                O retorno não é garantido. Podes receber mais ou menos do que
                investiste, conforme o resultado real do lote. A criação de
                frangos de corte está sujeita a riscos biológicos (mortalidade
                ou surtos sanitários) e de mercado (subida no preço da ração ou
                oscilação do preço de venda do frango em Moçambique).
              </p>
              <p className="mt-2 text-xs leading-relaxed text-amber-900">
                <strong>Enquadramento regulatório:</strong>{" "}
                {INSTITUTIONAL_INFO.legalNote}
              </p>
            </div>
          </div>
        </section>

        {/* Minuta do Contrato */}
        <section className="mt-6 rounded-2xl border border-[#E8DFCE] bg-white p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#2F6B3A]" />
            <h2 className="text-lg font-bold text-[#18221B]">
              Minuta do Contrato de Participação (v1.0)
            </h2>
          </div>
          <div className="mt-3 whitespace-pre-line rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-4 text-xs leading-relaxed text-[#18221B]">
            {CONTRACT_TEMPLATE_TEXT}
          </div>
        </section>

        {/* Política de Privacidade */}
        <section
          id="privacidade"
          className="mt-6 scroll-mt-20 rounded-2xl border border-[#E8DFCE] bg-white p-5"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#2F6B3A]" />
            <h2 className="text-lg font-bold text-[#18221B]">
              Privacidade e Proteção de Dados
            </h2>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#5B665E]">
            <li>
              • <strong>Dados privados por investidor:</strong> O teu nome,
              número de telefone M-Pesa/e-Mola, contratos aceites e valores
              investidos são visíveis apenas para ti e para o administrador da
              plataforma.
            </li>
            <li>
              • <strong>Transparência sem expor pessoas:</strong> Na página
              pública de cada lote são mostrados apenas totais agregados
              (número de participantes, quotas preenchidas, despesas e
              comprovativos da granja), nunca os dados pessoais dos
              participantes.
            </li>
            <li>
              • <strong>Auditoria e segurança:</strong> As palavras-passe são
              armazenadas com encriptação e todas as ações administrativas de
              fecho de lote e confirmação de pagamentos ficam registadas em
              auditoria.
            </li>
          </ul>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/#lotes"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#2F6B3A] px-6 text-sm font-semibold text-white"
          >
            Voltar aos lotes
          </Link>
          <Link
            href="/sobre"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E8DFCE] bg-white px-5 text-sm font-semibold text-[#18221B]"
          >
            Sobre Nós e Equipa
          </Link>
        </div>
      </main>

      <AppFooter />
      <BottomNav />
    </div>
  );
}
