"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Mail } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import { phoneToAuthEmail } from "@/lib/auth";
import { AuthPasswordField } from "@/components/AuthPasswordField";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) {
      setError("Firebase não configurado no .env.local.");
      return;
    }

    setLoading(true);
    try {
      const identifier = phone.includes("@")
        ? phone.trim()
        : phoneToAuthEmail(phone);
      await signInWithEmailAndPassword(auth, identifier, password);
      router.push("/conta");
      router.refresh();
    } catch {
      setError("Telefone/e-mail ou palavra-passe incorretos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-[#2F6B3A]"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar aos lotes
      </Link>

      <h1 className="mt-3 text-2xl font-bold text-[#18221B]">Entrar</h1>
      <p className="mt-1 text-sm text-[#5B665E]">
        Usa o teu número de telefone moçambicano e palavra-passe.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="phone"
            className="block text-sm font-medium text-[#18221B]"
          >
            Telefone ou E-mail (Gmail)
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B665E]" />
            <input
              id="phone"
              type="text"
              required
              placeholder="84 000 0000 ou nome@gmail.com"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E8DFCE] bg-white pl-10 pr-4 text-base text-[#18221B] focus:border-[#2F6B3A] focus:outline-none"
            />
          </div>
        </div>

        <AuthPasswordField
          id="password"
          label="Palavra-passe"
          value={password}
          onChange={setPassword}
          minLength={6}
        />

        {error && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="min-h-[48px] w-full rounded-xl bg-[#2F6B3A] text-sm font-semibold text-white transition-colors hover:bg-[#23522C] disabled:opacity-60"
        >
          {loading ? "A entrar..." : "Entrar"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-[#5B665E]">
        Ainda não tens conta?{" "}
        <Link href="/registar" className="font-semibold text-[#2F6B3A]">
          Criar conta
        </Link>
      </p>
    </main>
  );
}
