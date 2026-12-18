"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface AuthPasswordFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  minLength?: number;
  placeholder?: string;
  compact?: boolean;
}

/**
 * Campo de palavra-passe com botão para mostrar ou ocultar os caracteres digitados.
 */
export function AuthPasswordField({
  id = "password",
  label,
  value,
  onChange,
  minLength,
  placeholder = "••••••••",
  compact = false,
}: AuthPasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[#18221B]"
        >
          {label}
        </label>
      )}

      <div className={`relative ${label ? "mt-1.5" : ""}`}>
        <input
          id={id}
          type={showPassword ? "text" : "password"}
          required
          minLength={minLength}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={
            compact
              ? "min-h-[44px] w-full rounded-xl border border-[#E8DFCE] bg-[#FBF7EF] pl-3 pr-12 text-sm text-[#18221B] focus:border-[#2F6B3A] focus:outline-none"
              : "min-h-[48px] w-full rounded-xl border border-[#E8DFCE] bg-white pl-4 pr-12 text-base text-[#18221B] focus:border-[#2F6B3A] focus:outline-none"
          }
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          onMouseDown={(e) => e.preventDefault()}
          aria-label={
            showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"
          }
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#5B665E] transition-colors hover:text-[#2F6B3A]"
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
