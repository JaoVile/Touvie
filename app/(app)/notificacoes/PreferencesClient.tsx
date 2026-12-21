"use client";

import { NotifyChannels } from "@/app/(app)/config/NotifyChannels";
import { RoutineRemindersButton } from "@/app/(app)/rotina/RoutineRemindersButton";
import { CardHead } from "@/components/glass/CardHead";
import { FoldCard } from "@/components/glass/FoldCard";
import { hapticImpact } from "@/lib/haptics";
import {
  DEFAULT_NOTIFY_WINDOW_END,
  DEFAULT_NOTIFY_WINDOW_START,
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
  type NotificationPreferences,
  getWindowFit,
  hhmmToMinutes,
} from "@/lib/notifications/preferences";
import { cn } from "@/lib/utils";
import {
  AlarmClock,
  ArrowRight,
  Bell,
  BellRing,
  Check,
  Clock,
  Dumbbell,
  Moon,
  RotateCcw,
  Send,
  Smartphone,
  Sun,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { type NotificationSetup, saveNotifyPreferences } from "./actions";

const CATEGORY_ICONS: Record<NotificationCategory, typeof Sun> = {
  morning: Sun,
  evening: Moon,
  training: Dumbbell,
  work_clock: AlarmClock,
  monthly_finance: Wallet,
  reminders: BellRing,
};

const WINDOW_PRESETS = [
  { label: "07:00–19:00", start: "07:00", end: "19:00", hint: "Padrão" },
  { label: "08:00–20:00", start: "08:00", end: "20:00", hint: "Dia inteiro" },
  { label: "06:30–21:00", start: "06:30", end: "21:00", hint: "Treino + noite" },
] as const;

function formatActiveDuration(startHHMM: string, endHHMM: string): string {
  const s = hhmmToMinutes(startHHMM);
  const e = hhmmToMinutes(endHHMM);
  if (s === e) return "24h ativas";
  const mins = s < e ? e - s : 1440 - s + e;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h ativas/dia` : `${h}h${String(m).padStart(2, "0")} ativas/dia`;
}

function CategorySwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        hapticImpact("light");
        onChange(!checked);
      }}
      className="focus-gold relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors disabled:opacity-50"
      style={{
        background: checked ? "rgba(240, 228, 176, 0.9)" : "rgba(255, 255, 255, 0.12)",
        borderColor: checked ? "rgba(240, 228, 176, 0.95)" : "rgba(255, 255, 255, 0.2)",
      }}
    >
      <span
        className={cn(
          "inline-block size-4 transform rounded-full shadow-sm transition-transform",
          checked ? "translate-x-5 bg-[#0c1730]" : "translate-x-0 bg-[#e6edf7]",
        )}
      />
    </button>
  );
}

/** Barra 24h mostrando visualmente a janela ativa vs período silenciado. */
function WindowTimeline({
  enabled,
  start,
  end,
}: {
  enabled: boolean;
  start: string;
  end: string;
}) {
  const startMin = hhmmToMinutes(start);
  const endMin = hhmmToMinutes(end);
  const wraps = startMin > endMin;
  const fullDay = !enabled || startMin === endMin;

  const segments: Array<{ left: string; width: string }> = fullDay
    ? [{ left: "0%", width: "100%" }]
    : wraps
      ? [
          { left: "0%", width: `${(endMin / 1440) * 100}%` },
          { left: `${(startMin / 1440) * 100}%`, width: `${((1440 - startMin) / 1440) * 100}%` },
        ]
      : [{ left: `${(startMin / 1440) * 100}%`, width: `${((endMin - startMin) / 1440) * 100}%` }];

  return (
    <div className="space-y-1.5">
      <div
        className="relative h-2.5 w-full overflow-hidden rounded-full border"
        style={{
          background: "rgba(6, 12, 28, 0.58)",
          borderColor: "rgba(255, 255, 255, 0.14)",
        }}
        aria-hidden="true"
      >
        {segments.map((seg) => (
          <span
            key={`${seg.left}-${seg.width}`}
            className="absolute inset-y-0 rounded-full transition-all duration-300"
            style={{
              left: seg.left,
              width: seg.width,
              background: enabled
                ? "linear-gradient(90deg, rgba(90,150,214,0.72), rgba(240,228,176,0.92), rgba(90,150,214,0.72))"
                : "rgba(143, 192, 230, 0.35)",
            }}
          />
        ))}
      </div>
      <div
        className="flex justify-between font-mono text-[10px]"
        style={{ color: "var(--color-fg-subtle)" }}
      >
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>24:00</span>
      </div>
    </div>
  );
}

export function PreferencesClient({ setup }: { setup: NotificationSetup }) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(setup.prefs);
  const [savedSnapshot, setSavedSnapshot] = useState<NotificationPreferences>(setup.prefs);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const dirty = JSON.stringify(prefs) !== JSON.stringify(savedSnapshot);
  const isDefaultWindow =
    prefs.windowStart === DEFAULT_NOTIFY_WINDOW_START &&
    prefs.windowEnd === DEFAULT_NOTIFY_WINDOW_END;

  const activeCategoriesCount = NOTIFICATION_CATEGORIES.filter(
    (c) => prefs.categories[c.id],
  ).length;

  const mutedByWindow = prefs.windowEnabled
    ? NOTIFICATION_CATEGORIES.filter(
        (c) =>
          prefs.categories[c.id] &&
          getWindowFit(c.scheduleTimes, prefs.windowStart, prefs.windowEnd) === "none",
      )
    : [];

  function save(next: NotificationPreferences) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveNotifyPreferences(next);
      if (res.error || !res.prefs) {
        setFeedback({ tone: "err", text: res.error ?? "Não foi possível salvar." });
        return;
      }
      setPrefs(res.prefs);
      setSavedSnapshot(res.prefs);
      setFeedback({ tone: "ok", text: "Preferências salvas." });
    });
  }

  function handleToggleCategory(id: NotificationCategory, value: boolean) {
    const next: NotificationPreferences = {
      ...prefs,
      categories: { ...prefs.categories, [id]: value },
    };
    setPrefs(next);
    setFeedback(null);
  }

  function handleResetWindow() {
    hapticImpact("light");
    setPrefs((cur) => ({
      ...cur,
      windowEnabled: true,
      windowStart: DEFAULT_NOTIFY_WINDOW_START,
      windowEnd: DEFAULT_NOTIFY_WINDOW_END,
    }));
    setFeedback(null);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* ── Janela de horário ativa ── */}
        <FoldCard className="min-w-0">
          <CardHead
            icon={Clock}
            title="Janela de horário ativa"
            badge={
              <span
                className="ml-auto shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold"
                style={{
                  borderColor: "rgba(240, 228, 176, 0.3)",
                  background: "rgba(240, 228, 176, 0.08)",
                  color: "#f0e4b0",
                }}
              >
                {prefs.windowEnabled ? `${prefs.windowStart}–${prefs.windowEnd}` : "24h"}
              </span>
            }
          />

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#f5f2ea]">
                  Respeitar janela de envio (BRT)
                </p>
                <p className="mt-0.5 text-xs" style={{ color: "var(--color-fg-muted)" }}>
                  Fora desse intervalo os crons e lembretes ficam silenciados. Padrão recomendado:
                  07:00 às 19:00.
                </p>
              </div>
              <CategorySwitch
                checked={prefs.windowEnabled}
                onChange={(v) => {
                  setPrefs((cur) => ({ ...cur, windowEnabled: v }));
                  setFeedback(null);
                }}
                disabled={isPending}
                label="Respeitar janela de horário"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.08em]"
                  style={{ color: "var(--color-fg-subtle)" }}
                >
                  Início
                </span>
                <input
                  type="time"
                  value={prefs.windowStart}
                  disabled={!prefs.windowEnabled || isPending}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setPrefs((cur) => ({ ...cur, windowStart: e.target.value }));
                    setFeedback(null);
                  }}
                  className="focus-gold w-full rounded-xl border px-3 py-2.5 font-mono text-sm text-[#f5f2ea] transition disabled:opacity-45"
                  style={{
                    colorScheme: "dark",
                    background: "rgba(6, 12, 28, 0.56)",
                    borderColor: "rgba(255, 255, 255, 0.16)",
                  }}
                />
              </label>

              <label className="block space-y-1.5">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.08em]"
                  style={{ color: "var(--color-fg-subtle)" }}
                >
                  Fim
                </span>
                <input
                  type="time"
                  value={prefs.windowEnd}
                  disabled={!prefs.windowEnabled || isPending}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setPrefs((cur) => ({ ...cur, windowEnd: e.target.value }));
                    setFeedback(null);
                  }}
                  className="focus-gold w-full rounded-xl border px-3 py-2.5 font-mono text-sm text-[#f5f2ea] transition disabled:opacity-45"
                  style={{
                    colorScheme: "dark",
                    background: "rgba(6, 12, 28, 0.56)",
                    borderColor: "rgba(255, 255, 255, 0.16)",
                  }}
                />
              </label>
            </div>

            <WindowTimeline
              enabled={prefs.windowEnabled}
              start={prefs.windowStart}
              end={prefs.windowEnd}
            />

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span
                  className="font-semibold uppercase tracking-[0.08em]"
                  style={{ color: "var(--color-fg-subtle)" }}
                >
                  Atalhos rápidos
                </span>
                <span className="font-mono" style={{ color: "var(--color-fg-muted)" }}>
                  {prefs.windowEnabled
                    ? `${formatActiveDuration(prefs.windowStart, prefs.windowEnd)} · silêncio ${prefs.windowEnd}–${prefs.windowStart}`
                    : "Sem restrição de horário (24h)"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {WINDOW_PRESETS.map((preset) => {
                  const active =
                    prefs.windowEnabled &&
                    prefs.windowStart === preset.start &&
                    prefs.windowEnd === preset.end;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        hapticImpact("light");
                        setPrefs((cur) => ({
                          ...cur,
                          windowEnabled: true,
                          windowStart: preset.start,
                          windowEnd: preset.end,
                        }));
                        setFeedback(null);
                      }}
                      className={cn(
                        "focus-gold inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition disabled:opacity-45",
                        active ? "text-[#f0e4b0]" : "text-[#c2d1e4] hover:text-[#f5f2ea]",
                      )}
                      style={{
                        background: active
                          ? "rgba(240, 228, 176, 0.12)"
                          : "rgba(255, 255, 255, 0.04)",
                        borderColor: active
                          ? "rgba(240, 228, 176, 0.38)"
                          : "rgba(255, 255, 255, 0.14)",
                      }}
                    >
                      <span className="font-mono font-semibold">{preset.label}</span>
                      <span className="text-[10px] opacity-70">{preset.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {mutedByWindow.length > 0 ? (
              <div
                className="rounded-xl border px-3 py-2.5 text-xs leading-relaxed"
                style={{
                  background: "rgba(240, 228, 176, 0.08)",
                  borderColor: "rgba(240, 228, 176, 0.28)",
                  color: "#f0e4b0",
                }}
              >
                Com a janela{" "}
                <strong className="font-mono">
                  {prefs.windowStart}–{prefs.windowEnd}
                </strong>
                , ficam silenciados: {mutedByWindow.map((c) => c.label).join(", ")}.
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => save(prefs)}
                disabled={isPending || !dirty}
                className="btn-liquid-primary focus-gold inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
              >
                <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>{isPending ? "Salvando…" : "Salvar preferências"}</span>
              </button>

              {!isDefaultWindow || !prefs.windowEnabled ? (
                <button
                  type="button"
                  onClick={handleResetWindow}
                  disabled={isPending}
                  className="chip-liquid-glass focus-gold inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium text-[#d7e5f5] disabled:opacity-45"
                >
                  <RotateCcw size={13} strokeWidth={2} aria-hidden="true" />
                  <span>Padrão 07:00–19:00</span>
                </button>
              ) : null}

              {feedback ? (
                <output
                  className="text-xs font-medium"
                  style={{
                    color: feedback.tone === "ok" ? "var(--color-success)" : "var(--color-danger)",
                  }}
                >
                  {feedback.text}
                </output>
              ) : dirty ? (
                <span className="text-xs" style={{ color: "#f0e4b0" }}>
                  Alterações não salvas
                </span>
              ) : null}
            </div>
          </div>
        </FoldCard>

        {/* ── Canais de entrega (reaproveita NotifyChannels + app local) ── */}
        <FoldCard className="min-w-0">
          <CardHead
            icon={Bell}
            title="Canais de entrega"
            badge={
              <span
                className="ml-auto shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  borderColor: "rgba(143, 192, 230, 0.3)",
                  background: "rgba(90, 150, 214, 0.1)",
                  color: "#c2def4",
                }}
              >
                {setup.telegramConnected ? "Push + Telegram" : "Push"}
              </span>
            }
          />

          <NotifyChannels
            devices={setup.devices}
            initialPush={setup.notifyPush}
            initialTelegram={setup.notifyTelegram}
          />

          <div
            className="mt-4 flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs"
            style={{
              background: "rgba(6, 12, 28, 0.45)",
              borderColor: "rgba(255, 255, 255, 0.12)",
            }}
          >
            <span className="flex items-center gap-2 text-[#d7e5f5]">
              <Send size={13} className="shrink-0 text-[#f0e4b0]" aria-hidden="true" />
              {setup.telegramConnected
                ? "Telegram vinculado e pronto."
                : "Telegram ainda não vinculado."}
            </span>
            <Link
              href="/config?tab=avancado"
              className="focus-gold inline-flex shrink-0 items-center gap-1 font-semibold text-[#f0e4b0] hover:underline"
            >
              <span>{setup.telegramConnected ? "Gerenciar" : "Conectar"}</span>
              <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>

          <div
            className="mt-4 rounded-xl border px-3 py-3"
            style={{ borderColor: "rgba(255,255,255,0.12)", background: "rgba(6, 12, 28, 0.4)" }}
          >
            <div className="flex items-start gap-2">
              <Smartphone size={14} className="mt-0.5 shrink-0 text-[#f0e4b0]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#f5f2ea]">
                  Lembretes locais no celular (Android)
                </p>
                <p className="mt-0.5 text-[11px]" style={{ color: "var(--color-fg-muted)" }}>
                  Sincroniza os blocos da sua rotina respeitando a janela{" "}
                  {prefs.windowEnabled ? `${prefs.windowStart}–${prefs.windowEnd}` : "de 24h"}.
                </p>
              </div>
            </div>
            <RoutineRemindersButton
              blocks={setup.routineBlocks}
              windowFilter={{
                enabled: prefs.windowEnabled,
                start: prefs.windowStart,
                end: prefs.windowEnd,
              }}
              hideSettingsLink
            />
          </div>
        </FoldCard>
      </div>

      {/* ── O que envia notificação (toggles por categoria real) ── */}
      <FoldCard className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="[&>.card-head]:mb-0">
            <CardHead
              icon={BellRing}
              title="O que envia notificação"
              badge={
                <span
                  className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold"
                  style={{
                    borderColor: "rgba(240, 228, 176, 0.28)",
                    background: "rgba(240, 228, 176, 0.08)",
                    color: "#f0e4b0",
                  }}
                >
                  {activeCategoriesCount}/{NOTIFICATION_CATEGORIES.length} ativas
                </span>
              }
            />
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/notificacoes?v=templates"
              className="focus-gold font-medium text-[#f0e4b0] hover:underline"
            >
              Editar templates →
            </Link>
            <Link
              href="/notificacoes?v=reminders"
              className="focus-gold font-medium text-[#c2def4] hover:underline"
            >
              Ver lembretes →
            </Link>
          </div>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-2">
          {NOTIFICATION_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id];
            const enabled = prefs.categories[cat.id];
            const fit = getWindowFit(cat.scheduleTimes, prefs.windowStart, prefs.windowEnd);
            const mutedNow = prefs.windowEnabled && enabled && fit === "none";
            const partialNow = prefs.windowEnabled && enabled && fit === "partial";

            return (
              <li
                key={cat.id}
                className="flex items-start justify-between gap-3 rounded-2xl border p-3.5 transition-colors"
                style={{
                  background: enabled ? "rgba(10, 22, 48, 0.56)" : "rgba(6, 12, 28, 0.34)",
                  borderColor: mutedNow
                    ? "rgba(240, 228, 176, 0.3)"
                    : enabled
                      ? "rgba(255, 255, 255, 0.14)"
                      : "rgba(255, 255, 255, 0.08)",
                  opacity: enabled ? 1 : 0.72,
                }}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border"
                    style={{
                      background: enabled
                        ? "rgba(240, 228, 176, 0.12)"
                        : "rgba(255, 255, 255, 0.05)",
                      borderColor: enabled
                        ? "rgba(240, 228, 176, 0.3)"
                        : "rgba(255, 255, 255, 0.12)",
                      color: enabled ? "#f0e4b0" : "var(--color-fg-subtle)",
                    }}
                  >
                    <Icon size={15} strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#f5f2ea]">{cat.label}</p>
                    <p
                      className="mt-0.5 text-xs leading-relaxed"
                      style={{ color: "var(--color-fg-muted)" }}
                    >
                      {cat.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
                        style={{
                          borderColor: "rgba(255, 255, 255, 0.12)",
                          color: "var(--color-fg-subtle)",
                        }}
                      >
                        {cat.scheduleLabel}
                      </span>
                      {mutedNow ? (
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            borderColor: "rgba(240, 228, 176, 0.34)",
                            background: "rgba(240, 228, 176, 0.1)",
                            color: "#f0e4b0",
                          }}
                        >
                          Fora da janela
                        </span>
                      ) : partialNow ? (
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            borderColor: "rgba(143, 192, 230, 0.32)",
                            background: "rgba(90, 150, 214, 0.12)",
                            color: "#c2def4",
                          }}
                        >
                          Parcial na janela
                        </span>
                      ) : enabled && prefs.windowEnabled && fit === "all" ? (
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            borderColor: "rgba(162, 214, 191, 0.32)",
                            background: "rgba(130, 196, 168, 0.12)",
                            color: "#a2d6bf",
                          }}
                        >
                          Dentro da janela
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <CategorySwitch
                  checked={enabled}
                  onChange={(v) => handleToggleCategory(cat.id, v)}
                  disabled={isPending}
                  label={`${enabled ? "Desativar" : "Ativar"} ${cat.label}`}
                />
              </li>
            );
          })}
        </ul>

        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
          style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
        >
          <p className="text-xs" style={{ color: "var(--color-fg-muted)" }}>
            As alterações de janela e categorias passam a valer assim que você salvar.
          </p>
          <button
            type="button"
            onClick={() => save(prefs)}
            disabled={isPending || !dirty}
            className="btn-liquid-primary focus-gold inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-45"
          >
            <Check size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>{isPending ? "Salvando…" : "Salvar preferências"}</span>
          </button>
        </div>
      </FoldCard>
    </div>
  );
}
