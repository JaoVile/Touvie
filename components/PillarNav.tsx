"use client";

import { MOTION_TAB_SPRING, useMotionDisabled } from "@/components/motion";
import { findPillarForPath } from "@/lib/nav-items";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Barra compacta de sub-abas dentro dos pilares que agrupam 2+ rotas reais
 * (Plano, Corpo, Caderno e Ajustes) com pílula deslizante Liquid Glass.
 */
export function PillarNav() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const pillar = findPillarForPath(pathname);
  const disabledMotion = useMotionDisabled();

  if (!pillar) return null;

  return (
    <nav aria-label={t(pillar.labelKey)} className="mb-6">
      <div
        className="flex w-full items-center gap-1 rounded-full border p-1 sm:inline-flex sm:w-auto"
        style={{
          background: "var(--glass-bg)",
          borderColor: "var(--glass-border)",
        }}
      >
        {pillar.tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-gold relative flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors duration-200 sm:min-h-0 sm:flex-none sm:px-4 sm:text-sm",
                active
                  ? "text-[#fffdf7]"
                  : "opacity-75 hover:bg-[var(--color-card)] hover:opacity-100",
              )}
            >
              {active ? (
                disabledMotion ? (
                  <span
                    aria-hidden="true"
                    className="btn-liquid-primary pointer-events-none absolute inset-0 rounded-full"
                  />
                ) : (
                  <motion.span
                    layoutId={`pillar-tab-${pillar.id}`}
                    transition={MOTION_TAB_SPRING}
                    aria-hidden="true"
                    className="btn-liquid-primary pointer-events-none absolute inset-0 rounded-full"
                  />
                )
              ) : null}
              <span className="relative z-10 inline-flex min-w-0 items-center gap-1.5">
                <tab.Icon size={15} strokeWidth={1.75} className="shrink-0" aria-hidden />
                <span className="truncate">{t(tab.labelKey)}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
