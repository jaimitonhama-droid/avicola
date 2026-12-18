"use client";

import { useEffect, useState } from "react";

export function StickyParticipateBar() {
  const [hideBar, setHideBar] = useState(false);

  useEffect(() => {
    const target = document.getElementById("participar");
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setHideBar(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  if (hideBar) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E8DFCE] bg-white/95 backdrop-blur-sm lg:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-4 px-4 py-3">
        <div>
          <p className="text-xs text-[#5B665E]">Pacotes</p>
          <p className="font-heading text-base font-bold text-[#18221B]">
            50 – 1.000 MT
          </p>
        </div>
        <a
          href="#participar"
          className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#2F6B3A] px-5 text-sm font-semibold text-white"
        >
          Participar neste lote
        </a>
      </div>
    </div>
  );
}
