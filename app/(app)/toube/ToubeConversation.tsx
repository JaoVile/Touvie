"use client";

import { VieOrb } from "@/components/VieOrb";
import { LuminousType } from "@/components/motion";
import { useMotionDisabled } from "@/components/motion/useMotionEnabled";
import { hapticImpact } from "@/lib/haptics";
import { EMPTY_PLAN, type Plan } from "@/lib/planos-draft";
import { DESTRUCTIVE_ACTIONS, type ToubeAction } from "@/lib/toube";
import { toubeVoice } from "@/lib/toube-voice";
import {
  ArrowUp,
  Check,
  Dumbbell,
  Mic,
  Paperclip,
  Pencil,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { ClipboardEvent, KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { executeToubeAction } from "./actions";
import { PlanPreview } from "./planos/PlanPreview";
import { criarProgramaCompleto } from "./planos/actions";

type Proposal = {
  action: ToubeAction;
  args: Record<string, unknown>;
  status: "pending" | "running" | "done" | "cancelled" | "error";
  error?: string;
  note?: string;
};

export type Message = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  created_at?: string;
  proposals?: Proposal[];
};

function DoubleCheckIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 16 11"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M11.045 0.584961L11.9883 1.52829L5.85833 7.65829L2.55833 4.35829L3.50167 3.41496L5.85833 5.77163L11.045 0.584961ZM14.345 0.584961L15.2883 1.52829L9.15833 7.65829L8.215 6.71496L14.345 0.584961ZM9.15833 9.54496L5.85833 6.24496L6.80167 5.30163L9.15833 7.65829L14.345 2.47163L15.2883 3.41496L9.15833 9.54496Z" />
    </svg>
  );
}

function formatMessageTime(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function dayKey(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatDayLabel(iso: string, todayLabel: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return todayLabel;
  const now = new Date();
  if (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  ) {
    return todayLabel;
  }
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}

type Attachment = { kind: string; name: string; text: string };

/** Converte as propostas cruas do POST /api/toube pro shape da UI. */
function parseProposals(data: { proposals?: unknown }): Proposal[] | undefined {
  return Array.isArray(data.proposals)
    ? (data.proposals as { action: ToubeAction; args: Record<string, unknown> }[]).map((p) => ({
        action: p.action,
        args: p.args,
        status: "pending" as const,
      }))
    : undefined;
}

type T = ReturnType<typeof useTranslations>;

function proposalLabel(p: Proposal, t: T): string {
  const title = String(p.args.title ?? p.args.titulo ?? "");
  const alvo = title ? ` "${title}"` : "";
  switch (p.action) {
    case "criar_meta":
      return `${t("prop.createGoal")}${alvo}${p.args.target_date ? t("prop.due", { d: String(p.args.target_date) }) : ""}`;
    case "editar_meta":
      return `${t("prop.editGoal")}${alvo}`;
    case "concluir_meta":
      return `${t("prop.completeGoal")}${alvo}`;
    case "deletar_meta":
      return `${t("prop.deleteGoal")}${alvo}`;
    case "criar_tarefa":
      return `${t("prop.createTask")}${alvo}${p.args.due_date ? t("prop.by", { d: String(p.args.due_date) }) : ""}`;
    case "concluir_tarefa":
      return `${t("prop.completeTask")}${alvo}`;
    case "deletar_tarefa":
      return `${t("prop.deleteTask")}${alvo}`;
    case "lancar_transacao": {
      const tipo = t(p.args.kind === "income" ? "prop.income" : "prop.expense");
      const desc = p.args.descricao ? ` · ${String(p.args.descricao)}` : "";
      return `${t("prop.amount", { tipo, valor: String(p.args.valor ?? "") })}${desc}`;
    }
    case "adicionar_bloco_rotina":
      return t("prop.routine", {
        titulo: String(p.args.titulo ?? ""),
        hora: String(p.args.hora ?? ""),
      });
    case "criar_lembrete": {
      const msg = String(p.args.mensagem ?? "");
      const hora = String(p.args.hora ?? "");
      return p.args.recorrente
        ? t("prop.reminderDaily", { msg, hora })
        : p.args.data
          ? t("prop.reminderOn", { msg, hora, data: String(p.args.data) })
          : t("prop.reminderNext", { msg, hora });
    }
    case "criar_nota":
      return t("prop.note", { titulo: String(p.args.titulo ?? "") });
    case "registrar_medida": {
      const corpo = p.args.peso ? `${String(p.args.peso)}kg` : t("prop.body");
      const cintura = p.args.cintura_cm ? t("prop.waist", { v: String(p.args.cintura_cm) }) : "";
      return `${t("prop.measure", { corpo })}${cintura}`;
    }
    case "logar_serie":
      return `${t("prop.series", {
        ex: String(p.args.exercicio ?? t("prop.exercise")),
        carga: String(p.args.carga ?? ""),
        reps: String(p.args.reps ?? ""),
      })}${p.args.rpe ? ` @RPE${String(p.args.rpe)}` : ""}`;
  }
}

// Onde a ação aterrissa — pra confirmação certa depois de executar.
function doneModule(action: ToubeAction, t: T): string {
  if (action === "lancar_transacao") return t("modules.finances");
  if (action === "adicionar_bloco_rotina") return t("modules.routine");
  if (action === "criar_lembrete") return t("modules.notifications");
  if (action === "criar_nota") return t("modules.notes");
  if (action === "registrar_medida") return t("modules.diet");
  if (action === "logar_serie") return t("modules.workout");
  return t("modules.goals");
}

/**
 * O miolo do chat do Toube — usado pela página /toube (variant="page") e pelo
 * painel flutuante (variant="panel"). Além do texto: áudio (Whisper → preenche o
 * campo pra revisar) e anexo (imagem "vista" por visão / PDF / txt → entra como
 * bloco [ANEXO] na próxima mensagem). Ação confirmada → router.refresh() pra
 * página ao lado atualizar ao vivo.
 */
export function ToubeConversation({
  initial,
  variant,
  sessionId,
  summary,
  onSendingChange,
}: {
  initial: Message[];
  variant: "page" | "panel";
  sessionId: string;
  // Resumo rolante da sessão (Task 1/3) — quando presente, vira uma bolha fixa
  // no topo da lista pra dar contexto do que já rolou antes da poda.
  summary?: string | null;
  onSendingChange?: (sending: boolean) => void;
}) {
  const router = useRouter();
  const t = useTranslations("toube");
  const motionDisabled = useMotionDisabled();
  const [messages, setMessages] = useState<Message[]>(initial);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const [attachment, setAttachment] = useState<Attachment>();
  const [attaching, setAttaching] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micOk, setMicOk] = useState(true);
  // Modo Plano (toggle ao lado dos anexos): a conversa passa a montar um plano
  // de treino — mesmo cérebro/rascunho da página /toube/planos.
  const [planMode, setPlanMode] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [committing, setCommitting] = useState(false);
  const [planDone, setPlanDone] = useState<string>();
  // Histórico SÓ do diálogo do modo Plano (separado da conversa normal do Toube),
  // pra o construtor lembrar as perguntas/respostas — "quantos dias?" → "4".
  const [planHistory, setPlanHistory] = useState<{ role: "user" | "assistant"; content: string }[]>(
    [],
  );
  const [loadingPlan, setLoadingPlan] = useState(false); // trava síncrona do toggle
  const [startingRec, setStartingRec] = useState(false); // trava síncrona do mic
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const busy = sending || transcribing || attaching || committing || loadingPlan;

  // Auto-grow do textarea do composer: 1 linha em repouso, cresce com o texto
  // até o teto de 160px (= max-h-40). Overflow fica escondido abaixo do teto —
  // com rows fixo o browser renderiza scrollbar interna (setinhas) e corta o texto.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = input ? Math.min(el.scrollHeight, 160) : 36;
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = input && el.scrollHeight > 160 ? "auto" : "hidden";
  }, [input]);

  // Voz do Toube (TTS do navegador). Sincroniza suporte/estado só no cliente
  // (evita mismatch de hydration) e corta a fala ao desmontar (fechar painel /
  // trocar de rota) — senão ele continua falando sozinho.
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  // Edição de mensagem enviada (estilo Gemini): índice da msg em edição + rascunho.
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  useEffect(() => {
    setVoiceSupported(toubeVoice.supported);
    setVoiceOn(toubeVoice.enabled);
    return () => toubeVoice.stop();
  }, []);

  function toggleVoice() {
    const next = !voiceOn;
    toubeVoice.setEnabled(next);
    setVoiceOn(next);
    // Feedback imediato ao ligar (e destrava o autoplay dentro do gesto do clique).
    if (next) void toubeVoice.speak(t("voiceOnSpoken"));
  }

  async function togglePlanMode() {
    if (busy || recording) return;
    const next = !planMode;
    setPlanMode(next);
    if (next) {
      setPlanHistory([]); // sessão de plano nova começa sem histórico
      setPlanDone(undefined); // não deixa banner "✓ criado" grudado no plano novo
    }
    if (next && plan === null) {
      setLoadingPlan(true);
      try {
        const res = await fetch("/api/toube/planos");
        const data = await res.json();
        setPlan(res.ok && data.plan ? data.plan : EMPTY_PLAN);
      } catch {
        setPlan(EMPTY_PLAN);
      } finally {
        setLoadingPlan(false);
      }
    }
  }

  async function commitPlan() {
    if (busy) return;
    setCommitting(true);
    setError(undefined);
    try {
      const res = await criarProgramaCompleto();
      if (res.error) throw new Error(res.error);
      setPlanDone(t("planCreated"));
      setPlan(EMPTY_PLAN); // o rascunho fechou; o próximo começa do zero
      setPlanHistory([]);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errProgram"));
    } finally {
      setCommitting(false);
    }
  }

  useEffect(() => {
    setMicOk(typeof window !== "undefined" && "MediaRecorder" in window);
  }, []);

  // Desmontou gravando (fechou o painel / navegou)? Para o mic NA HORA e libera
  // o stream — senão o navegador segue capturando até o teto de 60s.
  useEffect(() => {
    return () => {
      clearTimeout(stopTimerRef.current);
      const rec = recRef.current;
      if (rec?.state === "recording") {
        rec.onstop = null; // não transcreve órfão em componente morto
        rec.stop();
        for (const t of rec.stream.getTracks()) t.stop();
      }
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: messages/sending são gatilhos de rolagem — o efeito só lê endRef, mas queremos rolar até o fim ao chegar mensagem nova ou surgir o "digitando"
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: motionDisabled ? "auto" : "smooth" });
  }, [messages, sending, motionDisabled]);

  useEffect(() => {
    onSendingChange?.(sending);
  }, [sending, onSendingChange]);

  async function send(overrideText?: string) {
    const typed = (typeof overrideText === "string" ? overrideText : input).trim();
    const hasOverride = typeof overrideText === "string";
    if ((!typed && (hasOverride || !attachment)) || busy) return;
    // O anexo vira um bloco junto da mensagem — o Toube "vê" o conteúdo extraído.
    const text =
      !hasOverride && attachment
        ? `${typed || t("attachDefaultMsg")}\n\n[ANEXO ${attachment.kind} — ${attachment.name}]:\n${attachment.text}`
        : typed;
    setError(undefined);
    if (!hasOverride) {
      setInput("");
      setAttachment(undefined);
    }
    setMessages((m) => [
      ...m,
      { role: "user", content: text, created_at: new Date().toISOString() },
    ]);
    setSending(true);
    hapticImpact("light");
    toubeVoice.prime(); // acorda o áudio já no envio — a fala entra sem engasgo
    try {
      if (planMode) {
        // URL sozinha vira FONTE (YouTube/link → transcript/texto); o resto vai
        // pro chat do plano. O anexo já chega como texto dentro da mensagem.
        const isUrl = /^https?:\/\/\S+$/.test(typed) && !attachment;
        const res = await fetch(isUrl ? "/api/toube/planos/fonte" : "/api/toube/planos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isUrl ? { url: typed } : { message: text, history: planHistory.slice(-24) },
          ),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? t("errPlan"));
        setPlan(data.plan);
        setPlanDone(undefined);
        setMessages((m) => [
          ...m,
          { role: "assistant", content: data.reply, created_at: new Date().toISOString() },
        ]);
        toubeVoice.speak(data.reply);
        setPlanHistory((h) => [
          ...h,
          { role: "user", content: text },
          { role: "assistant", content: data.reply },
        ]);
        return;
      }
      const res = await fetch("/api/toube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("errTalk"));
      const proposals = parseProposals(data);
      setMessages((m) => {
        const copy = [...m];
        // Atribui o id que o servidor devolveu à msg do usuário recém-enviada —
        // sem id não dá pra editá-la depois.
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i].role === "user" && !copy[i].id) {
            copy[i] = { ...copy[i], id: data.user_message_id ?? undefined };
            break;
          }
        }
        copy.push({
          id: data.assistant_message_id ?? undefined,
          role: "assistant",
          content: data.reply,
          created_at: new Date().toISOString(),
          proposals,
        });
        return copy;
      });
      toubeVoice.speak(data.reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errUnexpected"));
    } finally {
      setSending(false);
    }
  }

  function startEdit(i: number) {
    if (busy || recording || planMode) return;
    setEditingIdx(i);
    setEditText(messages[i]?.content ?? "");
  }

  /** Salva a edição: o servidor troca o texto, poda o que veio depois e responde de novo. */
  async function confirmEdit() {
    if (editingIdx === null) return;
    const kept = editingIdx;
    const target = messages[kept];
    const text = editText.trim();
    if (!target?.id || !text || busy) return;
    setError(undefined);
    setEditingIdx(null);
    setSending(true);
    toubeVoice.prime();
    // Poda otimista: a conversa recomeça na mensagem editada (igual ao servidor).
    setMessages((m) => [...m.slice(0, kept), { ...target, content: text }]);
    try {
      const res = await fetch("/api/toube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: sessionId, edit_message_id: target.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("errEdit"));
      setMessages((m) => [
        ...m,
        {
          id: data.assistant_message_id ?? undefined,
          role: "assistant",
          content: data.reply,
          created_at: new Date().toISOString(),
          proposals: parseProposals(data),
        },
      ]);
      toubeVoice.speak(data.reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errUnexpected"));
    } finally {
      setSending(false);
    }
  }

  /** Regenera a última resposta: o servidor apaga a dele e gera outra no lugar. */
  async function regenerate() {
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || busy || recording || planMode) return;
    setError(undefined);
    setSending(true);
    toubeVoice.prime();
    setMessages((m) => m.slice(0, -1)); // remove otimista; o servidor apaga a dele
    try {
      const res = await fetch("/api/toube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, regenerate: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("errRegen"));
      setMessages((m) => [
        ...m,
        {
          id: data.assistant_message_id ?? undefined,
          role: "assistant",
          content: data.reply,
          created_at: new Date().toISOString(),
          proposals: parseProposals(data),
        },
      ]);
      toubeVoice.speak(data.reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errUnexpected"));
    } finally {
      setSending(false);
    }
  }

  function patchProposal(mi: number, pi: number, patch: Partial<Proposal>) {
    setMessages((m) =>
      m.map((mm, i) =>
        i === mi && mm.proposals
          ? { ...mm, proposals: mm.proposals.map((pp, j) => (j === pi ? { ...pp, ...patch } : pp)) }
          : mm,
      ),
    );
  }

  async function confirmProposal(mi: number, pi: number) {
    const p = messages[mi]?.proposals?.[pi];
    if (!p || p.status !== "pending") return;
    patchProposal(mi, pi, { status: "running" });
    try {
      const res = await executeToubeAction(p.action, p.args);
      patchProposal(
        mi,
        pi,
        res.error ? { status: "error", error: res.error } : { status: "done", note: res.note },
      );
      // Mudança ao vivo: a página atual re-renderiza com o dado novo.
      if (!res.error) router.refresh();
    } catch {
      patchProposal(mi, pi, { status: "error", error: t("errExec") });
    }
  }

  // ─── Áudio: grava → Whisper → preenche o campo (a pessoa revisa e envia) ───
  async function startRecording() {
    if (busy || recording || startingRec) return;
    setStartingRec(true); // trava síncrona: 2 cliques rápidos não abrem 2 streams
    setError(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) =>
        MediaRecorder.isTypeSupported(m),
      );
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        for (const t of stream.getTracks()) t.stop();
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (!blob.size) return;
        setTranscribing(true);
        try {
          const fd = new FormData();
          const ext = (rec.mimeType || "").includes("mp4") ? "mp4" : "webm";
          fd.set("audio", blob, `fala.${ext}`);
          const res = await fetch("/api/toube/transcribe", { method: "POST", body: fd });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? t("errHear"));
          setInput((cur) => (cur ? `${cur} ${data.text}` : data.text));
        } catch (e) {
          setError(e instanceof Error ? e.message : t("errHearAudio"));
        } finally {
          setTranscribing(false);
        }
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
      // Teto de ~60s: corta sozinho.
      stopTimerRef.current = setTimeout(() => stopRecording(), 60_000);
    } catch {
      setMicOk(false);
      setError(t("errMic"));
    } finally {
      setStartingRec(false);
    }
  }

  function stopRecording() {
    clearTimeout(stopTimerRef.current);
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  // ─── Anexo: imagem/PDF/txt → texto que o Toube consegue ver ───
  async function attachFile(file: File) {
    if (busy) return;
    setError(undefined);
    if (file.size > 8 * 1024 * 1024) {
      setError(t("errTooBig"));
      return;
    }
    setAttaching(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/toube/anexo", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("errAttach"));
      setAttachment({ kind: data.kind, name: file.name, text: data.text });
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errAttach"));
    } finally {
      setAttaching(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  // Colar imagem (Ctrl+V depois de um print) → vai pelo mesmo fluxo de anexo
  // (Scout descreve). Sem imagem no clipboard, deixa colar texto normal.
  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const img = Array.from(e.clipboardData.items).find((it) => it.type.startsWith("image/"));
    if (!img) return;
    const file = img.getAsFile();
    if (!file) return;
    e.preventDefault();
    attachFile(file);
  }

  // Balões Liquid Glass estilo messenger: bem arredondados, com o canto inferior
  // do lado de quem falou mais fechado.
  const bubbleBase =
    "vie-bubble whitespace-pre-wrap break-words rounded-[20px] px-3.5 py-2.5 text-sm leading-relaxed";
  const isPanel = variant === "panel";
  const hasDraft = Boolean(input.trim() || attachment);
  const bubbleSpring = { type: "spring" as const, stiffness: 400, damping: 28, mass: 0.8 };

  const inputBar = (
    <div className={isPanel ? "pt-1" : "px-2 pt-1 pb-2 sm:px-5 sm:pb-4"}>
      <div className="vie-composer flex items-end gap-0.5 rounded-[28px] p-1 sm:gap-1 sm:p-1.5 sm:pl-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy || recording}
          title={t("tAttach")}
          aria-label={t("tAttach")}
          className="focus-gold flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/10 disabled:opacity-40"
          style={{ color: "rgb(236 242 255 / 0.78)" }}
        >
          <Paperclip className="size-4" />
        </button>
        <button
          type="button"
          onClick={togglePlanMode}
          disabled={busy || recording}
          title={planMode ? t("tPlanOn") : t("tPlanOff")}
          aria-label={planMode ? t("tPlanOn") : t("tPlanOff")}
          aria-pressed={planMode}
          className="focus-gold flex size-9 shrink-0 items-center justify-center rounded-full transition-all hover:bg-white/10 disabled:opacity-40"
          style={
            planMode
              ? {
                  color: "#0c1730",
                  background: "linear-gradient(135deg, #fff6d6 0%, #e2d08f 100%)",
                  boxShadow: "inset 0 1px 0 rgb(255 255 248 / 0.62)",
                }
              : { color: "rgb(236 242 255 / 0.78)" }
          }
        >
          <Dumbbell className="size-4" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf,text/plain,text/markdown,.md,.txt"
          hidden
          onChange={(e) => e.target.files?.[0] && attachFile(e.target.files[0])}
        />
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          rows={1}
          placeholder={
            recording
              ? t("phRecording")
              : transcribing
                ? t("phTranscribing")
                : attaching
                  ? t("phAttaching")
                  : planMode
                    ? t("phPlan")
                    : isPanel
                      ? t("phPanel")
                      : t("phPage")
          }
          className="max-h-40 min-w-0 flex-1 resize-none overflow-y-hidden bg-transparent px-1 py-2 text-base leading-5 text-[#f8fafc] outline-none placeholder:whitespace-nowrap placeholder:text-[rgb(226_234_250_/_0.62)] sm:px-2 sm:text-sm"
        />
        {voiceSupported ? (
          <button
            type="button"
            onClick={toggleVoice}
            title={voiceOn ? t("tVoiceOff") : t("tVoiceOn")}
            aria-label={voiceOn ? t("tVoiceOff") : t("tVoiceOn")}
            aria-pressed={voiceOn}
            className="focus-gold flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            style={{ color: voiceOn ? "#f0e4b0" : "rgb(245 242 234 / 0.7)" }}
          >
            {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>
        ) : null}
        {recording ? (
          <button
            type="button"
            onClick={stopRecording}
            title={t("tStopRec")}
            aria-label={t("tStopRec")}
            className="vie-send-orb vie-send-orb--recording focus-gold flex size-10 shrink-0 items-center justify-center rounded-full"
          >
            <Square className="size-3.5 fill-current" />
          </button>
        ) : hasDraft || !micOk ? (
          <button
            type="button"
            onClick={() => send()}
            disabled={busy || !hasDraft}
            title={t("send")}
            aria-label={t("send")}
            className="vie-send-orb focus-gold flex size-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          >
            <ArrowUp className="size-4.5 stroke-[2.4]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            disabled={busy || startingRec}
            title={t("tRec")}
            aria-label={t("tRec")}
            className="vie-send-orb focus-gold flex size-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Mic className="size-4.5 stroke-[2.2]" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div
        className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain ${
          isPanel ? "px-1.5 py-3" : "px-3 py-4 sm:px-6 sm:py-5"
        }`}
      >
        {summary && (
          <div className="vie-proposal-card rounded-2xl border border-white/15 px-3.5 py-2.5 text-sm text-[#eef2ff]/90">
            <div className="mb-1 text-xs font-semibold text-[#f0e4b0]">{t("resumoTitulo")}</div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#eef2ff]/85">
              {summary}
            </p>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center gap-3 px-6 py-10 text-center">
            <VieOrb size="lg" />
            <p className="text-lg font-semibold">
              <LuminousType>{t("emptyTitle")}</LuminousType>
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-[rgb(232_238_252_/_0.78)]">
              {t("emptyBody")}
            </p>
          </div>
        ) : null}

        <AnimatePresence initial={false} mode="sync">
          {messages.map((m, i) => {
            const prevDay = i > 0 ? dayKey(messages[i - 1]?.created_at) : null;
            const curDay = dayKey(m.created_at);
            const showDatePill = Boolean(curDay && curDay !== prevDay && m.created_at);
            const timeLabel = formatMessageTime(m.created_at);
            const Wrapper = motionDisabled ? "div" : motion.div;
            const motionProps = motionDisabled
              ? {}
              : {
                  initial: { opacity: 0, y: 10, scale: 0.96 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  exit: { opacity: 0, scale: 0.94 },
                  transition: bubbleSpring,
                };

            return (
              <Wrapper
                key={m.id ?? `msg-${i}`}
                {...motionProps}
                className="flex flex-col gap-2"
                style={{ alignItems: "stretch" }}
              >
                {showDatePill && m.created_at ? (
                  <div className="my-1 flex justify-center">
                    <span className="vie-date-pill rounded-full px-3 py-0.5 text-[11px] font-medium">
                      {formatDayLabel(m.created_at, t("today"))}
                    </span>
                  </div>
                ) : null}

                {m.role === "user" && editingIdx === i ? (
                  <div
                    className={`${bubbleBase} vie-bubble--user w-full max-w-[86%] self-end rounded-br-sm sm:max-w-[75%]`}
                  >
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      // biome-ignore lint/a11y/noAutofocus: a pessoa acabou de clicar em "editar" — o foco imediato no texto é o esperado
                      autoFocus
                      className="w-full resize-none bg-transparent text-base leading-relaxed text-[#fffdf7] outline-none sm:text-sm"
                    />
                    <div className="mt-1 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingIdx(null)}
                        title={t("tCancelEdit")}
                        aria-label={t("tCancelEdit")}
                        className="focus-gold rounded-full p-1.5 transition-colors hover:bg-white/15"
                      >
                        <X className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={confirmEdit}
                        disabled={!editText.trim() || busy}
                        title={t("tSaveResend")}
                        aria-label={t("tSaveResend")}
                        className="focus-gold rounded-full p-1.5 transition-colors hover:bg-white/15 disabled:opacity-40"
                      >
                        <Check className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`group flex max-w-[86%] items-end gap-1.5 sm:max-w-[76%] ${
                      m.role === "user" ? "self-end" : "self-start"
                    }`}
                  >
                    {m.role === "user" && m.id && !planMode ? (
                      <button
                        type="button"
                        onClick={() => startEdit(i)}
                        disabled={busy || recording}
                        title={t("tEditResend")}
                        aria-label={t("tEditResend")}
                        className="focus-gold flex size-8 shrink-0 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 disabled:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                        style={{ color: "rgb(226 234 250 / 0.7)" }}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    ) : null}
                    <div
                      className={`${bubbleBase} min-w-[4.25rem] ${
                        m.role === "user"
                          ? "vie-bubble--user rounded-br-sm"
                          : "vie-bubble--assistant rounded-bl-sm"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] leading-none tabular-nums ${
                          m.role === "user"
                            ? "text-[rgb(255_248_224_/_0.78)]"
                            : "text-[rgb(226_234_250_/_0.64)]"
                        }`}
                      >
                        {timeLabel ? (
                          <time suppressHydrationWarning dateTime={m.created_at}>
                            {timeLabel}
                          </time>
                        ) : null}
                        {m.role === "user" ? (
                          <DoubleCheckIcon className="h-2.5 w-3 text-[#7dd3fc]" />
                        ) : null}
                      </div>
                    </div>
                    {m.role === "assistant" ? (
                      <button
                        type="button"
                        onClick={() => void toubeVoice.speak(m.content, { force: true })}
                        title={t("tListen")}
                        aria-label={t("tListen")}
                        className="focus-gold flex size-8 shrink-0 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                        style={{ color: "rgb(226 234 250 / 0.7)" }}
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                )}

                {m.proposals?.map((p, j) => {
                  const danger = DESTRUCTIVE_ACTIONS.includes(p.action);
                  return (
                    <div
                      key={`${p.action}-${j}`}
                      className="vie-proposal-card w-full max-w-[88%] self-start rounded-2xl border p-3.5 text-sm sm:max-w-[78%]"
                      style={{
                        borderColor: danger ? "rgb(251 113 133 / 0.55)" : "rgb(248 214 114 / 0.42)",
                      }}
                    >
                      <p
                        className="font-medium text-[#f8fafc]"
                        style={danger ? { color: "#fecdd3" } : undefined}
                      >
                        {danger ? "⚠️ " : ""}
                        {proposalLabel(p, t)}
                      </p>
                      {p.status === "pending" || p.status === "running" ? (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => confirmProposal(i, j)}
                            disabled={p.status === "running"}
                            className="focus-gold rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#fffdf7] disabled:opacity-50"
                            style={{
                              background: danger
                                ? "linear-gradient(135deg, #e11d48 0%, #be123c 100%)"
                                : "linear-gradient(135deg, #e2d08f 0%, #5f501e 100%)",
                            }}
                          >
                            {p.status === "running"
                              ? t("doing")
                              : danger
                                ? t("deleteAnyway")
                                : t("confirm")}
                          </button>
                          <button
                            type="button"
                            onClick={() => patchProposal(i, j, { status: "cancelled" })}
                            disabled={p.status === "running"}
                            className="chip-liquid-glass focus-gold rounded-full border px-3.5 py-1.5 text-xs font-medium text-[#e2e8f0] disabled:opacity-50"
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      ) : (
                        <p
                          className="mt-1.5 text-xs"
                          style={{
                            color: p.status === "error" ? "#fecdd3" : "rgb(232 238 252 / 0.78)",
                          }}
                        >
                          {p.status === "done"
                            ? `${t("doneNote", { module: doneModule(p.action, t) })}${p.note ? ` ${p.note}` : ""}`
                            : p.status === "cancelled"
                              ? t("cancelled")
                              : t("errorLine", { msg: p.error ?? t("errorFallback") })}
                        </p>
                      )}
                    </div>
                  );
                })}

                {i === messages.length - 1 && m.role === "assistant" && !sending && !planMode ? (
                  <button
                    type="button"
                    onClick={regenerate}
                    disabled={busy || recording}
                    title={t("regenerateTitle")}
                    className="focus-gold flex min-h-9 items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-xs text-[rgb(226_234_250_/_0.72)] transition-colors hover:bg-white/10 hover:text-[#f8fafc] disabled:opacity-40"
                  >
                    <RefreshCw className="size-3" />
                    {t("regenerate")}
                  </button>
                ) : null}
              </Wrapper>
            );
          })}

          {sending ? (
            <motion.output
              key="vie-typing-indicator"
              initial={motionDisabled ? false : { opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={motionDisabled ? undefined : { opacity: 0, scale: 0.94 }}
              transition={bubbleSpring}
              className="vie-bubble vie-bubble--assistant flex w-fit items-center gap-2 self-start rounded-[20px] rounded-bl-sm px-3.5 py-2.5"
              aria-label={t("typing")}
            >
              <span className="text-[11px] font-semibold text-[#f0e4b0]">{t("typingShort")}</span>
              <span className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2].map((dotIndex) => (
                  <motion.span
                    key={dotIndex}
                    className="size-1.5 rounded-full bg-[#f0e4b0]"
                    animate={
                      motionDisabled
                        ? undefined
                        : {
                            y: [0, -3.5, 0],
                            opacity: [0.4, 1, 0.4],
                          }
                    }
                    transition={
                      motionDisabled
                        ? undefined
                        : {
                            duration: 0.65,
                            repeat: Number.POSITIVE_INFINITY,
                            delay: dotIndex * 0.14,
                            ease: "easeInOut",
                          }
                    }
                  />
                ))}
              </span>
            </motion.output>
          ) : null}
        </AnimatePresence>

        <div ref={endRef} />
      </div>

      {error ? (
        <p className="px-4 pb-1 text-xs text-[#fecdd3]" role="alert">
          {error}
        </p>
      ) : null}

      {planMode ? (
        <div
          className={`vie-proposal-card rounded-2xl border p-2.5 ${
            isPanel ? "mb-1" : "mx-3 mb-1 sm:mx-5"
          }`}
          style={{ borderColor: "rgb(248 214 114 / 0.45)" }}
        >
          <div className="flex items-center justify-between gap-2 px-1 pb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#f0e4b0]">
              <Dumbbell className="size-3.5" />
              {t("planTitle")}
            </span>
            {plan?.days.length ? (
              <button
                type="button"
                onClick={commitPlan}
                disabled={busy}
                className="focus-gold rounded-full px-3 py-1 text-xs font-semibold text-[#fffdf7] disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #e2d08f 0%, #5f501e 100%)" }}
              >
                {committing ? t("planCreating") : t("planCreate")}
              </button>
            ) : null}
          </div>
          <div className="max-h-56 overflow-y-auto">
            {plan === null ? (
              <p className="p-3 text-xs text-[rgb(232_238_252_/_0.78)]">{t("planLoading")}</p>
            ) : (
              <PlanPreview plan={plan} />
            )}
          </div>
          {planDone ? <p className="px-1 pt-1 text-xs text-[#86efac]">{planDone}</p> : null}
        </div>
      ) : null}

      {attachment ? (
        <div
          className={`chip-liquid-glass flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs text-[#f8fafc] ${
            isPanel ? "mb-1" : "mx-3 mb-1 sm:mx-5"
          }`}
          style={{ borderColor: "rgb(248 214 114 / 0.45)" }}
        >
          <Paperclip className="size-3 text-[#f0e4b0]" />
          <span className="max-w-48 truncate">
            {attachment.name} ({attachment.kind})
          </span>
          <button
            type="button"
            onClick={() => setAttachment(undefined)}
            title={t("tRemoveAttachment")}
            aria-label={t("tRemoveAttachment")}
            className="focus-gold rounded-full p-0.5 text-[rgb(232_238_252_/_0.78)] hover:text-[#fffdf7]"
          >
            <X className="size-3" />
          </button>
        </div>
      ) : null}

      {!planMode && !sending && messages.length <= 2 ? (
        <div
          className={`flex flex-wrap items-center gap-2 ${
            isPanel ? "px-1 pb-1.5" : "px-3 pb-2 sm:px-5"
          }`}
        >
          {["Organizar meu dia", "Quanto gastei este mês?", "Criar um hábito"].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => send(prompt)}
              disabled={busy || recording}
              className="chip-liquid-glass focus-gold inline-flex min-h-[34px] items-center rounded-full border px-3.5 py-1.5 text-xs font-medium text-[rgb(245_242_234_/_0.9)] transition hover:border-[rgb(240_228_176_/_0.46)] hover:text-[#fff6d6] disabled:opacity-40"
            >
              {prompt}
            </button>
          ))}
        </div>
      ) : null}

      {inputBar}
    </div>
  );
}
