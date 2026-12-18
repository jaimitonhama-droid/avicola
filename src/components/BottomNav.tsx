"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, User } from "lucide-react";

export function BottomNav() {
  const pathname = usePathname();
  const isAccount =
    pathname.startsWith("/conta") ||
    pathname.startsWith("/entrar") ||
    pathname.startsWith("/registar");
  const isLots = !isAccount && !pathname.startsWith("/admin");

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E8DFCE] bg-[#FBF7EF]/95 backdrop-blur-sm md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-2">
        <Link
          href="/lotes"
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
            isLots ? "text-[#2F6B3A]" : "text-[#5B665E]"
          }`}
        >
          <LayoutGrid className="h-5 w-5" strokeWidth={1.9} />
          <span>Lotes</span>
        </Link>
        <Link
          href="/conta"
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
            isAccount ? "text-[#2F6B3A]" : "text-[#5B665E]"
          }`}
        >
          <User className="h-5 w-5" strokeWidth={1.9} />
          <span>Minha conta</span>
        </Link>
      </div>
    </nav>
  );
}
