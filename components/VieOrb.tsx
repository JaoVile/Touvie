"use client";

import { Sparkles } from "lucide-react";

/**
 * Orb vivo inline do Vie (reutiliza as camadas GPU-only `.toube-orb__layer` e
 * `.toube-orb__core` definidas em `app/globals.css`).
 */
export function VieOrb({
  size = "sm",
  className = "",
}: {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const dims =
    size === "xs"
      ? { box: "size-7", icon: "size-3.5" }
      : size === "sm"
        ? { box: "size-9", icon: "size-4" }
        : size === "md"
          ? { box: "size-10", icon: "size-4.5" }
          : { box: "size-14", icon: "size-6" };

  return (
    <span
      aria-hidden="true"
      className={`vie-orb-avatar flex shrink-0 items-center justify-center ${dims.box} ${className}`}
    >
      <span className="toube-orb__layer toube-orb__layer--a" />
      <span className="toube-orb__layer toube-orb__layer--b" />
      <span className="toube-orb__core" />
      <Sparkles
        className={`relative z-10 text-[#fffdf7] drop-shadow-[0_1px_4px_rgba(8,12,28,0.55)] ${dims.icon}`}
      />
    </span>
  );
}
