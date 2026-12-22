"use client";

import { formatBRL } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "touvie.financas.hideValues";
const MASK = "R$ ••••";

const PrivacyContext = createContext<{
  hidden: boolean;
  toggle: () => void;
}>({
  hidden: false,
  toggle: () => {},
});

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // Sem localStorage disponível, segue visível.
    }
  }, []);

  function toggle() {
    setHidden((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignora erro de quota/privacidade.
      }
      return next;
    });
  }

  return <PrivacyContext.Provider value={{ hidden, toggle }}>{children}</PrivacyContext.Provider>;
}

export function useHideValues(): boolean {
  return useContext(PrivacyContext).hidden;
}

export function PrivacyEyeButton() {
  const { hidden, toggle } = useContext(PrivacyContext);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
      aria-pressed={hidden}
      title={hidden ? "Mostrar valores" : "Ocultar valores"}
      className="chip-liquid-glass focus-gold inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium text-[#d7e5f5]"
    >
      {hidden ? (
        <EyeOff size={13} strokeWidth={2} aria-hidden />
      ) : (
        <Eye size={13} strokeWidth={2} aria-hidden />
      )}
      <span>{hidden ? "Mostrar valores" : "Ocultar valores"}</span>
    </button>
  );
}

export function MaskedBRL({ cents, prefix = "" }: { cents: number; prefix?: string }) {
  const hidden = useHideValues();
  if (hidden) return <>{MASK}</>;
  return <>{prefix ? `${prefix}${formatBRL(cents)}` : formatBRL(cents)}</>;
}
