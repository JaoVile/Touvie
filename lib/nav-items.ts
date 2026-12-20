import {
  Bell,
  BookOpen,
  CalendarDays,
  Dumbbell,
  House,
  Lock,
  type LucideIcon,
  NotebookPen,
  Salad,
  Search,
  Settings,
  Sparkles,
  StickyNote,
  Target,
  Wallet,
} from "lucide-react";

/**
 * Fonte da verdade da navegação em 6 pilares (Opção A).
 *
 * As rotas reais continuam intactas (/rotina, /metas, /treino, /dieta, /notas,
 * /leitura, /diario, /config, /notificacoes) para preservar crons de push,
 * links do Telegram, revalidações do Toube e o isolamento do Diário.
 *
 * Cada pilar agrupa rotas irmãs via `match` (na barra principal) e `tabs`
 * (na barra de sub-abas `PillarNav`).
 */
export type NavItemDef = {
  href: string;
  labelKey: string;
  Icon: LucideIcon;
  /** Prefixos de rota que acendem este item. Se omitido, usa `[href]`. */
  match?: string[];
};

export type PillarTabDef = {
  href: string;
  labelKey: string;
  Icon: LucideIcon;
};

export type NavPillarDef = {
  id: "plan" | "body" | "notebook" | "settings";
  labelKey: string;
  tabs: PillarTabDef[];
};

/** Quantos pilares cabem na barra inferior do celular (constraint no banco = 4). */
export const NAV_PRIMARY_SLOTS = 4;

/** `Ajustes` mora fora da lista escolhível: é fixo na barra e agrupa Config + Notificações. */
export const NAV_CONFIG: NavItemDef = {
  href: "/config",
  labelKey: "settings",
  Icon: Settings,
  match: ["/config", "/notificacoes"],
};

/** Os 5 pilares selecionáveis na barra inferior do celular. */
export const NAV_ITEMS: NavItemDef[] = [
  { href: "/", labelKey: "today", Icon: House, match: ["/"] },
  { href: "/rotina", labelKey: "plan", Icon: CalendarDays, match: ["/rotina", "/metas"] },
  { href: "/financas", labelKey: "finances", Icon: Wallet, match: ["/financas"] },
  { href: "/treino", labelKey: "body", Icon: Dumbbell, match: ["/treino", "/dieta"] },
  {
    href: "/notas",
    labelKey: "notebook",
    Icon: NotebookPen,
    match: ["/notas", "/leitura", "/diario"],
  },
];

/** Atalhos rápidos fora dos 6 pilares (ícones discretos no desktop e painel "Mais" no celular). */
export const NAV_EXTRA: NavItemDef[] = [
  { href: "/busca", labelKey: "search", Icon: Search, match: ["/busca"] },
  { href: "/toube", labelKey: "toube", Icon: Sparkles, match: ["/toube"] },
];

/** Sub-abas dos pilares que agrupam mais de uma rota real. */
export const NAV_PILLARS: NavPillarDef[] = [
  {
    id: "plan",
    labelKey: "plan",
    tabs: [
      { href: "/rotina", labelKey: "routine", Icon: CalendarDays },
      { href: "/metas", labelKey: "goals", Icon: Target },
    ],
  },
  {
    id: "body",
    labelKey: "body",
    tabs: [
      { href: "/treino", labelKey: "training", Icon: Dumbbell },
      { href: "/dieta", labelKey: "diet", Icon: Salad },
    ],
  },
  {
    id: "notebook",
    labelKey: "notebook",
    tabs: [
      { href: "/notas", labelKey: "notes", Icon: StickyNote },
      { href: "/leitura", labelKey: "reading", Icon: BookOpen },
      { href: "/diario", labelKey: "diary", Icon: Lock },
    ],
  },
  {
    id: "settings",
    labelKey: "settings",
    tabs: [
      { href: "/config", labelKey: "config", Icon: Settings },
      { href: "/notificacoes", labelKey: "notificationsFull", Icon: Bell },
    ],
  },
];

/** Os 4 pilares padrão na barra inferior do celular. */
export const NAV_PRIMARY_DEFAULT = ["/", "/rotina", "/financas", "/treino"];

const KNOWN = new Set(NAV_ITEMS.map((i) => i.href));

/** Verifica se a rota atual pertence a um item da barra (considera sub-rotas agrupadas). */
export function isNavItemActive(
  item: { href: string; match?: string[] },
  pathname: string,
): boolean {
  const prefixes = item.match ?? [item.href];
  return prefixes.some((p) =>
    p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`),
  );
}

/**
 * Encontra o pilar cuja sub-barra deve aparecer nesta rota.
 * Casa apenas na rota raiz de cada aba (ex.: `/notas`, não `/notas/[id]`),
 * preservando telas focadas como o editor de nota e o leitor de PDF.
 */
export function findPillarForPath(pathname: string): NavPillarDef | null {
  return NAV_PILLARS.find((pillar) => pillar.tabs.some((tab) => tab.href === pathname)) ?? null;
}

/**
 * Sanitiza a preferência vinda do banco. Preferências antigas (com rotas que
 * viraram sub-abas, como `/dieta` ou `/metas`) caem no novo padrão sem quebrar.
 */
export function resolvePrimary(pref: string[] | null | undefined): string[] {
  if (!pref || pref.length !== NAV_PRIMARY_SLOTS) return NAV_PRIMARY_DEFAULT;
  const unique = [...new Set(pref)];
  if (unique.length !== NAV_PRIMARY_SLOTS) return NAV_PRIMARY_DEFAULT;
  if (!unique.every((h) => KNOWN.has(h))) return NAV_PRIMARY_DEFAULT;
  return unique;
}

/** Valida o que veio do cliente antes de gravar. */
export function isValidPrimary(pref: unknown): pref is string[] {
  if (!Array.isArray(pref) || pref.length !== NAV_PRIMARY_SLOTS) return false;
  if (!pref.every((h) => typeof h === "string" && KNOWN.has(h))) return false;
  return new Set(pref).size === NAV_PRIMARY_SLOTS;
}
