"use client";

import {
  MOTION_TAB_SPRING,
  MotionIcon,
  type MotionIconPreset,
  useMotionDisabled,
} from "@/components/motion";
import {
  NAV_CONFIG,
  NAV_EXTRA,
  NAV_ITEMS,
  type NavItemDef,
  isNavItemActive,
  resolvePrimary,
} from "@/lib/nav-items";
import { cn } from "@/lib/utils";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type NavItem = { href: string; label: string; Icon: LucideIcon; match?: string[] };

function navIconPreset(href: string): MotionIconPreset {
  if (href === "/config") return "settings";
  if (href === "/notificacoes") return "bell";
  if (href === "/toube") return "star";
  return "pop";
}

/**
 * Navegação do app em 6 pilares:
 *  - Desktop (sm+): barra superior com Hoje, Plano, Finanças, Corpo, Caderno,
 *    Ajustes + atalhos discretos para Busca e Toube no canto direito.
 *  - Mobile (<sm): barra inferior com 4 pilares configuráveis (`nav_primary`)
 *    + "Mais" (pilar restante + Busca + Toube) + Ajustes fixo.
 */
export function Nav({ primary }: { primary?: string[] | null }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const [moreOpen, setMoreOpen] = useState(false);
  const disabledMotion = useMotionDisabled();

  const isActive = (item: Pick<NavItem, "href" | "match">) => isNavItemActive(item, pathname);

  const chosen = resolvePrimary(primary);
  const toItem = (item: NavItemDef): NavItem => ({
    href: item.href,
    label: t(item.labelKey),
    Icon: item.Icon,
    match: item.match,
  });

  const PRIMARY: NavItem[] = chosen
    .map((href) => NAV_ITEMS.find((i) => i.href === href))
    .filter((i): i is NavItemDef => Boolean(i))
    .map(toItem);
  const EXTRA: NavItem[] = NAV_EXTRA.map(toItem);
  const SECONDARY: NavItem[] = [
    ...NAV_ITEMS.filter((i) => !chosen.includes(i.href)).map(toItem),
    ...EXTRA,
  ];
  const CONFIG: NavItem = toItem(NAV_CONFIG);
  const ALL: NavItem[] = [...NAV_ITEMS.map(toItem), CONFIG];

  const itemCls = (active: boolean) =>
    cn(
      "focus-gold relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-medium transition-colors duration-200 ease-out",
      "sm:min-h-0 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs",
      active ? "text-[#fffdf7]" : "opacity-75 hover:bg-[var(--color-card)] hover:opacity-100",
    );

  const renderDockPill = (layoutId: string) =>
    disabledMotion ? (
      <span
        aria-hidden="true"
        className="btn-liquid-primary pointer-events-none absolute inset-0 rounded-full"
      />
    ) : (
      <motion.span
        layoutId={layoutId}
        transition={MOTION_TAB_SPRING}
        aria-hidden="true"
        className="btn-liquid-primary pointer-events-none absolute inset-0 rounded-full"
      />
    );

  const barStyle = {
    borderColor: "var(--color-border)",
    color: "var(--color-fg)",
  };
  const moreActive = SECONDARY.some((l) => isActive(l));

  return (
    <>
      {/* ── Desktop (sm+): 6 pilares + atalhos rápidos (Busca e Toube) ── */}
      <nav
        className="shell-bar-glass sticky top-0 z-40 hidden border-b sm:block"
        style={{ ...barStyle, paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-3 py-1.5">
          <ul className="flex flex-1 items-stretch gap-1">
            {ALL.map((link) => {
              const active = isActive(link);
              return (
                <li key={link.href} className="flex flex-1">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={itemCls(active)}
                  >
                    {active ? renderDockPill("nav-dock-desktop") : null}
                    <span className="relative z-10 flex items-center justify-center gap-1.5">
                      <MotionIcon preset={navIconPreset(link.href)} active={active}>
                        <link.Icon size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
                      </MotionIcon>
                      <span className="max-w-full truncate text-center leading-tight">
                        {link.label}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div
            className="flex items-center gap-1 border-l pl-2"
            style={{ borderColor: "var(--color-border)" }}
          >
            {EXTRA.map((link) => {
              const active = isActive(link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-label={link.label}
                  title={link.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-200 ease-out hover:-translate-y-0.5",
                    active
                      ? "btn-liquid-primary"
                      : "focus-gold opacity-70 hover:bg-[var(--color-card)] hover:opacity-100",
                  )}
                >
                  <MotionIcon preset={navIconPreset(link.href)} active={active}>
                    <link.Icon size={17} strokeWidth={1.75} aria-hidden />
                  </MotionIcon>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ── Mobile (<sm): backdrop que fecha o painel "Mais" ao tocar fora ── */}
      {moreOpen ? (
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-30 cursor-default sm:hidden"
          style={{ background: "color-mix(in srgb, var(--color-bg) 55%, transparent)" }}
        />
      ) : null}

      {/* ── Mobile (<sm): barra inferior enxuta ── */}
      <nav
        className="shell-bar-glass fixed inset-x-0 bottom-0 z-40 border-t sm:hidden"
        style={{
          ...barStyle,
          paddingBottom: "env(safe-area-inset-bottom)",
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
      >
        {/* Painel "Mais" — pilar restante + Busca + Toube */}
        {moreOpen ? (
          <div
            className="absolute inset-x-0 bottom-full overscroll-contain border-t p-2"
            style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
          >
            <ul className="grid grid-cols-3 gap-1.5">
              {SECONDARY.map((link) => {
                const active = isActive(link);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-3 text-[11px] font-medium transition",
                        active
                          ? "btn-liquid-primary"
                          : "focus-gold opacity-75 hover:bg-[var(--color-card)] hover:opacity-100",
                      )}
                    >
                      <MotionIcon preset={navIconPreset(link.href)} active={active}>
                        <link.Icon size={19} strokeWidth={1.75} aria-hidden />
                      </MotionIcon>
                      <span className="leading-tight">{link.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        <ul className="flex w-full items-stretch gap-0.5 px-1 py-1">
          {PRIMARY.map((link) => {
            const active = isActive(link);
            return (
              <li key={link.href} className="flex flex-1">
                <Link
                  href={link.href}
                  onClick={() => setMoreOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={itemCls(active)}
                >
                  {active ? renderDockPill("nav-dock-mobile") : null}
                  <span className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                    <MotionIcon preset={navIconPreset(link.href)} active={active}>
                      <link.Icon size={17} strokeWidth={1.75} className="shrink-0" aria-hidden />
                    </MotionIcon>
                    <span className="max-w-full truncate text-center leading-tight">
                      {link.label}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          {/* Mais — abre o pilar restante + atalhos rápidos */}
          <li className="flex flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={itemCls(moreActive || moreOpen)}
            >
              <Ellipsis size={17} strokeWidth={1.75} className="shrink-0" aria-hidden />
              <span className="max-w-full truncate text-center leading-tight">{t("more")}</span>
            </button>
          </li>
          {/* Ajustes fixo */}
          <li className="flex flex-1">
            <Link
              href={CONFIG.href}
              onClick={() => setMoreOpen(false)}
              aria-current={isActive(CONFIG) ? "page" : undefined}
              className={itemCls(isActive(CONFIG))}
            >
              {isActive(CONFIG) ? renderDockPill("nav-dock-mobile") : null}
              <span className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                <MotionIcon preset="settings" active={isActive(CONFIG)}>
                  <CONFIG.Icon size={17} strokeWidth={1.75} className="shrink-0" aria-hidden />
                </MotionIcon>
                <span className="max-w-full truncate text-center leading-tight">
                  {CONFIG.label}
                </span>
              </span>
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}
