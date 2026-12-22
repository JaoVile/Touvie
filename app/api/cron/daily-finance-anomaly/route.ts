import { todayBRTISO } from "@/lib/datetime";
import { logEvent } from "@/lib/logger";
import { buildDailyAnomalyText, openVieSummaryThread } from "@/lib/notifications/finance-summaries";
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

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const today = todayBRTISO();
  const { data: profiles, error } = await admin
    .from("profiles")
    .select(
      "id, notify_push, notify_window_enabled, notify_window_start, notify_window_end, notify_categories",
    )
    .eq("notify_push", true);

  if (error) {
    logEvent({
      eventType: "cron",
      source: "cron/daily-finance-anomaly",
      status: "error",
      messagePreview: error.message,
    });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const nowMin = getNowBRTMinutes();
  let sent = 0;
  let threadsCreated = 0;
  for (const p of profiles ?? []) {
    const check = checkNotificationDelivery(parseNotifyPreferences(p), "monthly_finance", nowMin);
    if (!check.allowed) continue;
    const alert = await buildDailyAnomalyText(admin, p.id, today);
    if (!alert) continue;
    const sessionId = await openVieSummaryThread(admin, p.id, alert.title, alert.text);
    if (sessionId) threadsCreated += 1;
    try {
      const r = await notifyUser(admin, p.id, { text: alert.text, url: "/toube" });
      if (r.push > 0 || sessionId) sent += 1;
    } catch (err) {
      console.error(`anomaly notifyUser failed for ${p.id}:`, err);
    }
  }

  return NextResponse.json({ ok: true, sent, threadsCreated });
}
