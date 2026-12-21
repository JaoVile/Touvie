import { Reveal } from "@/components/Reveal";
import { CardHead } from "@/components/glass/CardHead";
import { FoldCard } from "@/components/glass/FoldCard";
import { GradientHeader } from "@/components/glass/GradientHeader";
import { addDaysISO, todayBRTISO } from "@/lib/datetime";
import { parseNotifyPreferences } from "@/lib/notifications/preferences";
import { getUserClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import {
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  LayoutList,
  type LucideIcon,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { DailyForm } from "./DailyForm";
import { DailyList } from "./DailyList";
import { WeeklyGrid } from "./WeeklyGrid";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ tab?: "diaria" | "semanal" }>;

export default async function RotinaPage({ searchParams }: { searchParams: SearchParams }) {
  const { tab = "diaria" } = await searchParams;
  const supabase = await createClient();
  const userId = (await getUserClaims())!.sub;
  const today = todayBRTISO();
  const since90 = addDaysISO(today, -90);

  const [daily, weekly, completionsRes, notifyRes] = await Promise.all([
    supabase
      .from("routine_daily")
      .select("*")
      .eq("user_id", userId)
      .order("time_slot", { ascending: true }),
    supabase
      .from("routine_weekly")
      .select("*")
      .eq("user_id", userId)
      .order("weekday", { ascending: true }),
    supabase
      .from("routine_completions")
      .select("routine_id, completed_on")
      .eq("user_id", userId)
      .gte("completed_on", since90)
      .order("completed_on", { ascending: false }),
    supabase
      .from("profiles")
      .select("notify_window_enabled, notify_window_start, notify_window_end, notify_categories")
      .eq("id", userId)
      .maybeSingle(),
  ]);

  const notifyPrefs = parseNotifyPreferences(notifyRes.data);

  const completions = completionsRes.data ?? [];
  const completedToday = new Set(
    completions.filter((c) => c.completed_on === today).map((c) => c.routine_id),
  );

  // Group by routine_id for streak calculation
  const byRoutine: Record<string, Set<string>> = {};
  for (const c of completions) {
    if (!byRoutine[c.routine_id]) byRoutine[c.routine_id] = new Set();
    byRoutine[c.routine_id].add(c.completed_on);
  }

  const streaks: Record<string, number> = {};
  for (const [routineId, dates] of Object.entries(byRoutine)) {
    streaks[routineId] = computeStreak(dates, today);
  }

  return (
    <>
      <Reveal>
        <GradientHeader
          icon={CalendarDays}
          eyebrow="Ritmo · Semana"
          title="Rotina"
          subtitle="Como o seu dia e semana devem fluir."
        />
      </Reveal>

      <div
        className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b"
        style={{ borderColor: "var(--color-border)" }}
      >
        <TabLink href="/rotina?tab=diaria" active={tab === "diaria"} label="Diária" icon={Sun} />
        <TabLink
          href="/rotina?tab=semanal"
          active={tab === "semanal"}
          label="Semanal"
          icon={CalendarRange}
        />
      </div>

      {tab === "diaria" ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <Reveal className="h-full">
            <FoldCard>
              <CardHead icon={LayoutList} title="Blocos do dia" />
              <DailyList
                blocks={daily.data ?? []}
                completedToday={[...completedToday]}
                streaks={streaks}
                todayISO={today}
                windowFilter={{
                  enabled: notifyPrefs.windowEnabled,
                  start: notifyPrefs.windowStart,
                  end: notifyPrefs.windowEnd,
                }}
              />
            </FoldCard>
          </Reveal>
          <Reveal className="h-full" delay={80}>
            <FoldCard>
              <CardHead icon={CalendarPlus} title="Novo bloco" />
              <DailyForm />
            </FoldCard>
          </Reveal>
        </div>
      ) : (
        <Reveal>
          <WeeklyGrid blocks={weekly.data ?? []} />
        </Reveal>
      )}
    </>
  );
}

function computeStreak(dates: Set<string>, today: string): number {
  let current = today;
  let streak = 0;
  if (!dates.has(current)) current = addDaysISO(current, -1);
  while (dates.has(current)) {
    streak++;
    current = addDaysISO(current, -1);
  }
  return streak;
}

function TabLink({
  href,
  active,
  label,
  icon: Icon,
}: { href: string; active: boolean; label: string; icon: LucideIcon }) {
  return (
    <Link
      href={href}
      className="group relative flex min-h-[44px] items-center gap-2 whitespace-nowrap px-4 py-2.5 text-eyebrow font-semibold uppercase tracking-[0.1em] transition-colors"
      style={{ color: active ? "var(--color-accent)" : "var(--color-fg-subtle)" }}
    >
      <Icon size={14} strokeWidth={1.75} />
      {label}
      {active ? (
        <span
          className="absolute inset-x-0 bottom-0 h-0.5"
          style={{
            background:
              "linear-gradient(90deg, var(--color-accent), color-mix(in srgb, var(--color-accent) 8%, transparent) 92%)",
          }}
        />
      ) : null}
    </Link>
  );
}
