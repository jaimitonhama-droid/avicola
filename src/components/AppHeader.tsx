"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, UserPlus } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { href: "/", label: "Início" },
  { href: "/lotes", label: "Lotes" },
  { href: "/aviario", label: "O Aviário" },
  { href: "/sobre", label: "Sobre Nós" },
  { href: "/termos", label: "Termos" },
  { href: "/conta", label: "Minha conta" },
];

export function AppHeader() {
  const pathname = usePathname();
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const allowedAdmin = (
      process.env.NEXT_PUBLIC_ADMIN_EMAIL || "jaimitonhama@gmail.com"
    ).toLowerCase();

    // Adia o carregamento do Firebase Auth para não bloquear a abertura inicial do PWA
    const timer = setTimeout(() => {
      void Promise.all([
        import("@/lib/firebase/app-client"),
        import("firebase/auth"),
      ]).then(([{ getFirebaseApp }, { getAuth, onAuthStateChanged }]) => {
        if (cancelled) return;
        const app = getFirebaseApp();
        if (!app) return;
        const auth = getAuth(app);
        unsubscribe = onAuthStateChanged(auth, (currentUser) => {
          const email = currentUser?.email?.toLowerCase() || "";
          setIsSignedIn(Boolean(currentUser));
          setIsAdminUser(email === allowedAdmin);
        });
      });
    }, 60);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      unsubscribe?.();
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8DFCE] bg-[#FBF7EF]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <BrandLogo />

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : item.href.startsWith("/#")
                  ? pathname.startsWith("/lotes")
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#DCF0DF] text-[#2F6B3A]"
                      : "text-[#5B665E] hover:bg-white hover:text-[#18221B]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isAdminUser && (
            <Link
              href="/admin"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#2F6B3A] bg-[#DCF0DF] px-2.5 text-xs font-semibold text-[#2F6B3A] transition-colors hover:bg-[#c8e7cc] sm:min-h-[40px] sm:px-3.5"
            >
              <span className="sm:hidden">Admin</span>
              <span className="hidden sm:inline">Painel Admin</span>
            </Link>
          )}
          {isSignedIn ? (
            <Link
              href="/conta"
              aria-label="Minha conta"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFCE] bg-white px-3 text-xs font-semibold text-[#18221B] transition-colors hover:border-[#2F6B3A] lg:hidden"
            >
              <User className="h-4 w-4 text-[#2F6B3A]" strokeWidth={2} />
              <span>Conta</span>
            </Link>
          ) : (
            <>
              <Link
                href="/entrar"
                className="inline-flex min-h-[38px] items-center whitespace-nowrap rounded-xl border border-[#E8DFCE] bg-white px-2.5 text-xs font-semibold text-[#18221B] transition-colors hover:border-[#2F6B3A] sm:min-h-[40px] sm:px-3.5"
              >
                Entrar
              </Link>
              <Link
                href="/registar"
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2F6B3A] px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#23522C] sm:min-h-[40px] sm:px-4"
              >
                <UserPlus className="hidden h-3.5 w-3.5 sm:block" strokeWidth={2.2} />
                <span>Criar conta</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Submenu rápido em ecrãs médios/pequenos */}
      <div className="border-t border-[#E8DFCE]/70 bg-[#FBF7EF] px-4 py-1.5 lg:hidden">
        <div className="mx-auto flex max-w-6xl gap-4 overflow-x-auto text-xs font-medium text-[#5B665E]">
          <Link href="/" className="shrink-0 py-1 hover:text-[#2F6B3A]">
            Início
          </Link>
          <Link href="/lotes" className="shrink-0 py-1 hover:text-[#2F6B3A]">
            Lotes
          </Link>
          <Link href="/aviario" className="shrink-0 py-1 hover:text-[#2F6B3A]">
            O Aviário
          </Link>
          <Link href="/sobre" className="shrink-0 py-1 hover:text-[#2F6B3A]">
            Sobre Nós
          </Link>
          <Link href="/termos" className="shrink-0 py-1 hover:text-[#2F6B3A]">
            Termos
          </Link>
        </div>
      </div>
    </header>
  );
}
