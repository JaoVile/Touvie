"use client";

import type { Message } from "@/app/(app)/toube/ToubeConversation";
import { createSession, deleteSession } from "@/app/(app)/toube/sessions-actions";
import { confirmDialog } from "@/components/ConfirmDialog";
import { VieOrb } from "@/components/VieOrb";
import { MotionIcon, useMotionDisabled } from "@/components/motion";
import { hapticImpact } from "@/lib/haptics";
import { Dumbbell, MessageSquarePlus, MessagesSquare, Sparkles, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// O miolo do chat (ToubeConversation, ~918 linhas + libs do Toube) só monta quando
// o painel abre no clique — que já dispara fetch. Carregar sob demanda tira todo
// esse JS do first-load de TODA página logada (o FloatingToube vive no layout).
const ToubeConversation = dynamic(
  () => import("@/app/(app)/toube/ToubeConversation").then((m) => m.ToubeConversation),
  { ssr: false },
);

type SessionLite = { id: string; title: string | null };

/**
 * O Toube em toda parte: bolha fixa → painel lateral com a MESMA conversa da
 * página /toube. Montado no layout do (app), então sobrevive à navegação — dá
 * pra conversar enquanto usa o app e ver a página atualizar quando ele age.
 * Não aparece em /toube* (lá já é o chat) nem no /diario (o assistente não
 * paira sobre o diário).
 */
export function FloatingToube() {
  const t = useTranslations("toube");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [view, setView] = useState<"chat" | "list">("chat");
  const [sessions, setSessions] = useState<SessionLite[]>([]);
  const [vieTyping, setVieTyping] = useState(false);
  const [orbCompact, setOrbCompact] = useState(false);
  const motionDisabled = useMotionDisabled();
  const lastScrollY = useRef(0);
  const expandTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open) return;
    if (motionDisabled) {
      setOrbCompact(false);
      return;
    }
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const delta = y - lastScrollY.current;
        lastScrollY.current = y;
        if (y <= 32 || delta < -6) {
          setOrbCompact(false);
          if (expandTimer.current) clearTimeout(expandTimer.current);
          return;
        }
        if (delta > 6 && y > 36) {
          setOrbCompact(true);
          if (expandTimer.current) clearTimeout(expandTimer.current);
          expandTimer.current = setTimeout(() => setOrbCompact(false), 950);
        }
      });
    };
    lastScrollY.current = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (expandTimer.current) clearTimeout(expandTimer.current);
    };
  }, [open, motionDisabled]);

  // Oculta em /toube, /toube/* e /diario (não em rotas futuras tipo /toubeXYZ).
  if (
    pathname === "/toube" ||
    pathname.startsWith("/toube/") ||
    pathname === "/diario" ||
    pathname.startsWith("/diario/")
  ) {
    return null;
  }

  async function openPanel() {
    hapticImpact("light");
    setOpen(true);
    if (messages !== null) return; // histórico já carregado nesta sessão
    try {
      const res = await fetch("/api/toube");
      const data = await res.json();
      setSessionId(typeof data.sessionId === "string" ? data.sessionId : "");
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setSummary(data.summary ?? null);
    } catch {
      setLoadError(true);
      setMessages([]);
    }
  }

  // Fechar INVALIDA o cache: a conversa do painel é salva em toube_messages, então
  // reabrir refaz o fetch e mostra as mensagens novas (senão o painel remonta stale).
  function closePanel() {
    setOpen(false);
    setMessages(null);
    setSummary(null);
    setLoadError(false);
    setView("chat");
    setVieTyping(false);
  }

  async function openList() {
    setView("list");
    try {
      const res = await fetch("/api/toube/sessions");
      const data = await res.json();
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch {
      setSessions([]);
    }
  }

  async function loadSession(id?: string) {
    try {
      const res = await fetch(id ? `/api/toube?session=${id}` : "/api/toube");
      const data = await res.json();
      setSessionId(typeof data.sessionId === "string" ? data.sessionId : (id ?? ""));
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setSummary(data.summary ?? null);
    } catch {
      setMessages([]);
    }
    setView("chat");
  }

  async function novaConversa() {
    const { id } = await createSession();
    setSessionId(id);
    setMessages([]);
    setSummary(null);
    setView("chat");
  }

  async function removeSession(id: string) {
    const ok = await confirmDialog({
      title: t("deleteChatTitle"),
      message: t("deleteThisChatConfirm"),
      confirmLabel: t("deleteChatTitle"),
    });
    if (!ok) return;
    await deleteSession(id);
    setSessions((s) => s.filter((x) => x.id !== id));
    if (id === sessionId) await loadSession(); // caiu a ativa → recarrega a atual
  }

  return (
    <>
      {!open ? (
        <button
          type="button"
          onClick={openPanel}
          title={t("openPanel")}
          aria-label={t("openPanel")}
          className={`toube-orb focus-gold fixed right-[max(0.875rem,env(safe-area-inset-right))] bottom-[calc(4.65rem+env(safe-area-inset-bottom))] z-40 flex size-11 items-center justify-center overflow-hidden rounded-full md:hidden ${
            orbCompact
              ? "translate-y-2 scale-[0.76] opacity-55"
              : "translate-y-0 scale-100 opacity-100"
          }`}
        >
          <span aria-hidden="true" className="toube-orb__layer toube-orb__layer--a" />
          <span aria-hidden="true" className="toube-orb__layer toube-orb__layer--b" />
          <span aria-hidden="true" className="toube-orb__core" />
          <span className="relative z-10 text-[#fffdf7] drop-shadow-[0_1px_4px_rgba(8,12,28,0.55)]">
            <MotionIcon preset="star">
              <Sparkles className="size-4.5 sm:size-5" />
            </MotionIcon>
          </span>
        </button>
      ) : null}

      {open ? (
        <aside className="toube-panel fixed right-0 bottom-0 left-0 z-50 flex h-[92dvh] flex-col overflow-hidden overscroll-contain rounded-t-3xl pb-[env(safe-area-inset-bottom)] md:top-4 md:right-4 md:bottom-4 md:left-auto md:h-auto md:w-[400px] md:rounded-3xl md:pb-0">
          <header className="vie-header flex shrink-0 items-center gap-2.5 px-3.5 py-2.5">
            <VieOrb size="sm" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="gradient-text text-sm leading-tight font-semibold">Vie</span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-none">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    vieTyping ? "vie-status-dot--typing" : "vie-status-dot"
                  }`}
                />
                <span
                  style={{
                    color: vieTyping ? "#f0e4b0" : "rgb(154 212 186 / 0.95)",
                  }}
                >
                  {vieTyping ? t("typingShort") : t("online")}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={view === "list" ? () => setView("chat") : openList}
              title={t("chats")}
              aria-label={t("chats")}
              className="chip-liquid-glass focus-gold flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium sm:min-h-0 sm:min-w-0"
              style={{
                color: "var(--color-fg-muted)",
              }}
            >
              <MessagesSquare className="size-3.5 sm:size-3" />
              <span className="hidden sm:inline">{t("chats")}</span>
            </button>
            <Link
              href="/toube/planos"
              onClick={closePanel}
              title={t("plans")}
              aria-label={t("plans")}
              className="chip-liquid-glass focus-gold flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium sm:min-h-0 sm:min-w-0"
              style={{
                color: "var(--color-accent)",
              }}
            >
              <Dumbbell className="size-3.5 sm:size-3" />
              <span className="hidden sm:inline">{t("plans")}</span>
            </Link>
            <button
              type="button"
              onClick={closePanel}
              title={t("close")}
              aria-label={t("close")}
              className="focus-gold flex size-10 items-center justify-center rounded-full transition-colors hover:bg-white/10 sm:size-auto sm:p-1.5"
              style={{ color: "var(--color-fg-muted)" }}
            >
              <X className="size-4" />
            </button>
          </header>

          <div className="min-h-0 flex-1 px-2 pb-2">
            {view === "list" ? (
              <div className="flex flex-col gap-1 overflow-y-auto py-2">
                <button
                  type="button"
                  onClick={novaConversa}
                  className="btn-liquid-primary mb-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold"
                >
                  <MessageSquarePlus className="size-4" />
                  {t("newChat")}
                </button>
                {sessions.map((s) => (
                  <div key={s.id} className="group flex items-center gap-1 rounded-lg px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => loadSession(s.id)}
                      className="focus-gold min-w-0 flex-1 truncate rounded-sm text-left text-sm"
                      style={{ color: "var(--color-fg-muted)" }}
                    >
                      {s.title || t("untitled")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSession(s.id)}
                      title={t("deleteChatTitle")}
                      className="focus-gold shrink-0 rounded-sm opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                      style={{ color: "var(--color-fg-subtle)" }}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
                {sessions.length === 0 ? (
                  <p
                    className="px-2 py-4 text-center text-xs"
                    style={{ color: "var(--color-fg-muted)" }}
                  >
                    {t("noChats")}
                  </p>
                ) : null}
              </div>
            ) : messages === null ? (
              <p className="py-10 text-center text-sm" style={{ color: "var(--color-fg-muted)" }}>
                {t("loadingChat")}
              </p>
            ) : (
              <>
                {loadError ? (
                  <p className="px-2 pt-2 text-xs" style={{ color: "var(--color-fg-muted)" }}>
                    {t("historyFailed")}
                  </p>
                ) : null}
                <ToubeConversation
                  initial={messages}
                  variant="panel"
                  sessionId={sessionId}
                  summary={summary}
                  onSendingChange={setVieTyping}
                />
              </>
            )}
          </div>
        </aside>
      ) : null}
    </>
  );
}
