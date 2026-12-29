"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "avicola_pwa_install_dismissed";

export function PwaManager() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    if (isStandalone) return;

    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // Ignora erro de localStorage
    }

    setDismissed(false);

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari) {
      setShowIosHint(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowIosHint(false);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setShowIosHint(false);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function handleDismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignora
    }
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === "accepted") {
      setDismissed(true);
    }
    setDeferredPrompt(null);
  }

  // Esconde banner em telas de pagamento, login ou admin para não atrapalhar
  const hideOnRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/entrar") ||
    pathname.startsWith("/registar") ||
    pathname.startsWith("/lotes/");

  if (dismissed || hideOnRoute || (!deferredPrompt && !showIosHint)) {
    return null;
  }

  return (
    <div className="fixed bottom-[66px] left-3 right-3 z-40 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[340px] md:bottom-5">
      <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#2F6B3A]/25 bg-white p-3 shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icons/icon-192.png"
            alt="avicola"
            className="h-10 w-10 shrink-0 rounded-xl"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#18221B]">
              Instalar app avicola
            </p>
            {deferredPrompt ? (
              <p className="truncate text-[11px] text-[#5B665E]">
                Acesso rápido no teu telemóvel
              </p>
            ) : (
              <p className="text-[11px] leading-tight text-[#5B665E]">
                Toca em <Share className="inline h-3 w-3" /> e{" "}
                <strong>Ecrã principal</strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#2F6B3A] px-3 text-xs font-semibold text-white hover:bg-[#23522C]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Instalar</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fechar aviso de instalação"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5B665E] hover:bg-[#FBF7EF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
