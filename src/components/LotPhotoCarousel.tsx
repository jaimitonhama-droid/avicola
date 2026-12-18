"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface LotGalleryImage {
  url: string;
  caption: string;
}

export function LotPhotoCarousel({
  images,
  lotName,
  compact = false,
}: {
  images: LotGalleryImage[];
  lotName: string;
  compact?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) return null;

  function handleScroll() {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActiveIndex(Math.min(images.length - 1, Math.max(0, idx)));
  }

  function scrollToIndex(idx: number) {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.min(images.length - 1, Math.max(0, idx));
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    setActiveIndex(clamped);
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E8DFCE] bg-[#FBF7EF]">
      {/* Faixa horizontal deslizável da esquerda para a direita */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, idx) => (
          <div
            key={`${img.url}-${idx}`}
            className={`relative w-full shrink-0 snap-center ${
              compact ? "h-40" : "h-56 sm:h-64"
            }`}
          >
            <img
              src={img.url}
              alt={`${lotName} — ${img.caption}`}
              loading={idx === 0 ? "eager" : "lazy"}
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-2 left-2 rounded-full bg-[#18221B]/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              {idx + 1}/{images.length} · {img.caption}
            </div>
          </div>
        ))}
      </div>

      {/* Setas discretas para navegação no computador */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Imagem anterior"
            className="absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#18221B] shadow disabled:opacity-30 sm:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex === images.length - 1}
            aria-label="Próxima imagem"
            className="absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#18221B] shadow disabled:opacity-30 sm:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {/* Indicadores de página */}
      {images.length > 1 && (
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-white/85 px-2 py-1">
          {images.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => scrollToIndex(idx)}
              aria-label={`Ir para imagem ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === activeIndex ? "w-4 bg-[#2F6B3A]" : "w-2 bg-[#C8C2B4]"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
