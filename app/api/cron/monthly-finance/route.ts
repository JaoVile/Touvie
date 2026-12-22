import { todayBRTISO, tomorrowBRTISO } from "@/lib/datetime";
import { logEvent } from "@/lib/logger";
import {
  buildMonthlyComparisonText,
  openVieSummaryThread,
} from "@/lib/notifications/finance-summaries";
import {
  checkNotificationDelivery,
  getNowBRTMinutes,
  parseNotifyPreferences,
} from "@/lib/notifications/preferences";
import { notifyUser } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

function authorized(req: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const auth = req.headers.get("authorization");
  if (auth === `Bearer ${expected}`) return true;
  if (req.headers.get("x-cron-secret") === expected) return true;
  return false;
}

// Roda no último dia do mês. cron-job.org não tem "last day of month"
// nativo — agende como "28-31 21:00" + a checagem abaixo só envia se
// `hoje + 1 dia` for dia 1, garantindo execução única ao fim do mês
// real, sem depender de quantos dias o mês teve.
function isLastDayOfMonth(today: string, tomorrow: string): boolean {
  return tomorrow.slice(8, 10) === "01" && today.slice(0, 7) !== tomorrow.slice(0, 7);
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "1";

  const admin = createAdminClient();
  const today = todayBRTISO();
  const tomorrow = tomorrowBRTISO();

  if (!force && !isLastDayOfMonth(today, tomorrow)) {
    return NextResponse.json({ ok: true, sent: 0, reason: "not_last_day", today });
  }

  const { data: profiles, error: profilesErr } = await admin
    .from("profiles")
    .select(
      "id, notify_push, notify_telegram, notify_window_enabled, notify_window_start, notify_window_end, notify_categories",
    )
    .eq("notify_push", true);

  // Consulta que falha deixava `profiles` null e a rodada respondia
  // `ok: true, reason: "no_subscribers"` ANTES do logEvent — uma rodada
  // inteira sumia sem rastro. Formato espelhado do reminders-sweep.
  if (profilesErr) {
    logEvent({
      eventType: "cron",
      source: "cron/monthly-finance",
      status: "error",
      messagePreview: profilesErr.message,
    });
    return NextResponse.json({ error: profilesErr.message }, { status: 500 });
  }

  if (!profiles || profiles.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, reason: "no_subscribers" });
  }

  const nowMin = getNowBRTMinutes();
  let sent = 0;
  let skippedWindow = 0;
  let skippedCategory = 0;
  let threadsCreated = 0;
  let firstText: string | undefined;
  for (const p of profiles) {
    const check = checkNotificationDelivery(parseNotifyPreferences(p), "monthly_finance", nowMin);
    if (!check.allowed) {
      if (check.reason === "outside_window") skippedWindow += 1;
      else skippedCategory += 1;
      continue;
    }
    const summary = await buildMonthlyComparisonText(admin, p.id, today);
    if (!summary) continue;
    if (!firstText) firstText = summary.text;
    const sessionId = await openVieSummaryThread(admin, p.id, summary.title, summary.text);
    if (sessionId) threadsCreated += 1;
    try {
      const r = await notifyUser(admin, p.id, { text: summary.text, url: "/toube" });
      if (r.push > 0 || sessionId) sent += 1;
    } catch (err) {
      console.error(`notifyUser failed for ${p.id}:`, err);
    }
  }

  logEvent({
    userId: profiles[0]?.id ?? null,
    eventType: "cron",
    source: "cron/monthly-finance",
    status: sent > 0 || skippedWindow > 0 || skippedCategory > 0 ? "success" : "warning",
    messagePreview:
      firstText ??
      (skippedWindow > 0
        ? "Silenciado fora da janela de horário."
        : skippedCategory > 0
          ? "Categoria desativada pelo usuário."
          : undefined),
    metadata: {
      sent,
      threadsCreated,
      skippedWindow,
      skippedCategory,
      profiles: profiles.length,
      forced: force,
    },
  });

  return NextResponse.json({ ok: true, sent, threadsCreated, skippedWindow, skippedCategory });
}
