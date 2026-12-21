"use client";

import {
  MOTION_TAB_SPRING,
  MotionIcon,
  type MotionIconPreset,
  useMotionDisabled,
} from "@/components/motion";
import { hapticImpact } from "@/lib/haptics";
import {
  NAV_CONFIG,
  NAV_EXTRA,
  NAV_ITEMS,
  NAV_NOTIFICATIONS,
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
 *  - Desktop (md+): sidebar lateral esquerda fixa (228px) em vidro fosco com
 *    marca Touvie, os 6 pilares verticais e atalhos rápidos (Busca e Vie) na base.
 *  - Mobile (<md): barra inferior com 4 pilares configuráveis (`nav_primary`)
 *    + "Mais" (pilar restante + Busca + Vie) + Ajustes fixo.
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
  const NOTIFICATIONS: NavItem = toItem(NAV_NOTIFICATIONS);
  const SECONDARY: NavItem[] = [
    ...NAV_ITEMS.filter((i) => !chosen.includes(i.href)).map(toItem),
    NOTIFICATIONS,
    ...EXTRA,
  ];
  const CONFIG: NavItem = toItem(NAV_CONFIG);
  const ALL: NavItem[] = [...NAV_ITEMS.map(toItem), NOTIFICATIONS, CONFIG];

  const mobileItemCls = (active: boolean) =>
    cn(
      "focus-gold relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-medium transition-colors duration-200 ease-out",
      active ? "text-[#fffdf7]" : "opacity-75 hover:bg-[var(--color-card)] hover:opacity-100",
    );

  const desktopItemCls = (active: boolean) =>
    cn(
      "focus-gold relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors duration-200 ease-out",
      active
        ? "text-[#fffdf7]"
        : "text-[rgb(228_235_250_/_0.74)] hover:bg-white/[0.06] hover:text-[#fffdf7]",
    );

  const renderDockPill = (layoutId: string, radiusClass = "rounded-full", withAccent = false) =>
    disabledMotion ? (
      <span
        aria-hidden="true"
        className={cn(
          "nav-pill-active pointer-events-none absolute inset-0",
          withAccent && "nav-pill-active--rail",
          radiusClass,
        )}
      />
    ) : (
      <motion.span
        layoutId={layoutId}
        transition={MOTION_TAB_SPRING}
        aria-hidden="true"
        className={cn(
          "nav-pill-active pointer-events-none absolute inset-0",
          withAccent && "nav-pill-active--rail",
          radiusClass,
        )}
      />
    );

  const barStyle = {
    borderColor: "var(--color-border)",
    color: "var(--color-fg)",
  };
  const moreActive = SECONDARY.some((l) => isActive(l));

  return (
    <>
      {/* ── Desktop (md+): sidebar lateral esquerda fixa (228px) ── */}
      <aside
        className="shell-sidebar-glass sticky top-0 z-40 hidden h-dvh w-[228px] shrink-0 flex-col border-r md:flex"
        style={{
          ...barStyle,
          paddingTop: "max(1rem, env(safe-area-inset-top))",
          paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))",
          paddingLeft: "env(safe-area-inset-left)",
        }}
      >
        <div className="mb-5 px-4">
          <Link
            href="/"
            className="focus-gold inline-flex items-center gap-2.5 rounded-xl py-1 pr-2 transition-opacity hover:opacity-90"
          >
            <img
              src="/brand/touvie-mark.svg"
              alt=""
              width={26}
              height={26}
              className="h-[26px] w-[26px] shrink-0 select-none"
              draggable={false}
            />
            <span className="text-[15px] font-semibold tracking-tight text-[#fffdf7]">Touvie</span>
          </Link>
        </div>

        <nav aria-label="Navegação principal" className="min-h-0 flex-1 overflow-y-auto px-3">
          <ul className="flex flex-col gap-1">
            {ALL.map((link) => {
              const active = isActive(link);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={desktopItemCls(active)}
                  >
                    {active ? renderDockPill("nav-dock-desktop", "rounded-xl", true) : null}
                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <MotionIcon preset={navIconPreset(link.href)} active={active}>
                        <link.Icon
                          size={17}
                          strokeWidth={1.75}
                          className={cn("shrink-0", active && "text-[#f0e4b0]")}
                          aria-hidden
                        />
                      </MotionIcon>
                      <span className="truncate">{link.label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-3 border-t px-3 pt-3" style={{ borderColor: "rgb(255 255 255 / 0.08)" }}>
          <ul className="flex flex-col gap-1">
            {EXTRA.map((link) => {
              const active = isActive(link);
              const isVie = link.href === "/toube";
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      desktopItemCls(active),
                      isVie &&
                        !active &&
                        "border border-[rgb(240_228_176_/_0.26)] bg-[rgb(240_228_176_/_0.06)] text-[#fff6d6] hover:border-[rgb(240_228_176_/_0.42)] hover:bg-[rgb(240_228_176_/_0.12)]",
                    )}
                  >
                    {active ? renderDockPill("nav-dock-desktop", "rounded-xl", true) : null}
                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <MotionIcon preset={navIconPreset(link.href)} active={active}>
                        <link.Icon
                          size={16}
                          strokeWidth={1.75}
                          className={cn("shrink-0", (isVie || active) && "text-[#f0e4b0]")}
                          aria-hidden
                        />
                      </MotionIcon>
                      <span className="truncate">{link.label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>

      {/* ── Mobile (<md): backdrop que fecha o painel "Mais" ao tocar fora ── */}
      {moreOpen ? (
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-30 cursor-default md:hidden"
          style={{ background: "color-mix(in srgb, var(--color-bg) 55%, transparent)" }}
        />
      ) : null}

      {/* ── Mobile (<md): barra inferior enxuta ── */}
      <nav
        className="shell-bar-glass fixed inset-x-0 bottom-0 z-[45] border-t md:hidden"
        style={{
          ...barStyle,
          paddingBottom: "env(safe-area-inset-bottom)",
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
      >
        {/* Painel "Mais" — pilar restante + Busca + Vie */}
        {moreOpen ? (
          <div
            className="absolute inset-x-0 bottom-full overscroll-contain border-t p-2"
            style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
          >
            <ul className="grid grid-cols-2 gap-1.5">
              {SECONDARY.map((link) => {
                const active = isActive(link);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => {
                        hapticImpact("light");
                        setMoreOpen(false);
                      }}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-3 text-[11px] font-medium transition",
                        active
                          ? "nav-pill-active"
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
                  onClick={() => {
                    hapticImpact("light");
                    setMoreOpen(false);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={mobileItemCls(active)}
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
              onClick={() => {
                hapticImpact("light");
                setMoreOpen((v) => !v);
              }}
              aria-expanded={moreOpen}
              className={mobileItemCls(moreActive || moreOpen)}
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
              className={mobileItemCls(isActive(CONFIG))}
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
