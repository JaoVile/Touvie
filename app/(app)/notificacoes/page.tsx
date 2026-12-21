import { PageGlyphs } from "@/components/PageGlyphs";
import { Reveal } from "@/components/Reveal";
import { GradientHeader } from "@/components/glass/GradientHeader";
import { type ReminderRow, listAllReminders } from "@/components/reminders/actions";
import {
  Bell,
  BellRing,
  type LucideIcon,
  PenLine,
  ScrollText,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { ConfigClient } from "./ConfigClient";
import { LogsClient } from "./LogsClient";
import { PreferencesClient } from "./PreferencesClient";
import { RemindersClient } from "./RemindersClient";
import { TemplatesClient } from "./TemplatesClient";
import {
  type LogPeriod,
  getLogs,
  getNotificationSetup,
  getTemplates,
  getWebhookStatus,
} from "./actions";

export const dynamic = "force-dynamic";

const VALID_TABS: LogPeriod[] = ["hoje", "semana", "mes"];
type Section = "prefs" | "reminders" | "templates" | "logs" | "config";

export default async function NotificacoesPage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string; tab?: string }>;
}) {
  const { v, tab } = await searchParams;
  const section: Section =
    v === "templates"
      ? "templates"
      : v === "config"
        ? "config"
        : v === "reminders"
          ? "reminders"
          : v === "logs" || tab
            ? "logs"
            : "prefs";
  const activeTab: LogPeriod = VALID_TABS.includes(tab as LogPeriod) ? (tab as LogPeriod) : "hoje";

  const [setup, logs, templates, webhookStatus, remindersRes] = await Promise.all([
    section === "prefs" ? getNotificationSetup() : Promise.resolve(null),
    section === "logs" ? getLogs(activeTab) : Promise.resolve([]),
    section === "templates" ? getTemplates() : Promise.resolve([]),
    section === "config" ? getWebhookStatus() : Promise.resolve(null),
    section === "reminders"
      ? listAllReminders()
      : Promise.resolve({ ok: true as const, reminders: [] as ReminderRow[] }),
  ]);
  const reminders = remindersRes.ok ? (remindersRes.reminders ?? []) : [];
  const remindersError = remindersRes.ok ? null : (remindersRes.error ?? null);

  const SECTIONS: Array<{ id: Section; label: string; icon: LucideIcon }> = [
    { id: "prefs", label: "Preferências", icon: SlidersHorizontal },
    { id: "reminders", label: "Lembretes", icon: BellRing },
    { id: "templates", label: "Templates", icon: PenLine },
    { id: "logs", label: "Logs", icon: ScrollText },
    { id: "config", label: "Bot & Crons", icon: Settings },
  ];

  return (
    <>
      <PageGlyphs variant="system" />

      <Reveal>
        <GradientHeader
          icon={Bell}
          eyebrow="Janela · Canais · Eventos"
          title="Notificações"
          subtitle="Controle tudo que envia alertas, os canais e o horário permitido."
        />
      </Reveal>

      <div
        className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ borderColor: "var(--color-border)" }}
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          const href = id === "prefs" ? "/notificacoes" : `/notificacoes?v=${id}`;
          return (
            <Link
              key={id}
              href={href}
              aria-current={active ? "page" : undefined}
              className="focus-gold group relative flex min-h-[44px] items-center gap-2 whitespace-nowrap px-4 py-2.5 text-eyebrow font-semibold uppercase tracking-[0.1em] transition-colors"
              style={{ color: active ? "var(--color-accent)" : "var(--color-fg-subtle)" }}
            >
              <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
              {label}
              {active ? (
                <span
                  className="absolute inset-x-0 -bottom-px h-0.5"
                  style={{
                    background:
                      "linear-gradient(90deg, var(--color-accent), color-mix(in srgb, var(--color-accent) 8%, transparent) 92%)",
                  }}
                />
              ) : null}
            </Link>
          );
        })}
      </div>

      <Reveal delay={100}>
        {section === "prefs" && setup && <PreferencesClient setup={setup} />}
        {section === "reminders" && (
          <RemindersClient initial={reminders} loadError={remindersError} />
        )}
        {section === "logs" && <LogsClient logs={logs} activeTab={activeTab} />}
        {section === "templates" && <TemplatesClient templates={templates} />}
        {section === "config" && <ConfigClient webhookStatus={webhookStatus} />}
      </Reveal>
    </>
  );
}
