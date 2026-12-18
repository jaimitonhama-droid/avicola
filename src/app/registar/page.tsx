"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Mail } from "lucide-react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import { normalizeMozPhone, phoneToAuthEmail } from "@/lib/auth";
import { AuthPasswordField } from "@/components/AuthPasswordField";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    if (!isFirebaseConfigured() || !auth || !db) {
      setError("Firebase não configurado no .env.local.");
      return;
    }

    setLoading(true);
    try {
      const isEmailInput = phone.includes("@");
      const identifier = isEmailInput ? phone.trim() : phoneToAuthEmail(phone);
      const normalizedPhone = isEmailInput
        ? phone.trim()
        : normalizeMozPhone(phone);
      const cred = await createUserWithEmailAndPassword(
        auth,
        identifier,
        password
      );
      await updateProfile(cred.user, { displayName: fullName.trim() });

      const allowedAdmin = (
        process.env.NEXT_PUBLIC_ADMIN_EMAIL || "jaimitonhama@gmail.com"
      ).toLowerCase();

      await setDoc(doc(db, "users", cred.user.uid), {
        full_name: fullName.trim(),
        email: identifier.includes("@") ? identifier : "",
        phone: isEmailInput ? "" : normalizedPhone,
        role:
          identifier.toLowerCase() === allowedAdmin ? "admin" : "investor",
        preferred_payout_method: "mpesa",
        preferred_payout_phone: isEmailInput ? "" : normalizedPhone,
        created_at: serverTimestamp(),
      });

      router.push("/conta");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Erro ao criar conta no Firebase.";
      setError(
        msg.includes("email-already-in-use")
          ? "Este telefone ou e-mail já está registado."
          : msg
      );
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

      <h1 className="mt-3 text-2xl font-bold text-[#18221B]">Criar conta</h1>
      <p className="mt-1 text-sm text-[#5B665E]">
        Registo rápido com o teu número M-Pesa ou e-Mola.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="fullName"
            className="block text-sm font-medium text-[#18221B]"
          >
            Nome completo
          </label>
          <input
            id="fullName"
            type="text"
            required
            placeholder="Ex.: João Sitoe"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#E8DFCE] bg-white px-4 text-base text-[#18221B] focus:border-[#2F6B3A] focus:outline-none"
          />
        </div>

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
          {/@gm(ia|a|il)l\.com$/i.test(phone.trim()) &&
            !/@gmail\.com$/i.test(phone.trim()) && (
              <button
                type="button"
                onClick={() =>
                  setPhone(phone.trim().replace(/@gm(ia|a|il)l\.com$/i, "@gmail.com"))
                }
                className="mt-1.5 text-xs font-medium text-[#2F6B3A] underline"
              >
                Querias dizer @gmail.com? Clica para corrigir
              </button>
            )}
        </div>

        <AuthPasswordField
          id="password"
          label="Palavra-passe (mín. 6 caracteres)"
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
          {loading ? "A criar conta..." : "Criar conta"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-[#5B665E]">
        Já tens conta?{" "}
        <Link href="/entrar" className="font-semibold text-[#2F6B3A]">
          Entrar
        </Link>
      </p>
    </main>
  );
}
