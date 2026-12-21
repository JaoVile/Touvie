"use server";

import { ALL_DEFAULTS } from "@/lib/notification-defaults";
import {
  DEFAULT_NOTIFY_PREFERENCES,
  type NotificationPreferences,
  parseNotifyPreferences,
  sanitizeNotifyPreferencesInput,
} from "@/lib/notifications/preferences";
import { createClient } from "@/lib/supabase/server";
import { deleteWebhook, getWebhookInfo, setWebhook } from "@/lib/telegram";
import { revalidatePath } from "next/cache";
import { saveReminderCore } from "./core";

// ─── Preferências (janela ativa + categorias + canais) ───────────────────────

export type NotificationDevice = {
  id: string;
  endpoint: string;
  user_agent: string | null;
  created_at: string;
};

export type RoutineBlockLite = {
  id: string;
  time_slot: string;
  title: string;
  emoji: string | null;
};

export type NotificationSetup = {
  prefs: NotificationPreferences;
  notifyPush: boolean;
  notifyTelegram: boolean;
  telegramConnected: boolean;
  devices: NotificationDevice[];
  routineBlocks: RoutineBlockLite[];
};

export async function getNotificationSetup(): Promise<NotificationSetup> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      prefs: DEFAULT_NOTIFY_PREFERENCES,
      notifyPush: true,
      notifyTelegram: true,
      telegramConnected: false,
      devices: [],
      routineBlocks: [],
    };
  }

  const [profileRes, devicesRes, routineRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "notify_push, notify_telegram, telegram_chat_id, notify_window_enabled, notify_window_start, notify_window_end, notify_categories",
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("push_subscriptions")
      .select("id, endpoint, user_agent, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("routine_daily")
      .select("id, time_slot, title, emoji")
      .eq("user_id", user.id)
      .order("time_slot", { ascending: true }),
  ]);

  const prof = profileRes.data;
  return {
    prefs: parseNotifyPreferences(prof),
    notifyPush: prof?.notify_push ?? true,
    notifyTelegram: prof?.notify_telegram ?? true,
    telegramConnected: Boolean(prof?.telegram_chat_id),
    devices: (devicesRes.data ?? []) as NotificationDevice[],
    routineBlocks: (routineRes.data ?? []) as RoutineBlockLite[],
  };
}

export async function saveNotifyPreferences(
  input: NotificationPreferences,
): Promise<{ ok?: boolean; error?: string; prefs?: NotificationPreferences }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const parsed = sanitizeNotifyPreferencesInput(input);
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase
    .from("profiles")
    .update({
      notify_window_enabled: parsed.data.windowEnabled,
      notify_window_start: parsed.data.windowStart,
      notify_window_end: parsed.data.windowEnd,
      notify_categories: parsed.data.categories,
    })
    .eq("id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/notificacoes");
  revalidatePath("/config");
  revalidatePath("/rotina");
  return { ok: true, prefs: parsed.data };
}

// ─── Lembretes (user_reminders) ─────────────────────────────────────────────────

/**
 * Cria um lembrete: DIÁRIO (todo dia no mesmo horário) ou de UMA VEZ SÓ (quando
 * vem `on_date`). O cron `reminders-sweep` varre `user_reminders` ativos e
 * entrega pelo Telegram (se o dono tiver `telegram_chat_id`; o de 'once' se
 * autodesativa após disparar). RLS garante que só o próprio dono insere pra si.
 * Retorna `warning` quando o Telegram não está conectado (lembrete criado, mas
 * não chega até vincular em Config → Telegram).
 */
export async function saveReminder(
  fd: FormData,
): Promise<{ ok?: boolean; error?: string; warning?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const res = await saveReminderCore(
    { supabase, userId: user.id },
    {
      message: fd.get("message")?.toString(),
      at_time: fd.get("at_time")?.toString(),
      on_date: fd.get("on_date")?.toString() || undefined,
      area: fd.get("area")?.toString() || undefined,
    },
  );
  if (res.error) return { error: res.error };
  revalidatePath("/notificacoes");
  return res;
}

// ─── Logs ─────────────────────────────────────────────────────────────────────

export type AppLog = {
  id: string;
  user_id: string | null;
  created_at: string;
  event_type: "cron" | "webhook" | "api" | "system";
  source: string;
  status: "success" | "error" | "warning";
  message_preview: string | null;
  metadata: Record<string, unknown> | null;
};

export type LogPeriod = "hoje" | "semana" | "mes";

function periodStart(period: LogPeriod): string {
  const now = new Date();
  if (period === "hoje") {
    const base = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 0, 0),
    );
    if (now.getUTCHours() < 3) base.setUTCDate(base.getUTCDate() - 1);
    return base.toISOString();
  }
  const d = new Date(now);
  d.setDate(d.getDate() - (period === "semana" ? 7 : 30));
  return d.toISOString();
}

export async function getLogs(period: LogPeriod): Promise<AppLog[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("app_logs")
    .select("*")
    .gte("created_at", periodStart(period))
    .order("created_at", { ascending: false })
    .limit(500);

  return (data ?? []) as AppLog[];
}

// ─── Templates ────────────────────────────────────────────────────────────────

export type NotificationTemplate = {
  id: string;
  key: string;
  name: string;
  content: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export async function getTemplates(): Promise<NotificationTemplate[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase.from("notification_templates").select("*").order("key");

  return (data ?? []) as NotificationTemplate[];
}

export async function updateTemplate(id: string, content: string, name: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  await supabase
    .from("notification_templates")
    .update({ content, name, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/notificacoes");
}

export async function toggleTemplate(id: string, isActive: boolean): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  await supabase
    .from("notification_templates")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/notificacoes");
}

export async function seedTemplates(): Promise<{ created: number; skipped: number }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: existing } = await supabase.from("notification_templates").select("key");

  const existingKeys = new Set((existing ?? []).map((r: { key: string }) => r.key));
  const toInsert = ALL_DEFAULTS.filter((t) => !existingKeys.has(t.key));

  if (toInsert.length > 0) {
    await supabase
      .from("notification_templates")
      .insert(toInsert.map((t) => ({ key: t.key, name: t.name, content: t.content })));
  }

  revalidatePath("/notificacoes");
  return { created: toInsert.length, skipped: existingKeys.size };
}

// ─── Webhook ──────────────────────────────────────────────────────────────────

export type WebhookStatus = {
  url: string;
  pending_update_count: number;
  last_error_message?: string;
};

export async function getWebhookStatus(): Promise<WebhookStatus | null> {
  try {
    const info = await getWebhookInfo();
    return {
      url: info.url,
      pending_update_count: info.pending_update_count,
      last_error_message: info.last_error_message,
    };
  } catch {
    return null;
  }
}

export async function registerWebhook(): Promise<{ ok: boolean; url: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://touvie.vercel.app");
  const webhookUrl = `${appUrl}/api/telegram/webhook`;

  try {
    await setWebhook(webhookUrl);
    return { ok: true, url: webhookUrl };
  } catch (err) {
    return { ok: false, url: webhookUrl, error: String(err) };
  }
}

export async function unregisterWebhook(): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  try {
    await deleteWebhook();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
