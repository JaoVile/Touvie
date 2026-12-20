import { PageGlyphs } from "@/components/PageGlyphs";
import { getUserClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "./ToubeConversation";
import { ToubeSessions } from "./ToubeSessions";

export const dynamic = "force-dynamic";

export default async function ToubePage() {
  const supabase = await createClient();
  const userId = (await getUserClaims())!.sub;

  // Sessão ativa: a mais recente DA WEB, ou cria uma se o usuário não tem
  // nenhuma. Filtro por source evita cair no fio do Telegram (webhook bumpa
  // updated_at a cada mensagem — ver migration 0039).
  let { data: sess } = await supabase
    .from("toube_sessions")
    .select("id, summary")
    .eq("user_id", userId)
    .eq("source", "web")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!sess) {
    const { data: created } = await supabase
      .from("toube_sessions")
      .insert({ user_id: userId, source: "web" })
      .select("id, summary")
      .single();
    sess = created;
  }
  const sessionId = sess?.id ?? "";

  const [{ data: rows }, { data: sessions }] = await Promise.all([
    supabase
      .from("toube_messages")
      .select("id, role, content, created_at")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true }),
    supabase
      .from("toube_sessions")
      .select("id, title, updated_at")
      .eq("user_id", userId)
      .eq("source", "web")
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);

  const initial = (rows ?? []) as Message[];

  return (
    <>
      <PageGlyphs variant="editorial" />
      <ToubeSessions
        sessions={sessions ?? []}
        activeId={sessionId}
        initial={initial}
        initialSummary={sess?.summary ?? null}
      />
    </>
  );
}
