import Link from "next/link";
import { ShieldCheck, Users } from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { LivePlatformValue } from "@/components/LivePlatformValue";
import { RiskBanner } from "@/components/RiskBanner";
import { INSTITUTIONAL_INFO, TEAM_MEMBERS } from "@/lib/institutional-data";

export default function AboutPage() {
  const appName = process.env.NEXT_PUBLIC_APP_NAME || "Avícola Campo Verde";

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <section className="rounded-3xl border border-[#E8DFCE] bg-white p-6 sm:p-8">
          <span className="inline-block rounded-full bg-[#DCF0DF] px-3 py-1 text-xs font-semibold text-[#2F6B3A]">
            Sobre Nós ·{" "}
            <LivePlatformValue
              field="location"
              fallback={INSTITUTIONAL_INFO.location}
            />
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18221B]">
            Quem é a {appName} e o que fazemos
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#5B665E]">
            Somos uma operação de avicultura de corte focada em ligar pequenos
            participantes em Moçambique à produção real de frangos. Em vez de
            prometer juros fixos ou misturar contas, abrimos lotes específicos
            onde cada participante acompanha a compra dos pintos, a ração, as
            vacinas e a venda final das aves.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2F6B3A]">
                <ShieldCheck className="h-4 w-4" />
                <span>Lotes 100% independentes</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5B665E]">
                O dinheiro de um lote nunca paga participantes de outro lote. O
                resultado vem apenas da venda real daquele ciclo.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2F6B3A]">
                <ShieldCheck className="h-4 w-4" />
                <span>Comprovativos públicos</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5B665E]">
                Cada saco de ração, lote de pintos ou vacina é publicado com
                valor e comprovativo, e resultados negativos também ficam
                visíveis.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2F6B3A]">
                <ShieldCheck className="h-4 w-4" />
                <span>0% comissão em prejuízo</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5B665E]">
                A taxa de gestão só é aplicada quando o lote fecha com lucro
                líquido positivo. Se houver prejuízo, a gestão recebe zero.
              </p>
            </div>
          </div>
        </section>

        {/* Equipa da empresa */}
        <section className="mt-8">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#2F6B3A]" />
            <h2 className="text-2xl font-bold text-[#18221B]">
              Equipa responsável
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#5B665E]">
            Responsáveis pelo maneio diário, sanidade e prestação de contas.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {TEAM_MEMBERS.map((member) => (
              <article
                key={member.id}
                className="rounded-2xl border border-[#E8DFCE] bg-white p-5"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DCF0DF] font-heading text-lg font-bold text-[#2F6B3A]">
                  {member.name
                    .split(" ")
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")}
                </div>
                <h3 className="mt-3 text-base font-bold text-[#18221B]">
                  {member.name}
                </h3>
                <p className="text-xs font-semibold text-[#2F6B3A]">
                  {member.role}
                </p>
                <p className="mt-1 text-[11px] text-[#5B665E]">
                  {member.experience}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#5B665E]">
                  {member.bio}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/#lotes"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#2F6B3A] px-6 text-sm font-semibold text-white"
          >
            Ver lotes disponíveis
          </Link>
          <Link
            href="/aviario"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E8DFCE] bg-white px-5 text-sm font-semibold text-[#18221B]"
          >
            Ver o aviário e equipamentos
          </Link>
        </div>

        <RiskBanner />
      </main>

      <AppFooter />
      <BottomNav />
    </div>
  );
}
