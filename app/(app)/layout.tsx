import { AmbientAura } from "@/components/AmbientAura";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { FloatingToube } from "@/components/FloatingToube";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MobileHeader } from "@/components/MobileHeader";
import { Nav } from "@/components/Nav";
import { PillarNav } from "@/components/PillarNav";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SoundscapeLayer } from "@/components/SoundscapeLayer";
import { FocusQuest } from "@/components/focus-quest/FocusQuest";
import { GlassSpotlight } from "@/components/motion";
import { startOfTodayBRTUTC } from "@/lib/datetime";
import { getUserClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  // getClaims (JWT verificado localmente, cacheado) em vez de getUser (RT de rede):
  // o middleware já revalidou a sessão neste request, então aqui é só o guard.
  const claims = await getUserClaims();
  if (!claims) redirect("/login");
  const userId = claims.sub;

  // Preferências do perfil numa query só (o layout roda em toda navegação
  // logada — não vale gastar dois round-trips). Se a coluna não existir
  // (migração pendente), cada feature cai no seu padrão em vez de quebrar.
  const prefs = await Promise.resolve(
    supabase
      .from("profiles")
      .select("focus_quest_enabled, nav_primary")
      .eq("id", userId)
      .maybeSingle(),
  )
    .then((r) => r.data)
    .catch(() => null);
  const focusEnabled = prefs?.focus_quest_enabled ?? false;
  const navPrimary = prefs?.nav_primary ?? null;

  let todayQuest = null;
  if (focusEnabled) {
    todayQuest = await Promise.resolve(
      supabase
        .from("focus_quests")
        .select("id, text, prompt, started_at, completed_at")
        .eq("user_id", userId)
        .gte("started_at", startOfTodayBRTUTC())
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    )
      .then((r) => r.data ?? null)
      .catch(() => null);
  }

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <AmbientAura />
      <GlassSpotlight />
      <SoundscapeLayer />
      {focusEnabled && <FocusQuest initial={todayQuest} />}
      <ScrollProgress />
      <Nav primary={navPrimary} />
      <div className="min-w-0 flex-1">
        <MobileHeader />
        <main className="mx-auto w-full max-w-6xl pt-1.5 pr-[max(0.75rem,env(safe-area-inset-right))] pb-[calc(4.75rem+env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] md:px-6 md:py-6 lg:px-10 lg:py-8">
          <PillarNav />
          {children}
        </main>
      </div>
      <FloatingToube />
      <InstallPrompt />
      <ConfirmProvider />
    </div>
  );
}
