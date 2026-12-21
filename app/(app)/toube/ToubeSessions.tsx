"use client";

import { confirmDialog, promptDialog } from "@/components/ConfirmDialog";
import { VieOrb } from "@/components/VieOrb";
import { LuminousType } from "@/components/motion";
import {
  Dumbbell,
  MessageSquare,
  MessageSquarePlus,
  MessagesSquare,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { type Message, ToubeConversation } from "./ToubeConversation";
import { createSession, deleteSession, renameSession } from "./sessions-actions";

type Session = { id: string; title: string | null; updated_at: string };

/**
 * Tela do Vie em Liquid Glass estilo messenger: sidebar de conversas persistente
 * no desktop (e gaveta no mobile), cabeçalho com orb vivo + status real e área de
 * chat com bolhas translúcidas e compositor em pílula.
 */
export function ToubeSessions({
  sessions: initialSessions,
  activeId,
  initial,
  initialSummary,
}: {
  sessions: Session[];
  activeId: string;
  initial: Message[];
  initialSummary?: string | null;
}) {
  const t = useTranslations("toube");
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [active, setActive] = useState(activeId);
  const [messages, setMessages] = useState<Message[]>(initial);
  const [summary, setSummary] = useState<string | null>(initialSummary ?? null);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [vieTyping, setVieTyping] = useState(false);
  const [, start] = useTransition();

  async function switchTo(id: string) {
    if (id === active || loading) {
      setDrawerOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/toube?session=${id}`);
      const data = await res.json();
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setSummary(data.summary ?? null);
      setActive(id);
      setVieTyping(false);
      setDrawerOpen(false);
    } finally {
      setLoading(false);
    }
  }

  async function novaConversa() {
    if (loading) return;
    setLoading(true);
    try {
      const { id } = await createSession();
      setSessions((s) => [{ id, title: null, updated_at: new Date().toISOString() }, ...s]);
      setMessages([]);
      setSummary(null);
      setActive(id);
      setVieTyping(false);
      setDrawerOpen(false);
    } finally {
      setLoading(false);
    }
  }

  async function rename(s: Session) {
    const novo = (
      await promptDialog({
        title: t("renameTitle"),
        message: t("renamePrompt"),
        defaultValue: s.title ?? "",
      })
    )?.trim();
    if (!novo) return;
    setSessions((list) => list.map((x) => (x.id === s.id ? { ...x, title: novo } : x)));
    start(() => {
      renameSession(s.id, novo);
    });
  }

  async function remove(s: Session) {
    const ok = await confirmDialog({
      title: t("deleteChatTitle"),
      message: t("deleteChatConfirm", { title: s.title ?? t("untitled") }),
      confirmLabel: t("deleteChatTitle"),
    });
    if (!ok) return;
    const rest = sessions.filter((x) => x.id !== s.id);
    setSessions(rest);
    start(() => {
      deleteSession(s.id);
    });
    if (s.id === active) {
      if (rest[0]) switchTo(rest[0].id);
      else novaConversa();
    }
  }

  const sessionListContent = (
    <>
      <div className="flex items-center justify-between gap-2 pb-2">
        <span className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[rgb(248_238_208_/_0.78)]">
          {t("chats")}
        </span>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          title={t("close")}
          aria-label={t("close")}
          className="focus-gold flex size-10 items-center justify-center rounded-full text-[rgb(226_234_250_/_0.78)] hover:bg-white/10 md:hidden"
        >
          <X className="size-4" />
        </button>
      </div>
      <button
        type="button"
        onClick={novaConversa}
        disabled={loading}
        className="btn-liquid-primary focus-gold mb-3 flex w-full items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
      >
        <MessageSquarePlus className="size-3.5" />
        {t("newChat")}
      </button>
      <ul
        className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain border-t pt-3 pr-0.5"
        style={{ borderColor: "rgb(255 255 255 / 0.08)" }}
      >
        {sessions.map((s) => {
          const isActive = s.id === active;
          return (
            <li
              key={s.id}
              className={`vie-session-item group flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm ${
                isActive ? "vie-session-item--active" : ""
              }`}
            >
              <MessageSquare
                aria-hidden="true"
                className="size-3.5 shrink-0"
                style={{
                  color: isActive ? "#f0e4b0" : "rgb(245 242 234 / 0.45)",
                }}
              />
              <button
                type="button"
                onClick={() => switchTo(s.id)}
                className="focus-gold min-w-0 flex-1 truncate rounded-sm text-left text-[13px] font-medium"
                style={{
                  color: isActive ? "#fffdf7" : "rgb(226 234 250 / 0.78)",
                }}
              >
                {s.title || t("untitled")}
              </button>
              <button
                type="button"
                onClick={() => rename(s)}
                title={t("renameTitle")}
                aria-label={t("renameTitle")}
                className="focus-gold flex size-8 shrink-0 items-center justify-center rounded-full opacity-70 transition-opacity focus-visible:opacity-100 md:size-auto md:p-1 md:opacity-0 md:group-hover:opacity-100"
                style={{ color: "rgb(226 234 250 / 0.72)" }}
              >
                <Pencil className="size-3.5 md:size-3" />
              </button>
              <button
                type="button"
                onClick={() => remove(s)}
                title={t("deleteChatTitle")}
                aria-label={t("deleteChatTitle")}
                className="focus-gold flex size-8 shrink-0 items-center justify-center rounded-full opacity-70 transition-opacity focus-visible:opacity-100 md:size-auto md:p-1 md:opacity-0 md:group-hover:opacity-100"
                style={{ color: "rgb(254 205 211 / 0.8)" }}
              >
                <Trash2 className="size-3" />
              </button>
            </li>
          );
        })}
        {sessions.length === 0 ? (
          <li className="px-2 py-6 text-center text-xs text-[rgb(226_234_250_/_0.65)]">
            {t("noChats")}
          </li>
        ) : null}
      </ul>
    </>
  );

  return (
    <section
      aria-label="Vie"
      className="vie-shell mx-auto grid h-[calc(100dvh-5.75rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[300px] w-full max-w-6xl overflow-hidden rounded-3xl md:h-[calc(100dvh-3.5rem)] md:min-h-[540px] md:grid-cols-[200px_1fr] md:rounded-[28px] lg:h-[calc(100dvh-4.5rem)] lg:grid-cols-[240px_1fr]"
    >
      {/* Sidebar de conversas (desktop) */}
      <aside className="vie-sidebar hidden min-h-0 flex-col p-3.5 md:flex">
        {sessionListContent}
      </aside>

      {/* Drawer de conversas (mobile) */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label={t("close")}
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
          />
          <aside className="vie-sidebar-drawer relative z-10 flex h-full w-[82vw] max-w-[300px] flex-col pt-[max(1rem,env(safe-area-inset-top))] pr-4 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
            {sessionListContent}
          </aside>
        </div>
      ) : null}

      {/* Painel principal estilo messenger */}
      <div className="flex min-h-0 min-w-0 flex-col">
        <header className="vie-header flex shrink-0 items-center gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title={t("chats")}
            aria-label={t("chats")}
            className="chip-liquid-glass focus-gold flex size-10 shrink-0 items-center justify-center rounded-full border text-[rgb(236_242_255_/_0.88)] md:hidden"
          >
            <MessagesSquare className="size-4" />
          </button>

          <VieOrb size="md" />

          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-base leading-tight font-semibold sm:text-[17px]">
              <LuminousType>Vie</LuminousType>
            </h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs leading-none">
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
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={novaConversa}
              disabled={loading}
              title={t("newChat")}
              aria-label={t("newChat")}
              className="chip-liquid-glass focus-gold flex size-10 items-center justify-center gap-1.5 rounded-full border text-xs font-medium text-[rgb(236_242_255_/_0.88)] disabled:opacity-40 sm:h-auto sm:w-auto sm:px-3 sm:py-2 md:hidden"
            >
              <MessageSquarePlus className="size-4 sm:size-3.5" />
              <span className="hidden sm:inline">{t("newChat")}</span>
            </button>
            <Link
              href="/toube/planos"
              title={t("planosCardTitle")}
              aria-label={t("planosCardTitle")}
              className="chip-liquid-glass focus-gold flex size-10 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold text-[#f0e4b0] sm:h-auto sm:w-auto sm:px-3 sm:py-2"
            >
              <Dumbbell className="size-3.5" />
              <span className="hidden sm:inline">{t("plans")}</span>
            </Link>
          </div>
        </header>

        <div className="min-h-0 flex-1">
          <ToubeConversation
            key={active}
            initial={messages}
            variant="page"
            sessionId={active}
            summary={summary}
            onSendingChange={setVieTyping}
          />
        </div>
      </div>
    </section>
  );
}
