import { defaultAccountId } from "@/app/(app)/financas/core";
import { logEvent } from "@/lib/logger";
import { isPluggyConfigured, syncPluggyForUser } from "@/lib/pluggy";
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

  if (!isPluggyConfigured()) {
    return NextResponse.json({ ok: true, skipped: "not_configured" });
  }

  const admin = createAdminClient();
  let userId = process.env.PLUGGY_USER_ID?.trim() || null;

  if (!userId) {
    const { data: profiles } = await admin.from("profiles").select("id").limit(2);
    if (profiles?.length === 1) userId = profiles[0].id as string;
  }

  if (!userId) {
    return NextResponse.json({
      ok: true,
      skipped: "missing_pluggy_user_id",
    });
  }

  try {
    const accountId = await defaultAccountId({ supabase: admin, userId });
    const result = await syncPluggyForUser(admin, userId, accountId, 30);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "sync_failed";
    logEvent({
      eventType: "cron",
      source: "cron/sync-pluggy",
      status: "error",
      messagePreview: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
