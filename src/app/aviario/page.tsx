import Link from "next/link";
import { Building2, Camera, Wrench } from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { LivePlatformValue } from "@/components/LivePlatformValue";
import { RiskBanner } from "@/components/RiskBanner";
import { VideoGalleryCard } from "@/components/VideoGalleryCard";
import {
  AVIARIO_EQUIPMENT,
  AVIARIO_GALLERY,
  INSTITUTIONAL_INFO,
} from "@/lib/institutional-data";

export default function AviarioPage() {
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Ficha técnica da granja */}
        <section className="rounded-3xl border border-[#E8DFCE] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2F6B3A]">
            <Building2 className="h-4 w-4" />
            <span>Infraestrutura da Granja</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#18221B]">
            O Aviário e Materiais da Empresa
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5B665E]">
            Conhece onde e com que estrutura os lotes são criados antes de
            participar.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-4">
              <p className="text-xs text-[#5B665E]">Localização</p>
              <p className="mt-1 font-heading text-base font-bold text-[#18221B]">
                <LivePlatformValue
                  field="location"
                  fallback={INSTITUTIONAL_INFO.location}
                />
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-4">
              <p className="text-xs text-[#5B665E]">Capacidade instalada</p>
              <p className="mt-1 font-heading text-base font-bold text-[#18221B]">
                {INSTITUTIONAL_INFO.capacityBirds}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF] p-4">
              <p className="text-xs text-[#5B665E]">Duração média do ciclo</p>
              <p className="mt-1 font-heading text-base font-bold text-[#18221B]">
                {INSTITUTIONAL_INFO.cycleDuration}
              </p>
            </div>
          </div>
        </section>

        {/* Materiais e equipamentos */}
        <section className="mt-8">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-[#2F6B3A]" />
            <h2 className="text-2xl font-bold text-[#18221B]">
              Materiais e equipamentos disponíveis
            </h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AVIARIO_EQUIPMENT.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#E8DFCE] bg-white p-5"
              >
                <span className="inline-block rounded-full bg-[#DCF0DF] px-2.5 py-1 text-xs font-semibold text-[#2F6B3A]">
                  {item.quantity}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#18221B]">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B665E]">
                  {item.purpose}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Galeria da granja (4 vídeos de simulação via YouTube embed) */}
        <section className="mt-8">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#2F6B3A]" />
            <h2 className="text-2xl font-bold text-[#18221B]">
              Galeria do aviário (Vídeos de simulação)
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#5B665E]">
            Vídeos ilustrativos do maneio de frangos de corte (preparação do
            aviário, pintos, ração e biossegurança) até publicarmos as gravações
            reais da granja.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
            {AVIARIO_GALLERY.map((video) => (
              <VideoGalleryCard
                key={video.id}
                title={video.title}
                caption={video.caption}
                youtubeId={video.youtubeId}
              />
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/#lotes"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#2F6B3A] px-6 text-sm font-semibold text-white"
          >
            Participar num lote aberto
          </Link>
          <Link
            href="/sobre"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E8DFCE] bg-white px-5 text-sm font-semibold text-[#18221B]"
          >
            Conhecer a equipa
          </Link>
        </div>

        <RiskBanner />
      </main>

      <AppFooter />
      <BottomNav />
    </div>
  );
}
