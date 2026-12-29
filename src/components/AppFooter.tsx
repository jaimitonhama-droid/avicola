import Link from "next/link";
import { INSTITUTIONAL_INFO } from "@/lib/institutional-data";
import { BrandLogo } from "./BrandLogo";
import { LivePlatformValue } from "./LivePlatformValue";

export function AppFooter() {
  return (
    <footer className="mt-14 border-t border-[#E8DFCE] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo />
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#5B665E]">
              Plataforma de participação transparente em lotes de avicultura de
              corte em Moçambique. Cada lote tem orçamento, despesas com
              comprovativo e resultado final independentes.
            </p>
            <p className="mt-3 text-xs text-[#5B665E]">
              Localização:{" "}
              <LivePlatformValue
                field="location"
                fallback={INSTITUTIONAL_INFO.location}
              />{" "}
              · Suporte:{" "}
              <LivePlatformValue
                field="support_phone"
                fallback={INSTITUTIONAL_INFO.supportPhone}
              />{" "}
              · E-mail:{" "}
              <LivePlatformValue
                field="support_email"
                fallback={INSTITUTIONAL_INFO.supportEmail}
              />
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#18221B]">
              Plataforma
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#5B665E]">
              <li>
                <Link href="/lotes" className="hover:text-[#2F6B3A]">
                  Lotes disponíveis
                </Link>
              </li>
              <li>
                <Link href="/aviario" className="hover:text-[#2F6B3A]">
                  O Aviário e Materiais
                </Link>
              </li>
              <li>
                <Link href="/sobre" className="hover:text-[#2F6B3A]">
                  Sobre Nós e Equipa
                </Link>
              </li>
              <li>
                <Link href="/conta" className="hover:text-[#2F6B3A]">
                  Minha Conta
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#18221B]">
              Transparência
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#5B665E]">
              <li>
                <Link href="/termos" className="hover:text-[#2F6B3A]">
                  Termos de Participação
                </Link>
              </li>
              <li>
                <Link href="/termos#riscos" className="hover:text-[#2F6B3A]">
                  Aviso de Risco
                </Link>
              </li>
              <li>
                <Link
                  href="/termos#privacidade"
                  className="hover:text-[#2F6B3A]"
                >
                  Privacidade dos Dados
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] p-3.5 text-[11px] leading-relaxed text-[#5B665E]">
          <strong>Aviso importante:</strong> O retorno não é garantido. Podes
          receber mais ou menos do que investiste, conforme o resultado real da
          venda de cada lote. {INSTITUTIONAL_INFO.legalNote}
        </div>
      </div>
    </footer>
  );
}
